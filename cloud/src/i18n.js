// Bilingual engine (EN / FA) with official TVC15 Persian cinema lexicon & instant RTL/LTR switching.
const fxLocale = (() => {
  const KEY = 'tvc15:lang';
  const subs = [];
  let lang = 'en';
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'fa' || saved === 'en') lang = saved;
  } catch {}

  function applyDom(code) {
    if (typeof document === 'undefined') return;
    const html = document.documentElement;
    html.lang = code === 'fa' ? 'fa' : 'en';
    html.dir = code === 'fa' ? 'rtl' : 'ltr';
    html.dataset.lang = html.lang;
  }
  applyDom(lang);

  function set(next, persist = true) {
    const code = next === 'fa' ? 'fa' : 'en';
    const changed = code !== lang;
    lang = code;
    applyDom(lang);
    try { localStorage.setItem(KEY, lang); } catch {}
    if (persist && typeof Store !== 'undefined' && Store.set && Store.data && Store.data['cfg:lang'] !== lang) {
      Store.set('cfg:lang', lang);
    }
    if (changed) subs.forEach(fn => { try { fn(lang); } catch {} });
    return lang;
  }

  function syncFromStore() {
    if (typeof Store === 'undefined' || !Store.data) return;
    const v = Store.data['cfg:lang'];
    if ((v === 'fa' || v === 'en') && v !== lang) set(v, false);
  }

  const isFa = () => lang === 'fa';
  const t = (en, fa) => (lang === 'fa' ? fa : en);
  const switcherHtml = () => `<button type="button" class="fx-lang-sw" data-lang-toggle aria-label="${t('Switch to Persian', 'تغییر زبان به انگلیسی')}" title="${t('فارسی', 'English')}"><span class="${lang === 'en' ? 'on' : ''}">EN</span><span class="${lang === 'fa' ? 'on' : ''}">فا</span></button>`;

  return {
    get: () => lang,
    isFa,
    t,
    set,
    toggle: () => set(lang === 'fa' ? 'en' : 'fa'),
    syncFromStore,
    onChange: fn => { if (typeof fn === 'function') subs.push(fn); },
    switcherHtml,
  };
})();
