"""Reproduce the fractional half-step diagnostic at native CSS pixel precision."""
import json,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
target=Path(sys.argv[1]).resolve()
url='http://localhost/Shelf.html'
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=b.new_page(viewport=dict(width=390,height=844),is_mobile=True,has_touch=True)
    p.route('**/*',lambda r:r.fulfill(path=target) if r.request.url==url else r.abort())
    p.goto(url);p.wait_for_selector('.opener')
    rows=p.evaluate("""()=>{
        const rows=[]
        for(let i=0;i<=120;i++){
          const ideal=i*9/120,requested=place(ideal)
          go(requested,false);update()
          const actual=(scrollY-geometry.top)/geometry.step
          if(active!==Math.round(actual))throw Error('wrong index for scroll position')
          if(active!==Math.round(ideal))rows.push({i,ideal,actual,requested,scrollY,active})
        }
        return rows
    }""")
    print(rows)
    assert all(abs(row['requested']-row['scrollY'])<=.51 for row in rows)
    Path(sys.argv[2]).write_text(json.dumps(rows,indent=2))
