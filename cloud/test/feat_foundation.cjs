const assert=require('node:assert/strict'),{chromium}=require('playwright'),login=require('./owner_login.cjs');
(async()=>{const browser=await chromium.launch(),base='http://localhost:8791';
try {
 const p=await browser.newPage({serviceWorkers:'block'});p.setDefaultTimeout(10000);
 let release; const delay=new Promise(r=>release=r);
 await p.route('**/*',async r=>{
  const u=new URL(r.request().url());
  if(u.origin!==base)return r.abort();
  if(u.pathname==='/api/me')await delay;
  return r.continue();
 });
 await login(p,base);
 await p.waitForSelector('.hm-ch');
 const read=()=>p.evaluate(()=>({owner:!!CloudSync.me()?.owner,admin:!!document.querySelector('[href="/admin"]'),shortcut:!!document.querySelector('.hm-page [href="/admin/editorial/home"]')}));
 const first=await read();console.log('While /me pending',first);
 release();
 await p.waitForSelector('[href="/admin"]',{state:'attached'});
 const last=await read(); console.log('After /me',last);
 assert(last.owner&&last.admin);
 assert.equal((await p.request.get(base+'/api/admin/editorial/home')).status(),200);
 assert(first.owner && first.admin && first.shortcut && last.shortcut);
 await p.setViewportSize({width:320,height:680});
 await p.waitForSelector('.film-gallery');
 await p.focus('.film-gallery');
 await p.keyboard.press('ArrowRight');
 await p.keyboard.press('End');
 assert(await p.locator('.film-gallery li:last-child a').evaluate(a=>a===document.activeElement));
 assert.deepEqual(await p.locator('.primary-nav button').allInnerTexts(),['Home','Discover','Editorial','Community']);
 for(const [id,path] of [['discover','/discover'],['editorial','/editorial'],['discuss','/discuss'],['week','/']]){
   await p.click('[data-nav='+id+']');
   await p.waitForURL(base+path);
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),id);
 }
 await p.click('.hm-page [href="/admin/editorial/home"]');
 await p.waitForSelector('[data-home-form]');
 await p.click('[data-nav=week]');
 await p.click('[data-ac-menu]');
 await p.click('[href="/diary"]');
 await p.waitForURL(base+'/diary');
 console.log('Owner, gallery, navigation and diary passed');
} finally {await browser.close()}
})()
