const assert = require('node:assert/strict');
const test = require('node:test');

let instance = 0;
async function fixture(t) {
  const {testDatabase} = await import('./d1.mjs');
  const {DB, sql} = testDatabase();
  t.after(() => sql.close());
  const {handle} = await import(`../functions/api/[[path]].js?editorial=${++instance}`);
  const key = 'a'.repeat(64);
  const env = {DB, SIGNUP_POLICY: 'legacy', OWNER: 'editor', ASSETS: {async fetch(req) {
    assert.equal(new URL(req.url).pathname, '/catalog/catalog.json');
    return Response.json({fields: ['tmdb'], films: [[10], [11], [-12], [13], [14], [15], [16], [17], [18], [19]], dirs: ['Agnès Varda']});
  }}};
  const request = async (method, path, body, cookie, origin) => {
    const headers = {};
    if (body !== undefined) headers['content-type'] = 'application/json';
    if (cookie) headers.cookie = cookie;
    if (origin) headers.origin = origin;
    const response = await handle(new Request('https://tvc15.test/api' + path, {method, headers, body: body === undefined ? undefined : JSON.stringify(body)}), env);
    return {status: response.status, headers: response.headers, result: await response.json()};
  };
  env.OWNER = 'unassigned';
  const provision = await request('POST', '/signup', {username: 'editor', key});
  assert.equal(provision.status, 200);
  env.OWNER = 'editor';
  const owner = provision.headers.get('set-cookie').split(';', 1)[0];
  const contributor = await request('POST', '/signup', {username: 'member', key, name: 'Private profile label'});
  assert.equal(contributor.status, 200);
  const member = contributor.headers.get('set-cookie').split(';', 1)[0];
  return {request, owner, member, sql};
}

const admin = '/admin/editorial';
const drafts = {title: '夜の映画', subtitle: 'A season', introduction: 'An introduction', attribution: 'Programmer', films: [{tm: -12}, {tm: 10, commentary: 'A note'}], coverFilm: 10, consent: true};

test('editorial drafts are private and publication preserves stable links and film order', async t => {
  const {request, owner, member} = await fixture(t);
  assert.equal((await request('GET', admin)).status, 401);
  assert.equal((await request('POST', admin, {...drafts, type: 'programme', owner: true}, member)).status, 404);
  assert.equal((await request('POST', admin, {...drafts, type: 'programme'}, owner, 'https://other.test')).status, 403);
  assert.equal((await request('POST', admin, {...drafts, type: 'programme', films: [{tm: 10}, {tm: 10}]}, owner)).status, 400);
  assert.equal((await request('POST', admin, {...drafts, type: 'programme', films: [{tm: 10}, {tm: 999}]}, owner)).status, 400);
  const created = await request('POST', admin, {...drafts, type: 'programme', status: 'published', contributorId: 99}, owner);
  assert.equal(created.status, 201);
  const initial = created.result.item;
  assert.equal(initial.title, '夜の映画');
  assert.equal(initial.slug, `${initial.id}-programme`);
  assert.equal(initial.status, 'draft');
  const editing = `${admin}/${initial.id}`, address = '/editorial/' + initial.slug;
  assert.equal((await request('GET', address, undefined, owner)).status, 404);
  assert.equal((await request('GET', editing, undefined, member)).status, 404);
  assert.equal((await request('POST', editing + '/status', {version: initial.version, action: 'publish'}, member)).status, 404);
  assert.equal((await request('POST', editing + '/status', {version: initial.version, action: 'restore'}, owner)).status, 409);
  assert.deepEqual((await request('GET', '/editorial')).result.items, []);
  const preview = await request('GET', editing, undefined, owner);
  assert.equal(preview.headers.get('cache-control'), 'no-store');
  assert.deepEqual(preview.result.item.films, [{tm: -12, commentary: ''}, {tm: 10, commentary: 'A note'}]);

  const save = title => request('PUT', editing, {...drafts, title, version: initial.version}, owner);
  const updates = await Promise.all([save('New title'), save('Other title')]);
  assert.deepEqual(updates.map(update => update.status).sort(), [200, 409]);
  let item = updates.find(update => update.status === 200).result.item;
  assert.equal(item.slug, initial.slug);

  async function change(action) {
    const changed = await request('POST', editing + '/status', {version: item.version, action}, owner);
    assert.equal(changed.status, 200);
    item = changed.result.item;
  }
  await change('publish');
  const published = await request('GET', address);
  assert.equal(published.status, 200);
  assert.ok(published.result.item.publishedAt);
  assert.equal(published.result.item.attribution, 'Programmer');
  assert.equal(published.result.item.status, undefined);
  assert.equal(published.result.item.contributorId, undefined);
  assert.equal((await request('GET', '/editorial?type=programme')).result.items.length, 1);
  await change('unpublish');
  assert.equal((await request('GET', address)).status, 404);
  await change('archive');
  await change('restore');
  await change('publish');
  assert.equal((await request('GET', address)).result.item.publishedAt, published.result.item.publishedAt);
});

test('each editor-created type has its own publication validation', async t => {
  const {request, owner} = await fixture(t);
  const rows = [
    ['editors-picks', {films: [{tm: 10}]}, 'films'],
    ['retrospective', {films: [{tm: 10}], filmmaker: 'Agnès Varda'}, 'filmmaker'],
    ['essay', {article: 'Cinema beyond the frame.', coverFilm: 10}, 'article'],
  ];
  for (const [type, fields, missing] of rows) {
    const incomplete = await request('POST', admin, {type, title: 'Type draft', attribution: 'Writer', consent: true, films: [], ...(missing === 'filmmaker' ? {films: [{tm: 10}]} : {})}, owner);
    const item = incomplete.result.item, path = `${admin}/${item.id}`;
    const invalid = await request('POST', path + '/status', {version: item.version, action: 'publish'}, owner);
    assert.deepEqual(invalid.result, {error: missing});
    const completed = await request('PUT', path, {title: 'Type draft', attribution: 'Writer', consent: true, ...fields, version: item.version}, owner);
    const published = await request('POST', path + '/status', {version: completed.result.item.version, action: 'publish'}, owner);
    assert.equal(published.status, 200);
    const publicItem = (await request('GET', '/editorial/' + item.slug)).result.item;
    assert.equal(publicItem.type, type);
    if (type === 'essay') { assert.deepEqual(publicItem.films, []); assert.equal(publicItem.coverFilm, 10); }
  }
  const noConsent = await request('POST', admin, {type: 'essay', title: 'Draft', article: 'Writing', attribution: 'Guest'}, owner);
  const item = noConsent.result.item;
  assert.equal((await request('POST', `${admin}/${item.id}/status`, {version: item.version, action: 'publish'}, owner)).result.error, 'consent');
});

test('Guest Picks requires ten catalogue films, explicit consent, and owner publication', async t => {
  const {request, owner, member, sql} = await fixture(t);
  const path = '/guest-picks';
  const otherSignup = await request('POST', '/signup', {username: 'another_member', key: 'a'.repeat(64)});
  const other = otherSignup.headers.get('set-cookie').split(';', 1)[0];
  const fields = {title: 'Ten films for a guest', introduction: 'A personal programme', attribution: 'Guest curator'};
  assert.equal((await request('POST', path, fields)).status, 401);
  const draft = await request('POST', path, {...fields, contributorId: 99, status: 'published', consent: true, films: [{tm: 11}]}, member);
  assert.equal(draft.status, 201);
  let item = draft.result.item;
  assert.equal(item.status, 'draft');
  assert.equal(item.consent, false);
  assert.equal(sql.prepare('SELECT contributor_id FROM editorial WHERE id = ?').get(item.id).contributor_id, 2);
  const personal = `${path}/${item.id}`, manage = `${admin}/${item.id}/status`, publicPath = '/editorial/' + item.slug;
  assert.equal((await request('GET', personal, undefined, other)).status, 404);
  assert.equal((await request('PUT', personal, {...fields, version: item.version}, other)).status, 404);
  assert.deepEqual((await request('GET', path, undefined, other)).result.items, []);
  assert.equal((await request('GET', publicPath)).status, 404);
  assert.equal((await request('POST', personal + '/submit', {version: item.version, consent: true}, member)).result.error, 'ten-films');

  const films = [19, 18, 17, 16, 15, 14, 13, -12, 11, 10].map((tm, index) => ({tm, commentary: index === 0 ? 'First in the programme' : ''}));
  const save = films => request('PUT', personal, {...fields, films, version: item.version}, member);
  assert.equal((await save([...films.slice(0, 9), films[0]])).status, 400);
  assert.equal((await save([...films.slice(0, 9), {tm: 999}])).status, 400);
  assert.equal((await save([...films, {tm: 99}])).status, 400);
  item = (await save(films)).result.item;
  const submit = consent => request('POST', personal + '/submit', {version: item.version, consent}, member);
  const act = (action, note) => request('POST', manage, {version: item.version, action, note}, owner);
  assert.equal((await submit(false)).result.error, 'consent');
  item = (await submit(true)).result.item;
  assert.equal(item.status, 'submitted');
  assert.equal((await save(films)).status, 409);
  assert.equal((await request('GET', publicPath)).status, 404);
  assert.equal((await request('POST', manage, {version: item.version, action: 'publish'}, member)).status, 404);
  item = (await act('return', 'Change the order if you like.')).result.item;
  assert.equal(item.status, 'revision');
  assert.equal((await request('GET', personal, undefined, member)).result.item.reviewNote, 'Change the order if you like.');
  item = (await save(films)).result.item;
  assert.equal(item.consent, false);
  item = (await submit(true)).result.item;
  item = (await act('reject', 'Please contact the editorial team.')).result.item;
  assert.equal(item.status, 'rejected');
  assert.equal((await submit(true)).status, 409);
  item = (await act('archive')).result.item;
  item = (await act('restore')).result.item;
  assert.equal(item.status, 'draft');
  item = (await submit(true)).result.item;
  item = (await act('publish')).result.item;
  const published = (await request('GET', publicPath)).result.item;
  assert.deepEqual(published.films, films);
  assert.equal(published.attribution, 'Guest curator');
  assert.doesNotMatch(JSON.stringify(published), /Private profile label|contributorId|reviewNote|consent/);
  assert.equal((await save(films)).status, 409);
  item = (await act('unpublish')).result.item;
  assert.equal(item.status, 'revision');
  assert.equal((await request('GET', publicPath)).status, 404);
  item = (await submit(true)).result.item;
  item = (await act('publish')).result.item;
  assert.equal((await request('POST', '/delete', {key: 'a'.repeat(64)}, member)).status, 200);
  assert.equal((await request('GET', publicPath)).status, 404);
});
