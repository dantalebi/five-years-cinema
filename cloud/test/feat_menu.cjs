const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const B='http://localhost:8790';
(async()=>{
 const browser=await chromium.launch();
 try {
  const p=await browser.newPage({serviceWorkers:'block',viewport:{width:1280,height:800}});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(7500);
  await p.route(/fonts\.g|image\.tmdb\.org/,r=>r.abort());
  await p.goto(B);
  await p.click('[data-amode=up]');
  await p.fill('[name=u]','editor');
  await p.fill('[name=p]','cinema diaries');
  await p.click('form[data-auth] [type=submit]');
  await p.check('[data-kok]');await p.click('[data-knext]');
  await p.click('[data-ostart="list"]');await p.waitForSelector('.cinema-nav');
  for(const width of [1280,768,375]){
   await p.setViewportSize({width,height:780});
   await p.click('[data-ac-menu]'); await p.getByRole('menuitem',{name:'Profile',exact:true}).click();
   await p.waitForSelector('.pf-host [data-tab=films]');
   const a=p.locator('[data-ac-menu]');
   const box=await a.boundingBox();
   await p.mouse.move(box.x+box.width/2,box.y+box.height/2);
   await p.mouse.down();
   await p.evaluate(async()=>{await CloudSync.run();await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});
   await p.mouse.up();
   await p.waitForSelector('.av-menu.on',{timeout:1500});
   await p.keyboard.press('ArrowDown');
   assert.equal(await p.locator('.av-menu :focus').innerText(),'Profile');
   await p.keyboard.press('Escape');
   assert.ok(await a.evaluate(el=>el === document.activeElement));
   assert.equal(await a.getAttribute('aria-expanded'),'false');
   await p.evaluate(()=>fxOSD('Following'));
   const status=await p.locator('.fx-osd').boundingBox();
   const bar=await p.locator('.cinema-nav').boundingBox();
   const nav=await p.locator('.primary-nav').boundingBox();
   assert.ok(status.y>bar.y+bar.height && status.y+status.height<(width<1000?nav.y:780));
   await p.click('[data-nav=week]');
  }
  assert.deepEqual(errors,[]);
  console.log('PASS profile menu during sync');
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
