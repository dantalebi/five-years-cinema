function openMenu(){
  menu.innerHTML=`<div class="bar"><h2>Collections</h2><button data-done>Close</button></div>
    ${['after','guest'].map(k=>`<button data-set="${k}" class="set"><span>${k==='after'?'The Shelf':'Guest Picks · Mina'}</span><b>${esc(sets[k].title)}</b><span>${sets[k].films.length} films &nbsp; →</span></button>`).join('')}
    <p>Mina and her notes are fictional examples. Fronts use catalogue poster links. Missing images show the title.</p>
    <details><summary>Local review tools</summary>
      <p>Try the same shelf with larger catalogue samples.</p>
      <button data-set="test30">30 films →</button><button data-set="test50">50 films →</button>
    </details>`;
  lock(menu);
}
$('#collections').onclick=openMenu;
menu.onclick=e=>{
  const target=e.target.closest('button');
  if(!target)return;
  unlock(menu);
  if(target.dataset.set)choose(target.dataset.set);
};
menu.oncancel=e=>{e.preventDefault();unlock(menu)};
function choose(k){
  if(!list)positions.set(key,pageY());
  key=k;collection=sets[k];list=false;
  render(positions.get(k)??(remember('opened-'+k)?'shelf':0));
}
