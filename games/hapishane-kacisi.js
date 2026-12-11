/* ==========================================================
   HAPİSHANE KAÇIŞI  (2 kişilik co-op gizlilik bulmacası)
   KOCA (WASD): ağır ve güçlü. Sandık iter, çatlak duvarı kırar, yükseğe zıplayamaz.
   ÇEVİK (Oklar): küçük ve hızlı. Yükseğe zıplar, dar havalandırmadan geçer, sandık itemez.
   Lazere değmek ya da gardiyan/kameraya görünmek alarmı çalar, bölüm baştan başlar.
   Basınç plakası, kol, anahtar kart, dolapta saklanma, merdiven, sırt sırta tırmanma.
   Tek kişi: Tab / Space ile karakter değiştir (her iki tuş takımı da seçili olanı yönetir).
   S / ↓: kol çek, dolaba gir, merdivenden in, ince platformdan düş.
   ========================================================== */
(function () {
  'use strict';
  const W = 960, H = 540, T = 32, OY = 28, COLS = 30, ROWS = 16, G = 1500;
  const GROUPC = { 1: '#ffd23f', 2: '#3ab8ff', 3: '#b26bff' };
  const CH = [
    { n: 'KOCA', w: 28, h: 44, spd: 150, jump: 372, col: '#ff8a1f' },
    { n: 'ÇEVİK', w: 20, h: 26, spd: 235, jump: 578, col: '#ffd23f' },
  ];
  /* Harita işaretleri:
     # duvar  x çatlak duvar (Koca kırar)  - ince platform  H merdiven
     A B C  kapı (1/2/3 grubu)   1 2 3 basınç plakası   7 8 9 kol (grup 1/2/3)
     q w e  grup lazeri (grup aktifken kapanır)   z zamanlı lazer
     k  kart kapısı   K anahtar kart   S dolap (saklan)   $ para çantası   E çıkış
     O  sandık   G  gardiyan   ^ tavan kamerası   h Koca  f Çevik */
  const LEVELS = [
    {
      name: 'Hücre Bloğu', par: 70,
      tip: 'Koca sandığı plakaya itsin. Çevik dar havalandırmadan geçip kolu çeksin.',
      map: [
        '##############################',
        '#.........#..........#...z...#',
        '#.........#..........#...z...#',
        '#.........#..........#...z...#',
        '#.........#..........#...z...#',
        '#.........#..........#...z...#',
        '#.........#..........#...z...#',
        '#.........#..........#...z...#',
        '#.........#..........#...z...#',
        '#.........#..........#...z...#',
        '#.$.......#..........#...z...#',
        '####......#...$......#...z...#',
        '#.........A..----....B...z...#',
        '#.........A..........B...z...#',
        '#.h.O.f.11A.......$....8.z.EE#',
        '##############################',
      ],
    },
    {
      name: 'Devriye Koridoru', par: 110,
      tip: 'Gardiyanın ışığına girme. Dolapta (S / ↓) saklan, kartı kap, kart kapısını aç.',
      map: [
        '##############################',
        '#............................#',
        '#............................#',
        '#............................#',
        '#...........q....$...........#',
        '#...........q...###..........#',
        '#...........q...........k....#',
        '#...........q...........k....#',
        '#.h.O.11f...q...........k.EE.#',
        '###H###################H######',
        '#..H...................H.....#',
        '#..H...................H.....#',
        '#..H...................H.....#',
        '#..H...................H.....#',
        '#.$H.....S...$.G.S.....H.K...#',
        '##############################',
      ],
    },
    {
      name: 'Çamaşırhane', par: 120,
      tip: 'Koca çatlak duvarı itip kırar. Kamera dönerken bekle, sandık basamak olur.',
      map: [
        '##############################',
        '#...............z.....z......#',
        '#...............z.....z......#',
        '#...............z.....z......#',
        '#...............z.....z..$...#',
        '#...............z.....z.---..#',
        '#...............z.....z......#',
        '#.........#.....z.....z......#',
        '#.EE......#...O.z.....z......#',
        '###########################H##',
        '#......#.....^.....#.......H.#',
        '#......#...........#.......H.#',
        '#......x...........C.......H.#',
        '#......x...........C.......H.#',
        '#.h.f..x..O....$.33C...$...H.#',
        '##############################',
      ],
    },
    {
      name: 'Gardiyan Koğuşu', par: 160,
      tip: 'İki plaka aynı lazeri kapatır: biri basarken öteki geçsin. Kapıyı Çevik açar.',
      map: [
        '##############################',
        '#............................#',
        '#............................#',
        '#.....G..S..$...S.....O...EE.#',
        '##H###########################',
        '#.H.......#.......q.....$....#',
        '#.H.......B.......q.....--...#',
        '#.H.......B.......q..........#',
        '#.H..8.$.....11...q...11.....#',
        '##########################H###',
        '#.........................H..#',
        '#.........................H..#',
        '#.........................H..#',
        '#.........................H..#',
        '#.h.f......O...S..G..S...OH..#',
        '##############################',
      ],
    },
    {
      name: 'Büyük Kaçış', par: 190,
      tip: 'Hepsi bir arada: duvarı kır, kamerayı atlat, kartı al, gardiyanın altından geç.',
      map: [
        '##############################',
        '#........^....#.......#......#',
        '#.$...........#.......#......#',
        '#.--..........x.......#......#',
        '#.............x.......B......#',
        '#.............x.......B......#',
        '#h.f..O.......x.....22B..K...#',
        '###########################H##',
        '#.....k.................z..H.#',
        '#.....k.................z..H.#',
        '#.....k........$........z..H.#',
        '#.....k......-----......z..H.#',
        '#.....k.................z..H.#',
        '#.....k.................z..H.#',
        '#.EE..k.O..S...G..S..O..z.$H.#',
        '##############################',
      ],
    },
  ];
  const stars = (n) => '★★★'.slice(0, n) + '☆☆☆'.slice(0, 3 - n);
  const fmt = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');

  function siren() {
    const S = RG.sound; if (!S || !S.ac || S.muted) return;
    for (let i = 0; i < 3; i++) {
      S.tone({ type: 'sawtooth', f0: 520, f1: 980, dur: 0.28, vol: 0.09, delay: i * 0.32 });
    }
  }

  /* ---------- Çizim yardımcıları ---------- */
  function drawChar(ctx, c, t) {
    const d = CH[c.i], x = c.x, y = c.y, w = d.w, h = d.h, f = c.face;
    const walk = c.ground && Math.abs(c.vx) > 10 ? Math.sin(c.anim * 14) : 0;
    ctx.save();
    if (c.hidden) ctx.globalAlpha = 0.25;
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(x + w / 2, y + h, w * 0.6, 3, 0, 0, 7); ctx.fill();
    // bacaklar
    ctx.fillStyle = '#c85a10';
    const lh = c.i ? 8 : 12;
    ctx.fillRect(x + w * 0.18 + walk * 3, y + h - lh, w * 0.26, lh);
    ctx.fillRect(x + w * 0.56 - walk * 3, y + h - lh, w * 0.26, lh);
    // gövde (tulum)
    ctx.fillStyle = d.col;
    ctx.fillRect(x, y + h * 0.32, w, h * 0.68 - lh + 2);
    ctx.fillStyle = 'rgba(0,0,0,.25)';
    ctx.fillRect(x, y + h * 0.32 + 6, w, 2);
    RG.text(ctx, c.i ? '07' : '1453', x + w / 2, y + h * 0.55, { size: c.i ? 7 : 8, color: '#2a1404', shadow: false });
    // kollar
    ctx.fillStyle = d.col;
    const arm = c.push ? 6 : walk * 3;
    ctx.fillRect(x + (f > 0 ? w - 2 : -4) + (c.push ? f * 3 : 0), y + h * 0.36 + arm * 0.3, 6, h * 0.3);
    // kafa
    const hs = c.i ? 14 : 18;
    const hx = x + w / 2 - hs / 2, hy = y + h * 0.32 - hs;
    ctx.fillStyle = '#e8b48a'; ctx.fillRect(hx, hy, hs, hs);
    if (c.i) { ctx.fillStyle = '#2a5ad8'; ctx.fillRect(hx - 1, hy - 2, hs + 2, 6); ctx.fillRect(hx + hs / 2 - 2, hy - 5, 4, 3); }
    else { ctx.fillStyle = '#5a3a20'; ctx.fillRect(hx, hy + hs - 5, hs, 5); ctx.fillStyle = '#d09a70'; ctx.fillRect(hx, hy, hs, 3); }
    ctx.fillStyle = '#111';
    ctx.fillRect(hx + hs / 2 + f * 3 - 1, hy + 6, 3, 3);
    ctx.fillRect(hx + hs / 2 + f * 3 - 6 * (f > 0 ? 1 : -1) - 1, hy + 6, 3, 3);
    if (c.card) { ctx.fillStyle = '#39ff88'; ctx.fillRect(x + w / 2 - 5, y - 16 - hs * 0.2, 10, 7); }
    ctx.restore();
  }
  function drawGuard(ctx, g, t, lit) {
    const x = g.x, y = g.y, f = g.dir;
    if (lit) {
      const ex = x + f * 6, ey = y - 36;
      const a0 = (f > 0 ? 0 : Math.PI);
      const gr = ctx.createRadialGradient(ex, ey, 4, ex, ey, g.range);
      gr.addColorStop(0, g.sus > 0.05 ? 'rgba(255,80,60,.45)' : 'rgba(255,240,150,.38)');
      gr.addColorStop(1, 'rgba(255,240,150,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(ex, ey);
      ctx.arc(ex, ey, g.range, a0 - g.half, a0 + g.half); ctx.closePath(); ctx.fill();
    }
    const walk = g.state === 'walk' ? Math.sin(t * 9 + g.x * 0.05) : 0;
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(x, y, 14, 3, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#1a2340'; ctx.fillRect(x - 9 + walk * 2, y - 14, 7, 14); ctx.fillRect(x + 2 - walk * 2, y - 14, 7, 14);
    ctx.fillStyle = '#2f4a8a'; ctx.fillRect(x - 11, y - 34, 22, 21);
    ctx.fillStyle = '#ffd23f'; ctx.fillRect(x - 7, y - 30, 4, 4);
    ctx.fillStyle = '#e8b48a'; ctx.fillRect(x - 7, y - 48, 14, 14);
    ctx.fillStyle = '#1a2340'; ctx.fillRect(x - 9, y - 52, 18, 6); ctx.fillRect(x + (f > 0 ? 2 : -12), y - 47, 10, 3);
    ctx.fillStyle = '#111'; ctx.fillRect(x + f * 3 - 1, y - 42, 3, 3);
    ctx.fillStyle = '#888'; ctx.fillRect(x + f * 10 - 3, y - 30, 8, 5);
    if (g.sus > 0.05) RG.text(ctx, g.sus > 0.6 ? '!' : '?', x, y - 64, { size: 20, color: g.sus > 0.6 ? '#ff3b3b' : '#ffd23f' });
  }
  function drawCrate(ctx, b) {
    ctx.fillStyle = '#8a5a2a'; ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.strokeStyle = '#4a2a10'; ctx.lineWidth = 3; ctx.strokeRect(b.x + 1.5, b.y + 1.5, b.w - 3, b.h - 3);
    ctx.beginPath(); ctx.moveTo(b.x + 3, b.y + 3); ctx.lineTo(b.x + b.w - 3, b.y + b.h - 3); ctx.moveTo(b.x + b.w - 3, b.y + 3); ctx.lineTo(b.x + 3, b.y + b.h - 3); ctx.stroke();
  }

  function cover(ctx, w, h, t) {
    ctx.save(); ctx.scale(w / W, h / H);
    ctx.fillStyle = '#14121c'; ctx.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 24) for (let x = (y / 24) % 2 ? 24 : 0; x < W; x += 48) { ctx.fillStyle = '#1b1826'; ctx.fillRect(x + 1, y + 1, 46, 22); }
    ctx.fillStyle = '#3a3646'; ctx.fillRect(0, 440, W, 100);
    for (let i = 0; i < 9; i++) { ctx.fillStyle = '#55506a'; ctx.fillRect(60 + i * 18, 250, 6, 190); }
    const on = Math.sin(t * 3) > -0.4;
    ctx.fillStyle = on ? '#ff2a2a' : 'rgba(255,40,40,.2)'; ctx.fillRect(660, 230, 5, 210);
    if (on) { ctx.fillStyle = 'rgba(255,40,40,.25)'; ctx.fillRect(652, 230, 21, 210); }
    drawChar(ctx, { i: 0, x: 380, y: 396, face: 1, vx: 60, ground: true, anim: t }, t);
    drawChar(ctx, { i: 1, x: 470, y: 330 - Math.abs(Math.sin(t * 3)) * 40, face: 1, vx: 0, ground: false, anim: t }, t);
    drawCrate(ctx, { x: 420, y: 408, w: 32, h: 32 });
    drawGuard(ctx, { x: 820, y: 440, dir: -1, range: 220, half: 0.38, sus: 0, state: 'walk' }, t, true);
    RG.text(ctx, 'HAPİSHANE', 480, 150, { size: 74, color: '#ff8a1f', glow: '#ff8a1f' });
    RG.text(ctx, 'KAÇIŞI', 480, 218, { size: 60, color: '#fff', glow: '#ffd23f' });
    ctx.restore();
  }

  function create(host) {
    const mode = host.mode || 'L0';
    const solo = mode[0] === 'S';
    const lv = +mode.slice(1) || 0;
    const L = LEVELS[lv];
    const parts = new RG.Particles();
    const KEYS = [
      { l: ['KeyA'], r: ['KeyD'], u: ['KeyW'], d: ['KeyS'] },
      { l: ['ArrowLeft'], r: ['ArrowRight'], u: ['ArrowUp'], d: ['ArrowDown'] },
    ];
    const SOLOK = { l: ['KeyA', 'ArrowLeft'], r: ['KeyD', 'ArrowRight'], u: ['KeyW', 'ArrowUp', 'KeyK'], d: ['KeyS', 'ArrowDown'] };
    let S; // durum
    let bg = null;
    let caughtN = 0, total = 0;

    function cellAt(c, r) { return c < 0 || r < 0 || c >= COLS || r >= ROWS ? '#' : S.grid[r][c]; }
    function build() {
      const grid = L.map.map((row) => row.split(''));
      S = {
        grid, t: 0, time: 0, chars: [], crates: [], guards: [], cams: [], money: [], card: null, levers: {},
        doors: { 1: 0, 2: 0, 3: 0 }, keyOpen: false, broken: {}, active: 0, state: 'play', stT: 0,
        got: 0, flash: 0, exitR: null, msg: { txt: L.tip, t: 6 }, earned: 0, newBest: false,
      };
      let ex0 = 99, ex1 = -1, exR = 0;
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        const ch = grid[r][c], x = c * T, y = OY + r * T;
        let clear = true;
        if (ch === 'h' || ch === 'f') {
          const i = ch === 'h' ? 0 : 1, d = CH[i];
          S.chars[i] = { i, x: x + T / 2 - d.w / 2, y: y + T - d.h, w: d.w, h: d.h, vx: 0, vy: 0, face: 1, ground: false, anim: 0, ladder: false, hidden: false, sus: 0, card: false, push: 0, breakT: 0, drop: 0, on: null, jumpBuf: 0, coyote: 0 };
        } else if (ch === 'O') S.crates.push({ x: x + 1, y: y + 1, w: 30, h: 31, vy: 0, on: null });
        else if (ch === 'G') S.guards.push({ x: x + T / 2, y: y + T, dir: -1, state: 'walk', t: 0, sus: 0, range: 175, half: 0.38, spd: 55 });
        else if (ch === '^') S.cams.push({ x: x + T / 2, y: y + 6, ph: c * 0.7, range: 255, half: 0.22, a: Math.PI / 2, sus: 0 });
        else if (ch === '$') S.money.push({ x: x + T / 2, y: y + T / 2, got: false });
        else if (ch === 'K') S.card = { x: x + T / 2, y: y + T / 2, by: -1 };
        else if (ch === 'E') { ex0 = Math.min(ex0, c); ex1 = Math.max(ex1, c); exR = r; }
        else if (ch >= '7' && ch <= '9') { S.levers[r + ',' + c] = { g: +ch - 6, on: false, c, r }; clear = false; }
        else clear = false;
        if (clear) grid[r][c] = '.';
      }
      S.exitR = { x: ex0 * T, y: OY + exR * T - T, w: (ex1 - ex0 + 1) * T, h: 2 * T };
      bg = null;
    }
    build();

    /* ---------- Gruplar ---------- */
    function plateRect(c, r) { return { x: c * T + 2, y: OY + r * T + T - 7, w: T - 4, h: 9 }; }
    function plateDown(c, r) {
      const p = plateRect(c, r);
      for (const b of S.chars) if (!b.hidden && RG.rectsOverlap(b, p)) return true;
      for (const b of S.crates) if (RG.rectsOverlap(b, p)) return true;
      return false;
    }
    const groupOn = { 1: false, 2: false, 3: false };
    function calcGroups() {
      groupOn[1] = groupOn[2] = groupOn[3] = false;
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        const ch = S.grid[r][c];
        if (ch >= '1' && ch <= '3' && plateDown(c, r)) groupOn[+ch] = true;
      }
      for (const k in S.levers) if (S.levers[k].on) groupOn[S.levers[k].g] = true;
    }
    function laserOn(ch, c, t) {
      if (ch === 'z') { const p = (t + c * 0.37) % 3.2; return p < 1.8; }
      const g = { q: 1, w: 2, e: 3 }[ch];
      return g ? !groupOn[g] : false;
    }
    function laserWarn(c, t) { const p = (t + c * 0.37) % 3.2; return p > 2.7; }

    /* ---------- Katı kontrolü ---------- */
    function tileSolid(c, r, crate) {
      const ch = cellAt(c, r);
      if (ch === '#') return true;
      if (crate && (ch === 'A' || ch === 'B' || ch === 'C' || ch === 'k')) return true; // sandık kapıdan geçmez
      if (ch === 'x') return !S.broken[r + ',' + c];
      if (ch === 'A' || ch === 'B' || ch === 'C') return S.doors[ch.charCodeAt(0) - 64] < 0.95;
      if (ch === 'k') return !S.keyOpen;
      return false;
    }
    function solidsNear(o, crate) {
      const out = [];
      const c0 = Math.floor(o.x / T) - 1, c1 = Math.floor((o.x + o.w) / T) + 1;
      const r0 = Math.floor((o.y - OY) / T) - 1, r1 = Math.floor((o.y + o.h - OY) / T) + 1;
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
        if (tileSolid(c, r, crate)) out.push({ x: c * T, y: OY + r * T, w: T, h: T, tile: true, c, r });
        else {
          const ch = cellAt(c, r);
          if (ch === '-') out.push({ x: c * T, y: OY + r * T, w: T, h: 6, one: true });
          else if (ch === 'H' && cellAt(c, r - 1) !== 'H') out.push({ x: c * T, y: OY + r * T, w: T, h: 6, one: true, ladderTop: true });
        }
      }
      return out;
    }
    function moveBody(b, dx, dy, isChar) {
      let hitX = null, hitY = null;
      const others = [];
      for (const cr of S.crates) if (cr !== b) others.push(cr);
      if (isChar) { const o = S.chars[1 - b.i]; if (!o.hidden) others.push(Object.assign({ one: true, char: o }, { x: o.x, y: o.y, w: o.w, h: 6 })); }
      else for (const ch of S.chars) if (!ch.hidden) others.push({ x: ch.x, y: ch.y, w: ch.w, h: ch.h, charBlock: true });
      if (dx) {
        b.x += dx;
        for (const s of solidsNear(b, !isChar).concat(others)) {
          if (s.one || !RG.rectsOverlap(b, s)) continue;
          if (dx > 0) b.x = s.x - b.w; else b.x = s.x + s.w;
          hitX = s;
        }
      }
      if (dy) {
        const prevBottom = b.y + b.h;
        b.y += dy;
        for (const s of solidsNear(b, !isChar).concat(others)) {
          if (!RG.rectsOverlap(b, s)) continue;
          if (s.one) {
            if (dy <= 0 || prevBottom > s.y + 1) continue;
            if (isChar && (b.drop > 0 || (s.ladderTop && b.ladder))) continue;
          }
          if (dy > 0) b.y = s.y - b.h; else b.y = s.y + (s.one ? 0 : s.h);
          hitY = s;
        }
      }
      return { hitX, hitY };
    }

    /* ---------- Görüş ---------- */
    function blockedPoint(x, y) {
      const c = Math.floor(x / T), r = Math.floor((y - OY) / T);
      if (tileSolid(c, r)) return true;
      for (const cr of S.crates) if (x > cr.x && x < cr.x + cr.w && y > cr.y && y < cr.y + cr.h) return true;
      return false;
    }
    function los(x0, y0, x1, y1) {
      const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 6);
      for (let i = 1; i < n; i++) if (blockedPoint(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n)) return false;
      return true;
    }
    function sees(ox, oy, ang, range, half, c) {
      if (c.hidden) return false;
      for (const [px, py] of [[c.x + c.w / 2, c.y + 5], [c.x + c.w / 2, c.y + c.h / 2], [c.x + c.w / 2, c.y + c.h - 4]]) {
        const d = Math.hypot(px - ox, py - oy);
        if (d > range) continue;
        if (Math.abs(RG.angleDiff(ang, Math.atan2(py - oy, px - ox))) > half) continue;
        if (los(ox, oy, px, py)) return true;
      }
      return false;
    }

    function caught(why) {
      if (S.state !== 'play') return;
      S.state = 'caught'; S.stT = 0; S.why = why; caughtN++;
      host.sfx('die'); siren();
      for (const c of S.chars) parts.burst(c.x + c.w / 2, c.y + c.h / 2, { n: 16, color: ['#ff3b3b', '#ffd23f'], speed: 200, life: 0.6 });
    }
    function win() {
      S.state = 'win'; S.stT = 0;
      const allMoney = S.got === S.money.length;
      const fast = S.time <= L.par;
      S.earned = 1 + (allMoney ? 1 : 0) + (fast ? 1 : 0);
      const s = host.load();
      const st = (s.st || []).slice(); st[lv] = Math.max(st[lv] || 0, S.earned);
      const best = (s.best || []).slice();
      if (!best[lv] || S.time < best[lv]) { best[lv] = Math.round(S.time * 10) / 10; S.newBest = true; }
      host.save({ st, best, un: Math.max(s.un || 1, Math.min(LEVELS.length, lv + 2)), done: (s.done || 0) + 1 });
      host.sfx('win');
    }

    function ctrlFor(i) {
      if (solo) return S.active === i ? SOLOK : null;
      return KEYS[i];
    }
    const any = (arr) => arr && arr.some((k) => host.down(k));
    const anyHit = (arr) => arr && arr.some((k) => host.hit(k));

    function interact(c) {
      // kol
      const cx = Math.floor((c.x + c.w / 2) / T), cy = Math.floor((c.y + c.h - 4 - OY) / T);
      for (const k in S.levers) {
        const lvr = S.levers[k];
        if (Math.abs(lvr.c * T + T / 2 - (c.x + c.w / 2)) < 30 && Math.abs(lvr.r - cy) <= 1) { lvr.on = !lvr.on; host.sfx('click'); host.sfx('door'); return true; }
      }
      // dolap
      if (cellAt(cx, cy) === 'S' && c.ground) { c.hidden = !c.hidden; c.x = cx * T + T / 2 - c.w / 2; c.vx = 0; host.sfx('click'); return true; }
      return false;
    }

    function updChar(c, dt) {
      const d = CH[c.i], K = ctrlFor(c.i);
      const left = any(K && K.l), right = any(K && K.r), up = any(K && K.u), down = any(K && K.d);
      if (K && anyHit(K.u)) c.jumpBuf = 0.12; else c.jumpBuf = Math.max(0, c.jumpBuf - dt);
      c.drop = Math.max(0, c.drop - dt);
      if (c.hidden) {
        if (K && (anyHit(K.l) || anyHit(K.r) || anyHit(K.u) || anyHit(K.d))) { c.hidden = false; host.sfx('click'); }
        c.vx = 0; return;
      }
      if (K && anyHit(K.d)) {
        if (!interact(c)) {
          if (c.ground && !c.ladder) {
            const below = cellAt(Math.floor((c.x + c.w / 2) / T), Math.floor((c.y + c.h + 2 - OY) / T));
            if (below === '-') c.drop = 0.25;
          }
        }
      }
      // merdiven
      const lc = Math.floor((c.x + c.w / 2) / T);
      const onLad = (yy) => cellAt(lc, Math.floor((yy - OY) / T)) === 'H';
      const touchLad = onLad(c.y + c.h - 2) || onLad(c.y + c.h / 2) || ((down || c.ladder) && onLad(c.y + c.h + 4));
      if (!c.ladder && touchLad && ((up && onLad(c.y + c.h / 2)) || (down && onLad(c.y + c.h + 4) && c.ground))) { c.ladder = true; c.vy = 0; }
      if (c.ladder) {
        if (!touchLad) c.ladder = false;
        else {
          const tx = lc * T + T / 2 - c.w / 2;
          c.x += (tx - c.x) * Math.min(1, dt * 12);
          const vy = up ? -130 : down ? 130 : 0;
          // merdivenin tepesi
          let tr = Math.floor((c.y + c.h - 1 - OY) / T);
          if (cellAt(lc, tr) !== 'H') tr++;
          while (cellAt(lc, tr - 1) === 'H') tr--;
          const topY = OY + tr * T;
          if (up && c.y + c.h + vy * dt <= topY) {
            c.y = topY - c.h; c.ladder = false; c.vy = 0; c.ground = true; c.coyote = 0.08; c.vx = 0;
            return;
          }
          const r = moveBody(c, 0, vy * dt, true);
          if (r.hitY && vy > 0 && !r.hitY.one) { c.ladder = false; c.ground = true; }
          if ((left || right) && !up && !down) { c.ladder = false; }
          if (c.jumpBuf > 0 && (left || right)) { c.ladder = false; c.vy = -d.jump * 0.7; c.jumpBuf = 0; }
          c.anim += dt * (vy ? 1 : 0);
          c.vx = 0;
          return;
        }
      }
      // yatay
      const target = (right ? 1 : 0) - (left ? 1 : 0);
      if (target) c.face = target;
      const acc = c.ground ? 2400 : 1400;
      c.vx += RG.clamp(target * d.spd - c.vx, -acc * dt, acc * dt);
      c.anim += dt;
      // zıplama
      c.coyote = c.ground ? 0.08 : Math.max(0, c.coyote - dt);
      if (c.jumpBuf > 0 && c.coyote > 0) { c.vy = -d.jump; c.ground = false; c.coyote = 0; c.jumpBuf = 0; host.sfx('jump'); c.on = null; }
      if (!up && c.vy < -150) c.vy += G * dt * 0.9; // kısa zıplama
      c.vy = Math.min(c.vy + G * dt, 900);
      // taşıyıcı (sandık / öteki karakter)
      if (c.on && c.ground && c.on.lastDx) moveBody(c, c.on.lastDx, 0, true);
      // itme (Koca)
      let dx = c.vx * dt;
      c.push = 0;
      if (c.i === 0 && dx && c.ground) {
        const probe = { x: c.x + dx, y: c.y, w: c.w, h: c.h - 4 };
        for (const cr of S.crates) {
          if (!RG.rectsOverlap(probe, cr) || c.y + c.h <= cr.y + 4) continue;
          const want = dx * 0.6;
          const bx = cr.x;
          moveBody(cr, want, 0, false);
          cr.lastDx = cr.x - bx;
          dx = Math.abs(cr.x - bx) > 0.01 ? cr.x - bx : 0;
          c.push = 1;
          if (Math.abs(cr.x - bx) > 0.01 && Math.random() < 0.15) parts.burst(cr.x + (dx > 0 ? 0 : cr.w), cr.y + cr.h, { n: 1, color: '#776', speed: 40, life: 0.3, size: 3 });
        }
      }
      const prevX = c.x;
      const r = moveBody(c, dx, 0, true);
      c.lastDx = c.x - prevX;
      // çatlak duvar
      if (c.i === 0 && r.hitX && r.hitX.tile && cellAt(r.hitX.c, r.hitX.r) === 'x' && target) {
        c.breakT += dt; c.push = 1;
        if (c.breakT > 0.45) breakWall(r.hitX.c, r.hitX.r);
      } else c.breakT = Math.max(0, c.breakT - dt);
      if (r.hitX) c.vx = 0;
      const ry = moveBody(c, 0, c.vy * dt, true);
      const wasGround = c.ground;
      c.ground = false; c.on = null;
      if (ry.hitY) {
        if (c.vy > 0) {
          c.ground = true;
          if (!wasGround && c.vy > 300) { host.sfx(c.i ? 'bounce' : 'kick'); if (c.i === 0) parts.burst(c.x + c.w / 2, c.y + c.h, { n: 6, color: '#888', speed: 80, life: 0.3, size: 3 }); }
          if (ry.hitY.char) c.on = ry.hitY.char;
          else for (const cr of S.crates) if (cr.x === ry.hitY.x && cr.y === ry.hitY.y) c.on = cr;
        }
        c.vy = 0;
      }
    }
    function breakWall(c, r) {
      let r0 = r, r1 = r;
      while (cellAt(c, r0 - 1) === 'x') r0--;
      while (cellAt(c, r1 + 1) === 'x') r1++;
      for (let i = r0; i <= r1; i++) {
        S.broken[i + ',' + c] = true;
        parts.burst(c * T + T / 2, OY + i * T + T / 2, { n: 14, color: ['#777', '#999', '#554'], speed: 260, life: 0.8, gravity: 900, size: 7 });
      }
      host.sfx('heavy'); S.flash = 0.15; bg = null;
    }
    function updCrate(cr, dt) {
      cr.vy = Math.min(cr.vy + G * dt, 900);
      const r = moveBody(cr, 0, cr.vy * dt, false);
      if (r.hitY) { if (cr.vy > 350) host.sfx('kick'); cr.vy = 0; }
      cr.lastDx = cr.lastDx || 0;
    }
    function updGuard(g, dt) {
      const spd = g.spd;
      if (g.state === 'walk') {
        const nx = g.x + g.dir * (spd * dt + 14);
        const c = Math.floor(nx / T), r = Math.floor((g.y - 4 - OY) / T);
        let block = tileSolid(c, r) || tileSolid(c, r - 1) || !tileSolid(c, r + 1) && cellAt(c, r + 1) !== '-';
        for (const cr of S.crates) if (nx > cr.x && nx < cr.x + cr.w && g.y > cr.y + 4 && g.y - 40 < cr.y + cr.h) block = true;
        if (block) { g.state = 'look'; g.t = 1.2; }
        else g.x += g.dir * spd * dt;
      } else {
        g.t -= dt;
        if (g.t <= 0) { g.dir *= -1; g.state = 'walk'; }
      }
      const ex = g.x + g.dir * 6, ey = g.y - 36;
      const ang = g.dir > 0 ? 0 : Math.PI;
      let seen = false;
      for (const c of S.chars) if (sees(ex, ey, ang, g.range, g.half, c)) seen = true;
      g.sus = seen ? Math.min(1, g.sus + dt * 2.3) : Math.max(0, g.sus - dt * 0.8);
      if (seen && g.sus > 0.1 && Math.random() < dt * 4) host.sfx('tick');
      if (g.sus >= 1) caught('Gardiyan seni gördü!');
    }
    function updCam(cm, dt) {
      cm.a = Math.PI / 2 + Math.sin(S.t * 1.15 + cm.ph) * 0.95;
      let seen = false;
      for (const c of S.chars) if (sees(cm.x, cm.y, cm.a, cm.range, cm.half, c)) seen = true;
      cm.sus = seen ? Math.min(1, cm.sus + dt * 2.2) : Math.max(0, cm.sus - dt);
      if (cm.sus >= 1) caught('Kamera yakaladı!');
    }

    function update(dt) {
      parts.update(dt);
      S.t += dt; S.stT += dt;
      S.flash = Math.max(0, S.flash - dt);
      if (S.msg) { S.msg.t -= dt; if (S.msg.t <= 0) S.msg = null; }
      if (S.state === 'caught') {
        if (S.stT > 1.8) { const keep = S.time; build(); total += keep; }
        return;
      }
      if (S.state === 'win') {
        if (S.stT > 1.2 && (host.hit('Enter') || host.hit('Space') || host.hit('Tap') || host.hit('KeyE'))) {
          if (lv < LEVELS.length - 1) host.setMode((solo ? 'S' : 'L') + (lv + 1)); else host.setMode(mode);
        }
        return;
      }
      S.time += dt;
      if (solo && (host.hit('Tab') || host.hit('Space') || host.hit('ShiftLeft') || host.hit('KeyQ'))) {
        S.active = 1 - S.active; host.sfx('flip');
        const c = S.chars[S.active]; parts.burst(c.x + c.w / 2, c.y, { n: 8, color: CH[c.i].col, speed: 90, life: 0.4 });
      }
      calcGroups();
      // kapılar
      for (const g of [1, 2, 3]) {
        const prev = S.doors[g];
        let target = groupOn[g] ? 1 : 0;
        if (!target && prev > 0) {
          // kapanırken içinde biri varsa açık kalsın
          for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
            if (S.grid[r][c] !== String.fromCharCode(64 + g)) continue;
            const rc = { x: c * T, y: OY + r * T, w: T, h: T };
            for (const b of S.crates) if (RG.rectsOverlap(b, rc)) target = 1;
          }
        }
        S.doors[g] = RG.clamp(prev + (target ? 1 : -1) * dt * 3.5, 0, 1);
        if (prev === 0 && S.doors[g] > 0 || prev === 1 && S.doors[g] < 1) host.sfx('door');
        if (S.doors[g] < 0.95) {
          // kapanan kapı içindeki karakteri dışarı iter (plakadan inip kayarak geçilemez)
          const dc = String.fromCharCode(64 + g);
          for (const b of S.chars) {
            const c0 = Math.floor(b.x / T), c1 = Math.floor((b.x + b.w - 0.01) / T);
            const r0 = Math.floor((b.y - OY) / T), r1 = Math.floor((b.y + b.h - 0.01 - OY) / T);
            for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
              if (cellAt(c, r) !== dc) continue;
              const mid = c * T + T / 2;
              b.x = b.x + b.w / 2 < mid ? c * T - b.w : (c + 1) * T;
              b.vx = 0;
            }
          }
        }
      }
      for (const cr of S.crates) cr.lastDx = 0;
      for (const cr of S.crates) updCrate(cr, dt);
      for (const c of S.chars) updChar(c, dt);
      for (const g of S.guards) updGuard(g, S.time < 1.5 ? 0 : dt);
      for (const cm of S.cams) updCam(cm, S.time < 1.5 ? 0 : dt);
      // lazer
      for (const c of S.chars) {
        if (c.hidden) continue;
        const c0 = Math.floor(c.x / T), c1 = Math.floor((c.x + c.w) / T);
        const r0 = Math.floor((c.y - OY) / T), r1 = Math.floor((c.y + c.h - 1 - OY) / T);
        for (let r = r0; r <= r1; r++) for (let cc = c0; cc <= c1; cc++) {
          const ch = cellAt(cc, r);
          if ('zqwe'.indexOf(ch) < 0 || !laserOn(ch, cc, S.t)) continue;
          const bx = cc * T + T / 2 - 3;
          if (c.x < bx + 6 && c.x + c.w > bx) caught('Lazere değdin!');
        }
      }
      // para / kart / kart kapısı
      for (const m of S.money) {
        if (m.got) continue;
        for (const c of S.chars) if (!c.hidden && Math.abs(c.x + c.w / 2 - m.x) < c.w / 2 + 10 && Math.abs(c.y + c.h / 2 - m.y) < c.h / 2 + 10) {
          m.got = true; S.got++; host.sfx('coin'); parts.burst(m.x, m.y, { n: 14, color: ['#39ff88', '#ffe94a'], speed: 160, life: 0.6 });
          break;
        }
      }
      if (S.card && S.card.by < 0) {
        for (const c of S.chars) if (Math.abs(c.x + c.w / 2 - S.card.x) < c.w / 2 + 10 && Math.abs(c.y + c.h / 2 - S.card.y) < c.h / 2 + 12) {
          S.card.by = c.i; c.card = true; host.sfx('powerup'); S.msg = { txt: CH[c.i].n + ' kartı aldı! Yeşil kart kapısına götür.', t: 3 }; break;
        }
      }
      if (S.card && S.card.by >= 0 && !S.keyOpen) {
        const c = S.chars[S.card.by];
        const probe = { x: c.x - 6, y: c.y, w: c.w + 12, h: c.h };
        for (const s of solidsNear(probe)) if (s.tile && cellAt(s.c, s.r) === 'k' && RG.rectsOverlap(probe, s)) {
          S.keyOpen = true; c.card = false; host.sfx('powerup'); host.sfx('door'); bg = null;
          parts.burst(s.x + T / 2, s.y, { n: 20, color: '#39ff88', speed: 200 });
          break;
        }
      }
      // çıkış
      const ex = S.exitR;
      if (S.chars.every((c) => !c.hidden && c.x >= ex.x - 4 && c.x + c.w <= ex.x + ex.w + 4 && c.y + c.h > ex.y + T && c.y + c.h <= ex.y + ex.h + 2)) win();
      // düşme güvenliği
      for (const c of S.chars) if (c.y > H + 50) caught('Düştün!');
    }

    /* ---------- Çizim ---------- */
    function buildBg() {
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      const g = cv.getContext('2d');
      g.fillStyle = '#16131f'; g.fillRect(0, 0, W, H);
      for (let y = OY; y < H; y += 16) for (let x = ((y - OY) / 16) % 2 ? 16 : 0; x < W; x += 32) {
        g.fillStyle = (x * 7 + y * 3) % 5 ? '#1c1828' : '#201b2e'; g.fillRect(x + 1, y + 1, 30, 14);
      }
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        const ch = S.grid[r][c], x = c * T, y = OY + r * T;
        if (ch === '#') {
          g.fillStyle = '#4a4558'; g.fillRect(x, y, T, T);
          g.fillStyle = '#5c5670'; g.fillRect(x, y, T, 4); g.fillRect(x, y, 4, T);
          g.fillStyle = '#332f40'; g.fillRect(x, y + T - 4, T, 4); g.fillRect(x + T - 4, y, 4, T);
          if ((c * 13 + r * 7) % 6 === 0) { g.fillStyle = '#423d50'; g.fillRect(x + 10, y + 12, 8, 3); }
        } else if (ch === 'x' && !S.broken[r + ',' + c]) {
          g.fillStyle = '#5a5060'; g.fillRect(x, y, T, T);
          g.strokeStyle = '#2a2430'; g.lineWidth = 2; g.beginPath();
          g.moveTo(x + 6, y + 2); g.lineTo(x + 14, y + 14); g.lineTo(x + 8, y + 22); g.lineTo(x + 18, y + 30);
          g.moveTo(x + 14, y + 14); g.lineTo(x + 26, y + 10); g.stroke();
        } else if (ch === '-') {
          g.fillStyle = '#7a7a8a'; g.fillRect(x, y, T, 6);
          g.fillStyle = '#3a3a48'; for (let i = 2; i < T; i += 6) g.fillRect(x + i, y + 1, 2, 4);
        } else if (ch === 'H') {
          g.fillStyle = '#c8a030'; g.fillRect(x + 5, y, 4, T); g.fillRect(x + T - 9, y, 4, T);
          for (let i = 4; i < T; i += 9) g.fillRect(x + 5, y + i, T - 10, 3);
        } else if (ch === 'S') {
          g.fillStyle = '#4a6a7a'; g.fillRect(x + 1, y - 22, T - 2, T + 22);
          g.fillStyle = '#2a3a44'; for (let i = 0; i < 3; i++) g.fillRect(x + 6, y - 16 + i * 5, T - 12, 2);
          g.fillStyle = '#9ab'; g.fillRect(x + T - 8, y + 6, 3, 8);
        } else if (ch === 'k' && !S.keyOpen) {
          g.fillStyle = '#1e5a3a'; g.fillRect(x + 4, y, T - 8, T);
          g.fillStyle = '#39ff88'; g.fillRect(x + 4, y, 3, T); g.fillRect(x + T - 7, y, 3, T);
          g.fillStyle = '#0a2a1a'; g.fillRect(x + 12, y + 10, 8, 12);
        }
      }
      // çıkış kapısı
      const e = S.exitR;
      g.fillStyle = '#0d2a1a'; g.fillRect(e.x + 4, e.y + 6, e.w - 8, e.h - 6);
      g.strokeStyle = '#39ff88'; g.lineWidth = 3; g.strokeRect(e.x + 4, e.y + 6, e.w - 8, e.h - 6);
      g.fillStyle = '#39ff88'; g.fillRect(e.x + e.w / 2 - 22, e.y - 10, 44, 14);
      g.fillStyle = '#062'; g.font = 'bold 10px ' + RG.FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ÇIKIŞ', e.x + e.w / 2, e.y - 3);
      return cv;
    }
    function draw(ctx) {
      if (!bg) bg = buildBg();
      ctx.save();
      if (S.flash > 0) ctx.translate(RG.rand(-4, 4), RG.rand(-4, 4));
      ctx.drawImage(bg, 0, 0);
      const t = S.t;
      // plakalar, kapılar, kollar, lazerler
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        const ch = S.grid[r][c], x = c * T, y = OY + r * T;
        if (ch >= '1' && ch <= '3') {
          const dn = plateDown(c, r), col = GROUPC[+ch];
          ctx.fillStyle = '#222'; ctx.fillRect(x + 1, y + T - 4, T - 2, 4);
          ctx.fillStyle = col; ctx.fillRect(x + 3, y + T - (dn ? 5 : 9), T - 6, dn ? 3 : 6);
          if (dn) { ctx.fillStyle = col; ctx.globalAlpha = 0.3; ctx.fillRect(x, y + T - 14, T, 10); ctx.globalAlpha = 1; }
        } else if (ch === 'A' || ch === 'B' || ch === 'C') {
          const g = ch.charCodeAt(0) - 64, o = S.doors[g], col = GROUPC[g];
          const hh = T * (1 - o);
          ctx.fillStyle = '#2a2838'; ctx.fillRect(x + 2, y, T - 4, hh);
          ctx.fillStyle = '#8a8aa0'; for (let i = 5; i < T - 3; i += 7) ctx.fillRect(x + i, y, 3, hh);
          ctx.fillStyle = col; ctx.fillRect(x + 2, y + Math.max(0, hh - 3), T - 4, 3);
        } else if (ch >= '7' && ch <= '9') {
          const lvr = S.levers[r + ',' + c], col = GROUPC[lvr.g];
          ctx.fillStyle = '#333'; ctx.fillRect(x + 8, y + T - 8, 16, 8);
          ctx.strokeStyle = '#aaa'; ctx.lineWidth = 3; ctx.beginPath();
          ctx.moveTo(x + 16, y + T - 6); ctx.lineTo(x + 16 + (lvr.on ? 10 : -10), y + T - 24); ctx.stroke();
          ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x + 16 + (lvr.on ? 10 : -10), y + T - 24, 4, 0, 7); ctx.fill();
          if (S.chars.some((b) => Math.abs(x + T / 2 - (b.x + b.w / 2)) < 30 && Math.abs(y + T - (b.y + b.h)) < 20)) RG.text(ctx, '▼', x + T / 2, y - 6 + Math.sin(t * 6) * 2, { size: 14, color: col });
        } else if ('zqwe'.indexOf(ch) >= 0) {
          const on = laserOn(ch, c, t), cx = x + T / 2;
          if (cellAt(c, r - 1) !== ch) { ctx.fillStyle = '#555'; ctx.fillRect(cx - 6, y, 12, 5); }
          if (cellAt(c, r + 1) !== ch) { ctx.fillStyle = '#555'; ctx.fillRect(cx - 6, y + T - 5, 12, 5); }
          const g = { q: 1, w: 2, e: 3 }[ch];
          if (on) {
            ctx.fillStyle = 'rgba(255,40,60,.25)'; ctx.fillRect(cx - 6, y, 12, T);
            ctx.fillStyle = '#ff2a3a'; ctx.fillRect(cx - 2, y, 4, T);
            ctx.fillStyle = '#fff'; ctx.fillRect(cx - 0.5, y, 1, T);
          } else {
            const warn = ch === 'z' && laserWarn(c, t) && Math.sin(t * 40) > 0;
            ctx.fillStyle = warn ? 'rgba(255,60,60,.55)' : 'rgba(255,60,60,.12)';
            for (let i = 0; i < T; i += 6) ctx.fillRect(cx - 1, y + i, 2, 3);
          }
          if (g && cellAt(c, r + 1) !== ch) { ctx.fillStyle = GROUPC[g]; ctx.fillRect(cx - 6, y + T - 2, 12, 2); }
        }
      }
      // para
      for (const m of S.money) if (!m.got) {
        const by = Math.sin(t * 3 + m.x) * 3;
        ctx.fillStyle = '#c8b070'; ctx.beginPath(); ctx.ellipse(m.x, m.y + 4 + by, 10, 9, 0, 0, 7); ctx.fill();
        ctx.fillRect(m.x - 4, m.y - 8 + by, 8, 6);
        RG.text(ctx, '$', m.x, m.y + 5 + by, { size: 12, color: '#1a6a2a', shadow: false });
      }
      if (S.card && S.card.by < 0) {
        const by = Math.sin(t * 4) * 3;
        ctx.save(); ctx.shadowColor = '#39ff88'; ctx.shadowBlur = 12;
        ctx.fillStyle = '#39ff88'; ctx.fillRect(S.card.x - 9, S.card.y - 6 + by, 18, 12); ctx.restore();
        ctx.fillStyle = '#0a4a2a'; ctx.fillRect(S.card.x - 6, S.card.y - 3 + by, 6, 4);
      }
      for (const cr of S.crates) drawCrate(ctx, cr);
      for (const c of S.chars) {
        const cx = Math.floor((c.x + c.w / 2) / T), cy = Math.floor((c.y + c.h - 4 - OY) / T);
        if (!c.hidden && c.ground && cellAt(cx, cy) === 'S') RG.text(ctx, '▼ saklan', cx * T + T / 2, OY + cy * T - 30, { size: 11, color: '#9cf' });
      }
      // kameralar
      for (const cm of S.cams) {
        const gr = ctx.createRadialGradient(cm.x, cm.y, 4, cm.x, cm.y, cm.range);
        gr.addColorStop(0, cm.sus > 0.05 ? 'rgba(255,60,60,.4)' : 'rgba(120,200,255,.3)'); gr.addColorStop(1, 'rgba(120,200,255,0)');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(cm.x, cm.y); ctx.arc(cm.x, cm.y, cm.range, cm.a - cm.half, cm.a + cm.half); ctx.closePath(); ctx.fill();
        ctx.save(); ctx.translate(cm.x, cm.y); ctx.rotate(cm.a);
        ctx.fillStyle = '#ccc'; ctx.fillRect(-6, -7, 22, 14); ctx.fillStyle = '#222'; ctx.fillRect(14, -5, 5, 10);
        ctx.restore();
        ctx.fillStyle = Math.sin(t * 8) > 0 ? '#ff2a2a' : '#600'; ctx.beginPath(); ctx.arc(cm.x, cm.y - 3, 3, 0, 7); ctx.fill();
        if (cm.sus > 0.05) RG.text(ctx, '!', cm.x, cm.y + 26, { size: 18, color: '#ff3b3b' });
      }
      for (const g of S.guards) drawGuard(ctx, g, t, true);
      for (const c of S.chars) {
        drawChar(ctx, c, t);
        if (solo && S.active === c.i && S.state === 'play') {
          const by = Math.sin(t * 6) * 3;
          ctx.fillStyle = CH[c.i].col; ctx.beginPath();
          ctx.moveTo(c.x + c.w / 2, c.y - 10 + by); ctx.lineTo(c.x + c.w / 2 - 6, c.y - 20 + by); ctx.lineTo(c.x + c.w / 2 + 6, c.y - 20 + by); ctx.fill();
        }
        if (c.i === 0 && c.breakT > 0.05) { ctx.fillStyle = '#fff'; ctx.fillRect(c.x, c.y - 8, c.w * c.breakT / 0.45, 3); }
      }
      parts.draw(ctx);
      ctx.restore();
      // HUD
      ctx.fillStyle = '#0b0918'; ctx.fillRect(0, 0, W, OY);
      RG.text(ctx, (lv + 1) + '. ' + L.name + (solo ? '  (Tek Kişi)' : ''), 12, 14, { size: 14, align: 'left', color: '#ff8a1f' });
      RG.text(ctx, '⏱ ' + fmt(S.time) + ' / ' + fmt(L.par), 470, 14, { size: 14, color: S.time <= L.par ? '#fff' : '#ff8a8a' });
      RG.text(ctx, '$ ' + S.got + '/' + S.money.length, 620, 14, { size: 14, color: '#39ff88' });
      if (S.card) RG.text(ctx, S.keyOpen ? 'KART ✓' : S.card.by >= 0 ? 'KART: ' + CH[S.card.by].n : 'KART YOK', 730, 14, { size: 12, color: '#39ff88' });
      RG.text(ctx, solo ? (RG.touchUI ? '⇄ değiştir' : 'Tab/Space: değiştir') : RG.touchUI ? 'Sol: Koca • Sağ: Çevik' : 'WASD Koca • Oklar Çevik', W - 10, 14, { size: 12, align: 'right', color: '#8f87bd' });
      if (S.msg && S.state === 'play') {
        ctx.globalAlpha = Math.min(1, S.msg.t);
        ctx.fillStyle = 'rgba(10,8,20,.8)'; ctx.fillRect(130, 44, 700, 28);
        RG.text(ctx, S.msg.txt, 480, 58, { size: 13, color: '#ffe94a' });
        ctx.globalAlpha = 1;
      }
      if (S.state === 'caught') {
        ctx.fillStyle = 'rgba(255,0,0,' + (0.25 + Math.sin(S.stT * 20) * 0.12) + ')'; ctx.fillRect(0, OY, W, H - OY);
        RG.text(ctx, 'ALARM!', 480, 230, { size: 64, color: '#fff', glow: '#ff2a2a' });
        RG.text(ctx, S.why || '', 480, 290, { size: 20, color: '#ffe94a' });
      }
      if (S.state === 'win') {
        ctx.fillStyle = 'rgba(5,3,15,.82)'; ctx.fillRect(0, 0, W, H);
        RG.text(ctx, 'KAÇTINIZ!', 480, 150, { size: 60, color: '#39ff88', glow: '#39ff88' });
        RG.text(ctx, stars(S.earned), 480, 225, { size: 50, color: '#ffe94a', glow: '#ffe94a' });
        RG.text(ctx, '✓ Çıkışa ulaş   ' + (S.got === S.money.length ? '✓' : '✗') + ' Tüm paralar (' + S.got + '/' + S.money.length + ')   ' + (S.time <= L.par ? '✓' : '✗') + ' ' + fmt(L.par) + ' altında', 480, 290, { size: 15, color: '#ddd' });
        RG.text(ctx, 'Süre ' + fmt(S.time) + (S.newBest ? '  • YENİ REKOR' : '') + (caughtN ? '  • ' + caughtN + ' kez yakalandınız' : ''), 480, 325, { size: 15, color: '#8fd' });
        if (S.stT > 1.2) RG.text(ctx, lv < LEVELS.length - 1 ? 'Enter / dokun: sonraki bölüm' : 'Tüm bölümler bitti! Enter: tekrar oyna', 480, 400, { size: 18, color: '#fff' });
      }
    }
    return { update, draw, dbg: () => S };
  }

  Portal.register('hapishane-kacisi', {
    controls: [['WASD', 'Koca'], ['Oklar', 'Çevik'], ['S / ↓', 'Kol, dolap, in'], ['Tab', 'Tek kişide değiştir']],
    touch(mode) {
      if (mode && mode[0] === 'S') return {
        tap: 'Enter',
        left: [[{ k: 'ArrowLeft', l: '◀' }, { k: 'ArrowRight', l: '▶' }]],
        right: [[{ k: 'Tab', l: '⇄', c: '#ffd23f' }, { k: 'ArrowDown', l: '▼' }], [{ k: 'ArrowUp', l: 'ZIPLA', big: true, c: '#ff8a1f' }]],
      };
      return {
        tap: 'Enter', leftTitle: 'KOCA', rightTitle: 'ÇEVİK',
        left: [[{ k: 'KeyW', l: '▲', c: '#ff8a1f' }, { k: 'KeyS', l: '▼' }], [{ k: 'KeyA', l: '◀' }, { k: 'KeyD', l: '▶' }]],
        right: [[{ k: 'ArrowDown', l: '▼' }, { k: 'ArrowUp', l: '▲', c: '#ffd23f' }], [{ k: 'ArrowLeft', l: '◀' }, { k: 'ArrowRight', l: '▶' }]],
      };
    },
    modes(s) {
      const un = s.un || 1, st = s.st || [], best = s.best || [];
      const item = (p, i, l) => ({
        id: p + i, label: (i + 1) + '. ' + l.name + (p === 'S' ? ' • Tek' : ''), locked: i >= un,
        sub: i >= un ? 'Önceki bölümü bitir' : (st[i] ? stars(st[i]) + ' • ' + fmt(best[i] || 0) : (p === 'S' ? 'Tab ile karakter değiştir' : '2 kişi, aynı klavye')),
      });
      return LEVELS.map((l, i) => item('L', i, l)).concat(LEVELS.map((l, i) => item('S', i, l)));
    },
    stat(s) {
      if (!s.un) return '';
      const tot = (s.st || []).reduce((a, b) => a + (b || 0), 0);
      return 'Bölüm ' + Math.min(s.un - 1, LEVELS.length) + '/' + LEVELS.length + ' • ★' + tot + '/' + LEVELS.length * 3;
    },
    cover, create,
  });
})();
