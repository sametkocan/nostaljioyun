/* ==========================================================
   ASTRO KAÇIŞ  (1P tek tuş sonsuz koşu)
   - Space / tık / dokun (basılı tut): jetpack ile yüksel, bırak: düş
   - Elektrik kirişleri, dar geçitler, lazer duvarları ve
     güdümlü füzeler. Mesafe arttıkça hızlanır.
   - Altın topla, güçlendirmeler: Kalkan, Mıknatıs, Süper Jet, x2 Altın.
   - Her 1000 m'de yeni bölge.
   - Görevler: aynı anda 3 görev; hepsini bitir -> rütbe atla
     (rütbe puan çarpanını artırır).
   - Dükkan: jetpack izleri, kalıcı yükseltmeler, Hayat Kurtarıcı.
   ========================================================== */
(function () {
  'use strict';
  const W = 960, H = 540, PX = 200, FLOOR = 486, CEIL = 50, PR = 14;
  const ZONES = [
    { name: 'LABORATUVAR', a: '#0a1020', b: '#16233a', acc: '#00f0ff', deco: 'lab' },
    { name: 'ASTEROİT KUŞAĞI', a: '#05030f', b: '#1a0f2a', acc: '#ff8a1f', deco: 'rock' },
    { name: 'KRİSTAL MAĞARA', a: '#0a0420', b: '#2a0a4a', acc: '#ff2bd6', deco: 'crystal' },
    { name: 'NEON ŞEHİR', a: '#05020f', b: '#2a0a2a', acc: '#39ff88', deco: 'city' },
    { name: 'KARA DELİK', a: '#000000', b: '#120620', acc: '#b26bff', deco: 'void' },
  ];
  const TRAILS = [
    { id: 'klasik', name: 'Klasik Alev', cost: 0, col: (t, i) => 'hsl(' + (25 + i * 3) + ',100%,' + (60 - i) + '%)' },
    { id: 'plazma', name: 'Plazma', cost: 300, col: (t, i) => 'hsl(' + (190 + i * 2) + ',100%,60%)' },
    { id: 'gokkusagi', name: 'Gökkuşağı', cost: 600, col: (t, i) => 'hsl(' + ((t * 300 + i * 18) % 360) + ',100%,60%)' },
    { id: 'zehir', name: 'Zehir', cost: 900, col: (t, i) => 'hsl(' + (100 + Math.sin(i) * 20) + ',100%,55%)' },
    { id: 'altin', name: 'Altın Toz', cost: 1500, col: (t, i) => (i % 3 ? '#ffcf3a' : '#fff6c0') },
    { id: 'karadelik', name: 'Kara Delik', cost: 2500, col: (t, i) => 'hsl(' + (270 + i * 3) + ',90%,' + (30 + (i % 4) * 10) + '%)' },
  ];
  const UPG = [
    { id: 'magnet', name: 'Güçlü Mıknatıs', desc: 'Mıknatıs süresi +3 sn', cost: [150, 300, 500] },
    { id: 'jet', name: 'Süper Jet+', desc: 'Süper Jet süresi +1.5 sn', cost: [200, 400, 650] },
    { id: 'luck', name: 'Güç Radarı', desc: 'Güçlendirmeler daha sık çıkar', cost: [250, 500] },
    { id: 'shield', name: 'Kalkanla Başla', desc: 'Her koşuya kalkanla başla', cost: [800] },
    { id: 'coin', name: 'Altın Kolye', desc: 'Her altın +%20 değerli', cost: [400, 900] },
  ];
  const MISSION_POOL = [
    { id: 'coins', txt: (n) => 'Bir koşuda ' + n + ' altın topla', base: 60, step: 30 },
    { id: 'dist', txt: (n) => n + ' m uç', base: 500, step: 250 },
    { id: 'near', txt: (n) => n + ' kez kirişleri sıyırarak geç', base: 3, step: 2 },
    { id: 'nocoin', txt: (n) => 'Altın almadan ' + n + ' m uç', base: 200, step: 80 },
    { id: 'missile', txt: (n) => 'Bir koşuda ' + n + ' füzeden kaç', base: 3, step: 2 },
    { id: 'pow', txt: (n) => 'Bir koşuda ' + n + ' güçlendirme al', base: 2, step: 1 },
    { id: 'gates', txt: (n) => 'Bir koşuda ' + n + ' geçitten geç', base: 6, step: 4 },
    { id: 'total', txt: (n) => 'Toplam ' + n + ' altın topla', base: 300, step: 200 },
    { id: 'floor', txt: (n) => 'Yerde ' + n + ' m koş', base: 150, step: 100 },
    { id: 'shieldbreak', txt: (n) => n + ' kez kalkanla kurtul', base: 1, step: 1 },
  ];
  const POW = {
    shield: { col: '#b26bff', l: 'K', name: 'KALKAN' },
    magnet: { col: '#ff3b3b', l: 'M', name: 'MIKNATIS' },
    jet: { col: '#00f0ff', l: 'J', name: 'SÜPER JET' },
    x2: { col: '#ffcf3a', l: 'x2', name: 'ÇİFT ALTIN' },
  };

  function drawRunner(ctx, x, y, t, o) {
    ctx.save(); ctx.translate(x, y);
    const tilt = RG.clamp((o.vy || 0) / 1200, -0.35, 0.35);
    ctx.rotate(tilt);
    // jetpack
    ctx.fillStyle = '#5a5a7a'; ctx.fillRect(-16, -12, 9, 20);
    ctx.fillStyle = '#8a8aaa'; ctx.fillRect(-15, -11, 3, 18);
    // gövde
    ctx.fillStyle = o.col || '#e8e8f0'; ctx.fillRect(-8, -12, 16, 18);
    ctx.fillStyle = '#ff8a1f'; ctx.fillRect(-8, -2, 16, 3);
    // kask
    ctx.fillStyle = '#e8e8f0'; ctx.beginPath(); ctx.arc(1, -18, 9, 0, 7); ctx.fill();
    ctx.fillStyle = '#00c8ff'; ctx.beginPath(); ctx.ellipse(4, -18, 5, 4, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(4, -20, 2, 2);
    // bacaklar
    ctx.fillStyle = '#c8c8d8';
    if (o.ground) { const s = Math.sin(t * 22) * 5; ctx.fillRect(-6 + s, 6, 5, 10); ctx.fillRect(1 - s, 6, 5, 10); }
    else { ctx.fillRect(-6, 6, 5, 9); ctx.fillRect(2, 6, 5, 7); }
    ctx.restore();
  }
  function drawCoin(ctx, x, y, t) {
    const w = Math.abs(Math.cos(t * 4 + x * 0.02)) * 8 + 1.5;
    ctx.save(); ctx.shadowColor = '#ffcf3a'; ctx.shadowBlur = 8;
    ctx.fillStyle = '#ffcf3a'; ctx.beginPath(); ctx.ellipse(x, y, w, 9, 0, 0, 7); ctx.fill();
    ctx.shadowBlur = 0; ctx.fillStyle = '#fff6c0'; ctx.fillRect(x - w * 0.3, y - 5, Math.max(1, w * 0.3), 4);
    ctx.restore();
  }
  function drawZapper(ctx, x1, y1, x2, y2, t, col) {
    ctx.save();
    ctx.strokeStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 16; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x1, y1);
    const n = 10;
    for (let i = 1; i < n; i++) { const k = i / n; ctx.lineTo(x1 + (x2 - x1) * k + Math.sin(t * 50 + i * 7) * 5, y1 + (y2 - y1) * k + Math.cos(t * 43 + i * 5) * 5); }
    ctx.lineTo(x2, y2); ctx.stroke();
    ctx.lineWidth = 7; ctx.globalAlpha = 0.25; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.globalAlpha = 1; ctx.shadowBlur = 0;
    for (const [x, y] of [[x1, y1], [x2, y2]]) { ctx.fillStyle = '#4a4a6a'; ctx.beginPath(); ctx.arc(x, y, 10, 0, 7); ctx.fill(); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill(); }
    ctx.restore();
  }

  function cover(ctx, w, h, t) {
    ctx.save(); ctx.scale(w / 320, h / 200);
    const g = ctx.createLinearGradient(0, 0, 0, 200); g.addColorStop(0, '#0a1020'); g.addColorStop(1, '#16233a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 320, 200);
    ctx.fillStyle = '#1a2a44'; for (let i = 0; i < 8; i++) ctx.fillRect(((i * 50 - t * 80) % 400 + 400) % 400 - 40, 40, 20, 140);
    ctx.fillStyle = '#2a3a5a'; ctx.fillRect(0, 182, 320, 18);
    const zx = ((200 - t * 90) % 360 + 360) % 360;
    drawZapper(ctx, zx, 50, zx + 30, 120, t, '#ffe94a');
    for (let i = 0; i < 6; i++) drawCoin(ctx, ((140 + i * 22 - t * 90) % 360 + 360) % 360, 140 + Math.sin(i) * 10, t);
    const y = 100 + Math.sin(t * 2) * 30;
    for (let i = 0; i < 10; i++) { ctx.fillStyle = 'hsl(' + (25 + i * 3) + ',100%,60%)'; ctx.globalAlpha = 1 - i / 10; ctx.beginPath(); ctx.arc(80 - 10 - i * 7, y + 10 + Math.sin(t * 20 + i) * 2, 5 - i * 0.3, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1;
    ctx.save(); ctx.scale(0.9, 0.9); drawRunner(ctx, 80 / 0.9, y / 0.9, t, { vy: -200 }); ctx.restore();
    RG.text(ctx, 'ASTRO KAÇIŞ', 128, 22, { size: 25, color: '#00f0ff', glow: '#00f0ff' });
    ctx.restore();
  }

  /* ---------------- Oyun ---------------- */
  function create(host) {
    const mode = String(host.mode || 'kos');
    const S = () => host.load();
    const up = (id) => (S().up || {})[id] || 0;
    let scene = mode === 'dukkan' ? 'shop' : 'play';
    let shopSel = 0;
    const parts = new RG.Particles();
    const floats = [];
    let time = 0, shake = 0;

    // pointer
    const cv = host.canvas;
    let ptrHold = false, ptrTap = false;
    const pd = (e) => { ptrHold = true; ptrTap = true; if (e.pointerType !== 'mouse') e.preventDefault(); };
    const pu = () => { ptrHold = false; };
    cv.addEventListener('pointerdown', pd); window.addEventListener('pointerup', pu); window.addEventListener('pointercancel', pu);

    // görevler
    function ensureMissions() {
      const s = S();
      let ms = s.missions;
      const rank = s.rank || 1;
      if (!ms || ms.length !== 3) {
        ms = [];
        const pool = MISSION_POOL.slice();
        for (let i = 0; i < 3; i++) {
          const m = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
          ms.push({ id: m.id, n: m.base + m.step * (rank - 1) + Math.floor(Math.random() * 2) * m.step, done: false });
        }
        host.save({ missions: ms, rank });
      }
      return ms;
    }
    let missions = ensureMissions().map((m) => Object.assign({}, m));
    const mtxt = (m) => MISSION_POOL.find((p) => p.id === m.id).txt(m.n);

    // koşu durumu
    let y, vy, camX, speed, dist, coins, state, stateT, zoneIdx, obs, coinsArr, pows, nextX, lasers, missiles;
    let eff, shield, revives, runStats, trail, nearCD, lastCoinDist, floorDist, laserT, missileT, zoneBanner;
    function resetRun() {
      y = FLOOR - 16; vy = 0; camX = 0; speed = 300; dist = 0; coins = 0;
      state = 'ready'; stateT = 0; zoneIdx = 0; obs = []; coinsArr = []; pows = []; nextX = 900; lasers = []; missiles = [];
      eff = {}; shield = up('shield') > 0; revives = 0;
      runStats = { near: 0, missile: 0, pow: 0, gates: 0, shieldbreak: 0 };
      trail = []; nearCD = 0; lastCoinDist = 0; floorDist = 0; laserT = 18; missileT = 9; zoneBanner = 2.5;
    }
    resetRun();
    const trailDef = () => TRAILS.find((x) => x.id === (S().trail || 'klasik')) || TRAILS[0];
    let TR = trailDef();

    const holding = () => host.down('Space') || host.down('ArrowUp') || host.down('KeyW') || ptrHold;

    /* ---------- üretici ---------- */
    function spawnChunk() {
      const d = dist;
      const gap = Math.max(260, 520 - d * 0.04);
      const r = Math.random();
      const roll = (p) => Math.random() < p;
      let w = 0;
      if (r < 0.34) { // kiriş
        const len = RG.rand(110, 210), ang = RG.pick([0, Math.PI / 2, Math.PI / 4, -Math.PI / 4]);
        let cy = RG.rand(CEIL + 60, FLOOR - 60);
        if (ang === Math.PI / 2 && roll(0.45)) cy = roll(0.5) ? FLOOR - len / 2 - 6 : CEIL + len / 2 + 6;
        const rot = d > 900 && roll(0.35) ? RG.rand(1.2, 2.4) * (roll(0.5) ? 1 : -1) : 0;
        obs.push({ t: 'zap', x: nextX, y: cy, len, ang, rot, col: rot ? '#ff2bd6' : '#ffe94a', near: false });
        if (roll(0.6)) coinLine(nextX - 120, cy + (cy > 270 ? -110 : 110), 6, 0);
        w = 160;
      } else if (r < 0.52 && d > 250) { // geçit
        const gh = Math.max(120, 220 - d * 0.012), gy = RG.rand(CEIL + 20, FLOOR - 20 - gh);
        const mv = d > 1500 && roll(0.4) ? RG.rand(40, 90) : 0;
        obs.push({ t: 'gate', x: nextX, w: 60, gy, gh, mv, ph: Math.random() * 6, passed: false });
        coinLine(nextX - 40, gy + gh / 2, 7, 0);
        w = 120;
      } else if (r < 0.66 && d > 500) { // çift kiriş
        const cy = RG.rand(CEIL + 90, FLOOR - 90);
        obs.push({ t: 'zap', x: nextX, y: cy - 110, len: 140, ang: 0, rot: 0, col: '#ffe94a' });
        obs.push({ t: 'zap', x: nextX + 220, y: cy + 110, len: 140, ang: 0, rot: 0, col: '#ffe94a' });
        coinWave(nextX - 80, cy, 14);
        w = 380;
      } else { // altın deseni
        const sh = Math.floor(Math.random() * 3);
        const cy = RG.rand(CEIL + 80, FLOOR - 80);
        if (sh === 0) coinWave(nextX, cy, 16);
        else if (sh === 1) { for (let i = 0; i < 4; i++) coinLine(nextX, cy - 45 + i * 30, 8, 0); }
        else { for (let i = 0; i < 7; i++) { coinsArr.push({ x: nextX + i * 26, y: cy - i * 14 }); coinsArr.push({ x: nextX + i * 26, y: cy + i * 14 }); } }
        w = 260;
      }
      // güçlendirme
      if (Math.random() < 0.06 + up('luck') * 0.03) pows.push({ x: nextX + w / 2, y: RG.rand(CEIL + 50, FLOOR - 50), type: RG.pick(Object.keys(POW)), ph: Math.random() * 6 });
      nextX += w + gap * RG.rand(0.8, 1.25);
    }
    function coinLine(x, y0, n, dy) { for (let i = 0; i < n; i++) coinsArr.push({ x: x + i * 26, y: RG.clamp(y0 + i * dy, CEIL + 12, FLOOR - 12) }); }
    function coinWave(x, y0, n) { for (let i = 0; i < n; i++) coinsArr.push({ x: x + i * 26, y: RG.clamp(y0 + Math.sin(i * 0.6) * 60, CEIL + 12, FLOOR - 12) }); }

    function zapEnds(o) {
      const a = o.ang, sx = o.x - camX + PX - PX; // dünya -> ekran: x - camX
      const cx = o.x - camX, hx = Math.cos(a) * o.len / 2, hy = Math.sin(a) * o.len / 2;
      void sx;
      return [cx - hx, o.y - hy, cx + hx, o.y + hy];
    }
    function segDist(px, py, x1, y1, x2, y2) {
      const dx = x2 - x1, dy = y2 - y1, l = dx * dx + dy * dy;
      let k = l ? ((px - x1) * dx + (py - y1) * dy) / l : 0;
      k = RG.clamp(k, 0, 1);
      return Math.hypot(px - (x1 + dx * k), py - (y1 + dy * k));
    }

    function hurt(src) {
      if (eff.jet) return false;
      if (shield) {
        shield = false; runStats.shieldbreak++; host.sfx('zap'); shake = 10;
        parts.burst(PX, y, { n: 30, color: ['#b26bff', '#fff'], speed: 280 });
        eff.inv = 1.2;
        return false;
      }
      if (eff.inv) return false;
      host.sfx('die'); shake = 20;
      parts.burst(PX, y, { n: 50, color: ['#ff8a1f', '#fff', '#ffe94a'], speed: 340, life: 1 });
      state = 'dead'; stateT = 0; deadBy = src;
      return true;
    }
    let deadBy = '';

    function addCoin(n) {
      const v = n * (eff.x2 ? 2 : 1) * (1 + up('coin') * 0.2);
      coins += v;
      lastCoinDist = dist;
    }
    function rankMult() { return 1 + ((S().rank || 1) - 1) * 0.25; }

    function checkMissions() {
      let changed = false;
      for (const m of missions) {
        if (m.done) continue;
        let v = 0;
        switch (m.id) {
          case 'coins': v = coins; break;
          case 'dist': v = dist; break;
          case 'near': v = runStats.near; break;
          case 'nocoin': v = dist - lastCoinDist; break;
          case 'missile': v = runStats.missile; break;
          case 'pow': v = runStats.pow; break;
          case 'gates': v = runStats.gates; break;
          case 'total': v = (S().totalCoins || 0) + coins; break;
          case 'floor': v = floorDist; break;
          case 'shieldbreak': v = runStats.shieldbreak; break;
        }
        if (v >= m.n) {
          m.done = true; changed = true;
          host.sfx('powerup');
          floats.push({ x: 480, y: 120, txt: '✔ GÖREV: ' + mtxt(m), col: '#39ff88', t: 0, big: true });
        }
      }
      if (changed) {
        const s = S();
        host.save({ missions: missions.map((m) => Object.assign({}, m)) });
        if (missions.every((m) => m.done)) {
          host.save({ rank: (s.rank || 1) + 1, missions: null, coins: (s.coins || 0) + 100 * (s.rank || 1) });
          floats.push({ x: 480, y: 160, txt: 'RÜTBE ATLADIN! ' + ((s.rank || 1) + 1) + '. RÜTBE  +' + 100 * (s.rank || 1) + ' altın', col: '#ffcf3a', t: 0, big: true });
          host.sfx('win');
          missions = ensureMissions().map((m) => Object.assign({}, m));
        }
      }
    }

    function endRun() {
      const s = S();
      const score = Math.floor(dist * rankMult() + coins * 2);
      const rec = Math.floor(dist) > (s.best || 0);
      host.save({ coins: (s.coins || 0) + Math.floor(coins), totalCoins: (s.totalCoins || 0) + Math.floor(coins), best: Math.max(s.best || 0, Math.floor(dist)), bestScore: Math.max(s.bestScore || 0, score), runs: (s.runs || 0) + 1 });
      result = { score, rec };
      state = 'over'; stateT = 0;
      host.sfx(rec ? 'win' : 'lose');
    }
    let result = null;

    /* ---------- güncelleme ---------- */
    function update(dt) {
      time += dt;
      parts.update(dt);
      if (shake > 0) shake = Math.max(0, shake - 40 * dt);
      for (let i = floats.length - 1; i >= 0; i--) { const f = floats[i]; f.t += dt; f.y -= (f.big ? 10 : 30) * dt; if (f.t > (f.big ? 2.6 : 1.2)) floats.splice(i, 1); }
      const tap = ptrTap; ptrTap = false;
      if (scene === 'shop') return updateShop(tap);
      stateT += dt;
      if (state === 'ready') {
        if (host.hit('Space') || host.hit('Enter') || host.hit('ArrowUp') || tap) { state = 'play'; host.sfx('whoosh'); }
        trailUpdate(dt, false);
        return;
      }
      if (state === 'dead') {
        // düşme animasyonu
        vy += 1400 * dt; y = Math.min(FLOOR - 10, y + vy * dt);
        speed = Math.max(0, speed - 600 * dt); camX += speed * dt;
        if (stateT > 1.2) {
          const lifeTokens = S().revive || 0;
          if (lifeTokens > 0 && revives === 0) { state = 'revive'; stateT = 0; }
          else endRun();
        }
        return;
      }
      if (state === 'revive') {
        if (host.hit('Space') || host.hit('Enter') || tap) {
          const s = S(); host.save({ revive: (s.revive || 1) - 1 });
          revives++; state = 'play'; eff.inv = 2.5; vy = -300; y = 270; speed = Math.max(300, speed); host.sfx('powerup');
          obs = obs.filter((o) => o.x - camX > 700); missiles = []; lasers = [];
        } else if (host.hit('KeyN') || stateT > 5) endRun();
        return;
      }
      if (state === 'over') {
        if (stateT > 1 && (host.hit('Space') || host.hit('Enter') || tap)) { resetRun(); missions = ensureMissions().map((m) => Object.assign({}, m)); TR = trailDef(); }
        return;
      }
      // fizik
      const hold = holding();
      if (eff.jet) { y += (270 - y) * Math.min(1, dt * 3); vy = 0; }
      else {
        vy += (hold ? -1700 : 1250) * dt;
        vy = RG.clamp(vy, -480, 620);
        y += vy * dt;
      }
      let ground = false;
      if (y > FLOOR - 16) { y = FLOOR - 16; if (vy > 300) { host.sfx('kick'); parts.burst(PX, FLOOR, { n: 6, color: '#8a8aaa', speed: 100, angle: -Math.PI / 2, spread: 1.2 }); } vy = 0; ground = true; }
      if (y < CEIL + 22) { y = CEIL + 22; vy = Math.max(0, vy); }
      const tgt = Math.min(780, 300 + dist * 0.12);
      speed += (tgt - speed) * dt;
      const spd = speed * (eff.jet ? 1.8 : 1);
      camX += spd * dt;
      const dm = spd * dt / 16;
      dist += dm;
      if (ground) floorDist += dm;
      trailUpdate(dt, hold || eff.jet);
      for (const k in eff) { eff[k] -= dt; if (eff[k] <= 0) delete eff[k]; }
      // bölge
      const zi = Math.floor(dist / 1000) % ZONES.length;
      if (zi !== zoneIdx) { zoneIdx = zi; zoneBanner = 2.5; host.sfx('powerup'); }
      if (zoneBanner > 0) zoneBanner -= dt;
      // üretim
      while (nextX < camX + W + 200) spawnChunk();
      // engeller
      const magnet = eff.magnet > 0;
      for (let i = obs.length - 1; i >= 0; i--) {
        const o = obs[i];
        const sx = o.x - camX;
        if (sx < -300) { obs.splice(i, 1); continue; }
        if (o.t === 'zap') {
          if (o.rot) o.ang += o.rot * dt;
          const [x1, y1, x2, y2] = zapEnds(o);
          const d = segDist(PX, y, x1, y1, x2, y2);
          if (eff.jet && d < PR + 20) { obs.splice(i, 1); host.sfx('explosion'); parts.burst(sx, o.y, { n: 30, color: [o.col, '#fff'], speed: 300 }); continue; }
          if (d < PR + 5) { if (hurt('Elektrik kirişi')) return; }
          else if (d < PR + 34 && !o.near && nearCD <= 0 && Math.max(x1, x2) < PX + 10) { o.near = true; runStats.near++; nearCD = 0.4; floats.push({ x: PX, y: y - 30, txt: 'SIYRIK! +5', col: '#00f0ff', t: 0 }); addCoin(5); }
        } else if (o.t === 'gate') {
          const off = o.mv ? Math.sin(time * 1.6 + o.ph) * o.mv : 0;
          const gy = RG.clamp(o.gy + off, CEIL + 10, FLOOR - 10 - o.gh);
          o.cy = gy;
          if (PX + PR > sx && PX - PR < sx + o.w) {
            if (y - PR < gy || y + PR > gy + o.gh) {
              if (eff.jet) { obs.splice(i, 1); host.sfx('explosion'); shake = 8; parts.burst(sx + 30, y, { n: 30, color: ['#6a6a8a', '#fff'] }); continue; }
              if (hurt('Geçit duvarı')) return;
            }
          }
          if (!o.passed && sx + o.w < PX - PR) { o.passed = true; runStats.gates++; host.sfx('click'); }
        }
      }
      if (nearCD > 0) nearCD -= dt;
      // altınlar
      for (let i = coinsArr.length - 1; i >= 0; i--) {
        const c = coinsArr[i];
        let sx = c.x - camX;
        if (sx < -40) { coinsArr.splice(i, 1); continue; }
        if (magnet && Math.abs(sx - PX) < 260 + up('magnet') * 20) { c.x += (camX + PX - c.x) * Math.min(1, dt * 7); c.y += (y - c.y) * Math.min(1, dt * 7); sx = c.x - camX; }
        if (Math.abs(sx - PX) < 22 && Math.abs(c.y - y) < 24) {
          coinsArr.splice(i, 1); addCoin(1); host.sfx('coin');
          parts.burst(sx, c.y, { n: 4, color: '#ffcf3a', speed: 80, life: 0.3 });
        }
      }
      // güçler
      for (let i = pows.length - 1; i >= 0; i--) {
        const p = pows[i], sx = p.x - camX, py = p.y + Math.sin(time * 3 + p.ph) * 20;
        if (sx < -40) { pows.splice(i, 1); continue; }
        if (Math.abs(sx - PX) < 28 && Math.abs(py - y) < 28) {
          pows.splice(i, 1); runStats.pow++; host.sfx('powerup');
          const P = POW[p.type];
          floats.push({ x: PX + 40, y: y - 20, txt: P.name, col: P.col, t: 0 });
          if (p.type === 'shield') shield = true;
          if (p.type === 'magnet') eff.magnet = 8 + up('magnet') * 3;
          if (p.type === 'jet') { eff.jet = 4 + up('jet') * 1.5; eff.inv = eff.jet + 1; }
          if (p.type === 'x2') eff.x2 = 10;
        }
      }
      // lazer duvarları
      laserT -= dt;
      if (laserT <= 0 && dist > 400) {
        laserT = Math.max(7, 16 - dist * 0.002) * RG.rand(0.8, 1.3);
        const n = dist > 2000 ? 2 : 1;
        const used = [];
        for (let i = 0; i < n; i++) {
          let ly; do { ly = RG.rand(CEIL + 40, FLOOR - 30); } while (used.some((u) => Math.abs(u - ly) < 120));
          used.push(ly);
          lasers.push({ y: ly, t: 0 });
        }
        host.sfx('zap');
      }
      for (let i = lasers.length - 1; i >= 0; i--) {
        const L = lasers[i]; L.t += dt;
        if (L.t > 1.4 && L.t < 2.4 && Math.abs(L.y - y) < PR + 6) { if (hurt('Lazer duvarı')) return; }
        if (L.t > 2.6) lasers.splice(i, 1);
      }
      // füzeler
      missileT -= dt;
      if (missileT <= 0 && dist > 300) {
        missileT = Math.max(3, 9 - dist * 0.0015) * RG.rand(0.7, 1.3);
        missiles.push({ y, warn: 1.3, x: W + 60, passed: false, homing: dist > 1200 && Math.random() < 0.5 });
      }
      for (let i = missiles.length - 1; i >= 0; i--) {
        const m = missiles[i];
        if (m.warn > 0) { m.warn -= dt; if (m.warn > 0.4 || m.homing) m.y += (y - m.y) * Math.min(1, dt * 4); if (m.warn <= 0) host.sfx('laser'); continue; }
        m.x -= (speed + 520) * dt;
        if (m.homing && m.x > PX + 120) m.y += (y - m.y) * Math.min(1, dt * 1.2);
        parts.burst(m.x + 18, m.y, { n: 1, color: ['#ff8a1f', '#888'], speed: 40, life: 0.4 });
        if (Math.abs(m.x - PX) < 22 && Math.abs(m.y - y) < 16) {
          missiles.splice(i, 1);
          if (eff.jet) { host.sfx('explosion'); parts.burst(m.x, m.y, { n: 20, color: ['#ff8a1f', '#fff'] }); continue; }
          if (hurt('Füze')) return;
          continue;
        }
        if (!m.passed && m.x < PX - 30) { m.passed = true; runStats.missile++; }
        if (m.x < -60) missiles.splice(i, 1);
      }
      checkMissions();
    }
    function trailUpdate(dt, on) {
      trail.unshift({ x: PX - 14, y: y + 10, on });
      if (trail.length > 22) trail.pop();
      for (const p of trail) p.x -= (state === 'play' ? speed : 60) * dt * 0.9;
    }
    function updateShop(tap) {
      const s = S();
      const n = TRAILS.length + UPG.length + 1;
      if (host.hit('ArrowDown') || host.hit('KeyS')) { shopSel = (shopSel + 1) % n; host.sfx('tick'); }
      if (host.hit('ArrowUp') || host.hit('KeyW')) { shopSel = (shopSel + n - 1) % n; host.sfx('tick'); }
      if (!(host.hit('Space') || host.hit('Enter'))) return;
      void tap;
      const coinsHave = s.coins || 0;
      if (shopSel < TRAILS.length) {
        const T = TRAILS[shopSel], owned = (s.trails || ['klasik']).slice();
        if (owned.indexOf(T.id) >= 0) { host.save({ trail: T.id }); host.sfx('click'); }
        else if (coinsHave >= T.cost) { owned.push(T.id); host.save({ trails: owned, trail: T.id, coins: coinsHave - T.cost }); host.sfx('powerup'); }
        else { host.sfx('hit'); shake = 5; }
      } else if (shopSel < TRAILS.length + UPG.length) {
        const u = UPG[shopSel - TRAILS.length], l = (s.up || {})[u.id] || 0;
        if (l >= u.cost.length || coinsHave < u.cost[l]) { host.sfx('hit'); shake = 5; return; }
        const ups = Object.assign({}, s.up || {}); ups[u.id] = l + 1;
        host.save({ up: ups, coins: coinsHave - u.cost[l] }); host.sfx('powerup');
      } else {
        if ((s.revive || 0) >= 3 || coinsHave < 250) { host.sfx('hit'); shake = 5; return; }
        host.save({ revive: (s.revive || 0) + 1, coins: coinsHave - 250 }); host.sfx('powerup');
      }
      TR = trailDef();
    }

    /* ---------- çizim ---------- */
    function draw(ctx) {
      ctx.save();
      if (shake > 0) ctx.translate(RG.rand(-shake, shake) * 0.5, RG.rand(-shake, shake) * 0.5);
      if (scene === 'shop') drawShop(ctx); else drawPlay(ctx);
      parts.draw(ctx);
      for (const f of floats) {
        ctx.globalAlpha = RG.clamp((f.big ? 2.6 : 1.2) - f.t, 0, 1);
        if (f.big) { ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(160, f.y - 16, 640, 32); }
        RG.text(ctx, f.txt, f.x, f.y, { size: f.big ? 16 : 13, color: f.col });
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    }
    function drawBg(ctx) {
      const Z = ZONES[zoneIdx];
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, Z.a); g.addColorStop(1, Z.b);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      const par = camX * 0.3;
      ctx.save();
      if (Z.deco === 'lab') {
        for (let i = 0; i < 12; i++) { const x = ((i * 120 - par) % 1440 + 1440) % 1440 - 120; ctx.fillStyle = '#1a2a44'; ctx.fillRect(x, CEIL, 40, FLOOR - CEIL); ctx.fillStyle = '#22385a'; ctx.fillRect(x + 6, CEIL, 4, FLOOR - CEIL); ctx.fillStyle = 'rgba(0,240,255,.25)'; ctx.fillRect(x + 50, 160 + (i % 3) * 80, 50, 30); }
      } else if (Z.deco === 'rock') {
        for (let i = 0; i < 40; i++) { ctx.fillStyle = 'rgba(255,255,255,' + ((i * 13) % 10) / 14 + ')'; ctx.fillRect(((i * 97 - camX * 0.05) % W + W) % W, (i * 53) % H, 2, 2); }
        for (let i = 0; i < 9; i++) { const x = ((i * 170 - par) % 1530 + 1530) % 1530 - 100, yy = 100 + (i * 71) % 300; ctx.fillStyle = '#3a2a2a'; ctx.beginPath(); ctx.arc(x, yy, 20 + (i % 3) * 12, 0, 7); ctx.fill(); ctx.fillStyle = '#5a3a2a'; ctx.beginPath(); ctx.arc(x - 6, yy - 6, 8, 0, 7); ctx.fill(); }
      } else if (Z.deco === 'crystal') {
        for (let i = 0; i < 14; i++) { const x = ((i * 110 - par) % 1540 + 1540) % 1540 - 100, h = 60 + (i * 37) % 90; ctx.fillStyle = i % 2 ? 'rgba(255,43,214,.3)' : 'rgba(178,107,255,.3)'; ctx.beginPath(); ctx.moveTo(x, FLOOR); ctx.lineTo(x + 18, FLOOR - h); ctx.lineTo(x + 36, FLOOR); ctx.fill(); ctx.beginPath(); ctx.moveTo(x + 50, CEIL); ctx.lineTo(x + 64, CEIL + h * 0.7); ctx.lineTo(x + 78, CEIL); ctx.fill(); }
      } else if (Z.deco === 'city') {
        for (let i = 0; i < 16; i++) { const x = ((i * 90 - par) % 1440 + 1440) % 1440 - 90, h = 120 + (i * 53) % 220; ctx.fillStyle = '#140a24'; ctx.fillRect(x, FLOOR - h, 70, h); for (let k = 0; k < h / 24; k++) { ctx.fillStyle = (i + k) % 3 ? 'rgba(57,255,136,.25)' : 'rgba(255,43,214,.3)'; ctx.fillRect(x + 10, FLOOR - h + 10 + k * 24, 50, 6); } }
      } else {
        const cx = 700 - (camX * 0.02) % 200, cy = 220;
        for (let i = 6; i > 0; i--) { ctx.strokeStyle = 'rgba(178,107,255,' + 0.08 * i + ')'; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(cx, cy, 40 + i * 30, 12 + i * 8, Math.sin(time * 0.2) * 0.2, 0, 7); ctx.stroke(); }
        ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(cx, cy, 40, 0, 7); ctx.fill();
      }
      ctx.restore();
      // zemin & tavan
      ctx.fillStyle = '#1a1a2e'; ctx.fillRect(0, FLOOR, W, H - FLOOR); ctx.fillRect(0, 0, W, CEIL);
      ctx.fillStyle = Z.acc; ctx.fillRect(0, FLOOR, W, 2); ctx.fillRect(0, CEIL - 2, W, 2);
      ctx.fillStyle = 'rgba(255,255,255,.08)';
      for (let i = 0; i < 20; i++) { const x = ((i * 60 - camX) % 1200 + 1200) % 1200 - 60; ctx.fillRect(x, FLOOR + 10, 30, 4); ctx.fillRect(x + 20, CEIL - 14, 30, 4); }
    }
    function drawPlay(ctx) {
      drawBg(ctx);
      const Z = ZONES[zoneIdx];
      // lazer duvarları
      for (const L of lasers) {
        if (L.t < 1.4) {
          ctx.strokeStyle = 'rgba(255,60,60,' + (0.25 + (Math.floor(L.t * 10) % 2) * 0.4) + ')'; ctx.lineWidth = 2; ctx.setLineDash([12, 10]);
          ctx.beginPath(); ctx.moveTo(30, L.y); ctx.lineTo(W - 30, L.y); ctx.stroke(); ctx.setLineDash([]);
          RG.text(ctx, '⚠', 20, L.y, { size: 18, color: '#ff3b3b' }); RG.text(ctx, '⚠', W - 20, L.y, { size: 18, color: '#ff3b3b' });
        } else if (L.t < 2.4) {
          ctx.save(); ctx.shadowColor = '#ff3b3b'; ctx.shadowBlur = 24; ctx.fillStyle = 'rgba(255,60,60,.85)'; ctx.fillRect(0, L.y - 10, W, 20); ctx.fillStyle = '#fff'; ctx.fillRect(0, L.y - 3, W, 6); ctx.restore();
        }
      }
      // engeller
      for (const o of obs) {
        const sx = o.x - camX;
        if (sx < -260 || sx > W + 260) continue;
        if (o.t === 'zap') { const [x1, y1, x2, y2] = zapEnds(o); drawZapper(ctx, x1, y1, x2, y2, time, o.col); }
        else if (o.t === 'gate') {
          const gy = o.cy != null ? o.cy : o.gy;
          for (const [yy, hh] of [[CEIL, gy - CEIL], [gy + o.gh, FLOOR - gy - o.gh]]) {
            const g = ctx.createLinearGradient(sx, 0, sx + o.w, 0); g.addColorStop(0, '#3a3a5a'); g.addColorStop(0.5, '#6a6a8a'); g.addColorStop(1, '#2a2a40');
            ctx.fillStyle = g; ctx.fillRect(sx, yy, o.w, hh);
            ctx.fillStyle = Z.acc; ctx.fillRect(sx - 4, yy === CEIL ? gy - 10 : yy, o.w + 8, 10);
            ctx.fillStyle = 'rgba(0,0,0,.3)'; for (let k = yy + 14; k < yy + hh - 10; k += 26) ctx.fillRect(sx + 8, k, o.w - 16, 4);
          }
        }
      }
      for (const c of coinsArr) { const sx = c.x - camX; if (sx > -20 && sx < W + 20) drawCoin(ctx, sx, c.y, time); }
      for (const p of pows) {
        const sx = p.x - camX, py = p.y + Math.sin(time * 3 + p.ph) * 20, P = POW[p.type];
        if (sx < -30 || sx > W + 30) continue;
        ctx.save(); ctx.shadowColor = P.col; ctx.shadowBlur = 18; ctx.strokeStyle = P.col; ctx.lineWidth = 3; ctx.fillStyle = 'rgba(255,255,255,.12)';
        ctx.beginPath(); ctx.arc(sx, py, 18, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore();
        RG.text(ctx, P.l, sx, py + 1, { size: 14, color: P.col });
      }
      // füzeler
      for (const m of missiles) {
        if (m.warn > 0) {
          const blink = Math.floor(m.warn * 10) % 2;
          ctx.fillStyle = blink ? '#ff3b3b' : '#ffe94a';
          ctx.beginPath(); ctx.moveTo(W - 14, m.y - 16); ctx.lineTo(W - 44, m.y); ctx.lineTo(W - 14, m.y + 16); ctx.fill();
          RG.text(ctx, '!', W - 24, m.y + 1, { size: 14, color: '#000', shadow: false });
        } else {
          ctx.save(); ctx.translate(m.x, m.y);
          ctx.fillStyle = '#c8c8d8'; ctx.fillRect(-14, -6, 32, 12);
          ctx.fillStyle = '#ff3b3b'; ctx.beginPath(); ctx.moveTo(-14, -6); ctx.lineTo(-26, 0); ctx.lineTo(-14, 6); ctx.fill();
          ctx.fillStyle = '#8a8aaa'; ctx.fillRect(12, -10, 6, 20);
          ctx.fillStyle = 'hsl(' + (30 + Math.random() * 20) + ',100%,60%)'; ctx.beginPath(); ctx.arc(22, 0, 5 + Math.random() * 3, 0, 7); ctx.fill();
          ctx.restore();
        }
      }
      // iz
      for (let i = trail.length - 1; i >= 0; i--) {
        const p = trail[i];
        if (!p.on) continue;
        ctx.globalAlpha = (1 - i / trail.length) * 0.9;
        ctx.fillStyle = TR.col(time, i);
        ctx.beginPath(); ctx.arc(p.x, p.y + Math.sin(time * 30 + i) * 2, Math.max(1, 7 - i * 0.3), 0, 7); ctx.fill();
      }
      ctx.globalAlpha = 1;
      {
        const blink = eff.inv > 0 && !eff.jet && Math.floor(time * 14) % 2;
        if (!blink) drawRunner(ctx, PX, y, time, { vy, ground: y >= FLOOR - 17 && state === 'play', col: eff.jet ? '#00f0ff' : null });
        if (shield) { ctx.strokeStyle = 'rgba(178,107,255,' + (0.6 + Math.sin(time * 6) * 0.3) + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(PX, y - 4, 26, 0, 7); ctx.stroke(); }
        if (eff.jet) { ctx.save(); ctx.shadowColor = '#00f0ff'; ctx.shadowBlur = 30; ctx.strokeStyle = '#00f0ff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(PX, y - 4, 30 + Math.sin(time * 20) * 3, 0, 7); ctx.stroke(); ctx.restore(); }
      }
      // HUD
      RG.text(ctx, Math.floor(dist) + ' m', 20, 24, { size: 22, color: '#fff', align: 'left' });
      RG.text(ctx, 'EN İYİ ' + Math.max(S().best || 0, Math.floor(dist)) + ' m', 170, 26, { size: 12, color: '#8f87bd', align: 'left' });
      RG.text(ctx, '● ' + Math.floor(coins), W - 20, 24, { size: 20, color: '#ffcf3a', align: 'right' });
      RG.text(ctx, 'RÜTBE ' + (S().rank || 1) + '  x' + rankMult().toFixed(2), W - 130, 26, { size: 12, color: '#00f0ff', align: 'right' });
      let ex = 480;
      for (const k of ['magnet', 'jet', 'x2']) if (eff[k]) { RG.text(ctx, POW[k].l + ' ' + Math.ceil(eff[k]), ex, 24, { size: 13, color: POW[k].col }); ex += 60; }
      if (zoneBanner > 0 && state === 'play') { ctx.globalAlpha = Math.min(1, zoneBanner); RG.text(ctx, ZONES[zoneIdx].name, 480, 110, { size: 30, color: Z.acc, glow: Z.acc }); RG.text(ctx, Math.floor(dist / 1000) * 1000 + ' m', 480, 142, { size: 14, color: '#fff' }); ctx.globalAlpha = 1; }
      if (state === 'ready') drawMissionsPanel(ctx, 'TUT: YÜKSEL  •  BIRAK: DÜŞ', 'Space / tık / dokun: başla');
      if (state === 'revive') {
        ctx.fillStyle = 'rgba(0,0,0,.65)'; ctx.fillRect(0, 0, W, H);
        RG.text(ctx, 'HAYAT KURTARICI KULLAN?', 480, 220, { size: 32, color: '#39ff88', glow: '#39ff88' });
        RG.text(ctx, 'Elinde ' + (S().revive || 0) + ' adet  •  Space / dokun: evet  •  N: hayır  (' + Math.ceil(5 - stateT) + ')', 480, 270, { size: 15, color: '#fff' });
      }
      if (state === 'over') {
        ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(0, 0, W, H);
        RG.text(ctx, deadBy ? deadBy.toLocaleUpperCase('tr') + '!' : 'KAZA!', 480, 70, { size: 18, color: '#ff6a6a' });
        RG.text(ctx, Math.floor(dist) + ' m' + (result.rec ? '  •  YENİ REKOR!' : ''), 480, 110, { size: 36, color: result.rec ? '#ffe94a' : '#fff', glow: result.rec ? '#ffe94a' : null });
        RG.text(ctx, 'Puan ' + result.score + '  •  +' + Math.floor(coins) + ' altın  •  Toplam ' + (S().coins || 0), 480, 148, { size: 15, color: '#ffcf3a' });
        drawMissionsPanel(ctx, null, stateT > 1 ? 'Space / tık: tekrar koş   •   ☰ Mod: Dükkan' : '');
      }
    }
    function drawMissionsPanel(ctx, head, foot) {
      const y0 = 190;
      ctx.fillStyle = 'rgba(5,3,15,.85)'; ctx.fillRect(220, y0, 520, 200);
      ctx.strokeStyle = '#00f0ff'; ctx.lineWidth = 2; ctx.strokeRect(220, y0, 520, 200);
      RG.text(ctx, head || 'GÖREVLER', 480, y0 + 22, { size: 16, color: '#00f0ff' });
      RG.text(ctx, 'Rütbe ' + (S().rank || 1) + ' • üçünü bitir, rütbe atla (puan çarpanı +0.25)', 480, y0 + 46, { size: 11, color: '#8f87bd', shadow: false });
      missions.forEach((m, i) => {
        RG.text(ctx, (m.done ? '✔ ' : '○ ') + mtxt(m), 250, y0 + 82 + i * 32, { size: 14, color: m.done ? '#39ff88' : '#fff', align: 'left' });
      });
      if (foot) RG.text(ctx, foot, 480, y0 + 182, { size: 13, color: '#ffe94a' });
    }
    function drawShop(ctx) {
      const s = S(), owned = s.trails || ['klasik'];
      zoneIdx = 0; drawBg(ctx);
      ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, 0, W, H);
      RG.text(ctx, 'DÜKKAN', 480, 30, { size: 28, color: '#ffcf3a', glow: '#ffcf3a' });
      RG.text(ctx, '● ' + (s.coins || 0) + ' altın   •   Rekor ' + (s.best || 0) + ' m   •   Rütbe ' + (s.rank || 1), 480, 58, { size: 13, color: '#cfc8ff' });
      let row = 0;
      const item = (label, sub, right, rcol, i, x, y, w) => {
        const sel = shopSel === i;
        if (RG.hot) RG.hot(x, y, w, 30, RG.pickOrPress(() => shopSel === i, () => { shopSel = i; host.sfx('tick'); }));
        ctx.fillStyle = sel ? '#1e1840' : 'rgba(15,12,34,.9)'; ctx.fillRect(x, y, w, 30);
        ctx.strokeStyle = sel ? '#ffcf3a' : '#2a2550'; ctx.lineWidth = sel ? 2.5 : 1; ctx.strokeRect(x, y, w, 30);
        RG.text(ctx, label, x + 12, y + 15, { size: 13, color: '#fff', align: 'left' });
        if (sub) RG.text(ctx, sub, x + 190, y + 15, { size: 10, color: '#8f87bd', align: 'left', shadow: false });
        RG.text(ctx, right, x + w - 10, y + 15, { size: 12, color: rcol, align: 'right' });
      };
      RG.text(ctx, 'JETPACK İZLERİ', 250, 84, { size: 12, color: '#00f0ff' });
      TRAILS.forEach((T, i) => {
        const has = owned.indexOf(T.id) >= 0, on = (s.trail || 'klasik') === T.id;
        const y = 96 + i * 36;
        item(T.name, null, on ? '✔' : has ? 'Sahip' : '● ' + T.cost, on ? '#39ff88' : has ? '#8f87bd' : (s.coins || 0) >= T.cost ? '#ffcf3a' : '#ff6a6a', row++, 60, y, 380);
        for (let k = 0; k < 10; k++) { ctx.fillStyle = T.col(time, k * 2); ctx.globalAlpha = 1 - k / 10; ctx.beginPath(); ctx.arc(300 - k * 9, y + 15, 6 - k * 0.4, 0, 7); ctx.fill(); }
        ctx.globalAlpha = 1;
      });
      RG.text(ctx, 'YÜKSELTMELER', 710, 84, { size: 12, color: '#00f0ff' });
      UPG.forEach((u, i) => {
        const l = (s.up || {})[u.id] || 0, max = l >= u.cost.length;
        item(u.name + ' ' + '■'.repeat(l) + '□'.repeat(u.cost.length - l), null, max ? 'TAMAM' : '● ' + u.cost[l], max ? '#39ff88' : (s.coins || 0) >= u.cost[l] ? '#ffcf3a' : '#ff6a6a', row++, 500, 96 + i * 36, 400);
      });
      item('Hayat Kurtarıcı (' + (s.revive || 0) + '/3)', null, (s.revive || 0) >= 3 ? 'DOLU' : '● 250', '#39ff88', row++, 500, 96 + UPG.length * 36, 400);
      const sel = shopSel < TRAILS.length ? null : shopSel < TRAILS.length + UPG.length ? UPG[shopSel - TRAILS.length].desc : 'Kaza yapınca bir kez kaldığın yerden devam et';
      RG.text(ctx, sel || 'İz rengi tamamen görseldir, havalı görünürsün', 480, 470, { size: 13, color: '#cfc8ff' });
      RG.text(ctx, '↑ ↓: seç   •   Space: satın al / kullan   •   ☰ Mod: koşuya dön', 480, H - 18, { size: 12, color: '#8f87bd' });
    }

    return {
      update, draw,
      destroy() {
        // koşu ortasında menüye / ana sayfaya dönülürse toplanan altınlar kaybolmasın
        if (state === 'play' || state === 'dead' || state === 'revive') { host.sfx = () => {}; endRun(); }
        cv.removeEventListener('pointerdown', pd); window.removeEventListener('pointerup', pu); window.removeEventListener('pointercancel', pu); },
    };
  }

  Portal.register('astro-kacis', {
    controls: [['Space / Tık (basılı)', 'Yüksel'], ['Bırak', 'Düş']],
    touch: (mode) => mode === 'dukkan' ? {
      tap: false,
      left: [[{ k: 'ArrowUp', l: '▲' }], [{ k: 'ArrowDown', l: '▼' }]],
      right: [[{ k: 'Space', l: 'AL', big: true, c: '#ffcf3a' }]],
    } : {
      tap: false,
      left: [[{ k: 'KeyN', l: 'HAYIR', c: '#8f87bd' }]],
      right: [[{ k: 'Space', l: 'UÇ', big: true, c: '#00f0ff' }]],
    },
    modes(save) {
      return [
        { id: 'kos', label: 'Koş', sub: 'Rekor ' + (save.best || 0) + ' m • Rütbe ' + (save.rank || 1) },
        { id: 'dukkan', label: 'Dükkan', sub: '● ' + (save.coins || 0) + ' altın' },
      ];
    },
    stat(save) { return save.best ? 'Rekor ' + save.best + ' m • Rütbe ' + (save.rank || 1) : ''; },
    cover, create,
  });
})();
