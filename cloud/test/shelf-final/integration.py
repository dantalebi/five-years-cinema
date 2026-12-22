"""Authenticated local route test. All media responses are plain colour test swatches."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
base='http://localhost:8798'
out=Path(sys.argv[1])
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=b.new_page(viewport=dict(width=1280,height=800),service_workers='block',reduced_motion='reduce')
    p.set_default_timeout(9000)
    errors=[];paths=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('request',lambda r:paths.append(r.url))
    p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) else r.fulfill(body='<svg xmlns="http://www.w3.org/2000/svg" width="100" height="150"><rect width="100" height="150" fill="#534"/></svg>',content_type='image/svg+xml',headers={'Access-Control-Allow-Origin':'*'}))
    p.goto(base)
    p.fill('input[name=u]','boss');p.fill('input[name=p]','pass for boss');p.click('form[data-auth] button[type=submit]')
    p.wait_for_selector('.fx-tabbar,[data-ostart=list]')
    if p.locator('[data-ostart=list]').count():p.click('[data-ostart=list]')
    p.wait_for_selector('.hm-shelf')
    assert not any('/shelf.js' in path for path in paths)
    p.click('.hm-shelf');p.wait_for_timeout(1200)
    print(p.url,errors,p.locator('body').inner_text()[:100],flush=True)
    p.screenshot(path=out/'local.jpg')
    p.wait_for_selector('.opener .printed')
    p.click('#enter');p.wait_for_selector('.rail .focused')
    p.keyboard.press('ArrowDown');p.keyboard.press('Enter')
    p.wait_for_selector('#details')
    assert p.locator('#selected').inner_text()=='After Hours'
    p.click('#save');assert p.locator('#save').get_attribute('aria-pressed')=='true'
    p.click('#details');p.wait_for_url('**/film/after-hours')
    p.wait_for_selector('[data-fp-wl]')
    p.go_back();p.wait_for_selector('.rail .focused[data-i="1"]')
    p.click('.rail .focused');assert p.locator('#save').get_attribute('aria-pressed')=='true'
    p.click('#save');p.click('#close')
    p.click('#edit');p.wait_for_selector('#posters button:nth-child(3)')
    p.click('#posters button:nth-child(2)');p.select_option('#rear','/b.jpg')
    # Set the poster crop through the actual owner controls and check it after reload.
    p.locator('#fields summary').filter(has_text='Frame the cover').click()
    for setting,value in [('zoom',120),('x',31),('y',72)]:
        p.locator(f'[data-setting="{setting}"]').evaluate(
            "(control,v)=>{control.value=v;control.dispatchEvent(new Event('input',{bubbles:true}))}",value)
    p.click('#publication summary')
    p.click('#publish');assert 'verify permission' in p.inner_text('#publicationResult')
    p.fill('#credit','Disposable test only');p.check('#cleared')
    p.on('dialog',lambda dialog:dialog.accept())
    p.click('#publish');p.wait_for_selector('#publicationResult:text("Jacket published")')
    p.click('#apply');p.click('.rail .focused')
    assert p.locator('#object .face img').get_attribute('src').endswith('/a.jpg')
    p.click('#flip')
    assert p.locator('#object .back img').get_attribute('src').endswith('/b.jpg')
    p.keyboard.press('Escape');p.click('#collections')
    p.wait_for_selector('.hm-shelf')
    p.goto(base+'/discover')
    p.wait_for_selector('a[href="/discover/shelf"]')
    p.click('a[href="/discover/shelf"]')
    p.wait_for_selector('.opener',state='attached')
    p.reload();p.wait_for_selector('.rail .focused');p.click('.rail [data-i="1"]')
    assert p.locator('#object .face img').get_attribute('src').endswith('/a.jpg')
    framing=p.locator('#object .face img').evaluate('img=>[img.style.objectPosition,img.style.transform]')
    assert framing==['31% 72%','scale(1.2)'],framing
    p.click('#close');p.click('#edit');p.select_option('#film','10843')
    p.click('#publication summary');p.click('#unpublish')
    p.wait_for_selector('#publicationResult:text("Override removed")')
    p.click('#cancel')
    # Exercise public Guest Picks via a read-only article response. No guest submissions.
    slug='123-sample'
    p.route(base+'/api/editorial/'+slug,lambda r:r.fulfill(json={'item':{
        'slug':slug,'type':'guest-picks','title':'Example selection','attribution':'Sample guest',
        'coverFilm':10843,'introduction':'Sample only','films':[{'tm':i,'commentary':'Separate note '+str(i)} for i in
        [10843,56616,11553,5511,11305,1092,45706,11220,339,76]]}}))
    p.goto(base+'/editorial/'+slug)
    p.wait_for_selector('.ed-selection')
    assert p.locator('.ed-films li').count()==10
    p.click('a[href*="shelf?selection"]')
    p.wait_for_selector('.opener');p.click('.opener')
    assert 'Separate note 10843' in p.inner_text('.note')
    p.keyboard.press('Escape');p.click('#collections')
    p.wait_for_selector('.ed-selection')
    # Discover must subscribe to a catalogue fetch already begun by Home.
    import time
    p.route('**/catalog/catalog.json',lambda r:(time.sleep(.4),r.continue_()))
    p.goto(base)
    p.wait_for_selector('.fx-tabbar')
    p.evaluate("fxNav.open('/discover')")
    p.wait_for_selector('[data-focus-slot]')
    assert not errors,errors
    print('Route, shared Watchlist, exit, history, picker and Discover passed')
