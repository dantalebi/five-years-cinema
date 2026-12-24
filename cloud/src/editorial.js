function fxEditorial(CS, redraw, navigate) {
  const {esc, img, norm} = fxCat;
  const L = (en, fa) => typeof fxLocale !== 'undefined' ? fxLocale.t(en, fa) : en;
  const labels = {'guest-picks': 'Guest Picks', 'editors-picks': 'Editor’s Picks', programme: 'Programmes', retrospective: 'Retrospectives', essay: 'Essays'};
  const states = {draft: 'Draft', submitted: 'Submitted', revision: 'Returned for revision', rejected: 'Rejected', published: 'Published', archived: 'Archived'};
  const actions = {publish: 'Publish', unpublish: 'Unpublish', archive: 'Archive', restore: 'Restore draft', return: 'Return for revision', reject: 'Reject', submit: 'Submit for review'};
  const options = {draft: ['publish', 'archive'], submitted: ['publish', 'return', 'reject'], revision: ['archive'],
    rejected: ['archive'], published: ['unpublish', 'archive'], archived: ['restore']};
  const messages = {title: 'Add a title.', text: 'Check the length of the text fields.', films: 'Choose distinct films from the catalogue.',
    'film-unavailable': 'A selected film is unavailable in the catalogue. Review the selection and try again.', 'cover-film': 'Choose cover artwork from an available catalogue film.',
    filmmaker: 'Choose a filmmaker from the catalogue.', article: 'Add the essay before publishing.', consent: 'Enter the approved attribution and confirm publication permission.',
    version: 'This item changed in another session. Reopen it before making further changes.', state: 'This action is unavailable in the current state.', slow: 'Too many changes. Try again later.',
    catalogue: 'The film catalogue is unavailable. Try again shortly.', 'ten-films': 'Choose ten distinct films before submitting.',
    full: 'Too many active selections. Finish an existing draft before starting another.'};
  const adminPath = '/admin/editorial';
  const guestPath = '/guest-picks';
  const day = value => new Intl.DateTimeFormat('en', {dateStyle: 'long'}).format(new Date(value));
  const slug = /^[0-9]{1,12}-[a-z0-9-]{1,60}$/;
  const site = typeof FY_CONFIG !== 'undefined' ? FY_CONFIG.siteName : '';
  const defaults = [...document.querySelectorAll('meta[name="description"], meta[property="og:title"], meta[property="og:description"], meta[property="og:type"], meta[property="og:image"]')]
    .map(node => [node, node.content]);
  let canonical = null, pageMetadata = false;
  const field = (label, name, value, max, rows = 0) => `<label class="fx-field"><span>${label}</span>${rows
    ? `<textarea name="${name}" maxlength="${max}" rows="${rows}" dir="auto">${esc(value)}</textarea>`
    : `<input name="${name}" maxlength="${max}" value="${esc(value)}" dir="auto"${name === 'title' ? ' required' : ''}>`}</label>`;
  const copies = value => String(value || '').split(/\n{2,}/).filter(Boolean).map(block => `<p dir="auto">${esc(block).replace(/\n/g, '<br>')}</p>`).join('');
  let catalog = null, loadingCatalog = false, catalogueFailed = false, page = null, screen = null;

  function loadCatalogue() {
    if (catalog || loadingCatalog) return;
    loadingCatalog = true; catalogueFailed = false;
    fxCat.load().then(value => { catalog = value; }, () => { catalogueFailed = true; }).finally(() => { loadingCatalog = false; redraw(); });
  }
  const film = tm => fxCat.find({tm});
  const filmTitle = tm => film(tm)?.t || (catalog || catalogueFailed ? 'Film unavailable in the catalogue' : 'Catalogue film');
  const artwork = (tm, width) => img(film(tm)?.p, width);
  const cover = (item, width) => artwork(item.coverFilm, width);

  function resetMetadata() {
    if (!pageMetadata) return;
    for (const [node, content] of defaults) node.content = content;
    canonical?.remove(); canonical = null; pageMetadata = false;
  }
  function describe(item) {
    const description = String(item.subtitle || item.introduction || item.article || '').replace(/\s+/g, ' ').trim().slice(0, 160);
    const url = new URL('/editorial/' + item.slug, location.origin).href;
    const picture = cover(item, 'w780');
    const values = {description, 'og:title': item.title, 'og:description': description, 'og:type': 'article', 'og:image': picture};
    for (const [node, fallback] of defaults) node.content = values[node.name || node.getAttribute('property')] || fallback;
    if (!canonical) {
      canonical = document.createElement('link'); canonical.rel = 'canonical'; document.head.append(canonical);
    }
    canonical.href = url; pageMetadata = true;
  }

  function article(item) {
    const picture = cover(item, 'w780');
    return `<article class="ed-article ed-${esc(item.type)}"><header class="fx-head ed-article-head"><div class="fx-eye">${labels[item.type]}</div>
      <h1 class="fx-h1" dir="auto">${esc(item.title || 'Untitled draft')}</h1>${item.subtitle ? `<p class="ed-subtitle" dir="auto">${esc(item.subtitle)}</p>` : ''}
      <p class="ed-by">${item.attribution ? `<bdi>${esc(item.attribution)}</bdi>` : ''}${item.publishedAt ? ` <time datetime="${new Date(item.publishedAt).toISOString()}">${esc(day(item.publishedAt))}</time>` : ''}</p></header>
      ${picture ? `<img class="ed-cover" src="${esc(picture)}" alt="${esc(filmTitle(item.coverFilm))}" decoding="async">` : ''}
      ${item.filmmaker ? `<p class="ed-by"><a href="${esc(fxNav.director(item.filmmaker))}">${esc(item.filmmaker)}</a> · Selected films</p>` : ''}
      <div class="ed-prose">${copies(item.introduction)}${copies(item.article)}</div>
      ${item.films.length ? `<section class="ed-selection"><h2>${item.type === 'essay' ? 'Films in this essay' : 'The selection'}</h2><ol class="ed-films">${item.films.map(({tm, commentary}) => {
        const poster = artwork(tm, 'w185'), ref = film(tm) || {tm};
        return `<li>${poster ? `<img src="${esc(poster)}" loading="lazy" decoding="async" alt="">` : ''}<div><a href="${esc(fxNav.film(ref))}"><bdi>${esc(filmTitle(tm))}</bdi></a>${ref.y ? ` <span class="fx-muted">${ref.y}</span>` : ''}${copies(commentary)}</div></li>`;
      }).join('')}</ol></section>` : ''}</article>`;
  }

  const publicCache = new Map();
  function openPublic(path, params) {
    resetMetadata();
    const detail = path === '/editorial' ? '' : path.slice('/editorial/'.length);
    const type = Object.hasOwn(labels, params.get('type')) ? params.get('type') : '';
    const offset = Math.min(10000, Math.max(0, +params.get('offset') || 0));
    if (detail && !slug.test(detail)) { page = {detail, type, offset, result: {status: 404}}; return; }
    const query = new URLSearchParams(type ? {type} : {});
    if (offset > 0) query.set('offset', offset);
    const cacheKey = detail ? '/' + detail : '?' + query;
    const hit = publicCache.get(cacheKey);
    const current = page = {detail, type, offset, result: hit ? hit.result : null};
    loadCatalogue();
    if (hit && Date.now() - hit.at < 60000) return;
    CS.editorial(cacheKey).then(result => {
      if (result.ok) {
        if (publicCache.size > 40) publicCache.delete(publicCache.keys().next().value);
        publicCache.set(cacheKey, {result, at: Date.now()});
      }
      if (page === current) { current.result = result; redraw(); }
    });
  }

  function pagination(path, offset, more, filter = '') {
    const href = value => path + '?' + (filter ? filter + '&' : '') + 'offset=' + value;
    return `<nav class="fx-row ed-pagination" aria-label="Pages">${offset > 0 ? `<a class="fx-btn" href="${esc(href(Math.max(0, offset - 20)))}">Previous page</a>` : ''}
      ${more && offset < 10000 ? `<a class="fx-btn" href="${esc(href(offset + 20))}">Next page</a>` : ''}</nav>`;
  }

  function publicView() {
    if (!page) return '';
    const {detail, type, offset, result} = page;
    if (detail && result?.ok) {
      document.title = [result.j.item.title, site].filter(Boolean).join(' – ');
      describe(result.j.item);
      return '<div class="ed-wrap"><a class="fx-link fx-bk" href="/editorial">Editorial</a>' +
        (result.j.item.films.length ? `<a class="fx-link" href="/discover/shelf?selection=${esc(detail)}">View on The Shelf →</a>` : '') +
        article(result.j.item) + '</div>';
    }
    document.title = ['Editorial', site].filter(Boolean).join(' – ');
    const scEd = typeof fxSiteContent !== 'undefined' ? fxSiteContent.page('editorial', L('Editorial', 'نوشته‌ها')) : {title: 'Editorial', intro: ''};
    let html = `<div class="ed-wrap"><header class="fx-head"><h1 class="fx-h1">${detail && result?.status === 404 ? 'Editorial feature unavailable' : esc(scEd.title)}</h1>${!detail && scEd.intro ? `<p class="fx-page-intro">${esc(scEd.intro)}</p>` : ''}</header>`;
    if (!detail) html += `<nav class="ed-types" aria-label="Editorial types">${[['', 'All'], ...Object.entries(labels)].map(([key, title]) => `<a href="/editorial${key ? '?type=' + key : ''}"${type === key ? ' aria-current="page"' : ''}>${title}</a>`).join('')}</nav>`;
    if (!result) return html + '<div class="ed-loading" role="status"><p class="fx-muted">Loading editorial…</p></div></div>';
    if (!result.ok) return html + `<p class="fx-muted">${result.status === 404 ? 'This feature is unavailable.' : 'Editorial could not load. Reload to try again.'}</p><a class="fx-link" href="/editorial">Browse editorial</a></div>`;
    if (!type || type === 'guest-picks') html += `<div class="fx-row ed-pagination"><a class="fx-btn" href="${guestPath}">Curate your Guest Picks</a></div>`;
    html += result.j.items.length ? `<ul class="ed-index">${result.j.items.map(item => {
      const picture = cover(item, 'w342');
      return `<li><a href="/editorial/${esc(item.slug)}">${picture ? `<img src="${esc(picture)}" alt="" decoding="async" loading="lazy">` : ''}<div>
        <p class="ed-by">${labels[item.type]}</p><h2 dir="auto">${esc(item.title)}</h2>${item.subtitle ? `<p dir="auto">${esc(item.subtitle)}</p>` : ''}
        <p class="ed-by"><bdi>${esc(item.attribution)}</bdi> · ${esc(day(item.publishedAt))}</p></div></a></li>`;
    }).join('')}</ul>` : '<p class="fx-muted ed-empty"><strong>The reading room is quiet for now.</strong>No features are published in this section yet. Put together ten films for Guest Picks, or browse the archive to start a programme.</p>';
    return html + pagination('/editorial', offset, result.j.more, type ? 'type=' + type : '') + '</div>';
  }

  function beginEdit(item) {
    return {...item, films: item.films.map(entry => ({...entry})), query: ''};
  }
  function openWorkspace(path, params, guest) {
    const rootPath = guest ? guestPath : adminPath, api = guest ? CS.guestPicks : CS.editorialAdmin;
    const target = path.slice(rootPath.length + 1);
    const status = !guest && Object.hasOwn(states, params.get('status')) ? params.get('status') : '';
    const offset = Math.min(10000, Math.max(0, +params.get('offset') || 0));
    const current = screen = {target, status, offset, rootPath, api, guest, result: null, form: null, preview: false, pending: false,
      confirm: '', note: '', approved: false, message: '', error: false, dirty: false};
    const query = new URLSearchParams(status ? {status} : {});
    if (offset > 0) query.set('offset', offset);
    // The creation screen also requires an authenticated admin response.
    const resource = target && target !== 'new' ? '/' + target : '?' + query;
    if (target && target !== 'new' && !/^\d{1,12}$/.test(target)) { current.result = {status: 404}; return; }
    api('GET', resource).then(result => {
      if (screen !== current) return;
      current.result = result;
      if (result.ok && target === 'new') current.form = beginEdit({type: guest ? 'guest-picks' : 'editors-picks', films: []});
      else if (result.ok && result.j.item && editable(result.j.item, guest)) current.form = beginEdit(result.j.item);
      redraw();
    });
    loadCatalogue();
  }
  const editable = (item, guest) => guest ? ['draft', 'revision'].includes(item.status) : item.status === 'draft' && item.type !== 'guest-picks';
  const limit = form => form.type === 'guest-picks' ? 10 : 60;

  function filmMatches(value, selected) {
    const tokens = norm(value).split(' ').filter(Boolean);
    if (!catalog || !tokens.length || value.trim().length < 2) return [];
    return catalog.films.filter(entry => entry.tm && !selected.some(f => f.tm === entry.tm) && tokens.every(token => entry.s.includes(token))).slice(0, 8);
  }
  function filmResults(form) {
    if (catalogueFailed) return '<li>Catalogue unavailable. <button type="button" class="fx-link" data-ed-catalogue>Retry</button></li>';
    if (loadingCatalog) return '<li>Loading catalogue…</li>';
    if (screen.guest && form.films.length >= limit(form)) return '';
    if (form.query.trim().length < 2) return '';
    const matches = filmMatches(form.query, form.films);
    return matches.length ? matches.map(f => `<li class="fx-row"><button class="fx-btn" type="button" data-ed-pick="${f.tm}"${form.films.length >= limit(form) ? ' disabled' : ''}><bdi>${esc(f.t)}</bdi>${f.y ? ` (${f.y})` : ''}</button>${screen.guest ? '' : `<button class="fx-btn" type="button" data-ed-cover="${f.tm}" aria-label="Use ${esc(f.t)} as cover">Use as cover</button>`}</li>`).join('') : '<li>No matching films.</li>';
  }

  function formView(form) {
    const type = form.type;
    return `<form class="ed-form" data-ed-form><fieldset${screen.pending ? ' disabled' : ''}>
      ${form.id || screen.guest ? '' : `<label class="fx-field"><span>Content type</span><select name="type">${Object.entries(labels).filter(([key]) => key !== 'guest-picks').map(([key, label]) => `<option value="${key}"${key === type ? ' selected' : ''}>${label}</option>`).join('')}</select></label>`}
      ${field('Title', 'title', form.title, 140)}${screen.guest ? '' : field('Subtitle', 'subtitle', form.subtitle, 180)}
      ${field('Approved public attribution', 'attribution', form.attribution, 100)}
      ${type === 'retrospective' ? `<label class="fx-field"><span>Filmmaker</span><input name="filmmaker" list="ed-directors" dir="auto" maxlength="140" value="${esc(form.filmmaker)}"></label><datalist id="ed-directors">${(catalog?.dirs || []).filter(name => norm(name).includes(norm(form.filmmaker || ''))).slice(0, 30).map(name => `<option value="${esc(name)}"></option>`).join('')}</datalist>` : ''}
      ${field('Introduction', 'introduction', form.introduction, 4000, 4)}${type === 'essay' ? field('Essay', 'article', form.article, 24000, 12) : ''}
      <section><h2>Films</h2>${screen.guest ? `<p>${form.films.length} of 10 films selected. Commentary is optional.</p>` : ''}<label class="fx-field"><span>Search the film catalogue</span><input type="search" name="query" value="${esc(form.query)}" autocomplete="off" maxlength="120" aria-controls="ed-results"${screen.guest && form.films.length >= limit(form) ? ' disabled' : ''}></label>
        <ul class="ed-results" id="ed-results" aria-live="polite">${filmResults(form)}</ul>
        ${form.films.length ? `<ol class="ed-edit-films">${form.films.map((entry, index) => `<li id="ed-film-${index}" tabindex="-1"><bdi>${esc(filmTitle(entry.tm))}</bdi><div class="fx-row">
          <button type="button" class="fx-btn" data-ed-move="${index}" data-step="-1"${index ? '' : ' disabled'} aria-label="Move ${esc(filmTitle(entry.tm))} up">Move up</button>
          <button type="button" class="fx-btn" data-ed-move="${index}" data-step="1"${index + 1 < form.films.length ? '' : ' disabled'} aria-label="Move ${esc(filmTitle(entry.tm))} down">Move down</button>
          <button type="button" class="fx-btn" data-ed-remove="${index}" aria-label="Remove ${esc(filmTitle(entry.tm))}">Remove</button></div>
          <label class="fx-field"><span>Commentary</span><textarea rows="2" maxlength="1200" dir="auto" data-ed-comment="${index}">${esc(entry.commentary)}</textarea></label></li>`).join('')}</ol>` : '<p class="fx-muted">No films selected.</p>'}
        ${type === 'retrospective' && form.films.length > 1 ? '<button type="button" class="fx-btn" data-ed-chronological>Order by release year</button>' : ''}
        <label class="fx-field"><span>Cover artwork</span><select name="coverFilm"><option value="">No cover</option>${form.coverFilm && !form.films.some(entry => entry.tm === form.coverFilm) ? `<option value="${form.coverFilm}" selected>${esc(filmTitle(form.coverFilm))}</option>` : ''}${form.films.map(entry => `<option value="${entry.tm}"${form.coverFilm === entry.tm ? ' selected' : ''}>${esc(filmTitle(entry.tm))}</option>`).join('')}</select></label></section>
      ${screen.guest ? '' : `<label class="fx-check"><input type="checkbox" name="consent"${form.consent ? ' checked' : ''}> I have permission to publish this content with the attribution above.</label>`}
      <div class="fx-row"><button type="submit" class="fx-btn primary">Save draft</button><button type="button" class="fx-btn" data-ed-preview>Preview</button></div>
      </fieldset></form>`;
  }

  function adminView() {
    if (!screen) return '';
    const {target, status, offset, result, form, preview, confirm, pending, message, guest, rootPath, approved, dirty} = screen;
    const label = guest ? 'Your Guest Picks' : 'Editorial management';
    let heading = `<div class="ed-wrap"><header class="fx-head"><a class="fx-link fx-bk" href="${target ? rootPath : guest ? '/editorial?type=guest-picks' : '/admin'}">${target ? label : guest ? 'Guest Picks' : 'Your site'}</a>
      ${result?.ok && target && (preview || !form && target !== 'new') ? '' : `<h1 class="fx-h1">${target === 'new' ? (guest ? 'Start a selection' : 'New editorial draft') : label}</h1>`}</header>`;
    if (!result) return heading + '<p role="status">Loading editorial…</p></div>';
    if (!result.ok) return heading + '<p class="fx-muted">This editorial workspace is unavailable. Check your access and try again.</p></div>';
    if (message) heading += `<p class="fx-note${screen.error ? ' bad' : ''}" role="${screen.error ? 'alert' : 'status'}">${esc(message)}</p>`;
    if (pending) heading += '<p class="fx-muted" role="status">Saving…</p>';
    if (!target) {
      const list = result.j.items.map(item => `<li><a href="${rootPath}/${item.id}" dir="auto">${esc(item.title)}</a> <span>${guest ? '' : labels[item.type] + ' · '}${states[item.status]}</span></li>`).join('');
      return heading + `<div class="fx-row"><a class="fx-btn primary" href="${rootPath}/new">${guest ? 'New selection' : 'New draft'}</a>${guest ? '' : '<a class="fx-btn" href="/admin/editorial/home">Curate Home</a><a class="fx-btn" href="/admin/content" data-app>Site content &amp; Shelf</a><a class="fx-btn" href="/discover/shelf">Preview The Shelf</a><a class="fx-btn" href="/admin/editorial/channel">Curate Today’s Channel</a><a class="fx-btn" href="/admin/editorial/in-focus">Curate In Focus</a>'}<a class="fx-btn" href="/editorial${guest ? '?type=guest-picks' : ''}">View published ${guest ? 'selections' : 'editorial'}</a></div>
        ${guest ? '' : `<nav class="ed-types" aria-label="Publication status">${[['', 'All'], ...Object.entries(states)].map(([key, label]) => `<a href="${rootPath}${key ? '?status=' + key : ''}"${status === key ? ' aria-current="page"' : ''}>${label}</a>`).join('')}</nav>`}
        ${list ? `<ul class="ed-admin-list">${list}</ul>` : `<p class="fx-muted ed-empty">${guest ? 'You have no selections yet.' : 'No editorial items in this view.'}</p>`}${pagination(rootPath, offset, result.j.more, status ? 'status=' + status : '')}</div>`;
    }
    const item = result.j.item;
    if (preview || !form) heading += preview ? '<button type="button" class="fx-btn" data-ed-preview>Back to editing</button><p class="ed-by">Draft preview</p>' : '';
    heading += form && !preview ? formView(form) : article(form || item);
    if (!preview && item) {
      const allowed = guest ? (editable(item, true) ? ['submit'] : []) : (options[item.status] || [])
        .filter(action => !(item.type === 'guest-picks' && item.status !== 'submitted' && action === 'publish'));
      heading += `<section class="ed-workflow"><h2>Publication</h2><p>${states[item.status]}</p>
        ${allowed.length ? `<p class="fx-muted" data-ed-dirty${dirty ? '' : ' hidden'}>Save changes to this draft before continuing.</p>` : ''}
        ${item.status === 'published' ? `<a class="fx-link" href="/editorial/${esc(item.slug)}">Open published feature</a>` : ''}
        ${guest && item.status === 'published' ? '<p class="fx-muted">Ask an editor to unpublish your selection before revising it.</p>' : ''}
        ${item.reviewNote ? `<div class="ed-prose">${copies(item.reviewNote)}</div>` : ''}
        ${confirm ? `<div class="ed-confirm"><p>Confirm ${esc(actions[confirm].toLowerCase())} for this version.</p>
          ${['return', 'reject'].includes(confirm) ? field('Message for the contributor', 'note', screen.note, 500, 3) : ''}
          ${confirm === 'submit' ? `<label class="fx-check"><input type="checkbox" data-ed-approval${approved ? ' checked' : ''}> I consent to public publication of this selection under the attribution I entered.</label>` : ''}
          <div class="fx-row"><button type="button" class="fx-btn primary" data-ed-confirm${pending || dirty || (confirm === 'submit' && !approved) ? ' disabled' : ''}>Confirm ${esc(actions[confirm].toLowerCase())}</button><button type="button" class="fx-btn" data-ed-cancel>Cancel</button></div></div>`
          : `<div class="fx-row">${allowed.map(action => `<button type="button" class="fx-btn" data-ed-action="${action}"${pending || dirty ? ' disabled' : ''}>${actions[action]}</button>`).join('')}</div>`}</section>`;
    }
    return heading + '</div>';
  }

  function after(root) {
    if (!screen) return;
    const form = root.querySelector('[data-ed-form]');
    if (form) {
      form.onkeydown = event => {
        if (event.key === 'Enter' && !event.isComposing && event.target.name === 'query') {
          event.preventDefault(); form.querySelector('#ed-results button')?.focus();
        }
      };
      form.oninput = ({target}) => {
        const data = screen.form;
        if (target.hasAttribute('data-ed-comment')) data.films[+target.dataset.edComment].commentary = target.value;
        else if (target.name === 'consent') data.consent = target.checked;
        else if (target.name === 'coverFilm') data.coverFilm = +target.value || null;
        else if (target.name) data[target.name] = target.value;
        if (target.name === 'query') form.querySelector('#ed-results').innerHTML = filmResults(data);
        else {
          screen.dirty = true;
          for (const action of root.querySelectorAll('[data-ed-action], [data-ed-confirm]')) action.disabled = true;
          const hint = root.querySelector('[data-ed-dirty]');
          if (hint) hint.hidden = false;
        }
        if (target.name === 'type') redraw();
        if (target.name === 'filmmaker') form.querySelector('#ed-directors').innerHTML = (catalog?.dirs || [])
          .filter(name => norm(name).includes(norm(target.value))).slice(0, 30).map(name => `<option value="${esc(name)}"></option>`).join('');
      };
    }
    const note = root.querySelector('.ed-confirm textarea');
    if (note) note.oninput = () => { screen.note = note.value; };
    const consent = root.querySelector('[data-ed-approval]');
    if (consent) consent.onchange = () => {
      screen.approved = consent.checked;
      root.querySelector('[data-ed-confirm]').disabled = screen.dirty || !screen.approved;
    };
  }

  async function send(method, path, body, success) {
    const current = screen;
    current.pending = true; current.message = ''; current.error = false; redraw();
    const result = await current.api(method, path, body);
    if (screen !== current) return;
    current.pending = false;
    if (result.ok) success(result.j.item);
    else { current.error = true; current.message = messages[result.code] || 'The change could not be saved. Try again.'; }
    redraw();
  }

  function adminClick(button) {
    const {dataset: d} = button, form = screen.form;
    if (!Object.keys(d).some(key => key.startsWith('ed'))) return false;
    if (screen.pending) return true;
    if ('edCatalogue' in d) loadCatalogue();
    if ('edPreview' in d) screen.preview = !screen.preview;
    if ('edPick' in d && form && form.films.length < limit(form) && film(+d.edPick)) {
      form.films.push({tm: +d.edPick, commentary: ''}); form.query = ''; screen.dirty = true;
    }
    if ('edCover' in d && form && !screen.guest && film(+d.edCover)) {
      form.coverFilm = +d.edCover; form.query = ''; screen.dirty = true;
    }
    const redrawFocus = selector => { redraw(); requestAnimationFrame(() => { document.querySelector(selector)?.focus(); }); };
    if ('edMove' in d && form) {
      const from = +d.edMove, to = from + +d.step;
      [form.films[from], form.films[to]] = [form.films[to], form.films[from]];
      screen.dirty = true;
      redrawFocus(`#ed-film-${to}`); return true;
    }
    if ('edRemove' in d && form) {
      const [removed] = form.films.splice(+d.edRemove, 1);
      if (screen.guest && form.coverFilm === removed.tm) form.coverFilm = null;
      screen.dirty = true;
      redrawFocus('[data-ed-form] input[name="query"]'); return true;
    }
    if ('edChronological' in d && form) { form.films.sort((a, b) => (film(a.tm)?.y || 9999) - (film(b.tm)?.y || 9999)); screen.dirty = true; }
    if ('edAction' in d) screen.confirm = d.edAction;
    if ('edCancel' in d) { screen.confirm = ''; screen.note = ''; screen.approved = false; }
    if ('edConfirm' in d && screen.confirm && !screen.dirty && (!screen.guest || screen.approved)) {
      const item = screen.result.j.item, action = screen.confirm;
      send('POST', `/${item.id}/${screen.guest ? 'submit' : 'status'}`, {version: item.version, action, note: screen.note, consent: screen.approved}, changed => {
        screen.result.j.item = changed;
        screen.form = editable(changed, screen.guest) ? beginEdit(changed) : null;
        screen.confirm = ''; screen.note = ''; screen.approved = false; screen.message = `${states[changed.status]}.`;
      });
    }
    redraw(); return true;
  }

  const admin = {id: 'editorial-admin', hidden: true, label: {en: 'Editorial management'}, view: adminView, after, click: adminClick,
    async submit(element) {
      if (!element.matches('[data-ed-form]')) return false;
      if (screen.pending) return true;
      const {query, id, ...fields} = screen.form;
      await send(id ? 'PUT' : 'POST', id ? '/' + id : '', fields, item => {
        if (!id) { navigate(`${screen.rootPath}/${item.id}`); screen.message = 'Draft saved.'; }
        else { screen.result.j.item = item; screen.form = beginEdit(item); screen.message = 'Draft saved.'; screen.dirty = false; }
      });
      return true;
    }};
  return {openPublic, openAdmin: (path, params) => openWorkspace(path, params, false), openGuest: (path, params) => openWorkspace(path, params, true),
    admin, guest: {...admin, id: 'guest-picks', label: {en: 'Your Guest Picks'}}, public: {id: 'editorial', hidden: true, label: {en: 'Editorial'}, view: publicView, left: resetMetadata}};
}
