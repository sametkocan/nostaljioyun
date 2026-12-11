/* ==========================================================
   USTA PARKURCU  (üstten görünüm park etme, 1P)
   - ↑ / W: gaz (geri giderken fren)   ↓ / S: fren, durunca geri vites
   - ← → / A D: direksiyon (bırakınca yavaşça ortalanır)
   - Space: el freni
   - Sarı alana, oktaki yöne bakacak şekilde park et ve 1 sn dur.
   - 3 çarpma hakkın var. Duba devirmek de çarpma sayılır.
   - 16 bölüm; yıldızlar: çarpmasız + hedef süre altı = 3 yıldız.
   ========================================================== */
(function () {
  'use strict';
  const W = 960, H = 540;
  const CL = 60, CW = 28, WB = 38;            // araç boyu, eni, dingil mesafesi
  const MAX_STEER = 0.62, STEER_RATE = 2.1, CENTER_RATE = 1.5;
  const ACC = 150, BRAKE = 330, MAXF = 175, MAXR = 75;
  const PI = Math.PI;

  /* ---------------- Bölüm yardımcıları ---------------- */
  const CAR_COLS = ['#c62f2f', '#2a6acc', '#e0e0e8', '#2f2f38', '#e0a020', '#3a9a5a', '#8a3acc', '#6a6a78', '#cc5a2a'];
  let colI = 0;
  const wall = (x, y, w, h, kind) => ({ t: 'rect', x, y, w, h, kind: kind || 'building' });
  const car = (x, y, a) => ({ t: 'car', x, y, a, col: CAR_COLS[(colI++) % CAR_COLS.length] });
  const cone = (x, y) => ({ t: 'cone', x, y });
  const tree = (x, y) => ({ t: 'tree', x, y });
  const frame = () => [wall(0, 0, W, 40, 'edge'), wall(0, 532, W, 8, 'edge'), wall(0, 0, 8, H, 'edge'), wall(952, 0, 8, H, 'edge')];
  function row(x0, y, a, n, step, skip) { const out = []; for (let i = 0; i < n; i++) if (!(skip || []).includes(i)) out.push(car(x0 + i * step, y, a)); return out; }

  const LEVELS = [
    {
      name: 'İlk Ders', par: 15, start: [140, 300, 0], spot: [720, 300, 80, 46, 0],
      tip: 'Sarı alana ileri gir, ok yönüne bak ve dur.',
      obs: () => [car(720, 236, 0), car(720, 364, 0), cone(480, 170), cone(480, 430), tree(300, 120), tree(620, 480)],
    },
    {
      name: 'Geri Vites', par: 18, start: [320, 350, PI], spot: [760, 300, 80, 46, PI],
      tip: '↓ ile dur, basılı tutunca geri vitese geçer. Geri geri gir.',
      obs: () => [car(760, 236, PI), car(760, 364, PI), wall(860, 200, 30, 200, 'hedge'), cone(560, 180), cone(560, 420)],
    },
    {
      name: 'Dik Park', par: 22, start: [120, 400, 0], spot: [480, 130, 74, 44, -PI / 2],
      tip: 'Aracın burnu duvara bakacak şekilde boşluğa gir.',
      obs: () => [wall(0, 40, W, 50, 'building'), ...row(200, 130, -PI / 2, 9, 70, [4]), wall(0, 500, W, 32, 'hedge')],
    },
    {
      name: 'Geri Dik Park', par: 28, start: [120, 380, 0], spot: [480, 130, 74, 44, PI / 2],
      tip: 'Bu sefer arkası duvara bakacak: geri geri gir.',
      obs: () => [wall(0, 40, W, 50, 'building'), ...row(200, 130, PI / 2, 9, 70, [4]), wall(0, 500, W, 32, 'hedge'), cone(700, 300), cone(260, 300)],
    },
    {
      name: 'Duba Slalomu', par: 26, start: [80, 285, 0], spot: [850, 285, 76, 44, 0],
      tip: 'Dubaların arasından zikzak çiz. Devrilen duba çarpma sayılır!',
      obs: () => [wall(0, 40, W, 110, 'building'), wall(0, 420, W, 112, 'building'),
        cone(260, 235), cone(360, 335), cone(460, 235), cone(560, 335), cone(660, 235),
        cone(800, 252), cone(900, 252), cone(800, 318), cone(900, 318)],
    },
    {
      name: 'Paralel Park', par: 30, start: [120, 330, 0], spot: [420, 160, 76, 40, 0],
      tip: 'Boşluğun ilerisine geç, geri vitesle direksiyonu kırarak yanaş.',
      obs: () => [wall(0, 40, W, 100, 'building'), car(140, 160, 0), car(210, 160, 0), car(280, 160, 0), car(560, 160, 0), car(630, 160, 0), car(700, 160, 0), car(770, 160, 0), wall(0, 450, W, 82, 'building'), tree(860, 420)],
    },
    {
      name: 'Dar Sokak', par: 32, start: [105, 480, -PI / 2], spot: [830, 455, 76, 42, PI / 2],
      tip: 'Köşeleri geniş dön. Duvarlar affetmez.',
      obs: () => [wall(0, 40, 60, 492), wall(60, 40, 900, 60), wall(150, 190, 630, 342), wall(880, 100, 72, 432), cone(330, 145), cone(600, 145)],
    },
    {
      name: 'Garaj', par: 26, start: [150, 420, 0], spot: [480, 112, 74, 44, -PI / 2],
      tip: 'Garajın kapısı dar. Önce aracı hizala.',
      obs: () => [wall(0, 40, W, 20, 'building'), wall(420, 60, 16, 110, 'garage'), wall(524, 60, 16, 110, 'garage'), wall(436, 60, 88, 10, 'garage'), car(330, 120, -PI / 2), car(640, 120, -PI / 2), cone(400, 230), cone(560, 230), wall(0, 500, W, 32, 'hedge')],
    },
    {
      name: 'Çapraz Park', par: 26, start: [90, 420, 0], spot: [470, 165, 74, 42, -PI / 4],
      tip: '45 derecelik yerlere yumuşak bir dönüşle gir.',
      obs: () => [wall(0, 40, W, 60, 'building'), car(250, 165, -PI / 4), car(330, 165, -PI / 4), car(390, 165, -PI / 4), car(550, 165, -PI / 4), car(610, 165, -PI / 4), car(690, 165, -PI / 4), wall(0, 490, W, 42, 'hedge'), cone(800, 330)],
    },
    {
      name: 'Sıkışık Paralel', par: 34, start: [100, 330, 0], spot: [442, 160, 70, 38, 0],
      tip: 'Boşluk daha dar. Sabırlı ol, birkaç manevra yapabilirsin.',
      obs: () => [wall(0, 40, W, 100, 'building'), car(220, 160, 0), car(290, 160, 0), car(360, 160, 0), car(525, 160, 0), car(595, 160, 0), car(665, 160, 0), wall(0, 450, W, 82, 'building'), cone(300, 400), cone(620, 400), cone(460, 420)],
    },
    {
      name: 'Otopark Labirenti', par: 40, start: [95, 480, -PI / 2], spot: [578, 290, 72, 42, -PI / 2],
      tip: 'Sıraların arasından dolaş, boş yeri bul.',
      obs: () => [wall(0, 40, W, 40, 'building'),
        ...row(200, 140, PI / 2, 14, 42, []),
        ...row(200, 290, -PI / 2, 9, 42, []), ...row(620, 290, -PI / 2, 4, 42, []),
        ...row(200, 440, PI / 2, 14, 42, [])],
    },
    {
      name: 'Ters Garaj', par: 34, start: [200, 270, 0], spot: [880, 270, 74, 44, PI],
      tip: 'Arabayı çevir ve garaja geri geri gir.',
      obs: () => [wall(820, 210, 132, 14, 'garage'), wall(820, 316, 132, 14, 'garage'), wall(940, 224, 12, 92, 'garage'), cone(600, 180), cone(600, 360), tree(400, 120), tree(400, 440), wall(0, 40, W, 30, 'hedge'), wall(0, 500, W, 32, 'hedge')],
    },
    {
      name: 'Kalabalık Cadde', par: 36, start: [880, 300, PI], spot: [420, 440, 72, 38, PI],
      tip: 'Sol şeritten ilerleyip sağdaki boşluğa paralel park et.',
      obs: () => [wall(0, 40, W, 190, 'building'), wall(0, 470, W, 62, 'building'),
        car(150, 440, PI), car(220, 440, PI), car(290, 440, PI), car(550, 440, PI), car(620, 440, PI), car(690, 440, PI),
        car(250, 260, 0), car(600, 260, 0), cone(420, 250), cone(800, 250)],
    },
    {
      name: 'Çıkmaz Sokak', par: 40, start: [220, 270, 0], spot: [120, 270, 74, 44, PI],
      tip: 'Sokak dar ve çıkmaz. Üç noktada dönüş yap, burnun çıkışa baksın.',
      obs: () => [wall(0, 40, W, 165), wall(0, 335, W, 197), wall(880, 205, 72, 130), cone(860, 220), cone(860, 320)],
    },
    {
      name: 'Son Prova', par: 44, start: [80, 300, 0], spot: [700, 160, 68, 37, 0],
      tip: 'Slalom, ardından dar bir paralel park.',
      obs: () => [wall(0, 40, W, 100, 'building'), wall(0, 450, W, 82, 'building'),
        cone(200, 260), cone(280, 360), cone(360, 260),
        car(480, 160, 0), car(550, 160, 0), car(625, 160, 0), car(775, 160, 0), car(845, 160, 0), cone(640, 410)],
    },
    {
      name: 'Usta Sınavı', par: 55, start: [100, 480, -PI / 2], spot: [820, 125, 70, 38, PI / 2],
      tip: 'Dar S sokak, sonra iki aracın arasına geri dik park. Bol şans usta!',
      obs: () => [wall(0, 40, 50, 492), wall(150, 220, 260, 312), wall(50, 40, 360, 90), wall(410, 330, 542, 202),
        cone(470, 200), cone(560, 270), cone(650, 200),
        wall(560, 40, 392, 50, 'building'), car(700, 125, PI / 2), car(760, 125, PI / 2), car(880, 125, PI / 2), cone(930, 260)],
    },
  ];

  /* ---------------- Geometri ---------------- */
  function corners(x, y, a, l, w) {
    const c = Math.cos(a), s = Math.sin(a), hl = l / 2, hw = w / 2;
    return [[x + c * hl - s * hw, y + s * hl + c * hw], [x + c * hl + s * hw, y + s * hl - c * hw], [x - c * hl + s * hw, y - s * hl - c * hw], [x - c * hl - s * hw, y - s * hl + c * hw]];
  }
  function satOverlap(A, B) {
    for (const P of [A, B]) for (let i = 0; i < 4; i++) {
      const [x1, y1] = P[i], [x2, y2] = P[(i + 1) % 4];
      const nx = y1 - y2, ny = x2 - x1;
      let amin = 1e9, amax = -1e9, bmin = 1e9, bmax = -1e9;
      for (const [x, y] of A) { const d = x * nx + y * ny; amin = Math.min(amin, d); amax = Math.max(amax, d); }
      for (const [x, y] of B) { const d = x * nx + y * ny; bmin = Math.min(bmin, d); bmax = Math.max(bmax, d); }
      if (amax < bmin || bmax < amin) return false;
    }
    return true;
  }
  function obbCircle(cx, cy, a, l, w, px, py, r) {
    const c = Math.cos(-a), s = Math.sin(-a), dx = px - cx, dy = py - cy;
    const lx = dx * c - dy * s, ly = dx * s + dy * c;
    const qx = RG.clamp(lx, -l / 2, l / 2), qy = RG.clamp(ly, -w / 2, w / 2);
    return (lx - qx) ** 2 + (ly - qy) ** 2 < r * r;
  }
  function rectCorners(o) { return [[o.x, o.y], [o.x + o.w, o.y], [o.x + o.w, o.y + o.h], [o.x, o.y + o.h]]; }

  /* ---------------- Çizim ---------------- */
  function drawCar(ctx, x, y, a, col, opt) {
    opt = opt || {};
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    ctx.fillStyle = 'rgba(0,0,0,.35)'; roundRect(ctx, -CL / 2 + 3, -CW / 2 + 4, CL, CW, 7); ctx.fill();
    // tekerlekler
    ctx.fillStyle = '#111';
    const st = opt.steer || 0;
    for (const [wx, wy, f] of [[WB / 2, -CW / 2, 1], [WB / 2, CW / 2, 1], [-WB / 2, -CW / 2, 0], [-WB / 2, CW / 2, 0]]) {
      ctx.save(); ctx.translate(wx, wy); if (f) ctx.rotate(st); ctx.fillRect(-6, -3, 12, 6); ctx.restore();
    }
    ctx.fillStyle = col; roundRect(ctx, -CL / 2, -CW / 2, CL, CW, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.18)'; roundRect(ctx, -CL / 2 + 2, -CW / 2 + 2, CL - 4, 5, 3); ctx.fill();
    // camlar
    ctx.fillStyle = '#1a2a3a'; roundRect(ctx, 6, -CW / 2 + 4, 12, CW - 8, 3); ctx.fill();
    ctx.fillStyle = '#1a2a3a'; roundRect(ctx, -22, -CW / 2 + 5, 8, CW - 10, 3); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.15)'; roundRect(ctx, -14, -CW / 2 + 4, 20, CW - 8, 3); ctx.fill();
    // farlar / stoplar
    ctx.fillStyle = opt.lights ? '#ffffc0' : '#d8d8a0'; ctx.fillRect(CL / 2 - 3, -CW / 2 + 3, 3, 6); ctx.fillRect(CL / 2 - 3, CW / 2 - 9, 3, 6);
    ctx.fillStyle = opt.brake ? '#ff2020' : '#801010'; ctx.fillRect(-CL / 2, -CW / 2 + 3, 3, 6); ctx.fillRect(-CL / 2, CW / 2 - 9, 3, 6);
    if (opt.reverse) { ctx.fillStyle = '#fff'; ctx.fillRect(-CL / 2, -2, 3, 4); }
    ctx.restore();
    if (opt.lights) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const fx = x + Math.cos(a) * CL / 2, fy = y + Math.sin(a) * CL / 2;
      const g = ctx.createRadialGradient(fx, fy, 0, fx, fy, 70);
      g.addColorStop(0, 'rgba(255,255,200,.18)'); g.addColorStop(1, 'rgba(255,255,200,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(fx, fy); ctx.arc(fx, fy, 70, a - 0.45, a + 0.45); ctx.fill();
      ctx.restore();
    }
  }
  function roundRect(g, x, y, w, h, r) {
    g.beginPath(); g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
    g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h); g.lineTo(x + r, y + h);
    g.quadraticCurveTo(x, y + h, x, y + h - r); g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath();
  }
  function drawCone(ctx, c) {
    ctx.save(); ctx.translate(c.x, c.y);
    if (c.down) {
      ctx.rotate(c.rot);
      ctx.fillStyle = '#ff7a1f'; ctx.beginPath(); ctx.moveTo(-9, -6); ctx.lineTo(9, 0); ctx.lineTo(-9, 6); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillRect(-4, -3, 3, 6);
    } else {
      ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.arc(2, 3, 9, 0, 7); ctx.fill();
      ctx.fillStyle = '#ff7a1f'; ctx.fillRect(-8, -8, 16, 16);
      ctx.fillStyle = '#ff8a2f'; ctx.beginPath(); ctx.arc(0, 0, 6, 0, 7); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 4, 0, 7); ctx.stroke();
    }
    ctx.restore();
  }
  function renderBg(L, obs) {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    g.fillStyle = '#2b2b33'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 2500; i++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,.03)' : 'rgba(0,0,0,.1)'; g.fillRect(Math.random() * W, Math.random() * H, 2, 2); }
    // park çizgileri (araç sıraları için)
    g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 2;
    for (const o of obs) if (o.t === 'car') {
      const cs = corners(o.x, o.y, o.a, CL + 14, CW + 18);
      g.beginPath(); g.moveTo(...cs[1]); g.lineTo(...cs[2]); g.moveTo(...cs[0]); g.lineTo(...cs[3]); g.stroke();
    }
    for (const o of obs) {
      if (o.t !== 'rect') continue;
      if (o.kind === 'edge') { g.fillStyle = '#15121f'; g.fillRect(o.x, o.y, o.w, o.h); continue; }
      // kaldırım
      g.fillStyle = '#6a6a78'; g.fillRect(o.x - 4, o.y - 4, o.w + 8, o.h + 8);
      if (o.kind === 'building') {
        g.fillStyle = '#3a3448'; g.fillRect(o.x, o.y, o.w, o.h);
        g.fillStyle = '#463e58'; g.fillRect(o.x + 6, o.y + 6, o.w - 12, o.h - 12);
        g.fillStyle = 'rgba(255,233,140,.25)';
        for (let x = o.x + 16; x < o.x + o.w - 20; x += 46) for (let y = o.y + 16; y < o.y + o.h - 16; y += 40) g.fillRect(x, y, 18, 12);
      } else if (o.kind === 'hedge') {
        g.fillStyle = '#1f4a22'; g.fillRect(o.x, o.y, o.w, o.h);
        g.fillStyle = '#2d6630'; for (let x = o.x + 8; x < o.x + o.w; x += 16) for (let y = o.y + 8; y < o.y + o.h; y += 16) { g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); }
      } else if (o.kind === 'garage') {
        g.fillStyle = '#8a7a6a'; g.fillRect(o.x, o.y, o.w, o.h);
        g.fillStyle = '#6a5a4a'; for (let x = o.x; x < o.x + o.w; x += 10) g.fillRect(x, o.y, 1, o.h);
      }
    }
    // hedef park yeri
    const [sx, sy, sl, sw, sa] = L.spot;
    const cs = corners(sx, sy, sa, sl, sw);
    g.save();
    g.fillStyle = 'rgba(255,233,74,.12)'; g.beginPath(); cs.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.closePath(); g.fill();
    g.strokeStyle = '#ffe94a'; g.lineWidth = 3; g.setLineDash([10, 6]); g.stroke(); g.setLineDash([]);
    // ok
    g.translate(sx, sy); g.rotate(sa);
    g.fillStyle = 'rgba(255,233,74,.7)';
    g.beginPath(); g.moveTo(sl / 2 - 8, 0); g.lineTo(sl / 2 - 24, -10); g.lineTo(sl / 2 - 24, -4); g.lineTo(-sl / 2 + 12, -4); g.lineTo(-sl / 2 + 12, 4); g.lineTo(sl / 2 - 24, 4); g.lineTo(sl / 2 - 24, 10); g.closePath(); g.fill();
    g.rotate(-sa);
    RG.text(g, 'P', 0, 0, { size: 14, color: '#2b2b33', shadow: false });
    g.restore();
    return c;
  }

  function cover(ctx, w, h, t) {
    ctx.save(); ctx.scale(w / 320, h / 200);
    ctx.fillStyle = '#2b2b33'; ctx.fillRect(0, 0, 320, 200);
    ctx.strokeStyle = 'rgba(255,255,255,.3)'; ctx.lineWidth = 2;
    for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.moveTo(20 + i * 44, 50); ctx.lineTo(20 + i * 44, 110); ctx.stroke(); }
    const cols = ['#c62f2f', '#2a6acc', null, '#e0a020', '#3a9a5a', '#8a3acc'];
    cols.forEach((c, i) => { if (c) { ctx.save(); ctx.scale(0.62, 0.62); drawCar(ctx, (42 + i * 44) / 0.62, 80 / 0.62, -PI / 2, c); ctx.restore(); } });
    ctx.strokeStyle = '#ffe94a'; ctx.setLineDash([5, 3]); ctx.strokeRect(112, 52, 40, 56); ctx.setLineDash([]);
    const k = (Math.sin(t * 1.3) + 1) / 2;
    ctx.save(); ctx.scale(0.62, 0.62);
    drawCar(ctx, (132 + (1 - k) * 60) / 0.62, (80 + (1 - k) * 70) / 0.62, -PI / 2 - (1 - k) * 0.9, '#00c8ff', { steer: -0.4 * (1 - k), lights: true });
    ctx.restore();
    for (const [x, y] of [[240, 160], [270, 175], [300, 160]]) drawCone(ctx, { x, y });
    RG.text(ctx, 'USTA PARKURCU', 160, 24, { size: 22, color: '#ffe94a', glow: '#ffe94a' });
    ctx.restore();
  }

  /* ---------------- Oyun ---------------- */
  function create(host) {
    const li = RG.clamp((parseInt(String(host.mode).replace('lv', ''), 10) || 1) - 1, 0, LEVELS.length - 1);
    const L = LEVELS[li];
    colI = li * 3;
    const obs = frame().concat(L.obs());
    const bg = renderBg(L, obs);
    const parts = new RG.Particles();
    const skids = [];
    const C = { x: L.start[0], y: L.start[1], a: L.start[2], v: 0, steer: 0, gear: 'D' };
    let hits = 0, hitCd = 0, time = 0, state = 'intro', stateT = 0, hold = 0, shake = 0, stars = 0, beepT = 0, flash = 0;
    const cones = obs.filter((o) => o.t === 'cone').map((o) => Object.assign(o, { vx: 0, vy: 0, rot: 0, down: false }));

    // motor sesi
    let eng = null, lastUpd = performance.now();
    function engineOn() {
      const S = RG.sound;
      if (eng || !S.ac || !S.master) return;
      try {
        const o = S.ac.createOscillator(), o2 = S.ac.createOscillator(), g = S.ac.createGain(), f = S.ac.createBiquadFilter();
        o.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 420;
        o.frequency.value = 48; o2.frequency.value = 24; g.gain.value = 0;
        o.connect(f); o2.connect(f); f.connect(g); g.connect(S.master); o.start(); o2.start();
        eng = { o, o2, g };
      } catch (e) { eng = null; }
    }
    const watchdog = setInterval(() => { if (eng && performance.now() - lastUpd > 150) eng.g.gain.value = 0; }, 100);

    function carPoly(x, y, a) { return corners(x, y, a, CL, CW); }
    function collides(x, y, a) {
      const P = carPoly(x, y, a);
      for (const o of obs) {
        if (o.t === 'rect') { if (satOverlap(P, rectCorners(o))) return o; }
        else if (o.t === 'car') { if (satOverlap(P, corners(o.x, o.y, o.a, CL, CW))) return o; }
        else if (o.t === 'tree') { if (obbCircle(x, y, a, CL, CW, o.x, o.y, 16)) return o; }
      }
      return null;
    }
    function coneHit(x, y, a) {
      for (const c of cones) if (!c.down && obbCircle(x, y, a, CL, CW, c.x, c.y, 8)) return c;
      return null;
    }
    function crash(px, py, soft) {
      if (hitCd > 0) return;
      hits++; hitCd = 0.8; shake = soft ? 4 : 9; flash = 0.3;
      host.sfx(soft ? 'kick' : 'heavy');
      parts.burst(px, py, { n: 16, color: ['#ffe94a', '#fff', '#ff8a1f'], speed: 180, life: 0.4 });
      if (hits >= 3) { state = 'fail'; stateT = 0; host.sfx('lose'); }
    }

    function update(dt) {
      lastUpd = performance.now();
      time += state === 'drive' ? dt : 0; stateT += dt;
      hitCd -= dt; shake = Math.max(0, shake - dt * 30); flash -= dt;
      parts.update(dt);
      if (state === 'intro') {
        if (stateT > 2.2 || host.hit('Space') || host.hit('Enter')) { state = 'drive'; stateT = 0; }
      }
      if (state === 'win' || state === 'fail') {
        C.v *= Math.max(0, 1 - 4 * dt);
        if (eng) eng.g.gain.value = 0.015;
        if (stateT > 1.2 && (host.hit('Space') || host.hit('Enter'))) {
          if (state === 'win' && li < LEVELS.length - 1) host.setMode('lv' + (li + 2)); else host.setMode(host.mode);
        }
        return;
      }
      if (state !== 'drive') return;
      engineOn();
      const up = host.down('ArrowUp') || host.down('KeyW');
      const dn = host.down('ArrowDown') || host.down('KeyS');
      const lf = host.down('ArrowLeft') || host.down('KeyA');
      const rt = host.down('ArrowRight') || host.down('KeyD');
      const hb = host.down('Space');
      // direksiyon
      if (lf && !rt) C.steer = Math.max(-MAX_STEER, C.steer - STEER_RATE * dt);
      else if (rt && !lf) C.steer = Math.min(MAX_STEER, C.steer + STEER_RATE * dt);
      else { const d = CENTER_RATE * dt * (0.3 + Math.min(1, Math.abs(C.v) / 80)); C.steer = Math.abs(C.steer) <= d ? 0 : C.steer - Math.sign(C.steer) * d; }
      // vites + gaz/fren
      let brake = false;
      if (C.gear === 'D') {
        if (up) C.v += ACC * dt;
        if (dn) { if (C.v > 2) { C.v -= BRAKE * dt; brake = true; } else { C.v = 0; C.gear = 'R'; host.sfx('click'); } }
      } else {
        if (dn) C.v -= ACC * 0.8 * dt;
        if (up) { if (C.v < -2) { C.v += BRAKE * dt; brake = true; } else { C.v = 0; C.gear = 'D'; host.sfx('click'); } }
      }
      if (hb) { const d = BRAKE * 1.3 * dt; C.v = Math.abs(C.v) <= d ? 0 : C.v - Math.sign(C.v) * d; brake = true; }
      if (!up && !dn) { const d = 45 * dt; C.v = Math.abs(C.v) <= d ? 0 : C.v - Math.sign(C.v) * d; }
      C.v = RG.clamp(C.v, -MAXR, MAXF);
      if (C.gear === 'D' && C.v < 0) C.v = 0;
      if (C.gear === 'R' && C.v > 0) C.v = 0;
      // bisiklet modeli (arka aks etrafında)
      const rx = C.x - Math.cos(C.a) * WB / 2, ry = C.y - Math.sin(C.a) * WB / 2;
      const na = C.a + (C.v / WB) * Math.tan(C.steer) * dt;
      const nrx = rx + Math.cos(C.a) * C.v * dt, nry = ry + Math.sin(C.a) * C.v * dt;
      const nx = nrx + Math.cos(na) * WB / 2, ny = nry + Math.sin(na) * WB / 2;
      const hitObj = collides(nx, ny, na);
      if (hitObj) {
        const px = (C.x + nx) / 2 + Math.cos(C.a) * Math.sign(C.v) * CL / 2, py = (C.y + ny) / 2 + Math.sin(C.a) * Math.sign(C.v) * CL / 2;
        if (Math.abs(C.v) > 12) crash(px, py, false);
        C.v = -C.v * 0.25;
        if (C.gear === 'D' && C.v < 0) C.v = 0; if (C.gear === 'R' && C.v > 0) C.v = 0;
      } else { C.x = nx; C.y = ny; C.a = na; }
      // dubalar
      const c = coneHit(C.x, C.y, C.a);
      if (c) {
        c.down = true; c.vx = Math.cos(C.a) * C.v * 1.4 + RG.rand(-30, 30); c.vy = Math.sin(C.a) * C.v * 1.4 + RG.rand(-30, 30); c.rot = Math.atan2(c.vy, c.vx); c.spin = RG.rand(-8, 8);
        const was = hitCd; hitCd = 0; crash(c.x, c.y, true); if (hitCd <= 0) hitCd = was;
      }
      for (const k of cones) if (k.down) { k.x += k.vx * dt; k.y += k.vy * dt; k.vx *= 1 - 3 * dt; k.vy *= 1 - 3 * dt; k.rot += (k.spin || 0) * dt; k.spin *= 1 - 3 * dt; }
      // patinaj izi
      if (Math.abs(C.v) > 60 && Math.abs(C.steer) > 0.4 || (brake && Math.abs(C.v) > 70)) {
        for (const s of [-1, 1]) skids.push([C.x - Math.cos(C.a) * WB / 2 - Math.sin(C.a) * s * CW / 2, C.y - Math.sin(C.a) * WB / 2 + Math.cos(C.a) * s * CW / 2]);
        if (skids.length > 600) skids.splice(0, 2);
      }
      // geri vites bip
      if (C.gear === 'R' && Math.abs(C.v) > 1) { beepT -= dt; if (beepT <= 0) { beepT = 0.55; host.sfx('tick'); } } else beepT = 0;
      // motor
      if (eng) {
        const thr = up || (C.gear === 'R' && dn) ? 1 : 0;
        eng.o.frequency.value = 46 + Math.abs(C.v) * 0.45 + thr * 14;
        eng.o2.frequency.value = (46 + Math.abs(C.v) * 0.45 + thr * 14) / 2;
        eng.g.gain.value = 0.035 + thr * 0.035;
      }
      // park kontrolü
      const [sx, sy, sl, sw, sa] = L.spot;
      const cs = carPoly(C.x, C.y, C.a);
      const ca = Math.cos(-sa), sn = Math.sin(-sa);
      let inside = true;
      for (const [x, y] of cs) {
        const dx = x - sx, dy = y - sy, lx = dx * ca - dy * sn, ly = dx * sn + dy * ca;
        if (Math.abs(lx) > sl / 2 + 1 || Math.abs(ly) > sw / 2 + 1) { inside = false; break; }
      }
      const aligned = Math.abs(RG.angleDiff(C.a, sa)) < 0.2;
      if (inside && aligned && Math.abs(C.v) < 6) {
        hold += dt;
        if (hold >= 1) {
          state = 'win'; stateT = 0; host.sfx('win');
          stars = hits === 0 && time <= L.par ? 3 : hits <= 1 ? 2 : 1;
          const s = host.load(), st = (s.stars || []).slice();
          st[li] = Math.max(st[li] || 0, stars);
          const bt = Object.assign({}, s.times || {});
          if (!bt[li] || time < bt[li]) bt[li] = Math.round(time * 10) / 10;
          host.save({ stars: st, times: bt, unlocked: Math.max(s.unlocked || 1, li + 2) });
          parts.burst(sx, sy, { n: 40, color: ['#ffe94a', '#39ff88', '#fff'], speed: 220, life: 0.9 });
        }
      } else hold = Math.max(0, hold - dt * 2);
      parkHint = inside ? (aligned ? (Math.abs(C.v) < 6 ? '' : 'DUR!') : 'YÖN YANLIŞ (oka bak)') : '';
    }
    let parkHint = '';

    function draw(ctx) {
      ctx.save();
      if (shake > 0) ctx.translate(RG.rand(-shake, shake) * 0.5, RG.rand(-shake, shake) * 0.5);
      ctx.drawImage(bg, 0, 0);
      ctx.fillStyle = 'rgba(10,10,10,.35)';
      for (const [x, y] of skids) ctx.fillRect(x - 1.5, y - 1.5, 3, 3);
      for (const o of obs) {
        if (o.t === 'car') drawCar(ctx, o.x, o.y, o.a, o.col);
        else if (o.t === 'tree') {
          ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.arc(o.x + 4, o.y + 5, 18, 0, 7); ctx.fill();
          ctx.fillStyle = '#1e4a26'; ctx.beginPath(); ctx.arc(o.x, o.y, 18, 0, 7); ctx.fill();
          ctx.fillStyle = '#2a6234'; ctx.beginPath(); ctx.arc(o.x - 5, o.y - 5, 10, 0, 7); ctx.fill();
        }
      }
      for (const c of cones) drawCone(ctx, c);
      drawCar(ctx, C.x, C.y, C.a, '#00c8ff', { steer: C.steer, lights: true, brake: (host.down('Space') || (C.gear === 'D' && host.down('ArrowDown')) || (C.gear === 'R' && host.down('ArrowUp'))), reverse: C.gear === 'R' });
      // park ilerleme halkası
      if (hold > 0 && state === 'drive') {
        ctx.strokeStyle = '#39ff88'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(C.x, C.y, 40, -PI / 2, -PI / 2 + PI * 2 * hold); ctx.stroke();
      }
      parts.draw(ctx);
      ctx.restore();
      if (flash > 0) { ctx.fillStyle = 'rgba(255,0,0,' + flash * 0.5 + ')'; ctx.fillRect(0, 0, W, H); }
      drawHud(ctx);
    }
    function drawHud(ctx) {
      ctx.fillStyle = 'rgba(5,3,15,.85)'; ctx.fillRect(0, 0, W, 40);
      RG.text(ctx, 'BÖLÜM ' + (li + 1) + ': ' + L.name.toUpperCase(), 14, 20, { size: 14, color: '#ffe94a', align: 'left' });
      // çarpma hakkı
      for (let i = 0; i < 3; i++) RG.text(ctx, '♥', 400 + i * 22, 20, { size: 18, color: i < 3 - hits ? '#ff5a7a' : '#333', shadow: false });
      RG.text(ctx, (Math.round(time * 10) / 10).toFixed(1) + ' sn  (hedef ' + L.par + ')', 560, 20, { size: 13, color: time <= L.par ? '#39ff88' : '#8f87bd' });
      // vites + direksiyon
      RG.text(ctx, C.gear, 760, 20, { size: 22, color: C.gear === 'R' ? '#ff3b3b' : '#39ff88', glow: C.gear === 'R' ? '#ff3b3b' : null });
      ctx.save(); ctx.translate(810, 20); ctx.rotate(C.steer * 2.2);
      ctx.strokeStyle = '#ddd'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 13, 0, 7); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-13, 0); ctx.lineTo(13, 0); ctx.moveTo(0, 0); ctx.lineTo(0, 13); ctx.stroke();
      ctx.fillStyle = '#ff3b3b'; ctx.fillRect(-2, -15, 4, 5);
      ctx.restore();
      RG.text(ctx, Math.round(Math.abs(C.v) * 0.3) + ' km/s', W - 14, 20, { size: 13, color: '#fff', align: 'right' });
      if (parkHint && state === 'drive') RG.text(ctx, parkHint, 480, 64, { size: 16, color: '#ff8a1f' });
      if (state === 'intro') {
        ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(0, 210, W, 110);
        RG.text(ctx, 'BÖLÜM ' + (li + 1) + ': ' + L.name.toUpperCase(), 480, 240, { size: 30, color: '#ffe94a', glow: '#ffe94a' });
        RG.text(ctx, L.tip, 480, 278, { size: 15, color: '#fff' });
        RG.text(ctx, RG.touchUI ? 'GAZ • FREN / geri vites • ◀ ▶ direksiyon • EL FRENİ' : '↑ gaz • ↓ fren / geri vites • ← → direksiyon • Space el freni', 480, 302, { size: 12, color: '#8f87bd' });
      }
      if (state === 'win' || state === 'fail') {
        ctx.fillStyle = 'rgba(0,0,0,' + Math.min(0.7, stateT) + ')'; ctx.fillRect(0, 0, W, H);
        if (state === 'win') {
          RG.text(ctx, 'MÜKEMMEL PARK!', 480, 180, { size: 44, color: '#39ff88', glow: '#39ff88' });
          for (let i = 0; i < 3; i++) RG.text(ctx, '★', 430 + i * 50, 245, { size: 44, color: i < stars ? '#ffe94a' : '#333', glow: i < stars ? '#ffe94a' : null });
          RG.text(ctx, 'Süre ' + time.toFixed(1) + ' sn (hedef ' + L.par + ')  •  Çarpma ' + hits + '/3', 480, 292, { size: 14, color: '#8f87bd' });
          RG.text(ctx, '3 yıldız = hiç çarpmadan, hedef sürenin altında', 480, 316, { size: 12, color: '#8f87bd' });
          if (stateT > 1.2) RG.text(ctx, li < LEVELS.length - 1 ? 'Space: sonraki bölüm  •  R: tekrar' : 'USTA PARKURCU OLDUN!  •  R: tekrar', 480, 356, { size: 15, color: '#00f0ff' });
        } else {
          RG.text(ctx, 'EHLİYETE EL KONDU!', 480, 210, { size: 40, color: '#ff3b3b', glow: '#ff3b3b' });
          RG.text(ctx, '3 kez çarptın.', 480, 258, { size: 16, color: '#8f87bd' });
          if (stateT > 1.2) RG.text(ctx, 'Space: tekrar dene', 480, 300, { size: 15, color: '#00f0ff' });
        }
      }
    }
    function destroy() {
      clearInterval(watchdog);
      if (eng) { try { eng.g.gain.value = 0; eng.o.stop(); eng.o2.stop(); eng.g.disconnect(); } catch (e) { /* */ } eng = null; }
    }
    return { update, draw, destroy };
  }

  Portal.register('usta-parkurcu', {
    controls: [['↑ / W', 'Gaz'], ['↓ / S', 'Fren / Geri'], ['← → / A D', 'Direksiyon'], ['Space', 'El freni']],
    touch: () => ({
      left: [[{ k: 'ArrowLeft', l: '◀', big: true }, { k: 'ArrowRight', l: '▶', big: true }]],
      right: [[{ k: 'Space', l: 'EL FRENİ', c: '#ffe94a' }], [{ k: 'ArrowDown', l: 'FREN', big: true, c: '#ff3b3b' }, { k: 'ArrowUp', l: 'GAZ', big: true, c: '#39ff88' }]],
    }),
    modes(save) {
      const un = save.unlocked || 1, st = save.stars || [], tm = save.times || {};
      return LEVELS.map((L, i) => {
        const s = st[i] || 0;
        return { id: 'lv' + (i + 1), label: (i + 1) + '. ' + L.name, locked: i + 1 > un, sub: i + 1 > un ? 'Kilitli' : s ? '★'.repeat(s) + '☆'.repeat(3 - s) + (tm[i] ? ' • ' + tm[i] + ' sn' : '') : 'Hedef ' + L.par + ' sn' };
      });
    },
    stat(save) {
      const n = (save.stars || []).reduce((a, b) => a + (b || 0), 0);
      return save.unlocked ? 'Bölüm ' + Math.min(save.unlocked, LEVELS.length) + '/' + LEVELS.length + ' • ★' + n + '/' + LEVELS.length * 3 : '';
    },
    cover, create,
  });
})();
