/* ==========================================================
   KAFA TOPU: ARENA FUTBOL  (1v1, 60 saniye, altın gol)
   1. Oyuncu: A D hareket, W zıpla, Space şut
   2. Oyuncu: ← → hareket, ↑ zıpla, Enter şut  (1P modunda bot)
   ========================================================== */
(function () {
  'use strict';
  const GROUND = 480, BR = 15, HEAD = 27, FOOT = 11;
  const GOAL_W = 72, BAR_Y = 300, BAR_H = 10, MATCH = 60;
  const BARS = [{ x: 0, y: BAR_Y, w: GOAL_W + 6, h: BAR_H }, { x: 960 - GOAL_W - 6, y: BAR_Y, w: GOAL_W + 6, h: BAR_H }];

  function circleRect(c, r, rect) {
    const cx = RG.clamp(c.x, rect.x, rect.x + rect.w), cy = RG.clamp(c.y, rect.y, rect.y + rect.h);
    const dx = c.x - cx, dy = c.y - cy, d2 = dx * dx + dy * dy;
    if (d2 >= r * r) return null;
    const d = Math.sqrt(d2) || 0.001;
    if (d2 === 0) return { nx: 0, ny: c.y < rect.y + rect.h / 2 ? -1 : 1, pen: r };
    return { nx: dx / d, ny: dy / d, pen: r - d };
  }

  function drawPlayer(ctx, p, t) {
    const hx = p.x, hy = p.y - 46;
    // bacak + ayakkabı
    const [fx, fy] = footPos(p);
    ctx.strokeStyle = '#222'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(p.x, p.y - 20); ctx.lineTo(fx, fy); ctx.stroke();
    ctx.fillStyle = p.shoe;
    ctx.beginPath(); ctx.ellipse(fx + p.face * 3, fy, 13, 8, 0, 0, 7); ctx.fill();
    // gövde
    ctx.fillStyle = p.jersey;
    ctx.fillRect(p.x - 12, p.y - 26, 24, 12);
    // kafa
    ctx.save();
    ctx.shadowColor = p.jersey; ctx.shadowBlur = 10;
    ctx.fillStyle = '#f1c27d';
    ctx.beginPath(); ctx.arc(hx, hy, HEAD, 0, 7); ctx.fill();
    ctx.restore();
    // saç
    ctx.fillStyle = p.hair;
    ctx.beginPath(); ctx.arc(hx, hy, HEAD, Math.PI * 1.05, Math.PI * 1.95); ctx.fill();
    ctx.fillRect(hx - HEAD * 0.95 + (p.face > 0 ? 0 : HEAD * 1.2), hy - 12, HEAD * 0.7, 12);
    // bant
    ctx.fillStyle = p.jersey; ctx.fillRect(hx - HEAD + 2, hy - 8, HEAD * 2 - 4, 5);
    // göz
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(hx + p.face * 12, hy + 2, 7, 0, 7); ctx.fill();
    ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(hx + p.face * 14, hy + 3, 3.5, 0, 7); ctx.fill();
    // ağız
    ctx.strokeStyle = '#6b3b1f'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(hx + p.face * 8, hy + 15); ctx.lineTo(hx + p.face * 18, hy + 13); ctx.stroke();
  }
  function footPos(p) {
    // dinlenme açısı ~ aşağı, şutta yukarı-ileri savrulur
    const k = p.kickT > 0 ? Math.sin(Math.min(1, (0.24 - p.kickT) / 0.24) * Math.PI) : 0;
    const a = 0.35 + k * 1.7; // 0 = aşağı, π/2 = ileri
    return [p.x + Math.sin(a) * 26 * p.face, p.y - 20 + Math.cos(a) * 22];
  }
  function drawBall(ctx, b) {
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.rot);
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, BR, 0, 7); ctx.fill();
    ctx.fillStyle = '#111';
    ctx.beginPath(); for (let i = 0; i < 5; i++) { const a = i * 1.2566 - 1.57; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 6, Math.sin(a) * 6); } ctx.fill();
    for (let i = 0; i < 5; i++) { const a = i * 1.2566 + 0.63 - 1.57; ctx.beginPath(); ctx.arc(Math.cos(a) * 13, Math.sin(a) * 13, 4, 0, 7); ctx.fill(); }
    ctx.restore();
    ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(b.x, b.y, BR, 0, 7); ctx.stroke();
  }
  function drawField(ctx, t) {
    const g = ctx.createLinearGradient(0, 0, 0, GROUND);
    g.addColorStop(0, '#050318'); g.addColorStop(1, '#16123a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 960, GROUND);
    // tribün
    for (let r = 0; r < 6; r++) for (let i = 0; i < 64; i++) {
      const hue = (i * 47 + r * 91) % 5;
      ctx.fillStyle = ['#ff2bd6', '#00f0ff', '#ffe94a', '#39ff88', '#8f87bd'][hue];
      ctx.globalAlpha = 0.25 + 0.2 * Math.sin(t * 6 + i + r * 2);
      ctx.fillRect(i * 15 + (r % 2) * 7, 140 + r * 16 + Math.sin(t * 8 + i * 0.7) * 1.5, 6, 6);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#0b0826'; ctx.fillRect(0, 236, 960, 30);
    RG.text(ctx, 'NOSTALJİOYUN ARENA', 480, 251, { size: 13, color: '#3a2c74', shadow: false });
    // ışıklar
    for (const x of [120, 840]) { ctx.fillStyle = 'rgba(255,255,220,.05)'; ctx.beginPath(); ctx.moveTo(x - 10, 40); ctx.lineTo(x + 10, 40); ctx.lineTo(x + 220 * (x < 480 ? 1 : -1), GROUND); ctx.lineTo(x - 120 * (x < 480 ? 1 : -1), GROUND); ctx.fill(); ctx.fillStyle = '#fffbe0'; ctx.fillRect(x - 14, 34, 28, 8); }
    // çim
    for (let i = 0; i < 12; i++) { ctx.fillStyle = i % 2 ? '#1b7a2f' : '#21903a'; ctx.fillRect(i * 80, GROUND, 80, 60); }
    ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(478, GROUND, 4, 60); ctx.fillRect(0, GROUND, 960, 3);
  }
  function drawGoal(ctx, left) {
    const x0 = left ? 0 : 960 - GOAL_W;
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1;
    for (let x = x0; x <= x0 + GOAL_W; x += 9) { ctx.beginPath(); ctx.moveTo(x, BAR_Y + BAR_H); ctx.lineTo(x, GROUND); ctx.stroke(); }
    for (let y = BAR_Y + BAR_H; y <= GROUND; y += 9) { ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + GOAL_W, y); ctx.stroke(); }
    const bar = BARS[left ? 0 : 1];
    ctx.fillStyle = '#fff'; ctx.shadowColor = '#fff'; ctx.shadowBlur = 8;
    ctx.fillRect(bar.x, bar.y, bar.w, bar.h);
    ctx.fillRect(left ? GOAL_W : 960 - GOAL_W - 4, BAR_Y, 4, GROUND - BAR_Y);
    ctx.restore();
  }

  function cover(ctx, w, h, t) {
    ctx.save(); ctx.scale(w / 320, h / 200);
    ctx.save(); ctx.scale(1 / 3, 200 / 540); drawField(ctx, t); drawGoal(ctx, true); drawGoal(ctx, false); ctx.restore();
    ctx.save(); ctx.translate(0, -80); ctx.scale(0.9, 0.9);
    const p1 = { x: 110, y: 290, face: 1, kickT: 0, jersey: '#00c8ff', hair: '#3b2412', shoe: '#ffe94a' };
    const p2 = { x: 250, y: 290, face: -1, kickT: 0, jersey: '#ff2bd6', hair: '#111', shoe: '#fff' };
    drawPlayer(ctx, p1, t); drawPlayer(ctx, p2, t);
    drawBall(ctx, { x: 180, y: 190 + Math.abs(Math.sin(t * 3)) * -40, rot: t * 4 });
    ctx.restore();
    RG.text(ctx, 'KAFA TOPU', 116, 26, { size: 24, color: '#ffe94a', glow: '#ffe94a' });
    ctx.restore();
  }

  // Lig: 10 rakip, her biri biraz daha hızlı, çabuk tepki veren ve sık şut atan bir bot.
  // ★ kazan  ★ 2+ farkla kazan  ★ gol yemeden kazan
  const LEAGUE = [
    { n: 'Mahalle Cemo', sp: 205, r: [0.14, 0.26], k: [0.7, 1.1], j: [1.1, 1.7], col: '#ff8a1f' },
    { n: 'Okul Takımı Ece', sp: 220, r: [0.12, 0.22], k: [0.6, 1.0], j: [1.0, 1.5], col: '#39ff88' },
    { n: 'Kaleci Kerem', sp: 230, r: [0.1, 0.2], k: [0.55, 0.9], j: [0.8, 1.3], col: '#ffe94a', def: true },
    { n: 'Çalımcı Çağla', sp: 245, r: [0.09, 0.18], k: [0.5, 0.85], j: [0.9, 1.4], col: '#b26bff' },
    { n: 'Kafacı Kaan', sp: 250, r: [0.08, 0.16], k: [0.5, 0.8], j: [0.5, 0.9], col: '#ff5a5a' },
    { n: 'Roket Rüya', sp: 268, r: [0.07, 0.15], k: [0.45, 0.75], j: [0.7, 1.1], col: '#00f0ff' },
    { n: 'Duvar Doruk', sp: 262, r: [0.06, 0.13], k: [0.4, 0.7], j: [0.6, 1.0], col: '#8f87bd', def: true },
    { n: 'Falso Ferhat', sp: 275, r: [0.05, 0.12], k: [0.35, 0.65], j: [0.6, 1.0], col: '#ff2bd6' },
    { n: 'Kaptan Kayra', sp: 285, r: [0.04, 0.1], k: [0.3, 0.6], j: [0.55, 0.9], col: '#ffffff' },
    { n: 'Efsane Elif', sp: 298, r: [0.03, 0.08], k: [0.28, 0.5], j: [0.5, 0.85], col: '#ffcf3a' },
  ];
  const DEF_BOT = { n: 'BOT', sp: 255, r: [0.05, 0.14], k: [0.35, 0.7], j: [0.6, 1.1] };
  const stars = (n) => '★★★'.slice(0, n) + '☆☆☆'.slice(0, 3 - n);

  function create(host) {
    const lig = /^L\d+$/.test(host.mode || '') ? +host.mode.slice(1) : -1;
    const BOTP = lig >= 0 ? LEAGUE[lig] : DEF_BOT;
    const vsBot = host.mode === '1p' || lig >= 0;
    let earned = 0;
    const parts = new RG.Particles();
    const mk = (side) => ({
      side, x: side ? 730 : 230, y: GROUND, vx: 0, vy: 0, face: side ? -1 : 1, ground: true, kickT: 0, kicked: false,
      jersey: side ? '#ff2bd6' : '#00c8ff', hair: side ? '#111' : '#3b2412', shoe: side ? '#fff' : '#ffe94a',
      bot: vsBot && side === 1, ai: { jumpCd: 0, kickCd: 0, react: 0, tx: 730 },
    });
    const pl = [mk(0), mk(1)];
    if (lig >= 0 && BOTP.col) pl[1].jersey = BOTP.col;
    const ball = { x: 480, y: 150, vx: 0, vy: 0, spin: 0, rot: 0 };
    const score = [0, 0];
    let timeLeft = MATCH, state = 'kickoff', stateT = 0, golden = false, lastScorer = -1, shake = 0, saved = false, postHit = 0;

    function kickoff() {
      pl[0].x = 230; pl[1].x = 730;
      for (const p of pl) { p.y = GROUND; p.vx = p.vy = 0; p.kickT = 0; }
      ball.x = 480; ball.y = 140; ball.vx = RG.rand(-60, 60); ball.vy = 0; ball.spin = 0;
      state = 'kickoff'; stateT = 0;
    }
    kickoff();

    function botControl(p) {
      const ai = p.ai;
      ai.jumpCd -= 1 / 60; ai.kickCd -= 1 / 60; ai.react -= 1 / 60;
      // topun 0.35 sn sonraki tahmini konumu
      let px = ball.x, py = ball.y, vx = ball.vx, vy = ball.vy;
      for (let i = 0; i < 21; i++) { vy += 1200 / 60; px += vx / 60; py += vy / 60; if (py > GROUND - BR) { py = GROUND - BR; vy *= -0.7; } if (px < BR || px > 960 - BR) vx *= -1; }
      if (ai.react <= 0) {
        ai.react = RG.rand(BOTP.r[0], BOTP.r[1]);
        const behind = ball.x > p.x - 6; // top botun arkasında (kendi kalesine doğru)
        if (behind) ai.tx = Math.min(ball.x + 45, 905);
        else ai.tx = px + 22;
        if (ball.vx > 250 && ball.x > 560) ai.tx = Math.min(Math.max(ball.x + 30, 760), 905);
        if (ball.x < 330 && !behind) ai.tx = Math.max(px + 22, BOTP.def ? 600 : 520); // fazla ileri çıkma
      }
      const dx = ai.tx - p.x;
      const right = dx > 8, left = dx < -8;
      const near = Math.abs(ball.x - p.x) < 110;
      const jump = near && ai.jumpCd <= 0 && ball.y < p.y - 95 && ball.y > p.y - 260 && ball.vy > -150 && p.ground;
      if (jump) ai.jumpCd = RG.rand(BOTP.j[0], BOTP.j[1]);
      const inFront = ball.x < p.x + 5 && p.x - ball.x < 70 && ball.y > p.y - 80;
      const kick = inFront && ai.kickCd <= 0;
      if (kick) ai.kickCd = RG.rand(BOTP.k[0], BOTP.k[1]);
      return { left, right, jump, kick };
    }

    function goal(scorer) {
      score[scorer]++; lastScorer = scorer;
      state = 'goal'; stateT = 0; shake = 10;
      host.sfx('goal');
      const gx = scorer === 0 ? 930 : 30;
      for (let i = 0; i < 4; i++) parts.burst(gx, RG.rand(320, 470), { n: 25, color: ['#ffe94a', '#ff2bd6', '#00f0ff', '#39ff88', '#fff'], speed: 380, life: 1.4, gravity: 400, size: 6 });
      if (golden) finish();
    }
    function finish() {
      state = 'end'; stateT = 0;
      host.sfx('whistle');
      if (!saved && vsBot) {
        saved = true;
        const s = host.load();
        const won = score[0] > score[1];
        const o = { wins: (s.wins || 0) + (won ? 1 : 0), played: (s.played || 0) + 1, goals: (s.goals || 0) + score[0] };
        if (lig >= 0 && won) {
          earned = 1 + (score[0] - score[1] >= 2 ? 1 : 0) + (score[1] === 0 ? 1 : 0);
          const st = (s.st || []).slice();
          st[lig] = Math.max(st[lig] || 0, earned);
          o.st = st;
          o.lig = Math.max(s.lig || 0, Math.min(LEAGUE.length - 1, lig + 1));
          if (lig === LEAGUE.length - 1) o.champ = true;
        }
        host.save(o);
        setTimeout(() => host.sfx(won ? 'win' : 'lose'), 700);
      }
    }

    function update(dt) {
      parts.update(dt);
      stateT += dt;
      if (shake > 0) shake = Math.max(0, shake - dt * 30);
      if (postHit > 0) postHit -= dt;
      if (state === 'end') {
        if (stateT > 1.5 && (host.hit('Space') || host.hit('Enter'))) {
          if (lig >= 0 && earned && lig < LEAGUE.length - 1) host.setMode('L' + (lig + 1));
          else host.setMode(host.mode);
        }
        return;
      }
      if (state === 'goal') {
        if (stateT > 2.2) kickoff();
        // gol sonrası top ağda yavaşlar
        ball.vx *= 0.96; ball.vy += 1200 * dt; ball.x += ball.vx * dt; ball.y += ball.vy * dt;
        if (ball.y > GROUND - BR) { ball.y = GROUND - BR; ball.vy *= -0.4; }
        ball.x = RG.clamp(ball.x, BR, 960 - BR);
        return;
      }
      if (state === 'kickoff') { if (stateT > 1.0) { state = 'play'; host.sfx('whistle'); } }
      if (state === 'play' && !golden) {
        timeLeft -= dt;
        if (timeLeft <= 0) {
          timeLeft = 0;
          if (score[0] === score[1]) { golden = true; host.sfx('whistle'); state = 'kickoff'; stateT = -1.2; kickoff(); stateT = -1.2; }
          else { finish(); return; }
        }
      }

      // oyuncular
      const keys = [
        { l: 'KeyA', r: 'KeyD', j: 'KeyW', k: 'Space' },
        { l: 'ArrowLeft', r: 'ArrowRight', j: 'ArrowUp', k: 'Enter' },
      ];
      for (const p of pl) {
        let c;
        if (p.bot) c = botControl(p);
        else { const k = keys[p.side]; c = { left: host.down(k.l), right: host.down(k.r), jump: host.hit(k.j), kick: host.hit(k.k) }; }
        if (state !== 'play') c = { left: false, right: false, jump: false, kick: false };
        const mv = (c.right ? 1 : 0) - (c.left ? 1 : 0);
        p.vx = RG.lerp(p.vx, mv * (p.bot ? BOTP.sp : 280), 0.3);
        if (c.jump && p.ground) { p.vy = -640; p.ground = false; host.sfx('jump'); }
        if (c.kick && p.kickT <= 0) { p.kickT = 0.24; p.kicked = false; host.sfx('whoosh'); }
        if (p.kickT > 0) p.kickT -= dt;
        p.vy += 1900 * dt;
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.y >= GROUND) { p.y = GROUND; p.vy = 0; p.ground = true; } else p.ground = false;
        p.x = RG.clamp(p.x, 28, 932);
        // kafa üst direğe çarpmasın
        for (const bar of BARS) {
          const head = { x: p.x, y: p.y - 46 };
          const hit = circleRect(head, HEAD, bar);
          if (hit) { p.x += hit.nx * hit.pen; p.y += hit.ny * hit.pen; if (hit.ny > 0 && p.vy < 0) p.vy = 0; if (hit.ny < 0) { p.vy = 0; p.ground = true; } }
        }
      }
      // oyuncu-oyuncu
      {
        const a = pl[0], b = pl[1];
        const dx = b.x - a.x, dy = (b.y - a.y), d = Math.hypot(dx, dy);
        const minD = HEAD * 2 + 2;
        if (d < minD && d > 0) {
          const push = (minD - d) / 2, nx = dx / d;
          a.x -= nx * push; b.x += nx * push;
          if (Math.abs(dy) > 30) { // üstteki diğerinin kafasına basar
            const top = dy > 0 ? b : a, low = dy > 0 ? a : b;
            void low; if (top.vy > 0) top.vy = -200;
          }
        }
      }

      // top fiziği (alt adımlı)
      const SUB = 4, sdt = dt / SUB;
      for (let s = 0; s < SUB; s++) {
        // Magnus (falso): dönen top hız vektörüne dik kuvvet alır
        const K = 1.8;
        ball.vx += -K * ball.spin * ball.vy * sdt * 0.01;
        ball.vy += 1200 * sdt + K * ball.spin * ball.vx * sdt * 0.01;
        ball.vx *= 1 - 0.12 * sdt;
        ball.x += ball.vx * sdt; ball.y += ball.vy * sdt;
        ball.spin *= 1 - 0.5 * sdt;
        // zemin / tavan / duvarlar
        if (ball.y > GROUND - BR) { ball.y = GROUND - BR; if (ball.vy > 120) host.sfx('bounce'); ball.vy = -ball.vy * 0.72; ball.vx *= 0.985; ball.spin *= 0.8; if (Math.abs(ball.vy) < 40) ball.vy = 0; }
        if (ball.y < BR) { ball.y = BR; ball.vy = Math.abs(ball.vy) * 0.7; }
        if (ball.x < BR) { ball.x = BR; ball.vx = Math.abs(ball.vx) * 0.7; }
        if (ball.x > 960 - BR) { ball.x = 960 - BR; ball.vx = -Math.abs(ball.vx) * 0.7; }
        // üst direkler
        for (const bar of BARS) {
          const hit = circleRect(ball, BR, bar);
          if (hit) {
            ball.x += hit.nx * hit.pen; ball.y += hit.ny * hit.pen;
            const vn = ball.vx * hit.nx + ball.vy * hit.ny;
            if (vn < 0) {
              ball.vx -= 1.75 * vn * hit.nx; ball.vy -= 1.75 * vn * hit.ny;
              if (vn < -150 && postHit <= 0) { host.sfx('kick'); postHit = 0.3; shake = 4; parts.burst(ball.x, ball.y, { n: 8, color: '#fff', speed: 120, life: 0.3 }); }
            }
          }
        }
        // oyuncular (kafa + ayak)
        for (const p of pl) {
          const [fx, fy] = footPos(p);
          const bodies = [{ x: p.x, y: p.y - 46, r: HEAD, e: 0.75 }, { x: p.x, y: p.y - 18, r: 12, e: 0.5 }, { x: fx, y: fy, r: FOOT, e: 0.5 }];
          for (const bd of bodies) {
            const dx = ball.x - bd.x, dy = ball.y - bd.y, d = Math.hypot(dx, dy), minD = bd.r + BR;
            if (d < minD && d > 0) {
              const nx = dx / d, ny = dy / d;
              ball.x = bd.x + nx * minD; ball.y = bd.y + ny * minD;
              const rvx = ball.vx - p.vx, rvy = ball.vy - p.vy;
              const vn = rvx * nx + rvy * ny;
              if (vn < 0) {
                ball.vx -= (1 + bd.e) * vn * nx; ball.vy -= (1 + bd.e) * vn * ny;
                ball.spin += (rvx * ny - rvy * nx) * 0.02;
                if (vn < -200) host.sfx('bounce');
              }
              if (ball.y > GROUND - BR) ball.y = GROUND - BR;
            }
          }
          // şut
          if (p.kickT > 0.02 && p.kickT < 0.2 && !p.kicked) {
            const d = Math.hypot(ball.x - fx, ball.y - fy);
            const front = (ball.x - p.x) * p.face > -12;
            if (d < FOOT + BR + 16 && front) {
              p.kicked = true;
              const lift = RG.clamp((fy - ball.y) / 30, -0.4, 1); // top ayaktan yüksekse daha dik
              const ang = 0.45 + lift * 0.45 + RG.rand(-0.06, 0.06);
              const pow = 820 + Math.abs(p.vx) * 0.4;
              ball.vx = Math.cos(ang) * pow * p.face + p.vx * 0.3;
              ball.vy = -Math.sin(ang) * pow;
              // falso: koşarken vurulan şut kavis yapar
              ball.spin = p.face * (6 + Math.abs(p.vx) / 40) * (ball.y < fy ? -1 : 1);
              host.sfx('kick'); shake = 3;
              parts.burst(ball.x, ball.y, { n: 10, color: ['#fff', '#ffe94a'], speed: 180, life: 0.3 });
            }
          }
        }
        const sp = Math.hypot(ball.vx, ball.vy);
        if (sp > 1500) { ball.vx *= 1500 / sp; ball.vy *= 1500 / sp; }
        // gol kontrolü
        if (state === 'play' && ball.y > BAR_Y + BAR_H + 2) {
          if (ball.x < GOAL_W - BR * 0.6) { goal(1); break; }
          if (ball.x > 960 - GOAL_W + BR * 0.6) { goal(0); break; }
        }
      }
      ball.rot += (ball.vx / BR) * dt * 0.6 + ball.spin * dt * 0.3;
    }

    function draw(ctx) {
      const t = performance.now() / 1000;
      ctx.save();
      if (shake > 0) ctx.translate(RG.rand(-shake, shake), RG.rand(-shake, shake));
      drawField(ctx, t);
      drawGoal(ctx, true); drawGoal(ctx, false);
      // gölgeler
      ctx.fillStyle = 'rgba(0,0,0,.35)';
      for (const o of [...pl, { x: ball.x, y: ball.y }]) { const s = RG.clamp(1 - (GROUND - o.y) / 400, 0.3, 1); ctx.beginPath(); ctx.ellipse(o.x, GROUND + 4, 22 * s, 5 * s, 0, 0, 7); ctx.fill(); }
      for (const p of pl) drawPlayer(ctx, p, t);
      drawBall(ctx, ball);
      parts.draw(ctx);
      ctx.restore();

      // skor tabelası
      ctx.fillStyle = '#05030f'; ctx.fillRect(330, 8, 300, 58);
      ctx.strokeStyle = '#3a2c74'; ctx.lineWidth = 3; ctx.strokeRect(330, 8, 300, 58);
      const names = vsBot ? ['SEN', lig >= 0 ? BOTP.n.split(' ').pop().toLocaleUpperCase('tr') : 'BOT'] : ['P1', 'P2'];
      RG.text(ctx, names[0], 370, 37, { size: 16, color: '#00c8ff' });
      RG.text(ctx, names[1], 590, 37, { size: 16, color: '#ff2bd6' });
      RG.text(ctx, score[0] + ' - ' + score[1], 480, 30, { size: 30, color: '#ffe94a', glow: '#ffe94a' });
      const tl = Math.ceil(timeLeft);
      RG.text(ctx, golden ? 'ALTIN GOL' : '0:' + (tl < 10 ? '0' : '') + tl, 480, 56, { size: 13, color: golden ? '#ff2bd6' : tl <= 10 ? '#ff3d3d' : '#fff' });

      if (state === 'kickoff' && lig >= 0 && score[0] + score[1] === 0 && !golden) RG.text(ctx, 'LİG ' + (lig + 1) + ': ' + BOTP.n.toLocaleUpperCase('tr'), 480, 150, { size: 20, color: BOTP.col || '#fff' });
      if (state === 'kickoff') RG.text(ctx, golden ? 'UZATMA: ALTIN GOL!' : 'HAZIR...', 480, 200, { size: golden ? 36 : 30, color: golden ? '#ff2bd6' : '#fff', glow: golden ? '#ff2bd6' : null });
      if (state === 'goal') {
        const s = 1 + Math.sin(stateT * 10) * 0.08;
        RG.text(ctx, 'GOOOL!', 480, 200, { size: Math.round(70 * s), color: lastScorer ? '#ff2bd6' : '#00c8ff', glow: '#ffe94a' });
      }
      if (state === 'end' && stateT > 0.4) {
        ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(0, 170, 960, 190);
        const w = score[0] > score[1] ? 0 : 1;
        RG.text(ctx, 'MAÇ BİTTİ', 480, 205, { size: 22, color: '#ccc' });
        RG.text(ctx, (vsBot ? (w === 0 ? 'KAZANDIN!' : names[1] + ' KAZANDI') : names[w] + ' KAZANDI!'), 480, 255, { size: 46, color: w ? '#ff2bd6' : '#00c8ff', glow: '#ffe94a' });
        RG.text(ctx, score[0] + ' - ' + score[1] + (lig >= 0 ? '   ' + stars(earned) : ''), 480, 300, { size: 22, color: '#ffe94a' });
        if (lig >= 0 && stateT > 0.8) RG.text(ctx, '★ kazan  •  ★ 2+ fark  •  ★ gol yeme', 480, 322, { size: 11, color: '#8f87bd', shadow: false });
        if (stateT > 1.5) RG.text(ctx, lig >= 0 && earned && lig < LEAGUE.length - 1 ? 'Space / Enter: Sıradaki rakip' : 'Space / Enter: Rövanş', 480, 345, { size: 14, color: '#00f0ff' });
      }
    }
    return { update, draw };
  }

  Portal.register('kafa-topu', {
    controls: [['A D', 'Hareket'], ['W', 'Zıpla'], ['Space', 'Şut'], ['← → ↑', '2P'], ['Enter', '2P şut']],
    touch: (mode) => mode === '2p' ? {
      leftTitle: '1P', rightTitle: '2P', tap: false,
      left: [[{ k: 'KeyW', l: 'ZIPLA', c: '#00c8ff' }, { k: 'Space', l: 'ŞUT', c: '#ffe94a' }], [{ k: 'KeyA', l: '◀' }, { k: 'KeyD', l: '▶' }]],
      right: [[{ k: 'Enter', l: 'ŞUT', c: '#ffe94a' }, { k: 'ArrowUp', l: 'ZIPLA', c: '#ff5a5a' }], [{ k: 'ArrowLeft', l: '◀' }, { k: 'ArrowRight', l: '▶' }]],
    } : {
      left: [[{ k: 'KeyA', l: '◀' }, { k: 'KeyD', l: '▶' }]],
      right: [[{ k: 'Space', l: 'ŞUT', big: true, c: '#ffe94a' }, { k: 'KeyW', l: 'ZIPLA', big: true, c: '#00c8ff' }]],
    },
    modes(s) {
      const st = s.st || [], open = s.lig || 0;
      return [
        { id: '1p', label: '1 Oyuncu', sub: 'Bota karşı maç' },
        { id: '2p', label: '2 Oyuncu', sub: 'Aynı klavyede derbi' },
      ].concat(LEAGUE.map((o, i) => ({ id: 'L' + i, label: 'Lig ' + (i + 1) + ': ' + o.n, sub: i <= open ? stars(st[i] || 0) : 'Önceki rakibi yen', locked: i > open })));
    },
    stat(s) {
      if (!s.played) return '';
      const tot = (s.st || []).reduce((a, b) => a + (b || 0), 0);
      return (s.champ ? '🏆 ' : '') + (tot ? 'Lig ★' + tot + '/' + LEAGUE.length * 3 + ' • ' : '') + (s.wins || 0) + '/' + s.played + ' galibiyet';
    },
    cover, create,
  });
})();
