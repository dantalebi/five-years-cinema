// Run with SIGNUP_POLICY=invite and SIGNUP_CODE=club-test on the local server.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch();
 try {
  const p=await browser.newPage({serviceWorkers:'block'});
  p.setDefaultTimeout(10000);
  await p.route(/fonts\.g|image\.tmdb\.org/,r=>r.abort());
  await p.goto('http://localhost:8790');
  await p.click('.welcome-actions [data-amode=up]');
  await p.waitForSelector('[name=c]');
  assert.equal(await p.locator('[name=e]').count(),0);
  await p.fill('[name=u]','clubguest');
  await p.fill('[name=p]','cinema diaries');
  await p.fill('[name=c]','wrong');
  await p.click('form[data-auth] [type=submit]');
  await p.waitForSelector('.fx-ferr');
  await p.fill('[name=c]','club-test');
  await p.click('form[data-auth] [type=submit]');
  await p.check('[data-kok]');
  await p.click('[data-knext]');
  await p.waitForSelector('[data-ostart]');
  console.log('ALL PASSED');
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
