// Programme notes are hand-written. Resolve by TMDB id, so a catalogue rebuild
// can reorder films and change the spelling of a title without moving a stop.
const Programmes = (() => {
  const series = [
    {id:'witness', title:'The Unreliable Witness', intro:'A courtyard, a photograph, a reel of tape. How much of a story can you piece together from a single clue?',
      stops:[
        [567, 'Watch the windows Jeff ignores. Hitchcock gives the neighbours lives of their own, even as Jeff tries to turn the courtyard into a single story.'],
        [1052, 'A photographer enlarges a detail until the grain all but swallows it. At what point do you start supplying the missing picture yourself?'],
        [592, 'Listen for the change in emphasis each time Harry plays the same line. A whole film turns on where you hear the stress.'],
        [11644, 'De Palma puts a sound editor to work on a silent sequence of photographs. By now you know enough to be wary of a perfect match.']
      ]},
    {id:'iran',title:'Iran, In and Out of Frame',intro:'Who gets to tell a story when the people who lived it step in front of the camera?',
      stops:[
        [44065, 'Listen to the two voices on the soundtrack. A man explains how leprosy affects the body. Farrokhzad reads a psalm. The images belong equally to both.'],
        [43978, 'The two sisters play themselves. Watch what happens to the distance between camera and subject as they explore the street outside their home.'],
        [43976, 'A filmmaker and a former policeman cast younger versions of themselves. Each remembers a different scene, and the young actors have ideas of their own.'],
        [40882, 'A little girl takes off her cast and says she is done acting. Pay attention to what her microphone can still pick up after the camera loses her.']
      ]},
    {id:'hands',title:'A Show of Hands',intro:'Four studies of skilled labour on the wrong side of the law. Keep an eye on the tools, and an ear out for the music.',
      stops:[
        [934, 'During the break-in, the score falls silent. An umbrella, a drill and a few hand signals set the rhythm.'],
        [690, 'At the station, purses and wallets pass from hand to hand. Try to follow one object through the cuts.'],
        [5511, 'A hat, a ring of keys, a pair of white gloves. Melville lets you learn the routine before he shows you how little it takes to upset it.'],
        [11524, 'Listen to the safecracker talk about his trade. Michael Mann gives the work itself as much space as the score by Tangerine Dream.']
      ]},
    {id:'varda',title:'Walking with Agnès Varda',intro:'From the fishing boats of Sète to a field of discarded potatoes, Varda always had time for a detour.',
      stops:[
        [54436, 'A couple talk through their marriage while the fishing families of Sète go about their day. Watch how the two stories share a street.'],
        [499, 'A singer crosses Paris as she waits for her test results. Notice when the faces in the streets of Paris begin to hold her attention longer than her reflection does.'],
        [44018, 'Everyone remembers Mona differently. Look at how the camera travels beside her when there is nobody around to give an account.'],
        [44379, 'A small digital camera lets Varda collect what other people leave behind. Even the accidental footage of a dangling lens cap finds a place.']
      ]},
    {id:'night',title:'After Hours in Hong Kong and Taipei',intro:'A snack bar, a nightclub, a cinema on its last night. Where do you go when you’re wide awake and the city is winding down?',
      stops:[
        [11104, 'Start at the Midnight Express snack bar. Notice how a song can make a cramped workplace feel like a private room.'],
        [11220, 'Wong Kar Wai moves the lens almost flush against a face. The city bends around it, and the person next door still feels miles away.'],
        [11553, 'The voice telling this story is ten years ahead of the woman on screen. Listen for the distance between the two.'],
        [56616, 'End at the last screening in a Taipei cinema. Listen to the footsteps in the aisles and the rain outside the doors.']
      ]}
  ];
  const get = id => series.find(s => s.id === id);
  const films = s => s.stops.map(([tm,note]) => ({film:fxCat.find({tm}),note})).filter(x => x.film);

  function placements() {
    const state = Store.data, list = state['cfg:plan'] === 'list';
    const plan = list ? FXL.plan(state) : window.D;
    const wk = fxCompact(plan);
    const week = !list && wk.length ? fxCur(wk,state) : 0;
    const keys = new Set(), key = f => fxCat.norm(f.t) + '|' + f.y;
    function index(f) { if (f.tm) keys.add(+f.tm); keys.add(key(f)); }
    plan.F.forEach(f => index({t:f[0], y:f[1], tm:f[16]}));
    for (const k of Object.keys(state)) if (k.startsWith('add:') && String(state[k]).startsWith('t:')) {
      const name = state[k].slice(2);
      index(fxMd(state,k) || {t:fxCat.bare(name), y:fxYear(name)});
    }
    return {list,week, canAdd:list || (week && week <= wk.length && !wk[week-1][2]), has:f=>keys.has(f.tm)||keys.has(key(f))};
  }
  function add(id) {
    const s = get(id), C = fxCat.get(), dest = placements(), mk = fxCat.marks();
    if (!s || !C || !dest.canAdd) return;
    const adapter = {all:()=>Store.data, set:Store.set};
    let count = 0;
    for (const {film:f} of films(s)) {
      if (mk.seen(f) || dest.has(f)) continue;
      const item = {t:f.t,y:f.y,d:f.d.map(i=>C.dirs[i]).join(', '),m:f.rt,p:f.p,tm:f.tm,lb:f.slug};
      if (dest.list) FXL.add(adapter,item);
      else {
        const k = 'add:' + dest.week + ':series-' + s.id + '-' + count + '-' + f.tm;
        Store.set(k, 't:' + f.t + ' (' + f.y + ')');
        Store.set('md:' + k, JSON.stringify(item));
      }
      count++;
    }
    if (count) fxOSD(count === 1 ? 'One film added' : count + ' films added');
  }
  function html(id) {
    const U = fxCat, C = U.get(), esc = U.esc, mk = U.marks(), dest = placements();
    const s = get(id);
    const programmes = series.map(p=>({p,rows:films(p)})).filter(x=>x.rows.length);
    if (!s || !films(s).length) return `<section class="pr-season"><h2>Four in Focus</h2>
      <p>Each programme follows a thread through four films. Watch in order or pick your own way in.</p>
      ${programmes.map(({p,rows})=>`<a href="/discover?section=series&amp;run=${p.id}" data-app class="pr-cover">
        <div class="pr-strip">${rows.map(({film},i)=>`<span data-frame="0${i+1}">${U.poster(film,'w185')}</span>`).join('')}</div>
        <span><small>${rows.filter(({film})=>mk.seen(film)).length} of ${rows.length} seen</small><b>${esc(p.title)}</b>${esc(p.intro)}</span></a>`).join('')}</section>`;
    const rows = films(s), left = rows.filter(({film:f}) => !mk.seen(f) && !dest.has(f)).length;
    return `<section class="pr-season"><a class="fx-link" href="/discover?section=series" data-app>← Four in Focus</a>
      <h2>${esc(s.title)}</h2><p>${esc(s.intro)}</p>
      ${!left ? '<p class="fx-muted">Every film is in your plan or diary.</p>' : dest.canAdd ?
        `<button class="fx-btn primary" data-run-add="${s.id}">Add ${left} ${left===1?'film':'films'} to ${dest.list?'my plan':'week '+dest.week}</button>` :
        '<p class="fx-muted">There’s no open week in your plan. You can still save each film to your watchlist.</p>'}
      ${rows.map(({film:f,note},i)=>`<a href="${esc(fxNav.film(f))}" data-app class="pr-stop">${U.poster(f,'w185')}
        <span><small>0${i+1} / ${f.y} · ${esc(C.dirs[f.d[0]] || '')}${mk.seen(f)?' · Seen':dest.has(f)?' · In your plan':''}</small>
        <b>${esc(f.t)}</b>${esc(note)}</span></a>`).join('')}</section>`;
  }
  const notes = new Map(series.flatMap(p=>p.stops));
  function teaser(limit = 3) {
    const U = fxCat, esc = U.esc, mk = U.marks();
    const L = (en, fa) => typeof fxLocale !== 'undefined' ? fxLocale.t(en, fa) : en;
    const num = n => typeof fxLocale !== 'undefined' && fxLocale.isFa() ? Number(n).toLocaleString('fa-IR') : String(n);
    const items = series.map(p => ({p, rows: films(p)})).filter(x => x.rows.length).slice(0, limit);
    if (!items.length) return '';
    return `<div class="pr-teaser-grid">${items.map(({p, rows}) => {
      const seenN = rows.filter(({film}) => mk.seen(film)).length;
      return `<a href="/discover?section=series&amp;run=${p.id}" data-app class="pr-tcard">
        <div class="pr-tstrip">${rows.map(({film}) => `<span>${U.poster(film, 'w185')}</span>`).join('')}</div>
        <div class="pr-tcopy"><small>${num(seenN)} ${L('of', 'از')} ${num(rows.length)} ${L('seen', 'دیده شده')}</small><b dir="ltr">${esc(p.title)}</b><p>${esc(p.intro)}</p></div>
      </a>`;
    }).join('')}</div>`;
  }
  return {html,teaser,add,get,notes,available:()=>series.some(p=>films(p).length)};
})();
