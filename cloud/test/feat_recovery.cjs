// Disposable test server only. Its local mailbox never sends email.
const assert = require('node:assert/strict');
const base = 'http://localhost:8790';
const post = (path, data, cookie='') => fetch(base+'/api/'+path, {
  method:'POST', headers:{'content-type':'application/json', cookie}, body:JSON.stringify(data)
});
async function mailedToken() {
  const messages = await (await fetch(base+'/__mail')).json();
  return messages.at(-1).text.match(/\/(?:reset|verify-email)\/([\w-]+)/)[1];
}
(async()=>{
  const username = 'archivist', key = 'a'.repeat(64), next = 'b'.repeat(64);
  const account = await post('signup',{username,key,email:'archivist@example.com'});
  const cookie = account.headers.get('set-cookie').split(';')[0];
  const {rk} = await account.json();
  const t = await mailedToken();
  assert.equal((await post('email/verify',{t})).status,200);
  assert.equal((await post('email/verify',{t})).status,404);
  await post('forgot',{who:username});
  const old = await mailedToken();
  assert.equal((await post('password',{key,next},cookie)).status,200);
  assert.equal((await post('reset',{t:old,next:key})).status,404);
  await post('forgot',{who:username});
  const fresh = await mailedToken();
  const twice = async (path, data) => Promise.all([1,2].map(async()=> (await post(path,data)).status));
  assert.deepEqual((await twice('reset',{t:fresh,next:key})).sort(),[200,404]);
  assert.deepEqual((await twice('recover',{username,rk,next})).sort(),[200,401]);
  console.log('ALL PASSED');
})().catch(e=>{console.error(e);process.exit(1)});
