// Adapt the generated public editorial view once its catalogue has resolved.
// Only the local Playwright review loads this module.
module.exports = function compose({programme, stills, posters}) {
  const page = document.querySelector('.fx-about');
  const article = page.querySelector('.ed-article');
  const nav = page.querySelector('.fx-topbar');
  const rows = [...article.querySelectorAll('.ed-films li')];
  const catalogue = fxCat.get();
  const records = programme.films.map(({tm}) => fxCat.find({tm}));
  const minutes = records.reduce((sum, f) => sum + f.rt, 0);
  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    node.className = cls;
    if (text) node.textContent = text;
    return node;
  };

  document.documentElement.classList.add('proof');
  page.id = 'programme';
  const brand = nav.querySelector('.fx-brand');
  brand.href = '#programme';
  brand.setAttribute('aria-label', 'TVC15, start of programme');
  nav.insertAdjacentHTML('beforeend', `
    <nav aria-label="Programme">
      <a href="#films">The films</a>
      <a href="#note">Programme note</a>
    </nav>
    <button class="lamp" aria-label="Dark mode" title="Dark mode" type="button" aria-pressed="false">
      <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="9.5" stroke="currentColor" fill="none" stroke-width="1.5"/>
        <path d="M12 2.5a9.5 9.5 0 0 0 0 19Z" fill="currentColor"/>
      </svg>
    </button>`);
  page.querySelector('.fx-bk').remove();
  article.querySelector('.ed-by').remove();
  const eye = article.querySelector('.fx-eye');
  eye.textContent = 'Double bill';
  const ident = el('span', 'ident');
  ident.setAttribute('aria-hidden', 'true');
  FX_BRAND.BARS.forEach(colour => {
    const bar = el('i', '');
    bar.style.backgroundColor = colour;
    ident.append(bar);
  });
  eye.prepend(ident);
  const title = article.querySelector('h1');
  if (title.textContent.endsWith(programme.italic)) {
    title.replaceChildren(title.textContent.slice(0, -programme.italic.length), el('em', '', programme.italic));
  }
  const selection = article.querySelector('.ed-selection');
  selection.id = 'films';
  const heading = selection.querySelector('h2');
  heading.textContent = 'The films';
  heading.after(el('span', 'duration', fxCat.hm(minutes) + ' in total'));

  const prose = article.querySelector('.ed-prose');
  prose.id = 'note';
  prose.prepend(el('h2', '', 'Programme note'));
  // The editorial renderer supplies plain text. Keep it as text even when styling titles.
  for (const [i, title] of ['Maine Océan', records[0].t].entries()) {
    const paragraph = prose.querySelectorAll('p')[i];
    const parts = paragraph.textContent.split(title);
    if (parts.length === 2) paragraph.replaceChildren(parts[0], el('cite','',title), parts[1]);
  }
  article.append(prose);

  rows.forEach((row, i) => {
    const film = records[i];
    const entry = programme.films[i];
    const year = entry.year || film.y;
    const director = film.d.map(k => catalogue.dirs[k]).join(', ');
    const poster = row.querySelector('img');
    if (posters[i]) {
      poster.src = posters[i];
      poster.alt = 'Poster for ' + film.t;
    } else poster?.remove();
    const text = row.querySelector('div');
    text.querySelector('.fx-muted').remove();
    const link = text.querySelector('a');
    const name = el('h3', '');
    name.append(link);
    const metadata = [director, year, film.rt + ' min'].join('  ·  ');
    text.prepend(el('span', 'number', '0' + (i + 1)), name, el('div', 'facts', metadata));

    const figure = el('figure', 'plate');
    figure.id = 'frame-' + film.tm;
    const image = el('img', '');
    image.src = stills[i];
    image.alt = entry.alt;
    image.width = entry.width;
    image.height = entry.height;
    image.style.objectPosition = entry.position;
    if (i) image.loading = 'lazy';
    else image.fetchPriority = 'high';
    const caption = el('figcaption', '');
    const line = el('span', 'credit');
    line.append(el('cite','',film.t), ' (' + year + '), ' + director);
    const expand = el('button', 'expand');
    expand.type = 'button';
    expand.setAttribute('aria-label', 'View still from ' + film.t);
    expand.innerHTML = '<span>View still</span><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M1 6V1h5M10 1h5v5M1 10v5h5m4 0h5v-5"/></svg>';
    caption.append(line, expand);
    figure.append(image, caption);
    if (!i) article.querySelector('header').after(figure);
    else prose.before(figure);
  });
  const foot = el('footer', '');
  foot.innerHTML = '<a href="#programme">Back to top ↑</a>';
  foot.prepend(ident.cloneNode(true));
  article.append(foot);
  page.insertAdjacentHTML('beforeend', `
    <dialog aria-label="Film stills">
      <form method="dialog"><button autofocus>Close ×</button></form>
      <img alt="">
      <div class="strip">
        <span aria-live="polite"></span>
        <button type="button" aria-label="Previous still">←</button>
        <button type="button" aria-label="Next still">→</button>
      </div>
    </dialog>`);
};
