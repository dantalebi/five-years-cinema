// Run before first paint. Once signed in, the synced account setting wins.
const TvTheme = (() => {
  const system = matchMedia('(prefers-color-scheme: dark)');
  const key = 'tvc15-appearance';
  let preference;
  function paint() {
    const dark = preference === 'dark' || (preference !== 'light' && system.matches);
    document.documentElement.dataset.palette = dark ? 'dark' : 'light';
    document.querySelectorAll('meta[name=theme-color]').forEach(meta => {
      meta.media = meta.dataset.palette === document.documentElement.dataset.palette ? 'all' : 'not all';
    });
  }
  function apply(value) {
    const next = ['light','dark'].includes(value) ? value : 'system';
    if (next === preference) return;
    preference = next;
    try { localStorage.setItem(key, next); } catch {}
    paint();
  }
  try { preference = localStorage.getItem(key); } catch {}
  paint();
  system.addEventListener('change', paint);
  return {apply};
})();
