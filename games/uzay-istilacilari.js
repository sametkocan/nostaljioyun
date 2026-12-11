/* ==========================================================
   UZAY İSTİLACILARI  (1P dalga savunması)
   - ← → (A D): hareket  •  Space: ateş (basılı tut)  •  B / X: bomba
   - Sıra halinde inen filoyu siperlerin arkasından vur.
   - Bazı uzaylılar filodan kopup dalış yapar.
   - Bonus UFO: ara sıra geçer, vurursan puan + güçlendirme.
   - Her 5. dalgada güçlenen ANA GEMİ (boss): yaylım ateşi,
     tarama lazeri, yardımcı gemiler.
   - Güçlendirmeler: Çift atış, Üçlü yayılım, Hızlı ateş, Kalkan,
     Bomba, Siper onarımı, +1 can.
   - Hangar: kredilerle kalıcı yükseltmeler, 3 gemi.
   - Her bossu yenince kayıt noktası.
   ========================================================== */
(function () {
  'use strict';
  const W = 960, H = 540, PYS = 488, TOP = 40;
  // Uzaylı çizimleri (11x8, 2 kare) - özgün tasarımlar
  const SPR = {
    a: [['...X...X...', '....XXX....', '..XXXXXXX..', '.XX.XXX.XX.', 'XXXXXXXXXXX', 'X.XXXXXXX.X', 'X.X.....X.X', '..XX...XX..'],
      ['...X...X...', 'X...XXX...X', 'X.XXXXXXX.X', 'XXX.XXX.XXX', 'XXXXXXXXXXX', '..XXXXXXX..', '..X.....X..', '.X.......X.']],
    b: [['....XXX....', '..XXXXXXX..', '.XXXXXXXXX.', 'XX..XXX..XX', 'XXXXXXXXXXX', '...XX.XX...', '..XX...XX..', 'XX.......XX'],
      ['....XXX....', '..XXXXXXX..', '.XXXXXXXXX.', 'XX..XXX..XX', 'XXXXXXXXXXX', '..XXX.XXX..', '.XX.....XX.', '..XX...XX..']],
    c: [['.....X.....', '....XXX....', '...XXXXX...', '..XX.X.XX..', '..XXXXXXX..', '....X.X....', '...X.X.X...', '..X.....X..'],
      ['.....X.....', '....XXX....', '...XXXXX...', '..XX.X.XX..', '..XXXXXXX..', '...X...X...', '....X.X....', '...X...X...']],
    d: [['..XXXXXXX..', '.X.XXXXX.X.', 'XXXXXXXXXXX', 'XX.XX.XX.XX', 'XXXXXXXXXXX', '.XXX...XXX.', 'XX.......XX', '.X.......X.'],
      ['..XXXXXXX..', '.X.XXXXX.X.', 'XXXXXXXXXXX', 'XX.XX.XX.XX', 'XXXXXXXXXXX', '.XXX...XXX.', '.XX.....XX.', 'X.........X']],
  };
  const KIND = {
    a: { col: '#ff2bd6', pts: 30, hp: 1 },
    b: { col: '#00f0ff', pts: 20, hp: 1 },
    c: { col: '#39ff88', pts: 10, hp: 1 },
    d: { col: '#ff8a1f', pts: 50, hp: 3 },
  };
  const POW = {
    double: { col: '#00f0ff', l: '2', name: 'ÇİFT ATIŞ' },
    spread: { col: '#ff2bd6', l: '3', name: 'ÜÇLÜ YAYILIM' },
    rapid: { col: '#ffe94a', l: 'H', name: 'HIZLI ATEŞ' },
    shield: { col: '#b26bff', l: 'K', name: 'KALKAN' },
    bomb: { col: '#ff3b3b', l: 'B', name: '+1 BOMBA' },
    repair: { col: '#39ff88', l: 'S', name: 'SİPER ONARIMI' },
    life: { col: '#ff5a7a', l: '♥', name: '+1 CAN' },
  };
  const SHIPS = [
    { id: 'simsek', name: 'Şimşek', desc: 'Dengeli', col: '#00f0ff', speed: 330, cd: 0.34, lives: 3, req: 0 },
    { id: 'kartal', name: 'Kartal', desc: 'Çok hızlı, seri ateş, 2 can', col: '#ffe94a', speed: 420, cd: 0.24, lives: 2, req: 10 },
    { id: 'titan', name: 'Titan', desc: 'Yavaş, 4 can, kalkanla başlar', col: '#ff8a1f', speed: 260, cd: 0.38, lives: 4, req: 20 },
  ];
  const UPG = [
    { id: 'rate', name: 'Ateş Hızı', desc: 'Atış arası %10 kısalır', cost: [80, 160, 280] },
    { id: 'gun', name: 'Başlangıç Silahı', desc: 'Çift atış, sonra üçlü ile başla', cost: [200, 450] },
    { id: 'life', name: 'Ekstra Can', desc: '+1 can', cost: [180, 400] },
    { id: 'bomb', name: 'Bomba Deposu', desc: 'Dalga başında +1 bomba', cost: [120, 260] },
    { id: 'bunker', name: 'Siper Mühendisi', desc: 'Siperler her dalgada onarılır', cost: [220] },
    { id: 'magnet', name: 'Çekim Işını', desc: 'Güçlendirmeler gemiye süzülür', cost: [150] },
  ];

  function drawSprite(ctx, rows, x, y, s, col) {
    ctx.fillStyle = col;
    for (let r = 0; r < rows.length; r++) {
      const row = rows[r];
      for (let c = 0; c < row.length; c++) if (row.charCodeAt(c) === 88) ctx.fillRect(x + c * s, y + r * s, s, s);
    }
  }
  function drawShip(ctx, x, y, col, t, s) {
    s = s || 1;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.shadowColor = col; ctx.shadowBlur = 14;
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(8, -4); ctx.lineTo(22, 6); ctx.lineTo(22, 12); ctx.lineTo(-22, 12); ctx.lineTo(-22, 6); ctx.lineTo(-8, -4); ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff'; ctx.fillRect(-3, -12, 6, 8);
    ctx.fillStyle = '#05030f'; ctx.fillRect(-14, 6, 6, 3); ctx.fillRect(8, 6, 6, 3);
    ctx.fillStyle = 'hsl(' + (20 + Math.sin(t * 30) * 20) + ',100%,60%)';
    ctx.fillRect(-10, 12, 5, 4 + Math.random() * 5); ctx.fillRect(5, 12, 5, 4 + Math.random() * 5);
    ctx.restore();
  }

  function cover(ctx, w, h, t) {
    ctx.save(); ctx.scale(w / 320, h / 200);
    ctx.fillStyle = '#03020c'; ctx.fillRect(0, 0, 320, 200);
    for (let i = 0; i < 50; i++) { ctx.fillStyle = 'rgba(255,255,255,' + ((i * 37) % 10) / 12 + ')'; ctx.fillRect((i * 73) % 320, (i * 41 + t * 20 * (1 + i % 3)) % 200, 1.5, 1.5); }
    const fr = Math.floor(t * 2) % 2;
    const ks = ['a', 'b', 'b', 'c'];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) drawSprite(ctx, SPR[ks[r]][fr], 60 + c * 30 + Math.sin(t) * 16, 48 + r * 20, 2, KIND[ks[r]].col);
    drawShip(ctx, 160 + Math.sin(t * 1.7) * 60, 176, '#00f0ff', t, 0.8);
    ctx.fillStyle = '#fff'; ctx.fillRect(160 + Math.sin(t * 1.7) * 60 - 1, 150 - (t * 200) % 90, 2, 8);
    RG.text(ctx, 'UZAY İSTİLACILARI', 124, 22, { size: 19, color: '#39ff88', glow: '#39ff88' });
    ctx.restore();
  }

  /* ---------------- Oyun ---------------- */
  function create(host) {
    const mstr = String(host.mode || 'yeni');
    const S = () => host.load();
    const up = (id) => (S().up || {})[id] || 0;
    let scene = mstr === 'hangar' ? 'hangar' : 'play';
    let hSel = 0;
    const startWave = mstr.indexOf('devam-') === 0 ? parseInt(mstr.slice(6), 10) || 1 : 1;
    const parts = new RG.Particles();
    const floats = [];
    const stars = [];
    for (let i = 0; i < 120; i++) stars.push({ x: Math.random() * W, y: Math.random() * H, s: Math.random() * 1.6 + 0.4, v: 10 + Math.random() * 50 });
    let time = 0, shake = 0;

    let ship = SHIPS.find((s) => s.id === S().ship) || SHIPS[0];
    if ((S().bestWave || 0) < ship.req) ship = SHIPS[0];
    let wave = startWave, score = 0, credits = 0, lives, bombs, gun, rapid, shieldHits, px, cd, inv;
    let aliens = [], fx = 0, fy = 0, fdir = 1, fstep = 0, animF = 0, animT = 0;
    let pb = [], eb = [], pows = [], ufo = null, ufoT = 12, boss = null, bunkers = [];
    let diveT = 4, state = 'intro', stateT = 0, waveKills = 0;

    function resetRun() {
      lives = ship.lives + up('life');
      gun = up('gun'); rapid = 0; shieldHits = ship.id === 'titan' ? 1 : 0;
      px = 480; cd = 0; inv = 0; score = 0; credits = 0; bombs = 1 + up('bomb');
      makeBunkers();
      setupWave();
    }
    function makeBunkers() {
      bunkers = [];
      for (let i = 0; i < 4; i++) {
        const bx = 140 + i * 200, cells = new Uint8Array(22 * 14);
        for (let r = 0; r < 14; r++) for (let c = 0; c < 22; c++) {
          let on = true;
          if (r < 3 && (c < 3 - r || c > 18 + r)) on = false;
          if (r > 8 && c > 6 && c < 15) on = false;
          cells[r * 22 + c] = on ? 2 : 0;
        }
        bunkers.push({ x: bx - 44, y: 410, cells });
      }
    }
    const isBossWave = () => wave % 5 === 0;
    function setupWave() {
      aliens = []; eb = []; pb = []; boss = null; waveKills = 0;
      fx = 120; fy = 70 + Math.min(80, (wave - 1) % 5 * 14); fdir = 1; fstep = 0;
      if (up('bunker') && wave > startWave) makeBunkers();
      if (isBossWave()) {
        const bi = wave / 5;
        boss = { x: 480, y: 120, hp: 60 + bi * 40, max: 60 + bi * 40, vx: 90, t: 0, atk: 2.2, pat: 0, beam: null, flash: 0, minionT: 6 };
        for (let c = 0; c < 6; c++) aliens.push(makeAlien('c', c * 2 + 2, 4));
      } else {
        const cols = Math.min(11, 7 + Math.floor(wave / 2)), rows = Math.min(5, 3 + Math.floor(wave / 3));
        const off = Math.floor((11 - cols) / 2);
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
          let k = r === 0 ? 'a' : r < 3 ? 'b' : 'c';
          if (wave >= 3 && r === 1 && (c + wave) % 3 === 0) k = 'd';
          if (wave >= 8 && r === 2 && c % 2 === 0) k = 'd';
          aliens.push(makeAlien(k, c + off, r));
        }
      }
      diveT = Math.max(1.4, 5 - wave * 0.25);
      if (wave > startWave) bombs = Math.max(bombs, 1 + up('bomb'));
      state = 'intro'; stateT = 0;
    }
    function makeAlien(k, c, r) { return { k, c, r, hp: KIND[k].hp + (k === 'd' ? Math.floor(wave / 6) : 0), dive: null, x: 0, y: 0, flash: 0 }; }
    function slotPos(a) { return [fx + a.c * 52, fy + a.r * 42]; }
    function formSpeed() {
      const alive = aliens.filter((a) => !a.dive).length || 1;
      const total = isBossWave() ? 6 : 40;
      return (28 + wave * 4) * (1 + (1 - Math.min(1, alive / total)) * 2.5);
    }

    function fire() {
      const base = ship.cd * Math.pow(0.9, up('rate'));
      cd = rapid > 0 ? base * 0.5 : base;
      const g = gun;
      const add = (x, vx) => pb.push({ x, y: PYS - 18, vx, vy: -620 });
      if (g === 0) add(px, 0);
      else if (g === 1) { add(px - 9, 0); add(px + 9, 0); }
      else { add(px, 0); add(px - 8, -150); add(px + 8, 150); }
      host.sfx('shoot');
    }
    function useBomb() {
      if (bombs <= 0) return;
      bombs--; host.sfx('explosion'); shake = 16;
      for (const b of eb) parts.burst(b.x, b.y, { n: 4, color: '#ff3b3b' });
      eb = [];
      flashScreen = 0.35;
      for (const a of aliens.slice()) hitAlien(a, 1);
      if (boss) hitBoss(boss.max * 0.08, boss.x, boss.y);
    }
    let flashScreen = 0;

    function hitAlien(a, d) {
      a.hp -= d; a.flash = 0.08;
      const [x, y] = a.dive ? [a.x, a.y] : slotPos(a);
      if (a.hp > 0) { host.sfx('hit'); return; }
      const i = aliens.indexOf(a);
      if (i < 0) return;
      aliens.splice(i, 1);
      waveKills++;
      const pts = KIND[a.k].pts * (a.dive ? 2 : 1);
      score += pts; credits += a.k === 'd' ? 3 : 1;
      if (a.dive) floats.push({ x, y, txt: '+' + pts, col: '#ffe94a', t: 0 });
      host.sfx('hit');
      parts.burst(x + 14, y + 10, { n: 16, color: [KIND[a.k].col, '#fff'], speed: 220, life: 0.6 });
      if (Math.random() < 0.04 + (a.k === 'd' ? 0.1 : 0)) dropPow(x + 14, y + 10);
    }
    function dropPow(x, y, type) {
      const keys = Object.keys(POW).filter((k) => !(k === 'life' && lives >= 5));
      const w = { double: 3, spread: 2, rapid: 3, shield: 2, bomb: 2, repair: 2, life: 1 };
      let tot = 0; for (const k of keys) tot += w[k];
      let r = Math.random() * tot, t = type || 'double';
      if (!type) for (const k of keys) { r -= w[k]; if (r <= 0) { t = k; break; } }
      pows.push({ x, y, type: t });
    }
    function takePow(p) {
      const P = POW[p.type];
      host.sfx('powerup'); score += 100;
      floats.push({ x: p.x, y: PYS - 30, txt: P.name, col: P.col, t: 0 });
      if (p.type === 'double') gun = Math.max(gun, 1);
      if (p.type === 'spread') gun = 2;
      if (p.type === 'rapid') rapid = 12;
      if (p.type === 'shield') shieldHits = Math.min(3, shieldHits + 1);
      if (p.type === 'bomb') bombs = Math.min(5, bombs + 1);
      if (p.type === 'repair') makeBunkers();
      if (p.type === 'life') lives++;
    }
    function hitBoss(d, x, y) {
      if (!boss) return;
      boss.hp -= d; boss.flash = 0.06;
      host.sfx('hit');
      parts.burst(x, y, { n: 6, color: ['#ff2bd6', '#fff'], speed: 160 });
      if (boss.hp <= 0) {
        host.sfx('explosion'); shake = 24;
        for (let i = 0; i < 8; i++) parts.burst(boss.x + RG.rand(-110, 110), boss.y + RG.rand(-40, 40), { n: 30, color: ['#fff', '#ff2bd6', '#ffcf3a', '#00f0ff'], speed: 420, life: 1.2 });
        const bonus = 3000 * (wave / 5);
        score += bonus; credits += 40 + wave * 2;
        floats.push({ x: boss.x, y: boss.y, txt: 'ANA GEMİ YOK EDİLDİ! +' + bonus, col: '#ffe94a', t: 0 });
        dropPow(boss.x - 40, boss.y, 'life'); dropPow(boss.x + 40, boss.y, 'spread');
        boss = null;
        const s = S();
        host.save({ cp: Math.max(s.cp || 1, wave + 1) });
      }
    }
    function playerHit() {
      if (inv > 0) return;
      if (shieldHits > 0) { shieldHits--; inv = 1; host.sfx('zap'); parts.burst(px, PYS, { n: 24, color: '#b26bff', speed: 240 }); return; }
      lives--; host.sfx('die'); shake = 18;
      parts.burst(px, PYS, { n: 50, color: [ship.col, '#fff', '#ff8a1f'], speed: 320, life: 1 });
      gun = Math.max(up('gun'), gun - 1); rapid = 0;
      eb = [];
      if (lives <= 0) { state = 'over'; stateT = 0; host.sfx('lose'); saveRun(); return; }
      state = 'respawn'; stateT = 0; inv = 2.5;
    }
    function saveRun() {
      const s = S();
      host.save({ credits: (s.credits || 0) + credits, best: Math.max(s.best || 0, score), bestWave: Math.max(s.bestWave || 0, wave) });
      runSaved = { credits, rec: score > (s.best || 0), newShip: SHIPS.find((sh) => sh.req > (s.bestWave || 0) && sh.req <= wave) };
      credits = 0;
    }
    let runSaved = null;

    function bunkerHit(x, y, big) {
      for (const b of bunkers) {
        const c = Math.floor((x - b.x) / 4), r = Math.floor((y - b.y) / 4);
        if (c < 0 || c >= 22 || r < 0 || r >= 14) continue;
        if (!b.cells[r * 22 + c]) continue;
        const rad = big ? 3 : 2;
        for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) {
          const cc = c + dx, rr = r + dy;
          if (cc < 0 || cc >= 22 || rr < 0 || rr >= 14) continue;
          if (dx * dx + dy * dy > rad * rad + (Math.random() < 0.5 ? 1 : 0)) continue;
          const k = rr * 22 + cc;
          if (b.cells[k]) b.cells[k]--;
        }
        parts.burst(x, y, { n: 4, color: '#39ff88', speed: 80, life: 0.3 });
        return true;
      }
      return false;
    }

    /* ---------------- Güncelleme ---------------- */
    function update(dt) {
      time += dt;
      parts.update(dt);
      for (const s of stars) { s.y += s.v * dt; if (s.y > H) { s.y = 0; s.x = Math.random() * W; } }
      if (shake > 0) shake = Math.max(0, shake - 40 * dt);
      if (flashScreen > 0) flashScreen -= dt;
      for (let i = floats.length - 1; i >= 0; i--) { const f = floats[i]; f.t += dt; f.y -= 28 * dt; if (f.t > 1.4) floats.splice(i, 1); }
      if (scene === 'hangar') return updateHangar();
      stateT += dt;
      if (state === 'over') {
        if (stateT > 1.2 && (host.hit('Space') || host.hit('Enter'))) host.setMode(mstr);
        return;
      }
      // hareket her durumda (ölüm hariç)
      if (state !== 'respawn' || stateT > 1) {
        const L = host.down('ArrowLeft') || host.down('KeyA'), R = host.down('ArrowRight') || host.down('KeyD');
        const ax = host.stick ? host.stick('ArrowLeft') : null;
        const vx = ax ? Math.max(-1, Math.min(1, ax.x * 1.25)) : (R ? 1 : 0) - (L ? 1 : 0);
        px = RG.clamp(px + vx * ship.speed * dt, 30, W - 30);
      }
      if (state === 'intro') { if (stateT > 1.8) state = 'play'; animate(dt); return; }
      if (state === 'clear') { animate(dt); updateBullets(dt); if (stateT > 2.2) { wave++; setupWave(); } return; }
      if (state === 'respawn' && stateT > 1) state = 'play';
      if (inv > 0) inv -= dt;
      if (rapid > 0) rapid -= dt;
      if (cd > 0) cd -= dt;
      if (state === 'play') {
        if (host.down('Space') && cd <= 0) fire();
        if (host.hit('KeyB') || host.hit('KeyX')) useBomb();
      }
      animate(dt);
      updateFormation(dt);
      updateBullets(dt);
      if (boss) updateBoss(dt);
      // UFO
      ufoT -= dt;
      if (!ufo && ufoT <= 0 && !boss) { const d = Math.random() < 0.5 ? 1 : -1; ufo = { x: d > 0 ? -40 : W + 40, vx: d * (140 + wave * 4) }; host.sfx('whoosh'); }
      if (ufo) { ufo.x += ufo.vx * dt; if (ufo.x < -60 || ufo.x > W + 60) { ufo = null; ufoT = RG.rand(14, 24); } }
      // güçlendirmeler
      for (let i = pows.length - 1; i >= 0; i--) {
        const p = pows[i];
        p.y += 110 * dt;
        if (up('magnet')) p.x += (px - p.x) * Math.min(1, dt * 2.5);
        if (Math.abs(p.x - px) < 28 && Math.abs(p.y - PYS) < 22) { pows.splice(i, 1); takePow(p); continue; }
        if (p.y > H + 20) pows.splice(i, 1);
      }
      if (state === 'play' && !aliens.length && !boss) { state = 'clear'; stateT = 0; host.sfx('win'); score += 500 + wave * 100; credits += 5; }
    }
    function animate(dt) { animT += dt; if (animT > Math.max(0.12, 0.6 - formSpeed() / 400)) { animT = 0; animF ^= 1; } for (const a of aliens) if (a.flash > 0) a.flash -= dt; }
    function updateFormation(dt) {
      const sp = formSpeed();
      fx += fdir * sp * dt;
      let minX = 1e9, maxX = -1e9, maxY = -1e9;
      for (const a of aliens) { if (a.dive) continue; const [x, y] = slotPos(a); minX = Math.min(minX, x); maxX = Math.max(maxX, x + 33); maxY = Math.max(maxY, y + 24); }
      if (minX < 20 && fdir < 0) { fdir = 1; fy += 16; }
      if (maxX > W - 20 && fdir > 0) { fdir = -1; fy += 16; }
      // siperleri ezip geçme / tabana ulaşma
      if (maxY > 410) for (const b of bunkers) for (let r = 0; r < 14; r++) if (b.y + r * 4 < maxY) for (let c = 0; c < 22; c++) b.cells[r * 22 + c] = 0;
      if (maxY > PYS - 20 && state === 'play') { playerHit(); fy = 70; }
      // ateş
      const rate = (0.5 + wave * 0.12) * (boss ? 0.4 : 1);
      if (Math.random() < rate * dt && aliens.length) {
        const cols = {};
        for (const a of aliens) if (!a.dive && (!cols[a.c] || cols[a.c].r < a.r)) cols[a.c] = a;
        const shooters = Object.values(cols);
        if (shooters.length) {
          const a = RG.pick(shooters), [x, y] = slotPos(a);
          eb.push({ x: x + 16, y: y + 26, vx: 0, vy: 200 + wave * 8, r: 4, k: a.k === 'a' ? 'zig' : 'n', t: 0 });
        }
      }
      // dalışlar
      diveT -= dt;
      if (diveT <= 0 && state === 'play') {
        diveT = Math.max(1.2, 4.5 - wave * 0.22) * RG.rand(0.7, 1.3);
        const cands = aliens.filter((a) => !a.dive);
        if (cands.length) {
          const a = RG.pick(cands), [x, y] = slotPos(a);
          a.dive = { ph: 0, t: 0, dir: x < 480 ? -1 : 1, shot: false, vx: 0 };
          a.x = x; a.y = y; host.sfx('whoosh');
        }
      }
      for (const a of aliens) {
        if (!a.dive) continue;
        const d = a.dive; d.t += dt;
        if (d.ph === 0) { // halka
          const ang = d.t * 4;
          a.x += Math.cos(ang) * 160 * d.dir * dt; a.y += (Math.sin(ang) * -160 + 40) * dt;
          if (d.t > 1.2) { d.ph = 1; d.t = 0; }
        } else if (d.ph === 1) { // oyuncuya dalış
          d.vx += ((px - 16) - a.x) * 3 * dt; d.vx = RG.clamp(d.vx, -260, 260);
          a.x += d.vx * dt; a.y += (230 + wave * 6) * dt;
          if (!d.shot && a.y > 220) { d.shot = true; eb.push({ x: a.x + 16, y: a.y + 24, vx: (px - a.x) * 0.6, vy: 300, r: 4, k: 'n', t: 0 }); }
          if (Math.abs(a.x + 16 - px) < 26 && Math.abs(a.y + 12 - PYS) < 20) { playerHit(); hitAlien(a, 99); }
          if (a.y > H + 30) { d.ph = 2; a.y = -40; }
        } else { // yerine dön
          const [sx, sy] = slotPos(a);
          a.x += (sx - a.x) * Math.min(1, dt * 3); a.y += (sy - a.y) * Math.min(1, dt * 3);
          if (Math.abs(sx - a.x) + Math.abs(sy - a.y) < 4) a.dive = null;
        }
      }
    }
    function updateBullets(dt) {
      for (let i = pb.length - 1; i >= 0; i--) {
        const b = pb[i];
        b.x += b.vx * dt; b.y += b.vy * dt;
        let hit = b.y < TOP;
        if (!hit && bunkerHit(b.x, b.y, false)) hit = true;
        if (!hit) for (const a of aliens) {
          const [x, y] = a.dive ? [a.x, a.y] : slotPos(a);
          if (b.x > x && b.x < x + 33 && b.y > y && b.y < y + 24) { hitAlien(a, 1); hit = true; break; }
        }
        if (!hit && ufo && Math.abs(b.x - ufo.x) < 30 && Math.abs(b.y - 58) < 12) {
          const v = RG.pick([100, 150, 200, 300, 500]);
          score += v; credits += 10; host.sfx('explosion'); shake = 8;
          parts.burst(ufo.x, 58, { n: 30, color: ['#ff3b3b', '#ffe94a', '#fff'], speed: 260 });
          floats.push({ x: ufo.x, y: 70, txt: 'UFO +' + v, col: '#ff3b3b', t: 0 });
          dropPow(ufo.x, 70);
          ufo = null; ufoT = RG.rand(14, 24); hit = true;
        }
        if (!hit && boss && Math.abs(b.x - boss.x) < 120 && Math.abs(b.y - boss.y) < 40) { hitBoss(1, b.x, b.y); hit = true; }
        if (!hit) for (const e of eb) if (Math.abs(e.x - b.x) < 6 && Math.abs(e.y - b.y) < 10) { e.dead = true; hit = true; parts.burst(b.x, b.y, { n: 6, color: '#fff' }); break; }
        if (hit) pb.splice(i, 1);
      }
      for (let i = eb.length - 1; i >= 0; i--) {
        const b = eb[i];
        b.t += dt;
        b.x += b.vx * dt + (b.k === 'zig' ? Math.cos(b.t * 14) * 90 * dt : 0); b.y += b.vy * dt;
        let gone = b.dead || b.y > H + 10 || b.x < -20 || b.x > W + 20;
        if (!gone && bunkerHit(b.x, b.y, true)) gone = true;
        if (!gone && state !== 'over' && Math.abs(b.x - px) < 20 && b.y > PYS - 16 && b.y < PYS + 14) { gone = true; playerHit(); }
        if (gone) eb.splice(i, 1);
      }
    }
    function updateBoss(dt) {
      const b = boss;
      b.t += dt; if (b.flash > 0) b.flash -= dt;
      const enr = b.hp < b.max * 0.4 ? 1.5 : 1;
      if (!b.beam) {
        b.x += b.vx * enr * dt;
        if (b.x < 140) b.vx = Math.abs(b.vx); if (b.x > W - 140) b.vx = -Math.abs(b.vx);
      }
      b.y = 120 + Math.sin(b.t) * 12;
      b.atk -= dt * enr;
      if (b.atk <= 0) {
        b.pat = (b.pat + 1) % 3;
        if (b.pat === 0) { for (let i = -3; i <= 3; i++) eb.push({ x: b.x, y: b.y + 40, vx: i * 70, vy: 230, r: 5, k: 'n', t: 0 }); host.sfx('laser'); b.atk = 2; }
        if (b.pat === 1) { b.beam = { t: 0, x: px }; b.atk = 3.5; host.sfx('zap'); }
        if (b.pat === 2) { for (let i = 0; i < 8; i++) eb.push({ x: b.x + RG.rand(-100, 100), y: b.y + 30, vx: 0, vy: 160 + i * 20, r: 4, k: 'zig', t: i * 0.2 }); b.atk = 2.2; }
      }
      if (b.beam) {
        b.beam.t += dt;
        if (b.beam.t < 1) b.beam.x += (px - b.beam.x) * dt * 2;
        if (b.beam.t > 1 && b.beam.t < 1.8) {
          if (Math.abs(px - b.beam.x) < 26) playerHit();
          if (Math.random() < 0.5) bunkerHit(b.beam.x + RG.rand(-12, 12), 410 + RG.rand(0, 56), true);
          shake = 3;
        }
        if (b.beam.t > 1.8) b.beam = null;
      }
      b.minionT -= dt;
      if (b.minionT <= 0) {
        b.minionT = 7;
        for (let c = 0; c < 4; c++) { const k = RG.pick(['b', 'c']); const a = makeAlien(k, RG.randInt(0, 12), 4); if (!aliens.some((o) => o.c === a.c && !o.dive)) aliens.push(a); }
      }
    }
    function updateHangar() {
      const s = S();
      const n = UPG.length + 2; // gemi satırı + yükseltmeler + başla
      if (host.hit('ArrowDown') || host.hit('KeyS')) { hSel = (hSel + 1) % n; host.sfx('tick'); }
      if (host.hit('ArrowUp') || host.hit('KeyW')) { hSel = (hSel + n - 1) % n; host.sfx('tick'); }
      if (hSel === 0 && (host.hit('ArrowLeft') || host.hit('ArrowRight') || host.hit('KeyA') || host.hit('KeyD'))) {
        const d = host.hit('ArrowLeft') || host.hit('KeyA') ? -1 : 1;
        let i = SHIPS.indexOf(ship);
        i = (i + d + SHIPS.length) % SHIPS.length;
        ship = SHIPS[i]; host.sfx('tick');
        if ((s.bestWave || 0) >= ship.req) host.save({ ship: ship.id });
      }
      if (host.hit('Space') || host.hit('Enter')) {
        if (hSel === 0 || hSel === n - 1) {
          if ((s.bestWave || 0) < ship.req) { host.sfx('hit'); shake = 5; return; }
          host.save({ ship: ship.id });
          scene = 'play'; host.sfx('powerup'); resetRun(); return;
        }
        const u = UPG[hSel - 1], l = (s.up || {})[u.id] || 0;
        if (l >= u.cost.length || (s.credits || 0) < u.cost[l]) { host.sfx('hit'); shake = 5; return; }
        const ups = Object.assign({}, s.up || {}); ups[u.id] = l + 1;
        host.save({ up: ups, credits: s.credits - u.cost[l] });
        host.sfx('powerup');
      }
    }

    /* ---------------- Çizim ---------------- */
    function draw(ctx) {
      ctx.save();
      if (shake > 0) ctx.translate(RG.rand(-shake, shake) * 0.5, RG.rand(-shake, shake) * 0.5);
      ctx.fillStyle = '#03020c'; ctx.fillRect(-10, -10, W + 20, H + 20);
      for (const s of stars) { ctx.fillStyle = 'rgba(200,210,255,' + s.s / 2.2 + ')'; ctx.fillRect(s.x, s.y, s.s, s.s); }
      if (scene === 'hangar') drawHangar(ctx); else drawPlay(ctx);
      parts.draw(ctx);
      for (const f of floats) { ctx.globalAlpha = RG.clamp(1.4 - f.t, 0, 1); RG.text(ctx, f.txt, f.x, f.y, { size: 14, color: f.col }); ctx.globalAlpha = 1; }
      if (flashScreen > 0) { ctx.fillStyle = 'rgba(255,255,255,' + flashScreen * 2 + ')'; ctx.fillRect(0, 0, W, H); }
      ctx.restore();
    }
    function drawPlay(ctx) {
      // siperler
      for (const b of bunkers) for (let r = 0; r < 14; r++) for (let c = 0; c < 22; c++) {
        const v = b.cells[r * 22 + c];
        if (!v) continue;
        ctx.fillStyle = v === 2 ? '#39ff88' : '#1f8f5a';
        ctx.fillRect(b.x + c * 4, b.y + r * 4, 4, 4);
      }
      // uzaylılar
      for (const a of aliens) {
        const [x, y] = a.dive ? [a.x, a.y] : slotPos(a);
        const col = a.flash > 0 ? '#fff' : KIND[a.k].col;
        ctx.save(); ctx.shadowColor = col; ctx.shadowBlur = 8;
        drawSprite(ctx, SPR[a.k][animF], x, y, 3, col);
        ctx.restore();
      }
      if (boss) drawBoss(ctx);
      if (ufo) {
        ctx.save(); ctx.translate(ufo.x, 58);
        ctx.shadowColor = '#ff3b3b'; ctx.shadowBlur = 16;
        ctx.fillStyle = '#ff3b3b'; ctx.beginPath(); ctx.ellipse(0, 0, 30, 9, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#ffb0b0'; ctx.beginPath(); ctx.ellipse(0, -6, 13, 9, 0, Math.PI, 0); ctx.fill();
        ctx.shadowBlur = 0;
        for (let i = -2; i <= 2; i++) { ctx.fillStyle = Math.floor(time * 8 + i) % 2 ? '#ffe94a' : '#fff'; ctx.fillRect(i * 10 - 2, -1, 4, 3); }
        ctx.restore();
      }
      // mermiler
      for (const b of pb) { ctx.save(); ctx.shadowColor = ship.col; ctx.shadowBlur = 10; ctx.fillStyle = '#fff'; ctx.fillRect(b.x - 1.5, b.y - 8, 3, 12); ctx.restore(); }
      for (const b of eb) {
        ctx.fillStyle = b.k === 'zig' ? '#ff2bd6' : '#ff6a3a';
        if (b.k === 'zig') { ctx.fillRect(b.x - 2, b.y - 6, 4, 4); ctx.fillRect(b.x, b.y - 2, 4, 4); ctx.fillRect(b.x - 2, b.y + 2, 4, 4); }
        else { ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fill(); }
      }
      for (const p of pows) {
        const P = POW[p.type];
        ctx.save(); ctx.shadowColor = P.col; ctx.shadowBlur = 12; ctx.strokeStyle = P.col; ctx.lineWidth = 2; ctx.fillStyle = 'rgba(5,3,15,.9)';
        ctx.beginPath(); ctx.moveTo(p.x, p.y - 13); ctx.lineTo(p.x + 13, p.y); ctx.lineTo(p.x, p.y + 13); ctx.lineTo(p.x - 13, p.y); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
        RG.text(ctx, P.l, p.x, p.y + 1, { size: 12, color: P.col, shadow: false });
      }
      // oyuncu
      if (state !== 'over' && !(state === 'respawn' && stateT < 1)) {
        if (!(inv > 0 && Math.floor(time * 12) % 2)) drawShip(ctx, px, PYS, ship.col, time);
        if (shieldHits > 0) { ctx.strokeStyle = 'rgba(178,107,255,' + (0.5 + Math.sin(time * 6) * 0.3) + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(px, PYS, 30, 0, 7); ctx.stroke(); }
      }
      // HUD
      ctx.fillStyle = 'rgba(5,3,15,.8)'; ctx.fillRect(0, 0, W, 34);
      ctx.fillStyle = '#39ff88'; ctx.fillRect(0, 34, W, 1);
      RG.text(ctx, 'DALGA ' + wave + (isBossWave() ? ' • ANA GEMİ' : ''), 14, 17, { size: 14, color: isBossWave() ? '#ff2bd6' : '#39ff88', align: 'left' });
      RG.text(ctx, 'PUAN ' + score, 400, 17, { size: 15, color: '#fff' });
      RG.text(ctx, 'REKOR ' + Math.max(S().best || 0, score), 580, 17, { size: 12, color: '#8f87bd' });
      RG.text(ctx, '♥'.repeat(Math.max(0, Math.min(lives, 6))) + '  ' + '✸'.repeat(bombs), W - 14, 17, { size: 14, color: '#ff5a7a', align: 'right' });
      ctx.fillStyle = 'rgba(5,3,15,.6)'; ctx.fillRect(0, H - 22, W, 22);
      const gunName = ['TEK', 'ÇİFT', 'ÜÇLÜ'][gun];
      RG.text(ctx, 'SİLAH: ' + gunName + (rapid > 0 ? ' • HIZLI ' + Math.ceil(rapid) : '') + (shieldHits ? ' • KALKAN x' + shieldHits : '') + '   •   KREDİ +' + credits, 480, H - 11, { size: 11, color: '#cfc8ff', shadow: false });
      if (state === 'intro') {
        ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(0, 220, W, 100);
        RG.text(ctx, isBossWave() ? '⚠ ANA GEMİ YAKLAŞIYOR ⚠' : 'DALGA ' + wave, 480, 258, { size: 34, color: isBossWave() ? '#ff2bd6' : '#39ff88', glow: isBossWave() ? '#ff2bd6' : '#39ff88' });
        RG.text(ctx, (RG.touchUI ? 'ATEŞ   •   BOMBA (' : 'Space: ateş   •   B / X: bomba (') + bombs + ')', 480, 296, { size: 14, color: '#fff' });
      }
      if (state === 'clear') RG.text(ctx, 'DALGA TEMİZLENDİ!', 480, 270, { size: 34, color: '#ffe94a', glow: '#ffe94a' });
      if (state === 'over') {
        ctx.fillStyle = 'rgba(0,0,0,.75)'; ctx.fillRect(0, 0, W, H);
        RG.text(ctx, 'DÜNYA İŞGAL EDİLDİ', 480, 180, { size: 40, color: '#ff3b3b', glow: '#ff3b3b' });
        RG.text(ctx, 'Puan ' + score + '   •   Dalga ' + wave + (runSaved && runSaved.rec ? '   •   YENİ REKOR!' : ''), 480, 240, { size: 17, color: '#fff' });
        RG.text(ctx, '+' + (runSaved ? runSaved.credits : 0) + ' kredi  •  Toplam ' + (S().credits || 0) + '  (☰ Mod → Hangar)', 480, 272, { size: 14, color: '#ffcf3a' });
        if (runSaved && runSaved.newShip) RG.text(ctx, 'YENİ GEMİ AÇILDI: ' + runSaved.newShip.name.toLocaleUpperCase('tr') + '!', 480, 304, { size: 16, color: '#00f0ff', glow: '#00f0ff' });
        if ((S().cp || 1) > 1) RG.text(ctx, 'Kayıt noktası: Dalga ' + S().cp + ' (☰ Mod menüsünden devam)', 480, 334, { size: 13, color: '#39ff88' });
        if (stateT > 1.2) RG.text(ctx, 'Space: tekrar', 480, 380, { size: 15, color: '#00f0ff' });
      }
    }
    function drawBoss(ctx) {
      const b = boss;
      if (b.beam) {
        const t = b.beam.t;
        if (t < 1) { ctx.strokeStyle = 'rgba(255,60,60,' + (0.3 + Math.floor(t * 12) % 2 * 0.4) + ')'; ctx.lineWidth = 2; ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.moveTo(b.beam.x, b.y + 40); ctx.lineTo(b.beam.x, H); ctx.stroke(); ctx.setLineDash([]); }
        else { ctx.save(); ctx.shadowColor = '#ff2bd6'; ctx.shadowBlur = 30; ctx.fillStyle = 'rgba(255,80,220,.85)'; ctx.fillRect(b.beam.x - 22, b.y + 30, 44, H); ctx.fillStyle = '#fff'; ctx.fillRect(b.beam.x - 7, b.y + 30, 14, H); ctx.restore(); }
      }
      ctx.save(); ctx.translate(b.x, b.y);
      const col = b.flash > 0 ? '#fff' : '#ff2bd6';
      ctx.shadowColor = '#ff2bd6'; ctx.shadowBlur = 26;
      ctx.fillStyle = '#2a0a30';
      ctx.beginPath(); ctx.moveTo(-130, 0); ctx.lineTo(-90, -34); ctx.lineTo(90, -34); ctx.lineTo(130, 0); ctx.lineTo(90, 34); ctx.lineTo(-90, 34); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.stroke();
      ctx.shadowBlur = 0;
      for (let i = -3; i <= 3; i++) { ctx.fillStyle = Math.floor(b.t * 6 + i) % 2 ? '#00f0ff' : '#ffe94a'; ctx.fillRect(i * 24 - 5, -24, 10, 6); }
      ctx.fillStyle = '#ff2bd6'; ctx.beginPath(); ctx.arc(0, 8, 16 + Math.sin(b.t * 8) * 2, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(RG.clamp((px - b.x) * 0.03, -8, 8), 8, 6, 0, 7); ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#1a1530'; ctx.fillRect(280, 44, 400, 10);
      ctx.fillStyle = b.hp < b.max * 0.4 ? '#ff3b3b' : '#ff2bd6'; ctx.fillRect(280, 44, 400 * Math.max(0, b.hp) / b.max, 10);
      RG.text(ctx, 'ANA GEMİ  ' + Math.ceil(b.hp) + ' / ' + b.max, 480, 64, { size: 11, color: '#fff' });
    }
    function drawHangar(ctx) {
      const s = S();
      RG.text(ctx, 'HANGAR', 480, 34, { size: 30, color: '#00f0ff', glow: '#00f0ff' });
      RG.text(ctx, 'Kredi: ' + (s.credits || 0) + '   •   En iyi dalga: ' + (s.bestWave || 0) + '   •   Rekor: ' + (s.best || 0), 480, 64, { size: 13, color: '#cfc8ff' });
      // gemiler
      const sel0 = hSel === 0;
      ctx.fillStyle = sel0 ? '#14183a' : '#0b0a20'; ctx.fillRect(130, 80, 700, 110);
      ctx.strokeStyle = sel0 ? '#00f0ff' : '#2a2550'; ctx.lineWidth = sel0 ? 3 : 1.5; ctx.strokeRect(130, 80, 700, 110);
      SHIPS.forEach((sh, i) => {
        const x = 250 + i * 230, open = (s.bestWave || 0) >= sh.req, on = sh === ship;
        if (RG.hot) RG.hot(x - 100, 84, 200, 102, () => {
          hSel = 0; ship = sh; host.sfx('tick');
          if ((S().bestWave || 0) >= sh.req) host.save({ ship: sh.id });
        });
        if (on) { ctx.strokeStyle = sh.col; ctx.lineWidth = 2; ctx.strokeRect(x - 100, 88, 200, 94); }
        drawShip(ctx, x, 120, open ? sh.col : '#3a3560', time, 1.1);
        RG.text(ctx, sh.name, x, 152, { size: 15, color: open ? '#fff' : '#5a5580' });
        RG.text(ctx, open ? sh.desc : '🔒 Dalga ' + sh.req + '\'ye ulaş', x, 172, { size: 10, color: open ? '#8f87bd' : '#ff8a1f', shadow: false });
      });
      UPG.forEach((u, i) => {
        const y = 200 + i * 44, l = (s.up || {})[u.id] || 0, max = l >= u.cost.length, sel = hSel === i + 1;
        if (RG.hot) RG.hot(130, y, 700, 38, RG.pickOrPress(() => hSel === i + 1, () => { hSel = i + 1; host.sfx('tick'); }));
        ctx.fillStyle = sel ? '#14183a' : '#0b0a20'; ctx.fillRect(130, y, 700, 38);
        ctx.strokeStyle = sel ? '#ffcf3a' : '#2a2550'; ctx.lineWidth = sel ? 3 : 1; ctx.strokeRect(130, y, 700, 38);
        RG.text(ctx, u.name, 148, y + 13, { size: 14, color: '#fff', align: 'left' });
        RG.text(ctx, u.desc, 148, y + 29, { size: 10, color: '#8f87bd', align: 'left', shadow: false });
        for (let k = 0; k < u.cost.length; k++) { ctx.fillStyle = k < l ? '#39ff88' : '#2a2550'; ctx.fillRect(560 + k * 20, y + 13, 14, 12); }
        RG.text(ctx, max ? 'TAMAM' : u.cost[l] + ' kredi', 812, y + 19, { size: 13, color: max ? '#39ff88' : (s.credits || 0) >= u.cost[l] ? '#ffcf3a' : '#ff6a6a', align: 'right' });
      });
      const selS = hSel === UPG.length + 1;
      if (RG.hot) RG.hot(380, 470, 200, 40, () => { hSel = UPG.length + 1; RG.press('Space'); });
      ctx.fillStyle = selS ? '#39ff88' : '#0b0a20'; ctx.fillRect(380, 470, 200, 40);
      ctx.strokeStyle = '#39ff88'; ctx.lineWidth = 2; ctx.strokeRect(380, 470, 200, 40);
      RG.text(ctx, 'GÖREVE BAŞLA', 480, 490, { size: 16, color: selS ? '#05030f' : '#39ff88', shadow: false });
      RG.text(ctx, '↑ ↓ seç  •  ← → gemi  •  Space: satın al / başla', 480, H - 12, { size: 11, color: '#8f87bd', shadow: false });
    }

    if (scene === 'play') resetRun();
    return { update, draw, destroy() {} };
  }

  Portal.register('uzay-istilacilari', {
    controls: [['← → / A D', 'Hareket'], ['Space', 'Ateş'], ['B / X', 'Bomba']],
    touch: () => ({
      tap: false,
      left: [[{ stick: ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'] }]],
      right: [[{ k: 'KeyB', l: 'BOMBA', c: '#ff3b3b' }], [{ k: 'Space', l: 'ATEŞ', big: true, c: '#39ff88' }]],
    }),
    modes(save) {
      const list = [
        { id: 'yeni', label: 'Yeni Oyun', sub: 'Dalga 1 • Rekor ' + (save.best || 0) },
        { id: 'hangar', label: 'Hangar', sub: 'Gemi seç, yükselt • ' + (save.credits || 0) + ' kredi' },
      ];
      if ((save.cp || 1) > 1) list.splice(1, 0, { id: 'devam-' + save.cp, label: 'Devam: Dalga ' + save.cp, sub: 'Son yenilen ana gemiden sonra' });
      return list;
    },
    stat(save) { return save.best ? 'Dalga ' + (save.bestWave || 0) + ' • Rekor ' + save.best : ''; },
    cover, create,
  });
})();
