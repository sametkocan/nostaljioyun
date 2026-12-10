/* ==========================================================
   BALON AVCISI  (1P / 2P aynı klavye)
   1. Oyuncu: A / D hareket, W zıpkın
   2. Oyuncu: ← / → hareket, ↑ zıpkın
   (1P modunda oklar + Space de çalışır)
   - Zıpkınla vurulan balon ikiye bölünür; en küçükler patlar.
   - Balona değersen can gider ve bölüm baştan başlar.
   - Güçlendirmeler: Çift Zıpkın, Yapışkan Zıpkın, Kalkan, Saat, Dinamit, +1 Can
   - 30 bölüm, 6 dünya. Her 5 bölümde bir kayıt noktası.
   ========================================================== */
(function () {
  'use strict';
  const W = 960, H = 540, FLOOR = 478, TOP = 14, LEFT = 14, RIGHT = 946, G = 520;
  const RAD = [11, 19, 30, 44];
  const BOUNCE = [110, 175, 250, 330].map((h) => Math.sqrt(2 * G * h));
  const VX = 105;
  const PTS = [80, 60, 40, 20];
  const COLORS = ['#ff3b5a', '#2a9cff', '#39d86a', '#ffcf3a', '#ff5ae0', '#ff8a1f'];

  /* ---------------- Bölüm tasarımları ---------------- */
  // platform: [x, y, w, h, 's' sağlam | 'b' kırılır]
  const PLAT = [
    [],
    [[390, 270, 180, 16, 's']],
    [[120, 300, 170, 16, 's'], [670, 300, 170, 16, 's']],
    [[200, 250, 60, 20, 'b'], [300, 250, 60, 20, 'b'], [400, 250, 60, 20, 'b'], [500, 250, 60, 20, 'b'], [600, 250, 60, 20, 'b'], [700, 250, 60, 20, 'b']],
    [[160, 380, 120, 14, 's'], [680, 380, 120, 14, 's'], [420, 230, 120, 14, 's']],
    [[472, 120, 16, 230, 's']],
    [[100, 220, 200, 16, 'b'], [660, 220, 200, 16, 'b'], [380, 330, 200, 16, 's']],
    [[14, 200, 160, 16, 's'], [786, 200, 160, 16, 's'], [380, 200, 200, 16, 'b']],
    [[260, 160, 16, 190, 's'], [684, 160, 16, 190, 's']],
    [[230, 300, 500, 14, 'b']],
    [[150, 160, 80, 20, 'b'], [300, 260, 80, 20, 'b'], [450, 160, 80, 20, 'b'], [600, 260, 80, 20, 'b'], [750, 160, 80, 20, 'b']],
    [[200, 340, 140, 14, 's'], [620, 340, 140, 14, 's'], [410, 190, 140, 14, 's'], [14, 150, 90, 14, 's'], [856, 150, 90, 14, 's']],
  ];
  // [toplar (boyut listesi), platform şablonu, ek]
  const LEVELS = [
    [[2], 0], [[3], 0], [[2, 2], 0], [[3], 1], [[3, 1, 1], 2],
    [[3, 3], 0], [[2, 2, 2], 3], [[3, 2], 4], [[3, 3], 5], [[3, 3, 3], 0],
    [[3, 2, 2], 6], [[3, 3], 7], [[2, 2, 2, 2], 8], [[3, 3], 9], [[3, 3, 2], 10],
    [[3, 3, 3], 1], [[1, 1, 1, 1, 1, 1, 1, 1], 0], [[3, 3], 11], [[3, 3, 3], 3], [[3, 3, 3, 3], 0],
    [[3, 3, 2, 2], 2], [[3, 3, 3], 5], [[2, 2, 2, 2, 2, 2], 4], [[3, 3, 3], 8], [[3, 3, 3, 3], 6],
    [[3, 3, 3, 2], 7], [[3, 3, 3, 3], 9], [[3, 3, 3, 3], 10], [[3, 3, 3, 3, 2], 11], [[3, 3, 3, 3, 3, 3], 0],
  ];
  const WORLDS = [
    { name: 'NEON ŞEHİR', sky: ['#0a0620', '#2a0f4a'], hill: '#1a0f3a', acc: '#ff2bd6' },
    { name: 'ÇÖL PİRAMİTLERİ', sky: ['#3a1a40', '#ff9a50'], hill: '#7a4a2a', acc: '#ffcf3a' },
    { name: 'KARLI ZİRVELER', sky: ['#0a1a3a', '#5a8acc'], hill: '#c8d4e8', acc: '#00f0ff' },
    { name: 'GECE ORMANI', sky: ['#020a08', '#0f3a2a'], hill: '#0a2a1a', acc: '#39ff88' },
    { name: 'VOLKAN', sky: ['#1a0505', '#6a1a0a'], hill: '#2a0a0a', acc: '#ff6a1f' },
    { name: 'UZAY İSTASYONU', sky: ['#000008', '#0a0a2a'], hill: '#1a1a3a', acc: '#b26bff' },
  ];
  const PW_TYPES = {
    double: { name: 'ÇİFT ZIPKIN', col: '#00f0ff', icon: '⇈' },
    sticky: { name: 'YAPIŞKAN ZIPKIN', col: '#39ff88', icon: '⊥' },
    shield: { name: 'KALKAN', col: '#ffe94a', icon: '◈' },
    clock: { name: 'ZAMAN DURDU', col: '#b26bff', icon: '◷' },
    dyn: { name: 'DİNAMİT!', col: '#ff3b3b', icon: '✸' },
    life: { name: '+1 CAN', col: '#ff5a7a', icon: '♥' },
  };

  function seeded(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

  function renderBg(wi) {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'), Wd = WORLDS[wi], rnd = seeded(wi * 31 + 5);
    const gr = g.createLinearGradient(0, 0, 0, FLOOR);
    gr.addColorStop(0, Wd.sky[0]); gr.addColorStop(1, Wd.sky[1]);
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    if (wi === 0 || wi === 5 || wi === 2) for (let i = 0; i < 120; i++) { g.fillStyle = 'rgba(255,255,255,' + rnd() * 0.7 + ')'; g.fillRect(rnd() * W, rnd() * FLOOR * 0.7, 2, 2); }
    if (wi === 0) {
      for (let i = 0; i < 18; i++) {
        const x = i * 56 + rnd() * 20, h = 80 + rnd() * 200;
        g.fillStyle = '#140a30'; g.fillRect(x, FLOOR - h, 48, h);
        for (let y = FLOOR - h + 10; y < FLOOR - 10; y += 16) for (let k = 0; k < 3; k++) if (rnd() < 0.4) { g.fillStyle = rnd() < 0.5 ? '#ff2bd6' : '#00f0ff'; g.globalAlpha = 0.5; g.fillRect(x + 6 + k * 14, y, 7, 7); g.globalAlpha = 1; }
      }
    } else if (wi === 1) {
      g.fillStyle = '#ffe0a0'; g.beginPath(); g.arc(760, 120, 50, 0, 7); g.fill();
      for (const [x, s] of [[200, 200], [420, 280], [680, 160]]) { g.fillStyle = Wd.hill; g.beginPath(); g.moveTo(x - s, FLOOR); g.lineTo(x, FLOOR - s * 0.9); g.lineTo(x + s, FLOOR); g.fill(); g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.moveTo(x, FLOOR - s * 0.9); g.lineTo(x + s, FLOOR); g.lineTo(x + s * 0.3, FLOOR); g.fill(); }
    } else if (wi === 2) {
      for (let i = 0; i < 6; i++) { const x = i * 190 + 40, h = 160 + rnd() * 140; g.fillStyle = '#3a5a8a'; g.beginPath(); g.moveTo(x - 140, FLOOR); g.lineTo(x, FLOOR - h); g.lineTo(x + 140, FLOOR); g.fill(); g.fillStyle = '#eef'; g.beginPath(); g.moveTo(x - 40, FLOOR - h + 46); g.lineTo(x, FLOOR - h); g.lineTo(x + 40, FLOOR - h + 46); g.fill(); }
    } else if (wi === 3) {
      g.fillStyle = '#e8f0c0'; g.beginPath(); g.arc(200, 100, 36, 0, 7); g.fill();
      for (let i = 0; i < 30; i++) { const x = rnd() * W, h = 120 + rnd() * 220; g.fillStyle = i % 2 ? '#0a2a1a' : '#08201a'; g.beginPath(); g.moveTo(x - 40, FLOOR); g.lineTo(x, FLOOR - h); g.lineTo(x + 40, FLOOR); g.fill(); }
      for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(200,255,120,.7)'; g.fillRect(rnd() * W, 150 + rnd() * 300, 2, 2); }
    } else if (wi === 4) {
      g.fillStyle = '#2a0a0a'; g.beginPath(); g.moveTo(200, FLOOR); g.lineTo(420, 160); g.lineTo(540, 160); g.lineTo(760, FLOOR); g.fill();
      g.fillStyle = '#ff6a1f'; g.beginPath(); g.moveTo(430, 165); g.lineTo(530, 165); g.lineTo(500, 260); g.lineTo(470, 240); g.fill();
      for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(255,120,40,' + rnd() * 0.6 + ')'; g.fillRect(rnd() * W, rnd() * FLOOR, 2, 2); }
    } else {
      g.fillStyle = '#3a2a6a'; g.beginPath(); g.arc(780, 140, 70, 0, 7); g.fill();
      g.strokeStyle = 'rgba(178,107,255,.5)'; g.lineWidth = 4; g.beginPath(); g.ellipse(780, 140, 120, 20, -0.3, 0, 7); g.stroke();
      g.fillStyle = '#1a1a3a'; for (let x = 0; x < W; x += 120) { g.fillRect(x, FLOOR - 60, 100, 60); g.fillStyle = '#b26bff'; g.fillRect(x + 10, FLOOR - 50, 80, 3); g.fillStyle = '#1a1a3a'; }
    }
    // zemin + duvarlar
    g.fillStyle = '#1a1030'; g.fillRect(0, FLOOR, W, H - FLOOR);
    g.fillStyle = Wd.acc; g.globalAlpha = 0.7; g.fillRect(0, FLOOR, W, 3); g.globalAlpha = 1;
    for (let x = 0; x < W; x += 32) { g.fillStyle = (x / 32) % 2 ? '#22163e' : '#1c1236'; g.fillRect(x, FLOOR + 3, 32, 18); }
    g.fillStyle = '#2a1f4a'; g.fillRect(0, 0, LEFT, FLOOR); g.fillRect(RIGHT, 0, W - RIGHT, FLOOR); g.fillRect(0, 0, W, TOP);
    g.fillStyle = Wd.acc; g.globalAlpha = 0.5; g.fillRect(LEFT - 2, TOP, 2, FLOOR - TOP); g.fillRect(RIGHT, TOP, 2, FLOOR - TOP); g.fillRect(LEFT, TOP - 2, RIGHT - LEFT, 2); g.globalAlpha = 1;
    return c;
  }

  function drawBall(ctx, b) {
    const r = RAD[b.size];
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(b.x, FLOOR + 2, r * Math.max(0.3, 1 - (FLOOR - b.y) / 400), 4, 0, 0, 7); ctx.fill();
    const g = ctx.createRadialGradient(b.x - r * 0.35, b.y - r * 0.4, r * 0.1, b.x, b.y, r);
    g.addColorStop(0, '#fff'); g.addColorStop(0.25, b.col); g.addColorStop(1, shade(b.col));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(b.x, b.y, r, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.ellipse(b.x - r * 0.35, b.y - r * 0.45, r * 0.25, r * 0.14, -0.6, 0, 7); ctx.fill();
  }
  function shade(hex) {
    const n = parseInt(hex.slice(1), 16);
    const r = (n >> 16) * 0.45, g = ((n >> 8) & 255) * 0.45, b = (n & 255) * 0.45;
    return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')';
  }
  function drawHunter(ctx, p, t) {
    if (p.dead && Math.floor(t * 12) % 2) return;
    const x = p.x, y = FLOOR, f = p.face;
    const run = p.moving ? Math.sin(p.walk) * 5 : 0;
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(x, y + 2, 16, 4, 0, 0, 7); ctx.fill();
    // bacaklar
    ctx.fillStyle = '#2a2a48'; ctx.fillRect(x - 7 + run * 0.4, y - 14, 6, 14); ctx.fillRect(x + 1 - run * 0.4, y - 14, 6, 14);
    ctx.fillStyle = '#111'; ctx.fillRect(x - 8 + run * 0.4, y - 3, 8, 3); ctx.fillRect(x + 1 - run * 0.4, y - 3, 8, 3);
    // gövde
    ctx.fillStyle = p.col; ctx.fillRect(x - 9, y - 30, 18, 17);
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(x - 9, y - 18, 18, 3);
    // kol + zıpkın tabancası
    ctx.fillStyle = '#e8b888';
    if (p.shootT > 0) { ctx.fillRect(x - 2, y - 46, 5, 18); ctx.fillStyle = '#555'; ctx.fillRect(x - 3, y - 52, 7, 8); }
    else { ctx.fillRect(x + f * 8, y - 28, 4 * f, 10); ctx.fillStyle = '#555'; ctx.fillRect(x + f * 9, y - 22, 9 * f, 5); }
    // kafa
    ctx.fillStyle = '#e8b888'; ctx.beginPath(); ctx.arc(x, y - 37, 7.5, 0, 7); ctx.fill();
    ctx.fillStyle = '#111'; ctx.fillRect(x + f * 3, y - 39, 2, 3);
    // şapka
    ctx.fillStyle = p.hat; ctx.fillRect(x - 9, y - 46, 18, 5); ctx.fillRect(x - 6, y - 51, 12, 6); ctx.fillRect(x + f * 4, y - 43, f * 8, 3);
    // kalkan
    if (p.shield) {
      ctx.strokeStyle = 'rgba(255,233,74,' + (0.5 + 0.3 * Math.sin(t * 8)) + ')'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(x, y - 24, 22, 30, 0, 0, 7); ctx.stroke();
    }
    if (p.inv > 0 && !p.dead) { ctx.globalAlpha = 0.3; ctx.fillStyle = '#fff'; ctx.fillRect(x - 10, y - 52, 20, 52); ctx.globalAlpha = 1; }
  }

  function cover(ctx, w, h, t) {
    ctx.save(); ctx.scale(w / 320, h / 200);
    if (!cover.bg) cover.bg = renderBg(0);
    ctx.drawImage(cover.bg, 0, 0, 320, 180);
    ctx.save(); ctx.scale(1 / 3, 180 / 540 * 1);
    const k = (t * 0.5) % 1;
    drawBall(ctx, { x: 300 + k * 300, y: FLOOR - RAD[3] - Math.abs(Math.sin(t * 2)) * 260, size: 3, col: COLORS[0] });
    drawBall(ctx, { x: 640 - k * 100, y: FLOOR - RAD[2] - Math.abs(Math.sin(t * 2.6 + 1)) * 180, size: 2, col: COLORS[1] });
    drawBall(ctx, { x: 200, y: FLOOR - RAD[1] - Math.abs(Math.sin(t * 3.2 + 2)) * 120, size: 1, col: COLORS[3] });
    const hx = 470;
    ctx.strokeStyle = '#ddd'; ctx.lineWidth = 2; ctx.beginPath();
    for (let y = FLOOR - 50; y > 120; y -= 8) ctx.lineTo(hx + ((y / 8) % 2 ? 3 : -3), y);
    ctx.stroke();
    drawHunter(ctx, { x: hx, face: 1, col: '#00c8ff', hat: '#ffe94a', shootT: 1, walk: 0 }, t);
    ctx.restore();
    RG.text(ctx, 'BALON AVCISI', 160, 178, { size: 24, color: '#ff5ae0', glow: '#ff5ae0' });
    ctx.restore();
  }

  /* ---------------- Oyun ---------------- */
  function create(host) {
    const two = /^2p/.test(host.mode);
    const startLv = Math.max(1, parseInt(String(host.mode).split('-')[1], 10) || 1);
    const saveKey = two ? '2p' : '1p';
    const parts = new RG.Particles();
    const P = [
      { id: 0, name: '1P', col: '#00c8ff', hat: '#ffe94a', keys: { l: ['KeyA'], r: ['KeyD'], f: ['KeyW'] } },
      { id: 1, name: '2P', col: '#ff2bd6', hat: '#39ff88', keys: { l: ['ArrowLeft'], r: ['ArrowRight'], f: ['ArrowUp'] } },
    ];
    if (!two) { const k = P[0].keys; k.l.push('ArrowLeft'); k.r.push('ArrowRight'); k.f.push('ArrowUp', 'Space'); }
    const players = two ? P : [P[0]];
    for (const p of players) Object.assign(p, { lives: 3, score: 0, x: 0, face: 1, moving: false, walk: 0, shootT: 0, inv: 0, dead: false, out: false, shield: false, double: false, sticky: false, hits: 0 });

    let lv = startLv, balls = [], plats = [], hooks = [], pows = [], floats = [];
    let state = 'intro', stateT = 0, time = 0, timeLeft = 0, freeze = 0, bg = null, worldIdx = -1, firstTry = true, chain = 0, chainT = 0, banner = null, shake = 0;

    const anyKey = (list) => list.some((c) => host.down(c));
    const anyHit = (list) => list.some((c) => host.hit(c));

    function setupLevel() {
      const def = LEVELS[lv - 1];
      const wi = Math.floor((lv - 1) / 5);
      if (wi !== worldIdx) { worldIdx = wi; bg = renderBg(wi % WORLDS.length); }
      plats = PLAT[def[1]].map(([x, y, w, h, t]) => ({ x, y, w, h, t, hp: 1 }));
      balls = [];
      const n = def[0].length;
      def[0].forEach((size, i) => {
        const x = LEFT + (RIGHT - LEFT) * (i + 1) / (n + 1);
        balls.push({ size, x, y: 110 + (i % 2) * 30 + (3 - size) * 20, vx: (i % 2 ? -1 : 1) * VX, vy: 0, col: COLORS[(lv + i) % COLORS.length], spawn: 1 });
      });
      // platformların içinde doğan topları yukarı al
      for (const b of balls) for (const pl of plats) if (b.x + RAD[b.size] > pl.x && b.x - RAD[b.size] < pl.x + pl.w && b.y + RAD[b.size] > pl.y && b.y - RAD[b.size] < pl.y + pl.h) b.y = Math.max(TOP + RAD[b.size] + 2, pl.y - RAD[b.size] - 4);
      let weight = 0; for (const s of def[0]) weight += Math.pow(2, s + 1) - 1;
      timeLeft = Math.round(25 + weight * 3.2);
      hooks = []; pows = []; freeze = 0;
      const alive = players.filter((p) => !p.out);
      alive.forEach((p, i) => { p.x = alive.length === 1 ? 480 : 380 + i * 200; p.dead = false; p.inv = 1.2; p.double = false; p.sticky = false; p.shield = false; p.shootT = 0; });
      state = 'intro'; stateT = 0;
      banner = { big: 'BÖLÜM ' + lv, small: WORLDS[worldIdx % WORLDS.length].name + (lv % 5 === 0 ? ' • DÜNYA SONU' : '') };
    }

    function popBall(b, p) {
      b.dead = true;
      const r = RAD[b.size];
      parts.burst(b.x, b.y, { n: 12 + b.size * 6, color: [b.col, '#fff'], speed: 120 + b.size * 50, life: 0.5, square: false, size: 6 });
      host.sfx(b.size === 0 ? 'coin' : 'bounce');
      host.sfx('hit');
      chain = chainT > 0 ? chain + 1 : 1; chainT = 1.2;
      const pts = PTS[b.size] * Math.min(5, chain);
      if (p) p.score += pts;
      floats.push({ x: b.x, y: b.y - r, txt: '+' + pts + (chain > 1 ? ' x' + Math.min(5, chain) : ''), col: chain > 1 ? '#ffe94a' : '#fff', life: 0.8 });
      if (b.size > 0) {
        const s = b.size - 1;
        const vy = -Math.min(BOUNCE[s] * 0.75, 300);
        balls.push({ size: s, x: b.x - 4, y: b.y, vx: -VX, vy, col: b.col, spawn: 0 });
        balls.push({ size: s, x: b.x + 4, y: b.y, vx: VX, vy, col: b.col, spawn: 0 });
      }
      if (Math.random() < 0.13) {
        const opts = ['double', 'double', 'sticky', 'sticky', 'shield', 'shield', 'clock', 'clock', 'dyn', 'life'];
        pows.push({ type: RG.pick(opts), x: b.x, y: b.y, vy: -120, t: 7 });
      }
    }

    function fire(p) {
      const mine = hooks.filter((h) => h.owner === p);
      if (mine.length >= (p.double ? 2 : 1)) return;
      hooks.push({ owner: p, x: p.x, tip: FLOOR - 50, stuck: 0, sticky: p.sticky });
      p.shootT = 0.18; host.sfx('shoot');
    }

    function circleRect(b, r, pl) {
      const cx = RG.clamp(b.x, pl.x, pl.x + pl.w), cy = RG.clamp(b.y, pl.y, pl.y + pl.h);
      const dx = b.x - cx, dy = b.y - cy;
      return dx * dx + dy * dy < r * r ? { dx, dy } : null;
    }

    function hurt(p) {
      if (p.inv > 0 || p.dead) return;
      if (p.shield) { p.shield = false; p.inv = 1.5; host.sfx('door'); floats.push({ x: p.x, y: FLOOR - 70, txt: 'KALKAN!', col: '#ffe94a', life: 1 }); return; }
      p.dead = true; p.lives--; host.sfx('die'); shake = 10;
      parts.burst(p.x, FLOOR - 25, { n: 30, color: [p.col, '#fff', p.hat], speed: 220, life: 0.8, gravity: 500 });
      state = 'dying'; stateT = 0; firstTry = false;
    }

    function update(dt) {
      time += dt; stateT += dt;
      parts.update(dt); shake = Math.max(0, shake - dt * 30);
      for (let i = floats.length - 1; i >= 0; i--) { const f = floats[i]; f.life -= dt; f.y -= 30 * dt; if (f.life <= 0) floats.splice(i, 1); }
      if (state === 'over' || state === 'done') {
        if (stateT > 1.2 && (host.hit('Space') || host.hit('Enter') || host.hit('KeyW') || host.hit('ArrowUp'))) host.setMode(state === 'done' ? (two ? '2p' : '1p') : host.mode);
        return;
      }
      if (state === 'intro') { if (stateT > 1.6) { state = 'play'; stateT = 0; } }
      if (state === 'dying') {
        if (stateT > 1.6) {
          for (const p of players) if (p.lives <= 0) p.out = true;
          if (players.every((p) => p.out)) return gameOver();
          setupLevel();
        }
        return;
      }
      if (state === 'clear') {
        if (stateT > 2.6) {
          if (lv >= LEVELS.length) { state = 'done'; stateT = 0; host.sfx('win'); saveProgress(true); return; }
          lv++; saveProgress(false); setupLevel();
        }
        return;
      }
      // oyuncular
      for (const p of players) {
        if (p.out) continue;
        p.inv -= dt; p.shootT -= dt;
        if (state !== 'play') continue;
        let mx = 0;
        if (anyKey(p.keys.l)) mx--; if (anyKey(p.keys.r)) mx++;
        p.moving = !!mx;
        if (mx) { p.face = mx; p.walk += dt * 14; }
        p.x = RG.clamp(p.x + mx * 210 * dt, LEFT + 12, RIGHT - 12);
        if (anyHit(p.keys.f)) fire(p);
      }
      if (state !== 'play') return;
      timeLeft -= dt;
      if (timeLeft <= 0) { timeLeft = 0; floats.push({ x: 480, y: 240, txt: 'SÜRE DOLDU!', col: '#ff3b3b', life: 1.5 }); for (const p of players) if (!p.out) { p.shield = false; p.inv = 0; hurt(p); } return; }
      chainT -= dt;
      // zıpkınlar
      for (const h of hooks) {
        if (h.stuck > 0) { h.stuck -= dt; if (h.stuck <= 0) h.dead = true; }
        else {
          h.tip -= 640 * dt;
          let stop = TOP;
          for (const pl of plats) if (h.x > pl.x && h.x < pl.x + pl.w && pl.y + pl.h <= FLOOR && h.tip <= pl.y + pl.h && h.tip + 640 * dt >= pl.y) {
            stop = Math.max(stop, pl.y + pl.h);
            if (pl.t === 'b') { pl.dead = true; h.dead = true; parts.burst(pl.x + pl.w / 2, pl.y + pl.h / 2, { n: 14, color: ['#a08060', '#ffcf3a', '#fff'], speed: 160, life: 0.6, gravity: 500 }); host.sfx('kick'); h.owner.score += 30; }
          }
          if (h.tip <= stop && !h.dead) { h.tip = stop; if (h.sticky) h.stuck = 3; else h.dead = true; }
        }
        if (h.dead) continue;
        for (const b of balls) {
          if (b.dead) continue;
          const r = RAD[b.size];
          if (Math.abs(b.x - h.x) < r && b.y + r > h.tip && b.y - r < FLOOR) { popBall(b, h.owner); h.dead = true; break; }
        }
      }
      plats = plats.filter((p) => !p.dead);
      hooks = hooks.filter((h) => !h.dead);
      // toplar
      if (freeze > 0) freeze -= dt;
      for (const b of balls) {
        if (b.dead) continue;
        const r = RAD[b.size];
        if (b.spawn > 0) { b.spawn -= dt; continue; }
        if (freeze <= 0) {
          b.vy += G * dt; b.x += b.vx * dt; b.y += b.vy * dt;
          if (b.y + r >= FLOOR) { b.y = FLOOR - r; b.vy = -BOUNCE[b.size]; }
          if (b.y - r <= TOP) { b.y = TOP + r; b.vy = Math.abs(b.vy); }
          if (b.x - r <= LEFT) { b.x = LEFT + r; b.vx = Math.abs(b.vx); }
          if (b.x + r >= RIGHT) { b.x = RIGHT - r; b.vx = -Math.abs(b.vx); }
          for (const pl of plats) {
            const c = circleRect(b, r, pl);
            if (!c) continue;
            if (Math.abs(c.dy) >= Math.abs(c.dx)) {
              if (c.dy < 0 || (c.dy === 0 && b.vy > 0)) { b.y = pl.y - r; b.vy = -BOUNCE[b.size]; }
              else { b.y = pl.y + pl.h + r; b.vy = Math.abs(b.vy); }
            } else {
              if (c.dx < 0) { b.x = pl.x - r; b.vx = -Math.abs(b.vx); } else { b.x = pl.x + pl.w + r; b.vx = Math.abs(b.vx); }
            }
          }
        }
        // oyuncuya çarpma (affedici kutu)
        for (const p of players) {
          if (p.out || p.dead || p.inv > 0) continue;
          const box = { x: p.x - 8, y: FLOOR - 40, w: 16, h: 40 };
          if (circleRect(b, r * 0.92, box)) hurt(p);
        }
      }
      balls = balls.filter((b) => !b.dead);
      // güçlendirmeler
      for (const w of pows) {
        if (w.y < FLOOR - 12) { w.vy += 400 * dt; w.y = Math.min(FLOOR - 12, w.y + w.vy * dt); for (const pl of plats) if (w.x > pl.x && w.x < pl.x + pl.w && w.y + 12 > pl.y && w.y < pl.y + 4 && w.vy > 0) { w.y = pl.y - 12; w.vy = 0; } }
        else w.t -= dt;
        for (const p of players) {
          if (p.out || p.dead || w.taken) continue;
          if (Math.abs(p.x - w.x) < 22 && w.y > FLOOR - 70) {
            w.taken = true; host.sfx('powerup');
            const T = PW_TYPES[w.type];
            floats.push({ x: w.x, y: w.y - 24, txt: T.name, col: T.col, life: 1.2 });
            if (w.type === 'double') p.double = true;
            else if (w.type === 'sticky') p.sticky = true;
            else if (w.type === 'shield') p.shield = true;
            else if (w.type === 'clock') freeze = 5;
            else if (w.type === 'life') p.lives++;
            else if (w.type === 'dyn') {
              shake = 8; host.sfx('explosion');
              const big = balls.filter((b) => b.size > 0);
              let guard = 0;
              while (balls.some((b) => b.size > 0) && guard++ < 6) for (const b of balls.filter((b) => b.size > 0 && !b.dead)) popBall(b, p);
              balls = balls.filter((b) => !b.dead);
              void big;
            }
          }
        }
      }
      pows = pows.filter((w) => !w.taken && w.t > 0);
      if (!balls.length && state === 'play') {
        state = 'clear'; stateT = 0; host.sfx('win');
        const bonus = Math.floor(timeLeft) * 10 + (firstTry ? 500 : 0);
        const alive = players.filter((p) => !p.out);
        for (const p of alive) p.score += Math.round(bonus / alive.length);
        banner = { big: 'BÖLÜM TEMİZ!', small: 'Süre bonusu ' + Math.floor(timeLeft) * 10 + (firstTry ? '  •  İLK DENEMEDE +500' : '') };
        firstTry = true;
      }
    }
    function totalScore() { return players.reduce((a, p) => a + p.score, 0); }
    function saveProgress(final) {
      const s = host.load();
      const un = Object.assign({}, s.unlocked || {});
      un[saveKey] = Math.max(un[saveKey] || 1, Math.min(LEVELS.length, final ? LEVELS.length : lv));
      const best = Object.assign({}, s.best || {});
      best[saveKey] = Math.max(best[saveKey] || 0, totalScore());
      host.save({ unlocked: un, best });
    }
    function gameOver() { state = 'over'; stateT = 0; host.sfx('lose'); saveProgress(false); }

    function draw(ctx) {
      ctx.save();
      if (shake > 0) ctx.translate(RG.rand(-shake, shake) * 0.5, RG.rand(-shake, shake) * 0.5);
      ctx.drawImage(bg, 0, 0);
      // platformlar
      for (const pl of plats) {
        if (pl.t === 's') {
          ctx.fillStyle = '#5a5a7a'; ctx.fillRect(pl.x, pl.y, pl.w, pl.h);
          ctx.fillStyle = '#7a7a9a'; ctx.fillRect(pl.x, pl.y, pl.w, 3);
          ctx.fillStyle = '#3a3a5a'; for (let x = pl.x + 6; x < pl.x + pl.w - 4; x += 18) ctx.fillRect(x, pl.y + pl.h - 4, 8, 2);
        } else {
          ctx.fillStyle = '#c08a3a'; ctx.fillRect(pl.x, pl.y, pl.w, pl.h);
          ctx.strokeStyle = '#7a5020'; ctx.lineWidth = 2; ctx.strokeRect(pl.x + 1, pl.y + 1, pl.w - 2, pl.h - 2);
          ctx.fillStyle = '#ffcf3a'; ctx.fillRect(pl.x + 3, pl.y + 3, pl.w - 6, 2);
        }
      }
      // güçlendirmeler
      for (const w of pows) {
        if (w.t < 2 && Math.floor(w.t * 8) % 2) continue;
        const T = PW_TYPES[w.type];
        ctx.fillStyle = 'rgba(5,3,15,.85)'; ctx.fillRect(w.x - 12, w.y - 12, 24, 24);
        ctx.strokeStyle = T.col; ctx.lineWidth = 2; ctx.strokeRect(w.x - 12, w.y - 12, 24, 24);
        RG.text(ctx, T.icon, w.x, w.y + 1, { size: 15, color: T.col, shadow: false });
      }
      // zıpkınlar
      for (const h of hooks) {
        ctx.strokeStyle = h.sticky ? '#9affb0' : '#e8e8f0'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(h.x, FLOOR - 4);
        for (let y = FLOOR - 4; y > h.tip + 10; y -= 7) ctx.lineTo(h.x + ((Math.floor(y / 7)) % 2 ? 2.5 : -2.5), y);
        ctx.lineTo(h.x, h.tip + 8); ctx.stroke();
        ctx.fillStyle = h.stuck > 0 ? '#39ff88' : '#ddd';
        ctx.beginPath(); ctx.moveTo(h.x, h.tip); ctx.lineTo(h.x - 6, h.tip + 12); ctx.lineTo(h.x + 6, h.tip + 12); ctx.fill();
      }
      for (const b of balls) {
        if (b.spawn > 0 && Math.floor(b.spawn * 10) % 2) continue;
        drawBall(ctx, b);
        if (freeze > 0) { ctx.strokeStyle = 'rgba(178,107,255,.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(b.x, b.y, RAD[b.size] + 3, 0, 7); ctx.stroke(); }
      }
      for (const p of players) if (!p.out && !(p.dead && stateT > 0.8)) drawHunter(ctx, p, time);
      parts.draw(ctx);
      for (const f of floats) RG.text(ctx, f.txt, f.x, f.y, { size: 14, color: f.col });
      ctx.restore();
      drawHud(ctx);
    }
    function drawHud(ctx) {
      // alt panel
      ctx.fillStyle = 'rgba(5,3,15,.65)'; ctx.fillRect(0, FLOOR + 22, W, H - FLOOR - 22);
      const panel = (p, x, al) => {
        RG.text(ctx, p.name + (p.out ? ' (ELENDİ)' : ''), x, FLOOR + 36, { size: 13, color: p.col, align: al });
        RG.text(ctx, '♥'.repeat(Math.max(0, Math.min(p.lives, 8))), x, FLOOR + 53, { size: 13, color: '#ff5a7a', align: al, shadow: false });
        RG.text(ctx, String(p.score).padStart(6, '0'), x + (al === 'left' ? 110 : -110), FLOOR + 36, { size: 14, color: '#fff', align: al });
        let icons = (p.double ? '⇈ ' : '') + (p.sticky ? '⊥ ' : '') + (p.shield ? '◈' : '');
        RG.text(ctx, icons, x + (al === 'left' ? 110 : -110), FLOOR + 53, { size: 13, color: '#00f0ff', align: al, shadow: false });
      };
      panel(players[0], 14, 'left');
      if (two) panel(players[1], W - 14, 'right');
      RG.text(ctx, 'BÖLÜM ' + lv + '/' + LEVELS.length, 480, FLOOR + 36, { size: 14, color: '#fff' });
      const tcol = timeLeft < 10 ? '#ff3b3b' : '#ffe94a';
      RG.text(ctx, '⏱ ' + Math.ceil(timeLeft), 480, FLOOR + 53, { size: 13, color: tcol, shadow: false });
      if (!two) {
        const best = (host.load().best || {})['1p'] || 0;
        RG.text(ctx, 'REKOR ' + Math.max(best, totalScore()), W - 14, FLOOR + 45, { size: 12, color: '#8f87bd', align: 'right', shadow: false });
      }
      if (freeze > 0) RG.text(ctx, 'ZAMAN DURDU ' + Math.ceil(freeze), 480, 40, { size: 16, color: '#b26bff', glow: '#b26bff' });
      if (banner && (state === 'intro' || state === 'clear')) {
        ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(0, 200, W, 90);
        RG.text(ctx, banner.big, 480, 235, { size: 38, color: '#ff5ae0', glow: '#ff5ae0' });
        RG.text(ctx, banner.small, 480, 270, { size: 15, color: '#ffe94a' });
      }
      if (state === 'dying' && stateT > 0.4) RG.text(ctx, 'AH! BÖLÜM BAŞTAN', 480, 240, { size: 30, color: '#ff3b3b', glow: '#ff3b3b' });
      if (state === 'over' || state === 'done') {
        ctx.fillStyle = 'rgba(0,0,0,' + Math.min(0.75, stateT) + ')'; ctx.fillRect(0, 0, W, H);
        RG.text(ctx, state === 'done' ? 'TÜM BALONLAR PATLADI!' : 'OYUN BİTTİ', 480, 180, { size: 42, color: state === 'done' ? '#39ff88' : '#ff3b3b', glow: state === 'done' ? '#39ff88' : '#ff3b3b' });
        RG.text(ctx, 'Skor: ' + totalScore() + '   •   Ulaşılan bölüm: ' + lv, 480, 240, { size: 18, color: '#fff' });
        if (two) RG.text(ctx, '1P: ' + players[0].score + '   •   2P: ' + players[1].score, 480, 272, { size: 15, color: '#8f87bd' });
        const cp = Math.floor((lv - 1) / 5) * 5 + 1;
        if (state === 'over' && cp > 1) RG.text(ctx, 'Kayıt noktası: Bölüm ' + cp + ' (☰ Mod menüsünden devam et)', 480, 305, { size: 13, color: '#39ff88' });
        if (stateT > 1.2) RG.text(ctx, 'Space / Enter: tekrar', 480, 350, { size: 15, color: '#00f0ff' });
      }
    }

    setupLevel();
    return { update, draw, destroy() {} };
  }

  Portal.register('balon-avcisi', {
    controls: [['A D', '1P hareket'], ['W', 'Zıpkın'], ['← →', '2P hareket'], ['↑', 'Zıpkın']],
    touch: (mode) => String(mode).indexOf('2p') === 0 ? {
      leftTitle: '1P', rightTitle: '2P', tap: false,
      left: [[{ k: 'KeyW', l: 'ZIPKIN', c: '#00c8ff' }], [{ k: 'KeyA', l: '◀' }, { k: 'KeyD', l: '▶' }]],
      right: [[{ k: 'ArrowUp', l: 'ZIPKIN', c: '#ff2bd6' }], [{ k: 'ArrowLeft', l: '◀' }, { k: 'ArrowRight', l: '▶' }]],
    } : {
      left: [[{ k: 'KeyA', l: '◀' }, { k: 'KeyD', l: '▶' }]],
      right: [[{ k: 'KeyW', l: 'ZIPKIN', big: true, c: '#00c8ff' }]],
    },
    modes(save) {
      const un = save.unlocked || {};
      const list = [
        { id: '1p', label: '1 Oyuncu', sub: 'Bölüm 1\'den başla' },
        { id: '2p', label: '2 Oyuncu', sub: 'A D W  /  ← → ↑' },
      ];
      for (const k of ['1p', '2p']) {
        const cp = Math.floor(((un[k] || 1) - 1) / 5) * 5 + 1;
        if (cp > 1) list.push({ id: k + '-' + cp, label: k.toUpperCase() + ' Devam: Bölüm ' + cp, sub: WORLDS[Math.floor((cp - 1) / 5)].name });
      }
      return list;
    },
    stat(save) {
      const un = save.unlocked || {}, best = save.best || {};
      const m = Math.max(un['1p'] || 0, un['2p'] || 0);
      return m ? 'Bölüm ' + m + '/30 • Rekor ' + Math.max(best['1p'] || 0, best['2p'] || 0) : '';
    },
    cover, create,
  });
})();
