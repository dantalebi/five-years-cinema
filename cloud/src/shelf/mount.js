// Loaded only by the dedicated route. The public article remains authoritative.
const shared=new Map(),local=new Map(),previewVersions=new Map();
export function mount(app){
  const outer=document.createElement('dialog');
  outer.setAttribute('aria-label','The Shelf');
  outer.style.cssText='position:fixed;inset:0;margin:0;padding:0;border:0;width:100%;height:100%;max-width:none;max-height:none;overflow:hidden';
  const host=document.createElement('div'),scope=host.attachShadow({mode:'open'});
  outer.append(host);
  const root=document.createElement('div');
  root.className='surface';
  const css=document.createElement('style');css.textContent=styles;
  scope.append(css,root);
  root.innerHTML=markup;
  const sets={[app.key]:app.collection},library=app.library;
  const oldOverflow=document.documentElement.style.overflow;
  document.documentElement.style.overflow='hidden';
  document.body.append(outer);outer.showModal();
  outer.oncancel=e=>{e.preventDefault();app.exit()};
  let stop;
  try{
    stop=run(app,scope,root,sets,library);
  }catch(error){
    outer.close();outer.remove();
    document.documentElement.style.overflow=oldOverflow;
    throw error;
  }
  return ()=>{
    stop();
    for(const modal of scope.querySelectorAll('dialog[open]'))modal.close();
    outer.close();outer.remove();
    document.documentElement.style.overflow=oldOverflow;
  };
}
