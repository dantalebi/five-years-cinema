const $=s=>scope.querySelector(s);
const viewport=app?root:window;
const pageY=()=>app?root.scrollTop:window.scrollY;
const events=new AbortController();
const main=$('main'),inspect=$('#inspect'),menu=$('#menu'),workshop=$('#workshop');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const portrait=matchMedia('(max-width:740px) and (orientation:portrait), (max-width:900px) and (min-height:920px)');
const clamp=(v,l,h)=>Math.max(l,Math.min(v,h));
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const number=n=>String(n).padStart(2,'0');
const easing='cubic-bezier(.22,.74,.22,1)';
const isReduced=()=>document.documentElement.dataset.motion==='reduced'||(document.documentElement.dataset.motion!=='standard'&&reduce.matches);
const time=n=>isReduced()?0:n;
function remember(key,value){
  try{
    if(value===undefined)return localStorage.getItem('tvc15-c-'+key);
    localStorage.setItem('tvc15-c-'+key,value);
  }catch{}
}
function theme(value){
  root.dataset.theme=value;
  $('#theme').title='Use '+(value==='dark'?'light':'dark')+' theme';
  $('#theme').setAttribute('aria-label',$('#theme').title);
}
theme(app?document.documentElement.dataset.palette:remember('theme')||'dark');
$('#theme').onclick=()=>{
  theme(root.dataset.theme==='dark'?'light':'dark');remember('theme',root.dataset.theme);
};
function go(y,smooth=true){
  viewport.scrollTo({top:y,behavior:smooth&&!isReduced()?'smooth':'instant'});
}
if(!app)history.scrollRestoration='manual';
const slots=new Map(),positions=new Map();
let key=Object.keys(sets)[0],collection=sets[key],active=-1,list=false,geometry,queued=false,seen=false;
let source,selected,closing=false,turned=false,opening;
let openerEl,standEl,railEl,captionEl,resizeQueued=false;
const count=()=>collection.films.length;
const place=i=>geometry.top+geometry.step*i;
function lock(dialog){
  root.classList.add('reading');
  dialog.showModal();dialog.scrollTop=0;
}
function unlock(dialog){
  dialog.close();
  root.classList.remove('reading');
}
if(app){
  $('#collections').onclick=app.exit;
  $('#collections svg').remove();
  $('#edit').hidden=!app.owner;
}
function entrance(){
  const words=collection.title.trim().split(/\s+/);
  const title=words.length===2?esc(words[0])+' <em>'+esc(words[1])+'</em>':esc(collection.title);
  return `<section class="entrance" aria-label="Collection entrance">
    <div class="invitation">
      <div class="eyebrow">${collection.attribution?'Guest Picks &nbsp; / &nbsp; '+esc(collection.attribution)+(app?'':' · Sample'):'The Shelf'} <span></span> ${number(count())} films</div>
      <h1 class="${collection.title.length>12||words.some(w=>w.length>6)?'long':''}">${title}</h1>
      <p>${esc(collection.introduction)}</p>
      <button id="enter">Enter the collection <span>↓</span></button>
    </div><div class="still"><div class="pile"></div></div></section>
    <section class="browse" aria-label="Film shelf">
      <div class="camera">
        <div class="stand"></div>
        <div class="caption"></div>
        <div class="rail" role="group" aria-label="Film cases"></div>
      </div>
    </section>`;
}
function filmList(){
  return `<section class="index"><div class="eyebrow">${collection.attribution?(app?'Guest Picks':'Guest Picks · Sample'):'The Shelf'} &nbsp; / &nbsp; ${count()} films</div>
    <h1>${esc(collection.title)}</h1>
    <p>${esc(collection.introduction)}</p><ol>${collection.films.map(({tm},i)=>{
      const f=library[tm];return `<li><button data-i="${i}"><span>${number(i+1)}</span><strong>${esc(f.title)}</strong><span>${esc(f.director)}</span><span>${f.year}</span></button></li>`;
    }).join('')}</ol></section>`;
}
function render(position=0){
  active=-1;slots.clear();seen=false;
  $('#listToggle').textContent=list?'Shelf':'Film list';
  $('#collections span').textContent=app?'← Back':key==='guest'?'Guest Picks':key.startsWith('test')?count()+' films':collection.title;
  $('#collections').setAttribute('aria-label',app?'Leave The Shelf':'Collections, '+$('#collections span').textContent);
  document.title=collection.title+' · The Shelf · TVC15';
  main.innerHTML=list?filmList():entrance();
  main.focus({preventScroll:true});
  if(list){go(0,false);return}
  const pile=$('.pile');
  const top=collection.films.findIndex(row=>row.tm===collection.coverFilm);
  const hero=top<0?0:top;
  const samples=collection.films.map((r,i)=>i).filter(i=>i!==hero).slice(0,4);
  samples.forEach((i,j)=>{
    const b=pick(i,true);
    b.style.setProperty('--shift',[1,-2,2,0][j]+'%');
    b.firstChild.style.transform='perspective(4.5em) rotateX(-'+(j===0?10:1)+'deg)';
    pile.append(b);
  });
  const depth=samples.reduce((n,i)=>n+74*edition(collection.films[i].tm).thick,0);
  $('.still').style.setProperty('--pile',depth+'cqw');
  if(depth>32)$('.still').style.setProperty('--height',Math.max(51,92-depth)+'cqw');
  openerEl=pick(hero,false,'opener');
  $('.still').append(openerEl);
  standEl=$('.stand');railEl=$('.rail');captionEl=$('.caption');
  $('#enter').onclick=()=>{
    if(!slots.size){
      const first=pick(0,true);first.style.zIndex=count();
      $('.rail').append(first);slots.set(0,first);
    }
    go(geometry.top);
    slots.get(0)?.focus({preventScroll:true});
  };
  measure();
  go(position==='shelf'?geometry.top:position,false);
  update();
}
function measure(){
  if(list||!$('.camera'))return;
  const camera=$('.camera'),w=innerWidth,h=camera.offsetHeight;
  const top=$('.browse').offsetTop,mobile=portrait.matches;
  const step=mobile?Math.max(84,Math.min(h*.124,w*.268)):Math.max(82,Math.min(w*.114,h*.178));
  const axis=h*(mobile ? .61:.5);
  const a=$('.opener'),stand=$('.stand');
  a.style.transform='';
  const b=a.getBoundingClientRect(),to=stand.getBoundingClientRect();
  const dx=to.left+to.width/2-b.left-b.width/2,dy=to.top+to.height/2-b.top-b.height/2-Math.max(0,pageY()-top);
  const scale=stand.offsetHeight/a.offsetHeight;
  geometry={w,h,top,mobile,step,axis,dx,dy,scale};
  $('.browse').style.height='calc(100dvh + '+Math.ceil(step*(count()-1))+'px)';
}
function rowMode(i){
  const film=library[collection.films[i].tm];
  if(captionEl)captionEl.innerHTML=`<span class="counter">${number(i+1)} &nbsp; / &nbsp; ${number(count())}</span>
    <h2>${esc(film.title)}</h2><span>${esc(film.director)} &nbsp;·&nbsp; ${film.year}</span>`;
  const cover=pick(i,false,'feature');
  cover.tabIndex=-1;
  if(standEl)standEl.replaceChildren(cover);
}
function update(){
  queued=false;
  if(list||!geometry||events.signal.aborted)return;
  const {h,w,mobile,step,axis,top,dx,dy,scale}=geometry;
  const py=pageY();
  const offset=py-top,last=count()-1,t=clamp(py/top,0,1);
  const position=clamp(offset/step,0,last),idx=Math.round(position);
  if(geometry.drawn===py&&active===idx)return;
  geometry.drawn=py;
  const at=position,reduced=isReduced();
  const opener=openerEl||$('.opener');
  const link=!reduced&&!mobile&&opener&&+opener.dataset.i===0;
  if(standEl)standEl.style.visibility=link&&t<1?'hidden':'';
  if(opener){
    const tr=link?'translate3d('+(Math.round(dx*t*10)/10)+'px,'+(Math.round(dy*t*10)/10)+'px,0) scale('+(Math.round((1+(scale-1)*t)*1000)/1000)+')':'';
    if(opener._tr!==tr){opener.style.transform=tr;opener._tr=tr}
    opener.style.visibility=link&&t===1?'hidden':'';
  }
  if(!seen && t>.92){remember('opened-'+key,'1');seen=true}
  if(idx!==active){
    active=idx;rowMode(idx);
  }
  if(t===0){
    for(const b of slots.values())b.tabIndex=-1;
    return;
  }
  // Only materialise the visible range plus one neighbour at each edge.
  const y0=axis;
  const start=Math.max(0,Math.floor(at+((mobile?h*.39:0)-y0)/step)-1);
  const end=Math.min(last,Math.ceil(at+(h-y0)/step)+1);
  for(const [i,b] of slots){
    if(i<start||i>end){b.remove();slots.delete(i)}
  }
  const rail=railEl||$('.rail');
  for(let i=start;i<=end;i++){
    let b=slots.get(i);
    if(!b){
      b=pick(i,true);
      rail.insertBefore(b,slots.get(i+1)||null);
      b.style.zIndex=last-i+1;
      slots.set(i,b);
    }
    const d=i-at,focus=Math.max(0,1-Math.abs(d));
    const distance=step*(d-(!reduced&&focus ? .105*Math.sin(Math.PI*d):0));
    const x=reduced?0:Math.round(-focus*Math.min(mobile?6:25,w*.02)*100)/100;
    const y=Math.round((y0+distance)*100)/100;
    const bTr='translate3d(calc(-50% + '+x+'px),calc(-50% + '+y+'px),0)';
    if(b._tr!==bTr){b.style.transform=bTr;b._tr=bTr}
    const ang=reduced?4:Math.round(clamp(4.5+distance/h*15,1,8.5)*100)/100;
    const sc=reduced?1:Math.round((.961+focus*.05)*1000)/1000;
    b.angle=ang;
    const cTr='perspective(4.5em) rotateX(-'+ang+'deg) scale('+sc+')';
    if(b._ctr!==cTr){b.firstChild.style.transform=cTr;b._ctr=cTr}
    const wantTab=i===idx?0:-1;
    if(b.tabIndex!==wantTab)b.tabIndex=wantTab;
    b.classList.toggle('focused',i===idx);
  }
}
function frame(){if(!queued){queued=true;requestAnimationFrame(update)}}
viewport.addEventListener('scroll',frame,{passive:true,signal:events.signal});
function adjust(){
  if(list||!geometry||events.signal.aborted)return;
  const {top,step}=geometry,at=(pageY()-top)/step;
  measure();active=-1;
  if(at>=0)go(place(at),false);
  update();
}
window.addEventListener('resize',()=>{if(!resizeQueued){resizeQueued=true;requestAnimationFrame(()=>{resizeQueued=false;adjust()})}},{signal:events.signal});
reduce.addEventListener('change',adjust,{signal:events.signal});
$('#home').onclick=()=>{if(list){list=false;render()}else go(0)};
$('#listToggle').onclick=()=>{
  if(!list)positions.set(key,pageY());
  list=!list;render(positions.get(key)||0);
};
const object=$('#object');
function describe(i){
  selected=i;turned=false;
  const {tm,commentary}=collection.films[i],f=library[tm],e=edition(tm);
  object.style.setProperty('--ratio',e.ratio);
  const book=jacket(tm,false,e,'reader');
  object.replaceChildren(book);
  $('#info').innerHTML=`<div class="eyebrow">${esc(collection.title)} &nbsp; / &nbsp; ${number(i+1)} of ${number(count())}</div>
    <h2 id="selected">${esc(f.title)}</h2>
    <p class="director">${esc(f.director)} · ${f.year}</p>
    <p class="where">${esc([f.country,f.minutes?f.minutes+' min':''].filter(Boolean).join(' · '))}</p>
    ${commentary?`<p class="note">${collection.attribution?'“'+esc(commentary)+'”':esc(commentary)}</p>
    ${collection.attribution?'<p class="where">— '+esc(collection.attribution)+(app?'':' · Sample guest note')+'</p>':''}`:''}
    <p class="edition">TVC15 &nbsp; / &nbsp; ${e.front} Edition · ${e.stock}</p>
    <p class="credit">${e.poster?'TMDB'+(e.credit?' · '+esc(e.credit):e.poster===f.poster?' · Catalogue artwork':' · Alternate poster'):'Poster unavailable'}</p>
    ${app?'<div class="actions"><button id="details">Film details →</button><button id="save"></button></div>':''}`;
  if(app){
    const ref={tm,t:f.title,y:f.year,p:posterUrl(f.poster,'w185')};
    $('#details').onclick=()=>app.visit(f,pageY());
    const save=$('#save');
    if(!app.wl)save.hidden=true;
    else{
      const sync=()=>{
        const on=app.wl.has(ref);
        save.textContent=on?'In Watchlist':'Add to Watchlist';
        save.setAttribute('aria-pressed',String(on));
      };
      save.onclick=()=>{app.wl.set(ref,!app.wl.has(ref));sync()};
      sync();
    }
  }
  const cover=book.querySelector('.face img');
  const label=$('.credit');
  const fallback=()=>{label.textContent='Poster unavailable · Title cover'};
  if(!cover)fallback();else cover.addEventListener('error',()=>{if(!cover.isConnected)fallback()});
  $('#flip').textContent='Turn over';
  $('#prev').disabled=!i;$('#next').disabled=i===count()-1;
  inspect.scrollTop=0;
}
const upright='perspective(1700px) translate3d(0,0,0) rotateX(-5deg) rotateY(15deg) rotateZ(-2deg) scale(1)';
function poses(){
  const target=object.getBoundingClientRect();
  const flat=source.classList.contains('horizontal');
  const from=source.querySelector(flat?'.edge':'.face').getBoundingClientRect();
  const x=from.left-target.left,y=from.top-target.top,s=from.width/(flat?target.height:target.width);
  const a=flat?90-(source.angle||6):-5;
  function pose(dx,dy,z,rx,ry,rz,scale){
    return {transform:`perspective(1700px) translate3d(${dx}px,${dy}px,${z}px) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg) scale(${scale})`};
  }
  return [pose(x,y,0,a,flat?0:16,flat?-90:-4,s),
    {...pose(x*.89,y*.90,42,flat?a-8:-8,flat?0:18,flat?-86:0,s),offset:.24},
    {transform:upright}];
}
function reveal(button){
  if(inspect.open||closing)return;
  source=button;
  describe(+button.dataset.i);
  inspect.classList.remove('leaving');
  lock(inspect);
  object.firstChild.style.transform=upright;
  const frames=list?[{opacity:0},{opacity:1}]:poses();
  if(!list)source.classList.add('away');
  opening=object.firstChild.animate(frames,{duration:time(list?170:590),easing});
  $('#info').animate([{opacity:0,translate:'0 8px'},{opacity:1,translate:'none'}],
    {duration:time(275),delay:time(list?0:160),fill:'backwards',easing});
}
function change(delta){
  if(closing||!collection.films[selected+delta])return;
  describe(selected+delta);
  object.firstChild.style.transform=upright;
  object.firstChild.animate([{transform:'perspective(1700px) translateX('+delta*36+'px) rotateY('+delta*32+'deg)',opacity:.15},{transform:upright,opacity:1}],{duration:time(300),easing});
  if(scope.activeElement?.disabled)$(delta===1?'#prev':'#next').focus({preventScroll:true});
}
function flip(){
  if(closing)return;
  turned=!turned;
  const c=object.firstChild;
  if(turned&&!c.querySelector('.back')){
    const id=collection.films[selected].tm;
    c.append(panel(id,'back',edition(id),false));
  }
  c.style.transition='transform '+time(480)+'ms '+easing;
  c.style.transform=turned?'perspective(1700px) translateX(100%) rotateY(192deg)':upright;
  $('#flip').textContent=turned?'Show front':'Turn over';
}
async function dismiss(){
  if(!inspect.open||closing)return;
  closing=true;
  const same=!list&&+source.dataset.i===selected&&source.isConnected&&!turned;
  if(same){
    inspect.classList.add('leaving');
    if(opening.playState==='running')opening.finish();
    await object.firstChild.animate(poses(),{duration:time(420),direction:'reverse',easing:'cubic-bezier(.58,.04,.5,.95)',fill:'forwards'}).finished.catch(()=>{});
  }else await object.animate([{opacity:1},{opacity:0}],{duration:time(145)}).finished;
  source.classList.remove('away');unlock(inspect);object.replaceChildren();
  (source.isConnected?source:slots.get(active))?.focus({preventScroll:true});
  closing=false;
}
$('#close').onclick=dismiss;
inspect.oncancel=e=>{e.preventDefault();dismiss()};
inspect.onclick=e=>{if(e.target===inspect||e.target.tagName==='ARTICLE')dismiss()};
$('#next').onclick=()=>change(1);$('#prev').onclick=()=>change(-1);$('#flip').onclick=flip;
main.onclick=e=>{const b=e.target.closest('button[data-i]');if(b)reveal(b)};
scope.addEventListener('keydown',e=>{
  if(app)e.stopPropagation();
  if(e.ctrlKey||e.metaKey||e.altKey||workshop.open||menu.open)return;
  const dir={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[e.key];
  if(inspect.open){
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();change(dir)}
    return;
  }
  if(list||!geometry||e.target.closest('header')||pageY()<geometry.top*.85)return;
  const b=e.target.closest('.rail .pick');
  const tab=e.key==='Tab'&&b;
  if(!dir&&!tab&&!['Home','End'].includes(e.key))return;
  if(!b&&['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;
  const target=tab?+b.dataset.i+(e.shiftKey?-1:1):dir?active+dir:e.key==='Home'?0:count()-1;
  if(tab&&(target<0||target>=count()))return;
  e.preventDefault();
  const i=clamp(target,0,count()-1);
  go(place(i),false);update();slots.get(i).focus({preventScroll:true});
},{signal:events.signal});
makeGrain();
const ready=Promise.all(['500 16px Archivo','600 36px "Cormorant Garamond"'].map(f=>document.fonts.load(f).catch(()=>null)));
ready.then(()=>{
  if(!events.signal.aborted)render(app?.returnY??(remember('opened-'+key)?'shelf':0));
});
