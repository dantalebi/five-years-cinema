// Read model for Stats, the owner's profile and export. No network or storage writes.
// The caller decides whether this private projection may be included in a public profile.
function fxDiarySnapshot(D, seen, posterUrl) {
  const F = D.F, FA = D.faDir || {}, lang = fxLang(seen);
  const dir = i => lang === 'fa' ? F[i][2].split(', ').map(d => FA[d] || d).join('، ') : F[i][2];
  const ovp = k => fxTmdbImg(seen['ps:' + k]);
  const pos = k => ovp(k) || (posterUrl ? posterUrl(k) || '' : '');
  const film = (i, day) => ({t: F[i][0], y: F[i][1], d: dir(i), m: F[i][3] || 0, p: pos(F[i][8]), l: F[i][5] || '', tm: F[i][16] || 0, w: day || ''});
  const diary = fxDiary(D, seen), out = {};
  out.diary = diary.map(e => {
    const md = e.md || {};
    const base = e.i != null ? film(e.i, e.date) : {t: md.t || String(e.t).replace(/\s*\(\d{4}\)\s*$/, ''), y: md.y || e.y, d: md.d || '', m: md.m || 0, p: ovp('tx:' + e.t) || fxTmdbImg(md.p) || pos('tx:' + e.t), l: '', tm: md.tm || 0, w: e.date};
    const mx = fxMeta(seen, fxMetaKey(D, e));
    if (!String(base.d || '').trim() && mx?.d) base.d = mx.d;
    return Object.assign(base, {id: fxEid(seen, e.k), r: e.r || 0, h: e.l ? 1 : 0, rv: fxExcerpt(String(e.rv || ''),20000), sp: e.sp ? 1 : 0, rw: e.rw ? 1 : 0,
      ww: String(e.ww || '').slice(0, 80), tg: String(e.tg || '').split(',').map(x => x.trim()).filter(Boolean).slice(0, 8)},
      mx ? {g: (mx.g || []).slice(0, 5), c: (mx.c || []).slice(0, 4), lg: mx.l || '', ca: (mx.a || []).slice(0, 6)} : {});
  });
  // the films with no diary entry, for the all-time stats only: no dates or reviews
  out.seen = fxWatched(D, seen, diary).map(e => {
    const md = e.md || {}, mx = fxMeta(seen, fxMetaKey(D, e));
    const base = e.i != null ? {t: F[e.i][0], y: F[e.i][1], d: dir(e.i), m: F[e.i][3] || 0} : {t: md.t || String(e.t).replace(/\s*\(\d{4}\)\s*$/, ''), y: md.y || e.y, d: md.d || '', m: md.m || 0};
    base.tm = e.i != null ? F[e.i][16] || 0 : md.tm || 0;
    if (e.i != null) base.p = pos(F[e.i][8]); else base.p = ovp('tx:' + e.t) || fxTmdbImg(md.p) || pos('tx:' + e.t);
    if (!String(base.d || '').trim() && mx?.d) base.d = mx.d;
    return Object.assign(base, {r: e.r || 0, h: e.l ? 1 : 0}, mx ? {g: (mx.g || []).slice(0, 5), c: (mx.c || []).slice(0, 4), lg: mx.l || '', ca: (mx.a || []).slice(0, 6)} : {});
  });
  return out;
}

// what the public page may show: the current programme (title, year, director, runtime, poster, log date) and,
// if enabled, the diary with ratings, likes and reviews. Never lanes, acquisition status, series, skips, the schedule or settings.
function fxShare(D, seen, posterUrl) {
  return JSON.stringify(fxProfileData(D, seen, posterUrl));
}
function fxProfileData(D, seen, posterUrl) {
  const F = D.F, FA = D.faDir || {}, lang = fxLang(seen);
  const dir = i => lang === 'fa' ? F[i][2].split(', ').map(d => FA[d] || d).join('، ') : F[i][2];
  const ovp = k => fxTmdbImg(seen['ps:' + k]);
  const pos = k => ovp(k) || (posterUrl ? posterUrl(k) || '' : '');
  const KEYIDX = fxKeyIdx(D);
  const ch = /^https:\/\/[^\s"<>]+$/.test(seen['cfg:channel'] || '') ? seen['cfg:channel'] : '';
  const okU = u => /^https:\/\/[^\s"<>]+$/.test(u || '') ? u : '';
  const links = {lb: /^[A-Za-z0-9_]{1,40}$/.test(seen['cfg:lb'] || '') ? seen['cfg:lb'] : '', tg: ch, sp: okU(seen['cfg:sp']), ig: okU(seen['cfg:ig']), web: okU(seen['cfg:web'])};
  const out = {v: 2, lang, name: String(seen['cfg:name'] || '').slice(0, 60), ch, links, now: {films: []}, diary: []};
  ['bio', 'pron', 'loc'].forEach(k => { const v = String(seen['cfg:' + k] || '').trim().slice(0, k === 'bio' ? 300 : 60); if (v) out[k] = v; });
  const lbf = fxFriends(seen['cfg:lbf']); if (lbf.length) out.lbf = lbf;
  const bd = fxBd(seen);
  if (bd) out.bd = {crop: fxCrop(bd), p: fxTmdbBd(bd.p), t: String(bd.t || '').slice(0, 120), y: +bd.y || 0};
  out.now = fxNow(D, seen, posterUrl);
  if (seen['cfg:pubdiary'] !== '0') Object.assign(out, fxDiarySnapshot(D, seen, posterUrl));
  out.fav = fxFav(seen).map(f => {
    if (f && f.k && KEYIDX[f.k] !== undefined) { const i = KEYIDX[f.k]; return {t: F[i][0], y: F[i][1], d: dir(i), p: pos(F[i][8]), l: F[i][5] || ''}; }
    if (f && f.t) return {t: String(f.t).slice(0, 120), y: +f.y || 0, d: String(f.d || '').slice(0, 80), p: fxTmdbImg(f.p), l: '', tm: +f.tm || 0};
    return null;
  }).filter(Boolean);
  return out;
}
