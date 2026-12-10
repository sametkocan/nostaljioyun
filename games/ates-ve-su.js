/* ==========================================================
   ATEŞ VE SU: ELEMENT TAPINAĞI  (2 kişilik co-op platform)
   1. Oyuncu (Ateş): W A S D   •   2. Oyuncu (Su): Ok tuşları
   ========================================================== */
(function () {
  'use strict';
  const T = 30, COLS = 32, ROWS = 18;
  const GROUP_COLORS = { 1: '#ffd23f', 2: '#c77dff', 3: '#4dd0e1' };

  /* ---------- Bölüm tanımları (kolay düzenlenebilir yapı) ----------
     g.rect(c1,r1,c2,r2,ch)  dikdörtgen doldur ('#' duvar, 'L' lav, 'W' su, 'G' zehir)
     g.h(c1,c2,r,ch)          yatay şerit
     spawn / doors / gems     karo koordinatları (karakterin durduğu satır)
     gates     {c,r,h,g}       r'den başlayıp h karo yüksekliğinde kapı, g grubundaki düğmeyle açılır
     buttons   {c,r,g}         basınç düğmesi
     platforms {x,y,w,x2,y2,g} g grubuyla hareket eden platform  |  auto:true ise sürekli gidip gelir */
  const LEVELS = [
    {
      name: 'Giriş Salonu',
      build(g) {
        g.h(9, 30, 9); g.h(15, 16, 9, 'L'); g.h(21, 22, 9, 'W');
        g.rect(6, 11, 7, 12);
        g.h(5, 26, 13); g.h(15, 15, 13, 'G');
        g.rect(28, 15, 30, 16);
        g.h(10, 10, 17, 'L'); g.h(16, 16, 17, 'W');
      },
      spawn: { fire: [2, 16], water: [4, 16] },
      doors: { fire: [27, 8], water: [29, 8] },
      gems: [['r', 10, 16], ['b', 16, 16], ['r', 11, 12], ['b', 23, 12], ['r', 12, 8], ['b', 18, 8]],
    },
    {
      name: 'Düğmeler ve Kapılar',
      build(g) {
        g.h(6, 30, 9); g.h(13, 14, 9, 'G');
        g.rect(3, 11, 4, 12);
        g.h(1, 26, 13); g.h(9, 9, 13, 'L'); g.h(17, 17, 13, 'W');
        g.rect(28, 15, 30, 16);
      },
      spawn: { fire: [2, 16], water: [4, 16] },
      doors: { fire: [25, 8], water: [28, 8] },
      gates: [{ c: 16, r: 14, h: 3, g: 1 }],
      buttons: [{ c: 12, r: 16, g: 1 }, { c: 21, r: 16, g: 1 }],
      gems: [['r', 8, 16], ['b', 10, 16], ['r', 26, 16], ['b', 24, 16], ['r', 9, 12], ['b', 17, 12], ['r', 20, 8], ['b', 22, 8]],
    },
    {
      name: 'Asansörler',
      build(g) {
        g.h(9, 20, 17, 'G');
        g.h(10, 21, 9); g.h(17, 18, 9, 'G');
        g.h(24, 27, 9);
      },
      spawn: { fire: [2, 16], water: [4, 16] },
      doors: { fire: [12, 8], water: [15, 8] },
      buttons: [{ c: 25, r: 16, g: 1 }, { c: 25, r: 8, g: 2 }],
      platforms: [
        { x: 8, y: 15, w: 3, x2: 18.7, y2: 15, auto: true, speed: 80 },
        { x: 28, y: 16.53, w: 3, x2: 28, y2: 9, g: 1, speed: 110 },
        { x: 22, y: 16.53, w: 2, x2: 22, y2: 9, g: 2, speed: 110 },
      ],
      gems: [['r', 12, 14], ['b', 16, 14], ['r', 10, 8], ['b', 20, 8], ['r', 24, 16], ['b', 26, 16]],
    },
    {
      name: 'Büyük Tapınak',
      build(g) {
        g.h(7, 8, 17, 'L'); g.h(12, 13, 17, 'W');
        g.h(14, 25, 13); g.h(19, 20, 13, 'G');
        g.h(1, 24, 8); g.h(9, 10, 8, 'L'); g.h(19, 20, 8, 'W');
      },
      spawn: { fire: [2, 16], water: [4, 16] },
      doors: { fire: [3, 7], water: [6, 7] },
      gates: [{ c: 17, r: 14, h: 3, g: 1 }, { c: 15, r: 5, h: 3, g: 2 }],
      buttons: [{ c: 15, r: 16, g: 1 }, { c: 20, r: 16, g: 1 }, { c: 16, r: 12, g: 2 }, { c: 12, r: 7, g: 2 }],
      platforms: [{ x: 27, y: 16.5, w: 3, x2: 27, y2: 8, auto: true, speed: 75 }],
      gems: [['r', 7, 16], ['b', 12, 16], ['r', 23, 12], ['b', 22, 12], ['r', 9, 7], ['b', 20, 7], ['r', 25, 16], ['b', 28, 16]],
    },
    {
      name: 'Kaldıraç Odası',
      build(g) {
        g.h(15, 16, 17, 'W'); g.h(21, 22, 17, 'L');
        g.h(14, 30, 11); g.h(19, 19, 11, 'G');
        g.rect(28, 9, 30, 10);
        g.h(16, 26, 7); g.h(22, 22, 7, 'L'); g.h(24, 24, 7, 'W');
      },
      spawn: { fire: [2, 16], water: [4, 16] },
      doors: { fire: [17, 6], water: [19, 6] },
      levers: [{ c: 8, r: 16, g: 1 }, { c: 15, r: 10, g: 1 }],
      gates: [{ c: 24, r: 8, h: 3, g: 2 }],
      buttons: [{ c: 22, r: 10, g: 2 }, { c: 27, r: 10, g: 2 }],
      platforms: [{ x: 11, y: 16.53, w: 3, x2: 11, y2: 11, g: 1, speed: 100 }],
      gems: [['r', 15, 15], ['b', 21, 15], ['r', 25, 16], ['b', 27, 16], ['r', 16, 10], ['b', 18, 10], ['r', 21, 6], ['b', 25, 6]],
    },
    {
      name: 'Element Çekirdeği',
      build(g) {
        g.h(1, 9, 5);
        g.h(1, 20, 9); g.h(13, 14, 9, 'L'); g.h(15, 16, 9, 'W');
        g.h(17, 20, 5);
        g.h(27, 28, 9);
        g.h(22, 30, 13);
        g.h(1, 10, 13);
        g.h(22, 26, 17, 'G'); g.h(11, 12, 17, 'W'); g.h(15, 16, 17, 'L');
      },
      spawn: { fire: [2, 4], water: [4, 4] },
      doors: { fire: [3, 16], water: [5, 16] },
      levers: [{ c: 8, r: 8, g: 1 }],
      gates: [{ c: 18, r: 6, h: 3, g: 1 }, { c: 9, r: 14, h: 3, g: 2 }],
      buttons: [{ c: 7, r: 16, g: 2 }, { c: 18, r: 16, g: 2 }],
      platforms: [{ x: 21, y: 9, w: 2, x2: 25, y2: 9, auto: true, speed: 70 }],
      gems: [['r', 6, 4], ['b', 7, 4], ['r', 13, 8], ['b', 15, 8], ['r', 23, 8], ['b', 24, 8], ['r', 25, 12], ['b', 27, 12], ['r', 15, 16], ['b', 11, 16]],
    },
    {
      name: 'Ayrı Yollar',
      build(g) {
        g.h(6, 12, 17, 'W'); g.h(19, 25, 17, 'L');
        g.h(5, 26, 5); g.h(15, 16, 5, 'G');
        g.h(6, 9, 1); g.h(22, 25, 1);
      },
      spawn: { fire: [15, 16], water: [16, 16] },
      doors: { fire: [13, 4], water: [18, 4] },
      levers: [{ c: 5, r: 16, g: 1 }, { c: 26, r: 16, g: 2 }],
      gates: [{ c: 8, r: 2, h: 3, g: 2 }, { c: 23, r: 2, h: 3, g: 1 }],
      platforms: [
        { x: 2, y: 16.53, w: 3, x2: 2, y2: 5, auto: true, speed: 70 },
        { x: 27, y: 16.53, w: 3, x2: 27, y2: 5, auto: true, speed: 70 },
      ],
      gems: [['b', 9, 16], ['r', 22, 16], ['b', 3, 10], ['r', 28, 10], ['b', 11, 4], ['r', 20, 4], ['b', 1, 16], ['r', 30, 16]],
    },
    {
      name: 'Son Sınav',
      build(g) {
        g.h(6, 25, 17, 'G');
        g.h(11, 27, 11); g.h(22, 23, 11, 'L'); g.h(25, 26, 11, 'W');
        g.rect(11, 9, 12, 10);
        g.h(13, 20, 7);
      },
      spawn: { fire: [2, 16], water: [3, 16] },
      doors: { fire: [15, 6], water: [18, 6] },
      levers: [{ c: 30, r: 16, g: 1 }, { c: 27, r: 10, g: 1 }],
      gates: [{ c: 17, r: 8, h: 3, g: 2 }],
      buttons: [{ c: 15, r: 10, g: 2 }, { c: 20, r: 10, g: 2 }],
      platforms: [
        { x: 6, y: 15, w: 3, x2: 23, y2: 15, auto: true, speed: 85 },
        { x: 28, y: 16.53, w: 3, x2: 28, y2: 11, g: 1, speed: 100 },
      ],
      gems: [['r', 10, 14], ['b', 14, 14], ['r', 27, 16], ['b', 29, 16], ['r', 22, 10], ['b', 25, 10], ['r', 12, 8], ['b', 14, 6]],
    },
    {
      name: 'Göl Geçidi',
      build(g) {
        g.h(5, 15, 17, 'W'); g.h(16, 26, 17, 'L');
        g.h(9, 27, 5); g.h(22, 23, 5, 'G');
      },
      spawn: { fire: [2, 16], water: [3, 16] },
      doors: { fire: [12, 4], water: [14, 4] },
      gates: [{ c: 19, r: 1, h: 4, g: 1 }],
      buttons: [{ c: 21, r: 4, g: 1 }, { c: 17, r: 4, g: 1 }],
      platforms: [
        { x: 5, y: 15, w: 3, x2: 13, y2: 15, auto: true, speed: 70 },
        { x: 16, y: 15, w: 3, x2: 24, y2: 15, auto: true, speed: 80 },
        { x: 28, y: 16.53, w: 3, x2: 28, y2: 5, auto: true, speed: 75 },
      ],
      gems: [['r', 9, 14], ['r', 20, 16], ['r', 29, 8], ['r', 25, 4], ['b', 19, 14], ['b', 10, 16], ['b', 29, 10], ['b', 18, 4]],
    },
    {
      name: 'Element Tahtı',
      build(g) {
        g.h(1, 7, 5);
        g.h(1, 22, 9); g.h(10, 11, 9, 'L'); g.h(13, 14, 9, 'W');
        g.rect(9, 7, 9, 8);
        g.h(16, 22, 5);
        g.h(25, 30, 5);
        g.h(4, 20, 17, 'G'); g.h(27, 28, 17, 'G');
      },
      spawn: { fire: [2, 4], water: [4, 4] },
      doors: { fire: [27, 4], water: [29, 4] },
      gates: [{ c: 18, r: 6, h: 3, g: 1 }],
      buttons: [{ c: 6, r: 4, g: 1 }, { c: 30, r: 16, g: 1 }],
      platforms: [
        { x: 4, y: 15, w: 3, x2: 18, y2: 15, auto: true, speed: 80 },
        { x: 23, y: 16.53, w: 2, x2: 23, y2: 5, auto: true, speed: 70 },
      ],
      gems: [['r', 10, 8], ['b', 14, 8], ['r', 2, 16], ['b', 3, 16], ['r', 20, 8], ['b', 21, 8], ['r', 23, 11], ['b', 24, 13]],
    },
  ];

  function buildGrid(level) {
    const grid = [];
    for (let r = 0; r < ROWS; r++) {
      grid.push([]);
      for (let c = 0; c < COLS; c++) grid[r].push(r === 0 || r === ROWS - 1 || c === 0 || c === COLS - 1 ? '#' : '.');
    }
    const g = {
      rect(c1, r1, c2, r2, ch) { for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) grid[r][c] = ch || '#'; },
      h(c1, c2, r, ch) { this.rect(c1, r, c2, r, ch); },
    };
    level.build(g);
    return grid;
  }

  /* ---------- Karakter çizimi ---------- */
  function drawHero(ctx, x, y, kind, t, facing, moving, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    ctx.translate(Math.round(x), Math.round(y));
    const fire = kind === 'fire';
    const body = fire ? '#ff5a1f' : '#2aa8ff';
    const dark = fire ? '#a32100' : '#0b4f9c';
    const light = fire ? '#ffd23f' : '#9fe6ff';
    // bacaklar
    const sw = moving ? Math.sin(t * 18) * 3 : 0;
    ctx.fillStyle = dark;
    ctx.fillRect(4 + sw, 22, 5, 6);
    ctx.fillRect(11 - sw, 22, 5, 6);
    // gövde
    ctx.fillStyle = body;
    ctx.fillRect(3, 12, 14, 11);
    // kafa
    ctx.fillRect(1, 1, 18, 13);
    // saç / damla
    ctx.fillStyle = light;
    if (fire) {
      for (let i = 0; i < 4; i++) {
        const h = 6 + Math.sin(t * 14 + i * 1.7) * 3;
        ctx.fillRect(1 + i * 5, 1 - h, 4, h);
      }
      ctx.fillStyle = '#ff9a1f';
      ctx.fillRect(3, -3, 14, 4);
    } else {
      ctx.beginPath();
      ctx.moveTo(10, -10 + Math.sin(t * 6) * 1.5);
      ctx.quadraticCurveTo(20, 0, 15, 2);
      ctx.lineTo(5, 2);
      ctx.quadraticCurveTo(0, 0, 10, -10 + Math.sin(t * 6) * 1.5);
      ctx.fill();
    }
    // gözler
    const ex = facing > 0 ? 3 : -3;
    ctx.fillStyle = '#fff';
    ctx.fillRect(4 + ex + 2, 5, 4, 5);
    ctx.fillRect(10 + ex + 2, 5, 4, 5);
    ctx.fillStyle = '#000';
    ctx.fillRect(5 + ex + 2 + (facing > 0 ? 1 : 0), 6, 2, 3);
    ctx.fillRect(11 + ex + 2 + (facing > 0 ? 1 : 0), 6, 2, 3);
    ctx.restore();
  }

  function drawTile(ctx, ch, x, y, t) {
    if (ch === '#') {
      ctx.fillStyle = '#3b3320';
      ctx.fillRect(x, y, T, T);
      ctx.fillStyle = '#5a4d2e';
      ctx.fillRect(x + 1, y + 1, T - 2, 4);
      ctx.fillStyle = '#2a2414';
      ctx.fillRect(x, y + T - 3, T, 3);
      ctx.fillStyle = '#4a4026';
      ctx.fillRect(x + ((y / T) % 2 ? 4 : 16), y + 9, 10, 2);
    } else if (ch === 'L' || ch === 'W' || ch === 'G') {
      const col = ch === 'L' ? ['#ff3d00', '#ffb300'] : ch === 'W' ? ['#1565ff', '#6fd3ff'] : ['#1fa83a', '#8cff5a'];
      ctx.fillStyle = '#3b3320';
      ctx.fillRect(x, y + 12, T, T - 12);
      ctx.fillStyle = col[0];
      ctx.fillRect(x, y + 2, T, 16);
      ctx.fillStyle = col[1];
      for (let i = 0; i < T; i += 3) {
        const h = 2 + Math.sin(t * 5 + (x + i) * 0.25) * 1.5;
        ctx.fillRect(x + i, y + 2 - h + 2, 3, h);
      }
    }
  }

  function cover(ctx, w, h, t) {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#1d1608'); g.addColorStop(1, '#0b0804');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.scale(w / 320, h / 200);
    for (let x = 0; x < 320; x += 30) drawTile(ctx, '#', x, 170, t);
    drawTile(ctx, 'L', 60, 170, t); drawTile(ctx, 'L', 90, 170, t);
    drawTile(ctx, 'W', 210, 170, t); drawTile(ctx, 'W', 240, 170, t);
    for (let x = 120; x < 210; x += 30) drawTile(ctx, '#', x, 110, t);
    ctx.save(); ctx.scale(2, 2);
    drawHero(ctx, 30 + Math.sin(t * 2) * 6, 56, 'fire', t, 1, t > 0);
    drawHero(ctx, 120 - Math.sin(t * 2) * 6, 56, 'water', t, -1, t > 0);
    ctx.restore();
    ctx.fillStyle = '#ff2bd6';
    ctx.beginPath(); ctx.moveTo(160, 70); ctx.lineTo(170, 82); ctx.lineTo(160, 94); ctx.lineTo(150, 82); ctx.fill();
    RG.text(ctx, 'ATEŞ & SU', 160, 30, { size: 26, color: '#ffd23f', glow: '#ff6a1f' });
    ctx.restore();
  }

  /* ---------- Oyun ---------- */
  function create(host) {
    const lvIndex = host.mode | 0;
    const L = LEVELS[lvIndex];
    const parts = new RG.Particles();
    let grid, heroes, levers, leverOn, gates, buttons, platforms, gems, doors, state, stateT, time, collected, groupOn, flash;

    function reset() {
      grid = buildGrid(L);
      const mk = (kind) => {
        const [c, r] = L.spawn[kind];
        return { kind, x: c * T + 5, y: (r + 1) * T - 28, w: 20, h: 28, vx: 0, vy: 0, ground: false, on: null, coyote: 0, buffer: 0, face: 1, alive: true, inDoor: false };
      };
      heroes = [mk('fire'), mk('water')];
      levers = (L.levers || []).map((lv) => ({ x: lv.c * T + 5, y: (lv.r + 1) * T - 14, w: 20, h: 14, g: lv.g, cool: 0 }));
      leverOn = {};
      gates = (L.gates || []).map((gt) => ({ x: gt.c * T + 7, y: gt.r * T, w: 16, full: gt.h * T, open: 0, g: gt.g }));
      buttons = (L.buttons || []).map((b) => ({ x: b.c * T + 3, y: (b.r + 1) * T - 6, w: 24, h: 6, g: b.g, down: false }));
      platforms = (L.platforms || []).map((p) => ({
        ax: p.x * T, ay: p.y * T, bx: p.x2 * T, by: p.y2 * T, x: p.x * T, y: p.y * T, w: p.w * T, h: 14,
        g: p.g, auto: p.auto, speed: p.speed || 80, dir: 1, wait: 0, dx: 0, dy: 0,
      }));
      gems = L.gems.map(([k, c, r]) => ({ k, x: c * T + 15, y: r * T + 15, taken: false }));
      doors = {
        fire: { x: L.doors.fire[0] * T, y: (L.doors.fire[1] - 1) * T, w: T, h: 2 * T, open: 0 },
        water: { x: L.doors.water[0] * T, y: (L.doors.water[1] - 1) * T, w: T, h: 2 * T, open: 0 },
      };
      state = 'play'; stateT = 0; time = 0; collected = 0; groupOn = {}; flash = 0;
      parts.list.length = 0;
    }
    reset();

    const isSolidTile = (c, r) => {
      if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return true;
      const ch = grid[r][c];
      return ch === '#' || ch === 'L' || ch === 'W' || ch === 'G';
    };
    function dynSolids() {
      const out = [];
      for (const g of gates) { const hh = g.full * (1 - g.open); if (hh > 1) out.push({ x: g.x, y: g.y, w: g.w, h: hh }); }
      for (const p of platforms) out.push({ x: p.x, y: p.y, w: p.w, h: p.h, plat: p });
      return out;
    }
    function overlapsSolid(o, solids) {
      const c1 = Math.floor(o.x / T), c2 = Math.floor((o.x + o.w - 0.01) / T);
      const r1 = Math.floor(o.y / T), r2 = Math.floor((o.y + o.h - 0.01) / T);
      const hits = [];
      for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) if (isSolidTile(c, r)) hits.push({ x: c * T, y: r * T, w: T, h: T });
      for (const s of solids) if (RG.rectsOverlap(o, s)) hits.push(s);
      return hits;
    }
    function move(o, dx, dy, solids) {
      if (dx) {
        o.x += dx;
        for (const s of overlapsSolid(o, solids)) {
          if (dx > 0) o.x = Math.min(o.x, s.x - o.w); else o.x = Math.max(o.x, s.x + s.w);
          o.vx = 0;
        }
      }
      if (dy) {
        o.y += dy;
        for (const s of overlapsSolid(o, solids)) {
          if (dy > 0) { o.y = Math.min(o.y, s.y - o.h); o.vy = 0; o.ground = true; o.on = s.plat || null; }
          else { o.y = Math.max(o.y, s.y + s.h); o.vy = 0; }
        }
      }
    }

    function kill(hero) {
      if (!hero.alive || state !== 'play') return;
      hero.alive = false;
      const cx = hero.x + hero.w / 2, cy = hero.y + hero.h / 2;
      parts.burst(cx, cy, { n: 40, color: hero.kind === 'fire' ? ['#ff5a1f', '#ffd23f', '#fff'] : ['#2aa8ff', '#9fe6ff', '#fff'], speed: 260, life: 1, gravity: 500, size: 6 });
      parts.burst(cx, cy, { n: 20, color: ['#555', '#888'], speed: 120, life: 1.4, gravity: -60, size: 8 });
      host.sfx('die');
      state = 'dead'; stateT = 0; flash = 0.3;
    }

    function update(dt) {
      parts.update(dt);
      if (flash > 0) flash -= dt;
      stateT += dt;
      if (state === 'dead') { if (stateT > 1.6) reset(); return; }
      if (state === 'win') {
        doors.fire.open = Math.min(1, doors.fire.open + dt * 1.5);
        doors.water.open = doors.fire.open;
        if (stateT > 1.2 && (host.hit('Space') || host.hit('Enter') || host.hit('KeyW') || host.hit('ArrowUp'))) {
          if (lvIndex < LEVELS.length - 1) host.setMode(lvIndex + 1); else host.setMode(0);
        }
        return;
      }
      time += dt;

      // düğmeler
      groupOn = {};
      for (const lv of levers) {
        lv.cool -= dt;
        for (const h of heroes) {
          if (!h.alive || lv.cool > 0 || !RG.rectsOverlap(h, { x: lv.x - 4, y: lv.y - 10, w: lv.w + 8, h: lv.h + 10 })) continue;
          const on = !!leverOn[lv.g];
          if ((!on && h.vx > 60) || (on && h.vx < -60)) { leverOn[lv.g] = !on; host.sfx('door'); for (const o of levers) if (o.g === lv.g) o.cool = 0.5; }
        }
      }
      for (const g in leverOn) if (leverOn[g]) groupOn[g] = true;
      for (const b of buttons) {
        const was = b.down;
        b.down = heroes.some((h) => h.alive && RG.rectsOverlap(h, { x: b.x, y: b.y - 4, w: b.w, h: b.h + 4 }));
        if (b.down && !was) host.sfx('click');
        if (b.down) groupOn[b.g] = true;
      }
      // kapılar (sürgülü bariyer)
      for (const g of gates) {
        const target = groupOn[g.g] ? 1 : 0;
        const prev = g.open;
        g.open += RG.clamp(target - g.open, -dt * 2.5, dt * 2.5);
        if (g.open < prev) { // kapanırken kimseyi ezme
          const rect = { x: g.x, y: g.y, w: g.w, h: g.full * (1 - g.open) };
          if (heroes.some((h) => h.alive && RG.rectsOverlap(h, rect))) g.open = prev;
        }
      }
      // platformlar
      for (const p of platforms) {
        let tx, ty;
        if (p.auto) {
          if (p.wait > 0) { p.wait -= dt; tx = p.x; ty = p.y; }
          else { tx = p.dir > 0 ? p.bx : p.ax; ty = p.dir > 0 ? p.by : p.ay; }
        } else { tx = groupOn[p.g] ? p.bx : p.ax; ty = groupOn[p.g] ? p.by : p.ay; }
        const ddx = tx - p.x, ddy = ty - p.y, d = Math.hypot(ddx, ddy);
        const step = Math.min(d, p.speed * dt);
        let mx = d > 0 ? (ddx / d) * step : 0, my = d > 0 ? (ddy / d) * step : 0;
        if (p.auto && d <= p.speed * dt && p.wait <= 0) { p.dir *= -1; p.wait = 0.7; }
        // altındaki kahramanı ezmesin
        const nr = { x: p.x + mx, y: p.y + my, w: p.w, h: p.h };
        for (const h of heroes) {
          if (!h.alive || h.on === p) continue;
          if (RG.rectsOverlap(h, nr)) { mx = 0; my = 0; if (p.auto) { p.dir *= -1; } }
        }
        p.x += mx; p.y += my; p.dx = mx; p.dy = my;
      }

      const solids = dynSolids();
      const ctrl = { fire: ['KeyA', 'KeyD', 'KeyW'], water: ['ArrowLeft', 'ArrowRight', 'ArrowUp'] };
      for (const h of heroes) {
        if (!h.alive) continue;
        // platform taşıması
        if (h.on && h.ground) move(h, h.on.dx, h.on.dy, solids.filter((s) => s.plat !== h.on));
        const [kl, kr, kj] = ctrl[h.kind];
        const dir = (host.down(kr) ? 1 : 0) - (host.down(kl) ? 1 : 0);
        if (dir) h.face = dir;
        const acc = h.ground ? 1800 : 1100;
        h.vx += RG.clamp(dir * 175 - h.vx, -acc * dt, acc * dt);
        if (host.hit(kj)) h.buffer = 0.12;
        h.coyote = h.ground ? 0.09 : h.coyote - dt;
        h.buffer -= dt;
        if (h.buffer > 0 && h.coyote > 0) { h.vy = -505; h.buffer = 0; h.coyote = 0; host.sfx('jump'); }
        if (!host.down(kj) && h.vy < -200) h.vy += 1800 * dt; // kısa zıplama
        h.vy = Math.min(h.vy + 1500 * dt, 720);
        h.ground = false; h.on = null;
        move(h, h.vx * dt, 0, solids);
        move(h, 0, h.vy * dt, solids);

        // sıvılar
        const feet = { x: h.x + 3, y: h.y + h.h, w: h.w - 6, h: 3 };
        const c1 = Math.floor(feet.x / T), c2 = Math.floor((feet.x + feet.w) / T), r = Math.floor(feet.y / T);
        for (let c = c1; c <= c2; c++) {
          const ch = grid[r] && grid[r][c];
          if (ch === 'G' || (ch === 'W' && h.kind === 'fire') || (ch === 'L' && h.kind === 'water')) kill(h);
        }
        if (!h.alive) continue;
        // elmaslar
        for (const g of gems) {
          if (g.taken) continue;
          if ((g.k === 'r') !== (h.kind === 'fire')) continue;
          if (Math.abs(h.x + h.w / 2 - g.x) < 18 && Math.abs(h.y + h.h / 2 - g.y) < 22) {
            g.taken = true; collected++; host.sfx('coin');
            parts.burst(g.x, g.y, { n: 14, color: g.k === 'r' ? ['#ff5a1f', '#fff'] : ['#2aa8ff', '#fff'], speed: 120, life: 0.5 });
          }
        }
        // kapı
        const d = doors[h.kind];
        h.inDoor = h.ground && h.x + h.w / 2 > d.x + 4 && h.x + h.w / 2 < d.x + d.w - 4 && Math.abs(h.y + h.h - (d.y + d.h)) < 3;
        // ekrandan düşme
        if (h.y > 600) kill(h);
      }
      for (const k of ['fire', 'water']) { const d = doors[k]; d.open += RG.clamp((heroes.find((h) => h.kind === k).inDoor ? 0.35 : 0) - d.open, -dt * 2, dt * 2); }

      if (state === 'play' && heroes.every((h) => h.inDoor)) {
        state = 'win'; stateT = 0; host.sfx('win');
        const sv = host.load();
        const best = sv.best || {};
        const prev = best[lvIndex];
        best[lvIndex] = {
          time: prev ? Math.min(prev.time, time) : time,
          gems: prev ? Math.max(prev.gems, collected) : collected,
        };
        host.save({ unlocked: Math.max(sv.unlocked || 1, lvIndex + 2), best });
      }
    }

    function draw(ctx) {
      const t = performance.now() / 1000;
      // arka plan tuğlaları
      ctx.fillStyle = '#120e06'; ctx.fillRect(0, 0, 960, 540);
      ctx.fillStyle = '#1b150a';
      for (let y = 0; y < 540; y += 20) for (let x = (y / 20) % 2 ? -20 : 0; x < 960; x += 40) ctx.fillRect(x + 1, y + 1, 38, 18);

      // kapılar
      for (const k of ['fire', 'water']) {
        const d = doors[k], fire = k === 'fire';
        ctx.fillStyle = '#2a2414'; ctx.fillRect(d.x - 3, d.y - 3, d.w + 6, d.h + 3);
        ctx.fillStyle = '#000'; ctx.fillRect(d.x, d.y, d.w, d.h);
        const oh = d.h * (1 - d.open);
        ctx.fillStyle = fire ? '#7a1c00' : '#0c3a73';
        ctx.fillRect(d.x, d.y, d.w, oh);
        ctx.fillStyle = fire ? '#ff5a1f' : '#2aa8ff';
        ctx.save(); ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 10;
        ctx.font = 'bold 18px ' + RG.FONT; ctx.textAlign = 'center';
        ctx.fillText(fire ? '♨' : '◆', d.x + d.w / 2, d.y + 26);
        ctx.restore();
      }
      // karolar
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        const ch = grid[r][c];
        if (ch !== '.') drawTile(ctx, ch, c * T, r * T, t);
      }
      // düğmeler
      for (const b of buttons) {
        ctx.fillStyle = '#222'; ctx.fillRect(b.x - 2, b.y + 3, b.w + 4, 3);
        ctx.fillStyle = GROUP_COLORS[b.g];
        ctx.fillRect(b.x, b.down ? b.y + 3 : b.y, b.w, b.down ? 3 : 6);
      }
      // kaldıraçlar
      for (const lv of levers) {
        const on = !!leverOn[lv.g];
        ctx.fillStyle = '#2a2414'; ctx.fillRect(lv.x - 2, lv.y + 8, lv.w + 4, 6);
        ctx.save(); ctx.translate(lv.x + lv.w / 2, lv.y + 10); ctx.rotate(on ? 0.6 : -0.6);
        ctx.fillStyle = '#ccc'; ctx.fillRect(-2, -20, 4, 20);
        ctx.fillStyle = GROUP_COLORS[lv.g]; ctx.beginPath(); ctx.arc(0, -20, 5, 0, 7); ctx.fill();
        ctx.restore();
      }
      // kapılar (bariyer)
      for (const g of gates) {
        const hh = g.full * (1 - g.open);
        ctx.fillStyle = GROUP_COLORS[g.g];
        ctx.fillRect(g.x, g.y, g.w, hh);
        ctx.fillStyle = 'rgba(0,0,0,.35)';
        for (let y = g.y + 6; y < g.y + hh; y += 12) ctx.fillRect(g.x, y, g.w, 4);
      }
      // platformlar
      for (const p of platforms) {
        ctx.fillStyle = p.auto ? '#8d8d8d' : GROUP_COLORS[p.g];
        ctx.fillRect(p.x, p.y, p.w, p.h);
        ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(p.x, p.y + p.h - 4, p.w, 4);
        ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(p.x, p.y, p.w, 2);
      }
      // elmaslar
      for (const g of gems) {
        if (g.taken) continue;
        const bob = Math.sin(t * 3 + g.x) * 3;
        ctx.save(); ctx.translate(g.x, g.y + bob);
        ctx.fillStyle = g.k === 'r' ? '#ff3d3d' : '#3dc8ff';
        ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(8, -2); ctx.lineTo(0, 9); ctx.lineTo(-8, -2); ctx.closePath(); ctx.fill();
        ctx.shadowBlur = 0; ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(-3, -5, 3, 3);
        ctx.restore();
      }
      // kahramanlar
      for (const h of heroes) {
        if (!h.alive) continue;
        const alpha = state === 'win' ? Math.max(0, 1 - stateT) : 1;
        drawHero(ctx, h.x, h.y, h.kind, t, h.face, Math.abs(h.vx) > 20 && h.ground, alpha);
      }
      parts.draw(ctx);

      // HUD
      ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(330, 4, 300, 24);
      const total = gems.length;
      RG.text(ctx, 'Bölüm ' + (lvIndex + 1) + ': ' + L.name, 480, 16, { size: 13, color: '#ffd23f', shadow: false });
      RG.text(ctx, '◆ ' + collected + '/' + total, 60, 16, { size: 14, color: '#fff' });
      RG.text(ctx, fmt(time), 900, 16, { size: 14, color: '#fff' });

      if (flash > 0) { ctx.fillStyle = 'rgba(255,255,255,' + flash + ')'; ctx.fillRect(0, 0, 960, 540); }
      if (state === 'dead' && stateT > 0.4) {
        RG.text(ctx, 'YANDINIZ!', 480, 250, { size: 48, color: '#ff3d3d', glow: '#ff0000' });
        RG.text(ctx, 'Bölüm yeniden başlıyor...', 480, 300, { size: 16, color: '#ccc' });
      }
      if (state === 'win' && stateT > 0.6) {
        ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(0, 170, 960, 200);
        const last = lvIndex === LEVELS.length - 1;
        RG.text(ctx, last ? 'TAPINAK FETHEDİLDİ!' : 'BÖLÜM TAMAM!', 480, 225, { size: 40, color: '#ffd23f', glow: '#ff6a1f' });
        RG.text(ctx, 'Süre: ' + fmt(time) + '    Elmas: ' + collected + '/' + total, 480, 280, { size: 18, color: '#fff' });
        RG.text(ctx, last ? 'Space / Enter: Baştan oyna' : 'Space / Enter: Sonraki bölüm', 480, 330, { size: 15, color: '#9fe6ff' });
      }
    }
    return { update, draw };
  }

  function fmt(s) { const m = Math.floor(s / 60), ss = Math.floor(s % 60); return m + ':' + (ss < 10 ? '0' : '') + ss; }

  Portal.register('ates-ve-su', {
    controls: [['WASD', 'Ateş'], ['← ↑ →', 'Su'], ['Kaldıraç', 'Üzerinden yürüyerek çevir']],
    // Dokunmatik: iki kişi tek ekranda (sol köşe Ateş, sağ köşe Su)
    touch: () => ({
      leftTitle: '🔥 ATEŞ', rightTitle: 'SU 💧',
      left: [[{ k: 'KeyW', l: '▲', c: '#ff6a1f' }], [{ k: 'KeyA', l: '◀', c: '#ff6a1f' }, { k: 'KeyD', l: '▶', c: '#ff6a1f' }]],
      right: [[{ k: 'ArrowUp', l: '▲', c: '#3ab8ff' }], [{ k: 'ArrowLeft', l: '◀', c: '#3ab8ff' }, { k: 'ArrowRight', l: '▶', c: '#3ab8ff' }]],
    }),
    modes(save) {
      const un = save.unlocked || 1, best = save.best || {};
      return LEVELS.map((l, i) => ({
        id: i, label: (i + 1) + '. ' + l.name, locked: i >= un,
        sub: best[i] ? 'En iyi: ' + fmt(best[i].time) + ' • ◆ ' + best[i].gems : i >= un ? 'Kilitli' : 'Oynanmadı',
      }));
    },
    stat(save) { return save.unlocked ? 'Bölüm: ' + Math.min(save.unlocked - 1, LEVELS.length) + '/' + LEVELS.length + ' tamam' : ''; },
    cover, create,
  });
})();
