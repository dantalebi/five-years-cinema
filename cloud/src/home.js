// One shared programme, followed by the member's channel and club activity.
// The owner preview uses the same rendering functions with an isolated draft.
function fxHome(o) {
  const U = fxCat, esc = U.esc;
  const L = (en, fa) => typeof fxLocale !== 'undefined' ? fxLocale.t(en, fa) : en;
  const FR = o.FR || null;
  const stars = r => { const n = Math.max(0, Math.min(10, Math.round(+r || 0))); return n ? '★'.repeat(Math.floor(n / 2)) + (n % 2 ? '½' : '') : ''; };
  const okPoster = p => typeof p === 'string' && /^https:\/\/image\.tmdb\.org\/t\/p\/w\d+\/[A-Za-z0-9._-]+$/.test(p);
  const small = p => p.replace(/\/w\d+\//, '/w154/');
  const today = Personal.localDay;
  const filmHref = f => fxNav.film({slug: f.slug || (typeof f.l === 'string' ? f.l : ''), tm: +f.tm || 0, t: U.bare(String(f.t || '')), y: +f.y || 0});
  const ago = w => {
    if (!/^\d{4}-\d\d-\d\d$/.test(w || '')) return '';
    const days = Math.round((Date.parse(today()) - Date.parse(w)) / 864e5);
    return days <= 0 ? 'Today' : days === 1 ? 'Yesterday' : days < 7 ? days + ' days ago' : new Intl.DateTimeFormat('en-US', {month: 'short', day: 'numeric'}).format(new Date(w + 'T12:00:00'));
  };
  const sec = (cls, title, link, body) => `<section class="fx-card hm-sec ${cls}"><div class="hm-sh"><h2>${title}</h2>${link || ''}</div>${body}</section>`;
  const more = (href, label) => `<a class="fx-link hm-more" href="${esc(href)}" data-app>${label}</a>`;
  // the side column's width; focus.css shows the column from the same width
  const WIDE = typeof matchMedia === 'function' ? matchMedia('(min-width: 900px)') : null;
  const wide = () => !!(WIDE && WIDE.matches);
  if (WIDE && WIDE.addEventListener) WIDE.addEventListener('change', () => { if (o.redraw && document.querySelector('.hm, .hm-side')) o.redraw(); });

  // your diary, worked out once and kept a moment (Home is drawn again on every click)
  let memo = null;
  const invalidate = () => { memo = null; selection = null; };
  Store.onChange(invalidate);
  Store.onLocalChange(invalidate);
  function diary() {
    if (memo && memo.D === window.D) return memo;
    const D = window.D || {F: [], W: [], WM: []}, S = Store.data;
    const list = typeof fxDiary === 'function' ? fxDiary(D, S) : [];
    memo = {list, D};
    return memo;
  }

  function friends() {
    if (!FR) return '';
    const rows = FR.recent ? FR.recent(3) : null;  // three on Home; All activity has the rest
    if (!rows?.length) return '';
    const av = e => typeof fxAvatar === 'function' ? fxAvatar(e.u, e.n, e.a, 's') : '';
    return sec('hm-fr', 'Following', more('/activity', 'All activity'), `<ul class="hm-feed">${rows.map(e => {
      e = U.illustrated(e);
      const href = filmHref(e), title = U.bare(String(e.t));
      return `<li><a class="hm-fpos" href="${esc(href)}" data-app aria-hidden="true" tabindex="-1">${okPoster(e.p) ? `<img src="${esc(small(e.p))}" alt="" loading="lazy">` : ''}</a>`
        + `<div class="hm-fb"><div class="hm-fw"><a href="/u/${esc(e.u)}">${av(e)}<b dir="auto">${esc(e.n || '@' + e.u)}</b></a>${e.id ? `<a class="hm-fwhen" href="/u/${esc(e.u)}#${esc(e.id)}">${esc(ago(e.w))}</a>` : `<span>${esc(ago(e.w))}</span>`}</div>`
        + `<a class="hm-ft" href="${esc(href)}" data-app dir="auto">${esc(title)}${e.y ? ` <span>${esc(e.y)}</span>` : ''}</a>`
        + (() => { const m = `${e.r ? `<span class="fp-st">${stars(e.r)}</span>` : ''}${e.h ? '<i class="fx-ico lk" title="Liked"></i>' : ''}${e.rw ? '<i class="fx-ico rw" title="Rewatch"></i>' : ''}${e.rv ? '<i class="fx-ico rv" title="Review"></i>' : ''}`;
          return m && e.id ? `<a class="hm-fm" href="/u/${esc(e.u)}#${esc(e.id)}" aria-label="${esc((e.n || '@' + e.u) + '’s entry')}">${m}</a>` : `<div class="hm-fm">${m}</div>`; })() + (e.rx && !e.sp && e.id ? `<a class="hm-excerpt" dir="auto" href="/u/${esc(e.u)}#${esc(e.id)}">${esc(e.rx)}</a>` : '') + `</div></li>`;
    }).join('')}</ul>`);
  }

  // films you watched on this day in other years
  function dayHits() {
    const {list, D} = diary(), t = today(), md = t.slice(5), yr = t.slice(0, 4);
    return list.filter(e => e.date.slice(5) === md && e.date.slice(0, 4) < yr).slice(0, 3).map(e => ({e, yr: e.date.slice(0, 4), ago: +yr - +e.date.slice(0, 4),
      f: e.i != null ? {t: D.F[e.i][0], y: D.F[e.i][1], tm: D.F[e.i][16], slug: D.F[e.i][5]} : {t: (e.md || {}).t || e.t, y: (e.md || {}).y || e.y, tm: (e.md || {}).tm}}));
  }
  const dayLink = h => `<a href="${esc(filmHref(h.f))}" data-app dir="auto">${esc(U.bare(String(h.f.t)))}</a>`;
  function onThisDay(hits) {
    if (!hits.length) return '';
    return sec('hm-otd', L('On This Day', 'فلاش‌بک'), '', `<ul class="hm-days">${hits.map(h =>
      `<li><b>${h.yr}</b><span>${dayLink(h)}<small>${h.ago === 1 ? 'A year ago' : h.ago + ' years ago'}${h.e.r ? ` <span class="fp-st">${stars(h.e.r)}</span>` : ''}</small></span></li>`).join('')}</ul>`);
  }

  function cover(kind,title,href) {
    return `<a class="club-feature hm-cover" href="${esc(href)}">
      <span class="hm-chn"><span>${esc(kind)}</span> <b>${esc(title)}</b></span>
      <svg width="20" height="20" aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7"><path d="m7 4 6 6-6 6"/></svg></a>`;
  }
  const defaults = () => ({film:null, image:'', x:50, y:42, mobileX:50, mobileY:45, headline:'', intro:'', alt:'',
    films:[], title:'', articles:[], channel:'', pins:[], order:['films','editorial','channel']});
  const types = {'guest-picks':'Guest Picks', 'editors-picks':'Editor’s Picks', programme:'Programme', retrospective:'Retrospective', essay:'Essay'};
  const ident = '<span class="hm-ident" aria-hidden="true">' + FX_BRAND.BARS.map(c => `<i style="background:${c}"></i>`).join('') + '</span>';
  const kicker = label => `<div class="hm-kicker">${ident}${esc(label)}</div>`;
  const film = tm => tm && U.find({tm});
  const director = f => f.d.map(i => U.get().dirs[i]).join(', ');
  const credit = f => [director(f), f.y, f.rt && f.rt + ' min'].filter(Boolean).map(esc).join(' · ');
  const filmLink = f => `<a href="${esc(filmHref(f))}" class="hm-title"><bdi>${esc(f.t)}</bdi></a>`;

  // Never reuse an earlier member's data or an owner preview on the live page.
  let edition = null, selection = null, pending = null, loaded = 0, catalogueRequested = false;
  function refresh() {
    pending = null; edition = null; loaded = 0; selection = null;
  }
  function load() {
    if (!catalogueRequested && ['idle','loading'].includes(U.status())) {
      catalogueRequested = true;
      U.load().then(o.redraw, o.redraw);
    }
    if (pending || (loaded && Date.now() - loaded < 60000)) return;
    const request = pending = CloudSync.editorial('/home');
    request.then(result => {
      if (request !== pending) return;
      pending = null; loaded = Date.now();
      edition = result.ok ? result.j : {};
      selection = null;
      o.redraw();
    });
  }

  function channels(C, date = today()) {
    return C.groups.map(g => ({key:(g.kind === 'period' ? 'era/' : 'movement/') + g.id, name:g.name, kind:g.kind === 'period' ? 'An era' : 'A movement', has:f=>f.m.includes(g.i)}))
      .concat(C.lenses.map(l => ({key:'collection/' + l.id, name:l.name, kind:'A collection', has:f=>!!(f.l & (1 << l.i))})))
      .concat(C.themes.map(t => ({key:'theme/' + t.id, name:t.name, kind:U.inSeason(t,date) ? 'In season' : 'A theme', has:f=>f.th.includes(t.i)})));
  }

  // Window membership depends only on UTC, published references and the catalogue.
  const windowDays = 3, count = 8;
  const utcDay = () => new Date().toISOString().slice(0,10);
  function rotation(C, key, slot, blocked, previous) {
    const choices = channels(C,new Date(slot*windowDays*864e5).toISOString().slice(0,10));
    const fixed = choices.find(c=>c.key===key);
    const seasonal = slot%3===0 && choices.find(c=>c.kind==='In season');
    const start = slot*17 % (choices.length || 1);
    const order = [fixed,seasonal,...choices.slice(start),...choices.slice(0,start)];
    const prior = previous?.picks || [];
    const recent = new Set(prior.map(f=>f.tm));
    const recentDirectors = new Set(prior.flatMap(f=>f.d));
    let pool, channel;
    for (const c of order) {
      if (!c || (!fixed && [previous?.channel?.key,'collection/gems','collection/canon'].includes(c.key))) continue;
      const matches = C.films.filter(f=>f.tm && !blocked.has(f.tm) && c.has(f));
      if (matches.length >= (c===fixed ? 1 : count+1)) {
        channel=c; pool=matches; break;
      }
    }
    pool ??= C.films.filter(f=>f.tm && !blocked.has(f.tm));
    pool.sort((a,b)=>b.rec-a.rec || a.tm-b.tm);
    // A fixed Home subject can run for months. Alternate its ranked halves
    // (even and odd positions) so consecutive windows have distinct pools.
    const candidates = fixed && pool.length>=count*2 ? pool.filter((_,i)=>i%2===slot%2) : pool;
    const directors = new Set(), decades = new Set(), countries = new Set();
    const picks = [];
    // Alternate audience reach, favouring new countries and decades among close scores.
    while (picks.length<count) {
      let best, score=-Infinity;
      for (const f of candidates) {
        if (picks.includes(f) || f.d.some(d=>directors.has(d))) continue;
        const value = f.rec + (f.c.some(c=>!countries.has(c)) ? 6 : 0)
          + (f.dec && !decades.has(f.dec) ? 5 : 0)
          + ((f.v<1500) === !!(picks.length%2) ? 25 : 0)
          - (recent.has(f.tm) ? 500 : 0)
          - (f.d.some(d=>recentDirectors.has(d)) ? 12 : 0);
        if (value>score) { best=f; score=value; }
      }
      if (!best) break;
      picks.push(best);
      best.d.forEach(d=>directors.add(d));
      best.c.forEach(c=>countries.add(c));
      decades.add(best.dec);
    }
    return {channel,picks,pool};
  }

  function select(C, programme, preview, coverFilm, run) {
    const date = today(), utc = utcDay();
    if (!preview && selection?.date === date && selection.utc===utc && selection.C === C) return selection;
    const day = Math.floor(Date.parse(utc)/864e5), slot = Math.floor(day/windowDays);
    const mk = preview ? {seen:()=>false,wl:()=>false} : U.marks(FR?.wl);
    const films = programme.order.includes('films') ? programme.films.filter(row=>film(row.tm)) : [];
    const blocked = new Set([programme.film,coverFilm,...films.map(row=>row.tm)]);
    if (run && ![run.film,...run.pins].every(film)) run=null;
    const key = run ? '' : programme.channel;
    const previous = !key && !run ? rotation(C,key,slot-1,blocked) : null;
    const {channel,picks:auto,pool} = rotation(C,key,slot,blocked,previous);
    const pinned = programme.order.includes('channel') ? programme.pins.map(film).filter(f=>f && !blocked.has(f.tm)) : [];
    const picks = !programme.order.includes('channel') ? [] : run ? run.pins.map(film) : pinned.length ? pinned : auto;
    const manual = !!run || pinned.length && (!key || picks.some(f=>!channel?.has(f)));
    const reserved = new Set([run?.film,...picks.map(f=>f.tm)]);
    const available = pool.filter(f=>!reserved.has(f.tm));
    const prestige = available.filter(f=>f.canon || (f.cn && (f.cn[0] || f.cn[1])));
    const heroPool = prestige.length ? prestige : available;
    const feature = film(programme.film) || (heroPool.length && heroPool[day % Math.min(heroPool.length,12)])
      || C.films.find(f=>f.tm && !blocked.has(f.tm) && !reserved.has(f.tm));
    const until = (slot+1)*windowDays*864e5-1;
    const result = {date,utc,C,feature,films,channel,manual,mk,picks,run,until,pinned:pinned.length>0};
    if (!preview) selection = result;
    return result;
  }

  const images = new Map(), broken = new Set();
  function still(tm, chosen) {
    if (chosen) return chosen;
    if (tm <= 0) return '';
    if (!images.has(tm)) {
      images.set(tm, null);
      Posters.images(tm).then(result => result.backdrops[0] || '', () => '').then(path => {
        images.set(tm,path);
        if (document.querySelector(`[data-frame="${tm}"]`)) o.redraw();
      });
    }
    return images.get(tm);
  }
  function frame(f, options = {}, secondary = false) {
    const path = still(f.tm, options.image);
    const src = U.img(path,'w1280'), small = U.img(path,'w780');
    const poster = U.img(f.p,'w342');
    const crop = `--zoom:${(options.zoom||100)/100};--mobile-zoom:${(options.mobileZoom||100)/100};--x:${options.x ?? 50}%;--y:${options.y ?? 45}%;--mx:${options.mobileX ?? 50}%;--my:${options.mobileY ?? 45}%`;
    const image = src && !broken.has(src);
    const C = U.get();
    const context = [f.c.slice(0,2).map(i=>C.cnames[i]).join(' / '), f.g.slice(0,2).map(i=>C.gname[i]).filter(Boolean).join(' · ')].filter(Boolean).join('  ·  ');
    const art = image ? `<picture><source media="(max-width: 600px)" srcset="${small}"><img class="hm-image" src="${src}" alt="${esc(options.alt || 'Still from ' + f.t)}" ${secondary ? 'loading="lazy"' : 'fetchpriority="high"'}></picture>`
      : path === null ? '<span role="status" class="fx-sr">Loading still…</span>'
      : `<div class="hm-print">${poster && !broken.has(poster) ? `<img src="${poster}" alt="" ${secondary ? 'loading="lazy"' : ''}>` : ''}<div><small>${esc(director(f))}</small><p>${esc(f.y || 'TVC15')}</p><small>${esc(context)}</small></div></div>`;
    return `<figure class="hm-plate" data-frame="${f.tm}" style="${crop}">
      <a class="hm-frame" href="${esc(filmHref(f))}" aria-label="View ${esc(f.t)}">${art}</a>
      <figcaption><span><i>${filmLink(f)}</i>${director(f)||f.y ? ' ('+esc([director(f),f.y].filter(Boolean).join(', '))+')' : ''}</span>
      ${image ? `<button type="button" class="hm-expand" data-enlarge aria-label="View still from ${esc(f.t)}"><span>View still</span><svg width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" fill="none" stroke-width="1.4" aria-hidden="true"><path d="M1 6V1h5M10 1h5v5M1 10v5h5m4 0h5v-5"/></svg></button>` : more(filmHref(f),'Film details')}</figcaption>${image && options.caption ? `<span class="hm-source">${esc(options.caption)}</span>` : ''}${image?'<small class="hm-source">Image via TMDB'+(options.imageCredit?' · '+esc(options.imageCredit):'')+'</small>':''}</figure>`;
  }
  // Leave the title visible until a poster succeeds, including during the
  // catalogue's larger-size retry. A failed request must never show a broken icon.
  document.addEventListener('load', event => {
    const image = event.target;
    if (image.matches?.('.hm-ch .dx-pos img') && image.naturalWidth) image.classList.add('hm-ready');
  }, true);
  document.addEventListener('error', event => {
    const image = event.target;
    if (!image.matches?.('.hm-plate img') || broken.has(image.src)) return;
    broken.add(image.src);
    o.redraw();
  }, true);

  function lead(data, programme) {
    const f = data.feature;
    if (!f) return '';
    const chosen = f.tm === programme.film;
    const title = chosen && programme.headline || f.t;
    const words = title.split(/\s+/);
    const last = words.length > 1 ? words.pop() : '';
    const widest = Math.max(last.length, ...words.map(word=>word.length));
    const length = title.length > 38 || widest > 14 ? 'long' : title.length > 19 || widest > 10 ? 'medium' : 'short';
    const entry = !chosen && data.channel?.has(f) && programme.order.includes('channel') && !data.manual
      ? more('/discover/' + data.channel.key, 'Explore ' + esc(data.channel.name)) : more(filmHref(f), 'Explore the film');
    const intro = chosen && programme.intro ? esc(programme.intro) :
      `<span class="hm-credit">${credit(f)}</span>${entry}`;
    return `<article class="hm-lead"><header>${kicker(chosen ? 'Featured film' : 'From the catalogue')}
      <h1 class="hm-display ${length}" dir="auto"><a href="${esc(filmHref(f))}">${esc(title)}</a></h1>
      <p dir="auto">${intro}</p></header>${frame(f,chosen ? programme : {})}</article>`;
  }
  function lineup(data, programme) {
    if (!data.films.length) return '';
    return `<section class="hm-lineup"><h2 dir="auto">${esc(programme.title || 'The selection')}</h2><ol>${data.films.map(({tm,commentary}) => {
      const f = film(tm);
      return `<li><div><h3>${filmLink(f)}</h3><small>${credit(f)}</small></div>${commentary ? `<p dir="auto">${esc(commentary)}</p>` : ''}</li>`;
    }).join('')}</ol></section>`;
  }
  function reading(items, feature) {
    if (!items.length) return '';
    const [item, ...rest] = items;
    const coverFilm = item.coverFilm !== feature?.tm && film(item.coverFilm);
    const href = '/editorial/' + esc(item.slug);
    const excerpt = (item.subtitle || item.introduction || '').trim();
    return `<section class="hm-reading">
      ${coverFilm ? frame(coverFilm,{},true) : ''}
      <div><div class="hm-kicker">${types[item.type]}</div>
      <h2 dir="auto"><a href="${href}">${esc(item.title)}</a></h2>
      <span class="hm-credit" dir="auto">${esc(item.attribution)}</span>
      ${excerpt ? `<p dir="auto">${esc(excerpt.slice(0,300))}${excerpt.length>300?'…':''}</p>` : ''}
      ${more(href,'Read ' + (item.type === 'essay' ? 'the essay' : 'the selection'))}
      ${rest.map(r=>`<a class="hm-issue" href="/editorial/${esc(r.slug)}"><small>${types[r.type]}</small><bdi>${esc(r.title)}</bdi></a>`).join('')}</div>
    </section>`;
  }
  function channel(data) {
    const {channel:ch,picks,mk,run} = data;
    if (!picks.length) return '';
    const through = stamp => 'Through '+new Date(stamp).toLocaleDateString('en-GB',{day:'numeric',month:'long',timeZone:'UTC'})+' UTC';
    const label = ch && !data.pinned ? ch.kind+' · '+through(data.until) : ch?.kind;
    const heading = run ? `<div class="hm-programme"><header>
      <h3 dir="auto">${esc(run.headline || film(run.film).t)}</h3>
      ${run.intro ? `<p dir="auto">${esc(run.intro)}</p>` : ''}
      ${run.end ? `<small>${esc(through(run.end))}</small>` : ''}
      </header>${frame(film(run.film),run,true)}</div>` : data.manual ? cover('Selected films','Explore the catalogue','/discover') : ch ? cover(label,ch.name,'/discover/' + ch.key) : cover('Catalogue','Explore films','/discover');
    return `<section class="hm-sec hm-ch" aria-label="Today’s Channel"><div class="hm-sh"><h2>${L('Today’s Channel', 'روی آنتن امروز')}</h2></div>${heading}
      <ul class="dx-row film-gallery" tabindex="0" aria-label="Channel films, scroll horizontally">${picks.map(f => U.cell(f,mk)).join('')}</ul></section>`;
  }
  const skeleton = () => `<section class="hm-sec hm-chw" aria-busy="true"><div class="hm-sh"><h2>${L('Today’s Channel', 'روی آنتن امروز')}</h2></div><div class="hm-cover sk"></div>
    <ul class="dx-row sk-row" aria-hidden="true">${'<li><span class="sk sk-pos dx-cell"></span><span class="dx-ct"><i class="sk sk-t"></i></span><span class="dx-cy"><i class="sk sk-y"></i></span></li>'.repeat(6)}</ul></section>`;

  // Recheck local midnight after sleep or a timezone change. Calendar
  // arithmetic keeps 23- and 25-hour days aligned with the device clock.
  let rollover;
  function checkDay() {
    if (!document.querySelector('[data-daily]')) return;
    if (selection && selection.utc!==utcDay()) { refresh(); o.redraw(); return; }
    if (selection?.date!==today()) o.redraw();
    else scheduleDay();
  }
  function scheduleDay() {
    clearTimeout(rollover);
    const now=new Date(), next=new Date(now);
    next.setHours(24,0,0,0);
    rollover=setTimeout(checkDay,Math.min(next-now,864e5-now.getTime()%864e5)+50);
  }
  window.addEventListener('focus',checkDay);
  document.addEventListener('visibilitychange',()=>{ if (!document.hidden) checkDay(); });

  function daily(data,another=false) {
    const me=CloudSync.me();
    if (!me) return '';
    const channelFilms = new Set([data.run?.film,...data.picks.map(f=>f.tm)]);
    const r=Personal.select(data.C,data.mk,Store.data,me.username,today(),data.feature?.tm,another,channelFilms);
    if (r!==Store.data[Personal.DAILY]) Store.set(Personal.DAILY,r);
    scheduleDay();
    const f=r.tm && film(r.tm);
    if (!f) return '<p data-daily class="fx-muted">No more films for tonight.</p>';
    return sec('hm-daily',L('Tonight','پیشنهاد امشب'),more('/activity/tonight',L('Tonight’s Draw','قرعه‌ی امشب')),`<div class="daily-film" data-daily="${f.tm}">
      <a data-app href="${esc(filmHref(f))}">${U.poster(f,'w185')}
        <span><b dir="auto">${esc(f.t)}</b><small>${esc(data.C.dirs[f.d[0]] || '')} · ${f.y}</small></span></a>
      ${r.used<Personal.LIMIT?`<button type="button" class="fx-link" data-another>${L('Another film','فیلمی دیگر')}</button>`:''}</div>`);
  }

  const fmtNum = n => typeof fxLocale !== 'undefined' && fxLocale.isFa() ? Number(n).toLocaleString('fa-IR') : Number(n).toLocaleString('en-US');
  const MOVEMENT_FA = {
    'iranian-new-wave': 'موج نوی ایران',
    'french-new-wave': 'موج نوی فرانسه',
    'taiwan-new-cinema': 'سینمای نوین تایوان',
    'hong-kong-new-wave': 'موج نوی هنگ‌کنگ',
    'italian-neorealism': 'نئورئالیسم ایتالیا',
    'japanese-new-wave': 'موج نوی ژاپن',
    'slow-cinema': 'سینمای آهسته',
    'new-german-cinema': 'سینمای نوین آلمان',
    'polish-film-school': 'مکتب سینمای لهستان',
    'czechoslovak-new-wave': 'موج نوی چکسلواکی',
  };
  const mvName = m => (typeof fxLocale !== 'undefined' && fxLocale.isFa() && MOVEMENT_FA[m.id]) ? MOVEMENT_FA[m.id] : m.name;

  function hero(C, programme, data) {
    const filmsN = C?.films?.length || 14954;
    const movsN = C?.groups ? C.groups.filter(g => g.kind === 'movement').length : 61;
    const countriesN = C?.countries?.length || 153;
    const chosen = !!(programme.film && film(programme.film));
    const f = (chosen && film(programme.film)) || (C && film(843)) || data?.feature || null;
    let rightCol = '';
    if (f && C) {
      const country = f.c?.length ? C.cnames[f.c[0]] : '';
      const mv = f.m?.length ? C.groups[f.m[0]] : null;
      const genre = f.g?.length ? C.gname[f.g[0]] : '';
      const note = (chosen && programme.intro) ? programme.intro
        : f.tm === 843 ? L('Two neighbours form a quiet bond in 1962 Hong Kong after suspecting their spouses of infidelity.', 'دو همسایه در هنگ‌کنگ ۱۹۶۲ پس از پی بردن به رازی مشترک، پیوندی آرام و ناگفته می‌سازند.')
        : mv ? L(`A landmark of ${mv.name} from the TVC15 curated archive.`, `یکی از آثار شاخص ${mvName(mv)} در آرشیو دست‌چین‌شده TVC15.`)
        : L('Hand-indexed in the TVC15 curated archive.', 'نمایه‌شده در آرشیو دست‌چین‌شده TVC15.');
      const metaBits = [director(f), f.y, country, f.rt ? `${f.rt} min` : ''].filter(Boolean).join(' · ');
      const tags = [
        mv ? mvName(mv) : genre,
        f.tm === 843 ? L('The Canon #5', 'شاهکارها #۵') : (f.canon || (f.cn && f.cn.length)) ? L('The Canon', 'از شاهکارها') : country,
        f.rt ? `${fmtNum(f.rt)} ${L('min', 'دقیقه')}` : '',
      ].filter(Boolean).slice(0, 3);
      const trioIds = programme.films?.length >= 3 ? programme.films.map(x => x.tm) : [15804, 499, 11104];
      const trio = [];
      for (const tm of trioIds) {
        const tf = film(tm);
        if (tf && tf.tm !== f.tm && !trio.some(x => x.tm === tf.tm)) trio.push(tf);
        if (trio.length === 3) break;
      }
      if (trio.length < 3 && data?.picks?.length) {
        for (const pf of data.picks) {
          if (pf && pf.tm !== f.tm && !trio.some(x => x.tm === pf.tm)) trio.push(pf);
          if (trio.length === 3) break;
        }
      }
      rightCol = `<div class="hm-hero-showcase">
        <a class="hm-canon-card" href="${esc(filmHref(f))}" data-app>
          <span class="hm-canon-poster">${U.poster(f, 'w342')}</span>
          <div class="hm-canon-body">
            <span class="hm-canon-kicker">${chosen ? L('Featured film', 'فیلم برگزیده') : L('Featured from the Canon', 'برگزیده از شاهکارها')}</span>
            <h2 class="hm-canon-title"><bdi dir="ltr">${esc(chosen && programme.headline ? programme.headline : f.t)}</bdi></h2>
            <p class="hm-canon-meta"><bdi dir="ltr">${esc(metaBits)}</bdi> · ${esc(note)}</p>
            <div class="hm-canon-tags">${tags.map(t => `<span>${esc(t)}</span>`).join('')}</div>
          </div>
        </a>
        ${trio.length ? `<div class="hm-hero-trio">${trio.map(tf => `<a class="hm-mini-card" href="${esc(filmHref(tf))}" data-app>
          <span class="hm-mini-pos">${U.poster(tf, 'w154')}</span>
          <span class="hm-mini-info"><b><bdi dir="ltr">${esc(tf.t)}</bdi></b><small><bdi dir="ltr">${esc(director(tf))}${tf.y ? ' · ' + tf.y : ''}</bdi></small></span>
        </a>`).join('')}</div>` : ''}
      </div>`;
    } else {
      rightCol = `<div class="hm-hero-showcase"><div class="hm-canon-card hm-canon-sk" aria-busy="true"><div class="hm-canon-body"><span class="hm-canon-kicker">${L('Featured from the Canon', 'برگزیده از شاهکارها')}</span><p class="hm-canon-meta">${L('Loading the archive…', 'در حال بارگذاری آرشیو…')}</p></div></div></div>`;
    }
    return `<section class="hm-hero" aria-label="${L('Introduction', 'معرفی')}">
      <div class="hm-hero-copy">
        <div class="hm-kicker">${ident}${L('Film Diary · Curated Archive · Editorial', 'دفترچه تماشا · آرشیو دست‌چین‌شده · نوشته‌ها')}</div>
        <h1 class="hm-hero-title">${L('A quieter home for <em>cinema.</em>', 'خانه‌ای آرام‌تر برای <em>سینما.</em>')}</h1>
        <p class="hm-hero-lede">${L('Keep your personal film diary, explore 14,954 hand-indexed films by movement and era, open tactile box-set editions on The Shelf, and read essays &amp; Guest Picks.', 'دفترچه تماشای خود را نگه دارید، میان ۱۴٬۹۵۴ فیلم نمایه‌شده بر اساس جریان و دوره پرسه بزنید، نسخه‌های کلکسیونی قفسه را ورق بزنید و جستارها و گزیده‌های مهمان را بخوانید.')}</p>
        <div class="hm-hero-acts">
          <a class="hm-btn-primary" href="/discover" data-app>${L('Explore the Archive →', 'پرسه در آرشیو ←')}</a>
          <a class="hm-btn-ghost" href="/discover/shelf" data-app>${L('Open The Shelf', 'ورود به قفسه')}</a>
        </div>
        <div class="hm-hero-nums">
          <div><b>${fmtNum(filmsN)}</b><span>${L('Curated films', 'فیلم نمایه‌شده')}</span></div>
          <div><b>${fmtNum(movsN)}</b><span>${L('Movements &amp; waves', 'جریان و موج')}</span></div>
          <div><b>${fmtNum(countriesN)}</b><span>${L('National cinemas', 'سینمای ملی')}</span></div>
        </div>
      </div>
      ${rightCol}
    </section>`;
  }

  function shelfShowcase(C, hc) {
    if (!hc.showShelf) return '';
    const DEFAULT_SHELF_IDS = [56616, 10843, 11553, 5511, 11305, 1092, 45706, 11220, 339, 76];
    const scShelf = typeof fxSiteContent !== 'undefined' ? fxSiteContent.shelf() : {title: '', introduction: '', films: []};
    const shelfHeading = typeof fxSiteContent !== 'undefined' ? fxSiteContent.formatShelfTitle('After dark') : '<strong>After <em>dark</em></strong>';
    const shelfIntro = (scShelf.introduction || '').trim()
      || L('A cinema about to close. A train about to leave. Ten films for the hours in between — presented as tactile editions with spine browsing and programme notes.',
           'سینمایی در آستانه تعطیلی. قطاری آماده حرکت. ده فیلم برای ساعت‌های میان آن دو — در قالب نسخه‌های لمسی با ورق زدن عطف‌ها و یادداشت‌های برنامه.');
    const shelfIds = scShelf.films && scShelf.films.length ? scShelf.films.map(x => x.tm) : DEFAULT_SHELF_IDS;
    const shelfCount = shelfIds.length;
    const shelfThumbs = C ? shelfIds.slice(0, 5).map(tm => film(tm)).filter(Boolean).map((f, idx) =>
      `<span class="hm-shelf-card" style="--i:${idx}">${U.poster(f, 'w185')}</span>`
    ).join('') : '';
    return `<section class="hm-shelf-stage" aria-label="${L('The Shelf', 'قفسه')}"><a data-app class="hm-shelf-hero" href="/discover/shelf">
      <div class="hm-shelf-copy">
        <div class="hm-kicker">${ident}${L('The Shelf', 'قفسه')} · ${fmtNum(shelfCount)} ${L(shelfCount === 1 ? 'film' : 'films', 'فیلم')}</div>
        <div class="hm-shelf-title"><bdi dir="ltr">${shelfHeading}</bdi></div>
        <p>${esc(shelfIntro)}</p>
        <span class="hm-shelf-cta">${L('Enter The Shelf →', 'ورود به قفسه ←')}</span>
      </div>
      ${shelfThumbs ? `<div class="hm-shelf-fan" aria-hidden="true">${shelfThumbs}</div>` : ''}
    </a></section>`;
  }

  function bento(C, source, data, hc) {
    // Left Bento: live movement map from FilmStats (combines dated diary + undated watched)
    const FLAGSHIP_MOVS = ['iranian-new-wave', 'french-new-wave', 'taiwan-new-cinema', 'italian-neorealism', 'japanese-new-wave'];
    let rows = [];
    if (C && typeof FilmStats !== 'undefined' && typeof FilmStats.movements === 'function') {
      const snap = typeof fxDiarySnapshot === 'function' ? fxDiarySnapshot(window.D || {F: [], W: [], WM: []}, Store.data) : {diary: [], seen: []};
      const entries = [...(snap.diary || []), ...(snap.seen || [])];
      const films = typeof FilmStats.filmsOf === 'function' ? FilmStats.filmsOf(entries) : entries;
      const mv = FilmStats.movements(films, C);
      const active = mv.movements.filter(m => m.seen > 0).slice(0, 3);
      rows = [...active];
      for (const id of FLAGSHIP_MOVS) {
        if (rows.length >= 3) break;
        const found = mv.movements.find(m => m.id === id);
        if (found && !rows.some(x => x.id === found.id)) rows.push(found);
      }
      for (const m of mv.movements) {
        if (rows.length >= 3) break;
        if (!rows.some(x => x.id === m.id)) rows.push(m);
      }
    }
    const movHtml = rows.length ? rows.map(m => `<a class="hm-mv-row" href="/discover/movement/${esc(m.id)}" data-app>
      <div class="hm-mv-top"><b>${esc(mvName(m))}</b><span>${fmtNum(m.seen)} / ${fmtNum(m.total)} ${L('films', 'فیلم')} · ${fmtNum(m.pct)}%</span></div>
      <span class="hm-mv-bar" aria-hidden="true"><i style="width:${Math.max(m.seen ? 4 : 0, Math.min(100, m.pct))}%"></i></span>
    </a>`).join('') : `<p class="hm-bento-muted">${L('Loading your film history map…', 'در حال بارگذاری کارنامه جریان‌ها…')}</p>`;

    // Right Bento: Latest Editorial / Guest Picks + Tonight's Pick
    const firstEd = source?.items?.[0] || null;
    const initials = s => String(s || 'GP').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase() || 'GP';
    const edRow = firstEd ? `<a class="hm-bento-edrow" href="/editorial/${esc(firstEd.slug)}" data-app>
      <span class="hm-ed-badge" aria-hidden="true">${esc(initials(firstEd.attribution || firstEd.title))}</span>
      <span class="hm-bento-edcopy"><b dir="auto">${esc(firstEd.title)}</b><small dir="auto">${esc(firstEd.subtitle || firstEd.attribution || types[firstEd.type] || '')}</small></span>
      <span class="hm-bento-go">${L('Read →', 'خواندن ←')}</span>
    </a>` : `<a class="hm-bento-edrow" href="/editorial" data-app>
      <span class="hm-ed-badge" aria-hidden="true">GP</span>
      <span class="hm-bento-edcopy"><b>${L('Guest Picks &amp; Cinema Essays', 'گزیده مهمان و جستارها')}</b><small>${L('Invited 10-film lists and essays from cinephiles &amp; writers', 'فهرست‌های ده‌فیلمه مهمانان و یادداشت‌های سینمایی')}</small></span>
      <span class="hm-bento-go">${L('Read →', 'خواندن ←')}</span>
    </a>`;

    let tonightRow = '';
    if (hc.showTonight && C) {
      const me = CloudSync.me();
      let tf = null;
      if (me && data) {
        const channelFilms = new Set([data.run?.film, ...data.picks.map(f => f.tm)]);
        const r = Personal.select(data.C, data.mk, Store.data, me.username, today(), data.feature?.tm, false, channelFilms);
        if (r !== Store.data[Personal.DAILY]) Store.set(Personal.DAILY, r);
        scheduleDay();
        tf = r.tm && film(r.tm);
      }
      tf = tf || film(30017) || data?.feature || null;
      if (tf) {
        tonightRow = `<div class="hm-bento-tonight" data-daily="${tf.tm}">
          <a class="hm-tn-film" href="${esc(filmHref(tf))}" data-app>
            <span class="hm-tn-pos">${U.poster(tf, 'w154')}</span>
            <span class="hm-tn-copy">
              <small class="hm-tn-kicker">${L('Tonight’s Pick', 'پیشنهاد امشب')}</small>
              <span class="hm-tn-line"><b dir="ltr">${esc(tf.t)}</b> <span dir="ltr">${esc(director(tf))}${tf.y ? ' · ' + tf.y : ''}</span></span>
            </span>
          </a>
          <a class="hm-tn-btn" href="/activity/tonight" data-app>${L('Tonight’s Draw →', 'قرعه‌ی امشب ←')}</a>
        </div>`;
      }
    }

    return `<section class="hm-bento" aria-label="${L('Your map and tonight', 'کارنامه و پیشنهاد امشب')}">
      <article class="hm-bento-card">
        <div class="hm-bento-head">
          <span class="hm-bento-kicker">${L('Diary &amp; Statistics', 'دفترچه و کارنامه تماشا')}</span>
          <h2><a href="/stats" data-app>${L('Watch your map of film history grow.', 'نقشه تاریخ سینمای خود را کامل کنید.')}</a></h2>
          <p>${L('Every film you log (or import from Letterboxd) updates your progress across 61 movements, 8 eras, and 153 countries.', 'هر فیلمی که ثبت یا از لترباکسد وارد کنید، پیشرفت شما را در ۶۱ جریان، ۸ دوره و ۱۵۳ کشور به‌روز می‌کند.')}</p>
        </div>
        <div class="hm-bento-panel hm-mv-list">${movHtml}</div>
      </article>
      <article class="hm-bento-card">
        <div class="hm-bento-head">
          <span class="hm-bento-kicker">${L('Editorial &amp; Tonight’s Pick', 'نوشته‌ها و پیشنهاد امشب')}</span>
          <h2><a href="/editorial" data-app>${L('Guest Picks, essays &amp; what to watch tonight.', 'گزیده مهمان، جستارها و فیلم امشب.')}</a></h2>
          <p>${L('Read invited film lists curated under each contributor’s own name, or draw one tailored film for tonight.', 'فهرست فیلم‌های محبوب مهمانان و جستارها را بخوانید، یا یک فیلم دقیق برای امشب قرعه بکشید.')}</p>
        </div>
        <div class="hm-bento-panel hm-bento-split">${edRow}${tonightRow}</div>
      </article>
    </section>`;
  }

  function programmesBand() {
    if (typeof Programmes === 'undefined' || !Programmes.available()) return '';
    return `<section class="hm-prog-band" aria-label="${L('Four in Focus', 'مسیرهای چهارفیلمه')}">
      <div class="hm-prog-head">
        <div>
          <span class="hm-bento-kicker">${L('Curated Programmes', 'برنامه‌های دست‌چین‌شده')}</span>
          <h2>${L('Four in Focus', 'مسیرهای چهارفیلمه')}</h2>
        </div>
        <a class="hm-prog-all" href="/discover?section=series" data-app>${L('All 5 programmes →', 'هر ۵ برنامه ←')}</a>
      </div>
      ${Programmes.teaser(3)}
    </section>`;
  }

  function siteFooter() {
    return `<footer class="hm-site-footer">
      <div class="hm-ft-inner">
        <div class="hm-ft-grid">
          <div class="hm-ft-brand">
            ${FX_BRAND.word({h: 18})}
            <p>${L('An independent film diary, curated 14,954-film archive, and editorial publication. Built for people who linger after the credits.', 'دفترچه مستقل تماشای فیلم، آرشیو دست‌چین‌شده ۱۴٬۹۵۴ فیلم و نشریه‌ای برای آنهایی که پس از تیتراژ هم می‌مانند.')}</p>
            ${ident}
          </div>
          <div class="hm-ft-col">
            <h4>${L('Explore', 'پرسه')}</h4>
            <a href="/discover/shelf" data-app>${L('The Shelf', 'قفسه')}</a>
            <a href="/discover/collection/gems" data-app>${L('Hidden Gems', 'کمتر دیده‌شده‌ها')}</a>
            <a href="/discover?section=series" data-app>${L('Four in Focus', 'مسیرهای چهارفیلمه')}</a>
            <a href="/discover?section=movements" data-app>${L('Movements &amp; Eras', 'جریان‌ها و دوره‌ها')}</a>
            <a href="/discover?section=countries" data-app>${L('World Cinema', 'سینمای جهان')}</a>
          </div>
          <div class="hm-ft-col">
            <h4>${L('Editorial', 'نوشته‌ها')}</h4>
            <a href="/editorial?type=guest-picks" data-app>${L('Guest Picks', 'گزیده مهمان')}</a>
            <a href="/editorial?type=essay" data-app>${L('Essays', 'جستارها')}</a>
            <a href="/editorial?type=editors-picks" data-app>${L('Editor’s Picks', 'انتخاب سردبیر')}</a>
            <a href="/guest-picks" data-app>${L('Contribute a piece', 'ارسال نوشته یا گزیده')}</a>
          </div>
          <div class="hm-ft-col">
            <h4>${L('Your Diary', 'دفترچه شما')}</h4>
            <a href="/stats" data-app>${L('Profile &amp; Stats', 'پروفایل و کارنامه')}</a>
            <a href="/diary" data-app>${L('Watchlist', 'در نوبت تماشا')}</a>
            <a href="/activity" data-app>${L('Friends’ Activity', 'فعالیت دوستان')}</a>
            <a href="/activity/tonight" data-app>${L('Tonight’s Draw', 'قرعه‌ی امشب')}</a>
            <a href="/settings" data-app>${L('Settings &amp; Theme', 'تنظیمات و تم')}</a>
          </div>
        </div>
        <div class="hm-ft-bottom">
          <span>${L('© TVC15 · Independent Cinema Diary &amp; Archive', '© TVC15 · دفترچه و آرشیو مستقل سینما')}</span>
          <span>${L('Film data and posters from TMDB. Not endorsed or certified by TMDB.', 'اطلاعات و پوستر فیلم‌ها از TMDB. بدون وابستگی رسمی به TMDB.')}</span>
        </div>
      </div>
    </footer>`;
  }

  function compose(source, week, preview = false, first = false) {
    const programme = source?.programme || defaults();
    const C = U.get();
    const data = C && source ? select(C,programme,preview,source.items?.[0]?.coverFilm,source.channel) : null;
    const loading = !source || !C && ['idle','loading'].includes(U.status());
    if (preview) {
      const opening = data?.feature ? lead(data,programme) : loading
        ? '<div class="hm-loading" role="status">Loading the programme…</div>'
        : '<div class="hm-off"><h1>Explore TVC15</h1><p>The catalogue couldn’t load.</p><button class="fx-btn" data-home-retry>Try again</button></div>';
      const blocks = {
        films: data ? lineup(data,programme) : '',
        editorial: reading(source?.items || [], data?.feature),
        channel: data ? channel(data) : loading ? skeleton() : '',
      };
      const order = programme.order.filter(key => blocks[key]);
      return opening + order.map(k=>blocks[k]).join('');
    }
    if (first) return hero(C, programme, data);

    const hc = typeof fxSiteContent !== 'undefined' ? fxSiteContent.home() : {showShelf: true, showTonight: true, showPopular: true, showOnThisDay: true};
    const feed = friends();
    const popular = hc.showPopular ? (o.pop?.teaser('friends') || '') : '';
    const extra = hc.showOnThisDay ? onThisDay(dayHits()) : '';
    const chBlock = data?.run ? channel(data) : '';
    const quietParts = [feed, popular, extra, chBlock].filter(Boolean);
    const quietBand = quietParts.length ? `<div class="hm-quiet-band">${quietParts.join('')}</div>` : '';
    const ownerBar = CloudSync.me()?.owner ? `<div class="hm-owner-bar">${more('/admin/editorial/home', L('Curate Home', 'چیدمان پیش‌خوان'))}</div>` : '';
    return `<div class="hm-page hm-home-v2">${ownerBar}${hero(C, programme, data)}${shelfShowcase(C, hc)}${bento(C, source, data, hc)}${programmesBand()}${quietBand}${siteFooter()}</div>`;
  }

  function click(button) {
    if (button.hasAttribute('data-another')) {
      const current=Personal.record(Store.data,today());
      const shown=+button.closest('[data-daily]').dataset.daily;
      const data=select(U.get(),edition?.programme || defaults(),false,edition?.items?.[0]?.coverFilm);
      daily(data,shown===current.tm);
      o.redraw();
      requestAnimationFrame(()=>document.querySelector('[data-daily] a')?.focus({preventScroll:true}));
      return true;
    }
    if (button.hasAttribute('data-home-retry')) {
      U.retry(); catalogueRequested = false; refresh(); o.redraw(); return true;
    }
    if (button.hasAttribute('data-enlarge')) {
      const plate = button.closest('.hm-plate');
      if (!plate?.querySelector('img')) return true;
      const dialog = document.createElement('dialog');
      dialog.className = 'hm-viewer';
      dialog.setAttribute('aria-label','Film still');
      const plates = [...plate.closest('.hm-page').querySelectorAll('.hm-plate:has(.hm-image)')];
      let index = plates.indexOf(plate);
      const arrows = plates.length > 1 ? '<button type="button" aria-label="Previous still">←</button><button type="button" aria-label="Next still">→</button>' : '';
      dialog.innerHTML = '<button type="button" autofocus>Close ×</button><img alt=""><div><p aria-live="polite"></p>' + arrows + '</div>';
      function show(step) {
        index = (index + step + plates.length) % plates.length;
        const original = plates[index].querySelector('.hm-image');
        const screen = dialog.querySelector('img');
        screen.src = original.currentSrc || original.src;
        screen.alt = original.alt;
        dialog.querySelector('p').textContent = plates[index].querySelector('figcaption span').textContent;
      }
      show(0);
      dialog.querySelector('button').onclick = () => dialog.close();
      dialog.querySelectorAll('div button').forEach((b,i)=>b.onclick = () => show(i ? 1 : -1));
      dialog.onkeydown = e => {
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault(); show(e.key === 'ArrowLeft' ? -1 : 1);
        }
      };
      dialog.onclose = () => { dialog.remove(); document.querySelector(`[data-frame="${plate.dataset.frame}"] [data-enlarge]`)?.focus({preventScroll:true}); };
      document.body.append(dialog); dialog.showModal();
      return true;
    }
    return false;
  }
  return {click, frame, refresh, defaults, channels,
    channelPreview(run) {
      if (!film(run.film) || !run.pins.length || !run.pins.every(film)) return '<p>Choose an opening film and at least one other film.</p>';
      return `<div class="hm-page">${channel({run,picks:run.pins.map(film),mk:{seen:()=>false,wl:()=>false}})}</div>`;
    },
    html(week) { load(); return compose(edition,week); },
    welcome() { load(); return compose(edition,'',false,true); },
    preview(programme,items) { return compose({programme,items},'',true); }};
}

// Native panning and Tab remain available. Arrow keys move between film links.
document.addEventListener('keydown', event => {
  if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
  const row = event.target.closest?.('.film-gallery');
  if (!row || !['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
  const links = [...row.querySelectorAll('a.dx-cell')];
  if (!links.length) return;
  const next = (event.key === 'ArrowRight') !== (getComputedStyle(row).direction === 'rtl');
  const i = links.indexOf(event.target);
  const target = event.key === 'Home' ? 0 : event.key === 'End' ? links.length-1 :
    i < 0 ? (next ? 0 : links.length-1) : i + (next ? 1 : -1);
  event.preventDefault();
  links[target]?.focus();
});
