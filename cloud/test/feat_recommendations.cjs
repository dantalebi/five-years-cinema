const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base='http://localhost:'+(process.env.FACET_PORT||8790);
const out=process.env.OUT||'/tmp';
(async()=>{
  const browser=await chromium.launch();
  try {
    const ctx=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
    await ctx.route(/fonts\.g|image\.tmdb\.org/,r=>r.abort());
    const p=await ctx.newPage(), errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(7500);
    async function shot(name) {
      await p.screenshot({path:out+'/Taste-'+name+'.png'});
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name);
    }
    const username='taster'+Date.now();
    try {
      await p.goto(base);
      await p.click('[data-amode="up"]');
      await p.fill('[name=u]',username);
      await p.fill('[name=p]','film connections test');
      await p.click('[data-auth] [type=submit]');
      await p.check('[data-kok]'); await p.click('[data-knext]');
      await p.click('[data-ostart="list"]');await p.waitForSelector('.fx-tabbar');
      await p.goto(base+'/discover?section=themes');
      await p.locator('.rc-index summary',{hasText:'Sound'}).click();
      await shot('facets');
      await p.click('a[href="/discover/sound/tape"]');
      await p.waitForSelector('.dx-grid');
      assert.match(await p.innerText('.dx-grid'),/The Conversation/);
      await p.click('[data-dx-filters]');
      await p.selectOption('[data-dx-f="subject"]',{label:await p.locator('[data-dx-f="subject"] option',{hasText:'Paranoia'}).innerText()});
      assert.ok(p.url().includes('subject=paranoia'));
      await p.reload();
      await p.waitForSelector('.dx-grid');
      assert.match(await p.innerText('.dx-grid'),/The Conversation/);
      await p.click('.dx-grid a[href="/film/the-conversation"]');
      await p.waitForSelector('.rc-shelf');
      assert.match(await p.innerText('.fx-app'),/Blow-Up/);
      await p.locator('.rc-note').first().scrollIntoViewIfNeeded();
      await shot('film');
      const setRating=async (r,h)=>p.evaluate(([r,h])=>{
        Store.set('log:conversation','t:The Conversation (1974)');
        Store.set('v:log:conversation','2025-03-05');
        Store.set('md:log:conversation',JSON.stringify({tm:592,t:'The Conversation',y:1974}));
        Store.set('r:log:conversation',r);
        Store.set('l:log:conversation',h);
      },[r,h]);
      await setRating(10,1);
      await p.click('[data-nav="discover"]');
      await p.click('[href="/discover?section=you"]');
      await p.waitForSelector('.rc-shelf');
      assert.match(await p.innerText('.fx-app'),/Because you liked The Conversation/);
      const ids=await p.locator('[data-why]').evaluateAll(els=>els.map(e=>e.dataset.why));
      assert.equal(ids.length,new Set(ids).size);
      assert.ok(!ids.includes('592'));
      await shot('mobile');
      await p.click('[data-why="11644"]');
      await p.waitForSelector('.rc-reason:not([hidden])');
      assert.match(await p.innerText('.rc-reason:not([hidden])'),/splice sound into evidence/);
      await shot('reason');
      await p.click('[data-rec="less"]');
      assert.equal(await p.locator('[data-why="11644"]').count(),0);
      await p.click('.rc-undo button');
      await p.click('[data-why="11644"]');
      await p.click('[data-rec="hide"]');
      await p.waitForFunction(()=>CloudSync.unsent()===0);
      await p.reload();
      await p.waitForSelector('.rc-manage');
      assert.equal(await p.locator('[data-why="11644"]').count(),0);
      await p.click('.rc-manage summary');
      await p.click('.rc-manage [data-rec="restore"]');
      await p.waitForSelector('[data-why="11644"]');
      await setRating(9,null);
      await p.goto(base+'/discover?section=you');
      await p.waitForSelector('.rc-shelf');
      assert.match(await p.innerText('.fx-app'),/Because you rated The Conversation highly/);
      await p.setViewportSize({width:320,height:680}); await shot('small');
      await p.setViewportSize({width:1230,height:840}); await shot('desktop');
      await setRating(2,null);
      await p.goto(base+'/discover?section=you');
      await p.waitForSelector('.rc-shelf');
      assert.doesNotMatch(await p.innerText('.fx-app'),/Because you|Recommended for You/);
      assert.deepEqual(errors,[]);
      console.log('ALL PASSED');
    }catch(e){console.log(errors,p.url(),(await p.innerText('body')).slice(0,480));throw e}
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
