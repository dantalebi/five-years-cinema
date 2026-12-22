// Disposable local D1 only. Intercept every external request, including posters.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base='http://localhost:'+(process.env.PERSONAL_PORT||8790);
const who='cine'+Date.now(), password='test film club';
(async()=>{
  const browser=await chromium.launch();
  const errors=[];
  async function member(name,signup=true) {
    const p=await browser.newPage({serviceWorkers:'block',viewport:{width:320,height:680},hasTouch:true,timezoneId:'America/New_York'});
    await p.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
    p.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
    p.setDefaultTimeout(12000);
    await p.goto(base);
    if (signup) await p.click('[data-amode=up]');
    await p.fill('[name=u]',name);
    await p.fill('[name=p]',password);
    await p.click('form[data-auth] [type=submit]');
    if (signup) {
      await p.check('[data-kok]');
      assert.equal(await p.locator('[data-first-take]').count(),0);
      await p.click('[data-knext]');
      await p.waitForSelector('[data-first-take]');
    }
    return p;
  }
  const daily=p=>p.locator('[data-daily]').getAttribute('data-daily');
  const keys=p=>p.evaluate(()=>Object.fromEntries(Object.entries(Store.data).filter(([k])=>k.startsWith('cfg:first:'))));
  async function sync(p) {
    await p.evaluate(()=>CloudSync.run(true));
    await p.waitForFunction(()=>CloudSync.status().state==='ok' && !CloudSync.unsent());
  }
  try {
    const p=await member(who);
    await p.click('[data-first-take]');
    const dialog=p.getByRole('dialog',{name:'First Take'});
    await dialog.locator('h3').waitFor();
    assert.ok(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth));
    const film=await dialog.locator('h3').innerText();
    await dialog.locator('[data-v=dislike]').click();
    await p.keyboard.press('Escape');
    await dialog.waitFor({state:'detached'});
    assert.deepEqual(await keys(p),{});
    await p.click('[data-first-take]');
    assert.equal(await dialog.locator('h3').innerText(),film);
    const like=dialog.locator('[data-v=like]');
    await like.focus();
    await p.keyboard.press('Enter');
    const card=await dialog.locator('.take-film').boundingBox();
    const cdp=await p.context().newCDPSession(p);
    for (const [type,x] of [['touchStart',0.9],['touchMove',0.25],['touchEnd',0]]) {
      await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x:card.x+card.width*x,y:card.y+50}]:[]});
    }
    await dialog.getByText('3 of 8').waitFor();
    await dialog.locator('[data-v=interested]').click();
    await dialog.locator('[data-v=unseen]').click();
    await dialog.locator('[data-action=save]').click();
    const first=await daily(p);
    assert.ok(+first>0);
    assert.deepEqual(Object.values(await keys(p)).sort(),['dislike','interested','like','unseen']);
    assert.equal(await p.evaluate(()=>Repertory.history().length),0);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    assert.equal(await p.locator('.rc-tonight').count(),0);
    await p.reload();
    assert.equal(await daily(p),first);
    await p.click('[data-daily] a');
    await p.waitForSelector('.rc-tonight');
    assert.ok((await p.innerText('.rc-tonight p')).length>10);
    await p.click('.rc-tonight [data-rec=hide]');
    await p.click('[data-nav=week]');
    const second=await daily(p);
    assert.notEqual(second,first);
    const seen=new Set([first,second]);
    for (let i=0;i<3;i++) {
      await p.click('[data-another]');
      const next=await daily(p);
      assert.ok(!seen.has(next));
      seen.add(next);
    }
    assert.equal(await p.locator('[data-another]').count(),0);
    const last=await daily(p);
    await sync(p);
    const other=await member(who,false);
    assert.equal(await daily(other),last);
    assert.deepEqual(await keys(other),await keys(p));
    assert.equal(await other.locator('[data-another]').count(),0);
    await other.close();
    const stranger=await member(who+'b');
    await stranger.click('[data-skip-take]');
    assert.ok(+(await daily(stranger))>0);
    assert.deepEqual(await keys(stranger),{});
    await stranger.click('[data-daily] a');
    assert.doesNotMatch(await stranger.innerText('.rc-tonight p'),/You liked|you rated|watchlist|interested/i);
    // A native picker can remain open through multiple background redraws.
    await stranger.goto(base+'/settings/letterboxd');
    await stranger.waitForSelector('[data-lbimport]',{state:'attached'});
    const [chooser]=await Promise.all([stranger.waitForEvent('filechooser'),stranger.click('label:has([data-lbimport])')]);
    await sync(stranger);
    assert.ok(await chooser.element().evaluate(input=>input.isConnected));
    await chooser.setFiles({name:'watchlist.csv',mimeType:'text/csv',buffer:Buffer.from('Name,Year\nThe Matrix,1999\n')});
    await stranger.waitForFunction(()=>Object.keys(Store.data).some(k=>k.startsWith('wl:') && JSON.parse(Store.data[k]).t==='The Matrix'));
    const profile=await stranger.evaluate(async u=>(await (await fetch('/api/u/'+u)).json()).data,who);
    assert.ok(profile && !profile.diary.length);
    assert.doesNotMatch(JSON.stringify(profile),/cfg:first|cfg:tonight|cfg:rec|interested/);
    await stranger.goto(base+'/u/'+who);
    await stranger.waitForSelector('.pf-host');
    assert.equal(await stranger.locator('[data-first-take]').count(),0);
    // Existing library items must survive both an edit and a full reset.
    await p.evaluate(()=>{
      Store.set('log:earlier','t:Tokyo Story (1953)');
      Store.set('v:log:earlier','2025-01-21');
      Store.set('r:log:earlier',9);
      Store.set('wl:tm603',JSON.stringify({tm:603,t:'The Matrix',y:1999}));
    });
    await p.goto(base+'/u/'+who);
    await p.click('[data-first-take]');
    assert.equal(await like.getAttribute('aria-pressed'),'true');
    await dialog.locator('[data-v=unseen]').click();
    await dialog.locator('[data-action=save]').click();
    assert.ok(!Object.values(await keys(p)).includes('like'));
    await p.click('[data-first-take]');
    p.once('dialog',d=>d.accept());
    await dialog.locator('[data-action=reset]').click();
    await dialog.waitFor({state:'detached'});
    assert.deepEqual(await keys(p),{});
    await p.click('[data-nav=week]');
    assert.notEqual(await daily(p),last);
    assert.equal(await p.locator('[data-another]').count(),0);
    assert.equal(await p.evaluate(tm=>Store.data['cfg:rec:'+tm],first),'hide');
    assert.deepEqual(await p.evaluate(()=>[Store.data['r:log:earlier'],Store.data['v:log:earlier'],JSON.parse(Store.data['wl:tm603']).tm]),[9,'2025-01-21',603]);
    // A sleeping tab regains focus on either side of New York midnight.
    for (const [instant,date] of [['2030-07-12T03:59:59Z','2030-07-11'],['2030-07-12T04:00:00Z','2030-07-12']]) {
      await p.clock.setFixedTime(new Date(instant));
      await p.evaluate(()=>window.dispatchEvent(new Event('focus')));
      await p.waitForFunction(d=>Store.data['cfg:tonight'].date===d,date);
      assert.equal(await p.locator('[data-another]').count(),1);
      assert.deepEqual(await p.evaluate(()=>Store.data['cfg:tonight'].omit),[]);
    }
    assert.deepEqual(errors,[]);
    console.log('PASS onboarding, touch, keyboard, detail, replacements, account sync, privacy, Profile edits and reset');
  } finally { await browser.close(); }
})().catch(e=>{ console.error(e); process.exitCode=1; });
