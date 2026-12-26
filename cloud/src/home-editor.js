// Home is an owner workspace within Editorial. The API only accepts publication
// of a saved version. Local preview and edits never write to the reader endpoint.
function fxHomeEditor(CS, home, redraw, mode='home') {
  const channel = mode === 'channel';
  const scheduled = mode !== 'home';
  const path = channel ? '/channel' : scheduled ? '/in-focus' : '/home';
  const subject = channel ? 'Today’s Channel' : scheduled ? 'In Focus' : 'Home';
  const {esc, norm, find, img} = fxCat;
  const labels = {films:'Film selection', editorial:'Editorial', channel:'Today’s Channel'};
  const messages = {selection:channel ? 'Choose an opening film and one to nine other distinct films.' : 'Check the number of films and remove duplicates.',schedule:'Check the dates. The last day must not precede the first.',version:'Another editor saved a change. Reload curation before trying again.',
    image:'Choose a backdrop from this film.', 'image-service':'The backdrop could not be verified. Try again or choose automatic artwork.',
    'film-unavailable':'Remove or replace films missing from the catalogue.', publication:'A publication is unavailable. Remove it, then save again.',
    feature:'Choose a featured film before adding a headline or introduction.', channel:'Choose a current catalogue channel.',
    slow:'Too many changes. Please wait a moment.'};
  let state;
  const item = tm => find({tm});
  const name = tm => item(tm)?.t || 'Unavailable film';
  const button = (action, label, disabled = false, extra = '') =>
    `<button class="fx-btn" type="button" data-he="${action}" ${disabled?'disabled':''} ${extra}>${esc(label)}</button>`;
  function field(key, label, max, rows=0) {
    const value = esc(state.form[key] || '');
    return `<label class="fx-field"><span>${label}</span>${rows
      ? `<textarea dir="auto" name="${key}" maxlength="${max}" rows="${rows}">${value}</textarea>`
      : `<input dir="auto" name="${key}" maxlength="${max}" value="${value}">`}</label>`;
  }
  async function open() {
    const current = state = {message:'', busy:false, dirty:false, items:[], confirm:'', preview:false, pictures:[]};
    const result = await CS.editorialAdmin('GET',path);
    if (state !== current) return;
    if (!result.ok) { current.error = subject+' curation is unavailable. Check your access and try again.'; redraw(); return; }
    try {
      current.catalogue = await fxCat.load();
      // Same public pages and ordering as Editorial. No unpublished choices.
      for (let offset=0; !scheduled && offset<=10000 && current===state; offset+=20) {
        const page = await CS.editorial('?offset=' + offset);
        if (!page.ok) throw new Error();
        current.items.push(...page.j.items);
        if (!page.j.more) break;
      }
    } catch { current.error = 'The catalogue or publications could not load. Reload to try again.'; }
    if (state !== current) return;
    current.saved = result.j;
    current.form = structuredClone(result.j.draft || result.j.live || home.defaults());
    if (!scheduled) current.order = [...current.form.order, ...Object.keys(labels).filter(k=>!current.form.order.includes(k))];
    if (!scheduled) current.previewItems = () => current.form.articles.length ? current.form.articles.map(id=>current.items.find(i=>i.id===id)).filter(Boolean) : current.items.slice(0,3);
    redraw();
    pictures();
  }
  async function pictures() {
    const current = state, tm = current.form.film;
    current.pictures = [];
    if (!(tm>0)) return;
    current.pictures = null;
    const result = await Posters.images(tm).catch(()=>null);
    if (current !== state || tm !== current.form.film) return;
    current.pictures = result?.backdrops || [];
    const panel = document.querySelector('.he-art');
    if (panel) panel.innerHTML = art();
  }
  const framing = {x:50,y:42,mobileX:50,mobileY:45,zoom:100,mobileZoom:100};
  function cropStyle(form, mobile) {
    const x = Math.max(0, Math.min(100, Number(mobile ? form.mobileX : form.x) || 50));
    const y = Math.max(0, Math.min(100, Number(mobile ? form.mobileY : form.y) || 50));
    const z = Math.max(100, Math.min(250, Number(mobile ? form.mobileZoom : form.zoom) || 100));
    const pos = x+'% '+y+'%';
    return 'object-position:'+pos+';transform-origin:'+pos+';transform:scale('+(z/100)+')';
  }
  function art() {
    const {pictures,form} = state;
    if (!pictures) return '<p role="status">Loading backdrops…</p>';
    const path = form.image || pictures[0];
    const slider = (key,title,scale=false) => `<label>${title}<input type="range" min="${scale?100:0}" max="${scale?250:100}" name="${key}" value="${form[key]??100}"></label>`;
    return `<p>Backdrops from TMDB. Automatic uses the first available still.</p>
      <div class="he-thumbs">${button('auto','Automatic',false,`aria-pressed="${!form.image}"`)}
        ${pictures.map((p,i)=>`<button type="button" data-he="image" data-index="${i}" aria-label="Backdrop ${i+1}" aria-pressed="${p===form.image}"><img src="${img(p,'w300')}" loading="lazy" alt=""></button>`).join('')}</div>
      ${path ? `<div class="he-crops">${['Desktop','Mobile'].map((size,i)=>`<div>
        <div class="he-frame"><img src="${img(path,'w780')}" alt="${size} crop" style="${cropStyle(form,i)}"></div>
        ${slider(i?'mobileZoom':'zoom',size+' zoom (%)',true)}
        ${slider(i?'mobileX':'x',size+' horizontal')}${slider(i?'mobileY':'y',size+' vertical')}</div>`).join('')}</div>
        ${button('reset-frame','Reset framing')}
        ${form.image ? field('alt','Describe the selected still',200)+(scheduled ? field('caption','Still caption (optional)',180) : '')+field('imageCredit','Rights or image credit (optional)',160) : ''}` : '<p>No backdrop available. We’ll use the poster or film credits.</p>'}`;
  }
  function search(key, label) {
    return `<label class="fx-field"><span>${label}</span><input type="search" autocomplete="off" maxlength="120" data-search="${key}" aria-controls="he-${key}"></label>
      <div id="he-${key}" class="he-results" aria-live="polite"></div>`;
  }
  function results(key, q) {
    const tokens = norm(q).split(' ').filter(Boolean);
    if (q.trim().length<2 || !tokens.length) return '';
    const chosen = state.form;
    const found = state.catalogue.films.filter(f=>f.tm && tokens.every(t=>f.s.includes(t))
      && (!scheduled || key!=='pins' || (chosen.film!==f.tm && (channel || archiveKeys(state.catalogue,f).includes(chosen.channel))))
      && !(channel && key==='film' && chosen.pins.includes(f.tm)) && !(key==='films' && chosen.films.some(r=>r.tm===f.tm)) && !(key==='pins' && chosen.pins.includes(f.tm))).slice(0,8);
    return found.map(f=>button('add',f.t+' ('+f.y+')',false,`data-key="${key}" data-id="${f.tm}"`)).join('') || 'No matching films.';
  }
  function tools(key,i,length,label) {
    const attrs = `data-key="${key}" data-index="${i}"`;
    const control = (action,text,disabled) => button(action,text,disabled,`${attrs} aria-label="${text} · ${esc(label)}"`);
    return `<div class="he-tools">${control('up','Move up',i===0)}${control('down','Move down',i===length-1)}
      ${key==='order'?'':control('remove','Remove',false)}</div>`;
  }
  function list(key) {
    const rows = state.form[key];
    return `<ol>${rows.map((entry,i)=>{
      const label = key==='articles' ? state.items.find(r=>r.id===entry)?.title || 'Unavailable publication' : name(entry.tm || entry);
      return `<li><bdi>${esc(label)}</bdi>${tools(key,i,rows.length,label)}
        ${key==='films'?`<label class="fx-field"><span>Film note</span><textarea rows="2" maxlength="1200" data-note="${i}" dir="auto">${esc(entry.commentary)}</textarea></label>`:''}</li>`;
    }).join('')}</ol>`;
  }
  function scheduledFields(form) {
    const options=channel ? [] : InFocus.choices(state.catalogue,item(form.film));
    const date=(key,label)=>`<label class="fx-field">${label}<input type="date" name="${key}" value="${esc(form[key]||'')}"></label>`;
    const selection = channel ? `<section><h2>Programme films</h2>
      <p>The featured film opens the programme. Add one to nine more films in viewing order. Home controls section visibility and the fallback outside these dates.</p>
      ${list('pins')}${form.film && form.pins.length<9 ? search('pins','Add a programme film') : ''}</section>` :
      `<section><h2>Archive connection</h2>
      <label class="fx-field">Destination<select name="channel"><option value="">Choose a connection</option>
      ${options.map(c=>`<option value="${esc(c.key)}" ${form.channel===c.key?'selected':''}>${esc(c.kind+' · '+c.name)}</option>`).join('')}</select></label>
      <p>Choose up to four more films from this destination. Changing the lead or destination clears this list.</p>
      ${list('pins')}${form.channel && form.pins.length<4 ? search('pins','Add a related film') : ''}</section>`;
    return `${selection}
      <section><h2>Publication dates</h2><p>Both dates are inclusive, in UTC. Leave either open. Publishing replaces the previous selection immediately. ${channel ? 'Home’s fallback runs' : 'The automatic programme runs'} outside these dates.</p>
      ${date('start','First day')}${date('end','Last day')}</section>`;
  }
  function view() {
    if (!state) return '';
    const {error,form,preview,busy,confirm,message,saved,items,order,dirty} = state;
    const back = '<a class="fx-link fx-bk" href="/admin/editorial">Editorial management</a>';
    if (error || !form) return back + '<p role="status">' + esc(error || 'Loading curation…') + '</p>';
    if (preview) return `<div class="he-bar">${button('preview','Back to editing')}<span>Draft preview · Shared sections</span></div>
      ${channel ? home.channelPreview(form) : scheduled ? InFocus.render(InFocus.resolve(state.catalogue,form),home) : `<div class="hm-page">${home.preview(form, form.order.includes('editorial') ? state.previewItems() : [])}</div>`}`;
    return `<div class="he-wrap">${back}<h1 class="fx-h1">${subject} curation</h1>
      <p>${saved.live ? 'A selection is published or scheduled.' : channel ? 'Home’s fallback is active.' : 'Automatic selection is active.'} Changes stay private until you publish.</p>
      <form data-home-form><fieldset ${busy?'disabled':''}>
      <section><h2>Featured film</h2>
        ${form.film ? `<p><bdi>${esc(name(form.film))}</bdi> ${button('clear',scheduled?'Clear film':'Use daily film')}</p>` : channel ? '<p>Choose the opening film and its artwork.</p>' : scheduled ? '<p>Choose a film to see its archive connections.</p>' : '<p>The daily film comes from the catalogue. Choose a film to give it a headline and a still.</p>'}
        ${search('film',form.film?'Replace featured film':'Choose featured film')}
        ${form.film ? field('headline',channel?'Programme title':'Headline',100)+field('intro','Introduction',320,3)+'<div class="he-art">'+art()+'</div>' : ''}
      </section>
      ${scheduled ? scheduledFields(form) : `<section><h2>Film selection</h2>${field('title','Section title',80)}${list('films')}${form.films.length<6 ? search('films','Add a film to the selection') : ''}</section>
      <section><h2>Editorial</h2><p>Choose up to three published pieces. Leave the list empty to show the most recent.</p>
        ${list('articles')}${form.articles.length<3 ? `<label class="fx-field">Add a publication<select data-publication><option value="">Choose a publication</option>${items.filter(r=>!form.articles.includes(r.id)).map(r=>`<option value="${r.id}">${esc(r.title)} · ${esc(r.attribution)}</option>`).join('')}</select></label>` : ''}</section>
      <section><h2>Today’s Channel</h2><label class="fx-field">Channel<select name="channel"><option value="">Automatic · seasonal rotation</option>
        ${home.channels(state.catalogue).map(c=>`<option value="${esc(c.key)}" ${c.key===form.channel?'selected':''}>${esc(c.name)}</option>`).join('')}</select></label>
        <p><a href="/admin/editorial/channel">Schedule a programme</a> to override this fallback. Choose up to ten films to replace the automatic row. Films featured above are skipped. A mix from other channels appears as “Selected films”.</p>
        ${list('pins')}${form.pins.length<10 ? search('pins','Add a film to the channel') : ''}</section>
      <section><h2>Order and visibility</h2>${order.map((key,i)=>`<div><label><input type="checkbox" data-section="${key}" ${form.order.includes(key)?'checked':''}> ${labels[key]}</label>${tools('order',i,order.length,labels[key])}</div>`).join('')}</section>`}
      <div class="he-actions">${button('save','Save draft')}${button('preview','Preview')}${button('publish','Publish',dirty||!saved.draft)}
        ${saved.live?button('unpublish','Unpublish',dirty):''}</div>
      ${confirm ? `<div class="he-confirm"><p>${confirm==='publish'?'Replace the current '+subject+' selection with this saved draft?':'Return '+subject+' to its fallback? Your saved draft will remain private.'}</p>
        ${button('confirm','Confirm '+confirm)} ${button('cancel','Cancel')}</div>` : ''}
      </fieldset><p role="status" class="he-status">${esc(busy ? 'Saving…' : message || (dirty ? 'Unsaved changes' : ''))}</p></form></div>`;
  }
  function dirty() {
    state.dirty = true; state.message = ''; state.confirm = '';
    document.querySelectorAll('[data-he="publish"],[data-he="unpublish"]').forEach(b=>b.disabled=true);
    document.querySelector('.he-confirm')?.remove();
    const status = document.querySelector('.he-status');
    if (status) status.textContent = 'Unsaved changes';
  }
  function after(root) {
    if (state?.focus) {
      root.querySelector(state.focus)?.focus({preventScroll:true});
      state.focus = '';
    }
    const el = root.querySelector('[data-home-form]');
    if (!el) return;
    const form = state.form;
    el.oninput = ({target:t}) => {
      const key = t.dataset.search;
      if (key) { el.querySelector('#he-'+key).innerHTML = results(key,t.value); return; }
      dirty();
      if (scheduled && t.name==='channel') { form.channel=t.value; form.pins=[]; state.focus='[name=channel]'; redraw(); }
      else if (t.dataset.section) {
        const visible = new Set(form.order);
        if (t.checked) visible.add(t.dataset.section); else visible.delete(t.dataset.section);
        form.order = state.order.filter(k=>visible.has(k));
      } else if (t.dataset.note !== undefined) form.films[+t.dataset.note].commentary = t.value;
      else if (t.hasAttribute('data-publication') && t.value) { form.articles.push(+t.value); redraw(); }
      else if (t.type==='range') {
        form[t.name] = +t.value;
        el.querySelectorAll('.he-crops img').forEach((image,i)=>image.style.cssText = cropStyle(form,i));
      } else if (t.name) form[t.name] = t.value;
    };
    el.onkeydown = e => {
      if (e.key==='Enter' && e.target.dataset.search) {
        e.preventDefault(); el.querySelector('#he-'+e.target.dataset.search+' button')?.focus();
      }
    };
  }
  async function send(action) {
    const current = state;
    current.busy = true; current.confirm = ''; redraw();
    const result = await CS.editorialAdmin('POST',path,{action,version:current.saved.version,draft:action==='save'?current.form:undefined});
    if (state !== current) return;
    current.busy = false;
    current.focus = '[data-he="save"]';
    if (result.ok) {
      current.saved = result.j; current.dirty = false;
      current.message = {save:'Draft saved.',publish:subject+' published.',unpublish:subject+' unpublished.'}[action];
      if ((!scheduled || channel) && action !== 'save') home.refresh();
    } else current.message = messages[result.code] || 'Curation could not be saved. Check your connection and try again.';
    redraw();
  }
  function click(b) {
    const {he,key,index,id} = b.dataset;
    if (!he || !state?.form) return false;
    if (state.busy) return true;
    const form = state.form, i = +index;
    if (he==='preview') {
      if (!state.preview) state.editScroll = window.scrollY;
      state.preview=!state.preview; state.confirm='';
      window.scrollTo(0,0);
    }
    else if (he==='save') {send(he);return true;}
    else if (he==='publish' || he==='unpublish') {if (!state.dirty) state.confirm=he;}
    else if (he==='cancel') state.confirm='';
    else if (he==='confirm') {if (state.confirm && !state.dirty) send(state.confirm);return true;}
    else {
      dirty();
      if (he==='add' && key==='film' || he==='clear') {
        if (scheduled) {form.channel='';if (!channel) form.pins=[];form.caption='';}
        Object.assign(form,{film:+id||null,image:'',alt:'',headline:channel?form.headline:'',intro:channel?form.intro:'',imageCredit:'',...framing});
        pictures();
      } else if (he==='add') form[key].push(key==='films'?{tm:+id,commentary:''}:+id);
      else if (he==='image' || he==='auto') {form.image=he==='auto'?'':state.pictures[i];form.alt=''; form.imageCredit=''; if (scheduled) form.caption=''; Object.assign(form,framing);}
      else if (he==='reset-frame') {Object.assign(form,framing); state.focus='[data-he=reset-frame]';}
      else if (he==='remove') form[key].splice(i,1);
      else {
        const rows = key==='order'?state.order:form[key], j = i + (he==='up'?-1:1);
        [rows[i],rows[j]] = [rows[j],rows[i]];
        if (key==='order') form.order=rows.filter(k=>form.order.includes(k));
      }
    }
    if (he==='preview') state.focus='[data-he="preview"]';
    else if (he==='publish' || he==='unpublish') state.focus='[data-he="cancel"]';
    else if (he==='cancel') state.focus='[data-he="publish"]';
    else if (he==='add') state.focus=key==='film'?'[name="headline"]':key==='films'?'[data-note="'+(form.films.length-1)+'"]':'[data-search="pins"]';
    else if (he==='image' || he==='auto') state.focus='.he-thumbs [aria-pressed=true]';
    else if (he==='clear') state.focus='[data-search="film"]';
    else if (he==='up' || he==='down') {
      const row = i + (he==='up'?-1:1);
      state.focus='[data-key="'+key+'"][data-index="'+row+'"]:not(:disabled)';
    }
    redraw();
    if (he==='preview' && !state.preview) window.scrollTo(0,state.editScroll||0);
    return true;
  }
  return {id:channel?'channel-editor':scheduled?'focus-editor':'home-editor',hidden:true,label:{en:subject+' curation'},open,view,click,after,submit:()=>true,left(){state=null;}};
}
