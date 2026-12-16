const test = require('node:test');
const assert = require('node:assert/strict');
const Repertory = require('../src/recommender.js');

const rows = Array.from({length:20},(_,i)=>({
  film: {d:[i%2], g:[], m:[], c:[], dec:1990},
  rating: i%2 === 0 ? 10 : 2
}));
test('limited history or constant ratings keep house picks',()=>{
  assert.equal(Repertory.train(rows.slice(0,9)),null);
  assert.equal(Repertory.train(rows.map(r=>({...r,rating:7}))).model,null);
});
test('consistent director preferences beat the viewer mean on unseen ratings',()=>{
  const trial=Repertory.train(rows);
  assert.equal(trial.flat,4);
  assert.ok(trial.learned < trial.flat);
  assert.ok(trial.model.predict(rows[0].film)>trial.model.predict(rows[1].film));
});
test('a change in the four most recent ratings defeats the model',()=>{
  const trial=Repertory.train(rows.map((r,i)=>i<4 ? {...r,rating:12-r.rating} : r));
  assert.ok(trial.learned>trial.flat);
  assert.equal(trial.model,null);
});
