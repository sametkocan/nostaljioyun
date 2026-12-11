/* ==========================================================
   OKÇULUK DÜELLOSU  (sıra tabanlı yay düellosu)
   Tepeli arazide iki okçu sırayla atış yapar. Açıyı ayarla, yayı ger,
   bırak. Her tur rüzgarın hızı ve yönü değişir. Kafa 45, gövde 28,
   bacak 16 hasar. Havadaki kuşu vurursan +20 can. Canı biten kaybeder.
   Bir önceki atışın izi soluk olarak görünür: ona göre düzelt.
   Tuşlar: 1P W/S açı, Space basılı tut = ger, bırak = at
           2P ↑/↓ açı, Enter basılı tut = ger, bırak = at
   Fare / dokunmatik: ekranda sürükle-bırak (sapan gibi geri çek).
   Modlar: Bota Karşı, 2 Oyuncu, 12 bölümlük Sefer (yıldızlı, kayıtlı).
   ========================================================== */
(function () {
  'use strict';
  const W = 960, H = 540, G = 520, VMAX = 1050, WINDA = 150, CHARGE = 1.15;
  const C1 = '#4fc3ff', C2 = '#ff7a4a';
  // Sefer: dist = okçular arası, wind = en yüksek rüzgar (0-1), trees, err = bot hata derecesi, hills = arazi engebesi
  const CAMP = [
    { n: 'Çayır', dist: 900, wind: 0.15, trees: 0, err: 9, hills: 50, sky: 0 },
    { n: 'Söğütlü Dere', dist: 1000, wind: 0.3, trees: 1, err: 8, hills: 70, sky: 0 },
    { n: 'Rüzgarlı Tepe', dist: 1050, wind: 0.6, trees: 0, err: 7.5, hills: 110, sky: 1 },
    { n: 'Çam Ormanı', dist: 1100, wind: 0.35, trees: 3, err: 7, hills: 80, sky: 0 },
    { n: 'İkiz Tepeler', dist: 1200, wind: 0.5, trees: 1, err: 6.5, hills: 150, sky: 1 },
    { n: 'Gün Batımı Vadisi', dist: 1250, wind: 0.55, trees: 2, err: 6, hills: 120, sky: 2 },
    { n: 'Fırtına Sırtı', dist: 1200, wind: 0.85, trees: 1, err: 5.5, hills: 130, sky: 3 },
    { n: 'Kayalık Geçit', dist: 1350, wind: 0.6, trees: 2, err: 5, hills: 170, sky: 1 },
    { n: 'Ay Işığı Ovası', dist: 1400, wind: 0.65, trees: 2, err: 4.5, hills: 100, sky: 4 },
    { n: 'Kartal Yuvası', dist: 1450, wind: 0.75, trees: 3, err: 4, hills: 190, sky: 2 },
    { n: 'Kasırga', dist: 1350, wind: 1, trees: 1, err: 3.5, hills: 140, sky: 3 },
    { n: 'Usta Okçu', dist: 1550, wind: 0.8, trees: 3, err: 3, hills: 180, sky: 4 },
  ];
  const SKIES = [
    ['#5ab0ff', '#bfe6ff', '#6fbf5a', '#3f8a3a'],
    ['#7a9ad8', '#e0e8ff', '#8ab86a', '#4a7a3a'],
    ['#3a2a6a', '#ff9a5a', '#a07a4a', '#5a4020'],
    ['#2a3040', '#7a8090', '#5a7a5a', '#2a4a2a'],
    ['#05081a', '#2a3a6a', '#3a4a5a', '#1a2a3a'],
  ];
  const stars = (n) => '★★★'.slice(0, n) + '☆☆☆'.slice(0, 3 - n);
  function twang(p) {
    const S = RG.sound; if (!S || !S.ac || S.muted) return;
    S.tone({ type: 'triangle', f0: 180 + p * 120, f1: 90, dur: 0.25, vol: 0.2 });
    S.noise({ dur: 0.12, f0: 1500, f1: 4000, vol: 0.12, filter: 'bandpass' });
  }
  function thunk() {
    const S = RG.sound; if (!S || !S.ac || S.muted) return;
    S.tone({ type: 'sine', f0: 140, f1: 60, dur: 0.12, vol: 0.3 }); S.noise({ dur: 0.06, f0: 900, vol: 0.2 });
  }

  function makeTerrain(cfg, seed) {
    let s = seed;
    const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const WW = cfg.dist + 500;
    const ph = [rnd() * 6, rnd() * 6, rnd() * 6], fr = [0.004 + rnd() * 0.002, 0.009 + rnd() * 0.004, 0.02 + rnd() * 0.01];
    const ax = [250, WW - 250];
    const base = (x) => 400 - Math.sin(x * fr[0] + ph[0]) * cfg.hills * 0.7 - Math.sin(x * fr[1] + ph[1]) * cfg.hills * 0.35 - Math.sin(x * fr[2] + ph[2]) * 12;
    const hs = [base(ax[0]), base(ax[1])].map((y) => Math.min(430, Math.max(260, y)));
    const hy = (x) => {
      let y = base(x);
      // okçuların durduğu yer düz ve biraz yüksek (tepe başı)
      for (let k = 0; k < 2; k++) {
        const d = Math.abs(x - ax[k]);
        if (d < 120) { const m = d < 40 ? 1 : 1 - (d - 40) / 80; y = RG.lerp(y, hs[k], m * m * (3 - 2 * m)); }
      }
      return Math.min(500, Math.max(180, y));
    };
    const trees = [];
    for (let i = 0; i < cfg.trees; i++) {
      const x = RG.lerp(ax[0] + 260, ax[1] - 260, cfg.trees === 1 ? 0.5 : i / (cfg.trees - 1)) + (rnd() - 0.5) * 80;
      trees.push({ x, y: hy(x), h: 130 + rnd() * 80, r: 46 + rnd() * 18 });
    }
    return { WW, ax, hy, trees };
  }

  function drawArcher(ctx, a, t) {
    ctx.save(); ctx.translate(a.x, a.y);
    if (a.dead > 0) ctx.rotate(-a.face * a.dead * 1.4);
    ctx.scale(a.face, 1);
    // bacaklar
    ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(-8, 0); ctx.moveTo(0, -22); ctx.lineTo(9, 0); ctx.stroke();
    // pelerin
    ctx.fillStyle = a.cloak;
    ctx.beginPath(); ctx.moveTo(-4, -60); ctx.lineTo(8, -58); ctx.lineTo(10, -20); ctx.lineTo(-16 + Math.sin(t * 3) * 2 * a.windSign, -18); ctx.closePath(); ctx.fill();
    // gövde
    ctx.fillStyle = '#6a4a2a'; ctx.fillRect(-6, -58, 12, 38);
    ctx.fillStyle = '#3a2a1a'; ctx.fillRect(-6, -32, 12, 4);
    // ok kılıfı
    ctx.fillStyle = '#5a3a1a'; ctx.save(); ctx.translate(-8, -50); ctx.rotate(-0.4); ctx.fillRect(-3, -6, 7, 22);
    ctx.fillStyle = '#ddd'; ctx.fillRect(-2, -12, 2, 6); ctx.fillRect(1, -12, 2, 6); ctx.restore();
    // kafa + kapüşon
    ctx.fillStyle = '#e8b890'; ctx.beginPath(); ctx.arc(2, -70, 9, 0, 7); ctx.fill();
    ctx.fillStyle = a.cloak; ctx.beginPath(); ctx.arc(0, -72, 11, Math.PI * 0.95, Math.PI * 2.05); ctx.lineTo(-10, -62); ctx.fill();
    ctx.fillStyle = '#222'; ctx.fillRect(6, -72, 2, 2);
    // yay kolu
    const ang = -a.ang * Math.PI / 180;
    ctx.save(); ctx.translate(2, -52); ctx.rotate(ang);
    ctx.strokeStyle = '#e8b890'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(22, 0); ctx.stroke();
    const pull = a.power * 16;
    ctx.strokeStyle = '#8a5a2a'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(14, 0, 22, -1.25, 1.25); ctx.stroke();
    ctx.strokeStyle = '#eee'; ctx.lineWidth = 1;
    const tx = 14 + Math.cos(1.25) * 22, ty = Math.sin(1.25) * 22;
    ctx.beginPath(); ctx.moveTo(tx, -ty); ctx.lineTo(6 - pull, 0); ctx.lineTo(tx, ty); ctx.stroke();
    if (a.nock) {
      ctx.strokeStyle = '#d8c090'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(6 - pull, 0); ctx.lineTo(46 - pull, 0); ctx.stroke();
      ctx.fillStyle = '#aaa'; ctx.beginPath(); ctx.moveTo(50 - pull, 0); ctx.lineTo(43 - pull, -3); ctx.lineTo(43 - pull, 3); ctx.fill();
    }
    ctx.restore();
    ctx.restore();
  }
  function drawArrow(ctx, x, y, a, col) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    ctx.strokeStyle = '#d8c090'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-38, 0); ctx.lineTo(0, 0); ctx.stroke();
    ctx.fillStyle = '#bbb'; ctx.beginPath(); ctx.moveTo(4, 0); ctx.lineTo(-5, -3.5); ctx.lineTo(-5, 3.5); ctx.fill();
    ctx.fillStyle = col; ctx.fillRect(-40, -4, 8, 3); ctx.fillRect(-40, 1, 8, 3);
    ctx.restore();
  }

  function drawWorld(ctx, T, sky, camX, t, cloudOff) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, sky[0]); g.addColorStop(1, sky[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if (sky === SKIES[4]) { ctx.fillStyle = '#f0f0ff'; ctx.beginPath(); ctx.arc(780 - camX * 0.05, 90, 30, 0, 7); ctx.fill(); for (let i = 0; i < 40; i++) { ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect((i * 211 - camX * 0.05) % W, (i * 67) % 200, 2, 2); } }
    else if (sky === SKIES[2]) { ctx.fillStyle = 'rgba(255,220,140,.9)'; ctx.beginPath(); ctx.arc(600 - camX * 0.05, 230, 60, 0, 7); ctx.fill(); }
    // bulutlar
    ctx.fillStyle = sky === SKIES[3] ? 'rgba(90,95,110,.8)' : 'rgba(255,255,255,.75)';
    for (let i = 0; i < 7; i++) {
      const x = ((i * 310 + cloudOff - camX * 0.2) % 1400 + 1400) % 1400 - 200, y = 50 + (i * 47) % 120;
      ctx.beginPath(); ctx.arc(x, y, 26, 0, 7); ctx.arc(x + 28, y - 10, 30, 0, 7); ctx.arc(x + 58, y, 24, 0, 7); ctx.fill();
    }
    // uzak dağlar
    ctx.fillStyle = 'rgba(60,70,110,.35)';
    ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 20) ctx.lineTo(x, 300 - Math.sin((x + camX * 0.3) * 0.006) * 60 - Math.sin((x + camX * 0.3) * 0.017) * 20);
    ctx.lineTo(W, H); ctx.fill();
    ctx.save(); ctx.translate(-camX, 0);
    // ağaçlar
    for (const tr of T.trees) {
      ctx.fillStyle = '#5a3a1e'; ctx.fillRect(tr.x - 9, tr.y - tr.h, 18, tr.h + 10);
      ctx.fillStyle = sky[3]; ctx.beginPath(); ctx.arc(tr.x, tr.y - tr.h, tr.r, 0, 7); ctx.arc(tr.x - tr.r * 0.6, tr.y - tr.h + 18, tr.r * 0.7, 0, 7); ctx.arc(tr.x + tr.r * 0.6, tr.y - tr.h + 18, tr.r * 0.7, 0, 7); ctx.fill();
    }
    // arazi
    const x0 = Math.floor(camX / 8) * 8 - 8;
    ctx.fillStyle = sky[2]; ctx.beginPath(); ctx.moveTo(x0, H);
    for (let x = x0; x <= camX + W + 8; x += 8) ctx.lineTo(x, T.hy(x));
    ctx.lineTo(camX + W + 8, H); ctx.fill();
    ctx.strokeStyle = sky[3]; ctx.lineWidth = 5; ctx.beginPath();
    for (let x = x0; x <= camX + W + 8; x += 8) { if (x === x0) ctx.moveTo(x, T.hy(x)); else ctx.lineTo(x, T.hy(x)); }
    ctx.stroke();
    ctx.restore();
  }

  function cover(ctx, w, h, t) {
    ctx.save(); ctx.scale(w / W, h / H);
    const T = makeTerrain({ dist: 520, hills: 60, trees: 1 }, 7);
    drawWorld(ctx, T, SKIES[2], 0, t, t * 20);
    const p = (Math.sin(t * 2) + 1) / 2;
    drawArcher(ctx, { x: T.ax[0], y: T.hy(T.ax[0]), face: 1, ang: 35, power: p, nock: true, cloak: '#2a6aa0', dead: 0, windSign: 1 }, t);
    drawArcher(ctx, { x: T.ax[1], y: T.hy(T.ax[1]), face: -1, ang: 30, power: 0, nock: true, cloak: '#a04a2a', dead: 0, windSign: 1 }, t);
    RG.text(ctx, 'OKÇULUK DÜELLOSU', 480, 160, { size: 62, color: '#fff', glow: '#9be15d' });
    ctx.restore();
  }

  function create(host) {
    const mode = host.mode || 'b';
    const lv = /^L\d+$/.test(mode) ? +mode.slice(1) : -1;
    const two = mode === '2p';
    const cfg = lv >= 0 ? CAMP[lv] : { n: 'Serbest', dist: 1150, wind: 0.6, trees: 1, err: 5.5, hills: 120, sky: RG.randInt(0, 4) };
    const sky = SKIES[cfg.sky];
    const T = makeTerrain(cfg, lv >= 0 ? 1000 + lv * 77 : RG.randInt(1, 99999));
    const parts = new RG.Particles();
    const A = [0, 1].map((i) => ({
      i, x: T.ax[i], y: T.hy(T.ax[i]), face: i ? -1 : 1, cloak: i ? (two ? '#a04a2a' : '#6a2a2a') : '#2a6aa0', c: i ? C2 : C1,
      name: i ? (two ? '2P' : 'BOT') : (two ? '1P' : 'SEN'), bot: i === 1 && !two, hp: 100, ang: 35, power: 0, nock: true, dead: 0, windSign: 1,
      last: null, shots: 0, keys: i === 0 ? (two ? { u: ['KeyW'], d: ['KeyS'], f: ['Space'] } : { u: ['KeyW', 'ArrowUp'], d: ['KeyS', 'ArrowDown'], f: ['Space', 'Enter'] }) : { u: ['ArrowUp'], d: ['ArrowDown'], f: ['Enter'] },
    }));
    let turn = 0, state = 'intro', stT = 0, wind = 0, camX = 0, camTarget = 0, arrow = null, cloudOff = 0, done = false, earned = 0, winner = -1;
    let charging = false, shake = 0, popup = null, botPlan = null, botErr = cfg.err;
    const stuck = []; // saplanan oklar
    const bird = { on: false, x: 0, y: 0, vx: 0, t: 0, dead: false };
    const leaves = [];

    // fare / dokunmatik: sürükle-bırak
    const cv = host.canvas;
    let drag = null;
    const pos = (ev) => { const r = cv.getBoundingClientRect(); return { x: (ev.clientX - r.left) / r.width * W, y: (ev.clientY - r.top) / r.height * H }; };
    const humanTurn = () => state === 'aim' && !A[turn].bot;
    const onDown = (ev) => { if (!humanTurn()) return; drag = { s: pos(ev), p: pos(ev) }; charging = false; };
    const onMove = (ev) => { if (!drag) return; drag.p = pos(ev); applyDrag(); };
    const onUp = () => { if (!drag) return; const d = drag; drag = null; if (humanTurn() && Math.hypot(d.p.x - d.s.x, d.p.y - d.s.y) > 20) fire(); else A[turn].power = 0; };
    function applyDrag() {
      const a = A[turn];
      const dx = drag.s.x - drag.p.x, dy = drag.s.y - drag.p.y; // geri çekme yönünün tersi = atış yönü
      const len = Math.hypot(dx, dy);
      if (len < 10) return;
      let deg = Math.atan2(-dy, dx * a.face) * 180 / Math.PI;
      a.ang = RG.clamp(deg, -10, 85);
      a.power = RG.clamp(len / 220, 0, 1);
    }
    cv.addEventListener('pointerdown', onDown); cv.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onUp);

    function newWind() {
      wind = cfg.wind ? RG.rand(-1, 1) * cfg.wind : 0;
      if (Math.abs(wind) < 0.05) wind = 0;
    }
    function startTurn() {
      state = 'aim'; stT = 0; newWind();
      const a = A[turn]; a.power = 0; a.nock = true; charging = false;
      camTarget = a.x - (a.face > 0 ? 250 : W - 250);
      if (a.bot) planBot();
      if (!bird.on && Math.random() < 0.35) {
        const fromL = Math.random() < 0.5;
        Object.assign(bird, { on: true, dead: false, x: fromL ? T.ax[0] + 150 : T.ax[1] - 150, y: RG.rand(110, 220), vx: (fromL ? 1 : -1) * RG.rand(40, 70), t: 0 });
      }
    }

    function simulate(x, y, ang, pw, target, face) {
      let vx = Math.cos(ang * Math.PI / 180) * pw * VMAX * face, vy = -Math.sin(ang * Math.PI / 180) * pw * VMAX;
      const dt = 1 / 60;
      let best = 1e9;
      for (let i = 0; i < 600; i++) {
        vx += wind * WINDA * dt; vy += G * dt; x += vx * dt; y += vy * dt;
        const d = Math.hypot(x - target.x, y - target.y);
        if (d < best) best = d;
        if (y > T.hy(x) || x < -200 || x > T.WW + 200) break;
        if (hitTree(x, y)) break;
      }
      return best;
    }
    function planBot() {
      const a = A[turn], o = A[1 - turn];
      const target = { x: o.x, y: o.y - 42 };
      let best = null;
      for (let ang = 15; ang <= 70; ang += 2.5) for (let pw = 0.35; pw <= 1.0; pw += 0.025) {
        const d = simulate(a.x + a.face * 10, a.y - 52, ang, pw, target, a.face);
        if (!best || d < best.d) best = { d, ang, pw };
      }
      const e = botErr;
      botPlan = { ang: RG.clamp(best.ang + RG.rand(-e, e) * 0.6, 5, 80), pw: RG.clamp(best.pw + RG.rand(-e, e) * 0.008, 0.2, 1), t: RG.rand(0.8, 1.4) };
      botErr = Math.max(cfg.err * 0.25, botErr * 0.72); // her atışta öğrenir
    }

    function fire() {
      const a = A[turn];
      if (a.power < 0.05) { a.power = 0; return; }
      const r = a.ang * Math.PI / 180;
      arrow = { x: a.x + a.face * 10, y: a.y - 52, vx: Math.cos(r) * a.power * VMAX * a.face, vy: -Math.sin(r) * a.power * VMAX, a: 0, by: turn, trail: [] };
      a.last = { ang: a.ang, power: a.power };
      a.shots++; a.nock = false; charging = false;
      twang(a.power); state = 'fly'; stT = 0;
    }

    function hitTree(x, y) {
      for (const tr of T.trees) {
        if (x > tr.x - 9 && x < tr.x + 9 && y > tr.y - tr.h && y < tr.y + 10) return true;
        if (Math.hypot(x - tr.x, y - (tr.y - tr.h)) < tr.r * 0.9) return true;
      }
      return false;
    }
    function hitArcher(o, x, y) {
      if (o.dead) return null;
      if (Math.hypot(x - (o.x + o.face * 2), y - (o.y - 70)) < 12) return 'head';
      if (Math.abs(x - o.x) < 11 && y > o.y - 60 && y < o.y - 22) return 'body';
      if (Math.abs(x - o.x) < 11 && y >= o.y - 22 && y < o.y) return 'legs';
      return null;
    }

    function land(kind, info) {
      const ar = arrow; arrow = null;
      state = 'land'; stT = 0;
      if (kind === 'miss') { popup = { txt: 'ISKA', c: '#ccc', x: ar.x, y: Math.min(ar.y, 400), t: 1.2 }; return; }
      stuck.push({ x: ar.x, y: ar.y, a: ar.a, c: A[ar.by].c, owner: info && info.owner });
      if (kind === 'ground' || kind === 'tree') { thunk(); parts.burst(ar.x, ar.y, { n: 8, color: kind === 'tree' ? '#7a5a2a' : sky[3], speed: 90, life: 0.4 }); popup = { txt: kind === 'tree' ? 'AĞACA SAPLANDI' : 'ISKA', c: '#ccc', x: ar.x, y: ar.y - 30, t: 1.2 }; return; }
      if (kind === 'bird') {
        A[ar.by].hp = Math.min(100, A[ar.by].hp + 20); bird.dead = true;
        host.sfx('powerup'); popup = { txt: 'KUŞ! +20 CAN', c: '#39ff88', x: ar.x, y: ar.y - 20, t: 1.4 };
        stuck.pop(); parts.burst(ar.x, ar.y, { n: 16, color: ['#fff', '#ddd'], speed: 120, life: 0.8, gravity: 200 });
        return;
      }
      const o = A[info.owner];
      const dmg = { head: 45, body: 28, legs: 16 }[kind] + RG.randInt(-3, 3);
      o.hp = Math.max(0, o.hp - dmg); shake = kind === 'head' ? 10 : 6;
      host.sfx(kind === 'head' ? 'heavy' : 'hit');
      parts.burst(ar.x, ar.y, { n: 18, color: ['#ff3b3b', '#a01010'], speed: 160, life: 0.5, gravity: 400 });
      popup = { txt: (kind === 'head' ? 'KAFA! ' : kind === 'body' ? 'GÖVDE ' : 'BACAK ') + '-' + dmg, c: kind === 'head' ? '#ffe94a' : '#ff6a4a', x: ar.x, y: ar.y - 40, t: 1.4 };
      if (o.hp <= 0) { o.dead = 0.01; winner = ar.by; }
    }

    function finish() {
      if (done) return; done = true;
      state = 'end'; stT = 0;
      const s = host.load(), upd = { played: (s.played || 0) + 1 };
      const won = winner === 0;
      if (lv >= 0) {
        earned = won ? 1 + (A[0].hp >= 50 ? 1 : 0) + (A[0].shots <= 4 ? 1 : 0) : 0;
        const st = (s.st || []).slice(); st[lv] = Math.max(st[lv] || 0, earned); upd.st = st;
        if (won) upd.lv = Math.max(s.lv || 0, Math.min(CAMP.length - 1, lv + 1));
        if (won && lv === CAMP.length - 1) upd.champ = 1;
      }
      if (won && !two) upd.wins = (s.wins || 0) + 1;
      host.save(upd);
      setTimeout(() => host.sfx(two || won ? 'win' : 'lose'), 700);
    }

    function update(dt) {
      parts.update(dt);
      stT += dt; cloudOff += wind * 40 * dt + 4 * dt;
      shake = Math.max(0, shake - dt * 30);
      if (popup) { popup.t -= dt; popup.y -= 20 * dt; if (popup.t <= 0) popup = null; }
      for (const a of A) { a.windSign = wind >= 0 ? 1 : -1; if (a.dead > 0) a.dead = Math.min(1, a.dead + dt * 2); }
      // yapraklar rüzgarı gösterir
      if (Math.abs(wind) > 0.05 && Math.random() < Math.abs(wind) * dt * 14) leaves.push({ x: camX + (wind > 0 ? -10 : W + 10), y: RG.rand(60, 380), vy: RG.rand(-10, 20), ph: Math.random() * 6 });
      for (let i = leaves.length - 1; i >= 0; i--) { const l = leaves[i]; l.x += wind * 260 * dt; l.y += (l.vy + Math.sin(stT * 3 + l.ph) * 20) * dt; l.ph += dt * 4; if (l.x < camX - 40 || l.x > camX + W + 40) leaves.splice(i, 1); }
      if (bird.on) {
        bird.t += dt;
        if (bird.dead) { bird.y += 260 * dt; if (bird.y > T.hy(bird.x)) bird.on = false; }
        else { bird.x += bird.vx * dt; bird.y += Math.sin(bird.t * 2) * 12 * dt; if (bird.x < T.ax[0] + 80 || bird.x > T.ax[1] - 80) bird.on = false; }
      }
      // kamera
      if (state === 'fly' && arrow) camTarget = arrow.x - W / 2;
      camTarget = RG.clamp(camTarget, -100, T.WW - W + 100);
      camX += (camTarget - camX) * Math.min(1, dt * (state === 'fly' ? 8 : 3.5));

      const anyKey = () => host.hit('Space') || host.hit('Enter') || host.hit('Tap');
      if (state === 'end') {
        if (stT > 1.5 && anyKey()) {
          if (lv >= 0 && winner === 0 && lv < CAMP.length - 1) host.setMode('L' + (lv + 1));
          else host.setMode(mode);
        }
        return;
      }
      if (state === 'intro') { camTarget = A[0].x - 250; if (stT > 1.6) startTurn(); return; }
      if (state === 'land') {
        if (stT > 1.3) {
          if (winner >= 0) return finish();
          turn = 1 - turn; startTurn();
        }
        return;
      }
      const a = A[turn];
      if (state === 'aim') {
        if (a.bot) {
          // botun nişan alma animasyonu
          const p = botPlan;
          a.ang += RG.clamp(p.ang - a.ang, -50 * dt, 50 * dt);
          if (stT > p.t && Math.abs(a.ang - p.ang) < 0.5) {
            a.power = Math.min(p.pw, a.power + dt / CHARGE);
            if (a.power >= p.pw) fire();
          }
          return;
        }
        if (drag) return;
        const u = a.keys.u.some((k) => host.down(k)), d = a.keys.d.some((k) => host.down(k));
        const sp = (charging ? 12 : 28) * dt;
        if (u) a.ang = Math.min(85, a.ang + sp);
        if (d) a.ang = Math.max(-10, a.ang - sp);
        const fh = a.keys.f.some((k) => host.down(k)) || (!two && host.down('Tap'));
        if (a.keys.f.some((k) => host.hit(k))) charging = true;
        if (charging && fh) a.power = Math.min(1, a.power + dt / CHARGE);
        if (charging && !fh) fire();
        return;
      }
      if (state === 'fly' && arrow) {
        const steps = 4, h = dt / steps;
        for (let s = 0; s < steps && arrow; s++) {
          arrow.vx += wind * WINDA * h; arrow.vy += G * h;
          arrow.x += arrow.vx * h; arrow.y += arrow.vy * h;
          arrow.a = Math.atan2(arrow.vy, arrow.vx);
          const tipX = arrow.x + Math.cos(arrow.a) * 4, tipY = arrow.y + Math.sin(arrow.a) * 4;
          for (let k = 0; k < 2; k++) {
            if (k === arrow.by && stT < 0.25) continue;
            const part = hitArcher(A[k], tipX, tipY);
            if (part) return land(part, { owner: k });
          }
          if (bird.on && !bird.dead && Math.hypot(tipX - bird.x, tipY - bird.y) < 16) return land('bird');
          if (hitTree(tipX, tipY)) return land('tree');
          if (tipY > T.hy(tipX)) { arrow.y = T.hy(tipX) - Math.sin(arrow.a) * 4; return land('ground'); }
          if (tipX < -300 || tipX > T.WW + 300 || tipY > H + 200) return land('miss');
        }
        if (arrow) { arrow.trail.push(arrow.x, arrow.y); if (arrow.trail.length > 60) arrow.trail.splice(0, 2); }
      }
    }

    function draw(ctx) {
      const t = performance.now() / 1000;
      ctx.save();
      if (shake > 0) ctx.translate(RG.rand(-shake, shake), RG.rand(-shake, shake));
      drawWorld(ctx, T, sky, camX, t, cloudOff);
      ctx.save(); ctx.translate(-camX, 0);
      // önceki atışın izi
      const a = A[turn];
      if (state === 'aim' && !a.bot && a.last) {
        ctx.save(); ctx.globalAlpha = 0.35; ctx.strokeStyle = a.c; ctx.lineWidth = 2; ctx.setLineDash([4, 6]);
        const r = -a.last.ang * Math.PI / 180;
        ctx.beginPath(); ctx.moveTo(a.x + a.face * 2, a.y - 52); ctx.lineTo(a.x + a.face * 2 + Math.cos(r) * 70 * a.face, a.y - 52 + Math.sin(r) * 70); ctx.stroke();
        ctx.restore();
      }
      if (state === 'aim' && !a.bot) {
        // nişan oku (kısa)
        const r = -a.ang * Math.PI / 180, L = 40 + a.power * 50;
        ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(a.x + a.face * 2 + Math.cos(r) * 40 * a.face, a.y - 52 + Math.sin(r) * 40); ctx.lineTo(a.x + a.face * 2 + Math.cos(r) * (40 + L) * a.face, a.y - 52 + Math.sin(r) * (40 + L)); ctx.stroke();
      }
      for (const s of stuck) drawArrow(ctx, s.x, s.y, s.a, s.c);
      for (const ar of A) drawArcher(ctx, ar, t);
      if (arrow) {
        ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1.5; ctx.beginPath();
        for (let i = 0; i < arrow.trail.length; i += 2) { if (!i) ctx.moveTo(arrow.trail[i], arrow.trail[i + 1]); else ctx.lineTo(arrow.trail[i], arrow.trail[i + 1]); }
        ctx.stroke();
        drawArrow(ctx, arrow.x, arrow.y, arrow.a, A[arrow.by].c);
      }
      if (bird.on) {
        ctx.save(); ctx.translate(bird.x, bird.y); if (bird.dead) ctx.rotate(2);
        const fl = bird.dead ? 0 : Math.sin(bird.t * 14) * 8;
        ctx.strokeStyle = '#222'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-14, -fl); ctx.quadraticCurveTo(-6, -2, 0, 2); ctx.quadraticCurveTo(6, -2, 14, -fl); ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = sky === SKIES[4] ? '#9ab' : '#5a8a3a';
      for (const l of leaves) { ctx.save(); ctx.translate(l.x, l.y); ctx.rotate(l.ph); ctx.fillRect(-4, -2, 8, 4); ctx.restore(); }
      parts.draw(ctx);
      if (popup) RG.text(ctx, popup.txt, popup.x, popup.y, { size: 20, color: popup.c, glow: '#000' });
      // can barları okçuların üstünde
      for (const ar of A) {
        ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(ar.x - 30, ar.y - 104, 60, 8);
        ctx.fillStyle = ar.hp > 50 ? '#39ff88' : ar.hp > 25 ? '#ffe94a' : '#ff3b3b'; ctx.fillRect(ar.x - 30, ar.y - 104, 60 * ar.hp / 100, 8);
        RG.text(ctx, ar.name, ar.x, ar.y - 116, { size: 11, color: ar.c, shadow: true });
      }
      ctx.restore();
      ctx.restore();

      // HUD: rüzgar göstergesi
      ctx.fillStyle = 'rgba(5,5,15,.75)'; ctx.fillRect(380, 8, 200, 54);
      RG.text(ctx, 'RÜZGAR', 480, 20, { size: 11, color: '#ccc', shadow: false });
      const wv = Math.round(Math.abs(wind) * 20);
      const wl = Math.abs(wind) * 70;
      ctx.strokeStyle = wv === 0 ? '#888' : wv < 8 ? '#9be15d' : wv < 14 ? '#ffe94a' : '#ff5a4a'; ctx.fillStyle = ctx.strokeStyle; ctx.lineWidth = 5;
      if (wv) {
        const dir = wind > 0 ? 1 : -1;
        ctx.beginPath(); ctx.moveTo(480 - dir * wl, 42); ctx.lineTo(480 + dir * wl, 42); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(480 + dir * (wl + 10), 42); ctx.lineTo(480 + dir * wl - dir * 2, 34); ctx.lineTo(480 + dir * wl - dir * 2, 50); ctx.fill();
      }
      RG.text(ctx, wv ? String(wv) : 'SAKİN', wv ? (wind > 0 ? 400 : 560) : 480, 42, { size: 14, color: '#fff', shadow: false });
      // can panelleri
      for (let i = 0; i < 2; i++) {
        const ar = A[i], x = i ? W - 200 : 20;
        ctx.fillStyle = 'rgba(5,5,15,.75)'; ctx.fillRect(x, 8, 180, 46);
        ctx.strokeStyle = turn === i && state === 'aim' ? ar.c : 'rgba(255,255,255,.2)'; ctx.lineWidth = 2; ctx.strokeRect(x, 8, 180, 46);
        RG.text(ctx, ar.name + '  ' + Math.ceil(ar.hp) + ' ♥', x + 90, 22, { size: 13, color: ar.c, shadow: false });
        ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(x + 10, 36, 160, 8);
        ctx.fillStyle = ar.hp > 50 ? '#39ff88' : ar.hp > 25 ? '#ffe94a' : '#ff3b3b'; ctx.fillRect(x + 10, 36, 160 * ar.hp / 100, 8);
      }
      // mini harita
      const mx = 330, mw = 300, my = 72;
      ctx.fillStyle = 'rgba(5,5,15,.5)'; ctx.fillRect(mx, my, mw, 16);
      const mxs = (x) => mx + RG.clamp(x / T.WW, 0, 1) * mw;
      ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(mxs(camX), my, mw * W / T.WW, 16);
      ctx.fillStyle = C1; ctx.fillRect(mxs(A[0].x) - 2, my + 3, 4, 10);
      ctx.fillStyle = C2; ctx.fillRect(mxs(A[1].x) - 2, my + 3, 4, 10);
      if (arrow) { ctx.fillStyle = '#fff'; ctx.fillRect(mxs(arrow.x) - 1, my + 5, 3, 6); }
      if (lv >= 0) RG.text(ctx, 'SEFER ' + (lv + 1) + '/12: ' + cfg.n, 480, 102, { size: 11, color: '#fff' });
      // güç / açı paneli
      if (state === 'aim') {
        const bx = 20, by = H - 54;
        ctx.fillStyle = 'rgba(5,5,15,.75)'; ctx.fillRect(bx, by, 300, 42);
        RG.text(ctx, a.name + ' • Açı ' + Math.round(a.ang) + '°', bx + 150, by + 12, { size: 12, color: a.c, shadow: false });
        ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(bx + 10, by + 24, 280, 10);
        const pg = ctx.createLinearGradient(bx + 10, 0, bx + 290, 0); pg.addColorStop(0, '#39ff88'); pg.addColorStop(0.6, '#ffe94a'); pg.addColorStop(1, '#ff3b3b');
        ctx.fillStyle = pg; ctx.fillRect(bx + 10, by + 24, 280 * a.power, 10);
        if (a.last && !a.bot) { ctx.fillStyle = '#fff'; ctx.fillRect(bx + 10 + 280 * a.last.power - 1, by + 21, 2, 16); }
        if (!a.bot && stT < 4 && a.shots === 0) RG.text(ctx, RG.touchUI ? '▲ ▼ AÇI ile nişan al • GER tuşunu basılı tut, bırak • ya da ekranda geri çekip bırak' : two ? (turn ? '↑/↓ açı • Enter basılı tut, bırak' : 'W/S açı • Space basılı tut, bırak') : 'W/S açı • Space basılı tut, bırak • ya da ekranda geri çekip bırak', 480, H - 80, { size: 13, color: '#fff' });
      }
      if (state === 'intro') RG.text(ctx, lv >= 0 ? cfg.n.toLocaleUpperCase('tr') : 'DÜELLO BAŞLIYOR', 480, 200, { size: 40, color: '#fff', glow: '#9be15d' });
      if (state === 'end' && stT > 0.4) {
        ctx.fillStyle = 'rgba(0,0,0,.75)'; ctx.fillRect(0, 150, W, 230);
        const won = winner === 0;
        RG.text(ctx, 'DÜELLO BİTTİ', 480, 185, { size: 20, color: '#ddd' });
        RG.text(ctx, two ? A[winner].name + ' KAZANDI!' : won ? 'TAM İSABET! KAZANDIN!' : 'BOT KAZANDI', 480, 232, { size: 40, color: A[winner].c, glow: '#fff' });
        RG.text(ctx, 'Atılan ok: ' + A[0].shots + (two ? ' / ' + A[1].shots : '') + '   •   Kalan can: ' + Math.ceil(A[winner].hp), 480, 270, { size: 14, color: '#fff' });
        if (lv >= 0) {
          RG.text(ctx, stars(earned), 480, 305, { size: 32, color: '#ffe94a', glow: '#ffe94a' });
          RG.text(ctx, '★ Kazan   ★ 50+ canla bitir   ★ En fazla 4 okla kazan', 480, 336, { size: 12, color: '#ccc' });
        }
        if (stT > 1.5) RG.text(ctx, lv >= 0 && won && lv < CAMP.length - 1 ? 'Space / Enter: Sonraki bölüm' : 'Space / Enter: Tekrar', 480, 362, { size: 14, color: '#00f0ff' });
      }
    }
    function destroy() {
      cv.removeEventListener('pointerdown', onDown); cv.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp);
    }
    return { update, draw, destroy };
  }

  Portal.register('okculuk-duellosu', {
    controls: [['W / S', '1P açı'], ['Space', '1P ger / at'], ['↑ / ↓', '2P açı'], ['Enter', '2P ger / at'], ['Fare', 'Geri çek, bırak']],
    touch(mode) {
      const col = (u, d, f, c) => [{ col: [{ k: u, l: '▲' }, { k: d, l: '▼' }] }, { k: f, l: 'GER', big: true, c }];
      if (mode === '2p') return { tap: false, leftTitle: '1P', rightTitle: '2P', left: [col('KeyW', 'KeyS', 'Space', C1)], right: [col('ArrowUp', 'ArrowDown', 'Enter', C2).reverse()] };
      return { tap: false, left: [[{ col: [{ k: 'KeyW', l: '▲ AÇI' }, { k: 'KeyS', l: '▼ AÇI' }] }]], right: [[{ k: 'Space', l: 'GER', big: true, c: '#9be15d' }]] };
    },
    modes(s) {
      const st = s.st || [], open = s.lv || 0;
      return [
        { id: 'b', label: 'Bota Karşı', sub: 'Rastgele arazi ve rüzgar' },
        { id: '2p', label: '2 Oyuncu', sub: 'Sırayla atış' },
      ].concat(CAMP.map((o, i) => ({ id: 'L' + i, label: 'Sefer ' + (i + 1) + ': ' + o.n, sub: i <= open ? 'Rüzgar ' + Math.round(o.wind * 20) + ' ' + stars(st[i] || 0) : 'Önceki bölümü kazan', locked: i > open })));
    },
    stat(s) {
      if (!s.played) return '';
      const tot = (s.st || []).reduce((a, b) => a + (b || 0), 0);
      return (s.champ ? '🏆 ' : '') + 'Sefer ★' + tot + '/36' + (s.wins ? ' • ' + s.wins + ' galibiyet' : '');
    },
    cover, create,
  });
})();
