// Keep the unfinished hand outside the app root so background sync cannot
// discard a choice or move keyboard focus. Only Save writes any answers.
function firstTake(onSaved) {
  const account=CloudSync.me()?.username;
  if (!account || document.querySelector('.first-take')) return;
  const {FIRST,DAILY,answers}=Personal, esc=fxCat.esc;
  const dialog=document.createElement('dialog');
  dialog.className='first-take';
  dialog.setAttribute('aria-labelledby','take-title');
  dialog.innerHTML=`<div class="fx" dir="ltr">
    <div class="take-bar"><h2 id="take-title">First Take</h2><button class="fx-link" data-action="skip">Skip</button></div>
    <div class="take-body"><span role="status">Loading films…</span></div></div>`;
  const body=dialog.querySelector('.take-body');
  let cards=[], i=0, start=null;
  const edits=new Map();
  const keys=()=>Object.keys(Store.data).filter(k=>k.startsWith(FIRST));
  function draw() {
    const f=cards[i], C=fxCat.get(), key=FIRST+f.tm;
    const value=edits.has(key)?edits.get(key):Store.data[key];
    body.innerHTML=`<div class="take-film">
        ${fxCat.poster(f,'w185')}
        <div><small id="take-step">${i+1} of ${cards.length}</small>
        <h3 tabindex="-1" aria-describedby="take-step take-credit">${esc(f.t)}</h3>
        <p id="take-credit">${esc(f.d.map(d=>C.dirs[d]).join(', '))} · ${f.y}</p></div></div>
      <p class="fx-muted">Swipe left for disliked or right for liked. “Haven’t seen it” is neutral.</p>
      <div class="take-answers">${Object.entries(answers).map(([v,label])=>
        `<button class="fx-btn" data-v="${v}" aria-pressed="${v===value}">${label}</button>`).join('')}</div>
      <div class="take-bar"><button class="fx-link" data-action="back" ${i?'':'disabled'}>Back</button>
        ${value?'<button class="fx-link" data-action="clear">Clear answer</button>':''}
        ${i+1<cards.length?'<button class="fx-link" data-action="next">Next</button>':''}</div>
      <p class="fx-muted">Private to you. These choices guide Tonight without changing your Diary or Watchlist.</p>
      <div class="take-bar"><button class="fx-btn primary" data-action="save">Save choices</button>
      ${keys().length?'<button class="fx-link" data-action="reset">Reset First Take</button>':''}</div>`;
    body.querySelector('h3').focus();
  }
  function answer(v) {
    edits.set(FIRST+cards[i].tm,v);
    const last=v && i===cards.length-1;
    if (v && !last) i++;
    draw();
    if (last) body.querySelector('[data-action=save]').focus();
  }
  function save(reset) {
    if (CloudSync.me()?.username!==account) return dialog.close();
    if (reset) {
      if (!confirm('Clear your First Take answers and refresh Tonight? Your library, hidden films and daily limit will stay the same.')) return;
      for (const k of keys()) Store.set(k,null);
      const r=Personal.record(Store.data,Personal.localDay());
      if (r.tm) Store.set(DAILY,Personal.retire(r));
    } else for (const [k,v] of edits) Store.set(k,v);
    dialog.close();
    if (onSaved) onSaved();
    else fxOSD(reset?'First Take reset':'Choices saved');
  }
  dialog.onclick=e=>{
    const button=e.target.closest('button');
    if (!button) return;
    const {v,action}=button.dataset;
    if (v) return answer(v);
    if (action==='skip') dialog.close();
    if (action==='clear') answer(null);
    if (action==='back' && i>0) { i--; draw(); }
    if (action==='next' && i+1<cards.length) { i++; draw(); }
    if (action==='save' || action==='reset') save(action==='reset');
  };
  body.onpointerdown=e=>{
    if (!e.isPrimary || !e.target.closest('.take-film')) return;
    start={x:e.clientX,y:e.clientY,id:e.pointerId};
    body.setPointerCapture(e.pointerId);
  };
  body.onpointercancel=()=>{ start=null; };
  body.onpointerup=e=>{
    if (!start || e.pointerId!==start.id) return;
    const dx=e.clientX-start.x, dy=e.clientY-start.y;
    start=null;
    if (Math.abs(dx)>55 && Math.abs(dx)>Math.abs(dy)*1.5) answer(dx>0?'like':'dislike');
  };
  dialog.onclose=()=>{
    fxNav.unmodal('first-take');
    dialog.remove();
    document.querySelector('[data-first-take]')?.focus({preventScroll:true});
  };
  document.body.append(dialog);
  dialog.showModal();
  fxNav.modal('first-take',()=>dialog.close());
  fxCat.load().then(()=>{
    if (!dialog.open) return;
    cards=Personal.starters(account);
    if (cards.length) draw();
    else body.textContent='No cards are available right now. Try again later from Profile.';
  },()=>{ body.textContent='The catalogue is unavailable. You can try later from Profile.'; });
}
