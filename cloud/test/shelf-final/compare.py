"""Inject earlier motion code into the same local build. The artwork, renderer and runner are identical."""
from pathlib import Path
import json,sys
from playwright.sync_api import sync_playwright
here=Path(__file__).parent
html=Path(sys.argv[1]).read_text()
stack=(here/'stack.txt').read_text()
prior=(here/'prior.txt').read_text()
def section(s,a,b):
    return s[s.index(a):s.index(b,s.index(a))]
def variant(name):
    if name=='Final C':return html
    if name=='Previous C':
        # The old focal travel, perspective and cover change. Keep the new poster renderer and data.
        code=prior
        return html.replace(section(html,'function measure()','function frame()'),code)
    # The original Stack keeps all rows mounted and hides those outside its projection.
    # Run its real layout/update functions with the new cases, common controls and film data.
    calc=stack.replace('count-i','items.length-i')
    calc=calc.replace('travel=count-1','travel=items.length-1').replace('function update(){','function project(){')
    setup="""
    let items=[],step,origin,travel,start,bridge,height,width,films;
    const compact=matchMedia('(max-width:740px)'),view='stack',num=i=>number(i+1);
    function render(){
      slots.clear();active=-1;films=collection.films.map(r=>library[r.tm]);
      main.innerHTML='<section class="reader"><div class="camera"><div class="measure"></div><div class="rail"></div><div class="caption"></div><span class="hint">Scroll to browse</span></div></section>';
      items=films.map((f,i)=>{
        const b=pick(i,true);slots.set(i,b);$('.rail').append(b);
        $('.measure').append(document.createElement('i'));return b;
      });
      resize();geometry={top:origin,step};go(0,false);update();
    }
    function update(){project()}
    """
    css="""<style>.rail .pick{left:50%;font-size:min(55vw,95svh,840px)}.rail{clip-path:none}
      .camera:after{background:none}.measure{position:absolute;top:20%;left:3%}
      .measure i{display:block;width:12px;height:2px;margin:6px;background:var(--line)}
      .measure i.on{background:var(--ink)}@media(max-width:740px){.rail .pick{font-size:89vw}}</style>"""
    return html.replace(section(html,'function render(position=0)','function frame()'),setup+calc).replace('</head>',css+'</head>')
runner="""async () => {
  const wait=()=>new Promise(requestAnimationFrame)
  const maxY=place(count()-1)
  const delays=[],work=[]
  let prev,dom=0,n=0,bytes=0,startY=0,endY=0,correct=true
  for(let i=0;i<=120;i++){
    const now=await wait()
    if(i)delays.push(now-prev)
    prev=now
    const a=performance.now()
    go(geometry.top+(maxY-geometry.top)*i/120,false)
    update()
    work.push(performance.now()-a)
    correct=correct&&active===Math.round(i*(count()-1)/120)
    if(i===0||i===120){
      const rect=slots.get(active).getBoundingClientRect()
      if(i===0)startY=rect.top+rect.height/2;else endY=rect.top+rect.height/2
    }
    dom=Math.max(dom,document.querySelectorAll('*').length)
    n=Math.max(n,slots.size)
    bytes=Math.max(bytes,[...new Set([...surfaces.values(),...document.querySelectorAll('canvas')])].reduce((a,c)=>a+c.width*c.height*4,0))
  }
  await wait()
  const at=scrollY,t=performance.now()
  slots.get(active).click()
  const reveal=performance.now()-t
  const frames=[]
  prev=await wait()
  for(let i=0;i<36;i++){const now=await wait();frames.push(now-prev);prev=now}
  const artwork=!!object.querySelector('.printed')
  await dismiss()
  const round=x=>Math.round(x*10)/10
  const stats=a=>{a.sort((x,y)=>x-y);return [round(a[Math.floor(a.length*.5)]),round(a[Math.floor(a.length*.95)]),round(a[a.length-1])]}
  return {count:count(),frames:stats(delays),update:stats(work),above50:delays.filter(x=>x>50.5).length,dom,slots:n,canvasMiB:round(bytes/1048576),open:round(reveal),openingFrames:stats(frames),restored:scrollY===at,atEnd:active===count()-1,firstY:round(startY),lastY:round(endY),artwork,correct}
}"""
url='http://localhost/Shelf.html'
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium')
    results=[]
    for w,h in [(1280,800),(390,844)]:
        for index,key in enumerate(['after','test30','test50']):
            names=['A','Previous C','Final C']
            for name in names[index:]+names[:index]:
                page=b.new_page(viewport=dict(width=w,height=h),is_mobile=w==390,has_touch=w==390)
                page.set_default_timeout(6500)
                page.on('pageerror',lambda e:print(e,file=sys.stderr))
                payload=variant(name)
                def respond(r):
                    if r.request.url==url:return r.fulfill(body=payload,content_type='text/html')
                    if not r.request.url.startswith('https://image.tmdb.org/'):return r.abort()
                    # Uniform local decode fixture. Never shipped as a film image.
                    return r.fulfill(body=swatch,content_type='image/png',headers={'Access-Control-Allow-Origin':'*'})
                import io
                from PIL import Image
                f=io.BytesIO();Image.new('RGB',(342,513),'#825847').save(f,format='PNG');swatch=f.getvalue()
                page.route('**/*',respond)
                page.goto(url);page.wait_for_selector('.camera')
                page.evaluate("k=>{if(k!=='after')choose(k);go(geometry.top,false);update()}",key)
                page.wait_for_timeout(350)
                cdp=page.context.new_cdp_session(page)
                row=page.evaluate(runner)
                row.update(name=name,width=w,height=h,jsHeapMiB=round(cdp.send('Runtime.getHeapUsage')['usedSize']/1048576,1))
                print(name,w,row['count'],row['frames'],row['restored'],row['artwork'],flush=True)
                results.append(row)
                Path(sys.argv[2]).write_text(json.dumps({'chromium':b.version,'data':results},indent=2))
                page.close()
