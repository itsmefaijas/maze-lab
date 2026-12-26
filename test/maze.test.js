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
