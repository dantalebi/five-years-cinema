// Verify a real service-worker-controlled reload, including the private stats page.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
(async () => {
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext();
    await ctx.route(/fonts\.g|image\.tmdb\.org/, r => r.abort());
    const p = await ctx.newPage();
    const errors = [];
    p.on('pageerror', err => errors.push(err.message));
    p.setDefaultTimeout(15000);
    await p.goto('http://localhost:8790/');
    await p.waitForFunction(() => navigator.serviceWorker.controller && document.querySelector('form[data-auth]'));
    await p.click('[data-amode="up"]');
    await p.fill('input[name=u]','offline_test');
    await p.fill('input[name=p]','offline fixture only');
    await p.click('form[data-auth] [type=submit]');
    await p.check('[data-kok]');
    await p.click('[data-knext]');
    await p.click('[data-ostart="list"]');
    await p.waitForSelector('.fx-tabbar');
    await p.waitForFunction(() => CloudSync.status().at && CloudSync.status().state === 'ok');
    await ctx.setOffline(true);
    await p.evaluate(() => {
      Store.set('log:offline', 't:Tokyo Story (1953)');
      Store.set('v:log:offline','2025-06-04');
      Store.set('r:log:offline',9);
    });
    await p.goto('http://localhost:8790/stats');
    await p.waitForSelector('.fx-big');
    assert.match(await p.innerText('.st-detail'), /4.5 ★ average/);
    assert.ok(await p.evaluate(() => CloudSync.unsent() > 0));
    console.log('ok   offline navigation, stats and unsent changes survive reload');
    await ctx.setOffline(false);
    await p.waitForFunction(() => !CloudSync.unsent() && CloudSync.status().state === 'ok');
    const rating = await p.evaluate(async () => {
      const res = await fetch('/api/sync',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({since:0,changes:[]})});
      return (await res.json()).changes.find(([key]) => key === 'r:log:offline')?.[1];
    });
    assert.equal(rating,9);
    assert.deepEqual(errors,[]);
    console.log('ok   rating reached local database on reconnect');
    console.log('ALL PASSED');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode=1; });
