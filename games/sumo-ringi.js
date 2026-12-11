/* ==========================================================
   SUMO RİNGİ  (2-4 kişilik tek tuşlu parti oyunu)
   Güreşçiler kendi etrafında döner. Tuşa bas: baktığın yöne atıl.
   Basılı tut: güç topla (dönüş yavaşlar), bırak: güçlü atılış.
   Her atılıştan sonra dönüş yönü tersine döner. Ringden düşen elenir.
   Tuşlar: 1P W • 2P ↑ • 3P I • 4P Numpad 8 (ya da P)
   Her tur farklı ring (klasik, buz, tamponlu, dönen, küçülen). 3 tur alan kazanır.
   ========================================================== */
(function () {
  'use strict';
  const W = 960, H = 540, CX = 480, CY = 300, R0 = 212, PR = 24, WIN = 3;
  const COLORS = ['#00e5ff', '#ff3bb0', '#ffe94a', '#39ff88'];
  const KEYS = [['KeyW'], ['ArrowUp'], ['KeyI'], ['Numpad8', 'KeyP']];
  const KEYNAMES = ['W', '↑', 'I', 'Num8'];
  const ARENAS = [
    { n: 'Klasik Dohyo', fr: 2.4, col: '#d9b77a' },
    { n: 'Buz Ringi', fr: 0.55, col: '#bfe8ff', ice: true },
    { n: 'Tamponlu Ring', fr: 2.2, col: '#d0a0ff', bumper: true },
    { n: 'Dönen Zemin', fr: 2.0, col: '#ffb27a', spin: 0.9 },
    { n: 'Küçülen Ring', fr: 2.4, col: '#ff8a8a', shrink: 2.2 },
  ];
  // Turnuva: [bot sayısı, beceri]
  const TOUR = [
    { n: 'Köy Güreşi', b: 1, s: 0.15 }, { n: 'Kasaba Kupası', b: 1, s: 0.3 }, { n: 'Üçlü Arbede', b: 2, s: 0.3 },
    { n: 'Şehir Şampiyonu', b: 1, s: 0.5 }, { n: 'Kalabalık Ring', b: 3, s: 0.35 }, { n: 'Bölge Finali', b: 2, s: 0.5 },
    { n: 'Usta Rikishi', b: 1, s: 0.72 }, { n: 'Dörtlü Kaos', b: 3, s: 0.55 }, { n: 'Ozeki Sınavı', b: 2, s: 0.75 },
    { n: 'Yokozuna', b: 3, s: 0.9 },
  ];
  const MODES = {
    'b1': { h: 1, b: 1 }, 'b3': { h: 1, b: 3 }, '2p': { h: 2, b: 0 }, '2pb': { h: 2, b: 2 },
    '3p': { h: 3, b: 0 }, '3pb': { h: 3, b: 1 }, '4p': { h: 4, b: 0 },
  };
  const stars = (n) => '★★★'.slice(0, n) + '☆☆☆'.slice(0, 3 - n);

  function drawRing(ctx, ar, rad, t, rot) {
    ctx.fillStyle = '#0a0716'; ctx.fillRect(0, 0, W, H);
    // tatami desen
    ctx.strokeStyle = 'rgba(120,90,200,.12)'; ctx.lineWidth = 2;
    for (let x = 0; x < W; x += 80) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y < H; y += 60) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    // dış zemin (kaide)
    ctx.fillStyle = '#2a1d10'; ctx.beginPath(); ctx.arc(CX, CY + 10, R0 + 40, 0, 7); ctx.fill();
    ctx.fillStyle = '#6b4a24'; ctx.beginPath(); ctx.arc(CX, CY, R0 + 34, 0, 7); ctx.fill();
    // ring
    const g = ctx.createRadialGradient(CX, CY, 20, CX, CY, rad);
    g.addColorStop(0, ar.ice ? '#eaf8ff' : '#f2dcae'); g.addColorStop(1, ar.col);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(CX, CY, rad, 0, 7); ctx.fill();
    if (ar.ice) {
      ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 2;
      for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3; ctx.beginPath(); ctx.moveTo(CX + Math.cos(a) * 40, CY + Math.sin(a) * 40); ctx.lineTo(CX + Math.cos(a + 0.2) * rad * 0.8, CY + Math.sin(a + 0.2) * rad * 0.8); ctx.stroke(); }
    }
    if (ar.spin) {
      ctx.save(); ctx.translate(CX, CY); ctx.rotate(rot);
      ctx.strokeStyle = 'rgba(120,60,0,.35)'; ctx.lineWidth = 4;
      for (let i = 0; i < 8; i++) { ctx.rotate(Math.PI / 4); ctx.beginPath(); ctx.moveTo(40, 0); ctx.lineTo(rad - 10, 0); ctx.stroke(); }
      ctx.restore();
    }
    // başlangıç çizgileri
    ctx.fillStyle = 'rgba(60,30,10,.55)';
    ctx.fillRect(CX - 40, CY - 4, 22, 8); ctx.fillRect(CX + 18, CY - 4, 22, 8);
    // saman kenar
    ctx.save(); ctx.strokeStyle = '#c99a4a'; ctx.lineWidth = 9; ctx.setLineDash([16, 6]);
    ctx.beginPath(); ctx.arc(CX, CY, rad, 0, 7); ctx.stroke(); ctx.restore();
    if (rad < R0 - 2) {
      ctx.strokeStyle = 'rgba(255,60,60,' + (0.4 + 0.3 * Math.sin(t * 8)) + ')'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(CX, CY, rad + 8, 0, 7); ctx.stroke();
    }
  }
  function drawWrestler(ctx, w, t) {
    if (w.fall >= 1) return;
    const s = 1 - w.fall * 0.7;
    ctx.save(); ctx.translate(w.x, w.y); ctx.scale(s, s);
    ctx.globalAlpha = 1 - w.fall * 0.8;
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(3, 6, PR + 2, PR - 2, 0, 0, 7); ctx.fill();
    // güç toplama halkası
    if (w.charge > 0) {
      ctx.strokeStyle = w.c; ctx.lineWidth = 4; ctx.shadowColor = w.c; ctx.shadowBlur = 16;
      ctx.beginPath(); ctx.arc(0, 0, PR + 8, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, w.charge / 0.8)); ctx.stroke();
      ctx.shadowBlur = 0;
    }
    // yön oku
    ctx.rotate(w.a);
    ctx.fillStyle = w.c; ctx.globalAlpha *= 0.85;
    ctx.beginPath(); ctx.moveTo(PR + 22, 0); ctx.lineTo(PR + 8, -9); ctx.lineTo(PR + 8, 9); ctx.fill();
    ctx.globalAlpha = 1 - w.fall * 0.8;
    // gövde
    ctx.fillStyle = '#f0c49a'; ctx.beginPath(); ctx.arc(0, 0, PR, 0, 7); ctx.fill();
    ctx.strokeStyle = w.c; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(0, 0, PR - 5, 0, 7); ctx.stroke(); // mawashi
    // kollar
    const push = w.dashT > 0 ? 8 : 0;
    ctx.fillStyle = '#e8b384';
    ctx.beginPath(); ctx.arc(PR * 0.55 + push, -PR * 0.75, 8, 0, 7); ctx.arc(PR * 0.55 + push, PR * 0.75, 8, 0, 7); ctx.fill();
    // kafa + topuz
    ctx.fillStyle = '#f5cfa8'; ctx.beginPath(); ctx.arc(PR * 0.35, 0, 12, 0, 7); ctx.fill();
    ctx.fillStyle = '#1a1010'; ctx.beginPath(); ctx.arc(PR * 0.1, 0, 7, 0, 7); ctx.fill();
    ctx.restore();
    RG.text(ctx, w.label, w.x, w.y - PR - 14, { size: 12, color: w.c, shadow: true });
    if (w.stunT > 0) RG.text(ctx, '✦', w.x + Math.cos(t * 10) * 14, w.y - 4 + Math.sin(t * 10) * 8, { size: 12, color: '#fff', shadow: false });
  }

  function cover(ctx, w, h, t) {
    ctx.save(); ctx.scale(w / W, h / H);
    drawRing(ctx, ARENAS[0], R0, t, 0);
    const A = [{ x: CX - 70 + Math.sin(t * 2) * 30, y: CY, a: t * 3, c: COLORS[0], label: '1P' }, { x: CX + 80, y: CY - 30, a: Math.PI + Math.sin(t) * 0.6, c: COLORS[1], label: '2P' },
      { x: CX + 40, y: CY + 110, a: -t * 3, c: COLORS[2], label: '3P' }, { x: CX - 40, y: CY - 130, a: t * 2 + 1, c: COLORS[3], label: '4P' }];
    for (const a of A) drawWrestler(ctx, Object.assign({ fall: 0, charge: (Math.sin(t * 3) + 1) * 0.3, dashT: 0, stunT: 0 }, a), t);
    RG.text(ctx, 'SUMO RİNGİ', CX, 46, { size: 64, color: '#fff', glow: '#ff3b3b' });
    ctx.restore();
  }

  function create(host) {
    const mode = host.mode || 'b1';
    const tour = /^T\d+$/.test(mode) ? +mode.slice(1) : -1;
    const cfg = tour >= 0 ? { h: 1, b: TOUR[tour].b, s: TOUR[tour].s } : Object.assign({ s: 0.5 }, MODES[mode] || MODES.b1);
    const n = cfg.h + cfg.b;
    const parts = new RG.Particles();
    const wr = [];
    for (let i = 0; i < n; i++) {
      const human = i < cfg.h;
      wr.push({
        i, human, c: COLORS[i], label: human ? (i + 1) + 'P' : (n > 2 ? 'BOT ' + (i + 1) : 'BOT'), keys: human ? KEYS[i] : null,
        x: 0, y: 0, vx: 0, vy: 0, a: 0, spinDir: 1, charge: 0, holding: false, cd: 0, dashT: 0, stunT: 0,
        out: false, fall: 0, wins: 0, ai: { wait: 0, target: null }, lastHitBy: -1,
      });
    }
    let round = 0, state = 'intro', stT = 0, rad = R0, arena = ARENAS[0], rot = 0, roundT = 0, matchT = 0, roundWinner = -1, shake = 0;
    let done = false, earned = 0, lostRound = false, champ = -1;
    const arenaOrder = [0, 1, 2, 3, 4].sort(() => Math.random() - 0.5);
    arenaOrder.unshift(arenaOrder.splice(arenaOrder.indexOf(0), 1)[0]); // ilk tur klasik

    function setupRound() {
      arena = ARENAS[arenaOrder[round % arenaOrder.length]];
      rad = R0; roundT = 0; rot = 0;
      for (let k = 0; k < n; k++) {
        const w = wr[k];
        const ang = n === 2 ? (k ? 0 : Math.PI) : Math.PI + k * Math.PI * 2 / n;
        w.x = CX + Math.cos(ang) * 110; w.y = CY + Math.sin(ang) * 110;
        w.vx = w.vy = 0; w.a = ang + Math.PI + RG.rand(-1.2, 1.2); w.spinDir = k % 2 ? -1 : 1;
        w.charge = 0; w.holding = false; w.armed = false; w.cd = 0.3; w.dashT = 0; w.stunT = 0; w.out = false; w.fall = 0; w.lastHitBy = -1;
        w.ai.wait = RG.rand(0.2, 0.6);
      }
      state = 'intro'; stT = 0;
    }
    setupRound();

    function dash(w, power) {
      const sp = 430 + power * 620;
      w.vx += Math.cos(w.a) * sp; w.vy += Math.sin(w.a) * sp;
      w.dashT = 0.28; w.cd = 0.42; w.spinDir *= -1;
      host.sfx(power > 0.6 ? 'heavy' : 'whoosh');
      parts.burst(w.x - Math.cos(w.a) * PR, w.y - Math.sin(w.a) * PR, { n: 8 + Math.round(power * 10), color: arena.ice ? '#fff' : '#e8cc8f', speed: 160, life: 0.4, angle: w.a + Math.PI, spread: 0.6 });
    }

    function botThink(w, dt) {
      const s = cfg.s, ai = w.ai;
      const fx = Math.cos(w.a), fy = Math.sin(w.a);
      const dc = RG.dist(w.x, w.y, CX, CY);
      const tc = Math.atan2(CY - w.y, CX - w.x);
      // kenardaysam merkeze dönük olunca atıl
      if (dc > rad - 55 - s * 25) {
        if (Math.abs(RG.angleDiff(w.a, tc)) < 0.35 + (1 - s) * 0.3 && w.cd <= 0) return { tap: true };
        return {};
      }
      ai.wait -= dt;
      if (ai.wait > 0 || w.cd > 0) return {};
      let best = null, bs = -1e9;
      for (const o of wr) {
        if (o === w || o.out) continue;
        const d = RG.dist(w.x, w.y, o.x, o.y);
        const edge = RG.dist(o.x, o.y, CX, CY) / rad; // kenara yakın hedefi tercih et
        const sc = -d * 0.6 + edge * 220 * s + (o.human ? 30 : 0);
        if (sc > bs) { bs = sc; best = o; }
      }
      if (!best) return {};
      const ta = Math.atan2(best.y + best.vy * 0.15 - w.y, best.x + best.vx * 0.15 - w.x);
      const tol = 0.12 + (1 - s) * 0.45;
      if (Math.abs(RG.angleDiff(w.a, ta)) < tol) {
        // atılış sonrası ringde kalabilir miyim?
        const land = { x: w.x + fx * 140, y: w.y + fy * 140 };
        const safe = RG.dist(land.x, land.y, CX, CY) < rad - 10 || RG.dist(w.x, w.y, best.x, best.y) < 140;
        if (safe || Math.random() > s) {
          ai.wait = RG.rand(0.15, 0.5) * (1.4 - s);
          const strong = s > 0.45 && RG.dist(w.x, w.y, best.x, best.y) > 120 && Math.random() < s;
          return strong ? { hold: 0.35 + s * 0.4 } : { tap: true };
        }
      }
      return {};
    }

    function finishRound(winner) {
      state = 'roundEnd'; stT = 0; roundWinner = winner;
      if (winner >= 0) {
        wr[winner].wins++;
        host.sfx('coin');
        if (tour >= 0 && winner !== 0) lostRound = true;
        if (wr[winner].wins >= WIN) { champ = winner; return finishMatch(); }
      } else { host.sfx('lose'); if (tour >= 0) lostRound = true; }
    }
    function finishMatch() {
      state = 'end'; stT = 0;
      if (done) return; done = true;
      host.sfx('whistle');
      const s = host.load();
      const humanWon = wr[champ].human;
      const upd = { played: (s.played || 0) + 1, rings: (s.rings || 0) + wr.filter((w) => w.human).reduce((a, w) => a + w.wins, 0) };
      if (tour >= 0) {
        const won = champ === 0;
        earned = won ? 1 + (!lostRound ? 1 : 0) + (matchT < 60 ? 1 : 0) : 0;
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
      const anyKey = () => host.hit('Space') || host.hit('Enter') || host.hit('Tap') || KEYS.slice(0, cfg.h).some((ks) => ks.some((k) => host.hit(k)));
      if (state === 'end') {
        if (stT > 1.5 && anyKey()) {
          if (tour >= 0 && champ === 0 && tour < TOUR.length - 1) host.setMode('T' + (tour + 1));
          else host.setMode(mode);
        }
        return;
      }
      if (state === 'roundEnd') {
        for (const w of wr) if (w.out) w.fall = Math.min(1, w.fall + dt * 2);
        if (stT > 2) { round++; setupRound(); }
        return;
      }
      if (state === 'intro') {
        for (const w of wr) w.a += w.spinDir * 3.0 * dt;
        if (stT > 1.6) { state = 'play'; host.sfx('whistle'); }
        return;
      }
      roundT += dt; matchT += dt;
      // ring küçülür (oyun uzamasın)
      const shrinkStart = arena.shrink ? 4 : 18;
      if (roundT > shrinkStart) rad = Math.max(110, rad - dt * (arena.shrink || 5));
      if (arena.spin) rot += arena.spin * dt;

      for (const w of wr) {
        if (w.out) { w.fall = Math.min(1, w.fall + dt * 2); continue; }
        w.cd -= dt; w.dashT = Math.max(0, w.dashT - dt); w.stunT = Math.max(0, w.stunT - dt);
        // girdi
        let pressed = false, held = false;
        if (w.human) {
          pressed = w.keys.some((k) => host.hit(k)) || (cfg.h === 1 && host.hit('Space'));
          held = w.keys.some((k) => host.down(k)) || (cfg.h === 1 && host.down('Space'));
        } else {
          if (w.ai.hold > 0) { w.ai.hold -= dt; held = w.ai.hold > 0; }
          else {
            const c = botThink(w, dt);
            if (c.tap && w.cd <= 0) pressed = true;
            else if (c.hold && w.cd <= 0) { pressed = true; held = true; w.ai.hold = c.hold; }
          }
        }
        // basış, bekleme süresindeyken de hatırlanır
        if (pressed) w.armed = true;
        if (w.armed && !w.holding && w.cd <= 0 && w.stunT <= 0) {
          w.armed = false;
          if (held) { w.holding = true; w.charge = 0; } else dash(w, 0);
        }
        if (w.holding && held) w.charge = Math.min(0.8, w.charge + dt);
        if (w.holding && !held) {
          const power = w.charge < 0.12 ? 0 : w.charge / 0.8;
          w.holding = false; w.charge = 0;
          dash(w, power);
        }
        // dönüş (güç toplarken yavaş)
        const spin = w.stunT > 0 ? 7 : w.holding ? 1.3 : 3.1;
        w.a += w.spinDir * spin * dt;
        // fizik
        const fr = Math.exp(-arena.fr * dt);
        w.vx *= fr; w.vy *= fr;
        if (arena.spin) { // dönen zemin teğetsel sürükler
          const dx = w.x - CX, dy = w.y - CY;
          w.x += -dy * arena.spin * dt * 0.55; w.y += dx * arena.spin * dt * 0.55;
        }
        w.x += w.vx * dt; w.y += w.vy * dt;
        if (arena.bumper) {
          const d = RG.dist(w.x, w.y, CX, CY), md = PR + 30;
          if (d < md && d > 0) {
            const nx = (w.x - CX) / d, ny = (w.y - CY) / d;
            w.x = CX + nx * md; w.y = CY + ny * md;
            const vn = w.vx * nx + w.vy * ny;
            if (vn < 0) { w.vx -= 2.3 * vn * nx; w.vy -= 2.3 * vn * ny; host.sfx('bounce'); }
          }
        }
        if (RG.dist(w.x, w.y, CX, CY) > rad + PR * 0.2) {
          w.out = true; shake = 8; host.sfx('die');
          parts.burst(w.x, w.y, { n: 30, color: [w.c, '#e8cc8f', '#fff'], speed: 260, life: 0.7 });
        }
      }
      // çarpışmalar
      for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) {
        const A = wr[a], B = wr[b];
        if (A.out || B.out) continue;
        const dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy), md = PR * 2;
        if (d < md && d > 0) {
          const nx = dx / d, ny = dy / d, pen = md - d;
          A.x -= nx * pen / 2; A.y -= ny * pen / 2; B.x += nx * pen / 2; B.y += ny * pen / 2;
          const vn = (B.vx - A.vx) * nx + (B.vy - A.vy) * ny;
          if (vn < 0) {
            // atılan taraf daha sert iter
            const ka = A.dashT > 0 ? 1.35 : 1, kb = B.dashT > 0 ? 1.35 : 1;
            const j = -vn * 0.95;
            A.vx -= nx * j * kb; A.vy -= ny * j * kb;
            B.vx += nx * j * ka; B.vy += ny * j * ka;
            if (-vn > 250) {
              host.sfx('hit'); shake = Math.max(shake, Math.min(7, -vn / 140));
              parts.burst((A.x + B.x) / 2, (A.y + B.y) / 2, { n: 12, color: '#fff', speed: 220, life: 0.3 });
              if (-vn > 500) { if (A.dashT <= 0) A.stunT = 0.3; if (B.dashT <= 0) B.stunT = 0.3; }
            }
          }
        }
      }
      const alive = wr.filter((w) => !w.out);
      if (alive.length <= 1) finishRound(alive.length ? alive[0].i : -1);
    }

    function draw(ctx) {
      const t = performance.now() / 1000;
      ctx.save();
      if (shake > 0) ctx.translate(RG.rand(-shake, shake), RG.rand(-shake, shake));
      drawRing(ctx, arena, rad, t, rot);
      if (arena.bumper) {
        ctx.save(); ctx.shadowColor = '#d0a0ff'; ctx.shadowBlur = 18; ctx.fillStyle = '#3a2160';
        ctx.beginPath(); ctx.arc(CX, CY, 30, 0, 7); ctx.fill(); ctx.strokeStyle = '#e0c0ff'; ctx.lineWidth = 4; ctx.stroke(); ctx.restore();
      }
      const order = wr.slice().sort((a, b) => b.fall - a.fall);
      for (const w of order) drawWrestler(ctx, w, t);
      parts.draw(ctx);
      ctx.restore();
      // skor panelleri
      wr.forEach((w, k) => {
        const x = 20 + k * 120;
        ctx.fillStyle = 'rgba(5,3,15,.8)'; ctx.fillRect(x, 10, 110, 40);
        ctx.strokeStyle = w.c; ctx.lineWidth = 2; ctx.strokeRect(x, 10, 110, 40);
        RG.text(ctx, w.label + (w.human ? ' [' + KEYNAMES[w.i] + ']' : ''), x + 55, 22, { size: 11, color: w.c, shadow: false });
        for (let r = 0; r < WIN; r++) {
          ctx.fillStyle = r < w.wins ? w.c : 'rgba(255,255,255,.15)';
          ctx.beginPath(); ctx.arc(x + 35 + r * 20, 38, 6, 0, 7); ctx.fill();
        }
      });
      RG.text(ctx, 'TUR ' + (round + 1) + ' • ' + arena.n, 820, 22, { size: 13, color: '#fff' });
      if (tour >= 0) RG.text(ctx, 'TURNUVA ' + (tour + 1) + '/' + TOUR.length + ': ' + TOUR[tour].n, 820, 42, { size: 11, color: '#8f87bd', shadow: false });
      if (state === 'intro') {
        RG.text(ctx, 'TUR ' + (round + 1), CX, CY - 40, { size: 44, color: '#fff', glow: '#ff3b3b' });
        RG.text(ctx, arena.n.toLocaleUpperCase('tr') + (arena.ice ? ' • KAYGAN!' : arena.spin ? ' • ZEMİN DÖNÜYOR' : arena.shrink ? ' • HIZLA DARALIR' : ''), CX, CY + 10, { size: 18, color: '#ffe94a' });
        if (round === 0) RG.text(ctx, 'Bas: atıl • Basılı tut: güçlü atılış', CX, CY + 44, { size: 14, color: '#fff' });
      }
      if (state === 'roundEnd') {
        const w = roundWinner >= 0 ? wr[roundWinner] : null;
        RG.text(ctx, w ? w.label + ' TURU ALDI!' : 'BERABERE!', CX, 100, { size: 36, color: w ? w.c : '#fff', glow: '#fff' });
      }
      if (state === 'end' && stT > 0.4) {
        ctx.fillStyle = 'rgba(0,0,0,.75)'; ctx.fillRect(0, 160, W, 230);
        const w = wr[champ];
        RG.text(ctx, 'MAÇ BİTTİ', CX, 195, { size: 20, color: '#ccc' });
        RG.text(ctx, cfg.h === 1 ? (champ === 0 ? 'YOKOZUNA SENSİN!' : 'BOT KAZANDI') : w.label + ' KAZANDI!', CX, 245, { size: 44, color: w.c, glow: '#fff' });
        if (tour >= 0) {
          RG.text(ctx, stars(earned), CX, 295, { size: 34, color: '#ffe94a', glow: '#ffe94a' });
          RG.text(ctx, '★ Kazan   ★ Hiç tur kaybetme   ★ 1 dakikadan kısa sürede bitir', CX, 330, { size: 12, color: '#bbb' });
          if (champ === 0 && tour === TOUR.length - 1) RG.text(ctx, '🏆 TURNUVA ŞAMPİYONU!', CX, 352, { size: 18, color: '#ffe94a' });
        }
        if (stT > 1.5) RG.text(ctx, tour >= 0 && champ === 0 && tour < TOUR.length - 1 ? 'Herhangi bir oyuncu tuşu: Sonraki aşama' : 'Herhangi bir oyuncu tuşu: Tekrar', CX, 374, { size: 14, color: '#00f0ff' });
      }
    }
    return { update, draw };
  }

  const B = (k, l, c) => ({ k, l, c, big: true });
  Portal.register('sumo-ringi', {
    controls: [['W', '1P'], ['↑', '2P'], ['I', '3P'], ['Num8 / P', '4P'], ['Basılı tut', 'Güçlü atılış']],
    touch(mode) {
      const m = MODES[mode] || { h: 1 }, h = /^T/.test(mode) ? 1 : m.h;
      if (h === 1) return { tap: 'Tap', left: [], right: [[B('KeyW', 'ATIL', COLORS[0])]] };
      if (h === 2) return { tap: false, leftTitle: '1P', rightTitle: '2P', left: [[B('KeyW', '1P', COLORS[0])]], right: [[B('ArrowUp', '2P', COLORS[1])]] };
      return {
        tap: false,
        left: [[{ col: [B('KeyI', '3P', COLORS[2]), B('KeyW', '1P', COLORS[0])] }]],
        right: h >= 4 ? [[{ col: [B('Numpad8', '4P', COLORS[3]), B('ArrowUp', '2P', COLORS[1])] }]] : [[B('ArrowUp', '2P', COLORS[1])]],
      };
    },
    modes(s) {
      const st = s.st || [], open = s.tour || 0;
      return [
        { id: 'b1', label: '1P vs Bot', sub: 'Tek rakip' },
        { id: 'b3', label: '1P vs 3 Bot', sub: 'Herkes birbirine' },
        { id: '2p', label: '2 Oyuncu', sub: 'W ve ↑' },
        { id: '2pb', label: '2 Oyuncu + 2 Bot', sub: 'Dörtlü kaos' },
        { id: '3p', label: '3 Oyuncu', sub: 'W, ↑ ve I' },
        { id: '3pb', label: '3 Oyuncu + 1 Bot', sub: 'Dörtlü kaos' },
        { id: '4p', label: '4 Oyuncu', sub: 'W, ↑, I, Num8 / P' },
      ].concat(TOUR.map((o, i) => ({ id: 'T' + i, label: 'Turnuva ' + (i + 1) + ': ' + o.n, sub: i <= open ? (o.b + 1) + ' güreşçi ' + stars(st[i] || 0) : 'Önceki aşamayı kazan', locked: i > open })));
    },
    stat(s) {
      if (!s.played) return '';
      const tot = (s.st || []).reduce((a, b) => a + (b || 0), 0);
      return (s.champ ? '🏆 ' : '') + 'Turnuva ★' + tot + '/' + TOUR.length * 3 + ' • ' + (s.played || 0) + ' maç';
    },
    cover, create,
  });
})();
