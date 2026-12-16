// A third distinct Greenaway title arrived with a poster but no director.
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
    // Keep TMDB unavailable to exercise historical entries and cached credits.
    await ctx.route('**/api/tmdb/**', r=>r.abort());
    const add = (tm,t,y,d,day) => p.evaluate(([tm,t,y,d,day])=>{
      const key = 'log:' + day;
      Store.set(key,'t:'+t+' ('+y+')');
      Store.set('v:'+key,day);
      Store.set('md:'+key,JSON.stringify({tm,t,y,d,p:'/film.jpg'}));
      Store.set('mx:tm'+tm,JSON.stringify({c:['GB']}));
    },[tm,t,y,d,day]);
    const director = 'Peter Greenaway';
    const check = async n=>{
      const row = p.locator('.fx-top li').filter({hasText:director});
      await row.first().waitFor();
      await p.waitForFunction(n=>[...document.querySelectorAll('.fx-top li')].some(li=>li.textContent.includes('Peter Greenaway') && li.querySelector('.fx-rn').innerText===n+' films'),n,{timeout:3500});
      console.log(new URL(p.url()).pathname,n,'Greenaway films');
    };
    await add(33078,'A Zed & Two Noughts',1985,director,'2026-01-01');
    await add(27362,'Drowning by Numbers',1988,director,'2026-01-02');
    await p.goto(base+'/u/'+user+'/stats');
    await check(2);
    await add(17238,'The Belly of an Architect',1987,'','2026-01-03');
    await check(3);
    await p.goto(base+'/stats');
    await check(3);
    await add(17238,'The Belly of an Architect',1987,'','2026-02-01');
    await p.waitForFunction(()=>document.querySelector('.st-detail')?.innerText.includes('4 diary entries'));
    await check(3);
    await p.waitForFunction(()=>!CloudSync.unsent());
    await p.reload();
    await check(3);
    await p.selectOption('[data-credits]',director);
    assert.equal(await p.locator('.st-credits li').count(),3);
    assert.match(await p.innerText('.st-credits ul'),/Belly of an Architect/);
    await p.locator('.st-credits').screenshot({path:out+'/Greenaway-credits.png'});
    const recap = await p.evaluate(()=>fxWrappedStats(fxDiarySnapshot(window.D,Store.data),'2026').dirs);
    assert.deepEqual(recap[0],[director,3]);
    assert.deepEqual(await p.evaluate(()=>[
      FilmStats.directors({t:'Drowning by Numbers',y:1988}),
      FilmStats.directors({t:'Drowning by Numbers',y:1988,tm:998877665}),
      FilmStats.directors({d:'Peter Greenaway,  Peter  Greenaway , Other Director'})
    ]),[[director],[],[director,'Other Director']]);
    // The test server supplies a director for a title outside the local catalogue.
    await ctx.unroute('**/api/tmdb/**');
    await add(987654321,'A Film Outside the Catalogue',1999,'','2026-03-04');
    await p.waitForFunction(()=>JSON.parse(Store.data['md:log:2026-03-04']).d==='Agnès Varda');
    await p.locator('.fx-top li').filter({hasText:'Agnès Varda'}).first().waitFor();
    console.log('ok   crew credits recovered even when a poster already exists');
    assert.deepEqual(errors,[]);
    console.log('ALL PASSED');
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
