const {test} = require('node:test');
const assert = require('node:assert/strict');
const {pbkdf2Sync} = require('node:crypto');

async function boot() {
  const {handle} = await import('../functions/api/[[path]].js?rooms=' + Math.random());
  const {testDatabase} = await import('./d1.mjs');
  const {DB} = testDatabase();
  const env = {DB, OWNER: 'boss', SIGNUP_POLICY: 'legacy', SIGNUP_CODE: ''};

  async function req(method, path, body, cookie = '') {
    const headers = {'origin': 'http://localhost:8790'};
    if (body) headers['content-type'] = 'application/json';
    if (cookie) headers['cookie'] = cookie;
    const r = await handle(new Request('http://localhost:8790' + path, {
      method, headers, body: body ? JSON.stringify(body) : undefined,
    }), env);
    const sc = r.headers.getSetCookie ? r.headers.getSetCookie() : [];
    const nextCookie = sc.map(c => c.split(';')[0]).join('; ');
    return {status: r.status, j: await r.json().catch(() => ({})), cookie: nextCookie || cookie};
  }

  async function signup(username, name) {
    const key = pbkdf2Sync('secret1234', 'film-diary/v1/' + username, 600000, 32, 'sha256').toString('hex');
    const r = await req('POST', '/api/signup', {username, name, key});
    assert.equal(r.status, 200);
    return r.cookie;
  }

  return {req, signup};
}

test('Film Rooms enforce strict private membership (404 for non-members) and block protection', async () => {
  const {req, signup} = await boot();
  const host = await signup('host_u', 'Host');
  const guest = await signup('guest_u', 'Guest');
  const outsider = await signup('out_u', 'Outsider');

  // Host creates a private room
  const created = await req('POST', '/api/rooms', {title: 'Late Night Taipei', note: 'Slow cinema only.'}, host);
  assert.equal(created.status, 201);
  const roomId = created.j.room.id;
  const code = created.j.room.code;
  assert.ok(code && code.length >= 16);

  // Outsider gets 404 on read and write (never reveals existence)
  assert.equal((await req('GET', '/api/rooms/' + roomId, null, outsider)).status, 404);
  assert.equal((await req('POST', '/api/rooms/' + roomId, {action: 'remark', note: 'peek'}, outsider)).status, 404);
  assert.equal((await req('GET', '/api/rooms', null, outsider)).j.rooms.length, 0);

  // Host blocks outsider -> outsider cannot join even with valid invite code
  await req('POST', '/api/block', {username: 'out_u', on: true}, host);
  assert.equal((await req('POST', '/api/rooms/join', {code}, outsider)).status, 404);

  // Guest joins with invite code
  const joined = await req('POST', '/api/rooms/join', {code}, guest);
  assert.equal(joined.status, 200);
  assert.equal(joined.j.members.length, 2);

  // Guest cannot run host-only moderation (lock/close/rotate_invite/delete)
  assert.equal((await req('POST', '/api/rooms/' + roomId, {action: 'close'}, guest)).status, 403);
  assert.equal((await req('POST', '/api/rooms/' + roomId, {action: 'rotate_invite'}, guest)).status, 403);
});

test('Film Rooms full lifecycle: nominate, vote/switch vote, lock screening, spoiler remark, moderation', async () => {
  const {req, signup} = await boot();
  const host = await signup('mina_h', 'Mina');
  const guest = await signup('sara_g', 'Sara');

  const created = await req('POST', '/api/rooms', {title: 'Friday Screening'}, host);
  const roomId = created.j.room.id;
  await req('POST', '/api/rooms/join', {code: created.j.room.code}, guest);

  // Host & Guest nominate two films
  const n1 = await req('POST', '/api/rooms/' + roomId, {action: 'nominate', film: 31011, title: 'Close-Up', year: 1990, note: 'Essential Kiarostami'}, host);
  assert.equal(n1.status, 200);
  const n2 = await req('POST', '/api/rooms/' + roomId, {action: 'nominate', film: 25538, title: 'Yi Yi', year: 2000, note: 'Warm & sprawling'}, guest);
  assert.equal(n2.j.picks.length, 2);

  const pick1 = n2.j.picks.find(p => p.film === 31011).id;
  const pick2 = n2.j.picks.find(p => p.film === 25538).id;

  // Vote & switch vote (one active vote per member)
  await req('POST', '/api/rooms/' + roomId, {action: 'vote', pick: pick1}, guest);
  const switched = await req('POST', '/api/rooms/' + roomId, {action: 'vote', pick: pick2}, guest);
  assert.equal(switched.j.picks.find(p => p.id === pick1).votes, 0);
  assert.equal(switched.j.picks.find(p => p.id === pick2).votes, 1);

  // Host locks winning film + schedule
  const starts = Date.now() + 86400e3;
  const locked = await req('POST', '/api/rooms/' + roomId, {action: 'lock', film: 25538, starts}, host);
  assert.equal(locked.j.room.status, 'locked');
  assert.equal(locked.j.room.film, 25538);

  // Spoiler-protected remark
  const rem = await req('POST', '/api/rooms/' + roomId, {action: 'remark', note: 'That final monologue!', spoiler: true}, guest);
  assert.equal(rem.status, 201);
  assert.equal(rem.j.remarks[0].spoiler, true);

  // Host removes guest -> guest immediately gets 404
  const kicked = await req('POST', '/api/rooms/' + roomId, {action: 'remove_member', username: 'sara_g'}, host);
  assert.equal(kicked.j.members.length, 1);
  assert.equal((await req('GET', '/api/rooms/' + roomId, null, guest)).status, 404);
});
