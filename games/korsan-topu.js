/* ==========================================================
   KORSAN TOPU  (sıra tabanlı top atışı, 1P kampanya / 2P)
   - Fare: nişan al (uzaklık = güç), tıkla = ateş
   - Klavye: ← → açı, ↑ ↓ güç, Space / Enter ateş, 1-2-3 veya Q mühimmat
   - Rüzgar her turda değişir. Ahşap ve taş bloklar yıkılabilir.
   - Rakip korsanları suya düşür ya da canlarını bitir.
   - 15 bölümlük kampanya (yıldızlar kaydedilir) + aynı bilgisayarda 2 kişi.
   ========================================================== */
(function () {
  'use strict';
  // Dünya 800x450 birimdir ve ekrana 1.2 kat büyütülerek çizilir (960x540).
  const SW = 960, SH = 540, SC = 1.2, W = 800, H = 450, RY = 372, WY = 386, G = 520;
  const RAFT = [{ x0: 10, x1: 280 }, { x0: 520, x1: 790 }];
  const PW = 16, PH = 34;
  const AMMO = {
    ball: { name: 'GÜLLE', R: 44, dmg: 34, bdmg: 70, knock: 430, r: 7, color: '#222' },
    bomb: { name: 'BOMBA', R: 80, dmg: 52, bdmg: 140, knock: 640, r: 10, color: '#111' },
    shot: { name: 'SAÇMA x3', R: 28, dmg: 20, bdmg: 40, knock: 260, r: 5, color: '#333' },
  };
  const AORDER = ['ball', 'bomb', 'shot'];
  const TEAM = [
    { name: 'KIZIL SAKALLAR', col: '#e03030', shirt: '#c22a2a', band: '#ff3b3b' },
    { name: 'MAVİ MARTILAR', col: '#2a8cff', shirt: '#2a6acc', band: '#00c8ff' },
  ];
  const NAMES = [['Kaptan Kızıl', 'Tek Göz', 'Topçu Rıza', 'Miço'], ['Amiral Mavi', 'Kanca', 'Dümenci Ali', 'Gözcü']];

  /* ---------------- Bölümler ---------------- */
  // modül listesi iç kenardan dışa doğru: ['wall', yükseklik, taşOranı] ['tower', yük] ['bunker'] ['open'] ['stack', yük]
  const LEVELS = [
    { name: 'Sakin Koy', wind: 0.2, acc: 0.3, enemy: [['wall', 1, 0], ['open'], ['open']] },
    { name: 'Martı Kayalığı', wind: 0.35, acc: 0.4, enemy: [['wall', 2, 0], ['open'], ['stack', 2], ['open']] },
    { name: 'Rom Fıçıları', wind: 0.45, acc: 0.5, enemy: [['wall', 2, 0.3], ['bunker'], ['open']] },
    { name: 'Gözcü Kulesi', wind: 0.5, acc: 0.6, rock: true, enemy: [['wall', 2, 0.3], ['tower', 2], ['open']] },
    { name: 'Kaptan Demirbıyık', wind: 0.55, acc: 0.65, boss: true, enemy: [['wall', 3, 0.4], ['bunker'], ['tower', 2]] },
    { name: 'Fırtına Öncesi', wind: 0.8, acc: 0.62, enemy: [['wall', 2, 0.5], ['open'], ['tower', 3], ['open']] },
    { name: 'Taş Kale', wind: 0.55, acc: 0.68, rock: true, enemy: [['wall', 3, 0.8], ['bunker'], ['bunker']] },
    { name: 'İkiz Kuleler', wind: 0.6, acc: 0.7, enemy: [['wall', 1, 0.5], ['tower', 2], ['tower', 3]] },
    { name: 'Sis Adası', wind: 0.7, acc: 0.72, rock: true, enemy: [['stack', 3], ['bunker'], ['open'], ['tower', 2]] },
    { name: 'Hayalet Gemi', wind: 0.65, acc: 0.75, boss: true, enemy: [['wall', 3, 0.6], ['tower', 3], ['bunker']] },
    { name: 'Kasırga', wind: 1, acc: 0.74, enemy: [['wall', 2, 0.6], ['bunker'], ['tower', 2], ['open']] },
    { name: 'Demir Liman', wind: 0.7, acc: 0.78, rock: true, enemy: [['wall', 4, 0.9], ['bunker'], ['tower', 3]] },
    { name: 'Köpekbalığı Körfezi', wind: 0.8, acc: 0.8, enemy: [['wall', 3, 0.7], ['tower', 2], ['bunker'], ['open']] },
    { name: 'Son Kale', wind: 0.85, acc: 0.84, rock: true, enemy: [['wall', 4, 1], ['bunker'], ['tower', 3], ['open']] },
    { name: 'Korsan Kralı', wind: 0.9, acc: 0.88, boss: true, rock: true, enemy: [['wall', 4, 1], ['tower', 3], ['bunker'], ['tower', 2]] },
  ];
  const PLAYER_LAYOUT = [['wall', 2, 0.5], ['bunker'], ['open'], ['open']];
  const TEMPLATES = [
    [['wall', 2, 0.5], ['bunker'], ['open'], ['open']],
    [['wall', 2, 0.3], ['tower', 2], ['open'], ['open']],
    [['wall', 3, 0.5], ['open'], ['tower', 2]],
    [['stack', 2], ['bunker'], ['tower', 2]],
  ];

  function seeded(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

  function buildSide(side, modules, rnd, bossIdx) {
    const blocks = [], pir = [];
    const R = RAFT[side];
    const toX = (lx, w) => (side === 0 ? R.x1 - 8 - lx - w : R.x0 + 8 + lx);
    const mk = (lx, ly, w, h, mat) => blocks.push({ x: toX(lx, w), y: RY - ly - h, w, h, mat, hp: mat === 's' ? 150 : 60, max: mat === 's' ? 150 : 60, vy: 0, side });
    const pirate = (lx, ly) => pir.push({ x: toX(lx, PW) + PW / 2, y: RY - ly, side });
    let lx = 0;
    for (const m of modules) {
      const t = m[0];
      if (t === 'wall') {
        for (let i = 0; i < m[1]; i++) mk(lx, i * 28, 26, 28, rnd() < m[2] ? 's' : 'w');
        lx += 26 + 10;
      } else if (t === 'stack') {
        for (let i = 0; i < m[1]; i++) mk(lx + (i % 2) * 2, i * 30, 30, 30, 'w');
        lx += 32 + 10;
      } else if (t === 'tower') {
        const h = m[1];
        for (let i = 0; i < h; i++) { mk(lx, i * 26, 16, 26, i === 0 ? 's' : 'w'); mk(lx + 48, i * 26, 16, 26, i === 0 ? 's' : 'w'); }
        mk(lx - 3, h * 26, 70, 10, 'w');
        pirate(lx + 24, h * 26 + 10);
        lx += 64 + 10;
      } else if (t === 'bunker') {
        for (let i = 0; i < 2; i++) { mk(lx, i * 24, 14, 24, 's'); mk(lx + 46, i * 24, 14, 24, 'w'); }
        mk(lx - 3, 48, 66, 10, 'w');
        pirate(lx + 23, 0);
        lx += 60 + 10;
      } else if (t === 'open') {
        pirate(lx + 6, 0);
        lx += PW + 16;
      }
    }
    return { blocks, pir };
  }

  /* ---------------- Fare ---------------- */
  function makeMouse(cv) {
    const m = { x: 480, y: 270, down: false, clicked: false, moved: false };
    const pos = (e) => { const r = cv.getBoundingClientRect(); m.x = (e.clientX - r.left) * SW / r.width; m.y = (e.clientY - r.top) * SH / r.height; };
    const mv = (e) => { pos(e); m.moved = true; };
    // Dokunmatikte: parmak basılıyken nişan alınır (sürükle), parmak kalkınca "tık" sayılır (ateş / seçim)
    let touchDrag = false;
    const dn = (e) => {
      pos(e);
      if (e.pointerType !== 'mouse') { touchDrag = true; m.down = true; m.moved = true; return; }
      if (e.button === 0) { m.down = true; m.clicked = true; }
    };
    const up = (e) => {
      if (touchDrag && e.pointerType !== 'mouse') { touchDrag = false; pos(e); m.clicked = true; }
      m.down = false;
    };
    cv.addEventListener('pointermove', mv); cv.addEventListener('pointerdown', dn); window.addEventListener('pointerup', up);
    m.destroy = () => { cv.removeEventListener('pointermove', mv); cv.removeEventListener('pointerdown', dn); window.removeEventListener('pointerup', up); };
    return m;
  }

  /* ---------------- Çizim yardımcıları ---------------- */
  function drawSky(ctx, t, wind) {
    const g = ctx.createLinearGradient(0, 0, 0, WY);
    g.addColorStop(0, '#12082e'); g.addColorStop(0.55, '#5a1f5a'); g.addColorStop(1, '#ff8a3d');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, WY);
    // güneş
    ctx.fillStyle = 'rgba(255,200,90,.9)'; ctx.beginPath(); ctx.arc(400, WY - 10, 70, Math.PI, 0); ctx.fill();
    ctx.fillStyle = 'rgba(255,120,60,.25)'; ctx.beginPath(); ctx.arc(400, WY - 10, 110, Math.PI, 0); ctx.fill();
    // uzak adalar
    ctx.fillStyle = '#2a1238';
    ctx.beginPath(); ctx.moveTo(100, WY); ctx.quadraticCurveTo(180, WY - 60, 260, WY); ctx.fill();
    ctx.beginPath(); ctx.moveTo(540, WY); ctx.quadraticCurveTo(630, WY - 45, 720, WY); ctx.fill();
    // bulutlar rüzgarla
    ctx.fillStyle = 'rgba(255,220,255,.12)';
    for (let i = 0; i < 6; i++) {
      const x = ((i * 190 + t * 22 * wind * 3) % 1200 + 1200) % 1200 - 120, y = 50 + (i * 37) % 120;
      ctx.beginPath(); ctx.ellipse(x, y, 60, 14, 0, 0, 7); ctx.ellipse(x + 30, y - 8, 40, 12, 0, 0, 7); ctx.fill();
    }
    // martılar
    ctx.strokeStyle = 'rgba(20,10,30,.7)'; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const x = (t * 30 + i * 330) % 1100 - 70, y = 90 + i * 30 + Math.sin(t * 2 + i) * 8, f = Math.sin(t * 8 + i) * 4;
      ctx.beginPath(); ctx.moveTo(x - 9, y - f); ctx.quadraticCurveTo(x - 4, y - 5, x, y); ctx.quadraticCurveTo(x + 4, y - 5, x + 9, y - f); ctx.stroke();
    }
  }
  function drawWater(ctx, t, front) {
    if (!front) {
      ctx.fillStyle = '#0a3a5a'; ctx.fillRect(0, WY, W, H - WY);
      ctx.fillStyle = 'rgba(255,160,80,.18)';
      for (let i = 0; i < 8; i++) ctx.fillRect(340 + Math.sin(t + i) * 30 - i * 4, WY + 8 + i * 9, 120 + i * 8, 2);
      return;
    }
    ctx.fillStyle = 'rgba(16,90,140,.75)';
    ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 12) ctx.lineTo(x, WY + 4 + Math.sin(x * 0.04 + t * 2) * 3);
    ctx.lineTo(W, H); ctx.fill();
    ctx.strokeStyle = 'rgba(200,240,255,.5)'; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 12) ctx[x ? 'lineTo' : 'moveTo'](x, WY + 4 + Math.sin(x * 0.04 + t * 2) * 3);
    ctx.stroke();
  }
  function drawRaft(ctx, r) {
    ctx.fillStyle = '#5a3418'; ctx.fillRect(r.x0, RY, r.x1 - r.x0, 16);
    for (let x = r.x0; x < r.x1; x += 22) {
      ctx.fillStyle = (x / 22) % 2 ? '#7a4a22' : '#6a3e1c';
      ctx.fillRect(x + 1, RY + 1, 20, 14);
      ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(x + 1, RY + 11, 20, 4);
    }
    ctx.fillStyle = '#3a200c'; ctx.fillRect(r.x0 + 10, RY + 4, r.x1 - r.x0 - 20, 3);
  }
  function drawBlock(ctx, b) {
    if (b.mat === 'r') {
      ctx.fillStyle = '#3d3448'; ctx.beginPath();
      ctx.moveTo(b.x, b.y + b.h); ctx.lineTo(b.x + 6, b.y + 20); ctx.lineTo(b.x + b.w * 0.45, b.y); ctx.lineTo(b.x + b.w - 8, b.y + 14); ctx.lineTo(b.x + b.w, b.y + b.h); ctx.fill();
      ctx.fillStyle = '#4e4460'; ctx.beginPath(); ctx.moveTo(b.x + 10, b.y + 24); ctx.lineTo(b.x + b.w * 0.45, b.y + 4); ctx.lineTo(b.x + b.w * 0.5, b.y + 40); ctx.fill();
      return;
    }
    const dmg = 1 - b.hp / b.max;
    if (b.mat === 's') {
      ctx.fillStyle = '#7d7a8c'; ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.strokeStyle = '#55526a'; ctx.lineWidth = 1;
      for (let y = b.y + 9; y < b.y + b.h; y += 9) { ctx.beginPath(); ctx.moveTo(b.x, y); ctx.lineTo(b.x + b.w, y); ctx.stroke(); }
      ctx.fillStyle = 'rgba(255,255,255,.15)'; ctx.fillRect(b.x, b.y, b.w, 2);
    } else {
      ctx.fillStyle = '#a0682e'; ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.strokeStyle = '#6e441a'; ctx.lineWidth = 1;
      if (b.h > b.w || b.h > 14) for (let x = b.x + 6; x < b.x + b.w; x += 7) { ctx.beginPath(); ctx.moveTo(x, b.y + 2); ctx.lineTo(x, b.y + b.h - 2); ctx.stroke(); }
      else { ctx.beginPath(); ctx.moveTo(b.x + 2, b.y + b.h / 2); ctx.lineTo(b.x + b.w - 2, b.y + b.h / 2); ctx.stroke(); }
      ctx.strokeStyle = '#4e2e10'; ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);
    }
    if (dmg > 0.2) {
      ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(b.x + b.w * 0.2, b.y); ctx.lineTo(b.x + b.w * 0.5, b.y + b.h * 0.45); ctx.lineTo(b.x + b.w * 0.35, b.y + b.h);
      if (dmg > 0.55) { ctx.moveTo(b.x + b.w, b.y + b.h * 0.3); ctx.lineTo(b.x + b.w * 0.5, b.y + b.h * 0.45); }
      ctx.stroke();
    }
  }
  function drawPirate(ctx, p, t, aim) {
    if (!p.alive) return;
    const T = TEAM[p.side];
    const x = p.x, y = p.y, f = p.side === 0 ? 1 : -1;
    const bob = p.ground ? Math.sin(t * 3 + p.seed) * 0.8 : 0;
    ctx.save();
    if (p.flash > 0) ctx.globalAlpha = 0.6;
    // bacaklar
    ctx.fillStyle = '#2a1a10'; ctx.fillRect(x - 6, y - 12, 5, 12); ctx.fillRect(x + 1, y - 12, 5, 12);
    ctx.fillStyle = '#111'; ctx.fillRect(x - 7, y - 3, 7, 3); ctx.fillRect(x + 1, y - 3, 7, 3);
    // gövde (çizgili)
    ctx.fillStyle = '#eee'; ctx.fillRect(x - 8, y - 26 + bob, 16, 15);
    ctx.fillStyle = T.shirt; for (let i = 0; i < 3; i++) ctx.fillRect(x - 8, y - 25 + bob + i * 5, 16, 2.5);
    ctx.fillStyle = '#2a1a10'; ctx.fillRect(x - 8, y - 13 + bob, 16, 3);
    // kafa
    const hy = y - 33 + bob;
    ctx.fillStyle = '#e8b888'; ctx.beginPath(); ctx.arc(x, hy, 8, 0, 7); ctx.fill();
    if (p.beard) { ctx.fillStyle = p.side ? '#333' : '#a0301a'; ctx.beginPath(); ctx.arc(x + f * 1, hy + 4, 6, 0, Math.PI); ctx.fill(); }
    // bandana / şapka
    if (p.boss) {
      ctx.fillStyle = '#111'; ctx.beginPath(); ctx.moveTo(x - 14, hy - 4); ctx.quadraticCurveTo(x, hy - 22, x + 14, hy - 4); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, hy - 10, 3, 0, 7); ctx.fill();
    } else {
      ctx.fillStyle = T.band; ctx.beginPath(); ctx.arc(x, hy - 1, 8.5, Math.PI, 0); ctx.fill();
      ctx.fillRect(x - f * 10, hy - 3, 4, 7);
    }
    // göz / göz bandı
    if (p.patch) { ctx.fillStyle = '#111'; ctx.fillRect(x + f * 2, hy - 2, 4 * f, 4); ctx.strokeStyle = '#111'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x - 8, hy - 5); ctx.lineTo(x + 8, hy + 1); ctx.stroke(); }
    else { ctx.fillStyle = '#111'; ctx.fillRect(x + f * 3, hy - 2, 2, 3); }
    // top / tüfek
    if (aim != null) {
      ctx.save(); ctx.translate(x, y - 20 + bob); ctx.rotate(aim);
      ctx.fillStyle = '#333'; ctx.fillRect(0, -4, 24, 8); ctx.fillStyle = '#555'; ctx.fillRect(18, -5, 6, 10);
      ctx.fillStyle = '#6a3e1c'; ctx.fillRect(-6, -3, 8, 6);
      ctx.restore();
    }
    ctx.restore();
    // can çubuğu
    const w = 28, k = Math.max(0, p.hp / p.max);
    ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(x - w / 2, y - 52, w, 4);
    ctx.fillStyle = k > 0.5 ? '#39ff88' : k > 0.25 ? '#ffe94a' : '#ff3b3b'; ctx.fillRect(x - w / 2, y - 52, w * k, 4);
  }

  function cover(ctx, w, h, t) {
    ctx.save(); ctx.scale(w / 320, h / 200);
    ctx.save(); ctx.scale(320 / W, 200 / H);
    drawSky(ctx, t, 0.5); drawWater(ctx, t, false);
    drawRaft(ctx, RAFT[0]); drawRaft(ctx, RAFT[1]);
    const rnd = seeded(5);
    const a = buildSide(0, TEMPLATES[0], rnd), b = buildSide(1, TEMPLATES[1], rnd);
    for (const bl of a.blocks.concat(b.blocks)) drawBlock(ctx, bl);
    for (const p of a.pir.concat(b.pir)) drawPirate(ctx, Object.assign({ alive: true, hp: 100, max: 100, seed: p.x, ground: true, beard: true }, p), t, null);
    // uçan gülle
    const k = (t * 0.6) % 1, bx = 250 + k * 460, by = 380 - Math.sin(k * Math.PI) * 300;
    ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(bx, by, 9, 0, 7); ctx.fill();
    drawWater(ctx, t, true);
    ctx.restore();
    RG.text(ctx, 'KORSAN TOPU', 140, 40, { size: 24, color: '#ffe94a', glow: '#ff8a1f' });
    ctx.restore();
  }

  /* ---------------- Oyun ---------------- */
  function create(host) {
    const two = host.mode === '2p';
    const lvIdx = two ? -1 : Math.max(0, (parseInt(String(host.mode).replace('lv', ''), 10) || 1) - 1);
    const LV = two ? null : LEVELS[lvIdx];
    const mouse = makeMouse(host.canvas);
    const parts = new RG.Particles(), smoke = new RG.Particles();
    let blocks = [], pirates = [], shots = [], floats = [];
    let turn = 0, state = 'intro', stateT = 0, time = 0, wind = 0, shake = 0, result = null;
    const aim = [{ a: -0.75, p: 0.6 }, { a: -Math.PI + 0.75, p: 0.6 }];
    const ammo = [{ ball: Infinity, bomb: 2, shot: 2 }, { ball: Infinity, bomb: 2, shot: 2 }];
    const curAmmo = ['ball', 'ball'];
    const shooterIdx = [0, 0];
    let turnTime = 0, ai = null, kbMode = false, shooter = null, turnCount = 0;

    // kurulum
    const seed = two ? Math.floor(Math.random() * 1e6) : 1000 + lvIdx * 77;
    const rnd = seeded(seed);
    let L0, L1;
    if (two) { const tpl = TEMPLATES[Math.floor(Math.random() * TEMPLATES.length)]; L0 = tpl; L1 = tpl; }
    else { L0 = PLAYER_LAYOUT; L1 = LV.enemy; }
    const s0 = buildSide(0, L0, seeded(seed)), s1 = buildSide(1, L1, seeded(seed + 1));
    blocks = s0.blocks.concat(s1.blocks);
    if (two ? Math.random() < 0.5 : LV.rock) blocks.push({ x: 368, y: 250, w: 64, h: WY - 250 + 20, mat: 'r', hp: 1e9, max: 1e9, vy: 0, side: -1 });
    [s0.pir, s1.pir].forEach((list, side) => list.forEach((p, i) => {
      const boss = !two && side === 1 && LV.boss && i === 0;
      pirates.push({ x: p.x, y: p.y, vx: 0, vy: 0, side, hp: boss ? 170 : 100, max: boss ? 170 : 100, alive: true, ground: true, flash: 0,
        name: boss ? (LV.name.toUpperCase()) : NAMES[side][i % 4], seed: Math.random() * 6, beard: Math.random() < 0.7, patch: Math.random() < 0.4 || boss, boss, still: 0 });
    }));
    const diffWind = two ? 0.7 : LV.wind;
    const humanSide = (s) => two || s === 0;

    function newWind() { wind = Math.round(RG.rand(-diffWind, diffWind) * 10) / 10; }
    function teamAlive(s) { return pirates.filter((p) => p.alive && p.side === s); }
    function startTurn() {
      const list = teamAlive(turn);
      if (!list.length) return;
      shooterIdx[turn] = (shooterIdx[turn] + 1) % list.length;
      shooter = list[shooterIdx[turn] % list.length];
      newWind();
      state = 'aim'; stateT = 0; turnTime = 25; turnCount++;
      ai = humanSide(turn) ? null : planAI();
      if (!ai) kbMode = false;
    }

    /* ---- uçuş simülasyonu (AI ile ortak) ---- */
    function origin(p) { return { x: p.x, y: p.y - 20 }; }
    function velocity(a, pw) { const v = 230 + pw * 500; return { vx: Math.cos(a) * v, vy: Math.sin(a) * v }; }
    function solidAt(x, y, r) {
      for (const b of blocks) if (x + r > b.x && x - r < b.x + b.w && y + r > b.y && y - r < b.y + b.h) return b;
      return null;
    }
    function onRaft(x) { return (x > RAFT[0].x0 && x < RAFT[0].x1) || (x > RAFT[1].x0 && x < RAFT[1].x1); }
    function simulate(o, v, r, skip) {
      let x = o.x, y = o.y, vx = v.vx, vy = v.vy;
      const dt = 1 / 60;
      for (let i = 0; i < 480; i++) {
        vx += wind * 70 * dt; vy += G * dt;
        x += vx * dt; y += vy * dt;
        if (i > 3 && solidAt(x, y, r)) return { x, y, hit: 'block' };
        for (const p of pirates) if (p.alive && p !== skip && x > p.x - PW / 2 - r && x < p.x + PW / 2 + r && y > p.y - PH - r && y < p.y + r) return { x, y, hit: 'pirate' };
        if (y >= RY - r && onRaft(x)) return { x, y: RY, hit: 'raft' };
        if (y > WY) return { x, y: WY, hit: 'water' };
        if (x < -300 || x > W + 300) return { x, y, hit: 'out' };
      }
      return { x, y, hit: 'out' };
    }

    function planAI() {
      const me = shooter, o = origin(me);
      const targets = teamAlive(1 - turn);
      const acc = two ? 0.8 : LV.acc;
      let best = null;
      const dir = turn === 0 ? 1 : -1;
      const tgt = RG.pick(targets);
      let kind = 'ball';
      if (ammo[turn].bomb > 0 && Math.random() < 0.25 + acc * 0.1) kind = 'bomb';
      else if (ammo[turn].shot > 0 && Math.random() < 0.15) kind = 'shot';
      for (let deg = 20; deg <= 80; deg += 2) {
        const a = dir > 0 ? -deg * Math.PI / 180 : -Math.PI + deg * Math.PI / 180;
        for (let pw = 0.1; pw <= 1.001; pw += 0.025) {
          const res = simulate(o, velocity(a, pw), AMMO[kind].r, me);
          let d = RG.dist(res.x, res.y, tgt.x, tgt.y - PH / 2);
          if ((dir > 0 && res.x < 400) || (dir < 0 && res.x > 400)) d += 800;
          if (res.hit === 'out') d += 400;
          // suya düşürme fırsatı: hedefin hemen arkasına
          if (!best || d < best.d) best = { a, pw, d };
        }
      }
      const err = (1 - acc);
      return {
        a: best.a + RG.rand(-err, err) * 0.16, pw: RG.clamp(best.pw + RG.rand(-err, err) * 0.12, 0.05, 1),
        kind, think: RG.rand(0.7, 1.3), t: 0, from: { a: aim[turn].a, p: aim[turn].p },
      };
    }

    function fire() {
      const kind = curAmmo[turn];
      if (ammo[turn][kind] <= 0) return;
      if (kind !== 'ball') ammo[turn][kind]--;
      const o = origin(shooter), A = aim[turn];
      const n = kind === 'shot' ? 3 : 1;
      for (let i = 0; i < n; i++) {
        const v = velocity(A.a + (n > 1 ? (i - 1) * 0.06 : 0), A.p * (n > 1 ? 1 - Math.abs(i - 1) * 0.03 : 1));
        shots.push({ x: o.x + Math.cos(A.a) * 22, y: o.y + Math.sin(A.a) * 22, vx: v.vx, vy: v.vy, kind, owner: shooter, trail: [], age: 0 });
      }
      host.sfx('explosion'); shake = 5;
      smoke.burst(o.x + Math.cos(A.a) * 26, o.y + Math.sin(A.a) * 26, { n: 14, color: ['#ddd', '#aaa', '#fff'], speed: 90, life: 0.9, angle: A.a, spread: 0.5, drag: 3, square: false, size: 14 });
      state = 'fly'; stateT = 0;
      if (kind !== 'ball' && ammo[turn][kind] <= 0) curAmmo[turn] = 'ball';
    }

    function explode(x, y, kind, owner) {
      const A = AMMO[kind];
      shake = Math.max(shake, kind === 'bomb' ? 14 : 7);
      host.sfx(kind === 'bomb' ? 'explosion' : 'hit');
      parts.burst(x, y, { n: kind === 'bomb' ? 40 : 18, color: ['#ffe94a', '#ff8a1f', '#ff3b1f', '#fff'], speed: A.R * 5, life: 0.5, drag: 3, square: false, size: 8 });
      smoke.burst(x, y, { n: kind === 'bomb' ? 14 : 6, color: ['#555', '#777', '#444'], speed: 60, life: 1.3, drag: 1.5, square: false, size: A.R * 0.5 });
      for (const b of blocks) {
        if (b.mat === 'r') continue;
        const cx = RG.clamp(x, b.x, b.x + b.w), cy = RG.clamp(y, b.y, b.y + b.h);
        const d = RG.dist(x, y, cx, cy);
        if (d < A.R) {
          b.hp -= A.bdmg * (1 - d / A.R * 0.6);
          if (b.hp <= 0 && !b.dead) {
            b.dead = true;
            parts.burst(b.x + b.w / 2, b.y + b.h / 2, { n: 12, color: b.mat === 's' ? ['#7d7a8c', '#55526a', '#9a97a8'] : ['#a0682e', '#6e441a', '#c08040'], speed: 260, life: 0.9, gravity: 700, size: 7 });
            host.sfx(b.mat === 's' ? 'heavy' : 'kick');
          }
        }
      }
      blocks = blocks.filter((b) => !b.dead);
      for (const p of pirates) {
        if (!p.alive) continue;
        const d = RG.dist(x, y, p.x, p.y - PH / 2);
        if (d < A.R + 10) {
          const k = 1 - d / (A.R + 10) * 0.6;
          const dmg = Math.round(A.dmg * k);
          p.hp -= dmg; p.flash = 0.3;
          let ang = Math.atan2(p.y - PH / 2 - y, p.x - x);
          const ux = Math.cos(ang), uy = Math.min(-0.45, Math.sin(ang));
          p.vx += ux * A.knock * k; p.vy += uy * A.knock * k * 0.8; p.ground = false;
          floats.push({ x: p.x, y: p.y - 60, txt: '-' + dmg, col: '#ff3b3b', life: 1.2 });
          if (p.hp <= 0) killPirate(p, false);
        }
      }
    }
    function killPirate(p, drown) {
      if (!p.alive) return;
      p.alive = false; p.hp = 0;
      if (drown) {
        host.sfx('die');
        parts.burst(p.x, WY, { n: 30, color: ['#bfe8ff', '#fff', '#5ab0e0'], speed: 260, life: 0.9, gravity: 800, angle: -Math.PI / 2, spread: 0.8, size: 6 });
        floats.push({ x: p.x, y: WY - 50, txt: 'SUYA DÜŞTÜ!', col: '#00c8ff', life: 1.6 });
        sharks.push({ x: p.x, t: 0, dir: p.x < 400 ? 1 : -1 });
      } else {
        host.sfx('lose');
        parts.burst(p.x, p.y - 20, { n: 24, color: [TEAM[p.side].band, '#e8b888', '#fff'], speed: 220, life: 0.8, gravity: 600 });
        floats.push({ x: p.x, y: p.y - 70, txt: 'YENİLDİ!', col: '#ffe94a', life: 1.6 });
        ghosts.push({ x: p.x, y: p.y - 20, t: 0 });
      }
    }
    const sharks = [], ghosts = [];

    /* ---- fizik ---- */
    function physics(dt) {
      // bloklar: desteksiz kalan düşer
      blocks.sort((a, b) => (b.y + b.h) - (a.y + a.h));
      for (const b of blocks) {
        if (b.mat === 'r') continue;
        let support = Infinity;
        const cx0 = b.x + 2, cx1 = b.x + b.w - 2;
        for (const r of RAFT) if (cx1 > r.x0 && cx0 < r.x1) support = Math.min(support, RY);
        for (const o of blocks) {
          if (o === b) continue;
          if (cx1 > o.x && cx0 < o.x + o.w && o.y >= b.y + b.h - 1) support = Math.min(support, o.y);
        }
        const bottom = b.y + b.h;
        if (bottom < support - 0.5) {
          b.vy += G * 1.6 * dt; b.y += b.vy * dt;
          if (b.y + b.h >= support) {
            b.y = support - b.h;
            if (b.vy > 220) { host.sfx('kick'); smoke.burst(b.x + b.w / 2, support, { n: 4, color: '#bbb', speed: 50, life: 0.5, square: false, size: 8 }); b.hp -= b.vy * 0.05; }
            b.vy = 0;
          }
          // düşen blok korsana çarparsa
          for (const p of pirates) {
            if (!p.alive || b.vy < 120) continue;
            if (p.x + PW / 2 > b.x && p.x - PW / 2 < b.x + b.w && b.y + b.h > p.y - PH && b.y + b.h < p.y - PH + 14) {
              const dmg = 12; p.hp -= dmg; p.flash = 0.3; floats.push({ x: p.x, y: p.y - 60, txt: '-' + dmg, col: '#ff3b3b', life: 1 });
              p.vx += (p.x < b.x + b.w / 2 ? -1 : 1) * 160; p.vy -= 80; p.ground = false; host.sfx('hit');
              if (p.hp <= 0) killPirate(p, false);
            }
          }
          if (b.y > WY + 10) b.dead = true;
        } else b.vy = 0;
        if (b.hp <= 0 && !b.dead) { b.dead = true; parts.burst(b.x + b.w / 2, b.y + b.h / 2, { n: 10, color: ['#a0682e', '#6e441a'], speed: 200, life: 0.8, gravity: 700, size: 6 }); }
        if (b.y > WY - b.h + 4 && !(b.x + b.w > RAFT[0].x0 && b.x < RAFT[0].x1) && !(b.x + b.w > RAFT[1].x0 && b.x < RAFT[1].x1) && b.vy > 0 && b.y + b.h > WY) {
          b.dead = true; parts.burst(b.x + b.w / 2, WY, { n: 12, color: ['#bfe8ff', '#fff'], speed: 160, life: 0.6, gravity: 700, angle: -Math.PI / 2, spread: 0.7 });
        }
      }
      blocks = blocks.filter((b) => !b.dead);
      // korsanlar
      for (const p of pirates) {
        if (!p.alive) continue;
        p.flash -= dt;
        p.vy += G * 1.5 * dt;
        if (p.ground) p.vx *= Math.max(0, 1 - 9 * dt);
        else p.vx *= Math.max(0, 1 - 0.4 * dt);
        p.x += p.vx * dt; p.y += p.vy * dt;
        p.ground = false;
        // sal
        if (p.y >= RY && p.y - p.vy * dt <= RY + 2 && ((p.x > RAFT[0].x0 && p.x < RAFT[0].x1) || (p.x > RAFT[1].x0 && p.x < RAFT[1].x1))) {
          if (p.vy > 500) { const dmg = Math.round((p.vy - 500) * 0.05); if (dmg > 0) { p.hp -= dmg; floats.push({ x: p.x, y: p.y - 60, txt: '-' + dmg, col: '#ff3b3b', life: 1 }); } }
          p.y = RY; p.vy = 0; p.ground = true;
        }
        // bloklar (AABB)
        for (const b of blocks) {
          const l = p.x - PW / 2, r = p.x + PW / 2, t = p.y - PH, bt = p.y;
          if (r <= b.x || l >= b.x + b.w || bt <= b.y || t >= b.y + b.h) continue;
          const pen = [bt - b.y, b.y + b.h - t, r - b.x, b.x + b.w - l];
          const m = Math.min(...pen);
          if (m === pen[0] && p.vy >= -50) { p.y = b.y; if (p.vy > 0) p.vy = 0; p.ground = true; }
          else if (m === pen[1]) { p.y = b.y + b.h + PH; if (p.vy < 0) p.vy = 0; }
          else if (m === pen[2]) { p.x = b.x - PW / 2; p.vx = Math.min(0, p.vx) * -0.2; }
          else { p.x = b.x + b.w + PW / 2; p.vx = Math.max(0, p.vx) * -0.2; }
        }
        if (p.hp <= 0) { killPirate(p, false); continue; }
        if (p.y > WY + 6) killPirate(p, true);
        p.still = (Math.abs(p.vx) < 8 && p.ground) ? p.still + dt : 0;
      }
    }
    function allStill() {
      if (blocks.some((b) => b.vy !== 0)) return false;
      return pirates.every((p) => !p.alive || p.still > 0.15);
    }

    /* ---- güncelle ---- */
    function update(dt) {
      time += dt; stateT += dt;
      shake = Math.max(0, shake - dt * 30);
      parts.update(dt); smoke.update(dt);
      for (let i = floats.length - 1; i >= 0; i--) { const f = floats[i]; f.life -= dt; f.y -= 25 * dt; if (f.life <= 0) floats.splice(i, 1); }
      for (const s of sharks) s.t += dt;
      for (const g of ghosts) g.t += dt;
      physics(dt);

      if (state === 'intro') {
        if (stateT > 2 || mouse.clicked || host.hit('Space') || host.hit('Enter')) { turn = 0; shooterIdx[0] = -1; shooterIdx[1] = -1; startTurn(); }
        mouse.clicked = false; return;
      }
      if (state === 'over') {
        if (stateT > 1 && (mouse.clicked || host.hit('Space') || host.hit('Enter'))) {
          if (!two && result === 'win' && lvIdx < LEVELS.length - 1) host.setMode('lv' + (lvIdx + 2));
          else host.setMode(host.mode);
        }
        mouse.clicked = false; return;
      }

      if (state === 'aim') {
        const A = aim[turn];
        if (!shooter || !shooter.alive) { startTurn(); return; }
        if (ai) {
          ai.t += dt;
          if (ai.t > ai.think) {
            const k = Math.min(1, (ai.t - ai.think) / 0.8);
            const e = k * k * (3 - 2 * k);
            A.a = ai.from.a + RG.angleDiff(ai.from.a, ai.a) * e; A.p = RG.lerp(ai.from.p, ai.pw, e);
            curAmmo[turn] = ai.kind;
            if (k >= 1 && ai.t > ai.think + 1.1) fire();
          }
        } else {
          turnTime -= dt;
          // mühimmat seçimi
          if (host.hit('Digit1')) curAmmo[turn] = 'ball';
          if (host.hit('Digit2') && ammo[turn].bomb > 0) curAmmo[turn] = 'bomb';
          if (host.hit('Digit3') && ammo[turn].shot > 0) curAmmo[turn] = 'shot';
          if (host.hit('KeyQ') || host.hit('Tab')) {
            let i = AORDER.indexOf(curAmmo[turn]);
            for (let k = 1; k <= 3; k++) { const n = AORDER[(i + k) % 3]; if (ammo[turn][n] > 0) { curAmmo[turn] = n; break; } }
            host.sfx('click');
          }
          // klavye
          const kb = (host.down('ArrowLeft') || host.down('KeyA')) - 0 - ((host.down('ArrowRight') || host.down('KeyD')) - 0);
          const kp = (host.down('ArrowUp') || host.down('KeyW')) - 0 - ((host.down('ArrowDown') || host.down('KeyS')) - 0);
          if (kb || kp) { kbMode = true; A.a -= kb * 1.0 * dt; A.p = RG.clamp(A.p + kp * 0.5 * dt, 0.05, 1); }
          // fare
          if (mouse.moved) { kbMode = false; mouse.moved = false; }
          const o = origin(shooter);
          const onUI = mouse.y > SH - 50 && mouse.x > 330 && mouse.x < 630;
          const mx = mouse.x / SC, my = mouse.y / SC;
          if (!kbMode && !onUI) {
            A.a = Math.atan2(my - o.y, mx - o.x);
            A.p = RG.clamp(RG.dist(o.x, o.y, mx, my) / 250, 0.05, 1);
          }
          if (mouse.clicked) {
            if (onUI) {
              const i = Math.floor((mouse.x - 330) / 100);
              const n = AORDER[RG.clamp(i, 0, 2)];
              if (ammo[turn][n] > 0) { curAmmo[turn] = n; host.sfx('click'); }
            } else fire();
          }
          if (state === 'aim' && (host.hit('Space') || host.hit('Enter'))) fire();
          if (state === 'aim' && turnTime <= 0) { floats.push({ x: shooter.x, y: shooter.y - 70, txt: 'SÜRE DOLDU', col: '#ff3b3b', life: 1.4 }); turn = 1 - turn; startTurn(); }
        }
      }
      mouse.clicked = false;

      if (state === 'fly') {
        for (const s of shots) {
          s.age += dt;
          s.vx += wind * 70 * dt; s.vy += G * dt;
          s.x += s.vx * dt; s.y += s.vy * dt;
          s.trail.push([s.x, s.y]); if (s.trail.length > 16) s.trail.shift();
          const A = AMMO[s.kind];
          let hit = s.age > 0.05 && solidAt(s.x, s.y, A.r);
          if (!hit) for (const p of pirates) if (p.alive && (p !== s.owner || s.age > 0.5) && s.x > p.x - PW / 2 - A.r && s.x < p.x + PW / 2 + A.r && s.y > p.y - PH - A.r && s.y < p.y + A.r) hit = true;
          if (!hit && s.y >= RY - A.r && onRaft(s.x)) hit = true;
          if (hit) { s.dead = true; explode(s.x, s.y, s.kind, s.owner); continue; }
          if (s.y > WY) {
            s.dead = true; host.sfx('whoosh');
            parts.burst(s.x, WY, { n: 18, color: ['#bfe8ff', '#fff', '#5ab0e0'], speed: 220, life: 0.7, gravity: 800, angle: -Math.PI / 2, spread: 0.6, size: 5 });
          }
          if (s.x < -400 || s.x > W + 400) s.dead = true;
        }
        shots = shots.filter((s) => !s.dead);
        if (!shots.length) { state = 'settle'; stateT = 0; }
      }
      if (state === 'settle') {
        if ((stateT > 0.6 && allStill()) || stateT > 4) {
          const a0 = teamAlive(0).length, a1 = teamAlive(1).length;
          if (!a0 || !a1) return finish(a1 === 0 && a0 > 0 ? 0 : a0 === 0 && a1 > 0 ? 1 : -1);
          turn = 1 - turn; startTurn();
        }
      }
    }
    function finish(winner) {
      state = 'over'; stateT = 0;
      if (two) { result = winner; host.sfx(winner >= 0 ? 'win' : 'lose'); const s = host.load(); host.save({ games2p: (s.games2p || 0) + 1 }); return; }
      result = winner === 0 ? 'win' : 'lose';
      if (result === 'win') {
        const stars = Math.min(3, teamAlive(0).length);
        result = 'win'; resStars = stars;
        host.sfx('win');
        const s = host.load();
        const st = s.stars || [];
        st[lvIdx] = Math.max(st[lvIdx] || 0, stars);
        host.save({ stars: st, unlocked: Math.max(s.unlocked || 1, lvIdx + 2) });
      } else host.sfx('lose');
    }
    let resStars = 0;

    /* ---- çiz ---- */
    function draw(ctx) {
      ctx.save();
      ctx.scale(SC, SC);
      if (shake > 0) ctx.translate(RG.rand(-shake, shake) * 0.5, RG.rand(-shake, shake) * 0.5);
      drawSky(ctx, time, wind);
      drawWater(ctx, time, false);
      // köpekbalıkları
      for (const s of sharks) {
        if (s.t > 4) continue;
        const x = s.x + s.dir * s.t * 60, y = WY + 2;
        ctx.fillStyle = '#4a5a6a'; ctx.beginPath(); ctx.moveTo(x - 12 * s.dir, y); ctx.lineTo(x, y - 22 * Math.min(1, s.t * 2) * Math.min(1, (4 - s.t))); ctx.lineTo(x + 8 * s.dir, y); ctx.fill();
      }
      drawRaft(ctx, RAFT[0]); drawRaft(ctx, RAFT[1]);
      // bayraklar
      for (let s = 0; s < 2; s++) {
        const x = s === 0 ? RAFT[0].x0 + 14 : RAFT[1].x1 - 14;
        ctx.fillStyle = '#3a200c'; ctx.fillRect(x - 2, RY - 120, 4, 120);
        const wv = Math.sin(time * 6) * 3, d = wind >= 0 ? 1 : -1, len = 22 + Math.abs(wind) * 18;
        ctx.fillStyle = TEAM[s].col; ctx.beginPath(); ctx.moveTo(x, RY - 120); ctx.lineTo(x + d * len, RY - 112 + wv); ctx.lineTo(x, RY - 102); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + d * len * 0.35, RY - 111 + wv * 0.4, 3, 0, 7); ctx.fill();
      }
      for (const b of blocks) drawBlock(ctx, b);
      // hayaletler
      for (const g of ghosts) {
        if (g.t > 2) continue;
        ctx.globalAlpha = Math.max(0, 1 - g.t / 2) * 0.6; ctx.fillStyle = '#dff';
        ctx.beginPath(); ctx.arc(g.x, g.y - g.t * 40, 8, Math.PI, 0); ctx.lineTo(g.x + 8, g.y - g.t * 40 + 12); ctx.lineTo(g.x - 8, g.y - g.t * 40 + 12); ctx.fill();
        ctx.globalAlpha = 1;
      }
      for (const p of pirates) {
        const isShooter = p === shooter && (state === 'aim' || state === 'fly');
        drawPirate(ctx, p, time, isShooter ? aim[turn].a : (p.alive ? (p.side === 0 ? -0.5 : -Math.PI + 0.5) : null));
      }
      // nişan önizleme
      if (state === 'aim' && shooter && (!ai || ai.t > ai.think)) {
        const A = aim[turn], o = origin(shooter), v = velocity(A.a, A.p);
        ctx.fillStyle = TEAM[turn].band;
        for (let i = 1; i <= 14; i++) {
          const t = i * 0.045;
          const x = o.x + v.vx * t, y = o.y + v.vy * t + 0.5 * G * t * t;
          ctx.globalAlpha = 1 - i / 15; ctx.beginPath(); ctx.arc(x, y, 3, 0, 7); ctx.fill();
        }
        ctx.globalAlpha = 1;
        // güç çubuğu
        const bx = shooter.x - 24, by = shooter.y - 66;
        ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(bx, by, 48, 6);
        const pg = ctx.createLinearGradient(bx, 0, bx + 48, 0); pg.addColorStop(0, '#39ff88'); pg.addColorStop(0.6, '#ffe94a'); pg.addColorStop(1, '#ff3b3b');
        ctx.fillStyle = pg; ctx.fillRect(bx, by, 48 * A.p, 6);
        // aktif korsan oku
        ctx.fillStyle = '#ffe94a'; const ay = shooter.y - 80 + Math.sin(time * 6) * 3;
        ctx.beginPath(); ctx.moveTo(shooter.x - 6, ay); ctx.lineTo(shooter.x + 6, ay); ctx.lineTo(shooter.x, ay + 8); ctx.fill();
      }
      // gülleler
      for (const s of shots) {
        const A = AMMO[s.kind];
        ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 2; ctx.beginPath();
        s.trail.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](p[0], p[1])); ctx.stroke();
        ctx.fillStyle = A.color; ctx.beginPath(); ctx.arc(s.x, s.y, A.r, 0, 7); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.arc(s.x - A.r * 0.3, s.y - A.r * 0.3, A.r * 0.35, 0, 7); ctx.fill();
        if (s.kind === 'bomb') { ctx.fillStyle = Math.floor(time * 20) % 2 ? '#ffe94a' : '#ff3b1f'; ctx.beginPath(); ctx.arc(s.x + 5, s.y - 10, 3, 0, 7); ctx.fill(); }
        if (s.y < 0) { ctx.fillStyle = '#ffe94a'; ctx.beginPath(); ctx.moveTo(s.x, 4); ctx.lineTo(s.x - 7, 16); ctx.lineTo(s.x + 7, 16); ctx.fill(); RG.text(ctx, Math.round(-s.y) + '', s.x, 26, { size: 10, shadow: false }); }
      }
      smoke.draw(ctx);
      parts.draw(ctx);
      drawWater(ctx, time, true);
      for (const f of floats) RG.text(ctx, f.txt, f.x, f.y, { size: 15, color: f.col });
      ctx.restore();
      drawHud(ctx);
    }
    function drawHud(ctx) {
      // takımlar
      for (let s = 0; s < 2; s++) {
        const x = s === 0 ? 14 : SW - 14, al = s === 0 ? 'left' : 'right';
        const label = two ? TEAM[s].name + (s === 0 ? ' (1P)' : ' (2P)') : (s === 0 ? TEAM[0].name + ' (SEN)' : 'DÜŞMAN: ' + LV.name.toUpperCase());
        RG.text(ctx, label, x, 18, { size: 13, color: TEAM[s].band, align: al });
        const al2 = pirates.filter((p) => p.side === s);
        al2.forEach((p, i) => {
          const px = s === 0 ? 14 + i * 22 : SW - 14 - i * 22 - 16;
          ctx.fillStyle = p.alive ? TEAM[s].band : '#333'; ctx.fillRect(px, 30, 16, 8);
        });
      }
      // rüzgar
      ctx.fillStyle = 'rgba(5,3,15,.7)'; ctx.fillRect(400, 6, 160, 40);
      RG.text(ctx, 'RÜZGAR', (SW / 2), 16, { size: 10, color: '#8f87bd', shadow: false });
      const wl = Math.abs(wind) * 60;
      ctx.fillStyle = wind === 0 ? '#8f87bd' : '#00f0ff';
      if (wind !== 0) {
        const d = wind > 0 ? 1 : -1;
        ctx.fillRect((SW / 2) - (d > 0 ? 0 : wl), 30, wl, 6);
        ctx.beginPath(); ctx.moveTo((SW / 2) + d * (wl + 10), 33); ctx.lineTo((SW / 2) + d * wl, 25); ctx.lineTo((SW / 2) + d * wl, 41); ctx.fill();
      } else RG.text(ctx, 'SAKİN', (SW / 2), 33, { size: 11, color: '#8f87bd', shadow: false });
      RG.text(ctx, Math.round(Math.abs(wind) * 10) + '', (SW / 2) + (wind >= 0 ? -20 : 20), 33, { size: 11, color: '#fff', shadow: false });
      // sıra + süre + mühimmat
      if (state === 'aim' || state === 'fly' || state === 'settle') {
        const who = two ? TEAM[turn].name : (turn === 0 ? 'SENİN SIRAN' : 'DÜŞMAN NİŞAN ALIYOR...');
        RG.text(ctx, who + (shooter ? '  •  ' + shooter.name : ''), (SW / 2), 62, { size: 13, color: TEAM[turn].band });
        if (state === 'aim' && !ai) RG.text(ctx, Math.ceil(turnTime) + ' sn', (SW / 2), 80, { size: 12, color: turnTime < 6 ? '#ff3b3b' : '#8f87bd', shadow: false });
        if (humanSide(turn)) {
          for (let i = 0; i < 3; i++) {
            const k = AORDER[i], x = 330 + i * 100, sel = curAmmo[turn] === k, n = ammo[turn][k];
            ctx.fillStyle = sel ? 'rgba(255,233,74,.25)' : 'rgba(5,3,15,.7)'; ctx.fillRect(x + 4, SH - 46, 92, 40);
            ctx.strokeStyle = sel ? '#ffe94a' : '#3a2c74'; ctx.lineWidth = 2; ctx.strokeRect(x + 4, SH - 46, 92, 40);
            RG.text(ctx, (i + 1) + ' ' + AMMO[k].name, x + 50, SH - 33, { size: 11, color: n > 0 ? '#fff' : '#555', shadow: false });
            RG.text(ctx, n === Infinity ? '∞' : 'x' + n, x + 50, SH - 17, { size: 12, color: n > 0 ? '#ffe94a' : '#555', shadow: false });
          }
        }
      }
      if (state === 'intro') {
        ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, 190, SW, 120);
        if (two) RG.text(ctx, 'KIZIL SAKALLAR  vs  MAVİ MARTILAR', (SW / 2), 235, { size: 28, color: '#ffe94a', glow: '#ff8a1f' });
        else RG.text(ctx, 'BÖLÜM ' + (lvIdx + 1) + ': ' + LV.name.toUpperCase(), (SW / 2), 235, { size: 30, color: '#ffe94a', glow: '#ff8a1f' });
        RG.text(ctx, RG.touchUI ? 'Parmağınla nişan al, bırakınca ateş eder' : 'Fare ile nişan al ve tıkla  •  ya da ←→ açı, ↑↓ güç, Space ateş', (SW / 2), 275, { size: 14, color: '#fff' });
        RG.text(ctx, 'Rüzgara dikkat! Korsanları suya düşür ya da canlarını bitir.', (SW / 2), 297, { size: 12, color: '#8f87bd' });
      }
      if (state === 'over') {
        ctx.fillStyle = 'rgba(0,0,0,' + Math.min(0.7, stateT) + ')'; ctx.fillRect(0, 0, SW, SH);
        if (two) {
          const txt = result < 0 ? 'BERABERE!' : TEAM[result].name + ' KAZANDI!';
          RG.text(ctx, txt, (SW / 2), 220, { size: 38, color: result < 0 ? '#fff' : TEAM[result].band, glow: result < 0 ? null : TEAM[result].band });
          RG.text(ctx, 'Tıkla / Space: rövanş (yeni harita)', (SW / 2), 290, { size: 15, color: '#00f0ff' });
        } else if (result === 'win') {
          RG.text(ctx, 'ZAFER!', (SW / 2), 190, { size: 48, color: '#ffe94a', glow: '#ff8a1f' });
          for (let i = 0; i < 3; i++) RG.text(ctx, '★', 430 + i * 50, 250, { size: 44, color: i < resStars ? '#ffe94a' : '#333', glow: i < resStars ? '#ffe94a' : null });
          RG.text(ctx, 'Hayatta kalan korsan sayısı = yıldız', (SW / 2), 292, { size: 12, color: '#8f87bd' });
          RG.text(ctx, lvIdx < LEVELS.length - 1 ? 'Tıkla / Space: sonraki bölüm' : 'KAMPANYA BİTTİ! Korsan Kralı sensin!', (SW / 2), 330, { size: 16, color: '#00f0ff' });
        } else {
          RG.text(ctx, 'TAYFA BATTI!', (SW / 2), 220, { size: 44, color: '#ff3b3b', glow: '#ff3b3b' });
          RG.text(ctx, 'Tıkla / Space: tekrar dene', (SW / 2), 290, { size: 15, color: '#00f0ff' });
        }
      }
    }

    return { update, draw, destroy() { mouse.destroy(); } };
  }

  Portal.register('korsan-topu', {
    controls: [['Fare', 'Nişan + ateş'], ['← →', 'Açı'], ['↑ ↓', 'Güç'], ['Space', 'Ateş'], ['1 2 3 / Q', 'Mühimmat']],
    // Dokunmatik: parmağını sürükleyerek nişan al, bırakınca ateş eder (ek tuş gerekmez)
    touch: { tap: false },
    modes(save) {
      const un = save.unlocked || 1, st = save.stars || [];
      const list = [{ id: '2p', label: '2 Oyuncu', sub: 'Aynı bilgisayarda sırayla atış' }];
      LEVELS.forEach((L, i) => {
        const s = st[i] || 0;
        list.push({ id: 'lv' + (i + 1), label: 'Bölüm ' + (i + 1) + ': ' + L.name, sub: i + 1 > un ? 'Önceki bölümü geç' : (s ? '★'.repeat(s) + '☆'.repeat(3 - s) : (L.boss ? 'Kaptan savaşı' : 'Yeni')), locked: i + 1 > un });
      });
      return list;
    },
    stat(save) {
      const st = (save.stars || []).reduce((a, b) => a + (b || 0), 0);
      return save.unlocked ? 'Bölüm ' + Math.min(save.unlocked, LEVELS.length) + '/' + LEVELS.length + ' • ★' + st + '/' + LEVELS.length * 3 : '';
    },
    cover, create,
  });
})();
