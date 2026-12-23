const {test} = require('node:test');
const assert = require('node:assert/strict');
const {summary, tally, movements} = require('../src/statistics.js');
const heat = {t:'Heat',y:1995,tm:949,r:8,m:170,w:'2025-12-31'};
test('rewatches add time but only the latest rating determines the average', () => {
  const later = {...heat,r:10,w:'2026-01-01'};
  const s = summary([later,heat]);
  assert.deepEqual([s.films.length,s.average,s.minutes,s.viewings],[1,5,340,2]);
  assert.equal(heat.r,8);
});
test('old imports and localized titles reconcile without merging distinct ids', () => {
  const old = {...heat,tm:0,t:'Heat (1995)'};
  assert.equal(summary([heat,old,{...heat,t:'مخمصه'}]).films.length,1);
  assert.equal(summary([heat,{...heat,tm:9491}]).films.length,2);
});
test('undated entries count once and never add diary dates', () => {
  const s = summary([heat],[{...heat,w:''},{t:'Fargo',y:1996,m:98}]);
  assert.deepEqual([s.minutes,s.viewings,s.films.length],[268,1,2]);
  assert.equal(summary([]).average,null);
});
test('genres count once per film and ignore unrated rows for averages', () => {
  assert.deepEqual(tally([{r:6},{r:0}],()=>[1,1]),[['1',2,1,3]]);
});

test('1200 deterministic additions, reratings, replacements and deletions match a full recount', () => {
  let seed = 1367;
  const pick = n => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) % n);
  const records = new Map();
  for (let seq = 1; seq <= 1200; seq++) {
    const id = pick(100), tm = pick(17) + 1, action = pick(3);
    if (action === 0) records.delete(id);
    else if (action === 1 && records.has(id)) records.get(id).r = pick(11);
    else records.set(id, {tm, t:'Film ' + tm, m:tm * 10, w:'2025-01-02', r:pick(11), seq});
    const ordered = [...records.values()].sort((a,b) => b.seq - a.seq);
    const result = summary(ordered);
    const ids = [...new Set(ordered.map(e => e.tm))];
    const rated = ids.map(k => ordered.find(e => e.tm === k && e.r > 0)?.r).filter(Boolean);
    assert.equal(result.films.length, ids.length);
    assert.equal(result.viewings, records.size);
    assert.equal(result.minutes, ordered.reduce((n,e) => n + e.m, 0));
    assert.equal(result.average, rated.length ? rated.reduce((n,r) => n + r, 0) / rated.length / 2 : null);
  }
});

test('movements counts distinct watched films across movements and periods without double counting', () => {
  const catalog = {
    groups: [
      {id: 'french-new-wave', name: 'French New Wave', kind: 'movement', from: 1958, to: 1967},
      {id: 'iranian-new-wave', name: 'Iranian New Wave', kind: 'movement', from: 1969, to: 2000},
      {id: 'silent-era', name: 'Silent Era', kind: 'period', from: 1895, to: 1929},
    ],
    films: [
      {tm: 101, t: 'Breathless', y: 1960, m: [0]},
      {tm: 102, t: 'Cleo from 5 to 7', y: 1962, m: [0]},
      {tm: 201, t: 'Close-Up', y: 1990, m: [1]},
      {tm: 301, t: 'Sunrise', y: 1927, m: [2]},
    ],
  };
  const watched = [
    {tm: 101, t: 'Breathless', y: 1960, r: 9},
    {tm: 101, t: 'Breathless', y: 1960, r: 8},
    {tm: 0, t: 'Close-Up', y: 1990, r: 10},
    {tm: 301, t: 'Sunrise', y: 1927, r: 0},
  ];
  const res = movements(watched, catalog);
  assert.equal(res.matchedFilms, 3);
  assert.equal(res.exploredMovements, 2);
  assert.equal(res.exploredPeriods, 1);
  assert.equal(res.totalMovements, 2);
  assert.equal(res.totalPeriods, 1);
  const fnw = res.movements.find(x => x.id === 'french-new-wave');
  assert.deepEqual([fnw.seen, fnw.total, fnw.pct, fnw.avg], [1, 2, 50, 4.5]);
  const irn = res.movements.find(x => x.id === 'iranian-new-wave');
  assert.deepEqual([irn.seen, irn.total, irn.pct, irn.avg], [1, 1, 100, 5]);
});
