"""Full-set accuracy in both directions. No calls to the external network."""
import json,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
target=Path(sys.argv[1]).resolve()
url='http://localhost/Shelf.html'
results=[]
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium')
    for w,h in [(1280,800),(390,844)]:
        pg=b.new_page(viewport=dict(width=w,height=h),is_mobile=w==390,has_touch=w==390,reduced_motion='reduce')
        pg.set_default_timeout(5000)
        pg.route('**/*',lambda r:r.fulfill(path=target) if r.request.url==url else r.abort())
        errors=[]
        pg.on('pageerror',lambda e:errors.append(str(e)))
        pg.goto(url)
        pg.wait_for_selector('.opener')
        js=pg.evaluate
        for key in ['after','test30','test50']:
            js("k=>{choose(k);go(geometry.top,false);update();slots.get(0).focus({preventScroll:true})}",key)
            n=js('count()')
            coords=[]
            for i in range(n):
                if i:pg.keyboard.press('ArrowDown')
                row=js("""()=>{const r=slots.get(active).getBoundingClientRect();
                  return [active,r.y+r.height/2,geometry.axis,document.querySelector('.caption').getBoundingClientRect().top,
                    document.activeElement===slots.get(active),document.querySelector('.caption h2').innerText===library[collection.films[active].tm].title]}""")
                assert row[0]==i and abs(row[1]-row[2])<1.1 and row[4] and row[5],(i,row)
                coords.append(row)
                if i in (0,n//2,n-1):
                    y=js('scrollY')
                    if w==390:pg.tap('.rail .focused')
                    else:pg.keyboard.press('Enter')
                    pg.wait_for_selector('#inspect[open]')
                    assert js('selected')==i
                    pg.keyboard.press('Escape');pg.wait_for_selector('#inspect',state='hidden')
                    assert js('scrollY')==y
            for i in range(n-2,-1,-1):
                pg.keyboard.press('ArrowUp')
                assert js('active')==i
            assert not errors,errors
            data=dict(width=w,size=n,first=coords[0][1],last=coords[-1][1],
                maxError=max(abs(r[1]-r[2]) for r in coords),captionDrift=max(r[3] for r in coords)-min(r[3] for r in coords))
            print(data,flush=True)
            results.append(data)
        pg.close()
Path(sys.argv[2]).write_text(json.dumps(results,indent=2))
