// Poster paths must be sourced from the catalogue or the same film's Posters.images response.
const validPoster=p=>typeof p==='string' && /^\/[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp)$/i.test(p);
const posterUrl=(path,size)=>validPoster(path)?'https://image.tmdb.org/t/p/'+size+path:'';
const inks=[['#263b3b','#ffe1b9'],['#e3cfaa','#31211a'],['#393552','#efc9cd'],
  ['#7f3020','#ffe2c1'],['#bac7a5','#1f322f'],['#183150','#e6cb99'],['#f3bf80','#2a2923']];
const sampled=new Map();
const sharedEdits=app?.owner?shared:new Map(),localEdits=app?.owner?local:new Map();
const localId=id=>key+'/'+id;
const edition=id=>localEdits.get(localId(id))||sharedEdits.get(id)||(bindings[id]?original(library[id]):defaults(library[id]));
function defaults(f){
  const [ink,paper]=inks[f.tm%inks.length];
  const type=f.title.length>18?'Condensed':['Book','Wide','Condensed'][f.tm%3];
  return {ink,paper,...sampled.get(f.tm),type,thick:.098+(f.tm%5)*.004,ratio:.667,stock:'Matte',front:'Default',
    poster:validPoster(f.poster)?f.poster:'',back:'Credits',zoom:100,x:50,y:50};
}
// Local programme spine direction. No front graphics, film stills or invented publisher marks.
const bindings={
  56616:['#771c1c','#ffdfab','Book',.119,.676,'Cloth'],
  10843:['#f45127','#191912','Condensed',.094,.69,'Satin'],
  11553:['#182e97','#87f7ee','Wide',.106,.655,'Gloss'],
  5511:['#bdcdd1','#172636','Wide',.099,.682,'Matte'],
  11305:['#edafa8','#251e36','Italic',.123,.705,'Cloth'],
  1092:['#e8d9ba','#121d1b','Book',.11,.66,'Matte'],
  45706:['#ffdaaf','#96111c','Condensed',.095,.69,'Satin'],
  11220:['#171f19','#e0ef78','Italic',.107,.665,'Gloss'],
  339:  ['#efbb39','#211f1a','Condensed',.117,.708,'Satin'],
  76:   ['#582323','#ffce98','Book',.101,.675,'Matte']
};
function original(f){
  const d=bindings[f.tm];
  if(!d)return {...defaults(f),front:'Curated'};
  const [ink,paper,type,thick,ratio,stock]=d;
  return {...defaults(f),ink,paper,type,thick,ratio,stock,front:'Curated'};
}
const serif='"Cormorant Garamond"',sans='Archivo';
function press(g){
  const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
  const circle=(x,y,r,c)=>{g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=c;g.fill()};
  const path=(p,c)=>{g.fillStyle=c;g.fill(new Path2D(p))};
  const line=(p,c,w=1)=>{g.lineWidth=w;g.strokeStyle=c;g.stroke(new Path2D(p))};
  const turn=(x,y,a,fn)=>{g.save();g.translate(x,y);g.rotate(a);fn();g.restore()};
  function type(t,x,y,size,color,weight=500,font=sans,spacing=0,alignment='left',max=560,italic=false){
    g.save();
    g.font=(italic?'italic ':'')+weight+' '+size+'px '+font;
    if('letterSpacing' in g)g.letterSpacing=spacing+'px';
    g.textAlign=alignment;
    g.fillStyle=color;
    g.fillText(t,x,y,max);
    g.restore();
  }
  return {box,circle,line,type,turn,path};
}
// Contain by default. Failed images leave a quiet title and never an unrelated picture.
const failed=new Set();
function photograph(layer,path,size,e,id){
  const url=posterUrl(path,size);
  if(!url||failed.has(url))return;
  const img=new Image();
  if(e.front==='Default'&&!sampled.has(id))img.crossOrigin='anonymous';
  img.decoding='async';img.alt='';img.referrerPolicy='no-referrer';
  img.style.cssText='object-position:'+e.x+'% '+e.y+'%;transform-origin:'+e.x+'% '+e.y+'%;transform:scale('+e.zoom/100+')';
  img.onload=()=>{
    layer.classList.add('printed');
    if(e.front==='Default')tintBinding(id,img);
  };
  img.onerror=()=>{
    if(img.crossOrigin){img.removeAttribute('crossorigin');img.src=url;return}
    failed.add(url);img.remove();
  };
  layer.append(img);
  img.src=url;
}
// Use small same-poster samples when CORS permits. A blocked canvas leaves the preset inks intact.
function tintBinding(id,img){
  if(sampled.has(id))return;
  sampled.set(id,null);
  try{
    const g=canvas(8,8).getContext('2d');
    g.drawImage(img,0,0,8,8);
    const bytes=g.getImageData(0,0,8,8).data;
    const avg=[0,0,0];
    for(let i=0;i<bytes.length;i+=4)for(let k=0;k<3;k++)avg[k]+=bytes[i+k]/64;
    const ink='#'+avg.map(n=>Math.round(n).toString(16).padStart(2,'0')).join('');
    const [r,green,b]=avg.map(n=>n<10.315?n/3294.6:((n/255+.055)/1.055)**2.4);
    sampled.set(id,{ink,paper:.2126*r+.7152*green+.0722*b>.179?'#000000':'#ffffff'});
    for(const node of scope.querySelectorAll('[data-default-edge="'+id+'"]')){
      node.replaceChildren(surface(id,defaults(library[id])));
    }
  }catch{}
}
