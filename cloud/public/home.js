// A single Home layout on phones, with the weekly plan and screening in the margin on desktop.
function fxHome(o) {
  const U = fxCat, esc = U.esc;
  const FR = o.FR || null;
  const stars = r => r ? '★'.repeat(Math.floor(r / 2)) + (r % 2 ? '½' : '') : '';
  const okPoster = p => typeof p === 'string' && /^https:\/\/image\.tmdb\.org\/t\/p\/w\d+\/[A-Za-z0-9._-]+$/.test(p);
  const small = p => p.replace(/\/w\d+\//, '/w154/');
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const filmHref = f => fxNav.film({slug: f.slug || f.l || '', tm: +f.tm || 0, t: U.bare(String(f.t || '')), y: +f.y || 0});
  const ago = w => {
    if (!/^\d{4}-\d\d-\d\d$/.test(w || '')) return '';
    const days = Math.round((Date.parse(today()) - Date.parse(w)) / 864e5);
    return days <= 0 ? 'Today' : days === 1 ? 'Yesterday' : days < 7 ? days + ' days ago' : new Intl.DateTimeFormat('en-US', {month: 'short', day: 'numeric'}).format(new Date(w + 'T12:00:00'));
  };
  const sec = (cls, title, link, body) => `<section class="fx-card hm-sec ${cls}"><div class="hm-sh"><h2>${title}</h2>${link || ''}</div>${body}</section>`;
  const more = (href, label) => `<a class="fx-link hm-more" href="${href}" data-app>${label}</a>`;
  // the side column's width; focus.css shows the column from the same width
  const WIDE = typeof matchMedia === 'function' ? matchMedia('(min-width: 1000px)') : null;
  const wide = () => !!(WIDE && WIDE.matches);
  if (WIDE && WIDE.addEventListener) WIDE.addEventListener('change', () => { if (o.redraw && document.querySelector('.hm, .hm-side')) o.redraw(); });

  // your diary, worked out once and kept a moment (Home is drawn again on every click)
  let memo = null;
  const invalidate = () => { memo = null; };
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
    // still coming: the shape of three entries
    if (rows === null) return sec('hm-fr hm-wait', 'Activity', '', `<p class="fx-sr">Loading</p><ul class="hm-fsk" aria-hidden="true">${'<li><span class="sk sk-pos"></span><span><span class="sk sk-a"></span><span class="sk sk-b"></span></span></li>'.repeat(3)}</ul>`);
    if (!rows.length) return sec('hm-fr', 'Activity', more('/activity', 'All activity'), `<p class="fx-muted">See what your friends are watching. ${more('/activity/people', 'Find members')}</p>`);
    const av = e => typeof fxAvatar === 'function' ? fxAvatar(e.u, e.n, e.a, 's') : '';
    return sec('hm-fr', 'Activity', more('/activity', 'All activity'), `<ul class="hm-feed">${rows.map(e => {
      e = U.illustrated(e);
      const href = filmHref(e), title = U.bare(String(e.t));
      return `<li><a class="hm-fpos" href="${esc(href)}" data-app aria-hidden="true" tabindex="-1">${okPoster(e.p) ? `<img src="${esc(small(e.p))}" alt="" loading="lazy">` : ''}</a>`
        + `<div class="hm-fb"><div class="hm-fw"><a href="/u/${esc(e.u)}">${av(e)}<b dir="auto">${esc(e.n || '@' + e.u)}</b></a>${e.id ? `<a class="hm-fwhen" href="/u/${esc(e.u)}#${esc(e.id)}">${esc(ago(e.w))}</a>` : `<span>${esc(ago(e.w))}</span>`}</div>`
        + `<a class="hm-ft" href="${esc(href)}" data-app dir="auto">${esc(title)}${e.y ? ` <span>${e.y}</span>` : ''}</a>`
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
    return sec('hm-otd', 'On This Day', '', `<ul class="hm-days">${hits.map(h =>
      `<li><b>${h.yr}</b><span>${dayLink(h)}<small>${h.ago === 1 ? 'A year ago' : h.ago + ' years ago'}${h.e.r ? ` <span class="fp-st">${stars(h.e.r)}</span>` : ''}</small></span></li>`).join('')}</ul>`);
  }

  // a channel a day: one of the catalog's movements, eras or collections, the films in it you haven't seen
  // A page from today's printed programme. The issue date doubles as a stable edition number.
  function cover(kind, title, href) {
    const d = new Date(), stamp = d.toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'});
    // Variations on the same two-colour print for movements, collections and seasons.
    const plates = {
      'A movement': i=>`<ellipse cx="${66+(i-4)*6}" cy="66" rx="34" ry="60" transform="rotate(30 66 66)"/>`,
      'A collection': i=>`<rect x="${6+i*6}" y="${6+i*6}" width="${120-i*12}" height="${120-i*12}" transform="rotate(${i*5} 66 66)"/>`,
      'An era': i=>`<path d="M${8+i*6} 132 V65a${58-i*6} ${58-i*6} 0 0 1 ${116-i*12} 0v67"/>`
    };
    const plate = plates[kind] || (i=>`<circle cx="66" cy="66" r="${62-i*6}"/>`);
    const rings = Array.from({length:9},(_,i)=>plate(i)).join('');
    return `<a class="hm-cover" href="${esc(href)}">
      <span class="hm-imprint"><span>Today’s Channel</span><time datetime="${today()}">${stamp}</time></span>
      <span class="hm-chn"><span>${esc(kind)}</span><b>${esc(title)}</b></span>
      <svg class="hm-print" aria-hidden="true" viewBox="0 0 132 132" fill="none"><g stroke="currentColor" stroke-width="3.5">${rings}</g><path d="M66 66 126 0H66Z" fill="var(--paper)"/><circle cx="66" cy="66" r="12" fill="currentColor"/></svg>
      <svg class="hm-turn" aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 17 17 3M4 3h13v13"/></svg></a>`;
  }
  let catAsked = false;
  function channel() {
    const C = U.get();
    if (!C) {
      if (!catAsked && U.status() === 'idle') { catAsked = true; U.load().then(() => o.redraw && o.redraw(), () => o.redraw && o.redraw()); }
      // while the catalog comes: the shape of the channel (its name, six posters), the same height, so nothing jumps
      return U.status() === 'loading' ? `<section class="fx-card hm-sec hm-chw" aria-busy="true"><div class="hm-cover sk"></div><p class="fx-sr">Loading</p>`
        + `<ul class="dx-row sk-row" aria-hidden="true">${'<li><span class="sk sk-pos dx-cell"></span><span class="dx-ct"><i class="sk sk-t"></i></span><span class="dx-cy"><i class="sk sk-y"></i></span></li>'.repeat(6)}</ul></section>` : '';
    }
    const day = Math.floor(Date.parse(today()) / 864e5);
    const chans = C.groups.map(g => ({kind: g.kind === 'period' ? 'era' : 'movement', g, name: g.name, films: f => f.m.includes(g.i)}))
      .concat(C.lenses.map(l => ({kind: 'collection', g: l, name: l.name, films: f => !!(f.l & (1 << l.i))})))
      .concat((C.themes || []).map(t => ({kind: 'theme', g: t, name: t.name, films: f => (f.th || []).includes(t.i)})));
    // a theme in season (Halloween, Christmas) is the channel for those weeks
    const season = (C.themes || []).find(t => U.inSeason(t, today()));
    if (season) chans.unshift({kind: 'theme', g: season, name: season.name, films: f => (f.th || []).includes(season.i), season: true});
    if (!chans.length) return '';
    const mk = U.marks(FR ? FR.wl : null), prefs = Repertory.feedback(C);
    // skip channels with too few films left to watch
    for (let k = 0; k < chans.length; k++) {
      const ch = chans[0].season && k === 0 ? chans[0] : chans[(day * 7 + k * 13) % chans.length];
      const left = C.films.filter(f => ch.films(f) && !prefs.hidden.has(f.tm) && !mk.seen(f)).sort((a,b)=>(b.rec-6*prefs.penalty(b))-(a.rec-6*prefs.penalty(a)));
      if (left.length < 6) continue;
      const href = '/discover/' + ch.kind + '/' + ch.g.id;
      const kind = ch.season ? 'In season' : ch.kind === 'era' ? 'An era' : ch.kind === 'movement' ? 'A movement' : ch.kind === 'theme' ? 'A theme' : 'A collection';
      return `<section class="fx-card hm-sec hm-ch" aria-label="Today’s Channel">${cover(kind,ch.name,href)}<ul class="dx-row">${left.slice(0,10).map(f=>U.cell(f,mk)).join('')}</ul></section>`;
    }
    return '';
  }

  return {
    html(week) {
      const news = o.news?.card() || '', pop = o.pop?.teaser('friends') || '';
      const feed = friends(), active = FR?.recent?.(1)?.length, past = onThisDay(dayHits());
      const {next,trending} = o.discuss.home();
      const programme = channel(), fresh = week.includes('start-diary');
      const personal = week && !fresh ? `<div class="hm-personal">${week}</div>` : '';
      const intro = fresh ? week : '';
      const main = (content,side='') => `<div class="hm-layout"><div class="hm">${content}</div>${side?`<aside class="hm-side" aria-label="Your week and the club">${side}</aside>`:''}</div>`;
      if (wide()) {
        const left = (active?feed:'') + pop + programme;
        const right = intro + personal + next + (!active?feed:'') + trending + past + news;
        return main(left, right);
      }
      return main(intro + (active?feed:'') + personal + next + pop + programme + (!active?feed:'') + trending + past + news);
    },
    click(b) { return !!o.news?.click(b); }
  };
}
