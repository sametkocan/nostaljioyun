/* ==========================================================
   YAKAR TOP ARENASI  (2-4 kişilik aynı klavye parti oyunu)
   Ortadaki fırlatıcı enerji topları atar; toplar duvarlardan sektikçe hızlanır.
   Hızlı (kızgın) top çarparsa can gider. Yavaşlayan topu üstüne yürüyerek al, rakibe fırlat.
   Aksiyon tuşu: elin boşsa YAKALA (doğru anda basarsan top senin olur ve atan can kaybeder),
   top elindeyse FIRLAT. 3 canı biten elenir, son kalan turu alır. 3 tur alan kazanır.
   Tuşlar: 1P WASD + Space • 2P Oklar + Enter • 3P IJKL + O • 4P Num 8456 + Num0 (TFGH + Y)
   ========================================================== */
(function () {
  'use strict';
  const W = 960, H = 540, PR = 15, BR = 9, WIN = 3, LIVES = 3, HOT = 235, MAXV = 860, THROW = 640;
  const COLORS = ['#00e5ff', '#ff3bb0', '#ffe94a', '#39ff88'];
  const PK = [
    { u: ['KeyW'], d: ['KeyS'], l: ['KeyA'], r: ['KeyD'], a: ['Space', 'KeyE'] },
    { u: ['ArrowUp'], d: ['ArrowDown'], l: ['ArrowLeft'], r: ['ArrowRight'], a: ['Enter', 'ShiftRight'] },
    { u: ['KeyI'], d: ['KeyK'], l: ['KeyJ'], r: ['KeyL'], a: ['KeyO', 'KeyU'] },
    { u: ['Numpad8', 'KeyT'], d: ['Numpad5', 'Numpad2', 'KeyG'], l: ['Numpad4', 'KeyF'], r: ['Numpad6', 'KeyH'], a: ['Numpad0', 'KeyY'] },
  ];
  const KEYNAMES = ['WASD', 'Oklar', 'IJKL', 'Num'];
  const BOX = { x0: 40, y0: 66, x1: 920, y1: 524 };
  const ARENAS = [
    { n: 'Klasik Salon', floor: '#140c2a', line: '#7a5cff', launch: [[480, 295]], int: 3.2 },
    { n: 'Sütunlu Avlu', floor: '#1a1020', line: '#ff8a3d', launch: [[480, 295]], int: 3.0, pillars: [[270, 190, 34], [690, 190, 34], [270, 400, 34], [690, 400, 34]] },
    { n: 'Buz Pisti', floor: '#0c1a2e', line: '#9fe8ff', launch: [[480, 295]], int: 3.0, ice: true },
    { n: 'Daralan Duvarlar', floor: '#200a14', line: '#ff3b6b', launch: [[480, 295]], int: 2.8, shrink: true },
    { n: 'İkiz Fırlatıcı', floor: '#0a1e16', line: '#39ff88', launch: [[330, 295], [630, 295]], int: 3.6 },
  ];
  const TOUR = [
    { n: 'Mahalle Maçı', b: 1, s: 0.2 }, { n: 'Okul Turnuvası', b: 1, s: 0.35 }, { n: 'Üçlü Atışma', b: 2, s: 0.3 },
    { n: 'Spor Salonu', b: 1, s: 0.55 }, { n: 'Kalabalık Saha', b: 3, s: 0.4 }, { n: 'Bölge Finali', b: 2, s: 0.58 },
    { n: 'Yakalama Ustası', b: 1, s: 0.8 }, { n: 'Dörtlü Kaos', b: 3, s: 0.62 }, { n: 'Profesyonel Lig', b: 2, s: 0.82 },
    { n: 'Arena Efsanesi', b: 3, s: 0.94 },
  ];
  const MODES = {
    b1: { h: 1, b: 1 }, b3: { h: 1, b: 3 }, '2p': { h: 2, b: 0 }, '2pb': { h: 2, b: 2 },
    '3p': { h: 3, b: 0 }, '3pb': { h: 3, b: 1 }, '4p': { h: 4, b: 0 },
  };
  const stars = (n) => '★★★'.slice(0, n) + '☆☆☆'.slice(0, 3 - n);
  const anyDown = (host, ks) => ks.some((k) => host.down(k));
  const anyHit = (host, ks) => ks.some((k) => host.hit(k));

  function drawCourt(ctx, ar, box, t) {
    ctx.fillStyle = '#05030f'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = ar.floor; ctx.fillRect(box.x0, box.y0, box.x1 - box.x0, box.y1 - box.y0);
    ctx.strokeStyle = 'rgba(255,255,255,.05)'; ctx.lineWidth = 1;
    for (let x = box.x0; x < box.x1; x += 40) { ctx.beginPath(); ctx.moveTo(x, box.y0); ctx.lineTo(x, box.y1); ctx.stroke(); }
    for (let y = box.y0; y < box.y1; y += 40) { ctx.beginPath(); ctx.moveTo(box.x0, y); ctx.lineTo(box.x1, y); ctx.stroke(); }
    if (ar.ice) { ctx.fillStyle = 'rgba(255,255,255,.06)'; for (let i = 0; i < 12; i++) ctx.fillRect(box.x0 + (i * 151) % (box.x1 - box.x0), box.y0 + (i * 89) % (box.y1 - box.y0), 90, 3); }
    ctx.save(); ctx.strokeStyle = ar.line; ctx.shadowColor = ar.line; ctx.shadowBlur = 14; ctx.lineWidth = 4;
    ctx.strokeRect(box.x0, box.y0, box.x1 - box.x0, box.y1 - box.y0);
    ctx.lineWidth = 2; ctx.globalAlpha = 0.5;
    ctx.beginPath(); ctx.arc(480, 295, 70, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(480, box.y0); ctx.lineTo(480, box.y1); ctx.stroke();
    ctx.restore();
    if (ar.pillars) for (const p of ar.pillars) {
      ctx.save(); ctx.shadowColor = ar.line; ctx.shadowBlur = 16;
      ctx.fillStyle = '#2a1830'; ctx.beginPath(); ctx.arc(p[0], p[1], p[2], 0, 7); ctx.fill();
      ctx.strokeStyle = ar.line; ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
      ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.beginPath(); ctx.arc(p[0] - 8, p[1] - 8, p[2] * 0.5, 0, 7); ctx.fill();
    }
    for (const L of ar.launch) {
      ctx.save(); ctx.translate(L[0], L[1]); ctx.rotate(t * 2);
      ctx.fillStyle = '#2b2440'; ctx.beginPath(); ctx.arc(0, 0, 26, 0, 7); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 26, 0, 7); ctx.stroke();
      for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2); ctx.fillStyle = ar.line; ctx.fillRect(10, -4, 16, 8); }
      ctx.restore();
    }
  }
  function drawBot(ctx, p, t) {
    if (p.out && p.fade >= 1) return;
    ctx.save(); ctx.translate(p.x, p.y);
    ctx.globalAlpha = p.out ? 1 - p.fade : (p.inv > 0 && Math.floor(t * 16) % 2 ? 0.4 : 1);
    ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.ellipse(2, 6, PR + 2, PR - 4, 0, 0, 7); ctx.fill();
    if (p.catchT > 0) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.shadowColor = '#fff'; ctx.shadowBlur = 16; ctx.beginPath(); ctx.arc(0, 0, PR + 9, 0, 7); ctx.stroke(); ctx.shadowBlur = 0; }
    ctx.rotate(p.a);
    // paletli gövde
    ctx.fillStyle = '#20203a'; ctx.fillRect(-PR, -PR, PR * 2, 7); ctx.fillRect(-PR, PR - 7, PR * 2, 7);
    ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(0, 0, PR - 3, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.arc(0, 0, PR - 8, 0, 7); ctx.fill();
    // kollar (top tutma)
    ctx.fillStyle = '#ddd'; ctx.fillRect(PR - 6, -9, 10, 4); ctx.fillRect(PR - 6, 5, 10, 4);
    ctx.restore();
    if (RG.cbMode) RG.cbMark(ctx, p.i, p.x, p.y, 5, '#000');
    if (!p.out) {
      RG.text(ctx, p.label, p.x, p.y - PR - 18, { size: 11, color: p.c, shadow: true });
      for (let k = 0; k < LIVES; k++) { ctx.fillStyle = k < p.lives ? '#ff4d6d' : 'rgba(255,255,255,.18)'; ctx.fillRect(p.x - 14 + k * 10, p.y - PR - 10, 7, 5); }
    }
  }
  function ballColor(b, pl) {
    if (b.held >= 0) return pl[b.held].c;
    const sp = Math.hypot(b.vx, b.vy);
    if (sp < HOT) return '#8a8aa0';
    return b.owner >= 0 ? pl[b.owner].c : '#ff5a3a';
  }
  function drawBall(ctx, b, col, t) {
    for (let k = 0; k < b.trail.length; k++) {
      const q = b.trail[k];
      ctx.globalAlpha = (k / b.trail.length) * 0.4; ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(q[0], q[1], BR * (0.4 + 0.6 * k / b.trail.length), 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.save(); ctx.shadowColor = col; ctx.shadowBlur = col === '#8a8aa0' ? 0 : 18;
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(b.x, b.y, BR, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.arc(b.x - 3, b.y - 3, 3, 0, 7); ctx.fill();
    ctx.restore();
  }

  function cover(ctx, w, h, t) {
    ctx.save(); ctx.scale(w / W, h / H);
    const ar = ARENAS[0]; drawCourt(ctx, ar, BOX, t);
    const pl = [[200, 200], [760, 210], [230, 420], [740, 400]].map((q, i) => ({ x: q[0], y: q[1], a: Math.atan2(295 - q[1], 480 - q[0]), c: COLORS[i], i, label: (i + 1) + 'P', lives: 3 - (i % 2), inv: 0, catchT: i === 1 ? 1 : 0, out: false }));
    pl.forEach((p) => drawBot(ctx, p, t));
    const bx = 480 + Math.cos(t * 1.5) * 220, by = 295 + Math.sin(t * 2.1) * 150;
    drawBall(ctx, { x: bx, y: by, trail: [] }, '#ff5a3a', t);
    RG.text(ctx, 'YAKAR TOP', 480, 120, { size: 64, color: '#fff', glow: '#ff5a3a' });
    ctx.restore();
  }

  function create(host) {
    const mode = host.mode || 'b1';
    const tour = /^T\d+$/.test(mode) ? +mode.slice(1) : -1;
    const cfg = tour >= 0 ? { h: 1, b: TOUR[tour].b, s: TOUR[tour].s } : Object.assign({ s: 0.55 }, MODES[mode] || MODES.b1);
    const n = cfg.h + cfg.b;
    const parts = new RG.Particles();
    const pl = [];
    for (let i = 0; i < n; i++) {
      const human = i < cfg.h;
      pl.push({ i, human, c: COLORS[i], label: human ? (i + 1) + 'P' : (n > 2 ? 'BOT ' + (i + 1) : 'BOT'), k: human ? PK[i] : null,
        x: 0, y: 0, vx: 0, vy: 0, a: 0, lives: LIVES, inv: 0, catchT: 0, catchCd: 0, holdT: 0, ball: null, out: false, fade: 0,
        wins: 0, catches: 0, hits: 0, ai: { t: 0, mx: 0, my: 0, holdFor: 0, decided: new Set() } });
    }
    let round = 0, state = 'intro', stT = 0, ar = ARENAS[0], roundT = 0, roundWinner = -1, shake = 0, launchT = 0;
    let balls = [], box = Object.assign({}, BOX), floats = [];
    let done = false, earned = 0, lostRound = false, champ = -1;
    const order = [0, 1, 2, 3, 4].sort(() => Math.random() - 0.5);
    order.unshift(order.splice(order.indexOf(0), 1)[0]);

    function setupRound() {
      ar = ARENAS[order[round % order.length]];
      box = Object.assign({}, BOX); balls = []; floats = []; roundT = 0; launchT = 1.0;
      const spots = [[120, 140], [840, 450], [840, 140], [120, 450]];
      if (n === 2) { spots[1] = [840, 295]; spots[0] = [120, 295]; }
      for (let k = 0; k < n; k++) {
        const p = pl[k];
        p.x = spots[k][0]; p.y = spots[k][1]; p.vx = p.vy = 0; p.a = Math.atan2(295 - p.y, 480 - p.x);
        p.lives = LIVES; p.inv = 0; p.catchT = 0; p.catchCd = 0; p.ball = null; p.holdT = 0; p.out = false; p.fade = 0; p.ai.t = 0; p.ai.decided.clear();
      }
      state = 'intro'; stT = 0;
    }
    setupRound();

    function launch() {
      const alive = balls.length;
      const max = Math.min(5, pl.filter((p) => !p.out).length + 1);
      if (alive >= max) return;
      const L = ar.launch[Math.floor(Math.random() * ar.launch.length)];
      const a = Math.random() * Math.PI * 2;
      const sp = 300 + Math.min(200, roundT * 3);
      balls.push({ x: L[0] + Math.cos(a) * 30, y: L[1] + Math.sin(a) * 30, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, owner: -1, held: -1, bounces: 0, trail: [], id: Math.random() });
      host.sfx('shoot');
      parts.burst(L[0] + Math.cos(a) * 30, L[1] + Math.sin(a) * 30, { n: 10, color: ['#fff', ar.line], speed: 180, life: 0.35, angle: a, spread: 0.6 });
    }
    function hotBall(b, p) { return b.held < 0 && Math.hypot(b.vx, b.vy) >= HOT && b.owner !== p.i; }

    function throwBall(p, dir) {
      const b = p.ball; if (!b) return;
      // nişan yardımı: önündeki 25° içindeki rakibe kilitlen
      let best = null, bd = 0.45;
      for (const o of pl) {
        if (o === p || o.out) continue;
        const da = Math.abs(RG.angleDiff(dir, Math.atan2(o.y - p.y, o.x - p.x)));
        if (da < bd) { bd = da; best = o; }
      }
      if (best) { const tf = RG.dist(p.x, p.y, best.x, best.y) / THROW; dir = Math.atan2(best.y + best.vy * tf * 0.6 - p.y, best.x + best.vx * tf * 0.6 - p.x); }
      b.held = -1; b.owner = p.i; b.bounces = 0;
      b.x = p.x + Math.cos(dir) * (PR + BR + 2); b.y = p.y + Math.sin(dir) * (PR + BR + 2);
      b.vx = Math.cos(dir) * THROW; b.vy = Math.sin(dir) * THROW;
      p.ball = null; p.holdT = 0; p.catchCd = 0.35;
      host.sfx('kick');
    }

    function botThink(p, dt) {
      const s = cfg.s, ai = p.ai;
      // 1) tehlike: üstüme gelen kızgın top
      let threat = null, tmin = 9;
      for (const b of balls) {
        if (!hotBall(b, p)) continue;
        const rx = p.x - b.x, ry = p.y - b.y, v2 = b.vx * b.vx + b.vy * b.vy;
        const tc = (rx * b.vx + ry * b.vy) / v2;
        if (tc < 0 || tc > 0.55 + s * 0.25) continue;
        const cx = b.x + b.vx * tc - p.x, cy = b.y + b.vy * tc - p.y;
        if (Math.hypot(cx, cy) < PR + BR + 14 && tc < tmin) { tmin = tc; threat = { b, cx, cy, tc }; }
      }
      if (threat) {
        const b = threat.b;
        if (!ai.decided.has(b.id)) { ai.decided.add(b.id); b['c' + p.i] = !p.ball && Math.random() < s * 0.75 - 0.05; }
        if (b['c' + p.i] && p.catchCd <= 0 && !p.ball) {
          if (threat.tc < 0.16 + (1 - s) * 0.05) return { x: 0, y: 0, act: true };
          return { x: 0, y: 0 };
        }
        if (Math.random() < 0.35 + s * 0.65) {
          // yolun dik yönünde kaç
          const sp = Math.hypot(b.vx, b.vy); let nx = -b.vy / sp, ny = b.vx / sp;
          if (nx * -threat.cx + ny * -threat.cy < 0) { nx = -nx; ny = -ny; }
          if (p.x + nx * 60 < box.x0 + 20 || p.x + nx * 60 > box.x1 - 20 || p.y + ny * 60 < box.y0 + 20 || p.y + ny * 60 > box.y1 - 20) { nx = -nx; ny = -ny; }
          return { x: nx, y: ny };
        }
      }
      ai.t -= dt;
      const foes = pl.filter((o) => o !== p && !o.out);
      if (p.ball) {
        ai.holdFor -= dt;
        let tgt = null, bd = 1e9;
        for (const o of foes) { const d = RG.dist(p.x, p.y, o.x, o.y) - (o.human ? 40 : 0) + (o.ball ? 60 : 0); if (d < bd) { bd = d; tgt = o; } }
        if (!tgt) return { x: 0, y: 0 };
        const d = RG.dist(p.x, p.y, tgt.x, tgt.y);
        const tf = d / THROW;
        const aim = Math.atan2(tgt.y + tgt.vy * tf * s - p.y, tgt.x + tgt.vx * tf * s - p.x) + RG.rand(-1, 1) * (1 - s) * 0.4;
        if (ai.holdFor <= 0 && d < 420) { p.aimDir = aim; ai.holdFor = RG.rand(0.3, 1.1) * (1.3 - s); return { x: 0, y: 0, act: true, aim }; }
        // yaklaş ama çok değil
        const want = d > 300 ? 1 : d < 150 ? -1 : 0;
        return { x: (tgt.x - p.x) / d * want, y: (tgt.y - p.y) / d * want, aimOnly: aim };
      }
      if (ai.t <= 0) {
        ai.t = 0.15 + (1 - s) * 0.3;
        // soğuk top var mı, en yakın ben miyim?
        let best = null, bs = 1e9;
        for (const b of balls) {
          if (b.held >= 0 || Math.hypot(b.vx, b.vy) >= HOT + 40) continue;
          const dm = RG.dist(p.x, p.y, b.x, b.y);
          const rival = Math.min(...foes.filter((o) => !o.ball).map((o) => RG.dist(o.x, o.y, b.x, b.y)), 1e9);
          const sc = dm - (rival < dm ? 0 : 120) + (Math.hypot(b.vx, b.vy) > 120 ? 40 : 0);
          if (sc < bs) { bs = sc; best = b; }
        }
        if (best) { ai.gx = best.x; ai.gy = best.y; }
        else {
          // top tutan rakipten uzak dur, ortadan çok uzaklaşma
          let gx = 480 + Math.cos(p.i * 1.9 + roundT * 0.2) * 230, gy = 295 + Math.sin(p.i * 1.9 + roundT * 0.2) * 140;
          for (const o of foes) if (o.ball) { const d = Math.max(60, RG.dist(p.x, p.y, o.x, o.y)); gx += (p.x - o.x) / d * 260; gy += (p.y - o.y) / d * 200; }
          ai.gx = RG.clamp(gx + RG.rand(-80, 80), box.x0 + 50, box.x1 - 50); ai.gy = RG.clamp(gy + RG.rand(-60, 60), box.y0 + 50, box.y1 - 50);
        }
      }
      const dx = ai.gx - p.x, dy = ai.gy - p.y, d = Math.hypot(dx, dy);
      return d < 8 ? { x: 0, y: 0 } : { x: dx / d, y: dy / d };
    }

    function input(p) {
      const st = host.stick ? host.stick(p.k.u[0]) : null;
      let x = (anyDown(host, p.k.r) ? 1 : 0) - (anyDown(host, p.k.l) ? 1 : 0);
      let y = (anyDown(host, p.k.d) ? 1 : 0) - (anyDown(host, p.k.u) ? 1 : 0);
      if (st) { x = st.x; y = st.y; }
      return { x, y, act: anyHit(host, p.k.a) };
    }

    function hitPlayer(p, b) {
      const sp = Math.hypot(b.vx, b.vy);
      p.lives--; p.inv = 1.2; shake = 7;
      p.vx += b.vx / sp * 380; p.vy += b.vy / sp * 380;
      if (b.owner >= 0 && b.owner !== p.i) pl[b.owner].hits++;
      host.sfx(p.lives <= 0 ? 'die' : 'hit');
      parts.burst(p.x, p.y, { n: 18, color: [p.c, '#fff', '#ff5a3a'], speed: 240, life: 0.5 });
      floats.push({ x: p.x, y: p.y - 30, s: p.lives <= 0 ? 'ELENDİ!' : '-1 ❤', c: '#ff4d6d', t: 1 });
      // top seker ve soğur
      b.vx = -b.vx * 0.3; b.vy = -b.vy * 0.3; b.owner = -1;
      if (p.lives <= 0) {
        p.out = true; p.fade = 0;
        if (p.ball) { p.ball.held = -1; p.ball.vx = p.ball.vy = 0; p.ball = null; }
        parts.burst(p.x, p.y, { n: 40, color: [p.c, '#fff'], speed: 320, life: 0.9 });
      }
    }

    function finishRound(winner) {
      state = 'roundEnd'; stT = 0; roundWinner = winner;
      if (winner >= 0) {
        pl[winner].wins++; host.sfx('coin');
        if (tour >= 0 && winner !== 0) lostRound = true;
        if (pl[winner].wins >= WIN) { champ = winner; return finishMatch(); }
      } else if (tour >= 0) lostRound = true;
    }
    function finishMatch() {
      state = 'end'; stT = 0;
      if (done) return; done = true;
      host.sfx('whistle');
      const s = host.load();
      const upd = { played: (s.played || 0) + 1, catches: (s.catches || 0) + pl.filter((p) => p.human).reduce((a, p) => a + p.catches, 0) };
      if (tour >= 0) {
        const won = champ === 0;
        earned = won ? 1 + (!lostRound ? 1 : 0) + (pl[0].catches >= 3 ? 1 : 0) : 0;
        const st = (s.st || []).slice(); st[tour] = Math.max(st[tour] || 0, earned); upd.st = st;
        if (won) upd.tour = Math.max(s.tour || 0, Math.min(TOUR.length - 1, tour + 1));
        if (won && tour === TOUR.length - 1) upd.champ = 1;
      }
      host.save(upd);
      setTimeout(() => host.sfx(pl[champ].human ? 'win' : 'lose'), 600);
    }

    function update(dt) {
      parts.update(dt);
      stT += dt;
      if (shake > 0) shake = Math.max(0, shake - dt * 30);
      for (const f of floats) { f.t -= dt; f.y -= dt * 30; }
      floats = floats.filter((f) => f.t > 0);
      for (const p of pl) if (p.out) p.fade = Math.min(1, p.fade + dt * 1.5);
      const anyKey = () => host.hit('Space') || host.hit('Enter') || host.hit('Tap') || PK.slice(0, cfg.h).some((k) => anyHit(host, k.a));
      if (state === 'end') {
        if (stT > 1.5 && anyKey()) {
          if (tour >= 0 && champ === 0 && tour < TOUR.length - 1) host.setMode('T' + (tour + 1));
          else host.setMode(mode);
        }
        return;
      }
      if (state === 'roundEnd') { if (stT > 2.4) { round++; setupRound(); } return; }
      if (state === 'intro') { if (stT > 1.6) { state = 'play'; host.sfx('whistle'); } return; }
      roundT += dt;
      // daralan duvarlar
      if (ar.shrink && roundT > 15) {
        const k = Math.min(1, (roundT - 15) / 40);
        box = { x0: BOX.x0 + 240 * k, y0: BOX.y0 + 110 * k, x1: BOX.x1 - 240 * k, y1: BOX.y1 - 110 * k };
      }
      launchT -= dt;
      const interval = roundT > 40 ? ar.int * 0.6 : ar.int;
      if (launchT <= 0) { launchT = interval; launch(); }

      // oyuncular
      for (const p of pl) {
        if (p.out) continue;
        p.inv = Math.max(0, p.inv - dt); p.catchT = Math.max(0, p.catchT - dt); p.catchCd = Math.max(0, p.catchCd - dt);
        const inp = p.human ? input(p) : botThink(p, dt);
        let mx = inp.x, my = inp.y; const ml = Math.hypot(mx, my);
        if (ml > 1) { mx /= ml; my /= ml; }
        if (ml > 0.2) p.a = Math.atan2(my, mx);
        if (inp.aimOnly != null) p.a = inp.aimOnly;
        if (inp.act) {
          if (p.ball) throwBall(p, inp.aim != null ? inp.aim : p.a);
          else if (p.catchCd <= 0) { p.catchT = 0.3; p.catchCd = 0.85; host.sfx('whoosh'); }
        }
        if (p.ball) {
          p.holdT += dt;
          if (p.holdT > 4) throwBall(p, p.a); // çok bekleyen otomatik atar
        }
        const sp = (p.ball ? 185 : 215) * (p.catchT > 0 ? 0.45 : 1);
        const acc = ar.ice ? 2.2 : 12;
        p.vx += (mx * sp - p.vx) * Math.min(1, acc * dt); p.vy += (my * sp - p.vy) * Math.min(1, acc * dt);
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.x < box.x0 + PR) { p.x = box.x0 + PR; p.vx = Math.abs(p.vx) * 0.4; }
        if (p.x > box.x1 - PR) { p.x = box.x1 - PR; p.vx = -Math.abs(p.vx) * 0.4; }
        if (p.y < box.y0 + PR) { p.y = box.y0 + PR; p.vy = Math.abs(p.vy) * 0.4; }
        if (p.y > box.y1 - PR) { p.y = box.y1 - PR; p.vy = -Math.abs(p.vy) * 0.4; }
        if (ar.pillars) for (const c of ar.pillars) {
          const d = RG.dist(p.x, p.y, c[0], c[1]), md = c[2] + PR;
          if (d < md && d > 0) { p.x = c[0] + (p.x - c[0]) / d * md; p.y = c[1] + (p.y - c[1]) / d * md; }
        }
        if (p.ball) { p.ball.x = p.x + Math.cos(p.a) * (PR + 4); p.ball.y = p.y + Math.sin(p.a) * (PR + 4); }
      }
      // oyuncu-oyuncu itişme
      for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) {
        const A = pl[a], B = pl[b]; if (A.out || B.out) continue;
        const dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy), md = PR * 2;
        if (d < md && d > 0) { const nx = dx / d, ny = dy / d, pen = (md - d) / 2; A.x -= nx * pen; A.y -= ny * pen; B.x += nx * pen; B.y += ny * pen; }
      }
      // toplar
      for (const b of balls) {
        if (b.held >= 0) { b.trail.length = 0; continue; }
        let sp = Math.hypot(b.vx, b.vy);
        // sürtünme: hızlı top az, yavaş top çok yavaşlar
        const fr = sp > HOT ? 0.06 : 0.9;
        const ns = Math.max(0, sp - sp * fr * dt - (sp < 60 ? 40 * dt : 0));
        if (sp > 0) { b.vx *= ns / sp; b.vy *= ns / sp; }
        b.x += b.vx * dt; b.y += b.vy * dt;
        let bounced = false;
        if (b.x < box.x0 + BR) { b.x = box.x0 + BR; b.vx = Math.abs(b.vx); bounced = true; }
        if (b.x > box.x1 - BR) { b.x = box.x1 - BR; b.vx = -Math.abs(b.vx); bounced = true; }
        if (b.y < box.y0 + BR) { b.y = box.y0 + BR; b.vy = Math.abs(b.vy); bounced = true; }
        if (b.y > box.y1 - BR) { b.y = box.y1 - BR; b.vy = -Math.abs(b.vy); bounced = true; }
        if (ar.pillars) for (const c of ar.pillars) {
          const d = RG.dist(b.x, b.y, c[0], c[1]), md = c[2] + BR;
          if (d < md && d > 0) {
            const nx = (b.x - c[0]) / d, ny = (b.y - c[1]) / d, vn = b.vx * nx + b.vy * ny;
            b.x = c[0] + nx * md; b.y = c[1] + ny * md;
            if (vn < 0) { b.vx -= 2 * vn * nx; b.vy -= 2 * vn * ny; bounced = true; }
          }
        }
        if (bounced) {
          sp = Math.hypot(b.vx, b.vy);
          if (sp > HOT * 0.8) {
            const k = Math.min(MAXV, sp * 1.1) / sp; b.vx *= k; b.vy *= k; b.bounces++;
            if (b.bounces >= 3) b.owner = -1; // 3 sekişten sonra atanı da yakar
            host.sfx('bounce');
            parts.burst(b.x, b.y, { n: 5, color: ballColor(b, pl), speed: 120, life: 0.25 });
          }
        }
        b.trail.push([b.x, b.y]); if (b.trail.length > 8) b.trail.shift();
        // oyunculara çarpma / yakalama / alma
        for (const p of pl) {
          if (p.out || b.held >= 0) continue;
          if (RG.dist(p.x, p.y, b.x, b.y) > PR + BR) continue;
          const v = Math.hypot(b.vx, b.vy);
          if (hotBall(b, p)) {
            if (p.catchT > 0 && !p.ball) {
              // YAKALADI
              b.held = p.i; p.ball = b; p.holdT = 0; p.catchT = 0; p.catches++;
              host.sfx('coin'); shake = 4;
              parts.burst(b.x, b.y, { n: 20, color: ['#fff', p.c], speed: 200, life: 0.4 });
              floats.push({ x: p.x, y: p.y - 34, s: 'YAKALADI!', c: '#fff', t: 1 });
              const th = b.owner >= 0 ? pl[b.owner] : null;
              if (th && !th.out && th !== p && th.inv <= 0) {
                th.lives--; th.inv = 1.0; floats.push({ x: th.x, y: th.y - 30, s: th.lives <= 0 ? 'ELENDİ!' : '-1 ❤', c: '#ff4d6d', t: 1 });
                host.sfx(th.lives <= 0 ? 'die' : 'hit');
                if (th.lives <= 0) { th.out = true; th.fade = 0; if (th.ball) { th.ball.held = -1; th.ball.vx = th.ball.vy = 0; th.ball = null; } parts.burst(th.x, th.y, { n: 40, color: [th.c, '#fff'], speed: 320, life: 0.9 }); }
              }
            } else if (p.inv <= 0) hitPlayer(p, b);
          } else if (!p.ball && v < HOT) {
            b.held = p.i; p.ball = b; p.holdT = 0; host.sfx('click');
          }
        }
      }
      const alive = pl.filter((p) => !p.out);
      if (alive.length <= 1) finishRound(alive.length ? alive[0].i : -1);
    }

    function draw(ctx) {
      const t = performance.now() / 1000;
      ctx.save();
      if (shake > 0) ctx.translate(RG.rand(-shake, shake), RG.rand(-shake, shake));
      drawCourt(ctx, ar, box, t);
      for (const b of balls) if (b.held < 0) drawBall(ctx, b, ballColor(b, pl), t);
      for (const p of pl) {
        drawBot(ctx, p, t);
        if (p.ball) drawBall(ctx, p.ball, p.c, t);
        if (p.ball && p.human && !p.out) { // nişan çizgisi
          ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.setLineDash([6, 8]); ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + Math.cos(p.a) * 120, p.y + Math.sin(p.a) * 120); ctx.stroke(); ctx.setLineDash([]);
        }
      }
      parts.draw(ctx);
      for (const f of floats) { ctx.globalAlpha = Math.min(1, f.t * 2); RG.text(ctx, f.s, f.x, f.y, { size: 14, color: f.c, shadow: true }); }
      ctx.globalAlpha = 1;
      ctx.restore();
      pl.forEach((p, k) => {
        const x = 14 + k * 124;
        ctx.fillStyle = 'rgba(5,3,15,.85)'; ctx.fillRect(x, 6, 116, 52);
        ctx.strokeStyle = p.c; ctx.lineWidth = 2; ctx.strokeRect(x, 6, 116, 52);
        RG.text(ctx, p.label + (p.human ? ' [' + KEYNAMES[p.i] + ']' : ''), x + 58, 18, { size: 11, color: p.c, shadow: false });
        for (let r = 0; r < WIN; r++) { ctx.fillStyle = r < p.wins ? p.c : 'rgba(255,255,255,.15)'; ctx.beginPath(); ctx.arc(x + 20 + r * 16, 36, 5, 0, 7); ctx.fill(); }
        RG.text(ctx, p.out ? '✖' : '❤'.repeat(Math.max(0, p.lives)), x + 90, 36, { size: 11, color: '#ff4d6d', shadow: false });
        RG.text(ctx, 'yakalama ' + p.catches, x + 58, 50, { size: 9, color: '#aaa', shadow: false });
      });
      RG.text(ctx, 'TUR ' + (round + 1) + ' • ' + ar.n, 830, 20, { size: 13, color: '#fff' });
      if (roundT > 40 && state === 'play') RG.text(ctx, 'KAOS ZAMANI!', 830, 40, { size: 13, color: '#ff5a3a' });
      if (tour >= 0) RG.text(ctx, 'TURNUVA ' + (tour + 1) + '/' + TOUR.length + ': ' + TOUR[tour].n, 830, 56, { size: 11, color: '#8f87bd', shadow: false });
      if (state === 'intro') {
        RG.text(ctx, 'TUR ' + (round + 1), 480, 210, { size: 44, color: '#fff', glow: '#ff5a3a' });
        RG.text(ctx, ar.n.toLocaleUpperCase('tr') + (ar.ice ? ' • KAYGAN' : ar.shrink ? ' • DUVARLAR DARALIR' : ar.pillars ? ' • SÜTUNLARDAN SEKER' : ''), 480, 255, { size: 18, color: '#ffe94a' });
        if (round === 0) RG.text(ctx, 'Gri topu al, aksiyonla fırlat • Kızgın top gelirken doğru anda bas: YAKALA!', 480, 290, { size: 14, color: '#fff' });
      }
      if (state === 'roundEnd') {
        const w = roundWinner >= 0 ? pl[roundWinner] : null;
        RG.text(ctx, w ? w.label + ' TURU ALDI!' : 'BERABERE!', 480, 120, { size: 36, color: w ? w.c : '#fff', glow: '#fff' });
      }
      if (state === 'end' && stT > 0.4) {
        ctx.fillStyle = 'rgba(0,0,0,.75)'; ctx.fillRect(0, 160, W, 230);
        const w = pl[champ];
        RG.text(ctx, 'MAÇ BİTTİ', 480, 195, { size: 20, color: '#ccc' });
        RG.text(ctx, cfg.h === 1 ? (champ === 0 ? 'ARENANIN YILDIZI SENSİN!' : 'BOT KAZANDI') : w.label + ' KAZANDI!', 480, 245, { size: 42, color: w.c, glow: '#fff' });
        if (tour >= 0) {
          RG.text(ctx, stars(earned), 480, 295, { size: 34, color: '#ffe94a', glow: '#ffe94a' });
          RG.text(ctx, '★ Kazan   ★ Hiç tur kaybetme   ★ Maçta 3+ top yakala (' + pl[0].catches + ')', 480, 330, { size: 12, color: '#bbb' });
          if (champ === 0 && tour === TOUR.length - 1) RG.text(ctx, '🏆 TURNUVA ŞAMPİYONU!', 480, 352, { size: 18, color: '#ffe94a' });
        }
        if (stT > 1.5) RG.text(ctx, tour >= 0 && champ === 0 && tour < TOUR.length - 1 ? 'Space / Enter: Sonraki aşama' : 'Space / Enter: Tekrar', 480, 374, { size: 14, color: '#00f0ff' });
      }
    }
    return { update, draw, dbg: () => ({ pl, state, round, balls }) };
  }

  const ST = (i) => ({ stick: [PK[i].u[0], PK[i].d[0], PK[i].l[0], PK[i].r[0]], c: COLORS[i] });
  const AB = (i, l) => ({ k: PK[i].a[0], l: l, c: COLORS[i], big: true });
  Portal.register('yakar-top', {
    controls: [['1P', 'WASD + Space'], ['2P', 'Oklar + Enter'], ['3P', 'IJKL + O'], ['4P', 'Num 8456 + Num0 (TFGH + Y)'], ['Aksiyon', 'Top varsa fırlat, yoksa yakala']],
    touch(mode) {
      const h = /^T/.test(mode) ? 1 : (MODES[mode] || { h: 1 }).h;
      if (h === 1) return { tap: 'Tap', left: [[ST(0)]], right: [[AB(0, 'AT / TUT')]] };
      if (h === 2) return { tap: false, leftTitle: '1P', rightTitle: '2P', left: [[ST(0), AB(0, 'AT')]], right: [[AB(1, 'AT'), ST(1)]] };
      return { tap: false, left: [[ST(2), AB(2, '3P')], [ST(0), AB(0, '1P')]], right: h >= 4 ? [[AB(3, '4P'), ST(3)], [AB(1, '2P'), ST(1)]] : [[AB(1, '2P'), ST(1)]] };
    },
    modes(s) {
      const st = s.st || [], open = s.tour || 0;
      return [
        { id: 'b1', label: '1P vs Bot', sub: 'Tek rakip' },
        { id: 'b3', label: '1P vs 3 Bot', sub: 'Herkes herkese' },
        { id: '2p', label: '2 Oyuncu', sub: 'WASD ve Oklar' },
        { id: '2pb', label: '2 Oyuncu + 2 Bot', sub: 'Dörtlü kaos' },
        { id: '3p', label: '3 Oyuncu', sub: '+ IJKL', devices: 'tablet-pc' },
        { id: '3pb', label: '3 Oyuncu + 1 Bot', sub: 'Dörtlü kaos', devices: 'tablet-pc' },
        { id: '4p', label: '4 Oyuncu', sub: '+ Numpad / TFGH', devices: 'tablet-pc' },
      ].concat(TOUR.map((o, i) => ({ id: 'T' + i, label: 'Turnuva ' + (i + 1) + ': ' + o.n, sub: i <= open ? (o.b + 1) + ' oyuncu ' + stars(st[i] || 0) : 'Önceki aşamayı kazan', locked: i > open })));
    },
    stat(s) {
      if (!s.played) return '';
      const tot = (s.st || []).reduce((a, b) => a + (b || 0), 0);
      return (s.champ ? '🏆 ' : '') + 'Turnuva ★' + tot + '/' + TOUR.length * 3 + ' • ' + (s.catches || 0) + ' yakalama';
    },
    cover, create,
  });
})();
