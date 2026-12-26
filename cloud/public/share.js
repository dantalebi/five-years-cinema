// Public, read-only film diary: the current programme plus (if the owner publishes it) the diary with ratings, likes and reviews.
// Reads one public-subset gist; nothing here can change anything.
// fxProfile(root, gistId, entryId, {clean, base}): clean = served at the app's own address, permalinks are base#<entry>
function fxProfile(root, id, focusId, opts) {
  opts = opts || {};
  let lang = 'en', data = null, updated = '', tab = opts.tab || (focusId ? 'diary' : ''), open = {}, withP = false, year = null, cur = focusId || '', pushed = false, listScroll = 0;
  const stv = {dec: 'n', gcl: 'g', gm: 'n', dir: 'n', cast: 'n', mv: 'm', mvall: '0', fs: 'w', ws: 'a'};  // which way each stats card (and the Films and Watchlist grids) is showing
  const shown = {films: 120, wl: 120};  // how much of a long grid is drawn
  // the games (play.js), when the page has them; ?play=duel|tonight|match opens one straight away
  const playLink = g => opts.clean ? opts.base + '?play=' + g : location.href.replace(/[?#].*$/, '') + '?play=' + g + '#' + id;
  const PL = typeof fxPlay === 'function' ? fxPlay({data: () => data, lang: () => lang, render: () => render(), feed: opts.feed || '', link: playLink, lbProxy: opts.lbProxy || '', mine: opts.mine || null}) : null;
  let wantPlay = (location.search.match(/[?&]play=(duel|tonight|match)\b/) || [])[1] || '';
  const TX = {
    en: {diary: 'Film diary', title: 'Film diary', now: 'This week', theirWeek: 'Their week', tDiary: 'Diary', tReviews: 'Reviews', tStats: 'Stats', tPlay: 'Play', tFilms: 'Films', tWl: 'Watchlist',
      fsorts: [['w', 'Last watched'], ['r', 'Rating'], ['y', 'Release year'], ['t', 'Title']], wsorts: [['a', 'Recently added'], ['y', 'Release year'], ['t', 'Title']],
      noFilms: 'No films here yet.', noWl: 'Nothing on the watchlist.', showMore: 'Show more', ofN: (a, b) => a + ' of ' + b, wlN: n => n + (n === 1 ? ' film' : ' films') + ' to watch', seenByYou: 'You’ve seen it', updated: a => 'Updated ' + a,
      prog: (n, of, rt) => of + (of === 1 ? ' film' : ' films') + (rt ? ', ' + rt : '') + (n ? ', ' + n + ' watched' : ''), end: 'Five-year plan complete.', rest: 'A week off. Nothing scheduled.',
      watched: 'Watched', min: n => n, films: n => n + (n === 1 ? ' film' : ' films'), hours: n => Number(n).toLocaleString('en-US') + (n === 1 ? ' hour' : ' hours'), avg: a => '★ ' + a + ' average', likes: n => n + (n === 1 ? ' like' : ' likes'), reviews: n => n + (n === 1 ? ' review' : ' reviews'),
      allYears: 'All time', tmatch: 'taste match', inCommon: n => n + (n === 1 ? ' film in common' : ' films in common'), favs: 'Favorite films', spoiler: 'This review may contain spoilers.', reveal: 'Show it anyway', readReview: 'Read review', open: 'Open entry', back: 'Back', backTo: n => '← ' + n, reviewBy: n => 'Review by ' + n, entryBy: n => 'Diary entry by ' + n, entry: 'Diary entry', watchedOn: 'Watched', rewatchedOn: 'Rewatched', spoilerTag: 'Spoilers', rewatch: 'Rewatch', withShort: n => 'with ' + n, cal: 'Watch calendar', perma: 'Copy link', copied: 'Link copied', more: 'Read more', less: 'Show less', noReviews: 'No reviews yet.', noDiary: 'Nothing logged yet.',
      big: {films: 'Films', hours: 'Hours', dirs: 'Directors', countries: 'Countries', multi: 'Double-feature days'},
      most: 'Most watched', best: 'Highest rated', gcl: 'Genres, countries & languages', genres: 'Genres', countries: 'Countries', languages: 'Languages',
      dirsH: 'Directors', cast: 'Cast', few: 'Not enough ratings yet.',
      spread: 'Ratings', byYear: 'Films per year', decades: 'Decades', directors: 'Most-watched directors', totals: 'Totals', rated: 'rated', liked: 'liked', reviewed: 'reviewed', runtime: 'watched',
      bad: 'This link is broken', gone: 'This profile isn’t public', fail: 'Couldn’t load this page', later: 'Try again in a few minutes.',
      ago: m => m < 1 ? 'just now' : m < 60 ? m + 'm ago' : m < 1440 ? Math.round(m / 60) + 'h ago' : Math.round(m / 1440) + 'd ago',
      hmf: m => m >= 60 ? Math.floor(m / 60) + 'h' + (m % 60 ? ' ' + (m % 60) + 'm' : '') : m + 'm', attr: 'Posters from TMDB. This product uses the TMDB API but is not endorsed or certified by TMDB.',
      inApp: 'app', links: {lb: 'Letterboxd', tg: 'Telegram', sp: 'Spotify', ig: 'Instagram', web: 'Website'}},
    fa: {diary: 'دفتر فیلم', title: 'دفتر فیلم', now: 'این هفته', theirWeek: 'برنامه‌ی این هفته', tDiary: 'دفتر', tReviews: 'ریویوها', tStats: 'آمار', tPlay: 'بازی', tFilms: 'فیلم‌ها', tWl: 'واچ‌لیست',
      fsorts: [['w', 'آخرین دیده‌شده'], ['r', 'امتیاز'], ['y', 'سال ساخت'], ['t', 'نام']], wsorts: [['a', 'تازه‌ترین'], ['y', 'سال ساخت'], ['t', 'نام']],
      noFilms: 'هنوز فیلمی نیست.', noWl: 'واچ‌لیست خالیه.', showMore: 'بیشتر', ofN: (a, b) => a + ' از ' + b, wlN: n => n + ' فیلم برای دیدن', seenByYou: 'دیدی‌ش', updated: a => 'به‌روز شده ' + a,
      prog: (n, of, rt) => n + ' از ' + of + ' دیده شد' + (rt ? ' · ' + rt : ''), end: 'برنامه‌ی پنج‌ساله تموم شده.', rest: 'این هفته برنامه نداره؛ هفته‌ی آزاده.',
      watched: 'دیدمش', min: n => n + ' دقیقه', films: n => n + ' فیلم', hours: n => n + ' ساعت', avg: a => 'میانگین ★' + a, likes: n => n + ' ♥', reviews: n => n + ' ریویو',
      discuss: 'گفت‌وگو تو کانال ↗', allYears: 'همه', tmatch: 'هم‌سلیقگی', inCommon: n => n + ' فیلم مشترک', favs: 'فیلم‌های محبوب', spoiler: 'این ریویو ممکنه داستان رو لو بده.', reveal: 'با این حال نشونم بده', readReview: 'خوندن ریویو', open: 'باز کردن', back: 'برگشت', backTo: n => '→ ' + n, reviewBy: n => 'ریویوی ' + n, entryBy: n => 'از دفتر ' + n, entry: 'از دفتر', watchedOn: 'دیده‌شده', rewatchedOn: 'دوباره دیده‌شده', spoilerTag: 'اسپویل', rewatch: 'دوباره‌دیدن', withShort: n => 'با ' + n, cal: 'تقویم تماشا', perma: 'کپی لینک', copied: 'لینک کپی شد', more: 'ادامه', less: 'کمتر', noReviews: 'هنوز ریویویی نیست.', noDiary: 'هنوز چیزی ثبت نشده.',
      big: {films: 'فیلم', hours: 'ساعت', dirs: 'کارگردان', countries: 'کشور', multi: 'روزِ چندفیلمی'},
      most: 'بیشترین', best: 'بالاترین امتیاز', gcl: 'ژانر، کشور و زبان', genres: 'ژانرها', countries: 'کشورها', languages: 'زبان‌ها',
      dirsH: 'کارگردان‌ها', cast: 'بازیگرها', few: 'هنوز فیلم امتیازدارِ کافی این‌جا نیست.',
      spread: 'پخش امتیازها', byYear: 'فیلم‌ها در هر سال', decades: 'به تفکیک دهه', directors: 'کارگردان‌های پرتکرار', totals: 'جمع', rated: 'امتیازدار', liked: 'قلب‌دار', reviewed: 'ریویودار', runtime: 'زمان کل',
      bad: 'این لینک کامل نیست', gone: 'این صفحه دیگه منتشر نمی‌شه', fail: 'الان باز نشد', later: 'چند دقیقه‌ی دیگه دوباره امتحان کن.',
      ago: m => m < 1 ? 'همین الان' : m < 60 ? m + ' دقیقه پیش' : m < 1440 ? Math.round(m / 60) + ' ساعت پیش' : Math.round(m / 1440) + ' روز پیش',
      inApp: 'اپ', links: {lb: 'لترباکس', tg: 'تلگرام', sp: 'اسپاتیفای', ig: 'اینستاگرام', web: 'وب‌سایت'},
      hmf: m => m >= 60 ? Math.floor(m / 60) + ' ساعت و ' + (m % 60) + ' دقیقه' : m + ' دقیقه', attr: 'پوسترها: TMDB. This product uses the TMDB API but is not endorsed or certified by TMDB.'},
  };
  const T = () => TX[lang];
  const fa = n => lang === 'fa' ? Number(n).toLocaleString('fa-IR') : String(n);
  const faDigits = s => lang === 'fa' ? String(s).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]) : String(s).replace(/\b\d{4,}\b/g, n => (n.length === 4 && /^(18|19|20)\d\d$/.test(n)) ? n : Number(n).toLocaleString('en-US'));
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const day = /^\d{4}-\d\d-\d\d$/;
  const fmt = (o) => new Intl.DateTimeFormat(lang === 'fa' ? 'fa-IR-u-ca-persian' : 'en-US', o);
  const pdate = v => { try { return day.test(v) ? fmt({day: 'numeric', month: 'short'}).format(new Date(v + 'T12:00:00')) : ''; } catch (e) { return ''; } };
  const ago = iso => { const m = Math.round((Date.now() - Date.parse(iso)) / 60000); return !isFinite(m) ? '' : faDigits(T().ago(m)); };
  const okPoster = p => typeof p === 'string' && /^https:\/\/image\.tmdb\.org\/t\/p\/w\d+\/[A-Za-z0-9._-]+$/.test(p);
  // the profile backdrop, like Letterboxd's: a still across the top, fading into the page
  const hero = () => data && data.bd && okPoster(data.bd.p) ? `<div class="fx-hero" style="${fxCropStyle(data.bd)}" aria-hidden="true"><img alt="" src="${data.bd.p}" srcset="${data.bd.p.replace(/\/w\d+\//, '/w780/')} 780w, ${data.bd.p} 1280w" sizes="100vw" decoding="async"></div>` : '';
  const okSlug = l => typeof l === 'string' && /^[a-z0-9-]+$/.test(l);
  const okUrl = u => typeof u === 'string' && /^https:\/\/[^\s"<>]+$/.test(u);
  const stars = r => { const n = Math.max(0, Math.min(10, Math.round(+r || 0))); return n ? '★'.repeat(Math.floor(n / 2)) + (n % 2 ? '½' : '') : ''; };
  const permalink = eid => opts.clean ? opts.base + '#' + eid : location.href.replace(/#.*$/, '') + '#' + id + '/' + eid;

  function poster(f) {
    if (!withP) return '';
    return `<span class="fx-pos${okPoster(f.p) ? '' : ' none'}" aria-hidden="true">${okPoster(f.p) ? `<img alt="" loading="lazy" src="${f.p}">` : ''}<span class="fx-pt" dir="ltr">${esc(f.t)}</span></span>`;
  }
  const lbUser = () => (data && data.links && /^[A-Za-z0-9_]{1,40}$/.test(data.links.lb || '')) ? data.links.lb : '';
  const siteFilm = f => opts.filmHref ? opts.filmHref({slug: okSlug(f.l) ? f.l : '', tm: +f.tm || 0, t: String(f.t || '').replace(/\s*\(\d{4}\)\s*$/, ''), y: +f.y || 0}) : '';
  function titleOf(f, own) {
    const u = lbUser(), link = okSlug(f.l) ? (own && u ? `https://letterboxd.com/${u}/film/${f.l}/` : `https://letterboxd.com/film/${f.l}/`) : (+f.tm > 0 ? `https://letterboxd.com/tmdb/${+f.tm}/` : '');
    const mm = String(f.t).match(/^(.*?)\s*\((\d{4})\)\s*$/), title = mm ? mm[1] : f.t, yr = f.y || (mm ? mm[2] : '');
    const sf = siteFilm(f);
    const t = sf ? `<a class="fx-film" href="${esc(sf)}">${esc(title)}</a>` : link ? `<a class="fx-film" href="${link}" target="_blank" rel="noopener noreferrer">${esc(title)}</a>` : `<span class="fx-film" dir="auto">${esc(title)}</span>`;
    return `<div class="fx-tl">${t}${yr ? `<span class="fx-y">${esc(yr)}</span>` : ''}</div>`;
  }
  const subOf = f => (f.d || f.m) ? `<div class="fx-sub"><span class="fx-tw">${f.d ? `<bdi>${esc(f.d)}</bdi>` : ''}${f.m ? `<span>${lang === 'fa' ? faDigits(T().hmf(+f.m)) : T().hmf(+f.m)}</span>` : ''}</span></div>` : '';
  function linksRow() {
    const t = T(), L = data.links || {}, out = [];
    const lb = lbUser();
    if (lb) {
      out.push(`<a href="https://letterboxd.com/${lb}/" target="_blank" rel="noopener noreferrer">${t.links.lb}</a>`);
    }
    [['tg', L.tg || data.ch], ['sp', L.sp], ['ig', L.ig], ['web', L.web]].forEach(([k, u]) => { if (okUrl(u)) out.push(`<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${t.links[k]}</a>`); });
    return out.length ? `<div class="fx-links"><span class="fx-tw">${out.join('')}</span></div>` : '';
  }
  // who it is: picture (when the site has them), name, pronouns, a short bio, where they are
  function ident(name) {
    const pic = opts.avatar ? opts.avatar(data) : '';
    const pron = data.pron ? `<span class="fx-pron" dir="auto">${esc(String(data.pron).slice(0, 30))}</span>` : '';
    const bio = data.bio ? `<p class="fx-bio" dir="auto">${esc(String(data.bio).slice(0, 300))}</p>` : '';
    const loc = data.loc ? `<p class="fx-loc" dir="auto">${esc(String(data.loc).slice(0, 60))}</p>` : '';
    const nm = `<div class="fx-hrow"><h1 class="fx-h1">${esc(name)}</h1>${pron}</div>`;
    return pic ? `<div class="fx-pid">${pic}<div class="fx-pidt">${nm}${loc}</div></div>${bio}` : nm + bio + loc;
  }
  function header() {
    // the numbers count films, the way Letterboxd does: every film they've watched once, logged in the diary or only
    // marked as seen, with its latest rating; reviews count diary entries
    const t = T(), d = data.diary || [];
    const {films: all, minutes: mins, average} = FilmStats.summary(d, data.seen);
    const avg = average == null ? '' : average.toFixed(1);
    const name = String(data.name || '').trim();
    const stripItems = all.length ? [
      t.films(all.length),
      t.hours(Math.round(mins / 60)),
      avg ? t.avg(avg) : '',
      all.some(e => e.h) ? t.likes(all.filter(e => e.h).length) : '',
      d.some(e => e.rv) ? t.reviews(d.filter(e => e.rv).length) : '',
    ].filter(Boolean) : [];
    const strip = stripItems.map(x => '<span>' + esc(faDigits(x)) + '</span>').join('');
    const statsJump = all.length && tab !== 'stats' ? `<button type="button" class="fx-link pf-stats-jump" data-tab="stats">${lang === 'fa' ? 'آمار کامل ←' : 'View Stats →'}</button>` : '';
    const headHtml = `${opts.top || ''}<header class="fx-head">${opts.top !== undefined ? (updated ? `<div class="fx-eye">${esc(t.updated(ago(updated)))}</div>` : '') : `<div class="fx-eye">${esc(opts.site || t.diary)}${updated ? ', ' + esc(t.updated(ago(updated))) : ''}</div>`}${ident(name || t.title)}${strip ? `<div class="fx-strip"><span class="fx-tw">${strip}</span>${statsJump}</div>` : ''}${linksRow()}${opts.headerExtra ? opts.headerExtra(lang) : ''}${tasteChip()}</header>`;
    const fav = (Array.isArray(data.fav) ? data.fav : []).filter(f => f && typeof f.t === 'string').slice(0, 4);
    const favHtml = fav.length ? `<section class="fx-favrow" aria-label="${esc(t.favs)}"><div class="fx-eye">${t.favs}</div><div class="fx-favs">${fav.map(f => {
      const sf = siteFilm(f), ext = !sf && (okSlug(f.l) ? `https://letterboxd.com/film/${f.l}/` : (+f.tm > 0 ? `https://letterboxd.com/tmdb/${+f.tm}/` : ''));
      const href = sf || ext;
      const capMeta = [f.d, f.y].filter(Boolean).join(', ');
      const inner = `${okPoster(f.p) ? `<img alt="" src="${esc(f.p)}" loading="lazy" decoding="async">` : `<span class="fx-favt">${esc(f.t)}</span>`}`;
      const attrs = sf ? ' data-app' : ' target="_blank" rel="noopener noreferrer"';
      return `<div class="fx-fav">${href ? `<a class="fx-favb" href="${esc(href)}"${attrs} title="${esc(f.t)}${capMeta ? ' (' + esc(capMeta) + ')' : ''}">${inner}</a>` : `<span class="fx-favb">${inner}</span>`}</div>`;
    }).join('')}</div></section>` : '';
    let h = favHtml ? `<div class="pf-top">${headHtml}${favHtml}</div>` : headHtml;
    const tabsL = tabList();
    if (tabsL.length > 1) h += `<nav class="fx-tabs" role="tablist">${tabsL.map(([k, l]) => `<button type="button" role="tab" aria-selected="${tab === k}" data-tab="${k}">${l}</button>`).join('')}</nav>`;
    return h;
  }
  // what they've watched comes first (the diary opens a profile); their plan's week near the end, and not on your own
  // profile (it's on your Home already) unless there's nothing else to show
  function tabList() {
    const t = T(), hasD = (data.diary || []).length || (Array.isArray(data.seen) && data.seen.length);
    const rest = (hasD || opts.noWeek ? [['diary', t.tDiary], ['films', t.tFilms], ['reviews', t.tReviews], ['stats', t.tStats]] : []).concat(Array.isArray(data.wl) ? [['wl', t.tWl]] : [], (opts.extraTabs || []).map(x => [x.id, x.label]));
    const week = opts.noWeek && rest.length ? [] : [['now', rest.length ? t.theirWeek : t.now]];
    return rest.concat(week, PL && hasD ? [['play', t.tPlay]] : []);
  }
  // a signed-in visitor sees at once how close their taste is to this person's
  function tasteChip() {
    const r = PL && PL.quick ? PL.quick() : null, t = T();
    if (!r || !r.common) return '';
    return `<button type="button" class="fx-tchip" data-tmatch>${r.score != null ? `<b>${faDigits(r.score)}%</b> ${esc(t.tmatch)}, ` : ''}${esc(faDigits(t.inCommon(r.common)))}</button>`;
  }
  function nowView() {
    const t = T(), now = data.now || {films: data.films || [], rest: data.rest, end: data.end}, films = Array.isArray(now.films) ? now.films : [];
    if (now.end) return `<section class="fx-rest"><p>${t.end}</p></section>`;
    if (now.rest && !films.length) return `<section class="fx-rest"><p>${t.rest}</p></section>`;
    const rt = films.reduce((a, f) => a + (+f.m || 0), 0);
    let h = `<div class="fx-eye">${esc(faDigits(t.prog(films.filter(f => f.w).length, films.length, rt ? t.hmf(rt) : '')))}</div>`;
    h += `<div class="fx-bars" aria-hidden="true">${films.map(f => `<i class="N${f.w ? ' on' : ''}"></i>`).join('')}</div>`;
    h += '<ul class="fx-list">' + films.map(f => {
      const watched = f.w ? `<div class="fx-seen">${t.watched}${pdate(f.w) ? ' ' + pdate(f.w) : ''}</div>` : '';
      return `<li class="fx-i fx-ro${f.w ? ' done' : ''}">${poster(f)}<div class="fx-b">${titleOf(f)}${subOf(f)}${watched}</div><div class="fx-acts"><span class="fx-chk" aria-hidden="true">${f.w ? '✓' : ''}</span></div></li>`;
    }).join('') + '</ul>';
    return h;
  }
  const tagsOf = e => Array.isArray(e.tg) ? e.tg.filter(x => typeof x === 'string').slice(0, 8) : [];
  function metaOf(e, withDate) {
    const t = T(), tags = tagsOf(e);
    return (e.r || e.h || e.rw || e.rv || e.ww || tags.length || withDate) ? `<div class="fx-dm">${e.r ? `<span class="fx-mini" dir="ltr">${stars(e.r)}</span>` : ''}${e.h ? `<i class="fx-ico lk" title="${esc(t.liked)}"></i>` : ''}${e.rw ? `<i class="fx-ico rw" title="${esc(t.rewatch)}"></i>` : ''}${e.rv ? `<i class="fx-ico rv" title="${esc(t.reviewed)}"></i>` : ''}${withDate ? `<span class="fx-hd">${t.watched} ${pdate(e.w)}</span>` : ''}${e.ww ? `<span class="fx-ww">${esc(t.withShort(String(e.ww).slice(0, 80)))}</span>` : ''}${tags.map(x => `<span class="fx-tagc">${esc(x.slice(0, 30))}</span>`).join('')}</div>` : '';
  }
  // a row in the diary or reviews list
  function entry(e, inReviews) {
    const t = T(), withDate = inReviews;
    // the diary only says there is a review; the reviews tab shows four lines (never a spoiler)
    const rv = !e.rv || !inReviews ? '' : e.sp ? `<p class="fx-spnote">${t.spoiler}</p>` : `<p class="fx-rvx fx-clamp" dir="auto">${esc(fxExcerpt(e.rv,1200))}</p>`;
    return `<li class="fx-de fx-tap" data-entry="${esc(e.id)}" id="e-${esc(e.id)}"><span class="fx-dday">${faDigits(day.test(e.w) ? +e.w.slice(8) : '')}</span>${poster(e)}
      <div class="fx-b">${titleOf(e, true)}${subOf(e)}${metaOf(e, withDate)}${rv}${e.rv ? `<button type="button" class="fx-link fx-rvb" data-entry="${esc(e.id)}">${t.readReview}</button>` : ''}</div>
      <button type="button" class="entry-open" data-entry="${esc(e.id)}" aria-label="Open entry for ${esc(e.t)}">›</button></li>`;
  }
  // one entry on its own page: the full review, behind a choice if it has spoilers
  function entryView(e) {
    const t = T(), name = String(data.name || '').trim(), tags = tagsOf(e);
    const longDate = day.test(e.w) ? fmt({weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'}).format(new Date(e.w + 'T12:00:00')) : '';
    const big = withP ? `<span class="fx-pos fx-epos${okPoster(e.p) ? '' : ' none'}" aria-hidden="true">${okPoster(e.p) ? `<img alt="" src="${e.p.replace(/\/w\d+\//, '/w342/')}">` : ''}<span class="fx-pt" dir="ltr">${esc(e.t)}</span></span>` : '';
    // whose it is, their name opening their profile
    const who = opts.profileHref ? `<a class="fx-ewho" href="${esc(opts.profileHref)}" dir="auto">${esc(name)}</a>` : `<bdi>${esc(name)}</bdi>`;
    const eye = e.rv ? (name ? esc(t.reviewBy('\u0001')).replace('\u0001', who) : esc(t.tReviews)) : (name ? esc(t.entryBy('\u0001')).replace('\u0001', who) : esc(t.entry));
    const sf = siteFilm(e), poster = big && sf ? `<a class="fx-eposl" href="${esc(sf)}" tabindex="-1" aria-hidden="true">${big}</a>` : big;
    const rv = !e.rv ? '' : (e.sp && !open['sp:' + e.id]) ? `<div class="fx-spgate"><p>${t.spoiler}</p><button type="button" class="fx-btn" data-spoil="${esc(e.id)}">${t.reveal}</button></div>` : `<div class="fx-rvfull" dir="auto">${esc(e.rv)}</div>`;
    const rating = e.r || e.h ? `<div class="fx-erate" dir="ltr">${e.r ? `<span class="fx-stars big" style="--r:${+e.r}" aria-label="${stars(e.r)}"></span>` : ''}${e.h ? '<span class="fx-heart big on" aria-hidden="true"></span>' : ''}</div>` : '';
    return `<article class="fx-entry">
      <div class="fx-efilm">${poster}<div class="fx-b"><div class="fx-eye">${eye}</div>${titleOf(e, true)}${subOf(e)}</div></div>
      ${rating}
      <div class="fx-ewhen">${e.rw ? `<i class="fx-ico rw" aria-hidden="true"></i>${t.rewatchedOn}` : t.watchedOn} ${esc(longDate)}${e.ww ? `, <span class="fx-ww">${esc(t.withShort(String(e.ww).slice(0, 80)))}</span>` : ''}</div>
      ${rv}
      ${tags.length ? `<div class="fx-dm">${tags.map(x => `<span class="fx-tagc">${esc(x.slice(0, 30))}</span>`).join('')}</div>` : ''}
      <div class="fx-row entry-actions">
        ${opts.editEntry ? `<button type="button" class="fx-btn" data-edit-entry="${esc(e.id)}">Edit entry</button>` : ''}
        ${!opts.canShare || opts.canShare() ? `<button type="button" class="fx-btn" data-perma="${esc(e.id)}">Share</button>` : ''}
        ${opts.editEntry ? `<button type="button" class="fx-link" data-delete-entry="${esc(e.id)}">Delete entry</button>` : ''}
      </div>
    </article>`;
  }
  // years as the reader counts them (Solar Hijri for Persian readers, unless they chose otherwise)
  const jal = () => typeof fxJalOn === 'function' && fxJalOn(lang, {'cfg:cal': opts.cal ? opts.cal() : null});
  const yw = e => { const w = String((e && e.w) || ''); return /^\d{4}-\d\d-\d\d$/.test(w) ? (jal() ? fxYearOf(w, true) : w.slice(0, 4)) : ''; };
  const years = () => [...new Set((data.diary || []).map(yw).filter(Boolean))].sort().reverse();
  const inYear = () => { const ys = years(); if (year === null || (year !== 'all' && !ys.includes(year))) year = ys.length > 1 ? ys[0] : 'all'; return year === 'all' ? (data.diary || []) : (data.diary || []).filter(e => yw(e) === year); };
  function yearNav() {
    const ys = years();
    return ys.length > 1 || (tab === 'stats' && ys.length === 1) ? `<nav class="fx-years">${ys.concat('all').map(y => `<button type="button" data-year="${y}" aria-pressed="${year === y}">${y === 'all' ? T().allYears : faDigits(y)}</button>`).join('')}</nav>` : '';
  }
  function diaryView() {
    const d = inYear();
    if (!d.length) return `<p class="fx-muted">${T().noDiary}</p>`;
    const mf = fmt({month: 'long', year: 'numeric'});
    let h = '<div class="fx-diary">', month = '';
    d.forEach(e => {
      const mk = day.test(e.w) ? mf.format(new Date(e.w + 'T12:00:00')) : '—';
      if (mk !== month) { if (month) h += '</ul>'; month = mk; h += `<h2 class="fx-mon">${esc(mk)}</h2><ul class="fx-dl">`; }
      h += entry(e, false);
    });
    return h + '</ul></div>';
  }
  function reviewsView() {
    const d = inYear().filter(e => e.rv);
    if (!d.length) return `<p class="fx-muted">${T().noReviews}</p>`;
    return '<ul class="fx-dl fx-revs">' + d.map(e => entry(e, true)).join('') + '</ul>';
  }
  // TMDB genre ids → names (the film list; TV genres were mapped onto these when looked up)
  const GEN = {28: ['Action', 'اکشن'], 12: ['Adventure', 'ماجرایی'], 16: ['Animation', 'انیمیشن'], 35: ['Comedy', 'کمدی'], 80: ['Crime', 'جنایی'], 99: ['Documentary', 'مستند'],
    18: ['Drama', 'درام'], 10751: ['Family', 'خانوادگی'], 14: ['Fantasy', 'فانتزی'], 36: ['History', 'تاریخی'], 27: ['Horror', 'وحشت'], 10402: ['Music', 'موسیقی'],
    9648: ['Mystery', 'معمایی'], 10749: ['Romance', 'عاشقانه'], 878: ['Science Fiction', 'علمی‌تخیلی'], 10770: ['TV Movie', 'فیلم تلویزیونی'], 53: ['Thriller', 'هیجان‌انگیز'],
    10752: ['War', 'جنگی'], 37: ['Western', 'وسترن']};
  const dn = (type, code) => { try { return new Intl.DisplayNames([lang], {type}).of(code) || code; } catch (e) { return code; } };
  const label = {g: id => (GEN[id] || [])[lang === 'fa' ? 1 : 0] || '', c: code => dn('region', code), l: code => dn('language', code === 'cn' ? 'yue' : code)};
  const avgTxt = v => '★ ' + (lang === 'fa' ? Number(v).toLocaleString('fa-IR', {minimumFractionDigits: 1, maximumFractionDigits: 1}) : v.toFixed(1));
  const seg = (key, opts) => `<div class="fx-years fx-seg" role="group">${opts.map(([v, l]) => `<button type="button" data-st="${key}:${v}" aria-pressed="${stv[key] === v}">${esc(l)}</button>`).join('')}</div>`;
  const {filmsOf, tally} = FilmStats;
  const minR = () => year === 'all' ? 3 : 2;
  function ranked(rows, mode, max) {
    if (mode === 'n') return rows.sort((x, y) => y[1] - x[1] || y[3] - x[3]).slice(0, max);
    return rows.filter(r => r[2] >= minR()).sort((x, y) => y[3] - x[3] || y[2] - x[2]).slice(0, max);
  }
  function barList(rows, mode, name) {
    if (!rows.length) return `<p class="fx-muted fx-few">${T().few}</p>`;
    const mx = mode === 'n' ? Math.max(...rows.map(r => r[1])) : 5;
    return `<div class="fx-rows fx-wide">${rows.map(r => `<div class="fx-rowbar"><span class="fx-rk"><bdi>${esc(name(r[0]))}</bdi></span><span class="fx-rb"><i style="width:${Math.max(2, Math.round((mode === 'n' ? r[1] : r[3]) / mx * 100))}%"></i></span><span class="fx-rn" dir="ltr">${mode === 'n' ? fa(r[1]) : avgTxt(r[3])}</span></div>`).join('')}</div>`;
  }
  function nameList(rows, mode) {
    if (!rows.length) return `<p class="fx-muted fx-few">${T().few}</p>`;
    const nm = n => opts.dirHref && opts.dirLinks ? `<a href="${esc(opts.dirHref(n))}" data-app>${esc(n)}</a>` : esc(n);
    return `<ol class="fx-top">${rows.map(r => `<li><bdi>${nm(r[0])}</bdi><span class="fx-rn"><bdi>${mode === 'n' ? esc(faDigits(T().films(r[1]))) : avgTxt(r[3]) + ', ' + fa(r[2])}</bdi></span></li>`).join('')}</ol>`;
  }
  const card = (title, tools, body) => `<section class="fx-card"><div class="fx-cardh"><h2>${title}</h2>${tools || ''}</div>${body}</section>`;
  const dirsOf = FilmStats.directors;
  let awaitingCredits = false;
  // ---- every film they've watched, and their watchlist: poster grids ----

  function gridCell(f, extra) {
    if (!okPoster(f.p) && opts.fill) { const x = opts.fill(f); if (x) f = Object.assign({}, f, {tm: +f.tm > 0 ? f.tm : x.tm, p: x.p || f.p}); }
    const href = siteFilm(f) || (okSlug(f.l) ? 'https://letterboxd.com/film/' + f.l + '/' : (+f.tm > 0 ? 'https://letterboxd.com/tmdb/' + (+f.tm) + '/' : ''));
    const title = String(f.t || '').replace(/\s*\(\d{4}\)\s*$/, ''), lab = title + (f.y ? ' (' + f.y + ')' : '');
    const pic = okPoster(f.p) ? `<img src="${esc(f.p.replace(/\/w\d+\//, '/w185/'))}" alt="" loading="lazy" decoding="async">` : `<span class="fx-pgt" dir="auto">${esc(title)}</span>`;
    const seenMine = opts.seenMine && opts.seenMine(f);
    const inner = pic + (seenMine ? `<i class="fx-pgy" title="${esc(T().seenByYou)}"></i>` : '');
    const box = href ? `<a class="fx-pg" href="${esc(href)}"${href.startsWith('http') ? ' target="_blank" rel="noopener noreferrer"' : ''} title="${esc(lab)}" aria-label="${esc(lab)}">${inner}</a>` : `<span class="fx-pg" title="${esc(lab)}">${inner}</span>`;
    return `<li>${box}${extra || ''}</li>`;
  }
  const marks = f => (f.r || f.h) ? `<span class="fx-pgm">${f.r ? `<span>${'★'.repeat(Math.floor(f.r / 2))}${f.r % 2 ? '½' : ''}</span>` : ''}${f.h ? '<i class="fx-ico lk"></i>' : ''}</span>` : '';
  function moreBtn(k, n) { return n > shown[k] ? `<div class="fx-pgmore"><button type="button" class="fx-btn" data-pgmore="${k}">${T().showMore}</button><span class="fx-muted">${esc(faDigits(T().ofN(shown[k], n)))}</span></div>` : ''; }
  function filmsView() {
    // every film, all time (the diary's own tabs go year by year)
    const t = T(), d = data.diary || [], extra = Array.isArray(data.seen) ? data.seen : [];
    const films = filmsOf(d.concat(extra));
    const by = {w: (a, b) => String(b.w || '').localeCompare(String(a.w || '')), r: (a, b) => (b.r || 0) - (a.r || 0) || String(b.w || '').localeCompare(String(a.w || '')), y: (a, b) => (b.y || 0) - (a.y || 0), t: (a, b) => String(a.t).localeCompare(String(b.t))}[stv.fs] || null;
    if (by) films.sort(by);
    if (!films.length) return `<p class="fx-muted">${t.noFilms}</p>`;
    return `<div class="fx-pgbar"><span class="fx-muted">${esc(faDigits(t.films(films.length)))}</span>${seg('fs', t.fsorts)}</div><ul class="fx-pgrid">${films.slice(0, shown.films).map(f => gridCell(f, marks(f))).join('')}</ul>${moreBtn('films', films.length)}`;
  }
  function wlView() {
    const t = T(); let films = (data.wl || []).filter(f => f && typeof f.t === 'string');
    if (stv.ws === 'y') films = films.slice().sort((a, b) => (b.y || 0) - (a.y || 0)); else if (stv.ws === 't') films = films.slice().sort((a, b) => String(a.t).localeCompare(String(b.t)));
    if (!films.length) return `<p class="fx-muted">${t.noWl}</p>`;
    return `<div class="fx-pgbar"><span class="fx-muted">${esc(faDigits(t.wlN(films.length)))}</span>${seg('ws', t.wsorts)}</div><ul class="fx-pgrid">${films.slice(0, shown.wl).map(f => gridCell(f)).join('')}</ul>${moreBtn('wl', films.length)}`;
  }
  // Let readers look behind a calendar month without turning 365 small cells into buttons.
  function watchCalendar(d, t) {
    if (typeof fxCalendar !== 'function') return '';
    const now = new Date();
    const today = new Date(now.getTime() - now.getTimezoneOffset() * 6e4).toISOString().slice(0,10);
    const dated = d.filter(e => day.test(e.w));
    const months = [...new Set(dated.map(e => e.w.slice(0,7)))].sort().reverse();
    const period = year === 'all' && months.length && months[0].slice(0,4) === months.at(-1).slice(0,4) && !jal()
      ? months[0].slice(0,4) : year;
    const calendar = fxCalendar(dated.map(e => e.w), period, lang, today, FX_CAL_L[lang], jal());
    const label = lang !== 'en' ? t.cal : t.cal + ' · ' + (period === 'all' ? 'Last 12 months' : period);
    const caption = `<h2>${esc(label)}</h2>`;
    if (opts.only !== 'stats' || !months.length || lang !== 'en') {
      return `<section class="fx-card">${caption}${calendar}</section>`;
    }
    const selected = months.includes(opts.keep.month) ? opts.keep.month : '';
    const fmt = new Intl.DateTimeFormat('en', {month:'long', year:'numeric', timeZone:'UTC'});
    const menu = `<select data-st-month aria-label="Films by month"><option value="">Browse films by month</option>${months.map(m =>
      `<option value="${m}"${selected === m ? ' selected' : ''}>${fmt.format(new Date(m + '-01T12:00Z'))}</option>`).join('')}</select>`;
    const list = !selected ? '' : `<ol class="st-month">${dated.filter(e => e.w.startsWith(selected)).map(e =>
      `<li><time datetime="${e.w}">${e.w.slice(8)}</time><a href="${esc(siteFilm(e))}" data-app>${esc(e.t)}</a><span>${e.r ? e.r / 2 + ' ★' : ''}</span></li>`).join('')}</ol>`;
    return `<section class="fx-card st-calendar">${caption}${menu}${list || calendar}</section>`;
  }

  function creditsView(films) {
    const index = new Map();
    for (const f of films) {
      const names = dirsOf(f);
      for (const name of names.length ? names : ['']) {
        if (!index.has(name)) index.set(name,[]);
        index.get(name).push(f);
      }
    }
    const names = [...index.keys()].filter(Boolean).sort((a,b)=>a.localeCompare(b,'en'));
    const missing = index.get('') || [];
    const choice = opts.keep.credit;
    const selected = index.get(choice) || [];
    const option = (name,label) => `<option value="${esc(name)}"${choice===name?' selected':''}>${esc(label)}</option>`;
    return `<div class="st-credits"><label>Films by director
      <select data-credits><option value="">Choose a director…</option>
        ${missing.length?option('@missing','Missing credits ('+missing.length+')'):''}
        ${names.map(n=>option(n,n+' ('+index.get(n).length+')')).join('')}</select></label>
      <small>Each film counts once, including rewatches.${missing.length?' Director unknown for '+missing.length+(missing.length===1?' film.':' films.'):''}</small>
      <ul>${(choice==='@missing'?missing:choice?selected:[]).map(f=>`<li>${titleOf(f)}</li>`).join('')}</ul></div>`;
  }
  function movementsView(films, C) {
    if (!C || typeof FilmStats.movements !== 'function') return '';
    const m = FilmStats.movements(films, C);
    if (!m.totalMovements && !m.totalPeriods) return '';
    const isPeriods = stv.mv === 'p';
    const list = isPeriods ? m.periods : m.movements;
    const explored = list.filter(x => x.seen > 0);
    const showAll = stv.mvall === '1' || !explored.length;
    const rows = showAll ? list : explored.slice(0, 12);
    const span = x => x.from && x.to ? `${x.from}–${x.to}` : x.from ? `${x.from}–` : '';
    const tools = `<div class="fx-segs">${seg('mv', [['m', 'Movements'], ['p', 'Eras']])}${explored.length ? seg('mvall', [['0', 'Explored'], ['1', 'All ' + list.length]]) : ''}</div>`;
    const summaryLine = `<p class="st-mv-sub">${m.exploredMovements} of ${m.totalMovements} movements explored · ${m.exploredPeriods} of ${m.totalPeriods} eras</p>`;
    const body = rows.length
      ? `<div class="st-mv-grid">${rows.map(x => `<a class="st-mv-row${x.seen ? '' : ' st-mv-unseen'}" href="/discover/movement/${esc(x.id)}" data-app>
          <span class="st-mv-top"><span class="st-mv-name">${esc(x.name)}${span(x) ? ` <small>${esc(span(x))}</small>` : ''}</span><span class="st-mv-num">${x.seen} / ${x.total}</span></span>
          <span class="st-mv-bar" aria-hidden="true"><i style="width:${x.seen ? Math.max(3, x.pct) : 0}%"></i></span>
        </a>`).join('')}</div>`
      : '<p class="fx-muted">None of these films belong to a catalogued movement yet. <a class="fx-link" href="/discover" data-app>Browse Movements in Discover →</a></p>';
    return `<section class="fx-card st-explore"><div class="fx-cardh"><h2>Movements &amp; eras</h2>${tools}</div>${summaryLine}${body}</section>`;
  }
  function statsView() {
    // all time also counts the films marked watched with no diary entry, as Letterboxd's stats do
    const t = T(), d = inYear(), extra = year === 'all' ? data.seen : [], {films, minutes, average} = FilmStats.summary(d, extra), mw = [['n', t.most], ['r', t.best]];
    const local = opts.only === 'stats';
    const C = fxCat.get();
    if (C && local) {
      for (const f of films) {
        if (Array.isArray(f.c) && f.c.length) continue;
        const row = fxCat.credit(f);
        if (row?.c.length) f.c = row.c.map(i => C.countries[i]);
      }
    }
    if (!C && !awaitingCredits && ['idle','loading'].includes(fxCat.status()) && films.length) {
      awaitingCredits = true;
      fxCat.load().then(()=>{
        if (root.isConnected && (local || tab === 'stats')) render();
      },()=>{}).finally(()=>{ awaitingCredits = false; });
    }
    const hasMeta = films.some(f => Array.isArray(f.g) || Array.isArray(f.c));
    // the headline numbers
    const days = {}; d.forEach(e => { if (day.test(e.w)) days[e.w] = (days[e.w] || 0) + 1; });
    const num = n => Number(n).toLocaleString(lang === 'fa' ? 'fa-IR' : 'en-US');
    const big = [[num(films.length), t.big.films], [num(Math.round(minutes / 60)), t.big.hours],
      [num(new Set(films.flatMap(dirsOf)).size), t.big.dirs]];
    if (hasMeta) big.push([num(new Set(films.flatMap(f => f.c || [])).size), t.big.countries]);
    big.push([num(Object.values(days).filter(n => n > 1).length), t.big.multi]);
    // each number sized to its own column, so four-digit ones (1,304 films) never run into their neighbours on a phone
    let h = `<section class="fx-big" dir="${lang === 'fa' ? 'rtl' : 'ltr'}">${big.map(([n, l]) => `<div><b data-n="${Math.min(8, String(n).length)}">${n}</b><span>${esc(l)}</span></div>`).join('')}</section>`;
    if (lang === 'en') {
      const years = new Map();
      for (const e of data.diary) if (day.test(e.w)) {
        const y = e.w.slice(0,4);
        years.set(y, (years.get(y) || 0) + 1);
      }
      const wrapYear = [...years.keys()].sort().reverse().find(y => years.get(y) >= 3 && (year === 'all' || year === y));
      h += '<p class="st-detail">' + [num(d.length) + (d.length === 1 ? ' diary entry' : ' diary entries'),
        average == null ? '' : average.toFixed(1) + ' ★ average', extra.length ? num(extra.length) + ' undated' : ''].filter(Boolean).join(' · ') + '</p>';
      if (wrapYear && opts.only === 'stats') h += `<button type="button" class="st-reel" data-wrapped="${wrapYear}"><span>${wrapYear} on air</span><small>Your year in film →</small></button>`;
    }
    h += watchCalendar(d, t);
    if (opts.only === 'stats') h += cinemaMap(films);
    h += movementsView(films, C);
    const hist = Array(11).fill(0); films.forEach(e => { const r = Math.round(+e.r || 0); if (r >= 1 && r <= 10) hist[r]++; });
    const hm = Math.max(1, ...hist);
    h += `<section class="fx-card"><h2>${t.spread}</h2><div class="fx-hist2" dir="ltr">${hist.slice(1).map((n, k) => `<div class="fx-bar" title="${(k + 1) / 2}★: ${n}"><i style="height:${Math.round(n / hm * 100)}%"></i></div>`).join('')}</div><div class="fx-hist2-ax" dir="ltr"><span>½★</span><span>★★★★★</span></div></section>`;
    // decades: how many, or how well liked
    const dec = tally(films, f => f.y ? [Math.floor(f.y / 10) * 10] : []);
    const decRows = stv.dec === 'n' ? dec.sort((x, y) => x[0] - y[0]) : ranked(dec, 'r', 12);
    h += card(t.decades, seg('dec', mw), barList(decRows, stv.dec, k => faDigits(k) + (lang === 'fa' ? '' : 's')));
    if (year === 'all') {
      const yc = {}; d.forEach(e => { const y = yw(e); if (y) yc[y] = (yc[y] || 0) + 1; });
      const yk = Object.keys(yc).sort(), ym = Math.max(1, ...Object.values(yc));
      if (yk.length > 1) h += `<section class="fx-card"><h2>${t.byYear}</h2><div class="fx-rows fx-wide">${yk.map(k => `<div class="fx-rowbar"><span class="fx-rk">${faDigits(k)}</span><span class="fx-rb"><i style="width:${Math.round(yc[k] / ym * 100)}%"></i></span><span class="fx-rn">${fa(yc[k])}</span></div>`).join('')}</div></section>`;
    }
    // genres, countries and languages, the way Letterboxd groups them
    if (hasMeta) {
      const pick = {g: f => f.g || [], c: f => f.c || [], l: f => f.lg && f.lg !== 'xx' ? [f.lg] : []}[stv.gcl];
      const rows = ranked(tally(films, pick), stv.gm, 10);
      h += card(t.gcl, `<div class="fx-segs">${seg('gcl', [['g', t.genres], ['c', t.countries], ['l', t.languages]])}${seg('gm', mw)}</div>`, barList(rows, stv.gm, label[stv.gcl]));
    }
    opts.dirLinks = true; h += card(t.dirsH, seg('dir', mw), nameList(ranked(tally(films, dirsOf), stv.dir, 10), stv.dir) + (local && opts.keep && films.length ? creditsView(films) : '')); opts.dirLinks = false;
    if (hasMeta) h += card(t.cast, seg('cast', mw), nameList(ranked(tally(films, f => f.ca || []), stv.cast, 10), stv.cast));
    const mins = d.reduce((a, e) => a + (+e.m || 0), 0);
    h += `<section class="fx-card"><h2>${t.totals}</h2><div class="fx-eye fx-strip"><span class="fx-tw">${[t.films(d.length), t.runtime + ' ' + t.hmf(mins), d.filter(e => e.r).length + ' ' + t.rated, d.filter(e => e.h).length + ' ' + t.liked, d.filter(e => e.rv).length + ' ' + t.reviewed].map(x => '<span>' + esc(faDigits(x)) + '</span>').join('')}</span></div></section>`;
    return h;
  }
  function render() {
    const t = T();
    if (opts.only !== 'stats') {
      const items = [...(data.now?.films || data.films || []), ...data.diary, ...data.seen, ...(data.wl || [])];
      for (const item of items) {
        if (!item || okPoster(item.p)) continue;
        const filled = fxCat.illustrated(item);
        if (okPoster(filled.p)) item.p = filled.p;
        else if (!fxCat.get() && opts.fill) { opts.fill(item); break; }
      }
      withP = items.some(f=>f && okPoster(f.p));
    }
    if (opts.only === 'stats') {
      // inside the app the page is redrawn often: the year and the cards' choices are kept across redraws (opts.keep)
      if (opts.keep) { if (opts.keep.year !== undefined && year === null) year = opts.keep.year; else opts.keep.year = year; Object.assign(stv, opts.keep.stv || {}); opts.keep.stv = Object.assign({}, stv); }
      const body = statsView();
      if (opts.keep) opts.keep.year = year;
      root.innerHTML = `<div class="fx-statsonly" dir="${lang === 'fa' ? 'rtl' : 'ltr'}">${yearNav()}${body}</div>`; return;
    }
    document.documentElement.lang = lang; document.documentElement.dir = lang === 'fa' ? 'rtl' : 'ltr';
    document.title = (data && data.name ? data.name + ' – ' : '') + (opts.site || t.title);
    const dir = lang === 'fa' ? 'rtl' : 'ltr', e = cur ? (data.diary || []).find(x => x.id === cur) : null;
    if (e) {
      const name = String(data.name || '').trim() || t.title;
      document.title = (e.t || '') + ' – ' + name;
      root.innerHTML = `<div class="fx fx-share fx-pub fx-epage${withP ? ' fx-hasp' : ''}" dir="${dir}"><nav class="fx-ebar"><button type="button" class="fx-link fx-backl" data-back>${esc((opts.canBack ? opts.canBack() : pushed) ? '← ' + t.back : t.backTo(name))}</button></nav>${entryView(e)}<footer class="fx-foot fx-muted" dir="ltr">${esc(t.attr)}</footer></div>`;
      return;
    }
    // no tab asked for, or one this profile doesn't have (an address for a diary that's private, say): its first
    if (!tab || !tabList().some(x => x[0] === tab)) tab = tabList()[0][0];
    const xtab = (opts.extraTabs || []).find(x => x.id === tab);
    const body = xtab ? xtab.view() : tab === 'diary' ? diaryView() : tab === 'films' ? filmsView() : tab === 'wl' ? wlView() : tab === 'reviews' ? reviewsView() : tab === 'stats' ? statsView() : tab === 'play' && PL ? PL.view() : nowView();
    const yn = xtab || tab === 'now' || tab === 'play' || tab === 'wl' || tab === 'films' ? '' : yearNav();
    function tasteOverlap() {
      if (opts.noWeek || !opts.seenMine || !data) return '';
      const seenMap = new Map();
      for (const f of (data.diary || []).concat(data.seen || [])) {
        if (!f || !opts.seenMine(f)) continue;
        const k = +f.tm > 0 ? 'tm' + f.tm : String(f.t || '').toLowerCase() + '|' + (+f.y || 0);
        if (!seenMap.has(k)) seenMap.set(k, f);
      }
      const wlMap = new Map();
      if (opts.wlMine) {
        for (const f of (data.wl || [])) {
          if (!f || !opts.wlMine(f)) continue;
          const k = +f.tm > 0 ? 'tm' + f.tm : String(f.t || '').toLowerCase() + '|' + (+f.y || 0);
          if (!wlMap.has(k)) wlMap.set(k, f);
        }
      }
      const common = [...seenMap.values()], sharedWl = [...wlMap.values()];
      if (!common.length && !sharedWl.length) return '';
      const linkFilm = f => {
        const href = opts.filmHref ? opts.filmHref(f) : '';
        const title = esc(String(f.t || '').replace(/\s*\(\d{4}\)\s*$/, ''));
        return href ? `<a href="${esc(href)}" data-app>${title}</a>` : title;
      };
      const chips = arr => arr.slice(0, 4).map(linkFilm).join(', ') + (arr.length > 4 ? ` +${arr.length - 4}` : '');
      return `<section class="pr-overlap" aria-label="In common with you">
        ${common.length ? `<div class="pr-ov-col"><span class="pr-ov-k">Films in common · <b>${common.length}</b></span><p>${chips(common)}</p></div>` : ''}
        ${sharedWl.length ? `<div class="pr-ov-col"><span class="pr-ov-k">On both watchlists · <b>${sharedWl.length}</b></span><p>${chips(sharedWl)}</p></div>` : ''}
      </section>`;
    }
    root.innerHTML = `<div class="fx fx-share fx-pub${withP ? ' fx-hasp' : ''}${hero() ? ' fx-withbd' : ''}" dir="${dir}">${hero()}${header()}${tasteOverlap()}${yn}${body}<footer class="fx-foot fx-muted" dir="ltr">${esc(t.attr)}</footer></div>`;
    // the open tab in sight in a row of tabs that scrolls sideways (Their week sits near the end)
    const tn = root.querySelector('.fx-tabs'), ts = tn && tn.querySelector('[aria-selected="true"]');
    if (ts && (ts.offsetLeft < tn.scrollLeft || ts.offsetLeft + ts.offsetWidth > tn.scrollLeft + tn.clientWidth)) tn.scrollLeft = ts.offsetLeft - 16;
  }
  function shell(title, sub) {
    document.documentElement.lang = lang; document.documentElement.dir = lang === 'fa' ? 'rtl' : 'ltr';
    root.innerHTML = `<div class="fx fx-share" dir="${lang === 'fa' ? 'rtl' : 'ltr'}"><header class="fx-head"><h1 class="fx-h1">${esc(title)}</h1></header>${sub ? `<p class="fx-muted">${esc(sub)}</p>` : ''}</div>`;
  }
  const hashFor = eid => opts.clean ? (eid ? '#' + eid : '') : '#' + id + (eid ? '/' + eid : '');
  function entryFromHash() {
    const m = opts.clean ? location.hash.match(/^#([a-z0-9-]{1,120})$/i) : location.hash.match(/^#[0-9a-f]{20,40}\/([a-z0-9-]{1,120})$/i);
    return m && m[1] !== 'signin' ? m[1] : '';
  }
  // an entry opens as a step of its own: Back returns to the same place. A site with its own addresses does the stepping (opts.openEntry)
  function openEntry(eid) { listScroll = window.scrollY; if (opts.openEntry) { opts.openEntry(eid); return; } pushed = true; location.hash = hashFor(eid) || '#'; }
  function onHash() {
    const eid = entryFromHash();
    if (eid === cur) return;
    const wasEntry = !!cur; cur = eid;
    if (!data) return;
    if (cur && !data.diary.some(x => x.id === cur)) cur = '';
    if (!cur && tab === 'now' && wasEntry) tab = 'diary';
    render(); window.scrollTo(0, cur ? 0 : listScroll);
  }
  if (opts.only === 'stats') tab = 'stats';
  else window.addEventListener('hashchange', onHash);
  root.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) { const row = !e.target.closest('a') && e.target.closest('[data-entry]'); if (row) openEntry(row.dataset.entry); return; }
    if (b.dataset.wrapped && typeof fxWrappedOpen === 'function') { fxWrappedOpen(data, b.dataset.wrapped, {who: String(data.name || '').trim(), url: opts.base || '', site: opts.site || 'TVC15'}); return; }
    if (b.hasAttribute('data-tmatch') && PL && PL.showMine()) { tab = 'play'; render(); const tb = root.querySelector('.fx-tabs'); window.scrollTo(0, tb ? tb.offsetTop - 10 : 0); return; }
    if (PL && b.dataset.pl !== undefined) { PL.click(b); return; }
    if (opts.onButton && opts.onButton(b, render)) return;
    if (b.dataset.entry) { openEntry(b.dataset.entry); return; }
    if (b.hasAttribute('data-back')) {
      if (opts.back) { opts.back(); return; }
      if (pushed) { pushed = false; history.back(); return; }
      history.replaceState(null, '', location.href.replace(/#.*$/, '') + hashFor('')); cur = ''; if (tab === 'now') tab = 'diary'; render(); window.scrollTo(0, 0); return;
    }
    if (b.dataset.tab) { tab = b.dataset.tab; render(); if (opts.onTab) opts.onTab(tab); const tb = root.querySelector('.fx-tabs'); if (tb) { const top = tb.getBoundingClientRect().top + window.scrollY - 8; if (window.scrollY > top) window.scrollTo(0, top); } }
    else if (b.dataset.year) { year = b.dataset.year; if (opts.keep) { opts.keep.year = year; opts.keep.month = ''; } render(); }
    else if (b.dataset.pgmore) { const k = b.dataset.pgmore; if (k in shown) { shown[k] += 240; render(); } }
    else if (b.dataset.st) { const [k, v] = b.dataset.st.split(':'); if (k in stv) { stv[k] = v; if (opts.keep) opts.keep.stv = Object.assign({}, stv); render(); } }
    else if (b.dataset.spoil) { open['sp:' + b.dataset.spoil] = true; render(); }
    else if (b.dataset.more) { open[b.dataset.more] = !open[b.dataset.more]; render(); }
    else if (opts.editEntry && (b.dataset.editEntry || b.dataset.deleteEntry)) {
      opts.editEntry(b.dataset.editEntry || b.dataset.deleteEntry, !!b.dataset.deleteEntry);
    } else if (b.dataset.perma && (!opts.canShare || opts.canShare())) {
      const url = permalink(b.dataset.perma);
      const copy = async () => {
        try { await navigator.clipboard.writeText(url); b.textContent = 'Link copied'; }
        catch { window.prompt('Copy this link', url); }
      };
      if (navigator.share) navigator.share({url}).catch(err => { if (err.name !== 'AbortError') copy(); });
      else copy();
    }
  });
  root.addEventListener('change', e => {
    if (opts.keep && e.target.matches('[data-credits]')) {
      opts.keep.credit = e.target.value;
      render();
      root.querySelector('[data-credits]')?.focus({preventScroll:true});
      return;
    }
    if (opts.keep && e.target.matches('[data-st-month]')) {
      opts.keep.month = e.target.value;
      render();
      root.querySelector('[data-st-month]')?.focus({preventScroll:true});
    }
  });
  root.addEventListener('change', e => { if (PL && tab === 'play') PL.change(e.target); });
  root.addEventListener('submit', e => { if (PL && tab === 'play' && e.target.dataset.plForm) { e.preventDefault(); PL.submit(e.target); } });
  async function load() {
    if (!id && !opts.data) { shell(TX.en.bad); return; }
    try {
      if (opts.data) { data = opts.data; updated = opts.updated || ''; }
      else if (opts.source) {  // the multi-user site: {updated, data} from its own server
        const r = await fetch(opts.source, {cache: 'no-store'});
        if (r.status === 404) { shell(T().gone); return; }
        if (!r.ok) throw new Error('http');
        const j = await r.json();
        data = j.data || {}; updated = new Date(+j.updated || Date.now()).toISOString();
        if (j.av !== undefined) data.av = +j.av || 0;  // the profile picture's version (the multi-user site)
      } else {
        const r = await fetch('https://api.github.com/gists/' + id, {cache: 'no-store', headers: {Accept: 'application/vnd.github+json'}});
        if (r.status === 404) { shell(T().gone); return; }
        if (!r.ok) throw new Error('http');
        const g = await r.json(), f = g.files && g.files['five-years-share.json'];
        if (!f) throw new Error('nofile');
        let txt = f.content || '{}';
        if (f.truncated && f.raw_url) txt = await fetch(f.raw_url, {cache: 'no-store'}).then(x => x.text());
        data = JSON.parse(txt); updated = g.updated_at;
      }
      lang = data.lang === 'fa' ? 'fa' : 'en';
      if (opts.lang) { const v = opts.lang(); if (v === 'fa' || v === 'en') lang = v; }  // a signed-in reader reads in their own language
      if (!Array.isArray(data.diary)) data.diary = [];
      data.diary = data.diary.filter(e => e && typeof e.t === 'string');
      data.seen = (Array.isArray(data.seen) ? data.seen : []).filter(e => e && typeof e.t === 'string');
      withP = [].concat((data.now && data.now.films) || data.films || [], data.diary).some(f => f && okPoster(f.p));
      if (cur && !data.diary.some(x => x.id === cur)) cur = '';
      if (wantPlay && PL && !cur) { tab = 'play'; PL.open(wantPlay); wantPlay = ''; }
      if (cur) { const fe = data.diary.find(x => x.id === cur); if (fe && year !== 'all' && yw(fe) !== year) year = yw(fe) || year; }
      render();
    } catch (e) {
      console.error('Profile render failed', e);
      if (opts.only === 'stats') root.textContent = 'Stats couldn’t load. Try reloading this page.';
      else if (!data) shell(T().fail, T().later);
    }
  }
  load();
  const timer = opts.data ? 0 : setInterval(() => { if (document.visibilityState === 'visible') load(); }, 300000);
  return {updateLocal(next) {
      if (!opts.data) return;
      data = next;
      if (!data.seen) data.seen = [];
      if (cur && !data.diary.some(x => x.id === cur)) cur = '';
      render();
    },
    stop: () => { clearInterval(timer); window.removeEventListener('hashchange', onHash); }, render: () => { if (data) render(); }, data: () => data, tab: () => tab,
    setTab: t => { t = t || ''; if (t !== tab) { tab = t; if (data && !cur) render(); } },
    // the entry the address names ('' for none), when the site changed the address itself
    setEntry: eid => { eid = eid || ''; if (eid === cur) return; cur = eid; if (data && cur && !data.diary.some(x => x.id === cur)) cur = ''; if (data) render(); }};
}
// share.html#<gist id>[/<entry>] — the original address, still valid for links already shared
if (document.documentElement.dataset.page === 'share') {
  const hm = location.hash.match(/^#([0-9a-f]{20,40})(?:\/([a-z0-9-]{1,120}))?$/i) || [];
  const own = typeof FY_PROFILE !== 'undefined' && FY_PROFILE.gist === hm[1];
  fxProfile(document.getElementById('root'), hm[1], hm[2] || '', own ? {feed: FY_PROFILE.feed || ''} : {});
}
