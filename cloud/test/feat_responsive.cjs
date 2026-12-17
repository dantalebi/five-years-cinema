// Local signup, layout invariants across breakpoints and a persisted theme override.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const B = 'http://localhost:8790';
(async () => {
  const browser = await chromium.launch();
  try {
    const p = await browser.newPage({serviceWorkers:'block',colorScheme:'light',viewport:{width:320,height:640}});
    const errors = [];
    p.on('pageerror', e => errors.push(e.message));
    p.setDefaultTimeout(9000);
    await p.route(/fonts\.g|image\.tmdb\.org/,r=>r.abort());
    await p.goto(B);
    // The Home columns are rebuilt on resize. Resolve and measure in one browser task.
    const box = s => p.evaluate(selector=>{
      const {x,y,width,height}=document.querySelector(selector).getBoundingClientRect();
      return {x,y,width,height};
    },s);
    await p.waitForSelector('form[data-auth]');
    assert.ok((await box('[data-amode=rec]')).y > (await box('[name=p]')).y);
    assert.ok((await box('[data-amode=up]')).y > (await box('[data-amode=rec]')).y);
    await p.click('[data-amode=up]');
    await p.click('[data-amode=in]');
    await p.click('[data-amode=up]');
    await p.fill('[name=u]','tester');
    await p.fill('[name=p]','test for cinema');
    await p.click('form[data-auth] button[type=submit]');
    await p.check('[data-kok]');
    await p.click('[data-knext]');
    await p.click('[data-ostart="list"]');
    await p.waitForSelector('.hm-ch');
    const palette = () => p.evaluate(()=>['body','.cinema-nav','.club-feature'].map(s=>{
      const style=getComputedStyle(document.querySelector(s));
      return [style.backgroundColor,style.color];
    }));
    const light = await palette();
    for (const [width,height] of [[320,640],[390,844],[768,1024],[820,1180],[899,960],[900,960],[1000,768],[1024,768],[1194,834],[1440,900]]) {
      await p.setViewportSize({width,height});
      await p.waitForFunction(w=>!!document.querySelector('.hm-side') === (w>=900),width);
      const bar = await box('.cinema-nav');
      assert.ok(bar.y>=0 && bar.y+bar.height<=(await box('.hm-layout')).y, 'header '+width);
      const centerY = b => b.y+b.height/2;
      for(const selector of ['.fx-brand .fx-word','[data-find-film] svg','[data-qlog] svg','.av-me .av']){
        const icon=await box('.cinema-nav '+selector);
        assert.ok(Math.abs(centerY(icon)-centerY(bar))<=.5,selector+' '+width+' '+JSON.stringify({icon,bar}));
      }
      let right = bar.x;
      for(const s of ['.fx-brand','[data-find-film]','[data-qlog]','[data-ac-menu]']){
        const b=await box('.cinema-nav '+s);
        assert.ok(b.x>=right && b.height>=44 && b.x+b.width<=width,s+' '+width+' '+JSON.stringify(b));
        right=b.x+b.width;
      }
      assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
      assert.deepEqual(await palette(),light);
      const main=await box('.primary-nav');
      if(width>=1000){
        assert.ok(Math.abs(main.x+main.width/2-width/2)<=.5);
        assert.ok(Math.abs(centerY(main)-centerY(bar))<=.5);
        assert.ok(Math.abs(centerY(await box('.primary-nav button'))-centerY(bar))<=.5);
        assert.ok(main.y>=bar.y && main.y+main.height<=bar.y+bar.height);
        assert.ok(main.x+main.width<=(await box('[data-find-film]')).x);
        assert.equal(await p.locator('.primary-nav svg:visible').count(),0);
      } else assert.ok(main.y>height-110);
      const logColor=await p.$eval('[data-qlog]',e=>getComputedStyle(e).color);
      assert.equal(logColor,width>=1000?'rgb(15, 117, 56)':'rgb(255, 255, 255)');
      if ([320,820,1440].includes(width)) await p.screenshot({path:(process.env.OUT||'/tmp')+'/layout-'+width+'.png'});
    }
    const before = await box('.cinema-nav');
    await p.evaluate(()=>Store.set('cfg:bd',JSON.stringify({p:'/example.jpg'})));
    await p.reload();
    await p.waitForSelector('.fx-hero');
    assert.deepEqual(await box('.cinema-nav'),before);
    assert.equal((await box('.fx-hero')).y,before.y+before.height);
    await p.goto(B+'/settings');
    const pref='[data-cfg="cfg:appearance"]';
    await p.selectOption(pref,'dark');
    await p.waitForSelector('html[data-palette=dark]');
    await p.setViewportSize({width:390,height:600});
    await p.evaluate(()=>scrollTo(0,200));
    await p.waitForFunction(()=>document.querySelector('.cinema-nav').getBoundingClientRect().bottom<=0);
    await p.evaluate(()=>scrollTo(0,0));
    await p.click('[data-ac-menu]');
    await p.waitForSelector('.av-menu.on');
    const menu=await box('.av-menu');
    assert.ok(menu.y+menu.height<=(await box('.primary-nav')).y);
    await p.keyboard.press('Escape');
    await p.reload();
    await p.waitForSelector(pref);
    assert.equal(await p.inputValue(pref),'dark');
    await p.evaluate(()=>CloudSync.run());
    const phone = await browser.newPage({serviceWorkers:'block',colorScheme:'light',viewport:{width:390,height:844}});
    phone.setDefaultTimeout(9000);
    await phone.route(/fonts\.g|image\.tmdb\.org/,r=>r.abort());
    await phone.goto(B);
    await phone.fill('[name=u]','tester');
    await phone.fill('[name=p]','test for cinema');
    await phone.click('form[data-auth] button[type=submit]');
    await phone.waitForSelector('html[data-palette=dark] .cinema-nav');
    await phone.close();
    await p.selectOption(pref,'system');
    await p.waitForSelector('html[data-palette=light]');
    await p.emulateMedia({colorScheme:'dark'});
    await p.waitForSelector('html[data-palette=dark]');
    await p.goto(B+'/director/agnes-varda');
    assert.equal(await p.inputValue('[data-fp-sort]'),'pop');
    await p.selectOption('[data-fp-sort]','old');
    assert.equal(await p.inputValue('[data-fp-sort]'),'old');
    assert.deepEqual(errors,[]);
    console.log('ALL PASSED');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
