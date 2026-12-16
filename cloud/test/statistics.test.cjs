const {test} = require('node:test');
const assert = require('node:assert/strict');
const {summary, tally} = require('../src/statistics.js');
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
