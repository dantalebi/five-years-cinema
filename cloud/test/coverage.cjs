// Offline audit for the real catalogue. No member data or network access.
// node test/coverage.cjs [stride]    e.g. 49 for a quick systematic sample.
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const R = require('../src/recommender.js');
const source = require('../catalog/dist/catalog.json');
const cat = vm.runInNewContext(fs.readFileSync(require.resolve('../src/catalog.js'),'utf8')+';fxCat',{
  document:{addEventListener(){}},
  fetch:async()=>({ok:true,status:200,headers:{get:()=> 'application/json'},json:async()=>source})
});
const stride = Number(process.argv[2] || 1);
assert.ok(Number.isInteger(stride) && stride>0);
(async()=>{
  const C=await cat.load();
  const axes=Object.fromEntries(Object.keys(C.axes).map(axis=>[axis,0]));
  const coverage={titles:C.films.length, tags:C.tags.filter(t=>t.count).length, links:source.facets.links.length,
    any:0, editorial:0, keywordOrEditorial:0, contextOnly:0, noFacet:0};
  for (const f of C.films) {
    for (const axis of new Set(f.tags.map(i=>C.tags[i].axis))) axes[axis]++;
    if (!f.tags.length) { coverage.noFacet++; continue; }
    coverage.any++;
    if (f.evidence.some(n=>n>=2)) coverage.editorial++;
    if (f.evidence.some(Boolean)) coverage.keywordOrEditorial++;
    else coverage.contextOnly++;
  }
  console.log({coverage,axes});
  const films=C.films.filter(f=>f.tm>0).filter((_,i)=>i%stride===0);
  const result={tested:films.length, withPicks:0, fourOrMore:0, suggestions:0, noPicks:0};
  const examples=[];
  const prefs=R.feedback(C,{});
  for (const [i,f] of films.entries()) {
    const picks=R.pairings(C,f,{seen:()=>false},prefs);
    const ids=new Set(), directors=new Set(), reasons=new Map();
    for (const {film,score,thread} of picks) {
      assert.ok(film.tm>0 && film.tm!==f.tm && !ids.has(film.tm), 'Invalid suggestion for '+f.tm);
      ids.add(film.tm);
      assert.ok(thread && !/undefined|NaN/.test(thread) && Number.isFinite(score), 'Missing evidence for '+f.tm);
      for (const d of new Set(film.d)) {
        assert.ok(!directors.has(d),'Repeated director for '+f.tm);
        directors.add(d);
      }
      const key=thread.toLowerCase();
      reasons.set(key,(reasons.get(key)||0)+1);
      assert.ok(reasons.get(key)<=2,'Repeated reason for '+f.tm);
    }
    result.suggestions+=picks.length;
    if (picks.length>=4) result.fourOrMore++;
    if (picks.length) result.withPicks++;
    else {
      result.noPicks++;
      if (examples.length<12) examples.push([f.tm,f.t,f.y]);
    }
    if ((i+1)%2000===0) console.error(i+1,'of',films.length);
  }
  console.log({result,examples});
})().catch(e=>{ console.error(e); process.exitCode=1; });
