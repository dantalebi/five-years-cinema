// One film per local calendar day. The only persisted state is film ids,
// explicit answers and today's replacement budget. Reasons are derived anew.
const Personal = (() => {
  const DAILY = 'cfg:tonight', FIRST = 'cfg:first:', LIMIT = 3;
  const answers = {like:'Liked it', dislike:'Disliked it', interested:'Interested', unseen:'Haven’t seen it'};
  // One per row. Keep familiar entry points alongside films from a different
  // era or tradition. Stable catalogue ids survive a rebuild.
  const pools = [
    [603, 348, 329, 694],                 // science fiction and suspense
    [129, 128, 8392, 10494],             // Japanese animation
    [567, 284, 872, 239],               // classical Hollywood
    [11104, 25538, 843, 505192],        // Hong Kong, Taipei and Tokyo
    [30017, 5801, 46785, 60243],        // Iran and India
    [77771, 47324, 17295, 44065],       // Dakar, Cairo, Algiers and Tabriz
    [58429, 1391, 598, 666],            // Latin America
    [499, 46919, 4495, 19426]           // European cinema
  ];
  function hash(text) {
    let n=2166136261;
    for (const c of text) n=Math.imul(n^c.charCodeAt(0),16777619);
    // Mix the high bits too, since the four-film pools use a short modulus.
    n=Math.imul(n^(n>>>16),0x7feb352d);
    return (n^(n>>>15))>>>0;
  }
  function starters(account) {
    return pools.map((pool,i)=>{
      const films=pool.map(tm=>fxCat.find({tm})).filter(Boolean);
      return films[hash(i+'/'+account)%films.length];
    }).filter(Boolean);
  }
  function localDay(now=new Date()) {
    const two=n=>String(n).padStart(2,'0');
    return now.getFullYear()+'-'+two(now.getMonth()+1)+'-'+two(now.getDate());
  }
  function record(data,date) {
    const r=data[DAILY];
    if (r?.date===date && Number.isSafeInteger(r.tm) && r.tm>=0 &&
        Number.isInteger(r.used) && r.used>=0 && r.used<=LIMIT &&
        Array.isArray(r.omit) && r.omit.every(Number.isSafeInteger)) return r;
    return {date,tm:0,used:0,omit:[]};
  }
  function retire(r) {
    return r.tm ? {...r,tm:0,omit:[...r.omit,r.tm]} : r;
  }
  function eligible(f,mk,data,feature) {
    const choice=data[FIRST+f.tm], dismissed=data['cfg:rec:'+f.tm];
    return f.tm>0 && f.tm!==feature && choice!=='like' && choice!=='dislike' &&
      dismissed!=='hide' && dismissed!=='less' && !mk.seen(f);
  }

  // Never synthesize a Diary rating. An actual viewing supersedes the
  // starter answer, including an unrated rewatch. Unseen has zero effect.
  function taste(C,data,history) {
    const seeds=Repertory.seedsOf(history);
    const known=new Set(seeds.map(s=>s.f.tm));
    for (const [k,v] of Object.entries(data)) {
      if (!k.startsWith(FIRST) || !['like','dislike','interested'].includes(v)) continue;
      const f=fxCat.find({tm:+k.slice(FIRST.length)});
      if (f && !known.has(f.tm) && !data['cfg:rec:'+f.tm])
        seeds.push({f,weight:v==='like'?2:v==='dislike'?-1:0.65,liked:v==='like',interested:v==='interested'});
    }
    const model=Repertory.modelFor(C,seeds);
    const positive=seeds.filter(s=>s.liked || s.high || s.interested);
    const directors=new Set(positive.flatMap(s=>s.f.d));
    const links=new Map();
    for (const s of positive) for (const [tm,link] of C.links.get(s.f.tm)||[]) {
      if (!links.has(tm)) links.set(tm,{s,link});
    }
    const refs=new Map(positive.map(s=>[s.f.tm,s]));
    function connection(f) {
      const match=model?.classify(f), link=links.get(f.tm);
      const ref=refs.get(match?.sourceId);
      const direct=refs.get(f.tm)?.interested;
      const familiar=f.d.some(d=>directors.has(d));
      const thread=match?.thread || '';
      let note='';
      if (direct) note='You marked this film Interested in First Take.';
      else if (link) note='Paired with '+link.s.f.t+' in Double Feature. '+link.link.note;
      else if (ref && thread && match.score>0) {
        const director=C.dirs[ref.f.d[0]];
        const title=ref.f.t+(director && !familiar?' by '+director:'');
        const source=ref.interested?'You’re interested in ':ref.liked?'You liked ':'You gave '+ref.rating/2+' stars to ';
        const key=match.key[0], id=+match.key.slice(1);
        const genres=f.g.filter(g=>ref.f.g.includes(g)).map(g=>C.gname[g]).filter(Boolean);
        // Country, decade and a broad genre can adjust the score, but do
        // not justify a personal explanation or its ranking bonus alone.
        let why='';
        if (key==='d') why=thread+' directed both films.';
        else if (key==='m' && C.groups[id].kind==='movement') why='Both feature in our '+thread+' programme.';
        else if (key==='a' && C.tags[id].weight>=2.5) why='Both films appear in “'+thread+'”.';
        else if (genres.length>=2) why='Both bring together '+genres.slice(0,2).join(' and ').toLowerCase()+'.';
        if (why) note=source+title+'. '+why;
      }
      return {note,familiar,thread:link?.link.thread || thread,
        score:(match?.score||0)+(link?4:0)+(direct?2:0)};
    }
    return connection;
  }

  function detail(C,f,mk,data,history,notes) {
    if (mk.wl(f)) return 'On your Watchlist.';
    const {note}=taste(C,data,history)(f);
    if (note) return note;
    if (notes.has(f.tm)) return notes.get(f.tm);
    const pair=C.links.get(f.tm)?.entries().next().value;
    const companion=pair && fxCat.find({tm:pair[0]});
    if (companion) return 'Paired with '+companion.t+' in Double Feature. '+pair[1].note;
    if (f.cn[0]) return 'No. '+f.cn[0]+' in the 2022 Sight and Sound critics’ poll.';
    if (f.m.length) return 'From our '+C.groups[f.m[0]].name+' programme.';
    const tag=f.tags.find((_,i)=>f.evidence[i]>=2);
    return tag!=null?'From our “'+C.tags[tag].name+'” collection.':'From the TVC15 catalogue.';
  }

  function select(C,mk,data,account,date,feature,another=false,channelFilms=new Set()) {
    const old=record(data,date);
    const current=old.tm && fxCat.find({tm:old.tm});
    const valid=current && eligible(current,mk,data,feature);
    if (valid && (!another || old.used>=LIMIT)) return old;
    const r=retire(old);
    const omit=new Set(r.omit), usedDirectors=new Set();
    for (const tm of omit) for (const d of fxCat.find({tm})?.d||[]) usedDirectors.add(d);
    const day=Math.floor(Date.parse(date)/86400000)+hash(account);
    const turn=day+r.omit.length;
    const watch=turn%2===0;
    const gems=C.lenses.find(l=>l.id==='gems');
    const hidden=Repertory.feedback(C,data);
    const rate=taste(C,data,Repertory.history());
    const rows=[];
    for (const f of C.films) {
      if (omit.has(f.tm) || !eligible(f,mk,data,feature)) continue;
      const saved=mk.wl(f), match=rate(f);
      const gem=!!(gems && (f.l & (1<<gems.i)));
      const curated=Programmes.notes.has(f.tm);
      // A hand-written connection leads. Otherwise balance the profile
      // against the catalogue and give the programme notes a cold-start role.
      const editorial=curated ? 1.4 : C.links.has(f.tm) ? 0.8 : 0;
      const score=f.rec/60 + match.score - hidden.penalty(f) +
        (match.note ? 2+editorial/4 : editorial) - (match.familiar ? 1.5 : 0);
      rows.push({film:f,score,thread:match.thread,saved,gem,repeat:f.d.some(d=>usedDirectors.has(d))});
    }
    // Keep an existing Tonight choice stable. Prefer other films for new draws.
    const distinct=rows.filter(x=>!channelFilms.has(x.film.tm));
    const available=distinct.length ? distinct : rows;
    let pool=available.filter(x=>!x.repeat);
    if (!pool.length) pool=available;
    const lane=pool.filter(x=>x.saved===watch);
    const both=lane.length && lane.length<pool.length;
    if (lane.length) pool=lane;
    // Rotate within a stable shortlist. Divide the turn only for lanes
    // actually in play, so an empty Watchlist never costs a discovery day.
    const index=both ? Math.floor(turn/2) : turn;
    const regular=Repertory.diverse(pool.filter(x=>!x.gem),10,new Set(),10);
    const directors=new Set(regular.flatMap(x=>x.film.d));
    const rare=Repertory.diverse(pool.filter(x=>x.gem && !x.film.d.some(d=>directors.has(d))),10,new Set(),10);
    // Interleave distinct directors without cycling a thin band more often.
    const best=regular.flatMap((x,i)=>rare[i]?[x,rare[i]]:[x]).concat(rare.slice(regular.length));
    const next=best.length && best[index%best.length].film;
    if (!next) return valid?old:r;
    return {...r,tm:next.tm,used:r.used+(valid && another?1:0)};
  }
  return {DAILY,FIRST,LIMIT,answers,starters,localDay,record,retire,eligible,taste,detail,select};
})();
if (typeof module!=='undefined') module.exports=Personal;
