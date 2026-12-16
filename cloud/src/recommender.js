// Local content model. Ratings are half-stars (1–10). Learn the residual
// from the viewer's mean for each credit, shrinking sparse groups to zero.
const Repertory = (() => {
  function features(f) {
    return [...f.d.map(i=>'d'+i), ...f.g.map(i=>'g'+i), ...f.m.map(i=>'m'+i),
      ...f.c.map(i=>'c'+i), 'y'+f.dec];
  }
  function fit(rows) {
    const mean = rows.reduce((s,r)=>s+r.rating,0)/rows.length;
    const buckets = new Map();
    for (const {film,rating} of rows) {
      for (const k of features(film)) {
        const b = buckets.get(k) || {n:0,sum:0};
        b.n++; b.sum += rating - mean;
        buckets.set(k,b);
      }
    }
    const weight = k => {
      const b = buckets.get(k);
      return b ? b.sum / (b.n + 4) : 0;
    };
    return {mean,weight,predict(f) {
      const keys = features(f);
      return mean + keys.reduce((s,k)=>s+weight(k),0)/Math.sqrt(keys.length);
    }};
  }
  function train(rows) {
    if (rows.length < 10) return null;
    // Hold back recent ratings. A flat personal average is the baseline.
    const split = Math.floor(rows.length / 5);
    const model = fit(rows.slice(split));
    let flat = 0, learned = 0;
    for (const {film,rating} of rows.slice(0,split)) {
      flat += Math.abs(rating - model.mean);
      learned += Math.abs(rating - model.predict(film));
    }
    return {flat:flat/split, learned:learned/split, model: learned < flat ? fit(rows) : null};
  }
  function picks(C, data, tune) {
    const rated = [], seen = new Set();
    for (const e of FilmStats.filmsOf(data.diary.concat(data.seen || []))) {
      const film = fxCat.find(e);
      if (!film || seen.has(film.i)) continue;
      seen.add(film.i);
      if (e.r >= 1 && e.r <= 10) rated.push({film,rating:+e.r});
    }
    const trial = tune && train(rated), model = trial && trial.model;
    const list = [];
    for (const f of C.films) {
      if (seen.has(f.i) || f.tm <= 0 || !f.rt) continue;
      const delta = model ? model.predict(f)-model.mean : 0;
      const score = f.rec / 12 + delta;
      list.push({film:f,score});
    }
    list.sort((a,b)=> b.score-a.score || a.film.tm-b.film.tm);
    const best = [], directors = new Set();
    // Keep a range of running times even when long features dominate the polls.
    for (const max of [Infinity,119,90]) {
      let n = 0;
      for (const {film:f} of list) {
        if (f.rt>max || directors.has(f.d[0])) continue;
        directors.add(f.d[0]);
        let reason = f.cn[0] ? 'No. ' + f.cn[0] + ' in the 2022 Sight and Sound critics’ poll.' :
          f.cn[1] ? 'No. ' + f.cn[1] + ' in the 2022 Sight and Sound directors’ poll.' :
          f.canon ? 'A critics’ favourite in They Shoot Pictures, Don’t They?' : 'From the TVC15 catalogue.';
        if (f.m.length) reason = 'Part of our ' + C.groups[f.m[0]].name + ' programme.';
        if (model) {
          const key = features(f).filter(k=>model.weight(k)>0).sort((a,b)=>model.weight(b)-model.weight(a))[0];
          const ref = key && rated.find(r=>r.rating>model.mean && features(r.film).includes(key));
          if (ref) {
            const i = +key.slice(1);
            const links = {d:C.dirs[i]+' directed both films', g:'Both films share a genre', m:'Both feature in our '+C.groups[i]?.name+' programme', c:'Both films have ties to '+C.cnames[i], y:'Both films date from the '+i+'s'};
            if (key[0] === 'g' && C.gname[i]) links.g = 'Explore more ' + C.gname[i].toLowerCase() + ' in the catalogue';
            reason = 'You gave ' + ref.film.t + ' ' + ref.rating/2 + (ref.rating === 2 ? ' star. ' : ' stars. ') + links[key[0]] + '.';
          }
        }
        best.push({t:f.t,y:f.y,tm:f.tm,p:fxCat.img(f.p,'w342'),m:f.rt,d:C.dirs[f.d[0]]||'',reason});
        if (++n === 12) break;
      }
    }
    return {best, personalized:!!model, n:rated.length};
  }
  // A local content profile. Rare shared credits carry more information than
  // tags common to most of the catalogue. Neutral viewings are weak signals.
  function profile(C, history) {
    const seeds = new Map();
    for (const entry of history) {
      const f = fxCat.credit(entry);
      if (!f || seeds.has(f.i)) continue;
      const weight = entry.h ? 2 : entry.r ? (entry.r - 6) / 2 : 0.35;
      seeds.set(f.i,{f,weight});
    }
    if (!seeds.size) return null;
    const freq = new Map(), sums = new Map(), refs = new Map();
    const keys = f => features(f).concat((f.th || []).map(i=>'t'+i));
    for (const f of C.films) for (const k of keys(f)) freq.set(k,(freq.get(k)||0)+1);
    for (const {f,weight} of seeds.values()) for (const k of keys(f)) {
      sums.set(k,(sums.get(k)||0)+weight);
      if (weight>0 && !refs.has(k)) refs.set(k,f.t);
    }
    const weights = new Map();
    for (const [k,sum] of sums) {
      const rarity = Math.log((C.films.length+1)/(1+freq.get(k)));
      weights.set(k,Math.tanh(sum/3)*rarity);
    }
    const labels = {d:C.dirs,c:C.cnames,g:C.gname,m:C.groups.map(g=>g.name),t:C.themes.map(t=>t.name)};
    const label = k => k[0]==='y' ? k.slice(1)+'s' : labels[k[0]]?.[+k.slice(1)];
    const leading = [...weights].filter(([k,w])=>w>0 && label(k)).sort((a,b)=>b[1]-a[1]).slice(0,3);
    function classify(f) {
      const ks = keys(f);
      const score = ks.reduce((n,k)=>n+(weights.get(k)||0),0)/Math.sqrt(ks.length);
      return {score,category:score>=1?'familiar':score<0?'unlikely':'explore'};
    }
    return {classify,count:seeds.size,interests:leading.map(([k])=>label(k)),anchor:leading.length ? refs.get(leading[0][0]) : ''};
  }
  // Score cross-director pairings by shared subjects, movements, genres and countries.
  function pairings(C,f,mk) {
    const shared = (a,b) => a.filter(k=>b.includes(k));
    const candidates = [];
    for (const g of C.films) {
      if (g.tm<=0 || g.tm===f.tm || f.d.some(i=>g.d.includes(i))) continue;
      const themes = shared(f.th,g.th), groups = shared(f.m,g.m), genres = shared(f.g,g.g);
      const score = 6*themes.length + 4*groups.length + 2*genres.length + shared(f.c,g.c).length;
      if (score<4) continue;
      const thread = C.themes[themes[0]]?.name || C.groups[groups[0]]?.name || genres.map(i=>C.gname[i]).filter(Boolean).join(' · ');
      if (thread) candidates.push({film:g,thread,score:score+g.rec/60});
    }
    const used = new Set(), out = [];
    for (const row of candidates.sort((a,b)=>b.score-a.score)) {
      const g = row.film;
      if (used.has(g.d[0]) || mk.seen(g)) continue;
      used.add(g.d[0]);
      out.push(row);
      if (out.length===8) break;
    }
    return out;
  }
  return {train,picks,profile,pairings};
})();
if (typeof module !== 'undefined') module.exports = Repertory;
