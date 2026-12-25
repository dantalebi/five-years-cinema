// Discover: a catalog of about ten thousand films for everyone on TVC15, kept apart from anyone's plan or watchlist.
// Ways in for different kinds of viewers, the movements, eras, national cinemas, decades and genres; filters that
// stack, so the list keeps narrowing (and can hide what you've seen or already saved); Letterboxd-style sorting.
// Every list has its own address (/discover/movement/french-new-wave?genre=crime&sort=old), so Back and reloading work;
// each film opens its own page (filmpage.js).
// fxDiscover({wl, home}) → a tab for mountFocus ({end: true}: it sits after Diary); fromUrl(path, params) shows an address,
// url() is the address of what's on screen; attach(root, render) adds the typing and dropdown handling.
function fxDiscover(o) {
  const U = fxCat, esc = U.esc, num = U.num, norm = U.norm;
  const DL = (en, fa) => typeof fxLocale !== 'undefined' ? fxLocale.t(en, fa) : en;
  const WL = (o && o.wl) || null;
  const ERAS = [[0, 'The Silent and Early Sound Era'], [1940, 'Postwar Cinema'], [1956, 'The New Waves'], [1980, 'Late Twentieth Century'], [2000, 'The Twenty-First Century']];
  const LENGTHS = [['short', 'Short films (under 40 min)', m => m > 0 && m < 40], ['u90', 'Under 90 minutes', m => m >= 40 && m < 90], ['mid', '90 minutes to 2 hours', m => m >= 90 && m <= 120],
    ['long', 'Over 2 hours', m => m > 120], ['epic', 'Over 3 hours', m => m > 180]];
  const SORTS = [['rec', 'Recommended'], ['pop', 'Popularity'], ['rated', 'Rating, highest first'], ['poll', 'Poll ranking'], ['new', 'Release date, newest first'], ['old', 'Release date, oldest first'],
    ['title', 'Title'], ['short', 'Length, shortest first'], ['long', 'Length, longest first'], ['shuffle', 'Shuffle']];
  const PAGE = 60;
  const channels = [
    ['picks', 'Collections'], ['waves', 'Movements'], ['countries', 'World Cinema'], ['makers','Filmmakers'],
    ['themes', 'Themes'], ['eras', 'Eras'], ['decades', 'Decades'], ['genres', 'Genres and Forms'], ['recent','New and popular']
  ];
  let channel = 'picks', run = '';
  const channelUrl = id => '/discover' + (id === 'picks' ? '' : '?section=' + id);
  let C = null, redraw = null, root = null, qt = null, pending = null;
  const st = {page: 'home', f: {}, primary: '', q: '', sort: 'rec', n: PAGE, fOpen: false, seed: 1};
  // beyond the catalog, live from TMDB: what's new (this week's trending films, released lately, and what's in cinemas)
  // and, while searching, the films and series the catalog doesn't have
  const live = {fresh: null, freshAsked: false, q: '', res: null, qt: null};
  const tmdbGet = path => fetch('/api/tmdb' + path, {credentials: 'same-origin'}).then(r => r.ok ? r.json() : null).catch(() => null);
  const okP = p => /^\/[A-Za-z0-9._-]+$/.test(p || '') ? p : '';
  const fromTmdb = (m, tv) => { const f = {t: tv ? m.name : m.title, y: +((tv ? m.first_air_date : m.release_date) || '').slice(0, 4) || 0, tm: tv ? -m.id : m.id, p: okP(m.poster_path)}; return (!tv && U.find({tm: m.id})) || f; };
  function askFresh() {
    if (live.freshAsked) return; live.freshAsked = true;
    Promise.all([tmdbGet('/trending/movie/week?language=en-US'), tmdbGet('/movie/now_playing?language=en-US&page=1')]).then(([tr, np]) => {
      const cut = new Date().getFullYear() - 1, seen = new Set(), out = [];
      // trending first (released lately, enough votes to mean something), then what's in cinemas
      ((tr && tr.results) || []).filter(m => +String(m.release_date || '').slice(0, 4) >= cut && (m.vote_count || 0) >= 20).concat((np && np.results) || [])
        .forEach(m => { if (m && m.id && m.poster_path && !seen.has(m.id)) { seen.add(m.id); out.push(fromTmdb(m, false)); } });
      live.fresh = out.slice(0, 20); if (st.page === 'home' && channel === 'recent') partial();
    });
  }
  function freshRow(mk) {
    askFresh();
    if (!live.fresh) return '<p role="status">Loading recent releases…</p>';
    if (!live.fresh.length) return '<p>Live releases are unavailable. '+link('/discover/all?sort=new','Browse the newest films in the archive','fx-link')+'</p>';
    return `<section class="fx-card dx-sec dx-fresh"><h2>New and popular</h2><p class="fx-muted">Films out lately that people are watching this week, and what’s in cinemas now. Fresh from TMDB every day.</p>
      <ul class="dx-row film-gallery" aria-label="New and popular films" tabindex="0">${live.fresh.map(f => U.cell(f, mk)).join('')}</ul></section>`;
  }
  function askSearch(q) {
    clearTimeout(live.qt); live.want = q;
    if (q.length < 2) { live.q = q; live.res = null; return; }
    live.qt = setTimeout(() => {
      Promise.all([tmdbGet('/search/movie?query=' + encodeURIComponent(q) + '&include_adult=false&language=en-US'), tmdbGet('/search/tv?query=' + encodeURIComponent(q) + '&include_adult=false&language=en-US')]).then(([mv, tv]) => {
        if (st.q.trim() !== q) return;
        const films = ((mv && mv.results) || []).filter(m => m.poster_path).map(m => fromTmdb(m, false));
        // a series only when it's well known (mini-series and the like), so a film search isn't buried in TV
        const series = ((tv && tv.results) || []).filter(m => m.poster_path && (m.vote_count || 0) >= 30).slice(0, 6).map(m => fromTmdb(m, true));
        live.q = q; live.res = films.concat(series); partial();
      });
    }, 350);
  }
  function beyond(R) {
    if (!st.q || st.q.trim().length < 2 || DIMS.some(d => st.f[d] != null)) return '';
    if (live.want !== st.q.trim()) askSearch(st.q.trim());
    if (live.q !== st.q.trim() || !live.res) return `<p class="fx-muted dx-beyond-wait">Searching all of TMDB…</p>`;
    const have = new Set(R.list.map(f => f.tm)), more = live.res.filter(f => !have.has(f.tm)).slice(0, 24);
    if (!more.length) return '';
    return `<section class="dx-beyond"><h2>Beyond the catalog</h2><p class="fx-muted">More films and series from TMDB that match “${esc(st.q)}”.</p><ul class="dx-bgrid">${more.map(f => U.cell(f, R.mk)).join('')}</ul></section>`;
  }
  const shownN = new Map();  // how far down each list you'd got, so Back returns to the same place
  const hides = () => String((typeof Store !== 'undefined' && Store.data['cfg:dxh']) || '');
  let asked = false;
  function ready() {
    if (C) return true;
    const c = U.get();
    if (c) { C = c; if (pending) { const pd = pending; pending = null; fromUrl(...pd); } return true; }
    // fetched once; after a failure, only "Try again" fetches it again
    if (['idle','loading'].includes(U.status()) && !asked) { asked = true; U.load().then(() => { asked = false; if (redraw) redraw(); }, () => { asked = false; if (redraw) redraw(); }); }
    return false;
  }

  // ---- addresses: the list on screen ↔ /discover/<way in>/<which>?<more filters>&sort=… ----
  const AXES = ['subject','mood','form','structure','style','history','motif','sound','setting'];
  const DIMS = ['maker','lens','group','theme','country','genre','decade','len', ...AXES];
  const gslug = g => norm(C.gname[g] || '').replace(/ /g, '-');
  const PARAM = {...Object.fromEntries(AXES.map(k=>[k,k])), maker:'filmmaker', lens: 'collection', group: 'movement', theme: 'theme', country: 'country', genre: 'genre', decade: 'decade', len: 'length'};
  function enc(dim, v) {
    if (dim==='maker') return C.dirs[v];
    if (AXES.includes(dim)) return C.tags[v].id;
    return dim === 'lens' ? C.lenses[v].id : dim === 'group' ? C.groups[v].id : dim === 'theme' ? C.themes[v].id : dim === 'country' ? C.countries[v].toLowerCase() : dim === 'genre' ? gslug(v) : dim === 'decade' ? v + 's' : v;
  }
  function dec(dim, s) {
    if (dim==='maker') return C.dirs.includes(s) ? C.dirs.indexOf(s) : null;
    s = String(s || '').toLowerCase();
    if (AXES.includes(dim)) return C.tags.find(t=>t.axis===dim && t.id===s)?.i ?? null;
    if (dim === 'lens') { const l = C.lenses.find(x => x.id === s); return l ? l.i : null; }
    if (dim === 'group') { const g = C.groups.find(x => x.id === s); return g ? g.i : null; }
    if (dim === 'theme') { const t = (C.themes || []).find(x => x.id === s); return t ? t.i : null; }
    if (dim === 'country') { const k = C.countries.findIndex(c => c.toLowerCase() === s); return k >= 0 ? k : null; }
    if (dim === 'genre') { const g = Object.keys(C.gname).find(k => gslug(+k) === s); return g ? +g : null; }
    if (dim === 'decade') { const m = s.match(/^(\d{3}0)s?$/); return m ? +m[1] : null; }
    if (dim === 'len') return LENGTHS.some(l => l[0] === s) ? s : null;
    return null;
  }
  function url() {
    if (!C || st.page === 'home') return channelUrl(channel) + (channel === 'series' && run ? '&run=' + run : '');
    const pr = st.primary && st.f[st.primary] != null ? st.primary : '';
    let p = '/discover/all';
    if (pr) p = '/discover/' + (pr === 'group' ? (C.groups[st.f.group].kind === 'period' ? 'era' : 'movement') : PARAM[pr]) + '/' + encodeURIComponent(enc(pr, st.f[pr]));
    const q = new URLSearchParams();
    DIMS.forEach(d => { if (d !== pr && st.f[d] != null) q.set(PARAM[d], enc(d, st.f[d])); });
    if (st.q) q.set('q', st.q);
    if (st.sort !== defaultSort()) q.set('sort', st.sort);
    const s = q.toString();
    return p + (s ? '?' + s : '');
  }
  function defaultSort() {
    const lid = st.primary === 'lens' && st.f.lens != null && C.lenses[st.f.lens] ? C.lenses[st.f.lens].id : '';
    return lid === 'essentials' ? 'pop' : lid === 'canon' ? 'poll' : 'rec';
  }
  function fromUrl(path, params) {
    if (!C && !U.get()) { pending = [path, params]; ready(); return; }
    if (!C) C = U.get();
    const parts = path.replace(/^\/discover\/?/, '').split('/').filter(Boolean).map(x => { try { return decodeURIComponent(x); } catch (e) { return x; } });
    clearTimeout(qt);
    edition=undefined;
    st.f = {}; st.primary = ''; st.fOpen = false;
    st.q = String(params.get('q') || '').slice(0, 80);
    if (!parts.length) {
      const sec = params.get('section') === 'movements' ? 'waves' : params.get('section');
      channel = channels.find(([k]) => k === sec)?.[0] || 'picks';
      if (sec === 'you') channel = 'you';
      if (sec === 'series' && Programmes.available()) channel = 'series';
      run = Programmes.get(params.get('run'))?.id || '';
      st.page = st.q ? 'browse' : 'home'; }
    else {
      st.page = 'browse';
      const way = AXES.includes(parts[0]) ? parts[0] : {filmmaker:'maker', collection: 'lens', movement: 'group', era: 'group', theme: 'theme', country: 'country', genre: 'genre', decade: 'decade', length: 'len'}[parts[0]];
      if (way && parts[1] != null) { const v = dec(way, parts[1]); if (v != null) { st.f[way] = v; st.primary = way; } }
    }
    DIMS.forEach(d => { if (d === st.primary) return; const raw = params.get(PARAM[d]); if (raw != null) { const v = dec(d, raw); if (v != null) st.f[d] = v; } });
    const s = params.get('sort');
    st.sort = SORTS.some(x => x[0] === s) ? s : defaultSort();
    st.n = shownN.get(path + '?' + params.toString()) || PAGE;
  }
  // a change made on the page itself: the address follows without a new step in history
  const keep = () => { shownN.set(url().replace(/^([^?]*)$/, '$1?'), st.n); if (typeof fxNav !== 'undefined') fxNav.replace(url()); };

  // ---- filtering: every filter narrows what the others leave ----
  function pass(f, skip) {
    const x = st.f;
    if (skip!=='maker' && x.maker!=null && !f.d.includes(x.maker)) return false;
    for (const axis of AXES) if (x[axis]!=null && axis!==skip && !f.tags.includes(x[axis])) return false;
    if (skip !== 'lens' && x.lens != null && !(f.l & (1 << x.lens))) return false;
    if (skip !== 'group' && x.group != null && !f.m.includes(x.group)) return false;
    if (skip !== 'theme' && x.theme != null && !(f.th || []).includes(x.theme)) return false;
    if (skip !== 'country' && x.country != null && !f.c.includes(x.country)) return false;
    if (skip !== 'genre' && x.genre != null && !f.g.includes(x.genre)) return false;
    if (skip !== 'decade' && x.decade != null && f.dec !== x.decade) return false;
    if (skip !== 'len' && x.len != null) { const L = LENGTHS.find(l => l[0] === x.len); if (L && !L[2](f.rt)) return false; }
    return true;
  }
  const vals = (f, dim) => AXES.includes(dim) ? f.tags.filter(k=>C.tags[k].axis===dim) : dim === 'lens' ? C.lenses.filter(l => f.l & (1 << l.i)).map(l => l.i) : dim === 'group' ? f.m : dim === 'theme' ? (f.th || []) : dim === 'country' ? f.c : dim === 'genre' ? f.g
    : dim === 'decade' ? (f.dec ? [f.dec] : []) : LENGTHS.filter(l => l[2](f.rt)).map(l => l[0]);
  const rnd = (i, s) => { let h = (i + 1) * 2654435761 ^ s * 40503; h = Math.imul(h ^ h >>> 15, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return (h ^ h >>> 16) >>> 0; };
  const sortTitle = f => f.t.replace(/^(the|a|an)\s+/i, '');
  function sortFn(k) {
    const by = (a, b) => b.rec - a.rec;
    return k === 'pop' ? (a, b) => b.v - a.v || by(a, b) : k === 'rated' ? (a, b) => b.q - a.q || b.v - a.v : k === 'poll' ? (a, b) => a.poll - b.poll || by(a, b)
      : k === 'new' ? (a, b) => b.y - a.y || by(a, b) : k === 'old' ? (a, b) => (a.y || 9999) - (b.y || 9999) || by(a, b) : k === 'title' ? (a, b) => sortTitle(a).localeCompare(sortTitle(b), 'en')
      : k === 'short' ? (a, b) => (a.rt || 1e4) - (b.rt || 1e4) || by(a, b) : k === 'long' ? (a, b) => b.rt - a.rt || by(a, b) : k === 'shuffle' ? (a, b) => rnd(a.i, st.seed) - rnd(b.i, st.seed) : by;
  }
  function compute() {
    const mk = U.marks(WL), words = norm(st.q).split(' ').filter(Boolean), H = hides();
    const hs = H.includes('s'), hw = H.includes('w');
    let hidS = 0, hidW = 0;
    const pool = [];
    for (const f of C.films) {
      if (words.length && !words.every(w => f.s.includes(' ' + w))) continue;
      if (hs && mk.seen(f)) { if (pass(f, '')) hidS++; continue; }
      if (hw && mk.wl(f)) { if (pass(f, '')) hidW++; continue; }
      pool.push(f);
    }
    const list = pool.filter(f => pass(f, '')).sort(sortFn(st.sort));
    const counts = dim => { const m = new Map(); pool.forEach(f => { if (pass(f, dim)) vals(f, dim).forEach(v => m.set(v, (m.get(v) || 0) + 1)); }); return m; };
    return {mk, list, hidS, hidW, counts, hs, hw};
  }

  // ---- views ----
  const label = (dim, v) => dim==='maker' ? C.dirs[v] : AXES.includes(dim) ? C.tags[v].name : dim === 'lens' ? lensName(C.lenses[v]) : dim === 'group' ? (C.groups[v] || {}).name : dim === 'theme' ? ((C.themes || [])[v] || {}).name : dim === 'country' ? C.cnames[v] : dim === 'genre' ? C.gname[v]
    : dim === 'decade' ? v + 's' : (LENGTHS.find(l => l[0] === v) || [])[1];
  const fmtN = n => typeof fxLocale !== 'undefined' && fxLocale.isFa() ? Number(n).toLocaleString('fa-IR') : num(n);
  const filmsN = n => fmtN(n) + ' ' + DL(n === 1 ? 'film' : 'films', 'فیلم');
  const link = (href, body, cls) => `<a${cls ? ` class="${cls}"` : ''} href="${esc(href)}" data-app>${body}</a>`;
  function search() {
    return `<div class="dx-q dx-q-inline"><input type="search" class="fx-pick-q dx-search-input" data-dx-q enterkeyhint="search" autocomplete="off" spellcheck="false" placeholder="${DL('Search titles, directors, countries…', 'جستجوی فیلم، فیلم‌ساز، کشور…')}" aria-label="${DL('Search titles, directors, countries', 'جستجوی فیلم، فیلم‌ساز، کشور')}" value="${esc(st.q)}"><kbd class="dx-kbd" aria-hidden="true"><bdi dir="ltr">⌘K</bdi></kbd></div>`;
  }
  function waiting() {
    const s = U.status();
    if (s === 'missing') return `<section class="fx-card"><h2>${DL('The catalog is on its way', 'آرشیو در حال آماده‌سازی است')}</h2><p class="fx-muted">${DL('It’s being put together right now. Check back in a little while.', 'به‌زودی در دسترس خواهد بود.')}</p></section>`;
    if (s === 'error') return `<section class="fx-card"><h2>${DL('The catalog didn’t load', 'آرشیو بارگذاری نشد')}</h2><p class="fx-muted">${DL('Check your connection and try again.', 'اتصال خود را بررسی و دوباره تلاش کنید.')}</p><div class="fx-row"><button type="button" class="fx-btn" data-dx-retry>${DL('Try again', 'تلاش مجدد')}</button></div></section>`;
    return `<p class="fx-muted dx-wait">${DL('Loading the catalog…', 'در حال بارگذاری آرشیو…')}</p>`;
  }
  function home() {
    const sc = typeof fxSiteContent !== 'undefined' ? fxSiteContent.page('discover', DL('Discover', 'پرسه')) : {title: 'Discover', intro: ''};
    const movsN = C.groups.filter(g => g.kind === 'movement').length;
    const erasN = C.groups.filter(g => g.kind === 'period').length;
    const countriesN = C.countries.length;
    const sub = sc.intro ? esc(sc.intro) : DL(
      `${num(C.films.length)} hand-indexed films across ${movsN} movements, ${erasN} eras, and ${countriesN} countries.`,
      `${fmtN(C.films.length)} فیلم نمایه‌شده در ${fmtN(movsN)} جریان، ${fmtN(erasN)} دوره و ${fmtN(countriesN)} کشور.`
    );
    return `<header class="dx-top-head"><div class="dx-top-copy"><h1 class="dx-main-title">${esc(sc.title)}</h1><p class="dx-lede">${sub}</p></div>${search()}</header><div class="dx-dyn">${homeBody()}</div>`;
  }
  const gurl = g => '/discover/' + (g.kind === 'period' ? 'era' : 'movement') + '/' + g.id;
  const lensName = l => l && l.id === 'gems' ? DL('Hidden Gems', 'کمتر دیده‌شده‌ها') : (l ? l.name : '');
  let edition, loading, feature, directory, limit=60;
  function refreshFrame() {
    const slot=root?.querySelector('[data-focus-slot]');
    if (!slot) return;
    if (!feature) {
      slot.innerHTML=link('/discover/all','Browse all films','fx-link');
      return;
    }
    const active=document.activeElement;
    const index=[...slot.querySelectorAll('a,button')].indexOf(active);
    slot.innerHTML=InFocus.render(feature,o.home);
    if (index>=0) slot.querySelectorAll('a,button')[index]?.focus({preventScroll:true});
  }
  function programme() {
    if (edition===undefined && !loading) {
      loading=CloudSync.editorial('/in-focus').then(result=>{
        edition=result.ok ? result.j.programme : null;
      }).catch(()=>{edition=null;}).finally(()=>{
        loading=null;
        if (root?.querySelector('[data-focus-slot]')) {
          feature=InFocus.resolve(C,edition) || InFocus.resolve(C,InFocus.automatic(C));
          refreshFrame();
        }
      });
    }
    feature=edition===undefined ? null : InFocus.resolve(C,edition) || InFocus.resolve(C,InFocus.automatic(C));
    return `<section class="dx-layer dx-curated-band">
      ${Programmes.available() ? `<div class="dx-four-band"><div class="dx-sh"><div><small class="hm-kicker">${DL('Curated Programmes', 'برنامه‌های دست‌چین‌شده')}</small><h2>${DL('Four in Focus', 'مسیرهای چهارفیلمه')}</h2></div>${link('/discover?section=series', DL('All 5 programmes →', 'هر ۵ برنامه ←'), 'dx-more-link')}</div>${Programmes.teaser(3)}</div>` : ''}
      <div class="dx-infocus-wrap"><div class="dx-sh"><div><small class="hm-kicker">${DL('Curated Discovery', 'در کانون')}</small><h2>${DL('In Focus', 'در کانون')}</h2></div>${CloudSync.me()?.owner ? link('/admin/editorial/in-focus','Curate In Focus','dx-more-link') : link('/discover/shelf', DL('The Shelf · After dark →', 'قفسه · After dark ←'), 'dx-more-link')}</div>
      <div data-focus-slot>${feature ? InFocus.render(feature,o.home) : `<p role="status">${DL('Loading In Focus…', 'در حال بارگذاری…')}</p>`}</div></div></section>`;
  }
  function personal() {
    const mk=U.marks(WL), prefs=Repertory.feedback(C);
    const sections=Recommendations.selections(C,mk,prefs);
    const seenIds=new Set();
    const picks=[];
    for (const sec of sections) {
      for (const r of sec.rows) {
        if (r.film && !seenIds.has(r.film.tm)) {
          seenIds.add(r.film.tm);
          picks.push(r.film);
          if (picks.length===6) break;
        }
      }
      if (picks.length===6) break;
    }
    return `<section class="dx-layer dx-foryou-band">
      <div class="dx-sh">
        <div><small class="hm-kicker">${DL('Personal Discovery', 'پیشنهاد برای شما')}</small><h2>${DL('For You', 'برای شما')}</h2></div>
        ${link('/discover?section=you', DL('See all recommendations →', 'همه‌ی پیشنهادها ←'), 'dx-more-link')}
      </div>
      ${picks.length ? `<ul class="dx-foryou-grid" aria-label="${DL('Recommended for you', 'پیشنهاد برای شما')}">${picks.map(f => {
        const dir = (f.d || []).map(i => C.dirs[i]).filter(Boolean)[0] || '';
        return `<li><a class="dx-fy-card" href="${esc(fxNav.film(f))}" data-app>
          <span class="dx-fy-pos">${U.poster(f, 'w342')}</span>
          <b class="dx-fy-t"><bdi dir="ltr">${esc(f.t)}</bdi></b>
          <small class="dx-fy-m"><bdi dir="ltr">${esc(dir)}${dir && f.y ? ' · ' : ''}${f.y || ''}</bdi></small>
        </a></li>`;
      }).join('')}</ul>` : ''}
    </section>`;
  }
  function doorsGrid(n) {
    const lenses = C.lenses.filter(l => n.lens.get(l.i));
    return `<section class="dx-layer dx-doors-band">
      <div class="dx-sh">
        <div><small class="hm-kicker">${DL('Collections · 9 Doors', 'مجموعه‌ها · ۹ دروازه')}</small><h2>${DL('Where to start', 'از کجا شروع کنیم')}</h2></div>
        <div class="dx-quick-jumps">${link('/discover?section=waves', DL('Movements &amp; Eras', 'جریان‌ها و دوره‌ها'))}<span>·</span>${link('/discover?section=makers', DL('Filmmakers', 'فیلم‌سازان'))}<span>·</span>${link('/discover?section=countries', DL('World Cinema →', 'سینمای جهان ←'))}</div>
      </div>
      <ul class="dx-doors-v2">${lenses.map(l => `<li><a class="dx-door-card${l.id === 'gems' ? ' is-gems' : ''}" href="/discover/collection/${esc(l.id)}" data-app>
        <span class="dx-door-k">${esc(l.door)}</span>
        <span class="dx-door-row"><b>${esc(lensName(l))}</b><small>${filmsN(n.lens.get(l.i))}</small></span>
        <span class="dx-door-d">${esc(l.desc)}</span>
      </a></li>`).join('')}</ul>
    </section>`;
  }
  function filmmakers(query='') {
    if (!directory) {
      const counts=new Map();
      for (const f of C.films) for (const i of f.d) counts.set(i,(counts.get(i)||0)+1);
      directory=[...counts].map(([i,n])=>({name:C.dirs[i],key:norm(C.dirs[i]),n})).sort((a,b)=>a.name.localeCompare(b.name,'en'));
    }
    const matches=directory.filter(d=>d.key.includes(query));
    return `<p role="status" class="dx-count">${fmtN(matches.length)} ${DL('filmmakers', 'فیلم‌ساز')}${matches.length>limit?' · ' + DL('Showing the first '+limit+'. Type to narrow the list.', 'نمایش '+fmtN(limit)+' مورد نخست؛ برای فیلتر کردن تایپ کنید.'):''}</p>
      <ul class="dx-list">${matches.slice(0,limit).map(d=>'<li>'+link(InFocus.directorUrl(C,d.name),`<b dir="ltr">${esc(d.name)}</b> <span class="dx-n">${fmtN(d.n)}</span>`)+'</li>').join('')}</ul>
      ${matches.length>limit ? `<button type="button" class="fx-btn" data-makers-more>${DL('Show more filmmakers', 'نمایش فیلم‌سازان بیشتر')}</button>` : ''}`;
  }
  const chName = k => ({
    picks: DL('Collections', 'مجموعه‌ها'),
    waves: DL('Movements', 'جریان‌ها'),
    countries: DL('World Cinema', 'سینمای جهان'),
    makers: DL('Filmmakers', 'فیلم‌سازان'),
    themes: DL('Themes', 'موضوع‌ها'),
    eras: DL('Eras', 'دوره‌ها'),
    decades: DL('Decades', 'دهه‌ها'),
    genres: DL('Genres & Forms', 'ژانر و فرم'),
    recent: DL('New & Popular', 'تازه و پرطرفدار'),
  }[k] || k);
  function homeBody() {
    const n = C.n;
    const available = channels.filter(([k]) => {
      if (k === 'themes') return C.tags.length || (C.themes || []).some(t => n.theme.get(t.i) > 0);
      if (k === 'eras') return C.groups.some(g => g.kind === 'period' && n.group.get(g.i));
      return true;
    });
    const back=link('/discover', DL('Discover', 'پرسه'), 'fx-link fx-bk');
    if (channel==='you') return back+'<h2 class="dx-sub-h2">'+DL('For You', 'پیشنهاد برای شما')+'</h2>'+Recommendations.forYou(C,U.marks(WL))+attr();
    if (channel==='series') return back+Programmes.html(run)+attr();
    if (!available.some(([k]) => k === channel)) channel = 'picks';
    const index = `<nav class="dx-index" aria-label="${DL('Explore the catalog', 'گشت‌وگذار در آرشیو')}">
      ${available.map(([k]) => `<button type="button" data-channel="${k}" aria-pressed="${channel === k}">${chName(k)}</button>`).join('')}
      ${link('/popular', DL('Popular', 'محبوب‌ترین‌ها'))}
      ${link('/discover/all', DL('All films →', 'همه‌ی فیلم‌ها ←'))}</nav>`;
    const landing=channel==='picks';
    if (landing) {
      return personal() + doorsGrid(n) + `<section class="dx-layer dx-open-band">
        <div class="dx-sh"><div><small class="hm-kicker">${DL('Open Archive', 'آرشیو باز')}</small><h2>${DL('Explore by Movement, Era &amp; Country', 'گشت‌وگذار بر اساس جریان، دوره و کشور')}</h2></div></div>
        ${index}
      </section>` + programme() + `<nav class="dx-cross" aria-label="${DL('More ways to explore', 'مسیرهای دیگر')}">
        ${link('/popular', DL('Popular on TVC15', 'محبوب‌ترین‌ها در TVC15'))}${link('/discover/shelf', DL('The Shelf', 'قفسه'))}
        ${link('/discover?section=series', DL('Four in Focus', 'مسیرهای چهارفیلمه'))}${link('/editorial', DL('Editorial', 'نوشته‌ها'))}</nav>` + attr();
    }
    return back + `<section class="dx-layer dx-open-band">
      <div class="dx-sh"><div><small class="hm-kicker">${DL('Open Archive', 'آرشیو باز')}</small><h2>${chName(channel)}</h2></div></div>
      ${index}
      <div class="dx-section">${section(n)}</div></section>
      <nav class="dx-cross" aria-label="${DL('More ways to explore', 'مسیرهای دیگر')}">
        ${link('/popular', DL('Popular on TVC15', 'محبوب‌ترین‌ها در TVC15'))}${link('/discover/shelf', DL('The Shelf', 'قفسه'))}
        ${link('/discover?section=series', DL('Four in Focus', 'مسیرهای چهارفیلمه'))}${link('/editorial', DL('Editorial', 'نوشته‌ها'))}</nav>` + attr();
  }
  function tagsOf(axis) {
    return C.tags.filter(t=>t.axis===axis && t.count).sort((a,b)=>a.name.localeCompare(b.name,'en'));
  }
  function facets() {
    if (!C.tags.length) return '';
    return `<section class="fx-card dx-sec rc-index"><h2>Explore by theme and style</h2>
      <p class="fx-muted">Follow a single thread, or open Filters to combine several.</p>
      ${AXES.map(axis=>{
        const tags=tagsOf(axis);
        return tags.length ? `<details class="rc-tags" name="facet"><summary>${esc(C.axes[axis])}</summary>
          <div class="dx-chips">${tags.map(t=>link('/discover/'+axis+'/'+t.id,esc(t.name),'dx-chip')).join('')}</div></details>` : '';
      }).join('')}</section>`;
  }
  function section(n) {
    if (channel==='recent') return freshRow(U.marks(WL));
    if (channel==='makers') return `<section class="dx-sec"><h2>${DL('Filmmakers', 'فیلم‌سازان')}</h2>
      <input type="search" class="dx-find" data-maker-find aria-label="${DL('Find a filmmaker', 'جستجوی فیلم‌ساز')}" placeholder="${DL('Find a filmmaker…', 'جستجوی فیلم‌ساز…')}">
      <div data-directory>${filmmakers()}</div></section>`;
    if (channel === 'picks') return doorsGrid(n);
    // themes: what films are about; one in season comes first
    const today = new Date().toISOString().slice(0, 10), ths = (C.themes || []).filter(t => (n.theme.get(t.i) || 0) > 0)
      .sort((a, b) => U.inSeason(b, today) - U.inSeason(a, today) || a.name.localeCompare(b.name, 'en'));
    if (channel === 'themes') return facets() + `<section class="fx-card dx-sec"><h2>Collections by subject</h2><p class="fx-muted">Follow a subject, a setting or a season across films.</p><div class="dx-chips">${ths.map(t => link('/discover/theme/' + t.id, esc(t.name), 'dx-chip' + (U.inSeason(t, today) ? ' dx-season' : ''))).join('')}</div></section>`;
    const filter = name => `<input class="dx-find" type="search" placeholder="Find a ${name}…" aria-label="Find a ${name}" data-channel-find><p hidden class="fx-muted" data-channel-empty>No matches in this section.</p>`;
    const row = g => `<li>${link(gurl(g), `<b>${esc(g.name)}</b><span class="dx-yrs">${g.from}–${g.to >= new Date().getFullYear() ? 'now' : g.to}</span><span class="dx-n">${num(n.group.get(g.i))}</span>`)}</li>`;
    const movs = C.groups.filter(g => g.kind === 'movement' && n.group.get(g.i)).sort((a, b) => a.from - b.from || a.to - b.to);
    let h = `<section class="fx-card dx-sec"><h2>Movements</h2><p class="fx-muted">Follow a movement from its landmarks to the films that rarely make the retrospectives.</p>${filter('movement')}`;
    ERAS.forEach(([from], k) => {
      const to = k + 1 < ERAS.length ? ERAS[k + 1][0] : 1e4, these = movs.filter(g => g.from >= from && g.from < to);
      if (these.length) h += `<h3 class="dx-era">${ERAS[k][1]}</h3><ul class="dx-list">${these.map(row).join('')}</ul>`;
    });
    if (channel === 'waves') return h + '</section>';
    const eras = C.groups.filter(g => g.kind === 'period' && n.group.get(g.i)).sort((a, b) => a.from - b.from);
    if (channel === 'eras') return `<section class="fx-card dx-sec"><h2>Eras and Golden Ages</h2><p class="fx-muted">Explore the years that shaped a national cinema.</p><ul class="dx-list">${eras.map(row).join('')}</ul></section>`;
    if (channel === 'countries') {
      const countries = [...n.country].sort(([a],[b]) => C.cnames[a].localeCompare(C.cnames[b], 'en'));
      return `<section class="fx-card dx-sec"><h2>National Cinemas</h2>${filter('country')}<div class="dx-chips">${countries.map(([c,k]) => link('/discover/country/' + C.countries[c].toLowerCase(), `${esc(C.cnames[c])} <span>${num(k)}</span>`, 'dx-chip')).join('')}</div></section>`;
    }
    const decs = [...n.decade.entries()].sort((a, b) => a[0] - b[0]);
    if (channel === 'decades') return `<section class="fx-card dx-sec"><h2>Decades</h2><div class="dx-chips">${decs.map(([d, k]) => link('/discover/decade/' + d + 's', `${d}s <span>${num(k)}</span>`, 'dx-chip')).join('')}</div></section>`;
    const gs = [...n.genre.entries()].filter(([g]) => C.gname[g]).sort((a, b) => C.gname[a[0]].localeCompare(C.gname[b[0]], 'en'));
    const forms=tagsOf('form');
    return (forms.length ? `<section class="dx-sec"><h2>Forms</h2><div class="dx-chips">${forms.map(t=>link('/discover/form/'+t.id,esc(t.name),'dx-chip')).join('')}</div></section>` : '') + `<section class="fx-card dx-sec"><h2>Genres</h2><div class="dx-chips">${gs.map(([g, k]) => link('/discover/genre/' + gslug(g), esc(C.gname[g]), 'dx-chip')).join('')}</div></section>`;
  }
  const attr = () => `<p class="fx-muted dx-attr">Film data and posters from TMDB. This product uses the TMDB API but is not endorsed or certified by TMDB.${C && C.built ? ' Catalog updated ' + esc(U.longDay(C.built)) + '.' : ''}</p>`;
  function browseHeader() {
    const pr = st.primary && st.f[st.primary] != null ? st.primary : DIMS.find(d => st.f[d] != null) || '';
    let eye = 'The catalog', title = st.q && !pr ? 'Search' : 'All films', desc = '';
    if (pr==='maker') { eye='Filmmaker'; title=C.dirs[st.f.maker]; }
    else if (AXES.includes(pr)) { eye = C.axes[pr]; title = label(pr,st.f[pr]); }
    else if (pr === 'group') { const g = C.groups[st.f.group]; eye = (g.kind === 'period' ? 'Era' : 'Movement') + ', ' + g.from + '–' + (g.to >= new Date().getFullYear() ? 'now' : g.to); title = g.name; desc = g.desc; }
    else if (pr === 'lens') { const l = C.lenses[st.f.lens]; eye = l.door || 'Collection'; title = lensName(l); desc = l.desc; }
    else if (pr === 'theme') { const t = C.themes[st.f.theme]; eye = 'Theme'; title = t.name; desc = t.desc; }
    else if (pr === 'country') { eye = 'National cinema'; title = 'Cinema of ' + C.cnames[st.f.country]; }
    else if (pr === 'decade') { eye = 'Decade'; title = 'The ' + st.f.decade + 's'; }
    else if (pr === 'genre') { eye = 'Genre'; title = C.gname[st.f.genre]; }
    else if (pr === 'len') { eye = 'Length'; title = label('len', st.f.len); }
    return `<header class="fx-head dx-head"><div class="fx-hrow">${link('/discover', 'Discover', 'fx-link fx-bk')}${link('/discover?section=you','For You','fx-link')}</div>
      <div class="fx-eye">${esc(eye)}</div><h1 class="fx-h1 dx-h1">${esc(title)}</h1>${desc ? `<p class="dx-lede">${esc(desc)}</p>` : ''}</header>`;
  }
  function browse() {
    return `${browseHeader()}${search()}<div class="dx-dyn">${tools()}${attr()}</div>`;
  }
  // the filters, the sort and the results; redrawn on their own while you type, so the search box keeps focus
  // Summarise only the currently visible set. Never infer a school or
  // nationality from a director's name, or a subject from the film title.
  function context(R,nf) {
    if (nf!==1 || st.q || R.list.length<3) return '';
    const counts=new Map();
    const national=st.f.country!=null || st.f.decade!=null;
    const directors=st.f.group!=null || st.f.lens!=null;
    for (const f of R.list) {
      const keys=national ? f.m : directors ? f.d : f.tags;
      for (const i of keys) {
        if (!national && !directors && st.f[C.tags[i].axis]!=null) continue;
        counts.set(i,(counts.get(i)||0)+1);
      }
    }
    const related=[...counts].filter(([,n])=>n>=2).sort((a,b)=>b[1]-a[1]).slice(0,4);
    const heading=national ? 'Movements and eras' : directors ? 'Filmmakers' : 'Related themes and styles';
    const connections=related.map(([i])=>{
      if (national) return link(gurl(C.groups[i]),esc(C.groups[i].name));
      if (directors) return link(InFocus.directorUrl(C,C.dirs[i]),esc(C.dirs[i]));
      const t=C.tags[i];
      return link('/discover/'+t.axis+'/'+t.id,esc(t.name));
    });
    const first=R.list.filter(f=>f.cn[0]>0 && !R.mk.seen(f)).sort((a,b)=>a.cn[0]-b.cn[0])[0];
    const start=first && st.sort===defaultSort() ? `<p class="dx-start">Where to begin ·
      ${link(fxNav.film(first),esc(first.t),'fx-link')} ${first.y||''}
      <small>No. ${first.cn[0]} in the 2022 Sight and Sound critics’ poll</small></p>` : '';
    return start+(connections.length ? `<nav class="dx-related" aria-label="${heading}"><b>${heading}</b>${connections.join('')}</nav>` : '');
  }
  let viewMode = 'grid';
  try { if (sessionStorage.getItem('tvc15:dx-view') === 'list') viewMode = 'list'; } catch {}
  function filmRow(f, mk) {
    const dir = (f.d || []).map(i => C.dirs[i]).filter(Boolean).join(', ');
    const country = (f.c || []).slice(0, 2).map(i => C.cnames[i]).filter(Boolean).join(' · ');
    const seen = mk.seen(f), wl = mk.wl(f);
    const badge = seen ? '<span class="dx-fstat seen">Seen</span>' : wl ? '<span class="dx-fstat wl">Watchlist</span>' : '';
    const bits = [f.y || '', country, f.rt ? U.hm(f.rt) : ''].filter(Boolean);
    return `<li><a class="dx-frow" href="${esc(fxNav.film(f))}" data-app>
      <span class="dx-fthumb">${U.poster(f, 'w92')}</span>
      <span class="dx-fmain"><b dir="auto">${esc(f.t)}</b>${dir ? `<small>${esc(dir)}</small>` : ''}</span>
      <span class="dx-fmeta">${bits.map(b => `<span>${esc(String(b))}</span>`).join('')}</span>
      ${badge}
    </a></li>`;
  }
  function tools() {
    const R = compute(), nf = DIMS.filter(d => st.f[d] != null).length;
    let h = context(R,nf)+`<div class="dx-bar"><button type="button" class="dx-fbtn" data-dx-filters aria-expanded="${st.fOpen}">Filters${nf ? `<span>${nf}</span>` : ''}</button>
      <label class="dx-sort"><span>Sort by</span><select data-dx-sort aria-label="Sort by">${SORTS.map(([k, n]) => `<option value="${k}"${st.sort === k ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
      ${st.sort === 'shuffle' ? '<button type="button" class="fx-link" data-dx-shuffle>Shuffle again</button>' : ''}
      <div class="dx-vtoggle" role="group" aria-label="Results layout">
        <button type="button" data-dx-view="grid" aria-pressed="${viewMode === 'grid'}" title="Poster grid"><svg viewBox="0 0 16 16" aria-hidden="true"><rect x="1.5" y="1.5" width="5" height="5" rx=".75"/><rect x="9.5" y="1.5" width="5" height="5" rx=".75"/><rect x="1.5" y="9.5" width="5" height="5" rx=".75"/><rect x="9.5" y="9.5" width="5" height="5" rx=".75"/></svg><span>Grid</span></button>
        <button type="button" data-dx-view="list" aria-pressed="${viewMode === 'list'}" title="Editorial list"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 3.5h12M2 8h12M2 12.5h12"/></svg><span>List</span></button>
      </div></div>
      <div class="dx-hides"><button type="button" class="dx-tog" data-dx-hide="s" aria-pressed="${R.hs}">Hide watched</button><button type="button" class="dx-tog" data-dx-hide="w" aria-pressed="${R.hw}">Hide watchlist</button></div>`;
    if (st.fOpen) h += panel(R);
    const chips = DIMS.filter(d => st.f[d] != null).map(d => `<button type="button" class="fx-chip" data-dx-rm="${d}" aria-label="Remove filter: ${esc(label(d, st.f[d]))}">${esc(label(d, st.f[d]))}<i aria-hidden="true">×</i></button>`);
    if (chips.length) h += `<div class="dx-active">${chips.join('')}${chips.length > 1 ? '<button type="button" class="fx-link" data-dx-clear>Clear all</button>' : ''}</div>`;
    const hid = [R.hidS ? num(R.hidS) + ' watched' : '', R.hidW ? num(R.hidW) + ' on your watchlist' : ''].filter(Boolean);
    h += `<p class="dx-count"><b>${filmsN(R.list.length)}</b>${hid.length ? `<span>, ${hid.join(' and ')} hidden</span>` : ''}</p>`;
    if (!R.list.length && st.q && !DIMS.some(d => st.f[d] != null) && !R.hidS && !R.hidW) h += `<p class="fx-muted dx-none">Nothing in the catalog matches “${esc(st.q)}”.</p>`;
    else if (!R.list.length) h += `<div class="fx-blank"><p class="fx-muted dx-none">Nothing matches all of these. Remove a filter${R.hs || R.hw ? ' or show the films you’ve hidden' : ''} to see more.</p></div>`;
    else h += viewMode === 'list'
      ? `<ul class="dx-flist">${R.list.slice(0, st.n).map(f => filmRow(f, R.mk)).join('')}</ul>`
      : `<ul class="dx-grid">${R.list.slice(0, st.n).map(f => U.cell(f, R.mk)).join('')}</ul>`;
    if (R.list.length > st.n) h += `<div class="dx-more"><button type="button" class="fx-btn" data-dx-more>Show more</button><span class="fx-muted">${num(st.n)} of ${num(R.list.length)}</span></div>`;
    return h + beyond(R);
  }
  function panel(R) {
    const sel = (dim, any, opts) => {
      const cur = st.f[dim], cn = R.counts(dim);
      const op = ([v, n]) => { const k = cn.get(v) || 0; return k || v === cur ? `<option value="${esc(v)}"${v === cur ? ' selected' : ''}>${esc(n)} (${num(k)})</option>` : ''; };
      const body = typeof opts === 'function' ? opts(op) : opts.map(op).join('');
      return `<label class="dx-f"><span>${any[0]}</span><select data-dx-f="${dim}"><option value="">${any[1]}</option>${body}</select></label>`;
    };
    const groups = kind => C.groups.filter(g => g.kind === kind).sort((a, b) => a.from - b.from).map(g => [g.i, g.name]);
    const og = (name, list) => list ? `<optgroup label="${name}">${list}</optgroup>` : '';
    let h = '<div class="dx-panel">';
    h += sel('lens', ['Collection', 'Any collection'], C.lenses.map(l => [l.i, lensName(l)]));
    h += sel('group', ['Movement or era', 'Any movement or era'], op => og('Movements', groups('movement').map(op).join('')) + og('Eras and golden ages', groups('period').map(op).join('')));
    if ((C.themes || []).length) h += sel('theme', ['Theme', 'Any theme'], C.themes.map(t => [t.i, t.name]).sort((a, b) => a[1].localeCompare(b[1], 'en')));
    h += sel('country', ['Country', 'Any country'], C.countries.map((c, i) => [i, C.cnames[i]]).sort((a, b) => a[1].localeCompare(b[1], 'en')));
    h += sel('genre', ['Genre', 'Any genre'], Object.keys(C.gname).map(Number).map(g => [g, C.gname[g]]).sort((a, b) => a[1].localeCompare(b[1], 'en')));
    h += sel('decade', ['Decade', 'Any decade'], [...C.n.decade.keys()].sort((a, b) => b - a).map(d => [d, d + 's']));
    h += sel('len', ['Length', 'Any length'], LENGTHS.map(l => [l[0], l[1]]));
    if (C.tags.length) {
      h += '<h3 class="rc-filter-label">Theme and style</h3>';
      for (const axis of AXES) {
        const opts=tagsOf(axis).map(t=>[t.i,t.name]);
        if (opts.length) h += sel(axis,[C.axes[axis],'Any'],opts);
      }
    }
    return h + '</div>';
  }
  function partial() {
    const dyn = root && root.querySelector('.dx-dyn');
    if (!dyn) { if (redraw) redraw(); return; }
    const trigger=document.activeElement;
    const selector=['data-dx-filters','data-dx-hide','data-dx-more','data-dx-shuffle'].find(k=>trigger?.hasAttribute(k));
    if (st.page==='browse') {
      const header=root.querySelector('.dx-head');
      if (header) header.outerHTML=browseHeader();
    }
    dyn.innerHTML = st.page === 'home' ? homeBody() : tools() + attr();
    if (selector) (dyn.querySelector('['+selector+'="'+trigger.getAttribute(selector)+'"]') || dyn.querySelector('[data-dx-filters]'))?.focus({preventScroll:true});
  }

  return {
    id: 'discover', label: {en: 'Discover', fa: 'Discover'}, end: true,
    view() {
      if (!ready()) return `<header class="fx-head dx-head"><div class="fx-hrow"><h1 class="fx-h1">Discover</h1></div></header>` + waiting();
      return st.page === 'browse' ? browse() : home();
    },
    url, fromUrl, refreshFrame,
    click(b, render) {
      const d = b.dataset;
      if (b.hasAttribute('data-dx-retry')) { U.retry(); render(); return true; }
      if (!C) return false;
      if (Recommendations.click(b,partial)) return true;
      if (d.dxRm) {
        delete st.f[d.dxRm];
        if (st.primary===d.dxRm) st.primary='';
        st.n=PAGE; partial(); keep();
        root.querySelector('[data-dx-filters]')?.focus({preventScroll:true});
        return true;
      }
      if (b.hasAttribute('data-dx-clear')) { st.f = {}; st.primary = ''; st.n = PAGE; partial(); keep(); return true; }
      if (d.dxHide) { const H = hides(), on = !H.includes(d.dxHide), nx = (on ? H + d.dxHide : H.replace(d.dxHide, '')).split('').sort().join(''); Store.set('cfg:dxh', nx || null); st.n = PAGE; partial(); return true; }
      if (b.hasAttribute('data-dx-filters')) { st.fOpen = !st.fOpen; partial(); return true; }
      if (b.hasAttribute('data-dx-more')) { st.n += PAGE * 2; partial(); keep(); return true; }
      if (b.hasAttribute('data-dx-shuffle')) { st.seed = (st.seed * 7 + 13) % 100003; partial(); return true; }
      if (d.dxView && (d.dxView === 'grid' || d.dxView === 'list')) {
        if (viewMode !== d.dxView) {
          viewMode = d.dxView;
          try { sessionStorage.setItem('tvc15:dx-view', viewMode); } catch {}
          partial();
        }
        return true;
      }
      if (b.hasAttribute('data-makers-more')) {
        const list=root.querySelector('[data-directory]'), previous=limit;
        limit+=60;
        list.innerHTML=filmmakers(norm(root.querySelector('[data-maker-find]').value));
        list.querySelectorAll('a')[previous]?.focus();
        return true;
      }
      if (d.runAdd) { Programmes.add(d.runAdd); partial(); return true; }
      if (d.channel && channels.some(([k]) => k === d.channel)) {
        if (channel===d.channel) return true;
        run = ''; channel = d.channel;
        fxNav.note(url());
        partial();
        const tab=root.querySelector('[data-channel][aria-pressed="true"]');
        tab?.focus({preventScroll:true});
        // Keep current scroll position stable when switching Archive tabs
        return true;
      }
      return false;
    },
    // the search box filters as you type; the dropdowns apply at once
    attach(el, render) {
      root = el; redraw = render;
      el.addEventListener('input', e => {
        if (e.target.matches('[data-maker-find]')) {
          limit=60;
          el.querySelector('[data-directory]').innerHTML=filmmakers(norm(e.target.value));
          return;
        }
        if (e.target.matches('[data-channel-find]')) {
          const section = e.target.closest('.dx-section'), query = norm(e.target.value);
          let count = 0;
          for (const item of section.querySelectorAll('.dx-list li, .dx-chip')) {
            item.hidden = !norm(item.textContent).includes(query);
            if (!item.hidden) count++;
          }
          for (const heading of section.querySelectorAll('.dx-era')) {
            heading.hidden = !heading.nextElementSibling.querySelector('li:not([hidden])');
          }
          section.querySelector('[data-channel-empty]').hidden = !!count;
          return;
        }
        const q = e.target.closest && e.target.closest('[data-dx-q]'); if (!q || !C) return;
        clearTimeout(qt);
        qt = setTimeout(() => {
          st.q = q.value.slice(0, 80); st.n = PAGE; askSearch(st.q.trim());
          // typing on the front page turns it into a search of everything: a new step in history, then the address keeps up
          if (st.page === 'home' && st.q) { st.page = 'browse'; st.f = {}; st.primary = ''; partial(); if (typeof fxNav !== 'undefined') fxNav.note(url()); return; }
          partial(); keep();
        }, 140);
      });
      el.addEventListener('change', e => {
        const s = e.target; if (!s.matches || !C) return;
        if (s.matches('[data-dx-sort]')) { st.sort = SORTS.some(x => x[0] === s.value) ? s.value : 'rec'; st.n = PAGE; }
        else if (s.matches('[data-dx-f]')) { const dim = s.dataset.dxF; if (!DIMS.includes(dim)) return; if (s.value === '') { delete st.f[dim]; if (st.primary === dim) st.primary = ''; } else st.f[dim] = dim === 'len' ? s.value : +s.value; st.n = PAGE; }
        else return;
        const key = s.matches('[data-dx-sort]') ? '[data-dx-sort]' : '[data-dx-f="' + s.dataset.dxF + '"]';
        partial(); keep();
        const again = el.querySelector(key); if (again) again.focus({preventScroll: true});
      });
      el.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches && e.target.matches('[data-dx-q]')) { e.preventDefault(); e.target.blur(); } });
    },
  };
}
