// Regression: keep the profile OPEN while another device syncs and local edits arrive.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const base = 'http://localhost:' + (process.env.STATS_PORT || 8790);
const out = process.env.OUT || '/tmp';
(async () => {
  const browser = await chromium.launch();
  try {
    const user = 'stats' + Date.now();
    const ctx = await browser.newContext({viewport:{width:390,height:844}, serviceWorkers:'block'});
    await ctx.route(/image\.tmdb\.org|fonts\.g/, r => r.abort());
    const p = await ctx.newPage(), errors = [];
    p.on('pageerror', e => errors.push(e.message));
    p.setDefaultTimeout(8000);
    await p.goto(base);
    await p.click('[data-amode="up"]');
    await p.fill('input[name=u]', user);
    await p.fill('input[name=n]', 'Rory');
    await p.fill('input[name=p]', 'test account for stats');
    await p.click('form[data-auth] button[type=submit]');
    await p.check('[data-kok]'); await p.click('[data-knext]');
    await p.click('[data-ostart="list"]');
    await p.waitForSelector('.fx-tabbar');
    const log = (id, name, day, stars) => p.evaluate(([k,t,w,r]) => {
      Store.set(k, 't:' + t + ' (1995)');
      Store.set('v:' + k, w);
      Store.set('r:' + k,r);
      Store.set('md:' + k, JSON.stringify({t,y:1995,m:120,d:'Jane Doe'}));
    }, ['log:' + id,name,day,stars]);
    const count = async n => {
      await p.waitForFunction(n => document.querySelector('.fx-big b')?.textContent === String(n), n, {timeout:3500});
      console.log('ok   ' + new URL(p.url()).pathname + ' shows ' + n + ' films');
    };
    await log('a','Heat','2025-01-01',8);
    await p.evaluate(() => CloudSync.run());
    await p.goto(base + '/u/' + user + '/stats');
    await count(1);
    await p.evaluate(() => {
      const ms = Date.now();
      Store.mergeIn({'log:b':['t:Safe (1995)',ms], 'v:log:b':['2025-01-02',ms], 'r:log:b':[6,ms]});
    });
    await count(2);
    await log('c','Smoke','2025-12-18',9);
    await count(3);
    assert.deepEqual(await p.evaluate(() => {
      Store.set('cfg:pubdiary','0');
      const exported = JSON.parse(fxShare(window.D, Store.data));
      return [exported.diary.length, 'seen' in exported];
    }), [0,false]);
    console.log('ok   private diary excluded from published profile');
    await p.goto(base + '/stats');
    await count(3);
    await p.screenshot({path:out+'/stats.png'});
    await p.selectOption('[data-st-month]','2025-01');
    assert.equal(await p.locator('.st-month a').count(),2);
    assert.match(await p.innerText('.st-month'), /Heat/);
    await p.selectOption('[data-st-month]','');
    assert.equal(await p.locator('.fx-calg .l1').count(),3);
    console.log('ok   single-year historical calendar and film list');
    await p.click('[data-wrapped="2025"]');
    await p.waitForSelector('.fw-wrap[open]');
    assert.equal(await p.locator('.fw-big b').first().textContent(),'3');
    await p.screenshot({path:out+'/on-air.png'});
    await p.click('[data-fwimg]');
    const img = p.locator('[data-fwprev] img');
    await img.waitFor({timeout:15000});
    assert.deepEqual(await img.evaluate(async el => {await el.decode(); return [el.naturalWidth,el.naturalHeight];}), [1080,1920]);
    await img.screenshot({path:out+'/story.png'});
    await p.goBack();
    await p.waitForSelector('.fw-wrap',{state:'detached'});
    console.log('ok   recap, PNG, Back');
    await ctx.setOffline(true);
    await log('d','Heat','2025-12-31',10);
    await p.waitForFunction(() => document.querySelector('.st-detail')?.innerText.includes('4 diary entries'));
    await count(3);
    assert.match(await p.innerText('.st-detail'),/4.2 ★ average/);
    await p.evaluate(() => Store.set('r:log:d', 4));
    await p.waitForFunction(() => document.querySelector('.st-detail')?.innerText.includes('3.2 ★ average'));
    await p.evaluate(() => Store.set('v:log:d','2024-12-31'));
    await p.click('[data-year="2024"]');
    await count(1);
    await p.evaluate(() => Store.set('log:d',null));
    await count(3);
    await p.evaluate(() => {
      Store.set('r:log:a',10);
      window.dispatchEvent(new PageTransitionEvent('pagehide'));
    });
    assert.ok(await p.evaluate(() => JSON.parse(localStorage.getItem('fd-dirty')).includes('r:log:a')));
    console.log('ok   offline edit, rewatch, change year, removal and pagehide queue');
    await ctx.setOffline(false);
    await p.evaluate(() => CloudSync.run());
    await p.waitForFunction(() => !CloudSync.unsent());
    await p.reload(); await count(3);
    assert.match(await p.innerText('.st-detail'),/4.2 ★ average/);
    assert.deepEqual(errors,[]);
    console.log('ALL PASSED');
  } finally { await browser.close(); }
})().catch(e => {console.error(e); process.exitCode=1;});
