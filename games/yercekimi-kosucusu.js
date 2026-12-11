/* ==========================================================
   YERÇEKİMİ KOŞUCUSU — v3
   Havada asılı platformlar arasında tek tuşla yerçekimini çevir.
   Dönen testereler, bitiş çizgisi ve 4 farklı harita + sonsuz mod.
   1P: Space • 2P: W / ↑ • 4P: Q / P / C / M • İsteğe bağlı botlar
   ========================================================== */
(function () {
  'use strict';
  const PW = 22, PH = 30, TH = 16, ANCHOR = 380, SAW_R = 24;
  const LANES = [70, 140, 210, 280, 350, 420, 490];
  const COLORS = ['#ff2bd6', '#00f0ff', '#39ff88', '#ffe94a'];
  const MODES = {
    '1p': { humans: [['Space', 'Space']], bots: 0 },
    'sonsuz': { humans: [['Space', 'Space']], bots: 0, endless: true },
    '2p': { humans: [['KeyW', 'W'], ['ArrowUp', '↑']], bots: 0 },
    '4p': { humans: [['KeyQ', 'Q'], ['KeyP', 'P'], ['KeyC', 'C'], ['KeyM', 'M']], bots: 0 },
    '1p3b': { humans: [['Space', 'Space']], bots: 3 },
    '2p2b': { humans: [['KeyW', 'W'], ['ArrowUp', '↑']], bots: 2 },
  };
  const MAPS = [
    { id: 'neon', name: 'Neon Şehir', desc: 'Gün batımında klasik parkur', len: 9000, G: 2600, saw: 0.2, free: 0.25, vmax: 540, sky: 'sunset', pc: ['#1b1635', '#3d3470', '#00f0ff', '#ff2bd6'] },
    { id: 'fabrika', name: 'Testere Fabrikası', desc: 'Her yerde dönen testereler', len: 10000, G: 2600, saw: 0.5, free: 0.7, vmax: 540, sky: 'factory', pc: ['#2a1a0e', '#5a3a1a', '#ff9a1f', '#ffe94a'] },
    { id: 'uzay', name: 'Uzay İstasyonu', desc: 'Düşük yerçekimi, uzun süzülmeler', len: 11000, G: 1800, saw: 0.3, free: 0.4, vmax: 580, sky: 'space', pc: ['#0e1a2a', '#1e3a5a', '#39ff88', '#00f0ff'] },
    { id: 'orman', name: 'Gece Ormanı', desc: 'Ağır yerçekimi, hızlı tepki', len: 12000, G: 3000, saw: 0.35, free: 0.45, vmax: 600, sky: 'forest', pc: ['#0f1f12', '#24452a', '#7dff6a', '#ffe94a'] },
    { id: 'sonsuz', name: 'Sonsuz Koşu', desc: 'Bitiş yok, en uzağa git', len: Infinity, G: 2600, saw: 0.3, free: 0.4, vmax: 640, sky: 'sunset', pc: ['#1b1635', '#3d3470', '#00f0ff', '#ff2bd6'] },
  ];
  const ROUNDS = 5; // en çok turu alan kazanır (eşitlikte uzatma turu)
  const RACE_MAPS = MAPS.filter((m) => m.id !== 'sonsuz');

  /* ---------------- Çizim ---------------- */
  function drawRunner(ctx, x, y, color, up, t, num, label, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    ctx.translate(x + PW / 2, y + PH / 2);
    if (up) ctx.scale(1, -1);
    const s = Math.sin(t * 22);
    ctx.fillStyle = '#1a1530';
    ctx.save(); ctx.translate(-3, 3); ctx.rotate(s * 0.7); ctx.fillRect(-2.5, 0, 5, 12); ctx.fillStyle = color; ctx.fillRect(-3, 10, 8, 4); ctx.restore();
    ctx.fillStyle = '#2a2448';
    ctx.save(); ctx.translate(3, 3); ctx.rotate(-s * 0.7); ctx.fillRect(-2.5, 0, 5, 12); ctx.fillStyle = color; ctx.fillRect(-3, 10, 8, 4); ctx.restore();
    ctx.shadowColor = color; ctx.shadowBlur = 10;
    ctx.fillStyle = '#e9e6ff'; ctx.fillRect(-7, -9, 14, 13);
    ctx.fillStyle = color; ctx.fillRect(-7, -1, 14, 3);
    ctx.save(); ctx.translate(0, -6); ctx.rotate(-s * 0.9); ctx.fillStyle = '#c9c4ee'; ctx.fillRect(-2, 0, 4, 10); ctx.restore();
    ctx.fillStyle = '#f4f2ff'; ctx.fillRect(-6, -17, 13, 9);
    ctx.shadowBlur = 0;
    ctx.fillStyle = color; ctx.fillRect(1, -15, 7, 4);
    if (num) {
      ctx.save(); if (up) ctx.scale(1, -1);
      ctx.fillStyle = '#05030f'; ctx.font = 'bold 8px ' + RG.FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(num), 0, up ? 3 : -4); ctx.restore();
    }
    ctx.restore();
    if (label) RG.text(ctx, label, x + PW / 2, up ? y + PH + 12 : y - 10, { size: 11, color, shadow: false });
  }
  function drawSaw(ctx, x, y, r, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    ctx.fillStyle = '#c9ced6';
    ctx.beginPath();
    const n = 12;
    for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2, rr = i % 2 ? r * 0.78 : r; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#ff2b4d'; ctx.lineWidth = 2; ctx.shadowColor = '#ff2b4d'; ctx.shadowBlur = 10; ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#5b6170'; ctx.beginPath(); ctx.arc(0, 0, r * 0.4, 0, 7); ctx.fill();
    ctx.fillStyle = '#20242c'; ctx.beginPath(); ctx.arc(0, 0, r * 0.15, 0, 7); ctx.fill();
    ctx.restore();
  }
  function drawSky(ctx, camX, t, kind) {
    const g = ctx.createLinearGradient(0, 0, 0, 540);
    if (kind === 'factory') { g.addColorStop(0, '#120804'); g.addColorStop(0.7, '#3a1a08'); g.addColorStop(1, '#6a2e0a'); }
    else if (kind === 'space') { g.addColorStop(0, '#02030a'); g.addColorStop(1, '#0a1230'); }
    else if (kind === 'forest') { g.addColorStop(0, '#020a10'); g.addColorStop(0.7, '#0a2a2a'); g.addColorStop(1, '#123a2a'); }
    else { g.addColorStop(0, '#120634'); g.addColorStop(0.55, '#3a0f5a'); g.addColorStop(0.8, '#ff4d8d'); g.addColorStop(1, '#ffb36b'); }
    ctx.fillStyle = g; ctx.fillRect(0, 0, 960, 540);
    if (kind === 'space') {
      for (let i = 0; i < 90; i++) { const x = ((i * 113 - camX * (0.05 + (i % 3) * 0.05)) % 960 + 960) % 960; ctx.fillStyle = 'rgba(255,255,255,' + (0.3 + (i % 4) * 0.15) + ')'; ctx.fillRect(x, (i * 59) % 540, 2, 2); }
      ctx.fillStyle = '#2a3a7a'; ctx.beginPath(); ctx.arc(760 - (camX * 0.02) % 200, 150, 70, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(0,240,255,.35)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(760 - (camX * 0.02) % 200, 150, 110, 18, -0.3, 0, 7); ctx.stroke();
      return;
    }
    if (kind === 'sunset') {
      ctx.fillStyle = 'rgba(255,214,120,.85)'; ctx.beginPath(); ctx.arc(720, 400, 90, 0, 7); ctx.fill();
      ctx.fillStyle = '#3a0f5a'; for (let i = 0; i < 6; i++) ctx.fillRect(620, 360 + i * 14, 200, 3 + i);
    }
    if (kind === 'forest') { ctx.fillStyle = '#e8f4d0'; ctx.beginPath(); ctx.arc(780, 110, 46, 0, 7); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,255,255,.08)';
    for (let i = 0; i < 6; i++) {
      const x = ((i * 260 - camX * 0.08) % 1560 + 1560) % 1560 - 300, y = 70 + (i * 53) % 160;
      ctx.beginPath(); ctx.ellipse(x, y, 90, 18, 0, 0, 7); ctx.ellipse(x + 50, y - 10, 60, 16, 0, 0, 7); ctx.fill();
    }
    const layers = kind === 'forest' ? [[0.15, '#06201a', 380], [0.3, '#031410', 430]] : kind === 'factory' ? [[0.15, '#2a1206', 380], [0.3, '#1a0a03', 430]] : [[0.15, '#2a0b4a', 380], [0.3, '#1a0733', 430]];
    for (const [k, col, base] of layers) {
      ctx.fillStyle = col;
      for (let i = 0; i < 26; i++) {
        const w = 40 + (i * 29) % 50, h = 60 + (i * 71) % 140;
        const x = ((i * 70 - camX * k) % 1820 + 1820) % 1820 - 100;
        if (kind === 'forest') { ctx.beginPath(); ctx.moveTo(x, base + 200); ctx.lineTo(x + w / 2, base - h + 140); ctx.lineTo(x + w, base + 200); ctx.fill(); }
        else {
          ctx.fillRect(x, base - h + 160, w, h + 200);
          if (kind === 'factory' && i % 4 === 0) ctx.fillRect(x + w * 0.3, base - h + 100, 10, 60);
        }
      }
    }
  }
  function drawPlatform(ctx, x, y, w, pc) {
    ctx.fillStyle = pc[0]; ctx.fillRect(x, y, w, TH);
    ctx.fillStyle = pc[1]; ctx.fillRect(x, y + 3, w, 3); ctx.fillRect(x, y + TH - 6, w, 3);
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    for (let i = x + 6; i < x + w - 6; i += 14) ctx.fillRect(i, y + 6, 6, 4);
    ctx.fillStyle = pc[2]; ctx.shadowColor = pc[2]; ctx.shadowBlur = 8;
    ctx.fillRect(x, y, w, 2); ctx.fillRect(x, y + TH - 2, w, 2);
    ctx.shadowBlur = 0;
    ctx.fillStyle = pc[3]; ctx.fillRect(x, y, 3, TH); ctx.fillRect(x + w - 3, y, 3, TH);
  }

  function cover(ctx, w, h, t) {
    ctx.save(); ctx.scale(w / 320, h / 200);
    ctx.save(); ctx.scale(1 / 3, 200 / 540); drawSky(ctx, t * 200, t, 'sunset');
    const pc = MAPS[0].pc;
    drawPlatform(ctx, 0, 430, 420, pc); drawPlatform(ctx, 300, 140, 380, pc); drawPlatform(ctx, 620, 350, 340, pc); drawPlatform(ctx, 80, 70, 200, pc);
    drawSaw(ctx, 520, 156, 34, t * 6); drawSaw(ctx, 820, 350, 34, -t * 6);
    ctx.fillStyle = '#fff'; for (let y = 0; y < 540; y += 30) { ctx.fillRect(900, y, 15, 15); ctx.fillRect(915, y + 15, 15, 15); }
    ctx.restore();
    ctx.save(); ctx.scale(1.4, 1.4);
    drawRunner(ctx, 40, 93, '#00f0ff', false, t, 2);
    drawRunner(ctx, 130, 38, '#ff2bd6', true, t, 1);
    drawRunner(ctx, 180, 92, '#39ff88', false, t, 3);
    ctx.restore();
    RG.text(ctx, 'YERÇEKİMİ', 160, 104, { size: 26, color: '#fff', glow: '#ff2bd6' });
    RG.text(ctx, 'KOŞUCUSU', 160, 130, { size: 18, color: '#00f0ff', glow: '#00f0ff' });
    ctx.restore();
  }

  /* =========================================================
     OYUN
     ========================================================= */
  function create(host) {
    const modeId = host.mode || '1p';
    const M = MODES[modeId];
    const sv = host.load();
    const parts = new RG.Particles();
    const total = M.humans.length + M.bots;
    const solo = total === 1;
    const points = new Array(total).fill(0);
    // harita sırası: her tur farklı harita (karıştırılmış, art arda tekrar yok)
    let order = [], lastMapId = sv.lastMap || null;
    function nextMap() {
      if (M.endless) return MAPS.find((m) => m.id === 'sonsuz');
      if (!order.length) {
        order = RACE_MAPS.slice().sort(() => Math.random() - 0.5);
        if (order[0].id === lastMapId) order.push(order.shift());
      }
      const m = order.shift(); lastMapId = m.id; return m;
    }
    let map = MAPS[0], G = 2600;
    let plats, saws, corridors, gen, camX, speed, elapsed, runners, state = 'count', stateT = 0, roundNo = 0;
    let roundWinner = null, champion = null, newRecord = false, toasts = [], finishX = Infinity, finishTime = 0;

    /* ---------- Seviye üretimi ---------- */
    function travelTime(d) { d = Math.max(4, d); const v0 = 150; return (-v0 + Math.sqrt(v0 * v0 + 2 * G * d)) / G; }
    function hitsCorridor(x1, x2, y1, y2) {
      for (const c of corridors) if (x1 < c.x2 && x2 > c.x1 && y1 < c.y2 && y2 > c.y1) return true;
      return false;
    }
    function nearPlat(r, gapX, gapY) {
      for (const p of plats) if (r.x < p.x + p.w + gapX && r.x + r.w + gapX > p.x && r.y < p.y + p.h + gapY && r.y + r.h + gapY > p.y) return true;
      return false;
    }
    function genNext() {
      const P = gen.last, g = gen.g;
      const d01 = RG.clamp(gen.count / 60, 0, 1);
      const vlo = speed * 0.95, vhi = Math.min(map.vmax + 60, speed + 90 + gen.count * 2);
      const fallLanes = LANES.filter((y) => (g > 0 ? y > P.y + 60 : y < P.y - 60));
      const flipLanes = LANES.filter((y) => (g > 0 ? y < P.y - 60 : y > P.y + 60));
      let flip = Math.random() < 0.62;
      if (flip && !flipLanes.length) flip = false;
      if (!flip && !fallLanes.length) flip = true;
      const by = RG.pick(flip ? flipLanes : fallLanes);
      const d = !flip ? (g > 0 ? by - P.y : P.y - by) : (g > 0 ? (P.y - PH) - (by + TH) : by - (P.y + TH + PH));
      const tt = travelTime(d);
      const hlo = vlo * tt, hhi = vhi * tt;
      const end = P.x + P.w;
      let bx, bend;
      if (!flip) {
        bx = end - RG.rand(0, 120) + hlo * RG.rand(0, 0.7);
        bend = end + hhi + RG.rand(160, 420 - d01 * 180);
      } else {
        bx = Math.max(end + hlo - RG.rand(60, 280 - d01 * 120), P.x + hhi * 0.6);
        bend = Math.max(bx + 220, end + hhi + RG.rand(140, 420 - d01 * 200));
      }
      const B = { x: bx, y: by, w: bend - bx, h: TH };
      const gNew = flip ? -g : g;
      const landEnd = end + hhi;
      corridors.push({ x1: Math.min(P.x, bx) - 20, x2: bend + 20, y1: Math.min(P.y, by) - PH - 8, y2: Math.max(P.y, by) + TH + PH + 8 });
      plats.push(B);

      // testere koridoru: paralel iki platform, testereler sırayla iki yüzeyde
      const sawRate = map.len === Infinity ? Math.min(0.5, 0.1 + gen.count * 0.006) : map.saw;
      if (gen.count > 2 && Math.random() < sawRate) {
        const py = gNew > 0 ? by - 140 : by + 140;
        if (py >= LANES[0] && py <= LANES[LANES.length - 1]) {
          const dd = 140 - TH - PH, ft = travelTime(dd) * (vhi + 40);
          const S = ft * 2 + SAW_R * 2 + RG.rand(150, 280);
          const x1 = Math.max(landEnd + 220, B.x + 300);
          const n = Math.random() < 0.5 ? 2 : 4;
          const partner = { x: x1 - 260, y: py, w: (n - 1) * S + 260 + SAW_R + 50, h: TH };
          if (!nearPlat(partner, 30, 40)) {
            plats.push(partner);
            const surfB = gNew > 0 ? by : by + TH, surfP = gNew > 0 ? py + TH : py;
            for (let i = 0; i < n; i++) {
              const sx = x1 + i * S;
              saws.push({ x: sx, y: i % 2 === 0 ? surfB : surfP, ax: 0, ay: 0, ph: 0, sp: 0, r: SAW_R, spin: (Math.random() < 0.5 ? -1 : 1) * 8 });
            }
            const needEnd = x1 + (n - 1) * S + 320;
            if (B.x + B.w < needEnd) B.w = needEnd - B.x;
            corridors.push({ x1: partner.x - 20, x2: B.x + B.w, y1: Math.min(by, py) - 10, y2: Math.max(by, py) + TH + 10 });
          }
        }
      }
      if (corridors.length > 8) corridors.shift();

      // süs platformları ve serbest (hareketli) testereler — yolu kapatmazlar
      const nDecoy = RG.randInt(0, 2);
      for (let k = 0; k < nDecoy; k++) {
        const dr = { x: RG.rand(end - 200, B.x + B.w - 100), y: RG.pick(LANES), w: RG.rand(70, 220), h: TH };
        if (!hitsCorridor(dr.x, dr.x + dr.w, dr.y, dr.y + dr.h) && !nearPlat(dr, 40, 50)) plats.push(dr);
      }
      if (Math.random() < map.free) {
        const ay = Math.random() < 0.5 ? RG.rand(30, 70) : 0, ax = ay ? 0 : RG.rand(30, 80);
        const sx = RG.rand(end, B.x + B.w), sy = RG.rand(90, 470);
        const r = RG.rand(18, 28);
        if (!hitsCorridor(sx - ax - r - 12, sx + ax + r + 12, sy - ay - r - 12, sy + ay + r + 12)) saws.push({ x: sx, y: sy, ax, ay, ph: Math.random() * 6, sp: RG.rand(1.5, 3), r, spin: 10 });
      }
      gen.last = B; gen.g = gNew; gen.count++;
      // bitiş: son platformu uzat
      if (B.x + B.w > finishX - 400) { B.w = finishX + 1800 - B.x; gen.done = true; }
    }
    function buildWorld() {
      plats = []; saws = []; corridors = [];
      finishX = map.len === Infinity ? Infinity : map.len + 300;
      const start = { x: -300, y: 420, w: 1250, h: TH };
      plats.push(start);
      plats.push({ x: 150, y: 140, w: 520, h: TH });
      gen = { last: start, g: 1, count: 0, done: false };
      corridors.push({ x1: -300, x2: 950, y1: 140, y2: 420 + TH });
      while (!gen.done && gen.last.x + gen.last.w < 2600) genNext();
    }
    const sawAt = (s, time) => [s.x + s.ax * Math.sin(s.ph + time * s.sp), s.y + s.ay * Math.sin(s.ph + time * s.sp)];
    function sawHit(r, time) {
      for (const s of saws) {
        if (s.x + s.ax + s.r < r.x || s.x - s.ax - s.r > r.x + PW) continue;
        const [x, y] = sawAt(s, time);
        const cx = RG.clamp(x, r.x, r.x + PW), cy = RG.clamp(y, r.y, r.y + PH);
        if ((x - cx) ** 2 + (y - cy) ** 2 < (s.r - 4) ** 2) return true;
      }
      return false;
    }

    function newRound() {
      roundNo++;
      map = nextMap(); G = map.G;
      if (solo) host.save({ lastMap: map.id });
      speed = 300; elapsed = 0; camX = 0;
      buildWorld();
      parts.list.length = 0; toasts = [];
      runners = [];
      let idx = 0;
      M.humans.forEach(([key, label]) => { runners.push(mkRunner(idx, key, total > 1 ? label : null, false)); idx++; });
      for (let b = 0; b < M.bots; b++) { runners.push(mkRunner(idx, null, null, true)); idx++; }
      state = 'count'; stateT = 0; roundWinner = null;
    }
    function mkRunner(i, key, label, bot) {
      return { i, key, label, bot, color: COLORS[i % 4], num: i + 1, x: 300 - i * 30, y: 420 - PH, vy: 0, g: 1, ground: true, coyote: 0, alive: true, dist: 0, done: false, ai: { t: RG.rand(0, 0.1), delay: 0, err: 0.02 } };
    }
    const nameOf = (r) => (r.bot ? 'BOT ' + r.num : total > 1 ? '[' + r.label + ']' : 'SEN');

    /* ---------- Fizik ---------- */
    function stepRunner(r, dt, list, wantFlip, sim) {
      r.coyote = r.ground ? 0.08 : r.coyote - dt;
      if (wantFlip && r.coyote > 0) {
        r.g = -r.g; r.vy = r.g * 150; r.ground = false; r.coyote = 0;
        if (!sim) { host.sfx('flip'); parts.burst(r.x - camX + PW / 2, r.g > 0 ? r.y : r.y + PH, { n: 8, color: r.color, speed: 120, life: 0.3 }); }
      }
      const sx = r.x - camX;
      r.x += speed * (sx < ANCHOR - 60 ? 1.08 : 1) * dt;
      for (const p of list) if (r.x < p.x + p.w && r.x + PW > p.x && r.y < p.y + p.h && r.y + PH > p.y) r.x = Math.min(r.x, p.x - PW);
      r.vy = RG.clamp(r.vy + G * r.g * dt, -1100, 1100);
      r.y += r.vy * dt;
      r.ground = false;
      for (const p of list) {
        if (r.x < p.x + p.w && r.x + PW > p.x && r.y < p.y + p.h && r.y + PH > p.y) {
          if (r.vy > 0) { r.y = p.y - PH; if (r.g > 0) r.ground = true; }
          else { r.y = p.y + p.h; if (r.g < 0) r.ground = true; }
          r.vy = 0;
        }
      }
    }
    const nearPlats = (x) => plats.filter((p) => p.x + p.w > x - 60 && p.x < x + 900);

    /* ---------- Bot ---------- */
    function simulate(r, flipAt, list) {
      const s = { x: r.x, y: r.y, vy: r.vy, g: r.g, ground: r.ground, coyote: r.coyote };
      const dt = 1 / 30;
      let cam = camX;
      for (let k = 0; k < 45; k++) {
        stepRunner(s, dt, list, k === flipAt, true);
        cam += speed * dt;
        if (s.y < -60 || s.y > 600 || s.x - cam < 40 || sawHit(s, elapsed + k * dt)) return k * dt;
      }
      return 45 * dt;
    }
    function botDecide(r, dt) {
      const ai = r.ai;
      if (ai.delay > 0) { ai.delay -= dt; if (ai.delay <= 0 && ai.pending) { ai.pending = false; return true; } return false; }
      ai.t -= dt;
      if (ai.t > 0 || !r.ground) return false;
      ai.t = 0.07;
      const list = nearPlats(r.x);
      const H = 45 / 30 - 0.01;
      const none = simulate(r, -1, list);
      const keep = Math.max(none, simulate(r, 6, list), simulate(r, 12, list));
      const flipNow = simulate(r, 0, list);
      if ((none < H && flipNow >= H) || flipNow > keep + 0.04) {
        ai.pending = true; ai.delay = RG.rand(0.005, 0.04) + (Math.random() < ai.err ? 0.2 : 0);
      }
      return false;
    }

    function kill(r) {
      if (!r.alive || r.done) return;
      r.alive = false;
      const sx = RG.clamp(r.x - camX + PW / 2, 10, 950), sy = RG.clamp(r.y + PH / 2, 20, 520);
      parts.burst(sx, sy, { n: 40, color: [r.color, '#fff'], speed: 320, life: 0.8, size: 5 });
      host.sfx('explosion');
      if (!solo) toasts.push({ txt: nameOf(r) + ' ELENDİ', color: r.color, life: 1.6 });
    }
    function endRound(winner) {
      state = 'roundEnd'; stateT = 0; roundWinner = winner;
      if (winner) {
        points[winner.i]++;
      }
      if (roundNo >= ROUNDS) {
        const top = Math.max(...points), leaders = runners.filter((r) => points[r.i] === top);
        if (leaders.length === 1) {
          champion = leaders[0];
          if (!champion.bot && M.bots) { const s = host.load(); host.save({ botWins: (s.botWins || 0) + 1 }); }
        }
      }
      host.sfx(winner && !winner.bot ? 'win' : 'lose');
    }

    function update(dt) {
      parts.update(dt);
      for (const t of toasts) t.life -= dt;
      toasts = toasts.filter((t) => t.life > 0);
      stateT += dt;
      if (state === 'count') {
        const prev = Math.ceil(3 - (stateT - dt));
        if (Math.ceil(3 - stateT) !== prev) host.sfx(stateT >= 3 ? 'powerup' : 'tick');
        if (stateT >= 3) { state = 'run'; stateT = 0; }
        return;
      }
      if (state === 'roundEnd') {
        if (stateT > 2.6 && !champion) newRound();
        if (champion && stateT > 1.5 && (host.hit('Space') || host.hit('Enter'))) host.setMode(modeId);
        return;
      }
      if (state === 'over' || state === 'finished') {
        if (stateT > 1.2 && (host.hit('Space') || host.hit('Enter'))) newRound();
        return;
      }
      elapsed += dt;
      speed = Math.min(map.vmax, 300 + elapsed * 7);
      while (!gen.done && gen.last.x + gen.last.w < camX + 1700) genNext();
      plats = plats.filter((p) => p.x + p.w > camX - 120);
      saws = saws.filter((s) => s.x + s.ax + s.r > camX - 60);

      for (const r of runners) {
        if (!r.alive) continue;
        const flip = r.bot ? botDecide(r, dt) : host.hit(r.key);
        stepRunner(r, dt, nearPlats(r.x), flip, false);
        r.dist = Math.max(0, Math.floor((r.x - 300) / 40));
        if (sawHit(r, elapsed)) kill(r);
      }
      const alive = runners.filter((r) => r.alive);
      const leader = alive.reduce((a, b) => (b.x > a.x ? b : a), alive[0] || runners[0]);
      camX = Math.max(camX + speed * 0.9 * dt, leader.x - ANCHOR);
      for (const r of alive) if (r.y < -70 || r.y > 610 || r.x - camX < -PW) kill(r);

      // bitiş çizgisi
      const over = runners.filter((r) => r.alive && r.x >= finishX).sort((a, b) => b.x - a.x || Math.random() - 0.5);
      const crossed = over[0];
      if (crossed) {
        parts.burst(480, 270, { n: 80, color: ['#fff', '#ffe94a', crossed.color], speed: 420, life: 1.2, size: 6 });
        if (solo) {
          state = 'finished'; stateT = 0; finishTime = elapsed;
          const times = Object.assign({}, host.load().times || {});
          newRecord = !times[map.id] || elapsed < times[map.id];
          if (newRecord) { times[map.id] = elapsed; host.save({ times }); }
          host.sfx('win');
        } else { crossed.done = true; endRound(crossed); }
        return;
      }
      const left = runners.filter((r) => r.alive);
      if (solo && left.length === 0) {
        state = 'over'; stateT = 0;
        const d = runners[0].dist;
        newRecord = false;
        if (map.id === 'sonsuz' && d > (sv.best || 0)) { newRecord = true; host.save({ best: d }); }
        host.sfx(newRecord ? 'win' : 'lose');
      } else if (!solo && left.length <= 1) endRound(left[0] || null);
    }

    function fmt(s) { return s.toFixed(2) + ' sn'; }

    function draw(ctx) {
      const t = performance.now() / 1000;
      drawSky(ctx, camX, t, map.sky);
      ctx.save(); ctx.translate(-Math.round(camX), 0);
      // bitiş çizgisi
      if (finishX - camX < 1000) {
        for (let y = 0; y < 540; y += 20) for (let k = 0; k < 2; k++) { ctx.fillStyle = (y / 20 + k) % 2 ? '#fff' : '#111'; ctx.fillRect(finishX + k * 20, y, 20, 20); }
        RG.text(ctx, 'BİTİŞ', finishX + 20, 70, { size: 18, color: '#ffe94a', glow: '#ffe94a' });
      }
      for (const p of plats) if (p.x - camX < 980 && p.x + p.w - camX > -20) drawPlatform(ctx, p.x, p.y, p.w, map.pc);
      for (const s of saws) {
        if (s.x - camX > 1020 || s.x - camX < -80) continue;
        if (s.ax || s.ay) { ctx.strokeStyle = 'rgba(255,255,255,.15)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(s.x - s.ax, s.y - s.ay); ctx.lineTo(s.x + s.ax, s.y + s.ay); ctx.stroke(); }
        const [x, y] = sawAt(s, elapsed);
        drawSaw(ctx, x, y, s.r, elapsed * s.spin);
      }
      for (const r of runners) if (r.alive) drawRunner(ctx, r.x, r.y, r.color, r.g < 0, t * (state === 'run' ? 1 : 0.2), total > 1 ? r.num : null, total > 1 && !r.bot ? r.label : null);
      ctx.restore();
      parts.draw(ctx);
      for (const r of runners) {
        if (!r.alive) continue;
        if (r.y < 0) { ctx.fillStyle = r.color; ctx.beginPath(); ctx.moveTo(r.x - camX + 11, 40); ctx.lineTo(r.x - camX + 3, 52); ctx.lineTo(r.x - camX + 19, 52); ctx.fill(); }
        if (r.y > 540) { ctx.fillStyle = r.color; ctx.beginPath(); ctx.moveTo(r.x - camX + 11, 536); ctx.lineTo(r.x - camX + 3, 524); ctx.lineTo(r.x - camX + 19, 524); ctx.fill(); }
      }
      const gl = ctx.createLinearGradient(0, 0, 40, 0); gl.addColorStop(0, 'rgba(255,43,77,.45)'); gl.addColorStop(1, 'rgba(255,43,77,0)');
      ctx.fillStyle = gl; ctx.fillRect(0, 0, 40, 540);

      // HUD
      ctx.fillStyle = 'rgba(5,3,15,.6)'; ctx.fillRect(0, 0, 960, 34);
      if (solo) {
        if (map.len === Infinity) {
          RG.text(ctx, runners[0].dist + ' m', 480, 18, { size: 22, color: '#fff', glow: '#ff2bd6' });
          RG.text(ctx, 'REKOR ' + Math.max(sv.best || 0, runners[0].dist) + ' m', 940, 18, { size: 13, color: '#ffe94a', align: 'right' });
        } else {
          RG.text(ctx, map.name + ' • ' + fmt(elapsed), 20, 18, { size: 14, color: '#fff', align: 'left' });
          const best = (host.load().times || {})[map.id];
          if (best) RG.text(ctx, 'En iyi ' + fmt(best), 940, 18, { size: 13, color: '#ffe94a', align: 'right' });
        }
      } else {
        runners.forEach((r, i) => {
          RG.text(ctx, nameOf(r) + ' ' + '★'.repeat(points[i]) + (points[i] ? '' : '0'), 14 + i * 236, 18, { size: 13, align: 'left', color: r.alive ? r.color : '#555', shadow: false });
        });
      }
      // ilerleme çubuğu
      if (finishX !== Infinity) {
        ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(280, 40, 400, 6);
        ctx.fillStyle = '#fff'; ctx.fillRect(678, 36, 4, 14);
        for (const r of runners) {
          if (!r.alive) continue;
          const k = RG.clamp((r.x - 300) / (finishX - 300), 0, 1);
          ctx.fillStyle = r.color; ctx.fillRect(280 + k * 400 - 3, 37, 6, 12);
        }
      }
      RG.text(ctx, 'HIZ ' + Math.round(speed / 10), 940, 528, { size: 11, color: 'rgba(255,255,255,.6)', align: 'right', shadow: false });
      toasts.forEach((tt, i) => RG.text(ctx, tt.txt, 480, 76 + i * 22, { size: 14, color: tt.color }));

      if (state === 'count') {
        const n = Math.ceil(3 - stateT);
        RG.text(ctx, map.name.toUpperCase(), 480, 170, { size: 22, color: map.pc[2], glow: map.pc[2] });
        RG.text(ctx, n > 0 ? String(n) : 'KOŞ!', 480, 250, { size: 90, color: '#fff', glow: '#ff2bd6' });
        const keys = M.humans.map((h) => h[1]).join(' / ');
        RG.text(ctx, (RG.touchUI ? 'ÇEVİR tuşu' : keys) + ' ile yerçekimini çevir • sadece zemindeyken • testerelere dikkat!', 480, 330, { size: 14, color: '#00f0ff' });
        if (!solo) RG.text(ctx, (roundNo > ROUNDS ? 'UZATMA TURU' : 'TUR ' + roundNo + ' / ' + ROUNDS) + ' • Bitişe ilk varan ya da ayakta kalan son kişi turu alır • en çok turu alan kazanır', 480, 360, { size: 12, color: '#ffe94a' });
      }
      if (state === 'roundEnd') {
        ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(0, 180, 960, 190);
        if (champion) {
          RG.text(ctx, nameOf(champion) + ' ŞAMPİYON!', 480, 235, { size: 46, color: champion.color, glow: champion.color });
          RG.text(ctx, runners.map((r, i) => nameOf(r) + ': ' + points[i]).join('    '), 480, 290, { size: 16, color: '#fff' });
          if (stateT > 1.5) RG.text(ctx, 'Space / Enter: Yeni maç', 480, 335, { size: 14, color: '#00f0ff' });
        } else {
          const w = roundWinner;
          RG.text(ctx, w ? nameOf(w) + ' TURU ALDI!' : 'BERABERE!', 480, 250, { size: 40, color: w ? w.color : '#fff', glow: w ? w.color : '#fff' });
          const tie = roundNo >= ROUNDS;
          RG.text(ctx, tie ? 'Puanlar eşit, uzatma turu geliyor!' : w && w.done ? 'Bitiş çizgisini ilk geçti! Sonraki harita geliyor...' : 'Sonraki harita geliyor...', 480, 300, { size: 14, color: '#ccc' });
        }
      }
      if (state === 'over' || state === 'finished') {
        ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(0, 180, 960, 190);
        if (state === 'finished') {
          RG.text(ctx, newRecord ? 'YENİ REKOR!' : 'BİTİŞ!', 480, 235, { size: 46, color: '#ffe94a', glow: '#ffe94a' });
          RG.text(ctx, map.name + ' • Süre: ' + fmt(finishTime), 480, 290, { size: 18, color: '#fff' });
        } else {
          RG.text(ctx, newRecord ? 'YENİ REKOR!' : 'DÜŞTÜN!', 480, 235, { size: 46, color: newRecord ? '#ffe94a' : '#ff2b4d', glow: newRecord ? '#ffe94a' : '#ff2b4d' });
          const k = finishX !== Infinity ? '  (%' + Math.round(RG.clamp((runners[0].x - 300) / (finishX - 300), 0, 1) * 100) + ' tamamlandı)' : '';
          RG.text(ctx, 'Mesafe: ' + runners[0].dist + ' m' + k, 480, 290, { size: 18, color: '#fff' });
        }
        if (stateT > 1.2) RG.text(ctx, 'Space / Enter: Sonraki harita', 480, 335, { size: 13, color: '#00f0ff' });
      }
    }
    newRound();
    return { update, draw };
  }

  Portal.register('yercekimi-kosucusu', {
    controls: [['Space', '1P'], ['W / ↑', '2P'], ['Q P C M', '4P']],
    touch: (mode) => {
      if (mode === '2p' || mode === '2p2b') return {
        leftTitle: '1P', rightTitle: '2P',
        left: [[{ k: 'KeyW', l: 'ÇEVİR', big: true, c: '#ff2bd6' }]],
        right: [[{ k: 'ArrowUp', l: 'ÇEVİR', big: true, c: '#00f0ff' }]],
      };
      if (mode === '4p') return {
        left: [[{ k: 'KeyQ', l: '1P', big: true, c: '#ff2bd6' }], [{ k: 'KeyC', l: '3P', big: true, c: '#39ff88' }]],
        right: [[{ k: 'KeyP', l: '2P', big: true, c: '#00f0ff' }], [{ k: 'KeyM', l: '4P', big: true, c: '#ffe94a' }]],
      };
      // tek kişi: ekranın herhangi bir yerine dokunmak da yerçekimini çevirir
      return { tap: 'Space', right: [[{ k: 'Space', l: 'ÇEVİR', big: true, c: '#ff2bd6' }]] };
    },
    modes: [
      { id: '1p', label: 'Tek Kişi', sub: 'Space • her koşuda farklı harita' },
      { id: '2p', label: '2 Oyuncu', sub: 'W ve ↑ • botsuz, 5 tur' },
      { id: '4p', label: '4 Oyuncu', sub: 'Q / P / C / M • botsuz parti' },
      { id: '1p3b', label: '1P + 3 Bot', sub: 'Botlara karşı yarış' },
      { id: '2p2b', label: '2P + 2 Bot', sub: 'W ve ↑ + iki bot' },
      { id: 'sonsuz', label: 'Sonsuz Koşu', sub: 'Bitiş yok, en uzağa git' },
    ],
    stat(s) {
      const n = s.times ? Object.keys(s.times).length : 0;
      return s.best || n ? (s.best ? 'Sonsuz: ' + s.best + ' m' : '') + (n ? (s.best ? ' • ' : '') + n + ' harita bitti' : '') : '';
    },
    cover, create,
  });
})();
