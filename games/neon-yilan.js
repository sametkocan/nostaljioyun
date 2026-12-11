/* ==========================================================
   NEON YILAN  (1P macera / sonsuz, 2P düello)
   - Oklar / WASD: yön   •  Space (basılı): Turbo (x2 puan)
   - Macera: 6 dünya x 5 bölüm. Her bölümde hedef kadar yem ye.
     Yıldızlar: bitir / hedef süre altı / hiç ölmeden.
     Dünyalar yıldızla açılır. Portallar, lazer kapıları, kayan
     bloklar, zehirli yemler ve karanlık bölümler.
   - Klasik (duvara çarpınca biter) ve Duvar Geçişli sonsuz mod.
   - Güçlendirmeler: Hayalet, Ağır Çekim, Mıknatıs, x2, Makas.
   - Altın yem: kısa süre kalır, 5 puan ve combo.
   - Yılan Dolabı: yıldız/rekorla açılan 8 desen.
   - 2 Kişi Düello: WASD vs Oklar, 3 tur kazanan alır.
   ========================================================== */
(function () {
  'use strict';
  const W = 960, H = 540, CS = 24, COLS = 40, ROWS = 21, TOP = 36;
  const DIRS = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] };
  const OPP = { U: 'D', D: 'U', L: 'R', R: 'L' };
  const WORLDS = [
    { name: 'NEON BAHÇE', bg: '#040d09', grid: 'rgba(57,255,136,.05)', wall: '#1f8f5a', acc: '#39ff88' },
    { name: 'PORTAL VADİSİ', bg: '#0a0618', grid: 'rgba(178,107,255,.06)', wall: '#6a3ad0', acc: '#b26bff' },
    { name: 'LAZER FABRİKASI', bg: '#120606', grid: 'rgba(255,80,80,.05)', wall: '#8a2a2a', acc: '#ff3b3b' },
    { name: 'KAYAN BLOKLAR', bg: '#04101a', grid: 'rgba(0,200,255,.06)', wall: '#1d6a9a', acc: '#00c8ff' },
    { name: 'KARANLIK BATAKLIK', bg: '#070a04', grid: 'rgba(170,255,60,.04)', wall: '#4a6a1a', acc: '#b4ff3a' },
    { name: 'NEON ÇEKİRDEK', bg: '#0d0414', grid: 'rgba(255,43,214,.06)', wall: '#a01e86', acc: '#ff2bd6' },
  ];
  const WORLD_REQ = [0, 8, 18, 30, 42, 55];

  /* ---------------- Harita şablonları ---------------- */
  const hl = (p, c, r, n) => { for (let i = 0; i < n; i++) p(c + i, r); };
  const vl = (p, c, r, n) => { for (let i = 0; i < n; i++) p(c, r + i); };
  const box = (p, c, r, w, h) => { for (let y = 0; y < h; y++) hl(p, c, r + y, w); };
  const outline = (p, c, r, w, h) => { hl(p, c, r, w); hl(p, c, r + h - 1, w); vl(p, c, r, h); vl(p, c + w - 1, r, h); };
  function seeded(seed) { let s = seed % 2147483647 || 1; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }
  const LAYOUTS = [
    () => {},
    (p) => { for (const [c, r] of [[9, 4], [28, 4], [9, 14], [28, 14], [18, 9]]) box(p, c, r, 3, 3); },
    (p) => { hl(p, 6, 5, 12); hl(p, 22, 5, 12); hl(p, 6, 15, 12); hl(p, 22, 15, 12); },
    (p) => { hl(p, 13, 10, 14); vl(p, 19, 3, 15); vl(p, 20, 3, 15); },
    (p) => { vl(p, 13, 1, 7); vl(p, 13, 13, 7); vl(p, 26, 1, 7); vl(p, 26, 13, 7); hl(p, 17, 10, 6); },
    (p) => { vl(p, 13, 1, 19); vl(p, 26, 1, 19); hl(p, 27, 6, 11); hl(p, 27, 14, 11); hl(p, 14, 5, 5); hl(p, 21, 15, 5); },
    (p, rnd) => { for (let i = 0; i < 16; i++) box(p, 3 + Math.floor(rnd() * 33), 1 + Math.floor(rnd() * 18), 2, 2); },
    (p) => { outline(p, 8, 3, 24, 15); outline(p, 13, 6, 14, 9); box(p, 17, 9, 6, 3); },
    (p) => { vl(p, 8, 1, 13); vl(p, 16, 7, 13); vl(p, 24, 1, 13); vl(p, 32, 7, 13); },
    (p) => { for (let c = 6; c < 36; c += 6) for (let r = 3; r < 19; r += 4) box(p, c, r, 2, 2); },
    (p) => { outline(p, 5, 2, 30, 17); box(p, 16, 8, 8, 5); },
    (p) => { for (let i = 0; i < 9; i++) { hl(p, 8 + i * 2, 2 + i, 2); hl(p, 30 - i * 2, 18 - i, 2); } },
    (p) => { for (const c of [9, 19, 29]) { vl(p, c, 4, 13); vl(p, c + 4, 4, 13); hl(p, c, 10, 5); } },
    (p) => { hl(p, 1, 4, 32); hl(p, 7, 8, 32); hl(p, 1, 12, 32); hl(p, 7, 16, 32); },
    (p) => { for (const [c, r, a, b] of [[3, 2, 1, 1], [36, 2, -1, 1], [3, 18, 1, -1], [36, 18, -1, -1]]) { hl(p, Math.min(c, c + a * 5), r, 6); vl(p, c, Math.min(r, r + b * 5), 6); } outline(p, 15, 6, 10, 9); },
  ];
  // [şablon, hedef, hız (adım/sn), özellikler]  g: lazer kapısı, p: portal, x: zehir, w: duvarsız, m: kayan blok, d: karanlık
  const LEVELS = [
    [0, 8, 7, ''], [1, 10, 7.5, ''], [2, 12, 8, ''], [3, 12, 8, 'x'], [4, 15, 8.5, 'x'],
    [6, 12, 8, 'pw'], [5, 14, 8.5, 'p'], [9, 15, 8.5, 'p'], [7, 15, 9, 'px'], [8, 18, 9, 'p'],
    [2, 14, 9, 'g'], [10, 15, 9, 'g'], [12, 16, 9.5, 'gx'], [13, 16, 9.5, 'g'], [5, 18, 10, 'gp'],
    [1, 15, 9.5, 'm'], [9, 16, 10, 'm'], [11, 18, 10, 'mx'], [14, 18, 10, 'mg'], [3, 20, 10.5, 'mp'],
    [6, 16, 10, 'dw'], [7, 18, 10, 'dx'], [12, 18, 10.5, 'dg'], [10, 20, 10.5, 'dm'], [13, 20, 11, 'dxp'],
    [14, 22, 11, 'gpm'], [11, 22, 11, 'gmx'], [5, 24, 11.5, 'gpd'], [9, 24, 12, 'gmxp'], [7, 30, 12, 'gpmxd'],
  ];
  const parTime = (lv) => Math.round(LEVELS[lv][1] * 3.4 + 12);

  /* ---------------- Desenler ---------------- */
  const SKINS = [
    { id: 'neon', name: 'Neon Yeşil', req: null, col: () => '#39ff88' },
    { id: 'buz', name: 'Buz Mavisi', req: ['stars', 6], col: (i) => (i % 3 ? '#00f0ff' : '#9af8ff') },
    { id: 'zebra', name: 'Retro Zebra', req: ['food', 250], col: (i) => (i % 2 ? '#ff2bd6' : '#ffe94a') },
    { id: 'ates', name: 'Ateş', req: ['best', 60], col: (i, t) => 'hsl(' + (18 + Math.sin(i * 0.5 - t * 7) * 18) + ',100%,55%)' },
    { id: 'gokkusagi', name: 'Gökkuşağı', req: ['stars', 24], col: (i, t) => 'hsl(' + ((i * 18 + t * 140) % 360) + ',100%,60%)' },
    { id: 'hayalet', name: 'Hayalet', req: ['duel', 10], col: (i, t) => 'rgba(220,230,255,' + (0.45 + Math.sin(i * 0.6 + t * 4) * 0.25) + ')' },
    { id: 'altin', name: 'Altın', req: ['stars', 54], col: (i, t) => (Math.floor(i - t * 12) % 6 === 0 ? '#fff6c0' : '#ffcf3a') },
    { id: 'galaksi', name: 'Galaksi', req: ['stars', 84], col: (i, t) => 'hsl(' + (250 + Math.sin(i * 0.3 + t * 2) * 50) + ',90%,' + (50 + Math.sin(i * 1.7) * 15) + '%)' },
  ];
  const REQ_TXT = { stars: (n) => n + ' yıldız topla', food: (n) => 'Toplam ' + n + ' yem ye', best: (n) => 'Sonsuz modda ' + n + ' puan yap', duel: (n) => 'Düelloda ' + n + ' tur kazan' };
  function totalStars(s) { let n = 0; for (const k in s.stars || {}) n += s.stars[k]; return n; }
  function skinOpen(sk, s) {
    if (!sk.req) return true;
    const [k, n] = sk.req;
    const v = k === 'stars' ? totalStars(s) : k === 'food' ? s.food || 0 : k === 'best' ? Math.max(s.bestK || 0, s.bestG || 0) : s.duelWins || 0;
    return v >= n;
  }

  const POW = {
    ghost: { name: 'HAYALET', col: '#dfe6ff', icon: '👻', dur: 7 },
    slow: { name: 'AĞIR ÇEKİM', col: '#00c8ff', icon: '◷', dur: 7 },
    magnet: { name: 'MIKNATIS', col: '#ff3b3b', icon: '∪', dur: 9 },
    x2: { name: 'ÇİFT PUAN', col: '#ffe94a', icon: 'x2', dur: 10 },
    cut: { name: 'MAKAS', col: '#ff2bd6', icon: '✂', dur: 0 },
  };

  /* ---------------- Çizim yardımcıları ---------------- */
  const cx = (c) => c * CS + CS / 2, cy = (r) => TOP + r * CS + CS / 2;
  function drawSnakeBody(ctx, pts, colFn, t, width, alpha) {
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    const n = pts.length;
    for (let pass = 0; pass < 2; pass++) {
      for (let i = n - 1; i > 0; i--) {
        const a = pts[i], b = pts[i - 1];
        if (Math.abs(a[0] - b[0]) > CS * 1.5 || Math.abs(a[1] - b[1]) > CS * 1.5) continue;
        const k = 1 - (i / n) * 0.35;
        ctx.strokeStyle = pass === 0 ? colFn(i, t) : 'rgba(255,255,255,.25)';
        ctx.lineWidth = pass === 0 ? width * k : width * k * 0.3;
        if (pass === 0) { ctx.shadowColor = colFn(i, t); ctx.shadowBlur = i < 30 ? 12 : 0; } else ctx.shadowBlur = 0;
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      }
    }
    ctx.restore();
  }
  function drawHead(ctx, x, y, dir, col, w) {
    const [dx, dy] = DIRS[dir];
    ctx.save();
    ctx.shadowColor = col; ctx.shadowBlur = 16;
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, w * 0.6, 0, 7); ctx.fill();
    ctx.shadowBlur = 0;
    const px = -dy, py = dx;
    for (const s of [-1, 1]) {
      const ex = x + dx * 4 + px * s * 5, ey = y + dy * 4 + py * s * 5;
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex, ey, 3.4, 0, 7); ctx.fill();
      ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(ex + dx * 1.3, ey + dy * 1.3, 1.7, 0, 7); ctx.fill();
    }
    ctx.restore();
  }
  function drawFood(ctx, x, y, kind, t) {
    const pulse = 1 + Math.sin(t * 6) * 0.12;
    ctx.save();
    if (kind === 'gold') {
      ctx.shadowColor = '#ffcf3a'; ctx.shadowBlur = 18; ctx.fillStyle = '#ffcf3a';
      ctx.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5 + t; const r = (i % 2 ? 4.5 : 10) * pulse; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
      ctx.fill();
    } else if (kind === 'poison') {
      ctx.shadowColor = '#b26bff'; ctx.shadowBlur = 12; ctx.fillStyle = '#8a3aff';
      ctx.beginPath(); ctx.arc(x, y, 7.5 * pulse, 0, 7); ctx.fill();
      ctx.fillStyle = '#1a0530'; ctx.fillRect(x - 3, y - 3, 2, 2); ctx.fillRect(x + 1, y - 3, 2, 2); ctx.fillRect(x - 3, y + 2, 6, 1.5);
    } else {
      ctx.shadowColor = '#ff3b6a'; ctx.shadowBlur = 14; ctx.fillStyle = '#ff3b6a';
      ctx.beginPath(); ctx.arc(x, y + 1, 7.5 * pulse, 0, 7); ctx.fill();
      ctx.shadowBlur = 0; ctx.fillStyle = '#39ff88'; ctx.fillRect(x, y - 9, 4, 4);
      ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(x - 4, y - 3, 3, 3);
    }
    ctx.restore();
  }

  function cover(ctx, w, h, t) {
    ctx.save(); ctx.scale(w / 320, h / 200);
    ctx.fillStyle = '#040d09'; ctx.fillRect(0, 0, 320, 200);
    ctx.strokeStyle = 'rgba(57,255,136,.08)';
    for (let x = 0; x < 320; x += 16) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 200); ctx.stroke(); }
    for (let y = 0; y < 200; y += 16) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(320, y); ctx.stroke(); }
    const pts = [];
    for (let i = 0; i < 26; i++) { const k = t * 2.2 - i * 0.16; pts.push([160 + Math.cos(k) * 95 + Math.cos(k * 3) * 12, 110 + Math.sin(k * 2) * 45]); }
    ctx.save(); ctx.scale(1, 1);
    drawSnakeBody(ctx, pts, (i, tt) => 'hsl(' + ((140 + i * 6 + tt * 40) % 360) + ',100%,60%)', t, 13);
    ctx.restore();
    const k = t * 2.2, hx = pts[0][0], hy = pts[0][1];
    const nx = 160 + Math.cos(k + 0.05) * 95 + Math.cos((k + 0.05) * 3) * 12, ny = 110 + Math.sin((k + 0.05) * 2) * 45;
    const dir = Math.abs(nx - hx) > Math.abs(ny - hy) ? (nx > hx ? 'R' : 'L') : (ny > hy ? 'D' : 'U');
    drawHead(ctx, hx, hy, dir, '#39ff88', 13);
    drawFood(ctx, 250, 60, 'gold', t); drawFood(ctx, 70, 160, 'apple', t);
    RG.text(ctx, 'NEON YILAN', 128, 26, { size: 26, color: '#39ff88', glow: '#39ff88' });
    ctx.restore();
  }

  /* ---------------- Oyun ---------------- */
  function create(host) {
    const mode = String(host.mode || 'macera');
    const save = () => host.load();
    let scene = mode === 'macera' ? 'map' : mode === 'dolap' ? 'skins' : 'play';
    let time = 0;
    const parts = new RG.Particles();
    const floats = [];
    let shake = 0, flash = null;

    // Seçim ekranı imleçleri
    let mapSel = Math.min(LEVELS.length - 1, Math.max(0, (save().unlocked || 1) - 1));
    let skinSel = Math.max(0, SKINS.findIndex((s) => s.id === (save().skin || 'neon')));

    // Bölüm durumu
    let lvIdx = -1, world = null, walls = null, wrap = false, gates = [], portals = [], movers = [], dark = false;
    let reach = [], foods = [], pows = [], snakes = [], state = 'ready', stateT = 0;
    let eaten = 0, goal = 0, levelTime = 0, deaths = 0, score = 0, combo = 0, comboT = 0, foodCount = 0;
    let active = {}; let duel = null, lastStars = 0, starInfo = null;
    const two = mode === 'duello';
    const endless = mode === 'klasik' || mode === 'gecis';

    function key(c, r) { return r * COLS + c; }
    function isWall(c, r) { return walls[key(c, r)] === 1; }

    function buildArena(layoutIdx, flags, seed) {
      walls = new Uint8Array(COLS * ROWS);
      wrap = flags.indexOf('w') >= 0;
      const put = (c, r) => { if (c >= 0 && r >= 0 && c < COLS && r < ROWS) walls[key(c, r)] = 1; };
      if (!wrap) { hl(put, 0, 0, COLS); hl(put, 0, ROWS - 1, COLS); vl(put, 0, 0, ROWS); vl(put, COLS - 1, 0, ROWS); }
      const rnd = seeded(seed);
      LAYOUTS[layoutIdx](put, rnd);
      // başlangıç alanı (ve 2P'de sağ taraf) temiz
      for (let r = 8; r <= 12; r++) for (let c = 1; c <= 11; c++) walls[key(c, r)] = 0;
      if (two) for (let r = 8; r <= 12; r++) for (let c = 28; c <= 38; c++) walls[key(c, r)] = 0;
      gates = []; portals = []; movers = [];
      const nG = (flags.match(/g/g) || []).length ? 4 : 0;
      for (let tries = 0; gates.length < nG && tries < 400; tries++) {
        const c = 14 + Math.floor(rnd() * 24), r = 1 + Math.floor(rnd() * 15), vert = rnd() < 0.5;
        const cells = [];
        for (let i = 0; i < 4; i++) { const cc = vert ? c : c + i, rr = vert ? r + i : r; if (cc >= COLS - 1 || rr >= ROWS - 1 || walls[key(cc, rr)]) break; cells.push([cc, rr]); }
        if (cells.length < 4) continue;
        if (gates.some((g) => g.cells.some(([a, b]) => Math.abs(a - c) < 4 && Math.abs(b - r) < 4))) continue;
        gates.push({ cells, phase: rnd() * 4, on: false, warn: false });
      }
      if (flags.indexOf('m') >= 0) {
        for (let tries = 0; movers.length < 4 && tries < 400; tries++) {
          const c = 13 + Math.floor(rnd() * 24), r = 1 + Math.floor(rnd() * 18), vert = rnd() < 0.5;
          let n = 0;
          while (n < 9) { const cc = vert ? c : c + n, rr = vert ? r + n : r; if (cc >= COLS || rr >= ROWS || walls[key(cc, rr)] || gates.some((g) => g.cells.some(([a, b]) => a === cc && b === rr))) break; n++; }
          if (n < 6) continue;
          movers.push({ c, r, vert, lo: 0, hi: n - 1, pos: 0, dir: 1, t: rnd() * 0.3, prev: 0 });
        }
      }
      dark = flags.indexOf('d') >= 0;
      // erişilebilir hücreler (BFS)
      const seen = new Uint8Array(COLS * ROWS), q = [[6, 10]];
      seen[key(6, 10)] = 1;
      while (q.length) {
        const [c, r] = q.pop();
        for (const d of 'UDLR') {
          let nc = c + DIRS[d][0], nr = r + DIRS[d][1];
          if (wrap) { nc = (nc + COLS) % COLS; nr = (nr + ROWS) % ROWS; }
          if (nc < 0 || nr < 0 || nc >= COLS || nr >= ROWS) continue;
          const k = key(nc, nr);
          if (seen[k] || walls[k]) continue;
          seen[k] = 1; q.push([nc, nr]);
        }
      }
      reach = [];
      for (let i = 0; i < seen.length; i++) if (seen[i]) reach.push(i);
      if (flags.indexOf('p') >= 0) {
        const cols = ['#00f0ff', '#ff8a1f'];
        for (let p = 0; p < 2; p++) {
          let a = null, b = null;
          for (let tries = 0; tries < 300 && !(a && b); tries++) {
            const k1 = reach[Math.floor(rnd() * reach.length)], k2 = reach[Math.floor(rnd() * reach.length)];
            const c1 = k1 % COLS, r1 = Math.floor(k1 / COLS), c2 = k2 % COLS, r2 = Math.floor(k2 / COLS);
            if (Math.abs(c1 - c2) + Math.abs(r1 - r2) < 16 || (c1 < 13 && Math.abs(r1 - 10) < 4) || (c2 < 13 && Math.abs(r2 - 10) < 4)) continue;
            if (portals.some((x) => x.a[0] === c1 || x.b[0] === c2)) continue;
            if (gates.some((g) => g.cells.some(([x, y]) => (x === c1 && y === r1) || (x === c2 && y === r2)))) continue;
            a = [c1, r1]; b = [c2, r2];
          }
          if (a) portals.push({ a, b, col: cols[p] });
        }
      }
    }

    function makeSnake(c, r, dir, len, col, keys) {
      const body = [];
      for (let i = 0; i < len; i++) body.push([c - DIRS[dir][0] * i, r - DIRS[dir][1] * i]);
      return { body, prev: body.map((p) => p.slice()), dir, queue: [], grow: 0, acc: 0, alive: true, col, keys, wins: 0, score: 0 };
    }

    function startLevel(i) {
      lvIdx = i;
      const [lay, g, , flags] = LEVELS[i];
      world = WORLDS[Math.floor(i / 5)];
      buildArena(lay, flags, i * 97 + 13);
      goal = g;
      resetRun();
      scene = 'play';
    }
    function resetRun() {
      eaten = 0; levelTime = 0; combo = 0; comboT = 0; active = {}; foods = []; pows = []; foodCount = 0;
      if (!two) score = endless || lvIdx >= 0 ? 0 : score;
      if (two) {
        snakes = [makeSnake(6, 10, 'R', 4, '#39ff88', 'wasd'), makeSnake(33, 10, 'L', 4, '#ff2bd6', 'arrows')];
        snakes[0].wins = duel.w[0]; snakes[1].wins = duel.w[1];
      } else snakes = [makeSnake(6, 10, 'R', 4, null, 'both')];
      spawnFood('apple');
      if (two) spawnFood('apple');
      const flags = lvIdx >= 0 ? LEVELS[lvIdx][3] : '';
      const nP = (flags.match(/x/g) || []).length;
      for (let k = 0; k < nP; k++) spawnFood('poison');
      state = 'ready'; stateT = 0;
    }

    function occupied(c, r) {
      for (const s of snakes) for (const b of s.body) if (b[0] === c && b[1] === r) return true;
      for (const f of foods) if (f.c === c && f.r === r) return true;
      for (const p of pows) if (p.c === c && p.r === r) return true;
      for (const p of portals) if ((p.a[0] === c && p.a[1] === r) || (p.b[0] === c && p.b[1] === r)) return true;
      for (const g of gates) for (const [a, b] of g.cells) if (a === c && b === r) return true;
      for (const m of movers) { const [a, b] = moverCell(m); if (a === c && b === r) return true; }
      return false;
    }
    function freeCell(minDist) {
      for (let tries = 0; tries < 300; tries++) {
        const k = reach[Math.floor(Math.random() * reach.length)];
        const c = k % COLS, r = Math.floor(k / COLS);
        if (occupied(c, r)) continue;
        if (snakes.some((s) => Math.abs(s.body[0][0] - c) + Math.abs(s.body[0][1] - r) < (minDist || 3))) continue;
        return [c, r];
      }
      return null;
    }
    function spawnFood(kind) {
      const p = freeCell(kind === 'poison' ? 5 : 3);
      if (!p) return;
      foods.push({ c: p[0], r: p[1], kind, life: kind === 'gold' ? 7 : kind === 'poison' ? 9 : 0, t: 0, fly: null });
    }
    function spawnPow() {
      const p = freeCell(4);
      if (!p) return;
      const types = Object.keys(POW).filter((k) => !(k === 'cut' && snakes[0].body.length < 14));
      pows.push({ c: p[0], r: p[1], type: RG.pick(types), life: 9 });
    }
    function moverCell(m) { return m.vert ? [m.c, m.r + m.pos] : [m.c + m.pos, m.r]; }
    function gateOnAt(c, r) { for (const g of gates) if (g.on) for (const [a, b] of g.cells) if (a === c && b === r) return true; return false; }

    function speedOf(s) {
      let sp;
      if (two) sp = 8 + Math.min(6, levelTime / 12);
      else if (endless) sp = Math.min(17, 7.5 + s.body.length * 0.12);
      else sp = LEVELS[lvIdx][2];
      if (active.slow > 0) sp *= 0.6;
      if (!two && turboOn()) sp *= 1.6;
      return sp;
    }
    const turboOn = () => !two && host.down('Space');

    function readInput() {
      const map = [
        ['wasd', 'KeyW', 'U'], ['wasd', 'KeyS', 'D'], ['wasd', 'KeyA', 'L'], ['wasd', 'KeyD', 'R'],
        ['arrows', 'ArrowUp', 'U'], ['arrows', 'ArrowDown', 'D'], ['arrows', 'ArrowLeft', 'L'], ['arrows', 'ArrowRight', 'R'],
      ];
      for (const s of snakes) {
        for (const [set, code, d] of map) {
          if (s.keys !== 'both' && s.keys !== set) continue;
          if (!host.hit(code)) continue;
          const last = s.queue.length ? s.queue[s.queue.length - 1] : s.dir;
          if (d === last || d === OPP[last] || s.queue.length >= 3) continue;
          s.queue.push(d);
        }
      }
    }

    function die(s, why) {
      if (!s.alive) return;
      s.alive = false;
      host.sfx('die'); shake = 10;
      const col = s.col || SKIN.col(0, time);
      for (const b of s.body) parts.burst(cx(b[0]), cy(b[1]), { n: 3, color: [col, '#fff'], speed: 160, life: 0.7 });
      if (!two) { state = 'dead'; stateT = 0; deaths++; flash = why; }
    }

    function stepSnake(s) {
      if (s.queue.length) s.dir = s.queue.shift();
      const [dx, dy] = DIRS[s.dir];
      let nc = s.body[0][0] + dx, nr = s.body[0][1] + dy;
      if (wrap) { nc = (nc + COLS) % COLS; nr = (nr + ROWS) % ROWS; } else if (nc < 0 || nr < 0 || nc >= COLS || nr >= ROWS) return die(s, 'Duvara çarptın!');
      for (const p of portals) {
        if (p.a[0] === nc && p.a[1] === nr) { nc = p.b[0]; nr = p.b[1]; host.sfx('whoosh'); parts.burst(cx(nc), cy(nr), { n: 10, color: p.col, speed: 120 }); break; }
        if (p.b[0] === nc && p.b[1] === nr) { nc = p.a[0]; nr = p.a[1]; host.sfx('whoosh'); parts.burst(cx(nc), cy(nr), { n: 10, color: p.col, speed: 120 }); break; }
      }
      if (isWall(nc, nr)) return die(s, 'Duvara çarptın!');
      if (gateOnAt(nc, nr)) return die(s, 'Lazer kapısı!');
      for (const m of movers) { const [a, b] = moverCell(m); if (a === nc && b === nr) return die(s, 'Kayan bloğa çarptın!'); }
      const ghost = active.ghost > 0 && !two;
      for (const o of snakes) {
        if (!o.alive && o !== s) continue;
        const n = o.body.length - (o.grow > 0 ? 0 : 1);
        for (let i = 0; i < n; i++) {
          if (o.body[i][0] === nc && o.body[i][1] === nr) {
            if (o === s && ghost) continue;
            if (two && o !== s && i === 0) { die(o); }
            return die(s, 'Kendine çarptın!');
          }
        }
      }
      s.prev = s.body.map((p) => p.slice());
      s.body.unshift([nc, nr]);
      if (s.grow > 0) { s.grow--; s.prev.push(s.prev[s.prev.length - 1].slice()); } else s.body.pop();
      eatAt(s, nc, nr);
    }

    function addScore(s, n, x, y, col) {
      let mult = 1 + Math.min(4, Math.floor(combo / 3));
      if (active.x2 > 0) mult *= 2;
      if (turboOn()) mult *= 2;
      const v = n * mult;
      if (two) s.score += v; else score += v;
      floats.push({ x, y, txt: '+' + v + (mult > 1 ? ' x' + mult : ''), col: col || '#fff', t: 0 });
    }

    function eatAt(s, c, r) {
      for (let i = foods.length - 1; i >= 0; i--) {
        const f = foods[i];
        if (f.c !== c || f.r !== r) continue;
        foods.splice(i, 1);
        eatFood(s, f);
      }
      for (let i = pows.length - 1; i >= 0; i--) {
        const p = pows[i];
        if (p.c !== c || p.r !== r) continue;
        pows.splice(i, 1);
        takePow(s, p.type);
      }
    }
    function eatFood(s, f) {
      const x = cx(f.c), y = cy(f.r);
      if (f.kind === 'poison') {
        host.sfx('hit'); shake = 6;
        const cut = Math.min(3, s.body.length - 3);
        for (let k = 0; k < cut; k++) { const b = s.body.pop(); parts.burst(cx(b[0]), cy(b[1]), { n: 4, color: '#b26bff' }); }
        s.prev = s.body.map((p) => p.slice());
        combo = 0; if (!two) score = Math.max(0, score - 5);
        floats.push({ x, y, txt: 'ZEHİR! -5', col: '#b26bff', t: 0 });
        spawnFood('poison');
        return;
      }
      const gold = f.kind === 'gold';
      combo = comboT > 0 ? combo + 1 : 1; comboT = 2.6;
      s.grow += gold ? 2 : 1;
      host.sfx(gold ? 'powerup' : 'coin');
      parts.burst(x, y, { n: gold ? 24 : 12, color: gold ? ['#ffcf3a', '#fff'] : ['#ff3b6a', '#ffd0dc'], speed: gold ? 260 : 170 });
      addScore(s, gold ? 5 : 1, x, y - 10, gold ? '#ffcf3a' : '#fff');
      if (!two) { eaten++; foodCount++; }
      if (f.kind === 'apple') {
        spawnFood('apple');
        if (!two && foodCount % 5 === 0) spawnFood('gold');
        if (two && Math.random() < 0.15) spawnFood('gold');
        if (!two && foodCount % 4 === 2 && Math.random() < 0.7 && pows.length === 0) spawnPow();
        if (endless && foodCount % 15 === 0 && foods.filter((q) => q.kind === 'poison').length < 3) spawnFood('poison');
        if (mode === 'klasik' && foodCount % 8 === 0) addBlock();
      }
      if (!two && !endless && eaten >= goal) levelClear();
    }
    function addBlock() {
      const p = freeCell(6);
      if (!p) return;
      walls[key(p[0], p[1])] = 1;
      parts.burst(cx(p[0]), cy(p[1]), { n: 10, color: world.acc });
    }
    function takePow(s, type) {
      const P = POW[type];
      host.sfx('powerup');
      floats.push({ x: cx(s.body[0][0]), y: cy(s.body[0][1]) - 16, txt: P.name, col: P.col, t: 0 });
      if (type === 'cut') {
        const n = Math.floor((s.body.length - 4) / 2);
        for (let k = 0; k < n; k++) { const b = s.body.pop(); parts.burst(cx(b[0]), cy(b[1]), { n: 3, color: P.col }); }
        s.prev = s.body.map((p) => p.slice());
        addScore(s, n, cx(s.body[0][0]), cy(s.body[0][1]) - 30, P.col);
      } else active[type] = P.dur;
    }

    function levelClear() {
      state = 'clear'; stateT = 0; host.sfx('win');
      const par = parTime(lvIdx);
      const st = 1 + (levelTime <= par ? 1 : 0) + (deaths === 0 ? 1 : 0);
      const s = save();
      const stars = Object.assign({}, s.stars || {});
      const before = totalStars(s);
      stars[lvIdx] = Math.max(stars[lvIdx] || 0, st);
      host.save({ stars, unlocked: Math.max(s.unlocked || 1, lvIdx + 2), food: (s.food || 0) + foodCount });
      lastStars = st;
      starInfo = { time: levelTime, par, deaths, newSkins: newlyUnlocked(before) };
      foodCount = 0;
    }
    function newlyUnlocked(beforeStars) {
      const s = save();
      return SKINS.filter((k) => k.req && k.req[0] === 'stars' && beforeStars < k.req[1] && totalStars(s) >= k.req[1]).map((k) => k.name);
    }
    function endEndless() {
      const s = save();
      const k = mode === 'klasik' ? 'bestK' : 'bestG';
      const rec = score > (s[k] || 0);
      host.save({ [k]: Math.max(score, s[k] || 0), food: (s.food || 0) + foodCount });
      foodCount = 0;
      state = 'over'; stateT = 0; starInfo = { rec };
    }

    /* ---------------- Güncelleme ---------------- */
    function update(dt) {
      time += dt;
      parts.update(dt);
      for (let i = floats.length - 1; i >= 0; i--) { const f = floats[i]; f.t += dt; f.y -= 30 * dt; if (f.t > 1) floats.splice(i, 1); }
      if (shake > 0) shake = Math.max(0, shake - 40 * dt);
      if (scene === 'map') return updateMap();
      if (scene === 'skins') return updateSkins();
      stateT += dt;
      if (state === 'ready') {
        readInput();
        if (snakes.some((s) => s.queue.length) || (stateT > 0.3 && (host.hit('Enter') || host.hit('Space')))) state = 'play';
        return;
      }
      if (state === 'dead') {
        if (stateT > 1.1) {
          if (endless) { endEndless(); return; }
          if (stateT > 1.4) { resetRun(); }
        }
        return;
      }
      if (state === 'over' || state === 'clear' || state === 'duelEnd') {
        if (stateT > 0.8 && (host.hit('Space') || host.hit('Enter'))) {
          if (state === 'clear') {
            if (lvIdx + 1 < LEVELS.length && worldOpen(Math.floor((lvIdx + 1) / 5))) { deaths = 0; startLevel(lvIdx + 1); }
            else { scene = 'map'; mapSel = Math.min(LEVELS.length - 1, lvIdx + 1); }
          } else if (state === 'duelEnd') {
            if (duel.done) { duel = { w: [0, 0], round: 1, done: false }; }
            resetRun();
          } else { score = 0; startEndless(); }
        }
        if (state === 'clear' && stateT > 0.8 && host.hit('KeyM')) { scene = 'map'; }
        return;
      }
      // oynanış
      readInput();
      levelTime += dt;
      for (const k in active) { active[k] -= dt; if (active[k] <= 0) delete active[k]; }
      if (comboT > 0) { comboT -= dt; if (comboT <= 0) combo = 0; }
      // kapılar
      for (const g of gates) {
        const ph = (levelTime + g.phase) % 4;
        const want = ph >= 2;
        g.warn = ph >= 1.4 && ph < 2;
        if (want && !g.on) {
          const blocked = snakes.some((s) => s.body.some((b) => g.cells.some(([a, c]) => a === b[0] && c === b[1])));
          if (!blocked) { g.on = true; host.sfx('zap'); }
        } else if (!want) g.on = false;
      }
      // kayan bloklar
      for (const m of movers) {
        m.t += dt;
        if (m.t < 0.32) continue;
        m.t = 0;
        let np = m.pos + m.dir;
        if (np < m.lo || np > m.hi) { m.dir *= -1; np = m.pos + m.dir; }
        const [c, r] = m.vert ? [m.c, m.r + np] : [m.c + np, m.r];
        if (snakes.some((s) => s.body.some((b) => b[0] === c && b[1] === r)) || foods.some((f) => f.c === c && f.r === r) || pows.some((f) => f.c === c && f.r === r)) { m.dir *= -1; continue; }
        m.prev = m.pos; m.pos = np;
      }
      // yemler
      for (let i = foods.length - 1; i >= 0; i--) {
        const f = foods[i];
        f.t += dt;
        if (f.life && f.t > f.life) {
          foods.splice(i, 1);
          if (f.kind === 'poison') spawnFood('poison');
          continue;
        }
        if (active.magnet > 0 && f.kind !== 'poison' && !f.fly) {
          const h = snakes[0].body[0];
          if (Math.abs(h[0] - f.c) + Math.abs(h[1] - f.r) <= 5) f.fly = 0;
        }
        if (f.fly != null) {
          f.fly += dt * 4;
          if (f.fly >= 1) { foods.splice(i, 1); eatFood(snakes[0], f); }
        }
      }
      for (let i = pows.length - 1; i >= 0; i--) { pows[i].life -= dt; if (pows[i].life <= 0) pows.splice(i, 1); }
      // yılanlar
      for (const s of snakes) {
        if (!s.alive) continue;
        s.acc += dt * speedOf(s);
        while (s.acc >= 1 && s.alive && state === 'play') {
          s.acc -= 1;
          stepSnake(s);
          if (turboOn() && s.alive && Math.random() < 0.5) { const t = s.body[s.body.length - 1]; parts.burst(cx(t[0]), cy(t[1]), { n: 1, color: '#00f0ff', speed: 40, life: 0.4 }); }
        }
      }
      if (two) {
        const alive = snakes.filter((s) => s.alive);
        if (alive.length < 2 && state === 'play') {
          state = 'duelEnd'; stateT = 0;
          if (alive.length === 1) { const wi = snakes.indexOf(alive[0]); duel.w[wi]++; duel.last = wi; const s = save(); host.save({ duelWins: (s.duelWins || 0) + 1 }); } else duel.last = -1;
          duel.round++;
          if (duel.w[0] >= 3 || duel.w[1] >= 3) { duel.done = true; host.sfx('win'); }
        }
      }
    }
    function worldOpen(wi) { return totalStars(save()) >= WORLD_REQ[wi]; }
    function updateMap() {
      const s = save(), un = s.unlocked || 1;
      const mv = (d) => { mapSel = RG.clamp(mapSel + d, 0, LEVELS.length - 1); host.sfx('tick'); };
      if (host.hit('ArrowRight') || host.hit('KeyD')) mv(1);
      if (host.hit('ArrowLeft') || host.hit('KeyA')) mv(-1);
      if (host.hit('ArrowDown') || host.hit('KeyS')) mv(5);
      if (host.hit('ArrowUp') || host.hit('KeyW')) mv(-5);
      if (host.hit('Space') || host.hit('Enter')) {
        const wi = Math.floor(mapSel / 5);
        if (mapSel + 1 <= un && worldOpen(wi)) { host.sfx('click'); deaths = 0; startLevel(mapSel); } else { host.sfx('hit'); shake = 5; }
      }
    }
    function updateSkins() {
      const s = save();
      if (host.hit('ArrowRight') || host.hit('KeyD')) { skinSel = (skinSel + 1) % SKINS.length; host.sfx('tick'); }
      if (host.hit('ArrowLeft') || host.hit('KeyA')) { skinSel = (skinSel + SKINS.length - 1) % SKINS.length; host.sfx('tick'); }
      if (host.hit('ArrowDown') || host.hit('KeyS')) { skinSel = (skinSel + 4) % SKINS.length; host.sfx('tick'); }
      if (host.hit('ArrowUp') || host.hit('KeyW')) { skinSel = (skinSel + 4) % SKINS.length; host.sfx('tick'); }
      if (host.hit('Space') || host.hit('Enter')) {
        if (skinOpen(SKINS[skinSel], s)) { host.save({ skin: SKINS[skinSel].id }); SKIN = SKINS[skinSel]; host.sfx('powerup'); } else { host.sfx('hit'); shake = 5; }
      }
    }
    let SKIN = SKINS.find((k) => k.id === save().skin && skinOpen(k, save())) || SKINS[0];

    function startEndless() {
      lvIdx = -1;
      world = mode === 'klasik' ? WORLDS[0] : WORLDS[1];
      buildArena(mode === 'klasik' ? 0 : 0, mode === 'gecis' ? 'w' : '', 1);
      resetRun();
    }
    if (endless) startEndless();
    if (two) { duel = { w: [0, 0], round: 1, done: false }; lvIdx = -1; world = WORLDS[5]; buildArena(1, '', 5); resetRun(); }

    /* ---------------- Çizim ---------------- */
    function draw(ctx) {
      ctx.save();
      if (shake > 0) ctx.translate(RG.rand(-shake, shake) * 0.5, RG.rand(-shake, shake) * 0.5);
      if (scene === 'map') drawMap(ctx);
      else if (scene === 'skins') drawSkins(ctx);
      else drawPlay(ctx);
      parts.draw(ctx);
      for (const f of floats) { ctx.globalAlpha = 1 - f.t; RG.text(ctx, f.txt, f.x, f.y, { size: 14, color: f.col }); ctx.globalAlpha = 1; }
      ctx.restore();
    }
    function bgGrid(ctx, wd) {
      ctx.fillStyle = wd.bg; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = wd.grid; ctx.lineWidth = 1;
      for (let c = 0; c <= COLS; c++) { ctx.beginPath(); ctx.moveTo(c * CS, TOP); ctx.lineTo(c * CS, H); ctx.stroke(); }
      for (let r = 0; r <= ROWS; r++) { ctx.beginPath(); ctx.moveTo(0, TOP + r * CS); ctx.lineTo(W, TOP + r * CS); ctx.stroke(); }
    }
    function drawPlay(ctx) {
      bgGrid(ctx, world);
      const f = state === 'play' ? 0 : 1;
      // duvarlar
      ctx.save();
      ctx.shadowColor = world.acc; ctx.shadowBlur = 8;
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        if (!walls[key(c, r)]) continue;
        ctx.fillStyle = world.wall; ctx.fillRect(c * CS + 1, TOP + r * CS + 1, CS - 2, CS - 2);
      }
      ctx.shadowBlur = 0;
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        if (!walls[key(c, r)]) continue;
        ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(c * CS + 3, TOP + r * CS + 3, CS - 6, 3);
      }
      ctx.restore();
      // kapılar
      for (const g of gates) {
        for (const [c, r] of g.cells) {
          const x = c * CS, y = TOP + r * CS;
          ctx.fillStyle = '#3a1010'; ctx.fillRect(x + 8, y + 8, 8, 8);
          if (g.on) {
            ctx.save(); ctx.shadowColor = '#ff3b3b'; ctx.shadowBlur = 14;
            ctx.fillStyle = 'rgba(255,60,60,' + (0.75 + Math.sin(time * 30) * 0.2) + ')'; ctx.fillRect(x + 2, y + 2, CS - 4, CS - 4);
            ctx.restore();
          } else if (g.warn && Math.floor(time * 10) % 2) { ctx.strokeStyle = '#ff3b3b'; ctx.lineWidth = 2; ctx.strokeRect(x + 3, y + 3, CS - 6, CS - 6); }
        }
      }
      // portallar
      for (const p of portals) for (const [c, r] of [p.a, p.b]) {
        ctx.save(); ctx.translate(cx(c), cy(r)); ctx.rotate(time * 3);
        ctx.shadowColor = p.col; ctx.shadowBlur = 16; ctx.strokeStyle = p.col; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, 9, 0, 4.8); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 0, 4, 1, 5.5); ctx.stroke();
        ctx.restore();
      }
      // kayan bloklar
      for (const m of movers) {
        const k = RG.clamp(m.t / 0.12, 0, 1);
        const pos = m.prev + (m.pos - m.prev) * k;
        const x = m.vert ? m.c * CS : (m.c + pos) * CS, y = TOP + (m.vert ? (m.r + pos) * CS : m.r * CS);
        ctx.save(); ctx.shadowColor = '#00c8ff'; ctx.shadowBlur = 12;
        ctx.fillStyle = '#8adfff'; ctx.fillRect(x + 2, y + 2, CS - 4, CS - 4);
        ctx.fillStyle = '#0a3a5a'; ctx.fillRect(x + 7, y + 7, CS - 14, CS - 14);
        ctx.restore();
      }
      // yemler & güçler
      for (const fd of foods) {
        let x = cx(fd.c), y = cy(fd.r);
        if (fd.fly != null) { const h = snakes[0].body[0]; x = RG.lerp(x, cx(h[0]), fd.fly); y = RG.lerp(y, cy(h[1]), fd.fly); }
        if (fd.life && fd.life - fd.t < 2 && Math.floor(time * 10) % 2) continue;
        drawFood(ctx, x, y, fd.kind, time);
      }
      for (const p of pows) {
        if (p.life < 2 && Math.floor(time * 10) % 2) continue;
        const P = POW[p.type], x = cx(p.c), y = cy(p.r);
        ctx.save(); ctx.shadowColor = P.col; ctx.shadowBlur = 14;
        ctx.strokeStyle = P.col; ctx.lineWidth = 2; ctx.fillStyle = 'rgba(5,3,15,.9)';
        ctx.beginPath(); ctx.arc(x, y, 11, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore();
        RG.text(ctx, P.icon, x, y + 1, { size: P.icon.length > 1 && p.type === 'x2' ? 10 : 12, color: P.col, shadow: false });
      }
      // yılanlar
      for (const s of snakes) {
        if (!s.alive) continue;
        const k = state === 'play' ? RG.clamp(s.acc, 0, 1) : f;
        const pts = s.body.map((b, i) => {
          const p = s.prev[i] || b;
          if (Math.abs(p[0] - b[0]) + Math.abs(p[1] - b[1]) > 1) return [cx(b[0]), cy(b[1])];
          return [RG.lerp(cx(p[0]), cx(b[0]), k), RG.lerp(cy(p[1]), cy(b[1]), k)];
        });
        const colFn = s.col ? (i) => (i % 4 < 2 ? s.col : shade(s.col)) : SKIN.col;
        const ghost = active.ghost > 0 && !two;
        drawSnakeBody(ctx, pts, colFn, time, 17, ghost ? 0.5 : 1);
        drawHead(ctx, pts[0][0], pts[0][1], s.dir, s.col || colFn(0, time), 17);
      }
      if (dark) {
        const h = snakes[0].body[0];
        const g = ctx.createRadialGradient(cx(h[0]), cy(h[1]), 50, cx(h[0]), cy(h[1]), 190);
        g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.96)');
        ctx.fillStyle = g; ctx.fillRect(0, TOP, W, H - TOP);
        ctx.globalAlpha = 0.45;
        for (const fd of foods) drawFood(ctx, cx(fd.c), cy(fd.r), fd.kind, time);
        for (const p of portals) for (const [c, r] of [p.a, p.b]) { ctx.strokeStyle = p.col; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx(c), cy(r), 8, 0, 7); ctx.stroke(); }
        ctx.globalAlpha = 1;
      }
      drawHud(ctx);
    }
    function shade(hex) { return hex === '#39ff88' ? '#1fcf6a' : '#d01aa8'; }

    function drawHud(ctx) {
      ctx.fillStyle = 'rgba(5,3,15,.92)'; ctx.fillRect(0, 0, W, TOP);
      ctx.fillStyle = world.acc; ctx.fillRect(0, TOP - 2, W, 2);
      if (two) {
        RG.text(ctx, '1P  ' + '●'.repeat(duel.w[0]) + '○'.repeat(3 - duel.w[0]), 14, 18, { size: 15, color: '#39ff88', align: 'left' });
        RG.text(ctx, '○'.repeat(3 - duel.w[1]) + '●'.repeat(duel.w[1]) + '  2P', W - 14, 18, { size: 15, color: '#ff2bd6', align: 'right' });
        RG.text(ctx, 'DÜELLO • TUR ' + duel.round, 480, 18, { size: 15, color: '#fff' });
      } else {
        const title = endless ? (mode === 'klasik' ? 'KLASİK' : 'DUVAR GEÇİŞLİ') : (lvIdx + 1) + '. ' + world.name;
        RG.text(ctx, title, 12, 18, { size: 14, color: world.acc, align: 'left' });
        if (!endless) {
          const bx = 330, bw = 220;
          ctx.fillStyle = '#1a1530'; ctx.fillRect(bx, 11, bw, 14);
          ctx.fillStyle = world.acc; ctx.fillRect(bx, 11, bw * Math.min(1, eaten / goal), 14);
          RG.text(ctx, eaten + ' / ' + goal, bx + bw / 2, 18, { size: 12, color: '#fff' });
          const par = parTime(lvIdx), tc = levelTime <= par ? '#39ff88' : '#ff8a1f';
          RG.text(ctx, '⏱ ' + Math.floor(levelTime) + 's / ' + par + 's', 640, 18, { size: 12, color: tc });
        } else {
          const best = save()[mode === 'klasik' ? 'bestK' : 'bestG'] || 0;
          RG.text(ctx, 'UZUNLUK ' + snakes[0].body.length + '   REKOR ' + Math.max(best, score), 480, 18, { size: 13, color: '#8f87bd' });
        }
        RG.text(ctx, 'PUAN ' + score, W - 12, 18, { size: 15, color: '#fff', align: 'right' });
        // aktif güçler
        let ax = 760;
        for (const k in active) { RG.text(ctx, POW[k].icon + Math.ceil(active[k]), ax, 18, { size: 12, color: POW[k].col }); ax -= 48; }
        if (combo >= 3) RG.text(ctx, 'KOMBO x' + (1 + Math.min(4, Math.floor(combo / 3))), 480, TOP + 20, { size: 16, color: '#ffe94a', glow: '#ffe94a' });
        if (turboOn() && state === 'play') RG.text(ctx, '» TURBO x2 «', 480, H - 16, { size: 14, color: '#00f0ff', glow: '#00f0ff' });
      }
      const banner = (a, b, col) => {
        ctx.fillStyle = 'rgba(0,0,0,.66)'; ctx.fillRect(0, 190, W, 150);
        RG.text(ctx, a, 480, 230, { size: 40, color: col, glow: col });
        if (b) b.forEach((l, i) => RG.text(ctx, l, 480, 272 + i * 24, { size: 15, color: '#fff' }));
      };
      if (state === 'ready') {
        if (lvIdx >= 0) banner((lvIdx + 1) + '. BÖLÜM', ['Hedef: ' + goal + ' yem   •   Hedef süre: ' + parTime(lvIdx) + ' sn', hintFor(LEVELS[lvIdx][3]), 'Başlamak için bir yön tuşuna bas'], world.acc);
        else if (two) banner('TUR ' + duel.round, ['1P: WASD   •   2P: Oklar', 'Yön tuşuna basınca başlar'], '#fff');
        else banner('HAZIR?', ['Yön tuşuyla başla • Space basılı: Turbo (x2 puan)'], world.acc);
      }
      if (state === 'dead' && !endless) banner('AH!', [flash || '', 'Bölüm yeniden başlıyor...'], '#ff3b3b');
      if (state === 'clear') {
        ctx.fillStyle = 'rgba(0,0,0,.75)'; ctx.fillRect(0, 150, W, 240);
        RG.text(ctx, 'BÖLÜM TAMAM!', 480, 190, { size: 40, color: '#39ff88', glow: '#39ff88' });
        for (let i = 0; i < 3; i++) {
          const on = i < lastStars && stateT > 0.3 + i * 0.25;
          RG.text(ctx, '★', 400 + i * 80, 250, { size: 54, color: on ? '#ffe94a' : '#3a3560', glow: on ? '#ffe94a' : null });
        }
        RG.text(ctx, '★ Bitir   ' + (starInfo.time <= starInfo.par ? '★' : '☆') + ' Süre ' + Math.floor(starInfo.time) + '/' + starInfo.par + 's   ' + (starInfo.deaths === 0 ? '★' : '☆') + ' Ölmeden (' + starInfo.deaths + ')', 480, 300, { size: 14, color: '#cfc8ff' });
        if (starInfo.newSkins.length) RG.text(ctx, 'YENİ DESEN AÇILDI: ' + starInfo.newSkins.join(', '), 480, 326, { size: 14, color: '#ff2bd6', glow: '#ff2bd6' });
        if (stateT > 0.8) RG.text(ctx, 'Space: sonraki bölüm   •   M: harita', 480, 360, { size: 14, color: '#00f0ff' });
      }
      if (state === 'over') {
        banner('OYUN BİTTİ', ['Puan: ' + score + (starInfo.rec ? '   •   YENİ REKOR!' : ''), stateT > 0.8 ? 'Space: tekrar oyna' : ''], starInfo.rec ? '#ffe94a' : '#ff3b3b');
      }
      if (state === 'duelEnd') {
        const w = duel.last;
        const txt = duel.done ? (duel.w[0] >= 3 ? '1P ŞAMPİYON!' : '2P ŞAMPİYON!') : w < 0 ? 'BERABERE' : (w === 0 ? '1P' : '2P') + ' TURU ALDI';
        banner(txt, ['1P ' + duel.w[0] + ' - ' + duel.w[1] + ' 2P', stateT > 0.8 ? (duel.done ? 'Space: yeni maç' : 'Space: sonraki tur') : ''], w === 1 ? '#ff2bd6' : '#39ff88');
      }
    }
    function hintFor(flags) {
      const h = [];
      if (flags.indexOf('p') >= 0) h.push('Portallar ışınlar');
      if (flags.indexOf('g') >= 0) h.push('Kırmızı kapılar yanıp söner');
      if (flags.indexOf('m') >= 0) h.push('Mavi bloklar kayar');
      if (flags.indexOf('x') >= 0) h.push('Mor yem zehirli');
      if (flags.indexOf('d') >= 0) h.push('Karanlık!');
      if (flags.indexOf('w') >= 0) h.push('Kenarlardan geçebilirsin');
      return h.join(' • ') || 'Kırmızı yemleri topla, altın yıldızları kaçırma';
    }

    function drawMap(ctx) {
      const s = save(), un = s.unlocked || 1, stars = s.stars || {}, total = totalStars(s);
      ctx.fillStyle = '#05030f'; ctx.fillRect(0, 0, W, H);
      RG.text(ctx, 'NEON YILAN • MACERA', 480, 34, { size: 28, color: '#39ff88', glow: '#39ff88' });
      RG.text(ctx, '★ ' + total + ' / ' + LEVELS.length * 3, 480, 66, { size: 16, color: '#ffe94a' });
      for (let wi = 0; wi < 6; wi++) {
        const Wd = WORLDS[wi], y = 96 + wi * 66, open = total >= WORLD_REQ[wi];
        RG.text(ctx, Wd.name, 60, y + 26, { size: 13, color: open ? Wd.acc : '#4a4570', align: 'left' });
        if (!open) RG.text(ctx, '🔒 ' + WORLD_REQ[wi] + '★ gerekir', 60, y + 44, { size: 11, color: '#6a6590', align: 'left' });
        for (let j = 0; j < 5; j++) {
          const i = wi * 5 + j, x = 290 + j * 126;
          const can = open && i + 1 <= un, sel = i === mapSel;
          if (RG.hot) RG.hot(x, y + 4, 110, 52, RG.pickOrPress(() => mapSel === i, () => { mapSel = i; host.sfx('tick'); }));
          ctx.fillStyle = can ? '#14102a' : '#0b0918';
          ctx.fillRect(x, y + 4, 110, 52);
          ctx.strokeStyle = sel ? '#fff' : can ? Wd.acc : '#2a2550'; ctx.lineWidth = sel ? 3 : 1.5;
          if (sel) { ctx.save(); ctx.shadowColor = Wd.acc; ctx.shadowBlur = 16; ctx.strokeRect(x, y + 4, 110, 52); ctx.restore(); } else ctx.strokeRect(x, y + 4, 110, 52);
          RG.text(ctx, can ? String(i + 1) : '🔒', x + 22, y + 30, { size: 18, color: can ? '#fff' : '#4a4570' });
          const st = stars[i] || 0;
          RG.text(ctx, '★'.repeat(st) + '☆'.repeat(3 - st), x + 70, y + 30, { size: 14, color: st ? '#ffe94a' : '#3a3560', shadow: false });
        }
      }
      RG.text(ctx, 'Oklar: seç   •   Space / Enter: oyna   •   ☰ Mod: Yılan Dolabı', 480, H - 20, { size: 13, color: '#8f87bd' });
    }

    function drawSkins(ctx) {
      const s = save();
      ctx.fillStyle = '#05030f'; ctx.fillRect(0, 0, W, H);
      RG.text(ctx, 'YILAN DOLABI', 480, 40, { size: 30, color: '#ff2bd6', glow: '#ff2bd6' });
      RG.text(ctx, '★ ' + totalStars(s) + '   •   Toplam yem ' + (s.food || 0) + '   •   Rekor ' + Math.max(s.bestK || 0, s.bestG || 0) + '   •   Düello turu ' + (s.duelWins || 0), 480, 74, { size: 13, color: '#8f87bd' });
      SKINS.forEach((sk, i) => {
        const x = 60 + (i % 4) * 215, y = 110 + Math.floor(i / 4) * 190;
        const open = skinOpen(sk, s), sel = i === skinSel, cur = (s.skin || 'neon') === sk.id;
        if (RG.hot) RG.hot(x, y, 195, 170, RG.pickOrPress(() => skinSel === i, () => { skinSel = i; host.sfx('tick'); }));
        ctx.fillStyle = '#0f0c22'; ctx.fillRect(x, y, 195, 170);
        ctx.strokeStyle = sel ? '#fff' : cur ? '#39ff88' : '#2a2550'; ctx.lineWidth = sel ? 3 : 2; ctx.strokeRect(x, y, 195, 170);
        const pts = [];
        for (let k = 0; k < 14; k++) { const a = time * 2 - k * 0.3; pts.push([x + 97 + Math.cos(a) * 55, y + 70 + Math.sin(a * 2) * 25]); }
        drawSnakeBody(ctx, pts, open ? sk.col : () => '#2a2550', time, 14);
        drawHead(ctx, pts[0][0], pts[0][1], 'R', open ? sk.col(0, time) : '#2a2550', 14);
        RG.text(ctx, sk.name, x + 97, y + 125, { size: 15, color: open ? '#fff' : '#5a5580' });
        RG.text(ctx, cur ? '✔ SEÇİLİ' : open ? 'Açık' : '🔒 ' + REQ_TXT[sk.req[0]](sk.req[1]), x + 97, y + 150, { size: 11, color: cur ? '#39ff88' : open ? '#8f87bd' : '#ff8a1f', shadow: false });
      });
      RG.text(ctx, 'Oklar: seç   •   Space: giy', 480, H - 18, { size: 13, color: '#8f87bd' });
    }

    return { update, draw, destroy() {} };
  }

  Portal.register('neon-yilan', {
    controls: [['Oklar / WASD', 'Yön'], ['Space', 'Turbo (x2)'], ['2P', 'WASD - Oklar']],
    touch: (mode) => mode === 'duello' ? {
      leftTitle: '1P', rightTitle: '2P', tap: false,
      left: [[{ dpad: ['KeyW', 'KeyS', 'KeyA', 'KeyD'] }]],
      right: [[{ dpad: ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'] }]],
    } : {
      tap: 'Enter',
      left: [[{ dpad: ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'] }]],
      right: [[{ k: 'Space', l: 'TURBO', big: true, c: '#00f0ff' }], [{ k: 'KeyM', l: 'HARİTA', c: '#8f87bd' }]],
    },
    modes(save) {
      return [
        { id: 'macera', label: 'Macera', sub: '30 bölüm • ★ ' + totalStars(save) + '/90' },
        { id: 'klasik', label: 'Klasik', sub: 'Duvara çarpınca biter • Rekor ' + (save.bestK || 0) },
        { id: 'gecis', label: 'Duvar Geçişli', sub: 'Kenarlardan geç • Rekor ' + (save.bestG || 0) },
        { id: 'duello', label: '2 Kişi Düello', sub: 'WASD vs Oklar • 3 tur' },
        { id: 'dolap', label: 'Yılan Dolabı', sub: SKINS.filter((k) => skinOpen(k, save)).length + '/' + SKINS.length + ' desen açık' },
      ];
    },
    stat(save) {
      const st = totalStars(save), b = Math.max(save.bestK || 0, save.bestG || 0);
      return st || b ? '★ ' + st + '/90 • Rekor ' + b : '';
    },
    cover, create,
  });
})();
