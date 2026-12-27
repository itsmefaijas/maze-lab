/* Maze generation and solving. Browser: window.Maze. Node: require('./maze.js').
   A maze is {w, h, cells: Uint8Array of open sides}, bits N=1 E=2 S=4 W=8. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Maze = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var N = 1, E = 2, S = 4, W = 8, DIRS = [[N, 0, -1, S], [E, 1, 0, W], [S, 0, 1, N], [W, -1, 0, E]];
  function rng(seed) { var s = (seed >>> 0) || 1; return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  function make(w, h) { return { w: w, h: h, cells: new Uint8Array(w * h) }; }
  function nb(m, i) { var x = i % m.w, y = (i / m.w) | 0, out = []; DIRS.forEach(function (d) { var nx = x + d[1], ny = y + d[2]; if (nx >= 0 && ny >= 0 && nx < m.w && ny < m.h) out.push([ny * m.w + nx, d[0], d[3]]); }); return out; }
  function carve(m, a, b, da, db) { m.cells[a] |= da; m.cells[b] |= db; }
  function shuffle(a, r) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  var ALGOS = {
    dfs: { name: 'Depth-first (recursive backtracker)', about: 'Long winding corridors with few branches.', run: function* (m, r) { var seen = new Uint8Array(m.w * m.h), st = [0]; seen[0] = 1; while (st.length) { var c = st[st.length - 1], opts = nb(m, c).filter(function (n) { return !seen[n[0]]; }); if (!opts.length) { st.pop(); yield { op: 'back', i: c }; continue; } var n = opts[Math.floor(r() * opts.length)]; carve(m, c, n[0], n[1], n[2]); seen[n[0]] = 1; st.push(n[0]); yield { op: 'carve', i: c, j: n[0] }; } } },
    prim: { name: "Prim's algorithm", about: 'Many short dead ends spreading out from the middle.', run: function* (m, r) { var inM = new Uint8Array(m.w * m.h), front = [], start = Math.floor(r() * m.w * m.h); inM[start] = 1; nb(m, start).forEach(function (n) { front.push([start].concat(n)); }); while (front.length) { var k = Math.floor(r() * front.length), e = front[k]; front[k] = front[front.length - 1]; front.pop(); if (inM[e[1]]) continue; carve(m, e[0], e[1], e[2], e[3]); inM[e[1]] = 1; yield { op: 'carve', i: e[0], j: e[1] }; nb(m, e[1]).forEach(function (n) { if (!inM[n[0]]) front.push([e[1]].concat(n)); }); } } },
    kruskal: { name: "Kruskal's algorithm", about: 'Joins random walls everywhere at once; even and patchy.', run: function* (m, r) { var parent = Array.from({ length: m.w * m.h }, function (_, i) { return i; }); function find(x) { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; } var edges = []; for (var i = 0; i < m.w * m.h; i++) { if (i % m.w < m.w - 1) edges.push([i, i + 1, E, W]); if (i + m.w < m.w * m.h) edges.push([i, i + m.w, S, N]); } shuffle(edges, r); for (var k = 0; k < edges.length; k++) { var e = edges[k], a = find(e[0]), b = find(e[1]); if (a !== b) { parent[a] = b; carve(m, e[0], e[1], e[2], e[3]); yield { op: 'carve', i: e[0], j: e[1] }; } } } },
    binary: { name: 'Binary tree', about: 'Very fast; every cell opens north or east, so two edges are long straight corridors.', run: function* (m, r) { for (var i = 0; i < m.w * m.h; i++) { var x = i % m.w, y = (i / m.w) | 0, o = []; if (y > 0) o.push([i - m.w, N, S]); if (x < m.w - 1) o.push([i + 1, E, W]); if (!o.length) continue; var n = o[Math.floor(r() * o.length)]; carve(m, i, n[0], n[1], n[2]); yield { op: 'carve', i: i, j: n[0] }; } } }
  };
  function generate(name, w, h, seed) { var m = make(w, h), it = ALGOS[name].run(m, rng(seed)); while (!it.next().done); return m; }
  function open(m, i) { return nb(m, i).filter(function (n) { return m.cells[i] & n[1]; }).map(function (n) { return n[0]; }); }
  /** BFS solver as a generator: yields {op:'visit', i}; returns path array */
  function* solveSteps(m, s, t) { var prev = new Int32Array(m.w * m.h).fill(-1), q = [s], seen = new Uint8Array(m.w * m.h); seen[s] = 1; while (q.length) { var c = q.shift(); yield { op: 'visit', i: c }; if (c === t) break; open(m, c).forEach(function (n) { if (!seen[n]) { seen[n] = 1; prev[n] = c; q.push(n); } }); } if (!seen[t]) return []; var p = [t]; while (p[0] !== s) p.unshift(prev[p[0]]); return p; }
  function solve(m, s, t) { var it = solveSteps(m, s, t), x; while (!(x = it.next()).done); return x.value; }
  function canMove(m, i, dir) { var d = { up: N, right: E, down: S, left: W }[dir]; if (!(m.cells[i] & d)) return i; return dir === 'up' ? i - m.w : dir === 'down' ? i + m.w : dir === 'left' ? i - 1 : i + 1; }
  /** dead ends and passage count for a maze */
  function stats(m) { var dead = 0, links = 0; for (var i = 0; i < m.cells.length; i++) { var c = m.cells[i], k = (c & 1) + ((c >> 1) & 1) + ((c >> 2) & 1) + ((c >> 3) & 1); if (k === 1) dead++; links += k; } return { deadEnds: dead, passages: links / 2 }; }
  ALGOS.sidewinder = { name: 'Sidewinder', about: 'Works row by row: runs of open cells joined to the row above. The top row is one long corridor.', run: function* (m, r) {
    for (var y = 0; y < m.h; y++) { var run = []; for (var x = 0; x < m.w; x++) { var i = y * m.w + x; run.push(i); var closeOut = y === 0 ? false : (x === m.w - 1 || r() < 0.5);
      if (y === 0 && x < m.w - 1) { carve(m, i, i + 1, E, W); yield { op: 'carve', i: i, j: i + 1 }; }
      else if (closeOut) { var c = run[Math.floor(r() * run.length)]; carve(m, c, c - m.w, N, S); yield { op: 'carve', i: c, j: c - m.w }; run = []; }
      else if (x < m.w - 1) { carve(m, i, i + 1, E, W); yield { op: 'carve', i: i, j: i + 1 }; } } } } };
  ALGOS.hunt = { name: 'Hunt and kill', about: 'Walks randomly until stuck, then hunts row by row for an unvisited cell next to the maze. Long, twisty passages.', run: function* (m, r) {
    var seen = new Uint8Array(m.w * m.h), c = 0; seen[0] = 1;
    while (c >= 0) {
      var opts = nb(m, c).filter(function (n) { return !seen[n[0]]; });
      if (opts.length) { var n = opts[Math.floor(r() * opts.length)]; carve(m, c, n[0], n[1], n[2]); seen[n[0]] = 1; yield { op: 'carve', i: c, j: n[0] }; c = n[0]; continue; }
      c = -1; for (var i = 0; i < m.w * m.h && c < 0; i++) { if (seen[i]) continue; var vis = nb(m, i).filter(function (n) { return seen[n[0]]; }); if (vis.length) { var v = vis[Math.floor(r() * vis.length)]; carve(m, i, v[0], v[1], v[2]); seen[i] = 1; yield { op: 'carve', i: i, j: v[0] }; c = i; } }
    } } };
  ALGOS.wilson = { name: "Wilson's algorithm", about: 'Random walks that erase their own loops. Every possible maze is equally likely, so it has no bias at all.', run: function* (m, r) {
    var inM = new Uint8Array(m.w * m.h), total = m.w * m.h, left = total - 1; inM[Math.floor(r() * total)] = 1;
    while (left > 0) {
      var start = -1; do { start = Math.floor(r() * total); } while (inM[start]);
      var walk = {}, c = start; while (!inM[c]) { var ns = nb(m, c), n = ns[Math.floor(r() * ns.length)]; walk[c] = n; c = n[0]; }
      c = start; while (!inM[c]) { var s = walk[c]; carve(m, c, s[0], s[1], s[2]); inM[c] = 1; left--; yield { op: 'carve', i: c, j: s[0] }; c = s[0]; }
    } } };
  /** knock out dead ends so the maze has loops: frac 0..1 of dead ends removed */
  function braid(m, frac, r) {
    r = r || Math.random; var removed = 0;
    for (var i = 0; i < m.cells.length; i++) { var c = m.cells[i], k = (c & 1) + ((c >> 1) & 1) + ((c >> 2) & 1) + ((c >> 3) & 1); if (k !== 1 || r() >= frac) continue;
      var closed = nb(m, i).filter(function (n) { return !(m.cells[i] & n[1]); }); if (!closed.length) continue;
      var deadN = closed.filter(function (n) { var cc = m.cells[n[0]]; return ((cc & 1) + ((cc >> 1) & 1) + ((cc >> 2) & 1) + ((cc >> 3) & 1)) === 1; }), pick = (deadN.length ? deadN : closed)[Math.floor(r() * (deadN.length ? deadN : closed).length)];
      carve(m, i, pick[0], pick[1], pick[2]); removed++; }
    return removed;
  }
  /** left- or right-hand rule walk from s until t (or give up); returns the cells walked */
  function wallFollow(m, s, t, hand) {
    var order = { up: 0, right: 1, down: 2, left: 3 }, names = ['up', 'right', 'down', 'left'], facing = 1, c = s, out = [s], limit = m.w * m.h * 4 + 10, turn = hand === 'right' ? 1 : -1;
    while (c !== t && out.length < limit) {
      for (var k = 0; k < 4; k++) { var d = (facing + turn * (1 - k) + 8) % 4, n = canMove(m, c, names[d]); if (n !== c) { facing = d; c = n; out.push(c); break; } if (k === 3) return out; }
    }
    return out;
  }
  /** how hard a maze is: route length, turns on the route, dead ends, share of cells on the route */
  function difficulty(m) {
    var p = solve(m, 0, m.w * m.h - 1), turns = 0;
    for (var k = 2; k < p.length; k++) { var a = p[k - 1] - p[k - 2], b = p[k] - p[k - 1]; if (a !== b) turns++; }
    var s = stats(m), share = p.length / (m.w * m.h), score = Math.round(Math.min(100, (turns / Math.max(1, p.length)) * 80 + (1 - share) * 30 + s.deadEnds / (m.w * m.h) * 60));
    return { route: p.length - 1, turns: turns, deadEnds: s.deadEnds, share: Math.round(share * 100), score: score, label: score >= 60 ? 'Hard' : score >= 40 ? 'Medium' : 'Easy' };
  }
  /** the next cell on the shortest way from i to t */
  function hint(m, i, t) { var p = solve(m, i, t); return p.length > 1 ? p[1] : i; }
  /** cells the player can see in fog mode: within r steps along open passages */
  function sight(m, i, r) { var seen = {}, q = [[i, 0]]; seen[i] = 1; while (q.length) { var c = q.shift(); if (c[1] >= r) continue; open(m, c[0]).forEach(function (n) { if (!seen[n]) { seen[n] = 1; q.push([n, c[1] + 1]); } }); } return Object.keys(seen).map(Number); }
  return { braid: braid, wallFollow: wallFollow, difficulty: difficulty, hint: hint, sight: sight, N: N, E: E, S: S, W: W, ALGOS: ALGOS, rng: rng, make: make, generate: generate, open: open, solveSteps: solveSteps, solve: solve, canMove: canMove, stats: stats };
});
