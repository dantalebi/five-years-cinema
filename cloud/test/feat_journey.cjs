const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base='http://localhost:'+(process.env.JOURNEY_PORT||8790);
(async()=>{
 const b=await chromium.launch();
 try {
  const ctx=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
  await ctx.route(/fonts\.g|image\.tmdb\.org/,r=>r.abort());
  const p=await ctx.newPage(), errors=[];
  p.on('pageerror',e=>errors.push(e.stack));
  p.setDefaultTimeout(10000);
  const shot=async name=>{
    await p.waitForSelector('.fx-tv.on,.fx-tv.go',{state:'detached'});
    await p.screenshot({path:(process.env.OUT||'/tmp')+'/'+name+'.png'});
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name);
  };
  try {
    await p.goto(base);await p.waitForSelector('[data-amode="up"]');
    await shot('Sign-in');
    await p.click('[data-amode="up"]');
    await shot('Join');
    await p.fill('[name=u]','invalid.name');
    await p.fill('[name=p]','test for diary');
    await p.uncheck('[name=pub]');
    await p.click('[data-auth] [type=submit]');
    await p.waitForSelector('.fx-ferr');
    assert.equal(await p.isChecked('[name=pub]'),false);
    await p.fill('[name=u]','cinejourney');
    await p.click('[data-auth] [type=submit]');
    await p.check('[data-kok]'); await p.click('[data-knext]');
    await p.waitForSelector('[data-ostart="list"]');
    await shot('Welcome');
    await p.click('[data-ostart="list"]');await p.waitForSelector('.cinema-nav');
    assert.ok(await p.evaluate(()=>!Store.data['cfg:share']));
    await shot('Home');
    await p.click('[data-first-log]');
    await p.waitForSelector('.fx-pick-q');
    await p.click('.cinema-nav [data-qlog]');
    await p.click('[data-find-film]');
    await p.waitForFunction(()=>document.activeElement.matches('.search-box input'));
    await p.fill('.search-box input','Varda');
    await p.waitForSelector('.search-box a[href="/director/agnes-varda"]');
    assert.equal(new URL(p.url()).pathname,'/');
    await p.keyboard.press('Escape');
    await p.waitForSelector('.search-box',{state:'detached'});
    await p.click('[data-nav="discover"]');
    await p.waitForSelector('[data-dx-q]');
    await shot('Collections');
    await p.setViewportSize({width:320,height:690});
    await shot('Small');
    await p.setViewportSize({width:1250,height:860});
    await shot('Desktop');
    await p.setViewportSize({width:390,height:844});
    // Missing small renditions should fall back to the same path as the film page.
    await ctx.route('**/t/p/w342/**', r=>r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="20" height="30"></svg>'}));
    await p.goto(base+'/film/close-up');
    await p.waitForSelector('.dx-ft');
    const poster = await p.getAttribute('.dx-fpos img','src');
    assert.ok(poster.includes('/w342/'));
    await p.waitForSelector('.rc-shelf');
    assert.equal(await p.locator('.rc-note').count(),0);
    assert.doesNotMatch(await p.innerText('.fx-app'),/The Rehearsal|Nathan Fielder|Welles/);
    await p.click('.rc-tags summary');
    await p.waitForSelector('.rc-tags [href="/discover/form/reenactment"]');
    await p.evaluate(()=>{
      for(const [i,id] of [30017,43976,40882,44065,567,592].entries()){
        const f=fxCat.find({tm:id}), k='log:film'+i;
        Store.set(k,'t:'+f.t+' ('+f.y+')');
        Store.set('v:'+k,'2026-12-0'+(i+1));
        Store.set('md:'+k,JSON.stringify({tm:id,t:f.t,y:f.y}));
        Store.set('r:'+k,i<4?10:3);
      }
    });
    await p.click('[data-ac-menu]'); await p.getByRole('menuitem',{name:'Diary',exact:true}).click();
    await p.waitForSelector('.fx-de img[src]',{state:'attached'});
    await p.waitForFunction(url=>Array.from(document.querySelectorAll('.fx-de img')).some(im=>im.src===url && im.naturalWidth===20),poster);
    await p.click('.fx-brand');
    await p.waitForSelector('.hm-ch');
    assert.equal(await p.locator('.hm-after,.hm-wl,.hm-shortcuts').count(),0);
    await p.click('[data-nav="discover"]');
    await p.click('[href="/discover?section=you"]');
    await p.waitForSelector('.rc-shelf');
    assert.match(await p.locator('.rc-shelf h2').first().innerText(),/Because you rated The House Is Black highly/);
    await shot('ForYou');
    assert.ok(await p.evaluate(()=>{
      const C = fxCat.get();
      const f = fxCat.find({tm:30017});
      const similar = fxCat.find({tm:43976});
      const like = Repertory.profile(C,[{tm:f.tm,r:10}]);
      const dislike = Repertory.profile(C,[{tm:f.tm,r:2}]);
      return like.classify(similar).score > dislike.classify(similar).score &&
        Repertory.profile(C,[])===null;
    }));
    await p.click('[data-ac-menu]');
    await p.click('.av-menu a[href="/plan/new"]');
    await p.click('[data-pb-personal]');
    await p.click('[data-pb-years="0"]');
    await shot('Plan');
    await p.click('[data-pb-go]');
    await p.waitForSelector('.pb-taste');
    assert.match(await p.innerText('.pb-taste'),/6 films/);
    assert.match(await p.innerText('.fp-prog'),/4 weeks/);
    await shot('Preview');
    await p.click('[data-pb-start]');
    await p.waitForFunction(()=>window.D.W.length===4);
    assert.ok(await p.evaluate(()=>window.D.F.every(f=>![30017,43976,40882,44065,567,592].includes(f[16]))));
    assert.equal(await p.evaluate(()=>fxDiary(window.D,Store.data).length),6);
    assert.deepEqual(errors,[]);
    console.log('ALL PASSED');
  }catch(e){console.log(errors.slice(-2),p.url(),(await p.innerText('body')).slice(0,420));throw e}
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
