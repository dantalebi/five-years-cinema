// Search is a layer over the current screen. It can also pick a film for a screening.
function fxSearch(onPick) {
  const U = fxCat, esc = U.esc, dialog = document.createElement('dialog');
  dialog.className = 'fx search-box';
  dialog.dir = 'ltr';
  dialog.setAttribute('aria-label','Search');
  dialog.innerHTML = `<div class="search-bar"><input aria-label="Search films and directors" placeholder="${onPick?'Find a film':'Films and directors'}" type="search" dir="auto" autocomplete="off" autofocus maxlength="120">
    <button class="fx-link" type="button" data-cancel>Cancel</button></div><div class="find-list" aria-live="polite"></div>`;
  const input = dialog.querySelector('input'), results = dialog.querySelector('.find-list');
  let timer, generation = 0, films = [];
  function close(back) {
    clearTimeout(timer);
    ++generation;
    dialog.close();
    dialog.remove();
    if (!back) fxNav.unmodal('search');
  }
  function draw(extra = [], waiting = false, people = []) {
    const q = U.norm(input.value), C = U.get();
    if (!q) {
      results.innerHTML = onPick ? '' : '<a href="/activity/people" class="find-member">Find members <span>→</span></a>';
      return;
    }
    const match = f => U.norm(f.t) === q ? 0 : U.norm(f.t).startsWith(q) ? 1 : 2;
    films = (C?.films || []).filter(f => (!onPick || f.tm>0) && f.s.includes(q))
      .map(f=>({f,rank:match(f)})).sort((a,b)=>a.rank-b.rank || b.f.rec-a.f.rec).slice(0,16).map(x=>x.f);
    const dirs = onPick ? [] : (C?.dirs || []).filter(n=>U.norm(n).includes(q) && fxNav.slug(n)).slice(0,4);
    for (const person of people) {
      if (dirs.length>=4) break;
      if (person.known_for_department==='Directing' && person.name && fxNav.slug(person.name) && !dirs.includes(person.name)) dirs.push(person.name);
    }
    const ids = new Set(films.map(f=>f.tm));
    for (const f of extra) if (!ids.has(f.id)) films.push({tm:f.id,t:f.t,y:f.y,p:f.p});
    const show = f => {
      const text = U.poster(f,'w92')+`<span><b dir="auto">${esc(f.t)}</b> ${f.y || ''}<small>${esc(f.d?.map(i=>C.dirs[i]).join(', ') || '')}</small></span>`;
      return onPick ? `<button type="button" data-pick="${f.tm}">${text}</button>` : `<a href="${esc(fxNav.film(f))}">${text}</a>`;
    };
    results.innerHTML = dirs.map(n=>`<a class="find-dir" href="${esc(fxNav.director(n))}"><b dir="auto">${esc(n)}</b> Director</a>`).join('') +
      films.map(show).join('') + (waiting ? '<p>Searching…</p>' : films.length || dirs.length ? '' : '<p>No matches. Try another title or spelling.</p>');
  }
  function update() {
    clearTimeout(timer);
    const q = input.value.trim(), id = ++generation;
    draw([],q.length>=2);
    if (q.length>=2) timer = setTimeout(async()=>{
      const remote = !onPick && q.length>=3 && !results.querySelector('.find-dir');
      const [extra,people] = await Promise.all([
        Posters.search(q).catch(()=>[]),
        remote ? fetch('/api/tmdb/search/person?query='+encodeURIComponent(q)+'&include_adult=false&language=en-US')
          .then(r=>r.ok?r.json():null).then(j=>j?.results||[]).catch(()=>[]) : []
      ]);
      if (generation===id) draw(extra,false,people);
    },320);
  }
  dialog.addEventListener('keydown',e=>{
    if (e.key==='Escape') { e.preventDefault(); e.stopPropagation(); close(); }
  });
  dialog.addEventListener('cancel',e=>{e.preventDefault(); close();});
  dialog.addEventListener('click',e=>{
    if (e.target===dialog || e.target.closest('[data-cancel]')) return close();
    const btn = e.target.closest('[data-pick]');
    if (btn) {
      const f = films.find(f=>f.tm===+btn.dataset.pick);
      close();
      if (f) onPick(f);
    }
    const a = e.target.closest('a');
    if (a && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
      e.preventDefault();
      close(true);
      fxNav.open(a.getAttribute('href'));
    }
  });
  input.addEventListener('input',update);
  document.body.appendChild(dialog);
  fxNav.modal('search',()=>close(true));
  dialog.showModal();
  draw();
  if (!U.get()) U.load().then(()=>{ if (dialog.open) update(); },()=>{});
}
