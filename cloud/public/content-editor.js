// Site-wide editorial control (Pages & intros, Home modules, The Shelf).
// Backed by a single versioned JSON setting in the D1 `settings` table (zero schema migration).
const fxSiteContent = (() => {
  const PAGE_KEYS = ['discover', 'editorial', 'community', 'rooms', 'clubs'];
  const HOME_KEYS = ['showShelf', 'showTonight', 'showPopular', 'showOnThisDay', 'showNews'];
  function defaults() {
    const pages = {};
    for (const k of PAGE_KEYS) pages[k] = {title: '', intro: ''};
    const home = {};
    for (const k of HOME_KEYS) home[k] = true;
    return {version: 0, pages, home, shelf: {title: '', introduction: '', films: []}};
  }
  function normalize(raw) {
    const d = defaults();
    if (!raw || typeof raw !== 'object') return d;
    d.version = Number.isSafeInteger(raw.version) && raw.version >= 0 ? raw.version : 0;
    if (raw.pages && typeof raw.pages === 'object') {
      for (const k of PAGE_KEYS) {
        if (raw.pages[k] && typeof raw.pages[k] === 'object') {
          d.pages[k] = {
            title: typeof raw.pages[k].title === 'string' ? raw.pages[k].title : '',
            intro: typeof raw.pages[k].intro === 'string' ? raw.pages[k].intro : '',
          };
        }
      }
    }
    if (raw.home && typeof raw.home === 'object') {
      for (const k of HOME_KEYS) {
        if (typeof raw.home[k] === 'boolean') d.home[k] = raw.home[k];
      }
    }
    if (raw.shelf && typeof raw.shelf === 'object') {
      d.shelf.title = typeof raw.shelf.title === 'string' ? raw.shelf.title : '';
      d.shelf.introduction = typeof raw.shelf.introduction === 'string' ? raw.shelf.introduction : '';
      if (Array.isArray(raw.shelf.films)) {
        d.shelf.films = raw.shelf.films
          .filter(f => f && Number.isSafeInteger(f.tm) && f.tm !== 0)
          .map(f => ({tm: f.tm, commentary: typeof f.commentary === 'string' ? f.commentary : ''}));
      }
    }
    return d;
  }

  let data = defaults();
  let loaded = false;
  let pending = null;

  function load(onDone) {
    if (typeof CloudSync === 'undefined' || !CloudSync.siteContent || !CloudSync.me?.()) return Promise.resolve(data);
    if (pending) return pending;
    pending = CloudSync.siteContent().then(r => {
      pending = null;
      if (r && r.ok && r.j) {
        data = normalize(r.j);
        loaded = true;
        if (typeof onDone === 'function') onDone(data);
      }
      return data;
    }).catch(() => { pending = null; return data; });
    return pending;
  }

  function ready() {
    if (loaded) return Promise.resolve(data);
    return load();
  }

  function apply(next) {
    data = normalize(next);
    loaded = true;
    return data;
  }

  function resetCache() {
    data = defaults();
    loaded = false;
    pending = null;
  }

  function page(key, fallbackTitle, fallbackIntro = '') {
    const p = data.pages[key] || {};
    return {
      title: (p.title || '').trim() || fallbackTitle,
      intro: (p.intro || '').trim() || fallbackIntro,
    };
  }

  function home() {
    return data.home;
  }

  function shelf() {
    return data.shelf;
  }

  function shelfTitle(fallback = 'After dark') {
    return (data.shelf.title || '').trim() || fallback;
  }

  function formatShelfTitle(fallback = 'After dark') {
    const t = shelfTitle(fallback);
    const esc = typeof fxCat !== 'undefined' ? fxCat.esc : s => String(s || '');
    const parts = t.split(/\s+/).filter(Boolean);
    if (parts.length < 2) return `<strong>${esc(t)}</strong>`;
    const last = parts.pop();
    return `<strong>${esc(parts.join(' '))} <em>${esc(last)}</em></strong>`;
  }

  return {defaults, normalize, load, ready, apply, resetCache, page, home, shelf, shelfTitle, formatShelfTitle, get: () => data};
})();

function fxContentEditor(CS, redraw) {
  const U = fxCat, esc = U.esc, norm = U.norm;
  const PAGES = [
    {key: 'discover', label: 'Discover', defTitle: 'Discover', hint: 'Main archive & exploration screen.'},
    {key: 'editorial', label: 'Editorial', defTitle: 'Editorial', hint: 'Essays, lists, and guest selections.'},
    {key: 'community', label: 'Community', defTitle: 'Community', hint: 'Discussions, screenings, and member threads.'},
    {key: 'rooms', label: 'Film Rooms', defTitle: 'Film Rooms', hint: 'Private group decision rooms.'},
    {key: 'clubs', label: 'Cinema Clubs', defTitle: 'Cinema Clubs', hint: 'Persistent cinephile clubs & recurring screenings.'},
  ];
  const HOME_TOGGLES = [
    {key: 'showShelf', label: 'The Shelf card', desc: 'Feature the curated Shelf collection inside Home.'},
    {key: 'showTonight', label: 'Tonight’s recommendation', desc: 'Show the daily personal film suggestion from the archive.'},
    {key: 'showPopular', label: 'Popular with friends', desc: 'Show what followed members have been watching lately.'},
    {key: 'showOnThisDay', label: 'On this day', desc: 'Surface diary entries logged on this calendar date in past years.'},
    {key: 'showNews', label: 'Site announcements', desc: 'Show published owner news cards in the Home sidebar.'},
  ];

  let st = null;
  let tab = 'pages';
  let armedReset = false;
  let searchQuery = '';

  async function open() {
    const cur = st = {busy: true, saving: false, dirty: false, err: '', note: '', form: fxSiteContent.defaults(), version: 0, cat: null, loadingDefaults: false};
    armedReset = false;
    searchQuery = '';
    redraw();
    const [res, cat] = await Promise.all([
      CS.siteContentAdmin('GET'),
      U.load().catch(() => null),
    ]);
    if (st !== cur) return;
    cur.busy = false;
    cur.cat = cat;
    if (!res.ok) {
      cur.err = res.status === 404 ? 'This page is only for the person who runs the site.' : 'Could not load site content. Try again.';
      redraw();
      return;
    }
    const normData = fxSiteContent.apply(res.j);
    cur.version = normData.version;
    cur.form = structuredClone(normData);
    redraw();
  }

  function findFilm(tm) {
    return U.find({tm});
  }

  function searchResults(q) {
    if (!st?.cat || q.trim().length < 2) return [];
    const tokens = norm(q).split(' ').filter(Boolean);
    if (!tokens.length) return [];
    const chosen = new Set(st.form.shelf.films.map(f => f.tm));
    return st.cat.films
      .filter(f => f.tm && !chosen.has(f.tm) && tokens.every(t => f.s.includes(t)))
      .slice(0, 8);
  }

  function renderSearchDropdown() {
    const box = document.getElementById('ce-shelf-results');
    if (!box || !st) return;
    const found = searchResults(searchQuery);
    if (!searchQuery.trim() || searchQuery.trim().length < 2) {
      box.innerHTML = '';
      return;
    }
    if (!found.length) {
      box.innerHTML = '<p class="fx-muted ce-empty-search">No matching catalogue films.</p>';
      return;
    }
    const dirs = st.cat?.dirs || [];
    box.innerHTML = `<ul class="ce-search-list">${found.map(f => {
      const dir = (f.d || []).map(i => dirs[i]).filter(Boolean).join(', ');
      return `<li>
        <div class="ce-sr-info"><span class="ce-thumb ce-thumb-sm">${U.poster(f, 'w92')}</span><div><b dir="auto">${esc(f.t)}</b><small>${esc(dir ? dir + ' · ' + f.y : String(f.y || ''))}</small></div></div>
        <button type="button" class="fx-btn" data-ce-add="${f.tm}" ${st.form.shelf.films.length >= 30 ? 'disabled' : ''}>+ Add</button>
      </li>`;
    }).join('')}</ul>`;
  }

  function viewPages() {
    return `<div class="ce-grid">${PAGES.map(p => {
      const v = st.form.pages[p.key] || {title: '', intro: ''};
      return `<section class="fx-card ce-card">
        <div class="ce-card-head"><h2>${esc(p.label)}</h2><span class="fx-muted">${esc(p.hint)}</span></div>
        <label class="fx-field"><span>Heading override</span>
          <input type="text" dir="auto" maxlength="60" data-ce-page="${p.key}" data-ce-field="title" placeholder="${esc(p.defTitle)}" value="${esc(v.title)}">
        </label>
        <label class="fx-field"><span>Editorial introduction (optional)</span>
          <textarea dir="auto" rows="2" maxlength="220" data-ce-page="${p.key}" data-ce-field="intro" placeholder="Shown quietly beneath the page heading…">${esc(v.intro)}</textarea>
        </label>
      </section>`;
    }).join('')}</div>`;
  }

  function viewHome() {
    return `<div class="ce-home-layout">
      <section class="fx-card ce-card">
        <h2>Optional Home modules</h2>
        <p class="fx-muted ce-help">Toggle secondary modules on everyone’s Home without affecting the editorial grid.</p>
        <ul class="ce-toggles">${HOME_TOGGLES.map(item => {
          const on = !!st.form.home[item.key];
          return `<li>
            <div><strong>${esc(item.label)}</strong><p class="fx-muted">${esc(item.desc)}</p></div>
            <button type="button" class="ce-switch" role="switch" aria-checked="${on}" data-ce-toggle="${item.key}">
              <span>${on ? 'Shown' : 'Hidden'}</span>
            </button>
          </li>`;
        }).join('')}</ul>
      </section>
      <aside class="fx-card ce-card ce-aside">
        <h2>Editorial Home curation</h2>
        <p class="fx-muted">The lead film, curated lineup, featured essays, and Today’s Channel live in the dedicated Home editor so you can preview crops and schedule dates.</p>
        <div class="fx-row">
          <a class="fx-btn" href="/admin/editorial/home" data-app>Curate Home →</a>
          <a class="fx-btn" href="/admin/editorial/channel" data-app>Today’s Channel →</a>
        </div>
      </aside>
    </div>`;
  }

  function viewShelf() {
    const sh = st.form.shelf;
    const dirs = st.cat?.dirs || [];
    const listHtml = sh.films.length
      ? `<ol class="ce-shelf-list">${sh.films.map((entry, idx) => {
          const f = findFilm(entry.tm);
          const dir = f ? (f.d || []).map(i => dirs[i]).filter(Boolean).join(', ') : '';
          return `<li class="ce-shelf-item">
            <div class="ce-shelf-row">
              <span class="ce-shelf-num">${idx + 1}</span>
              <span class="ce-thumb">${f ? U.poster(f, 'w92') : ''}</span>
              <div class="ce-shelf-meta">
                <b dir="auto">${esc(f ? f.t : 'Film #' + entry.tm)}</b>
                <small>${esc(f ? (dir ? dir + ' · ' + f.y : String(f.y || '')) : 'Not found in catalogue')}</small>
              </div>
              <div class="ce-shelf-acts">
                <button type="button" class="fx-btn" data-ce-move="${idx}" data-ce-dir="-1" aria-label="Move up" ${idx === 0 ? 'disabled' : ''}>↑</button>
                <button type="button" class="fx-btn" data-ce-move="${idx}" data-ce-dir="1" aria-label="Move down" ${idx === sh.films.length - 1 ? 'disabled' : ''}>↓</button>
                <button type="button" class="fx-link fx-warn" data-ce-rem="${idx}">Remove</button>
              </div>
            </div>
            <textarea class="ce-shelf-note" dir="auto" rows="2" maxlength="280" data-ce-note="${idx}" placeholder="Short programme note shown on the film’s shelf card…">${esc(entry.commentary || '')}</textarea>
          </li>`;
        }).join('')}</ol>`
      : `<div class="ce-shelf-empty"><p class="fx-muted">Using the built-in <strong>After dark</strong> selection (10 films). Search on the left to add films, or load the default selection to edit it directly.</p></div>`;

    return `<div class="ce-shelf-layout">
      <section class="fx-card ce-card">
        <h2>Shelf identity</h2>
        <label class="fx-field"><span>Collection title</span>
          <input type="text" dir="auto" maxlength="80" data-ce-shelf="title" placeholder="After dark" value="${esc(sh.title)}">
        </label>
        <label class="fx-field"><span>Introduction</span>
          <textarea dir="auto" rows="3" maxlength="320" data-ce-shelf="introduction" placeholder="A cinema about to close. A train about to leave. Ten films for the hours in between.">${esc(sh.introduction)}</textarea>
        </label>
        <div class="ce-divider"></div>
        <h3>Add films (${sh.films.length}/30)</h3>
        <label class="fx-field"><span>Search the TVC15 catalogue</span>
          <input type="search" autocomplete="off" maxlength="120" data-ce-search placeholder="Title or director…" value="${esc(searchQuery)}">
        </label>
        <div id="ce-shelf-results" class="ce-results" aria-live="polite"></div>
        <div class="fx-row ce-shelf-tools">
          <button type="button" class="fx-btn" data-ce-load-default ${st.loadingDefaults ? 'disabled' : ''}>${st.loadingDefaults ? 'Loading…' : 'Load default selection'}</button>
          <a class="fx-link" href="/discover/shelf" data-app>Preview The Shelf →</a>
        </div>
      </section>
      <section class="fx-card ce-card">
        <div class="ce-card-head"><h2>Curated order</h2><span class="fx-muted">${sh.films.length ? sh.films.length + (sh.films.length === 1 ? ' film' : ' films') : 'Default (10 films)'}</span></div>
        ${listHtml}
      </section>
    </div>`;
  }

  function view() {
    if (!st) open();
    let h = `<div class="ce-wrap">
      <header class="fx-head ce-head">
        <a class="fx-link fx-bk" href="/admin" data-app>Your site</a>
        <div class="fx-hrow">
          <h1 class="fx-h1">Site content &amp; Shelf</h1>
          <div class="ce-bar">
            <button type="button" class="fx-btn primary" data-ce-save ${!st || st.busy || st.saving || !st.dirty ? 'disabled' : ''}>${st?.saving ? 'Saving…' : 'Save changes'}</button>
            <button type="button" class="fx-link fx-warn" data-ce-reset ${!st || st.busy || st.saving ? 'disabled' : ''}>${armedReset ? 'Confirm reset?' : 'Reset all'}</button>
          </div>
        </div>
        <p class="fx-page-intro">Edit page headings, toggle Home modules, and curate The Shelf directly — changes apply immediately without redeploying.</p>
      </header>`;
    if (!st || st.busy) return h + '<p class="fx-muted">Loading site content…</p></div>';
    if (st.err && !st.cat && st.version === 0) return h + `<div class="fx-blank"><p class="fx-muted">${esc(st.err)}</p></div></div>`;

    h += `<nav class="fx-utabs ce-tabs" role="tablist" aria-label="Content sections">
      ${[['pages', 'Pages & intros'], ['home', 'Home sections'], ['shelf', 'The Shelf']].map(([k, l]) =>
        `<button type="button" role="tab" aria-selected="${tab === k}" data-ce-tab="${k}">${l}</button>`
      ).join('')}
    </nav>`;

    if (st.err) h += `<p class="fx-note bad">${esc(st.err)}</p>`;
    if (st.note) h += `<p class="fx-note ok">${esc(st.note)}</p>`;

    h += tab === 'pages' ? viewPages() : tab === 'home' ? viewHome() : viewShelf();
    return h + '</div>';
  }

  function syncSaveBtn() {
    const btn = document.querySelector('[data-ce-save]');
    if (btn && st) btn.disabled = st.busy || st.saving || !st.dirty;
  }

  async function save(action) {
    if (!st || st.saving) return;
    st.saving = true;
    st.err = '';
    st.note = '';
    armedReset = false;
    redraw();
    const payload = action === 'reset'
      ? {action: 'reset', version: st.version}
      : {action: 'save', version: st.version, content: st.form};
    const res = await CS.siteContentAdmin('POST', payload);
    st.saving = false;
    if (!res.ok) {
      const code = res.code || '';
      st.err = code === 'version'
        ? 'Another session saved a change. Reload this page to get the latest version.'
        : code === 'film-unavailable'
        ? 'One of the selected films is not in the catalogue. Remove it and try again.'
        : code === 'slow'
        ? 'Too many changes in a short time. Wait a moment and try again.'
        : 'Could not save changes. Try again.';
      redraw();
      return;
    }
    const updated = fxSiteContent.apply(res.j);
    st.version = updated.version;
    st.form = structuredClone(updated);
    st.dirty = false;
    st.note = action === 'reset' ? 'All headings, Home modules, and The Shelf reset to defaults.' : 'Saved. Changes are live across TVC15.';
    if (typeof fxOSD === 'function') fxOSD(action === 'reset' ? 'Reset to defaults' : 'Saved');
    redraw();
  }

  async function loadDefaultShelf() {
    if (!st || st.loadingDefaults) return;
    st.loadingDefaults = true;
    st.err = '';
    redraw();
    try {
      const mod = await import('/shelf.js');
      const prog = mod?.programme;
      if (prog && Array.isArray(prog.films)) {
        if (!st.form.shelf.title) st.form.shelf.title = prog.title || '';
        if (!st.form.shelf.introduction) st.form.shelf.introduction = prog.introduction || '';
        st.form.shelf.films = prog.films.map(f => ({tm: f.tm, commentary: f.commentary || ''}));
        st.dirty = true;
        st.note = 'Loaded the default After dark selection. Edit or reorder, then Save changes.';
      }
    } catch {
      st.err = 'Could not load the default Shelf selection.';
    }
    st.loadingDefaults = false;
    redraw();
  }

  return {
    id: 'content-editor',
    hidden: true,
    label: {en: 'Site content & Shelf', fa: 'Site content & Shelf'},
    open,
    view,
    left() { armedReset = false; },
    click(b, r) {
      if (!st) return false;
      const d = b.dataset;
      if (d.ceTab) {
        tab = ['pages', 'home', 'shelf'].includes(d.ceTab) ? d.ceTab : 'pages';
        armedReset = false;
        r();
        if (tab === 'shelf') renderSearchDropdown();
        return true;
      }
      if (b.hasAttribute('data-ce-save')) { save('save'); return true; }
      if (b.hasAttribute('data-ce-reset')) {
        if (!armedReset) { armedReset = true; r(); return true; }
        save('reset');
        return true;
      }
      if (d.ceToggle) {
        st.form.home[d.ceToggle] = !st.form.home[d.ceToggle];
        st.dirty = true;
        st.note = '';
        r();
        return true;
      }
      if (d.ceAdd) {
        const tm = Number(d.ceAdd);
        if (tm && st.form.shelf.films.length < 30 && !st.form.shelf.films.some(f => f.tm === tm)) {
          st.form.shelf.films.push({tm, commentary: ''});
          st.dirty = true;
          st.note = '';
          searchQuery = '';
          r();
        }
        return true;
      }
      if (d.ceRem !== undefined) {
        const i = Number(d.ceRem);
        if (i >= 0 && i < st.form.shelf.films.length) {
          st.form.shelf.films.splice(i, 1);
          st.dirty = true;
          st.note = '';
          r();
        }
        return true;
      }
      if (d.ceMove !== undefined) {
        const i = Number(d.ceMove), dir = Number(d.ceDir);
        const j = i + dir;
        if (i >= 0 && j >= 0 && j < st.form.shelf.films.length) {
          const arr = st.form.shelf.films;
          [arr[i], arr[j]] = [arr[j], arr[i]];
          st.dirty = true;
          st.note = '';
          r();
        }
        return true;
      }
      if (b.hasAttribute('data-ce-load-default')) {
        loadDefaultShelf();
        return true;
      }
      return false;
    },
    input(el) {
      if (!st) return false;
      const d = el.dataset;
      if (d.cePage && d.ceField) {
        st.form.pages[d.cePage][d.ceField] = el.value;
        st.dirty = true;
        st.note = '';
        syncSaveBtn();
        return true;
      }
      if (d.ceShelf) {
        st.form.shelf[d.ceShelf] = el.value;
        st.dirty = true;
        st.note = '';
        syncSaveBtn();
        return true;
      }
      if (d.ceNote !== undefined) {
        const i = Number(d.ceNote);
        if (st.form.shelf.films[i]) {
          st.form.shelf.films[i].commentary = el.value;
          st.dirty = true;
          st.note = '';
          syncSaveBtn();
        }
        return true;
      }
      if (el.hasAttribute('data-ce-search')) {
        searchQuery = el.value;
        renderSearchDropdown();
        return true;
      }
      return false;
    },
  };
}
