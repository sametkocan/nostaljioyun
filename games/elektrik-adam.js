/* ==========================================================
   ELEKTRİK ADAM  (neon çöp adam arena dövüşü)
   ← → hareket • ↑ zıpla • ↓ blok • A yumruk • S tekme • D elektrik
   ========================================================== */
(function () {
  'use strict';
  const GROUND = 470;
  const ENEMY_TYPES = {
    grunt: { color: '#ff4d6d', hp: 40, speed: 120, scale: 1, dmg: 8, range: 50, windup: 0.38, recover: 0.35, cd: 1.3, kbRes: 1, score: 100 },
    fast: { color: '#ffb84d', hp: 32, speed: 205, scale: 0.92, dmg: 9, range: 58, windup: 0.26, recover: 0.3, cd: 0.95, kbRes: 1.2, score: 150 },
    brute: { color: '#b26bff', hp: 120, speed: 80, scale: 1.35, dmg: 18, range: 70, windup: 0.62, recover: 0.5, cd: 1.8, kbRes: 0.4, score: 300 },
    boss: { color: '#ffe94a', hp: 320, speed: 95, scale: 1.65, dmg: 20, range: 82, windup: 0.55, recover: 0.5, cd: 1.5, kbRes: 0.25, score: 1500, ranged: true },
  };

  /* ---------- Çöp adam çizimi ---------- */
  // açı: 0 = aşağı, +π/2 = bakılan yön (ileri), π = yukarı
  function limb(ctx, x, y, a1, l1, a2, l2, face) {
    const x1 = x + Math.sin(a1) * l1 * face, y1 = y + Math.cos(a1) * l1;
    const x2 = x1 + Math.sin(a2) * l2 * face, y2 = y1 + Math.cos(a2) * l2;
    ctx.moveTo(x, y); ctx.lineTo(x1, y1); ctx.lineTo(x2, y2);
    return [x2, y2];
  }
  function poseFor(f, t) {
    const P = { lean: 0.05, la: [0.25, 0.1], lb: [-0.25, -0.1], aa: [0.5, 2.3], ab: [0.3, 2.0], crouch: 0 };
    const st = f.state;
    if (st === 'walk') {
      const s = Math.sin(f.walkT * 11);
      P.la = [s * 0.6, s * 0.6 - 0.3 * Math.abs(s)]; P.lb = [-s * 0.6, -s * 0.6 - 0.3 * Math.abs(s)];
      P.aa = [0.6 - s * 0.2, 2.2]; P.ab = [0.4 + s * 0.2, 2.0]; P.lean = 0.12;
    } else if (st === 'idle') {
      const b = Math.sin(t * 4) * 0.05;
      P.aa = [0.6 + b, 2.3]; P.ab = [0.35 + b, 2.1];
    }
    if (!f.ground) { P.la = [0.9, -0.4]; P.lb = [-0.2, -0.9]; P.crouch = 0; }
    if (st === 'block') { P.aa = [0.9, 2.8]; P.ab = [0.75, 2.75]; P.lean = -0.05; P.crouch = 6; P.la = [0.4, -0.1]; P.lb = [-0.35, -0.1]; }
    if (st === 'punch') {
      const k = f.punchAlt ? 'ab' : 'aa', o = f.punchAlt ? 'aa' : 'ab';
      const ext = Math.min(1, f.stateT / 0.07);
      P[k] = [0.6 + 0.95 * ext, 2.2 - 0.65 * ext]; P[o] = [0.3, 2.4]; P.lean = 0.2;
    }
    if (st === 'kick') {
      const ext = Math.min(1, f.stateT / 0.1);
      if (f.ground) { P.la = [0.2 + 1.35 * ext, 0.2 + 1.4 * ext]; P.lb = [-0.25, -0.1]; P.lean = -0.25; }
      else { P.la = [0.9 + 0.3 * ext, 0.9 + 0.5 * ext]; P.lb = [-0.4, -1.2]; P.lean = -0.15; }
      P.aa = [-0.5, 1.0]; P.ab = [1.2, 2.5];
    }
    if (st === 'special') { P.aa = [2.5, 2.9]; P.ab = [2.2, 2.9]; P.la = [0.5, 0.3]; P.lb = [-0.5, -0.3]; P.lean = -0.1; }
    if (st === 'windup') { P.aa = [-0.9, -0.2]; P.ab = [0.4, 2.0]; P.lean = -0.15; P.crouch = 4; }
    if (st === 'strike') { P.aa = [1.55, 1.6]; P.ab = [0.2, 2.2]; P.lean = 0.3; }
    if (st === 'hurt') { P.aa = [-0.8, -0.4]; P.ab = [-0.5, -0.2]; P.lean = -0.4; }
    return P;
  }
  function drawStick(ctx, f, t, color, alpha) {
    const s = f.scale || 1, face = f.face;
    const P = poseFor(f, t);
    ctx.save();
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    ctx.translate(f.x, f.y);
    if (f.dead) ctx.rotate(f.spin * face);
    ctx.scale(s, s);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = color; ctx.shadowColor = color; ctx.shadowBlur = 14;
    ctx.lineWidth = 4;
    const hipY = -31 + P.crouch;
    const nx = Math.sin(P.lean) * 24 * face, ny = hipY - Math.cos(P.lean) * 24;
    ctx.beginPath();
    limb(ctx, 0, hipY, P.la[0], 16, P.la[1], 16, face);
    limb(ctx, 0, hipY, P.lb[0], 16, P.lb[1], 16, face);
    ctx.moveTo(0, hipY); ctx.lineTo(nx, ny);
    const sx = nx * 0.92, sy = ny + 4;
    limb(ctx, sx, sy, P.aa[0], 13, P.aa[1], 13, face);
    limb(ctx, sx, sy, P.ab[0], 13, P.ab[1], 13, face);
    ctx.stroke();
    // kafa
    const hx = nx + Math.sin(P.lean) * 10 * face, hy = ny - 10;
    ctx.beginPath(); ctx.arc(hx, hy, 9, 0, 7);
    ctx.fillStyle = '#05030f'; ctx.fill(); ctx.stroke();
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

  function drawArena(ctx, t) {
    const g = ctx.createLinearGradient(0, 0, 0, 540);
    g.addColorStop(0, '#05021a'); g.addColorStop(0.75, '#1a0638'); g.addColorStop(1, '#05021a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 960, 540);
    // şehir silüeti
    ctx.fillStyle = '#0d0624';
    for (let i = 0; i < 24; i++) {
      const w = 30 + ((i * 37) % 40), h = 60 + ((i * 53) % 150), x = i * 42 - 10;
      ctx.fillRect(x, GROUND - 40 - h, w, h + 40);
      ctx.fillStyle = 'rgba(0,240,255,.12)';
      for (let wy = GROUND - 30 - h; wy < GROUND - 50; wy += 14) if ((i + wy) % 3) ctx.fillRect(x + 6, wy, 4, 5);
      ctx.fillStyle = '#0d0624';
    }
    // neon zemin ızgarası
    ctx.fillStyle = '#0a0418'; ctx.fillRect(0, GROUND, 960, 70);
    ctx.strokeStyle = 'rgba(255,43,214,.5)'; ctx.lineWidth = 1;
    for (let i = -12; i <= 12; i++) { ctx.beginPath(); ctx.moveTo(480 + i * 40, GROUND); ctx.lineTo(480 + i * 140, 540); ctx.stroke(); }
    for (let k = 0; k < 5; k++) { const y = GROUND + Math.pow(k / 5, 1.6) * 70 + ((t * 20) % 14) * (k / 5); ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(960, y); ctx.stroke(); }
    ctx.strokeStyle = '#ff2bd6'; ctx.lineWidth = 3; ctx.shadowColor = '#ff2bd6'; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.moveTo(0, GROUND); ctx.lineTo(960, GROUND); ctx.stroke(); ctx.shadowBlur = 0;
  }

  function cover(ctx, w, h, t) {
    ctx.save(); ctx.scale(w / 320, h / 200);
    ctx.save(); ctx.scale(1 / 3, 200 / 540); drawArena(ctx, t); ctx.restore();
    ctx.save(); ctx.translate(0, -112); ctx.scale(1.5, 1.5);
    const hero = { x: 70, y: GROUND / 1.5 * 0.62 + 40, face: 1, state: 'special', stateT: 0.2, ground: true, scale: 1 };
    hero.y = 186;
    drawStick(ctx, hero, t, '#00f0ff');
    const foe = { x: 150, y: 186, face: -1, state: 'hurt', stateT: 0, ground: true, scale: 1 };
    drawStick(ctx, foe, t, '#ff4d6d');
    bolt(ctx, 80, 140, 145, 150, '#00f0ff', 2);
    ctx.restore();
    RG.text(ctx, 'ELEKTRİK ADAM', 160, 26, { size: 22, color: '#00f0ff', glow: '#00f0ff' });
    ctx.restore();
  }

  /* ---------- Oyun ---------- */
  function create(host) {
    const parts = new RG.Particles();
    const sv = host.load();
    const P = {
      x: 480, y: GROUND, vx: 0, vy: 0, face: 1, hp: 100, maxHp: 100, energy: 30, ground: true,
      state: 'idle', stateT: 0, walkT: 0, punchAlt: false, inv: 0, hits: null, buffered: null,
    };
    let enemies = [], projectiles = [], bolts = [], popups = [];
    let wave = 0, toSpawn = [], spawnT = 0, waveBreak = 2, waveBanner = 0;
    let combo = 0, comboT = 0, bestCombo = 0, score = 0;
    let slow = 0, slowScale = 1, hitstop = 0, shake = 0, flash = 0, flashColor = '#fff';
    let over = false, overT = 0, saved = false;

    function startWave() {
      wave++;
      const n = Math.min(2 + wave, 12);
      toSpawn = [];
      for (let i = 0; i < n; i++) {
        let tp = 'grunt';
        const r = Math.random();
        if (wave >= 2 && r < 0.35) tp = 'fast';
        if (wave >= 3 && r > 0.8) tp = 'brute';
        toSpawn.push(tp);
      }
      if (wave % 5 === 0) { toSpawn.splice(0, 2); toSpawn.push('boss'); }
      waveBanner = 2; spawnT = 0.8;
      host.sfx('powerup');
    }
    function spawn(tp) {
      const T = ENEMY_TYPES[tp];
      const left = Math.random() < 0.5;
      enemies.push({
        tp, T, x: left ? -40 : 1000, y: GROUND, vx: 0, vy: 0, face: left ? 1 : -1, hp: T.hp * (1 + wave * 0.04), maxHp: T.hp * (1 + wave * 0.04),
        scale: T.scale, state: 'walk', stateT: 0, walkT: Math.random() * 5, ground: true, stun: 0, cd: RG.rand(0.5, 1.2),
        entered: false, dead: false, deadT: 0, spin: 0, offset: RG.rand(-30, 30), shootT: RG.rand(2, 4),
      });
    }

    function setState(f, st) { f.state = st; f.stateT = 0; }

    function addCombo(dmg, x, y) {
      combo++; comboT = 1.6;
      bestCombo = Math.max(bestCombo, combo);
      const pts = Math.round(dmg * 10 * (1 + combo * 0.1));
      score += pts;
      P.energy = Math.min(100, P.energy + 5);
      popups.push({ x, y, txt: '+' + pts, life: 0.8, color: '#ffe94a' });
    }

    function damageEnemy(e, dmg, kbx, kby, stun, kind) {
      if (e.dead) return;
      e.hp -= dmg;
      e.vx = kbx * e.T.kbRes; e.vy = kby * e.T.kbRes; e.ground = kby >= 0 && e.ground;
      e.stun = stun * (e.tp === 'boss' ? 0.5 : 1);
      setState(e, 'hurt');
      e.face = kbx > 0 ? -1 : 1;
      addCombo(dmg, e.x, e.y - 70 * e.scale);
      const col = kind === 'elec' ? ['#00f0ff', '#fff', '#9ff'] : ['#fff', e.T.color, '#ffe94a'];
      parts.burst(e.x, e.y - 40 * e.scale, { n: kind === 'heavy' ? 30 : 12, color: col, speed: kind === 'heavy' ? 380 : 220, life: 0.45, size: 4 });
      if (e.hp <= 0) {
        e.dead = true; e.deadT = 0; e.vx = kbx * 1.5 + Math.sign(kbx || 1) * 200; e.vy = -420; e.ground = false;
        score += e.T.score;
        popups.push({ x: e.x, y: e.y - 100, txt: 'KO! +' + e.T.score, life: 1.1, color: e.T.color });
        host.sfx('explosion');
        shake = Math.max(shake, 8);
        if (e.tp === 'boss') { slowMo(1.2, 0.25); flash = 0.5; flashColor = '#ffe94a'; }
      }
    }
    function slowMo(dur, scale) { slow = Math.max(slow, dur); slowScale = scale; }

    function playerAttackHits(range, front, back, dmg, kbx, kby, stun, kind) {
      const hitList = [];
      for (const e of enemies) {
        if (e.dead || P.hits.has(e)) continue;
        const dx = (e.x - P.x) * P.face;
        if (dx > -back && dx < front + 14 * e.scale && Math.abs((e.y - 40 * e.scale) - (P.y - 40)) < 60 * e.scale) {
          P.hits.add(e); hitList.push(e);
        }
      }
      return hitList;
    }

    function updatePlayer(dt) {
      P.stateT += dt;
      P.inv -= dt;
      const left = host.down('ArrowLeft'), right = host.down('ArrowRight');
      const busy = P.state === 'punch' || P.state === 'kick' || P.state === 'special' || P.state === 'hurt';
      if (host.hit('KeyA')) P.buffered = 'punch';
      if (host.hit('KeyS')) P.buffered = 'kick';
      if (host.hit('KeyD')) P.buffered = 'special';

      const canAct = !busy || (P.state === 'punch' && P.stateT > 0.14) || (P.state === 'kick' && P.stateT > 0.28);
      if (P.buffered && canAct && P.state !== 'hurt') {
        const b = P.buffered; P.buffered = null;
        if (b === 'punch') { P.punchAlt = P.state === 'punch' ? !P.punchAlt : false; setState(P, 'punch'); P.hits = new Set(); host.sfx('whoosh'); }
        else if (b === 'kick') { setState(P, 'kick'); P.hits = new Set(); host.sfx('whoosh'); if (!P.ground) P.vy = Math.max(P.vy, 120); }
        else if (b === 'special') {
          if (P.energy >= 30) {
            const superMode = P.energy >= 100;
            P.energy -= superMode ? 100 : 30;
            setState(P, 'special'); P.hits = new Set(); P.superMode = superMode; P.fired = false;
            host.sfx('zap');
          } else popups.push({ x: P.x, y: P.y - 100, txt: 'ENERJİ YETERSİZ', life: 0.7, color: '#888' });
        }
      }

      // hareket
      let mv = 0;
      if (P.state === 'idle' || P.state === 'walk' || !P.ground) mv = (right ? 1 : 0) - (left ? 1 : 0);
      if (P.state === 'block' || P.state === 'special' || (P.ground && (P.state === 'punch' || P.state === 'kick'))) mv = 0;
      if (mv) P.face = mv;
      if (P.state !== 'hurt') P.vx = RG.lerp(P.vx, mv * 270, P.ground ? 0.35 : 0.12);
      if (host.hit('ArrowUp') && P.ground && (P.state === 'idle' || P.state === 'walk' || P.state === 'block')) { P.vy = -640; P.ground = false; setState(P, 'idle'); host.sfx('jump'); }
      if (P.ground && (P.state === 'idle' || P.state === 'walk' || P.state === 'block')) {
        if (host.down('ArrowDown')) { if (P.state !== 'block') setState(P, 'block'); }
        else if (mv) { if (P.state !== 'walk') setState(P, 'walk'); }
        else if (P.state !== 'idle') setState(P, 'idle');
      }
      if (P.state === 'walk') P.walkT += dt;

      // saldırılar
      if (P.state === 'punch') {
        if (P.stateT > 0.05 && P.stateT < 0.13) {
          for (const e of playerAttackHits(52, 52, 5)) {
            damageEnemy(e, 7, P.face * 140, 0, 0.32, 'punch'); host.sfx('hit'); hitstop = 0.04;
          }
        }
        if (P.stateT > 0.24) setState(P, 'idle');
      }
      if (P.state === 'kick') {
        if (P.stateT > 0.09 && P.stateT < 0.2) {
          for (const e of playerAttackHits(66, 66, 5)) {
            const heavy = combo >= 6;
            if (heavy) {
              damageEnemy(e, 24, P.face * 520, -380, 0.8, 'heavy');
              host.sfx('heavy'); hitstop = 0.12; slowMo(0.45, 0.3); shake = 14; flash = 0.25; flashColor = '#fff';
              popups.push({ x: e.x, y: e.y - 130, txt: 'AĞIR DARBE!', life: 1, color: '#ff2bd6' });
            } else { damageEnemy(e, 12, P.face * 330, -240, 0.5, 'kick'); host.sfx('kick'); hitstop = 0.06; shake = Math.max(shake, 4); }
          }
        }
        if (P.stateT > 0.36) setState(P, 'idle');
      }
      if (P.state === 'special') {
        if (P.stateT > 0.15 && P.hits.size === 0 && !P.fired) {
          P.fired = true;
          if (P.superMode) {
            for (const e of enemies) if (!e.dead) {
              bolts.push({ x1: e.x + RG.rand(-40, 40), y1: -10, x2: e.x, y2: e.y - 40 * e.scale, life: 0.5, w: 5 });
              damageEnemy(e, 45, (e.x > P.x ? 1 : -1) * 380, -420, 1.2, 'elec');
              P.hits.add(e);
            }
            slowMo(1.1, 0.25); flash = 0.6; flashColor = '#00f0ff'; shake = 16;
            popups.push({ x: P.x, y: P.y - 140, txt: 'SÜPER ŞİMŞEK!', life: 1.4, color: '#00f0ff' });
          } else {
            for (const e of playerAttackHits(180, 180, 70)) {
              bolts.push({ x1: P.x + P.face * 10, y1: P.y - 50, x2: e.x, y2: e.y - 40 * e.scale, life: 0.4, w: 3 });
              damageEnemy(e, 22, P.face * 300, -260, 0.9, 'elec');
            }
            for (let i = 0; i < 3; i++) bolts.push({ x1: P.x, y1: P.y - 50, x2: P.x + P.face * RG.rand(80, 180), y2: P.y - RG.rand(10, 90), life: 0.25, w: 2 });
            slowMo(0.5, 0.35); flash = 0.2; flashColor = '#00f0ff'; shake = 9;
          }
          host.sfx('zap');
          parts.burst(P.x, P.y - 45, { n: 40, color: ['#00f0ff', '#fff'], speed: 320, life: 0.5, size: 3 });
        }
        if (P.stateT > 0.5) { setState(P, 'idle'); P.fired = false; }
      }
      if (P.state === 'hurt' && P.stateT > 0.3) setState(P, 'idle');

      // fizik
      P.vy += 1700 * dt;
      P.x += P.vx * dt; P.y += P.vy * dt;
      if (P.y >= GROUND) { if (!P.ground && P.vy > 300) parts.burst(P.x, GROUND, { n: 6, color: '#ff2bd6', speed: 80, life: 0.3, angle: -Math.PI / 2, spread: 1.2 }); P.y = GROUND; P.vy = 0; P.ground = true; }
      else P.ground = false;
      P.x = RG.clamp(P.x, 30, 930);
      P.energy = Math.min(100, P.energy + 2 * dt);
    }

    function hurtPlayer(dmg, fromX) {
      if (P.inv > 0 || over) return;
      const blocking = P.state === 'block' && Math.sign(fromX - P.x) === P.face;
      if (blocking) {
        P.hp -= dmg * 0.15; P.vx = -P.face * 160;
        parts.burst(P.x + P.face * 15, P.y - 50, { n: 10, color: ['#00f0ff', '#fff'], speed: 160, life: 0.3 });
        host.sfx('bounce');
        P.energy = Math.min(100, P.energy + 3);
      } else {
        P.hp -= dmg; P.inv = 0.5;
        P.vx = (P.x > fromX ? 1 : -1) * 260; P.vy = -200; P.ground = false;
        setState(P, 'hurt'); P.face = fromX > P.x ? 1 : -1;
        combo = 0;
        host.sfx('hit'); shake = 8; flash = 0.15; flashColor = '#ff0033';
        parts.burst(P.x, P.y - 45, { n: 14, color: ['#ff0033', '#fff'], speed: 200, life: 0.4 });
      }
      if (P.hp <= 0) {
        P.hp = 0; over = true; overT = 0; slowMo(1.5, 0.3); host.sfx('lose');
        parts.burst(P.x, P.y - 40, { n: 60, color: ['#00f0ff', '#fff'], speed: 350, life: 1.2, size: 5 });
      }
    }

    function updateEnemy(e, dt, i) {
      e.stateT += dt;
      if (e.dead) {
        e.deadT += dt; e.spin += dt * 8;
        e.vy += 1500 * dt; e.x += e.vx * dt; e.y += e.vy * dt;
        if (e.y > GROUND) { e.y = GROUND; e.vy *= -0.3; e.vx *= 0.6; }
        if (e.deadT > 0.9 && !e.burst) { e.burst = true; parts.burst(e.x, e.y - 30, { n: 30, color: [e.T.color, '#fff'], speed: 200, life: 0.7, size: 4 }); }
        return;
      }
      if (!e.entered && e.x > 40 && e.x < 920) e.entered = true;
      const dx = P.x - e.x, adx = Math.abs(dx);
      e.cd -= dt;
      if (e.state === 'hurt') {
        e.stun -= dt;
        if (e.stun <= 0 && e.ground) setState(e, 'walk');
      } else if (e.state === 'windup') {
        e.vx *= 0.8;
        if (e.stateT > e.T.windup) {
          setState(e, 'strike');
          if (!over && adx < e.T.range + 10 && Math.abs(P.y - e.y) < 70 && Math.sign(dx) === e.face) hurtPlayer(e.T.dmg * (1 + wave * 0.03), e.x);
          host.sfx(e.tp === 'brute' || e.tp === 'boss' ? 'kick' : 'whoosh');
          if (e.tp === 'brute' || e.tp === 'boss') { shake = Math.max(shake, 5); parts.burst(e.x + e.face * 40, GROUND, { n: 12, color: e.T.color, speed: 160, life: 0.4, angle: -Math.PI / 2, spread: 1.3 }); }
        }
      } else if (e.state === 'strike') {
        if (e.stateT > e.T.recover) { setState(e, 'walk'); e.cd = e.T.cd * RG.rand(0.8, 1.3); }
      } else {
        // yürü / yaklaş
        if (!over) e.face = dx > 0 ? 1 : -1;
        const want = e.T.range - 8 + Math.abs(e.offset) * 0.6 * (i % 2);
        let mv = 0;
        if (adx > want) mv = e.face;
        else if (adx < want * 0.5) mv = -e.face * 0.5;
        if (over) mv = 0;
        e.vx = RG.lerp(e.vx, mv * e.T.speed, 0.2);
        e.state = Math.abs(e.vx) > 10 ? 'walk' : 'idle';
        if (Math.abs(e.vx) > 10) e.walkT += dt;
        if (!over && adx < e.T.range + 5 && e.cd <= 0 && e.entered) {
          // aynı anda en fazla 2 saldırgan
          if (enemies.filter((o) => !o.dead && o.state === 'windup').length < 2) setState(e, 'windup');
          else e.cd = 0.3;
        }
        if (e.tp === 'fast' && e.ground && Math.random() < dt * 0.4 && adx < 200) { e.vy = -520; e.ground = false; }
        if (e.T.ranged && !over) {
          e.shootT -= dt;
          if (e.shootT <= 0 && adx > 150) {
            e.shootT = RG.rand(2, 3.5);
            projectiles.push({ x: e.x + e.face * 30, y: e.y - 70, vx: e.face * 330, life: 4, color: e.T.color });
            host.sfx('laser');
          }
        }
      }
      // fizik
      e.vy += 1600 * dt;
      e.x += e.vx * dt; e.y += e.vy * dt;
      if (e.y >= GROUND) {
        if (!e.ground && e.vy > 500 && e.state === 'hurt') { shake = Math.max(shake, 3); parts.burst(e.x, GROUND, { n: 6, color: '#888', speed: 90, life: 0.3, angle: -Math.PI / 2, spread: 1.2 }); }
        e.y = GROUND; e.vy = 0; e.ground = true;
      } else e.ground = false;
      if (e.state === 'hurt' && e.ground) e.vx *= 0.88;
      if (e.entered) e.x = RG.clamp(e.x, 30, 930);
    }

    function update(rdt) {
      // gerçek zamanlı sayaçlar
      if (hitstop > 0) { hitstop -= rdt; return; }
      if (slow > 0) slow -= rdt;
      const dt = rdt * (slow > 0 ? slowScale : 1);
      if (shake > 0) shake = Math.max(0, shake - rdt * 40);
      if (flash > 0) flash -= rdt;
      parts.update(dt);
      for (const b of bolts) b.life -= rdt;
      bolts = bolts.filter((b) => b.life > 0);
      for (const p of popups) { p.life -= rdt; p.y -= 40 * rdt; }
      popups = popups.filter((p) => p.life > 0);

      if (over) {
        overT += rdt;
        if (!saved) {
          saved = true;
          host.save({ bestScore: Math.max(sv.bestScore || 0, score), bestWave: Math.max(sv.bestWave || 0, wave), bestCombo: Math.max(sv.bestCombo || 0, bestCombo) });
        }
        for (let i = 0; i < enemies.length; i++) updateEnemy(enemies[i], dt, i);
        if (overT > 1.5 && (host.hit('Space') || host.hit('Enter') || host.hit('KeyA'))) host.setMode(null);
        return;
      }

      updatePlayer(dt);
      for (let i = 0; i < enemies.length; i++) updateEnemy(enemies[i], dt, i);
      enemies = enemies.filter((e) => !(e.dead && e.deadT > 1.0));
      // düşman mermileri
      for (const pr of projectiles) {
        pr.x += pr.vx * dt; pr.life -= dt;
        if (Math.abs(pr.x - P.x) < 18 && Math.abs(pr.y - (P.y - 45)) < 40) { pr.life = 0; hurtPlayer(12, pr.x - pr.vx); }
        if (Math.random() < 0.5) parts.burst(pr.x, pr.y, { n: 1, color: pr.color, speed: 30, life: 0.3, size: 3 });
      }
      projectiles = projectiles.filter((p) => p.life > 0 && p.x > -50 && p.x < 1010);

      if (comboT > 0) { comboT -= dt; if (comboT <= 0) combo = 0; }

      // dalga yönetimi
      const alive = enemies.filter((e) => !e.dead).length;
      if (waveBanner > 0) waveBanner -= rdt;
      if (toSpawn.length) {
        spawnT -= dt;
        const maxAlive = Math.min(5, 2 + Math.floor(wave / 3));
        if (spawnT <= 0 && alive < maxAlive) { spawn(toSpawn.shift()); spawnT = RG.rand(0.6, 1.4); }
      } else if (alive === 0) {
        if (waveBreak <= 0) {
          waveBreak = 2.5;
          if (wave > 0) {
            P.hp = Math.min(P.maxHp, P.hp + 20);
            popups.push({ x: P.x, y: P.y - 110, txt: '+20 CAN', life: 1.2, color: '#39ff88' });
            host.sfx('coin');
          }
        }
        waveBreak -= dt;
        if (waveBreak <= 0) startWave();
      }
    }

    function bar(ctx, x, y, w, h, v, col, label) {
      ctx.fillStyle = '#000'; ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
      ctx.fillStyle = '#221a45'; ctx.fillRect(x, y, w, h);
      ctx.fillStyle = col; ctx.fillRect(x, y, w * RG.clamp(v, 0, 1), h);
      RG.text(ctx, label, x + 6, y + h / 2 + 1, { size: 11, align: 'left', color: '#fff', shadow: false });
    }

    function draw(ctx) {
      const t = performance.now() / 1000;
      ctx.save();
      if (shake > 0) ctx.translate(RG.rand(-shake, shake), RG.rand(-shake, shake));
      drawArena(ctx, t);
      if (slow > 0) { ctx.fillStyle = 'rgba(0,240,255,.06)'; ctx.fillRect(0, 0, 960, 540); }
      // gölgeler
      ctx.fillStyle = 'rgba(0,0,0,.5)';
      for (const f of [P, ...enemies]) { if (f.dead) continue; const s = (f.scale || 1) * RG.clamp(1 - (GROUND - f.y) / 300, 0.3, 1); ctx.beginPath(); ctx.ellipse(f.x, GROUND + 3, 20 * s, 5 * s, 0, 0, 7); ctx.fill(); }
      for (const e of enemies) {
        const a = e.dead ? Math.max(0, 1 - e.deadT) : 1;
        let col = e.T.color;
        if (e.state === 'windup' && Math.floor(e.stateT * 20) % 2) col = '#fff';
        drawStick(ctx, e, t, col, a);
        if (!e.dead && e.entered) {
          const w = 40 * e.scale;
          ctx.fillStyle = '#000'; ctx.fillRect(e.x - w / 2, e.y - 92 * e.scale, w, 4);
          ctx.fillStyle = e.T.color; ctx.fillRect(e.x - w / 2, e.y - 92 * e.scale, w * Math.max(0, e.hp / e.maxHp), 4);
        }
      }
      if (!(over && overT > 0.2)) {
        const blink = P.inv > 0 && Math.floor(t * 20) % 2;
        if (!blink) drawStick(ctx, P, t, P.state === 'special' ? '#fff' : '#00f0ff');
        if (P.state === 'block') { ctx.save(); ctx.strokeStyle = 'rgba(0,240,255,.6)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(P.x + P.face * 6, P.y - 45, 34, -Math.PI / 2.4 + (P.face < 0 ? Math.PI : 0), Math.PI / 2.4 + (P.face < 0 ? Math.PI : 0)); ctx.stroke(); ctx.restore(); }
        if (P.energy >= 100 && Math.floor(t * 8) % 2) bolt(ctx, P.x - 10, P.y - 80, P.x + 10, P.y - 10, '#00f0ff', 1);
      }
      for (const pr of projectiles) { ctx.save(); ctx.fillStyle = pr.color; ctx.shadowColor = pr.color; ctx.shadowBlur = 16; ctx.beginPath(); ctx.arc(pr.x, pr.y, 9, 0, 7); ctx.fill(); ctx.restore(); }
      for (const b of bolts) bolt(ctx, b.x1, b.y1, b.x2, b.y2, '#00f0ff', b.w);
      parts.draw(ctx);
      for (const p of popups) RG.text(ctx, p.txt, p.x, p.y, { size: 15, color: p.color });
      ctx.restore();
      if (flash > 0) { ctx.globalAlpha = Math.min(0.6, flash); ctx.fillStyle = flashColor; ctx.fillRect(0, 0, 960, 540); ctx.globalAlpha = 1; }

      // HUD
      bar(ctx, 20, 16, 260, 16, P.hp / P.maxHp, P.hp > 30 ? '#39ff88' : '#ff3d3d', 'CAN ' + Math.ceil(P.hp));
      bar(ctx, 20, 40, 260, 12, P.energy / 100, P.energy >= 100 ? (Math.floor(t * 8) % 2 ? '#fff' : '#00f0ff') : '#00a8ff', P.energy >= 100 ? 'SÜPER HAZIR! (D)' : 'ENERJİ ' + Math.floor(P.energy));
      ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(20 + 260 * 0.3, 40, 2, 12);
      RG.text(ctx, 'DALGA ' + wave, 480, 22, { size: 20, color: '#ff2bd6', glow: '#ff2bd6' });
      RG.text(ctx, 'SKOR ' + score, 940, 22, { size: 18, color: '#ffe94a', align: 'right' });
      RG.text(ctx, 'REKOR ' + Math.max(sv.bestScore || 0, score), 940, 44, { size: 11, color: '#8f87bd', align: 'right' });
      if (combo >= 2) {
        const s = 1 + Math.max(0, comboT - 1.3) * 2;
        RG.text(ctx, combo + ' KOMBO', 870, 110, { size: Math.round(30 * s), color: combo >= 6 ? '#ff2bd6' : '#ffe94a', glow: combo >= 6 ? '#ff2bd6' : '#ffe94a' });
        if (combo >= 6) RG.text(ctx, 'Tekme = AĞIR DARBE', 870, 140, { size: 11, color: '#ff2bd6' });
      }
      if (waveBanner > 0 && wave > 0) RG.text(ctx, wave % 5 === 0 ? 'DALGA ' + wave + ' • BOSS!' : 'DALGA ' + wave, 480, 220, { size: 46, color: '#00f0ff', glow: '#00f0ff' });
      if (wave === 0 && !over) {
        RG.text(ctx, 'A: Yumruk   S: Tekme   D: Elektrik (30 enerji)   ↓: Blok', 480, 200, { size: 15, color: '#ccc' });
        RG.text(ctx, '6+ komboda tekme = AĞIR DARBE • Enerji 100 = SÜPER ŞİMŞEK', 480, 228, { size: 13, color: '#8f87bd' });
      }
      if (over && overT > 0.8) {
        ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(0, 160, 960, 220);
        RG.text(ctx, 'DEVRE DIŞI!', 480, 210, { size: 46, color: '#ff3d3d', glow: '#ff0033' });
        RG.text(ctx, 'Skor: ' + score + '   Dalga: ' + wave + '   En iyi kombo: ' + bestCombo, 480, 270, { size: 18, color: '#fff' });
        RG.text(ctx, 'Rekor: ' + Math.max(sv.bestScore || 0, score) + '  (Dalga ' + Math.max(sv.bestWave || 0, wave) + ')', 480, 305, { size: 14, color: '#ffe94a' });
        if (overT > 1.5) RG.text(ctx, 'Space / Enter: Tekrar dövüş', 480, 345, { size: 14, color: '#00f0ff' });
      }
    }
    return { update, draw };
  }

  Portal.register('elektrik-adam', {
    controls: [['← →', 'Hareket'], ['↑', 'Zıpla'], ['↓', 'Blok'], ['A', 'Yumruk'], ['S', 'Tekme'], ['D', 'Elektrik']],
    stat(s) { return s.bestScore ? 'Rekor: ' + s.bestScore + ' • Dalga ' + (s.bestWave || 0) : ''; },
    cover, create,
  });
})();
