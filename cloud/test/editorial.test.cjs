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
    return Response.json({fields: ['tmdb','dirs'], films: [[10,[0]], [11,[0]], [-12], [13], [14], [15], [16], [17], [18], [19]], dirs: ['Agnès Varda']});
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
  return {request, owner, member, sql, enableImages(){env.TMDB_TOKEN='fixture'}};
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

const home = '/admin/editorial/home';
const programme = {film:10, headline:'Public feature', films:[{tm:11,commentary:'Private note'}], pins:[13],
  articles:[], order:['editorial'], x:42,y:40,mobileX:10,mobileY:0};
test('Home is owner-only, versioned and publishes a projection of the saved draft', async t=>{
  const {request,owner,member} = await fixture(t);
  const read = () => request('GET','/editorial/home',undefined,member);
  const save = (version,draft) => request('POST',home,{action:'save',version,draft},owner);
  const change = (action,version) => request('POST',home,{action,version},owner);
  assert.equal((await request('GET','/editorial/home')).status,401);
  assert.equal((await request('GET',home,undefined,member)).status,404);
  assert.equal((await request('POST',home,{version:0,action:'save',draft:programme},member)).status,404);
  assert.equal((await request('POST',home,{version:0,action:'save',draft:programme},owner,'https://other.test')).status,403);
  for (const patch of [{film:999},{image:'https://example.org/a.jpg'},{image:'/../a.jpg'},{order:['films','films']},
    {zoom:99},{mobileZoom:251},{zoom:'120'},{mobileX:101},{articles:[99]},{pins:[888]},{channel:'theme/unknown'},{film:null}]) {
    assert.equal((await save(0,{...programme,...patch})).status,400);
  }
  assert.equal((await save(0,{...programme,image:'/a.jpg'})).status,503);
  assert.equal((await save(0,programme)).status,200);
  assert.equal((await read()).result.programme,null);
  assert.equal((await change('publish',0)).status,409);
  assert.equal((await change('publish',1)).status,200);
  const live = await read();
  assert.equal(live.headers.get('cache-control'),'no-store');
  assert.equal(live.result.programme.headline,programme.headline);
  assert.deepEqual(live.result.programme.films,[]);
  assert.deepEqual(live.result.programme.pins,[]);
  const updates = await Promise.all(['Private','Secret'].map(headline=>save(2,{...programme,headline})));
  assert.deepEqual(updates.map(r=>r.status).sort(),[200,409]);
  assert.deepEqual((await read()).result,live.result);
  assert.equal((await change('unpublish',3)).status,200);
  assert.equal((await read()).result.programme,null);
  assert.ok((await request('GET',home,undefined,owner)).result.draft);
});

test('Home resolves current publication status on each read and publish',async t=>{
  const {request,owner,member} = await fixture(t);
  const {id,version} = (await request('POST',admin,{...drafts,type:'programme'},owner)).result.item;
  const status = admin+'/'+id+'/status';
  const save = () => request('POST',home,{action:'save',version:0,draft:{...programme,articles:[id]}},owner);
  const read = async () => (await request('GET','/editorial/home',undefined,member)).result.items;
  assert.equal((await save()).status,400);
  const published = await request('POST',status,{action:'publish',version},owner);
  assert.equal((await save()).status,200);
  assert.equal((await request('POST',home,{action:'publish',version:1},owner)).status,200);
  assert.equal((await read())[0].id,id);
  await request('POST',status,{action:'unpublish',version:published.result.item.version},owner);
  assert.deepEqual(await read(),[]);
  assert.equal((await request('POST',home,{action:'publish',version:2},owner)).status,400);
});

test('Home public discovery omits spoilers, private profiles and lists, follows, both block directions and suspensions',async t=>{
  const {request,sql,member,owner}=await fixture(t);
  const read = async (cookie=member)=>(await request('GET','/editorial/home',undefined,cookie)).result.club;
  const empty = {entry:null,list:null};
  const {id}=sql.prepare("SELECT id FROM users WHERE username='editor'").get();
  const viewer=sql.prepare("SELECT id FROM users WHERE username='member'").get().id;
  sql.prepare("INSERT INTO profiles(uid,public,payload,recent) VALUES(?,1,'{}',?)").run(id,JSON.stringify([{id:'e1',t:'Film',rx:'Note'}]));
  sql.prepare("INSERT INTO lists(uid,slug,name,n,created,updated) VALUES(?,'my-list','List',1,1,1)").run(id);
  assert.equal((await read()).entry.excerpt,'Note');
  assert.equal((await read()).list.slug,'my-list');
  assert.deepEqual(await read(owner),empty);
  sql.exec("UPDATE lists SET pub=0; UPDATE profiles SET recent=json_set(recent,'$[0].sp',1)");
  assert.equal((await read()).entry.excerpt,'');
  assert.equal((await read()).list,null);
  sql.exec('UPDATE lists SET pub=1; UPDATE profiles SET public=0');
  assert.deepEqual(await read(),empty);
  sql.exec('UPDATE profiles SET public=1');
  for (const [table,a,b] of [['blocks',id,viewer],['blocks',viewer,id],['follows',viewer,id]]) {
    sql.prepare('INSERT INTO '+table+' VALUES(?,?,1)').run(a,b);
    assert.deepEqual(await read(),empty);
    sql.exec('DELETE FROM '+table);
  }
  sql.prepare('UPDATE users SET banned=1 WHERE id=?').run(id);
  assert.deepEqual(await read(),empty);
});

test('In Focus enforces owner, catalogue ties, version and UTC publication window independently of Home', async t=>{
  const {request,owner,member}=await fixture(t);
  const path='/admin/editorial/in-focus';
  const read=async()=> (await request('GET','/editorial/in-focus',undefined,member)).result.programme;
  const draft={...programme,channel:'director/Agnès Varda',pins:[11]};
  const post=async(action,version,change={},cookie=owner)=>(await request('POST',path,{action,version,draft:{...draft,...change}},cookie)).status;
  assert.equal((await request('GET','/editorial/in-focus')).status,401);
  assert.equal((await request('GET',path,undefined,member)).status,404);
  assert.equal(await post('save',0,{},member),404);
  for (const change of [{pins:[13]},{channel:'country/FR'},{pins:[10]},{start:'2026-02-29'},
    {start:'2026-04-04',end:'2026-04-03'},{image:'/../bad.jpg'},{mobileZoom:251}])
    assert.equal(await post('save',0,change),400);
  assert.equal(await post('save',0,{start:'2999-01-01'}),200);
  assert.equal(await post('publish',0),409);
  assert.equal(await post('publish',1),200);
  assert.equal(await read(),null);
  const day=new Date().toISOString().slice(0,10);
  assert.equal(await post('save',2,{start:day,end:day}),200);
  assert.equal(await read(),null);
  assert.equal(await post('publish',3),200);
  assert.equal(await post('save',4,{headline:'Private',end:'2000-01-01'}),200);
  const live=await read();
  assert.equal(live.headline,draft.headline);
  assert.deepEqual(live.pins,[11]);
  assert.equal(live.films,undefined);
  assert.equal((await request('GET',home,undefined,owner)).result.version,0);
  assert.equal(await post('publish',5),200);
  assert.equal(await read(),null);
  assert.equal(await post('unpublish',6),200);
  assert.equal((await request('GET',path,undefined,owner)).result.draft.headline,'Private');
});
test('Channel enforces owner, catalogue IDs, version and UTC publication window independently of Home', async t=>{
  const {request,owner,member}=await fixture(t);
  const path='/admin/editorial/channel';
  const read=async()=> (await request('GET','/editorial/home',undefined,member)).result.channel;
  const draft={...programme,pins:[11]};
  const post=async(action,version,change={},cookie=owner)=>(await request('POST',path,{action,version,draft:{...draft,...change}},cookie)).status;
  assert.equal((await request('GET','/editorial/home')).status,401);
  assert.equal((await request('GET',path,undefined,member)).status,404);
  assert.equal(await post('save',0,{},member),404);
  for (const change of [{pins:[]},{pins:[11,11]},{pins:[9999]},{pins:[10]},{start:'2026-02-29'},
    {start:'2026-04-04',end:'2026-04-03'},{image:'/../bad.jpg'},{mobileZoom:251}])
    assert.equal(await post('save',0,change),400);
  assert.equal(await post('save',0,{start:'2999-01-01'}),200);
  assert.equal(await post('publish',0),409);
  assert.equal(await post('publish',1),200);
  assert.equal(await read(),null);
  const day=new Date().toISOString().slice(0,10);
  assert.equal(await post('save',2,{start:day,end:day}),200);
  assert.equal(await read(),null);
  assert.equal(await post('publish',3),200);
  assert.equal(await post('save',4,{headline:'Private',end:'2000-01-01'}),200);
  const live=await read();
  assert.equal(live.headline,draft.headline);
  assert.deepEqual(live.pins,[11]);
  assert.equal(live.films,undefined);
  assert.equal((await request('GET',home,undefined,owner)).result.version,0);
  assert.equal(await post('publish',5),200);
  assert.equal(await read(),null);
  assert.equal(await post('save',6,{headline:'Replacement',pins:[13]}),200);
  assert.equal(await post('publish',7),200);
  assert.equal((await read()).headline,'Replacement');
  assert.equal((await request('GET','/editorial/in-focus',undefined,member)).result.programme,null);
  assert.equal((await request('POST',home,{action:'save',version:0,draft:programme},owner)).status,200);
  assert.equal((await request('POST',home,{action:'publish',version:1},owner)).status,200);
  assert.equal(await read(),null,'Home can hide the entire channel');
  assert.equal(await post('unpublish',8),200);
  assert.equal((await request('GET',path,undefined,owner)).result.draft.headline,'Replacement');
});

test('Shelf jackets require owner, film-matched artwork, permission, and versioned scope', async t => {
  const {request,owner,member,enableImages}=await fixture(t);
  const post=admin+'/shelf-art';
  const get='/editorial/shelf-art?scope=after&films=10';
  const edition={ink:'#000000',paper:'#ffffff',type:'Wide',stock:'Matte',ratio:.667,thick:.11,
    credit:'Test credit',poster:'/one.jpg',back:'/two.jpg',zoom:100,x:50,y:50};
  const action={tm:10,scope:'global',action:'publish',version:0,cleared:true,edition};
  const send=change=>request('POST',post,{...action,...change},owner);
  const read=async()=> (await request('GET',get,undefined,member)).result.bindings;
  assert.equal((await request('GET',get)).status,401);
  assert.equal((await request('POST',post,action,member)).status,404);
  assert.equal((await request('POST',post,action,owner,'https://other.test')).status,403);
  assert.equal((await send({cleared:false})).status,400);
  assert.equal((await send({scope:'1-private'})).status,404);
  assert.equal((await send({tm:100})).status,400);
  for(const field of [{credit:' '},{ink:'url(bad)'},{zoom:999},{poster:'//evil.test/p.jpg'},{back:'../two.jpg'}]){
    assert.equal((await send({edition:{...edition,...field}})).status,400);
  }
  assert.equal((await send({})).status,503);
  assert.deepEqual(await read(),[]);
  const before=globalThis.fetch;
  t.after(()=>{globalThis.fetch=before});
  globalThis.fetch=async url=>{
    assert.equal(String(url),'https://api.themoviedb.org/3/movie/10/images');
    return Response.json({posters:[{file_path:'/one.jpg'},{file_path:'/two.jpg'}]});
  };
  // Only this disposable harness gets an image service.
  enableImages();
  assert.equal((await send({edition:{...edition,poster:'/other.jpg'}})).status,400);
  assert.equal((await send({edition:{...edition,back:'/other.jpg'}})).status,400);
  assert.equal((await send({version:1})).status,409);
  assert.equal((await send({})).status,200);
  assert.equal((await send({})).status,409);
  assert.equal((await send({scope:'after',edition:{...edition,poster:'/two.jpg'}})).status,200);
  assert.deepEqual((await read()).map(row=>row.edition.poster),['/one.jpg','/two.jpg']);
  assert.equal((await send({scope:'after',action:'remove',version:1})).status,200);
  assert.deepEqual((await read()).map(row=>row.edition?.poster),['/one.jpg',undefined]);
  assert.equal((await send({scope:'after',action:'remove',version:1})).status,409);
});
