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
  return {train,picks};
})();
if (typeof module !== 'undefined') module.exports = Repertory;
