const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const catalogue=require('../catalog/dist/catalog.json');
function script(name,expression,globals) {
  return vm.runInNewContext(fs.readFileSync(require.resolve('../src/'+name+'.js'),'utf8')+';'+expression,globals);
}
const fxCat=global.fxCat=script('catalog','fxCat',{
  document:{addEventListener(){}},
  fetch:async()=>({ok:true,status:200,headers:{get:()=> 'application/json'},json:async()=>catalogue})
});
const Programmes=global.Programmes=script('programmes','Programmes',{fxCat});
const Repertory=global.Repertory=require('../src/recommender.js');
const P=require('../src/personal.js');
const ready=fxCat.load();
const day='2026-03-08', film=tm=>fxCat.find({tm});
const nobody={seen:()=>false,wl:()=>false};
Repertory.history=()=>[];

test('eight distinct, repeatable starters vary across members and span eras and traditions',async()=>{
  await ready;
  const ids=u=>P.starters(u).map(f=>f.tm);
  assert.notDeepEqual(ids('nora'),ids('luis'));
  assert.deepEqual(ids('nora'),ids('nora'));
  for (let i=0;i<60;i++) {
    const cards=P.starters('member'+i);
    assert.equal(new Set(cards.map(f=>f.tm)).size,8);
    assert.ok(new Set(cards.map(f=>f.lang)).size>=4);
    assert.ok(cards.some(f=>f.y<=1960) && cards.some(f=>f.y>=1990));
  }
});

test('local dates change at midnight across offsets, leap day and both DST transitions',()=>{
  const zone=process.env.TZ;
  try {
    for (const [tz,instant,expected] of [
      ['America/New_York','2026-03-08T04:59:59Z','2026-03-07'],
      ['America/New_York','2026-03-08T05:00:00Z','2026-03-08'],
      ['America/New_York','2026-03-09T04:00:00Z','2026-03-09'],
      ['America/New_York','2026-11-01T05:30:00Z','2026-11-01'],
      ['America/New_York','2026-11-01T06:30:00Z','2026-11-01'],
      ['Asia/Tehran','2024-02-28T20:30:00Z','2024-02-29'],
      ['Pacific/Kiritimati','2026-12-31T10:00:00Z','2027-01-01']
    ]) {
      process.env.TZ=tz;
      assert.equal(P.localDay(new Date(instant)),expected);
    }
  } finally { if (zone) process.env.TZ=zone; else delete process.env.TZ; }
});

test('cold starts rotate distinct directors, including Underseen, without invented praise',async()=>{
  const C=await ready;
  const picks=new Set(), directors=new Set(), bands=new Set();
  for (let i=10;i<18;i++) {
    const r=P.select(C,nobody,{},'jo','2026-03-'+i);
    const f=film(r.tm);
    assert.ok(!picks.has(r.tm) && !directors.has(f.d[0]));
    picks.add(r.tm); directors.add(f.d[0]);
    bands.add(!!(f.l & 1<<C.lenses.find(l=>l.id==='gems').i));
    const text=P.detail(C,f,nobody,{},[],Programmes.notes);
    assert.doesNotMatch(text,/You liked|You gave|interested in|your Watchlist/);
    assert.ok(text.length>20);
  }
  assert.equal(bands.size,2);
  assert.deepEqual(P.select(C,nobody,{},'jo',day),P.select(C,nobody,{'cfg:first:592':'unseen'},'jo',day));
});

test('an interest is eligible, never praise. A rewatch overrides an older like',async()=>{
  const C=await ready, f=film(592), pair=film(11644);
  const data={'cfg:first:592':'interested'};
  assert.ok(P.eligible(f,nobody,data));
  assert.match(P.taste(C,data,[])(f).note,/Interested/);
  assert.doesNotMatch(P.taste(C,data,[])(pair).note,/liked|rated/i);
  for (const answer of ['like','dislike']) {
    data['cfg:first:592']=answer;
    assert.ok(!P.eligible(f,nobody,data));
    assert.equal(P.taste(C,data,[{tm:592},{tm:592,h:1}])(pair).note,'');
  }
  assert.ok(P.taste(C,data,[])(pair).score<0);
  assert.match(P.taste(C,{},[{tm:592,r:9}])(pair).note,/splice sound into evidence/);
  assert.equal(P.taste(C,{'cfg:first:329':'like'},[])(film(11104)).note,'');
  const bridge=P.taste(C,{'cfg:first:25538':'like'},[])(film(56616));
  assert.equal(bridge.familiar,false);
  assert.match(bridge.note,/Yi Yi.*Static Frames/);
});

test('daily pick locks, Watchlist and discovery alternate, replacements stop at three',async()=>{
  const C=await ready, history=[{tm:25538,h:1}];
  const watch=new Set([348,603,567,592,129,47324,5801]);
  const mk={seen:f=>f.tm===25538,wl:f=>watch.has(f.tm)};
  const data={'cfg:rec:348':'hide','cfg:rec:603':'less','cfg:first:567':'dislike'};
  const initial=structuredClone(data);
  const pick=another=>P.select(C,mk,data,'sam',day,129,another);
  const previous=new Set(), directors=new Set();
  Repertory.history=()=>history;
  try {
    let last;
    for (let i=0;i<=3;i++) {
      const r=pick(i>0), f=film(r.tm);
      assert.equal(r.used,i);
      assert.ok(![348,603,567,25538,129].includes(r.tm));
      assert.ok(!previous.has(r.tm) && !f.d.some(d=>directors.has(d)));
      if (i) assert.notEqual(mk.wl(f),last);
      else assert.deepEqual(data,initial);
      previous.add(r.tm); f.d.forEach(d=>directors.add(d)); last=mk.wl(f);
      data[P.DAILY]=r;
      assert.equal(pick(false),r);
      assert.deepEqual(P.select(C,nobody,structuredClone(data),'sam',day,129),r);
    }
    const current=data[P.DAILY];
    assert.equal(pick(true),current);
    data['cfg:rec:'+current.tm]='hide';
    const free=pick(false);
    assert.equal(free.used,3);
    assert.ok(!previous.has(free.tm));
    data[P.DAILY]=free;
    mk.seen=f=>f.tm===free.tm || f.tm===25538;
    const watched=pick(false);
    assert.equal(watched.used,3);
    assert.notEqual(watched.tm,free.tm);
    const tomorrow=P.select(C,mk,data,'sam','2026-03-09',129);
    assert.equal(tomorrow.used,0);
    assert.deepEqual(tomorrow.omit,[]);
  } finally { Repertory.history=()=>[]; }
});

test('invalid synced state and exhausted candidates never reintroduce a seen film',async()=>{
  const C=await ready;
  const malformed={[P.DAILY]:{date:day,tm:592,used:-3,omit:'bad'}};
  const r=P.select(C,{...nobody,seen:()=>true},malformed,'lee',day);
  assert.deepEqual(r,{date:day,tm:0,used:0,omit:[]});
  const only={...nobody,seen:f=>f.tm!==592};
  const one=P.select(C,only,{},'lee',day);
  assert.equal(one.tm,592);
  assert.equal(P.select(C,only,{[P.DAILY]:one},'lee',day,0,true),one);
});

test('Tonight avoids programme films on new draws and keeps an existing choice',async()=>{
  const C=await ready;
  const old=P.select(C,nobody,{},'jo',day);
  const channel=new Set([old.tm]);
  assert.notEqual(P.select(C,nobody,{},'jo',day,null,false,channel).tm,old.tm);
  assert.equal(P.select(C,nobody,{[P.DAILY]:old},'jo',day,null,false,channel),old);
});
