// Local content model. Ratings are half-stars (1–10). Learn the residual
// from the viewer's mean for each credit, shrinking sparse groups to zero.
const Repertory = (() => {
  function features(f) {
    return [...f.d.map(i=>'d'+i), ...f.g.map(i=>'g'+i), ...f.m.map(i=>'m'+i),
      ...f.c.map(i=>'c'+i), 'y'+f.dec,
      ...(f.tags || []).filter((id,i)=>f.evidence[i]>0).map(id=>'a'+id)];
  }
  function fit(rows) {
    const mean = rows.reduce((s,r)=>s+r.rating,0)/rows.length;
    const buckets = new Map();
    for (const {film,rating} of rows) {
      for (const k of features(film)) {
        const b = buckets.get(k) || {n:0,sum:0};
        b.n++; b.sum += rating - mean;
        buckets.set(k,b);
      }
    }
    const weight = k => {
      const b = buckets.get(k);
      return b ? b.sum / (b.n + 4) : 0;
    };
    return {mean,weight,predict(f) {
      const keys = features(f);
      return mean + keys.reduce((s,k)=>s+weight(k),0)/Math.sqrt(keys.length);
    }};
  }
  function train(rows) {
    if (rows.length < 10) return null;
    // Hold back recent ratings. A flat personal average is the baseline.
    const split = Math.floor(rows.length / 5);
    const model = fit(rows.slice(split));
    let flat = 0, learned = 0;
    for (const {film,rating} of rows.slice(0,split)) {
      flat += Math.abs(rating - model.mean);
      learned += Math.abs(rating - model.predict(film));
    }
    return {flat:flat/split, learned:learned/split, model: learned < flat ? fit(rows) : null};
  }
  function picks(C, data, tune) {
    const rated = [], seen = new Set();
    for (const e of FilmStats.filmsOf(data.diary.concat(data.seen || []))) {
      const film = fxCat.find(e);
      if (!film || seen.has(film.i)) continue;
      seen.add(film.i);
      if (e.r >= 1 && e.r <= 10) rated.push({film,rating:+e.r});
    }
    const trial = tune && train(rated), model = trial && trial.model;
    const prefs = feedback(C), list = [];
    for (const f of C.films) {
      if (prefs.hidden.has(f.tm) || seen.has(f.i) || f.tm <= 0 || !f.rt) continue;
      const delta = model ? model.predict(f)-model.mean : 0;
      const score = f.rec / 12 + delta - prefs.penalty(f);
      list.push({film:f,score});
    }
    list.sort((a,b)=> b.score-a.score || a.film.tm-b.film.tm);
    const best = [], directors = new Set();
    // Keep a range of running times even when long features dominate the polls.
    for (const max of [Infinity,119,90]) {
      let n = 0;
      for (const {film:f} of list) {
        if (f.rt>max || directors.has(f.d[0])) continue;
        directors.add(f.d[0]);
        let reason = f.cn[0] ? 'No. ' + f.cn[0] + ' in the 2022 Sight and Sound critics’ poll.' :
          f.cn[1] ? 'No. ' + f.cn[1] + ' in the 2022 Sight and Sound directors’ poll.' :
          f.canon ? 'A critics’ favourite in They Shoot Pictures, Don’t They?' : 'From the TVC15 catalogue.';
        if (f.m.length) reason = 'Part of our ' + C.groups[f.m[0]].name + ' programme.';
        if (model) {
          const key = features(f).filter(k=>model.weight(k)>0).sort((a,b)=>model.weight(b)-model.weight(a))[0];
          const ref = key && rated.find(r=>r.rating>model.mean && features(r.film).includes(key));
          if (ref) {
            const i = +key.slice(1);
            const links = {a:'Both films feature in our collection “'+C.tags?.[i]?.name+'”', d:C.dirs[i]+' directed both films', g:'Both films share a genre', m:'Both feature in our '+C.groups[i]?.name+' programme', c:'Both films have ties to '+C.cnames[i], y:'Both films date from the '+i+'s'};
            if (key[0] === 'g' && C.gname[i]) links.g = 'Explore more ' + C.gname[i].toLowerCase() + ' in the catalogue';
            reason = 'You gave ' + ref.film.t + ' ' + ref.rating/2 + (ref.rating === 2 ? ' star. ' : ' stars. ') + links[key[0]] + '.';
          }
        }
        best.push({t:f.t,y:f.y,tm:f.tm,p:fxCat.img(f.p,'w342'),m:f.rt,d:C.dirs[f.d[0]]||'',reason});
        if (++n === 12) break;
      }
    }
    return {best, personalized:!!model, n:rated.length};
  }
  // Negative feedback belongs to the viewer. Keep one key per film so changes
  // on different devices merge independently. Never remove titles from search.
  function feedback(C,data = typeof Store === 'undefined' ? {} : Store.data) {
    const hidden = new Map(), damp = new Map();
    for (const [k,v] of Object.entries(data)) {
      if (k.startsWith('cfg:rec:') && (v==='hide' || v==='less')) hidden.set(+k.slice(8),v);
    }
    function cues(f) {
      const keys = (f.tags||[]).filter((i,n)=>f.evidence[n] && C.tags[i].weight>=2.5).map(i=>'a'+i);
      // Sparse titles still have credits. Avoid penalising a whole country or decade.
      return keys.length ? keys : [...f.d.map(i=>'d'+i),...f.m.map(i=>'m'+i),...f.g.map(i=>'g'+i)];
    }
    if (hidden.size) for (const f of C.films) if (hidden.get(f.tm)==='less') {
      for (const k of cues(f)) damp.set(k,(damp.get(k)||0)+1);
    }
    function penalty(f) {
      if (!damp.size) return 0;
      const ks = cues(f);
      const n = ks.reduce((s,k)=>s+(damp.get(k)||0),0);
      return Math.min(7,4*n/Math.sqrt(Math.max(1,ks.length)));
    }
    return {hidden,penalty};
  }

  function history() {
    if (!window.D) return [];
    const data = fxDiarySnapshot(window.D,Store.data);
    return data.diary.concat(data.seen);
  }
  // Take the most recent viewing of each title. An unrated viewing is useful
  // for exclusion and film connections, never as an endorsement.
  function seedsOf(history) {
    const seeds = new Map();
    for (const entry of history) {
      const f = fxCat.credit(entry);
      if (!f || seeds.has(f.i)) continue;
      const weight = entry.h ? 2 : entry.r ? (entry.r-6)/2 : 0;
      seeds.set(f.i,{f,weight,liked:!!entry.h,high:entry.r>=8,rating:+entry.r||0});
    }
    return [...seeds.values()];
  }
  const freqCache = new WeakMap();
  function profile(C,history) {
    return modelFor(C,seedsOf(history));
  }
  function modelFor(C,seeds) {
    if (!seeds.some(s=>s.weight)) return null;
    const sums = new Map(), refs = new Map();
    const trial=train(seeds.filter(s=>s.rating>=1 && s.rating<=10).map(s=>({film:s.f,rating:s.rating})));
    const model=trial?.model;
    const strength=(f,k)=>k[0]==='a' ? [0,.68,.88,1][f.evidence[f.tags.indexOf(+k.slice(1))]] : 1;
    let freq = freqCache.get(C);
    if (!freq) {
      freq = new Map();
      for (const f of C.films) for (const k of features(f)) freq.set(k,(freq.get(k)||0)+1);
      freqCache.set(C,freq);
    }
    for (const {f,weight} of seeds) for (const k of features(f)) {
      sums.set(k,(sums.get(k)||0)+weight*strength(f,k));
      if (weight>0 && !refs.has(k)) refs.set(k,f);
    }
    const weights = new Map();
    for (const [k,sum] of sums) {
      const rarity = Math.log((C.films.length+1)/(1+freq.get(k)));
      const scale = k[0]==='a' ? C.tags[+k.slice(1)].weight/4 : k[0]==='d' ? 1 : .65;
      weights.set(k,Math.tanh(sum/3)*rarity*scale);
    }
    const labels = {d:C.dirs,c:C.cnames,g:C.gname,m:C.groups.map(g=>g.name),a:C.tags?.map(t=>t.name)};
    const label = k => k[0]==='y' ? k.slice(1)+'s' : labels[k[0]]?.[+k.slice(1)];
    const leading = [...weights].filter(([k,w])=>w>0 && label(k)).sort((a,b)=>b[1]-a[1]).slice(0,3);
    function classify(f) {
      const ks = features(f);
      let best = 0, key = '', sum = 0;
      for (const k of ks) {
        const w = (weights.get(k)||0)*strength(f,k);
        sum += w;
        if (w>best && label(k)) { best=w; key=k; }
      }
      // Only blend a learned adjustment when the held-out ratings justified it.
      const learned=model ? Math.tanh(model.predict(f)-model.mean) : 0;
      const score = sum/Math.sqrt(ks.length)+learned;
      return {score, category:score>=1?'familiar':score<0?'unlikely':'explore',
        thread:key && label(key), source:refs.get(key)?.t, sourceId:refs.get(key)?.tm, key};
    }
    return {classify,count:seeds.length,interests:leading.map(([k])=>label(k)),anchor:leading.length ? refs.get(leading[0][0])?.t : ''};
  }

  // Limit each director to one slot and avoid repeating a reason while there
  // are comparably good alternatives. Never pad the row with unrelated films.
  function diverse(candidates,limit,omit=new Set(),maxPerReason=2) {
    const used = new Set(), threads = new Map(), out = [];
    candidates.sort((a,b)=>b.score-a.score || a.film.tm-b.film.tm);
    for (const repeat of [false,true]) {
      for (const row of candidates) {
        const g = row.film;
        if (omit.has(g.tm) || g.d.some(d=>used.has(d))) continue;
        const why=row.thread.toLowerCase(), count=threads.get(why)||0;
        if (count >= maxPerReason || (!repeat && count)) continue;
        g.d.forEach(d=>used.add(d));
        threads.set(why,count+1); omit.add(g.tm); out.push(row);
        if (out.length===limit) return out;
      }
    }
    return out;
  }
  function pairings(C,f,mk,prefs=feedback(C),limit=8,omit=new Set()) {
    const candidates = [], links = C.links?.get(f.tm);
    const shared = (a,b) => a.filter(k=>b.includes(k));
    for (const g of C.films) {
      if (g.tm<=0 || g.tm===f.tm || prefs.hidden.has(g.tm)) continue;
      const link = links?.get(g.tm), note=link?.note;
      if (!note && f.d.some(i=>g.d.includes(i))) continue;
      const matches = [];
      for (let i=0;i<f.tags?.length;i++) {
        const id=f.tags[i], j=g.tags.indexOf(id);
        if (j<0 || !f.evidence[i] || !g.evidence[j]) continue;
        const tag=C.tags[id];
        const weight=tag.weight * (1+.16*(f.evidence[i]+g.evidence[j]-2)) *
          Math.min(1.4,.5+Math.log((1+C.films.length)/(1+tag.count))/6);
        matches.push({label:tag.name,weight});
      }
      const groups=shared(f.m,g.m), genres=shared(f.g,g.g);
      for (const i of groups) matches.push({label:C.groups[i].name,weight:C.groups[i].kind==='period'?1.5:3.2});
      // Broad collection keywords (including seasons) are tie-breakers only.
      const legacy=shared(f.th||[],g.th||[]);
      if (legacy.length) matches.push({label:C.themes[legacy[0]].name,weight:1});
      if (genres.length) matches.push({label:genres.map(i=>C.gname[i]).join(' · '),weight:Math.min(3,genres.length*1.1)});
      matches.sort((a,b)=>b.weight-a.weight);
      const basis=matches.slice(0,4).reduce((s,t)=>s+t.weight,0);
      if (!note && (basis<3.1 || matches[0].weight<2)) {
        // Sparse metadata: require three verifiable facts. This is a route
        // through a national cinema, never a guess at mood or subject.
        if (!genres.length || !f.dec || f.dec!==g.dec || !f.c.length || f.c[0]!==g.c[0] || mk.seen(g)) continue;
        const country=C.cnames[f.c[0]], genre=C.gname[genres[0]];
        const score=1.5+g.rec/65-3*prefs.penalty(g);
        if (country && genre && score>0) candidates.push({film:g,thread:country+' · '+f.dec+'s',score,
          note:'Both films appear in the '+f.dec+'s selection for '+country+' and share a genre ('+genre.toLowerCase()+').'});
        continue;
      }
      if (mk.seen(g)) continue;
      const sameCountry = shared(f.c || [], g.c || []).length > 0 ? 1.6 : 0;
      const decDiff = f.dec && g.dec ? Math.abs(f.dec - g.dec) : 99;
      const eraBoost = decDiff === 0 ? 0.9 : decDiff === 10 ? 0.45 : 0;
      const multiAxis = matches.length >= 2 ? Math.min(1.6, (matches.length - 1) * 0.8) : 0;
      const score=basis+sameCountry+eraBoost+multiAxis+(note?24:0)+g.rec/85-3*prefs.penalty(g);
      if (score>0) candidates.push({film:g,thread:link?.thread || matches[0]?.label || 'Double Feature',note,score});
    }
    return diverse(candidates,limit,omit);
  }

  function heading(seed) {
    if (seed?.liked) return 'Because you liked';
    if (seed?.high) return 'Because you rated';
    return 'Related Films';
  }
  function programme(C,history,mk,prefs=feedback(C)) {
    const seeds=seedsOf(history), liked=seeds.filter(s=>s.liked||s.high);
    const anchor=liked[0] || seeds.find(s=>!s.rating && !s.liked);
    const omit=new Set(seeds.map(s=>s.f.tm));
    const sections=[];
    const append=(title,rows,ref)=>{ if (rows.length) sections.push({title,rows,ref}); };
    if (anchor) append(heading(anchor),pairings(C,anchor.f,mk,prefs,5,omit),anchor.f);
    const taste=liked.length ? modelFor(C,seeds) : null;
    const familiar=[], different=[], missed=[], staff=[];
    const dirs=new Set(liked.flatMap(s=>s.f.d)), countries=new Set(liked.flatMap(s=>s.f.c));
    const decades=new Set(liked.map(s=>s.f.dec));
    for (const f of C.films) {
      if (!taste && !C.links?.has(f.tm)) continue;
      if (f.tm<=0 || omit.has(f.tm) || prefs.hidden.has(f.tm) || mk.seen(f)) continue;
      const base=f.rec/45-prefs.penalty(f);
      if (!taste) {
        if (C.links?.has(f.tm) && base>0) staff.push({film:f,score:base,thread:'Double Feature',
          note:'Open the film to find its companion piece.'});
        continue;
      }
      const {score,thread,source,key}=taste.classify(f);
      const dir=f.d.find(i=>dirs.has(i));
      if (dir!=null && score>0 && base+score>0) {
        missed.push({film:f,thread:C.dirs[dir],score:base+score/3,note:'Another film by '+C.dirs[dir]+', a director you’ve enjoyed.'});
        continue;
      }
      if (!thread || score<=0 || base+score<=0) continue;
      const row={film:f,thread,score:score*1.35+base*0.75,note:'A connection with '+source+' — '+thread+'.'};
      if (key[0]==='a' && f.dec && (!decades.has(f.dec) || (f.c.length && f.c.every(c=>!countries.has(c))))) {
        different.push({...row,score:base+Math.min(score,1.3),note:'A thread from '+source+' in '+(!decades.has(f.dec)?'another decade':'a different national cinema')+'.'});
      }
      familiar.push(row);
    }
    const wild=diverse(different,3,omit);
    append('Recommended for You',diverse(familiar,6,omit));
    append('Something Different',wild);
    append('The Ones You Missed',diverse(missed,5,omit));
    append('Staff Picks',diverse(staff,6,omit,6));
    return sections;
  }
  return {train,picks,profile,seedsOf,modelFor,diverse,pairings,feedback,history,programme,heading};
})();
if (typeof module !== 'undefined') module.exports = Repertory;
