// node review.cjs <art directory> <output directory>
// Use the unmodified Pages build with an in-browser editorial response, never a remote site.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const compose = require('./compose');
const controls = require('./controls');
const programme = require('./programme.json');
const pub = path.resolve(__dirname, '../../public');
const art = path.resolve(process.argv[2]);
const out = path.resolve(process.argv[3]);
fs.mkdirSync(out, {recursive:true});
const origin = 'http://localhost:8794';
const slug = '1-fellow-travellers';
const css = fs.readFileSync(path.join(__dirname, 'programme.css'), 'utf8');
const read = file => 'data:image/png;base64,' + fs.readFileSync(path.join(art, file)).toString('base64');
const stills = programme.films.map(f => '/proof/' + f.tm + '.png');
const posters = programme.films.map(f => fs.existsSync(path.join(art, f.tm + '-poster.png')) ? read(f.tm + '-poster.png') : null);
const file = path.join(out, 'Fellow-travellers.html');
const errors = [];

async function render(browser) {
  const page = await browser.newPage({serviceWorkers:'block', viewport:{width:1440,height:960}});
  page.on('pageerror', e => errors.push(e.message));
  // Fulfil every request in memory. Disable the preconnect and remote stylesheet in the proof.
  await page.route('**/*', route => {
    const {origin:host, pathname} = new URL(route.request().url());
    if (host !== origin) return route.abort();
    if (stills.includes(pathname)) return route.fulfill({path:path.join(art,path.basename(pathname))});
    if (pathname === '/editorial/' + slug) {
      const body = fs.readFileSync(path.join(pub,'index.html'),'utf8').replace(/^<link .*https:\/\/fonts\..*$/gm,'');
      return route.fulfill({contentType:'text/html; charset=utf-8', body});
    }
    if (pathname === '/api/editorial/' + slug) {
      return route.fulfill({json:{item:{...programme, type:'programme', slug}}});
    }
    const asset = path.resolve(pub,'.'+pathname);
    if (!asset.startsWith(pub + path.sep) || !fs.existsSync(asset)) return route.abort();
    return route.fulfill({path:asset});
  });
  await page.goto(origin + '/editorial/' + slug);
  await page.waitForFunction(() => fxCat.status()==='ready' && document.querySelectorAll('.ed-films img').length===2);
  await page.addStyleTag({content:css});
  await page.evaluate(compose, {programme,stills,posters});
  await page.evaluate(controls);
  const links = await page.locator('.ed-films a').evaluateAll(nodes => nodes.map(n => n.getAttribute('href')));
  assert.deepEqual(links, ['/film/out-of-the-blue','/film/maine-ocean-express']);
  await page.locator('.ed-films a').first().waitFor();
  console.log('Generated app links',links);
  // A portable proof contains only the programme, inline artwork and local controls.
  // Replace the app links with jumps to each still when there is no server.
  const body = await page.locator('#root').evaluate(root => {
    const copy = root.cloneNode(true);
    copy.querySelectorAll('.ed-films a').forEach((a,i) => {
      a.href = '#' + copy.querySelectorAll('.plate')[i].id;
      a.setAttribute('aria-label', a.textContent + ' — view still');
    });
    return copy.outerHTML;
  });
  const doc = `<!doctype html>
<html lang="en" class="proof" data-palette="light"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>Fellow travellers — TVC15 · Local design proof</title>
<style>body{margin:0} :root[data-palette=dark]{color-scheme:dark} ${css}</style>
</head><body>${body}<script>(${controls.toString()})()</script></body></html>`;
  fs.writeFileSync(file,stills.reduce((html,src) => html.replace(src, read(path.basename(src))),doc));
  await page.locator('.plate img').last().scrollIntoViewIfNeeded();
  await page.locator('.plate img').evaluateAll(imgs=>Promise.all(imgs.map(img=>img.decode())));
  await page.screenshot({path:path.join(out,'Application.png'),fullPage:true});
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(()=>window.scrollTo(0,0));
  await page.screenshot({path:path.join(out,'Application-mobile.png'),fullPage:true});
  await page.locator('.expand').first().click();
  await page.waitForSelector('dialog[open]');
  await page.locator('dialog .strip button').last().click();
  assert.match(await page.locator('dialog .strip').textContent(),/Maine-Ocean/);
  await page.locator('dialog form button').click();
  await page.waitForSelector('dialog',{state:'hidden'});
  await page.close();
}

async function verify(browser) {
  const page = await browser.newPage({serviceWorkers:'block',reducedMotion:'reduce'});
  page.setDefaultTimeout(10000);
  page.on('pageerror',e=>errors.push(e.message));
  const proofURL = origin + '/proof';
  await page.route('**/*', route => {
    if (route.request().url() === proofURL) return route.fulfill({path:file, contentType:'text/html; charset=utf-8'});
    errors.push(route.request().url());
    return route.abort();
  });
  await page.goto(proofURL);
  const contrast = await page.evaluate(() => {
    const luminance = hex => hex.trim().slice(1).match(/../g).reduce((sum, channel, i) => {
      const c = parseInt(channel, 16) / 255;
      return sum + [0.2126,0.7152,0.0722][i] * (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    }, 0);
    return ['dark','light'].map(palette => {
      document.documentElement.dataset.palette = palette;
      const value = token => luminance(getComputedStyle(document.documentElement).getPropertyValue('--' + token)) + 0.05;
      return ['ink','muted','osd'].map(token => Math.max(value(token) / value('bg'), value('bg') / value(token)));
    });
  });
  assert(Math.min(...contrast.flat()) >= 4.5);
  console.log('Dark / light contrast', contrast);
  await page.locator('.plate img').evaluateAll(imgs=>Promise.all(imgs.map(img=>{img.loading='eager';return img.decode()})));
  const dimensions = await page.locator('.plate img').evaluateAll(imgs => imgs.map(i=>[i.naturalWidth,i.naturalHeight]));
  assert.deepEqual(dimensions, programme.films.map(f=>[f.width,f.height]));
  for (const width of [1440,1280,1024,951,768,600,430,390,360,320]) {
    await page.setViewportSize({width,height:width>950?960:844});
    const result = await page.evaluate(() => {
      const box = s => document.querySelector(s).getBoundingClientRect();
      return {overflow:document.documentElement.scrollWidth-innerWidth, title:Math.round(box('h1').height),
        photoTop:Math.round(box('.plate').top), overlaps:box('h1').bottom>box('.ed-subtitle').top && box('h1').right>box('.ed-subtitle').left+1,
        target:Math.min(...[...document.querySelectorAll('nav a,.expand,.lamp')].map(n=>n.getBoundingClientRect().height))};
    });
    console.log(width,result);
    assert.equal(result.overflow,0);
    assert(!result.overlaps);
    assert(result.target>=44);
    if ([1440,390,320,951].includes(width)) {
      const name = width===1440?'Desktop':width===390?'Mobile':width;
      await page.screenshot({path:path.join(out,name+'.png'),fullPage:true});
    }
  }
  await page.setViewportSize({width:390,height:844});
  const press = key=>page.keyboard.press(key);
  for(const selector of ['.fx-brand','[href="#films"]','[href="#note"]','.lamp','.expand']) {
    await press('Tab');
    assert(await page.evaluate(s=>document.activeElement.matches(s),selector),selector);
    if(selector==='.lamp') {
      await press('Enter');
      assert.equal(await page.locator('html').getAttribute('data-palette'),'dark');
      await page.screenshot({path:path.join(out,'Night.png'),fullPage:true});
    }
  }
  assert.equal(await page.locator('.lamp').evaluate(n=>getComputedStyle(n).transitionDuration),'0s');
  await press('Enter');
  await page.waitForSelector('dialog[open]');
  await press('ArrowRight');
  assert.match(await page.locator('dialog .strip').textContent(),/Maine-Ocean/);
  await page.locator('dialog img').evaluate(img=>img.decode());
  await page.screenshot({path:path.join(out,'Viewer.png')});
  await press('Escape');
  assert(await page.locator('.expand').first().evaluate(n=>n===document.activeElement));
  await page.locator('nav a').last().click();
  assert(page.url().endsWith('#note'));
  await page.locator('footer a').click();
  assert(page.url().endsWith('#programme'));
  await page.locator('.ed-films a').last().click();
  assert(page.url().endsWith('#frame-63663'));
  assert.deepEqual(errors,[]);
  console.log('PASS',dimensions,fs.statSync(file).size,'bytes, local proof');
}
(async()=>{
  const browser=await chromium.launch({args:['--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND']});
  try { await render(browser); await verify(browser) } finally { await browser.close() }
})().catch(err=>{console.error(err);process.exitCode=1});
