// Draft changes stay local unless an owner explicitly publishes one reviewed jacket.
let draft,changes,tm,mode,backView;
let level='global';
const draftId=()=>level==='local'?localId(tm):tm;
const globalEdition=()=>changes.get(tm)||sharedEdits.get(tm)||(bindings[tm]?original(library[tm]):defaults(library[tm]));
const current=()=>level==='global'?globalEdition():
  (changes.has(localId(tm))?changes.get(localId(tm)):localEdits.get(localId(tm)))||globalEdition();
const choices=new Map();
async function variants(id){
  if(!app?.owner||id<1||choices.has(id))return;
  choices.set(id,[]);
  try{
    const result=await app.images(id);
    choices.set(id,result.posters.filter(validPoster));
  }catch{choices.delete(id)}
  if(workshop.open&&tm===id&&mode==='Jacket')paintChoices();
}
function paintChoices(){
  const target=$('#posters');
  if(!target)return;
  const e=current(),f=library[tm];
  const paths=[...new Set([f.poster,...(choices.get(tm)||[]),e.poster].filter(validPoster))];
  target.replaceChildren();
  for(const [index,path] of paths.entries()){
    const btn=document.createElement('button');
    const caption=path===f.poster?'Catalogue':'Poster '+(index+1);
    btn.setAttribute('aria-label',caption);
    btn.setAttribute('aria-pressed',String(path===e.poster));
    const img=new Image();
    img.alt='';img.loading='lazy';img.referrerPolicy='no-referrer';
    img.onerror=()=>{img.remove();btn.classList.add('missing')};
    img.src=posterUrl(path,'w154');
    btn.append(img,caption);
    btn.onclick=()=>{
      changes.set(draftId(),{...current(),front:'Curated',poster:path,credit:'',zoom:100,x:50,y:50});
      backView=false;fields('#posters [aria-pressed=true]');
    };
    target.append(btn);
  }
  const back=$('#rear');
  back.innerHTML='<option value="Credits">Credits</option>'+paths.map((path,i)=>'<option value="'+esc(path)+'">Poster '+(i+1)+'</option>').join('');
  back.value=e.back;
  $('#source').textContent=paths.length?'TMDB · '+(e.poster===f.poster?'Catalogue selection':'Alternate poster')+' · '+(e.credit||'Credit and use rights unconfirmed.'):'No catalogue image available.';
  $('#availability').textContent=!app?'Additional posters use the signed-in TVC15 image picker.':
    paths.length>1?'Choose a poster to preview it.':'No additional posters loaded.';
}
const filmOptions=(ids,chosen)=>ids.map(id=>'<option value="'+id+'" '+(id===chosen?'selected':'')+'>'+esc(library[id].title)+'</option>').join('');
function openEditor(){
  draft=structuredClone(collection);
  changes=new Map();level='global';
  tm=draft.films[list?0:Math.max(active,0)].tm;
  mode='Jacket';backView=false;
  workshop.innerHTML=`
    <div class="bar"><h2>Curate</h2><button id="cancel" autofocus>Cancel</button></div>
    <div class="editing"><div class="proof">
      <div id="mock"></div><div id="strip"></div>
      <button id="reverse">Turn over</button>
    </div><div class="settings">
      <div id="modes"><button>Jacket</button><button>Collection</button></div>
      <div id="fields"></div>
    </div></div>
    <div class="apply"><small>${app?'Preview changes stay local unless you publish a jacket.':'Local preview only. Reload to discard edits.'}</small><button id="apply">Preview on shelf →</button></div>`;
  $('#cancel').onclick=cancelEditor;
  $('#apply').onclick=()=>{
    changes.forEach((value,k)=>{
      const map=typeof k==='number'?sharedEdits:localEdits;
      if(value)map.set(k,value);else map.delete(k);
    });
    collection=sets[key]=draft;
    const pos=mode==='Collection'?0:pageY();
    if(mode==='Collection')list=false;
    published=false;cancelEditor();render(pos);
  };
  $('#reverse').onclick=()=>{backView=!backView;proof()};
  for(const button of workshop.querySelectorAll('#modes button')){
    button.onclick=()=>{mode=button.textContent;fields()};
  }
  fields();lock(workshop);
}
function cancelEditor(){
  unlock(workshop);workshop.replaceChildren();draft=null;changes=null;
  if(app&&published){published=false;render(pageY())}
}
workshop.oncancel=e=>{e.preventDefault();cancelEditor()};
$('#edit').onclick=openEditor;
function proof(){
  const e=current(),book=jacket(tm,false,e,true);
  book.style.transform=backView?'perspective(3em) rotateY(193deg)':'perspective(3em) rotateY(17deg) rotateZ(-2deg)';
  $('#mock').replaceChildren(book);
  $('#strip').replaceChildren(jacket(tm,true,e));
  $('#reverse').textContent=backView?'Show front':'Turn over';
}
function selectField(label,k,options,value){
  return `<label>${label}<select data-setting="${k}">${options.map(o=>'<option '+(o===value?'selected':'')+'>'+o+'</option>').join('')}</select></label>`;
}
function slider(label,k,lo,hi,value){
  return `<label>${label}<input type="range" min="${lo}" max="${hi}" data-setting="${k}" value="${Math.round(value)}"></label>`;
}
function fields(focus){
  const area=$('#fields');
  for(const button of workshop.querySelectorAll('#modes button'))button.setAttribute('aria-pressed',mode===button.textContent);
  const e=current(),f=library[tm],ids=draft.films.map(r=>r.tm),at=ids.indexOf(tm),guest=key==='guest'||!!collection.attribution;
  const picker=`<label>Film · ${at+1} of ${ids.length}<select id="film">${filmOptions(ids,tm)}</select></label>`;
  if(mode==='Jacket'){
    area.innerHTML=picker+`
      <label>Apply to<select id="level"><option value="global">This film across shelves</option><option value="local">Only this collection</option></select></label>
      <p>${level==='global'&&((changes.has(localId(tm))?changes.get(localId(tm)):localEdits.get(localId(tm))))?'This collection has its own override. Choose Only this collection to change it.':''}</p>
      <div id="posters" role="group" aria-label="Front poster"></div>
      <p id="source"></p><p id="availability"></p>
      <div class="pair">${selectField('Binding','front',['Curated','Default'],e.front)}
      <label>Back<select id="rear" data-setting="back"></select></label></div>
      <div class="pair">
      <label>Spine<input type="color" data-setting="ink" value="${/^#[0-9a-fA-F]{6}$/.test(e.ink)?e.ink:'#171d1b'}"></label>
      <label>Lettering<input type="color" data-setting="paper" value="${/^#[0-9a-fA-F]{6}$/.test(e.paper)?e.paper:'#f4f2e9'}"></label>
      ${selectField('Spine type','type',['Book','Condensed','Wide','Italic'],e.type)}
      ${selectField('Finish','stock',['Cloth','Gloss','Matte','Satin'],e.stock)}
      ${slider('Thickness','thick',80,136,Number(e.thick)*1000||100)}
      ${slider('Width','ratio',610,747,Number(e.ratio)*1000||670)}</div>
      ${e.poster?`<details><summary>Frame the cover</summary>${slider('Zoom','zoom',100,150,e.zoom)}<div class="pair">${slider('Horizontal','x',0,100,e.x)}${slider('Vertical','y',0,100,e.y)}</div></details>`:''}
      <button id="restore">Restore default</button>
      ${level==='local'?'<button id="inherit">Use shared jacket</button>':''}
      <p>Local overrides take priority over a shared binding. Switching the binding resets the treatment.</p>`;
    area.insertAdjacentHTML('beforeend',publication());
    wirePublication();
    $('#level').value=level;
    $('#level').onchange=e=>{level=e.target.value;fields('#level')};
    if($('#inherit'))$('#inherit').onclick=()=>{changes.set(localId(tm),null);fields('#level')};
    paintChoices();variants(tm);
    $('#restore').onclick=()=>{changes.set(draftId(),defaults(f));fields('#restore')};
    for(const input of area.querySelectorAll('[data-setting]')){
      input.oninput=()=>{
        const k=input.dataset.setting;
        if(k==='front'){
          changes.set(draftId(),input.value==='Default'?defaults(f):{...original(f),poster:current().poster});
          backView=false;fields('[data-setting=front]');return;
        }
        let value=input.value;
        if(input.type==='range')value=Number(value)/(['thick','ratio'].includes(k)?1000:1);
        changes.set(draftId(),{...current(),front:'Curated',[k]:value});
        $('[data-setting=front]').value='Curated';
        if(k==='back'){backView=true;if($('#credit'))$('#credit').value=''}
        if($('#cleared'))$('#cleared').checked=false;
        proof();
      };
    }
  }else{
    const spare=Object.keys(library).map(Number).filter(id=>!ids.includes(id)).sort((a,b)=>library[a].title.localeCompare(library[b].title));
    area.innerHTML=`
      <label>Title<input id="name" maxlength="36" value="${esc(draft.title)}"></label>
      <label>Introduction<textarea id="intro" maxlength="180" rows="3">${esc(draft.introduction)}</textarea></label>
      <div class="pair"><label>Entrance cover<select id="hero">${filmOptions(ids,draft.coverFilm||ids[0])}</select></label>
      <label>Visibility study<select id="visibility"><option>Draft</option><option>Public preview</option></select></label></div>
      ${picker}
      <div class="order"><button id="earlier" ${at===0?'disabled':''}>↑ Earlier</button><button id="later" ${at===ids.length-1?'disabled':''}>↓ Later</button>
      ${!guest?'<button id="remove" '+(ids.length<=1?'disabled':'')+'>Remove</button>':''}</div>
      <label>${guest?'Guest note · Read only':'Collection note'}<textarea id="note" rows="4" ${guest?'readonly':''}>${esc(draft.films[at].commentary)}</textarea></label>
      ${guest?'<p>Guest Picks keeps the guest’s ten films and notes together.</p>':spare.length?`<label>Add from review catalogue<select id="add"><option value="">Select a film…</option>${filmOptions(spare)}</select></label>`:''}
      <p>Visibility is simulated. Nothing is published.</p>`;
    $('#name').oninput=e=>{draft.title=e.target.value.trim()||collection.title};
    $('#intro').oninput=e=>{draft.introduction=e.target.value};
    $('#note').oninput=e=>{if(!guest)draft.films[at].commentary=e.target.value};
    $('#hero').onchange=e=>{tm=draft.coverFilm=Number(e.target.value);fields('#hero')};
    $('#visibility').value=draft.statusPreview||'Draft';
    $('#visibility').onchange=e=>{draft.statusPreview=e.target.value};
    function move(delta){
      draft.films.splice(at+delta,0,...draft.films.splice(at,1));
      fields(at+delta===0||at+delta===ids.length-1?'#film':delta<0?'#earlier':'#later');
    }
    $('#earlier').onclick=()=>move(-1);$('#later').onclick=()=>move(1);
    if($('#remove'))$('#remove').onclick=()=>{
      draft.films.splice(at,1);
      if(draft.coverFilm===tm)delete draft.coverFilm;
      tm=draft.films[Math.min(at,draft.films.length-1)].tm;
      fields('#film');
    };
    if($('#add'))$('#add').onchange=e=>{
      if(!e.target.value)return;
      tm=Number(e.target.value);draft.films.push({tm,commentary:''});fields('#film');
    };
  }
  $('#film').onchange=e=>{tm=Number(e.target.value);backView=false;fields('#film')};
  proof();if(focus)$(focus).focus({preventScroll:true});
}

let published=false;
// The same owner/version checks as Editorial protect the persistent action.
// Previewing on the shelf stays in memory. Publish affects only the named binding.
const versions=new Map();
for(const row of app?.bindings||[]){
  const id=row.scope==='global'?row.tm:localId(row.tm);
  versions.set(id,row.version);
  const target=typeof id==='number'?sharedEdits:localEdits;
  // A newer publication invalidates any preview made against the prior version.
  if(app.owner&&previewVersions.get(id)!==row.version){
    target.delete(id);
    previewVersions.set(id,row.version);
  }
  if(row.edition&&!target.has(id))target.set(id,row.edition);
}
function publication(){
  if(!app?.owner)return '';
  if(!app.bindings)return '<p>Saved artwork could not load. Publishing is disabled.</p>';
  const id=draftId();
  return `<details id="publication"><summary>Publish this jacket</summary>
    <p>${level==='global'?'All shelves using the shared jacket':'Only this collection'} · ${esc(library[tm].title)}</p>
    <label>Artwork credit<input id="credit" maxlength="160" value="${esc(current().credit||'')}"></label>
    <label class="permission"><input type="checkbox" id="cleared"> I have verified permission for this artwork and framing.</label>
    <button id="publish">Publish jacket</button>
    ${versions.has(id)?'<button id="unpublish">Remove saved override</button>':''}
    <p id="publicationResult" role="status"></p></details>`;
}
function wirePublication(){
  if(!$('#publication'))return;
  const message=$('#publicationResult'),publish=$('#publish'),remove=$('#unpublish');
  async function submit(action){
    if(action==='publish'&&(!$('#credit').value.trim()||!$('#cleared').checked||!current().poster)){
      message.textContent='Select a poster, enter the credit and verify permission.';return;
    }
    const id=draftId(),scope=level==='global'?'global':key;
    const edition={...current(),credit:$('#credit').value.trim()};
    if(!confirm((action==='publish'?'Publish this jacket':'Remove this saved override')+' for '+library[tm].title+
      (level==='global'?' across shelves?':' in this collection?')))return;
    const batch=changes;
    publish.disabled=true;if(remove)remove.disabled=true;
    const result=await app.publish({action,tm,scope,edition,version:versions.get(id)||0,cleared:$('#cleared').checked});
    publish.disabled=false;if(remove)remove.disabled=false;
    if(!result.ok){
      message.textContent=result.status===409?'The saved jacket changed. Reload before editing.':
        'Could not save this jacket. Check the image source, permissions and connection.';return;
    }
    versions.set(id,result.j.version);
    previewVersions.set(id,result.j.version);
    published=true;
    const target=typeof id==='number'?sharedEdits:localEdits;
    if(result.j.edition)target.set(id,result.j.edition);else target.delete(id);
    batch.delete(id);
    if(message.isConnected){
      fields('#publication summary');
      $('#publication').open=true;
      $('#publicationResult').textContent=action==='publish'?'Jacket published.':'Override removed.';
    }
  }
  publish.onclick=()=>submit('publish');
  if(remove)remove.onclick=()=>submit('remove');
}
