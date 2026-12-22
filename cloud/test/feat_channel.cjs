// Disposable test/server.mjs with PROVISION_TEST_OWNER=1
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const login=require('./owner_login.cjs');
const base='http://localhost:'+(process.env.CHANNEL_PORT||8790);
(async()=>{
  const browser=await chromium.launch();
  const p=await browser.newPage({serviceWorkers:'block',reducedMotion:'reduce'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(9000);
  await p.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
  const action=name=>p.click('[data-he="'+name+'"]');
  const edit=()=>p.goto(base+'/admin/editorial/channel');
  const row=p.locator('.hm-ch .film-gallery');
  try {
    async function shot(name,width) {
      if (!process.env.OUT) return;
      const section=p.locator('.hm-ch');
      await section.scrollIntoViewIfNeeded();
      const bounds=await section.boundingBox();
      const x=Math.max(0,Math.floor(bounds.x-24)), y=Math.max(0,Math.floor(bounds.y-24));
      await p.screenshot({path:process.env.OUT+'/'+name+'-'+width+'.png',
        clip:{x,y,width:Math.min(width-x,Math.ceil(bounds.width+48)),height:Math.min(960-y,Math.ceil(bounds.height+48))}});
    }
    await login(p,base);
    await row.waitFor();
    const links=()=>row.locator('a').evaluateAll(as=>as.map(a=>a.href));
    const automatic=await links();
    for(const width of [1440,390]) {
      await p.setViewportSize({width,height:960});
      await row.scrollIntoViewIfNeeded();
      await shot('automatic',width);
    }
    await p.setViewportSize({width:1440,height:960});
    await edit();
    const add=async(key,id,q)=>{
      await p.fill('[data-search='+key+']',q);
      await p.click('[data-he=add][data-id="'+id+'"]');
    };
    await add('film',777,'Grand Illusion');
    for (const [id,q] of [[935,'Strangelove'],[31442,'Childhood'],[15383,'Army of Shadows'],[17295,'Battle of Algiers'],
      [5055,'Ashes and Diamonds'],[25237,'Come and See'],[28,'Apocalypse Now'],[8741,'Thin Red Line']])
      await add('pins',id,q);
    await p.click('[data-he=up][data-index="1"]');
    await p.fill('[name=headline]','Behind the lines');
    await p.fill('[name=intro]','Who gets to go home? Start with the prisoners of Grand Illusion, then follow a child across a river in the dark.');
    await action('image');
    await action('preview');
    assert.match(await row.locator('li').first().innerText(),/Childhood/);
    await action('preview');
    await action('save');
    await action('publish');
    await action('confirm');
    await p.waitForSelector('[data-he=unpublish]:enabled');
    await p.goto(base);
    await p.waitForSelector('.hm-programme .hm-print');
    assert.equal(await p.innerText('.hm-programme h3'),'Behind the lines');
    for(const width of [1440,768,390,320]){
      await p.setViewportSize({width,height:960});
      await row.scrollIntoViewIfNeeded();
      await p.evaluate(()=>document.activeElement.blur());
      await p.mouse.move(0,0);
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      const year=row.locator('li').nth(1).locator('.dx-cy');
      assert.equal(await year.innerText(),'1964');
      assert.equal(await year.evaluate(el=>{const r=document.createRange();r.selectNodeContents(el);return r.getClientRects().length;}),1);
      await shot('channel',width);
      await row.focus();
      for(const [key,i] of [['End',7],['Home',0],['ArrowRight',1],['ArrowLeft',0]]){
        await p.keyboard.press(key);
        assert(await row.locator('a').nth(i).evaluate(a=>a===document.activeElement));
      }
    }
    await edit();
    await action('unpublish');
    await action('confirm');
    await p.waitForSelector('[data-he=unpublish]',{state:'detached'});
    await p.goto(base);
    await row.waitFor();
    assert.deepEqual(await links(),automatic);
    assert.deepEqual(errors,[]);
    console.log('Channel preview, publish, responsive gallery, keyboard and fallback passed');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
