/* ==========================================================
   PLAJ VOLEYBOLU  (1v1 jöle voleybol, 15 sayı, en fazla 3 dokunuş)
   1. Oyuncu: A D hareket, W zıpla, S smaç (havada)
   2. Oyuncu: ← → hareket, ↑ zıpla, ↓ smaç   (1P modlarında bot)
   Modlar: Plaj Turu (10 plaj: rüzgar, gece, Ay plajı...), Hızlı Maç, 2 Oyuncu
   ========================================================== */
(function () {
  'use strict';
  const W = 960, H = 540, GROUND = 478, NET_X = 480, NET_W = 10, SR = 46, BR = 15, WIN = 15;
  const C1 = '#00c8ff', C2 = '#ff5a8a';

  const BEACHES = [
    { n: 'Altın Kum', s: 0.12, sky: ['#ff9a5a', '#ffd27a'], sea: '#1a7fbf' },
    { n: 'Mavi Koy', s: 0.24, sky: ['#3fb6ff', '#bfe9ff'], sea: '#0d6fa8' },
    { n: 'Rüzgarlı Burun', s: 0.34, sky: ['#7ab8e8', '#d9f0ff'], sea: '#1a6f9f', wind: 70 },
    { n: 'Gün Batımı', s: 0.44, sky: ['#3a1f6b', '#ff6a4a'], sea: '#3b2a7a' },
    { n: 'Yüksek File', s: 0.52, sky: ['#2fa0e0', '#c5ecff'], sea: '#0f6aa0', net: 175 },
    { n: 'Gece Plajı', s: 0.6, sky: ['#050318', '#1b1550'], sea: '#0b0f3a', night: true },
    { n: 'Fırtına Kıyısı', s: 0.7, sky: ['#2b3346', '#6a7a90'], sea: '#22384f', wind: 120, gust: true },
    { n: 'Ay Plajı', s: 0.78, sky: ['#000', '#141428'], sea: '#2b2b3a', grav: 0.6, moon: true },
    { n: 'Alçak File', s: 0.88, sky: ['#ff8fb5', '#ffe0c2'], sea: '#2a8fbf', net: 105 },
    { n: 'Şampiyonlar Kumu', s: 1.0, sky: ['#130a3a', '#ff2bd6'], sea: '#2a1a6a', night: true },
  ];
  const NAMES = ['Kumlu Kaan', 'Deniz Yıldızı', 'Martı Mert', 'Turuncu Tuba', 'Dalga Dora', 'Fener Fırat', 'Fırtına Feyza', 'Astronot Arda', 'Pembe Pınar', 'Efsane Emre'];
  const stars = (n) => '★★★'.slice(0, n) + '☆☆☆'.slice(0, 3 - n);

  function drawBeach(ctx, bc, t, netH) {
    const g = ctx.createLinearGradient(0, 0, 0, 330);
    g.addColorStop(0, bc.sky[0]); g.addColorStop(1, bc.sky[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, 340);
    if (bc.night || bc.moon) {
      ctx.fillStyle = '#fff';
      for (let i = 0; i < 60; i++) { ctx.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(t + i)); ctx.fillRect((i * 157) % W, (i * 83) % 260, 2, 2); }
      ctx.globalAlpha = 1;
    }
    if (bc.moon) {
      ctx.fillStyle = '#3a7bd5'; ctx.beginPath(); ctx.arc(780, 110, 46, 0, 7); ctx.fill();
      ctx.fillStyle = '#39c06a'; ctx.beginPath(); ctx.arc(770, 100, 18, 0, 7); ctx.arc(796, 124, 12, 0, 7); ctx.fill();
    } else {
      ctx.save(); ctx.shadowColor = bc.night ? '#fff' : '#ffe94a'; ctx.shadowBlur = 40;
      ctx.fillStyle = bc.night ? '#f4f1d0' : '#fff6b0'; ctx.beginPath(); ctx.arc(170, bc.sky[0] === '#3a1f6b' ? 290 : 90, 40, 0, 7); ctx.fill(); ctx.restore();
    }
    // bulutlar
    if (!bc.moon) {
      ctx.fillStyle = bc.night ? 'rgba(255,255,255,.08)' : 'rgba(255,255,255,.6)';
      for (let i = 0; i < 4; i++) {
        const x = ((i * 260 + t * (12 + (bc.wind || 0) * 0.3)) % (W + 200)) - 100, y = 60 + i * 35;
        ctx.beginPath(); ctx.ellipse(x, y, 60, 16, 0, 0, 7); ctx.ellipse(x + 30, y - 10, 40, 16, 0, 0, 7); ctx.fill();
      }
    }
    // deniz
    ctx.fillStyle = bc.sea; ctx.fillRect(0, 330, W, 60);
    ctx.fillStyle = 'rgba(255,255,255,.25)';
    for (let x = 0; x < W; x += 40) ctx.fillRect(x + Math.sin(t * 2 + x) * 8, 340 + (x % 3) * 12, 22, 2);
    // kum
    const sg = ctx.createLinearGradient(0, 380, 0, H);
    sg.addColorStop(0, bc.moon ? '#8a8a9a' : bc.night ? '#6d5a3a' : '#f2d28a'); sg.addColorStop(1, bc.moon ? '#4a4a58' : bc.night ? '#3a2e1c' : '#d9a95a');
    ctx.fillStyle = sg; ctx.fillRect(0, 380, W, H - 380);
    ctx.fillStyle = 'rgba(0,0,0,.08)';
    for (let i = 0; i < 40; i++) ctx.fillRect((i * 97) % W, 400 + (i * 53) % 130, 3, 2);
    // file
    const top = GROUND - netH;
    ctx.fillStyle = '#ddd'; ctx.fillRect(NET_X - 3, top - 6, 6, netH + 6);
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1;
    for (let y = top; y < top + 46; y += 8) { ctx.beginPath(); ctx.moveTo(NET_X - NET_W / 2, y); ctx.lineTo(NET_X + NET_W / 2, y); ctx.stroke(); }
    ctx.fillStyle = '#fff'; ctx.fillRect(NET_X - NET_W / 2 - 2, top - 4, NET_W + 4, 6);
    if (bc.night) {
      ctx.save(); ctx.shadowColor = '#ff2bd6'; ctx.shadowBlur = 16; ctx.fillStyle = '#ff2bd6'; ctx.fillRect(NET_X - NET_W / 2 - 2, top - 4, NET_W + 4, 4); ctx.restore();
    }
  }
  function drawSlime(ctx, s, ball, c, cap) {
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(s.x, GROUND + 3, SR * RG.clamp(1 - (GROUND - s.y) / 300, 0.4, 1), 6, 0, 0, 7); ctx.fill();
    const sq = s.sq || 0; // zıplama esnemesi
    ctx.translate(s.x, s.y); ctx.scale(1 + sq * 0.12, 1 - sq * 0.12);
    ctx.shadowColor = c; ctx.shadowBlur = 14;
    const g = ctx.createLinearGradient(0, -SR, 0, 0); g.addColorStop(0, '#fff'); g.addColorStop(0.15, c); g.addColorStop(1, c);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, SR, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0;
    // göz (topa bakar)
    const ex = s.face * 18, ey = -18;
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex, ey, 10, 0, 7); ctx.fill();
    const a = Math.atan2(ball.y - (s.y + ey), ball.x - (s.x + ex));
    ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(ex + Math.cos(a) * 4.5, ey + Math.sin(a) * 4.5, 5, 0, 7); ctx.fill();
    // bandana
    ctx.fillStyle = cap;
    ctx.beginPath(); ctx.arc(0, 0, SR, Math.PI * 1.22, Math.PI * 1.78); ctx.arc(0, 0, SR - 7, Math.PI * 1.78, Math.PI * 1.22, true); ctx.fill();
    const bx = -s.face * SR * 0.6, by = -SR * 0.78;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx - s.face * 16, by + 6 + Math.sin(performance.now() / 120) * 3); ctx.lineTo(bx - s.face * 2, by + 8); ctx.fill();
    ctx.restore();
  }
  function drawBall(ctx, b, glow) {
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.rot);
    if (glow) { ctx.shadowColor = '#ffe94a'; ctx.shadowBlur = 20; }
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, BR, 0, 7); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#ffb020'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, BR - 1.5, -0.6, 1.2); ctx.stroke();
    ctx.strokeStyle = '#1f7bff'; ctx.beginPath(); ctx.arc(0, 0, BR - 1.5, 1.6, 3.4); ctx.stroke();
    ctx.strokeStyle = '#999'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0, 0, BR, 0, 7); ctx.stroke();
    ctx.restore();
  }

  function cover(ctx, w, h, t) {
    ctx.save(); ctx.scale(w / W, h / H);
    drawBeach(ctx, BEACHES[0], t, 140);
    const ph = (t * 0.9) % 2, bx = ph < 1 ? RG.lerp(250, 710, ph) : RG.lerp(710, 250, ph - 1), u = ph % 1;
    const ball = { x: bx, y: 300 - Math.sin(u * Math.PI) * 230, rot: t * 4 };
    drawSlime(ctx, { x: 250, y: GROUND - Math.max(0, Math.sin(t * 3)) * 30, face: 1 }, ball, C1, '#ffe94a');
    drawSlime(ctx, { x: 710, y: GROUND, face: -1 }, ball, C2, '#39ff88');
    drawBall(ctx, ball);
    RG.text(ctx, 'PLAJ VOLEYBOLU', W / 2, 150, { size: 64, color: '#fff', glow: '#ff8a1f' });
    ctx.restore();
  }

  function create(host) {
    const mode = host.mode || 'hizli';
    const two = mode === '2p';
    const lig = /^L\d+$/.test(mode) ? +mode.slice(1) : -1;
    const bc = lig >= 0 ? BEACHES[lig] : RG.pick(BEACHES);
    const skill = lig >= 0 ? bc.s : 0.55;
    const oppName = lig >= 0 ? NAMES[lig] : 'BOT';
    const GRAV = 820 * (bc.grav || 1), PGRAV = 1700 * (bc.grav ? 0.75 : 1);
    const netH = bc.net || 140, NET_TOP = GROUND - netH;
    const parts = new RG.Particles();
    const sl = [0, 1].map((i) => ({ i, x: i ? 720 : 240, y: GROUND, vx: 0, vy: 0, ground: true, face: i ? -1 : 1, sq: 0, smashT: 0, ai: { tx: 0, rt: 0, jumpCd: 0 } }));
    const ball = { x: 240, y: 200, vx: 0, vy: 0, rot: 0 };
    let score = [0, 0], server = 0, touches = [0, 0], lastToucher = -1, lastTouchT = [0, 0], side = 0;
    let state = 'serve', stT = 0, shake = 0, msg = null, faults = 0, done = false, earned = 0, wind = bc.wind ? bc.wind * (Math.random() < 0.5 ? 1 : -1) : 0, windT = 0, rallyHits = 0;

    function setServe() {
      sl[0].x = 240; sl[1].x = 720;
      for (const s of sl) { s.y = GROUND; s.vx = s.vy = 0; s.ground = true; }
      ball.x = server ? 720 : 240; ball.y = 170; ball.vx = 0; ball.vy = 0;
      touches = [0, 0]; lastToucher = -1; side = server; rallyHits = 0;
      state = 'serve'; stT = 0;
    }
    setServe();

    function point(winner, why) {
      score[winner]++; server = winner; shake = 8;
      msg = { text: why, t: 1.5, c: winner ? C2 : C1 };
      host.sfx(why ? 'hit' : 'goal');
      parts.burst(ball.x, GROUND, { n: 30, color: ['#f2d28a', '#fff', winner ? C2 : C1], speed: 260, life: 0.8, gravity: 600 });
      if (score[winner] >= WIN) return finish();
      state = 'point'; stT = 0;
    }
    function finish() {
      state = 'end'; stT = 0;
      if (done) return; done = true;
      host.sfx('whistle');
      if (two) { setTimeout(() => host.sfx('win'), 600); return; }
      const s = host.load(), won = score[0] > score[1];
      const upd = { played: (s.played || 0) + 1, wins: (s.wins || 0) + (won ? 1 : 0), best: Math.max(s.best || 0, won ? score[0] - score[1] : 0) };
      if (lig >= 0) {
        earned = won ? 1 + (score[1] <= 7 ? 1 : 0) + (faults === 0 ? 1 : 0) : 0;
        const st = (s.st || []).slice(); st[lig] = Math.max(st[lig] || 0, earned); upd.st = st;
        if (won) upd.lig = Math.max(s.lig || 0, Math.min(BEACHES.length - 1, lig + 1));
        if (won && lig === BEACHES.length - 1) upd.champ = 1;
      }
      host.save(upd);
      setTimeout(() => host.sfx(won ? 'win' : 'lose'), 600);
    }

    // topun y=yy seviyesine indiği x (rüzgar + duvarlar)
    function predict(yy) {
      let x = ball.x, y = ball.y, vx = ball.vx, vy = ball.vy;
      for (let i = 0; i < 240; i++) {
        vy += GRAV / 60; vx += wind / 60; x += vx / 60; y += vy / 60;
        if (x < BR) { x = BR; vx = Math.abs(vx); }
        if (x > W - BR) { x = W - BR; vx = -Math.abs(vx); }
        if (vy > 0 && y >= yy) return x;
      }
      return x;
    }
    function bot(s, dt) {
      const ai = s.ai, sk = skill;
      ai.rt -= dt; ai.jumpCd -= dt;
      if (ai.rt <= 0) {
        ai.rt = RG.lerp(0.25, 0.04, sk);
        const lx = predict(GROUND - SR - 6);
        if (lx > NET_X) {
          // topu fileye doğru göndermek için arkasına geç; 3. dokunuşta mutlaka karşıya
          const back = touches[1] >= 2 ? 30 : RG.lerp(14, 26, Math.random());
          ai.tx = lx + back + RG.rand(-1, 1) * (1 - sk) * 40;
        } else ai.tx = RG.lerp(720, 640, sk);
      }
      const dx = ai.tx - s.x;
      const mv = Math.abs(dx) > 6 ? Math.sign(dx) : 0;
      const near = Math.abs(ball.x - s.x) < 70 && ball.x > NET_X;
      const jump = near && ai.jumpCd <= 0 && s.ground && ball.y < s.y - 120 && ball.y > s.y - 260 && ball.vy > -100 && Math.random() < 0.35 + sk * 0.6;
      if (jump) ai.jumpCd = 0.8;
      const smash = !s.ground && Math.abs(ball.x - s.x) < 70 && ball.y < s.y && ball.x < 640 && sk > 0.4 && Math.random() < sk * 0.5;
      return { mv, jump, smash };
    }

    function update(dt) {
      parts.update(dt);
      stT += dt;
      if (shake > 0) shake = Math.max(0, shake - dt * 30);
      if (msg) { msg.t -= dt; if (msg.t <= 0) msg = null; }
      if (bc.gust) { windT -= dt; if (windT <= 0) { windT = RG.rand(4, 8); wind = RG.rand(-1, 1) * bc.wind; } }
      if (state === 'end') {
        if (stT > 1.2 && (host.hit('Space') || host.hit('Enter') || host.hit('Tap'))) {
          if (lig >= 0 && score[0] > score[1] && lig < BEACHES.length - 1) host.setMode('L' + (lig + 1));
          else host.setMode(mode);
        }
        return;
      }
      if (state === 'point') {
        ball.vy += GRAV * dt; ball.x += ball.vx * dt * 0.3; ball.y = Math.min(GROUND - BR + 6, ball.y + ball.vy * dt);
        if (stT > 1.3) setServe();
        return;
      }
      const KEYS = [{ l: 'KeyA', r: 'KeyD', j: 'KeyW', s: 'KeyS' }, { l: 'ArrowLeft', r: 'ArrowRight', j: 'ArrowUp', s: 'ArrowDown' }];
      for (const s of sl) {
        let c;
        if (s.i === 1 && !two) c = bot(s, dt);
        else {
          const k = KEYS[s.i];
          let mv = (host.down(k.r) ? 1 : 0) - (host.down(k.l) ? 1 : 0);
          let jump = host.hit(k.j), smash = host.hit(k.s) || (s.i === 0 && host.hit('Space'));
          if (!two && s.i === 0) {
            mv += (host.down('ArrowRight') ? 1 : 0) - (host.down('ArrowLeft') ? 1 : 0);
            jump = jump || host.hit('ArrowUp'); smash = smash || host.hit('ArrowDown');
          }
          c = { mv: RG.clamp(mv, -1, 1), jump, smash };
        }
        s.vx = RG.lerp(s.vx, c.mv * 360, Math.min(1, dt * 16));
        if (c.mv) s.face = c.mv;
        if (c.jump && s.ground) { s.vy = -700 * (bc.grav ? 0.8 : 1); s.ground = false; s.sq = -1; host.sfx('jump'); }
        if (c.smash && !s.ground && s.smashT <= 0) { s.smashT = 0.25; host.sfx('whoosh'); }
        if (s.smashT > 0) s.smashT -= dt;
        s.vy += PGRAV * dt;
        s.x += s.vx * dt; s.y += s.vy * dt;
        if (s.y >= GROUND) { if (!s.ground) s.sq = 0.8; s.y = GROUND; s.vy = 0; s.ground = true; }
        s.sq *= 1 - Math.min(1, dt * 10);
        const lo = s.i ? NET_X + NET_W / 2 + SR : SR, hi = s.i ? W - SR : NET_X - NET_W / 2 - SR;
        s.x = RG.clamp(s.x, lo, hi);
        if (s.i === 1 && !two) s.face = -1;
      }
      if (state === 'serve') { if (stT < 0.7) return; state = 'play'; }

      // top
      const SUB = 4, sdt = dt / SUB;
      for (let k = 0; k < SUB && state === 'play'; k++) {
        ball.vy += GRAV * sdt; ball.vx += wind * sdt;
        ball.x += ball.vx * sdt; ball.y += ball.vy * sdt;
        if (ball.x < BR) { ball.x = BR; ball.vx = Math.abs(ball.vx) * 0.9; host.sfx('tick'); }
        if (ball.x > W - BR) { ball.x = W - BR; ball.vx = -Math.abs(ball.vx) * 0.9; host.sfx('tick'); }
        // file
        const nl = NET_X - NET_W / 2, nr = NET_X + NET_W / 2;
        if (ball.y + BR > NET_TOP && ball.x + BR > nl && ball.x - BR < nr) {
          if (ball.y < NET_TOP) {
            // file üstü (yuvarlak kenar gibi)
            const cx = RG.clamp(ball.x, nl, nr), dx = ball.x - cx, dy = ball.y - NET_TOP, d = Math.hypot(dx, dy) || 1;
            if (d < BR) { const nx = dx / d, ny = dy / d; ball.x = cx + nx * BR; ball.y = NET_TOP + ny * BR; const vn = ball.vx * nx + ball.vy * ny; if (vn < 0) { ball.vx -= 1.7 * vn * nx; ball.vy -= 1.7 * vn * ny; host.sfx('tick'); } }
          } else {
            if (ball.x < NET_X) { ball.x = nl - BR; ball.vx = -Math.abs(ball.vx) * 0.6; } else { ball.x = nr + BR; ball.vx = Math.abs(ball.vx) * 0.6; }
            host.sfx('tick');
          }
        }
        // taraf değişti -> dokunuş sayacı sıfırlanır
        const ns = ball.x < NET_X ? 0 : 1;
        if (ns !== side) { side = ns; touches = [0, 0]; }
        // jöleler
        for (const s of sl) {
          if (ball.y > s.y + 2) continue;
          const dx = ball.x - s.x, dy = ball.y - s.y, d = Math.hypot(dx, dy), md = SR + BR;
          if (d < md && d > 0) {
            const nx = dx / d, ny = Math.min(dy / d, -0.15);
            const nn = Math.hypot(nx, ny);
            const ux = nx / nn, uy = ny / nn;
            ball.x = s.x + ux * md; ball.y = s.y + uy * md;
            const rvx = ball.vx - s.vx, rvy = ball.vy - s.vy, vn = rvx * ux + rvy * uy;
            if (vn < 0) {
              ball.vx -= 1.85 * vn * ux; ball.vy -= 1.85 * vn * uy;
              ball.vx += s.vx * 0.35; ball.vy += Math.min(0, s.vy) * 0.3;
              // smaç
              if (s.smashT > 0 && s.y < GROUND - 20) {
                const dir = s.i ? -1 : 1;
                ball.vx = dir * 720; ball.vy = 260; s.smashT = 0;
                shake = 6; host.sfx('kick');
                parts.burst(ball.x, ball.y, { n: 18, color: ['#ffe94a', '#fff', '#ff8a1f'], speed: 300, life: 0.4 });
                msg = { text: 'SMAÇ!', t: 0.9, c: '#ffe94a' };
              } else host.sfx('bounce');
              // dokunuş sayımı (aynı temas tek sayılır)
              if (stT - lastTouchT[s.i] > 0.18) {
                if (s.i === side) touches[s.i]++;
                lastTouchT[s.i] = stT; lastToucher = s.i; rallyHits++;
                if (touches[s.i] > 3) { if (s.i === 0 && !two) faults++; point(1 - s.i, '4 DOKUNUŞ!'); return; }
              }
              lastTouchT[s.i] = stT;
            }
          }
        }
        const sp = Math.hypot(ball.vx, ball.vy);
        if (sp > 980) { ball.vx *= 980 / sp; ball.vy *= 980 / sp; }
        if (ball.y > GROUND - BR) { ball.y = GROUND - BR; point(ball.x < NET_X ? 1 : 0, ''); return; }
      }
      ball.rot += ball.vx * dt * 0.03;
    }

    function draw(ctx) {
      const t = performance.now() / 1000;
      ctx.save();
      if (shake > 0) ctx.translate(RG.rand(-shake, shake), RG.rand(-shake, shake));
      drawBeach(ctx, bc, t, netH);
      // topun gölgesi / iniş noktası
      ctx.fillStyle = 'rgba(0,0,0,.25)';
      const s2 = RG.clamp(1 - (GROUND - ball.y) / 500, 0.3, 1);
      ctx.beginPath(); ctx.ellipse(ball.x, GROUND + 2, 16 * s2, 4 * s2, 0, 0, 7); ctx.fill();
      drawSlime(ctx, sl[0], ball, C1, '#ffe94a');
      drawSlime(ctx, sl[1], ball, C2, '#39ff88');
      drawBall(ctx, ball, bc.night);
      if (ball.y < -BR) { RG.text(ctx, '▼', ball.x, 14, { size: 18, color: '#fff' }); }
      parts.draw(ctx);
      ctx.restore();
      // tabela
      const names = two ? ['P1', 'P2'] : ['SEN', oppName.toLocaleUpperCase('tr')];
      ctx.fillStyle = 'rgba(5,3,15,.75)'; ctx.fillRect(330, 6, 300, 60);
      RG.text(ctx, names[0], 375, 26, { size: 13, color: C1 });
      RG.text(ctx, names[1], 585, 26, { size: 13, color: C2 });
      RG.text(ctx, score[0] + ' - ' + score[1], 480, 28, { size: 30, color: '#ffe94a', glow: '#ffe94a' });
      RG.text(ctx, bc.n + (lig >= 0 ? ' • ' + (lig + 1) + '/10' : '') + ' • ' + WIN + ' sayı', 480, 54, { size: 11, color: '#ddd', shadow: false });
      // dokunuş göstergesi
      for (let i = 0; i < 2; i++) {
        const cx = i ? 720 : 240;
        for (let k = 0; k < 3; k++) {
          ctx.fillStyle = (side === i && touches[i] > k) ? (touches[i] === 3 ? '#ff3b3b' : '#ffe94a') : 'rgba(255,255,255,.25)';
          ctx.beginPath(); ctx.arc(cx - 18 + k * 18, 22, 6, 0, 7); ctx.fill();
        }
      }
      if (wind) {
        RG.text(ctx, (wind > 0 ? 'RÜZGAR ➜ ' : '⬅ RÜZGAR ') + Math.round(Math.abs(wind) / 10), 480, 84, { size: 12, color: '#fff' });
      }
      if (state === 'serve') RG.text(ctx, server === 0 ? (two ? 'P1 SERVİS' : 'SERVİS SENDE') : (two ? 'P2 SERVİS' : 'RAKİP SERVİS'), 480, 150, { size: 20, color: '#fff' });
      if (msg) RG.text(ctx, msg.text || 'SAYI!', 480, 190, { size: 40, color: msg.c, glow: '#fff' });
      if (state === 'end' && stT > 0.3) {
        ctx.fillStyle = 'rgba(0,0,0,.72)'; ctx.fillRect(0, 150, W, 240);
        const w = score[0] > score[1] ? 0 : 1;
        RG.text(ctx, 'MAÇ BİTTİ  ' + score[0] + ' - ' + score[1], 480, 190, { size: 20, color: '#ccc' });
        RG.text(ctx, two ? names[w] + ' KAZANDI!' : w === 0 ? 'KAZANDIN!' : names[1] + ' KAZANDI', 480, 240, { size: 44, color: w ? C2 : C1, glow: '#fff' });
        if (lig >= 0) {
          RG.text(ctx, stars(earned), 480, 290, { size: 34, color: '#ffe94a', glow: '#ffe94a' });
          RG.text(ctx, '★ Kazan   ★ Rakibi 7 sayıda tut   ★ Hiç 4 dokunuş hatası yapma', 480, 325, { size: 12, color: '#bbb' });
          if (w === 0 && lig === BEACHES.length - 1) RG.text(ctx, '🏆 PLAJ ŞAMPİYONU!', 480, 350, { size: 18, color: '#ffe94a' });
        }
        if (stT > 1.2) RG.text(ctx, lig >= 0 && w === 0 && lig < BEACHES.length - 1 ? 'Space / Enter: Sonraki plaj' : 'Space / Enter: Tekrar', 480, 372, { size: 14, color: '#00f0ff' });
      }
    }
    return { update, draw };
  }

  Portal.register('plaj-voleybolu', {
    controls: [['A D', 'Hareket'], ['W', 'Zıpla'], ['S', 'Smaç'], ['← → ↑ ↓', '2P']],
    touch: (mode) => mode === '2p' ? {
      leftTitle: '1P', rightTitle: '2P', tap: 'Tap',
      left: [[{ k: 'KeyW', l: 'ZIPLA', c: C1 }, { k: 'KeyS', l: 'SMAÇ', c: '#ffe94a' }], [{ k: 'KeyA', l: '◀' }, { k: 'KeyD', l: '▶' }]],
      right: [[{ k: 'ArrowDown', l: 'SMAÇ', c: '#ffe94a' }, { k: 'ArrowUp', l: 'ZIPLA', c: C2 }], [{ k: 'ArrowLeft', l: '◀' }, { k: 'ArrowRight', l: '▶' }]],
    } : {
      tap: 'Tap',
      left: [[{ k: 'KeyA', l: '◀' }, { k: 'KeyD', l: '▶' }]],
      right: [[{ k: 'KeyS', l: 'SMAÇ', big: true, c: '#ffe94a' }, { k: 'KeyW', l: 'ZIPLA', big: true, c: C1 }]],
    },
    modes(s) {
      const st = s.st || [], open = s.lig || 0;
      return [
        { id: 'hizli', label: 'Hızlı Maç', sub: 'Bota karşı, rastgele plaj' },
        { id: '2p', label: '2 Oyuncu', sub: 'Aynı klavyede' },
      ].concat(BEACHES.map((b, i) => ({ id: 'L' + i, label: (i + 1) + '. ' + b.n, sub: i <= open ? NAMES[i] + ' ' + stars(st[i] || 0) : 'Önceki plajı kazan', locked: i > open })));
    },
    stat(s) {
      if (!s.played) return '';
      const tot = (s.st || []).reduce((a, b) => a + (b || 0), 0);
      return (s.champ ? '🏆 ' : '') + 'Plaj Turu ★' + tot + '/' + BEACHES.length * 3 + ' • ' + (s.wins || 0) + ' galibiyet';
    },
    cover, create,
  });
})();
