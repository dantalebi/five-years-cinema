const assert=require('node:assert/strict');
module.exports=async function geometry(p,width) {
  const result=await p.evaluate(async()=>{
    await document.fonts.ready;
    const pair=document.querySelector('.dx-pair');
    const long='Dr. Strangelove or: How I Learned to Stop Worrying and Love the Bomb';
    const edits=[];
    function stress(row) {
      if (!row) return;
      edits.push([row,row.innerHTML]);
      row.firstElementChild.textContent=long;
      row.lastElementChild.textContent='1964';
    }
    function measure(row) {
      const [title,year]=row.children;
      const baseline=el=>{
        const probe=document.createElement('i');
        probe.style.cssText='display:inline-block;width:0;height:0;vertical-align:baseline';
        el.prepend(probe);
        const y=probe.getBoundingClientRect().top;
        probe.remove();
        return y;
      };
      const range=document.createRange();
      range.selectNodeContents(year);
      const box=row.getBoundingClientRect();
      return [box.top,box.height,baseline(title),baseline(year),range.getClientRects().length];
    }
    const rows=()=>Array.from(pair.children,s=>Array.from(s.querySelectorAll('.dx-companion'),measure));
    const normal=rows();
    stress(pair.querySelector('.dx-companion'));
    stress(document.querySelector('.dx-focus .dx-companion'));
    const stressed=rows();
    const extra=Array.from(document.querySelectorAll('.dx-focus .dx-companion'),measure);
    const overflow=document.documentElement.scrollWidth>innerWidth;
    for(const [row,html] of edits) row.innerHTML=html;
    return {normal,stressed,extra,overflow};
  });
  console.log(width,JSON.stringify(result));
  assert(!result.overflow);
  for(const columns of [result.normal,result.stressed]){
    if(width>560) assert.deepEqual(columns[0],columns[1]);
    for(const row of columns.flat().concat(result.extra)){
      assert.equal(row[2],row[3]);
      assert.equal(row[4],1);
    }
  }
};
