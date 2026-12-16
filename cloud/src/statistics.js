// Pure projections over a newest-first diary. An undated "seen" record fills
// gaps in the lifetime view. It never implies an extra dated viewing.
const FilmStats = (() => {
  const titleKey = e => String(e.t).normalize('NFC').trim().toLowerCase()
    .replace(/\s*\(\d{4}\)$/, '') + '|' + (+e.y || 0);

  function filmsOf(entries) {
    // Only resolve an old title-only record to an id when it is unambiguous.
    const ids = new Map(), films = new Map();
    for (const e of entries) if (+e.tm) {
      const k = titleKey(e);
      ids.set(k, ids.has(k) && ids.get(k) !== +e.tm ? null : +e.tm);
    }
    for (const e of entries) {
      const key = +e.tm || ids.get(titleKey(e)) || titleKey(e);
      const film = films.get(key);
      if (!film) films.set(key, {...e});
      else for (const field of ['r','h','p','w','m','d','g','c','lg','ca']) {
        if (!film[field] && e[field]) film[field] = e[field];
      }
    }
    return [...films.values()];
  }

  function directors(f) {
    let names = String(f.d || '').trim();
    if (!names && typeof fxCat !== 'undefined' && fxCat.get()) {
      const row = fxCat.credit(f);
      if (row) names = row.d.map(i=>fxCat.get().dirs[i]).join(', ');
    }
    return [...new Set(names.split(/[,،]/).map(s=>s.trim().normalize('NFC').replace(/\s+/g,' ')).filter(Boolean))];
  }

  function summary(diary, seen = []) {
    const films = filmsOf(diary.concat(seen));
    const minutes = diary.reduce((n,e) => n + (+e.m || 0), 0)
      + films.reduce((n,e) => n + (!e.w ? +e.m || 0 : 0), 0);
    const rated = films.filter(e => e.r > 0 && e.r <= 10);
    const average = rated.length ? rated.reduce((n,e) => n + +e.r, 0) / (2 * rated.length) : null;
    return {films, minutes, average, viewings:diary.length};
  }

  function tally(films, keys) {
    const buckets = new Map();
    for (const film of films) for (const key of new Set(keys(film))) {
      if (key == null || key === '') continue;
      const k = String(key), row = buckets.get(k) || [0, 0, 0];
      row[0]++;
      if (film.r) { row[1] += +film.r; row[2]++; }
      buckets.set(k, row);
    }
    return [...buckets].map(([k,[n,sum,count]]) => [k,n,count,count ? sum / count / 2 : 0]);
  }
  return {filmsOf, summary, tally, directors};
})();
if (typeof module !== 'undefined') module.exports = FilmStats;
