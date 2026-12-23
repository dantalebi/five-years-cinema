const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadStore() {
  const code = fs.readFileSync(path.join(__dirname, '../src/shared/store.js'), 'utf8');
  const ctx = {
    console,
    window: {addEventListener: () => {}},
    localStorage: {getItem: () => null, setItem: () => {}},
    setTimeout,
    clearTimeout,
  };
  vm.createContext(ctx);
  vm.runInContext(code + '\nthis.__Store = Store;', ctx);
  return ctx.__Store;
}

test('cfg:tonight merge: newer calendar date beats delayed offline/timezone timestamp', () => {
  const Store = loadStore();
  const tehran = {'cfg:tonight': [{date: '2026-12-24', tm: 56616, used: 1, omit: [10843]}, 1000]};
  const laOffline = {'cfg:tonight': [{date: '2026-12-23', tm: 1092, used: 2, omit: [5511, 76]}, 5000]};

  const m1 = Store.merge(tehran, laOffline);
  const m2 = Store.merge(laOffline, tehran);

  assert.equal(m1['cfg:tonight'][0].date, '2026-12-24');
  assert.equal(m1['cfg:tonight'][0].tm, 56616);
  assert.equal(m1['cfg:tonight'][1], 5000);
  assert.deepEqual(m2['cfg:tonight'], m1['cfg:tonight']);
});

test('cfg:tonight merge: same-day offline edits union omit, preserve max used, and never resurrect omitted film', () => {
  const Store = loadStore();
  // Device A replaced film 100 -> 200 (used=1, omit=[100]) at t=1000
  const devA = {'cfg:tonight': [{date: '2026-12-24', tm: 200, used: 1, omit: [100]}, 1000]};
  // Device B was offline with old film 100 (used=0, omit=[]) and flushed at t=2000
  const devB = {'cfg:tonight': [{date: '2026-12-24', tm: 100, used: 0, omit: []}, 2000]};

  const merged = Store.merge(devA, devB);
  assert.equal(merged['cfg:tonight'][0].date, '2026-12-24');
  assert.equal(merged['cfg:tonight'][0].tm, 200);
  assert.equal(merged['cfg:tonight'][0].used, 1);
  assert.deepEqual([...merged['cfg:tonight'][0].omit], [100]);

  // Both devices independently replaced different films on same day (both omitted each other's pick)
  const x = {'cfg:tonight': [{date: '2026-12-24', tm: 300, used: 1, omit: [100, 400]}, 1000]};
  const y = {'cfg:tonight': [{date: '2026-12-24', tm: 400, used: 1, omit: [100, 300]}, 2000]};
  const bothOmitted = Store.merge(x, y);
  assert.equal(bothOmitted['cfg:tonight'][0].tm, 0);
  assert.deepEqual(new Set(bothOmitted['cfg:tonight'][0].omit), new Set([100, 300, 400]));
  assert.equal(bothOmitted['cfg:tonight'][0].used, 1);
});

test('standard keys retain strict LWW timestamp merge alongside cfg:tonight', () => {
  const Store = loadStore();
  const a = {'log:1': ['Old', 100], 'cfg:motion': ['standard', 300]};
  const b = {'log:1': ['New', 200], 'cfg:motion': ['reduced', 150]};
  const m = Store.merge(a, b);
  assert.equal(m['log:1'][0], 'New');
  assert.equal(m['cfg:motion'][0], 'standard');
});
