// The same explanation and controls on a film and in Discover. Keep the
// viewer's reaction in their private store, never in the public diary.
const Recommendations = (() => {
  const esc = fxCat.esc;
  function tags(C,f) {
    const groups = Object.entries(C.axes).map(([axis,label])=>{
      const links = f.tags.map((id,j)=>{
        const tag = C.tags[id];
        if (tag.axis!==axis || f.evidence[j]===0) return '';
        return `<a class="dx-chip" href="/discover/${axis}/${esc(tag.id)}" data-app>${esc(tag.name)}</a>`;
      }).join('');
      return links ? `<div><dt>${esc(label)}</dt><dd class="dx-chips">${links}</dd></div>` : '';
    }).join('');
    return groups ? `<details class="rc-tags"><summary>Explore by theme and style</summary><dl>${groups}</dl></details>` : '';
  }
  // Keep the open explanation across an unrelated sync redraw.
  const expanded = new Set();
  function explanation(why,reason,title=fxCat.find({tm:+why}).t) {
    return `<h3>${esc(title)}</h3><p>${esc(reason)}</p>
          <div class="rc-actions"><button type="button" data-rec="hide" data-id="${+why}">Not interested</button>
          <button type="button" data-rec="less" data-id="${+why}">Show me less like this</button></div>`;
  }
  function tonight(C,f,mk) {
    if (!f || Personal.record(Store.data,Personal.localDay()).tm!==f.tm ||
        !Personal.eligible(f,mk,Store.data)) return '';
    const why=Personal.detail(C,f,mk,Store.data,Repertory.history(),Programmes.notes);
    return `<section class="fx-card rc-tonight">${explanation(f.tm,why,'Tonight')}</section>`;
  }
  function shelf(title,rows,mk,ref) {
    let details = '';
    if (!rows.length) return '';
    const heading=esc(title)+(ref ? (title==='Related Films'?' · ':' ')+
      `<a data-app href="${esc(fxNav.film(ref))}"><i>${esc(ref.t)}</i></a>`+(title==='Because you rated'?' highly':'') : '');
    return `<section class="fx-card dx-sec rc-shelf"><h2>${heading}</h2>
      <ul class="dx-row film-gallery" tabindex="0" aria-label="${esc(title)}">${rows.map(({film,thread,note})=>{
        const why = note || 'A connection with '+(ref?.t || 'this film')+' — '+thread+'.';
        const active=expanded.has(String(film.tm));
        if (active) details=explanation(film.tm,why);
        const control=`<button type="button" class="pair-thread" data-why="${film.tm}" aria-expanded="${active}"
          aria-label="Why this film? ${esc(film.t)}" data-reason="${esc(why)}">${esc(thread)}<span aria-hidden="true"></span></button>`;
        return fxCat.cell(film,mk).replace('</li>',control+'</li>');
      }).join('')}</ul><div class="rc-reason" ${details?'role="region" aria-label="Why this film?" tabindex="-1"':'hidden'}>${details}</div></section>`;
  }
  function doubleFeature(C,f,paired) {
    const pair = C.links.get(f.tm);
    if (!pair) return '';
    for (const [tm,{note}] of pair) {
      const film=fxCat.find({tm});
      if (!film || Store.data['cfg:rec:'+tm]) continue;
      paired.add(tm);
      return `<article class="rc-note"><span class="fx-eye">Double Feature</span>
        <h3><a data-app href="${esc(fxNav.film(film))}">${esc(film.t)} <span>${film.y}</span></a></h3>
        <p>${esc(note)}</p></article>`;
    }
    return '';
  }
  // The sync status can redraw the page immediately after a preference changes.
  // Render the acknowledgement with the shelf until the viewer leaves it.
  let pending = null;
  function undo(index = 0) {
    if (!pending || pending.index !== index || pending.url !== location.href ||
        Store.data['cfg:rec:'+pending.id] !== pending.mode) return '';
    return `<div class="rc-undo" role="status"><span>${pending.mode==='less'?'You’ll see fewer similar films.':'Film hidden from recommendations.'}</span>
      <button type="button" class="fx-link" data-rec="restore" data-id="${pending.id}">Undo</button></div>`;
  }
  function clearUndo() { pending = null; expanded.clear(); }
  function selections(C,mk,prefs) {
    const sections=Repertory.programme(C,Repertory.history(),mk,prefs);
    if (!sections.length) {
      const rows=[];
      for (const film of [...C.films].sort((a,b)=>b.rec-a.rec)) {
        if (film.tm<=0 || prefs.hidden.has(film.tm) || mk.seen(film)) continue;
        rows.push({film,thread:'From the archive',note:'Selected by catalogue ranking, which combines ratings, reach, votes and poll results.'});
        if (rows.length===6) break;
      }
      if (rows.length) sections.push({title:'From the archive',rows});
    }
    return sections;
  }
  function forYou(C,mk) {
    const prefs=Repertory.feedback(C);
    const sections=selections(C,mk,prefs);
    const rows=sections.map(s=>shelf(s.title,s.rows,mk,s.ref));
    if (pending) rows.splice(pending.index,0,undo(pending.index));
    const content=rows.join('');
    const manage = [...prefs.hidden].map(([tm,mode])=>{
      const f=fxCat.find({tm});
      return `<li><span>${esc(f?.t || 'Film #'+tm)} <small>${mode==='less'?'Show me less like this':'Not interested'}</small></span>
        <button type="button" class="fx-link" data-rec="restore" data-id="${tm}">Restore</button></li>`;
    }).join('');
    const intro = sections.some(s=>['Staff Picks','From the archive'].includes(s.title)) || !sections.length ?
      '<p class="fx-muted">Like a film or give it four stars to get personal recommendations.</p>' : '';
    const guide='<details class="rc-tags rc-guide"><summary>How these picks work</summary><p>Select a reason beneath a poster to see what connects the films. Likes and high ratings guide your picks. An unrated viewing only suggests related films.</p><p>“Not interested” hides that film. “Show me less like this” also lowers the chances of similar picks. You can restore either choice below.</p></details>';
    return intro + content + guide + (manage ? `<details class="rc-tags rc-manage"><summary>Manage hidden films</summary><ul>${manage}</ul></details>` : '');
  }

  function click(b,refresh) {
    const {why,rec,id}=b.dataset;
    if (why) {
      const shelf=b.closest('.rc-shelf'), panel=shelf.querySelector('.rc-reason');
      const open=b.getAttribute('aria-expanded')==='true';
      for (const btn of shelf.querySelectorAll('[data-why]')) { expanded.delete(btn.dataset.why); btn.setAttribute('aria-expanded','false'); }
      panel.hidden=open;
      if (!open) {
        expanded.add(why);
        b.setAttribute('aria-expanded','true');
        panel.innerHTML=explanation(why,b.dataset.reason);
        panel.setAttribute('role','region');
        panel.setAttribute('aria-label','Why this film?');
        panel.tabIndex=-1;
        panel.focus({preventScroll:true});
        panel.scrollIntoView({block:'nearest'});
      }
      return true;
    }
    if (!['hide','less','restore'].includes(rec) || !(+id>0)) return false;
    expanded.delete(id);
    const key='cfg:rec:'+id;
    const shelfIndex=[...document.querySelectorAll('.rc-shelf')].indexOf(b.closest('.rc-shelf'));
    const manage=b.closest('.rc-manage');
    pending = rec==='restore' ? null : {index:Math.max(0,shelfIndex), url:location.href, mode:rec, id:+id};
    Store.set(key,rec==='restore'?null:rec);
    refresh();
    if (manage) {
      const updated=document.querySelector('.rc-manage');
      if (updated) { updated.open=true; updated.querySelector('summary').focus(); }
    }
    if (rec==='restore' && !manage) document.querySelector('[data-why="'+id+'"]')?.focus();
    if (pending) document.querySelector('.rc-undo button')?.focus();
    return true;
  }
  return {tags,shelf,tonight,forYou,selections,click,doubleFeature,undo,clearUndo};
})();
