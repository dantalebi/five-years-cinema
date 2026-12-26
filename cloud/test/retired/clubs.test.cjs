const {test} = require('node:test');
const assert = require('node:assert/strict');
const {pbkdf2Sync} = require('node:crypto');

async function boot() {
  const {handle} = await import('../functions/api/[[path]].js?clubs=' + Math.random());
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
    return {status: r.status, j: await r.json().catch(() => ({})), cookie: sc.map(c => c.split(';')[0]).join('; ') || cookie};
  }

  async function signup(username, name) {
    const key = pbkdf2Sync('secret1234', 'film-diary/v1/' + username, 600000, 32, 'sha256').toString('hex');
    const r = await req('POST', '/api/signup', {username, name, key});
    assert.equal(r.status, 200);
    return r.cookie;
  }

  return {req, signup};
}

test('Cinema Clubs enforce private visibility (404), listed discovery, and strict role matrix', async () => {
  const {req, signup} = await boot();
  const owner = await signup('club_own', 'Owner');
  const member = await signup('club_mem', 'Member');
  const outsider = await signup('club_out', 'Outsider');

  // Create private club -> invisible in outsider's /api/clubs and 404 on direct GET
  const priv = await req('POST', '/api/clubs', {name: 'Secret Celluloid', visibility: 'private'}, owner);
  assert.equal(priv.status, 201);
  const cid = priv.j.club.id, code = priv.j.club.code;
  assert.equal((await req('GET', '/api/clubs/' + cid, null, outsider)).status, 404);
  assert.equal((await req('GET', '/api/clubs', null, outsider)).j.listed.length, 0);

  // Member joins private club with invite code
  const joined = await req('POST', '/api/clubs/join', {code}, member);
  assert.equal(joined.status, 200);
  assert.equal(joined.j.club.role, 'member');

  // Member CANNOT add films, schedule screenings, promote, or delete club (403)
  assert.equal((await req('POST', '/api/clubs/' + cid, {action: 'add_film', film: 25538, title: 'Yi Yi', year: 2000}, member)).status, 403);
  assert.equal((await req('POST', '/api/clubs/' + cid, {action: 'set_role', username: 'club_mem', role: 'moderator'}, member)).status, 403);
  assert.equal((await req('POST', '/api/clubs/' + cid, {action: 'delete'}, member)).status, 403);

  // Owner promotes member -> moderator can add film & schedule screening, STILL cannot delete club
  await req('POST', '/api/clubs/' + cid, {action: 'set_role', username: 'club_mem', role: 'moderator'}, owner);
  const af = await req('POST', '/api/clubs/' + cid, {action: 'add_film', film: 25538, title: 'Yi Yi', year: 2000}, member);
  assert.equal(af.status, 200);
  assert.equal(af.j.films.length, 1);
  const scr = await req('POST', '/api/clubs/' + cid, {action: 'add_screening', film: 56616, title: 'Goodbye, Dragon Inn', year: 2003, starts: Date.now() + 86400e3}, member);
  assert.equal(scr.j.screenings.length, 1);
  assert.equal((await req('POST', '/api/clubs/' + cid, {action: 'delete'}, member)).status, 403);

  // Listed club IS discoverable and joinable
  const pub = await req('POST', '/api/clubs', {name: 'World Cinema Monthly', visibility: 'listed'}, owner);
  assert.equal((await req('GET', '/api/clubs', null, outsider)).j.listed.length, 1);
  assert.equal((await req('POST', '/api/clubs/' + pub.j.club.id, {action: 'join_listed'}, outsider)).j.club.isMember, true);
});
