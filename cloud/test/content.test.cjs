const test = require('node:test');
const assert = require('node:assert/strict');
const {DatabaseSync} = require('node:sqlite');

function makeD1() {
  const db = new DatabaseSync(':memory:');
  db.exec('CREATE TABLE settings (k TEXT PRIMARY KEY, v TEXT NOT NULL);');
  return {
    prepare(sql) {
      return {
        bind(...args) {
          return {
            async first() { return db.prepare(sql).get(...args) || null; },
            async all() { return {results: db.prepare(sql).all(...args)}; },
            async run() { return db.prepare(sql).run(...args); },
          };
        },
      };
    },
  };
}

async function makeHarness() {
  const {contentRoutes} = await import('../lib/content.js');
  const routes = [];
  const on = (method, path, fn, opts) => routes.push({method, path, fn, opts});
  const json = (data, status = 200, headers = {}) => ({status, data, headers});
  const fail = (code, status = 400) => ({status, data: {error: code}});
  const body = async req => req._body;
  const text = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001f]+/g, ' ').trim().slice(0, max);
  const throttled = async () => false;
  const admin = fn => async (req, env, user) => {
    if (!user || !user.owner) return fail('none', 404);
    return fn(req, env, user);
  };
  const validIds = new Set([56616, 10843, 11553, 5511, 1092, 76]);
  const catalogue = async () => ({ids: validIds});

  contentRoutes({on, admin, auth: {auth: true}, json, fail, body, throttled, text, catalogue});

  const env = {DB: makeD1(), ASSETS: {}};
  async function call(method, path, user, payload) {
    const r = routes.find(x => x.method === method && x.path === path);
    assert.ok(r, `route ${method} ${path} missing`);
    try {
      return await r.fn({url: 'https://tvc15.local' + path, _body: payload}, env, user);
    } catch (err) {
      return fail(err.message || 'bad', err.status || 400);
    }
  }
  return {call};
}

test('Site content defaults, owner-only guards, save, validation, concurrency, and reset', async () => {
  const {call} = await makeHarness();
  const owner = {id: 1, username: 'boss', owner: true};
  const member = {id: 2, username: 'mina', owner: false};

  // 1. Defaults readable by any signed-in member
  const r0 = await call('GET', '/api/site-content', member);
  assert.equal(r0.status, 200);
  assert.equal(r0.data.version, 0);
  assert.equal(r0.data.pages.discover.title, '');
  assert.equal(r0.data.home.showShelf, true);
  assert.deepEqual(r0.data.shelf.films, []);

  // 2. Non-owner blocked from admin endpoints (404)
  assert.equal((await call('GET', '/api/admin/site-content', member)).status, 404);
  assert.equal((await call('POST', '/api/admin/site-content', member, {action: 'reset', version: 0})).status, 404);

  // 3. Invalid film ID rejected
  const badFilm = await call('POST', '/api/admin/site-content', owner, {
    action: 'save',
    version: 0,
    content: {shelf: {title: 'Midnight', films: [{tm: 999999, commentary: 'Ghost'}]}},
  });
  assert.equal(badFilm.status, 400);
  assert.equal(badFilm.data.error, 'film-unavailable');

  // 4. Duplicate film ID rejected
  const dupFilm = await call('POST', '/api/admin/site-content', owner, {
    action: 'save',
    version: 0,
    content: {shelf: {films: [{tm: 56616, commentary: 'A'}, {tm: 56616, commentary: 'B'}]}},
  });
  assert.equal(dupFilm.status, 400);
  assert.equal(dupFilm.data.error, 'selection');

  // 5. Valid save updates version, pages, home toggles, and ordered Shelf
  const saved = await call('POST', '/api/admin/site-content', owner, {
    action: 'save',
    version: 0,
    content: {
      pages: {
        discover: {title: 'The Archive', intro: 'Fourteen thousand films, curated by movement and era.'},
        editorial: {title: 'Journal', intro: 'Essays and guest programmes.'},
      },
      home: {showShelf: true, showTonight: true, showPopular: false, showOnThisDay: false, showNews: true},
      shelf: {
        title: 'Rainy Taipei',
        introduction: 'Two nocturnal masterpieces.',
        films: [
          {tm: 56616, commentary: 'Final screening in the rain.'},
          {tm: 11553, commentary: 'Blue passageway at midnight.'},
        ],
      },
    },
  });
  assert.equal(saved.status, 200);
  assert.equal(saved.data.version, 1);
  assert.equal(saved.data.pages.discover.title, 'The Archive');
  assert.equal(saved.data.home.showPopular, false);
  assert.equal(saved.data.shelf.title, 'Rainy Taipei');
  assert.equal(saved.data.shelf.films.length, 2);

  // 6. Member immediately sees saved changes
  const r1 = await call('GET', '/api/site-content', member);
  assert.equal(r1.status, 200);
  assert.equal(r1.data.version, 1);
  assert.equal(r1.data.pages.editorial.title, 'Journal');
  assert.equal(r1.data.shelf.films[0].tm, 56616);

  // 7. Stale version rejected with 409
  const stale = await call('POST', '/api/admin/site-content', owner, {
    action: 'save',
    version: 0,
    content: {pages: {discover: {title: 'Old'}}},
  });
  assert.equal(stale.status, 409);

  // 8. Reset restores defaults and increments version to 2
  const reset = await call('POST', '/api/admin/site-content', owner, {action: 'reset', version: 1});
  assert.equal(reset.status, 200);
  assert.equal(reset.data.version, 2);
  assert.equal(reset.data.pages.discover.title, '');
  assert.equal(reset.data.home.showPopular, true);
  assert.deepEqual(reset.data.shelf.films, []);
});
