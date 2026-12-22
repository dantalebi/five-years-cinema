"""Reproduce the review screenshots and a separate front-cover proof."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
target=Path(sys.argv[1]).resolve()
out=target.parent/'Previews'
out.mkdir(exist_ok=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    for w,h in [(1440,900),(390,844)]:
        mobile=w==390
        name='Mobile' if mobile else 'Desktop'
        pg=browser.new_page(viewport=dict(width=w,height=h),is_mobile=mobile,has_touch=mobile,device_scale_factor=2 if mobile else 1)
        pg.route('**/*',lambda r:r.fulfill(path=target) if r.request.url.startswith('http://localhost/') else r.abort())
        pg.goto('http://localhost/Shelf.html')
        pg.wait_for_selector('.opener')
        act=pg.evaluate
        def shot(s):
            pg.wait_for_timeout(330)
            pg.screenshot(path=out/(name+'-'+s+'.jpg'),quality=95)
        shot('01-Entrance')
        act('go(place(2),false);update()')
        shot('02-Browse')
        act('slots.get(2).click()')
        pg.wait_for_timeout(600)
        shot('03-Reveal')
        act('flip()')
        pg.wait_for_timeout(500)
        if not mobile:shot('04-Reverse')
        act('dismiss()')
        act("theme('light');choose('guest')")
        shot('05-Guest-Picks')
        act("document.querySelector('.opener').click()")
        pg.wait_for_timeout(600)
        shot('06-Guest-Note')
        act('dismiss()')
        act('go(place(1),false);update()')
        shot('07-Default')
        act("document.querySelector('#listToggle').click()")
        shot('08-Index')
        act("document.querySelector('#listToggle').click();go(place(0),false);update();openEditor()")
        shot('09-Curate')
        pg.close()
