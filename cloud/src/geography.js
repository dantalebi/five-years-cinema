// Production credits, not filming locations. Retain historical names in the
// index rather than assigning a Soviet film to a modern state.
function cinemaMap(films) {
  const count = new Map(), U = fxCat;
  let missing = 0;
  for (const f of films) {
    const codes = new Set((Array.isArray(f.c) ? f.c : []).filter(code => /^[A-Z]{2}$/.test(code)));
    if (!codes.size) missing++;
    for (const code of codes) count.set(code,(count.get(code)||0)+1);
  }
  if (!count.size) return films.length ? '<p class="fx-muted">The map will appear once we have country credits for these films.</p>' : '';
  const rows = [...count].sort(([a,n],[b,m])=>m-n || U.cname(a).localeCompare(U.cname(b),'en'));
  const peak = rows[0][1];
  const listed = code => !U.get() || U.get().countries.includes(code);
  const href = code => '/discover/country/' + code.toLowerCase();
  const label = code => U.esc(U.cname(code)) + ' · ' + U.num(count.get(code));
  const shapes = CinemaAtlas.map(([code,d])=>{
    const n = count.get(code);
    if (!n) return '<path d="' + d + '"/>';
    const opacity = 0.32 + 0.68 * Math.sqrt(n / peak);
    const path = `<path d="${d}" fill="var(--osd)" fill-opacity="${opacity.toFixed(2)}"><title>${label(code)}</title></path>`;
    return listed(code) ? `<a href="${href(code)}" data-app tabindex="-1">${path}</a>` : path;
  }).join('');
  const link = ([code])=>!listed(code) ? `<span class="dx-chip">${label(code)}</span>` : `<a data-app class="dx-chip" href="${href(code)}">${label(code)}</a>`;
  return `<section class="fx-card st-atlas"><h2>World cinema</h2>
    <p>${count.size} ${count.size===1?'country':'countries'} of production. Co-productions count in each country.${missing?' Missing credits for '+missing+(missing===1?' film.':' films.'):''}</p>
    <svg viewBox="0 0 960 470" aria-label="Production countries. Stronger colour indicates more films." role="img">${shapes}</svg>
    <p class="fx-muted">Choose a country to explore its films. The list includes historical credits.</p>
    <div class="dx-chips">${rows.slice(0,5).map(link).join('')}</div>
    ${rows.length>5?`<details><summary>All ${rows.length} countries</summary><div class="dx-chips">${rows.map(link).join('')}</div></details>`:''}
  </section>`;
}
