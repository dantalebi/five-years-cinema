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
