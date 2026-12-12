/* ==========================================================
   HALAT ÇEKME & HIZLI TUŞ KAOSU  (1v1 / 2v2 aynı klavye parti oyunu)
   Herkes kendi iki çekme tuşuna SIRAYLA basar (sol-sağ-sol-sağ). Aynı tuşa üst üste
   basmak az çeker. Arada "HIZLI TUŞ" uyarısı çıkar: gösterilen yön tuşuna ilk basan
   takım büyük çekiş kazanır, yanlış basan kayar. Bayrağı kendi tarafına çeken kazanır;
   kaybeden takım ortadaki timsah gölüne / lav çukuruna düşer. 2 tur alan maçı kazanır.
   Tuşlar: 1P A/D çek, W/S hızlı tuş • 2P ←/→, ↑/↓ • 3P J/L, I/K • 4P Num4/Num6, Num8/Num5 (F/H, T/G)
   ========================================================== */
(function () {
  'use strict';
  const W = 960, H = 540, CX = 480, ROPE_Y = 318, GROUND = 380, PIT = 92, LIM = 165, WIN = 2;
  const COLORS = ['#00e5ff', '#ff3bb0', '#ffe94a', '#39ff88'];
  const BOTC = ['#ff8a3d', '#b06cff', '#ff5a7a', '#5ab0ff'];
  const PK = [
    { u: ['KeyW'], d: ['KeyS'], l: ['KeyA'], r: ['KeyD'] },
    { u: ['ArrowUp'], d: ['ArrowDown'], l: ['ArrowLeft'], r: ['ArrowRight'] },
    { u: ['KeyI'], d: ['KeyK'], l: ['KeyJ'], r: ['KeyL'] },
    { u: ['Numpad8', 'KeyT'], d: ['Numpad5', 'Numpad2', 'KeyG'], l: ['Numpad4', 'KeyF'], r: ['Numpad6', 'KeyH'] },
  ];
  const KEYN = [['A', 'D', 'W', 'S'], ['←', '→', '↑', '↓'], ['J', 'L', 'I', 'K'], ['N4', 'N6', 'N8', 'N5']];
  const ARENAS = [
    { n: 'Timsah Gölü', pit: 'croc', sky: ['#0b1a2a', '#1a3a2a'], ground: '#3a5a2a', top: '#6ad84a' },
    { n: 'Lav Çukuru', pit: 'lava', sky: ['#1a0504', '#401008'], ground: '#3a2a26', top: '#ff7a3a' },
    { n: 'Çamur Havuzu', pit: 'mud', sky: ['#1a1410', '#3a2a18'], ground: '#4a3a22', top: '#c89a4a', heavy: true },
    { n: 'Buzlu Köprü', pit: 'ice', sky: ['#081426', '#1a3a5a'], ground: '#5a7aa0', top: '#dff4ff', slide: true },
  ];
  // Turnuva: rakip takım boyutu (1 = 1v1, 2 = 2v2 ve sana bot takım arkadaşı) ve beceri
  const TOUR = [
    { n: 'Mahalle Şenliği', t: 1, s: 0.2 }, { n: 'Köy Panayırı', t: 1, s: 0.35 }, { n: 'İkili Çekişme', t: 2, s: 0.3 },
    { n: 'Okul Bayramı', t: 1, s: 0.5 }, { n: 'Kasaba Finali', t: 2, s: 0.45 }, { n: 'Pehlivanlar', t: 1, s: 0.65 },
    { n: 'Timsah Avcıları', t: 2, s: 0.6 }, { n: 'Demir Bilek', t: 1, s: 0.8 }, { n: 'Halat Ustaları', t: 2, s: 0.78 },
    { n: 'Büyük Final', t: 2, s: 0.92 },
  ];
  // h: hangi insan oyuncular hangi takımda (L/R), kalan yerler bot
  const MODES = {
    b1: { L: [0], R: ['b'] },
    bt: { L: [0, 'b'], R: ['b', 'b'] },
    '2p': { L: [0], R: [1] },
    '2pt': { L: [0, 1], R: ['b', 'b'] },
    '2pv': { L: [0, 'b'], R: [1, 'b'] },
    '3p': { L: [0, 2], R: [1, 'b'] },
    '4p': { L: [0, 2], R: [1, 3] },
  };
  const stars = (n) => '★★★'.slice(0, n) + '☆☆☆'.slice(0, 3 - n);
  const anyHit = (host, ks) => ks.some((k) => host.hit(k));

  function drawScene(ctx, ar, t, pos, eat) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, ar.sky[0]); g.addColorStop(1, ar.sky[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // arka plan: seyirci tribünü
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(0, 150, W, 120);
    for (let i = 0; i < 60; i++) {
      const x = (i * 16.3) % W + 6, y = 175 + (i % 3) * 30 + Math.sin(t * 6 + i) * (Math.abs(pos) > 100 ? 4 : 1.5);
      ctx.fillStyle = ['#ff3bb0', '#00e5ff', '#ffe94a', '#39ff88', '#fff'][i % 5]; ctx.globalAlpha = 0.35;
      ctx.beginPath(); ctx.arc(x, y, 6, 0, 7); ctx.fill(); ctx.fillRect(x - 6, y + 6, 12, 10);
    }
    ctx.globalAlpha = 1;
    // zeminler
    ctx.fillStyle = ar.ground; ctx.fillRect(0, GROUND, CX - PIT, H - GROUND); ctx.fillRect(CX + PIT, GROUND, W - CX - PIT, H - GROUND);
    ctx.fillStyle = ar.top; ctx.fillRect(0, GROUND, CX - PIT, 6); ctx.fillRect(CX + PIT, GROUND, W - CX - PIT, 6);
    // çukur
    const py = GROUND + 50;
    ctx.fillStyle = '#05030a'; ctx.fillRect(CX - PIT, GROUND, PIT * 2, H - GROUND);
    const pc = { croc: ['#1a6a5a', '#0a3a3a'], lava: ['#ffb020', '#d02000'], mud: ['#6a4a22', '#3a2410'], ice: ['#3a8ac8', '#0a2a5a'] }[ar.pit];
    const lg = ctx.createLinearGradient(0, py, 0, H); lg.addColorStop(0, pc[0]); lg.addColorStop(1, pc[1]);
    ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(CX - PIT, H);
    for (let x = CX - PIT; x <= CX + PIT; x += 8) ctx.lineTo(x, py + Math.sin(x * 0.08 + t * 3) * 4);
    ctx.lineTo(CX + PIT, H); ctx.fill();
    if (ar.pit === 'lava') for (let i = 0; i < 5; i++) { const bx = CX - PIT + 20 + ((i * 37 + t * 30) % (PIT * 2 - 40)); ctx.fillStyle = '#ffe94a'; ctx.beginPath(); ctx.arc(bx, py + 6 + Math.sin(t * 4 + i) * 3, 3 + (i % 2) * 2, 0, 7); ctx.fill(); }
    if (ar.pit === 'ice') { ctx.fillStyle = 'rgba(255,255,255,.7)'; for (let i = 0; i < 4; i++) ctx.fillRect(CX - PIT + 15 + i * 45, py - 2 + Math.sin(t * 2 + i) * 2, 26, 6); }
    if (ar.pit === 'croc' || ar.pit === 'mud') {
      // timsahlar (çamurda da bir tane)
      const cn = ar.pit === 'croc' ? 2 : 1;
      for (let i = 0; i < cn; i++) {
        const dir = i ? -1 : 1;
        const cx = CX - 40 * dir + Math.sin(t * 0.8 + i * 2) * 30, cy = py + 4;
        const open = eat > 0 ? Math.abs(Math.sin(eat * 18)) * 0.6 : Math.max(0, Math.sin(t * 1.7 + i * 3)) * 0.25;
        ctx.save(); ctx.translate(cx, cy); ctx.scale(dir, 1);
        ctx.fillStyle = '#2a7a3a';
        ctx.beginPath(); ctx.ellipse(-10, 4, 26, 8, 0, 0, 7); ctx.fill();
        ctx.save(); ctx.rotate(-open); ctx.fillRect(10, -4, 30, 7); ctx.restore();
        ctx.fillRect(10, 2, 30, 6);
        ctx.fillStyle = '#fff'; for (let k = 0; k < 4; k++) ctx.fillRect(14 + k * 7, 1, 3, 3);
        ctx.fillStyle = '#ffe94a'; ctx.beginPath(); ctx.arc(4, -4, 3, 0, 7); ctx.fill();
        ctx.fillStyle = '#000'; ctx.fillRect(4, -5, 1.5, 3);
        ctx.restore();
      }
    }
    // kenar çizgileri (kazanma sınırı)
    ctx.fillStyle = '#fff'; ctx.globalAlpha = 0.5;
    ctx.fillRect(CX - PIT - 3, GROUND - 40, 3, 40); ctx.fillRect(CX + PIT, GROUND - 40, 3, 40);
    ctx.globalAlpha = 1;
  }
  function drawPuller(ctx, p, t, side) {
    if (p.gone >= 1) return;
    ctx.save(); ctx.translate(p.x, p.y);
    const lean = p.fall > 0 ? -side * 0.9 * p.fall : side * (0.32 + p.anim * 0.18);
    ctx.rotate(lean);
    // bacaklar
    ctx.strokeStyle = '#e8e8f0'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(-side * 12, 0); ctx.moveTo(0, -24); ctx.lineTo(side * 8, -2); ctx.stroke();
    // gövde
    ctx.fillStyle = p.c; ctx.fillRect(-8, -54, 16, 32);
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(-8, -36, 16, 4);
    // kafa
    ctx.fillStyle = '#f5d0a8'; ctx.beginPath(); ctx.arc(0, -63, 10, 0, 7); ctx.fill();
    ctx.fillStyle = p.c; ctx.fillRect(-10, -72, 20, 5); // bandana
    ctx.fillStyle = '#000'; ctx.fillRect(-side * 4 - 1, -64, 3, 3);
    if (p.slip > 0) { ctx.fillStyle = '#7ad0ff'; ctx.beginPath(); ctx.arc(side * 10, -70, 3, 0, 7); ctx.fill(); }
    // kollar (ipe uzanır)
    ctx.strokeStyle = '#f5d0a8'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, -46); ctx.lineTo(-side * 20, -38 + p.anim * 3); ctx.stroke();
    if (RG.cbMode) RG.cbMark(ctx, p.ci, 0, -40, 5, '#000');
    ctx.restore();
    if (p.fall <= 0) {
      RG.text(ctx, p.label, p.x, p.y - 92, { size: 11, color: p.c, shadow: true });
      if (p.human) RG.text(ctx, KEYN[p.ki][0] + ' ' + KEYN[p.ki][1], p.x, p.y - 106, { size: 10, color: '#cfd8ff', shadow: false });
    }
  }

  function cover(ctx, w, h, t) {
    ctx.save(); ctx.scale(w / W, h / H);
    const ar = ARENAS[0], pos = Math.sin(t * 1.3) * 40;
    drawScene(ctx, ar, t, pos, 0);
    ctx.strokeStyle = '#c8a060'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(120 + pos, ROPE_Y); ctx.lineTo(840 + pos, ROPE_Y); ctx.stroke();
    ctx.fillStyle = '#ff3b3b'; ctx.fillRect(CX + pos - 2, ROPE_Y, 4, 30); ctx.beginPath(); ctx.moveTo(CX + pos, ROPE_Y + 30); ctx.lineTo(CX + pos + 22, ROPE_Y + 38); ctx.lineTo(CX + pos, ROPE_Y + 46); ctx.fill();
    [[CX - 260, 0, -1], [CX - 340, 2, -1], [CX + 260, 1, 1], [CX + 340, 3, 1]].forEach((q) => drawPuller(ctx, { x: q[0] + pos, y: GROUND, c: COLORS[q[1]], ci: q[1], label: (q[1] + 1) + 'P', anim: (Math.sin(t * 10 + q[1]) + 1) / 2, fall: 0, gone: 0, slip: 0, human: false }, t, q[2]));
    RG.text(ctx, 'HALAT ÇEKME', CX, 110, { size: 54, color: '#fff', glow: '#ff8a3d' });
    ctx.restore();
  }

  function create(host) {
    const mode = host.mode || 'b1';
    const tour = /^T\d+$/.test(mode) ? +mode.slice(1) : -1;
    const def = tour >= 0 ? (TOUR[tour].t === 1 ? MODES.b1 : MODES.bt) : (MODES[mode] || MODES.b1);
    const skill = tour >= 0 ? TOUR[tour].s : 0.55;
    const parts = new RG.Particles();
    const teams = [[], []];
    let bi = 0;
    [def.L, def.R].forEach((arr, side) => arr.forEach((slot, k) => {
      const human = slot !== 'b';
      const p = { side, slot: k, human, ki: human ? slot : -1, ci: human ? slot : -1, c: human ? COLORS[slot] : BOTC[bi], label: human ? (slot + 1) + 'P' : 'BOT', x: 0, y: GROUND,
        last: null, combo: 0, anim: 0, slip: 0, fall: 0, gone: 0, qte: 0, presses: 0,
        ai: { next: 0, rate: 0, phase: Math.random() * 6, qteT: -1, wrong: false }, skill: human ? 0 : skill };
      if (!human) { bi++; if (tour >= 0 && side === 0) p.skill = Math.max(0.3, skill - 0.15); } // takım arkadaşı bot biraz daha zayıf
      teams[side].push(p);
    }));
    const all = teams[0].concat(teams[1]);
    const hasHuman = [teams[0].some((p) => p.human), teams[1].some((p) => p.human)];
    let ar = ARENAS[0], round = 0, wins = [0, 0], state = 'intro', stT = 0, pos = 0, vel = 0, roundT = 0, shake = 0, eat = 0;
    let qte = null, qteNext = 0, loser = -1, champ = -1, done = false, earned = 0, lostRound = false, qteWins = 0, floats = [];
    const order = [0, 1, 2, 3].sort(() => Math.random() - 0.5);
    order.unshift(order.splice(order.indexOf(0), 1)[0]);

    function setupRound() {
      ar = ARENAS[order[round % order.length]];
      pos = 0; vel = 0; roundT = 0; qte = null; qteNext = RG.rand(4, 6); loser = -1; eat = 0; floats = [];
      for (const p of all) { p.fall = 0; p.gone = 0; p.slip = 0; p.combo = 0; p.last = null; p.anim = 0; p.ai.next = 0.5; }
      state = 'intro'; stT = 0;
    }
    setupRound();

    // konum: takım üyeleri ipte sıralı
    function layout() {
      for (const tm of teams) tm.forEach((p, k) => {
        if (p.fall > 0) return;
        const sgn = p.side === 0 ? -1 : 1;
        p.x = CX + sgn * (250 + k * 80) + pos;
        p.y = GROUND;
      });
    }
    layout();

    function pull(p, good) {
      const heavy = ar.heavy ? 0.85 : 1;
      p.combo = good ? p.combo + 1 : 0;
      const mult = good ? 1 + Math.min(20, p.combo) * 0.025 : 0.25;
      const imp = 13 * mult * heavy;
      vel += p.side === 0 ? -imp : imp;
      p.anim = 1; p.presses++;
      if (good && p.combo % 12 === 0) parts.burst(p.x, p.y - 60, { n: 6, color: p.c, speed: 90, life: 0.4 });
    }
    function qteResolve(p, correct) {
      if (!qte || qte.done[p.side + ':' + p.slot]) return;
      qte.done[p.side + ':' + p.slot] = true;
      if (correct) {
        const first = qte.first < 0;
        if (first) { qte.first = p.side; if (p.human && p.ki === 0) qteWins++; }
        const imp = first ? 95 : 45;
        vel += p.side === 0 ? -imp : imp;
        host.sfx(first ? 'powerup' : 'coin');
        floats.push({ x: p.x, y: p.y - 120, s: first ? 'SÜPER ÇEKİŞ!' : 'İYİ!', c: p.c, t: 1 });
        parts.burst(p.x, p.y - 50, { n: first ? 20 : 8, color: [p.c, '#fff'], speed: 200, life: 0.5 });
      } else {
        p.slip = 0.8; host.sfx('lose');
        floats.push({ x: p.x, y: p.y - 120, s: 'KAYDI!', c: '#7ad0ff', t: 1 });
      }
    }

    function humanInput(p) {
      const k = PK[p.ki];
      if (p.slip > 0) { // kayarken basılan tuşlar boşa gider
        anyHit(host, k.l); anyHit(host, k.r); return;
      }
      const L = anyHit(host, k.l), R = anyHit(host, k.r);
      if (L) { pull(p, p.last !== 'l'); p.last = 'l'; }
      if (R) { pull(p, p.last !== 'r'); p.last = 'r'; }
      if (qte && qte.t > 0) {
        const U = anyHit(host, k.u), D = anyHit(host, k.d);
        if (U || D) qteResolve(p, (U && qte.dir === 'u') || (D && qte.dir === 'd'));
      }
    }
    function botInput(p, dt) {
      if (p.slip > 0) return;
      const s = p.skill, ai = p.ai;
      ai.phase += dt;
      // ritim dalgalanır (yorulma / toparlanma)
      const rate = 4.5 + s * 6.5 + Math.sin(ai.phase * 0.7) * (1.2 - s * 0.6) + (roundT > 20 ? -0.6 * (1 - s) : 0);
      ai.next -= dt;
      if (ai.next <= 0) {
        ai.next = 1 / rate * RG.rand(0.8, 1.2);
        const mistake = Math.random() < (1 - s) * 0.14;
        const key = mistake ? (p.last || 'l') : (p.last === 'l' ? 'r' : 'l');
        pull(p, key !== p.last); p.last = key;
      }
      if (qte && qte.t > 0 && !qte.done[p.side + ':' + p.slot]) {
        if (ai.qteT < 0) { ai.qteT = 0.28 + (1 - s) * 0.7 + RG.rand(0, 0.25); ai.wrong = Math.random() < (1 - s) * 0.22; }
        ai.qteT -= dt;
        if (ai.qteT <= 0) { qteResolve(p, !ai.wrong); ai.qteT = -1; }
      } else if (!qte) ai.qteT = -1;
    }

    function endRound(l) {
      loser = l; state = 'fall'; stT = 0; wins[1 - l]++;
      host.sfx(ar.pit === 'lava' ? 'explosion' : 'heavy'); shake = 10;
      for (const p of teams[l]) p.fall = 0.001;
      if (tour >= 0 && l === 0) lostRound = true;
    }
    function finishMatch() {
      state = 'end'; stT = 0; champ = wins[0] >= WIN ? 0 : 1;
      if (done) return; done = true;
      host.sfx('whistle');
      const s = host.load();
      const humanWon = hasHuman[champ];
      const upd = { played: (s.played || 0) + 1, pulls: (s.pulls || 0) + all.filter((p) => p.human).reduce((a, p) => a + p.presses, 0) };
      if (tour >= 0) {
        const won = champ === 0;
        earned = won ? 1 + (!lostRound ? 1 : 0) + (qteWins >= 3 ? 1 : 0) : 0;
        const st = (s.st || []).slice(); st[tour] = Math.max(st[tour] || 0, earned); upd.st = st;
        if (won) upd.tour = Math.max(s.tour || 0, Math.min(TOUR.length - 1, tour + 1));
        if (won && tour === TOUR.length - 1) upd.champ = 1;
      }
      host.save(upd);
      setTimeout(() => host.sfx(humanWon ? 'win' : 'lose'), 600);
    }

    function update(dt) {
      parts.update(dt);
      stT += dt;
      if (shake > 0) shake = Math.max(0, shake - dt * 30);
      for (const f of floats) { f.t -= dt; f.y -= dt * 30; }
      floats = floats.filter((f) => f.t > 0);
      for (const p of all) { p.anim = Math.max(0, p.anim - dt * 6); p.slip = Math.max(0, p.slip - dt); }
      const anyKey = () => host.hit('Space') || host.hit('Enter') || host.hit('Tap');
      if (state === 'end') {
        if (stT > 1.5 && anyKey()) {
          if (tour >= 0 && champ === 0 && tour < TOUR.length - 1) host.setMode('T' + (tour + 1));
          else host.setMode(mode);
        }
        return;
      }
      if (state === 'fall') {
        // kaybeden takım çukura sürüklenir
        eat += dt;
        const dir = loser === 0 ? 1 : -1;
        for (const p of teams[loser]) {
          if (p.gone >= 1) continue;
          if (Math.abs(p.x - CX) > PIT - 24 && p.y <= GROUND) p.x += dir * 420 * dt;
          else { p.y += 380 * dt; p.fall = Math.min(1, p.fall + dt * 2); if (p.y > GROUND + 60 && p.gone === 0) { p.gone = 0.01; parts.burst(p.x, GROUND + 50, { n: 30, color: ar.pit === 'lava' ? ['#ffe94a', '#ff5a2a'] : ar.pit === 'ice' ? ['#fff', '#7ad0ff'] : ar.pit === 'mud' ? ['#6a4a22', '#c89a4a'] : ['#7affd0', '#fff'], speed: 260, life: 0.8, angle: -Math.PI / 2, spread: 1 }); host.sfx(ar.pit === 'lava' ? 'zap' : 'bounce'); } }
          if (p.gone > 0) p.gone = Math.min(1, p.gone + dt * 1.5);
        }
        for (const p of teams[1 - loser]) { p.anim = (Math.sin(stT * 12) + 1) / 2; }
        if (stT > 2.6) {
          if (wins[0] >= WIN || wins[1] >= WIN) finishMatch();
          else { round++; setupRound(); layout(); }
        }
        return;
      }
      if (state === 'intro') {
        // tuş ısınması: yanlış başlangıç yok, sadece geri sayım
        for (const p of all) if (p.human) { const k = PK[p.ki]; anyHit(host, k.l); anyHit(host, k.r); }
        if (stT > 2.4) { state = 'play'; host.sfx('whistle'); }
        return;
      }
      roundT += dt;
      for (const p of all) { if (p.human) humanInput(p); else botInput(p, dt); }
      // QTE: hızlı tuş kaosu
      if (qte) { qte.t -= dt; if (qte.t <= -0.4) { qte = null; qteNext = RG.rand(4.5, 7.5); } }
      else { qteNext -= dt; if (qteNext <= 0) { qte = { dir: Math.random() < 0.5 ? 'u' : 'd', t: 1.6, first: -1, done: {} }; host.sfx('zap'); } }
      // ip fiziği
      const damp = ar.slide ? 1.6 : 3.2;
      vel *= Math.exp(-damp * dt);
      // uzayan turda çukur kenarları yaklaşır: ani ölüm
      const lim = roundT > 30 ? Math.max(70, LIM - (roundT - 30) * 6) : LIM;
      pos += vel * dt;
      layout();
      if (pos <= -lim) endRound(1);
      else if (pos >= lim) endRound(0);
    }

    function draw(ctx) {
      const t = performance.now() / 1000;
      ctx.save();
      if (shake > 0) ctx.translate(RG.rand(-shake, shake), RG.rand(-shake, shake));
      drawScene(ctx, ar, t, pos, state === 'fall' ? eat : 0);
      // ip
      const lx = Math.min(...all.map((p) => p.x)) - 30, rx = Math.max(...all.map((p) => p.x)) + 30;
      const sag = state === 'fall' ? 30 : 4 + Math.abs(vel) * 0.02;
      ctx.strokeStyle = '#c8a060'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(lx, ROPE_Y + 4); ctx.quadraticCurveTo(CX + pos, ROPE_Y + sag, rx, ROPE_Y + 4); ctx.stroke();
      ctx.strokeStyle = 'rgba(80,50,20,.6)'; ctx.lineWidth = 2; ctx.setLineDash([5, 7]);
      ctx.beginPath(); ctx.moveTo(lx, ROPE_Y + 4); ctx.quadraticCurveTo(CX + pos, ROPE_Y + sag, rx, ROPE_Y + 4); ctx.stroke(); ctx.setLineDash([]);
      // bayrak
      const fx = CX + pos, fy = ROPE_Y + sag / 2 + 2;
      ctx.fillStyle = '#fff'; ctx.fillRect(fx - 2, fy, 4, 34);
      ctx.fillStyle = '#ff3b3b'; ctx.beginPath(); ctx.moveTo(fx, fy + 34); ctx.lineTo(fx + 24 + Math.sin(t * 8) * 3, fy + 42); ctx.lineTo(fx, fy + 50); ctx.fill();
      for (const tm of teams) for (const p of tm) drawPuller(ctx, p, t, p.side === 0 ? -1 : 1);
      parts.draw(ctx);
      for (const f of floats) { ctx.globalAlpha = Math.min(1, f.t * 2); RG.text(ctx, f.s, f.x, f.y, { size: 15, color: f.c, shadow: true }); }
      ctx.globalAlpha = 1;
      ctx.restore();
      // üst bilgi: güç çubuğu (bayrağın konumu)
      ctx.fillStyle = 'rgba(5,3,15,.85)'; ctx.fillRect(230, 14, 500, 30);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.strokeRect(230, 14, 500, 30);
      const lim = roundT > 30 ? Math.max(70, LIM - (roundT - 30) * 6) : LIM;
      const fp = 480 + (pos / LIM) * 240;
      ctx.fillStyle = 'rgba(255,60,60,.4)'; ctx.fillRect(240, 18, (LIM - lim) / LIM * 240, 22); ctx.fillRect(720 - (LIM - lim) / LIM * 240, 18, (LIM - lim) / LIM * 240, 22);
      ctx.fillStyle = teams[0][0].c; ctx.fillRect(240, 26, 8, 6); ctx.fillStyle = teams[1][0].c; ctx.fillRect(712, 26, 8, 6);
      ctx.fillStyle = '#ff3b3b'; ctx.fillRect(fp - 3, 16, 6, 26);
      const tn = (tm) => tm.map((p) => p.label).join(' + ');
      RG.text(ctx, tn(teams[0]), 120, 22, { size: 13, color: teams[0][0].c });
      RG.text(ctx, tn(teams[1]), 840, 22, { size: 13, color: teams[1][0].c });
      for (let r = 0; r < WIN; r++) {
        ctx.fillStyle = r < wins[0] ? teams[0][0].c : 'rgba(255,255,255,.15)'; ctx.beginPath(); ctx.arc(100 + r * 20, 42, 6, 0, 7); ctx.fill();
        ctx.fillStyle = r < wins[1] ? teams[1][0].c : 'rgba(255,255,255,.15)'; ctx.beginPath(); ctx.arc(840 + r * 20 - 10, 42, 6, 0, 7); ctx.fill();
      }
      RG.text(ctx, 'TUR ' + (round + 1) + ' • ' + ar.n + (roundT > 30 && state === 'play' ? ' • ANİ ÖLÜM!' : ''), 480, 62, { size: 13, color: roundT > 30 ? '#ff5a5a' : '#fff' });
      if (tour >= 0) RG.text(ctx, 'TURNUVA ' + (tour + 1) + '/' + TOUR.length + ': ' + TOUR[tour].n, 480, 80, { size: 11, color: '#8f87bd', shadow: false });
      // QTE kutusu
      if (qte && qte.t > 0 && state === 'play') {
        const pulse = 1 + Math.sin(t * 20) * 0.05;
        ctx.save(); ctx.translate(480, 130); ctx.scale(pulse, pulse);
        ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.fillRect(-170, -34, 340, 68);
        ctx.fillStyle = '#ff3b3b'; ctx.fillRect(-170, 30, 340 * Math.max(0, qte.t / 1.6), 4);
        ctx.restore();
        RG.text(ctx, 'HIZLI TUŞ: ' + (qte.dir === 'u' ? '▲ YUKARI' : '▼ AŞAĞI'), 480, 122, { size: 24, color: '#ff3b3b', shadow: false });
        RG.text(ctx, all.filter((p) => p.human).map((p) => p.label + ' ' + KEYN[p.ki][qte.dir === 'u' ? 2 : 3]).join('   '), 480, 150, { size: 12, color: '#333', shadow: false });
      }
      if (state === 'intro') {
        const c = Math.max(1, 3 - Math.floor(stT / 0.8));
        RG.text(ctx, ar.n.toLocaleUpperCase('tr'), 480, 120, { size: 30, color: '#ffe94a', glow: '#ff8a3d' });
        RG.text(ctx, stT < 2.4 ? c + '' : 'ÇEK!', 480, 180, { size: 56, color: '#fff', glow: '#ff3b3b' });
        if (round === 0) RG.text(ctx, 'İki çekme tuşuna SIRAYLA bas! Aynı tuşa üst üste basmak az çeker.', 480, 225, { size: 14, color: '#fff' });
        if (ar.heavy) RG.text(ctx, 'Çamur: ip ağır', 480, 248, { size: 13, color: '#c89a4a' }); else if (ar.slide) RG.text(ctx, 'Buz: ip kaygan, kolay kayar', 480, 248, { size: 13, color: '#bfeaff' });
      }
      if (state === 'fall' && stT > 0.4) {
        const w = 1 - loser;
        RG.text(ctx, tn(teams[w]) + ' TURU ALDI!', 480, 200, { size: 32, color: teams[w][0].c, glow: '#fff' });
      }
      if (state === 'end' && stT > 0.4) {
        ctx.fillStyle = 'rgba(0,0,0,.75)'; ctx.fillRect(0, 160, W, 230);
        const tm = teams[champ];
        RG.text(ctx, 'MAÇ BİTTİ', 480, 195, { size: 20, color: '#ccc' });
        const single = all.filter((p) => p.human).length === 1 || (hasHuman[champ] && !hasHuman[1 - champ] && tour >= 0);
        RG.text(ctx, single ? (hasHuman[champ] ? 'HALATIN EFENDİSİ SİZSİNİZ!' : 'BOTLAR KAZANDI') : tn(tm) + ' KAZANDI!', 480, 245, { size: 40, color: tm[0].c, glow: '#fff' });
        if (tour >= 0) {
          RG.text(ctx, stars(earned), 480, 295, { size: 34, color: '#ffe94a', glow: '#ffe94a' });
          RG.text(ctx, '★ Kazan   ★ Hiç tur kaybetme   ★ 3+ hızlı tuşta ilk sen bas (' + qteWins + ')', 480, 330, { size: 12, color: '#bbb' });
          if (champ === 0 && tour === TOUR.length - 1) RG.text(ctx, '🏆 TURNUVA ŞAMPİYONU!', 480, 352, { size: 18, color: '#ffe94a' });
        }
        if (stT > 1.5) RG.text(ctx, tour >= 0 && champ === 0 && tour < TOUR.length - 1 ? 'Space / Enter: Sonraki aşama' : 'Space / Enter: Tekrar', 480, 374, { size: 14, color: '#00f0ff' });
      }
    }
    return { update, draw, dbg: () => ({ state, round, wins, pos, vel, teams, pl: all.map((p) => ({ wins: 0 })) }) };
  }

  const PB = (i, w, l) => ({ k: PK[i][w][0], l: l, c: COLORS[i], big: true });
  const QB = (i, w, l) => ({ k: PK[i][w][0], l: l, c: '#fff' });
  const set = (i, tag) => [[PB(i, 'l', '◀ ' + tag), PB(i, 'r', tag + ' ▶')], [QB(i, 'u', '▲'), QB(i, 'd', '▼')]];
  Portal.register('halat-cekme', {
    controls: [['1P', 'A / D çek • W / S hızlı tuş'], ['2P', '← / → • ↑ / ↓'], ['3P', 'J / L • I / K'], ['4P', 'Num4 / Num6 • Num8 / Num5 (F/H • T/G)'], ['Sırayla bas', 'Sol-sağ-sol-sağ!']],
    touch(mode) {
      const d = /^T/.test(mode) ? MODES.b1 : (MODES[mode] || MODES.b1);
      const hum = d.L.concat(d.R).filter((x) => x !== 'b');
      if (hum.length === 1) return { tap: 'Tap', left: [[PB(0, 'l', '◀ ÇEK')], [QB(0, 'u', '▲')]], right: [[PB(0, 'r', 'ÇEK ▶')], [QB(0, 'd', '▼')]] };
      if (hum.length === 2) return { tap: false, leftTitle: (hum[0] + 1) + 'P', rightTitle: (hum[1] + 1) + 'P', left: set(hum[0], ''), right: set(hum[1], '') };
      return { tap: false, left: set(0, '1P').concat(hum.indexOf(2) >= 0 ? set(2, '3P') : []), right: set(1, '2P').concat(hum.indexOf(3) >= 0 ? set(3, '4P') : []) };
    },
    modes(s) {
      const st = s.st || [], open = s.tour || 0;
      return [
        { id: 'b1', label: '1v1: 1P vs Bot', sub: 'Tekli kapışma' },
        { id: 'bt', label: '2v2: 1P + Bot vs 2 Bot', sub: 'Bot takım arkadaşı' },
        { id: '2p', label: '1v1: 1P vs 2P', sub: 'A/D ile ←/→' },
        { id: '2pt', label: '2v2: 1P + 2P vs 2 Bot', sub: 'Birlikte çekin' },
        { id: '2pv', label: '2v2: 1P + Bot vs 2P + Bot', sub: 'Botlu kapışma' },
        { id: '3p', label: '2v2: 1P + 3P vs 2P + Bot', sub: '3 oyuncu', devices: 'tablet-pc' },
        { id: '4p', label: '2v2: 1P + 3P vs 2P + 4P', sub: '4 oyuncu', devices: 'tablet-pc' },
      ].concat(TOUR.map((o, i) => ({ id: 'T' + i, label: 'Turnuva ' + (i + 1) + ': ' + o.n, sub: i <= open ? (o.t === 1 ? '1v1 ' : '2v2 ') + stars(st[i] || 0) : 'Önceki aşamayı kazan', locked: i > open })));
    },
    stat(s) {
      if (!s.played) return '';
      const tot = (s.st || []).reduce((a, b) => a + (b || 0), 0);
      return (s.champ ? '🏆 ' : '') + 'Turnuva ★' + tot + '/' + TOUR.length * 3 + ' • ' + s.played + ' maç';
    },
    cover, create,
  });
})();
