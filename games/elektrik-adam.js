/* ==========================================================
   ELEKTRİK ADAM  (neon çöp adam arena dövüşü) — v2
   ← → hareket • ↑ zıpla (2x) • ↓ blok • A yumruk • S tekme • D elektrik
   F zaman bükme (yavaş çekim) • Shift veya ←← / →→ atılma
   ========================================================== */
(function () {
  'use strict';
  const GROUND = 470, LEFT = 25, RIGHT = 935, GRAV = 1800;

  /* ---------------- Düşman türleri ---------------- */
  const TYPES = {
    grunt: { name: 'Devriye', color: '#ff4d6d', hp: 40, speed: 125, scale: 1, score: 100, desc: 'İkili yumruk serisi atar. Blokla, sonra karşılık ver.' },
    ninja: { name: 'Gölge Koşucu', color: '#ff9a3d', hp: 34, speed: 225, scale: 0.92, score: 160, desc: 'Hızla atılıp geri sıçrar, üstünden atlar. Atılma ile kaç!' },
    shield: { name: 'Kalkan Muhafızı', color: '#9fc4ff', hp: 55, speed: 95, scale: 1.05, score: 220, desc: 'Önden vuruşları bloklar. Aşırma (↑+A), süpürme (↓+S), dönen tekme veya elektrik kalkanı kırar!' },
    gunner: { name: 'Voltaj Nişancısı', color: '#39ff88', hp: 30, speed: 150, scale: 0.95, score: 180, desc: 'Uzaktan ateş eder, yaklaşınca takla atıp kaçar. Mermisini yumrukla geri çevir!' },
    brute: { name: 'Ezici', color: '#b26bff', hp: 130, speed: 75, scale: 1.4, score: 350, armor: true, desc: 'Hafif vuruşlarla sendelemez. Yer dalgasından zıplayarak kaç, ağır vuruşlarla devir!' },
    acrobat: { name: 'Akrobat', color: '#ff7ae0', hp: 38, speed: 170, scale: 0.95, score: 200, desc: 'Yükseğe sıçrayıp dalış tekmesi atar. Yerdeki hedef işaretinden çekil!' },
    ghost: { name: 'Hayalet', color: '#8a7dff', hp: 42, speed: 130, scale: 1, score: 260, desc: 'Arkana ışınlanır. Belirdiği an savunmasızdır!' },
    boss: { name: 'Voltaj Lordu', color: '#ffe94a', hp: 430, speed: 110, scale: 1.6, score: 2500, armor: true, boss: true, desc: 'Kombo, yer dalgası, ışınlanma ve enerji küreleri. Hepsini kullan!' },
  };
  const UNLOCK = { grunt: 1, ninja: 2, shield: 3, gunner: 4, brute: 6, acrobat: 7, ghost: 8 };

  /* ---------------- Oyuncu hareketleri ---------------- */
  const MOVES = {
    jab: { name: 'JAB', dur: 0.2, act: [0.04, 0.1], range: 52, dmg: 6, kbx: 120, kby: 0, stun: 0.32, pose: 'punch' },
    cross: { name: 'ÇAPRAZ', dur: 0.22, act: [0.05, 0.11], range: 56, dmg: 7, kbx: 170, kby: 0, stun: 0.34, pose: 'punch2', vx: 90 },
    upper: { name: 'AŞIRMA', dur: 0.32, act: [0.06, 0.16], range: 54, dmg: 10, kbx: 80, kby: -580, stun: 0.8, pose: 'upper', breaker: true, launch: true },
    lowkick: { name: 'ALÇAK TEKME', dur: 0.24, act: [0.06, 0.13], range: 62, dmg: 7, kbx: 160, kby: 0, stun: 0.34, pose: 'kick' },
    round: { name: 'YARIM AY', dur: 0.3, act: [0.08, 0.17], range: 68, dmg: 10, kbx: 320, kby: -160, stun: 0.5, pose: 'kick2' },
    spin: { name: 'DÖNEN TOPUK', dur: 0.42, act: [0.14, 0.26], range: 78, dmg: 15, kbx: 560, kby: -260, stun: 0.8, pose: 'spin', breaker: true, splat: true, heavy: true },
    sweep: { name: 'SÜPÜRME', dur: 0.36, act: [0.08, 0.2], range: 72, dmg: 8, kbx: 60, kby: 0, stun: 1, pose: 'sweep', breaker: true, knock: true },
    airpunch: { name: 'HAVA YUMRUĞU', dur: 0.22, act: [0.04, 0.12], range: 54, dmg: 7, kbx: 110, kby: -280, stun: 0.5, pose: 'punch', air: true },
    dashkick: { name: 'UÇAN TEKME', dur: 0.36, act: [0.03, 0.2], range: 66, dmg: 14, kbx: 520, kby: -220, stun: 0.7, pose: 'flykick', vx: 560, splat: true, breaker: true, heavy: true },
  };
  const MOVE_LIST = [
    ['A A A', 'Jab → Çapraz → Aşırma'],
    ['S S S', 'Alçak → Yarım Ay → Dönen Topuk'],
    ['↑ + A', 'Aşırma (havaya kaldırır)'],
    ['↓ + S', 'Süpürme (yere serer)'],
    ['Havada A / S', 'Hava yumruğu / Dalış tekmesi'],
    ['Havada ↓ + S', 'Yer sarsan basış'],
    ['Atılma + S', 'Uçan tekme'],
    ['D', 'Şimşek topu (20)'],
    ['→ + D', 'Yıldırım atılımı (30)'],
    ['↓ + D', 'Şok halkası (35)'],
    ['↑ + D', 'Gök gürültüsü (100)'],
    ['↓ (zamanlı)', 'Kontra / parry'],
    ['F', 'Zaman bükme'],
  ];

  /* ---------------- Çizim ---------------- */
  function limb(ctx, x, y, a1, l1, a2, l2, face) {
    const x1 = x + Math.sin(a1) * l1 * face, y1 = y + Math.cos(a1) * l1;
    const x2 = x1 + Math.sin(a2) * l2 * face, y2 = y1 + Math.cos(a2) * l2;
    ctx.moveTo(x, y); ctx.lineTo(x1, y1); ctx.lineTo(x2, y2);
    return [x2, y2];
  }
  function poseFor(f, t) {
    const P = { lean: 0.05, la: [0.25, 0.1], lb: [-0.25, -0.1], aa: [0.5, 2.3], ab: [0.3, 2.0], crouch: 0 };
    const pose = f.pose || f.state;
    const k = Math.min(1, (f.stateT || 0) / 0.08);
    if (pose === 'walk') {
      const s = Math.sin(f.walkT * 11);
      P.la = [s * 0.6, s * 0.6 - 0.3 * Math.abs(s)]; P.lb = [-s * 0.6, -s * 0.6 - 0.3 * Math.abs(s)];
      P.aa = [0.6 - s * 0.2, 2.2]; P.ab = [0.4 + s * 0.2, 2.0]; P.lean = 0.12;
    } else if (pose === 'idle') {
      const b = Math.sin(t * 4) * 0.05;
      P.aa = [0.6 + b, 2.3]; P.ab = [0.35 + b, 2.1];
    }
    if (!f.ground && (pose === 'idle' || pose === 'walk')) { P.la = [0.9, -0.4]; P.lb = [-0.2, -0.9]; }
    switch (pose) {
      case 'block': P.aa = [0.9, 2.8]; P.ab = [0.75, 2.75]; P.lean = -0.05; P.crouch = 6; P.la = [0.4, -0.1]; P.lb = [-0.35, -0.1]; break;
      case 'punch': P.aa = [0.6 + 0.95 * k, 2.2 - 0.65 * k]; P.ab = [0.3, 2.4]; P.lean = 0.2; break;
      case 'punch2': P.ab = [0.6 + 0.95 * k, 2.2 - 0.65 * k]; P.aa = [0.3, 2.4]; P.lean = 0.32; P.la = [0.5, 0.2]; P.lb = [-0.4, -0.2]; break;
      case 'upper': P.aa = [0.5 + 2.0 * k, 2.6 + 0.3 * k]; P.ab = [0.2, 2.2]; P.lean = -0.1 + 0.1 * k; P.crouch = 8 * (1 - k); break;
      case 'kick': P.la = [0.2 + 1.0 * k, 0.2 + 1.2 * k]; P.lean = -0.2; P.aa = [-0.4, 1.0]; P.ab = [1.0, 2.4]; break;
      case 'kick2': P.la = [0.2 + 1.35 * k, 0.2 + 1.45 * k]; P.lb = [-0.25, -0.1]; P.lean = -0.35; P.aa = [-0.6, 1.0]; P.ab = [1.2, 2.5]; break;
      case 'spin': P.la = [1.6, 1.7]; P.lb = [-0.2, -0.1]; P.lean = -0.4; P.aa = [-1.0, -0.5]; P.ab = [1.3, 2.0]; break;
      case 'sweep': P.crouch = 18; P.la = [1.5, 1.55]; P.lb = [-0.8, -2.2]; P.lean = 0.6; P.aa = [0.3, 0.2]; P.ab = [0.2, 0.1]; break;
      case 'flykick': P.la = [1.2, 1.25]; P.lb = [-0.5, -1.5]; P.lean = -0.2; P.aa = [-0.6, 0.8]; P.ab = [1.6, 2.6]; break;
      case 'dive': P.la = [0.8, 0.75]; P.lb = [-0.6, -1.6]; P.lean = 0.25; P.aa = [-1.2, -0.8]; P.ab = [-0.9, -0.5]; break;
      case 'stomp': P.la = [0.1, 0]; P.lb = [-0.1, 0]; P.aa = [2.6, 2.9]; P.ab = [2.4, 2.9]; break;
      case 'dash': P.lean = 0.6; P.aa = [-0.9, -0.5]; P.ab = [-0.7, -0.3]; P.la = [0.9, 0.2]; P.lb = [-0.9, -0.4]; break;
      case 'special': P.aa = [2.5, 2.9]; P.ab = [2.2, 2.9]; P.la = [0.5, 0.3]; P.lb = [-0.5, -0.3]; P.lean = -0.1; break;
      case 'ring': P.aa = [1.6, 1.6]; P.ab = [-1.6, -1.6]; P.la = [0.6, 0.4]; P.lb = [-0.6, -0.4]; P.crouch = 6; break;
      case 'windup': P.aa = [-0.9, -0.2]; P.ab = [0.4, 2.0]; P.lean = -0.15; P.crouch = 4; break;
      case 'strike': P.aa = [1.55, 1.6]; P.ab = [0.2, 2.2]; P.lean = 0.3; break;
      case 'shoot': P.aa = [1.57, 1.57]; P.ab = [0.4, 1.9]; P.lean = -0.05; break;
      case 'slamup': P.aa = [2.8, 3.0]; P.ab = [2.6, 3.0]; P.lean = -0.2; break;
      case 'slam': P.aa = [1.3, 0.6]; P.ab = [1.1, 0.5]; P.lean = 0.5; P.crouch = 12; break;
      case 'bash': P.aa = [1.3, 1.6]; P.ab = [1.2, 1.5]; P.lean = 0.35; break;
      case 'hurt': P.aa = [-0.8, -0.4]; P.ab = [-0.5, -0.2]; P.lean = -0.4; break;
      case 'down': P.aa = [2.8, 3.0]; P.ab = [2.5, 3.1]; P.la = [0.2, 0]; P.lb = [-0.1, 0]; break;
    }
    return P;
  }
  function drawStick(ctx, f, t, color, alpha, kind) {
    const s = f.scale || 1;
    const face = f.drawFace || f.face;
    const P = poseFor(f, t);
    ctx.save();
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    ctx.translate(f.x, f.y);
    if (f.dead) ctx.rotate(f.spin * face);
    else if (f.lying) { ctx.translate(0, -4); ctx.rotate(-face * Math.PI / 2 * f.lying); }
    ctx.scale(s, s);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = color; ctx.shadowColor = color; ctx.shadowBlur = 14;
    ctx.lineWidth = kind === 'brute' || kind === 'boss' ? 5.5 : 4;
    const hipY = -31 + P.crouch;
    const nx = Math.sin(P.lean) * 24 * face, ny = hipY - Math.cos(P.lean) * 24;
    ctx.beginPath();
    limb(ctx, 0, hipY, P.la[0], 16, P.la[1], 16, face);
    limb(ctx, 0, hipY, P.lb[0], 16, P.lb[1], 16, face);
    ctx.moveTo(0, hipY); ctx.lineTo(nx, ny);
    const sx = nx * 0.92, sy = ny + 4;
    const handA = limb(ctx, sx, sy, P.aa[0], 13, P.aa[1], 13, face);
    limb(ctx, sx, sy, P.ab[0], 13, P.ab[1], 13, face);
    ctx.stroke();
    const hx = nx + Math.sin(P.lean) * 10 * face, hy = ny - 10;
    ctx.beginPath(); ctx.arc(hx, hy, 9, 0, 7);
    ctx.fillStyle = '#05030f'; ctx.fill(); ctx.stroke();
    // türe özel aksesuarlar
    if (kind === 'ninja') {
      ctx.beginPath(); ctx.moveTo(hx - 6 * face, hy - 3);
      ctx.quadraticCurveTo(hx - 20 * face, hy - 6 + Math.sin(t * 14) * 4, hx - 30 * face, hy + Math.sin(t * 12) * 6);
      ctx.moveTo(hx - 6 * face, hy - 1);
      ctx.quadraticCurveTo(hx - 18 * face, hy + 4 + Math.sin(t * 13) * 4, hx - 26 * face, hy + 8 + Math.sin(t * 11) * 5);
      ctx.lineWidth = 2; ctx.stroke();
    } else if (kind === 'shield' && f.guard) {
      ctx.save(); ctx.globalAlpha *= 0.75; ctx.lineWidth = 3;
      ctx.fillStyle = 'rgba(159,196,255,.25)';
      ctx.beginPath(); ctx.rect(sx + 14 * face - 5, sy - 10, 10, 44); ctx.fill(); ctx.stroke(); ctx.restore();
    } else if (kind === 'gunner') {
      ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(handA[0] - 8 * face, handA[1]); ctx.lineTo(handA[0] + 3 * face, handA[1]); ctx.stroke();
      if (f.charging) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(handA[0] + 6 * face, handA[1], 3 + Math.random() * 3, 0, 7); ctx.fill(); }
    } else if (kind === 'acrobat') {
      ctx.lineWidth = 2; ctx.beginPath();
      for (let i = -2; i <= 2; i++) { ctx.moveTo(hx + i * 3, hy - 8); ctx.lineTo(hx + i * 4, hy - 16 - (2 - Math.abs(i)) * 2); }
      ctx.stroke();
    } else if (kind === 'brute') {
      ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(sx - 14, sy + 2); ctx.lineTo(sx + 14, sy + 2); ctx.stroke();
    } else if (kind === 'boss') {
      ctx.lineWidth = 2.5; ctx.beginPath();
      ctx.moveTo(hx - 7, hy - 6); ctx.lineTo(hx - 12, hy - 19); ctx.lineTo(hx - 3, hy - 9);
      ctx.moveTo(hx + 7, hy - 6); ctx.lineTo(hx + 12, hy - 19); ctx.lineTo(hx + 3, hy - 9);
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
    ctx.fillStyle = color; ctx.fillRect(hx + 3 * face - 1.5, hy - 2, 3, 3);
    ctx.restore();
  }
  function bolt(ctx, x1, y1, x2, y2, color, width) {
    const segs = Math.max(4, Math.floor(Math.hypot(x2 - x1, y2 - y1) / 18));
    ctx.save();
    ctx.strokeStyle = color; ctx.shadowColor = color; ctx.shadowBlur = 18; ctx.lineWidth = width || 3; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(x1, y1);
    for (let i = 1; i < segs; i++) {
      const k = i / segs;
      ctx.lineTo(x1 + (x2 - x1) * k + RG.rand(-12, 12), y1 + (y2 - y1) * k + RG.rand(-12, 12));
    }
    ctx.lineTo(x2, y2); ctx.stroke();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.shadowBlur = 0; ctx.stroke();
    ctx.restore();
  }
  const THEMES = [
    { sky: ['#05021a', '#1a0638'], line: '#ff2bd6', win: 'rgba(0,240,255,.12)' },
    { sky: ['#020f14', '#05332e'], line: '#39ff88', win: 'rgba(255,233,74,.12)' },
    { sky: ['#140303', '#3a0d06'], line: '#ff7a1f', win: 'rgba(255,77,109,.14)' },
    { sky: ['#030818', '#0a1f4a'], line: '#00f0ff', win: 'rgba(255,43,214,.12)' },
  ];
  function drawArena(ctx, t, th) {
    th = th || THEMES[0];
    const g = ctx.createLinearGradient(0, 0, 0, 540);
    g.addColorStop(0, th.sky[0]); g.addColorStop(0.75, th.sky[1]); g.addColorStop(1, th.sky[0]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, 960, 540);
    for (let i = 0; i < 24; i++) {
      const w = 30 + ((i * 37) % 40), h = 60 + ((i * 53) % 150), x = i * 42 - 10;
      ctx.fillStyle = 'rgba(0,0,0,.45)';
      ctx.fillRect(x, GROUND - 40 - h, w, h + 40);
      ctx.fillStyle = th.win;
      for (let wy = GROUND - 30 - h; wy < GROUND - 50; wy += 14) if ((i + wy) % 3) ctx.fillRect(x + 6, wy, 4, 5);
    }
    ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, GROUND, 960, 70);
    ctx.strokeStyle = th.line; ctx.globalAlpha = 0.45; ctx.lineWidth = 1;
    for (let i = -12; i <= 12; i++) { ctx.beginPath(); ctx.moveTo(480 + i * 40, GROUND); ctx.lineTo(480 + i * 140, 540); ctx.stroke(); }
    for (let k = 0; k < 5; k++) { const y = GROUND + Math.pow(k / 5, 1.6) * 70 + ((t * 20) % 14) * (k / 5); ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(960, y); ctx.stroke(); }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = th.line; ctx.lineWidth = 3; ctx.shadowColor = th.line; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.moveTo(0, GROUND); ctx.lineTo(960, GROUND); ctx.stroke(); ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(0, 0, LEFT - 5, GROUND); ctx.fillRect(RIGHT + 5, 0, 960 - RIGHT, GROUND);
  }

  function cover(ctx, w, h, t) {
    ctx.save(); ctx.scale(w / 320, h / 200);
    ctx.save(); ctx.scale(1 / 3, 200 / 540); drawArena(ctx, t); ctx.restore();
    ctx.save(); ctx.translate(-20, -120); ctx.scale(1.6, 1.6);
    drawStick(ctx, { x: 40, y: 186, face: 1, pose: 'windup', ground: true }, t, '#ff9a3d', 1, 'ninja');
    drawStick(ctx, { x: 80, y: 186, face: 1, pose: 'kick2', stateT: 1, ground: true }, t, '#00f0ff');
    drawStick(ctx, { x: 132, y: 186, face: -1, pose: 'hurt', ground: true }, t, '#ff4d6d', 1, 'grunt');
    drawStick(ctx, { x: 172, y: 186, face: -1, pose: 'idle', ground: true, guard: true }, t, '#9fc4ff', 1, 'shield');
    bolt(ctx, 100, 150, 125, 150, '#00f0ff', 2);
    ctx.restore();
    RG.text(ctx, 'ELEKTRİK ADAM', 160, 26, { size: 22, color: '#00f0ff', glow: '#00f0ff' });
    ctx.restore();
  }

  /* =========================================================
     OYUN
     ========================================================= */
  // Görevler: belirli dalgalardan başlayıp hedef dalgayı bitir.
  // ★ görevi bitir  ★ canın %50+ iken bitir  ★ hedef komboyu yap
  const MISSIONS = [
    { n: 'İlk Devriye', start: 1, end: 3, combo: 10 },
    { n: 'Gölge Avı', start: 2, end: 4, combo: 12 },
    { n: 'Lordun Gölgesi', start: 4, end: 5, combo: 15 },
    { n: 'Cam Kemik', start: 3, end: 5, combo: 12, hp: 50 },
    { n: 'Ezici Geliyor', start: 6, end: 8, combo: 18 },
    { n: 'Voltaj Lordu II', start: 9, end: 10, combo: 20 },
    { n: 'Sert Darbeler', start: 6, end: 9, combo: 18, dmg: 1.5 },
    { n: 'Hayalet Gecesi', start: 11, end: 13, combo: 22 },
    { n: 'Maraton', start: 1, end: 12, combo: 30 },
    { n: 'Son Efsane', start: 14, end: 15, combo: 30, hp: 70 },
  ];
  const mStars = (n) => '★★★'.slice(0, n) + '☆☆☆'.slice(0, 3 - n);

  function create(host) {
    const training = host.mode === 'antrenman';
    const mi = /^G\d+$/.test(host.mode || '') ? +host.mode.slice(1) : -1;
    const MS = mi >= 0 ? MISSIONS[mi] : null;
    let won = false, earned = 0;
    const parts = new RG.Particles();
    const sv = host.load();
    const P = {
      x: 200, y: GROUND, vx: 0, vy: 0, face: 1, hp: 100, maxHp: 100, energy: training ? 100 : 40, focus: 100, focusOn: false,
      ground: true, jumps: 0, airDash: false, state: 'idle', stateT: 0, walkT: 0, move: null, hits: new Set(), chain: 0, chainT: 0,
      inv: 0, dashCd: 0, dashEnd: -9, blockT: 0, buffer: null, bufferT: 0, special: null, dodged: false, after: [], lying: 0,
    };
    if (MS && MS.hp) P.hp = P.maxHp = MS.hp;
    let enemies = [], eShots = [], pShots = [], waves = [], bolts = [], popups = [], rings = [], pickups = [];
    let wave = MS ? MS.start - 1 : 0, toSpawn = [], spawnT = 0, waveBreak = 1.5, waveBanner = 0, intro = null;
    let combo = 0, comboT = 0, bestCombo = 0, score = 0, kills = 0;
    let slowT = 0, slowScale = 1, hitstop = 0, shake = 0, flash = 0, flashColor = '#fff';
    let over = false, overT = 0, saved = false, clock = 0, lastTapL = -9, lastTapR = -9, moveName = null;

    const pop = (x, y, txt, color, size) => popups.push({ x, y, txt, life: 1, color: color || '#ffe94a', size: size || 15 });
    const slowMo = (d, s) => { slowT = Math.max(slowT, d); slowScale = Math.min(slowScale, s); };
    const theme = () => THEMES[Math.floor((Math.max(1, wave) - 1) / 5) % THEMES.length];
    const setState = (f, st) => { f.state = st; f.stateT = 0; f.pose = null; };

    /* ---------- Dalgalar ---------- */
    function startWave() {
      if (MS && wave >= MS.end && !over) {
        // görev tamam
        won = true; over = true; overT = 0;
        earned = 1 + (P.hp >= P.maxHp * 0.5 ? 1 : 0) + (bestCombo >= MS.combo ? 1 : 0);
        host.sfx('win'); slowMo(1.2, 0.3);
        return;
      }
      wave++;
      toSpawn = [];
      const pool = Object.keys(UNLOCK).filter((k) => UNLOCK[k] <= wave);
      const fresh = pool.find((k) => UNLOCK[k] === wave);
      if (wave % 5 === 0) {
        toSpawn.push('grunt', 'grunt', 'boss');
        if (wave >= 10) toSpawn.unshift(RG.pick(pool), RG.pick(pool));
        intro = { tp: 'boss', t: 3.5 };
      } else {
        const n = Math.min(3 + wave, 14);
        if (fresh) { toSpawn.push(fresh, fresh); intro = { tp: fresh, t: 3.5 }; }
        while (toSpawn.length < n) toSpawn.push(Math.random() < 0.3 ? 'grunt' : RG.pick(pool));
        for (let i = toSpawn.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [toSpawn[i], toSpawn[j]] = [toSpawn[j], toSpawn[i]]; }
      }
      waveBanner = 2; spawnT = 1;
      host.sfx('powerup');
    }
    function spawn(tp, x) {
      const T = TYPES[tp];
      const left = x != null ? x < 480 : Math.random() < 0.5;
      const mul = 1 + Math.max(0, wave - 1) * 0.05;
      const e = {
        tp, T, x: x != null ? x : left ? -40 : 1000, y: GROUND, vx: 0, vy: 0, face: left ? 1 : -1, hp: T.hp * mul, maxHp: T.hp * mul,
        scale: T.scale, state: 'walk', stateT: 0, walkT: Math.random() * 5, ground: true, stun: 0, cd: RG.rand(0.6, 1.4),
        entered: false, dead: false, deadT: 0, spin: 0, guard: tp === 'shield', guardHits: 0, guardBreakT: 0, lying: 0, alpha: 1,
        atk: null, ai: { retreat: 0, summoned: false, mark: null }, splat: 0, passive: training, flashT: 0,
      };
      if (training) { e.hp = e.maxHp = 9999; }
      enemies.push(e);
      return e;
    }

    /* ---------- Saldırı tanımları (düşman) ---------- */
    const ATK = {
      combo2: { wind: 0.36, dur: 0.34, rec: 0.4, lunge: 120, pose: 'strike', hits: [{ t: 0, range: 54, dmg: 6, kbx: 120 }, { t: 0.18, range: 58, dmg: 8, kbx: 240 }] },
      lunge: { wind: 0.24, dur: 0.24, rec: 0.25, lunge: 560, pose: 'flykick', hits: [{ t: 0.06, range: 52, dmg: 9, kbx: 280, kby: -120 }] },
      bash: { wind: 0.45, dur: 0.22, rec: 0.5, lunge: 220, pose: 'bash', hits: [{ t: 0.04, range: 60, dmg: 10, kbx: 400, kby: -150 }] },
      slam: { wind: 0.72, dur: 0.25, rec: 0.7, lunge: 0, wpose: 'slamup', pose: 'slam', hits: [{ t: 0, range: 84, dmg: 18, kbx: 320, kby: -320, heavy: true }], wave: true },
      charge: { wind: 0.5, dur: 0.75, rec: 0.6, lunge: 470, pose: 'bash', hits: [{ t: 0.05, range: 60, dmg: 14, kbx: 460, kby: -200, heavy: true, cont: true }] },
      ghost: { wind: 0.22, dur: 0.22, rec: 0.45, lunge: 140, pose: 'punch2', hits: [{ t: 0.04, range: 58, dmg: 11, kbx: 300 }] },
      bcombo: { wind: 0.4, dur: 0.55, rec: 0.5, lunge: 160, pose: 'strike', hits: [{ t: 0, range: 74, dmg: 8, kbx: 120 }, { t: 0.18, range: 76, dmg: 8, kbx: 150 }, { t: 0.4, range: 86, dmg: 14, kbx: 460, kby: -300, heavy: true }] },
      bslam: { wind: 0.6, dur: 0.25, rec: 0.6, lunge: 0, wpose: 'slamup', pose: 'slam', hits: [{ t: 0, range: 96, dmg: 16, kbx: 300, kby: -320, heavy: true }], wave: true },
    };
    function startAtk(e, name) {
      const a = ATK[name];
      e.atk = a; e.hitIdx = 0; e.waveDone = false; setState(e, 'windup');
      const enr = e.tp === 'boss' && e.hp < e.maxHp * 0.3 ? 0.7 : 1;
      e.windDur = a.wind * enr;
    }
    const meleeBusy = () => enemies.filter((o) => !o.dead && (o.state === 'windup' || o.state === 'active' || o.state === 'leap') && o.tp !== 'gunner').length;

    /* ---------- Oyuncuya hasar ---------- */
    function hurtPlayer(dmg, fromX, o) {
      o = o || {};
      if (over) return;
      if (training) { pop(P.x, P.y - 110, 'İSABET', '#ff4d6d', 12); return; }
      if (P.inv > 0) {
        if (P.state === 'dash' && !P.dodged) {
          P.dodged = true; P.energy = Math.min(100, P.energy + 10);
          slowMo(0.7, 0.25); pop(P.x, P.y - 110, 'MÜKEMMEL KAÇIŞ!', '#00f0ff', 17); host.sfx('powerup');
        }
        return;
      }
      const facing = Math.sign(fromX - P.x) === P.face;
      if (P.state === 'block' && facing && !o.unblockable) {
        if (P.blockT < 0.2 && o.attacker) {
          const a = o.attacker;
          a.stun = 1.1; setState(a, 'hurt'); a.vx = -a.face * 260; a.atk = null;
          if (a.tp === 'shield') { a.guard = false; a.guardBreakT = 1.5; }
          P.energy = Math.min(100, P.energy + 15); addCombo(4, a.x, a.y - 80);
          pop(P.x, P.y - 110, 'KONTRA!', '#00f0ff', 20); host.sfx('zap'); slowMo(0.35, 0.3); flash = 0.15; flashColor = '#00f0ff';
          parts.burst(P.x + P.face * 18, P.y - 50, { n: 20, color: ['#00f0ff', '#fff'], speed: 260, life: 0.4 });
          return 'parry';
        }
        P.hp -= dmg * 0.15; P.vx = -P.face * 180;
        P.energy = Math.min(100, P.energy + 3);
        parts.burst(P.x + P.face * 15, P.y - 50, { n: 10, color: ['#00f0ff', '#fff'], speed: 160, life: 0.3 });
        host.sfx('bounce');
      } else {
        P.hp -= dmg * (MS && MS.dmg ? MS.dmg : 1); P.inv = 0.6; combo = 0; P.drawFace = null;
        const dir = P.x > fromX ? 1 : -1;
        if (o.heavy || dmg >= 14) { setState(P, 'down'); P.vx = dir * 320; P.vy = -380; P.ground = false; }
        else { setState(P, 'hurt'); P.vx = dir * 240; P.vy = -160; P.ground = false; }
        P.face = -dir;
        host.sfx('hit'); shake = 9; flash = 0.15; flashColor = '#ff0033';
        parts.burst(P.x, P.y - 45, { n: 14, color: ['#ff0033', '#fff'], speed: 200, life: 0.4 });
      }
      if (P.hp <= 0) {
        P.hp = 0; over = true; overT = 0; slowMo(1.6, 0.25); host.sfx('lose');
        parts.burst(P.x, P.y - 40, { n: 60, color: ['#00f0ff', '#fff'], speed: 350, life: 1.2, size: 5 });
      }
      return 'hit';
    }

    /* ---------- Düşmana hasar ---------- */
    function addCombo(dmg, x, y) {
      combo++; comboT = 1.8;
      bestCombo = Math.max(bestCombo, combo);
      const pts = Math.round(dmg * 10 * (1 + combo * 0.12));
      if (!training) score += pts;
      P.energy = Math.min(100, P.energy + 4);
      if (combo > 2 && !training) pop(x, y, '+' + pts, '#ffe94a', 12);
    }
    function hitEnemy(e, m, dir) {
      if (e.dead || e.state === 'tele') return false;
      const frontal = Math.sign(P.x - e.x) === e.face;
      if (e.guard && frontal && !m.breaker && !m.elec) {
        e.guardHits++; e.vx = -e.face * 140;
        parts.burst(e.x + e.face * 16, e.y - 50 * e.scale, { n: 10, color: ['#9fc4ff', '#fff'], speed: 200, life: 0.3 });
        host.sfx('bounce'); pop(e.x, e.y - 100, 'BLOK', '#9fc4ff', 12);
        if (e.guardHits >= 5) { e.guard = false; e.guardBreakT = 2.2; e.guardHits = 0; pop(e.x, e.y - 120, 'KALKAN KIRILDI!', '#fff', 15); host.sfx('heavy'); }
        P.vx = -P.face * 120;
        return true;
      }
      if (e.guard && (m.breaker || m.elec)) { e.guard = false; e.guardBreakT = 2.2; pop(e.x, e.y - 120, 'KALKAN KIRILDI!', '#fff', 15); host.sfx('heavy'); }
      const heavy = m.heavy || m.finisher;
      const dmg = m.dmg * (e.lying ? 0.5 : 1) * (m.finisher ? 1.6 : 1);
      e.hp -= dmg;
      const armorHold = e.T.armor && !heavy && !m.elec && !m.launch && !m.knock && e.hp > 0;
      if (armorHold) {
        e.flashT = 0.1;
        e.vx += dir * m.kbx * 0.15;
      } else {
        e.vx = dir * m.kbx * (e.T.armor ? 0.5 : 1);
        if (m.kby) { e.vy = m.kby * (e.T.armor ? 0.6 : 1); e.ground = false; }
        if (!e.ground && !m.kby) e.vy = Math.min(e.vy, -240);
        e.stun = m.stun * (e.T.boss ? 0.5 : 1);
        if (m.knock && e.ground) { setState(e, 'down'); e.stun = 1; }
        else if (e.state !== 'down') { setState(e, 'hurt'); e.lying = 0; }
        e.face = -dir; e.atk = null; e.charging = false; e.alpha = 1;
        if (e.ai.diving) { e.ai.diving = false; e.ai.mark = null; }
        if (m.splat) e.splat = 0.6;
      }
      addCombo(dmg, e.x, e.y - 80 * e.scale);
      const col = m.elec ? ['#00f0ff', '#fff', '#9ff'] : ['#fff', e.T.color, '#ffe94a'];
      parts.burst(e.x, e.y - 40 * e.scale, { n: heavy ? 26 : 12, color: col, speed: heavy ? 360 : 220, life: 0.45, size: 4 });
      if (e.hp <= 0) killEnemy(e, dir, heavy || m.elec);
      return true;
    }
    function killEnemy(e, dir, big) {
      if (e.dead) return;
      e.dead = true; e.deadT = 0; e.vx = dir * (big ? 620 : 420); e.vy = -460; e.ground = false; e.lying = 0; e.alpha = 1;
      score += e.T.score; kills++;
      pop(e.x, e.y - 110, 'KO! +' + e.T.score, e.T.color, 16);
      host.sfx('explosion'); shake = Math.max(shake, 8);
      if (big || combo >= 10) slowMo(0.45, 0.25);
      if (e.T.boss) { slowMo(1.4, 0.2); flash = 0.6; flashColor = '#ffe94a'; pop(480, 200, 'VOLTAJ LORDU YENİLDİ!', '#ffe94a', 26); }
      const r = Math.random();
      if (r < 0.12 || e.T.boss) pickups.push({ x: e.x, y: e.y - 40, vy: -300, type: 'hp', life: 10 });
      else if (r < 0.22) pickups.push({ x: e.x, y: e.y - 40, vy: -300, type: 'en', life: 10 });
    }

    /* ---------- Oyuncu ---------- */
    function startMove(name, finisher) {
      const m = Object.assign({}, MOVES[name], { finisher: !!finisher });
      setState(P, 'attack'); P.move = m; P.hits = new Set(); P.pose = m.pose;
      if (m.vx) P.vx = m.vx * P.face;
      if (m.air) P.vy = Math.min(P.vy, -60);
      P.chainT = m.dur + 0.38;
      moveName = { txt: finisher ? m.name + ' (AĞIR!)' : m.name, t: 0.7 };
      host.sfx('whoosh');
      if (name === 'spin') P.drawFace = -P.face;
    }
    function tryAction(b) {
      const toward = b.dir === P.face && b.dir !== 0;
      const sinceDash = clock - P.dashEnd;
      if (b.k === 'A') {
        if (!P.ground) return startMove('airpunch');
        if (b.up) { P.chain = 0; return startMove('upper', combo >= 8); }
        const step = P.chainT > 0 ? P.chain : 0;
        P.chain = (step + 1) % 3;
        return startMove(['jab', 'cross', 'upper'][step], step === 2 && combo >= 8);
      }
      if (b.k === 'S') {
        if (!P.ground) {
          if (b.down) { setState(P, 'stomp'); P.vx = 0; P.vy = 1150; P.pose = 'stomp'; host.sfx('whoosh'); return; }
          setState(P, 'dive'); P.vx = P.face * 560; P.vy = 640; P.pose = 'dive'; P.hits = new Set(); host.sfx('whoosh'); return;
        }
        if (b.down) { P.chain = 0; return startMove('sweep'); }
        if (P.state === 'dash' || sinceDash < 0.2) { P.chain = 0; return startMove('dashkick'); }
        const step = P.chainT > 0 ? P.chain : 0;
        P.chain = (step + 1) % 3;
        return startMove(['lowkick', 'round', 'spin'][step], step === 2 && combo >= 8);
      }
      if (b.k === 'D') {
        if (b.up && P.energy >= 100) return special('super', 100);
        if (b.down && P.energy >= 35) return special('ring', 35);
        if (toward && P.energy >= 30) return special('boltdash', 30);
        if (!b.up && !b.down && !toward && P.energy >= 20) return special('ball', 20);
        pop(P.x, P.y - 110, b.up ? 'SÜPER İÇİN 100 ENERJİ' : 'ENERJİ YETERSİZ', '#888', 12);
      }
    }
    function special(kind, cost) {
      P.energy -= cost;
      setState(P, 'special'); P.special = kind; P.hits = new Set(); P.fired = false;
      P.pose = kind === 'ring' ? 'ring' : kind === 'boltdash' ? 'dash' : kind === 'ball' ? 'punch' : 'special';
      if (kind === 'boltdash') { P.vx = P.face * 900; P.vy = 0; P.inv = 0.3; }
      host.sfx('zap');
      moveName = { txt: { super: 'GÖK GÜRÜLTÜSÜ!', ring: 'ŞOK HALKASI', boltdash: 'YILDIRIM ATILIMI', ball: 'ŞİMŞEK TOPU' }[kind], t: 0.8 };
    }
    function startDash(dir) {
      if (P.dashCd > 0 || (!P.ground && P.airDash)) return;
      if (!P.ground) P.airDash = true;
      setState(P, 'dash'); P.pose = 'dash'; P.drawFace = null;
      P.face = dir; P.vx = dir * 660; if (!P.ground) P.vy = Math.min(P.vy, -80);
      P.inv = 0.2; P.dodged = false; P.dashCd = 0.38;
      host.sfx('whoosh');
    }
    function enemiesInFront(range) {
      const out = [];
      for (const e of enemies) {
        if (e.dead || P.hits.has(e) || e.state === 'tele') continue;
        const dx = (e.x - P.x) * P.face;
        if (dx > -12 && dx < range + 12 * e.scale && Math.abs((e.y - (e.lying ? 12 : 40 * e.scale)) - (P.y - 40)) < 58 * e.scale) out.push(e);
      }
      return out;
    }

    function updatePlayer(dt) {
      P.stateT += dt; P.inv -= dt; P.dashCd -= dt; P.chainT -= dt;
      if (P.chainT <= 0) P.chain = 0;
      const L = host.down('ArrowLeft'), R = host.down('ArrowRight'), U = host.down('ArrowUp'), D = host.down('ArrowDown');
      const dir = (R ? 1 : 0) - (L ? 1 : 0);
      for (const [code, k] of [['KeyA', 'A'], ['KeyS', 'S'], ['KeyD', 'D']]) if (host.hit(code)) { P.buffer = { k, up: U, down: D, dir }; P.bufferT = 0.22; }
      P.bufferT -= dt; if (P.bufferT <= 0) P.buffer = null;
      const dashOk = () => ['idle', 'walk', 'block'].includes(P.state) || (P.state === 'attack' && P.stateT > P.move.dur * 0.5);
      if (host.hit('ArrowLeft')) { if (clock - lastTapL < 0.24 && dashOk()) startDash(-1); lastTapL = clock; }
      if (host.hit('ArrowRight')) { if (clock - lastTapR < 0.24 && dashOk()) startDash(1); lastTapR = clock; }
      if ((host.hit('ShiftLeft') || host.hit('ShiftRight')) && dashOk()) startDash(dir || P.face);

      const free = ['idle', 'walk', 'block'].includes(P.state);
      const cancel = (P.state === 'attack' && P.stateT > P.move.dur * 0.55) || (P.state === 'dash' && P.stateT > 0.08);
      if (P.buffer && (free || cancel)) { const b = P.buffer; P.buffer = null; P.drawFace = null; tryAction(b); }

      if (host.hit('KeyF')) {
        if (P.focusOn) P.focusOn = false;
        else if (P.focus > 20) { P.focusOn = true; host.sfx('powerup'); }
      }
      if (P.focusOn) { P.focus -= 32 * dt; if (P.focus <= 0) { P.focus = 0; P.focusOn = false; } }
      else P.focus = Math.min(100, P.focus + 9 * dt);

      const freeNow = ['idle', 'walk', 'block'].includes(P.state);
      if (freeNow || (P.state === 'attack' && !P.ground)) {
        if (dir && freeNow) P.face = dir;
        const target = freeNow && P.state !== 'block' ? dir * 280 : P.vx;
        P.vx = RG.lerp(P.vx, target, P.ground ? 0.35 : 0.1);
      }
      if (host.hit('ArrowUp') && (freeNow || P.state === 'dash') && P.jumps < 2) {
        P.vy = P.jumps === 0 ? -660 : -580; P.jumps++; P.ground = false;
        if (P.state !== 'idle') setState(P, 'idle');
        host.sfx('jump');
        if (P.jumps === 2) parts.burst(P.x, P.y - 5, { n: 10, color: '#00f0ff', speed: 140, life: 0.3, angle: Math.PI / 2, spread: 1 });
      }
      if (['idle', 'walk', 'block'].includes(P.state) && P.ground) {
        if (D) { if (P.state !== 'block') { setState(P, 'block'); P.blockT = 0; } P.blockT += dt; P.vx *= 0.7; }
        else if (dir) { if (P.state !== 'walk') setState(P, 'walk'); }
        else if (P.state !== 'idle') setState(P, 'idle');
      }
      if (P.state === 'walk') P.walkT += dt;

      if (P.state === 'attack') {
        const m = P.move;
        if (m.vx && P.stateT < m.act[1]) P.vx = m.vx * P.face;
        else if (P.ground) P.vx *= 0.85;
        if (P.stateT >= m.act[0] && P.stateT <= m.act[1]) {
          for (const e of enemiesInFront(m.range)) {
            P.hits.add(e);
            if (hitEnemy(e, m, P.face)) {
              host.sfx(m.heavy || m.finisher ? 'heavy' : m.kby || m.kbx > 200 ? 'kick' : 'hit');
              hitstop = m.finisher ? 0.14 : m.heavy ? 0.08 : 0.04;
              shake = Math.max(shake, m.heavy ? 8 : 3);
              if (m.finisher) { slowMo(0.5, 0.25); flash = 0.2; flashColor = '#fff'; pop(e.x, e.y - 140, 'AĞIR DARBE!', '#ff2bd6', 20); }
            }
          }
        }
        if (P.stateT >= m.dur) { setState(P, 'idle'); P.drawFace = null; }
      } else if (P.state === 'dive') {
        for (const e of enemies) {
          if (e.dead || e.state === 'tele' || P.hits.has(e)) continue;
          if (Math.abs(e.x - (P.x + P.face * 14)) < 34 * e.scale && Math.abs((e.y - 40 * e.scale) - (P.y - 20)) < 50 * e.scale) {
            P.hits.add(e);
            if (hitEnemy(e, { dmg: 13, kbx: 360, kby: -200, stun: 0.7, breaker: true }, P.face)) {
              host.sfx('kick'); hitstop = 0.06; shake = 6;
              P.vy = -500; P.vx = -P.face * 120; setState(P, 'idle'); P.jumps = 1; P.airDash = false;
              moveName = { txt: 'DALIŞ TEKMESİ', t: 0.6 };
              break;
            }
          }
        }
      } else if (P.state === 'dash') {
        P.after.push({ x: P.x, y: P.y, face: P.face, life: 0.25 });
        if (P.stateT > 0.22) { setState(P, 'idle'); P.dashEnd = clock; P.vx *= 0.4; }
      } else if (P.state === 'special') updateSpecial();
      else if (P.state === 'hurt') { if (P.stateT > 0.35) setState(P, 'idle'); }
      else if (P.state === 'down') {
        P.lying = Math.min(1, P.lying + dt * 6);
        if (P.ground) P.vx *= 0.85;
        if (P.stateT > 0.9 && P.ground) { setState(P, 'idle'); P.lying = 0; P.inv = 0.5; }
      } else if (P.state === 'land') { P.vx *= 0.7; if (P.stateT > 0.12) setState(P, 'idle'); }

      const wasAir = !P.ground;
      if (!(P.state === 'special' && P.special === 'boltdash')) P.vy += GRAV * dt;
      P.x += P.vx * dt; P.y += P.vy * dt;
      if (P.y >= GROUND) {
        P.y = GROUND; P.ground = true; P.jumps = 0; P.airDash = false;
        if (wasAir && P.vy > 300) parts.burst(P.x, GROUND, { n: 6, color: theme().line, speed: 80, life: 0.3, angle: -Math.PI / 2, spread: 1.2 });
        if (P.state === 'stomp') {
          shake = 12; host.sfx('heavy'); rings.push({ x: P.x, y: GROUND, r: 10, max: 120, life: 0.35, color: '#00f0ff' });
          for (const e of enemies) if (!e.dead && e.ground && e.state !== 'tele' && Math.abs(e.x - P.x) < 115) hitEnemy(e, { dmg: 10, kbx: 200, kby: 0, stun: 0.9, knock: true, breaker: true }, e.x > P.x ? 1 : -1);
          moveName = { txt: 'YER SARSAN BASIŞ', t: 0.7 };
          setState(P, 'land');
        } else if (P.state === 'dive') setState(P, 'land');
        P.vy = 0;
      } else P.ground = false;
      P.x = RG.clamp(P.x, LEFT, RIGHT);
      P.energy = Math.min(100, P.energy + 1.5 * dt);
      for (const a of P.after) a.life -= dt;
      P.after = P.after.filter((a) => a.life > 0);
    }

    function updateSpecial() {
      const k = P.special;
      if (k === 'ball') {
        if (!P.fired && P.stateT > 0.08) { P.fired = true; pShots.push({ x: P.x + P.face * 30, y: P.y - 50, vx: P.face * 620, life: 1.6, hit: new Set() }); }
        if (P.stateT > 0.28) setState(P, 'idle');
      } else if (k === 'boltdash') {
        P.vy = 0;
        P.after.push({ x: P.x, y: P.y, face: P.face, life: 0.3 });
        for (const e of enemies) {
          if (e.dead || e.state === 'tele' || P.hits.has(e)) continue;
          if (Math.abs(e.x - P.x) < 40 * e.scale && Math.abs(e.y - P.y) < 70) {
            P.hits.add(e);
            bolts.push({ x1: P.x, y1: P.y - 50, x2: e.x, y2: e.y - 40 * e.scale, life: 0.3, w: 3 });
            hitEnemy(e, { dmg: 20, kbx: 260, kby: -340, stun: 1, elec: true }, P.face);
            host.sfx('zap'); hitstop = 0.05;
          }
        }
        if (P.stateT > 0.25 || P.x <= LEFT || P.x >= RIGHT) { const hit = P.hits.size; setState(P, 'idle'); P.vx *= 0.2; if (hit) slowMo(0.4, 0.35); }
      } else if (k === 'ring') {
        if (!P.fired && P.stateT > 0.12) {
          P.fired = true;
          rings.push({ x: P.x, y: P.y - 40, r: 10, max: 160, life: 0.4, color: '#00f0ff' });
          for (const e of enemies) if (!e.dead && e.state !== 'tele' && RG.dist(e.x, e.y - 40, P.x, P.y - 40) < 160) {
            bolts.push({ x1: P.x, y1: P.y - 45, x2: e.x, y2: e.y - 40 * e.scale, life: 0.35, w: 2 });
            hitEnemy(e, { dmg: 18, kbx: 420, kby: -300, stun: 0.9, elec: true, splat: true }, e.x > P.x ? 1 : -1);
          }
          slowMo(0.4, 0.35); flash = 0.2; flashColor = '#00f0ff'; shake = 9;
        }
        if (P.stateT > 0.45) setState(P, 'idle');
      } else if (k === 'super') {
        if (!P.fired && P.stateT > 0.2) {
          P.fired = true;
          for (const e of enemies) if (!e.dead) {
            if (e.state === 'tele') { setState(e, 'hurt'); e.alpha = 1; }
            bolts.push({ x1: e.x + RG.rand(-40, 40), y1: -10, x2: e.x, y2: e.y - 40 * e.scale, life: 0.6, w: 5 });
            hitEnemy(e, { dmg: 45, kbx: 380, kby: -440, stun: 1.3, elec: true }, e.x > P.x ? 1 : -1);
          }
          slowMo(1.2, 0.22); flash = 0.6; flashColor = '#00f0ff'; shake = 16;
          parts.burst(P.x, P.y - 45, { n: 60, color: ['#00f0ff', '#fff'], speed: 380, life: 0.6, size: 3 });
        }
        if (P.stateT > 0.8) setState(P, 'idle');
      }
    }

    /* ---------- Düşman yapay zekası ---------- */
    function enemyAI(e, dt, i) {
      const dx = P.x - e.x, adx = Math.abs(dx), ai = e.ai;
      if (e.passive) { e.face = dx > 0 ? 1 : -1; e.vx *= 0.8; return; }
      const can = !over && e.entered && e.cd <= 0;
      const walkTo = (dist, mul) => {
        let mv = 0;
        if (adx > dist + 10) mv = Math.sign(dx);
        else if (adx < dist - 30) mv = -Math.sign(dx) * 0.6;
        if (over) mv = 0;
        e.vx = RG.lerp(e.vx, mv * e.T.speed * (mul || 1), 0.2);
      };
      if (!over) e.face = dx > 0 ? 1 : -1;
      switch (e.tp) {
        case 'grunt':
          walkTo(48 + (i % 3) * 14);
          if (can && adx < 64 && meleeBusy() < 2) startAtk(e, 'combo2');
          break;
        case 'ninja':
          if (ai.retreat > 0) { ai.retreat -= dt; e.vx = -e.face * 260; break; }
          walkTo(150);
          if (can && adx < 200 && meleeBusy() < 2) {
            if (Math.random() < 0.3 && e.ground && adx < 120) { e.vy = -680; e.vx = Math.sign(dx) * 330; e.ground = false; e.cd = 0.8; host.sfx('jump'); }
            else startAtk(e, 'lunge');
          }
          break;
        case 'shield':
          walkTo(56, 0.9);
          if (can && adx < 70 && meleeBusy() < 2) startAtk(e, 'bash');
          break;
        case 'gunner':
          if (adx < 130 && e.ground && can) {
            e.vy = -560; e.vx = -Math.sign(dx) * 380; e.ground = false; e.cd = 1.2; host.sfx('jump');
            pop(e.x, e.y - 100, 'TAKLA!', e.T.color, 11);
            break;
          }
          walkTo(340 + (i % 2) * 80, 0.8);
          if (can && adx < 620 && e.ground) { setState(e, 'aim'); e.pose = 'shoot'; e.charging = true; }
          break;
        case 'brute':
          walkTo(70);
          if (can && meleeBusy() < 2) {
            if (adx < 95) startAtk(e, 'slam');
            else if (adx > 260 && adx < 520 && Math.random() < 0.02) startAtk(e, 'charge');
          }
          break;
        case 'acrobat':
          walkTo(180);
          if (can && e.ground && adx < 420 && meleeBusy() < 2) {
            setState(e, 'leap'); e.vy = -900; e.vx = dx * 0.9; e.ground = false; ai.mark = null; ai.diving = false; e.hitDone = false; host.sfx('jump');
          }
          break;
        case 'ghost':
          walkTo(220, 0.7);
          if (can && meleeBusy() < 2) { setState(e, 'tele'); e.cd = 2.4; host.sfx('whoosh'); }
          break;
        case 'boss': {
          if (!ai.summoned && e.hp < e.maxHp * 0.5) {
            ai.summoned = true; spawn('grunt', 60); spawn('grunt', 900);
            pop(e.x, e.y - 160, 'ASKERLER!', '#ffe94a', 18); host.sfx('powerup');
          }
          walkTo(80);
          if (can && meleeBusy() < 2) {
            const r = Math.random();
            if (adx < 100 && r < 0.45) startAtk(e, 'bcombo');
            else if (adx < 110 && r < 0.7) startAtk(e, 'bslam');
            else if (r < 0.82) { setState(e, 'tele'); host.sfx('whoosh'); }
            else { setState(e, 'aim'); e.pose = 'shoot'; e.charging = true; ai.orbs = true; }
            e.cd = e.hp < e.maxHp * 0.3 ? 0.6 : 1.0;
          }
          break;
        }
      }
    }

    function updateEnemy(e, dt, i) {
      e.stateT += dt; e.cd -= dt; if (e.splat > 0) e.splat -= dt; if (e.flashT > 0) e.flashT -= dt;
      if (e.dead) {
        e.deadT += dt; e.spin += dt * 8;
        e.vy += 1500 * dt; e.x += e.vx * dt; e.y += e.vy * dt;
        if (e.y > GROUND) { e.y = GROUND; e.vy *= -0.3; e.vx *= 0.6; }
        if (e.deadT > 0.9 && !e.burst) { e.burst = true; parts.burst(e.x, e.y - 30, { n: 30, color: [e.T.color, '#fff'], speed: 200, life: 0.7, size: 4 }); }
        return;
      }
      if (!e.entered && e.x > 40 && e.x < 920) e.entered = true;
      if (e.tp === 'shield' && !e.guard && e.guardBreakT > 0) { e.guardBreakT -= dt; if (e.guardBreakT <= 0) e.guard = true; }
      const dx = P.x - e.x, adx = Math.abs(dx);
      const st = e.state;
      if (st === 'hurt') {
        e.stun -= dt;
        if (e.stun <= 0 && e.ground) setState(e, 'walk');
      } else if (st === 'down') {
        e.lying = Math.min(1, e.lying + dt * 6);
        e.stun -= dt;
        if (e.stun <= 0 && e.ground) { e.lying = 0; setState(e, 'walk'); e.cd = 0.5; }
      } else if (st === 'windup') {
        e.vx *= 0.8; e.pose = e.atk.wpose || 'windup';
        if (e.stateT > e.windDur) { setState(e, 'active'); e.pose = e.atk.pose; if (e.atk.lunge) e.vx = e.face * e.atk.lunge; host.sfx(e.T.armor ? 'kick' : 'whoosh'); }
      } else if (st === 'active') {
        const a = e.atk;
        e.pose = a.pose;
        if (!a.hits[0].cont && (!a.lunge || e.stateT > 0.2)) e.vx *= 0.85;
        while (e.hitIdx < a.hits.length && e.stateT >= a.hits[e.hitIdx].t) {
          const h = a.hits[e.hitIdx];
          const inR = adx < h.range + 6 && Math.sign(dx) === e.face && Math.abs(P.y - e.y) < 70;
          if (!h.cont || inR) e.hitIdx++;
          if (inR) {
            const res = hurtPlayer(h.dmg * (1 + wave * 0.03), e.x, { heavy: h.heavy, attacker: e });
            if (res === 'parry' || e.state !== 'active') return;
            if (P.state === 'block') P.vx += e.face * (h.kbx || 0) * 0.3;
          }
          if (h.cont) break;
        }
        if (!e.atk) return;
        if (a.wave && !e.waveDone) {
          e.waveDone = true; shake = Math.max(shake, 8);
          for (const d of [-1, 1]) waves.push({ x: e.x + d * 40, vx: d * 400, life: 1.1, dmg: 12 });
          parts.burst(e.x + e.face * 40, GROUND, { n: 14, color: e.T.color, speed: 180, life: 0.4, angle: -Math.PI / 2, spread: 1.3 });
        }
        if (e.stateT > a.dur) { setState(e, 'recover'); e.pose = 'idle'; }
      } else if (st === 'recover') {
        e.vx *= 0.85;
        if (e.stateT > (e.atk ? e.atk.rec : 0.4)) {
          setState(e, 'walk'); e.cd = RG.rand(0.8, 1.4) * (e.tp === 'boss' ? 0.6 : 1);
          if (e.tp === 'ninja') { e.ai.retreat = 0.45; e.vy = -420; e.ground = false; }
        }
      } else if (st === 'aim') {
        e.vx *= 0.8; e.face = dx > 0 ? 1 : -1;
        if (e.stateT > 0.55) {
          e.charging = false;
          const y = e.y - 62 * e.scale;
          if (e.ai.orbs) {
            for (let k = -1; k <= 1; k++) eShots.push({ x: e.x + e.face * 30, y, vx: e.face * 360, vy: k * 120, r: 10, dmg: 12, life: 3, color: e.T.color });
            e.ai.orbs = false;
          } else eShots.push({ x: e.x + e.face * 26, y, vx: e.face * 430, vy: 0, r: 7, dmg: 10, life: 3, color: e.T.color });
          host.sfx('laser');
          setState(e, 'walk'); e.cd = RG.rand(1.6, 2.6);
        }
      } else if (st === 'leap') {
        e.pose = 'flykick';
        const ai = e.ai;
        if (!ai.mark && e.vy > -250) ai.mark = { x: P.x };
        if (ai.mark && e.stateT > 0.35 && !ai.diving) {
          ai.diving = true;
          const tx = ai.mark.x, ty = GROUND - 10;
          const d = Math.hypot(tx - e.x, ty - e.y) || 1;
          e.vx = (tx - e.x) / d * 760; e.vy = (ty - e.y) / d * 760;
          e.face = tx > e.x ? 1 : -1;
        }
        if (ai.diving && !e.hitDone && Math.abs(P.x - e.x) < 34 && Math.abs((P.y - 40) - (e.y - 30)) < 50) {
          e.hitDone = true; hurtPlayer(12 * (1 + wave * 0.03), e.x, { attacker: e });
        }
        if (e.ground && e.stateT > 0.2) {
          ai.diving = false; e.hitDone = false; ai.mark = null;
          setState(e, 'recover'); e.atk = { rec: 0.5 }; shake = Math.max(shake, 4);
          parts.burst(e.x, GROUND, { n: 10, color: e.T.color, speed: 140, life: 0.3, angle: -Math.PI / 2, spread: 1.2 });
          e.vx = 0;
        }
      } else if (st === 'tele') {
        e.alpha = Math.max(0, 1 - e.stateT / 0.35);
        e.vx = 0;
        if (e.stateT > 0.45) {
          const side = Math.random() < 0.8 ? -P.face : P.face;
          e.x = RG.clamp(P.x + side * 70, LEFT + 10, RIGHT - 10); e.y = GROUND; e.vy = 0;
          e.alpha = 1; e.face = P.x > e.x ? 1 : -1;
          parts.burst(e.x, e.y - 40, { n: 20, color: [e.T.color, '#fff'], speed: 160, life: 0.4 });
          startAtk(e, e.tp === 'boss' ? 'bcombo' : 'ghost');
          e.windDur = 0.3;
        }
      } else enemyAI(e, dt, i);

      if (e.state === 'walk' || e.state === 'idle') {
        e.state = Math.abs(e.vx) > 10 ? 'walk' : 'idle';
        if (e.state === 'walk') e.walkT += dt;
      }
      if (e.state !== 'tele') {
        e.vy += 1600 * dt;
        e.x += e.vx * dt; e.y += e.vy * dt;
      }
      if (e.y >= GROUND) {
        if (!e.ground && e.vy > 500 && (e.state === 'hurt' || e.state === 'down')) { shake = Math.max(shake, 3); parts.burst(e.x, GROUND, { n: 6, color: '#888', speed: 90, life: 0.3, angle: -Math.PI / 2, spread: 1.2 }); }
        e.y = GROUND; e.vy = 0; e.ground = true;
      } else e.ground = false;
      if ((e.state === 'hurt' || e.state === 'down') && e.ground) e.vx *= 0.88;
      if (e.entered) {
        if ((e.x < LEFT || e.x > RIGHT) && e.splat > 0 && Math.abs(e.vx) > 300) {
          e.splat = 0; e.vx = -e.vx * 0.5; e.vy = -260; e.ground = false;
          e.hp -= 5; e.stun = 0.9; setState(e, 'hurt');
          addCombo(5, e.x, e.y - 100); pop(e.x, e.y - 120, 'DUVAR!', '#ff2bd6', 18);
          shake = 10; host.sfx('heavy'); hitstop = 0.06;
          parts.burst(e.x, e.y - 40, { n: 20, color: ['#fff', e.T.color], speed: 260, life: 0.4 });
          if (e.hp <= 0) killEnemy(e, e.vx > 0 ? 1 : -1, true);
        }
        e.x = RG.clamp(e.x, LEFT, RIGHT);
      }
    }

    /* ---------- Ana döngü ---------- */
    function update(rdt) {
      clock += rdt;
      if (hitstop > 0) { hitstop -= rdt; return; }
      if (slowT > 0) { slowT -= rdt; if (slowT <= 0) slowScale = 1; }
      const base = slowT > 0 ? slowScale : 1;
      const edt = rdt * base * (P.focusOn ? 0.35 : 1);
      const pdt = rdt * base * (P.focusOn ? 0.8 : 1);
      if (shake > 0) shake = Math.max(0, shake - rdt * 40);
      if (flash > 0) flash -= rdt;
      parts.update(edt);
      for (const b of bolts) b.life -= rdt;
      bolts = bolts.filter((b) => b.life > 0);
      for (const p of popups) { p.life -= rdt; p.y -= 40 * rdt; }
      popups = popups.filter((p) => p.life > 0);
      for (const r of rings) { r.life -= rdt; r.r += (r.max - r.r) * 0.25; }
      rings = rings.filter((r) => r.life > 0);
      if (moveName) { moveName.t -= rdt; if (moveName.t <= 0) moveName = null; }
      if (intro) { intro.t -= rdt; if (intro.t <= 0) intro = null; }

      if (over) {
        overT += rdt;
        if (!saved) {
          saved = true;
          host.save({ bestScore: Math.max(sv.bestScore || 0, score), bestWave: Math.max(sv.bestWave || 0, wave), bestCombo: Math.max(sv.bestCombo || 0, bestCombo) });
          if (MS && won) {
            const s = host.load(), st = (s.gst || []).slice();
            st[mi] = Math.max(st[mi] || 0, earned);
            host.save({ gst: st, gopen: Math.max(s.gopen || 0, Math.min(MISSIONS.length - 1, mi + 1)) });
          }
        }
        for (let i = 0; i < enemies.length; i++) updateEnemy(enemies[i], edt, i);
        if (overT > 1.5 && (host.hit('Space') || host.hit('Enter') || host.hit('KeyA'))) host.setMode(MS && won && mi < MISSIONS.length - 1 ? 'G' + (mi + 1) : host.mode);
        return;
      }

      updatePlayer(pdt);
      for (let i = 0; i < enemies.length; i++) updateEnemy(enemies[i], edt, i);
      enemies = enemies.filter((e) => !(e.dead && e.deadT > 1.0));

      for (const s of pShots) {
        s.x += s.vx * pdt; s.life -= pdt;
        if (Math.random() < 0.7) parts.burst(s.x, s.y, { n: 1, color: ['#00f0ff', '#fff'], speed: 40, life: 0.25, size: 3 });
        for (const e of enemies) {
          if (e.dead || e.state === 'tele' || s.hit.has(e) || s.life <= 0) continue;
          if (Math.abs(e.x - s.x) < 22 * e.scale && Math.abs((e.y - 40 * e.scale) - s.y) < 50 * e.scale) {
            s.hit.add(e); s.life = 0;
            hitEnemy(e, { dmg: 14, kbx: 240, kby: -180, stun: 1, elec: true }, Math.sign(s.vx));
            host.sfx('zap'); bolts.push({ x1: s.x, y1: s.y, x2: e.x, y2: e.y - 70 * e.scale, life: 0.2, w: 2 });
          }
        }
      }
      pShots = pShots.filter((s) => s.life > 0 && s.x > -40 && s.x < 1000);
      for (const s of eShots) {
        s.x += s.vx * edt; s.y += s.vy * edt; s.life -= edt;
        if (Math.random() < 0.5) parts.burst(s.x, s.y, { n: 1, color: s.color, speed: 30, life: 0.3, size: 3 });
        if (P.state === 'attack' && P.stateT < P.move.act[1] + 0.04 && Math.abs(s.x - (P.x + P.face * 40)) < 34 && Math.abs(s.y - (P.y - 50)) < 42 && Math.sign(s.vx) === -P.face) {
          s.life = 0; pShots.push({ x: s.x, y: s.y, vx: P.face * 620, life: 1.4, hit: new Set() });
          pop(P.x, P.y - 110, 'GERİ ÇEVİRDİN!', '#00f0ff', 14); host.sfx('zap'); addCombo(3, P.x, P.y - 90);
          continue;
        }
        if (Math.abs(s.x - P.x) < 16 + s.r && Math.abs(s.y - (P.y - 45)) < 38 + s.r) { s.life = 0; hurtPlayer(s.dmg, s.x - s.vx); }
      }
      eShots = eShots.filter((s) => s.life > 0 && s.x > -50 && s.x < 1010);
      for (const w of waves) {
        w.x += w.vx * edt; w.life -= edt;
        if (Math.random() < 0.8) parts.burst(w.x, GROUND - 4, { n: 1, color: ['#b26bff', '#ffe94a', '#fff'], speed: 90, life: 0.3, size: 5, angle: -Math.PI / 2, spread: 0.5 });
        if (!w.done && Math.abs(w.x - P.x) < 22 && P.y > GROUND - 22) { w.done = true; hurtPlayer(w.dmg, w.x - w.vx, { unblockable: true }); }
      }
      waves = waves.filter((w) => w.life > 0);
      for (const pk of pickups) {
        pk.vy += 900 * edt; pk.y += pk.vy * edt; if (pk.y > GROUND - 12) { pk.y = GROUND - 12; pk.vy = 0; }
        pk.life -= rdt;
        if (Math.abs(pk.x - P.x) < 26 && Math.abs(pk.y - (P.y - 30)) < 45) {
          pk.life = 0; host.sfx('coin');
          if (pk.type === 'hp') { P.hp = Math.min(P.maxHp, P.hp + 25); pop(P.x, P.y - 110, '+25 CAN', '#39ff88'); }
          else { P.energy = Math.min(100, P.energy + 40); pop(P.x, P.y - 110, '+40 ENERJİ', '#00f0ff'); }
        }
      }
      pickups = pickups.filter((p) => p.life > 0);

      if (comboT > 0) { comboT -= pdt; if (comboT <= 0) combo = 0; }

      const alive = enemies.filter((e) => !e.dead).length;
      if (waveBanner > 0) waveBanner -= rdt;
      if (training) {
        if (alive < 2) spawn(alive === 0 ? 'grunt' : 'shield', P.x < 480 ? 760 : 200);
        P.hp = P.maxHp;
        return;
      }
      if (toSpawn.length) {
        spawnT -= edt;
        const maxAlive = Math.min(5, 2 + Math.floor(wave / 3));
        if (spawnT <= 0 && alive < maxAlive) { spawn(toSpawn.shift()); spawnT = RG.rand(0.5, 1.2); }
      } else if (alive === 0) {
        if (waveBreak <= 0) {
          waveBreak = 2.5;
          if (wave > 0) {
            P.hp = Math.min(P.maxHp, P.hp + 15);
            pop(P.x, P.y - 110, 'DALGA TAMAM! +15 CAN', '#39ff88', 16);
            host.sfx('coin');
          }
        }
        waveBreak -= rdt;
        if (waveBreak <= 0) startWave();
      }
    }

    function bar(ctx, x, y, w, h, v, col, label) {
      ctx.fillStyle = '#000'; ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
      ctx.fillStyle = '#221a45'; ctx.fillRect(x, y, w, h);
      ctx.fillStyle = col; ctx.fillRect(x, y, w * RG.clamp(v, 0, 1), h);
      if (label) RG.text(ctx, label, x + 6, y + h / 2 + 1, { size: 10, align: 'left', color: '#fff', shadow: false });
    }
    function rank() {
      if (combo >= 25) return ['S', '#ff2bd6']; if (combo >= 15) return ['A', '#ffe94a'];
      if (combo >= 8) return ['B', '#00f0ff']; if (combo >= 4) return ['C', '#39ff88']; return ['D', '#8f87bd'];
    }

    function draw(ctx) {
      const t = performance.now() / 1000;
      ctx.save();
      if (shake > 0) ctx.translate(RG.rand(-shake, shake), RG.rand(-shake, shake));
      drawArena(ctx, t, theme());
      if (slowT > 0 || P.focusOn) { ctx.fillStyle = P.focusOn ? 'rgba(120,80,255,.10)' : 'rgba(0,240,255,.06)'; ctx.fillRect(0, 0, 960, 540); }
      ctx.fillStyle = 'rgba(0,0,0,.5)';
      for (const f of [P, ...enemies]) { if (f.dead || f.alpha < 0.3) continue; const s = (f.scale || 1) * RG.clamp(1 - (GROUND - f.y) / 300, 0.3, 1); ctx.beginPath(); ctx.ellipse(f.x, GROUND + 3, 20 * s, 5 * s, 0, 0, 7); ctx.fill(); }
      for (const e of enemies) if (e.ai.mark && !e.dead) { ctx.strokeStyle = e.T.color; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(e.ai.mark.x, GROUND + 2, 28, 7, 0, 0, 7); ctx.stroke(); RG.text(ctx, '!', e.ai.mark.x, GROUND - 14, { size: 14, color: e.T.color }); }
      for (const e of enemies) {
        let a = e.dead ? Math.max(0, 1 - e.deadT) : e.alpha;
        if (e.tp === 'ghost' && !e.dead && e.state !== 'active' && e.state !== 'windup' && e.state !== 'hurt') a *= 0.55 + Math.sin(t * 9) * 0.2;
        let col = e.T.color;
        if ((e.state === 'windup' || e.state === 'aim') && Math.floor(e.stateT * 20) % 2) col = '#fff';
        if (e.flashT > 0) col = '#fff';
        drawStick(ctx, e, t, col, a, e.tp);
        if (e.T.boss && !e.dead && Math.random() < 0.3) bolt(ctx, e.x - 30, e.y - 120, e.x + RG.rand(-40, 40), e.y - RG.rand(20, 90), '#ffe94a', 1);
        if (!e.dead && e.entered && !e.T.boss && e.alpha > 0.5 && !e.passive) {
          const w = 40 * e.scale;
          ctx.fillStyle = '#000'; ctx.fillRect(e.x - w / 2, e.y - 95 * e.scale, w, 4);
          ctx.fillStyle = e.T.color; ctx.fillRect(e.x - w / 2, e.y - 95 * e.scale, w * Math.max(0, e.hp / e.maxHp), 4);
        }
      }
      for (const a of P.after) drawStick(ctx, { x: a.x, y: a.y, face: a.face, pose: 'dash', ground: true }, t, '#00f0ff', a.life * 1.6);
      if (!(over && overT > 0.2)) {
        const blink = P.inv > 0 && P.state !== 'dash' && P.state !== 'special' && Math.floor(t * 20) % 2;
        if (!blink) drawStick(ctx, P, t, P.state === 'special' || P.state === 'dash' ? '#fff' : P.focusOn ? '#b9a8ff' : '#00f0ff');
        if (P.state === 'block') { ctx.save(); ctx.strokeStyle = P.blockT < 0.2 ? '#fff' : 'rgba(0,240,255,.6)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(P.x + P.face * 6, P.y - 45, 34, -Math.PI / 2.4 + (P.face < 0 ? Math.PI : 0), Math.PI / 2.4 + (P.face < 0 ? Math.PI : 0)); ctx.stroke(); ctx.restore(); }
        if (P.energy >= 100 && Math.floor(t * 8) % 2) bolt(ctx, P.x - 10, P.y - 80, P.x + 10, P.y - 10, '#00f0ff', 1);
      }
      for (const s of pShots) { ctx.save(); ctx.fillStyle = '#e0ffff'; ctx.shadowColor = '#00f0ff'; ctx.shadowBlur = 20; ctx.beginPath(); ctx.arc(s.x, s.y, 9, 0, 7); ctx.fill(); ctx.restore(); bolt(ctx, s.x - Math.sign(s.vx) * 30, s.y, s.x, s.y, '#00f0ff', 1); }
      for (const s of eShots) { ctx.save(); ctx.fillStyle = s.color; ctx.shadowColor = s.color; ctx.shadowBlur = 16; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 7); ctx.fill(); ctx.restore(); }
      for (const w of waves) { ctx.save(); ctx.fillStyle = 'rgba(178,107,255,.7)'; ctx.shadowColor = '#b26bff'; ctx.shadowBlur = 14; ctx.beginPath(); ctx.moveTo(w.x - 16, GROUND); ctx.lineTo(w.x, GROUND - 26 - Math.random() * 6); ctx.lineTo(w.x + 16, GROUND); ctx.fill(); ctx.restore(); }
      for (const pk of pickups) {
        const c = pk.type === 'hp' ? '#39ff88' : '#00f0ff', yy = pk.y + Math.sin(t * 5) * 3;
        ctx.save(); ctx.globalAlpha = pk.life < 2 ? (Math.floor(t * 10) % 2 ? 1 : 0.3) : 1;
        ctx.fillStyle = c; ctx.shadowColor = c; ctx.shadowBlur = 14; ctx.beginPath(); ctx.arc(pk.x, yy, 8, 0, 7); ctx.fill();
        ctx.fillStyle = '#000'; ctx.fillRect(pk.x - 4, yy - 1, 8, 2); if (pk.type === 'hp') ctx.fillRect(pk.x - 1, yy - 4, 2, 8);
        ctx.restore();
      }
      for (const r of rings) { ctx.save(); ctx.globalAlpha = Math.max(0, r.life / 0.4); ctx.strokeStyle = r.color; ctx.shadowColor = r.color; ctx.shadowBlur = 20; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * (r.y >= GROUND ? 0.25 : 0.8), 0, 0, 7); ctx.stroke(); ctx.restore(); }
      for (const b of bolts) bolt(ctx, b.x1, b.y1, b.x2, b.y2, '#00f0ff', b.w);
      parts.draw(ctx);
      for (const p of popups) { ctx.globalAlpha = Math.min(1, p.life * 2); RG.text(ctx, p.txt, RG.clamp(p.x, 110, 850), p.y, { size: p.size, color: p.color }); ctx.globalAlpha = 1; }
      ctx.restore();
      if (flash > 0) { ctx.globalAlpha = Math.min(0.6, flash); ctx.fillStyle = flashColor; ctx.fillRect(0, 0, 960, 540); ctx.globalAlpha = 1; }

      // HUD
      bar(ctx, 20, 14, 260, 15, P.hp / P.maxHp, P.hp > 30 ? '#39ff88' : '#ff3d3d', 'CAN ' + Math.ceil(P.hp));
      bar(ctx, 20, 36, 260, 11, P.energy / 100, P.energy >= 100 ? (Math.floor(t * 8) % 2 ? '#fff' : '#00f0ff') : '#00a8ff', P.energy >= 100 ? 'SÜPER HAZIR! (↑+D)' : 'ENERJİ ' + Math.floor(P.energy));
      for (const mk of [0.2, 0.3, 0.35]) { ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fillRect(20 + 260 * mk, 36, 1, 11); }
      bar(ctx, 20, 54, 160, 8, P.focus / 100, P.focusOn ? '#b9a8ff' : '#6b55d6', 'ZAMAN (F)');
      const boss = enemies.find((e) => e.T.boss && !e.dead);
      if (boss) {
        bar(ctx, 280, 505, 400, 12, boss.hp / boss.maxHp, '#ffe94a', '');
        RG.text(ctx, TYPES.boss.name + (boss.hp < boss.maxHp * 0.3 ? ' • ÖFKELİ' : ''), 480, 493, { size: 13, color: '#ffe94a' });
      }
      RG.text(ctx, training ? 'ANTRENMAN' : 'DALGA ' + wave, 480, 22, { size: 20, color: theme().line, glow: theme().line });
      if (!training) {
        RG.text(ctx, 'SKOR ' + score, 940, 22, { size: 18, color: '#ffe94a', align: 'right' });
        RG.text(ctx, 'REKOR ' + Math.max(sv.bestScore || 0, score), 940, 44, { size: 11, color: '#8f87bd', align: 'right' });
      }
      if (combo >= 2) {
        const s = 1 + Math.max(0, comboT - 1.5) * 2;
        const [rk, rc] = rank();
        RG.text(ctx, rk, 905, 100, { size: Math.round(46 * s), color: rc, glow: rc });
        RG.text(ctx, combo + ' KOMBO', 860, 96, { size: Math.round(22 * s), color: combo >= 8 ? '#ff2bd6' : '#ffe94a', glow: combo >= 8 ? '#ff2bd6' : null, align: 'right' });
        if (combo >= 8) RG.text(ctx, '3. vuruş = AĞIR DARBE', 860, 122, { size: 11, color: '#ff2bd6', align: 'right' });
      }
      if (moveName) { ctx.globalAlpha = Math.min(1, moveName.t * 3); RG.text(ctx, moveName.txt, RG.clamp(P.x, 110, 850), P.y - 120, { size: 13, color: '#fff' }); ctx.globalAlpha = 1; }
      if (waveBanner > 0 && wave > 0) RG.text(ctx, wave % 5 === 0 ? 'DALGA ' + wave + ' • BOSS!' : 'DALGA ' + wave, 480, 165, { size: 46, color: '#00f0ff', glow: '#00f0ff' });
      if (intro && wave > 0) {
        const T = TYPES[intro.tp];
        ctx.globalAlpha = Math.min(1, intro.t);
        ctx.fillStyle = 'rgba(0,0,0,.75)'; ctx.fillRect(180, 205, 600, 70);
        ctx.strokeStyle = T.color; ctx.lineWidth = 2; ctx.strokeRect(180, 205, 600, 70);
        RG.text(ctx, (intro.tp === 'boss' ? 'BOSS: ' : 'YENİ DÜŞMAN: ') + T.name, 480, 226, { size: 17, color: T.color });
        RG.text(ctx, T.desc, 480, 254, { size: 11, color: '#ddd' });
        ctx.globalAlpha = 1;
      }
      if (training) {
        ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(14, 72, 320, MOVE_LIST.length * 17 + 12);
        MOVE_LIST.forEach(([k, d], i) => {
          RG.text(ctx, k, 22, 86 + i * 17, { size: 11, color: '#00f0ff', align: 'left', shadow: false });
          RG.text(ctx, d, 126, 86 + i * 17, { size: 11, color: '#ddd', align: 'left', shadow: false });
        });
      } else if (wave <= 1 && clock < 9 && !over) {
        RG.text(ctx, RG.touchUI ? 'YUMRUK/TEKME zincirleri • ↑+YUMRUK aşırma • ↓+TEKME süpürme • ATIL: atılma' : 'A/S zincirleri • ↑+A aşırma • ↓+S süpürme • Shift / ←← atılma', 480, 300, { size: 13, color: '#ccc' });
        RG.text(ctx, RG.touchUI ? 'ŞOK: şimşek topu • →+ŞOK atılım • ↓+ŞOK halka • ↑+ŞOK süper • ZAMAN: zaman bükme' : 'D şimşek topu • →+D atılım • ↓+D halka • ↑+D süper • F zaman bükme', 480, 322, { size: 13, color: '#8f87bd' });
      }
      if (over && overT > 0.8) {
        ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(0, 160, 960, 220);
        if (MS && won) {
          RG.text(ctx, 'GÖREV TAMAM!', 480, 205, { size: 46, color: '#39ff88', glow: '#39ff88' });
          RG.text(ctx, MS.n + '   ' + mStars(earned) + '   •   ★ bitir  ★ can %50+  ★ ' + MS.combo + ' kombo', 480, 262, { size: 15, color: '#ffe94a' });
          RG.text(ctx, 'Skor: ' + score + '   KO: ' + kills + '   En iyi kombo: ' + bestCombo, 480, 298, { size: 14, color: '#fff' });
          if (overT > 1.5) RG.text(ctx, mi < MISSIONS.length - 1 ? 'Space / Enter: Sıradaki görev' : 'Space / Enter: Tekrar', 480, 340, { size: 14, color: '#00f0ff' });
          return;
        }
        RG.text(ctx, 'DEVRE DIŞI!', 480, 205, { size: 46, color: '#ff3d3d', glow: '#ff0033' });
        RG.text(ctx, 'Skor: ' + score + '   Dalga: ' + wave + '   KO: ' + kills + '   En iyi kombo: ' + bestCombo, 480, 262, { size: 17, color: '#fff' });
        RG.text(ctx, 'Rekor: ' + Math.max(sv.bestScore || 0, score) + '  (Dalga ' + Math.max(sv.bestWave || 0, wave) + ', Kombo ' + Math.max(sv.bestCombo || 0, bestCombo) + ')', 480, 298, { size: 14, color: '#ffe94a' });
        if (overT > 1.5) RG.text(ctx, 'Space / Enter: Tekrar dövüş', 480, 340, { size: 14, color: '#00f0ff' });
      }
    }
    return { update, draw };
  }

  Portal.register('elektrik-adam', {
    controls: [['← →', 'Hareket'], ['↑', 'Zıpla x2'], ['↓', 'Blok'], ['A', 'Yumruk'], ['S', 'Tekme'], ['D', 'Elektrik'], ['F', 'Zaman'], ['Shift', 'Atıl']],
    touch: () => ({
      left: [[{ stick: ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'] }]],
      right: [
        [{ k: 'KeyF', l: 'ZAMAN', c: '#b98cff' }, { k: 'ShiftLeft', l: 'ATIL', c: '#ffe94a' }],
        [{ k: 'KeyA', l: 'YUMRUK', c: '#00f0ff' }, { k: 'KeyS', l: 'TEKME', c: '#39ff88' }, { k: 'KeyD', l: 'ŞOK', c: '#ff2bd6' }],
      ],
    }),
    modes(s) {
      const st = s.gst || [], open = s.gopen || 0;
      return [
        { id: 'dalga', label: 'Dalga Modu', sub: '7 düşman türü + boss dalgaları' },
        { id: 'antrenman', label: 'Antrenman', sub: 'Hareket listesi • kukla rakipler' },
      ].concat(MISSIONS.map((m, i) => ({ id: 'G' + i, label: 'Görev ' + (i + 1) + ': ' + m.n, sub: i <= open ? mStars(st[i] || 0) + ' • dalga ' + m.start + '-' + m.end : 'Önceki görevi bitir', locked: i > open })));
    },
    stat(s) {
      const tot = (s.gst || []).reduce((a, b) => a + (b || 0), 0);
      return s.bestScore ? (tot ? 'Görev ★' + tot + '/' + MISSIONS.length * 3 + ' • ' : '') + 'Rekor: ' + s.bestScore + ' • Dalga ' + (s.bestWave || 0) : '';
    },
    cover, create,
  });
})();
