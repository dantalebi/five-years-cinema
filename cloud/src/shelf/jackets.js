const surfaces=new Map();
function canvas(w,h){
  const c=document.createElement('canvas');
  c.width=w;c.height=h;
  c.setAttribute('aria-hidden','true');
  return c;
}
function makeGrain(){
  const c=canvas(180,180),g=c.getContext('2d'),noise=g.createImageData(180,180);
  let seed=5;
  for(let i=0;i<noise.data.length;i+=4){
    seed=Math.imul(seed,1664525)+1013904223|0;
    const value=seed>>>24;
    noise.data.set([value,value,value,255],i);
  }
  g.putImageData(noise,0,0);
  root.style.setProperty('--grain','url('+c.toDataURL()+')');
}
function spine(g,f,e){
  const {box,circle,line,type,turn,path}=press(g);
  const c=e.paper;
  box(0,0,1000,108,e.ink);
  const id=f.tm,custom=e.front==='Curated';
  let x=43,end=907,mid=306;
  if(custom){
    switch(id){
      case 56616:
        for(let i=0;i<6;i++)for(let j=0;j<4;j++){
          const a=i*24-8*(j%2),b=j*27;
          path('M'+a+' '+(b+25)+'v-17q1 -10 21 -5v22Z','#eb5739');
          path('M'+a+' '+(b+25)+'v-13q5 -9 19 -5v18Z','#35131c');
        }
        x=157;mid=396;break;
      case 10843:
        for(let i=0;i<24;i++)turn(78,55,i*Math.PI/12,()=>box(23,0,28,5,c));
        line('M54 33L78 55 95 43',c,5);circle(78,55,5,c);x=145;mid=373;break;
      case 11553:
        for(let i=0;i<10;i++)line('M'+(i*10-30)+' 0l38 108',i%2?'#4a8dff':c,4);
        x=138;mid=354;break;
      case 5511:
        line('M315 16H865M315 92H865',c,1.3);break;
      case 11305:
        box(0,0,111,108,'#282039');circle(56,54,30,c);
        line('M0 68L110 42','#c84754',9);x=137;mid=338;break;
      case 1092:
        path('M0 0H159L0 108Z',c);line('M0 98L166 0','#da3323',7);x=142;mid=337;break;
      case 45706:
        circle(68,55,41,c);x=134;mid=354;break;
      case 11220:
        for(let j=0;j<24;j++)for(let i=0;i<34;i++){
          const a=(i-17)/17,b=(j-12)/7;
          if(Math.abs(b)<1-a*a && Math.hypot(a*2.7,b)>.59)circle(i*4.4,j*4.5,2,c);
        }
        x=163;mid=367;break;
      case 339:
        for(let i=0;i<5;i++)for(let j=0;j<3;j++)box(j*21+(i%2)*-9,i*22,18,22,(i+j)%2?e.ink:c);
        x=91;mid=308;break;
      case 76:
        for(let j=0;j<25;j++)turn(35,107,j*.25,()=>box(0,0,94,1.25,c));
        line('M-51 108a86 86 0 1 1 172 0',c,5);x=142;mid=377;break;
    }
  }else{
    line('M25 14V94',c,3);
  }
  const styles={
    Book:[serif,650,57,-1.7],Italic:[id===11305?serif:sans,750,56,-1.5],
    Condensed:[sans,900,57,-2],Wide:[sans,600,45,2]
  };
  const [family,weight,size,kern]=styles[e.type];
  const title=['Condensed','Wide'].includes(e.type)||id===11220?f.title.toUpperCase():f.title;
  const name=f.director.toUpperCase();
  const parts=name.split(' ');
  if(name.length>14){
    const last=parts.pop();
    type(parts.join(' '),x,49,22,c,600,sans,.3,'left',mid-x-20);
    type(last,x,74,22,c,600,sans,.3,'left',mid-x-20);
  }else type(name,x,63,25,c,590,sans,.05,'left',mid-x-18);
  if(title.length>23){
    const bits=title.split(' '),cut=Math.ceil(bits.length/2);
    [bits.slice(0,cut),bits.slice(cut)].forEach((words,j)=>type(words.join(' '),(mid+end)/2,45+j*40,40,c,weight,family,0,'center',end-mid-14,e.type==='Italic'));
  }else{
    type(title,(mid+end)/2,family===serif?71:55+size*.35,size,c,weight,family,kern,'center',end-mid-16,e.type==='Italic');
  }
  type('T15',966,64,26,c,820,sans,-1,'right');
}

function surface(id,e){
  const key=[id,e.type,e.ink,e.paper,e.front].join('|');
  let art=surfaces.get(key);
  if(!art){
    art=canvas(960,104);
    const g=art.getContext('2d',{alpha:false,willReadFrequently:true});
    g.scale(960/1000,104/108);spine(g,library[id],e);
  }
  surfaces.delete(key);surfaces.set(key,art);
  while(surfaces.size>20)surfaces.delete(surfaces.keys().next().value);
  if(!art.isConnected)return art;
  const copy=canvas(960,104);
  copy.getContext('2d').drawImage(art,0,0);
  return copy;
}
function panel(id,side,e,flat=false,full=false){
  const layer=document.createElement('span'),f=library[id];
  layer.className=side;
  if(side==='edge'){
    if(e.front==='Default')layer.dataset.defaultEdge=id;
    layer.append(surface(id,e));
    return layer;
  }
  layer.style.color=e.paper;
  layer.innerHTML='<small>'+esc(f.director)+'</small><strong>'+esc(f.title)+'</strong><small>'+esc(f.year)+'</small>';
  const back=side==='back';
  if(back)layer.lastChild.textContent=[f.country,f.year,f.minutes&&f.minutes+' min'].filter(Boolean).join(' · ');
  const path=back?e.back:e.poster;
  // A single w342 variant covers both the grazing angle and the stand.
  photograph(layer,path,full||back?(innerWidth<600?'w500':'w780'):'w342',e,id);
  return layer;
}
function jacket(id,flat=false,e=edition(id),full=false){
  const shell=document.createElement('span');
  const stock=/^(cloth|gloss|matte|satin)$/i.test(String(e.stock||''))?String(e.stock).toLowerCase():'cloth';
  const ratio=Math.max(0.5,Math.min(1,Number(e.ratio)||0.67));
  const thick=Math.max(0.05,Math.min(0.2,Number(e.thick)||0.1));
  const ink=/^#[0-9a-fA-F]{6}$/.test(String(e.ink||''))?e.ink:'#171d1b';
  shell.className='case '+(flat?'flat':'standing')+' '+stock;
  shell.setAttribute('aria-hidden','true');
  shell.style.cssText='--ratio:'+ratio+';--thick:'+thick+';--cloth:'+ink;
  shell.append(panel(id,'face',e,flat,full),panel(id,'edge',e,false));
  if(!flat){
    const end=document.createElement('span');
    end.className='lip';shell.append(end);
    if(full===true)shell.append(panel(id,'back',e,false));
  }
  return shell;
}
function pick(i,flat,extra=''){
  const id=collection.films[i].tm,f=library[id], e=edition(id);
  const b=document.createElement('button');
  b.className='pick '+(flat?'horizontal':'vertical')+' '+extra;
  b.dataset.i=i;
  b.setAttribute('aria-label','Inspect '+f.title+', '+f.director+', '+f.year);
  b.style.cssText='--ratio:'+Math.max(0.5,Math.min(1,Number(e.ratio)||0.67))+';--thick:'+Math.max(0.05,Math.min(0.2,Number(e.thick)||0.1));
  b.append(jacket(id,flat));
  return b;
}
