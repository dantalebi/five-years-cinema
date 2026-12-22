const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const raw=require('../catalog/dist/catalog.json');
const read=name=>fs.readFileSync(require.resolve('../src/'+name+'.js'),'utf8');

test('every archive link belongs to the source film and each film has a unique address',async()=>{
  const {archiveKeys}=await import('../lib/archive.js');
  const globals={archiveKeys, document:{addEventListener(){}},
    fetch:async()=>Response.json(raw),window:{addEventListener(){}},history:{},location:{pathname:'/'}};
  const {fxCat,fxNav,InFocus}=vm.runInNewContext(['catalog','nav','in-focus'].map(read).join('\n')+
    ';({fxCat,fxNav,InFocus})',globals);
  const C=await fxCat.load(), addresses=new Set(), axes=new Set();
  for (const f of C.films) {
    const href=fxNav.film(f);
    assert.equal(fxCat.find(fxNav.parseFilm(href)),f,href);
    addresses.add(href);
    for (const choice of InFocus.choices(C,f)) {
      axes.add(choice.axis);
      assert(choice.name && choice.kind && !choice.href.includes('undefined'));
      if (choice.axis==='director') {
        const slug=choice.href.split('/').pop();
        assert.equal(choice.href.startsWith('/director/') ? C.dirs[fxCat.dirIndex(slug)] : decodeURIComponent(slug),choice.name);
      }
    }
  }
  assert.equal(addresses.size,C.films.length);
  for (const axis of ['director','country','movement','era','genre','theme',...Object.keys(C.axes)]) assert(axes.has(axis),axis);
  assert(InFocus.resolve(C,InFocus.automatic(C)));
  assert.equal(InFocus.resolve(C,{film:269,channel:'country/ZZ',pins:[]}),null);
});

test('Underseen excludes canon titles and keeps separate rated and unrated eligibility bands',()=>{
  const mask=1<<raw.lenses.findIndex(l=>l.id==='gems');
  const canon=1<<raw.lenses.findIndex(l=>l.id==='canon');
  const gems=raw.films.filter(f=>f[10]&mask);
  assert(gems.length>0);
  for (const row of gems) {
    assert(!(row[10]&canon));
    assert(row[11]>=70 && row[13]<1500 || row[11]<0 && row[13]>=25 && row[13]<500);
  }
  assert(raw.films.some(f=>f[11]>=0 && f[11]<70 && f[13]<25 && !(f[10]&mask)));
});

test('Home rotates a shared UTC programme with real Discover links and distinct credits',async()=>{
  let now=Date.parse('2026-01-01');
  now-=now%(3*864e5);
  const scope={Date:class extends Date {constructor(...args){ super(...(args.length?args:[now])); }},
    document:{addEventListener(){},querySelector(){}},window:{addEventListener(){}},history:{},location:{pathname:'/'},
    Store:{onChange(){},onLocalChange(){}},FX_BRAND:{BARS:[]},Personal:{localDay:()=>new Date(now+12*36e5).toISOString().slice(0,10)},
    Posters:{images:async()=>({backdrops:[]})},fetch:async()=>Response.json(raw)};
  const {fxCat,home,fxNav}=vm.runInNewContext(['catalog','nav','home'].map(read).join('\n')+
    ';({fxCat,home:fxHome({}),fxNav})',scope);
  const C=await fxCat.load(), byHref=new Map(C.films.map(f=>[fxNav.film(f),f]));
  const render=(options={})=>{
    const html=home.preview({...home.defaults(),...options},[]);
    const row=html.split('aria-label="Today’s Channel"')[1];
    const picks=Array.from(row.matchAll(/class="dx-cell"[^>]+href="([^"]+)"/g),m=>byHref.get(m[1]));
    const key=row.match(/href="\/discover\/([^"]+)"/)?.[1];
    const channel=home.channels(C).find(c=>c.key===key);
    assert(channel && picks.every(f=>channel.has(f)));
    assert(!picks.some(f=>html.includes('data-frame="'+f.tm+'"')));
    const credits=picks.flatMap(f=>f.d);
    assert.equal(new Set(credits).size,credits.length);
    return picks.map(f=>f.tm);
  };
  const fixed={channel:'collection/gems'};
  const fixedFirst=render(fixed);
  const first=render();
  assert.equal(first.length,8);
  now+=3*864e5-1;
  assert.deepEqual(render(),first);
  const excluded=render({film:first[0],films:[{tm:first[1]}]});
  assert(!excluded.includes(first[0]) && !excluded.includes(first[1]));
  now++;
  assert(!render(fixed).some(tm=>fixedFirst.includes(tm)));
  const second=render();
  assert.notDeepEqual(second,first);
  assert(!second.some(tm=>first.includes(tm)));
});
