/* ==========================================================
   UZAY İKİZLERİ  (2 kişilik co-op hayatta kalma)
   İki gemi arasında bir enerji bağı var. Bağ ışını değdiği dronu keser.
   Gemiler asteroitlere ve mermilere dayanıksız; can (gövde) ortak.
   Bağ fazla gerilirse ışın söner ve gemiler birbirine çekilir.
   Kesilen dronlar kristal ve SÜPER enerji bırakır. SÜPER: ışın kalınlaşır, asteroit de keser.
   1. gemi WASD (+ E / Space süper)  •  2. gemi Oklar (+ Enter süper)
   Tek kişi: ikinci gemiyi bot yönetir.
   5 sektör + boss, Sonsuz mod, Hangar'da kalıcı yükseltmeler.
   ========================================================== */
(function () {
  'use strict';
  const W = 960, H = 540, TOP = 30;
  const CA = '#00f0ff', CB = '#ff2bd6';
  const SECTORS = [
    { n: 'Asteroit Kuşağı', dur: 75, sky: ['#05030f', '#0d0a2a'], neb: '#2a1a6a', types: ['drone', 'drone', 'weaver'], rate: 1.25, rocks: 0.9, boss: { n: 'KOVAN', cores: 3, hp: 9, col: '#ffb43a', atk: ['spawn', 'ring'] }, goal: 2500 },
    { n: 'Buz Halkası', dur: 80, sky: ['#030a14', '#0a2a3a'], neb: '#1a5a7a', types: ['drone', 'weaver', 'shooter'], rate: 1.1, rocks: 1.2, boss: { n: 'BUZ DEVİ', cores: 4, hp: 10, col: '#8ae8ff', atk: ['aim', 'ring', 'spawn'] }, goal: 4000 },
    { n: 'Mor Nebula', dur: 85, sky: ['#0c0314', '#2a0a3a'], neb: '#7a1a8a', types: ['weaver', 'shooter', 'kami', 'splitter'], rate: 1.0, rocks: 1.0, boss: { n: 'GÖLGE', cores: 4, hp: 12, col: '#c77dff', atk: ['aim', 'sweep', 'spawn'] }, goal: 5500 },
    { n: 'Mayın Sahası', dur: 90, sky: ['#120505', '#2a0a0a'], neb: '#7a2a1a', types: ['kami', 'shooter', 'mine', 'splitter', 'drone'], rate: 0.9, rocks: 1.1, boss: { n: 'MAYINCI', cores: 5, hp: 12, col: '#ff6a3d', atk: ['mines', 'ring', 'aim'] }, goal: 7000 },
    { n: 'Çekirdek', dur: 95, sky: ['#020208', '#101030'], neb: '#3a3aaa', types: ['drone', 'weaver', 'shooter', 'kami', 'splitter', 'mine', 'shield'], rate: 0.8, rocks: 1.3, boss: { n: 'ANA BEYİN', cores: 6, hp: 14, col: '#ff3b5a', atk: ['ring', 'aim', 'sweep', 'spawn', 'mines'] }, goal: 9000 },
  ];
  const EN = {
    drone: { r: 13, hp: 0.6, spd: 95, col: '#ff8a3a', pts: 50 },
    weaver: { r: 12, hp: 0.6, spd: 130, col: '#ffe94a', pts: 60 },
    shooter: { r: 15, hp: 1.1, spd: 70, col: '#ff3b5a', pts: 90 },
    kami: { r: 11, hp: 0.5, spd: 80, col: '#ff5aff', pts: 80 },
    splitter: { r: 18, hp: 1.2, spd: 70, col: '#39ff88', pts: 100 },
    mini: { r: 9, hp: 0.35, spd: 140, col: '#9fffbf', pts: 30 },
    mine: { r: 14, hp: 0.8, spd: 40, col: '#ff6a3d', pts: 70 },
    shield: { r: 16, hp: 2.2, spd: 75, col: '#5ab4ff', pts: 140 },
  };
  const UPS = [
    { k: 'hull', n: 'Gövde', d: '+1 can', max: 4, cost: [60, 140, 260, 420] },
    { k: 'beam', n: 'Işın Gücü', d: '+%25 kesme', max: 4, cost: [50, 120, 220, 360] },
    { k: 'len', n: 'Bağ Uzunluğu', d: '+40 px', max: 3, cost: [70, 160, 300] },
    { k: 'spd', n: 'Motor', d: '+%10 hız', max: 3, cost: [60, 140, 260] },
    { k: 'mag', n: 'Mıknatıs', d: 'Kristal çekimi', max: 3, cost: [40, 100, 200] },
    { k: 'sup', n: 'Süper Süresi', d: '+1.5 sn', max: 3, cost: [80, 180, 320] },
  ];
  const stars = (n) => '★★★'.slice(0, n) + '☆☆☆'.slice(0, 3 - n);

  function segDist(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1;
    const t = RG.clamp(((px - ax) * dx + (py - ay) * dy) / l2, 0, 1);
    return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
  }
  function rockShape(r) {
    const n = 9 + Math.floor(r / 10), pts = [];
    for (let i = 0; i < n; i++) pts.push(r * RG.rand(0.72, 1.08));
    return pts;
  }
  function drawShip(ctx, x, y, ang, col, t, hurt) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    if (hurt > 0 && Math.sin(t * 40) > 0) ctx.globalAlpha = 0.35;
    const fl = 8 + Math.sin(t * 30) * 3;
    ctx.fillStyle = '#ffb43a'; ctx.beginPath(); ctx.moveTo(-12, -5); ctx.lineTo(-12 - fl, 0); ctx.lineTo(-12, 5); ctx.fill();
    ctx.shadowColor = col; ctx.shadowBlur = 14;
    ctx.fillStyle = '#141428'; ctx.strokeStyle = col; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(-12, -13); ctx.lineTo(-6, 0); ctx.lineTo(-12, 13); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.shadowBlur = 0; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(3, 0, 4, 0, 7); ctx.fill();
    ctx.restore();
  }
  function drawEnemy(ctx, e, t) {
    const d = EN[e.type];
    ctx.save(); ctx.translate(e.x, e.y);
    ctx.shadowColor = d.col; ctx.shadowBlur = 10;
    ctx.strokeStyle = d.col; ctx.fillStyle = '#1a0f20'; ctx.lineWidth = 2.5;
    const r = d.r, sp = t * 4 + e.seed;
    if (e.flash > 0) ctx.fillStyle = '#fff';
    if (e.type === 'drone' || e.type === 'mini') {
      ctx.beginPath(); ctx.arc(0, 0, r * 0.65, 0, 7); ctx.fill(); ctx.stroke();
      for (let i = 0; i < 3; i++) { const a = sp + i * 2.09; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * 0.65, Math.sin(a) * r * 0.65); ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); ctx.stroke(); }
    } else if (e.type === 'weaver') {
      ctx.rotate(e.a || 0); ctx.beginPath(); ctx.moveTo(r, 0); ctx.lineTo(-r, -r * 0.7); ctx.lineTo(-r * 0.4, 0); ctx.lineTo(-r, r * 0.7); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (e.type === 'shooter') {
      ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = i * 1.047 + sp * 0.2; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = e.cool < 0.5 ? '#fff' : d.col; ctx.beginPath(); ctx.arc(0, 0, 4, 0, 7); ctx.fill();
    } else if (e.type === 'kami') {
      ctx.rotate(e.a || 0); ctx.beginPath(); ctx.moveTo(r * 1.4, 0); ctx.lineTo(-r, -r); ctx.lineTo(-r, r); ctx.closePath(); ctx.fill(); ctx.stroke();
      if (e.dive) { ctx.fillStyle = '#ff5aff'; ctx.fillRect(-r - 10, -2, 8, 4); }
    } else if (e.type === 'splitter') {
      ctx.rotate(sp * 0.3); ctx.strokeRect(-r * 0.7, -r * 0.7, r * 1.4, r * 1.4); ctx.fillRect(-r * 0.7, -r * 0.7, r * 1.4, r * 1.4);
      ctx.strokeRect(-r * 0.35, -r * 0.35, r * 0.7, r * 0.7);
    } else if (e.type === 'mine') {
      const pulse = e.arm > 0 ? 1 + Math.sin(t * 30) * 0.2 : 1;
      ctx.scale(pulse, pulse);
      ctx.beginPath(); ctx.arc(0, 0, r * 0.7, 0, 7); ctx.fill(); ctx.stroke();
      for (let i = 0; i < 8; i++) { const a = i * 0.785; ctx.fillStyle = d.col; ctx.fillRect(Math.cos(a) * r * 0.9 - 2, Math.sin(a) * r * 0.9 - 2, 4, 4); }
      if (e.arm > 0) { ctx.strokeStyle = 'rgba(255,80,60,.5)'; ctx.beginPath(); ctx.arc(0, 0, 70, 0, 7); ctx.stroke(); }
    } else if (e.type === 'shield') {
      ctx.beginPath(); ctx.arc(0, 0, r * 0.6, 0, 7); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(90,180,255,.8)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(0, 0, r + 4, e.sa - 1.3, e.sa + 1.3); ctx.stroke();
    }
    ctx.restore();
  }

  function cover(ctx, w, h, t) {
    ctx.save(); ctx.scale(w / W, h / H);
    ctx.fillStyle = '#05030f'; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 90; i++) { ctx.fillStyle = i % 3 ? '#555a8a' : '#fff'; ctx.fillRect((i * 137 + t * 60 * (1 + i % 3)) % W, (i * 71) % H, 2, 2); }
    const ax = 300 + Math.sin(t) * 40, ay = 330 + Math.cos(t * 1.3) * 50, bx = 660 + Math.cos(t * 0.8) * 40, by = 300 + Math.sin(t * 1.1) * 60;
    ctx.save(); ctx.shadowColor = '#fff'; ctx.shadowBlur = 20;
    const g = ctx.createLinearGradient(ax, ay, bx, by); g.addColorStop(0, CA); g.addColorStop(1, CB);
    ctx.strokeStyle = g; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
    drawShip(ctx, ax, ay, 0.2, CA, t, 0); drawShip(ctx, bx, by, -0.3, CB, t, 0);
    drawEnemy(ctx, { type: 'drone', x: 480, y: 250 + Math.sin(t * 2) * 30, seed: 0 }, t);
    drawEnemy(ctx, { type: 'shooter', x: 820, y: 430, seed: 1, cool: 1 }, t);
    RG.text(ctx, 'UZAY İKİZLERİ', 480, 165, { size: 70, color: '#fff', glow: CA });
    ctx.restore();
  }

  function create(host) {
    const mode = host.mode || '2p0';
    const save0 = host.load();
    const up = Object.assign({ hull: 0, beam: 0, len: 0, spd: 0, mag: 0, sup: 0 }, save0.up || {});
    if (mode === 'hangar') return hangar(host, up);
    const two = mode.indexOf('2p') === 0;
    const endless = /sonsuz/.test(mode);
    const sec = endless ? 0 : +mode.slice(2) || 0;
    const SEC = SECTORS[sec];
    const parts = new RG.Particles();
    const stars0 = Array.from({ length: 120 }, (_, i) => ({ x: Math.random() * W, y: TOP + Math.random() * (H - TOP), z: 0.3 + (i % 4) * 0.35 }));
    const MAXL = 330 + up.len * 40, BEAMD = 2.4 * (1 + up.beam * 0.25), SPD = 330 * (1 + up.spd * 0.1);
    const ships = [
      { x: 300, y: 300, vx: 0, vy: 0, ang: 0, col: CA, hurt: 0 },
      { x: 520, y: 300, vx: 0, vy: 0, ang: 0, col: CB, hurt: 0, bot: !two },
    ];
    const S = {
      t: 0, hp: 6 + up.hull, maxHp: 6 + up.hull, score: 0, cry: 0, combo: 0, comboT: 0, sup: 0, supT: 0,
      en: [], rocks: [], bul: [], pick: [], spawnT: 1.5, rockT: 1, phase: 'intro', phT: 0, boss: null,
      lost: 0, kills: 0, wave: 1, slack: 0, beamOn: true, shake: 0, msg: null, earned: 0, best: false, dmgTaken: 0,
    };

    function hurt(i, dmg, src) {
      const sh = ships[i];
      if (sh.hurt > 0 || S.phase === 'over' || S.phase === 'win') return;
      if (sh.bot && src === 'rock') { sh.hurt = 0.6; sh.vx *= -1; sh.vy *= -1; host.sfx('bounce'); return; } // bot kalkanı: kayaya çarpınca sadece seker
      S.hp -= dmg || 1; S.dmgTaken += dmg || 1; sh.hurt = 1.3; S.shake = 10; S.combo = 0;
      host.sfx('hit');
      parts.burst(sh.x, sh.y, { n: 20, color: [sh.col, '#fff'], speed: 260, life: 0.5 });
      if (S.hp <= 0) {
        S.phase = 'over'; S.phT = 0; host.sfx('explosion'); host.sfx('lose');
        for (const s of ships) parts.burst(s.x, s.y, { n: 50, color: [s.col, '#fff', '#ffb43a'], speed: 380, life: 1 });
        finish(false);
      }
    }
    function finish(won) {
      const s = host.load(), upd = { cry: (s.cry || 0) + S.cry, played: (s.played || 0) + 1 };
      if (endless) { if (S.score > (s.endless || 0)) { upd.endless = S.score; S.best = true; } }
      else if (won) {
        S.earned = 1 + (S.dmgTaken <= 2 ? 1 : 0) + (S.score >= SEC.goal ? 1 : 0);
        const st = (s.st || []).slice(); st[sec] = Math.max(st[sec] || 0, S.earned); upd.st = st;
        upd.un = Math.max(s.un || 1, Math.min(SECTORS.length, sec + 2));
        if (sec === SECTORS.length - 1) upd.champ = 1;
      }
      host.save(upd);
    }
    function spawnEnemy(type, x, y) {
      const d = EN[type];
      const side = Math.random();
      if (x == null) {
        for (let tries = 0; tries < 8; tries++) {
          if (side < 0.7) { x = W + 30; y = RG.rand(TOP + 30, H - 30); }
          else if (side < 0.85) { x = RG.rand(300, W); y = TOP - 20; }
          else { x = RG.rand(300, W); y = H + 20; }
          if (ships.every((s) => Math.hypot(s.x - x, s.y - y) > 220)) break;
        }
      }
      const diff = endless ? 1 + S.t / 120 : 1 + sec * 0.12;
      S.en.push({ type, x, y, vx: -d.spd, vy: 0, hp: d.hp * (endless ? Math.min(2.5, 1 + S.t / 200) : 1 + sec * 0.1), r: d.r, seed: Math.random() * 9, cool: RG.rand(1.2, 2.5), a: Math.PI, flash: 0, t: 0, diff, arm: 0, sa: 0, dive: false });
    }
    function spawnRock(big) {
      const r = big ? RG.rand(36, 58) : RG.rand(16, 32);
      S.rocks.push({ x: W + r + 10, y: RG.rand(TOP + r, H - r), r, vx: -RG.rand(60, 140) * (1 + sec * 0.06), vy: RG.rand(-25, 25), a: 0, va: RG.rand(-1, 1), shape: rockShape(r) });
    }
    function makeBoss() {
      const B = SEC.boss, cores = [];
      for (let i = 0; i < B.cores; i++) cores.push({ a: i / B.cores * Math.PI * 2, hp: B.hp, max: B.hp, flash: 0, dead: false });
      S.boss = { x: W + 160, y: H / 2 + 15, tx: W - 190, hp: 1, cores, rot: 0, atkT: 2.5, atkI: 0, sweep: null, B, body: 22 + B.cores * 6, rr: 70 + B.cores * 4, dying: 0 };
      S.msg = { txt: B.n + ' YAKLAŞIYOR!', t: 2.5, col: B.col };
      host.sfx('zap');
    }
    function killEnemy(e, i) {
      const d = EN[e.type];
      S.en.splice(i, 1); S.kills++;
      S.combo++; S.comboT = 1.2;
      const mult = Math.min(8, 1 + Math.floor(S.combo / 3));
      S.score += d.pts * mult;
      S.sup = Math.min(1, S.sup + 0.035);
      host.sfx(S.combo > 3 ? 'coin' : 'hit');
      parts.burst(e.x, e.y, { n: 14, color: [d.col, '#fff'], speed: 220, life: 0.45 });
      if (Math.random() < 0.55) S.pick.push({ x: e.x, y: e.y, k: 'cry', v: e.type === 'shield' || e.type === 'splitter' ? 3 : 1, t: 0 });
      if (Math.random() < 0.025) S.pick.push({ x: e.x, y: e.y, k: 'hp', t: 0 });
      if (e.type === 'splitter') { spawnEnemy('mini', e.x, e.y - 12); spawnEnemy('mini', e.x, e.y + 12); S.en[S.en.length - 1].vy = 80; S.en[S.en.length - 2].vy = -80; }
      if (e.type === 'mine') explode(e.x, e.y, 70);
    }
    function explode(x, y, rad) {
      parts.burst(x, y, { n: 30, color: ['#ff6a3d', '#ffe94a', '#fff'], speed: 300, life: 0.6 });
      host.sfx('explosion'); S.shake = 8;
      ships.forEach((s, i) => { if (Math.hypot(s.x - x, s.y - y) < rad) hurt(i); });
    }

    /* ---------- Bot ---------- */
    function botInput(me, other, dt) {
      let tx, ty;
      let target = null, bd = 1e9;
      const list = S.en.map((e) => ({ x: e.x, y: e.y }));
      if (S.boss && S.boss.dying <= 0) for (const c of S.boss.cores) if (!c.dead) list.push(coreXY(c));
      for (const e of list) {
        if (e.x > W - 10 || e.y < TOP) continue;
        const d = Math.hypot(e.x - other.x, e.y - other.y);
        if (d < bd && d < MAXL * 1.4) { bd = d; target = e; }
      }
      if (target) {
        const dx = target.x - other.x, dy = target.y - other.y, l = Math.hypot(dx, dy) || 1;
        const reach = Math.min(MAXL * 0.85, l + 110);
        tx = other.x + dx / l * reach; ty = other.y + dy / l * reach;
      } else {
        const a = S.t * 0.6;
        tx = other.x + Math.cos(a) * 170 + 60; ty = other.y + Math.sin(a * 1.3) * 140;
      }
      // tehlikeden kaç
      let ax = 0, ay = 0;
      for (const r of S.rocks) { const d = Math.hypot(me.x - r.x, me.y - r.y); if (d < r.r + 70) { ax += (me.x - r.x) / d * (r.r + 70 - d) * 6; ay += (me.y - r.y) / d * (r.r + 70 - d) * 6; } }
      for (const b of S.bul) { const d = Math.hypot(me.x - b.x, me.y - b.y); if (d < 70) { ax += (me.x - b.x) / (d || 1) * (70 - d) * 7; ay += (me.y - b.y) / (d || 1) * (70 - d) * 7; } }
      for (const e of S.en) { const d = Math.hypot(me.x - e.x, me.y - e.y); if (d < e.r + 40) { ax += (me.x - e.x) / (d || 1) * 300; ay += (me.y - e.y) / (d || 1) * 300; } }
      if (S.boss) { const d = Math.hypot(me.x - S.boss.x, me.y - S.boss.y); if (d < S.boss.body + 90) { ax += (me.x - S.boss.x) / d * 500; ay += (me.y - S.boss.y) / d * 500; } }
      tx = RG.clamp(tx + ax * 0.15, 30, W - 30); ty = RG.clamp(ty + ay * 0.15, TOP + 25, H - 25);
      const dx = tx - me.x, dy = ty - me.y, l = Math.hypot(dx, dy);
      return l < 8 ? { x: 0, y: 0 } : { x: dx / l * Math.min(1, l / 60), y: dy / l * Math.min(1, l / 60) };
    }
    function input(i) {
      const keys = i === 0 ? (two ? ['KeyW', 'KeyS', 'KeyA', 'KeyD'] : null) : ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
      if (i === 0 && !two) {
        const st = host.stick('KeyW') || host.stick('ArrowUp');
        if (st) return st;
        const u = host.down('KeyW') || host.down('ArrowUp'), d = host.down('KeyS') || host.down('ArrowDown');
        const l = host.down('KeyA') || host.down('ArrowLeft'), r = host.down('KeyD') || host.down('ArrowRight');
        return norm((r ? 1 : 0) - (l ? 1 : 0), (d ? 1 : 0) - (u ? 1 : 0));
      }
      const st = host.stick(keys[0]);
      if (st) return st;
      return norm((host.down(keys[3]) ? 1 : 0) - (host.down(keys[2]) ? 1 : 0), (host.down(keys[1]) ? 1 : 0) - (host.down(keys[0]) ? 1 : 0));
    }
    function norm(x, y) { const l = Math.hypot(x, y); return l > 1 ? { x: x / l, y: y / l } : { x, y }; }
    function coreXY(c) { const b = S.boss; return { x: b.x + Math.cos(c.a + b.rot) * b.rr, y: b.y + Math.sin(c.a + b.rot) * b.rr }; }

    function update(dt) {
      parts.update(dt);
      S.t += dt; S.phT += dt;
      S.shake = Math.max(0, S.shake - dt * 30);
      if (S.msg) { S.msg.t -= dt; if (S.msg.t <= 0) S.msg = null; }
      for (const st of stars0) { st.x -= (40 + 160 * st.z) * dt; if (st.x < 0) { st.x = W; st.y = TOP + Math.random() * (H - TOP); } }
      if (S.phase === 'over' || S.phase === 'win') {
        if (S.phT > 1.5 && (host.hit('Enter') || host.hit('Space') || host.hit('Tap') || host.hit('KeyE'))) {
          if (S.phase === 'win' && !endless && sec < SECTORS.length - 1) host.setMode((two ? '2p' : '1p') + (sec + 1)); else host.setMode(mode);
        }
        for (const s of ships) s.hurt = Math.max(0, s.hurt - dt);
        return;
      }
      if (S.phase === 'intro') { if (S.phT > 2) { S.phase = 'fight'; S.phT = 0; } }
      // gemiler
      for (let i = 0; i < 2; i++) {
        const s = ships[i];
        const inp = s.bot ? botInput(s, ships[0], dt) : input(i);
        s.vx += (inp.x * SPD - s.vx) * Math.min(1, dt * 7);
        s.vy += (inp.y * SPD - s.vy) * Math.min(1, dt * 7);
        if (Math.abs(inp.x) + Math.abs(inp.y) > 0.2) s.ang = Math.atan2(s.vy, s.vx) * 0.5 + s.ang * 0.5;
        s.hurt = Math.max(0, s.hurt - dt);
      }
      // bağ (yay)
      const A = ships[0], B = ships[1];
      let dx = B.x - A.x, dy = B.y - A.y, len = Math.hypot(dx, dy) || 1;
      if (len > MAXL) {
        const k = (len - MAXL) * 6;
        A.vx += dx / len * k * dt * 1.2; A.vy += dy / len * k * dt * 1.2;
        B.vx -= dx / len * k * dt * 1.2; B.vy -= dy / len * k * dt * 1.2;
      }
      for (const s of ships) {
        s.x = RG.clamp(s.x + s.vx * dt, 18, W - 18); s.y = RG.clamp(s.y + s.vy * dt, TOP + 16, H - 16);
      }
      // kesin sınır
      dx = B.x - A.x; dy = B.y - A.y; len = Math.hypot(dx, dy) || 1;
      if (len > MAXL + 60) { const ex = (len - MAXL - 60) / 2; A.x += dx / len * ex; A.y += dy / len * ex; B.x -= dx / len * ex; B.y -= dy / len * ex; }
      S.beamOn = len > 40 && len < MAXL + 25;
      // süper
      if ((host.hit('KeyE') || host.hit('Space') || host.hit('Enter') || host.hit('ShiftRight')) && S.sup >= 1 && S.supT <= 0) {
        S.supT = 5 + up.sup * 1.5; S.sup = 0; host.sfx('powerup'); host.sfx('zap'); S.shake = 6;
      }
      if (S.supT > 0) S.supT -= dt;
      const width = S.supT > 0 ? 16 : 6;
      const dps = BEAMD * (S.supT > 0 ? 2.2 : 1);
      if (S.comboT > 0) { S.comboT -= dt; if (S.comboT <= 0) S.combo = 0; }

      // doğma
      const fighting = S.phase === 'fight';
      if (fighting) {
        const prog = endless ? 0 : S.phT / SEC.dur;
        if (!endless && prog >= 1 && !S.boss) { S.phase = 'boss'; S.phT = 0; makeBoss(); }
        S.spawnT -= dt;
        if (S.spawnT <= 0) {
          const tl = endless ? ['drone', 'weaver', 'shooter', 'kami', 'splitter', 'mine', 'shield'].slice(0, Math.min(7, 2 + Math.floor(S.t / 25))) : SEC.types;
          const n = endless ? 1 + Math.floor(S.t / 70) : 1 + (prog > 0.5 ? 1 : 0);
          const type = RG.pick(tl);
          for (let k = 0; k < n; k++) spawnEnemy(k ? 'drone' : type);
          S.spawnT = (endless ? Math.max(0.35, 1.3 - S.t / 200) : SEC.rate * (1 - prog * 0.35)) * RG.rand(0.7, 1.3);
          if (endless) S.wave = 1 + Math.floor(S.t / 30);
        }
      }
      if (S.phase !== 'boss' || Math.random() < 0.3) {
        S.rockT -= dt;
        if (S.rockT <= 0) { spawnRock(Math.random() < 0.3); S.rockT = RG.rand(1.2, 2.6) / (SEC.rocks * (endless ? 1 + S.t / 240 : 1)); }
      }
      // düşmanlar
      for (let i = S.en.length - 1; i >= 0; i--) {
        const e = S.en[i], d = EN[e.type];
        e.t += dt; e.flash = Math.max(0, e.flash - dt);
        const tgt = Math.hypot(A.x - e.x, A.y - e.y) < Math.hypot(B.x - e.x, B.y - e.y) ? A : B;
        const ta = Math.atan2(tgt.y - e.y, tgt.x - e.x);
        const sp = d.spd * e.diff;
        if (e.type === 'drone' || e.type === 'mini') { e.vx += (Math.cos(ta) * sp - e.vx) * dt * 1.5; e.vy += (Math.sin(ta) * sp - e.vy) * dt * 1.5; }
        else if (e.type === 'weaver') { e.vx = -sp; e.vy = Math.cos(e.t * 3 + e.seed) * 160; e.a = Math.atan2(e.vy, e.vx); }
        else if (e.type === 'shooter') {
          e.vx += ((e.x > W - 200 ? -sp : 0) - e.vx) * dt * 2; e.vy = Math.sin(e.t + e.seed) * 50;
          e.cool -= dt;
          if (e.cool <= 0) { e.cool = RG.rand(1.8, 2.8) / e.diff; S.bul.push({ x: e.x, y: e.y, vx: Math.cos(ta) * 230, vy: Math.sin(ta) * 230, r: 5, col: '#ff3b5a' }); host.sfx('shoot'); }
        } else if (e.type === 'kami') {
          if (!e.dive) { e.vx += (Math.cos(ta) * 60 - e.vx) * dt * 2; e.vy += (Math.sin(ta) * 60 - e.vy) * dt * 2; e.a = ta; if (e.t > 1.4) { e.dive = true; e.vx = Math.cos(ta) * 430; e.vy = Math.sin(ta) * 430; host.sfx('whoosh'); } }
        } else if (e.type === 'splitter' || e.type === 'shield') {
          e.vx += (Math.cos(ta) * sp - e.vx) * dt; e.vy += (Math.sin(ta) * sp - e.vy) * dt;
          e.sa = ta;
        } else if (e.type === 'mine') {
          e.vx = -sp; e.vy = Math.sin(e.t + e.seed) * 20;
          if (e.arm > 0) { e.arm -= dt; if (e.arm <= 0) { S.en.splice(i, 1); explode(e.x, e.y, 70); continue; } }
          else if (Math.min(Math.hypot(A.x - e.x, A.y - e.y), Math.hypot(B.x - e.x, B.y - e.y)) < 80) { e.arm = 0.9; host.sfx('tick'); }
        }
        e.x += e.vx * dt; e.y += e.vy * dt;
        if (e.x < -60 || e.x > W + 120 || e.y < -80 || e.y > H + 80) { if (e.t > 2) { S.en.splice(i, 1); continue; } }
        // ışın
        if (S.beamOn && segDist(e.x, e.y, A.x, A.y, B.x, B.y) < e.r + width / 2) {
          let blocked = false;
          if (e.type === 'shield' && S.supT <= 0) {
            // kalkan bağın geldiği yöne bakıyorsa keser değil
            const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2;
            if (Math.abs(RG.angleDiff(e.sa, Math.atan2(my - e.y, mx - e.x))) < 1.1) blocked = true;
          }
          if (!blocked) {
            e.hp -= dps * dt; e.flash = 0.05;
            if (Math.random() < 0.4) parts.burst(e.x, e.y, { n: 1, color: '#fff', speed: 150, life: 0.2, size: 3 });
            if (e.hp <= 0) { killEnemy(e, i); continue; }
          } else if (Math.random() < 0.3) parts.burst(e.x, e.y, { n: 1, color: '#5ab4ff', speed: 120, life: 0.2, size: 3 });
        }
        // çarpışma
        for (let k = 0; k < 2; k++) {
          const s = ships[k];
          if (Math.hypot(s.x - e.x, s.y - e.y) < e.r + 11) {
            hurt(k);
            if (e.type !== 'shield') { S.en.splice(i, 1); parts.burst(e.x, e.y, { n: 10, color: d.col, speed: 180 }); if (e.type === 'mine') explode(e.x, e.y, 70); }
            break;
          }
        }
      }
      // asteroitler
      for (let i = S.rocks.length - 1; i >= 0; i--) {
        const r = S.rocks[i];
        r.x += r.vx * dt; r.y += r.vy * dt; r.a += r.va * dt;
        if (r.y < TOP + r.r || r.y > H - r.r) r.vy *= -1;
        if (r.x < -r.r - 20) { S.rocks.splice(i, 1); continue; }
        if (S.supT > 0 && S.beamOn && segDist(r.x, r.y, A.x, A.y, B.x, B.y) < r.r + width / 2) {
          r.hp = (r.hp == null ? r.r / 18 : r.hp) - dt * 4;
          if (Math.random() < 0.5) parts.burst(r.x, r.y, { n: 1, color: '#c8b8a0', speed: 160, life: 0.3, size: 4 });
          if (r.hp <= 0) {
            S.rocks.splice(i, 1); S.score += 40; host.sfx('heavy');
            parts.burst(r.x, r.y, { n: 24, color: ['#8a7a6a', '#c8b8a0', '#5a4a3a'], speed: 240, life: 0.7, size: 7 });
            if (r.r > 30) for (let k = 0; k < 2; k++) S.rocks.push({ x: r.x, y: r.y, r: r.r * 0.5, vx: r.vx * 0.8 + RG.rand(-40, 40), vy: RG.rand(-90, 90), a: 0, va: RG.rand(-2, 2), shape: rockShape(r.r * 0.5) });
            continue;
          }
        }
        for (let k = 0; k < 2; k++) if (Math.hypot(ships[k].x - r.x, ships[k].y - r.y) < r.r * 0.8 + 9) hurt(k, 1, 'rock');
      }
      // mermiler
      for (let i = S.bul.length - 1; i >= 0; i--) {
        const b = S.bul[i];
        b.x += b.vx * dt; b.y += b.vy * dt;
        if (b.x < -20 || b.x > W + 20 || b.y < 0 || b.y > H + 20) { S.bul.splice(i, 1); continue; }
        if (S.supT > 0 && S.beamOn && segDist(b.x, b.y, A.x, A.y, B.x, B.y) < width / 2 + b.r) { S.bul.splice(i, 1); continue; }
        for (let k = 0; k < 2; k++) if (Math.hypot(ships[k].x - b.x, ships[k].y - b.y) < b.r + 9) { hurt(k); S.bul.splice(i, 1); break; }
      }
      // toplanacaklar
      const mag = 60 + up.mag * 60;
      for (let i = S.pick.length - 1; i >= 0; i--) {
        const p = S.pick[i]; p.t += dt; p.x -= 30 * dt;
        for (const s of ships) {
          const d = Math.hypot(s.x - p.x, s.y - p.y);
          if (d < mag) { p.x += (s.x - p.x) / d * 420 * dt; p.y += (s.y - p.y) / d * 420 * dt; }
          if (d < 20) {
            if (p.k === 'cry') { S.cry += p.v; S.score += 10 * p.v; host.sfx('tick'); }
            else { S.hp = Math.min(S.maxHp, S.hp + 1); host.sfx('powerup'); }
            S.pick.splice(i, 1); break;
          }
        }
        if (p.t > 9 || p.x < -10) { const j = S.pick.indexOf(p); if (j >= 0) S.pick.splice(j, 1); }
      }
      // boss
      if (S.boss) updBoss(dt, A, B, width, dps);
      if (endless && S.phase === 'fight' && S.t > 0) S.score += dt * 5;
    }
    function updBoss(dt, A, B, width, dps) {
      const b = S.boss;
      if (b.dying > 0) {
        b.dying -= dt;
        if (Math.random() < 0.5) parts.burst(b.x + RG.rand(-60, 60), b.y + RG.rand(-60, 60), { n: 10, color: [b.B.col, '#fff', '#ffe94a'], speed: 260, life: 0.6 });
        if (Math.random() < 0.1) host.sfx('explosion');
        if (b.dying <= 0) {
          parts.burst(b.x, b.y, { n: 120, color: [b.B.col, '#fff', '#ffe94a'], speed: 520, life: 1.3, size: 7 });
          S.boss = null; S.phase = 'win'; S.phT = 0; S.score += 3000 + sec * 1000; S.cry += 30 + sec * 10;
          host.sfx('win'); finish(true);
        }
        return;
      }
      b.x += (b.tx - b.x) * dt * 0.8;
      b.y = H / 2 + 15 + Math.sin(S.t * 0.6) * 110;
      b.rot += dt * (0.5 + sec * 0.08);
      let alive = 0;
      for (const c of b.cores) {
        if (c.dead) continue; alive++;
        c.flash = Math.max(0, c.flash - dt);
        const p = coreXY(c);
        if (S.beamOn && segDist(p.x, p.y, A.x, A.y, B.x, B.y) < 16 + width / 2) {
          c.hp -= dps * dt; c.flash = 0.05;
          if (Math.random() < 0.5) parts.burst(p.x, p.y, { n: 1, color: '#fff', speed: 180, life: 0.25, size: 3 });
          if (c.hp <= 0) { c.dead = true; S.score += 500; host.sfx('explosion'); S.shake = 10; parts.burst(p.x, p.y, { n: 40, color: [b.B.col, '#fff'], speed: 320, life: 0.7 }); S.sup = Math.min(1, S.sup + 0.3); }
        }
        for (let k = 0; k < 2; k++) if (Math.hypot(ships[k].x - p.x, ships[k].y - p.y) < 26) hurt(k);
      }
      for (let k = 0; k < 2; k++) if (Math.hypot(ships[k].x - b.x, ships[k].y - b.y) < b.body + 10) hurt(k);
      if (!alive) { b.dying = 2.2; host.sfx('explosion'); return; }
      // saldırılar
      b.atkT -= dt;
      const rage = 1 + (1 - alive / b.cores.length) * 0.8;
      if (b.sweep) {
        b.sweep.t += dt;
        const sw = b.sweep;
        if (sw.t > 1 && sw.t < 3) {
          sw.a += sw.dir * dt * 0.9;
          for (let k = 0; k < 2; k++) {
            const s = ships[k];
            if (segDist(s.x, s.y, b.x, b.y, b.x + Math.cos(sw.a) * 1200, b.y + Math.sin(sw.a) * 1200) < 14) hurt(k);
          }
        }
        if (sw.t > 3.2) b.sweep = null;
      } else if (b.atkT <= 0 && S.phT > 1.5) {
        const atk = b.B.atk[b.atkI++ % b.B.atk.length];
        b.atkT = RG.rand(2.2, 3.2) / rage;
        if (atk === 'ring') {
          const n = 14 + sec * 2;
          for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + S.t; S.bul.push({ x: b.x, y: b.y, vx: Math.cos(a) * 170, vy: Math.sin(a) * 170, r: 6, col: b.B.col }); }
          host.sfx('laser');
        } else if (atk === 'aim') {
          for (let k = 0; k < 2; k++) for (let j = -1; j <= 1; j++) {
            const s = ships[k], a = Math.atan2(s.y - b.y, s.x - b.x) + j * 0.18;
            S.bul.push({ x: b.x, y: b.y, vx: Math.cos(a) * 260, vy: Math.sin(a) * 260, r: 5, col: '#fff' });
          }
          host.sfx('shoot');
        } else if (atk === 'spawn') {
          for (let i = 0; i < 3 + sec; i++) spawnEnemy(RG.pick(['drone', 'mini', 'weaver']), b.x - 40, b.y + RG.rand(-60, 60));
          host.sfx('door');
        } else if (atk === 'sweep') {
          b.sweep = { t: 0, a: Math.PI + (Math.random() < 0.5 ? -0.9 : 0.9), dir: 0 };
          b.sweep.dir = b.sweep.a > Math.PI ? -1 : 1;
          host.sfx('zap');
        } else if (atk === 'mines') {
          for (let i = 0; i < 3 + Math.floor(sec / 2); i++) spawnEnemy('mine', b.x - 30, RG.rand(TOP + 40, H - 40));
        }
      }
    }

    function draw(ctx) {
      ctx.save();
      if (S.shake > 0) ctx.translate(RG.rand(-S.shake, S.shake) * 0.5, RG.rand(-S.shake, S.shake) * 0.5);
      const g = ctx.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, SEC.sky[0]); g.addColorStop(1, SEC.sky[1]);
      ctx.fillStyle = endless ? '#05030f' : g; ctx.fillRect(-10, -10, W + 20, H + 20);
      const ng = ctx.createRadialGradient(650, 260, 10, 650, 260, 420);
      ng.addColorStop(0, (endless ? '#3a1a6a' : SEC.neb) + '55'); ng.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = ng; ctx.fillRect(0, 0, W, H);
      for (const st of stars0) { ctx.fillStyle = st.z > 1 ? '#fff' : '#6a6aa0'; ctx.fillRect(st.x, st.y, st.z * 2, st.z * 2); }
      // asteroitler
      for (const r of S.rocks) {
        ctx.save(); ctx.translate(r.x, r.y); ctx.rotate(r.a);
        ctx.fillStyle = '#4a4038'; ctx.strokeStyle = '#7a6a5a'; ctx.lineWidth = 2;
        ctx.beginPath(); r.shape.forEach((d, i) => { const a = i / r.shape.length * Math.PI * 2; ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d); }); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#3a322a'; ctx.beginPath(); ctx.arc(r.r * 0.3, -r.r * 0.2, r.r * 0.22, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.arc(-r.r * 0.35, r.r * 0.3, r.r * 0.15, 0, 7); ctx.fill();
        ctx.restore();
      }
      // boss
      if (S.boss) {
        const b = S.boss;
        if (b.sweep) {
          const sw = b.sweep, ex = b.x + Math.cos(sw.a) * 1200, ey = b.y + Math.sin(sw.a) * 1200;
          ctx.save();
          if (sw.t < 1) { ctx.strokeStyle = 'rgba(255,60,60,' + (0.3 + Math.sin(S.t * 30) * 0.2) + ')'; ctx.lineWidth = 2; ctx.setLineDash([10, 8]); }
          else if (sw.t < 3) { ctx.strokeStyle = b.B.col; ctx.lineWidth = 18; ctx.shadowColor = b.B.col; ctx.shadowBlur = 20; }
          else ctx.globalAlpha = 0;
          ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(ex, ey); ctx.stroke();
          if (sw.t >= 1 && sw.t < 3) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.stroke(); }
          ctx.restore();
        }
        ctx.save(); ctx.translate(b.x, b.y);
        ctx.shadowColor = b.B.col; ctx.shadowBlur = 25;
        ctx.fillStyle = '#140a1a'; ctx.strokeStyle = b.B.col; ctx.lineWidth = 4;
        ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = i * 0.785 + b.rot * 0.3, rr = b.body * (i % 2 ? 0.8 : 1.1); ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = b.B.col; ctx.beginPath(); ctx.arc(0, 0, 10 + Math.sin(S.t * 5) * 3, 0, 7); ctx.fill();
        ctx.restore();
        for (const c of b.cores) {
          if (c.dead) continue;
          const p = coreXY(c);
          ctx.strokeStyle = b.B.col + '66'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(p.x, p.y); ctx.stroke();
          ctx.save(); ctx.shadowColor = b.B.col; ctx.shadowBlur = 15;
          ctx.fillStyle = c.flash > 0 ? '#fff' : b.B.col; ctx.beginPath(); ctx.arc(p.x, p.y, 15, 0, 7); ctx.fill(); ctx.restore();
          ctx.fillStyle = '#000'; ctx.fillRect(p.x - 14, p.y + 19, 28, 4); ctx.fillStyle = '#39ff88'; ctx.fillRect(p.x - 14, p.y + 19, 28 * c.hp / c.max, 4);
        }
      }
      for (const p of S.pick) {
        if (p.k === 'cry') { ctx.fillStyle = '#5affff'; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(S.t * 3); ctx.fillRect(-4, -4, 8, 8); ctx.restore(); }
        else { RG.text(ctx, '♥', p.x, p.y, { size: 18, color: '#ff4a6a', glow: '#ff4a6a' }); }
      }
      for (const e of S.en) drawEnemy(ctx, e, S.t);
      for (const b of S.bul) { ctx.fillStyle = b.col; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r * 0.45, 0, 7); ctx.fill(); }
      // bağ
      const A = ships[0], B = ships[1];
      if (S.phase !== 'over') {
        const len = Math.hypot(B.x - A.x, B.y - A.y);
        ctx.save();
        if (S.beamOn) {
          const gr = ctx.createLinearGradient(A.x, A.y, B.x, B.y); gr.addColorStop(0, CA); gr.addColorStop(1, CB);
          const wd = S.supT > 0 ? 16 : 6;
          ctx.shadowColor = '#fff'; ctx.shadowBlur = S.supT > 0 ? 30 : 16;
          ctx.strokeStyle = gr; ctx.lineWidth = wd + Math.sin(S.t * 40) * 1.5;
          ctx.beginPath(); ctx.moveTo(A.x, A.y);
          const segs = 12;
          for (let i = 1; i < segs; i++) {
            const k = i / segs, j = (S.supT > 0 ? 5 : 2.5) * Math.sin(S.t * 50 + i * 2);
            ctx.lineTo(A.x + (B.x - A.x) * k - (B.y - A.y) / len * j, A.y + (B.y - A.y) * k + (B.x - A.x) / len * j);
          }
          ctx.lineTo(B.x, B.y); ctx.stroke();
          ctx.strokeStyle = '#fff'; ctx.lineWidth = wd * 0.3; ctx.stroke();
        } else {
          ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.setLineDash([4, 8]); ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.stroke();
        }
        ctx.restore();
        for (const s of ships) drawShip(ctx, s.x, s.y, s.ang, s.col, S.t, s.hurt);
        if (!two) RG.text(ctx, 'BOT', B.x, B.y - 24, { size: 10, color: CB });
      }
      parts.draw(ctx);
      ctx.restore();
      // HUD
      ctx.fillStyle = 'rgba(5,3,15,.85)'; ctx.fillRect(0, 0, W, TOP);
      let hs = ''; for (let i = 0; i < S.maxHp; i++) hs += i < S.hp ? '♥' : '♡';
      RG.text(ctx, hs, 12, 15, { size: 16, align: 'left', color: '#ff4a6a' });
      RG.text(ctx, endless ? 'SONSUZ • Dalga ' + S.wave : (sec + 1) + '. ' + SEC.n, 300, 15, { size: 14, color: '#bbb' });
      RG.text(ctx, String(Math.floor(S.score)).padStart(6, '0'), 480, 15, { size: 18, color: '#fff' });
      RG.text(ctx, '◆ ' + S.cry, 580, 15, { size: 14, color: '#5affff' });
      if (S.combo >= 3) RG.text(ctx, 'x' + Math.min(8, 1 + Math.floor(S.combo / 3)) + ' KOMBO', 680, 15, { size: 14, color: '#ffe94a' });
      // süper bar
      ctx.fillStyle = '#222'; ctx.fillRect(760, 9, 180, 12);
      ctx.fillStyle = S.supT > 0 ? '#fff' : S.sup >= 1 ? (Math.sin(S.t * 10) > 0 ? '#ffe94a' : '#ff2bd6') : '#a07aff';
      ctx.fillRect(760, 9, 180 * (S.supT > 0 ? S.supT / (5 + up.sup * 1.5) : S.sup), 12);
      RG.text(ctx, S.sup >= 1 ? (RG.touchUI ? 'SÜPER HAZIR' : 'SÜPER HAZIR (E/Enter)') : 'SÜPER', 850, 15, { size: 10, color: '#000', shadow: false });
      if (!endless && S.phase === 'fight') { ctx.fillStyle = '#333'; ctx.fillRect(0, TOP - 3, W, 3); ctx.fillStyle = SEC.boss.col; ctx.fillRect(0, TOP - 3, W * Math.min(1, S.phT / SEC.dur), 3); }
      if (S.phase === 'intro') {
        RG.text(ctx, endless ? 'SONSUZ UZAY' : 'SEKTÖR ' + (sec + 1) + ': ' + SEC.n.toLocaleUpperCase('tr'), 480, 210, { size: 40, color: '#fff', glow: CA });
        RG.text(ctx, 'Gemiler arasındaki ışınla dronları kesin!', 480, 260, { size: 18, color: '#ddd' });
        if (!two) RG.text(ctx, 'Pembe gemiyi BOT yönetiyor. Sen mavisin.', 480, 290, { size: 15, color: CB });
      }
      if (S.msg) RG.text(ctx, S.msg.txt, 480, 120, { size: 36, color: S.msg.col || '#fff', glow: S.msg.col });
      if (S.phase === 'over' || S.phase === 'win') {
        ctx.fillStyle = 'rgba(5,3,15,.8)'; ctx.fillRect(0, 0, W, H);
        const won = S.phase === 'win';
        RG.text(ctx, won ? 'SEKTÖR TEMİZ!' : 'GEMİLER DÜŞTÜ', 480, 160, { size: 54, color: won ? '#39ff88' : '#ff3b5a', glow: won ? '#39ff88' : '#ff3b5a' });
        if (won) {
          RG.text(ctx, stars(S.earned), 480, 230, { size: 48, color: '#ffe94a', glow: '#ffe94a' });
          RG.text(ctx, '✓ Boss yenildi   ' + (S.dmgTaken <= 2 ? '✓' : '✗') + ' En fazla 2 hasar   ' + (S.score >= SEC.goal ? '✓' : '✗') + ' ' + SEC.goal + ' puan', 480, 290, { size: 15, color: '#ddd' });
        }
        RG.text(ctx, 'Puan ' + Math.floor(S.score) + (S.best ? '  • YENİ REKOR' : '') + '   •   +' + S.cry + ' ◆ kristal (Hangar\'da harca)', 480, won ? 330 : 240, { size: 16, color: '#8fd' });
        if (S.phT > 1.5) RG.text(ctx, won && !endless && sec < SECTORS.length - 1 ? 'Enter / dokun: sonraki sektör' : 'Enter / dokun: tekrar', 480, 410, { size: 18, color: '#fff' });
      }
    }
    return { update, draw, dbg: () => S };
  }

  /* ---------- Hangar (yükseltmeler) ---------- */
  function hangar(host, up) {
    let sel = 0, t = 0, flash = 0;
    const parts = new RG.Particles();
    function update(dt) {
      t += dt; flash = Math.max(0, flash - dt); parts.update(dt);
      if (host.hit('ArrowUp') || host.hit('KeyW')) { sel = (sel + UPS.length - 1) % UPS.length; host.sfx('click'); }
      if (host.hit('ArrowDown') || host.hit('KeyS')) { sel = (sel + 1) % UPS.length; host.sfx('click'); }
      if (host.hit('Enter') || host.hit('Space') || host.hit('KeyE')) {
        const u = UPS[sel], lvl = up[u.k] || 0, s = host.load(), cry = s.cry || 0;
        if (lvl >= u.max) { host.sfx('bounce'); return; }
        const cost = u.cost[lvl];
        if (cry < cost) { host.sfx('lose'); flash = 0.4; return; }
        up[u.k] = lvl + 1;
        host.save({ cry: cry - cost, up });
        host.sfx('powerup');
        parts.burst(480, 140 + sel * 58, { n: 30, color: ['#5affff', '#fff'], speed: 260 });
      }
    }
    function draw(ctx) {
      ctx.fillStyle = '#05030f'; ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 60; i++) { ctx.fillStyle = '#334'; ctx.fillRect((i * 137 + t * 30) % W, (i * 71) % H, 2, 2); }
      const cry = host.load().cry || 0;
      RG.text(ctx, 'HANGAR', 480, 50, { size: 40, color: '#fff', glow: CA });
      RG.text(ctx, '◆ ' + cry + ' kristal', 480, 92, { size: 20, color: flash > 0 ? '#ff3b5a' : '#5affff' });
      UPS.forEach((u, i) => {
        const y = 140 + i * 58, lvl = up[u.k] || 0, on = i === sel;
        if (RG.hot) RG.hot(160, y - 24, 640, 48, RG.pickOrPress(() => sel === i, () => { sel = i; host.sfx('click'); }, 'Enter'));
        ctx.fillStyle = on ? 'rgba(0,240,255,.15)' : 'rgba(255,255,255,.04)'; ctx.fillRect(160, y - 24, 640, 48);
        if (on) { ctx.strokeStyle = CA; ctx.lineWidth = 2; ctx.strokeRect(160, y - 24, 640, 48); }
        RG.text(ctx, u.n, 180, y - 6, { size: 18, align: 'left', color: '#fff' });
        RG.text(ctx, u.d, 180, y + 13, { size: 12, align: 'left', color: '#8f87bd' });
        for (let k = 0; k < u.max; k++) { ctx.fillStyle = k < lvl ? '#39ff88' : '#333'; ctx.fillRect(470 + k * 26, y - 8, 20, 16); }
        RG.text(ctx, lvl >= u.max ? 'MAKS' : '◆ ' + u.cost[lvl], 780, y, { size: 16, align: 'right', color: lvl >= u.max ? '#39ff88' : cry >= u.cost[lvl] ? '#5affff' : '#666' });
      });
      RG.text(ctx, '↑ ↓ seç   •   Enter / Space satın al   •   Kristaller sektörlerde ve Sonsuz modda toplanır', 480, 515, { size: 13, color: '#8f87bd' });
      parts.draw(ctx);
    }
    return { update, draw };
  }

  Portal.register('uzay-ikizleri', {
    controls: [['WASD', '1. gemi'], ['Oklar', '2. gemi'], ['E / Enter', 'Süper ışın']],
    touch(mode) {
      if (mode === 'hangar') return { tap: false, left: [[{ dpad: ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'] }]], right: [[{ k: 'Enter', l: 'AL', big: true, c: '#5affff' }]] };
      if (String(mode).indexOf('2p') === 0) return {
        tap: 'Tap', leftTitle: '1P', rightTitle: '2P',
        left: [[{ stick: ['KeyW', 'KeyS', 'KeyA', 'KeyD'], c: CA }, { k: 'KeyE', l: 'SÜPER', c: '#ffe94a' }]],
        right: [[{ k: 'Enter', l: 'SÜPER', c: '#ffe94a' }, { stick: ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'], c: CB }]],
      };
      return { tap: 'Tap', left: [[{ stick: ['KeyW', 'KeyS', 'KeyA', 'KeyD'], c: CA }]], right: [[{ k: 'KeyE', l: 'SÜPER', big: true, c: '#ffe94a' }]] };
    },
    modes(s) {
      const un = s.un || 1, st = s.st || [];
      const list = [];
      for (const p of ['2p', '1p']) SECTORS.forEach((x, i) => list.push({
        id: p + i, label: (i + 1) + '. ' + x.n + (p === '1p' ? ' • Tek+Bot' : ''), locked: i >= un,
        sub: i >= un ? 'Önceki sektörü bitir' : st[i] ? stars(st[i]) + ' • Boss: ' + x.boss.n : 'Boss: ' + x.boss.n,
      }));
      list.push({ id: '2p-sonsuz', label: 'Sonsuz (2 Kişi)', sub: 'Rekor ' + (s.endless || 0) });
      list.push({ id: '1p-sonsuz', label: 'Sonsuz (Tek+Bot)', sub: 'Rekor ' + (s.endless || 0) });
      list.push({ id: 'hangar', label: 'Hangar', sub: '◆ ' + (s.cry || 0) + ' kristal • kalıcı yükseltme' });
      return list;
    },
    stat(s) {
      if (!s.played) return '';
      const tot = (s.st || []).reduce((a, b) => a + (b || 0), 0);
      return (s.champ ? '🏆 ' : '') + 'Sektör ★' + tot + '/15 • Sonsuz ' + (s.endless || 0);
    },
    cover, create,
  });
})();
