/* ==========================================================
   ZOMBİ KUŞATMASI  (üstten görünüm hayatta kalma, 1P / 2P co-op)
   1. Oyuncu: WASD hareket, Space ateş, Q silah değiştir
   2. Oyuncu: Ok tuşları hareket, Enter ateş, Sağ Shift silah değiştir
   - Sonsuz dalga; her 5 dalgada yeni bölgeye geçilir (4 bölge, döngü).
   - Her bölge başı bir kayıt noktasıdır: oradan devam edebilirsin.
   - Zombilerden silah sandıkları düşer: pompalı, makineli, varil bombası,
     roketatar, alev silahı ve ilk yardım.
   - Hızlı öldürmeler kombo çarpanını yükseltir (x10'a kadar).
   ========================================================== */
(function () {
  'use strict';
  const W = 960, H = 540, CELL = 20, GW = 48, GH = 27, WALL = 16, GAP = 72;
  const PR = 11; // oyuncu yarıçapı

  /* ---------------- Ses ---------------- */
  const lastSnd = {};
  function snd(name, fn, gap) {
    const S = RG.sound;
    if (!S.ac || S.muted) return;
    const now = performance.now();
    if (lastSnd[name] && now - lastSnd[name] < (gap || 30)) return;
    lastSnd[name] = now;
    try { fn(S); } catch (e) { /* ses hatası oyunu durdurmasın */ }
  }
  const SND = {
    pistol: () => snd('pistol', (s) => { s.noise({ dur: 0.09, f0: 3200, f1: 500, vol: 0.22 }); s.tone({ type: 'square', f0: 520, f1: 110, dur: 0.07, vol: 0.07 }); }),
    smg: () => snd('smg', (s) => { s.noise({ dur: 0.05, f0: 4200, f1: 900, vol: 0.15 }); s.tone({ type: 'square', f0: 300, f1: 90, dur: 0.04, vol: 0.05 }); }, 40),
    shotgun: () => snd('shotgun', (s) => { s.noise({ dur: 0.32, f0: 2400, f1: 140, vol: 0.5 }); s.tone({ type: 'sine', f0: 170, f1: 40, dur: 0.25, vol: 0.35 }); s.noise({ delay: 0.3, dur: 0.05, f0: 3000, vol: 0.12, filter: 'highpass' }); s.noise({ delay: 0.4, dur: 0.05, f0: 2600, vol: 0.1, filter: 'highpass' }); }),
    rocket: () => snd('rocket', (s) => { s.noise({ dur: 0.45, f0: 500, f1: 2500, vol: 0.25, filter: 'bandpass' }); s.tone({ type: 'sawtooth', f0: 120, f1: 300, dur: 0.3, vol: 0.08 }); }),
    flame: () => snd('flame', (s) => s.noise({ dur: 0.14, f0: 900, f1: 400, vol: 0.12, filter: 'bandpass' }), 70),
    groan: () => snd('groan', (s) => { const f = RG.rand(65, 105); s.tone({ type: 'sawtooth', f0: f, f1: f * 0.65, dur: 0.8, vol: 0.045, attack: 0.2 }); s.noise({ dur: 0.5, f0: 400, f1: 150, vol: 0.04 }); }, 500),
    roar: () => snd('roar', (s) => { s.tone({ type: 'sawtooth', f0: 90, f1: 45, dur: 1.1, vol: 0.16, attack: 0.1 }); s.noise({ dur: 1, f0: 700, f1: 120, vol: 0.2 }); }, 800),
    splat: () => snd('splat', (s) => { s.noise({ dur: 0.14, f0: 800, f1: 180, vol: 0.2 }); s.tone({ type: 'sine', f0: 140, f1: 60, dur: 0.1, vol: 0.12 }); }, 40),
    hurt: () => snd('hurt', (s) => { s.tone({ type: 'square', f0: 240, f1: 100, dur: 0.16, vol: 0.12 }); s.noise({ dur: 0.1, f0: 900, vol: 0.15 }); }, 120),
    spit: () => snd('spit', (s) => s.noise({ dur: 0.2, f0: 400, f1: 1600, vol: 0.12, filter: 'bandpass' })),
    empty: () => snd('empty', (s) => s.tone({ type: 'square', f0: 1500, dur: 0.03, vol: 0.06 }), 150),
    place: () => snd('place', (s) => { s.tone({ type: 'sine', f0: 140, f1: 90, dur: 0.12, vol: 0.25 }); s.noise({ dur: 0.08, f0: 600, vol: 0.12 }); }),
    alarm: () => snd('alarm', (s) => [0, 0.25, 0.5].forEach((d) => { s.tone({ type: 'sawtooth', f0: 440, f1: 660, dur: 0.2, vol: 0.08, delay: d }); })),
  };

  /* ---------------- Silahlar ---------------- */
  const WEAP = {
    pistol: { name: 'TABANCA', rate: 0.25, dmg: 1.3, spread: 0.03, range: 430, pellets: 1, knock: 70, color: '#ffe94a', snd: 'pistol', shake: 1.5, gun: 12 },
    shotgun: { name: 'POMPALI', rate: 0.68, dmg: 0.9, spread: 0.32, range: 250, pellets: 8, knock: 170, color: '#ff8a1f', snd: 'shotgun', shake: 6, give: 28, gun: 18 },
    smg: { name: 'MAKİNELİ', rate: 0.072, dmg: 0.72, spread: 0.09, range: 440, pellets: 1, knock: 45, color: '#00f0ff', snd: 'smg', shake: 1.2, give: 180, gun: 16 },
    barrel: { name: 'VARİL BOMBASI', rate: 0.45, color: '#ff3b3b', give: 4, gun: 0 },
    rocket: { name: 'ROKETATAR', rate: 0.9, color: '#ff2bd6', give: 8, gun: 22 },
    flame: { name: 'ALEV SİLAHI', rate: 0.035, color: '#ff6a1f', give: 260, gun: 18 },
  };
  const ORDER = ['pistol', 'shotgun', 'smg', 'flame', 'rocket', 'barrel'];

  /* ---------------- Zombi türleri ---------------- */
  const ZT = {
    walker: { r: 11, sp: [34, 50], hp: 3, dmg: 10, score: 10, col: '#4d7a35', skin: '#86b061', eye: '#ff3030' },
    runner: { r: 9, sp: [95, 115], hp: 1.8, dmg: 7, score: 15, col: '#7a6a2f', skin: '#c2b06a', eye: '#ffb030' },
    fat: { r: 17, sp: [24, 30], hp: 12, dmg: 18, score: 35, col: '#46622a', skin: '#98b44e', eye: '#ff3030', boom: true },
    spitter: { r: 11, sp: [40, 48], hp: 4.5, dmg: 8, score: 25, col: '#245f50', skin: '#5fd0a0', eye: '#7dff5a', ranged: true },
    brute: { r: 24, sp: [44, 48], hp: 85, dmg: 30, score: 300, col: '#5e2f2f', skin: '#a8695a', eye: '#ff8a1f', boss: true },
  };

  /* ---------------- Bölgeler ---------------- */
  function border(gaps) {
    // gaps: [['top', x], ['left', y] ...]
    const out = [];
    const sides = { top: [], bottom: [], left: [], right: [] };
    for (const [s, at] of gaps) sides[s].push(at);
    for (const s of ['top', 'bottom']) {
      const g = sides[s].sort((a, b) => a - b);
      let x = 0;
      for (const at of g) { out.push({ x, y: s === 'top' ? 0 : H - WALL, w: at - GAP / 2 - x, h: WALL, kind: 'border' }); x = at + GAP / 2; }
      out.push({ x, y: s === 'top' ? 0 : H - WALL, w: W - x, h: WALL, kind: 'border' });
    }
    for (const s of ['left', 'right']) {
      const g = sides[s].sort((a, b) => a - b);
      let y = 0;
      for (const at of g) { out.push({ x: s === 'left' ? 0 : W - WALL, y, w: WALL, h: at - GAP / 2 - y, kind: 'border' }); y = at + GAP / 2; }
      out.push({ x: s === 'left' ? 0 : W - WALL, y, w: WALL, h: H - y, kind: 'border' });
    }
    return out.filter((r) => r.w > 0 && r.h > 0);
  }

  const MAPS = [
    {
      name: 'TERK EDİLMİŞ BENZİNLİK', floor: 'asphalt', dark: 0.72,
      gaps: [['top', 250], ['top', 710], ['bottom', 470], ['left', 300], ['right', 250]],
      spawn: [[430, 290], [530, 290]],
      lamps: [[480, 120], [110, 480], [860, 60]],
      obs: [
        { x: 700, y: 340, w: 210, h: 150, kind: 'building', label: 'MARKET' },
        { x: 360, y: 150, w: 240, h: 34, kind: 'pumps' },
        { x: 130, y: 110, w: 96, h: 46, kind: 'car', color: '#8a2a2a', rot: 0 },
        { x: 200, y: 370, w: 46, h: 96, kind: 'car', color: '#2a4f8a', rot: 1 },
        { x: 560, y: 430, w: 54, h: 32, kind: 'dumpster' },
        { x: 800, y: 110, w: 38, h: 38, kind: 'crate' },
        { x: 842, y: 120, w: 30, h: 30, kind: 'crate' },
        { x: 330, y: 300, w: 32, h: 32, kind: 'crate' },
        { x: 600, y: 260, w: 14, h: 80, kind: 'barricade' },
      ],
    },
    {
      name: 'KASABA MEYDANI', floor: 'cobble', dark: 0.76,
      gaps: [['left', 140], ['left', 400], ['right', 140], ['right', 400], ['top', 480], ['bottom', 480]],
      spawn: [[450, 180], [510, 180]],
      lamps: [[220, 270], [740, 270], [480, 470]],
      obs: [
        { x: 425, y: 225, w: 110, h: 110, kind: 'fountain' },
        { x: 240, y: 140, w: 74, h: 20, kind: 'bench' },
        { x: 646, y: 140, w: 74, h: 20, kind: 'bench' },
        { x: 240, y: 390, w: 74, h: 20, kind: 'bench' },
        { x: 646, y: 390, w: 74, h: 20, kind: 'bench' },
        { x: 110, y: 250, w: 38, h: 38, kind: 'tree' },
        { x: 812, y: 250, w: 38, h: 38, kind: 'tree' },
        { x: 600, y: 462, w: 160, h: 48, kind: 'bus' },
        { x: 100, y: 440, w: 64, h: 54, kind: 'kiosk' },
        { x: 820, y: 50, w: 70, h: 40, kind: 'car', color: '#7a7a2a', rot: 0 },
        { x: 150, y: 46, w: 36, h: 36, kind: 'crate' },
      ],
    },
    {
      name: 'HASTANE BAHÇESİ', floor: 'tile', dark: 0.78,
      gaps: [['top', 160], ['top', 800], ['bottom', 160], ['bottom', 800], ['left', 270], ['right', 270]],
      spawn: [[455, 270], [505, 270]],
      lamps: [[480, 270], [160, 120], [800, 420]],
      obs: [
        { x: 290, y: 110, w: 16, h: 130, kind: 'wall' },
        { x: 290, y: 110, w: 130, h: 16, kind: 'wall' },
        { x: 654, y: 300, w: 16, h: 130, kind: 'wall' },
        { x: 540, y: 414, w: 130, h: 16, kind: 'wall' },
        { x: 690, y: 100, w: 118, h: 50, kind: 'ambulance' },
        { x: 170, y: 390, w: 64, h: 26, kind: 'gurney' },
        { x: 400, y: 190, w: 64, h: 26, kind: 'gurney' },
        { x: 110, y: 160, w: 100, h: 24, kind: 'hedge' },
        { x: 750, y: 400, w: 100, h: 24, kind: 'hedge' },
        { x: 470, y: 400, w: 36, h: 36, kind: 'crate' },
      ],
    },
    {
      name: 'ASKERİ ÜS', floor: 'dirt', dark: 0.8,
      gaps: [['top', 120], ['top', 480], ['top', 840], ['bottom', 300], ['bottom', 660], ['left', 270], ['right', 270]],
      spawn: [[450, 290], [510, 290]],
      lamps: [[480, 110], [140, 440], [820, 440]],
      obs: [
        { x: 200, y: 120, w: 150, h: 40, kind: 'sandbag' },
        { x: 610, y: 120, w: 150, h: 40, kind: 'sandbag' },
        { x: 120, y: 330, w: 40, h: 120, kind: 'sandbag' },
        { x: 800, y: 330, w: 40, h: 120, kind: 'sandbag' },
        { x: 400, y: 380, w: 160, h: 70, kind: 'truck' },
        { x: 290, y: 230, w: 44, h: 44, kind: 'crate' },
        { x: 626, y: 230, w: 44, h: 44, kind: 'crate' },
        { x: 700, y: 470, w: 60, h: 30, kind: 'dumpster' },
      ],
    },
  ];
  for (const m of MAPS) m.walls = border(m.gaps).concat(m.obs);

  /* ---------------- Geometri ---------------- */
  function circleRect(c, r, o) {
    const cx = RG.clamp(c.x, o.x, o.x + o.w), cy = RG.clamp(c.y, o.y, o.y + o.h);
    const dx = c.x - cx, dy = c.y - cy, d2 = dx * dx + dy * dy;
    if (d2 >= r * r) return false;
    if (d2 === 0) { // merkez dikdörtgenin içinde: en yakın kenara it
      const l = c.x - o.x, rr = o.x + o.w - c.x, t = c.y - o.y, b = o.y + o.h - c.y, m = Math.min(l, rr, t, b);
      if (m === l) c.x = o.x - r; else if (m === rr) c.x = o.x + o.w + r; else if (m === t) c.y = o.y - r; else c.y = o.y + o.h + r;
      return true;
    }
    const d = Math.sqrt(d2);
    c.x += (dx / d) * (r - d); c.y += (dy / d) * (r - d);
    return true;
  }
  function rayRect(ox, oy, dx, dy, o) {
    let tmin = 0, tmax = 1e9;
    if (Math.abs(dx) < 1e-9) { if (ox < o.x || ox > o.x + o.w) return Infinity; }
    else { let t1 = (o.x - ox) / dx, t2 = (o.x + o.w - ox) / dx; if (t1 > t2) [t1, t2] = [t2, t1]; tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2); }
    if (Math.abs(dy) < 1e-9) { if (oy < o.y || oy > o.y + o.h) return Infinity; }
    else { let t1 = (o.y - oy) / dy, t2 = (o.y + o.h - oy) / dy; if (t1 > t2) [t1, t2] = [t2, t1]; tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2); }
    return tmax >= tmin ? tmin : Infinity;
  }
  function rayCircle(ox, oy, dx, dy, cx, cy, r) {
    const fx = cx - ox, fy = cy - oy, t = fx * dx + fy * dy;
    if (t < -r) return Infinity;
    const p2 = fx * fx + fy * fy - t * t;
    if (p2 > r * r) return Infinity;
    return Math.max(0, t - Math.sqrt(r * r - p2));
  }

  /* ---------------- Zemin çizimi (önceden) ---------------- */
  function seeded(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

  function drawObstacle(g, o, t) {
    const sh = 'rgba(0,0,0,.45)';
    g.fillStyle = sh; g.fillRect(o.x + 5, o.y + 6, o.w, o.h);
    switch (o.kind) {
      case 'border':
        g.fillStyle = '#26213a'; g.fillRect(o.x, o.y, o.w, o.h);
        g.fillStyle = '#3a3358';
        for (let x = o.x; x < o.x + o.w; x += 24) g.fillRect(x + 1, o.y + 1, 22, Math.min(6, o.h - 2));
        if (o.h > o.w) for (let y = o.y; y < o.y + o.h; y += 24) g.fillRect(o.x + 1, y + 1, Math.min(6, o.w - 2), 22);
        break;
      case 'building':
        g.fillStyle = '#2c2a3e'; g.fillRect(o.x, o.y, o.w, o.h);
        g.fillStyle = '#3b3852'; g.fillRect(o.x + 8, o.y + 8, o.w - 16, o.h - 16);
        g.fillStyle = '#4a4666'; for (let i = 0; i < 4; i++) g.fillRect(o.x + 20 + i * 45, o.y + 30, 26, 18);
        g.fillStyle = '#1b1a28'; g.fillRect(o.x + o.w / 2 - 70, o.y + o.h - 34, 140, 22);
        RG.text(g, o.label || '', o.x + o.w / 2, o.y + o.h - 23, { size: 14, color: '#ff2bd6', shadow: false, glow: '#ff2bd6' });
        break;
      case 'pumps':
        g.fillStyle = '#3d3d46'; g.fillRect(o.x, o.y, o.w, o.h);
        g.fillStyle = '#ffe94a'; for (let x = o.x; x < o.x + o.w; x += 20) g.fillRect(x, o.y, 10, 4);
        for (let i = 0; i < 3; i++) {
          const px = o.x + 30 + i * 80;
          g.fillStyle = '#c62f2f'; g.fillRect(px, o.y + 6, 26, 22);
          g.fillStyle = '#eee'; g.fillRect(px + 5, o.y + 10, 16, 7);
        }
        break;
      case 'car': case 'ambulance': case 'bus': case 'truck': {
        const col = o.kind === 'ambulance' ? '#e8e8ee' : o.kind === 'bus' ? '#d8a020' : o.kind === 'truck' ? '#4a5a2e' : o.color;
        const vert = o.h > o.w;
        g.fillStyle = col; roundRect(g, o.x, o.y, o.w, o.h, 8); g.fill();
        g.fillStyle = 'rgba(0,0,0,.25)'; roundRect(g, o.x + 4, o.y + 4, o.w - 8, o.h - 8, 6); g.fill();
        g.fillStyle = '#6fa8c8';
        if (vert) { g.fillRect(o.x + 6, o.y + 14, o.w - 12, 14); g.fillRect(o.x + 6, o.y + o.h - 24, o.w - 12, 10); }
        else { g.fillRect(o.x + o.w - 28, o.y + 6, 14, o.h - 12); g.fillRect(o.x + 12, o.y + 6, 10, o.h - 12); }
        if (o.kind === 'ambulance') { g.fillStyle = '#e02a2a'; g.fillRect(o.x + o.w / 2 - 14, o.y + o.h / 2 - 4, 28, 8); g.fillRect(o.x + o.w / 2 - 4, o.y + o.h / 2 - 14, 8, 28); }
        if (o.kind === 'bus') { g.fillStyle = '#6fa8c8'; for (let x = o.x + 30; x < o.x + o.w - 30; x += 22) g.fillRect(x, o.y + 4, 14, 6); }
        if (o.kind === 'truck') { g.fillStyle = '#39462a'; g.fillRect(o.x + 40, o.y + 6, o.w - 46, o.h - 12); g.strokeStyle = '#2a331f'; g.lineWidth = 2; for (let x = o.x + 50; x < o.x + o.w - 6; x += 16) { g.beginPath(); g.moveTo(x, o.y + 6); g.lineTo(x, o.y + o.h - 6); g.stroke(); } }
        if (o.kind === 'car') { g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(o.x + 3, o.y + 3, vert ? 4 : o.w - 6, vert ? o.h - 6 : 4); }
        break;
      }
      case 'dumpster':
        g.fillStyle = '#2f5a3a'; g.fillRect(o.x, o.y, o.w, o.h);
        g.fillStyle = '#244630'; g.fillRect(o.x + 3, o.y + 3, o.w - 6, o.h / 2 - 3);
        break;
      case 'crate':
        g.fillStyle = '#7a5530'; g.fillRect(o.x, o.y, o.w, o.h);
        g.strokeStyle = '#4e3418'; g.lineWidth = 3; g.strokeRect(o.x + 2, o.y + 2, o.w - 4, o.h - 4);
        g.beginPath(); g.moveTo(o.x + 3, o.y + 3); g.lineTo(o.x + o.w - 3, o.y + o.h - 3); g.stroke();
        break;
      case 'barricade':
        for (let y = o.y; y < o.y + o.h; y += 16) { g.fillStyle = ((y - o.y) / 16) % 2 ? '#ffe94a' : '#222'; g.fillRect(o.x, y, o.w, 16); }
        break;
      case 'fountain':
        g.fillStyle = '#4a4d63'; g.beginPath(); g.arc(o.x + o.w / 2, o.y + o.h / 2, o.w / 2, 0, 7); g.fill();
        g.fillStyle = '#1d4a6a'; g.beginPath(); g.arc(o.x + o.w / 2, o.y + o.h / 2, o.w / 2 - 10, 0, 7); g.fill();
        g.fillStyle = '#5a5d73'; g.beginPath(); g.arc(o.x + o.w / 2, o.y + o.h / 2, 14, 0, 7); g.fill();
        break;
      case 'bench':
        g.fillStyle = '#6b4526'; g.fillRect(o.x, o.y, o.w, o.h);
        g.fillStyle = '#80542f'; for (let x = o.x; x < o.x + o.w; x += 8) g.fillRect(x, o.y + 2, 6, o.h - 4);
        break;
      case 'tree':
        g.fillStyle = '#4a3220'; g.fillRect(o.x + o.w / 2 - 6, o.y + o.h / 2 - 6, 12, 12);
        g.fillStyle = '#1e4a26'; g.beginPath(); g.arc(o.x + o.w / 2, o.y + o.h / 2, o.w * 0.85, 0, 7); g.fill();
        g.fillStyle = '#2a6234'; g.beginPath(); g.arc(o.x + o.w / 2 - 6, o.y + o.h / 2 - 6, o.w * 0.5, 0, 7); g.fill();
        break;
      case 'kiosk':
        g.fillStyle = '#3d2a52'; g.fillRect(o.x, o.y, o.w, o.h);
        for (let x = o.x; x < o.x + o.w; x += 12) { g.fillStyle = ((x - o.x) / 12) % 2 ? '#ff2bd6' : '#eee'; g.fillRect(x, o.y, 12, 12); }
        break;
      case 'wall':
        g.fillStyle = '#8a8aa0'; g.fillRect(o.x, o.y, o.w, o.h);
        g.fillStyle = '#a5a5bb'; g.fillRect(o.x, o.y, o.w, 3);
        break;
      case 'gurney':
        g.fillStyle = '#b8bcc8'; g.fillRect(o.x, o.y, o.w, o.h);
        g.fillStyle = '#6a9ac8'; g.fillRect(o.x + 4, o.y + 4, o.w - 20, o.h - 8);
        g.fillStyle = '#eee'; g.fillRect(o.x + o.w - 16, o.y + 4, 12, o.h - 8);
        break;
      case 'hedge':
        g.fillStyle = '#1f4a22'; g.fillRect(o.x, o.y, o.w, o.h);
        g.fillStyle = '#2d6630'; for (let x = o.x; x < o.x + o.w; x += 12) { g.beginPath(); g.arc(x + 6, o.y + o.h / 2, 9, 0, 7); g.fill(); }
        break;
      case 'sandbag':
        g.fillStyle = '#8a7a52';
        for (let y = o.y; y < o.y + o.h; y += 14) for (let x = o.x + ((y - o.y) / 14 % 2) * 10; x < o.x + o.w; x += 20) { roundRect(g, x, y, Math.min(19, o.x + o.w - x), Math.min(13, o.y + o.h - y), 5); g.fill(); }
        g.strokeStyle = '#5e5236'; g.lineWidth = 1; g.strokeRect(o.x + 0.5, o.y + 0.5, o.w - 1, o.h - 1);
        break;
      default:
        g.fillStyle = '#444'; g.fillRect(o.x, o.y, o.w, o.h);
    }
  }
  function roundRect(g, x, y, w, h, r) {
    g.beginPath(); g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
    g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h); g.lineTo(x + r, y + h);
    g.quadraticCurveTo(x, y + h, x, y + h - r); g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath();
  }

  function renderFloor(map) {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    const rnd = seeded(map.name.length * 977 + 13);
    const base = { asphalt: '#26262c', cobble: '#2a2730', tile: '#2a3036', dirt: '#2e2a20' }[map.floor];
    g.fillStyle = base; g.fillRect(0, 0, W, H);
    if (map.floor === 'asphalt') {
      for (let i = 0; i < 2600; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.12)'; g.fillRect(rnd() * W, rnd() * H, 2, 2); }
      g.fillStyle = 'rgba(255,233,74,.35)';
      for (let x = 40; x < 340; x += 70) g.fillRect(x, 230, 40, 5);
      g.fillStyle = 'rgba(255,255,255,.18)';
      for (let i = 0; i < 6; i++) g.fillRect(60 + i * 50, 470, 4, 50);
      for (let i = 0; i < 9; i++) { g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1; g.beginPath(); let x = rnd() * W, y = rnd() * H; g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += rnd() * 40 - 20; y += rnd() * 40 - 20; g.lineTo(x, y); } g.stroke(); }
    } else if (map.floor === 'cobble') {
      for (let y = 0; y < H; y += 14) for (let x = (y / 14 % 2) * 9; x < W; x += 18) {
        const v = 40 + Math.floor(rnd() * 14);
        g.fillStyle = 'rgb(' + v + ',' + (v - 4) + ',' + (v + 6) + ')';
        roundRect(g, x + 1, y + 1, 16, 12, 4); g.fill();
      }
    } else if (map.floor === 'tile') {
      for (let y = 0; y < H; y += 30) for (let x = 0; x < W; x += 30) {
        g.fillStyle = ((x + y) / 30) % 2 ? '#2c343a' : '#273036'; g.fillRect(x, y, 30, 30);
      }
      g.fillStyle = 'rgba(40,90,40,.5)';
      for (let i = 0; i < 40; i++) { g.beginPath(); g.arc(rnd() * W, rnd() * H, 6 + rnd() * 20, 0, 7); g.fill(); }
    } else {
      for (let i = 0; i < 3000; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(120,100,60,.12)' : 'rgba(0,0,0,.15)'; g.fillRect(rnd() * W, rnd() * H, 3, 3); }
      g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 8;
      for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(0, 100 + i * 160); g.bezierCurveTo(300, 60 + i * 160, 600, 200 + i * 140, W, 120 + i * 150); g.stroke(); }
    }
    // kapılar (zombi girişleri)
    for (const [s, at] of map.gaps) {
      g.fillStyle = 'rgba(120,0,0,.25)';
      if (s === 'top') g.fillRect(at - GAP / 2, 0, GAP, 30);
      if (s === 'bottom') g.fillRect(at - GAP / 2, H - 30, GAP, 30);
      if (s === 'left') g.fillRect(0, at - GAP / 2, 30, GAP);
      if (s === 'right') g.fillRect(W - 30, at - GAP / 2, 30, GAP);
    }
    for (const o of map.walls) drawObstacle(g, o);
    // lambalar
    for (const [x, y] of map.lamps) { g.fillStyle = '#555'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); g.fillStyle = '#fffbe0'; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); }
    return c;
  }

  /* ---------------- Çizim: karakterler ---------------- */
  function drawPlayer(ctx, p, t) {
    if (!p.alive) {
      ctx.save(); ctx.translate(p.x, p.y);
      ctx.globalAlpha = 0.8;
      ctx.fillStyle = '#5a0b0b'; ctx.beginPath(); ctx.ellipse(0, 0, 18, 12, 0.4, 0, 7); ctx.fill();
      ctx.fillStyle = p.col; ctx.beginPath(); ctx.ellipse(0, 0, 12, 8, 0.4, 0, 7); ctx.fill();
      ctx.restore();
      return;
    }
    const a = Math.atan2(p.fy, p.fx);
    if (p.inv > 0 && Math.floor(t * 20) % 2) return;
    ctx.save(); ctx.translate(p.x, p.y);
    ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.ellipse(3, 5, 14, 11, 0, 0, 7); ctx.fill();
    ctx.rotate(a);
    // bacaklar
    const sw = Math.sin(p.walk) * 5;
    ctx.fillStyle = '#2a2a38';
    ctx.beginPath(); ctx.ellipse(sw, -5, 6, 4, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-sw, 5, 6, 4, 0, 0, 7); ctx.fill();
    // silah
    const w = WEAP[p.cur];
    if (w.gun) {
      ctx.fillStyle = '#1a1a1a'; ctx.fillRect(6, -3, w.gun + 6, 6);
      ctx.fillStyle = w.color; ctx.fillRect(8, -2, 5, 4);
      if (p.cur === 'rocket') { ctx.fillStyle = '#3d4a2a'; ctx.fillRect(-4, -5, w.gun + 12, 10); ctx.fillStyle = '#ff2bd6'; ctx.fillRect(w.gun + 4, -4, 4, 8); }
      if (p.cur === 'flame') { ctx.fillStyle = '#7a2a10'; ctx.beginPath(); ctx.arc(-8, 0, 7, 0, 7); ctx.fill(); }
    } else { ctx.fillStyle = '#b02020'; ctx.beginPath(); ctx.arc(14, 0, 7, 0, 7); ctx.fill(); }
    // kollar
    ctx.fillStyle = p.skin;
    ctx.beginPath(); ctx.arc(10, -5, 3.5, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(10, 5, 3.5, 0, 7); ctx.fill();
    // gövde
    ctx.fillStyle = p.col;
    ctx.beginPath(); ctx.ellipse(0, 0, 8, 12, 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(-6, -2, 4, 4);
    // kafa
    ctx.fillStyle = p.skin; ctx.beginPath(); ctx.arc(1, 0, 6.5, 0, 7); ctx.fill();
    ctx.fillStyle = p.hair; ctx.beginPath(); ctx.arc(-1, 0, 6.5, Math.PI * 0.55, Math.PI * 1.45); ctx.fill();
    ctx.restore();
    if (p.muzzle > 0 && w.gun) {
      const mx = p.x + Math.cos(a) * (w.gun + 16), my = p.y + Math.sin(a) * (w.gun + 16);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = p.cur === 'flame' ? 'rgba(255,120,30,.6)' : 'rgba(255,230,120,.9)';
      ctx.beginPath(); ctx.arc(mx, my, p.cur === 'shotgun' ? 11 : 7, 0, 7); ctx.fill();
      ctx.restore();
    }
  }

  function drawZombie(ctx, z, t) {
    const T = ZT[z.type], r = z.r;
    const a = z.face;
    ctx.save(); ctx.translate(z.x, z.y);
    if (z.enter > 0) ctx.globalAlpha = 0.6;
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(3, 4, r * 1.2, r, 0, 0, 7); ctx.fill();
    ctx.rotate(a);
    const fl = z.flash > 0;
    const sway = Math.sin(z.t * (z.type === 'runner' ? 16 : 7)) * (r * 0.25);
    // kollar (öne uzanmış)
    ctx.fillStyle = fl ? '#fff' : T.skin;
    const armL = z.type === 'brute' ? 1.3 : 1;
    ctx.fillRect(r * 0.2, -r * 0.85 + sway * 0.3, r * 1.1 * armL, r * 0.38);
    ctx.fillRect(r * 0.2, r * 0.47 - sway * 0.3, r * 1.1 * armL, r * 0.38);
    // gövde
    ctx.fillStyle = fl ? '#fff' : T.col;
    ctx.beginPath(); ctx.ellipse(0, 0, r * 0.75, r, 0, 0, 7); ctx.fill();
    if (!fl) {
      ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(-r * 0.5, -r * 0.3, r * 0.4, r * 0.5);
      ctx.fillStyle = 'rgba(120,0,0,.55)'; ctx.beginPath(); ctx.arc(-r * 0.2, r * 0.4, r * 0.25, 0, 7); ctx.fill();
    }
    if (z.type === 'fat' && !fl) { ctx.fillStyle = '#7f9a40'; ctx.beginPath(); ctx.ellipse(r * 0.3, 0, r * 0.55, r * 0.75, 0, 0, 7); ctx.fill(); }
    if (z.type === 'spitter' && !fl) { ctx.fillStyle = 'rgba(125,255,90,' + (0.5 + 0.3 * Math.sin(z.t * 6)) + ')'; ctx.beginPath(); ctx.arc(r * 0.4, 0, r * 0.45, 0, 7); ctx.fill(); }
    if (z.type === 'brute' && !fl) {
      ctx.fillStyle = '#3b1d1d'; ctx.beginPath(); ctx.ellipse(-r * 0.1, -r * 0.7, r * 0.45, r * 0.35, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(-r * 0.1, r * 0.7, r * 0.45, r * 0.35, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#ccc'; for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(-r * 0.5, i * r * 0.4 - 3); ctx.lineTo(-r * 0.95, i * r * 0.4); ctx.lineTo(-r * 0.5, i * r * 0.4 + 3); ctx.fill(); }
    }
    // kafa
    ctx.fillStyle = fl ? '#fff' : T.skin;
    ctx.beginPath(); ctx.arc(r * 0.15, 0, r * 0.55, 0, 7); ctx.fill();
    if (!fl) { ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.arc(-r * 0.05, -r * 0.15, r * 0.25, 0, 7); ctx.fill(); }
    ctx.restore();
    if (z.burn > 0) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(255,' + (90 + Math.floor(Math.random() * 80)) + ',20,.55)';
      ctx.beginPath(); ctx.arc(z.x + RG.rand(-4, 4), z.y + RG.rand(-4, 4), r * 0.9, 0, 7); ctx.fill();
      ctx.restore();
    }
    if (z.type === 'brute' || (z.hp < z.max && z.max >= 8)) {
      const w = r * 2.2;
      ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(z.x - w / 2, z.y - r - 12, w, 5);
      ctx.fillStyle = z.type === 'brute' ? '#ff8a1f' : '#e03030'; ctx.fillRect(z.x - w / 2, z.y - r - 12, w * Math.max(0, z.hp / z.max), 5);
    }
  }
  function drawEyes(ctx, z) {
    const T = ZT[z.type], r = z.r, a = z.face;
    const hx = z.x + Math.cos(a) * r * 0.45, hy = z.y + Math.sin(a) * r * 0.45;
    const px = -Math.sin(a) * r * 0.22, py = Math.cos(a) * r * 0.22;
    ctx.fillStyle = T.eye;
    ctx.globalAlpha = 0.35;
    ctx.beginPath(); ctx.arc(hx + px, hy + py, 3.5, 0, 7); ctx.arc(hx - px, hy - py, 3.5, 0, 7); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillRect(hx + px - 1, hy + py - 1, 2, 2); ctx.fillRect(hx - px - 1, hy - py - 1, 2, 2);
  }

  /* ---------------- Kapak ---------------- */
  function cover(ctx, w, h, t) {
    ctx.save(); ctx.scale(w / 320, h / 200);
    ctx.fillStyle = '#1c1b22'; ctx.fillRect(0, 0, 320, 200);
    for (let i = 0; i < 60; i++) { ctx.fillStyle = 'rgba(255,255,255,.03)'; ctx.fillRect((i * 53) % 320, (i * 97) % 200, 3, 3); }
    ctx.fillStyle = 'rgba(120,0,0,.5)'; ctx.beginPath(); ctx.arc(90, 140, 18, 0, 7); ctx.arc(230, 60, 12, 0, 7); ctx.fill();
    const p = { x: 160, y: 112, fx: Math.cos(t * 0.8), fy: Math.sin(t * 0.8) * 0.4 + 0.1, walk: t * 10, cur: 'shotgun', col: '#00c8ff', skin: '#f1c27d', hair: '#3b2412', alive: true, inv: 0, muzzle: (t * 3 % 1) < 0.12 ? 1 : 0 };
    const l = Math.hypot(p.fx, p.fy); p.fx /= l; p.fy /= l;
    const zs = [];
    for (let i = 0; i < 7; i++) {
      const ang = i / 7 * Math.PI * 2 + t * 0.15;
      const d = 78 - ((t * 10 + i * 9) % 30);
      const z = { type: i === 3 ? 'fat' : i === 5 ? 'runner' : 'walker', x: 160 + Math.cos(ang) * d * 1.5, y: 105 + Math.sin(ang) * d, t: t + i, flash: 0, enter: 0, burn: 0, hp: 1, max: 1 };
      z.r = ZT[z.type].r; z.face = Math.atan2(105 - z.y, 160 - z.x); zs.push(z);
    }
    for (const z of zs) drawZombie(ctx, z, t);
    drawPlayer(ctx, p, t);
    const g = ctx.createRadialGradient(160, 110, 30, 160, 110, 170);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.85)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 320, 200);
    for (const z of zs) drawEyes(ctx, z);
    RG.text(ctx, 'ZOMBİ KUŞATMASI', 160, 180, { size: 22, color: '#ff3b3b', glow: '#ff3b3b' });
    ctx.restore();
  }

  /* ---------------- Oyun ---------------- */
  function create(host) {
    const two = /^2p/.test(host.mode);
    const firstWave = Math.max(1, parseInt(String(host.mode).split('-')[1], 10) || 1);
    const saveKey = two ? '2p' : '1p';
    const save = host.load();
    const parts = new RG.Particles();
    const top = new RG.Particles(); // ışık/alev üst katmanı

    const decal = document.createElement('canvas'); decal.width = W; decal.height = H;
    const dg = decal.getContext('2d');
    const dark = document.createElement('canvas'); dark.width = W; dark.height = H;
    const dk = dark.getContext('2d');

    let map, floor, mapIdx = -1;
    let blocked = new Uint8Array(GW * GH), flow = new Int16Array(GW * GH), flowT = 0;

    const P = [
      { id: 0, name: '1P', col: '#00c8ff', skin: '#f1c27d', hair: '#3b2412',
        k: { u: ['KeyW'], d: ['KeyS'], l: ['KeyA'], r: ['KeyD'], f: ['Space'], s: ['KeyQ'] } },
      { id: 1, name: '2P', col: '#ff2bd6', skin: '#e0a878', hair: '#111',
        k: { u: ['ArrowUp'], d: ['ArrowDown'], l: ['ArrowLeft'], r: ['ArrowRight'], f: ['Enter', 'NumpadEnter'], s: ['ShiftRight', 'Slash', 'Period'] } },
    ];
    if (!two) { const k = P[0].k; k.u.push('ArrowUp'); k.d.push('ArrowDown'); k.l.push('ArrowLeft'); k.r.push('ArrowRight'); k.f.push('Enter'); k.s.push('ShiftRight', 'KeyE'); }
    const players = two ? P : [P[0]];
    for (const p of players) Object.assign(p, {
      x: 0, y: 0, fx: 1, fy: 0, hp: 100, max: 100, alive: true, inv: 0, cd: 0, walk: 0, muzzle: 0,
      ammo: { pistol: Infinity, shotgun: 0, smg: 0, barrel: 0, rocket: 0, flame: 0 }, cur: 'pistol', revive: 0, kills: 0, hurtT: 0,
    });

    let zombies = [], barrels = [], crates = [], spits = [], rockets = [], tracers = [], floats = [], flashes = [];
    let wave = firstWave, queue = [], spawnT = 0, state = 'intro', stateT = 0, score = 0, combo = 0, comboT = 0, bestCombo = 0;
    let shake = 0, time = 0, totalKills = 0, saved = false, groanT = 2, hurtFlash = 0, banner = null;
    // kayıt noktasından başlarken biraz cephane ver
    if (firstWave > 1) for (const p of players) { p.ammo.shotgun = 20; p.ammo.smg = 120; p.ammo.barrel = 2; }

    function keyDown(p, list) { for (const c of list) if (host.down(c)) return true; return false; }
    function keyHit(p, list) { for (const c of list) if (host.hit(c)) return true; return false; }
    const mult = () => Math.min(10, 1 + Math.floor(combo / 4));

    /* ---- bölge kurulumu ---- */
    function setMap(i) {
      mapIdx = i; map = MAPS[i % MAPS.length]; floor = renderFloor(map);
      dg.clearRect(0, 0, W, H);
      blocked.fill(0);
      for (let cy = 0; cy < GH; cy++) for (let cx = 0; cx < GW; cx++) {
        const c = { x: cx * CELL + CELL / 2, y: cy * CELL + CELL / 2 };
        for (const o of map.walls) {
          if (c.x > o.x - 9 && c.x < o.x + o.w + 9 && c.y > o.y - 9 && c.y < o.y + o.h + 9) { blocked[cy * GW + cx] = 1; break; }
        }
      }
      // kapı hücrelerini aç
      for (const [s, at] of map.gaps) {
        for (let k = -1; k <= 1; k++) {
          if (s === 'top' || s === 'bottom') { const cx = Math.floor(at / CELL) + k, cy = s === 'top' ? 0 : GH - 1; blocked[cy * GW + cx] = 0; }
          else { const cy = Math.floor(at / CELL) + k, cx = s === 'left' ? 0 : GW - 1; blocked[cy * GW + cx] = 0; }
        }
      }
      players.forEach((p, i) => { p.x = map.spawn[i][0]; p.y = map.spawn[i][1]; p.fx = 1; p.fy = 0; });
      zombies = []; barrels = []; crates = []; spits = []; rockets = [];
      computeFlow();
    }
    function computeFlow() {
      flow.fill(-1);
      const q = [];
      for (const p of players) {
        if (!p.alive) continue;
        const cx = RG.clamp(Math.floor(p.x / CELL), 0, GW - 1), cy = RG.clamp(Math.floor(p.y / CELL), 0, GH - 1), i = cy * GW + cx;
        if (flow[i] !== 0) { flow[i] = 0; q.push(i); }
      }
      for (let h = 0; h < q.length; h++) {
        const i = q[h], cx = i % GW, cy = (i / GW) | 0, d = flow[i];
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          const nx = cx + dx, ny = cy + dy;
          if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
          const j = ny * GW + nx;
          if (blocked[j] || flow[j] >= 0) continue;
          if (dx && dy && (blocked[cy * GW + nx] || blocked[ny * GW + cx])) continue;
          flow[j] = d + 1; q.push(j);
        }
      }
    }

    /* ---- dalga ---- */
    function buildWave(n) {
      const list = [];
      const count = Math.round((7 + n * 4.2) * (two ? 1.45 : 1));
      for (let i = 0; i < count; i++) {
        const opts = [['walker', 10]];
        if (n >= 2) opts.push(['runner', 2 + n * 0.6]);
        if (n >= 4) opts.push(['fat', 1 + n * 0.25]);
        if (n >= 6) opts.push(['spitter', 1 + n * 0.25]);
        let tot = 0; for (const o of opts) tot += o[1];
        let r = Math.random() * tot, pick = 'walker';
        for (const o of opts) { r -= o[1]; if (r <= 0) { pick = o[0]; break; } }
        list.push(pick);
      }
      if (n % 5 === 0) { const b = 1 + Math.floor(n / 10) + (two ? 1 : 0); for (let i = 0; i < b; i++) list.splice(Math.floor(list.length * (0.4 + i * 0.15)), 0, 'brute'); }
      return list;
    }
    function startWave() {
      const want = Math.floor((wave - 1) / 5);
      if (want !== mapIdx) setMap(want);
      queue = buildWave(wave);
      spawnT = 1;
      state = 'intro'; stateT = 0;
      banner = { t: 0, big: 'DALGA ' + wave, small: (wave % 5 === 1 ? map.name : (wave % 5 === 0 ? 'DEV ZOMBİ GELİYOR!' : '')) };
      if (wave % 5 === 0) SND.alarm(); else host.sfx('door');
      // kayıt noktası
      if (wave % 5 === 1) {
        const key = 'cp_' + saveKey, s = host.load();
        if ((s[key] || 1) < wave) host.save({ [key]: wave });
      }
    }

    function spawnZombie(type) {
      // oyunculardan uzak bir kapı seç
      const alive = players.filter((p) => p.alive);
      let best = null, bd = -1;
      for (const g of map.gaps) {
        const [s, at] = g;
        const gx = s === 'left' ? 0 : s === 'right' ? W : at, gy = s === 'top' ? 0 : s === 'bottom' ? H : at;
        let d = 1e9; for (const p of alive) d = Math.min(d, RG.dist(gx, gy, p.x, p.y));
        d += Math.random() * 260;
        if (d > bd) { bd = d; best = g; }
      }
      const [s, at] = best;
      const T = ZT[type];
      const off = RG.rand(-GAP / 2 + T.r + 2, GAP / 2 - T.r - 2);
      let x, y, nx = 0, ny = 0;
      if (s === 'top') { x = at + off; y = -T.r; ny = 1; }
      else if (s === 'bottom') { x = at + off; y = H + T.r; ny = -1; }
      else if (s === 'left') { x = -T.r; y = at + off; nx = 1; }
      else { x = W + T.r; y = at + off; nx = -1; }
      const scale = 1 + (wave - 1) * 0.07;
      const hp = T.hp * scale * (two && type === 'brute' ? 1.3 : 1);
      zombies.push({
        type, x, y, r: T.r, hp, max: hp, sp: RG.rand(T.sp[0], T.sp[1]) * (1 + Math.min(0.35, wave * 0.012)),
        vx: 0, vy: 0, kx: 0, ky: 0, face: Math.atan2(ny, nx), t: Math.random() * 10, flash: 0, atk: 0.5,
        enter: (T.r * 2 + WALL + 6) / 40, nx, ny, spitT: RG.rand(1.5, 3), burn: 0, charge: 0, chargeT: RG.rand(2, 4), cdx: 0, cdy: 0,
      });
      if (type === 'brute') SND.roar();
    }

    /* ---- ateş ---- */
    function fire(p) {
      const w = WEAP[p.cur];
      if (p.ammo[p.cur] <= 0) { SND.empty(); nextWeapon(p, true); return; }
      let ang = Math.atan2(p.fy, p.fx);
      if (p.cur === 'barrel') {
        const bx = p.x + p.fx * 24, by = p.y + p.fy * 24;
        const c = { x: bx, y: by };
        let ok = bx > WALL + 12 && bx < W - WALL - 12 && by > WALL + 12 && by < H - WALL - 12;
        for (const o of map.walls) if (ok && circleRect({ x: bx, y: by }, 13, o)) ok = false;
        for (const b of barrels) if (ok && RG.dist(b.x, b.y, bx, by) < 26) ok = false;
        if (!ok) { SND.empty(); p.cd = 0.2; return; }
        barrels.push({ x: c.x, y: c.y, r: 12, hp: 4, fuse: -1, owner: p.id, drop: 0.25 });
        p.ammo.barrel--; p.cd = w.rate; SND.place();
        if (p.ammo.barrel <= 0) nextWeapon(p, true);
        return;
      }
      // nişan yardımı
      const range = p.cur === 'flame' ? 150 : p.cur === 'rocket' ? 600 : w.range;
      let bestZ = null, bd = 0.3;
      for (const z of zombies) {
        if (z.enter > 0) continue;
        const d = RG.dist(p.x, p.y, z.x, z.y);
        if (d > range + 20) continue;
        const diff = Math.abs(RG.angleDiff(ang, Math.atan2(z.y - p.y, z.x - p.x))) + d / 4000;
        if (diff < bd) { bd = diff; bestZ = z; }
      }
      if (bestZ && p.cur !== 'flame') ang = Math.atan2(bestZ.y - p.y, bestZ.x - p.x);
      const ox = p.x + Math.cos(ang) * (w.gun + 12), oy = p.y + Math.sin(ang) * (w.gun + 12);
      if (p.cur === 'flame') {
        for (let i = 0; i < 2; i++) {
          const a = ang + RG.rand(-0.22, 0.22), s = RG.rand(260, 340);
          top.list.push({ x: ox, y: oy, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.45, max: 0.45, size: RG.rand(8, 14), color: RG.pick(['#ff6a1f', '#ffb21f', '#ff3b1f', '#ffe94a']), g: 0, drag: 2.5, square: false, flame: p.id });
        }
        // alev hasarı: koni içindeki zombiler
        for (const z of zombies) {
          if (z.enter > 0) continue;
          const d = RG.dist(ox, oy, z.x, z.y);
          if (d > 150 + z.r) continue;
          if (Math.abs(RG.angleDiff(ang, Math.atan2(z.y - oy, z.x - ox))) > 0.38) continue;
          if (blockedLine(ox, oy, z.x, z.y)) continue;
          z.burn = 2.2; damageZombie(z, 0.06, Math.cos(ang) * 8, Math.sin(ang) * 8, p);
        }
        for (const b of barrels) if (RG.dist(ox, oy, b.x, b.y) < 140 && Math.abs(RG.angleDiff(ang, Math.atan2(b.y - oy, b.x - ox))) < 0.38 && b.fuse < 0) b.fuse = 0.5;
        p.ammo.flame--; p.cd = w.rate; p.muzzle = 0.05; SND.flame();
        flashes.push({ x: ox + Math.cos(ang) * 50, y: oy + Math.sin(ang) * 50, r: 120, life: 0.08, max: 0.08 });
      } else if (p.cur === 'rocket') {
        rockets.push({ x: ox, y: oy, vx: Math.cos(ang) * 520, vy: Math.sin(ang) * 520, owner: p, life: 2 });
        p.ammo.rocket--; p.cd = w.rate; p.muzzle = 0.08; SND.rocket(); shake = Math.max(shake, 4);
        parts.burst(p.x - Math.cos(ang) * 14, p.y - Math.sin(ang) * 14, { n: 10, color: ['#bbb', '#777'], speed: 120, life: 0.5, angle: ang + Math.PI, spread: 0.6, drag: 3, square: false, size: 8 });
      } else {
        for (let i = 0; i < w.pellets; i++) shootRay(p, ox, oy, ang + RG.rand(-w.spread, w.spread), w);
        if (p.cur !== 'pistol') p.ammo[p.cur]--;
        p.cd = w.rate; p.muzzle = 0.05; SND[w.snd](); shake = Math.max(shake, w.shake);
        flashes.push({ x: ox, y: oy, r: p.cur === 'shotgun' ? 190 : 130, life: 0.05, max: 0.05 });
        // boş kovan
        const pa = ang + Math.PI / 2;
        parts.list.push({ x: p.x, y: p.y, vx: Math.cos(pa) * RG.rand(60, 120), vy: Math.sin(pa) * RG.rand(60, 120), life: 0.5, max: 0.5, size: 3, color: p.cur === 'shotgun' ? '#e03030' : '#e8c040', g: 0, drag: 5, square: true });
      }
      if (p.ammo[p.cur] <= 0 && p.cur !== 'pistol') { addFloat(p.x, p.y - 26, 'BOŞ!', '#ff3b3b'); nextWeapon(p, true); }
    }
    function blockedLine(x1, y1, x2, y2) {
      const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
      for (const o of map.walls) { const t = rayRect(x1, y1, dx / len, dy / len, o); if (t < len) return true; }
      return false;
    }
    function shootRay(p, ox, oy, ang, w) {
      const dx = Math.cos(ang), dy = Math.sin(ang);
      let tMax = w.range;
      for (const o of map.walls) { const t = rayRect(ox, oy, dx, dy, o); if (t < tMax) tMax = t; }
      let hitZ = null, hitB = null, tz = tMax;
      for (const z of zombies) {
        if (z.enter > 0.15) continue;
        const t = rayCircle(ox, oy, dx, dy, z.x, z.y, z.r + 2);
        if (t < tz) { tz = t; hitZ = z; }
      }
      for (const b of barrels) {
        const t = rayCircle(ox, oy, dx, dy, b.x, b.y, b.r);
        if (t < tz) { tz = t; hitB = b; hitZ = null; }
      }
      const ex = ox + dx * tz, ey = oy + dy * tz;
      tracers.push({ x1: ox, y1: oy, x2: ex, y2: ey, life: 0.07, col: w.color });
      if (hitB) { if (hitB.fuse < 0) hitB.fuse = 0.02; }
      else if (hitZ) {
        const fall = w.pellets > 1 ? RG.clamp(1.25 - tz / w.range, 0.45, 1) : 1;
        damageZombie(hitZ, w.dmg * fall, dx * w.knock, dy * w.knock, p);
        parts.burst(ex, ey, { n: 5, color: ['#7a0a0a', '#a01010', '#5a0505'], speed: 140, life: 0.35, angle: ang, spread: 0.7, drag: 4 });
      } else if (tz < w.range) {
        parts.burst(ex, ey, { n: 4, color: ['#ffe9a0', '#999'], speed: 120, life: 0.2, angle: ang + Math.PI, spread: 1.1, size: 2 });
      }
    }

    function damageZombie(z, dmg, kx, ky, p) {
      if (z.hp <= 0) return;
      z.hp -= dmg; if (dmg >= 0.2) z.flash = 0.06;
      const mass = z.type === 'brute' ? 0.15 : z.type === 'fat' ? 0.4 : 1;
      z.kx += kx * mass; z.ky += ky * mass;
      if (Math.random() < 0.35) bloodDecal(z.x + RG.rand(-6, 6), z.y + RG.rand(-6, 6), RG.rand(2, 5), z.type === 'spitter' ? '#1f5a30' : '#5a0606');
      if (z.hp <= 0) killZombie(z, p);
    }
    function killZombie(z, p) {
      const T = ZT[z.type];
      combo++; comboT = 2.4; bestCombo = Math.max(bestCombo, combo);
      const m = mult();
      score += T.score * m; totalKills++;
      if (p) p.kills++;
      if (combo > 0 && combo % 4 === 0 && m <= 10) { addFloat(z.x, z.y - 30, 'x' + m + ' KOMBO!', '#ffe94a', 1.2); host.sfx('coin'); }
      else addFloat(z.x, z.y - 16, '+' + T.score * m, m > 1 ? '#ffe94a' : '#fff', 0.7);
      SND.splat();
      // ceset + kan
      for (let i = 0; i < 4; i++) bloodDecal(z.x + RG.rand(-z.r, z.r), z.y + RG.rand(-z.r, z.r), RG.rand(4, z.r * 0.8), z.type === 'spitter' ? '#1f5a30' : '#4a0505');
      dg.save(); dg.globalAlpha = 0.55; dg.translate(z.x, z.y); dg.rotate(z.face);
      dg.fillStyle = T.col; dg.beginPath(); dg.ellipse(0, 0, z.r * 0.8, z.r, 0, 0, 7); dg.fill();
      dg.fillStyle = T.skin; dg.beginPath(); dg.arc(z.r * 0.9, 0, z.r * 0.5, 0, 7); dg.fill();
      dg.restore();
      parts.burst(z.x, z.y, { n: z.type === 'brute' ? 40 : 14, color: z.type === 'spitter' ? ['#2f8a50', '#5fd0a0'] : ['#8a0a0a', '#b01515', '#4a0505'], speed: 200, life: 0.5, drag: 3 });
      if (z.burn > 0) parts.burst(z.x, z.y, { n: 8, color: ['#ff6a1f', '#ffe94a'], speed: 120, life: 0.4, square: false });
      // patlayan şişko
      if (T.boom) explode(z.x, z.y, 85, 5, 16, true);
      if (z.type === 'brute') { shake = Math.max(shake, 12); host.sfx('heavy'); score += 500; addFloat(z.x, z.y - 40, 'DEV ZOMBİ DÜŞTÜ! +500', '#ff8a1f', 1.8); }
      // sandık
      const chance = z.type === 'brute' ? 1 : 0.055 + Math.min(0.09, combo * 0.004) + (T.boom ? 0.05 : 0);
      if (Math.random() < chance) dropCrate(z.x, z.y, z.type === 'brute');
      z.dead = true;
    }
    function dropCrate(x, y, rich) {
      const hurt = players.some((p) => p.alive && p.hp < 70);
      const opts = [['shotgun', 3], ['smg', 3], ['barrel', 2]];
      if (wave >= 3) opts.push(['flame', 1.6]);
      if (wave >= 5) opts.push(['rocket', 1.4]);
      opts.push(['health', hurt ? 3 : 0.8]);
      let tot = 0; for (const o of opts) tot += o[1];
      let r = Math.random() * tot, kind = 'shotgun';
      for (const o of opts) { r -= o[1]; if (r <= 0) { kind = o[0]; break; } }
      if (rich) kind = RG.pick(['rocket', 'flame', 'smg']);
      crates.push({ x: RG.clamp(x, 40, W - 40), y: RG.clamp(y, 40, H - 40), kind, t: 14, bob: Math.random() * 6 });
    }
    function bloodDecal(x, y, r, col) {
      dg.fillStyle = col; dg.globalAlpha = 0.7;
      dg.beginPath(); dg.arc(x, y, r, 0, 7); dg.fill();
      for (let i = 0; i < 3; i++) { dg.beginPath(); dg.arc(x + RG.rand(-r * 1.6, r * 1.6), y + RG.rand(-r * 1.6, r * 1.6), r * RG.rand(0.2, 0.5), 0, 7); dg.fill(); }
      dg.globalAlpha = 1;
    }
    function explode(x, y, R, dmgZ, dmgP, goo) {
      shake = Math.max(shake, goo ? 7 : 14);
      host.sfx(goo ? 'hit' : 'explosion');
      flashes.push({ x, y, r: R * 2.6, life: 0.25, max: 0.25 });
      parts.burst(x, y, { n: goo ? 26 : 40, color: goo ? ['#7fae3a', '#4f7a20', '#a0d050'] : ['#ffe94a', '#ff8a1f', '#ff3b1f', '#fff'], speed: R * 4, life: 0.6, drag: 3, square: false, size: 9 });
      if (!goo) parts.burst(x, y, { n: 16, color: ['#555', '#333', '#777'], speed: 90, life: 1.2, drag: 1.5, square: false, size: 18 });
      dg.save(); dg.globalAlpha = goo ? 0.5 : 0.6;
      const gr = dg.createRadialGradient(x, y, 0, x, y, R * 0.8);
      gr.addColorStop(0, goo ? 'rgba(80,120,20,1)' : 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      dg.fillStyle = gr; dg.beginPath(); dg.arc(x, y, R * 0.8, 0, 7); dg.fill(); dg.restore();
      for (const z of zombies) {
        if (z.dead) continue;
        const d = RG.dist(x, y, z.x, z.y);
        if (d < R + z.r) {
          const k = 1 - d / (R + z.r) * 0.5, a = Math.atan2(z.y - y, z.x - x);
          damageZombie(z, dmgZ * k, Math.cos(a) * 420, Math.sin(a) * 420, null);
          if (!goo) z.burn = Math.max(z.burn, 1.2);
        }
      }
      for (const p of players) {
        if (!p.alive) continue;
        const d = RG.dist(x, y, p.x, p.y);
        if (d < R) hurtPlayer(p, dmgP * (1 - d / R * 0.6), Math.atan2(p.y - y, p.x - x), 260);
      }
      for (const b of barrels) if (b.fuse < 0 && RG.dist(x, y, b.x, b.y) < R + 10) b.fuse = 0.12;
    }
    function hurtPlayer(p, dmg, ang, knock) {
      if (!p.alive || p.inv > 0) return;
      p.hp -= dmg; p.inv = 0.35; p.hurtT = 0.25; hurtFlash = 0.25;
      p.x += Math.cos(ang) * knock * 0.05; p.y += Math.sin(ang) * knock * 0.05;
      SND.hurt(); shake = Math.max(shake, 5);
      bloodDecal(p.x, p.y, 4, '#6a0808');
      if (p.hp <= 0) {
        p.hp = 0; p.alive = false; p.revive = 0;
        host.sfx('die'); addFloat(p.x, p.y - 26, p.name + ' DÜŞTÜ!', '#ff3b3b', 1.6);
        parts.burst(p.x, p.y, { n: 30, color: ['#8a0a0a', '#b01515', p.col], speed: 200, life: 0.7, drag: 3 });
        computeFlow();
      }
    }
    function addFloat(x, y, txt, col, life) { floats.push({ x, y, txt, col, life: life || 0.9, max: life || 0.9 }); }
    function nextWeapon(p, silent) {
      const i0 = ORDER.indexOf(p.cur);
      for (let k = 1; k <= ORDER.length; k++) {
        const w = ORDER[(i0 + k) % ORDER.length];
        if (p.ammo[w] > 0) { p.cur = w; if (!silent) host.sfx('click'); return; }
      }
    }

    /* ---- güncelle ---- */
    function updatePlayer(p, dt) {
      p.muzzle -= dt; p.inv -= dt; p.hurtT -= dt;
      if (!p.alive) return;
      let mx = 0, my = 0;
      const ax = host.stick ? host.stick(p.k.u[0]) : null;  // dokunmatik analog joystick
      if (ax) {
        const m = Math.min(1, Math.hypot(ax.x, ax.y));
        if (m > 0.01) { p.fx = ax.x / m; p.fy = ax.y / m; p.walk += dt * 14 * m; mx = p.fx * (0.35 + 0.65 * m); my = p.fy * (0.35 + 0.65 * m); }
      } else {
        if (keyDown(p, p.k.l)) mx--; if (keyDown(p, p.k.r)) mx++;
        if (keyDown(p, p.k.u)) my--; if (keyDown(p, p.k.d)) my++;
        if (mx || my) { const l = Math.hypot(mx, my); mx /= l; my /= l; p.fx = mx; p.fy = my; p.walk += dt * 14; }
      }
      const sp = p.cur === 'rocket' ? 138 : 155;
      p.x += mx * sp * dt; p.y += my * sp * dt;
      collideCircle(p, PR);
      p.x = RG.clamp(p.x, WALL + PR, W - WALL - PR); p.y = RG.clamp(p.y, WALL + PR, H - WALL - PR);
      for (const b of barrels) {
        if (b.drop > 0) continue;
        const d = RG.dist(p.x, p.y, b.x, b.y);
        if (d < PR + b.r && d > 0) { p.x = b.x + (p.x - b.x) / d * (PR + b.r); p.y = b.y + (p.y - b.y) / d * (PR + b.r); }
      }
      p.cd -= dt;
      if (keyHit(p, p.k.s)) nextWeapon(p);
      if (keyDown(p, p.k.f) && p.cd <= 0) fire(p);
      // sandık topla
      for (const c of crates) {
        if (c.taken || RG.dist(p.x, p.y, c.x, c.y) > PR + 14) continue;
        c.taken = true;
        if (c.kind === 'health') { p.hp = Math.min(p.max, p.hp + 45); addFloat(c.x, c.y - 20, '+45 CAN', '#39ff88', 1); host.sfx('powerup'); }
        else {
          const w = WEAP[c.kind];
          p.ammo[c.kind] += w.give; p.cur = c.kind;
          addFloat(c.x, c.y - 20, '+' + w.give + ' ' + w.name, w.color, 1.1); host.sfx('powerup');
        }
        parts.burst(c.x, c.y, { n: 14, color: ['#ffe94a', '#fff'], speed: 160, life: 0.4 });
      }
    }
    function collideCircle(e, r) {
      for (const o of map.walls) circleRect(e, r, o);
    }

    function updateZombie(z, dt) {
      z.t += dt; z.flash -= dt; z.atk -= dt;
      if (z.burn > 0) {
        z.burn -= dt;
        if (Math.random() < dt * 14) top.list.push({ x: z.x + RG.rand(-6, 6), y: z.y + RG.rand(-6, 6), vx: RG.rand(-20, 20), vy: RG.rand(-60, -20), life: 0.35, max: 0.35, size: RG.rand(4, 8), color: RG.pick(['#ff6a1f', '#ffb21f']), g: 0, drag: 1, square: false });
        damageZombie(z, dt * 1.4, 0, 0, null);
        if (z.dead) return;
      }
      if (z.enter > 0) {
        z.enter -= dt;
        z.x += z.nx * 40 * dt; z.y += z.ny * 40 * dt;
        z.face = Math.atan2(z.ny, z.nx);
        return;
      }
      const T = ZT[z.type];
      // hedef
      let tgt = null, td = 1e9;
      for (const p of players) if (p.alive) { const d = RG.dist(z.x, z.y, p.x, p.y); if (d < td) { td = d; tgt = p; } }
      let dx = 0, dy = 0, sp = z.sp;
      if (tgt) {
        const los = td < 170 && !blockedLine(z.x, z.y, tgt.x, tgt.y);
        if (los) { dx = (tgt.x - z.x) / td; dy = (tgt.y - z.y) / td; }
        else {
          const cx = RG.clamp(Math.floor(z.x / CELL), 0, GW - 1), cy = RG.clamp(Math.floor(z.y / CELL), 0, GH - 1);
          let best = flow[cy * GW + cx], bx = -1, by = -1;
          if (best < 0) best = 1e4;
          for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
            const nx = cx + ox, ny = cy + oy;
            if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
            const v = flow[ny * GW + nx];
            if (v >= 0 && v < best) { best = v; bx = nx; by = ny; }
          }
          if (bx >= 0) { const tx = bx * CELL + CELL / 2 - z.x, ty = by * CELL + CELL / 2 - z.y, l = Math.hypot(tx, ty) || 1; dx = tx / l; dy = ty / l; }
          else { dx = (tgt.x - z.x) / td; dy = (tgt.y - z.y) / td; }
        }
        // tükürgen: mesafede kal ve tükür
        if (T.ranged) {
          z.spitT -= dt;
          if (td < 250 && los) {
            if (td < 170) { dx = -dx; dy = -dy; sp *= 0.7; }
            else { const s = Math.sin(z.t) > 0 ? 1 : -1; const ndx = -dy * s, ndy = dx * s; dx = ndx * 0.6; dy = ndy * 0.6; }
            if (z.spitT <= 0) {
              z.spitT = RG.rand(2.2, 3.2);
              const a = Math.atan2(tgt.y - z.y, tgt.x - z.x);
              spits.push({ x: z.x, y: z.y, vx: Math.cos(a) * 240, vy: Math.sin(a) * 240, life: 2 });
              SND.spit();
            }
          }
        }
        // dev zombi: hücum
        if (T.boss) {
          if (z.charge > 0) {
            z.charge -= dt;
            if (z.charge > 0.75) { dx = 0; dy = 0; z.face = Math.atan2(tgt.y - z.y, tgt.x - z.x); z.cdx = Math.cos(z.face); z.cdy = Math.sin(z.face); }
            else { dx = z.cdx; dy = z.cdy; sp = 330; if (Math.random() < 0.5) parts.burst(z.x, z.y, { n: 1, color: '#555', speed: 30, life: 0.5, square: false, size: 10 }); }
          } else {
            z.chargeT -= dt;
            if (z.chargeT <= 0 && td < 320 && los) { z.charge = 1.45; z.chargeT = RG.rand(3, 5); SND.roar(); }
          }
        }
      } else { dx = Math.cos(z.t * 0.3 + z.x); dy = Math.sin(z.t * 0.3 + z.y); sp *= 0.3; }
      const acc = z.type === 'runner' ? 10 : 6;
      z.vx = RG.lerp(z.vx, dx * sp, Math.min(1, acc * dt));
      z.vy = RG.lerp(z.vy, dy * sp, Math.min(1, acc * dt));
      z.x += (z.vx + z.kx) * dt; z.y += (z.vy + z.ky) * dt;
      z.kx *= Math.max(0, 1 - 8 * dt); z.ky *= Math.max(0, 1 - 8 * dt);
      if (Math.abs(z.vx) + Math.abs(z.vy) > 5) {
        const want = Math.atan2(z.vy, z.vx);
        if (!(T.boss && z.charge > 0.75)) z.face += RG.angleDiff(z.face, want) * Math.min(1, 8 * dt);
      }
      const hitWall = map.walls.some((o) => circleRect(z, z.r, o));
      if (hitWall && T.boss && z.charge > 0 && z.charge <= 0.75) { z.charge = 0; shake = Math.max(shake, 8); host.sfx('heavy'); z.flash = 0.2; }
      z.x = RG.clamp(z.x, WALL + z.r, W - WALL - z.r); z.y = RG.clamp(z.y, WALL + z.r, H - WALL - z.r);
      // variller: engel + saldırı
      for (const b of barrels) {
        if (b.drop > 0) continue;
        const d = RG.dist(z.x, z.y, b.x, b.y);
        if (d < z.r + b.r && d > 0) {
          z.x = b.x + (z.x - b.x) / d * (z.r + b.r); z.y = b.y + (z.y - b.y) / d * (z.r + b.r);
          if (z.atk <= 0) { z.atk = 0.9; b.hp--; b.shake = 0.2; host.sfx('kick'); if (b.hp <= 0 && b.fuse < 0) b.fuse = 0.05; }
          if (T.boss && z.charge > 0) b.fuse = 0.02;
        }
      }
      // oyuncuya saldırı
      for (const p of players) {
        if (!p.alive) continue;
        const d = RG.dist(z.x, z.y, p.x, p.y), min = z.r + PR;
        if (d < min && d > 0) {
          const push = (min - d) / 2;
          p.x += (p.x - z.x) / d * push; p.y += (p.y - z.y) / d * push;
          z.x -= (p.x - z.x) / d * push; z.y -= (p.y - z.y) / d * push;
          collideCircle(p, PR);
        }
        if (d < min + 4 && z.atk <= 0) {
          z.atk = T.boss ? 1.1 : 0.85;
          const charging = T.boss && z.charge > 0 && z.charge <= 0.75;
          hurtPlayer(p, T.dmg * (charging ? 1.4 : 1), Math.atan2(p.y - z.y, p.x - z.x), charging ? 900 : 200);
          if (charging) { z.charge = 0; p.x += Math.cos(z.face) * 30; p.y += Math.sin(z.face) * 30; collideCircle(p, PR); }
        }
      }
    }

    function update(dt) {
      time += dt; stateT += dt;
      shake = Math.max(0, shake - dt * 30);
      hurtFlash -= dt;
      if (banner) { banner.t += dt; if (banner.t > 3) banner = null; }
      parts.update(dt); top.update(dt);
      for (let i = tracers.length - 1; i >= 0; i--) if ((tracers[i].life -= dt) <= 0) tracers.splice(i, 1);
      for (let i = flashes.length - 1; i >= 0; i--) if ((flashes[i].life -= dt) <= 0) flashes.splice(i, 1);
      for (let i = floats.length - 1; i >= 0; i--) { const f = floats[i]; f.life -= dt; f.y -= 30 * dt; if (f.life <= 0) floats.splice(i, 1); }

      if (state === 'over') { if (stateT > 1.2 && (host.hit('Space') || host.hit('Enter'))) host.setMode(host.mode); return; }

      for (const p of players) updatePlayer(p, dt);
      flowT -= dt; if (flowT <= 0) { flowT = 0.2; computeFlow(); }

      // canlandırma (2P)
      if (two) for (const p of players) {
        if (p.alive) continue;
        const o = players[1 - p.id];
        if (o.alive && RG.dist(o.x, o.y, p.x, p.y) < 34) {
          p.revive += dt;
          if (p.revive >= 2.5) {
            p.alive = true; p.hp = 50; p.inv = 1.5; p.revive = 0; host.sfx('powerup');
            addFloat(p.x, p.y - 26, p.name + ' AYAĞA KALKTI!', '#39ff88', 1.4); computeFlow();
          }
        } else p.revive = Math.max(0, p.revive - dt);
      }

      // spawn
      if (state === 'intro' && stateT > 2.2) { state = 'fight'; stateT = 0; }
      if (state === 'fight') {
        spawnT -= dt;
        const cap = Math.min(70, 16 + wave * 3);
        if (queue.length && spawnT <= 0 && zombies.length < cap) {
          spawnZombie(queue.shift());
          spawnT = Math.max(0.18, 1.1 - wave * 0.05) * RG.rand(0.6, 1.3);
          if (Math.random() < 0.2 && queue.length) spawnZombie(queue.shift());
        }
        if (!queue.length && !zombies.length) {
          state = 'clear'; stateT = 0;
          const bonus = 250 * wave;
          score += bonus; host.sfx('win');
          banner = { t: 0, big: 'DALGA ' + wave + ' TEMİZLENDİ', small: '+' + bonus + ' BONUS' + (wave % 5 === 0 ? '  •  YENİ BÖLGEYE GEÇİLİYOR' : '') };
          for (const p of players) {
            if (p.alive) p.hp = Math.min(p.max, p.hp + 20);
            else { p.alive = true; p.hp = 50; p.inv = 2; addFloat(p.x, p.y - 26, p.name + ' GERİ DÖNDÜ', '#39ff88', 1.4); }
          }
        }
      }
      if (state === 'clear' && stateT > 3.2) { wave++; startWave(); }

      // zombiler
      groanT -= dt;
      if (groanT <= 0 && zombies.length) { groanT = RG.rand(1.2, 3); SND.groan(); }
      for (const z of zombies) updateZombie(z, dt);
      // ayrışma
      for (let i = 0; i < zombies.length; i++) {
        const a = zombies[i]; if (a.enter > 0) continue;
        for (let j = i + 1; j < zombies.length; j++) {
          const b = zombies[j]; if (b.enter > 0) continue;
          const dx = b.x - a.x, dy = b.y - a.y, min = a.r + b.r;
          if (Math.abs(dx) > min || Math.abs(dy) > min) continue;
          const d = Math.hypot(dx, dy);
          if (d < min && d > 0.01) {
            const push = (min - d) / 2, nx = dx / d, ny = dy / d;
            const wa = a.type === 'brute' ? 0.1 : 1, wb = b.type === 'brute' ? 0.1 : 1, s = wa + wb;
            a.x -= nx * push * 2 * wa / s; a.y -= ny * push * 2 * wa / s;
            b.x += nx * push * 2 * wb / s; b.y += ny * push * 2 * wb / s;
          }
        }
      }
      zombies = zombies.filter((z) => !z.dead);

      // tükürük
      for (const s of spits) {
        s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
        if (map.walls.some((o) => s.x > o.x && s.x < o.x + o.w && s.y > o.y && s.y < o.y + o.h)) s.life = 0;
        for (const p of players) if (p.alive && RG.dist(s.x, s.y, p.x, p.y) < PR + 6) { hurtPlayer(p, 11, Math.atan2(s.vy, s.vx), 150); s.life = 0; }
        if (s.life <= 0) { parts.burst(s.x, s.y, { n: 8, color: ['#7dff5a', '#3a9a30'], speed: 90, life: 0.4 }); bloodDecal(s.x, s.y, 5, '#2f6a20'); }
      }
      spits = spits.filter((s) => s.life > 0);

      // roketler
      for (const r of rockets) {
        r.x += r.vx * dt; r.y += r.vy * dt; r.life -= dt;
        top.list.push({ x: r.x, y: r.y, vx: RG.rand(-20, 20), vy: RG.rand(-20, 20), life: 0.3, max: 0.3, size: RG.rand(4, 8), color: RG.pick(['#ffb21f', '#ff6a1f']), g: 0, drag: 2, square: false });
        parts.list.push({ x: r.x, y: r.y, vx: 0, vy: 0, life: 0.7, max: 0.7, size: 7, color: '#666', g: 0, drag: 0, square: false });
        let boom = r.life <= 0 || r.x < WALL || r.x > W - WALL || r.y < WALL || r.y > H - WALL;
        if (!boom) boom = map.walls.some((o) => r.x > o.x && r.x < o.x + o.w && r.y > o.y && r.y < o.y + o.h);
        if (!boom) boom = zombies.some((z) => z.enter <= 0 && RG.dist(r.x, r.y, z.x, z.y) < z.r + 4);
        if (!boom) boom = barrels.some((b) => RG.dist(r.x, r.y, b.x, b.y) < b.r + 3);
        if (boom) { r.dead = true; explode(r.x, r.y, 95, 14, 22, false); }
      }
      rockets = rockets.filter((r) => !r.dead);

      // variller
      for (const b of barrels) {
        b.drop -= dt; if (b.shake) b.shake -= dt;
        if (b.fuse >= 0) { b.fuse -= dt; if (b.fuse < 0) { b.dead = true; explode(b.x, b.y, 110, 12, 30, false); } }
      }
      barrels = barrels.filter((b) => !b.dead);

      // sandıklar
      for (const c of crates) c.t -= dt;
      crates = crates.filter((c) => c.t > 0 && !c.taken);

      // kombo
      if (comboT > 0) { comboT -= dt; if (comboT <= 0) { if (combo >= 8) addFloat(480, 90, combo + ' KOMBO BİTTİ', '#8f87bd', 1.2); combo = 0; } }

      // oyun bitti mi
      if (players.every((p) => !p.alive) && state !== 'over') {
        state = 'over'; stateT = 0; host.sfx('lose');
        const s = host.load(), bk = 'best_' + saveKey, wk = 'wave_' + saveKey;
        const isRecord = score > (s[bk] || 0);
        host.save({ [bk]: Math.max(score, s[bk] || 0), [wk]: Math.max(wave, s[wk] || 0), kills: (s.kills || 0) + totalKills, combo: Math.max(bestCombo, s.combo || 0) });
        saved = isRecord;
      }
    }

    /* ---- çiz ---- */
    function draw(ctx) {
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
      ctx.save();
      if (shake > 0) ctx.translate(RG.rand(-shake, shake) * 0.6, RG.rand(-shake, shake) * 0.6);
      ctx.drawImage(floor, 0, 0);
      ctx.drawImage(decal, 0, 0);
      // sandıklar
      for (const c of crates) {
        if (c.t < 3 && Math.floor(c.t * 8) % 2) continue;
        const y = c.y + Math.sin(time * 4 + c.bob) * 2;
        ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fillRect(c.x - 10, c.y + 6, 22, 6);
        if (c.kind === 'health') {
          ctx.fillStyle = '#eee'; ctx.fillRect(c.x - 11, y - 11, 22, 22);
          ctx.fillStyle = '#e02a2a'; ctx.fillRect(c.x - 3, y - 8, 6, 16); ctx.fillRect(c.x - 8, y - 3, 16, 6);
        } else {
          const w = WEAP[c.kind];
          ctx.fillStyle = '#7a5530'; ctx.fillRect(c.x - 11, y - 11, 22, 22);
          ctx.strokeStyle = w.color; ctx.lineWidth = 2; ctx.strokeRect(c.x - 10, y - 10, 20, 20);
          RG.text(ctx, w.name[0], c.x, y + 1, { size: 13, color: w.color, shadow: false });
        }
      }
      // variller
      for (const b of barrels) {
        const sx = b.shake > 0 ? RG.rand(-2, 2) : 0;
        ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.ellipse(b.x + 3, b.y + 4, 13, 10, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#b02020'; ctx.beginPath(); ctx.arc(b.x + sx, b.y, b.r, 0, 7); ctx.fill();
        ctx.strokeStyle = '#701010'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(b.x + sx, b.y, b.r - 4, 0, 7); ctx.stroke();
        ctx.fillStyle = '#ffe94a'; ctx.fillRect(b.x + sx - 2, b.y - 6, 4, 8); ctx.fillRect(b.x + sx - 2, b.y + 4, 4, 2);
        if (b.fuse >= 0) { ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fill(); }
      }
      for (const z of zombies) drawZombie(ctx, z, time);
      for (const p of players) drawPlayer(ctx, p, time);
      // tükürük
      for (const s of spits) { ctx.fillStyle = '#7dff5a'; ctx.beginPath(); ctx.arc(s.x, s.y, 5, 0, 7); ctx.fill(); }
      // roketler
      for (const r of rockets) {
        const a = Math.atan2(r.vy, r.vx);
        ctx.save(); ctx.translate(r.x, r.y); ctx.rotate(a);
        ctx.fillStyle = '#ddd'; ctx.fillRect(-8, -3, 14, 6); ctx.fillStyle = '#ff2bd6'; ctx.fillRect(6, -3, 4, 6);
        ctx.restore();
      }
      parts.draw(ctx);
      // izli mermiler
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
      for (const t of tracers) {
        ctx.strokeStyle = t.col; ctx.globalAlpha = Math.min(1, t.life / 0.07); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(t.x1, t.y1); ctx.lineTo(t.x2, t.y2); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.restore();
      top.draw(ctx);
      ctx.restore();

      // karanlık katmanı
      dk.globalCompositeOperation = 'source-over';
      dk.clearRect(0, 0, W, H);
      dk.fillStyle = 'rgba(3,4,12,' + map.dark + ')'; dk.fillRect(0, 0, W, H);
      dk.globalCompositeOperation = 'destination-out';
      const light = (x, y, r, a) => {
        const g = dk.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, 'rgba(0,0,0,' + a + ')'); g.addColorStop(1, 'rgba(0,0,0,0)');
        dk.fillStyle = g; dk.beginPath(); dk.arc(x, y, r, 0, 7); dk.fill();
      };
      for (const [x, y] of map.lamps) light(x, y, 150 + Math.sin(time * 9 + x) * 3, 0.75);
      for (const p of players) {
        if (!p.alive) { light(p.x, p.y, 60, 0.5); continue; }
        light(p.x, p.y, 120, 0.95);
        const a = Math.atan2(p.fy, p.fx), R = 360;
        const g = dk.createRadialGradient(p.x, p.y, 20, p.x, p.y, R);
        g.addColorStop(0, 'rgba(0,0,0,.95)'); g.addColorStop(0.7, 'rgba(0,0,0,.6)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        dk.fillStyle = g; dk.beginPath(); dk.moveTo(p.x, p.y); dk.arc(p.x, p.y, R, a - 0.48, a + 0.48); dk.closePath(); dk.fill();
      }
      for (const f of flashes) light(f.x, f.y, f.r, Math.min(1, f.life / f.max) * 0.9);
      for (const pp of top.list) if (Math.random() < 0.15) light(pp.x, pp.y, 50, 0.4);
      ctx.save();
      if (shake > 0) ctx.translate(RG.rand(-shake, shake) * 0.3, RG.rand(-shake, shake) * 0.3);
      ctx.drawImage(dark, 0, 0);
      // gözler karanlıkta parlar
      for (const z of zombies) drawEyes(ctx, z);
      // oyuncu isim etiketi + canlandırma
      for (const p of players) {
        if (!p.alive) {
          if (two) {
            RG.text(ctx, p.name, p.x, p.y - 24, { size: 12, color: p.col });
            ctx.strokeStyle = '#39ff88'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(p.x, p.y, 20, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (p.revive / 2.5)); ctx.stroke();
            if (p.revive <= 0) RG.text(ctx, 'yanına git', p.x, p.y + 28, { size: 10, color: '#8f87bd', shadow: false });
          }
          continue;
        }
        if (two) RG.text(ctx, p.name, p.x, p.y - 22, { size: 11, color: p.col, shadow: false });
      }
      for (const f of floats) RG.text(ctx, f.txt, f.x, f.y, { size: 14, color: f.col, glow: f.col === '#ffe94a' ? '#ffe94a' : null });
      ctx.restore();
      if (hurtFlash > 0) {
        const g = ctx.createRadialGradient(480, 270, 200, 480, 270, 560);
        g.addColorStop(0, 'rgba(255,0,0,0)'); g.addColorStop(1, 'rgba(200,0,0,' + hurtFlash * 1.6 + ')');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      }
      drawHud(ctx);
    }

    function drawPanel(ctx, p, x, right) {
      const w = 210;
      const x0 = right ? x - w : x;
      ctx.fillStyle = 'rgba(5,3,15,.72)'; ctx.fillRect(x0, 6, w, 44);
      ctx.strokeStyle = p.col; ctx.lineWidth = 1; ctx.strokeRect(x0 + 0.5, 6.5, w - 1, 43);
      RG.text(ctx, p.name, x0 + 16, 18, { size: 12, color: p.col, shadow: false });
      ctx.fillStyle = '#300'; ctx.fillRect(x0 + 34, 12, w - 44, 10);
      const k = Math.max(0, p.hp / p.max);
      ctx.fillStyle = k > 0.5 ? '#39ff88' : k > 0.25 ? '#ffe94a' : '#ff3b3b'; ctx.fillRect(x0 + 34, 12, (w - 44) * k, 10);
      const wp = WEAP[p.cur];
      const am = p.cur === 'pistol' ? '∞' : p.ammo[p.cur];
      RG.text(ctx, wp.name + '  ' + am, x0 + 10, 37, { size: 12, color: wp.color, align: 'left', shadow: false });
      // diğer silahlar küçük
      let ix = x0 + w - 10;
      for (let i = ORDER.length - 1; i >= 1; i--) {
        const k2 = ORDER[i]; if (p.ammo[k2] <= 0) continue;
        ctx.fillStyle = k2 === p.cur ? WEAP[k2].color : 'rgba(255,255,255,.25)';
        ctx.fillRect(ix - 8, 32, 8, 8); ix -= 11;
      }
    }
    function drawHud(ctx) {
      drawPanel(ctx, players[0], 8, false);
      if (two) drawPanel(ctx, players[1], W - 8, true);
      ctx.fillStyle = 'rgba(5,3,15,.72)'; ctx.fillRect(380, 6, 200, 44);
      RG.text(ctx, 'DALGA ' + wave + '  •  ' + (map ? map.name.split(' ').slice(-1)[0] : ''), 480, 17, { size: 11, color: '#8f87bd', shadow: false });
      RG.text(ctx, String(score).replace(/\B(?=(\d{3})+(?!\d))/g, '.'), 480, 37, { size: 18, color: '#fff' });
      if (!two) {
        const s = host.load()['best_1p'] || 0;
        RG.text(ctx, 'REKOR ' + Math.max(s, score), W - 14, 20, { size: 12, color: '#8f87bd', align: 'right', shadow: false });
        RG.text(ctx, 'Kalan: ' + (queue.length + zombies.length), W - 14, 38, { size: 12, color: '#ff3b3b', align: 'right', shadow: false });
      } else RG.text(ctx, 'Kalan: ' + (queue.length + zombies.length), 480, 62, { size: 11, color: '#ff3b3b', shadow: false });
      // kombo
      if (combo >= 2) {
        const m = mult();
        const y = two ? 84 : 70;
        RG.text(ctx, 'x' + m, 480, y, { size: 26 + Math.min(12, m * 1.5), color: m >= 5 ? '#ff2bd6' : '#ffe94a', glow: m >= 5 ? '#ff2bd6' : '#ffe94a' });
        RG.text(ctx, combo + ' KOMBO', 480, y + 22, { size: 11, color: '#fff', shadow: false });
        ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.fillRect(430, y + 32, 100, 3);
        ctx.fillStyle = '#ffe94a'; ctx.fillRect(430, y + 32, 100 * (comboT / 2.4), 3);
      }
      if (banner) {
        const a = banner.t < 0.3 ? banner.t / 0.3 : banner.t > 2.5 ? (3 - banner.t) / 0.5 : 1;
        ctx.globalAlpha = Math.max(0, a);
        ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, 220, W, 90);
        RG.text(ctx, banner.big, 480, 255, { size: 40, color: '#ff3b3b', glow: '#ff3b3b' });
        if (banner.small) RG.text(ctx, banner.small, 480, 290, { size: 16, color: '#ffe94a' });
        ctx.globalAlpha = 1;
      }
      if (state === 'over') {
        ctx.fillStyle = 'rgba(0,0,0,' + Math.min(0.78, stateT) + ')'; ctx.fillRect(0, 0, W, H);
        RG.text(ctx, 'KUŞATMA DÜŞTÜ', 480, 170, { size: 48, color: '#ff3b3b', glow: '#ff3b3b' });
        RG.text(ctx, 'Skor: ' + score + (saved ? '   YENİ REKOR!' : ''), 480, 235, { size: 22, color: saved ? '#ffe94a' : '#fff' });
        RG.text(ctx, 'Ulaşılan dalga: ' + wave + '   •   Öldürülen: ' + totalKills + '   •   En iyi kombo: ' + bestCombo, 480, 270, { size: 14, color: '#8f87bd' });
        if (two) RG.text(ctx, '1P: ' + players[0].kills + ' leş   •   2P: ' + players[1].kills + ' leş', 480, 298, { size: 14, color: '#fff' });
        const cp = host.load()['cp_' + saveKey] || 1;
        if (cp > 1) RG.text(ctx, 'Kayıt noktası açık: Dalga ' + cp + ' (☰ Mod menüsünden devam et)', 480, 330, { size: 13, color: '#39ff88' });
        if (stateT > 1.2) RG.text(ctx, 'Space / Enter: aynı moddan tekrar  •  R: yeniden başlat', 480, 380, { size: 14, color: '#00f0ff' });
      }
    }

    startWave();
    return { update, draw, destroy() {} };
  }

  Portal.register('zombi-kusatmasi', {
    controls: [['WASD', '1P hareket'], ['Space', 'Ateş'], ['Q', 'Silah'], ['Oklar', '2P hareket'], ['Enter', 'Ateş'], ['Sağ Shift', 'Silah']],
    touch: (mode) => String(mode).indexOf('2p') === 0 ? {
      leftTitle: '1P', rightTitle: '2P', tap: false,
      left: [[{ stick: ['KeyW', 'KeyS', 'KeyA', 'KeyD'], c: '#39ff88' }, { col: [{ k: 'KeyQ', l: 'SİLAH', c: '#ffe94a' }, { k: 'Space', l: 'ATEŞ', c: '#ff3b3b' }] }]],
      right: [[{ col: [{ k: 'ShiftRight', l: 'SİLAH', c: '#ffe94a' }, { k: 'Enter', l: 'ATEŞ', c: '#ff3b3b' }] }, { stick: ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'], c: '#ff2bd6' }]],
    } : {
      left: [[{ stick: ['KeyW', 'KeyS', 'KeyA', 'KeyD'], c: '#39ff88' }]],
      right: [[{ k: 'KeyQ', l: 'SİLAH', c: '#ffe94a' }], [{ k: 'Space', l: 'ATEŞ', big: true, c: '#ff3b3b' }]],
    },
    modes(save) {
      const list = [
        { id: '1p', label: '1 Oyuncu', sub: 'Tek başına hayatta kal' },
        { id: '2p', label: '2 Oyuncu (Co-op)', sub: 'Aynı klavye: WASD+Space / Oklar+Enter' },
      ];
      if ((save.cp_1p || 1) > 1) list.push({ id: '1p-' + save.cp_1p, label: '1P Devam: Dalga ' + save.cp_1p, sub: 'Kayıt noktasından başla (' + MAPS[Math.floor((save.cp_1p - 1) / 5) % MAPS.length].name + ')' });
      if ((save.cp_2p || 1) > 1) list.push({ id: '2p-' + save.cp_2p, label: '2P Devam: Dalga ' + save.cp_2p, sub: 'Kayıt noktasından başla (' + MAPS[Math.floor((save.cp_2p - 1) / 5) % MAPS.length].name + ')' });
      return list;
    },
    stat(save) {
      const b = Math.max(save.best_1p || 0, save.best_2p || 0);
      return b ? 'Rekor: ' + b + ' • Dalga ' + Math.max(save.wave_1p || 0, save.wave_2p || 0) : '';
    },
    cover, create,
  });
})();
