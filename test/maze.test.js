const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../maze.js');
function reachable(m) { const seen = new Set([0]), q = [0]; while (q.length) { const c = q.shift(); for (const n of M.open(m, c)) if (!seen.has(n)) { seen.add(n); q.push(n); } } return seen.size; }
for (const name of Object.keys(M.ALGOS)) test(name + ' makes a perfect maze', () => {
  for (const [w, h, seed] of [[1, 1, 1], [2, 3, 2], [15, 10, 3], [30, 20, 4]]) {
    const m = M.generate(name, w, h, seed);
    assert.equal(reachable(m), w * h, name + ' all reachable'); assert.equal(M.stats(m).passages, w * h - 1, name + ' tree');
    for (let i = 0; i < m.cells.length; i++) for (const n of M.open(m, i)) assert.ok(M.open(m, n).includes(i), 'symmetric');
  }
});
test('solver and moves', () => {
  const m = M.generate('dfs', 12, 8, 9), p = M.solve(m, 0, 95);
  assert.equal(p[0], 0); assert.equal(p.at(-1), 95);
  for (let k = 1; k < p.length; k++) assert.ok(M.open(m, p[k - 1]).includes(p[k]));
  const one = M.make(2, 1); one.cells[0] = M.E; one.cells[1] = M.W;
  assert.equal(M.canMove(one, 0, 'right'), 1); assert.equal(M.canMove(one, 0, 'down'), 0); assert.deepEqual(M.solve(one, 0, 1), [0, 1]);
  assert.deepEqual(M.solve(M.make(2, 1), 0, 1), []);
  assert.deepEqual(Array.from(M.generate('prim', 6, 6, 5).cells), Array.from(M.generate('prim', 6, 6, 5).cells));
});
test('loops, wall follower, difficulty, hint and sight', () => {
  const m = M.generate('dfs', 15, 10, 3), before = M.stats(m).deadEnds, removed = M.braid(m, 1, M.rng(2));
  assert.ok(removed > 0); assert.ok(M.stats(m).deadEnds < before); assert.ok(M.stats(m).passages > 15 * 10 - 1);
  const p = M.generate('prim', 12, 9, 7), t = 12 * 9 - 1;
  for (const hand of ['left', 'right']) { const walk = M.wallFollow(p, 0, t, hand); assert.equal(walk.at(-1), t, hand); for (let k = 1; k < walk.length; k++) assert.ok(M.open(p, walk[k - 1]).includes(walk[k])); assert.ok(walk.length - 1 >= M.solve(p, 0, t).length - 1); }
  const d = M.difficulty(p); assert.equal(d.route, M.solve(p, 0, t).length - 1); assert.ok(['Easy', 'Medium', 'Hard'].includes(d.label)); assert.ok(d.score >= 0 && d.score <= 100);
  assert.equal(M.hint(p, 0, t), M.solve(p, 0, t)[1]); assert.equal(M.hint(p, t, t), t);
  const s = M.sight(p, 0, 2); assert.ok(s.includes(0)); assert.ok(s.length >= 2 && s.length <= 7);
});
