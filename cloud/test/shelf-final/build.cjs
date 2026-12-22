// Run from cloud/test/shelf-final. One self-contained review document, only catalogue poster requests.
const fs=require('node:fs');
const {after,guest,fixtures}=require('./selection.cjs');
const src='../../src/';
const read=p=>fs.readFileSync(p,'utf8');
const data=JSON.parse(read('../../public/catalog/catalog.json'));
const countries=new Intl.DisplayNames('en',{type:'region'});
const library={};
const sets={after,guest};
const sample=[...after.films,...fixtures.map(id=>[id,''])];
for (const n of [30,50]){
  sets['test'+n]={title:'Screen tests',introduction:'A local scale test with '+n+' distinct catalogue films. The order is fixed for comparison.',films:sample.slice(0,n)};
}
for (const set of Object.values(sets)){
  if(new Set(set.films.map(row=>row[0])).size!==set.films.length)throw Error('Repeated film');
  set.films=set.films.map(([tm,commentary])=>{
    const row=data.films.find(r=>r[0]===tm);
    if(!row)throw Error('Unknown ID '+tm);
    const [,slug,title,year,minutes,poster,dirs,regions]=row;
    if(!slug || !minutes || !dirs.length)throw Error(title);
    library[tm]={tm,slug,title,year,minutes,poster,director:dirs.map(d=>data.dirs[d]).join(', '),
      country:regions.map(r=>countries.of(data.countries[r])).join(' · ')};
    return {tm,commentary};
  });
}
const font=read(src+'home.css').split('/*')[0].replace(/\/fonts\/([\w.-]+)/g,
  (_,file)=>'data:font/woff2;base64,'+fs.readFileSync(src+'fonts/'+file).toString('base64'));
const notices=['archivo','cormorant-garamond'].map(f=>read(src+'fonts/'+f+'.txt')).join('\n');
const dir=src+'shelf/';
const code="'use strict';const app=null,scope=document,root=document.documentElement;\nconst {library,sets}="+JSON.stringify({library,sets}).replaceAll('<','\\u003c')+';\n'+
  ['editions.js','jackets.js','shelf.js','curate.js'].map(f=>read(dir+f)).join('\n')+'\n'+read('demo.js');
const html=read('index.html').replace('/* style */',()=>font+read(dir+'shelf.css'))
  .replace('<!-- shell -->',()=>read(dir+'shell.html')).replace('<!-- logo -->',require(src+'brand.js').word({h:16,on:'var(--green)'}))
  .replace('/* code */',()=>code).replace('<!-- licenses -->',()=>'<!--\n'+notices+'\n-->');
fs.writeFileSync(process.argv[2]||'Shelf.html',html);
