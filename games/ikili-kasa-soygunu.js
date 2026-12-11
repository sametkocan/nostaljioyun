/* ==========================================================
   İKİLİ LABİRENT HIRSIZI  (üstten görünüm co-op gizlilik)
   İki hırsız iki farklı şalterin üstünde AYNI ANDA durunca kasa kapısının şifresi çözülür.
   Kasadaki elmasları bekçilere, kameralara ve lazerlere yakalanmadan çıkıştaki minibüse taşı.
   Elmas taşıyan yavaşlar. Islık (E / Enter) en yakın bekçiyi o noktaya çeker.
   1. hırsız WASD + E  •  2. hırsız Oklar + Enter  •  Tek kişi: Tab ile hırsız değiştir.
   5 bölüm, yıldızlar ve en iyi süreler kaydedilir.
   ========================================================== */
(function () {
  'use strict';
  const W = 960, H = 540, T = 32, OY = 28, COLS = 30, ROWS = 16;
  const C1 = '#39d0ff', C2 = '#ff5ad0';
  /* # duvar  p engel (görüşü keser)  a/b kasa şalterleri  c/e kapı şalterleri  V kasa kapısı  D kapı
     d elmas  X çıkış minibüsü  1/2 başlangıç  G bekçi (yolu listede)  C kamera (açısı listede)  z zamanlı lazer */
  const LEVELS = [
    {
      name: 'Kuyumcu', need: 2, par: 90,
      tip: 'İkiniz aynı anda iki şaltere basın. Kamera ışığına girmeyin!',
      map: [
        '##############################',
        '#......#..............#......#',
        '#..a...#..............#...b..#',
        '#......#..............#......#',
        '#......#......C.......#......#',
        '###.####..............####.###',
        '#............................#',
        '#............................#',
        '#.........######V######......#',
        '#.........#...........#......#',
        '#XX.......#..d..d..d..#......#',
        '#XX.......#...........#......#',
        '#.........#############......#',
        '#............................#',
        '#..12........................#',
        '##############################',
      ],
      guards: [],
      cams: [{ a: Math.PI / 2, sw: 1.05 }],
    },
    {
      name: 'Banka Şubesi', need: 2, par: 120,
      tip: 'Bekçinin ışık konisine girme. Islıkla (E / Enter) bekçiyi başka yere çek.',
      map: [
        '##############################',
        '#a.....#.............#......b#',
        '#......#....p...p....#.......#',
        '#......#.............#.......#',
        '#......#.............#.......#',
        '###.####.............####.####',
        '#.....G......................#',
        '#..p........p.........p......#',
        '#...........####V####........#',
        '#...........#.......#........#',
        '#XX.........#.d.d.d.#........#',
        '#XX.........#.......#........#',
        '#...........#########........#',
        '#......p.............p...G...#',
        '#.12.........................#',
        '##############################',
      ],
      guards: [[[6, 6], [27, 6], [27, 13], [6, 13]], [[25, 13], [25, 7], [14, 7]]],
      cams: [],
    },
    {
      name: 'Müze Gecesi', need: 2, par: 140,
      tip: 'Kırmızı lazerler aralıklı yanar. Söndükleri an geç!',
      map: [
        '##############################',
        '#a.......#..........#.......b#',
        '#........#....C.....#........#',
        '#........z..........z........#',
        '#........z..........z........#',
        '####.#####..........#####.####',
        '#............................#',
        '#....p.......zzzz.......p....#',
        '#...........##V###...........#',
        '#...........#....#...........#',
        '#XX.........#d.dd#.....G.....#',
        '#XX.........#....#...........#',
        '#...........######...........#',
        '#....p.................p.....#',
        '#.12...........G.............#',
        '##############################',
      ],
      guards: [[[23, 10], [27, 10], [27, 13], [19, 13], [19, 7]], [[8, 14], [27, 14]]],
      cams: [{ a: Math.PI / 2, sw: 1.1 }],
    },
    {
      name: 'Kumarhane', need: 2, par: 170,
      tip: 'Önce c ve e şalterleri yan odanın kapısını açar. Kasa şalterlerinden biri orada!',
      map: [
        '##############################',
        '#c......#...........#........#',
        '#.......#.....p.....#..d..d..#',
        '#.......#...........#........#',
        '#.......#...........#..d.....#',
        '###.#####...........####V#####',
        '#..........G.................#',
        '#....p.............p.........#',
        '#............................#',
        '###.##########DDD########.####',
        '#.......#............#.......#',
        '#e......#.....a......#....b..#',
        '#.......#............#.......#',
        '#XX.....#............#.......#',
        '#XX.12..#.....G......#.......#',
        '##############################',
      ],
      guards: [[[2, 6], [27, 6], [27, 8], [2, 8]], [[10, 13], [19, 13]]],
      cams: [],
    },
    {
      name: 'Merkez Bankası', need: 3, par: 210,
      tip: 'Son iş: lazerler, kamera ve üç bekçi. En az 3 elması minibüse taşıyın.',
      map: [
        '##############################',
        '#a......#.......C...#.......b#',
        '#.......z...........z........#',
        '#.......z.....p.....z........#',
        '#.......#...........#........#',
        '###.#####...........#####.####',
        '#.........G..................#',
        '#...p.......zzzzzz.......p...#',
        '#............................#',
        '###.##########VVV########.####',
        '#.......#............#.......#',
        '#.......#..d.....d...#...G...#',
        '#XX.....#.....G......#.....d.#',
        '#XX.....#..d.....d...#.......#',
        '#..12...#............#.......#',
        '##############################',
      ],
      guards: [[[2, 6], [27, 6], [27, 8], [2, 8]], [[10, 12], [19, 12]], [[25, 11], [25, 14], [28, 14], [28, 11]]],
      cams: [{ a: Math.PI / 2, sw: 1.2 }],
    },
  ];
  const stars = (n) => '★★★'.slice(0, n) + '☆☆☆'.slice(0, 3 - n);
  const fmt = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  const THEMES = [
    { floor: '#2a2230', f2: '#30283a', wall: '#5a4a6a', top: '#7a6a8a' },
    { floor: '#1e2a2a', f2: '#223030', wall: '#3a5a5a', top: '#5a7a7a' },
    { floor: '#2a2418', f2: '#30291c', wall: '#6a5a3a', top: '#8a7a5a' },
    { floor: '#2a0e14', f2: '#321218', wall: '#6a2a3a', top: '#8a4a5a' },
    { floor: '#141a2a', f2: '#182032', wall: '#3a4a6a', top: '#5a6a8a' },
  ];

  function drawThief(ctx, p, t, col) {
    ctx.save(); ctx.translate(p.x, p.y);
    const bob = p.moving ? Math.sin(t * 14) * 1.5 : 0;
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(0, 9, 11, 5, 0, 0, 7); ctx.fill();
    ctx.rotate(p.ang);
    ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(-3, 0, 11, 0, 7); ctx.fill();
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, 10, 0, 7); ctx.fill();
    ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(1 + bob * 0.3, 0, 7, 0, 7); ctx.fill();
    ctx.fillStyle = '#e8b48a'; ctx.fillRect(4, -5, 4, 10);
    ctx.fillStyle = '#000'; ctx.fillRect(5, -4, 3, 3); ctx.fillRect(5, 1, 3, 3);
    if (p.dia) { ctx.fillStyle = '#7ad8ff'; ctx.beginPath(); ctx.moveTo(-12, -7); ctx.lineTo(-6, -1); ctx.lineTo(-12, 5); ctx.lineTo(-18, -1); ctx.fill(); }
    ctx.restore();
  }
  function drawGuard(ctx, g, t) {
    const gr = ctx.createRadialGradient(g.x, g.y, 6, g.x, g.y, g.range);
    gr.addColorStop(0, g.sus > 0.05 ? 'rgba(255,70,60,.42)' : g.mode === 'inv' ? 'rgba(255,190,80,.4)' : 'rgba(255,245,170,.32)');
    gr.addColorStop(1, 'rgba(255,245,170,0)');
    ctx.fillStyle = gr;
    ctx.beginPath(); ctx.moveTo(g.x, g.y);
    // duvarlara göre kesilmiş koni
    const N = 18;
    for (let i = 0; i <= N; i++) {
      const a = g.ang - g.half + (g.half * 2) * i / N;
      const d = g.rayLen ? g.rayLen[i] : g.range;
      ctx.lineTo(g.x + Math.cos(a) * d, g.y + Math.sin(a) * d);
    }
    ctx.closePath(); ctx.fill();
    ctx.save(); ctx.translate(g.x, g.y); ctx.rotate(g.ang);
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(0, 3, 13, 9, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#2f4a8a'; ctx.beginPath(); ctx.ellipse(0, 0, 9, 13, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#1a2340'; ctx.beginPath(); ctx.arc(0, 0, 8, 0, 7); ctx.fill();
    ctx.fillStyle = '#1a2340'; ctx.fillRect(4, -4, 6, 8);
    ctx.fillStyle = '#ffe'; ctx.fillRect(10, 6, 6, 3);
    ctx.restore();
    if (g.sus > 0.05) RG.text(ctx, g.sus > 0.6 ? '!' : '?', g.x, g.y - 22, { size: 18, color: g.sus > 0.6 ? '#ff3b3b' : '#ffd23f' });
    else if (g.mode === 'inv') RG.text(ctx, '?', g.x, g.y - 22, { size: 16, color: '#ffb43a' });
  }

  function cover(ctx, w, h, t) {
    ctx.save(); ctx.scale(w / W, h / H);
    ctx.fillStyle = '#1e1a28'; ctx.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 32) for (let x = 0; x < W; x += 32) { ctx.fillStyle = (x + y) / 32 % 2 ? '#241e30' : '#1e1a28'; ctx.fillRect(x, y, 32, 32); }
    ctx.fillStyle = '#5a5a70'; ctx.fillRect(600, 160, 220, 220);
    ctx.fillStyle = '#3a3a4a'; ctx.beginPath(); ctx.arc(710, 270, 80, 0, 7); ctx.fill();
    ctx.strokeStyle = '#aaa'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(710, 270, 40, t, t + 5); ctx.stroke();
    for (let i = 0; i < 4; i++) { const a = t + i * 1.57; ctx.fillStyle = '#ccc'; ctx.fillRect(710 + Math.cos(a) * 40 - 4, 270 + Math.sin(a) * 40 - 4, 8, 8); }
    drawThief(ctx, { x: 420, y: 330, ang: 0, moving: true }, t, C1);
    drawThief(ctx, { x: 470, y: 400, ang: -0.4, moving: true, dia: true }, t, C2);
    drawGuard(ctx, { x: 250, y: 250, ang: 0.5 + Math.sin(t) * 0.3, half: 0.55, range: 220, sus: 0, mode: 'p' }, t);
    for (let i = 0; i < 3; i++) { ctx.fillStyle = '#7ad8ff'; const x = 860 + i * 26, y = 460 + Math.sin(t * 3 + i) * 4; ctx.beginPath(); ctx.moveTo(x, y - 10); ctx.lineTo(x + 9, y); ctx.lineTo(x, y + 10); ctx.lineTo(x - 9, y); ctx.fill(); }
    RG.text(ctx, 'İKİLİ LABİRENT', 480, 150, { size: 60, color: '#39ff88', glow: '#39ff88' });
    RG.text(ctx, 'HIRSIZI', 480, 212, { size: 52, color: '#fff', glow: '#ff5ad0' });
    ctx.restore();
  }

  function create(host) {
    const mode = host.mode || 'L0';
    const solo = mode[0] === 'S';
    const lv = +mode.slice(1) || 0;
    const L = LEVELS[lv], TH = THEMES[lv];
    const parts = new RG.Particles();
    let S, bg = null, caughtN = 0;

    function build() {
      const grid = L.map.map((r) => r.split(''));
      S = { grid, t: 0, time: 0, P: [], guards: [], cams: [], dias: [], sw: {}, hack: { 1: 0, 2: 0 }, open: { 1: false, 2: false }, deliv: 0, total: 0, active: 0, state: 'play', stT: 0, msg: { txt: L.tip, t: 6 }, earned: 0, newBest: false, noise: null };
      let gi = 0, ci = 0;
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        const ch = grid[r][c], x = c * T + T / 2, y = OY + r * T + T / 2;
        let clear = true;
        if (ch === '1' || ch === '2') S.P[+ch - 1] = { i: +ch - 1, x, y, ang: 0, dia: false, moving: false, wcool: 0, sx: x, sy: y };
        else if (ch === 'G') {
          const path = L.guards[gi++] || [[c, r]];
          S.guards.push({ x, y, ang: 0, path, wi: 1 % path.length, route: [], mode: 'p', look: 0, sus: 0, range: 170, half: 0.58, spd: 62, rayLen: null });
        } else if (ch === 'C') { const d = L.cams[ci++] || { a: Math.PI / 2, sw: 1 }; S.cams.push({ x, y: OY + r * T + 6, base: d.a, sw: d.sw, ang: d.a, ph: c, range: 240, half: 0.3, sus: 0, rayLen: null }); }
        else if (ch === 'd') { S.dias.push({ x, y, by: -1, done: false }); S.total++; }
        else clear = false;
        if (clear) grid[r][c] = '.';
      }
      bg = null;
    }
    build();

    const cellAt = (c, r) => (c < 0 || r < 0 || c >= COLS || r >= ROWS ? '#' : S.grid[r][c]);
    function solidCell(c, r) {
      const ch = cellAt(c, r);
      if (ch === '#' || ch === 'p') return true;
      if (ch === 'V') return !S.open[1];
      if (ch === 'D') return !S.open[2];
      return false;
    }
    function blocksSight(x, y) {
      const c = Math.floor(x / T), r = Math.floor((y - OY) / T);
      return solidCell(c, r);
    }
    function moveCircle(p, dx, dy, rad) {
      const tryMove = (nx, ny) => {
        const c0 = Math.floor((nx - rad) / T), c1 = Math.floor((nx + rad) / T), r0 = Math.floor((ny - rad - OY) / T), r1 = Math.floor((ny + rad - OY) / T);
        for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
          if (!solidCell(c, r)) continue;
          const cx = RG.clamp(nx, c * T, c * T + T), cy = RG.clamp(ny, OY + r * T, OY + r * T + T);
          if ((nx - cx) ** 2 + (ny - cy) ** 2 < rad * rad) return false;
        }
        return true;
      };
      if (tryMove(p.x + dx, p.y)) p.x += dx;
      if (tryMove(p.x, p.y + dy)) p.y += dy;
    }
    function los(x0, y0, x1, y1) {
      const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 8);
      for (let i = 1; i < n; i++) if (blocksSight(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n)) return false;
      return true;
    }
    function rays(o) {
      const N = 18; o.rayLen = [];
      for (let i = 0; i <= N; i++) {
        const a = o.ang - o.half + o.half * 2 * i / N;
        let d = 0;
        while (d < o.range) { d += 8; if (blocksSight(o.x + Math.cos(a) * d, o.y + Math.sin(a) * d)) break; }
        o.rayLen.push(Math.min(d, o.range));
      }
    }
    function seesP(o, p) {
      const d = Math.hypot(p.x - o.x, p.y - o.y);
      if (d > o.range + 8) return false;
      if (d > 18 && Math.abs(RG.angleDiff(o.ang, Math.atan2(p.y - o.y, p.x - o.x))) > o.half) return false;
      return los(o.x, o.y, p.x, p.y);
    }
    // BFS yol bulma (bekçiler)
    function route(fc, fr, tc, tr) {
      if (solidCell(tc, tr)) return [];
      const prev = new Map(), q = [[fc, fr]], key = (c, r) => r * COLS + c;
      prev.set(key(fc, fr), null);
      while (q.length) {
        const [c, r] = q.shift();
        if (c === tc && r === tr) break;
        for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nc = c + dc, nr = r + dr, k = key(nc, nr);
          if (prev.has(k) || solidCell(nc, nr)) continue;
          prev.set(k, [c, r]); q.push([nc, nr]);
        }
      }
      if (!prev.has(key(tc, tr))) return [];
      const out = []; let cur = [tc, tr];
      while (cur) { out.unshift(cur); cur = prev.get(key(cur[0], cur[1])); }
      return out.slice(1).map(([c, r]) => ({ x: c * T + T / 2, y: OY + r * T + T / 2 }));
    }
    const cellOf = (o) => [Math.floor(o.x / T), Math.floor((o.y - OY) / T)];

    function alarm(why) {
      if (S.state !== 'play') return;
      S.state = 'caught'; S.stT = 0; S.why = why; caughtN++;
      host.sfx('die');
      const Sd = RG.sound; if (Sd && Sd.ac && !Sd.muted) for (let i = 0; i < 3; i++) Sd.tone({ type: 'sawtooth', f0: 600, f1: 1000, dur: 0.25, vol: 0.08, delay: i * 0.3 });
    }
    function win() {
      S.state = 'win'; S.stT = 0;
      S.earned = 1 + (S.deliv >= S.total ? 1 : 0) + (S.time <= L.par ? 1 : 0);
      const s = host.load();
      const st = (s.st || []).slice(); st[lv] = Math.max(st[lv] || 0, S.earned);
      const best = (s.best || []).slice();
      if (!best[lv] || S.time < best[lv]) { best[lv] = Math.round(S.time * 10) / 10; S.newBest = true; }
      host.save({ st, best, un: Math.max(s.un || 1, Math.min(LEVELS.length, lv + 2)), loot: (s.loot || 0) + S.deliv });
      host.sfx('win');
    }

    function inputFor(i) {
      const ks = [['KeyW', 'KeyS', 'KeyA', 'KeyD', 'KeyE'], ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter']];
      if (solo) {
        if (S.active !== i) return null;
        const st = host.stick('KeyW') || host.stick('ArrowUp');
        const v = st || { x: (host.down('KeyD') || host.down('ArrowRight') ? 1 : 0) - (host.down('KeyA') || host.down('ArrowLeft') ? 1 : 0), y: (host.down('KeyS') || host.down('ArrowDown') ? 1 : 0) - (host.down('KeyW') || host.down('ArrowUp') ? 1 : 0) };
        return { x: v.x, y: v.y, w: host.hit('KeyE') || host.hit('Enter') };
      }
      const k = ks[i], st = host.stick(k[0]);
      const v = st || { x: (host.down(k[3]) ? 1 : 0) - (host.down(k[2]) ? 1 : 0), y: (host.down(k[1]) ? 1 : 0) - (host.down(k[0]) ? 1 : 0) };
      return { x: v.x, y: v.y, w: host.hit(k[4]) || (i === 0 && host.hit('Space')) };
    }

    function update(dt) {
      parts.update(dt);
      S.t += dt; S.stT += dt;
      if (S.msg) { S.msg.t -= dt; if (S.msg.t <= 0) S.msg = null; }
      if (S.noise) { S.noise.t -= dt; if (S.noise.t <= 0) S.noise = null; }
      if (S.state === 'caught') { if (S.stT > 1.8) build(); return; }
      if (S.state === 'win') {
        if (S.stT > 1.2 && (host.hit('Enter') || host.hit('Space') || host.hit('Tap') || host.hit('KeyE'))) host.setMode(lv < LEVELS.length - 1 ? (solo ? 'S' : 'L') + (lv + 1) : mode);
        return;
      }
      S.time += dt;
      if (solo && (host.hit('Tab') || host.hit('ShiftLeft') || host.hit('KeyQ') || host.hit('Space'))) { S.active = 1 - S.active; host.sfx('flip'); }
      // hırsızlar
      for (const p of S.P) {
        const inp = inputFor(p.i);
        p.wcool = Math.max(0, p.wcool - dt);
        p.moving = false;
        if (!inp) continue;
        let { x, y } = inp; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
        const sp = p.dia ? 125 : 170;
        if (l > 0.1) { p.moving = true; p.ang = Math.atan2(y, x); moveCircle(p, x * sp * dt, y * sp * dt, 10); }
        if (inp.w && p.wcool <= 0) {
          p.wcool = 5; S.noise = { x: p.x, y: p.y, t: 0.8 }; host.sfx('whistle');
          let best = null, bd = 260;
          for (const g of S.guards) { const d = Math.hypot(g.x - p.x, g.y - p.y); if (d < bd) { bd = d; best = g; } }
          if (best) { const [tc, tr] = cellOf(p), [gc, gr] = cellOf(best); best.route = route(gc, gr, tc, tr); best.mode = 'inv'; best.look = 0; }
        }
      }
      // şalterler
      for (const [g, k1, k2] of [[1, 'a', 'b'], [2, 'c', 'e']]) {
        if (S.open[g]) continue;
        const on = (ch) => S.P.some((p) => cellAt(...cellOf(p)) === ch);
        const both = on(k1) && on(k2);
        const has = L.map.some((r) => r.indexOf(k1) >= 0);
        if (!has) continue;
        if (both) {
          const prev = S.hack[g];
          S.hack[g] += dt / 1.6;
          if (Math.floor(prev * 8) !== Math.floor(S.hack[g] * 8)) host.sfx('tick');
          if (S.hack[g] >= 1) { S.open[g] = true; host.sfx('door'); host.sfx('powerup'); bg = null; S.msg = { txt: g === 1 ? 'KASA AÇILDI! Elmasları minibüse taşıyın.' : 'Kapı açıldı!', t: 3 }; }
        } else S.hack[g] = Math.max(0, S.hack[g] - dt * 0.5);
      }
      // elmaslar
      for (const d of S.dias) {
        if (d.done) continue;
        if (d.by >= 0) { const p = S.P[d.by]; d.x = p.x; d.y = p.y; continue; }
        for (const p of S.P) if (!p.dia && Math.hypot(p.x - d.x, p.y - d.y) < 20) { p.dia = true; d.by = p.i; host.sfx('coin'); break; }
      }
      for (const p of S.P) {
        if (p.dia && cellAt(...cellOf(p)) === 'X') {
          const d = S.dias.find((q) => q.by === p.i && !q.done);
          if (d) { d.done = true; d.by = -2; S.deliv++; p.dia = false; host.sfx('powerup'); parts.burst(p.x, p.y, { n: 24, color: ['#7ad8ff', '#fff'], speed: 200 }); }
        }
      }
      // bekçiler
      for (const g of S.guards) updGuard(g, dt);
      // kameralar
      for (const c of S.cams) {
        c.ang = c.base + Math.sin(S.t * 0.9 + c.ph) * c.sw;
        rays(c);
        const seen = S.P.some((p) => seesP(c, p));
        c.sus = seen ? Math.min(1, c.sus + dt * 2) : Math.max(0, c.sus - dt);
        if (c.sus >= 1) alarm('Kamera sizi kaydetti!');
      }
      // lazerler
      for (const p of S.P) {
        const [c, r] = cellOf(p);
        for (let rr = r - 1; rr <= r + 1; rr++) for (let cc = c - 1; cc <= c + 1; cc++) {
          if (cellAt(cc, rr) !== 'z' || !laserOn(cc, rr)) continue;
          const vert = cellAt(cc, rr - 1) === 'z' || cellAt(cc, rr + 1) === 'z';
          const bx = cc * T + T / 2, by = OY + rr * T + T / 2;
          if (vert ? Math.abs(p.x - bx) < 12 && Math.abs(p.y - by) < T / 2 + 2 : Math.abs(p.y - by) < 12 && Math.abs(p.x - bx) < T / 2 + 2) alarm('Lazere değdin!');
        }
      }
      // çıkış
      if (S.deliv >= L.need && S.P.every((p) => cellAt(...cellOf(p)) === 'X')) win();
    }
    function laserOn(c, r) {
      // aynı hat aynı fazda
      let k = c * 0.0 + r * 0.0;
      const vert = cellAt(c, r - 1) === 'z' || cellAt(c, r + 1) === 'z';
      k = vert ? c * 0.61 : r * 0.61;
      return (S.t + k) % 3.4 < 1.9;
    }
    function updGuard(g, dt) {
      // hedef seçimi
      if (!g.route.length) {
        if (g.mode === 'inv') {
          g.look += dt; g.ang += Math.sin(g.look * 3) * dt * 2.5;
          if (g.look > 2.2) { g.mode = 'p'; }
        } else {
          const [tc, tr] = g.path[g.wi];
          const [gc, gr] = cellOf(g);
          if (gc === tc && gr === tr) { g.wi = (g.wi + 1) % g.path.length; g.look = 0.6; }
          else g.route = route(gc, gr, tc, tr);
          if (!g.route.length && g.path.length === 1) g.ang += dt * 0.8;
        }
      }
      if (g.look > 0 && g.mode === 'p') { g.look -= dt; }
      else if (g.route.length) {
        const n = g.route[0], dx = n.x - g.x, dy = n.y - g.y, d = Math.hypot(dx, dy);
        const sp = g.spd * (g.mode === 'inv' ? 1.5 : 1) * dt;
        const ta = Math.atan2(dy, dx);
        g.ang += RG.clamp(RG.angleDiff(g.ang, ta), -dt * 5, dt * 5);
        if (d <= sp) { g.x = n.x; g.y = n.y; g.route.shift(); }
        else { g.x += dx / d * sp; g.y += dy / d * sp; }
      }
      rays(g);
      let seen = false, close = false;
      for (const p of S.P) if (seesP(g, p)) { seen = true; if (Math.hypot(p.x - g.x, p.y - g.y) < 70) close = true; }
      g.sus = seen ? Math.min(1, g.sus + dt * (close ? 3.5 : 1.9)) : Math.max(0, g.sus - dt * 0.7);
      if (seen && Math.random() < dt * 4) host.sfx('tick');
      if (g.sus >= 1) alarm('Bekçi sizi gördü!');
    }

    function buildBg() {
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      const g = cv.getContext('2d');
      g.fillStyle = '#0b0918'; g.fillRect(0, 0, W, H);
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        const ch = S.grid[r][c], x = c * T, y = OY + r * T;
        g.fillStyle = (c + r) % 2 ? TH.floor : TH.f2; g.fillRect(x, y, T, T);
        if (ch === 'X') { g.fillStyle = '#1a3a22'; g.fillRect(x, y, T, T); g.fillStyle = 'rgba(57,255,136,.25)'; g.fillRect(x + 2, y + 2, T - 4, T - 4); }
      }
      // minibüs
      let xs = [], ys = [];
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (S.grid[r][c] === 'X') { xs.push(c); ys.push(r); }
      if (xs.length) {
        const x0 = Math.min(...xs) * T, y0 = OY + Math.min(...ys) * T, w = (Math.max(...xs) - Math.min(...xs) + 1) * T, h = (Math.max(...ys) - Math.min(...ys) + 1) * T;
        g.strokeStyle = '#39ff88'; g.lineWidth = 2; g.setLineDash([6, 4]); g.strokeRect(x0 + 2, y0 + 2, w - 4, h - 4); g.setLineDash([]);
        g.fillStyle = '#39ff88'; g.font = 'bold 10px ' + RG.FONT; g.textAlign = 'center'; g.fillText('ÇIKIŞ', x0 + w / 2, y0 + h / 2 + 3);
      }
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        const ch = S.grid[r][c], x = c * T, y = OY + r * T;
        if (ch === '#') {
          g.fillStyle = TH.wall; g.fillRect(x, y, T, T);
          g.fillStyle = TH.top; g.fillRect(x, y, T, T - 8);
          g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x, y + T - 8, T, 8);
        } else if (ch === 'p') {
          g.fillStyle = '#3a2a1a'; g.fillRect(x + 4, y + 8, T - 8, T - 10);
          g.fillStyle = '#2a7a3a'; g.beginPath(); g.arc(x + T / 2, y + 12, 12, 0, 7); g.fill();
          g.fillStyle = '#3a9a4a'; g.beginPath(); g.arc(x + T / 2 - 4, y + 9, 6, 0, 7); g.fill();
        } else if ('abce'.indexOf(ch) >= 0) {
          const col = 'ab'.indexOf(ch) >= 0 ? '#ffd23f' : '#c77dff';
          g.fillStyle = '#111'; g.fillRect(x + 3, y + 3, T - 6, T - 6);
          g.strokeStyle = col; g.lineWidth = 2; g.strokeRect(x + 5, y + 5, T - 10, T - 10);
          g.fillStyle = col; g.font = 'bold 12px ' + RG.FONT; g.textAlign = 'center'; g.fillText(ch === 'a' || ch === 'c' ? 'A' : 'B', x + T / 2, y + T / 2 + 4);
        }
      }
      return cv;
    }

    function draw(ctx) {
      if (!bg) bg = buildBg();
      ctx.drawImage(bg, 0, 0);
      const t = S.t;
      // kapılar
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        const ch = S.grid[r][c], x = c * T, y = OY + r * T;
        if (ch === 'V') {
          if (!S.open[1]) {
            ctx.fillStyle = '#7a7a90'; ctx.fillRect(x, y, T, T);
            ctx.strokeStyle = '#ccc'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x + T / 2, y + T / 2, 10, 0, 7); ctx.stroke();
            ctx.save(); ctx.translate(x + T / 2, y + T / 2); ctx.rotate(S.hack[1] * 12);
            ctx.fillStyle = '#ddd'; for (let i = 0; i < 4; i++) { ctx.rotate(1.57); ctx.fillRect(-1.5, -12, 3, 7); }
            ctx.restore();
          } else { ctx.fillStyle = '#3a3a48'; ctx.fillRect(x, y + T - 5, T, 5); }
        } else if (ch === 'D') {
          if (!S.open[2]) { ctx.fillStyle = '#6a4a8a'; ctx.fillRect(x, y, T, T); ctx.fillStyle = '#c77dff'; ctx.fillRect(x + 2, y + T / 2 - 2, T - 4, 4); }
        } else if (ch === 'z') {
          const on = laserOn(c, r), vert = cellAt(c, r - 1) === 'z' || cellAt(c, r + 1) === 'z';
          const cx = x + T / 2, cy = y + T / 2;
          if (on) {
            ctx.fillStyle = 'rgba(255,40,60,.3)'; if (vert) ctx.fillRect(cx - 6, y, 12, T); else ctx.fillRect(x, cy - 6, T, 12);
            ctx.fillStyle = '#ff2a3a'; if (vert) ctx.fillRect(cx - 2, y, 4, T); else ctx.fillRect(x, cy - 2, T, 4);
          } else {
            const k = vert ? c * 0.61 : r * 0.61, warn = (S.t + k) % 3.4 > 2.9 && Math.sin(t * 40) > 0;
            ctx.fillStyle = warn ? 'rgba(255,60,60,.6)' : 'rgba(255,60,60,.15)';
            for (let i = 0; i < T; i += 6) { if (vert) ctx.fillRect(cx - 1, y + i, 2, 3); else ctx.fillRect(x + i, cy - 1, 3, 2); }
          }
        }
      }
      // şalter ilerlemesi
      for (const [g, k1, k2] of [[1, 'a', 'b'], [2, 'c', 'e']]) {
        if (S.open[g] || S.hack[g] <= 0) continue;
        for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
          const ch = S.grid[r][c];
          if (ch !== k1 && ch !== k2) continue;
          ctx.strokeStyle = '#39ff88'; ctx.lineWidth = 4; ctx.beginPath();
          ctx.arc(c * T + T / 2, OY + r * T + T / 2, 18, -Math.PI / 2, -Math.PI / 2 + S.hack[g] * Math.PI * 2); ctx.stroke();
        }
      }
      // elmaslar
      for (const d of S.dias) {
        if (d.done || d.by >= 0) continue;
        const by = Math.sin(t * 3 + d.x) * 2;
        ctx.save(); ctx.shadowColor = '#7ad8ff'; ctx.shadowBlur = 12;
        ctx.fillStyle = '#7ad8ff'; ctx.beginPath(); ctx.moveTo(d.x, d.y - 10 + by); ctx.lineTo(d.x + 9, d.y + by); ctx.lineTo(d.x, d.y + 10 + by); ctx.lineTo(d.x - 9, d.y + by); ctx.fill();
        ctx.restore();
        ctx.fillStyle = '#fff'; ctx.fillRect(d.x - 2, d.y - 5 + by, 3, 3);
      }
      if (S.noise) { ctx.strokeStyle = 'rgba(255,255,255,' + S.noise.t + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(S.noise.x, S.noise.y, (0.8 - S.noise.t) * 300, 0, 7); ctx.stroke(); }
      for (const c of S.cams) {
        const gr = ctx.createRadialGradient(c.x, c.y, 4, c.x, c.y, c.range);
        gr.addColorStop(0, c.sus > 0.05 ? 'rgba(255,60,60,.4)' : 'rgba(120,200,255,.3)'); gr.addColorStop(1, 'rgba(120,200,255,0)');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(c.x, c.y);
        for (let i = 0; i <= 18; i++) { const a = c.ang - c.half + c.half * 2 * i / 18, d = c.rayLen ? c.rayLen[i] : c.range; ctx.lineTo(c.x + Math.cos(a) * d, c.y + Math.sin(a) * d); }
        ctx.closePath(); ctx.fill();
        ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.ang); ctx.fillStyle = '#ccc'; ctx.fillRect(-6, -6, 18, 12); ctx.fillStyle = '#222'; ctx.fillRect(10, -4, 4, 8); ctx.restore();
        ctx.fillStyle = Math.sin(t * 8) > 0 ? '#ff2a2a' : '#600'; ctx.beginPath(); ctx.arc(c.x, c.y, 3, 0, 7); ctx.fill();
      }
      for (const g of S.guards) drawGuard(ctx, g, t);
      S.P.forEach((p) => {
        drawThief(ctx, p, t, p.i ? C2 : C1);
        if (solo && S.active === p.i) { ctx.strokeStyle = p.i ? C2 : C1; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x, p.y, 16 + Math.sin(t * 6) * 2, 0, 7); ctx.stroke(); }
        if (p.wcool > 0) { ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fillRect(p.x - 10, p.y + 15, 20 * (1 - p.wcool / 5), 2); }
      });
      parts.draw(ctx);
      // HUD
      ctx.fillStyle = '#0b0918'; ctx.fillRect(0, 0, W, OY);
      RG.text(ctx, (lv + 1) + '. ' + L.name + (solo ? ' (Tek)' : ''), 12, 14, { size: 14, align: 'left', color: '#39ff88' });
      RG.text(ctx, '⏱ ' + fmt(S.time) + ' / ' + fmt(L.par), 420, 14, { size: 14, color: S.time <= L.par ? '#fff' : '#ff8a8a' });
      RG.text(ctx, '◆ ' + S.deliv + '/' + L.need + (S.total > L.need ? ' (+' + (S.total - L.need) + ' bonus)' : ''), 600, 14, { size: 14, color: '#7ad8ff' });
      RG.text(ctx, RG.touchUI ? (solo ? '⇄ değiştir • ISLIK' : 'ISLIK') : solo ? 'Tab: değiştir • E: ıslık' : 'E / Enter: ıslık', W - 10, 14, { size: 12, align: 'right', color: '#8f87bd' });
      if (S.msg && S.state === 'play') {
        ctx.globalAlpha = Math.min(1, S.msg.t);
        ctx.fillStyle = 'rgba(10,8,20,.85)'; ctx.fillRect(130, 40, 700, 28);
        RG.text(ctx, S.msg.txt, 480, 54, { size: 13, color: '#ffe94a' });
        ctx.globalAlpha = 1;
      }
      if (S.state === 'caught') {
        ctx.fillStyle = 'rgba(255,0,0,' + (0.25 + Math.sin(S.stT * 20) * 0.12) + ')'; ctx.fillRect(0, OY, W, H - OY);
        RG.text(ctx, 'ALARM!', 480, 230, { size: 64, color: '#fff', glow: '#ff2a2a' });
        RG.text(ctx, S.why || '', 480, 290, { size: 20, color: '#ffe94a' });
      }
      if (S.state === 'win') {
        ctx.fillStyle = 'rgba(5,3,15,.82)'; ctx.fillRect(0, 0, W, H);
        RG.text(ctx, 'VURGUN TAMAM!', 480, 150, { size: 56, color: '#39ff88', glow: '#39ff88' });
        RG.text(ctx, stars(S.earned), 480, 225, { size: 50, color: '#ffe94a', glow: '#ffe94a' });
        RG.text(ctx, '✓ ' + L.need + ' elmas   ' + (S.deliv >= S.total ? '✓' : '✗') + ' Tüm elmaslar (' + S.deliv + '/' + S.total + ')   ' + (S.time <= L.par ? '✓' : '✗') + ' ' + fmt(L.par) + ' altında', 480, 290, { size: 15, color: '#ddd' });
        RG.text(ctx, 'Süre ' + fmt(S.time) + (S.newBest ? '  • YENİ REKOR' : '') + (caughtN ? '  • ' + caughtN + ' alarm' : ''), 480, 325, { size: 15, color: '#8fd' });
        if (S.stT > 1.2) RG.text(ctx, lv < LEVELS.length - 1 ? 'Enter / dokun: sonraki bölüm' : 'Tüm işler bitti! Enter: tekrar', 480, 400, { size: 18, color: '#fff' });
      }
    }
    return { update, draw, dbg: () => S };
  }

  Portal.register('ikili-kasa-soygunu', {
    controls: [['WASD', '1. hırsız'], ['Oklar', '2. hırsız'], ['E / Enter', 'Islık'], ['Tab', 'Tek kişide değiştir']],
    touch(mode) {
      if (mode && mode[0] === 'S') return { tap: 'Enter', left: [[{ stick: ['KeyW', 'KeyS', 'KeyA', 'KeyD'], c: C1 }]], right: [[{ k: 'Tab', l: '⇄', c: '#ffd23f' }], [{ k: 'KeyE', l: 'ISLIK', big: true, c: '#fff' }]] };
      return {
        tap: 'Enter', leftTitle: '1P', rightTitle: '2P',
        left: [[{ stick: ['KeyW', 'KeyS', 'KeyA', 'KeyD'], c: C1 }, { k: 'KeyE', l: 'ISLIK' }]],
        right: [[{ k: 'Enter', l: 'ISLIK' }, { stick: ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'], c: C2 }]],
      };
    },
    modes(s) {
      const un = s.un || 1, st = s.st || [], best = s.best || [];
      const item = (p, i, l) => ({
        id: p + i, label: (i + 1) + '. ' + l.name + (p === 'S' ? ' • Tek' : ''), locked: i >= un,
        sub: i >= un ? 'Önceki işi bitir' : st[i] ? stars(st[i]) + ' • ' + fmt(best[i] || 0) : p === 'S' ? 'Tab ile hırsız değiştir' : '2 kişi, aynı klavye',
      });
      return LEVELS.map((l, i) => item('L', i, l)).concat(LEVELS.map((l, i) => item('S', i, l)));
    },
    stat(s) {
      if (!s.un) return '';
      const tot = (s.st || []).reduce((a, b) => a + (b || 0), 0);
      return 'İş ' + Math.min(s.un - 1, LEVELS.length) + '/' + LEVELS.length + ' • ★' + tot + '/15 • ◆' + (s.loot || 0);
    },
    cover, create,
  });
})();
