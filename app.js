(function () {
  'use strict';
  var M = window.Maze, $ = function (id) { return document.getElementById(id); }, cv = $('cv'), g = cv.getContext('2d');
  var m = null, cell = 20, pad = 10, timer = null, visited = null, path = null, player = -1, moves = 0, t0 = 0, playing = false, trail = null;
  Object.keys(M.ALGOS).forEach(function (k) { var o = document.createElement('option'); o.value = k; o.textContent = M.ALGOS[k].name; $('algo').appendChild(o); });
  function dims() { var p = $('size').value.split('x'); return [+p[0], +p[1]]; }
  function draw() {
    if (!g || !m) return; var W = m.w, H = m.h;
    g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
    if (visited) { g.fillStyle = '#d6efff'; visited.forEach(function (i) { g.fillRect(pad + (i % W) * cell, pad + ((i / W) | 0) * cell, cell, cell); }); }
    if (trail) { g.fillStyle = '#ffe8b3'; trail.forEach(function (i) { g.fillRect(pad + (i % W) * cell, pad + ((i / W) | 0) * cell, cell, cell); }); }
    g.fillStyle = '#27ae60'; g.fillRect(pad + 2, pad + 2, cell - 4, cell - 4);
    g.fillStyle = '#e74c3c'; g.fillRect(pad + (W - 1) * cell + 2, pad + (H - 1) * cell + 2, cell - 4, cell - 4);
    if (path) { g.strokeStyle = '#f39c12'; g.lineWidth = Math.max(2, cell / 4); g.lineCap = 'round'; g.beginPath(); path.forEach(function (i, k) { var x = pad + (i % W + 0.5) * cell, y = pad + (((i / W) | 0) + 0.5) * cell; if (k) g.lineTo(x, y); else g.moveTo(x, y); }); g.stroke(); }
    g.strokeStyle = '#0B1F33'; g.lineWidth = Math.max(1.5, cell / 10); g.lineCap = 'square'; g.beginPath();
    for (var i = 0; i < W * H; i++) { var x = pad + (i % W) * cell, y = pad + ((i / W) | 0) * cell, c = m.cells[i];
      if (!(c & M.N) && !(i === 0)) { g.moveTo(x, y); g.lineTo(x + cell, y); } else if (i === 0 && !(c & M.N)) { /* entrance gap */ }
      if (!(c & M.W)) { g.moveTo(x, y); g.lineTo(x, y + cell); }
      if (i % W === W - 1) { g.moveTo(x + cell, y); g.lineTo(x + cell, y + cell); }
      if (((i / W) | 0) === H - 1 && i !== W * H - 1) { g.moveTo(x, y + cell); g.lineTo(x + cell, y + cell); } }
    g.stroke();
    if (player >= 0) { g.fillStyle = '#1E9FE6'; g.beginPath(); g.arc(pad + (player % W + 0.5) * cell, pad + (((player / W) | 0) + 0.5) * cell, cell * 0.32, 0, Math.PI * 2); g.fill(); }
  }
  function stop() { clearInterval(timer); timer = null; }
  function generate() {
    stop(); playing = false; $('pad').hidden = true; player = -1; path = null; visited = null; trail = null;
    var d = dims(), W = d[0], H = d[1], maxW = Math.min(800, (cv.parentNode.clientWidth || 800) - 4); cell = Math.max(8, Math.floor(Math.min((maxW - 2 * pad) / W, 560 / H))); cv.width = W * cell + 2 * pad; cv.height = H * cell + 2 * pad;
    var a = M.ALGOS[$('algo').value]; $('about').textContent = a.about; m = M.make(W, H);
    var it = a.run(m, M.rng(Date.now() % 2147483647 || 1));
    if (!$('anim').checked) { while (!it.next().done); draw(); info(); return; }
    var per = Math.max(2, Math.round(W * H / 60));
    timer = setInterval(function () { for (var k = 0; k < per; k++) if (it.next().done) { stop(); draw(); info(); return; } draw(); }, 16);
  }
  function info() { var s = M.stats(m); $('msg').textContent = m.w + ' × ' + m.h + ' maze · ' + s.deadEnds + ' dead ends. Start is green, exit is red.'; }
  function showSolution() {
    if (!m || timer) return; stop(); visited = []; path = null; var it = M.solveSteps(m, 0, m.w * m.h - 1), per = Math.max(2, Math.round(m.w * m.h / 60));
    timer = setInterval(function () { for (var k = 0; k < per; k++) { var x = it.next(); if (x.done) { stop(); path = x.value; draw(); $('msg').textContent = 'Shortest route: ' + (path.length - 1) + ' steps (' + visited.length + ' cells searched).'; return; } visited.push(x.value.i); } draw(); }, 16);
  }
  function startPlay() { if (!m || timer) return; visited = null; path = null; player = 0; trail = [0]; moves = 0; t0 = Date.now(); playing = true; $('pad').hidden = false; draw(); $('msg').textContent = 'Use the arrow keys, swipe or the buttons to reach the red exit.'; cv.focus && cv.focus(); }
  function move(dir) {
    if (!playing) return; var n = M.canMove(m, player, dir); if (n === player) return; player = n; moves++; if (trail.indexOf(n) < 0) trail.push(n); draw();
    if (player === m.w * m.h - 1) { playing = false; var sec = Math.round((Date.now() - t0) / 100) / 10, best = M.solve(m, 0, m.w * m.h - 1).length - 1; $('msg').textContent = 'You made it in ' + moves + ' moves and ' + sec + ' seconds. The shortest route is ' + best + ' moves.'; }
  }
  document.addEventListener('keydown', function (e) { var d = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right' }[e.key]; if (d && playing) { e.preventDefault(); move(d); } });
  Array.prototype.forEach.call($('pad').querySelectorAll('button'), function (b) { b.onclick = function () { move(b.dataset.d); }; });
  var sx = 0, sy = 0; cv.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  cv.addEventListener('touchend', function (e) { var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return; move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up')); });
  $('gen').onclick = generate; $('solve').onclick = showSolution; $('play').onclick = startPlay;
  $('png').onclick = function () { cv.toBlob(function (b) { var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'maze-' + m.w + 'x' + m.h + '.png'; a.click(); }); };
  $('print').onclick = function () { var p = path, v = visited, pl = player; path = null; visited = null; player = -1; trail = null; draw(); window.print(); path = p; visited = v; player = pl; draw(); };
  generate();
})();
