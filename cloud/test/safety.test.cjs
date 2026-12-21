const assert = require('node:assert/strict');
const test = require('node:test');

let instance = 0;
async function worker() {
  return (await import(`../functions/api/[[path]].js?instance=${++instance}`)).handle;
}
const key = 'a'.repeat(64);
function send(handle, env, path, body, cookie) {
  const headers = {};
  if (body) headers['content-type'] = 'application/json';
  if (cookie) headers.cookie = cookie;
  return handle(new Request('https://tvc15.test/api/' + path, {
    method: body ? 'POST' : 'GET', headers, body: body && JSON.stringify(body),
  }), env);
}

test('owner names are reserved for provisioned accounts under the existing session checks', async t => {
  const {testDatabase} = await import('./d1.mjs');
  const {DB, sql} = testDatabase();
  t.after(() => sql.close());
  const handle = await worker();
  const env = {DB, SIGNUP_POLICY: 'legacy'};
  const configured = {...env, OWNER: 'trusted_owner, Another_Owner'};

  for (const [settings, username] of [[env, 'talebi'], [configured, ' TRUSTED_OWNER '], [configured, 'another_owner']]) {
    const response = await send(handle, settings, 'signup', {username, key});
    assert.equal(response.status, 409);
    assert.deepEqual(await response.json(), {error: 'taken'});
    assert.equal(response.headers.get('set-cookie'), null);
  }
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM users').get().n, 0);

  const provision = await send(handle, env, 'signup', {username: 'trusted_owner', key});
  assert.equal(provision.status, 200);
  const ownerCookie = provision.headers.get('set-cookie').split(';', 1)[0];
  const owner = await send(handle, configured, 'me', null, ownerCookie);
  assert.equal((await owner.json()).me.owner, true);
  assert.equal((await send(handle, configured, 'admin', null, ownerCookie)).status, 200);

  const member = await send(handle, configured, 'signup', {username: 'member', key});
  assert.equal(member.status, 200);
  const memberCookie = member.headers.get('set-cookie').split(';', 1)[0];
  assert.equal((await send(handle, configured, 'admin', null, memberCookie)).status, 404);
  assert.equal((await send(handle, configured, 'admin')).status, 401);
});

test('failed schema changes retain the old marker and retry after recovery', async t => {
  const {testDatabase} = await import('./d1.mjs');
  const {DB, sql} = testDatabase();
  t.after(() => sql.close());
  const env = {DB, SIGNUP_POLICY: 'legacy'};
  const first = await worker();
  assert.equal((await send(first, env, 'config')).status, 200);
  const marker = () => sql.prepare("SELECT v FROM settings WHERE k = 'schema'").get().v;
  const current = marker();
  const legacy = current.slice(2);
  sql.exec('DROP INDEX users_email');
  sql.prepare("UPDATE settings SET v = ? WHERE k = 'schema'").run(legacy);
  const insert = sql.prepare("INSERT INTO users (username, pw, created, email) VALUES (?, '', 0, 'fixture@example.test')");
  insert.run('first_member');
  insert.run('second_member');

  const upgrading = await worker();
  const failed = await send(upgrading, env, 'signup', {username: 'third_member', key});
  assert.equal(failed.status, 503);
  assert.equal(marker(), legacy);
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM users').get().n, 2);

  sql.exec("UPDATE users SET email = '' WHERE username = 'second_member'");
  assert.equal((await send(upgrading, env, 'config')).status, 503);
  const now = Date.now();
  t.mock.method(Date, 'now', () => now + 5 * 60e3 + 1000);
  assert.equal((await send(upgrading, env, 'config')).status, 200);
  assert.equal(marker(), current);
  assert.throws(() => insert.run('third_member'), /UNIQUE constraint failed/);
});
