const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const R = require('../src/recommender.js');
const j = require('../catalog/dist/catalog.json');
const fxCat = vm.runInNewContext(fs.readFileSync(require.resolve('../src/catalog.js'),'utf8')+';fxCat',{
  document:{addEventListener(){}},
  fetch:async()=>({ok:true,status:200,headers:{get:()=> 'application/json'},json:async()=>j})
});
global.fxCat=fxCat;
const catalogue=fxCat.load();
const get=tm=>fxCat.find({tm});
const available = {seen:()=>false};

test('offline catalogue rebuild is deterministic, including evidence and legacy themes',async()=>{
  const {enrich}=await import('../catalog/facets.mjs');
  const rebuilt=structuredClone(j);
  const stats=enrich(rebuilt,require('../catalog/tmdb-cache.json'));
  assert.ok(stats.curated>=100);
  assert.deepEqual(rebuilt,j);
  const C=await catalogue;
  const tags=new Set();
  for (const tag of C.tags) {
    assert.ok(C.axes[tag.axis] && tag.weight>0 && /^[a-z0-9-]+$/.test(tag.id));
    assert.ok(!tags.has(tag.id)); tags.add(tag.id);
  }
  for (const f of C.films) {
    assert.equal(f.tags.length,new Set(f.tags).size);
    assert.equal(f.tags.length,f.evidence.length);
    assert.ok(f.tags.every(i=>C.tags[i]));
  }
  const pairs=new Set();
  for (const [a,b,label,note] of j.facets.links) {
    const key=[a,b].sort().join('/');
    assert.ok(!pairs.has(key) && a!==b && get(a) && get(b));
    pairs.add(key);
    assert.ok(label && note && C.links.get(b).get(a).note===note);
  }
});

test('one surveillance keyword does not turn The Conversation into a dystopia',async()=>{
  const C=await catalogue, film=get(592);
  assert.ok(!film.th.some(i=>C.themes[i].id==='dystopias'));
  for (const slug of ['tape','surveillance','era-new-hollywood']) {
    assert.ok(film.tags.some(i=>C.tags[i].id===slug));
  }
  assert.equal(R.pairings(C,film,available)[0].film.tm,11644);
});

test('central themes and editorial links outrank weather, without repeating a reason',async()=>{
  const C=await catalogue;
  const rows=R.pairings(C,get(43976),available).slice(0,4);
  assert.ok(rows.some(x=>x.film.tm===128216));
  assert.ok(rows.every(x=>!/winter|snow/i.test(x.thread)));
  const picks=R.pairings(C,get(592),available).slice(0,4);
  assert.equal(new Set(picks.map(x=>x.thread)).size,4);
  assert.match(picks.find(x=>x.film.tm===11644).note,/splice sound into evidence/);
  for (const id of ['snow','short','literary','monochrome']) {
    const cue=C.tags.find(t=>t.id===id).i;
    const make=tm=>({tm,tags:[cue],evidence:[1],g:[],d:[],m:[],th:[],rec:80});
    assert.equal(R.pairings({...C,films:[make(2)]},make(1),available).length,0);
  }
});

test('a neutral viewing is not praise, nor is an earlier positive rating after a rewatch',async()=>{
  const C=await catalogue;
  const reasons=(...entries)=>R.programme(C,entries.map(e=>({tm:592,...e})),available).map(s=>s.title);
  assert.equal(reasons({})[0],'Related Films');
  assert.equal(reasons({r:8})[0],'Because you rated');
  assert.equal(reasons({h:1,r:8})[0],'Because you liked');
  for (const title of reasons({r:2},{r:10,h:1})) assert.doesNotMatch(title,/Because|Recommended|Related/);
  assert.equal(R.profile(C,[{tm:592}]),null);
});

test('hidden films stay searchable, a softer signal penalises neighbours and undo restores the ranking',async()=>{
  const C=await catalogue;
  const prefs=mode=>R.feedback(C,{'cfg:rec:11644':mode});
  const profile=[{tm:592,h:1}];
  const picks=mode=>R.programme(C,profile,{seen:f=>f.tm===40882},prefs(mode));
  const ids=shelves=>shelves.flatMap(s=>s.rows.map(r=>r.film.tm));
  assert.equal(prefs('hide').penalty(get(592)),0);
  assert.ok(prefs('less').penalty(get(592))>prefs('less').penalty(get(18148)));
  const before=ids(picks(null));
  assert.ok(before.includes(11644));
  for (const mode of ['hide','less']) {
    const shelves=picks(mode), all=ids(shelves);
    assert.ok(!all.some(id=>[11644,592,40882].includes(id)));
    assert.equal(new Set(all).size,all.length);
    assert.equal(get(11644).t,'Blow Out');
    assert.ok(shelves.some(s=>s.title==='Something Different'));
    for (const s of shelves) assert.ok(s.rows.every(x=>x.thread && Number.isFinite(x.score)));
  }
  assert.deepEqual(ids(picks(null)),before);
});

test('catalogue titles can still be searched without a featured slot or forced pairing',async()=>{
  const C=await catalogue;
  for (const tm of [30017,43003]) {
    assert.ok(get(tm).tags.length);
    assert.equal(C.links.has(tm),false);
  }
  const cold=R.programme(C,[],available);
  assert.ok(!cold.some(s=>s.rows.some(({film})=>[30017,43003].includes(film.tm))));
});
