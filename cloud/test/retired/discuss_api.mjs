// Exercises the API over HTTP against test/server.mjs: accounts, sync between two devices, profiles, follows, feed, proxies, safety checks.
const B = process.argv[2] || 'http://localhost:8790';
const jar = {};  // one cookie per "device"
async function call(dev, method, p, body, extra = {}) {
  const h = Object.assign({}, body !== undefined ? {'content-type': 'application/json'} : {}, jar[dev] ? {cookie: jar[dev]} : {}, extra);
  const r = await fetch(B + p, {method, headers: h, body: body !== undefined ? JSON.stringify(body) : undefined});
  const sc = r.headers.get('set-cookie'); if (sc) { const m = sc.match(/fd_s=([^;]*)/); jar[dev] = m && m[1] ? 'fd_s=' + m[1] : ''; }
  const t = await r.text(); let j; try { j = JSON.parse(t); } catch (e) { j = t; }
  return {s: r.status, j, h: r.headers};
}
const K = c => c.repeat(64);  // a stand-in for the browser-stretched password
import assert from 'node:assert/strict';
for (const [d,user] of [['a','alice'],['b','bob'],['c','carol']]) {
  assert.equal((await call(d,'POST','/api/signup',{username:user,key:d.repeat(64)})).s,200);
}
const get = async (d,path='') => (await call(d,'GET','/api/discuss'+path)).j;
const post = (d,path,body) => call(d,'POST','/api/discuss'+path,body);
assert.equal((await call('guest','GET','/api/discuss')).s,401);
const t = {kind:'screening',film:11,title:'A double bill',starts:Date.now()+36e5,talk:Date.now()+108e5};
assert.equal((await post('a','',{...t,talk:t.starts})).s,400);
const event = (await post('a','',t)).j;
assert.ok(event.id);
await post('b','',{...t,starts:t.starts+1000});
assert.equal((await get('c','?screenings')).topics[0].id,event.id);
assert.equal((await get('c','?home')).next.id,event.id);
const p = '/'+event.id;
assert.equal((await post('b',p,{action:'delete'})).s,403);
assert.equal((await post('b',p,{action:'going',value:true})).s,200);
assert.equal((await get('a',p)).topic.attending,1);
assert.equal((await get('c','?following')).topics.length,0);
await post('c',p,{action:'subscribed',value:true});
assert.equal((await get('c','?following')).topics.length,1);
await call('c','POST','/api/follow',{username:'bob',on:true});
assert.equal((await get('c','?following')).topics.length,2);
for (const pub of [true,false]) await call('b','POST','/api/lists',{name:pub?'The open list':'The private list',pub});
const shared = await call('c','GET','/api/feed');
assert.deepEqual(shared.j.lists.map(l=>l.title),['The open list']);
assert.deepEqual((await call('a','GET','/api/feed')).j.lists,[]);
const poll = {kind:'poll',title:'Which?', options:['One','Two']};
assert.equal((await post('a','',{...poll,options:['One','one']})).s,400);
const k = '/'+(await post('a','',poll)).j.id;
assert.equal((await post('a',k,{action:'going',value:true})).s,400);
assert.equal((await post('b',k,{action:'vote',value:2})).s,400);
for (const value of [1,0,0]) await post('b',k,{action:'vote',value});
assert.deepEqual((await get('a',k)).topic.counts,[1,0]);
const reply = (await post('b',k,{action:'reply',note:'<test>',spoiler:true})).j.id;
assert.equal((await get('a',k)).replies[0].spoiler,1);
assert.equal((await get('a','?home')).popular[0].replies,1);
assert.equal((await post('a',k,{action:'delete',reply})).s,403);
await call('a','POST','/api/block',{username:'bob',on:true});
assert.equal((await get('b',k)).error,'missing');
assert.equal((await get('a',k)).replies.length,0);
assert.deepEqual((await get('a',k)).topic.counts,[0,0]);
assert.equal((await get('a','?trending')).topics[0].recent,0);
assert.equal((await post('b',k,{action:'reply',note:'blocked'})).s,404);
assert.equal((await post('a',k,{action:'delete'})).s,200);
assert.equal((await get('c',k)).error,'missing');
console.log('Discussion API passed');
