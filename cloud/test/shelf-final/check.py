"""Local interaction regression, using only the supplied HTML. python check.py Shelf.html"""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
target=Path(sys.argv[1]).resolve()
url='http://localhost/Shelf.html'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    for w,h in [(1280,800),(390,844),(320,568),(768,1024),(844,390),(1600,920)]:
        touch=w<1000
        pg=browser.new_page(viewport=dict(width=w,height=h),is_mobile=touch,has_touch=touch,
                            reduced_motion='no-preference' if w in (390,1280) else 'reduce')
        errors=[]
        pg.on('pageerror',lambda e: errors.append(str(e)))
        pg.route('**/*',lambda r:r.fulfill(path=target) if r.request.url==url else r.abort())
        pg.set_default_timeout(6000)
        pg.goto(url)
        js=pg.evaluate
        def press(name):
            pg.keyboard.press(name)
        def click(s):
            b=pg.locator(s)
            b.tap() if touch else b.click()
        def wait(expr):
            for _ in range(90):
                if js(expr): return
                pg.wait_for_timeout(60)
            raise AssertionError((expr,errors,js("[active,scrollY,geometry.top,slots.size]")))
        def close():
            press('Escape')
            wait('!inspect.open && !closing')
        def check_bounds():
            assert js("document.body.scrollWidth <= innerWidth && innerWidth <= screen.width+1"),js("[innerWidth,screen.width,document.body.scrollWidth]")
        pg.wait_for_selector('.opener')
        check_bounds()
        assert js("count()===10 && !slots.size")
        click('#theme')
        assert js("root.dataset.theme==='light'")
        click('#enter')
        wait("Math.abs(scrollY-geometry.top)<2 && slots.size>=4")
        assert js("document.activeElement===slots.get(0)")
        press('ArrowDown');wait('active===1')
        press('Tab');wait('active===2')
        press('Enter');wait('inspect.open')
        assert js("selected===2 && document.querySelector('#selected').textContent==='Millennium Mambo'")
        if js('reduce.matches'):
            assert js('!document.getAnimations().some(a=>a.playState==="running")')
        click('#flip');assert js('turned && !!object.querySelector(".back")')
        press('ArrowRight');assert js('selected===3 && !turned')
        pos=js('scrollY')
        close()
        assert js('document.activeElement===slots.get(2) && scrollY')==pos
        if not touch:
            pg.mouse.wheel(0,142)
            wait('active>2')
        js('go(place(9),false);update()')
        wait('active===9')
        check_bounds()
        before=js('scrollY')
        click('.rail [data-i="9"]');wait('inspect.open && selected===9')
        click('#close');wait('!inspect.open')
        assert js('scrollY')==before
        click('#listToggle');click('.index [data-i="4"]');wait('inspect.open')
        original=js("document.querySelector('.note').innerText")
        close()
        click('#listToggle');wait('active===9')
        click('#collections');click('[data-set=guest]');wait("key==='guest'")
        assert js('scrollY===0 && count()===10')
        click('.opener');wait('inspect.open')
        assert js("document.querySelector('.note').innerText")!=original
        close()
        click('#edit')
        assert js('tm===11305 && workshop.scrollWidth<=workshop.clientWidth')
        click('#reverse');click('#restore')
        assert js("current().front==='Default'")
        click('#apply')
        click('#collections');click('[data-set=after]')
        assert js("edition(11305).front==='Default' && active===9")
        click('#edit');pg.select_option('#film','11305')
        pg.select_option('[data-setting=front]','Curated')
        pg.select_option('[data-setting=stock]','Gloss')
        click('#modes button:last-child')
        click('#earlier')
        pg.fill('#name','Midnight')
        pg.select_option('#hero','11305')
        pg.select_option('#add','592')
        pg.fill('#note','A test.')
        assert js('draft.films.length===11 && draft.films[3].tm===11305')
        click('#apply')
        assert js("count()===11 && collection.title==='Midnight' && edition(11305).stock==='Gloss' && collection.films[10].commentary==='A test.'")
        click('#edit');pg.select_option('#film','11305');pg.select_option('#level','local')
        pg.select_option('[data-setting=stock]','Cloth')
        click('#apply')
        assert js("edition(11305).stock==='Cloth' && sharedEdits.get(11305).stock==='Gloss'")
        click('#edit');click('#cancel')
        for k in ['test30','test50']:
            click('#collections');click('summary');click('[data-set='+k+']')
            js('go(place(count()-1),false);update()')
            assert js('active===count()-1 && slots.size<15')
        pg.reload();wait("active===0 && scrollY>0")
        assert js("collection.title==='After dark' && root.dataset.theme==='light' && !localEdits.size")
        click('#home');wait('scrollY===0')
        assert js("!validPoster('https://invalid/image.png') && !validPoster('/../a.jpg') && validPoster('/abc.jpg')")
        assert js("!document.querySelector('.printed') && document.querySelector('.opener strong').textContent===library[56616].title")
        assert not errors,errors
        print(w,h,'passed',flush=True)
        pg.close()
