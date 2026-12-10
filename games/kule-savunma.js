/* ==========================================================
   KULE SAVUNMA  (strateji, 1P)
   - Boş kule yerine tıkla: Okçu / Topçu / Büyücü kur.
   - Kuleye tıkla: yükselt (3 seviye) ya da sat.
   - Düşman kestikçe altın kazanırsın. Kaleye ulaşan düşman can götürür.
   - 4 harita x 10 dalga. Her harita bitince "Zor" modu açılır.
   - Kısayollar: 1/2/3 kur, U yükselt, S sat, Space dalgayı çağır,
     F hız (x1/x2), M meteor büyüsü, Esc duraklat.
   ========================================================== */
(function () {
  'use strict';
  const W = 960, H = 540, PATH_W = 40;

  /* ---------------- Kuleler ---------------- */
  const TOWERS = {
    archer: {
      name: 'OKÇU', color: '#39ff88', cost: [70, 110, 160],
      dmg: [9, 15, 22], rate: [0.6, 0.5, 0.42], range: [135, 150, 168], air: true, kind: 'phys',
      desc: 'Hızlı atış, havadakileri vurur',
    },
    cannon: {
      name: 'TOPÇU', color: '#ff8a1f', cost: [120, 170, 250],
      dmg: [32, 55, 90], rate: [2.1, 2.0, 1.85], range: [125, 138, 150], splash: [52, 60, 70], air: false, kind: 'phys',
      desc: 'Alan hasarı, havayı vuramaz',
    },
    mage: {
      name: 'BÜYÜCÜ', color: '#b26bff', cost: [100, 150, 220],
      dmg: [15, 26, 40], rate: [1.25, 1.12, 1.0], range: [120, 132, 145], slow: [0.35, 0.45, 0.55], air: true, kind: 'magic',
      desc: 'Zırh deler, yavaşlatır',
    },
  };
  const TORDER = ['archer', 'cannon', 'mage'];

  /* ---------------- Düşmanlar ---------------- */
  const ENEMY = {
    goblin: { name: 'Goblin', hp: 30, sp: 58, gold: 5, armor: 0, r: 9, col: '#6cbf3a', lives: 1 },
    wolf: { name: 'Kurt', hp: 22, sp: 108, gold: 5, armor: 0, r: 9, col: '#8a8a9a', lives: 1 },
    orc: { name: 'Ork', hp: 90, sp: 46, gold: 10, armor: 0.25, r: 12, col: '#4f8a3a', lives: 1 },
    bat: { name: 'Yarasa', hp: 42, sp: 78, gold: 6, armor: 0, r: 9, col: '#5a3a7a', lives: 1, fly: true },
    shaman: { name: 'Şaman', hp: 75, sp: 50, gold: 11, armor: 0, r: 10, col: '#3a9a8a', lives: 1, heal: true },
    troll: { name: 'Zırhlı Trol', hp: 280, sp: 34, gold: 18, armor: 0.6, r: 15, col: '#6a7a8a', lives: 2 },
    ogre: { name: 'Dev Ogre', hp: 2600, sp: 26, gold: 160, armor: 0.3, r: 24, col: '#a0603a', lives: 10, boss: true },
  };

  /* ---------------- Haritalar ---------------- */
  const MAPS = [
    {
      name: 'Yeşil Vadi', theme: 'grass', gold: 300,
      paths: [[[-30, 110], [210, 110], [210, 300], [420, 300], [420, 140], [650, 140], [650, 410], [860, 410], [860, 250], [990, 250]]],
      pads: [[130, 175], [290, 230], [290, 370], [140, 250], [500, 220], [345, 200], [560, 80], [730, 200], [560, 330], [730, 340], [780, 480], [930, 340], [930, 160], [500, 380]],
    },
    {
      name: 'Çöl Geçidi', theme: 'desert', gold: 340,
      paths: [[[480, -30], [480, 110], [150, 110], [150, 420], [380, 420], [380, 250], [600, 250], [600, 440], [830, 440], [830, 120], [990, 120]]],
      pads: [[400, 170], [560, 170], [230, 180], [80, 260], [230, 350], [300, 490], [460, 330], [300, 300], [680, 340], [530, 340], [700, 180], [760, 290], [900, 250], [900, 480], [660, 500]],
    },
    {
      name: 'Karlı Dağ Yolu', theme: 'snow', gold: 400,
      paths: [[[-30, 470], [120, 470], [120, 90], [300, 90], [300, 450], [480, 450], [480, 90], [660, 90], [660, 450], [840, 450], [840, 200], [990, 200]]],
      pads: [[50, 300], [200, 200], [200, 360], [390, 200], [390, 360], [570, 200], [570, 360], [750, 200], [750, 360], [920, 290], [920, 120], [390, 510]],
    },
    {
      name: 'Lav Kanyonu', theme: 'lava', gold: 520,
      paths: [
        [[-30, 120], [260, 120], [260, 270], [520, 270], [700, 270], [700, 130], [990, 130]],
        [[-30, 440], [260, 440], [260, 270], [520, 270], [700, 270], [700, 420], [990, 420]],
      ],
      pads: [[130, 190], [130, 370], [180, 60], [200, 510], [340, 200], [340, 340], [450, 200], [450, 340], [600, 200], [600, 340], [780, 200], [780, 340], [880, 60], [880, 470], [920, 330]],
    },
  ];

  function seeded(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }
  function pathInfo(pts) {
    const segs = []; let total = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, y1] = pts[i], [x2, y2] = pts[i + 1], len = Math.hypot(x2 - x1, y2 - y1);
      segs.push({ x1, y1, x2, y2, len, at: total }); total += len;
    }
    return { pts, segs, total };
  }
  function posAt(P, d) {
    for (const s of P.segs) {
      if (d <= s.at + s.len) { const k = (d - s.at) / s.len; return [s.x1 + (s.x2 - s.x1) * k, s.y1 + (s.y2 - s.y1) * k, Math.atan2(s.y2 - s.y1, s.x2 - s.x1)]; }
    }
    const s = P.segs[P.segs.length - 1]; return [s.x2, s.y2, 0];
  }
  function distToPath(P, x, y) {
    let best = 1e9;
    for (const s of P.segs) {
      const dx = s.x2 - s.x1, dy = s.y2 - s.y1, l2 = dx * dx + dy * dy;
      const t = RG.clamp(((x - s.x1) * dx + (y - s.y1) * dy) / l2, 0, 1);
      best = Math.min(best, Math.hypot(x - (s.x1 + dx * t), y - (s.y1 + dy * t)));
    }
    return best;
  }

  /* ---------------- Dalgalar ---------------- */
  function buildWave(n, mapIdx, hard) {
    // [tür, adet, aralık(sn), gecikme(sn)]
    const g = [];
    const m = mapIdx;
    g.push(['goblin', 5 + Math.round(n * 1.6) + m, 0.8, 0]);
    if (n >= 2) g.push(['wolf', 2 + n, 0.6, 5]);
    if (n >= 3) g.push(['orc', 1 + n + Math.floor(m / 2), 1.4, 8]);
    if (n >= 4 || m >= 2) g.push(['bat', 1 + n, 0.9, 11]);
    if (n >= 5) g.push(['shaman', Math.floor(n / 3) + Math.floor(m / 2), 2.4, 13]);
    if (n >= 6 || (m >= 1 && n >= 4)) g.push(['troll', Math.max(1, n - 5 + Math.floor(m / 2)), 3.2, 16]);
    if (n === 10) g.push(['ogre', 1 + (m >= 3 ? 1 : 0), 9, 20]);
    const hpMul = (1 + (n - 1) * 0.11) * (1 + m * 0.16) * (hard ? 1.4 : 1);
    return { groups: g, hpMul };
  }

  /* ---------------- Fare ---------------- */
  function makeMouse(cv) {
    const m = { x: -100, y: -100, clicked: false, right: false };
    const pos = (e) => { const r = cv.getBoundingClientRect(); m.x = (e.clientX - r.left) * W / r.width; m.y = (e.clientY - r.top) * H / r.height; };
    const mv = (e) => pos(e);
    const dn = (e) => { pos(e); if (e.button === 2) m.right = true; else if (e.button === 0) m.clicked = true; };
    const cm = (e) => e.preventDefault();
    cv.addEventListener('pointermove', mv); cv.addEventListener('pointerdown', dn); cv.addEventListener('contextmenu', cm);
    m.destroy = () => { cv.removeEventListener('pointermove', mv); cv.removeEventListener('pointerdown', dn); cv.removeEventListener('contextmenu', cm); };
    return m;
  }

  /* ---------------- Zemin ---------------- */
  const THEME = {
    grass: { base: '#1f4a24', dots: ['#24552a', '#2a6030', '#1a4020'], path: '#7a6040', edge: '#5a4430', deco: 'tree' },
    desert: { base: '#a08048', dots: ['#b08f55', '#8f7040', '#c0a060'], path: '#6a5030', edge: '#4e3a22', deco: 'cactus' },
    snow: { base: '#c8d4e0', dots: ['#d8e2ec', '#b8c4d4', '#e8f0f8'], path: '#6a7080', edge: '#4e5462', deco: 'pine' },
    lava: { base: '#2a1a1a', dots: ['#3a2020', '#221414', '#4a2a1a'], path: '#4a3a3a', edge: '#ff4a1a', deco: 'rock' },
  };
  function renderMap(map, paths) {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    const T = THEME[map.theme], rnd = seeded(map.name.length * 131 + 7);
    g.fillStyle = T.base; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 1800; i++) { g.fillStyle = T.dots[Math.floor(rnd() * 3)]; g.fillRect(rnd() * W, rnd() * H, 3 + rnd() * 4, 2 + rnd() * 3); }
    if (map.theme === 'lava') {
      for (let i = 0; i < 7; i++) {
        g.strokeStyle = 'rgba(255,90,20,.55)'; g.lineWidth = 3 + rnd() * 4; g.beginPath();
        let x = rnd() * W, y = rnd() * H; g.moveTo(x, y);
        for (let k = 0; k < 6; k++) { x += rnd() * 80 - 40; y += rnd() * 80 - 40; g.lineTo(x, y); }
        g.stroke();
      }
    }
    // yol
    for (const [w, col] of [[PATH_W + 10, T.edge], [PATH_W, T.path]]) {
      g.strokeStyle = col; g.lineWidth = w; g.lineJoin = 'round'; g.lineCap = 'round';
      for (const P of paths) { g.beginPath(); P.pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.stroke(); }
    }
    g.fillStyle = 'rgba(0,0,0,.12)';
    for (const P of paths) for (let d = 0; d < P.total; d += 9) { const [x, y] = posAt(P, d); g.fillRect(x + rnd() * 30 - 15, y + rnd() * 30 - 15, 3, 3); }
    // dekor
    for (let i = 0; i < 70; i++) {
      const x = rnd() * W, y = rnd() * H;
      if (paths.some((P) => distToPath(P, x, y) < 42)) continue;
      if (map.pads.some(([px, py]) => Math.hypot(px - x, py - y) < 40)) continue;
      if (y < 40) continue;
      drawDeco(g, T.deco, x, y, 0.7 + rnd() * 0.6);
    }
    // giriş mağarası ve kale
    for (const P of paths) {
      const [sx, sy] = P.pts[0], [nx, ny] = P.pts[1];
      const a = Math.atan2(ny - sy, nx - sx);
      const cx = RG.clamp(sx + Math.cos(a) * 30, 14, W - 14), cy = RG.clamp(sy + Math.sin(a) * 30, 14, H - 14);
      g.fillStyle = '#111'; g.beginPath(); g.arc(cx, cy, 26, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,40,40,.35)'; g.beginPath(); g.arc(cx, cy, 14, 0, 7); g.fill();
    }
    const last = paths[0].pts[paths[0].pts.length - 1];
    const kx = RG.clamp(last[0], 40, W - 40), ky = RG.clamp(last[1], 40, H - 40);
    drawCastle(g, kx - (last[0] > W ? 10 : 0), ky);
    for (const P of paths.slice(1)) { const l = P.pts[P.pts.length - 1]; drawCastle(g, RG.clamp(l[0], 40, W - 40) - 10, RG.clamp(l[1], 40, H - 40)); }
    return c;
  }
  function drawCastle(g, x, y) {
    g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x - 30, y - 22, 64, 54);
    g.fillStyle = '#8a8aa0'; g.fillRect(x - 34, y - 28, 60, 52);
    g.fillStyle = '#a5a5bb'; for (let i = 0; i < 5; i++) g.fillRect(x - 34 + i * 13, y - 36, 8, 8);
    g.fillStyle = '#5a5a70'; g.fillRect(x - 12, y - 4, 16, 28);
    g.fillStyle = '#ffe94a'; g.fillRect(x - 26, y - 18, 6, 8); g.fillRect(x + 12, y - 18, 6, 8);
    g.fillStyle = '#5a3a1a'; g.fillRect(x - 5, y - 64, 2, 30);
    g.fillStyle = '#00c8ff'; g.beginPath(); g.moveTo(x - 3, y - 64); g.lineTo(x + 16, y - 58); g.lineTo(x - 3, y - 52); g.fill();
  }
  function drawDeco(g, kind, x, y, s) {
    g.save(); g.translate(x, y); g.scale(s, s);
    g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(4, 6, 14, 7, 0, 0, 7); g.fill();
    if (kind === 'tree') {
      g.fillStyle = '#4a3220'; g.fillRect(-3, -2, 6, 10);
      g.fillStyle = '#1a5a26'; g.beginPath(); g.arc(0, -6, 13, 0, 7); g.fill();
      g.fillStyle = '#2a7a34'; g.beginPath(); g.arc(-4, -10, 7, 0, 7); g.fill();
    } else if (kind === 'cactus') {
      g.fillStyle = '#3a7a3a'; g.fillRect(-4, -18, 8, 24); g.fillRect(-12, -10, 8, 4); g.fillRect(-12, -16, 4, 8); g.fillRect(4, -6, 8, 4); g.fillRect(8, -12, 4, 8);
    } else if (kind === 'pine') {
      g.fillStyle = '#4a3220'; g.fillRect(-2, 0, 4, 8);
      g.fillStyle = '#2a4a3a'; g.beginPath(); g.moveTo(0, -24); g.lineTo(12, 2); g.lineTo(-12, 2); g.fill();
      g.fillStyle = '#eef'; g.beginPath(); g.moveTo(0, -24); g.lineTo(5, -14); g.lineTo(-5, -14); g.fill();
    } else {
      g.fillStyle = '#3a2a2a'; g.beginPath(); g.moveTo(-12, 6); g.lineTo(-8, -8); g.lineTo(4, -12); g.lineTo(12, 6); g.fill();
      g.fillStyle = 'rgba(255,90,20,.6)'; g.fillRect(-2, -6, 3, 8);
    }
    g.restore();
  }

  /* ---------------- Çizim: kule & düşman ---------------- */
  function drawPad(ctx, x, y, hover) {
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(x + 2, y + 4, 22, 13, 0, 0, 7); ctx.fill();
    ctx.fillStyle = hover ? '#8a7a60' : '#6a5a44'; ctx.beginPath(); ctx.ellipse(x, y, 22, 13, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = hover ? '#ffe94a' : '#4a3e2e'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.beginPath(); ctx.ellipse(x, y - 2, 16, 8, 0, 0, 7); ctx.fill();
  }
  function drawTower(ctx, t, time) {
    const T = TOWERS[t.type], x = t.x, y = t.y, L = t.lvl;
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(x + 3, y + 6, 22, 12, 0, 0, 7); ctx.fill();
    if (t.type === 'archer') {
      ctx.fillStyle = '#6a4a2a'; ctx.fillRect(x - 15, y - 26, 30, 30);
      ctx.fillStyle = '#8a6a3a'; for (let i = 0; i < 4; i++) ctx.fillRect(x - 15, y - 24 + i * 7, 30, 3);
      ctx.fillStyle = ['#3a7a3a', '#2a9a4a', '#39ff88'][L]; ctx.beginPath(); ctx.moveTo(x - 19, y - 26); ctx.lineTo(x, y - 42 - L * 3); ctx.lineTo(x + 19, y - 26); ctx.fill();
      // okçu
      const a = t.aim;
      ctx.save(); ctx.translate(x, y - 30); ctx.rotate(a);
      ctx.strokeStyle = '#d0a060'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(4, 0, 8, -1.2, 1.2); ctx.stroke();
      ctx.restore();
    } else if (t.type === 'cannon') {
      ctx.fillStyle = '#6a6a7a'; ctx.beginPath(); ctx.arc(x, y - 8, 18, 0, 7); ctx.fill();
      ctx.fillStyle = '#8a8a9a'; ctx.beginPath(); ctx.arc(x, y - 10, 14, 0, 7); ctx.fill();
      ctx.save(); ctx.translate(x, y - 12); ctx.rotate(t.aim);
      const len = 18 + L * 4 - t.recoil * 8;
      ctx.fillStyle = '#222'; ctx.fillRect(-4, -6 - L, len, 12 + L * 2);
      ctx.fillStyle = '#444'; ctx.fillRect(len - 8, -7 - L, 6, 14 + L * 2);
      ctx.restore();
      ctx.fillStyle = ['#aa6a2a', '#cc7a2a', '#ff8a1f'][L]; ctx.fillRect(x - 6, y - 4, 12, 4);
    } else {
      ctx.fillStyle = '#3a2a5a'; ctx.fillRect(x - 13, y - 30, 26, 34);
      ctx.fillStyle = '#4a3a6a'; ctx.fillRect(x - 13, y - 30, 26, 6);
      ctx.fillStyle = '#2a1a4a'; ctx.beginPath(); ctx.moveTo(x - 16, y - 30); ctx.lineTo(x, y - 52 - L * 3); ctx.lineTo(x + 16, y - 30); ctx.fill();
      const pulse = 0.6 + 0.4 * Math.sin(time * 4 + x);
      ctx.save(); ctx.shadowColor = '#b26bff'; ctx.shadowBlur = 12 * pulse;
      ctx.fillStyle = ['#8a5acc', '#a066ee', '#d09aff'][L]; ctx.beginPath(); ctx.arc(x, y - 56 - L * 3, 5 + L, 0, 7); ctx.fill();
      ctx.restore();
    }
    // seviye pipleri
    for (let i = 0; i <= L; i++) { ctx.fillStyle = T.color; ctx.fillRect(x - 10 + i * 8, y + 8, 5, 4); }
  }
  function drawEnemy(ctx, e, time) {
    const T = ENEMY[e.type], r = T.r;
    const x = e.x, y = e.y - (T.fly ? 14 + Math.sin(time * 5 + e.seed) * 3 : 0);
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(e.x, e.y + 4, r, r * 0.45, 0, 0, 7); ctx.fill();
    const fl = e.flash > 0, step = Math.sin(e.walk) * 2;
    const face = Math.cos(e.dir) >= 0 ? 1 : -1;
    ctx.save(); ctx.translate(x, y);
    if (e.slowT > 0) { ctx.fillStyle = 'rgba(178,107,255,.35)'; ctx.beginPath(); ctx.arc(0, -r * 0.4, r + 4, 0, 7); ctx.fill(); }
    const col = fl ? '#fff' : T.col;
    switch (e.type) {
      case 'wolf':
        ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, -6, 12, 6, 0, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.arc(face * 11, -9, 5, 0, 7); ctx.fill();
        ctx.fillRect(face * 12, -15, 3 * face, 4);
        ctx.fillRect(-8, -2, 3, 5 + step); ctx.fillRect(6, -2, 3, 5 - step);
        ctx.fillStyle = '#ff3030'; ctx.fillRect(face * 13 - 1, -10, 2, 2);
        break;
      case 'bat': {
        const f = Math.sin(time * 18 + e.seed) * 8;
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(-16, -10 - f); ctx.lineTo(-8, -3); ctx.lineTo(0, -2); ctx.lineTo(8, -3); ctx.lineTo(16, -10 - f); ctx.fill();
        ctx.beginPath(); ctx.arc(0, -5, 5, 0, 7); ctx.fill();
        ctx.fillStyle = '#ffe94a'; ctx.fillRect(-3, -7, 2, 2); ctx.fillRect(1, -7, 2, 2);
        break;
      }
      case 'ogre':
        ctx.fillStyle = '#5a3a2a'; ctx.fillRect(-12, -10, 9, 12 + step); ctx.fillRect(3, -10, 9, 12 - step);
        ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, -26, 22, 20, 0, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.arc(0, -48, 11, 0, 7); ctx.fill();
        ctx.fillStyle = '#ddd'; ctx.beginPath(); ctx.moveTo(-5, -44); ctx.lineTo(-3, -38); ctx.lineTo(-1, -44); ctx.fill(); ctx.beginPath(); ctx.moveTo(1, -44); ctx.lineTo(3, -38); ctx.lineTo(5, -44); ctx.fill();
        ctx.fillStyle = '#4a2a1a'; ctx.fillRect(face * 18, -44, 6 * face, 34); ctx.beginPath(); ctx.arc(face * 21, -46, 8, 0, 7); ctx.fill();
        ctx.fillStyle = '#ff3030'; ctx.fillRect(-5, -51, 3, 3); ctx.fillRect(2, -51, 3, 3);
        break;
      default: {
        const big = r / 10;
        ctx.fillStyle = '#2a2a2a'; ctx.fillRect(-4 * big, -4, 3 * big, 5 + step); ctx.fillRect(1 * big, -4, 3 * big, 5 - step);
        ctx.fillStyle = col;
        ctx.fillRect(-6 * big, -16 * big, 12 * big, 13 * big);
        if (e.type === 'troll' && !fl) { ctx.fillStyle = '#9aa8b8'; ctx.fillRect(-7 * big, -15 * big, 14 * big, 6 * big); ctx.fillStyle = '#5a6878'; ctx.fillRect(-7 * big, -10 * big, 14 * big, 2); }
        if (e.type === 'shaman' && !fl) { ctx.fillStyle = '#2a6a5a'; ctx.beginPath(); ctx.moveTo(-7 * big, -3); ctx.lineTo(0, -18 * big); ctx.lineTo(7 * big, -3); ctx.fill(); }
        ctx.fillStyle = fl ? '#fff' : (e.type === 'troll' ? '#7a8a6a' : T.col);
        ctx.beginPath(); ctx.arc(0, -20 * big, 6 * big, 0, 7); ctx.fill();
        if (e.type === 'goblin' && !fl) { ctx.beginPath(); ctx.moveTo(-5, -20); ctx.lineTo(-12, -24); ctx.lineTo(-5, -17); ctx.fill(); ctx.beginPath(); ctx.moveTo(5, -20); ctx.lineTo(12, -24); ctx.lineTo(5, -17); ctx.fill(); }
        if (e.type === 'orc' && !fl) { ctx.fillStyle = '#eee'; ctx.fillRect(-4, -19, 2, 3); ctx.fillRect(2, -19, 2, 3); }
        ctx.fillStyle = '#ff3030'; ctx.fillRect(face * 2 * big - 1, -22 * big, 2, 2);
        // silah
        ctx.fillStyle = '#888';
        if (e.type === 'shaman') { ctx.fillStyle = '#6a4a2a'; ctx.fillRect(face * 8 * big, -24 * big, 2, 22 * big); ctx.fillStyle = '#5fffd0'; ctx.beginPath(); ctx.arc(face * 8 * big + 1, -25 * big, 3, 0, 7); ctx.fill(); }
        else ctx.fillRect(face * 6 * big, -14 * big, 7 * face * big, 2);
      }
    }
    ctx.restore();
    // can çubuğu
    if (e.hp < e.max) {
      const w = T.boss ? 50 : 22, yy = y - (T.boss ? 64 : r * 2.6 + 4);
      ctx.fillStyle = 'rgba(0,0,0,.7)'; ctx.fillRect(x - w / 2, yy, w, 4);
      ctx.fillStyle = T.boss ? '#ff8a1f' : '#ff3b3b'; ctx.fillRect(x - w / 2, yy, w * Math.max(0, e.hp / e.max), 4);
    }
  }

  function cover(ctx, w, h, t) {
    ctx.save(); ctx.scale(w / 320, h / 200);
    const map = MAPS[0], paths = map.paths.map(pathInfo);
    if (!cover.bg) cover.bg = renderMap(map, paths);
    ctx.drawImage(cover.bg, 0, 0, 320, 180);
    ctx.save(); ctx.scale(1 / 3, 1 / 3);
    const tw = [{ type: 'archer', x: 290, y: 230, lvl: 2, aim: t * 2, recoil: 0 }, { type: 'cannon', x: 500, y: 220, lvl: 1, aim: Math.PI / 2 + Math.sin(t) * 0.5, recoil: 0 }, { type: 'mage', x: 560, y: 330, lvl: 2, aim: 0, recoil: 0 }];
    for (let i = 0; i < 6; i++) {
      const d = (t * 60 + i * 70) % paths[0].total, [x, y, dir] = posAt(paths[0], d);
      drawEnemy(ctx, { type: ['goblin', 'orc', 'wolf', 'goblin', 'troll', 'bat'][i], x, y, dir, hp: 1, max: 1, flash: 0, walk: t * 10 + i, slowT: i === 1 ? 1 : 0, seed: i }, t);
    }
    for (const x of tw) drawTower(ctx, x, t);
    ctx.restore();
    ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(0, 0, 320, 44);
    RG.text(ctx, 'KULE SAVUNMA', 160, 24, { size: 24, color: '#39ff88', glow: '#39ff88' });
    ctx.restore();
  }

  /* ---------------- Oyun ---------------- */
  function create(host) {
    const [mStr, dStr] = String(host.mode || 'm0-n').split('-');
    const mapIdx = RG.clamp(parseInt(mStr.slice(1), 10) || 0, 0, MAPS.length - 1);
    const hard = dStr === 'z';
    const map = MAPS[mapIdx];
    const paths = map.paths.map(pathInfo);
    const bg = renderMap(map, paths);
    const mouse = makeMouse(host.canvas);
    const parts = new RG.Particles();

    let gold = map.gold - (hard ? 60 : 0), lives = hard ? 12 : 20, maxLives = lives;
    let wave = 0, waveRunning = false, spawnList = [], waveT = 0, nextT = 25, speed = 1, time = 0;
    let towers = [], enemies = [], shots = [], floats = [], sel = null, state = 'play', stateT = 0, kills = 0;
    let meteorCd = 15, meteorAim = false, meteors = [];
    const METEOR_CD = 45;

    function addFloat(x, y, txt, col) { floats.push({ x, y, txt, col, life: 1 }); }

    function startWave() {
      if (wave >= 10 || waveRunning) return;
      if (wave > 0 && nextT > 0) { const bonus = Math.floor(nextT); if (bonus > 0) { gold += bonus; addFloat(W - 120, 505, '+' + bonus + ' erken çağrı', '#ffe94a'); } }
      wave++; waveRunning = true; waveT = 0;
      const wv = buildWave(wave, mapIdx, hard);
      spawnList = [];
      for (const [type, n, gap, delay] of wv.groups) for (let i = 0; i < n; i++) spawnList.push({ t: delay + i * gap, type, hpMul: wv.hpMul, path: (i + spawnList.length) % paths.length });
      spawnList.sort((a, b) => a.t - b.t);
      host.sfx(wave === 10 ? 'whistle' : 'door');
      banner = { t: 0, txt: wave === 10 ? 'SON DALGA!' : 'DALGA ' + wave };
    }
    let banner = null;

    function spawn(s) {
      const T = ENEMY[s.type];
      const hp = T.hp * s.hpMul;
      enemies.push({ type: s.type, path: s.path, d: 0, x: -50, y: -50, dir: 0, hp, max: hp, flash: 0, walk: 0, slowT: 0, slowK: 0, seed: Math.random() * 6, healT: 2, off: RG.rand(-8, 8) });
      if (T.boss) { host.sfx('heavy'); banner = { t: 0, txt: 'DEV OGRE GELİYOR!' }; }
    }

    function damage(e, dmg, kind) {
      if (e.hp <= 0) return;
      const T = ENEMY[e.type];
      const real = kind === 'magic' ? dmg : dmg * (1 - T.armor);
      e.hp -= real; e.flash = 0.08;
      if (e.hp <= 0) {
        const g = Math.round(T.gold * (1 + mapIdx * 0.12));
        gold += g; kills++;
        addFloat(e.x, e.y - 20, '+' + g, '#ffe94a');
        parts.burst(e.x, e.y - 8, { n: T.boss ? 40 : 10, color: [T.col, '#fff', '#8a0a0a'], speed: 140, life: 0.5, gravity: 300 });
        host.sfx(T.boss ? 'explosion' : 'hit');
      }
    }
    function inRange(t, e) { const T = TOWERS[t.type]; return RG.dist(t.x, t.y - 10, e.x, e.y) <= T.range[t.lvl]; }
    function pickTarget(t) {
      const T = TOWERS[t.type];
      let best = null;
      for (const e of enemies) {
        if (e.hp <= 0 || (ENEMY[e.type].fly && !T.air)) continue;
        if (!inRange(t, e)) continue;
        if (!best || e.d > best.d) best = e;
      }
      return best;
    }

    function towerAt(x, y) { return towers.find((t) => Math.hypot(t.x - x, t.y - y) < 24); }

    // menü düğmeleri (seçime göre)
    function menuButtons() {
      if (!sel) return [];
      if (sel.kind === 'pad') {
        const [px, py] = map.pads[sel.i];
        return TORDER.map((k, i) => {
          const a = -Math.PI / 2 + (i - 1) * 1.2;
          return { x: px + Math.cos(a) * 46, y: py + Math.sin(a) * 46, act: 'build', type: k, cost: TOWERS[k].cost[0] };
        });
      }
      const t = sel.t, out = [];
      if (t.lvl < 2) out.push({ x: t.x, y: t.y - 58, act: 'up', cost: TOWERS[t.type].cost[t.lvl + 1] });
      out.push({ x: t.x, y: t.y + 40, act: 'sell', cost: Math.floor(t.spent * 0.7) });
      return out;
    }
    function doAction(b) {
      if (b.act === 'build') {
        if (gold < b.cost) { host.sfx('tick'); addFloat(b.x, b.y - 20, 'Altın yetersiz', '#ff3b3b'); return; }
        gold -= b.cost;
        const [px, py] = map.pads[sel.i];
        towers.push({ type: b.type, x: px, y: py, pad: sel.i, lvl: 0, cd: 0.3, aim: 0, recoil: 0, spent: b.cost });
        host.sfx('coin'); parts.burst(px, py, { n: 16, color: ['#a08060', '#fff'], speed: 120, life: 0.5 });
        sel = null;
      } else if (b.act === 'up') {
        if (gold < b.cost) { host.sfx('tick'); addFloat(b.x, b.y - 20, 'Altın yetersiz', '#ff3b3b'); return; }
        gold -= b.cost; sel.t.lvl++; sel.t.spent += b.cost; host.sfx('powerup');
        parts.burst(sel.t.x, sel.t.y - 20, { n: 20, color: [TOWERS[sel.t.type].color, '#fff'], speed: 150, life: 0.6 });
        if (sel.t.lvl >= 2) sel = null;
      } else if (b.act === 'sell') {
        gold += b.cost; towers = towers.filter((t) => t !== sel.t); host.sfx('coin');
        addFloat(sel.t.x, sel.t.y - 30, '+' + b.cost, '#ffe94a'); sel = null;
      }
    }

    // alt panel düğmeleri
    const UI = {
      wave: { x: W - 182, y: H - 44, w: 172, h: 36 },
      speed: { x: W - 252, y: H - 44, w: 62, h: 36 },
      meteor: { x: 10, y: H - 44, w: 150, h: 36 },
    };
    const inBox = (b, x, y) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;

    function handleClick(x, y) {
      if (state !== 'play') return;
      if (meteorAim) {
        if (y < H - 50) { meteors.push({ x, y, t: 0.7 }); meteorCd = METEOR_CD; meteorAim = false; host.sfx('whoosh'); }
        else meteorAim = false;
        return;
      }
      for (const b of menuButtons()) if (Math.hypot(b.x - x, b.y - y) < 20) { doAction(b); return; }
      if (inBox(UI.wave, x, y)) { startWave(); return; }
      if (inBox(UI.speed, x, y)) { speed = speed === 1 ? 2 : 1; host.sfx('click'); return; }
      if (inBox(UI.meteor, x, y)) { if (meteorCd <= 0) { meteorAim = true; sel = null; host.sfx('click'); } return; }
      const t = towerAt(x, y);
      if (t) { sel = { kind: 'tower', t }; host.sfx('click'); return; }
      const pi = map.pads.findIndex(([px, py]) => Math.hypot(px - x, py - y) < 24);
      if (pi >= 0 && !towers.some((tt) => tt.pad === pi)) { sel = { kind: 'pad', i: pi }; host.sfx('click'); return; }
      sel = null;
    }

    function step(dt) {
      time += dt;
      meteorCd = Math.max(0, meteorCd - dt);
      if (!waveRunning && wave > 0 && wave < 10) { nextT -= dt; if (nextT <= 0) startWave(); }
      if (wave === 0) { nextT -= dt; if (nextT <= 0) startWave(); }
      if (waveRunning) {
        waveT += dt;
        while (spawnList.length && spawnList[0].t <= waveT) spawn(spawnList.shift());
        if (!spawnList.length && !enemies.length) {
          waveRunning = false; nextT = 18;
          const bonus = 20 + wave * 6; gold += bonus;
          if (wave >= 10) { win(); return; }
          addFloat(480, 120, 'Dalga ' + wave + ' tamam! +' + bonus + ' altın', '#39ff88');
          host.sfx('coin');
        }
      }
      // düşmanlar
      for (const e of enemies) {
        const T = ENEMY[e.type], P = paths[e.path];
        e.flash -= dt;
        if (e.slowT > 0) e.slowT -= dt;
        const sp = T.sp * (e.slowT > 0 ? 1 - e.slowK : 1);
        e.d += sp * dt; e.walk += sp * dt * 0.25;
        const [x, y, dir] = posAt(P, e.d);
        const nx = -Math.sin(dir), ny = Math.cos(dir);
        e.x = x + nx * e.off; e.y = y + ny * e.off; e.dir = dir;
        if (T.heal) {
          e.healT -= dt;
          if (e.healT <= 0) {
            e.healT = 2.5;
            let healed = false;
            for (const o of enemies) if (o !== e && o.hp > 0 && o.hp < o.max && RG.dist(o.x, o.y, e.x, e.y) < 80) { o.hp = Math.min(o.max, o.hp + o.max * 0.12); healed = true; parts.burst(o.x, o.y - 10, { n: 5, color: '#5fffd0', speed: 40, life: 0.6, gravity: -60 }); }
            if (healed) parts.burst(e.x, e.y - 10, { n: 10, color: '#5fffd0', speed: 80, life: 0.5 });
          }
        }
        if (e.d >= P.total) {
          e.hp = 0; e.escaped = true; lives -= T.lives; host.sfx('lose');
          addFloat(Math.min(e.x, W - 40), Math.min(Math.max(e.y, 60), H - 60), '-' + T.lives + ' ♥', '#ff3b3b');
          if (lives <= 0) { lives = 0; lose(); }
        }
      }
      enemies = enemies.filter((e) => e.hp > 0);
      // kuleler
      for (const t of towers) {
        const T = TOWERS[t.type];
        t.cd -= dt; t.recoil = Math.max(0, t.recoil - dt * 4);
        const tgt = pickTarget(t);
        if (tgt) t.aim += RG.angleDiff(t.aim, Math.atan2(tgt.y - (t.y - 12), tgt.x - t.x)) * Math.min(1, dt * 12);
        if (tgt && t.cd <= 0) {
          t.cd = T.rate[t.lvl];
          if (t.type === 'archer') {
            const targets = [tgt];
            if (t.lvl === 2) { const t2 = enemies.find((e) => e !== tgt && e.hp > 0 && inRange(t, e)); if (t2) targets.push(t2); }
            for (const e of targets) shots.push({ kind: 'arrow', x: t.x, y: t.y - 32, tgt: e, sp: 520, dmg: T.dmg[t.lvl] });
            host.sfx('tick');
          } else if (t.type === 'cannon') {
            // hedefin varacağı yeri tahmin et
            const flight = 0.75;
            const P = paths[tgt.path];
            const futureD = tgt.d + ENEMY[tgt.type].sp * (tgt.slowT > 0 ? 1 - tgt.slowK : 1) * flight;
            const [fx, fy] = posAt(P, Math.min(futureD, P.total));
            shots.push({ kind: 'ball', sx: t.x + Math.cos(t.aim) * 20, sy: t.y - 12 + Math.sin(t.aim) * 20, tx: fx, ty: fy, t: 0, dur: flight, dmg: T.dmg[t.lvl], R: T.splash[t.lvl] });
            t.recoil = 1; host.sfx('kick');
            parts.burst(t.x + Math.cos(t.aim) * 24, t.y - 12 + Math.sin(t.aim) * 24, { n: 6, color: ['#ddd', '#999'], speed: 60, life: 0.5, square: false, size: 8 });
          } else {
            shots.push({ kind: 'bolt', x: t.x, y: t.y - 58, tgt, sp: 340, dmg: T.dmg[t.lvl], slow: T.slow[t.lvl], chain: t.lvl === 2 ? 1 : 0 });
            host.sfx('zap');
          }
        }
      }
      // mermiler
      for (const s of shots) {
        if (s.kind === 'ball') {
          s.t += dt;
          if (s.t >= s.dur) {
            s.dead = true;
            for (const e of enemies) if (!ENEMY[e.type].fly && RG.dist(e.x, e.y, s.tx, s.ty) < s.R + ENEMY[e.type].r) damage(e, s.dmg * (1 - RG.dist(e.x, e.y, s.tx, s.ty) / (s.R * 2.2)), 'phys');
            parts.burst(s.tx, s.ty, { n: 18, color: ['#ffe94a', '#ff8a1f', '#555'], speed: 180, life: 0.5, square: false, size: 7 });
            host.sfx('hit');
          }
          continue;
        }
        const e = s.tgt;
        if (e.hp <= 0 && !e.escaped) {
          // hedef öldü: en yakın yeni hedef
          let nb = null, nd = 120;
          for (const o of enemies) if (o.hp > 0) { const d = RG.dist(o.x, o.y, s.x, s.y); if (d < nd) { nd = d; nb = o; } }
          if (nb) s.tgt = nb; else { s.dead = true; continue; }
        }
        if (e.escaped) { s.dead = true; continue; }
        const ty = s.tgt.y - (ENEMY[s.tgt.type].fly ? 18 : 10);
        const dx = s.tgt.x - s.x, dy = ty - s.y, d = Math.hypot(dx, dy);
        if (d < s.sp * dt + 4) {
          s.dead = true;
          if (s.kind === 'arrow') damage(s.tgt, s.dmg, 'phys');
          else {
            damage(s.tgt, s.dmg, 'magic');
            s.tgt.slowT = 1.6; s.tgt.slowK = Math.max(s.tgt.slowK * (s.tgt.slowT > 0 ? 1 : 0), s.slow);
            parts.burst(s.tgt.x, ty, { n: 8, color: ['#b26bff', '#fff'], speed: 90, life: 0.4 });
            if (s.chain) {
              const n = enemies.find((o) => o !== s.tgt && o.hp > 0 && RG.dist(o.x, o.y, s.tgt.x, s.tgt.y) < 90);
              if (n) shots.push({ kind: 'bolt', x: s.tgt.x, y: ty, tgt: n, sp: 380, dmg: s.dmg * 0.6, slow: s.slow, chain: 0 });
            }
          }
        } else { s.x += dx / d * s.sp * dt; s.y += dy / d * s.sp * dt; s.a = Math.atan2(dy, dx); }
      }
      shots = shots.filter((s) => !s.dead);
      // meteor
      for (const m of meteors) {
        m.t -= dt;
        if (m.t <= 0) {
          m.dead = true;
          for (const e of enemies) if (RG.dist(e.x, e.y, m.x, m.y) < 75) damage(e, 140 * (1 + mapIdx * 0.3), 'magic');
          parts.burst(m.x, m.y, { n: 50, color: ['#ffe94a', '#ff8a1f', '#ff3b1f', '#fff'], speed: 300, life: 0.7, square: false, size: 9 });
          host.sfx('explosion'); shake = 10;
        }
      }
      meteors = meteors.filter((m) => !m.dead);
      parts.update(dt);
      for (let i = floats.length - 1; i >= 0; i--) { const f = floats[i]; f.life -= dt; f.y -= 24 * dt; if (f.life <= 0) floats.splice(i, 1); }
      if (banner) { banner.t += dt; if (banner.t > 2.2) banner = null; }
      shake = Math.max(0, shake - dt * 25);
    }
    let shake = 0;

    function win() {
      state = 'win'; stateT = 0; host.sfx('win');
      const stars = lives >= maxLives * 0.9 ? 3 : lives >= maxLives * 0.5 ? 2 : 1;
      resStars = stars;
      const s = host.load(), key = 's' + mapIdx + (hard ? 'z' : 'n');
      const st = Object.assign({}, s.stars || {});
      st[key] = Math.max(st[key] || 0, stars);
      host.save({ stars: st, unlocked: Math.max(s.unlocked || 1, mapIdx + 2) });
    }
    let resStars = 0;
    function lose() { if (state !== 'play') return; state = 'lose'; stateT = 0; host.sfx('die'); }

    function update(dt) {
      stateT += dt;
      // klavye
      if (state === 'play') {
        if (host.hit('Space')) startWave();
        if (host.hit('KeyF')) { speed = speed === 1 ? 2 : 1; host.sfx('click'); }
        if (host.hit('KeyM') && meteorCd <= 0) { meteorAim = !meteorAim; sel = null; }
        if (sel) {
          const bs = menuButtons();
          if (sel.kind === 'pad') ['Digit1', 'Digit2', 'Digit3'].forEach((k, i) => { if (host.hit(k)) doAction(bs[i]); });
          else {
            if (host.hit('KeyU')) { const b = bs.find((x) => x.act === 'up'); if (b) doAction(b); }
            if (sel && host.hit('KeyS')) { const b = bs.find((x) => x.act === 'sell'); if (b) doAction(b); }
          }
        }
        if (mouse.right) { sel = null; meteorAim = false; }
        if (mouse.clicked) handleClick(mouse.x, mouse.y);
      } else if (stateT > 1 && (mouse.clicked || host.hit('Space') || host.hit('Enter'))) {
        if (state === 'win' && mapIdx < MAPS.length - 1 && !hard) host.setMode('m' + (mapIdx + 1) + '-n');
        else host.setMode(host.mode);
      }
      mouse.clicked = false; mouse.right = false;
      if (state !== 'play') { parts.update(dt); return; }
      step(dt);
      if (speed === 2 && state === 'play') step(dt);
    }

    function draw(ctx) {
      ctx.save();
      if (shake > 0) ctx.translate(RG.rand(-shake, shake) * 0.5, RG.rand(-shake, shake) * 0.5);
      ctx.drawImage(bg, 0, 0);
      const hoverPad = map.pads.findIndex(([px, py]) => Math.hypot(px - mouse.x, py - mouse.y) < 24);
      map.pads.forEach(([x, y], i) => { if (!towers.some((t) => t.pad === i)) drawPad(ctx, x, y, i === hoverPad || (sel && sel.kind === 'pad' && sel.i === i)); });
      // menzil göstergesi
      const showRange = (x, y, r, col) => { ctx.fillStyle = col + '22'; ctx.strokeStyle = col + 'aa'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y - 10, r, 0, 7); ctx.fill(); ctx.stroke(); };
      if (sel && sel.kind === 'tower') showRange(sel.t.x, sel.t.y, TOWERS[sel.t.type].range[sel.t.lvl], TOWERS[sel.t.type].color);
      const hovT = towerAt(mouse.x, mouse.y);
      if (hovT && (!sel || sel.t !== hovT)) showRange(hovT.x, hovT.y, TOWERS[hovT.type].range[hovT.lvl], '#ffffff');
      // y sıralı çizim
      const list = [];
      for (const t of towers) list.push({ y: t.y, f: () => drawTower(ctx, t, time) });
      for (const e of enemies) list.push({ y: e.y, f: () => drawEnemy(ctx, e, time) });
      list.sort((a, b) => a.y - b.y).forEach((o) => o.f());
      // mermiler
      for (const s of shots) {
        if (s.kind === 'arrow') {
          ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.a || 0);
          ctx.strokeStyle = '#e8d0a0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(4, 0); ctx.stroke();
          ctx.fillStyle = '#ccc'; ctx.beginPath(); ctx.moveTo(7, 0); ctx.lineTo(3, -2.5); ctx.lineTo(3, 2.5); ctx.fill();
          ctx.restore();
        } else if (s.kind === 'ball') {
          const k = s.t / s.dur, x = RG.lerp(s.sx, s.tx, k), y = RG.lerp(s.sy, s.ty, k) - Math.sin(k * Math.PI) * 70;
          ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(RG.lerp(s.sx, s.tx, k), RG.lerp(s.sy, s.ty, k) + 4, 5, 2.5, 0, 0, 7); ctx.fill();
          ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(x, y, 5.5, 0, 7); ctx.fill();
        } else {
          ctx.save(); ctx.shadowColor = '#b26bff'; ctx.shadowBlur = 12;
          ctx.fillStyle = '#e0c0ff'; ctx.beginPath(); ctx.arc(s.x, s.y, 4.5, 0, 7); ctx.fill();
          ctx.restore();
          parts.list.push({ x: s.x, y: s.y, vx: 0, vy: 0, life: 0.2, max: 0.2, size: 4, color: '#b26bff', g: 0, drag: 0, square: false });
        }
      }
      for (const m of meteors) {
        const k = 1 - m.t / 0.7;
        ctx.strokeStyle = 'rgba(255,90,20,.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(m.x, m.y, 75, 0, 7); ctx.stroke();
        const mx = m.x - 200 * (1 - k), my = m.y - 400 * (1 - k);
        ctx.fillStyle = '#ff8a1f'; ctx.beginPath(); ctx.arc(mx, my, 14, 0, 7); ctx.fill();
        ctx.fillStyle = '#ffe94a'; ctx.beginPath(); ctx.arc(mx, my, 8, 0, 7); ctx.fill();
      }
      parts.draw(ctx);
      for (const f of floats) { ctx.globalAlpha = Math.min(1, f.life * 2); RG.text(ctx, f.txt, f.x, f.y, { size: 13, color: f.col }); }
      ctx.globalAlpha = 1;
      // meteor hedefleme
      if (meteorAim) {
        ctx.strokeStyle = '#ff8a1f'; ctx.lineWidth = 2; ctx.setLineDash([6, 6]);
        ctx.beginPath(); ctx.arc(mouse.x, mouse.y, 75, 0, 7); ctx.stroke(); ctx.setLineDash([]);
        RG.text(ctx, 'Meteor için bir yere tıkla (sağ tık: iptal)', 480, 70, { size: 14, color: '#ff8a1f' });
      }
      ctx.restore();
      // seçim menüsü
      for (const b of menuButtons()) {
        const hov = Math.hypot(b.x - mouse.x, b.y - mouse.y) < 20;
        const can = b.act === 'sell' || gold >= b.cost;
        ctx.fillStyle = 'rgba(5,3,15,.88)'; ctx.beginPath(); ctx.arc(b.x, b.y, 20, 0, 7); ctx.fill();
        const col = b.act === 'build' ? TOWERS[b.type].color : b.act === 'up' ? '#ffe94a' : '#ff3b3b';
        ctx.strokeStyle = can ? col : '#555'; ctx.lineWidth = hov ? 3 : 2; ctx.stroke();
        ctx.globalAlpha = can ? 1 : 0.45;
        if (b.act === 'build') {
          const icon = { archer: '➶', cannon: '●', mage: '✦' }[b.type];
          RG.text(ctx, icon, b.x, b.y - 3, { size: 16, color: col, shadow: false });
          if (hov && sel && sel.kind === 'pad') { const [px, py] = map.pads[sel.i]; ctx.strokeStyle = col + '88'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(px, py - 10, TOWERS[b.type].range[0], 0, 7); ctx.stroke(); }
        } else RG.text(ctx, b.act === 'up' ? '▲' : '$', b.x, b.y - 3, { size: 16, color: col, shadow: false });
        RG.text(ctx, String(b.cost), b.x, b.y + 11, { size: 10, color: '#ffe94a', shadow: false });
        ctx.globalAlpha = 1;
        if (hov) {
          let tip;
          if (b.act === 'build') tip = TOWERS[b.type].name + ' • ' + TOWERS[b.type].desc;
          else if (b.act === 'up') { const t = sel.t, T = TOWERS[t.type]; tip = 'Seviye ' + (t.lvl + 2) + ': hasar ' + T.dmg[t.lvl] + '→' + T.dmg[t.lvl + 1] + (t.lvl + 1 === 2 ? (t.type === 'archer' ? ' • çift ok' : t.type === 'mage' ? ' • zincir büyü' : ' • dev gülle') : ''); }
          else tip = 'Sat: ' + b.cost + ' altın geri al';
          const tw = Math.max(120, tip.length * 7.4);
          const tx = RG.clamp(b.x, tw / 2 + 6, W - tw / 2 - 6), ty = b.y > 80 ? b.y - 36 : b.y + 36;
          ctx.fillStyle = 'rgba(5,3,15,.92)'; ctx.fillRect(tx - tw / 2, ty - 11, tw, 22);
          RG.text(ctx, tip, tx, ty, { size: 11, color: '#fff', shadow: false });
        }
      }
      drawHud(ctx);
    }
    function drawHud(ctx) {
      ctx.fillStyle = 'rgba(5,3,15,.78)'; ctx.fillRect(0, 0, W, 34);
      RG.text(ctx, '♥ ' + lives, 20, 17, { size: 17, color: lives > maxLives * 0.4 ? '#ff5a7a' : '#ff3b3b', align: 'left' });
      RG.text(ctx, '◉ ' + gold, 110, 17, { size: 17, color: '#ffe94a', align: 'left' });
      RG.text(ctx, 'DALGA ' + wave + '/10', 480, 17, { size: 16, color: '#fff' });
      RG.text(ctx, map.name.toUpperCase() + (hard ? ' • ZOR' : ''), W - 14, 17, { size: 12, color: hard ? '#ff3b3b' : '#8f87bd', align: 'right', shadow: false });
      // alt düğmeler
      const btn = (b, txt, col, on, sub) => {
        const hov = inBox(b, mouse.x, mouse.y);
        ctx.fillStyle = on ? (hov ? 'rgba(40,30,80,.95)' : 'rgba(5,3,15,.85)') : 'rgba(5,3,15,.6)';
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.strokeStyle = on ? col : '#3a2c74'; ctx.lineWidth = 2; ctx.strokeRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2);
        RG.text(ctx, txt, b.x + b.w / 2, b.y + (sub ? 13 : b.h / 2), { size: 12, color: on ? col : '#555', shadow: false });
        if (sub) RG.text(ctx, sub, b.x + b.w / 2, b.y + 27, { size: 10, color: '#8f87bd', shadow: false });
      };
      const canCall = !waveRunning && wave < 10;
      btn(UI.wave, wave === 0 ? '▶ BAŞLAT (Space)' : canCall ? '▶ DALGAYI ÇAĞIR' : 'DALGA SÜRÜYOR', '#39ff88', canCall, canCall ? (wave === 0 ? Math.ceil(nextT) + ' sn sonra otomatik' : '+' + Math.floor(nextT) + ' altın • ' + Math.ceil(nextT) + ' sn') : (spawnList.length + enemies.length) + ' düşman');
      btn(UI.speed, speed === 2 ? '▶▶ x2' : '▶ x1', '#00f0ff', true, 'F');
      btn(UI.meteor, meteorCd > 0 ? 'METEOR ' + Math.ceil(meteorCd) + ' sn' : '☄ METEOR (M)', '#ff8a1f', meteorCd <= 0, null);
      if (meteorCd > 0) { ctx.fillStyle = 'rgba(255,138,31,.35)'; ctx.fillRect(UI.meteor.x + 2, UI.meteor.y + UI.meteor.h - 5, (UI.meteor.w - 4) * (1 - meteorCd / METEOR_CD), 3); }
      if (wave === 0 && !sel) RG.text(ctx, 'Boş kule yerlerine tıklayıp kule kur, sonra dalgayı başlat.', 480, 60, { size: 14, color: '#fff' });
      if (banner) {
        const a = Math.min(1, banner.t * 4, (2.2 - banner.t) * 2);
        ctx.globalAlpha = Math.max(0, a);
        RG.text(ctx, banner.txt, 480, 110, { size: 34, color: '#ffe94a', glow: '#ff8a1f' });
        ctx.globalAlpha = 1;
      }
      if (state !== 'play') {
        ctx.fillStyle = 'rgba(0,0,0,' + Math.min(0.7, stateT) + ')'; ctx.fillRect(0, 0, W, H);
        if (state === 'win') {
          RG.text(ctx, 'KALE KURTULDU!', 480, 180, { size: 44, color: '#39ff88', glow: '#39ff88' });
          for (let i = 0; i < 3; i++) RG.text(ctx, '★', 430 + i * 50, 245, { size: 44, color: i < resStars ? '#ffe94a' : '#333', glow: i < resStars ? '#ffe94a' : null });
          RG.text(ctx, 'Kalan can: ' + lives + '/' + maxLives + '   •   Öldürülen: ' + kills, 480, 292, { size: 14, color: '#8f87bd' });
          const next = !hard && mapIdx < MAPS.length - 1;
          RG.text(ctx, next ? 'Tıkla: sonraki harita (' + MAPS[mapIdx + 1].name + ')' : 'Tıkla: tekrar oyna', 480, 330, { size: 15, color: '#00f0ff' });
          if (!hard) RG.text(ctx, 'Bu haritanın ZOR modu açıldı (☰ Mod)', 480, 356, { size: 12, color: '#ff3b3b' });
        } else {
          RG.text(ctx, 'KALE DÜŞTÜ', 480, 200, { size: 44, color: '#ff3b3b', glow: '#ff3b3b' });
          RG.text(ctx, 'Dalga ' + wave + '/10   •   Öldürülen: ' + kills, 480, 250, { size: 15, color: '#8f87bd' });
          RG.text(ctx, 'Tıkla: tekrar dene', 480, 300, { size: 15, color: '#00f0ff' });
        }
      }
    }

    return { update, draw, destroy() { mouse.destroy(); } };
  }

  Portal.register('kule-savunma', {
    controls: [['Fare', 'Kur / Yükselt / Sat'], ['1 2 3', 'Kule'], ['U / S', 'Yükselt / Sat'], ['Space', 'Dalga'], ['F', 'Hız'], ['M', 'Meteor']],
    // Dokunmatik: tüm düğmeler oyun alanında; dokunmak tıklamakla aynı (ek tuş gerekmez)
    touch: { tap: false },
    modes(save) {
      const un = save.unlocked || 1, st = save.stars || {};
      const list = [];
      MAPS.forEach((m, i) => {
        const sn = st['s' + i + 'n'] || 0, sz = st['s' + i + 'z'] || 0;
        list.push({ id: 'm' + i + '-n', label: (i + 1) + '. ' + m.name, sub: i + 1 > un ? 'Önceki haritayı bitir' : sn ? '★'.repeat(sn) + '☆'.repeat(3 - sn) + ' • 10 dalga' : '10 dalga', locked: i + 1 > un });
        list.push({ id: 'm' + i + '-z', label: (i + 1) + '. ' + m.name + ' (ZOR)', sub: !sn ? 'Normali bitirince açılır' : sz ? '★'.repeat(sz) + '☆'.repeat(3 - sz) : 'Daha güçlü düşman, 12 can', locked: !sn });
      });
      return list;
    },
    stat(save) {
      const st = save.stars || {}; let n = 0; for (const k in st) n += st[k];
      return save.unlocked ? 'Harita ' + Math.min(save.unlocked, MAPS.length) + '/' + MAPS.length + ' • ★' + n + '/' + MAPS.length * 6 : '';
    },
    cover, create,
  });
})();
