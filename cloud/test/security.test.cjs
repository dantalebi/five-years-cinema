const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

let instance = 0;
async function boot(extraEnv = {}) {
  const {handle} = await import(`../functions/api/[[path]].js?sec=${++instance}`);
  const {testDatabase} = await import('./d1.mjs');
  const {DB, sql} = testDatabase();
  const env = {DB, OWNER: 'boss', SIGNUP_POLICY: 'legacy', SIGNUP_CODE: '', TMDB_TOKEN: 'test-token', ...extraEnv};

  async function req(method, p, body, cookie = '', extraHeaders = {}) {
    const headers = {origin: 'https://tvc15.test', ...extraHeaders};
    if (body !== undefined) headers['content-type'] = 'application/json';
    if (cookie) headers.cookie = cookie;
    const r = await handle(new Request('https://tvc15.test' + p, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }), env);
    const sc = r.headers.getSetCookie ? r.headers.getSetCookie() : (r.headers.get('set-cookie') ? [r.headers.get('set-cookie')] : []);
    const nextCookie = sc.map(c => c.split(';')[0]).filter(Boolean).join('; ');
    const text = await r.text();
    let j = null;
    try { j = JSON.parse(text); } catch {}
    return {status: r.status, j, text, headers: r.headers, cookie: nextCookie || cookie};
  }

  const keyOf = ch => ch.repeat(64);
  async function signup(username, ch = 'a', name = username) {
    const prevOwner = env.OWNER;
    if (String(prevOwner || '').toLowerCase().split(/[\s,]+/).includes(username.toLowerCase())) env.OWNER = 'other_owner_placeholder';
    const r = await req('POST', '/api/signup', {username, key: keyOf(ch), name});
    env.OWNER = prevOwner;
    assert.equal(r.status, 200, `signup ${username} failed: ${r.text}`);
    return {cookie: r.cookie, key: keyOf(ch), username};
  }
  async function publishProfile(user, payload) {
    const s = await req('POST', '/api/sync', {since: 0, changes: [['cfg:share', user.username, Date.now()]]}, user.cookie);
    assert.equal(s.status, 200);
    const p = await req('PUT', '/api/profile', {payload, public: true}, user.cookie);
    assert.equal(p.status, 200, `publish ${user.username}: ${p.text}`);
    return p;
  }

  return {handle, DB, sql, env, req, signup, publishProfile, keyOf};
}

// Valid minimal JPEG (>200 bytes) for avatar tests
function makeJpegB64() {
  const bytes = new Uint8Array(240);
  bytes[0] = 0xFF; bytes[1] = 0xD8; bytes[2] = 0xFF; bytes[3] = 0xE0;
  bytes[238] = 0xFF; bytes[239] = 0xD9;
  return Buffer.from(bytes).toString('base64');
}

test('PUT /api/profile sanitizes stored HTML/CSS injection (e.y/f.y) and clamps unbounded rating (r: 1e9)', async t => {
  const {sql, req, signup, publishProfile} = await boot();
  t.after(() => sql.close());

  const alice = await signup('alice', 'a', 'Alice');
  const bob = await signup('bob', 'b', 'Bob');
  await publishProfile(alice, {
    v: 2, name: 'Alice',
    fav: [{t: 'Heat', y: '<style>body{display:none}</style>', r: 999999999, tm: 949}],
    diary: [{
      id: 'log1', t: 'In the Mood for Love', y: '<img src=x onerror=alert(1)>',
      r: 1e9, h: 1, w: '2026-10-01', tm: 843, p: 'https://evil.example/a.jpg',
    }],
    seen: [{t: 'Close-Up', y: 1990, r: -5, tm: 30017}],
    wl: [],
  });

  const prof = await req('GET', '/api/u/alice');
  assert.equal(prof.status, 200);
  assert.equal(prof.j.data.diary[0].y, undefined);
  assert.equal(prof.j.data.diary[0].r, 10);
  assert.equal(prof.j.data.diary[0].p, undefined);
  assert.equal(prof.j.data.fav[0].y, undefined);
  assert.equal(prof.j.data.fav[0].r, 10);
  assert.equal(prof.j.data.seen[0].r, undefined);

  // Also check /api/feed recent does not contain injected y or huge r
  await req('POST', '/api/follow', {username: 'alice'}, bob.cookie);
  const feed = await req('GET', '/api/feed', undefined, bob.cookie);
  assert.equal(feed.status, 200);
  assert.equal(feed.j.feed[0].recent[0].y, undefined);
  assert.equal(feed.j.feed[0].recent[0].r, 10);
});

test('private and banned accounts do not leak reacts in /api/feed or /api/inbox', async t => {
  const {sql, req, signup, publishProfile} = await boot({OWNER: 'boss'});
  t.after(() => sql.close());

  const boss = await signup('boss', '0', 'Boss');
  const alice = await signup('alice', 'a', 'Alice');
  const bob = await signup('bob', 'b', 'Bob');
  const carol = await signup('carol', 'c', 'Carol');

  await publishProfile(alice, {v: 2, name: 'Alice', diary: [{id: 'e1', t: 'Secret Film', y: 2020, tm: 555, w: '2026-10-01'}]});
  await publishProfile(bob, {v: 2, name: 'Bob', diary: []});

  assert.equal((await req('POST', '/api/follow', {username: 'alice'}, bob.cookie)).status, 200);
  assert.equal((await req('POST', '/api/react', {owner: 'alice', eid: 'e1', kind: 'c', text: 'First comment', ft: 'Secret Film'}, bob.cookie)).status, 200);
  assert.equal((await req('POST', '/api/react', {owner: 'alice', eid: 'e1', kind: 'c', text: 'Reply comment', ft: 'Secret Film'}, carol.cookie)).status, 200);

  // Before going private: bob sees reacts in feed and carol's thread reply in inbox
  const feedBefore = await req('GET', '/api/feed', undefined, bob.cookie);
  assert.equal(feedBefore.j.re.length, 2);
  const inboxBefore = await req('GET', '/api/inbox', undefined, bob.cookie);
  assert.equal(inboxBefore.j.thr.length, 1);

  // Alice makes profile private -> reacts & thread replies MUST disappear from bob's feed and inbox
  assert.equal((await req('DELETE', '/api/profile', undefined, alice.cookie)).status, 200);
  const feedAfterPrivate = await req('GET', '/api/feed', undefined, bob.cookie);
  assert.equal(feedAfterPrivate.j.re.length, 0);
  const inboxAfterPrivate = await req('GET', '/api/inbox', undefined, bob.cookie);
  assert.equal(inboxAfterPrivate.j.thr.length, 0);

  // Alice goes public again, then boss suspends Alice -> reacts & thread replies MUST NOT leak
  await publishProfile(alice, {v: 2, name: 'Alice', diary: [{id: 'e1', t: 'Secret Film', y: 2020, tm: 555, w: '2026-10-01'}]});
  assert.equal((await req('POST', '/api/admin/suspend', {username: 'alice', on: true}, boss.cookie)).status, 200);
  const feedAfterBan = await req('GET', '/api/feed', undefined, bob.cookie);
  assert.equal(feedAfterBan.j.re.length, 0);
  const inboxAfterBan = await req('GET', '/api/inbox', undefined, bob.cookie);
  assert.equal(inboxAfterBan.j.thr.length, 0);
});

test('avatar privacy, private follow refusal, and /api/u/:u/lists anti-enumeration', async t => {
  const {sql, req, signup, publishProfile} = await boot({OWNER: 'boss'});
  t.after(() => sql.close());

  const boss = await signup('boss', '0', 'Boss');
  const priv = await signup('privuser', 'a', 'Private');
  const viewer = await signup('viewer', 'b', 'Viewer');

  // Upload avatar while profile is private
  assert.equal((await req('PUT', '/api/avatar', {img: makeJpegB64()}, priv.cookie)).status, 200);
  // Self can read own avatar with private, no-store
  const selfAv = await req('GET', '/api/avatar/privuser', undefined, priv.cookie);
  assert.equal(selfAv.status, 200);
  assert.equal(selfAv.headers.get('cache-control'), 'private, no-store');
  // Anonymous and other users get 404 (no private avatar exposure)
  assert.equal((await req('GET', '/api/avatar/privuser')).status, 404);
  assert.equal((await req('GET', '/api/avatar/privuser', undefined, viewer.cookie)).status, 404);
  // Cannot follow a private user (404, identical to nonexistent user)
  assert.equal((await req('POST', '/api/follow', {username: 'privuser'}, viewer.cookie)).status, 404);
  assert.equal((await req('POST', '/api/follow', {username: 'nonexistent_xyz'}, viewer.cookie)).status, 404);
  // /api/u/:u/lists returns 404 for private user with 0 public lists (eliminating username oracle)
  assert.equal((await req('GET', '/api/u/privuser/lists')).status, 404);
  assert.equal((await req('GET', '/api/u/nonexistent_xyz/lists')).status, 404);

  // Publishing profile makes avatar & follow work, while blocking hides avatar
  await publishProfile(priv, {v: 2, name: 'Private', diary: []});
  assert.equal((await req('GET', '/api/avatar/privuser')).status, 200);
  assert.equal((await req('POST', '/api/follow', {username: 'privuser'}, viewer.cookie)).status, 200);
  assert.equal((await req('POST', '/api/block', {username: 'viewer', on: true}, priv.cookie)).status, 200);
  assert.equal((await req('GET', '/api/avatar/privuser', undefined, viewer.cookie)).status, 404);

  // Suspending hides avatar even to anonymous
  assert.equal((await req('POST', '/api/admin/suspend', {username: 'privuser', on: true}, boss.cookie)).status, 200);
  assert.equal((await req('GET', '/api/avatar/privuser')).status, 404);
});

test('retired clubs, rooms, discuss, and news routes return 404 while tables stay intact and wipe() cleans them', async t => {
  const {sql, req, signup} = await boot({OWNER: 'boss'});
  t.after(() => sql.close());

  const boss = await signup('boss', '0', 'Boss');
  const member = await signup('member', 'a', 'Member');

  for (const [m, p, b] of [
    ['GET', '/api/clubs'],
    ['POST', '/api/clubs', {name: 'Test'}],
    ['GET', '/api/rooms'],
    ['POST', '/api/rooms', {name: 'Test'}],
    ['GET', '/api/discuss'],
    ['POST', '/api/discuss', {title: 'Test'}],
    ['GET', '/api/news'],
    ['POST', '/api/admin/news', {title: 'Hi', body: 'Body'}],
    ['DELETE', '/api/admin/news/1'],
  ]) {
    const r = await req(m, p, b, boss.cookie);
    assert.equal(r.status, 404, `expected 404 for ${m} ${p}, got ${r.status}`);
  }

  // Tables still exist; seed rows for member in retired tables and verify wipe() deletes all of them
  const uid = sql.prepare('SELECT id FROM users WHERE username = ?').get('member').id;
  sql.prepare('INSERT INTO news (uid, title, body, at) VALUES (?, ?, ?, ?)').run(uid, 'T', 'B', 1);
  sql.prepare('INSERT INTO topics (uid, kind, film, title, note, starts, talk, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(uid, 'topic', 0, 'T', 'B', 0, 0, 1);
  sql.prepare('INSERT INTO clubs (uid, code, name, note, visibility, at) VALUES (?, ?, ?, ?, ?, ?)').run(uid, 'inv12345', 'C', '', 'private', 1);
  sql.prepare('INSERT INTO rooms (uid, code, title, note, status, at) VALUES (?, ?, ?, ?, ?, ?)').run(uid, 'rinv1234', 'R', '', 'open', 1);

  assert.equal((await req('POST', '/api/delete', {key: member.key}, member.cookie)).status, 200);
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM news WHERE uid = ?').get(uid).n, 0);
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM topics WHERE uid = ?').get(uid).n, 0);
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM clubs WHERE uid = ?').get(uid).n, 0);
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM rooms WHERE uid = ?').get(uid).n, 0);
});

test('WHO session cache is evicted immediately on logout, password rotation, suspend, signout, and delete', async t => {
  const {sql, req, signup} = await boot({OWNER: 'boss'});
  t.after(() => sql.close());

  const origFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    if (String(url).startsWith('https://api.themoviedb.org/3/')) {
      return new Response(JSON.stringify({results: []}), {status: 200, headers: {'content-type': 'application/json'}});
    }
    return origFetch(url);
  };
  t.after(() => { globalThis.fetch = origFetch; });

  const boss = await signup('boss', '0', 'Boss');
  const alice = await signup('alice', 'a', 'Alice');

  // Warm WHO cache via light endpoint /api/tmdb
  assert.equal((await req('GET', '/api/tmdb/search/movie?query=Heat', undefined, alice.cookie)).status, 200);
  // Logout immediately evicts WHO -> next light request is 401 (not accepted for 30s!)
  assert.equal((await req('POST', '/api/logout', {}, alice.cookie)).status, 200);
  assert.equal((await req('GET', '/api/tmdb/search/movie?query=Heat', undefined, alice.cookie)).status, 401);

  // Login again, warm WHO, then admin suspend -> immediate 401
  const login = await req('POST', '/api/login', {username: 'alice', key: alice.key});
  assert.equal(login.status, 200);
  assert.equal((await req('GET', '/api/tmdb/search/movie?query=Heat', undefined, login.cookie)).status, 200);
  assert.equal((await req('POST', '/api/admin/suspend', {username: 'alice', on: true}, boss.cookie)).status, 200);
  assert.equal((await req('GET', '/api/tmdb/search/movie?query=Heat', undefined, login.cookie)).status, 401);

  // Unsuspend, login on 2 devices, warm device 2 in WHO, then change password on device 1 -> device 2 immediately 401
  assert.equal((await req('POST', '/api/admin/suspend', {username: 'alice', on: false}, boss.cookie)).status, 200);
  const d1 = await req('POST', '/api/login', {username: 'alice', key: alice.key});
  const d2 = await req('POST', '/api/login', {username: 'alice', key: alice.key});
  assert.equal((await req('GET', '/api/tmdb/search/movie?query=Heat', undefined, d2.cookie)).status, 200);
  assert.equal((await req('POST', '/api/password', {key: alice.key, next: 'f'.repeat(64)}, d1.cookie)).status, 200);
  assert.equal((await req('GET', '/api/tmdb/search/movie?query=Heat', undefined, d2.cookie)).status, 401);
});

test('rate limits protect /api/delete, TMDB proxy strips cache-busting params, and GET /api/export returns full user data', async t => {
  const {sql, req, signup, publishProfile} = await boot();
  t.after(() => sql.close());

  let lastTmdbUrl = '';
  const origFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    if (String(url).startsWith('https://api.themoviedb.org/3/')) {
      lastTmdbUrl = String(url);
      assert.equal(init.redirect, 'error');
      return new Response(JSON.stringify({results: []}), {status: 200, headers: {'content-type': 'application/json'}});
    }
    return origFetch(url, init);
  };
  t.after(() => { globalThis.fetch = origFetch; });

  const alice = await signup('alice', 'a', 'Alice');
  const bob = await signup('bob', 'b', 'Bob');
  await publishProfile(alice, {v: 2, name: 'Alice', bio: 'Cinema', diary: [{id: 'l1', t: 'Heat', y: 1995, tm: 949, r: 9, w: '2026-10-01'}]});
  await publishProfile(bob, {v: 2, name: 'Bob', diary: []});
  await req('POST', '/api/lists', {name: 'Nocturnes', films: [{t: 'Heat', y: 1995, tm: 949}]}, alice.cookie);
  await req('POST', '/api/follow', {username: 'bob'}, alice.cookie);

  // TMDB query param allowlist strips ?cb=bust
  const tmRes = await req('GET', '/api/tmdb/search/movie?query=Heat&cb=bust123&evil=1', undefined, alice.cookie);
  assert.equal(tmRes.status, 200);
  assert.equal(lastTmdbUrl, 'https://api.themoviedb.org/3/search/movie?query=Heat');

  // Complete export includes account, kv, lists, following, profile
  const exp = await req('GET', '/api/export', undefined, alice.cookie);
  assert.equal(exp.status, 200);
  assert.equal(exp.j.account.username, 'alice');
  assert.equal(exp.j.lists.length, 1);
  assert.equal(exp.j.following[0].username, 'bob');
  assert.equal(exp.j.profile.public, true);

  // /api/delete rate-limited after 10 wrong password tries
  for (let i = 0; i < 10; i++) {
    const r = await req('POST', '/api/delete', {key: 'f'.repeat(64)}, alice.cookie);
    assert.equal(r.status, 401);
  }
  const throttled = await req('POST', '/api/delete', {key: alice.key}, alice.cookie);
  assert.equal(throttled.status, 429);
});

test('D1 summary & profile_films backfill, lifecycle sync (save/private/ban/unban/delete), and reversible migration SQL', async t => {
  const {sql, req, signup, publishProfile} = await boot({OWNER: 'boss'});
  t.after(() => sql.close());

  const boss = await signup('boss', '0', 'Boss');
  const alice = await signup('alice', 'a', 'Alice');
  const bob = await signup('bob', 'b', 'Bob');
  const carol = await signup('carol', 'c', 'Carol');

  await publishProfile(alice, {
    v: 2, name: 'Alice', bio: 'Slow cinema fan', loc: 'Tehran',
    fav: [{t: 'Close-Up', y: 1990, tm: 30017}],
    diary: [{id: 'e1', t: 'Close-Up', y: 1990, tm: 30017, r: 10, h: 1, w: '2026-10-01', rv: 'Masterpiece'}],
    seen: [], wl: [{t: 'Heat', y: 1995, tm: 949}],
  });
  await publishProfile(bob, {
    v: 2, name: 'Bob', diary: [{id: 'b1', t: 'Close-Up', y: 1990, tm: 30017, r: 8, h: 0, w: '2026-09-15'}],
  });
  await req('POST', '/api/follow', {username: 'alice'}, carol.cookie);

  // Verify profile_films & summary were populated on PUT /api/profile
  const aliceId = sql.prepare('SELECT id FROM users WHERE username = ?').get('alice').id;
  assert.ok(sql.prepare('SELECT COUNT(*) AS n FROM profile_films WHERE uid = ?').get(aliceId).n >= 2);
  assert.ok(sql.prepare('SELECT summary FROM profiles WHERE uid = ?').get(aliceId).summary);

  // Verify GET /api/people returns summary data
  const ppl = await req('GET', '/api/people', undefined, carol.cookie);
  const aliceCard = ppl.j.people.find(x => x.username === 'alice');
  assert.equal(aliceCard.bio, 'Slow cinema fan');
  assert.equal(aliceCard.loc, 'Tehran');
  assert.equal(aliceCard.films, 1);
  assert.deepEqual(aliceCard.fav, ['Close-Up']);

  // Verify GET /api/film reads indexed profile_films accurately (friends + everyone histogram)
  const filmRes = await req('GET', '/api/film?k=m30017', undefined, carol.cookie);
  assert.equal(filmRes.status, 200);
  assert.equal(filmRes.j.all.n, 2);
  assert.equal(filmRes.j.all.likes, 1);
  assert.equal(filmRes.j.all.hist[10], 1);
  assert.equal(filmRes.j.all.hist[8], 1);
  assert.equal(filmRes.j.friends.length, 1);
  assert.equal(filmRes.j.friends[0].u, 'alice');

  // Simulate pre-migration state (NULL summary, empty profile_films, no pf_v1) and verify POST /api/admin/backfill
  sql.exec("UPDATE profiles SET summary = NULL; DELETE FROM profile_films; DELETE FROM pindex WHERE k = 'pf_v1';");
  const bf = await req('POST', '/api/admin/backfill', {limit: 50}, boss.cookie);
  assert.equal(bf.status, 200);
  assert.equal(bf.j.processed, 2);
  assert.equal(bf.j.remaining, 0);
  assert.ok(sql.prepare('SELECT COUNT(*) AS n FROM profile_films WHERE uid = ?').get(aliceId).n >= 2);

  // Ban removes Alice from profile_films; unban restores Alice into profile_films
  assert.equal((await req('POST', '/api/admin/suspend', {username: 'alice', on: true}, boss.cookie)).status, 200);
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM profile_films WHERE uid = ?').get(aliceId).n, 0);
  const filmBanned = await req('GET', '/api/film?k=m30017', undefined, carol.cookie);
  assert.equal(filmBanned.j.all.n, 1);

  assert.equal((await req('POST', '/api/admin/suspend', {username: 'alice', on: false}, boss.cookie)).status, 200);
  assert.ok(sql.prepare('SELECT COUNT(*) AS n FROM profile_films WHERE uid = ?').get(aliceId).n >= 2);
  const filmUnbanned = await req('GET', '/api/film?k=m30017', undefined, carol.cookie);
  assert.equal(filmUnbanned.j.all.n, 2);

  // Re-login Alice (suspension cleared old sessions), then going private wipes payload, recent, summary, pindex, and profile_films
  const aliceRelogin = await req('POST', '/api/login', {username: 'alice', key: alice.key});
  assert.equal(aliceRelogin.status, 200);
  assert.equal((await req('DELETE', '/api/profile', undefined, aliceRelogin.cookie)).status, 200);
  const aliceProf = sql.prepare('SELECT public, payload, recent, summary FROM profiles WHERE uid = ?').get(aliceId);
  assert.equal(aliceProf.public, 0);
  assert.equal(aliceProf.payload, null);
  assert.equal(aliceProf.recent, null);
  assert.equal(aliceProf.summary, null);
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM profile_films WHERE uid = ?').get(aliceId).n, 0);

  // Deleting account wipes bob's profile_films & hits PII
  const bobId = sql.prepare('SELECT id FROM users WHERE username = ?').get('bob').id;
  sql.prepare('INSERT OR REPLACE INTO hits (key, n, since) VALUES (?, 1, ?)').run('login:bob', Date.now());
  assert.equal((await req('POST', '/api/delete', {key: bob.key}, bob.cookie)).status, 200);
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM profile_films WHERE uid = ?').get(bobId).n, 0);
  assert.equal(sql.prepare("SELECT COUNT(*) AS n FROM hits WHERE key = 'login:bob'").get().n, 0);

  // Test reversible down.sql -> up.sql migration directly on SQLite
  const downSql = fs.readFileSync(path.join(__dirname, '../migrations/0001_security_and_indexes.down.sql'), 'utf8');
  const upSql = fs.readFileSync(path.join(__dirname, '../migrations/0001_security_and_indexes.up.sql'), 'utf8');
  sql.exec(downSql);
  assert.equal(sql.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='profile_films'").get(), undefined);
  sql.exec(upSql);
  assert.equal(sql.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='profile_films'").get().name, 'profile_films');
});
