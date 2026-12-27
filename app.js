(function () {
  'use strict';
  var M = window.Maze, $ = function (id) { return document.getElementById(id); }, cv = $('cv'), g = cv.getContext('2d');
  var m = null, cell = 20, pad = 10, timer = null, visited = null, path = null, player = -1, moves = 0, t0 = 0, playing = false, trail = null, seed = 1, hints = 0, clock = null, fogSeen = null, BK = 'maze-lab-best';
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
    if (playing && $('fog').checked && fogSeen) { g.fillStyle = '#0B1F33'; for (var f = 0; f < W * H; f++) if (!fogSeen[f]) g.fillRect(pad + (f % W) * cell, pad + ((f / W) | 0) * cell, cell + 0.5, cell + 0.5); }
    if (player >= 0) { g.fillStyle = '#1E9FE6'; g.beginPath(); g.arc(pad + (player % W + 0.5) * cell, pad + (((player / W) | 0) + 0.5) * cell, cell * 0.32, 0, Math.PI * 2); g.fill(); }
  }
  function stop() { clearInterval(timer); timer = null; }
  function generate(keepSeed) { keepSeed = keepSeed === true;
    stop(); stopClock(); playing = false; $('pad').hidden = true; $('hint').hidden = true; player = -1; path = null; visited = null; trail = null;
    seed = keepSeed ? seed : +$('seed').value > 0 ? Math.floor(+$('seed').value) : (Date.now() % 2147483647 || 1); $('seed').value = ''; $('seed').placeholder = 'last: ' + seed;
    var d = dims(), W = d[0], H = d[1], maxW = Math.min(800, (cv.parentNode.clientWidth || 800) - 4); cell = Math.max(8, Math.floor(Math.min((maxW - 2 * pad) / W, 560 / H))); cv.width = W * cell + 2 * pad; cv.height = H * cell + 2 * pad;
    var a = M.ALGOS[$('algo').value]; $('about').textContent = a.about; m = M.make(W, H);
    var it = a.run(m, M.rng(seed)), finish = function () { var lp = +$('loops').value / 100; if (lp) M.braid(m, lp, M.rng(seed + 7)); draw(); info(); };
    if (!$('anim').checked) { while (!it.next().done); finish(); return; }
    var per = Math.max(2, Math.round(W * H / 60));
    timer = setInterval(function () { for (var k = 0; k < per; k++) if (it.next().done) { stop(); finish(); return; } draw(); }, 16);
  }
  function info() { var s = M.stats(m), d = M.difficulty(m); $('msg').textContent = m.w + ' × ' + m.h + ' maze · ' + s.deadEnds + ' dead ends. Start is green, exit is red. Seed ' + seed + '.'; $('diff').textContent = 'Difficulty: ' + d.label + ' (' + d.score + '/100) · shortest route ' + d.route + ' steps with ' + d.turns + ' turns · ' + d.share + '% of cells are on the route' + (+$('loops').value ? ' · has loops, so more than one way works' : ''); paintBest(); }
  function bestKey() { return m.w + 'x' + m.h; }
  function bests() { try { return JSON.parse(localStorage.getItem(BK)) || {}; } catch (e) { return {}; } }
  function paintBest() { var b = bests()[bestKey()]; $('best').textContent = b ? 'Your best on this size: ' + b.sec + ' s, ' + b.moves + ' moves.' : ''; }
  function stopClock() { clearInterval(clock); clock = null; $('clock').hidden = true; }
  function showSolution() {
    if (!m || timer) return; stop(); visited = []; path = null; var per = Math.max(2, Math.round(m.w * m.h / 60));
    if ($('solver').value !== 'bfs') { var walk = M.wallFollow(m, 0, m.w * m.h - 1, $('solver').value), k0 = 0; timer = setInterval(function () { for (var k = 0; k < per && k0 < walk.length; k++) visited.push(walk[k0++]); if (k0 >= walk.length) { stop(); path = walk; draw(); var best = M.solve(m, 0, m.w * m.h - 1).length - 1; $('msg').textContent = (walk[walk.length - 1] === m.w * m.h - 1 ? 'Keeping one hand on the wall reached the exit in ' + (walk.length - 1) + ' steps' : 'The wall walk went round in a loop and never reached the exit (' + (walk.length - 1) + ' steps)') + '. The shortest route is ' + best + '.'; return; } draw(); }, 16); return; }
    var it = M.solveSteps(m, 0, m.w * m.h - 1);
    timer = setInterval(function () { for (var k = 0; k < per; k++) { var x = it.next(); if (x.done) { stop(); path = x.value; draw(); $('msg').textContent = 'Shortest route: ' + (path.length - 1) + ' steps (' + visited.length + ' cells searched).'; return; } visited.push(x.value.i); } draw(); }, 16);
  }
  function startPlay() { if (!m || timer) return; visited = null; path = null; player = 0; trail = [0]; moves = 0; hints = 0; t0 = Date.now(); playing = true; $('pad').hidden = false; $('hint').hidden = false; fog(); draw();
    stopClock(); $('clock').hidden = false; clock = setInterval(function () { $('clock').textContent = '⏱ ' + Math.round((Date.now() - t0) / 100) / 10 + ' s · ' + moves + ' moves' + (hints ? ' · ' + hints + (hints === 1 ? ' hint' : ' hints') : ''); }, 100); $('msg').textContent = 'Use the arrow keys, swipe or the buttons to reach the red exit.'; cv.focus && cv.focus(); }
  function move(dir) {
    if (!playing) return; var n = M.canMove(m, player, dir); if (n === player) return; player = n; moves++; if (trail.indexOf(n) < 0) trail.push(n); fog(); draw();
    if (player === m.w * m.h - 1) { playing = false; stopClock(); $('hint').hidden = true; draw(); var sec = Math.round((Date.now() - t0) / 100) / 10, best = M.solve(m, 0, m.w * m.h - 1).length - 1, b = bests(), k = bestKey(), rec = '';
      if (!hints && (!b[k] || sec < b[k].sec)) { b[k] = { sec: sec, moves: moves }; try { localStorage.setItem(BK, JSON.stringify(b)); } catch (e) {} rec = ' 🏆 New best time for this size!'; }
      $('msg').textContent = 'You made it in ' + moves + ' moves and ' + sec + ' seconds' + (hints ? ' with ' + hints + (hints === 1 ? ' hint' : ' hints') : '') + '. The shortest route is ' + best + ' moves.' + rec; paintBest(); }
  }
  document.addEventListener('keydown', function (e) { var d = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right' }[e.key]; if (d && playing) { e.preventDefault(); move(d); } });
  Array.prototype.forEach.call($('pad').querySelectorAll('button'), function (b) { b.onclick = function () { move(b.dataset.d); }; });
  var sx = 0, sy = 0; cv.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  cv.addEventListener('touchend', function (e) { var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return; move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up')); });
  function fog() { if (!$('fog').checked) { fogSeen = null; return; } fogSeen = fogSeen && playing && trail.length > 1 ? fogSeen : new Uint8Array(m.w * m.h); M.sight(m, player, 3).forEach(function (i) { fogSeen[i] = 1; }); fogSeen[m.w * m.h - 1] = 1; }
  $('hint').onclick = function () { if (!playing) return; hints++; var n = M.hint(m, player, m.w * m.h - 1), x = pad + (n % m.w + 0.5) * cell, y = pad + (((n / m.w) | 0) + 0.5) * cell; draw(); if (g) { g.fillStyle = 'rgba(243,156,18,.85)'; g.beginPath(); g.arc(x, y, cell * 0.25, 0, Math.PI * 2); g.fill(); } };
  $('fog').onchange = function () { fogSeen = null; if (playing) fog(); draw(); };
  $('loops').addEventListener('input', function () { $('loopOut').textContent = $('loops').value + '%'; });
  $('loops').addEventListener('change', function () { generate(true); });
  $('link').onclick = function () { var u = location.href.split('#')[0] + '#' + [$('algo').value, $('size').value, seed, $('loops').value].join('-'); try { history.replaceState(null, '', u); } catch (e) {} navigator.clipboard.writeText(u).then(function () { $('msg').textContent = 'Link copied. It opens this exact maze.'; }); };
  $('print4').onclick = function () {
    var sh = $('sheet'); sh.textContent = ''; var d = dims(), W = Math.min(d[0], 25), H = Math.min(d[1], 18), mazes = [];
    function pic(mz, sol) { var c = 12, c2 = document.createElement('canvas'), p = 6; c2.width = W * c + 2 * p; c2.height = H * c + 2 * p; var x2 = c2.getContext && c2.getContext('2d'); if (!x2) return c2; x2.fillStyle = '#fff'; x2.fillRect(0, 0, c2.width, c2.height);
      if (sol) { var pp = M.solve(mz, 0, W * H - 1); x2.strokeStyle = '#999'; x2.lineWidth = 3; x2.beginPath(); pp.forEach(function (i, k) { var xx = p + (i % W + 0.5) * c, yy = p + (((i / W) | 0) + 0.5) * c; if (k) x2.lineTo(xx, yy); else x2.moveTo(xx, yy); }); x2.stroke(); }
      x2.strokeStyle = '#000'; x2.lineWidth = 1.5; x2.beginPath(); for (var i = 0; i < W * H; i++) { var xx = p + (i % W) * c, yy = p + ((i / W) | 0) * c, cc = mz.cells[i]; if (!(cc & M.N) && i) { x2.moveTo(xx, yy); x2.lineTo(xx + c, yy); } if (!(cc & M.W)) { x2.moveTo(xx, yy); x2.lineTo(xx, yy + c); } if (i % W === W - 1) { x2.moveTo(xx + c, yy); x2.lineTo(xx + c, yy + c); } if (((i / W) | 0) === H - 1 && i !== W * H - 1) { x2.moveTo(xx, yy + c); x2.lineTo(xx + c, yy + c); } } x2.stroke();
      var img = document.createElement('img'); try { img.src = c2.toDataURL('image/png'); } catch (e) {} return img; }
    for (var k = 0; k < 4; k++) mazes.push(M.generate($('algo').value, W, H, seed + k * 101));
    ['Mazes', 'Answers'].forEach(function (title, part) { var h = document.createElement('h2'); h.textContent = title + ' · seed ' + seed; if (part) h.className = 'pb'; sh.appendChild(h); var grid = document.createElement('div'); grid.className = 'g4'; mazes.forEach(function (mz, k) { var f = document.createElement('figure'); f.appendChild(pic(mz, part === 1)); var cap = document.createElement('figcaption'); cap.textContent = (k + 1) + '. Start top left, exit bottom right'; f.appendChild(cap); grid.appendChild(f); }); sh.appendChild(grid); });
    document.body.classList.add('printSheet'); try { window.print(); } catch (e) {} setTimeout(function () { document.body.classList.remove('printSheet'); }, 600);
  };
  (function fromHash() { var p = location.hash.slice(1).split('-'); if (p.length < 3 || !M.ALGOS[p[0]]) return; $('algo').value = p[0]; if ([].some.call($('size').options, function (o) { return o.value === p[1]; })) $('size').value = p[1]; $('seed').value = p[2]; if (p[3]) { $('loops').value = p[3]; $('loopOut').textContent = p[3] + '%'; } })();
  $('gen').onclick = function () { generate(); }; $('algo').onchange = function () { generate(); }; $('size').onchange = function () { generate(); }; $('solve').onclick = showSolution; $('play').onclick = startPlay;
  $('png').onclick = function () { cv.toBlob(function (b) { var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'maze-' + m.w + 'x' + m.h + '.png'; a.click(); }); };
  $('print').onclick = function () { var p = path, v = visited, pl = player; path = null; visited = null; player = -1; trail = null; draw(); window.print(); path = p; visited = v; player = pl; draw(); };
  generate();
})();
