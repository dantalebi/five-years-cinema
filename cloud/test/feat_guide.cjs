const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch();
 try {
  const p=await b.newPage({serviceWorkers:'block'});
  await p.route(/fonts\.g/,r=>r.abort());
  await p.goto('http://localhost:8790/about');
  await p.waitForSelector('.club-guide');
  for(const width of [320,390,768,1440]){
   await p.setViewportSize({width,height:844});
   await p.locator('summary').first().click();
   await p.locator('summary').first().focus();
   await p.keyboard.press('Enter');
   await p.evaluate(()=>document.querySelectorAll('details').forEach(d=>d.open=true));
   const boxes=await p.locator('.guide-rows').evaluateAll(rows=>rows.map(e=>{
    const {x,width}=e.getBoundingClientRect();return [x,width,e.scrollWidth-e.clientWidth];
   }));
   console.log(width,boxes[0]);
   assert.equal(boxes.length,6);
   assert.ok(await p.locator(".guide-rows summary").evaluateAll(items=>items.every(el=>el.offsetHeight>=44)));
   for(const [x,w,overflow] of boxes) assert.ok(x>=14 && w<=704 && Math.abs(2*x+w-width)<2 && overflow<=1);
   await p.evaluate(()=>{document.querySelectorAll('details').forEach((d,i)=>d.open=i===0);window.scrollTo(0,0)});
   if(process.env.OUT) await p.screenshot({path:process.env.OUT+'/guide-'+width+'.png'});
  }
  console.log('ALL PASSED');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
