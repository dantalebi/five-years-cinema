// Run before first paint. Once signed in, the synced account setting wins.
const TvTheme = (() => {
  const system = matchMedia('(prefers-color-scheme: dark)');
  const sysMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const key = 'tvc15-appearance';
  const motionKey = 'tvc15-motion';
  let preference, motionPref;
  function paint() {
    const dark = preference === 'dark' || (preference === 'system' && system.matches);
    document.documentElement.dataset.palette = dark ? 'dark' : 'light';
    document.querySelectorAll('meta[name=theme-color]').forEach(meta => {
      meta.media = meta.dataset.palette === document.documentElement.dataset.palette ? 'all' : 'not all';
    });
  }
  function paintMotion() {
    const reduced = motionPref === 'reduced' || (motionPref !== 'standard' && sysMotion.matches);
    document.documentElement.dataset.motion = reduced ? 'reduced' : 'standard';
  }
  function apply(value) {
    const next = ['light','dark','system'].includes(value) ? value : 'light';
    if (next === preference) return;
    preference = next;
    try { localStorage.setItem(key, next); } catch {}
    paint();
  }
  function applyMotion(value) {
    const next = ['standard','reduced'].includes(value) ? value : 'system';
    if (next === motionPref) return;
    motionPref = next;
    try { localStorage.setItem(motionKey, next); } catch {}
    paintMotion();
  }
  function reducedMotion() {
    return document.documentElement.dataset.motion === 'reduced' || sysMotion.matches;
  }
  try { preference = localStorage.getItem(key); } catch {}
  try { motionPref = localStorage.getItem(motionKey); } catch {}
  try { localStorage.removeItem('tvc15:lang'); } catch {}
  document.documentElement.lang = 'en';
  document.documentElement.dir = 'ltr';
  delete document.documentElement.dataset.lang;
  paint();
  paintMotion();
  system.addEventListener('change', paint);
  sysMotion.addEventListener('change', paintMotion);
  return {apply, applyMotion, reducedMotion};
})();
