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

  function movements(films, catalog) {
    const empty = {movements: [], periods: [], exploredMovements: 0, exploredPeriods: 0, totalMovements: 0, totalPeriods: 0, matchedFilms: 0};
    if (!catalog || !Array.isArray(catalog.groups) || !Array.isArray(catalog.films)) return empty;
    const byTm = catalog.byTm instanceof Map ? catalog.byTm : new Map(catalog.films.map(r => [r.tm, r]));
    const byTitle = new Map();
    const totals = new Array(catalog.groups.length).fill(0);
    for (const row of catalog.films) {
      if (Array.isArray(row.m)) for (const gi of row.m) if (totals[gi] !== undefined) totals[gi]++;
      const tk = String(row.t || '').normalize('NFC').trim().toLowerCase() + '|' + (+row.y || 0);
      byTitle.set(tk, byTitle.has(tk) ? null : row);
    }
    const seenCounts = new Array(catalog.groups.length).fill(0);
    const rateSum = new Array(catalog.groups.length).fill(0);
    const rateCnt = new Array(catalog.groups.length).fill(0);
    const matched = new Set();
    for (const f of films || []) {
      let row = (+f.tm && byTm.get(+f.tm)) || null;
      if (!row && f.t) row = byTitle.get(titleKey(f)) || null;
      if (!row || matched.has(row.tm)) continue;
      matched.add(row.tm);
      if (!Array.isArray(row.m)) continue;
      for (const gi of new Set(row.m)) {
        if (seenCounts[gi] === undefined) continue;
        seenCounts[gi]++;
        if (f.r > 0 && f.r <= 10) { rateSum[gi] += +f.r; rateCnt[gi]++; }
      }
    }
    const movs = [], pers = [];
    for (let i = 0; i < catalog.groups.length; i++) {
      const g = catalog.groups[i], total = totals[i] || 0, seen = seenCounts[i] || 0;
      const item = {
        id: g.id, name: g.name, kind: g.kind === 'period' ? 'period' : 'movement',
        from: +g.from || 0, to: +g.to || 0,
        seen, total, pct: total ? Math.round((seen / total) * 100) : 0,
        rated: rateCnt[i], avg: rateCnt[i] ? rateSum[i] / rateCnt[i] / 2 : 0,
      };
      if (item.kind === 'period') pers.push(item); else movs.push(item);
    }
    const byProgress = (a, b) => (b.seen - a.seen) || (b.pct - a.pct) || a.name.localeCompare(b.name, 'en');
    movs.sort(byProgress);
    pers.sort(byProgress);
    return {
      movements: movs, periods: pers,
      exploredMovements: movs.filter(x => x.seen > 0).length,
      exploredPeriods: pers.filter(x => x.seen > 0).length,
      totalMovements: movs.length, totalPeriods: pers.length,
      matchedFilms: matched.size,
    };
  }
  return {filmsOf, summary, tally, directors, movements};
})();
if (typeof module !== 'undefined') module.exports = FilmStats;
