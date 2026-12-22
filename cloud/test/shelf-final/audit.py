"""Run against the disposable server on port 8795. Disposable local account only."""
import sys,json,time,gzip,collections
from pathlib import Path
from playwright.sync_api import sync_playwright,TimeoutError
base='http://localhost:'+sys.argv[3]
routes=['/','/discover','/film/goodbye-dragon-inn']
def sample(w,path):
    mobile=w==390
    context=b.new_context(storage_state=state,viewport=dict(width=w,height=844 if mobile else 800),has_touch=mobile,is_mobile=mobile,service_workers='block')
    page=context.new_page()
    c=context.new_cdp_session(page)
    c.send('Network.enable')
    c.send('Network.setBlockedURLs',{'urls':['https://*']})
    c.send('Performance.enable')
    if mobile:
        c.send('Emulation.setCPUThrottlingRate',{'rate':4})
        c.send('Network.emulateNetworkConditions',dict(offline=False,latency=65,downloadThroughput=1500000,uploadThroughput=375000))
    page.add_init_script("""window.tasks=[];window.paint=0;
    new PerformanceObserver(e=>tasks.push(...e.getEntries().map(r=>r.duration))).observe({type:'longtask',buffered:true});
    new PerformanceObserver(e=>window.paint=e.getEntries().at(-1).startTime).observe({type:'largest-contentful-paint',buffered:true})""")
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)[:110]))
    trace=Path(sys.argv[4])
    previous=json.loads(trace.read_text().splitlines()[-1].split(' ',2)[2])
    start=trace.stat().st_size
    page.goto(base+path,timeout=60000)
    try:
        page.wait_for_selector(dict(zip(routes,['.hm-display','.dx-layer','[data-fp-wl]']))[path],timeout=14500)
        ready=round(page.evaluate("performance.now()"))
    except TimeoutError:
        ready=None
        errors.append("Content timeout, catalogue "+page.evaluate("fxCat.status()"))
    page.wait_for_load_state('networkidle',timeout=60000)
    page.wait_for_timeout(650)
    metrics={m['name']:m['value'] for m in c.send('Performance.getMetrics')['metrics']}
    info=page.evaluate("""()=>{
      const resources=performance.getEntriesByType('resource')
      const local=resources.filter(e=>e.name.startsWith(location.origin+'/'))
      const images=resources.filter(e=>e.name.includes('image.tmdb.org'))
      const size=re=>local.filter(e=>re.test(e.name)).reduce((n,r)=>n+r.encodedBodySize,0)
      return {text:document.body.innerText.slice(0,55),lcp:Math.round(paint),fcp:Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime||0),blocking:Math.round(tasks.reduce((n,x)=>n+Math.max(0,x-50),0)),longest:Math.round(Math.max(0,...tasks)),local:local.length,images:images.length,uniqueImages:new Set(images.map(e=>e.name)).size,externalImageBytes:images.reduce((n,r)=>n+r.encodedBodySize,0),js:size(/\\.js($|[?])/),css:size(/\\.css($|[?])/),catalog:size(/catalog.json/),shelf:size(/shelf/),paths:local.map(e=>e.name.slice(location.origin.length)),api:local.filter(e=>e.name.includes('/api/')).map(e=>[new URL(e.name).pathname,Math.round(e.duration)])}
    }""")
    info['duplicates']={p:n for p,n in collections.Counter(info.pop('paths')).items() if n>1}
    info.update({key:round(metrics[key]*1000,1) for key in ['LayoutDuration','RecalcStyleDuration','ScriptDuration','TaskDuration']})
    info.update(ready=ready,width=w,path=path,errors=errors,heapMiB=round(metrics['JSHeapUsedSize']/1048576,1),nodes=metrics['Nodes'])
    info['scroll']=page.evaluate("""async()=>{
      const frame=()=>new Promise(requestAnimationFrame),times=[]
      const distance=document.documentElement.scrollHeight-innerHeight
      let prev=await frame()
      for(let j=1;j<=45;j++){scrollTo(0,distance*j/45);let now=await frame();times.push(now-prev);prev=now}
      times.sort((a,b)=>a-b);return [distance,Math.round(times[22]),Math.round(times[42])]
    }""")
    lines=trace.read_bytes()[start:].decode().splitlines()
    info['sqlEnd']=json.loads([l.split(' ',2)[2] for l in lines if l.startswith('sql ')][-1])
    info['sql']={k:n-previous[k] for k,n in info.pop('sqlEnd').items()}
    context.close()
    print(path,w,info['text'][:16],info['lcp'],info['blocking'],info['errors'],flush=True)
    return info
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium')
    auth=b.new_context(service_workers='block')
    a=auth.new_page()
    a.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) else r.abort())
    a.goto(base)
    a.fill('input[name=u]','boss');a.fill('input[name=p]','pass for boss');a.click('form[data-auth] button[type=submit]')
    a.wait_for_selector('.fx-tabbar,[data-ostart=list]')
    if a.locator('[data-ostart=list]').count():a.click('[data-ostart=list]')
    a.wait_for_selector('.fx-tabbar');a.wait_for_timeout(1500)
    state=auth.storage_state();auth.close()
    results=[]
    for i in range(int(sys.argv[2]) if len(sys.argv)>2 else 3):
        for w in [1280,390]:
            for path in routes:
                results.append(sample(w,path))
                Path(sys.argv[1]).write_text(json.dumps(results,indent=2))
