// Disposable SQLite, local browser only. Optional HOME_STILLS contains <tm>.png.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const signInOwner=require('./owner_login.cjs');
const base='http://localhost:'+(process.env.HOME_PORT||8790);
const out=process.env.OUT||'/tmp';
const art=process.env.HOME_STILLS;
const proof=require('./direction/programme.json');
(async()=>{
  const browser=await chromium.launch();
  const errors=[];
  let page;
  async function setup() {
    const p=await browser.newPage({serviceWorkers:'block',viewport:{width:1440,height:960},reducedMotion:'reduce'});
    p.setDefaultTimeout(15000);
    p.on('pageerror',e=>{errors.push(e.message); console.error(e);});
    await p.route('**/*',r=>{
      const url=new URL(r.request().url());
      if (url.origin===base) return r.continue();
      const m=url.pathname.match(/\/still-(39269|63663)\.jpg$/);
      return art && m ? r.fulfill({path:art+'/'+m[1]+'.png',contentType:'image/png'}) : r.abort();
    });
    return p;
  }
  async function shot(p,name,fullPage=true) {
    await p.mouse.move(1,1);
    if (fullPage && await p.locator('.hm-ch').count()) {
      await p.locator('.hm-ch').scrollIntoViewIfNeeded();
      await p.waitForFunction(()=>[...document.querySelectorAll('.hm-ch li:nth-child(-n+2) img')].every(i=>i.complete));
      await p.evaluate(()=>scrollTo(0,0));
    }
    await p.waitForTimeout(300);
    await p.screenshot({path:out+'/'+name+'.png',fullPage});
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name+' fits');
    console.log(name);
  }
  try {
    const owner=page=await setup();
    await signInOwner(owner,base);
    await owner.waitForSelector('.hm-ch');
    await owner.waitForSelector('.hm-print');
    await shot(owner,'Automatic');
    const article=await owner.evaluate(async proof=>{
      const created=await CloudSync.editorialAdmin('POST','',{type:'essay',title:'The distance between',introduction:proof.introduction,
        article:proof.article,coverFilm:63663,attribution:'TVC15 · Local preview',consent:true});
      const {id,version}=created.j.item;
      return CloudSync.editorialAdmin('POST','/'+id+'/status',{action:'publish',version});
    },proof);
    assert.ok(article.ok,JSON.stringify(article));
    await owner.goto(base+'/admin/editorial');
    await owner.click('[href="/admin/editorial/home"]');
    const add=async (key,tm,q)=>{
      await owner.fill('[data-search="'+key+'"]',q);
      await owner.click('[data-he=add][data-id="'+tm+'"]');
    };
    const action=name=>owner.click('[data-he="'+name+'"]');
    await add('film',39269,'Out of the Blue');
    await action('image');
    for (const [k,v] of Object.entries({headline:proof.title,intro:proof.subtitle,alt:proof.films[0].alt,title:'The double bill'}))
      await owner.fill('[name='+k+']',v);
    await owner.locator('[name=zoom]').press('ArrowRight');
    await owner.locator('[name=mobileZoom]').press('End');
    await owner.click('[data-he=reset-frame]');
    assert.equal(await owner.inputValue('[name=mobileZoom]'),'100');
    await owner.locator('[name=zoom]').press('ArrowRight');
    await owner.fill('[name=imageCredit]','Fixture credit');
    await owner.locator('[name=mobileX]').press('ArrowLeft');
    await owner.locator('[name=y]').press('ArrowLeft');
    for (const [i,f] of proof.films.entries()) {
      await add('films',f.tm,i?'Maine':'Out of the Blue');
      await owner.fill('[data-note="'+i+'"]',f.commentary);
    }
    await owner.selectOption('[data-publication]',String(article.j.item.id));
    await owner.selectOption('[name=channel]',{index:1});
    await action('save');
    await owner.waitForSelector('.he-status:text("Draft saved.")');
    const saved=await (await owner.request.get(base+'/api/admin/editorial/home')).json();
    assert.equal(saved.draft.zoom,101); assert.equal(saved.draft.mobileZoom,100); assert.equal(saved.draft.imageCredit,'Fixture credit');
    assert.equal(saved.draft.mobileX,49);
    assert.equal(saved.draft.y,41);
    const wrong=await owner.request.post(base+'/api/admin/editorial/home',{data:{version:saved.version,action:'save',draft:{...saved.draft,image:'/wrong-film.jpg'}}});
    assert.equal(wrong.status(),400);
    await owner.evaluate(()=>scrollTo(0,0));
    await shot(owner,'Curation');
    await action('preview');
    await owner.waitForSelector('.hm-lineup');
    assert.equal(await owner.textContent('.hm-display'),proof.title);
    const member=page=await setup();
    await member.goto(base);
    await member.click('[data-amode=up]');
    await shot(member,'Registration');
    await member.fill('[name=u]','reader');
    await member.fill('[name=p]','cinema programme');
    await member.click('[data-auth] [type=submit]');
    await member.check('[data-kok]');
    assert.equal((await member.request.get(base+'/api/admin/editorial/home')).status(),404);
    assert.equal((await (await member.request.get(base+'/api/editorial/home')).json()).programme,null);
    await action('preview');
    await action('publish');
    await action('confirm');
    await owner.waitForSelector('.he-status:text("Home published.")');
    await member.click('[data-knext]');
    await member.waitForSelector('[data-home-welcome] .hm-display');
    assert.equal(await member.textContent('.hm-display'),proof.title);
    await shot(member,'First-visit');
    let releaseNews;
    if (art) {
      const gate = new Promise(resolve => { releaseNews = resolve; });
      await member.route('**/api/news', async route => { await gate; await route.continue(); });
    }
    await member.click('[data-ostart=list]');
    await member.waitForSelector('.hm-ch .dx-row');
    if (art) {
      await member.waitForSelector('.hm-lead .hm-image');
      assert.equal(await member.textContent('.hm-lead figcaption span'),'Out of the Blue (Dennis Hopper, 1981)');
      assert.equal(await member.textContent('.hm-lead .hm-source'),'Image via TMDB · Fixture credit');
      assert.equal(await member.locator('.hm-page [href="/admin/editorial/home"]').count(),0);
      await member.locator('.hm-reading').scrollIntoViewIfNeeded();
      await member.waitForFunction(()=>[...document.querySelectorAll('.hm-image')].filter(i=>i.naturalWidth).length===2);
      await member.evaluate(()=>scrollTo(0,0));
      await member.focus('.hm-lead [data-enlarge]');
      await member.keyboard.press('Enter');
      await member.waitForSelector('dialog[open]');
      await member.keyboard.press('ArrowRight');
      assert.match(await member.innerText('dialog p'),/Maine-Ocean/);
      await member.keyboard.press('ArrowLeft');
      assert.match(await member.innerText('dialog p'),/Out of the Blue/);
      await member.keyboard.press('Escape');
      await member.waitForSelector('dialog',{state:'detached'});
      assert.ok(await member.evaluate(()=>document.activeElement.hasAttribute('data-enlarge')));
      releaseNews();
      await member.waitForSelector('.nw-card');
      assert.ok(await member.evaluate(()=>document.activeElement.matches('.hm-lead [data-enlarge]')),
        'The original still retains focus after the news update');
      await member.evaluate(()=>{document.activeElement.blur();scrollTo(0,0)});
    } else await member.waitForSelector('.hm-print');
    assert.equal(await member.locator('.hm-lineup li').count(),2);
    assert.equal(await member.locator('.hm-display a').evaluate(a=>getComputedStyle(a).transitionDuration),'0s');
    assert.equal(await member.locator('.hm-page h1').count(),1);
    assert.equal(await member.locator('.hm-ch a[href="/film/out-of-the-blue"],.hm-ch a[href="/film/maine-ocean-express"]').count(),0);
    for(const [width,height,name] of [[1440,960,'Desktop'],[768,1024,'Tablet'],[390,844,'Mobile'],[320,660,'Small']]){
      await member.setViewportSize({width,height});
      await member.waitForFunction(w=>!!document.querySelector('.hm-side')===(w>=900),width);
      if (art) assert.equal(await member.locator('.hm-lead .hm-image').evaluate(img=>new DOMMatrix(getComputedStyle(img).transform).a),width<=600?1:1.01);
      await shot(member,name);
      if (width===390) await shot(member,'Mobile-opening',false);
    }
    await member.setViewportSize({width:390,height:844});
    await member.emulateMedia({colorScheme:'dark'});
    await member.waitForSelector('html[data-palette=dark]');
    await shot(member,'Dark',false);
    await member.emulateMedia({colorScheme:'light'});
    await member.click('.hm-reading h2 a');
    await member.waitForSelector('.ed-article');
    await member.click('[data-nav=week]');
    await member.waitForSelector('.hm-lead');
    await member.click('.hm-lead .hm-frame');
    await member.waitForSelector('[data-screen=film]');
    await member.goto(base+'/admin/editorial/home');
    await member.waitForSelector('text=Home curation is unavailable');
    assert.equal(await member.locator('[data-home-form]').count(),0);
    page=owner;
    // Replace the feature and preview a long headline with literal markup.
    await add('film',63663,'Maine');
    await action('image');
    const longTitle='A train ticket, two inspectors and a long conversation on the way to the coast <b>test</b>';
    await owner.fill('[name=headline]',longTitle);
    await owner.uncheck('[data-section=films]');
    await owner.click('[data-key=order][data-index="2"][data-he=up]');
    await action('save');
    await owner.waitForSelector('.he-status:text("Draft saved.")');
    const read=async()=> (await (await member.request.get(base+'/api/editorial/home')).json()).programme;
    assert.equal((await read()).film,39269);
    await action('preview');
    await owner.setViewportSize({width:320,height:680});
    await owner.waitForSelector('.hm-display.long');
    assert.equal(await owner.textContent('.hm-display'),longTitle);
    assert.equal(await owner.locator('.hm-display b,.hm-lineup').count(),0);
    assert.ok(await owner.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await action('preview'); await action('publish'); await action('confirm');
    await owner.waitForSelector('.he-status:text("Home published.")');
    const replacement=await read();
    assert.equal(replacement.film,63663);
    assert.deepEqual(replacement.order,['channel','editorial']);
    assert.deepEqual(replacement.films,[]);
    await action('unpublish'); await action('confirm');
    await owner.waitForSelector('.he-status:text("Home unpublished.")');
    assert.equal((await (await member.request.get(base+'/api/editorial/home')).json()).programme,null);
    await member.goto(base);
    await member.waitForSelector('.hm-ch');
    assert.equal(await member.textContent('.hm-lead .hm-kicker'),'From the catalogue');
    await member.route('**/catalog/catalog.json',r=>r.abort());
    await member.reload();
    await member.waitForSelector('[data-home-retry]');
    await member.unroute('**/catalog/catalog.json');
    await member.click('[data-home-retry]');
    await member.waitForSelector('.hm-display');
    assert.deepEqual(errors,[]);
    console.log('ALL PASSED');
  } catch(e) {
    console.error((await page?.locator('body').innerText())?.slice(-650));
    await page?.screenshot({path:out+'/issue.png'});
    throw e;
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
