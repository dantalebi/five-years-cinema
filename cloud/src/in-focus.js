// A feature points into the catalogue. It never supplies its own film metadata.
const InFocus = (() => {
  const {esc,find,norm} = fxCat;
  function choices(C,f) {
    if (!f) return [];
    return archiveKeys(C,f).map(key=>{
      const axis=key.split('/')[0], id=key.slice(axis.length+1);
      const group=C.groups.find(g=>g.id===id && axis===(g.kind==='period'?'era':'movement'));
      const theme=axis==='theme' && C.themes.find(t=>t.id===id);
      const tag=C.tags.find(t=>t.axis===axis && t.id===id);
      const name=group?.name || theme?.name || tag?.name ||
        (axis==='country' ? C.cnames[C.countries.indexOf(id)] : axis==='genre' ? C.gname[id] : id);
      const kind=({director:'Filmmaker',country:'World Cinema',theme:'Theme',genre:'Genre',era:'Era',movement:'Movement'})[axis] || C.axes[axis];
      const href=axis==='director' ? directorUrl(C,id) : '/discover/'+axis+'/'+
        (axis==='genre' ? norm(name).replace(/ /g,'-') : id.toLowerCase());
      return {key,axis,name,kind,href,desc:group?.desc || theme?.desc};
    });
  }
  function directorUrl(C,name) {
    const slug=fxNav.slug(name);
    return slug && C.dslug.indexOf(slug)===C.dirs.indexOf(name) ? fxNav.director(name)
      : '/discover/filmmaker/'+encodeURIComponent(name);
  }
  let rotation;
  function automatic(C) {
    const day=Math.floor(Date.now()/86400000);
    if (rotation?.C===C && rotation.day===day) return rotation.value;
    const types=['director','movement','theme','era','country','genre','form'];
    const ranked=C.films.filter(f=>f.tm>0).sort((a,b)=>b.rec-a.rec);
    for (let i=0;i<types.length;i++) {
      const axis=types[(day+i)%types.length];
      const match={director:f=>f.d.length,country:f=>f.c.length,theme:f=>f.th.length,
        genre:f=>f.g.length,form:f=>f.tags.some(k=>C.tags[k].axis==='form'),
        movement:f=>f.m.some(k=>C.groups[k].kind==='movement'),era:f=>f.m.some(k=>C.groups[k].kind==='period')}[axis];
      const pool=ranked.filter(match).slice(0,100);
      if (!pool.length) continue;
      const film=pool[day%pool.length];
      const choice=choices(C,film).find(c=>c.axis===axis);
      if (!choice) continue;
      const pins=[];
      for (const other of pool) {
        if (other!==film && archiveKeys(C,other).includes(choice.key)) pins.push(other.tm);
        if (pins.length===2) break;
      }
      const value={film:film.tm,channel:choice.key,pins};
      rotation={C,day,value};
      return value;
    }
  }
  function resolve(C,form) {
    const film=find({tm:form?.film});
    const choice=choices(C,film).find(c=>c.key===form.channel);
    if (!choice) return null;
    const pins=form.pins.map(tm=>find({tm})).filter(f=>f && archiveKeys(C,f).includes(choice.key));
    return {film,choice,pins,form};
  }
  function render(feature,home) {
    if (!feature) return '<p>Choose a film and an archive connection to preview In Focus.</p>';
    const {film,choice,pins,form}=feature;
    return `<article class="hm-page dx-focus"><div class="hm-lead">${home.frame(film,form,true)}</div>
      <div><small class="hm-kicker">${esc(choice.kind)}</small>
      <h3><a data-app href="${esc(choice.href)}">${esc(form.headline || choice.name)}</a></h3>
      ${form.intro || choice.desc ? '<p>'+esc(form.intro || choice.desc)+'</p>' : ''}
      ${pins.map(f=>`<a class="dx-companion" data-app href="${esc(fxNav.film(f))}"><span>${esc(f.t)}</span><small>${f.y||''}</small></a>`).join('')}
      <a class="hm-more" data-app href="${esc(choice.href)}">Explore ${esc(choice.name)} →</a></div></article>`;
  }
  return {choices,automatic,resolve,render,directorUrl};
})();
