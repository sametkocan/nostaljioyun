/* ==========================================================
   TUĞLA KIRMA  (1P raket & top)
   - Fare / parmak sürükle veya ← → (A D): raket
   - Space / tık: topu fırlat, lazer ateşle
   - Tuğlalar: normal, zırhlı (2-3 vuruş), metal (kırılmaz),
     patlayıcı (çevresini yıkar), altın (jeton), sürpriz (kapsül).
   - Kapsüller: Geniş raket, 3'lü top, Lazer, Yapışkan, Ateş topu,
     Yavaşlat, Kalkan, +1 can; dikkat: Küçük raket, Hızlı top.
   - Top her raket vuruşunda ve zamanla hızlanır.
   - 30 bölüm, 5 dünya; her dünyanın sonunda bir BOSS.
   - Atölye: altın jetonlarla kalıcı yükseltmeler.
   - Sonsuz mod: rastgele bölümler, her 5 turda boss.
   ========================================================== */
(function () {
  'use strict';
  const W = 960, H = 540, TOPW = 46, LW = 14, RW = 946, PY = 498, PH = 14, BR = 7;
  const BW = 64, BH = 22, GX = 68, GY = 26, X0 = 40, Y0 = 84;
  const WORLDS = [
    { name: 'NEON ŞEHİR', a: '#0a0622', b: '#26104a', acc: '#ff2bd6', row: ['#ff2bd6', '#b26bff', '#00f0ff', '#39ff88', '#ffe94a', '#ff8a1f'] },
    { name: 'BUZ GEZEGENİ', a: '#020c1e', b: '#0d3a5a', acc: '#00f0ff', row: ['#9af8ff', '#00c8ff', '#3a8aff', '#7ab8ff', '#c8f0ff', '#00f0ff'] },
    { name: 'LAV ÇEKİRDEĞİ', a: '#1a0302', b: '#4a1205', acc: '#ff6a1f', row: ['#ffcf3a', '#ff8a1f', '#ff5a2a', '#ff3b3b', '#ffb03a', '#ff7040'] },
    { name: 'ZÜMRÜT ORMAN', a: '#02100a', b: '#0a3a22', acc: '#39ff88', row: ['#39ff88', '#a8ff3a', '#00e0a0', '#7affc0', '#d0ff7a', '#2ad070'] },
    { name: 'KARA DELİK', a: '#03010a', b: '#1a0a30', acc: '#b26bff', row: ['#b26bff', '#ff2bd6', '#6a4aff', '#ff5ae0', '#8a7aff', '#ffffff'] },
  ];
  const CAPS = {
    wide: { l: 'G', col: '#39ff88', name: 'GENİŞ RAKET', good: true },
    multi: { l: '3', col: '#00f0ff', name: '3\'LÜ TOP', good: true },
    laser: { l: 'L', col: '#ff3b3b', name: 'LAZER', good: true },
    sticky: { l: 'Y', col: '#ffe94a', name: 'YAPIŞKAN', good: true },
    fire: { l: 'A', col: '#ff8a1f', name: 'ATEŞ TOPU', good: true },
    slow: { l: 'S', col: '#7ab8ff', name: 'YAVAŞLAT', good: true },
    shield: { l: 'K', col: '#b26bff', name: 'KALKAN', good: true },
    life: { l: '♥', col: '#ff5a7a', name: '+1 CAN', good: true },
    small: { l: 'k', col: '#8a8a9a', name: 'KÜÇÜK RAKET', good: false },
    fast: { l: 'H', col: '#c04040', name: 'HIZLI TOP', good: false },
  };
  const CAP_W = { wide: 14, multi: 14, laser: 11, sticky: 9, fire: 8, slow: 9, shield: 8, life: 3, small: 7, fast: 7 };
  const UPG = [
    { id: 'wide', name: 'Geniş Raket', desc: 'Başlangıç raketi +12 px', cost: [60, 120, 200] },
    { id: 'life', name: 'Ekstra Can', desc: 'Oyuna +1 canla başla', cost: [150, 300] },
    { id: 'dur', name: 'Uzun Güçler', desc: 'Kapsül süreleri +%25', cost: [80, 160, 240] },
    { id: 'luck', name: 'Şanslı Tuğla', desc: 'Kapsül düşme şansı +%5', cost: [100, 180, 260] },
    { id: 'magnet', name: 'Kapsül Mıknatısı', desc: 'İyi kapsüller rakete süzülür', cost: [200] },
    { id: 'shield', name: 'Açılış Kalkanı', desc: 'Her bölüme alt kalkanla başla', cost: [250] },
  ];

  /* ---------------- Bölümler ---------------- */
  const HAND = [
    ['1111111111111', '1111111111111', '2222222222222', '1111111111111', '1111111111111'],
    ['......2......', '.....212.....', '....21P12....', '...2111112...', '..211G11112..', '.21111111112.'],
    ['2.2.2.2.2.2.2', '1P1.1G1G1.1P1', '1111111111111', '.1.1.1.1.1.1.', '1111111111111'],
    ['MMMM.....MMMM', '1111111111111', '12X21111112X2', '1111111111111', '....11G11....'],
    ['3...........3', '23....P....32', '123.......321', '1123.....3211', '11123...32111', '111123X321111'],
  ];
  function seeded(seed) { let s = seed % 2147483647 || 1; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }
  function genMap(lv, diff) {
    const rnd = seeded(lv * 7919 + 17);
    const rows = 5 + Math.min(4, Math.floor(diff / 3));
    const pat = Math.floor(rnd() * 6);
    const out = [];
    for (let r = 0; r < rows; r++) {
      const half = [];
      for (let c = 0; c < 7; c++) {
        let on = true;
        if (pat === 0) on = (r + c) % 2 === 0 || r === 0;
        else if (pat === 1) on = Math.abs(c - 3) + Math.abs(r - rows / 2) < 4.5 || c === 0;
        else if (pat === 2) on = c % 2 === 0 || r % 3 === 0;
        else if (pat === 3) on = r === 0 || r === rows - 1 || c === 0 || c === 6 || (r === Math.floor(rows / 2) && c > 2);
        else if (pat === 4) on = Math.sin(c * 0.9 + r * 1.3) > -0.3;
        else on = rnd() < 0.72;
        let ch = '.';
        if (on) {
          const x = rnd();
          const pArm = Math.min(0.45, 0.08 + diff * 0.03), pHeavy = Math.min(0.25, diff * 0.018);
          if (x < pHeavy) ch = '3'; else if (x < pHeavy + pArm) ch = '2'; else ch = '1';
          const y = rnd();
          if (y < Math.min(0.12, diff * 0.008)) ch = 'M';
          else if (y < 0.16) ch = 'X';
          else if (y < 0.2) ch = 'G';
          else if (y < 0.26) ch = 'P';
        }
        half.push(ch);
      }
      const row = half.concat(half.slice(0, 6).reverse());
      out.push(row.join(''));
    }
    // en az bir kırılabilir tuğla
    if (!out.join('').match(/[123XGP]/)) out[0] = '1111111111111';
    return out;
  }
  const BOSS_LV = [6, 12, 18, 24, 30];
  function levelMap(lv, endless) {
    if (!endless && lv <= 5) return HAND[lv - 1];
    return genMap(lv + (endless ? 1000 : 0), endless ? 2 + lv * 0.8 : lv);
  }

  /* ---------------- Çizim yardımcıları ---------------- */
  function drawBrick(ctx, b, t) {
    const { x, y, w, h } = b;
    ctx.save();
    if (b.flash > 0) { ctx.fillStyle = '#fff'; ctx.fillRect(x, y, w, h); ctx.restore(); return; }
    if (b.type === 'M') {
      const g = ctx.createLinearGradient(x, y, x, y + h);
      g.addColorStop(0, '#c8c8d8'); g.addColorStop(0.5, '#6a6a7a'); g.addColorStop(1, '#3a3a48');
      ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
      ctx.fillStyle = 'rgba(255,255,255,.5)'; const sx = x + ((t * 60 + x) % (w + 30)) - 15; ctx.fillRect(Math.max(x, sx), y + 2, Math.min(6, x + w - sx), h - 4);
      ctx.fillStyle = '#2a2a38'; for (const [a, c] of [[4, 4], [w - 7, 4], [4, h - 7], [w - 7, h - 7]]) ctx.fillRect(x + a, y + c, 3, 3);
      ctx.restore(); return;
    }
    let col = b.col;
    if (b.type === 'G') col = '#ffcf3a';
    if (b.type === 'X') col = '#ff3b3b';
    ctx.shadowColor = col; ctx.shadowBlur = 8;
    ctx.fillStyle = col; ctx.fillRect(x, y, w, h);
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(x + 2, y + 2, w - 4, 4);
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(x + 2, y + h - 5, w - 4, 3);
    if (b.max >= 2) {
      // zırh plakası
      ctx.strokeStyle = b.max === 3 ? '#ffe0a0' : '#dfe6ff'; ctx.lineWidth = 2; ctx.strokeRect(x + 3, y + 3, w - 6, h - 6);
      for (const [a, c] of [[6, 6], [w - 9, 6], [6, h - 9], [w - 9, h - 9]]) { ctx.fillStyle = ctx.strokeStyle; ctx.fillRect(x + a, y + c, 3, 3); }
      const dmg = b.max - b.hp;
      ctx.strokeStyle = 'rgba(0,0,0,.65)'; ctx.lineWidth = 1.5;
      if (dmg >= 1) { ctx.beginPath(); ctx.moveTo(x + w * 0.3, y + 2); ctx.lineTo(x + w * 0.4, y + h * 0.5); ctx.lineTo(x + w * 0.32, y + h - 2); ctx.stroke(); }
      if (dmg >= 2) { ctx.beginPath(); ctx.moveTo(x + w * 0.7, y + 2); ctx.lineTo(x + w * 0.6, y + h * 0.6); ctx.lineTo(x + w * 0.75, y + h - 2); ctx.stroke(); }
    }
    if (b.type === 'X') { RG.text(ctx, '✸', x + w / 2, y + h / 2 + 1, { size: 14, color: '#ffe94a', shadow: false }); }
    if (b.type === 'G') { RG.text(ctx, '$', x + w / 2, y + h / 2 + 1, { size: 14, color: '#8a5a00', shadow: false }); }
    if (b.type === 'P') { ctx.strokeStyle = 'hsl(' + (t * 200 % 360) + ',100%,70%)'; ctx.lineWidth = 2; ctx.strokeRect(x + 1, y + 1, w - 2, h - 2); RG.text(ctx, '?', x + w / 2, y + h / 2 + 1, { size: 14, color: '#fff', shadow: false }); }
    ctx.restore();
  }
  function drawPaddle(ctx, x, w, t, o) {
    ctx.save();
    const col = o.stun > 0 ? '#6a6a7a' : o.laser ? '#ff3b3b' : o.sticky ? '#ffe94a' : '#00f0ff';
    ctx.shadowColor = col; ctx.shadowBlur = 16;
    const g = ctx.createLinearGradient(0, PY, 0, PY + PH);
    g.addColorStop(0, '#fff'); g.addColorStop(0.35, col); g.addColorStop(1, '#1a1a3a');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(x - w / 2 + 7, PY); ctx.lineTo(x + w / 2 - 7, PY); ctx.arcTo(x + w / 2, PY, x + w / 2, PY + PH, 7); ctx.arcTo(x + w / 2, PY + PH, x - w / 2, PY + PH, 7);
    ctx.lineTo(x - w / 2 + 7, PY + PH); ctx.arcTo(x - w / 2, PY + PH, x - w / 2, PY, 7); ctx.arcTo(x - w / 2, PY, x + w / 2, PY, 7); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ff2bd6'; ctx.fillRect(x - w / 2 + 4, PY + 4, 8, PH - 8); ctx.fillRect(x + w / 2 - 12, PY + 4, 8, PH - 8);
    if (o.laser) { ctx.fillStyle = '#ff3b3b'; ctx.fillRect(x - w / 2 + 6, PY - 8, 5, 9); ctx.fillRect(x + w / 2 - 11, PY - 8, 5, 9); }
    ctx.restore();
  }
  function drawBall(ctx, b, t) {
    ctx.save();
    const col = b.fire ? '#ff8a1f' : '#fff';
    ctx.shadowColor = b.fire ? '#ff3b00' : '#00f0ff'; ctx.shadowBlur = 14;
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(b.x, b.y, BR, 0, 7); ctx.fill();
    ctx.restore();
  }

  function cover(ctx, w, h, t) {
    ctx.save(); ctx.scale(w / 320, h / 200);
    const g = ctx.createLinearGradient(0, 0, 0, 200); g.addColorStop(0, '#0a0622'); g.addColorStop(1, '#26104a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 320, 200);
    const cols = WORLDS[0].row;
    for (let r = 0; r < 4; r++) for (let c = 0; c < 9; c++) {
      if ((r === 2 && c === 4) || (r === 1 && c === 6)) continue;
      drawBrick(ctx, { x: 16 + c * 33, y: 46 + r * 14, w: 30, h: 11, col: cols[r], type: r === 0 && c % 4 === 0 ? 'M' : r === 3 && c === 2 ? 'G' : '1', max: r === 1 ? 2 : 1, hp: 1, flash: 0 }, t);
    }
    const bx = 160 + Math.sin(t * 2.3) * 110, by = 130 + Math.cos(t * 3.1) * 25;
    drawBall(ctx, { x: bx, y: by }, t);
    ctx.save(); ctx.translate(0, -320); ctx.scale(1, 1);
    ctx.restore();
    ctx.save(); ctx.scale(1, 1);
    const px = 160 + Math.sin(t * 2.3 - 0.4) * 100;
    ctx.fillStyle = '#00f0ff'; ctx.shadowColor = '#00f0ff'; ctx.shadowBlur = 10; ctx.fillRect(px - 30, 178, 60, 8);
    ctx.restore();
    ctx.fillStyle = '#39ff88'; ctx.fillRect(240, 150 + (t * 30) % 20, 22, 10); RG.text(ctx, 'G', 251, 155 + (t * 30) % 20, { size: 9, color: '#000', shadow: false });
    RG.text(ctx, 'TUĞLA KIRMA', 128, 22, { size: 25, color: '#ff2bd6', glow: '#ff2bd6' });
    ctx.restore();
  }

  /* ---------------- Oyun ---------------- */
  function create(host) {
    const mstr = String(host.mode || 'macera');
    const S = () => host.load();
    const endless = mstr === 'sonsuz';
    let scene = mstr === 'atolye' ? 'shop' : 'play';
    const startLv = mstr.indexOf('devam-') === 0 ? parseInt(mstr.slice(6), 10) || 1 : 1;
    const up = (id) => (S().up || {})[id] || 0;
    let shopSel = 0;
    const parts = new RG.Particles();
    const floats = [];
    let time = 0, shake = 0;

    // pointer (fare / dokunmatik)
    const cv = host.canvas;
    let ptrX = null;
    const toX = (e) => { const r = cv.getBoundingClientRect(); return (e.clientX - r.left) * W / r.width; };
    const onMove = (e) => { ptrX = toX(e); };
    const onDown = (e) => { ptrX = toX(e); if (e.pointerType === 'mouse') clickQ = true; };
    let clickQ = false;
    cv.addEventListener('pointermove', onMove);
    cv.addEventListener('pointerdown', onDown);
    cv.style.cursor = 'none'; // oyun sırasında fare imleci raketi kapatmasın

    let lv = startLv, lives = 3 + up('life'), score = 0, coinsRun = 0;
    let bricks = [], balls = [], caps = [], lasers = [], shots = [], boss = null;
    let px = 480, pw = 100, eff = {}, shieldBar = false, stun = 0, laserCD = 0;
    let state = 'ready', stateT = 0, world = WORLDS[0], levelT = 0, hitsSinceBrick = 0;
    let best = S();
    const baseW = () => 100 + up('wide') * 12;
    const durMul = () => 1 + up('dur') * 0.25;

    function isBoss() { return endless ? lv % 5 === 0 : BOSS_LV.indexOf(lv) >= 0; }
    function setupLevel() {
      world = WORLDS[endless ? Math.floor((lv - 1) / 5) % 5 : Math.min(4, Math.floor((lv - 1) / 6))];
      bricks = []; caps = []; lasers = []; shots = []; boss = null; eff = {};
      pw = baseW(); shieldBar = up('shield') > 0; levelT = 0;
      if (isBoss()) setupBoss();
      else {
        const map = levelMap(lv, endless);
        map.forEach((row, r) => {
          for (let c = 0; c < 13; c++) {
            const ch = row[c] || '.';
            if (ch === '.') continue;
            const hp = ch === '2' ? 2 : ch === '3' ? 3 : 1;
            bricks.push({ x: X0 + c * GX, y: Y0 + r * GY, w: BW, h: BH, hp, max: hp, type: '123'.indexOf(ch) >= 0 ? '1' : ch, col: world.row[r % world.row.length], flash: 0, c, r });
          }
        });
      }
      resetBall();
      state = 'ready'; stateT = 0;
    }
    function setupBoss() {
      const bi = endless ? Math.floor(lv / 5) - 1 : BOSS_LV.indexOf(lv);
      const kind = bi % 5;
      boss = { x: 480, y: 120, w: 190, h: 80, hp: 30 + bi * 14, max: 30 + bi * 14, vx: 70 + bi * 10, kind, t: 0, shoot: 2, flash: 0, regen: 8, name: ['DEV GÖZ', 'BUZ MUHAFIZI', 'MAGMA KALBİ', 'ORMAN RUHU', 'KARA ÇEKİRDEK'][kind] };
      for (let c = 0; c < 13; c++) for (let r = 0; r < 2; r++) {
        if ((c + r) % 2 && r === 1) continue;
        bricks.push({ x: X0 + c * GX, y: 230 + r * GY, w: BW, h: BH, hp: 1 + (bi > 1 ? 1 : 0), max: 1 + (bi > 1 ? 1 : 0), type: c % 6 === 3 && r === 0 ? 'P' : '1', col: world.row[r], flash: 0, c, r });
      }
    }
    function resetBall() {
      balls = [{ x: px, y: PY - BR - 1, vx: 0, vy: 0, stuck: 0, fire: false, sp: baseSpeed() }];
    }
    function baseSpeed() { return 340 + Math.min(120, (lv - 1) * 6); }

    function launch(b) {
      const off = b.stuck / (pw / 2);
      const a = -Math.PI / 2 + RG.clamp(off, -0.8, 0.8) * 1.05 + (off === 0 ? RG.rand(-0.25, 0.25) : 0);
      b.vx = Math.cos(a) * b.sp; b.vy = Math.sin(a) * b.sp; b.stuck = null;
      host.sfx('bounce');
    }

    function damageBrick(b, dmg, fromFire) {
      if (b.type === 'M' && !fromFire) { b.flash = 0.06; host.sfx('tick'); return; }
      b.hp -= dmg; b.flash = 0.05;
      if (b.hp > 0) { host.sfx('hit'); score += 5; return; }
      killBrick(b);
    }
    function killBrick(b) {
      const i = bricks.indexOf(b);
      if (i < 0) return;
      bricks.splice(i, 1);
      hitsSinceBrick = 0;
      score += 10 * b.max + (b.type === 'M' ? 40 : 0);
      host.sfx('bounce');
      parts.burst(b.x + b.w / 2, b.y + b.h / 2, { n: 14, color: [b.col, '#fff'], speed: 200, life: 0.5, gravity: 300 });
      if (b.type === 'G') { const v = 5; coinsRun += v; floats.push({ x: b.x + 32, y: b.y, txt: '+' + v + ' $', col: '#ffcf3a', t: 0 }); host.sfx('coin'); }
      if (b.type === 'X') {
        host.sfx('explosion'); shake = 10;
        parts.burst(b.x + b.w / 2, b.y + b.h / 2, { n: 40, color: ['#ff3b3b', '#ffcf3a', '#fff'], speed: 340, life: 0.7 });
        const near = bricks.filter((o) => Math.abs(o.x - b.x) <= GX + 1 && Math.abs(o.y - b.y) <= GY + 1);
        for (const o of near) { if (o.type === 'M') { const j = bricks.indexOf(o); if (j >= 0) bricks.splice(j, 1); parts.burst(o.x + 32, o.y + 11, { n: 10, color: '#aaa' }); } else killBrick(o); }
      }
      const chance = b.type === 'P' ? 1 : 0.12 + up('luck') * 0.05;
      if (Math.random() < chance) dropCap(b.x + b.w / 2, b.y + b.h / 2);
    }
    function dropCap(x, y) {
      let tot = 0; for (const k in CAP_W) tot += CAP_W[k];
      let r = Math.random() * tot, type = 'wide';
      for (const k in CAP_W) { r -= CAP_W[k]; if (r <= 0) { type = k; break; } }
      if (type === 'life' && lives >= 6) type = 'multi';
      caps.push({ x, y, type, vy: 120 });
    }
    function takeCap(c) {
      const C = CAPS[c.type], d = durMul();
      floats.push({ x: c.x, y: PY - 20, txt: C.name, col: C.col, t: 0 });
      host.sfx(C.good ? 'powerup' : 'hit');
      score += 50;
      switch (c.type) {
        case 'wide': eff.wide = 15 * d; delete eff.small; break;
        case 'small': eff.small = 10; delete eff.wide; break;
        case 'multi': {
          const add = [];
          for (const b of balls.slice(0, 6)) {
            if (b.stuck != null) launch(b);
            const sp = Math.hypot(b.vx, b.vy) || b.sp, a = Math.atan2(b.vy, b.vx);
            for (const da of [-0.45, 0.45]) add.push({ x: b.x, y: b.y, vx: Math.cos(a + da) * sp, vy: Math.sin(a + da) * sp, stuck: null, fire: b.fire, sp: b.sp });
          }
          balls.push(...add);
          break;
        }
        case 'laser': eff.laser = 12 * d; break;
        case 'sticky': eff.sticky = 15 * d; break;
        case 'fire': eff.fire = 8 * d; for (const b of balls) b.fire = true; break;
        case 'slow': for (const b of balls) setSpeed(b, Math.max(300, speedOf(b) * 0.7)); break;
        case 'fast': for (const b of balls) setSpeed(b, Math.min(700, speedOf(b) * 1.3)); break;
        case 'shield': shieldBar = true; break;
        case 'life': lives++; break;
      }
    }
    const speedOf = (b) => Math.hypot(b.vx, b.vy);
    function setSpeed(b, s) { const k = s / (speedOf(b) || 1); b.vx *= k; b.vy *= k; b.sp = s; }

    function circleRect(b, r) {
      const cx = RG.clamp(b.x, r.x, r.x + r.w), cy = RG.clamp(b.y, r.y, r.y + r.h);
      const dx = b.x - cx, dy = b.y - cy;
      return dx * dx + dy * dy <= BR * BR;
    }
    function bounceOff(b, r) {
      const ox = Math.min(b.x + BR - r.x, r.x + r.w - (b.x - BR));
      const oy = Math.min(b.y + BR - r.y, r.y + r.h - (b.y - BR));
      if (ox < oy) { b.vx = b.x < r.x + r.w / 2 ? -Math.abs(b.vx) : Math.abs(b.vx); }
      else { b.vy = b.y < r.y + r.h / 2 ? -Math.abs(b.vy) : Math.abs(b.vy); }
    }

    function updateBall(b, dt) {
      if (b.stuck != null) { b.x = px + b.stuck; b.y = PY - BR - 1; return; }
      const sp = speedOf(b);
      const steps = Math.max(1, Math.ceil(sp * dt / 5));
      const h = dt / steps;
      for (let s = 0; s < steps; s++) {
        b.x += b.vx * h; b.y += b.vy * h;
        if (b.x < LW + BR) { b.x = LW + BR; b.vx = Math.abs(b.vx); host.sfx('tick'); }
        if (b.x > RW - BR) { b.x = RW - BR; b.vx = -Math.abs(b.vx); host.sfx('tick'); }
        if (b.y < TOPW + BR) { b.y = TOPW + BR; b.vy = Math.abs(b.vy); host.sfx('tick'); }
        // raket
        if (b.vy > 0 && b.y + BR >= PY && b.y < PY + PH && b.x > px - pw / 2 - BR && b.x < px + pw / 2 + BR) {
          const off = RG.clamp((b.x - px) / (pw / 2), -1, 1);
          const ns = Math.min(660, speedOf(b) + 6);
          const a = -Math.PI / 2 + off * 1.05;
          b.vx = Math.cos(a) * ns; b.vy = Math.sin(a) * ns; b.sp = ns;
          b.y = PY - BR - 0.5;
          host.sfx('bounce');
          parts.burst(b.x, PY, { n: 5, color: '#00f0ff', speed: 100, life: 0.3, angle: -Math.PI / 2, spread: 1 });
          hitsSinceBrick++;
          if (eff.sticky) { b.stuck = b.x - px; b.vx = 0; b.vy = 0; return; }
          continue;
        }
        // kalkan
        if (shieldBar && b.vy > 0 && b.y + BR >= PY + 26) { b.vy = -Math.abs(b.vy); shieldBar = false; host.sfx('zap'); parts.burst(b.x, PY + 26, { n: 30, color: '#b26bff', speed: 250 }); }
        // boss
        if (boss && circleRect(b, bossRect())) {
          bounceOff(b, bossRect());
          hitBoss(b.fire ? 2 : 1, b.x, b.y);
          continue;
        }
        // tuğlalar
        for (let i = 0; i < bricks.length; i++) {
          const r = bricks[i];
          if (!circleRect(b, r)) continue;
          if (b.fire && r.type !== 'M') { damageBrick(r, 99, true); }
          else { bounceOff(r === null ? b : b, r); damageBrick(r, 1, false); }
          break;
        }
      }
      // yatay döngüyü engelle
      if (Math.abs(b.vy) < speedOf(b) * 0.22) { const s = speedOf(b); b.vy = (b.vy < 0 ? -1 : 1) * s * 0.25; b.vx = Math.sign(b.vx || 1) * Math.sqrt(s * s - b.vy * b.vy); }
    }
    function bossRect() { return { x: boss.x - boss.w / 2, y: boss.y - boss.h / 2, w: boss.w, h: boss.h }; }
    function hitBoss(d, x, y) {
      boss.hp -= d; boss.flash = 0.08; score += 25 * d;
      host.sfx('heavy'); shake = 5;
      parts.burst(x, y, { n: 12, color: [world.acc, '#fff'], speed: 220 });
      if (boss.hp <= 0) {
        host.sfx('explosion'); shake = 22;
        for (let i = 0; i < 6; i++) parts.burst(boss.x + RG.rand(-80, 80), boss.y + RG.rand(-30, 30), { n: 30, color: ['#fff', world.acc, '#ffcf3a'], speed: 380, life: 1.1 });
        score += 2000; coinsRun += 50;
        floats.push({ x: boss.x, y: boss.y, txt: 'BOSS YENİLDİ! +50 $', col: '#ffcf3a', t: 0 });
        boss = null;
        bricks = bricks.filter((b) => b.type === 'M' ? false : true);
        for (const b of bricks.slice()) killBrick(b);
      }
    }
    function updateBoss(dt) {
      boss.t += dt;
      if (boss.flash > 0) boss.flash -= dt;
      const enr = boss.hp < boss.max / 2 ? 1.4 : 1;
      boss.x += boss.vx * enr * dt;
      if (boss.x < LW + boss.w / 2 + 10) boss.vx = Math.abs(boss.vx);
      if (boss.x > RW - boss.w / 2 - 10) boss.vx = -Math.abs(boss.vx);
      boss.y = 120 + Math.sin(boss.t * 1.3) * 14;
      boss.shoot -= dt * enr;
      if (boss.shoot <= 0) {
        boss.shoot = boss.kind >= 3 ? 1.6 : 2.2;
        const k = boss.kind;
        host.sfx('laser');
        if (k === 0 || k === 4) shots.push({ x: boss.x, y: boss.y + 40, vx: (px - boss.x) * 0.5, vy: 220, r: 9 });
        if (k === 1 || k === 4) for (const a of [-0.4, 0, 0.4]) shots.push({ x: boss.x, y: boss.y + 40, vx: Math.sin(a) * 230, vy: Math.cos(a) * 230, r: 7 });
        if (k === 2) for (let i = 0; i < 4; i++) shots.push({ x: RG.rand(60, 900), y: 60, vx: 0, vy: 180 + i * 30, r: 10 });
        if (k === 3) shots.push({ x: boss.x - 60, y: boss.y + 30, vx: -40, vy: 200, r: 8 }, { x: boss.x + 60, y: boss.y + 30, vx: 40, vy: 200, r: 8 });
      }
      boss.regen -= dt;
      if (boss.regen <= 0) {
        boss.regen = 7;
        // kalkan tuğlalarını yenile
        const c = RG.randInt(0, 12), r = RG.randInt(0, 1);
        if (!bricks.some((b) => b.c === c && b.r === r)) { bricks.push({ x: X0 + c * GX, y: 230 + r * GY, w: BW, h: BH, hp: 1, max: 1, type: '1', col: world.row[r], flash: 0.3, c, r }); }
      }
    }

    function loseBall() {
      lives--;
      host.sfx('die'); shake = 12;
      eff = {}; pw = baseW();
      if (lives <= 0) { gameOver(); return; }
      state = 'lost'; stateT = 0;
    }
    function gameOver() {
      state = 'over'; stateT = 0; host.sfx('lose');
      saveRun(false);
    }
    function saveRun(won) {
      const s = S();
      const upd = { coins: (s.coins || 0) + coinsRun };
      coinsRun = 0;
      if (endless) { upd.bestRound = Math.max(s.bestRound || 0, lv); upd.bestEndless = Math.max(s.bestEndless || 0, score); }
      else { upd.best = Math.max(s.best || 0, score); upd.unlocked = Math.max(s.unlocked || 1, won ? 31 : lv); }
      best = Object.assign({}, s, upd);
      host.save(upd);
    }
    function levelClear() {
      state = 'clear'; stateT = 0; host.sfx('win');
      const bonus = 500 + lives * 100;
      score += bonus; coinsRun += 10;
      floats.push({ x: 480, y: 320, txt: '+' + bonus + '  •  +10 $', col: '#ffe94a', t: 0 });
      const s = S();
      host.save({ unlocked: Math.max(s.unlocked || 1, endless ? 1 : lv + 1), coins: (s.coins || 0) + coinsRun });
      coinsRun = 0;
    }

    /* ---------------- Güncelleme ---------------- */
    function update(dt) {
      time += dt;
      parts.update(dt);
      if (shake > 0) shake = Math.max(0, shake - 40 * dt);
      for (let i = floats.length - 1; i >= 0; i--) { const f = floats[i]; f.t += dt; f.y -= 30 * dt; if (f.t > 1.4) floats.splice(i, 1); }
      const fire = host.hit('Space') || host.hit('Enter') || host.hit('ArrowUp') || host.hit('KeyW') || clickQ;
      clickQ = false;
      if (scene === 'shop') return updateShop(fire);
      stateT += dt;
      for (const b of bricks) if (b.flash > 0) b.flash -= dt;
      movePaddle(dt);
      if (state === 'clear') {
        if (stateT > 1.2 && fire) {
          if (!endless && lv >= 30) { state = 'victory'; stateT = 0; saveRun(true); host.sfx('win'); return; }
          lv++; setupLevel();
        }
        return;
      }
      if (state === 'over' || state === 'victory') { if (stateT > 1.2 && fire) { host.setMode(endless ? 'sonsuz' : 'devam-' + checkpoint()); } return; }
      if (state === 'lost') { if (stateT > 1) { resetBall(); state = 'ready'; stateT = 0; } return; }
      if (state === 'ready') {
        for (const b of balls) updateBall(b, dt);
        if (fire || stateT > 4) { state = 'play'; for (const b of balls) if (b.stuck != null) launch(b); }
        return;
      }
      // oynanış
      levelT += dt;
      for (const k in eff) { eff[k] -= dt; if (eff[k] <= 0) { delete eff[k]; if (k === 'fire') for (const b of balls) b.fire = false; if (k === 'sticky') for (const b of balls) if (b.stuck != null) launch(b); } }
      const tw = eff.wide ? baseW() * 1.6 : eff.small ? baseW() * 0.6 : baseW();
      pw += (tw - pw) * Math.min(1, dt * 8);
      if (stun > 0) stun -= dt;
      if (fire) {
        let launched = false;
        for (const b of balls) if (b.stuck != null) { launch(b); launched = true; }
        if (!launched && eff.laser && laserCD <= 0) { lasers.push({ x: px - pw / 2 + 8, y: PY - 8 }, { x: px + pw / 2 - 8, y: PY - 8 }); laserCD = 0.22; host.sfx('shoot'); }
      }
      if (eff.laser && (host.down('Space') || host.down('ArrowUp')) && laserCD <= 0) { lasers.push({ x: px - pw / 2 + 8, y: PY - 8 }, { x: px + pw / 2 - 8, y: PY - 8 }); laserCD = 0.22; host.sfx('shoot'); }
      if (laserCD > 0) laserCD -= dt;
      // zamanla hızlanma
      for (const b of balls) if (b.stuck == null && speedOf(b) < 600) setSpeed(b, speedOf(b) + 2.2 * dt);
      for (const b of balls) updateBall(b, dt);
      for (let i = balls.length - 1; i >= 0; i--) if (balls[i].y > H + 20) balls.splice(i, 1);
      if (!balls.length) { loseBall(); return; }
      // takılma koruması: 20 raket vuruşu tuğlasız -> hafif açı değişimi
      if (hitsSinceBrick > 14) { hitsSinceBrick = 0; for (const b of balls) { const s = speedOf(b), a = Math.atan2(b.vy, b.vx) + RG.rand(-0.3, 0.3); b.vx = Math.cos(a) * s; b.vy = Math.sin(a) * s; } }
      // lazerler
      for (let i = lasers.length - 1; i >= 0; i--) {
        const L = lasers[i]; L.y -= 760 * dt;
        let hit = L.y < TOPW;
        if (!hit && boss && L.x > boss.x - boss.w / 2 && L.x < boss.x + boss.w / 2 && L.y < boss.y + boss.h / 2 && L.y > boss.y - boss.h / 2) { hitBoss(0.5, L.x, L.y); hit = true; }
        if (!hit) for (const b of bricks) if (L.x > b.x && L.x < b.x + b.w && L.y > b.y && L.y < b.y + b.h) { damageBrick(b, 1, false); hit = true; break; }
        if (hit) lasers.splice(i, 1);
      }
      // kapsüller
      const mag = up('magnet') > 0;
      for (let i = caps.length - 1; i >= 0; i--) {
        const c = caps[i];
        c.y += c.vy * dt;
        if (mag && CAPS[c.type].good && c.y > 300) c.x += (px - c.x) * Math.min(1, dt * 2);
        if (c.y > PY - 8 && c.y < PY + PH + 8 && Math.abs(c.x - px) < pw / 2 + 14) { caps.splice(i, 1); takeCap(c); continue; }
        if (c.y > H + 20) caps.splice(i, 1);
      }
      // boss
      if (boss) updateBoss(dt);
      for (let i = shots.length - 1; i >= 0; i--) {
        const s = shots[i]; s.x += s.vx * dt; s.y += s.vy * dt;
        if (s.y > PY - s.r && s.y < PY + PH + s.r && Math.abs(s.x - px) < pw / 2 + s.r) { shots.splice(i, 1); stun = 1.2; host.sfx('zap'); shake = 8; parts.burst(s.x, PY, { n: 16, color: ['#ff3b3b', '#fff'] }); continue; }
        if (s.y > H + 20) shots.splice(i, 1);
      }
      if (!boss && !bricks.some((b) => b.type !== 'M')) levelClear();
    }
    function movePaddle(dt) {
      if (stun > 0) return;
      const L = host.down('ArrowLeft') || host.down('KeyA'), R = host.down('ArrowRight') || host.down('KeyD');
      if (L || R) { px += (R ? 1 : -1) * 720 * dt; ptrX = null; }
      else if (ptrX != null) px += (ptrX - px) * Math.min(1, dt * 22);
      px = RG.clamp(px, LW + pw / 2, RW - pw / 2);
    }
    function checkpoint() { return Math.floor((lv - 1) / 6) * 6 + 1; }
    function updateShop(fire) {
      if (host.hit('ArrowDown') || host.hit('KeyS')) { shopSel = (shopSel + 1) % UPG.length; host.sfx('tick'); }
      if (host.hit('ArrowUp') || host.hit('KeyW')) { shopSel = (shopSel + UPG.length - 1) % UPG.length; host.sfx('tick'); }
      if (fire && !host.hit('ArrowUp') && !host.hit('KeyW')) {
        const s = S(), u = UPG[shopSel], l = (s.up || {})[u.id] || 0;
        if (l >= u.cost.length) { host.sfx('hit'); return; }
        const cost = u.cost[l];
        if ((s.coins || 0) < cost) { host.sfx('hit'); shake = 5; return; }
        const ups = Object.assign({}, s.up || {}); ups[u.id] = l + 1;
        host.save({ up: ups, coins: s.coins - cost });
        host.sfx('powerup'); parts.burst(480, 120 + shopSel * 62, { n: 30, color: ['#ffcf3a', '#fff'], speed: 260 });
      }
    }

    /* ---------------- Çizim ---------------- */
    function draw(ctx) {
      ctx.save();
      if (shake > 0) ctx.translate(RG.rand(-shake, shake) * 0.5, RG.rand(-shake, shake) * 0.5);
      if (scene === 'shop') drawShop(ctx); else drawPlay(ctx);
      parts.draw(ctx);
      for (const f of floats) { ctx.globalAlpha = RG.clamp(1.4 - f.t, 0, 1); RG.text(ctx, f.txt, f.x, f.y, { size: 15, color: f.col }); ctx.globalAlpha = 1; }
      ctx.restore();
    }
    function drawBg(ctx, noFrame) {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, world.a); g.addColorStop(1, world.b);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(255,255,255,.035)'; ctx.lineWidth = 1;
      for (let i = 0; i < 20; i++) { const y = 300 + i * i * 1.2 + (time * 20) % 10; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
      for (let i = -10; i <= 10; i++) { ctx.beginPath(); ctx.moveTo(480 + i * 30, 300); ctx.lineTo(480 + i * 140, H); ctx.stroke(); }
      if (noFrame) return;
      ctx.fillStyle = world.acc; ctx.globalAlpha = 0.6;
      ctx.fillRect(0, TOPW - 4, W, 3); ctx.fillRect(LW - 4, TOPW, 3, H); ctx.fillRect(RW + 1, TOPW, 3, H);
      ctx.globalAlpha = 1;
    }
    function drawPlay(ctx) {
      drawBg(ctx);
      for (const b of bricks) drawBrick(ctx, b, time);
      if (boss) drawBoss(ctx);
      for (const s of shots) { ctx.save(); ctx.shadowColor = '#ff3b3b'; ctx.shadowBlur = 12; ctx.fillStyle = '#ff6a6a'; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 7); ctx.fill(); ctx.restore(); }
      for (const L of lasers) { ctx.fillStyle = '#ff3b3b'; ctx.shadowColor = '#ff3b3b'; ctx.fillRect(L.x - 2, L.y - 14, 4, 16); }
      for (const c of caps) {
        const C = CAPS[c.type];
        ctx.save(); ctx.shadowColor = C.col; ctx.shadowBlur = 12;
        ctx.fillStyle = C.col; ctx.beginPath(); ctx.ellipse(c.x, c.y, 18, 9, 0, 0, 7); ctx.fill();
        ctx.restore();
        ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fillRect(c.x - 12, c.y - 6, 24, 3);
        RG.text(ctx, C.l, c.x, c.y + 1, { size: 12, color: '#05030f', shadow: false });
      }
      if (shieldBar) { ctx.save(); ctx.shadowColor = '#b26bff'; ctx.shadowBlur = 14; ctx.fillStyle = 'rgba(178,107,255,' + (0.6 + Math.sin(time * 8) * 0.2) + ')'; ctx.fillRect(LW, PY + 26, RW - LW, 4); ctx.restore(); }
      drawPaddle(ctx, px, pw, time, { laser: !!eff.laser, sticky: !!eff.sticky, stun });
      for (const b of balls) drawBall(ctx, b, time);
      // HUD
      ctx.fillStyle = 'rgba(5,3,15,.85)'; ctx.fillRect(0, 0, W, TOPW - 6);
      RG.text(ctx, (endless ? 'SONSUZ • TUR ' + lv : 'BÖLÜM ' + lv + '/30') + '  ' + world.name, 14, 20, { size: 14, color: world.acc, align: 'left' });
      RG.text(ctx, 'PUAN ' + score, 480, 20, { size: 16, color: '#fff' });
      RG.text(ctx, '♥'.repeat(Math.min(lives, 8)), W - 14, 20, { size: 16, color: '#ff5a7a', align: 'right' });
      RG.text(ctx, '$ ' + ((S().coins || 0) + coinsRun), W - 150, 20, { size: 13, color: '#ffcf3a', align: 'right' });
      let ex = 640;
      for (const k in eff) { RG.text(ctx, CAPS[k].l + ' ' + Math.ceil(eff[k]), ex, 20, { size: 12, color: CAPS[k].col }); ex -= 50; }
      const banner = (a, b, col) => {
        ctx.fillStyle = 'rgba(0,0,0,.68)'; ctx.fillRect(0, 300, W, 120);
        RG.text(ctx, a, 480, 340, { size: 36, color: col, glow: col });
        b.forEach((l, i) => RG.text(ctx, l, 480, 380 + i * 22, { size: 14, color: '#fff' }));
      };
      if (state === 'ready' && stateT < 4) {
        const sub = isBoss() ? 'BOSS: ' + (boss ? boss.name : '') : world.name;
        banner(endless ? 'TUR ' + lv : 'BÖLÜM ' + lv, [sub, 'Space / tık: fırlat'], world.acc);
      }
      if (state === 'lost') banner('TOP KAÇTI!', ['Kalan can: ' + lives], '#ff3b3b');
      if (state === 'clear') banner(isBoss() ? 'BOSS DEVRİLDİ!' : 'BÖLÜM TEMİZ!', [stateT > 1.2 ? 'Space / tık: devam' : ''], '#39ff88');
      if (state === 'over') {
        ctx.fillStyle = 'rgba(0,0,0,.75)'; ctx.fillRect(0, 0, W, H);
        RG.text(ctx, 'OYUN BİTTİ', 480, 200, { size: 44, color: '#ff3b3b', glow: '#ff3b3b' });
        RG.text(ctx, 'Puan ' + score + '   •   ' + (endless ? 'Tur ' + lv + ' (rekor ' + (best.bestRound || 0) + ')' : 'Bölüm ' + lv + '   •   Rekor ' + (best.best || 0)), 480, 260, { size: 16, color: '#fff' });
        if (!endless) RG.text(ctx, 'Kayıt noktası: Bölüm ' + checkpoint(), 480, 292, { size: 14, color: '#39ff88' });
        RG.text(ctx, 'Jetonların Atölye\'de seni bekliyor: $ ' + (S().coins || 0), 480, 322, { size: 14, color: '#ffcf3a' });
        if (stateT > 1.2) RG.text(ctx, 'Space / tık: tekrar', 480, 372, { size: 15, color: '#00f0ff' });
      }
      if (state === 'victory') {
        ctx.fillStyle = 'rgba(0,0,0,.75)'; ctx.fillRect(0, 0, W, H);
        RG.text(ctx, 'TÜM DÜNYALAR KURTARILDI!', 480, 200, { size: 36, color: '#ffe94a', glow: '#ffe94a' });
        RG.text(ctx, 'Puan ' + score + '  •  Sonsuz modda kendini dene!', 480, 260, { size: 16, color: '#fff' });
      }
    }
    function drawBoss(ctx) {
      const b = boss, x = b.x, y = b.y;
      ctx.save();
      ctx.translate(x, y);
      const col = b.flash > 0 ? '#fff' : world.acc;
      ctx.shadowColor = world.acc; ctx.shadowBlur = 24;
      ctx.fillStyle = '#140a28';
      ctx.beginPath(); ctx.ellipse(0, 0, b.w / 2, b.h / 2, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.stroke();
      ctx.shadowBlur = 0;
      if (b.kind === 0 || b.kind === 4) {
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(0, 0, 44, 30, 0, 0, 7); ctx.fill();
        const ex = RG.clamp((px - x) * 0.05, -20, 20);
        ctx.fillStyle = b.kind === 4 ? '#b26bff' : '#ff2bd6'; ctx.beginPath(); ctx.arc(ex, 6, 18, 0, 7); ctx.fill();
        ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(ex, 6, 8, 0, 7); ctx.fill();
      } else if (b.kind === 1) {
        for (let i = 0; i < 6; i++) { ctx.save(); ctx.rotate(i * Math.PI / 3 + b.t); ctx.fillStyle = '#9af8ff'; ctx.fillRect(-4, -36, 8, 30); ctx.restore(); }
        ctx.fillStyle = '#00f0ff'; ctx.beginPath(); ctx.arc(0, 0, 14, 0, 7); ctx.fill();
      } else if (b.kind === 2) {
        const p = 1 + Math.sin(b.t * 6) * 0.1;
        ctx.fillStyle = '#ff3b1f'; ctx.beginPath(); ctx.arc(-14 * p, -4, 20 * p, 0, 7); ctx.arc(14 * p, -4, 20 * p, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.moveTo(-32 * p, 4); ctx.lineTo(0, 34 * p); ctx.lineTo(32 * p, 4); ctx.fill();
      } else {
        for (let i = 0; i < 5; i++) { ctx.fillStyle = i % 2 ? '#39ff88' : '#a8ff3a'; ctx.beginPath(); ctx.ellipse(Math.cos(i * 1.26 + b.t) * 30, Math.sin(i * 1.26 + b.t) * 16, 16, 9, i * 1.26 + b.t, 0, 7); ctx.fill(); }
        ctx.fillStyle = '#ffe94a'; ctx.beginPath(); ctx.arc(0, 0, 10, 0, 7); ctx.fill();
      }
      ctx.restore();
      // can çubuğu
      ctx.fillStyle = '#1a1530'; ctx.fillRect(280, 52, 400, 10);
      ctx.fillStyle = b.hp < b.max / 2 ? '#ff3b3b' : world.acc; ctx.fillRect(280, 52, 400 * Math.max(0, b.hp) / b.max, 10);
      RG.text(ctx, b.name, 480, 72, { size: 12, color: '#fff' });
    }
    function drawShop(ctx) {
      const s = S();
      world = WORLDS[0];
      drawBg(ctx, true);
      RG.text(ctx, 'ATÖLYE', 480, 40, { size: 32, color: '#ffcf3a', glow: '#ffcf3a' });
      RG.text(ctx, 'Altın jeton: $ ' + (s.coins || 0) + '   (altın tuğla +5, bölüm +10, boss +50)', 480, 74, { size: 13, color: '#cfc8ff' });
      UPG.forEach((u, i) => {
        const y = 100 + i * 62, l = (s.up || {})[u.id] || 0, max = l >= u.cost.length, sel = i === shopSel;
        if (RG.hot) RG.hot(170, y, 620, 54, RG.pickOrPress(() => shopSel === i, () => { shopSel = i; host.sfx('tick'); }));
        ctx.fillStyle = sel ? '#1e1840' : '#0f0c22'; ctx.fillRect(170, y, 620, 54);
        ctx.strokeStyle = sel ? '#ffcf3a' : '#2a2550'; ctx.lineWidth = sel ? 3 : 1.5; ctx.strokeRect(170, y, 620, 54);
        RG.text(ctx, u.name, 190, y + 18, { size: 16, color: '#fff', align: 'left' });
        RG.text(ctx, u.desc, 190, y + 40, { size: 11, color: '#8f87bd', align: 'left', shadow: false });
        for (let k = 0; k < u.cost.length; k++) { ctx.fillStyle = k < l ? '#39ff88' : '#2a2550'; ctx.fillRect(520 + k * 22, y + 20, 16, 14); }
        RG.text(ctx, max ? 'TAMAM' : '$ ' + u.cost[l], 770, y + 27, { size: 15, color: max ? '#39ff88' : (s.coins || 0) >= u.cost[l] ? '#ffcf3a' : '#ff6a6a', align: 'right' });
      });
      RG.text(ctx, '↑ ↓: seç   •   Space / tık: satın al   •   ☰ Mod: oyuna dön', 480, H - 18, { size: 12, color: '#8f87bd' });
    }

    setupLevel();
    return {
      update, draw,
      destroy() { cv.removeEventListener('pointermove', onMove); cv.removeEventListener('pointerdown', onDown); cv.style.cursor = ''; },
    };
  }

  Portal.register('tugla-kirma', {
    controls: [['Fare / ← →', 'Raket'], ['Space / Tık', 'Fırlat, lazer']],
    touch: (mode) => mode === 'atolye' ? {
      tap: false,
      left: [[{ dpad: ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'] }]],
      right: [[{ k: 'Space', l: 'AL', big: true, c: '#ffcf3a' }]],
    } : ({
      tap: 'Space',
      left: [[{ k: 'ArrowLeft', l: '◀' }, { k: 'ArrowRight', l: '▶' }]],
      right: [[{ k: 'Space', l: 'ATEŞ', big: true, c: '#ff3b3b' }]],
    }),
    modes(save) {
      const un = save.unlocked || 1;
      const list = [{ id: 'macera', label: 'Macera', sub: '30 bölüm, 5 boss • Rekor ' + (save.best || 0) }];
      for (let cp = 7; cp <= 25; cp += 6) if (un >= cp) list.push({ id: 'devam-' + cp, label: 'Devam: Bölüm ' + cp, sub: WORLDS[Math.floor((cp - 1) / 6)].name });
      list.push({ id: 'sonsuz', label: 'Sonsuz', sub: 'En iyi tur ' + (save.bestRound || 0) });
      list.push({ id: 'atolye', label: 'Atölye', sub: 'Kalıcı yükseltmeler • $ ' + (save.coins || 0) });
      return list;
    },
    stat(save) { return save.unlocked ? 'Bölüm ' + Math.min(30, save.unlocked) + '/30 • Rekor ' + (save.best || 0) : ''; },
    cover, create,
  });
})();
