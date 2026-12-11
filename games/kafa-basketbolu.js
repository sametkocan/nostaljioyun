/* ==========================================================
   KAFA BASKETBOLU  (1v1, 60 saniye, uzatmada ilk sayı)
   1. Oyuncu: A D hareket, W zıpla, Space şut, S top çal
   2. Oyuncu: ← → hareket, ↑ zıpla, Enter şut, ↓ top çal   (1P modlarında bot)
   - Zıplamanın tepe noktasında atılan şut en isabetlisidir.
   - Potanın dibinde havadayken şut = SMAÇ. Panyadan giren sayı bar doldurur.
   - Süper bar dolunca şut ALEVLİ olur: şaşmaz, değdiği rakibi sersemletir (+1 sayı).
   Modlar: Lig (12 rakip, 3 yıldız), Hızlı Maç, 2 Oyuncu
   ========================================================== */
(function () {
  'use strict';
  const W = 960, H = 540, GROUND = 470, BR = 16, HEAD = 28, MATCH = 60;
  const RIM_Y = 250, RIM_W = 74, BOARD_W = 8, BOARD_TOP = 150, BOARD_BOT = 275;
  const C1 = '#00c8ff', C2 = '#ff5a3c';
  // hoop[0] = sağ pota (1P saldırır), hoop[1] = sol pota (2P saldırır)
  const HOOPS = [
    { bx: 905, front: 905 - 8 - RIM_W, back: 905 - 2, dir: 1 },
    { bx: 55 - BOARD_W, front: 55 + 8 + RIM_W, back: 55 + 2, dir: -1 },
  ];
  HOOPS.forEach((h) => { h.cx = (h.front + h.back) / 2; });
  const THREE = 380; // pota merkezine yatay uzaklık > bu ise 3 sayı

  const LEAGUE = [
    { n: 'Okul Takımı Oğuz', s: 0.1 }, { n: 'Sokak Sami', s: 0.2 }, { n: 'Uzun Umay', s: 0.3, jump: 1.08 },
    { n: 'Üçlükçü Ümit', s: 0.4, three: true }, { n: 'Blokçu Bora', s: 0.48, jump: 1.12 }, { n: 'Hızlı Hira', s: 0.56, speed: 1.12 },
    { n: 'Panya Pamir', s: 0.63 }, { n: 'Smaççı Selim', s: 0.7, jump: 1.15 }, { n: 'Ateşli Asya', s: 0.77, fire: 1.5 },
    { n: 'Robot B-3', s: 0.84, speed: 1.1 }, { n: 'Kaptan Kuzey', s: 0.92, three: true, jump: 1.1 }, { n: 'Efsane Eda', s: 1.0, speed: 1.12, jump: 1.12, fire: 1.4 },
  ];
  const stars = (n) => '★★★'.slice(0, n) + '☆☆☆'.slice(0, 3 - n);

  function drawCourt(ctx, t, hype) {
    const g = ctx.createLinearGradient(0, 0, 0, GROUND);
    g.addColorStop(0, '#07041a'); g.addColorStop(1, '#1d1440');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, GROUND);
    // seyirci
    for (let r = 0; r < 6; r++) for (let i = 0; i < 70; i++) {
      ctx.fillStyle = ['#ff5a3c', '#00c8ff', '#ffe94a', '#ff2bd6', '#8f87bd'][(i * 31 + r * 7) % 5];
      ctx.globalAlpha = 0.18 + 0.15 * Math.sin(t * (4 + hype * 8) + i + r);
      ctx.fillRect(i * 14 + (r % 2) * 7, 300 + r * 15 + Math.sin(t * (6 + hype * 10) + i * 0.8) * (1 + hype * 3), 6, 7);
    }
    ctx.globalAlpha = 1;
    // skor ekranı direği ve ışıklar
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = 'rgba(255,240,200,.05)';
      ctx.beginPath(); ctx.moveTo(80 + i * 160, 0); ctx.lineTo(40 + i * 160, GROUND); ctx.lineTo(140 + i * 160, GROUND); ctx.fill();
    }
    // parke
    const f = ctx.createLinearGradient(0, GROUND, 0, H);
    f.addColorStop(0, '#c8843f'); f.addColorStop(1, '#8a5424');
    ctx.fillStyle = f; ctx.fillRect(0, GROUND, W, H - GROUND);
    ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 48) { ctx.beginPath(); ctx.moveTo(x, GROUND); ctx.lineTo(x - 20, H); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    ctx.fillRect(0, GROUND, W, 3);
    ctx.fillRect(W / 2 - 2, GROUND, 4, H - GROUND);
    for (const h of HOOPS) {
      const x3 = h.cx - h.dir * THREE;
      ctx.fillRect(x3 - 2, GROUND, 4, H - GROUND);
      ctx.fillStyle = 'rgba(255,255,255,.08)';
      ctx.fillRect(Math.min(h.cx, x3), GROUND + 3, Math.abs(h.cx - x3), H - GROUND);
      ctx.fillStyle = 'rgba(255,255,255,.75)';
      RG.text(ctx, '3', x3 - h.dir * 14, GROUND + 30, { size: 14, color: 'rgba(255,255,255,.5)', shadow: false });
    }
  }
  function drawHoop(ctx, h, net, front) {
    const dir = h.dir;
    if (!front) {
      // direk + pano
      ctx.fillStyle = '#555';
      const px = dir > 0 ? h.bx + BOARD_W + 4 : h.bx - 14;
      ctx.fillRect(px, BOARD_TOP + 40, 10, GROUND - BOARD_TOP - 40);
      ctx.fillStyle = 'rgba(200,230,255,.25)'; ctx.fillRect(h.bx, BOARD_TOP, BOARD_W, BOARD_BOT - BOARD_TOP);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.strokeRect(h.bx, BOARD_TOP, BOARD_W, BOARD_BOT - BOARD_TOP);
      ctx.fillStyle = '#ff5a3c'; ctx.fillRect(h.bx, RIM_Y - 34, BOARD_W, 30);
    }
    // file
    const l = Math.min(h.front, h.back), r = Math.max(h.front, h.back), sw = net.sway;
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.5;
    for (let i = 0; i <= 5; i++) {
      const x0 = l + (r - l) * i / 5, x1 = l + 10 + (r - l - 20) * i / 5 + Math.sin(net.t * 20 + i) * sw * 6;
      ctx.beginPath(); ctx.moveTo(x0, RIM_Y); ctx.lineTo(x1, RIM_Y + 48 + sw * 10); ctx.stroke();
    }
    for (let k = 1; k <= 3; k++) {
      const y = RIM_Y + k * 15 + sw * 3 * k, inset = k * 3.3;
      ctx.beginPath(); ctx.moveTo(l + inset, y); ctx.lineTo(r - inset, y); ctx.stroke();
    }
    // çember
    ctx.save(); ctx.shadowColor = '#ff8a1f'; ctx.shadowBlur = front ? 10 : 0;
    ctx.strokeStyle = '#ff6a1f'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse((l + r) / 2, RIM_Y, (r - l) / 2, 6, 0, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  function drawPlayer(ctx, p, t) {
    const hx = p.x, hy = p.y - 50;
    // bacaklar
    ctx.strokeStyle = '#2a1a10'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    const run = p.ground ? Math.sin(p.x * 0.08) * 8 * Math.min(1, Math.abs(p.vx) / 200) : 6;
    ctx.beginPath(); ctx.moveTo(p.x - 5, p.y - 18); ctx.lineTo(p.x - 7 - run, p.y - 2); ctx.moveTo(p.x + 5, p.y - 18); ctx.lineTo(p.x + 7 + run, p.y - 2); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.fillRect(p.x - 14 - run, p.y - 5, 12, 5); ctx.fillRect(p.x + 2 + run, p.y - 5, 12, 5);
    // forma
    ctx.fillStyle = p.c; ctx.fillRect(p.x - 13, p.y - 30, 26, 14);
    ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.font = 'bold 10px ' + RG.FONT; ctx.textAlign = 'center'; ctx.fillText(p.num, p.x, p.y - 19);
    // kol (şut / çalma)
    const arm = p.shootT > 0 ? -1.2 : p.stealT > 0 ? 0.1 : 0.9;
    ctx.strokeStyle = '#e0a96d'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(p.x + p.face * 8, p.y - 28); ctx.lineTo(p.x + p.face * (8 + Math.cos(arm) * 20), p.y - 28 + Math.sin(arm) * 20); ctx.stroke();
    // kafa
    ctx.save();
    if (p.stun > 0) { ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 30); }
    if (p.bar >= 100) { ctx.shadowColor = '#ff8a1f'; ctx.shadowBlur = 22 + Math.sin(t * 10) * 8; }
    ctx.fillStyle = '#e0a96d'; ctx.beginPath(); ctx.arc(hx, hy, HEAD, 0, 7); ctx.fill();
    ctx.restore();
    ctx.fillStyle = p.hair; ctx.beginPath(); ctx.arc(hx, hy, HEAD, Math.PI * 1.08, Math.PI * 1.92); ctx.fill();
    ctx.fillStyle = p.c; ctx.fillRect(hx - HEAD + 3, hy - 10, HEAD * 2 - 6, 5);
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(hx + p.face * 12, hy + 2, 7, 0, 7); ctx.fill();
    ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(hx + p.face * 14, hy + 3, 3.5, 0, 7); ctx.fill();
    ctx.strokeStyle = '#6b3b1f'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(hx + p.face * 7, hy + 16); ctx.lineTo(hx + p.face * 17, hy + 14); ctx.stroke();
    if (p.stun > 0) for (let i = 0; i < 3; i++) RG.text(ctx, '★', hx + Math.cos(t * 6 + i * 2.1) * 26, hy - 34 + Math.sin(t * 6 + i * 2.1) * 6, { size: 12, color: '#ffe94a', shadow: false });
  }
  function drawBall(ctx, b, fire, t) {
    if (fire) {
      for (let i = 0; i < 6; i++) {
        ctx.globalAlpha = 0.5 - i * 0.07; ctx.fillStyle = i % 2 ? '#ffe94a' : '#ff5a1f';
        ctx.beginPath(); ctx.arc(b.x - b.vx * 0.012 * i + Math.sin(t * 40 + i) * 3, b.y - b.vy * 0.012 * i, BR + 6 - i, 0, 7); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.rot);
    ctx.fillStyle = fire ? '#ff7a1f' : '#e8752a'; ctx.beginPath(); ctx.arc(0, 0, BR, 0, 7); ctx.fill();
    ctx.strokeStyle = '#3a1a08'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-BR, 0); ctx.lineTo(BR, 0); ctx.moveTo(0, -BR); ctx.lineTo(0, BR); ctx.stroke();
    ctx.beginPath(); ctx.arc(-BR * 1.1, 0, BR * 0.75, -1, 1); ctx.stroke();
    ctx.beginPath(); ctx.arc(BR * 1.1, 0, BR * 0.75, Math.PI - 1, Math.PI + 1); ctx.stroke();
    ctx.restore();
  }

  function cover(ctx, w, h, t) {
    ctx.save(); ctx.scale(w / W, h / H);
    drawCourt(ctx, t, 0.3);
    const net = { t, sway: Math.max(0, Math.sin(t * 2)) * 0.6 };
    drawHoop(ctx, HOOPS[0], net, false);
    const p1 = { x: 620, y: GROUND - Math.abs(Math.sin(t * 2)) * 150, vx: 0, face: 1, c: C1, hair: '#2a1a10', num: '7', shootT: Math.sin(t * 2) > 0.7 ? 1 : 0, stealT: 0, ground: false, stun: 0, bar: 100 };
    drawPlayer(ctx, p1, t);
    const u = (t * 0.5) % 1;
    drawBall(ctx, { x: RG.lerp(640, HOOPS[0].cx, u), y: RG.lerp(GROUND - 250, RIM_Y - 10, u) - Math.sin(u * Math.PI) * 140, rot: t * 5, vx: 300, vy: 0 }, true, t);
    drawHoop(ctx, HOOPS[0], net, true);
    RG.text(ctx, 'KAFA', 260, 120, { size: 76, color: '#fff', glow: C2 });
    RG.text(ctx, 'BASKETBOLU', 260, 200, { size: 52, color: '#ffe94a', glow: C2 });
    ctx.restore();
  }

  function create(host) {
    const mode = host.mode || 'hizli';
    const two = mode === '2p';
    const lig = /^L\d+$/.test(mode) ? +mode.slice(1) : -1;
    const opp = lig >= 0 ? LEAGUE[lig] : { n: 'BOT', s: 0.55 };
    const parts = new RG.Particles();
    const mk = (i) => ({
      i, x: i ? 700 : 260, y: GROUND, vx: 0, vy: 0, ground: true, face: i ? -1 : 1, c: i ? C2 : C1, hair: i ? '#f2d16b' : '#2a1a10', num: i ? '23' : '7',
      shootT: 0, stealT: 0, stealCd: 0, stun: 0, bar: 0, bot: i === 1 && !two,
      jumpK: i === 1 && !two ? opp.jump || 1 : 1, speedK: i === 1 && !two ? opp.speed || 1 : 1,
      ai: { tx: 400, rt: 0, jumpCd: 0, shootCd: 0, wantJumpShot: false },
    });
    const pl = [mk(0), mk(1)];
    const ball = { x: 480, y: 160, vx: 0, vy: 0, rot: 0, fire: -1, shooter: -1, from: 0, board: false, stunned: false, prevY: 160 };
    const nets = [{ t: 0, sway: 0 }, { t: 0, sway: 0 }];
    const score = [0, 0];
    let timeLeft = MATCH, state = 'tip', stT = 0, overtime = false, shake = 0, done = false, earned = 0, popup = null, hype = 0, fireScored = false, rimSfx = 0;

    function drop(toward) {
      pl[0].x = 260; pl[1].x = 700;
      for (const p of pl) { p.y = GROUND; p.vx = p.vy = 0; p.shootT = p.stealT = 0; }
      ball.x = toward == null ? 480 : toward === 0 ? 400 : 560; ball.y = 150;
      ball.vx = toward == null ? RG.rand(-40, 40) : 0; ball.vy = 0;
      ball.fire = -1; ball.shooter = -1; ball.board = false;
      state = 'tip'; stT = 0;
    }
    drop(null);

    function say(text, c, x) { popup = { text, c, x: x || 480, t: 1.3 }; }

    function shoot(p, dunk) {
      const h = HOOPS[p.i], fire = p.bar >= 100;
      const hx = h.cx, dx = hx - ball.x, dist = Math.abs(dx);
      if (dunk) {
        // smaç: topu çemberin üstüne bastır
        ball.x = hx; ball.y = RIM_Y - BR - 6; ball.vx = h.dir * 10; ball.vy = 520;
        p.vy = Math.min(p.vy, -120);
        ball.shooter = p.i; ball.from = 0; ball.board = false; ball.dunk = true;
        if (fire) { ball.fire = p.i; p.bar = 0; }
        shake = 6; host.sfx(fire ? 'explosion' : 'heavy');
        say(fire ? 'ALEVLİ SMAÇ!' : 'SMAÇ!', fire ? '#ff8a1f' : '#ffe94a', hx - h.dir * 120);
        return;
      }
      // isabet: tepe noktası + duruş + mesafe
      let q = 0.62 - dist / 1600;
      if (!p.ground) q += Math.abs(p.vy) < 170 ? 0.32 : -0.05;
      if (Math.abs(p.vx) > 120 && p.ground) q -= 0.12;
      if (p.bot) q += (opp.s - 0.5) * 0.3 + (opp.three && dist > THREE ? 0.12 : 0);
      if (fire) q = 1;
      q = RG.clamp(q, 0.05, 1);
      const perfect = q > 0.92;
      const err = (1 - q) * RG.rand(-1, 1) * 105;
      const tx = hx + err, ty = RIM_Y - 6;
      const T = 0.62 + dist / 1250 + (fire ? -0.1 : 0);
      const g = 1100;
      ball.vx = (tx - ball.x) / T; ball.vy = (ty - ball.y - 0.5 * g * T * T) / T;
      ball.shooter = p.i; ball.from = dist; ball.board = false; ball.dunk = false; ball.stunned = false;
      if (fire) { ball.fire = p.i; p.bar = 0; host.sfx('laser'); say('ALEVLİ ŞUT!', '#ff8a1f', p.x); }
      else { host.sfx('whoosh'); if (perfect && !p.bot) say('MÜKEMMEL', '#39ff88', p.x); }
      p.shootT = 0.25;
    }

    function scored(i) {
      const fire = ball.fire === i;
      let pts = ball.dunk ? 2 : ball.from > THREE ? 3 : 2;
      if (fire) pts += 1;
      score[i] += pts; shake = fire ? 12 : 6; hype = 1;
      nets[i].sway = 1;
      pl[i].bar = Math.min(100, pl[i].bar + (fire ? 0 : 14) + (ball.board ? 10 : 0));
      if (fire && !pl[i].bot) fireScored = true;
      const h = HOOPS[i];
      parts.burst(h.cx, RIM_Y + 20, { n: fire ? 60 : 30, color: fire ? ['#ff5a1f', '#ffe94a', '#fff'] : [pl[i].c, '#fff', '#ffe94a'], speed: fire ? 420 : 260, life: 0.9, gravity: 500 });
      host.sfx(fire ? 'explosion' : 'goal');
      if (!popup || popup.t < 0.8 || ball.board) say((ball.board ? 'PANYA! ' : '') + '+' + pts, i ? C2 : C1, h.cx - h.dir * 140);
      if (overtime) return finish();
      state = 'score'; stT = 0;
      lastScorer = i;
    }
    let lastScorer = 0;
    function finish() {
      state = 'end'; stT = 0;
      if (done) return; done = true;
      host.sfx('whistle');
      if (two) { setTimeout(() => host.sfx('win'), 700); return; }
      const s = host.load(), won = score[0] > score[1];
      const upd = { played: (s.played || 0) + 1, wins: (s.wins || 0) + (won ? 1 : 0), pts: (s.pts || 0) + score[0], best: Math.max(s.best || 0, score[0]) };
      if (lig >= 0) {
        earned = won ? 1 + (score[0] - score[1] >= 10 ? 1 : 0) + (fireScored ? 1 : 0) : 0;
        const st = (s.st || []).slice(); st[lig] = Math.max(st[lig] || 0, earned); upd.st = st;
        if (won) upd.lig = Math.max(s.lig || 0, Math.min(LEAGUE.length - 1, lig + 1));
        if (won && lig === LEAGUE.length - 1) upd.champ = 1;
      }
      host.save(upd);
      setTimeout(() => host.sfx(won ? 'win' : 'lose'), 700);
    }

    function reach(p) { return RG.dist(ball.x, ball.y, p.x + p.face * 6, p.y - 60) < HEAD + BR + 34; }
    function canDunk(p) { const h = HOOPS[p.i]; return !p.ground && Math.abs(p.x - h.cx) < 95 && p.y - 50 < RIM_Y + 70; }

    function botControl(p, dt) {
      const ai = p.ai, s = opp.s, me = p.i, h = HOOPS[me], foe = pl[1 - me], myHoop = HOOPS[1 - me];
      ai.jumpCd -= dt; ai.shootCd -= dt; ai.rt -= dt;
      const c = { mv: 0, jump: false, shoot: false, steal: false };
      if (p.stun > 0) return c;
      // topun düşeceği yer
      let px = ball.x, py = ball.y, vx = ball.vx, vy = ball.vy;
      for (let k = 0; k < 24; k++) { vy += 1100 / 60; px += vx / 60; py += vy / 60; if (py > GROUND - BR) { py = GROUND - BR; vy *= -0.7; } if (px < BR || px > W - BR) vx *= -1; }
      const foeShot = ball.shooter === 1 - me && ball.vy < 300 && Math.abs(ball.x - myHoop.cx) < 520;
      if (ai.rt <= 0) {
        ai.rt = RG.lerp(0.22, 0.05, s);
        if (foeShot && s > 0.3) ai.tx = RG.lerp(ball.x, myHoop.cx, 0.55);              // blok için araya gir
        else ai.tx = px - h.dir * RG.lerp(10, 22, s);                                    // topun arkasına geç
        ai.tx += RG.rand(-1, 1) * (1 - s) * 50;
      }
      const dx = ai.tx - p.x;
      c.mv = Math.abs(dx) > 10 ? Math.sign(dx) : 0;
      // blok zıplaması
      if (foeShot && Math.abs(ball.x - p.x) < 120 && ball.y < p.y - 90 && p.ground && ai.jumpCd <= 0 && Math.random() < 0.15 + s * 0.6) { c.jump = true; ai.jumpCd = 0.9; }
      if (reach(p) && ai.shootCd <= 0) {
        const dist = Math.abs(h.cx - ball.x);
        if (canDunk(p)) { c.shoot = true; ai.shootCd = 0.5; }
        else if (p.ground && ai.jumpCd <= 0 && s > 0.35 && dist < 600 && Math.random() < s) { c.jump = true; ai.jumpCd = 1; ai.wantJumpShot = true; }
        else if (!p.ground && ai.wantJumpShot) {
          if (Math.abs(p.vy) < 140 + (1 - s) * 200) { c.shoot = true; ai.shootCd = 0.5; ai.wantJumpShot = false; }
        } else if (p.ground && (dist < 520 || Math.random() < 0.02 || (opp.three && dist < 640))) { c.shoot = true; ai.shootCd = RG.lerp(0.9, 0.4, s); }
      }
      if (p.ground) ai.wantJumpShot = false;
      // rakip topa yakınsa çalmayı dene
      if (RG.dist(ball.x, ball.y, p.x, p.y - 40) < 95 && RG.dist(ball.x, ball.y, foe.x, foe.y - 40) < 110 && Math.random() < s * 0.05) c.steal = true;
      if (p.ground && Math.abs(ball.x - p.x) < 60 && ball.y < p.y - 120 && ball.y > p.y - 230 && ball.vy > 0 && ai.jumpCd <= 0 && Math.random() < 0.1) { c.jump = true; ai.jumpCd = 0.7; }
      return c;
    }

    function update(dt) {
      parts.update(dt);
      stT += dt; hype = Math.max(0, hype - dt * 0.5);
      if (shake > 0) shake = Math.max(0, shake - dt * 30);
      if (rimSfx > 0) rimSfx -= dt;
      if (popup) { popup.t -= dt; if (popup.t <= 0) popup = null; }
      for (const n of nets) { n.t += dt; n.sway = Math.max(0, n.sway - dt * 1.5); }
      if (state === 'end') {
        if (stT > 1.4 && (host.hit('Space') || host.hit('Enter') || host.hit('Tap'))) {
          if (lig >= 0 && score[0] > score[1] && lig < LEAGUE.length - 1) host.setMode('L' + (lig + 1));
          else host.setMode(mode);
        }
        return;
      }
      if (state === 'tip' && stT > 0.9) { state = 'play'; host.sfx('whistle'); }
      if (state === 'score' && stT > 1.6) drop(1 - lastScorer);
      if (state === 'play' && !overtime) {
        timeLeft -= dt;
        if (timeLeft <= 0) {
          timeLeft = 0;
          if (score[0] === score[1]) { overtime = true; host.sfx('whistle'); drop(null); say('UZATMA: İLK SAYI KAZANIR', '#ff2bd6'); }
          else return finish();
        }
      }

      const KEYS = [{ l: 'KeyA', r: 'KeyD', j: 'KeyW', s: 'Space', st: 'KeyS' }, { l: 'ArrowLeft', r: 'ArrowRight', j: 'ArrowUp', s: 'Enter', st: 'ArrowDown' }];
      for (const p of pl) {
        let c;
        if (p.bot) c = botControl(p, dt);
        else {
          const k = KEYS[p.i];
          let mv = (host.down(k.r) ? 1 : 0) - (host.down(k.l) ? 1 : 0);
          c = { mv, jump: host.hit(k.j), shoot: host.hit(k.s), steal: host.hit(k.st) };
          if (!two) {
            c.mv = RG.clamp(mv + (host.down('ArrowRight') ? 1 : 0) - (host.down('ArrowLeft') ? 1 : 0), -1, 1);
            c.jump = c.jump || host.hit('ArrowUp'); c.shoot = c.shoot || host.hit('Enter'); c.steal = c.steal || host.hit('ArrowDown');
          }
        }
        if (state === 'score' || p.stun > 0) c = { mv: 0, jump: false, shoot: false, steal: false };
        p.stun = Math.max(0, p.stun - dt);
        p.vx = RG.lerp(p.vx, c.mv * 300 * p.speedK, Math.min(1, dt * 16));
        if (c.mv) p.face = c.mv;
        else p.face = ball.x > p.x ? 1 : -1;
        if (c.jump && p.ground) { p.vy = -720 * p.jumpK; p.ground = false; host.sfx('jump'); }
        if (c.shoot && state === 'play' && reach(p)) shoot(p, canDunk(p));
        else if (c.shoot && state === 'tip' && reach(p)) { /* başlama atışında beklet */ }
        if (c.steal && p.stealCd <= 0) {
          p.stealT = 0.2; p.stealCd = 0.6; host.sfx('whoosh');
          if (RG.dist(ball.x, ball.y, p.x + p.face * 20, p.y - 35) < 70 && ball.fire < 0) {
            const dir = HOOPS[p.i].dir;
            ball.vx = dir * 320 + p.vx * 0.4; ball.vy = -380; ball.shooter = -1; ball.board = false;
            host.sfx('hit');
            const foe = pl[1 - p.i];
            if (RG.dist(ball.x, ball.y, foe.x, foe.y - 40) < 120) { p.bar = Math.min(100, p.bar + 6); say('ÇALDI!', p.c, p.x); }
          }
        }
        p.stealCd -= dt; if (p.stealT > 0) p.stealT -= dt; if (p.shootT > 0) p.shootT -= dt;
        p.vy += 1900 * dt;
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.y >= GROUND) { p.y = GROUND; p.vy = 0; p.ground = true; } else p.ground = false;
        p.x = RG.clamp(p.x, 30, 930);
        // panoya çarpma
        for (const h of HOOPS) {
          const hx = p.x, hy = p.y - 50;
          if (hy - HEAD < BOARD_BOT && hy + HEAD > BOARD_TOP) {
            if (h.dir > 0 && hx + HEAD > h.bx) p.x = h.bx - HEAD;
            if (h.dir < 0 && hx - HEAD < h.bx + BOARD_W) p.x = h.bx + BOARD_W + HEAD;
          }
        }
      }
      // oyuncular itişir
      {
        const a = pl[0], b = pl[1], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), m = HEAD * 2;
        if (d < m && d > 0) { const pu = (m - d) / 2, nx = dx / d; a.x -= nx * pu; b.x += nx * pu; if (Math.abs(dy) > 30) { const top = dy > 0 ? a : b; if (top.vy > 0) top.vy = -260; } }
      }

      if (state === 'tip' && stT < 0.9) return;
      // top fiziği
      const SUB = 4, sdt = dt / SUB;
      for (let s = 0; s < SUB; s++) {
        ball.prevY = ball.y;
        ball.vy += 1100 * sdt; ball.vx *= 1 - 0.05 * sdt;
        ball.x += ball.vx * sdt; ball.y += ball.vy * sdt;
        if (ball.y > GROUND - BR) {
          ball.y = GROUND - BR; if (ball.vy > 140) host.sfx('bounce');
          ball.vy = -ball.vy * 0.72; ball.vx *= 0.9; if (Math.abs(ball.vy) < 50) ball.vy = 0;
          ball.fire = -1; ball.shooter = -1; ball.dunk = false;
        }
        if (ball.x < BR) { ball.x = BR; ball.vx = Math.abs(ball.vx) * 0.6; }
        if (ball.x > W - BR) { ball.x = W - BR; ball.vx = -Math.abs(ball.vx) * 0.6; }
        if (ball.y < -300) { ball.y = -300; ball.vy = Math.abs(ball.vy) * 0.3; }
        for (let hi = 0; hi < 2; hi++) {
          const h = HOOPS[hi];
          // pano
          const bl = h.bx, br = h.bx + BOARD_W;
          if (ball.y > BOARD_TOP - BR && ball.y < BOARD_BOT + BR && ball.x + BR > bl && ball.x - BR < br) {
            if (ball.y < BOARD_TOP) { ball.y = BOARD_TOP - BR; ball.vy = -Math.abs(ball.vy) * 0.5; }
            else if (ball.y > BOARD_BOT) { ball.y = BOARD_BOT + BR; ball.vy = Math.abs(ball.vy) * 0.5; }
            else if (h.dir > 0) { ball.x = bl - BR; ball.vx = -Math.abs(ball.vx) * 0.62; ball.board = true; if (rimSfx <= 0) { host.sfx('kick'); rimSfx = 0.1; } }
            else { ball.x = br + BR; ball.vx = Math.abs(ball.vx) * 0.62; ball.board = true; if (rimSfx <= 0) { host.sfx('kick'); rimSfx = 0.1; } }
          }
          // çember uçları
          for (const rx of [h.front, h.back]) {
            const dx = ball.x - rx, dy = ball.y - RIM_Y, d = Math.hypot(dx, dy), md = BR + 3;
            if (d < md && d > 0) {
              const nx = dx / d, ny = dy / d; ball.x = rx + nx * md; ball.y = RIM_Y + ny * md;
              const vn = ball.vx * nx + ball.vy * ny;
              if (vn < 0) { ball.vx -= 1.55 * vn * nx; ball.vy -= 1.55 * vn * ny; if (rimSfx <= 0) { host.sfx('tick'); rimSfx = 0.08; } }
            }
          }
          // basket: çember hizasından aşağı geçiş
          const l = Math.min(h.front, h.back), r = Math.max(h.front, h.back);
          if (state === 'play' && ball.prevY < RIM_Y && ball.y >= RIM_Y && ball.vy > 0 && ball.x > l + 3 && ball.x < r - 3) { scored(hi); }
        }
        // oyuncular
        for (const p of pl) {
          const bodies = [{ x: p.x, y: p.y - 50, r: HEAD, e: 0.6 }, { x: p.x, y: p.y - 22, r: 14, e: 0.4 }];
          for (const bd of bodies) {
            const dx = ball.x - bd.x, dy = ball.y - bd.y, d = Math.hypot(dx, dy), md = bd.r + BR;
            if (d < md && d > 0) {
              // alevli top rakibi sersemletir ve içinden geçer
              if (ball.fire >= 0 && ball.fire !== p.i) {
                if (!ball.stunned) { p.stun = 1.3; ball.stunned = true; shake = 8; host.sfx('explosion'); parts.burst(bd.x, bd.y, { n: 30, color: ['#ff5a1f', '#ffe94a'], speed: 300, life: 0.6 }); }
                continue;
              }
              const nx = dx / d, ny = dy / d;
              ball.x = bd.x + nx * md; ball.y = bd.y + ny * md;
              const rvx = ball.vx - p.vx, rvy = ball.vy - p.vy, vn = rvx * nx + rvy * ny;
              if (vn < 0) {
                ball.vx -= (1 + bd.e) * vn * nx; ball.vy -= (1 + bd.e) * vn * ny;
                if (ball.shooter === 1 - p.i && !p.ground && ball.vy < 200 && ball.fire < 0) {
                  // blok!
                  p.bar = Math.min(100, p.bar + 18); say('BLOK!', p.c, p.x); host.sfx('hit'); shake = 4; hype = 0.6;
                } else if (vn < -200) host.sfx('bounce');
                ball.shooter = -1; ball.fire = -1; ball.dunk = false;
              }
              if (ball.y > GROUND - BR) ball.y = GROUND - BR;
            }
          }
        }
        const sp = Math.hypot(ball.vx, ball.vy);
        if (sp > 1500) { ball.vx *= 1500 / sp; ball.vy *= 1500 / sp; }
        if (state !== 'play' && state !== 'tip' && state !== 'score') break;
      }
      ball.rot += ball.vx * dt * 0.03;
      // süper bar yavaşça dolar (oyun içi aktiflik ödülü)
      if (state === 'play') for (const p of pl) p.bar = Math.min(100, p.bar + dt * (p.bot ? 1.6 * (opp.fire || 1) : 1.6));
    }

    function draw(ctx) {
      const t = performance.now() / 1000;
      ctx.save();
      if (shake > 0) ctx.translate(RG.rand(-shake, shake), RG.rand(-shake, shake));
      drawCourt(ctx, t, hype);
      drawHoop(ctx, HOOPS[0], nets[0], false); drawHoop(ctx, HOOPS[1], nets[1], false);
      ctx.fillStyle = 'rgba(0,0,0,.3)';
      for (const o of [...pl, ball]) { const s = RG.clamp(1 - (GROUND - o.y) / 420, 0.3, 1); ctx.beginPath(); ctx.ellipse(o.x, GROUND + 5, 22 * s, 5 * s, 0, 0, 7); ctx.fill(); }
      for (const p of pl) drawPlayer(ctx, p, t);
      drawBall(ctx, ball, ball.fire >= 0, t);
      drawHoop(ctx, HOOPS[0], nets[0], true); drawHoop(ctx, HOOPS[1], nets[1], true);
      if (ball.y < -BR) RG.text(ctx, '▼', ball.x, 80, { size: 18, color: '#ff8a1f' });
      parts.draw(ctx);
      ctx.restore();

      // tabela
      const names = two ? ['P1', 'P2'] : ['SEN', opp.n.toLocaleUpperCase('tr')];
      ctx.fillStyle = '#05030f'; ctx.fillRect(330, 6, 300, 62); ctx.strokeStyle = '#3a2c74'; ctx.lineWidth = 3; ctx.strokeRect(330, 6, 300, 62);
      RG.text(ctx, score[0] + ' - ' + score[1], 480, 30, { size: 30, color: '#ffe94a', glow: '#ffe94a' });
      const tl = Math.ceil(timeLeft);
      RG.text(ctx, overtime ? 'UZATMA' : '0:' + (tl < 10 ? '0' : '') + tl, 480, 56, { size: 13, color: overtime ? '#ff2bd6' : tl <= 10 ? '#ff3d3d' : '#fff' });
      for (const p of pl) {
        const x = p.i ? 650 : 60;
        RG.text(ctx, names[p.i], x + 125, 20, { size: 13, color: p.c, align: 'center' });
        ctx.fillStyle = '#1a1433'; ctx.fillRect(x, 34, 250, 14);
        const full = p.bar >= 100;
        ctx.fillStyle = full ? (Math.sin(t * 12) > 0 ? '#ffe94a' : '#ff5a1f') : p.c;
        if (p.i) ctx.fillRect(x + 250 * (1 - p.bar / 100), 34, 250 * p.bar / 100, 14); else ctx.fillRect(x, 34, 250 * p.bar / 100, 14);
        ctx.strokeStyle = '#3a2c74'; ctx.lineWidth = 2; ctx.strokeRect(x, 34, 250, 14);
        if (full) RG.text(ctx, '🔥 SÜPER HAZIR', x + 125, 60, { size: 11, color: '#ffe94a' });
      }
      if (lig >= 0) RG.text(ctx, 'LİG ' + (lig + 1) + '/' + LEAGUE.length, 480, 82, { size: 11, color: '#8f87bd', shadow: false });
      if (state === 'tip') RG.text(ctx, overtime ? 'UZATMA: İLK SAYI KAZANIR!' : 'HAZIR...', 480, 140, { size: 28, color: overtime ? '#ff2bd6' : '#fff' });
      if (popup) { ctx.globalAlpha = Math.min(1, popup.t * 2); RG.text(ctx, popup.text, RG.clamp(popup.x, 160, 800), 130 - (1.3 - popup.t) * 30, { size: 30, color: popup.c, glow: '#fff' }); ctx.globalAlpha = 1; }
      if (state === 'end' && stT > 0.4) {
        ctx.fillStyle = 'rgba(0,0,0,.72)'; ctx.fillRect(0, 150, W, 240);
        const w = score[0] > score[1] ? 0 : 1;
        RG.text(ctx, 'MAÇ BİTTİ  ' + score[0] + ' - ' + score[1], 480, 190, { size: 20, color: '#ccc' });
        RG.text(ctx, two ? names[w] + ' KAZANDI!' : w === 0 ? 'KAZANDIN!' : names[1] + ' KAZANDI', 480, 240, { size: 44, color: pl[w].c, glow: '#fff' });
        if (lig >= 0) {
          RG.text(ctx, stars(earned), 480, 290, { size: 34, color: '#ffe94a', glow: '#ffe94a' });
          RG.text(ctx, '★ Kazan   ★ 10+ sayı farkla kazan   ★ Alevli atışla sayı yap', 480, 325, { size: 12, color: '#bbb' });
          if (w === 0 && lig === LEAGUE.length - 1) RG.text(ctx, '🏆 KAFA BASKET ŞAMPİYONU!', 480, 350, { size: 18, color: '#ffe94a' });
        }
        if (stT > 1.4) RG.text(ctx, lig >= 0 && w === 0 && lig < LEAGUE.length - 1 ? 'Space / Enter: Sonraki rakip' : 'Space / Enter: Rövanş', 480, 372, { size: 14, color: '#00f0ff' });
      }
    }
    return { update, draw };
  }

  Portal.register('kafa-basketbolu', {
    controls: [['A D', 'Hareket'], ['W', 'Zıpla'], ['Space', 'Şut'], ['S', 'Çal'], ['← → ↑', '2P'], ['Enter / ↓', '2P şut / çal']],
    touch: (mode) => mode === '2p' ? {
      leftTitle: '1P', rightTitle: '2P', tap: 'Tap',
      left: [[{ k: 'KeyW', l: 'ZIPLA', c: C1 }, { k: 'Space', l: 'ŞUT', c: '#ffe94a' }, { k: 'KeyS', l: 'ÇAL', c: '#39ff88' }], [{ k: 'KeyA', l: '◀' }, { k: 'KeyD', l: '▶' }]],
      right: [[{ k: 'ArrowDown', l: 'ÇAL', c: '#39ff88' }, { k: 'Enter', l: 'ŞUT', c: '#ffe94a' }, { k: 'ArrowUp', l: 'ZIPLA', c: C2 }], [{ k: 'ArrowLeft', l: '◀' }, { k: 'ArrowRight', l: '▶' }]],
    } : {
      tap: 'Tap',
      left: [[{ k: 'KeyA', l: '◀' }, { k: 'KeyD', l: '▶' }]],
      right: [[{ k: 'KeyS', l: 'ÇAL', c: '#39ff88' }], [{ k: 'Space', l: 'ŞUT', big: true, c: '#ffe94a' }, { k: 'KeyW', l: 'ZIPLA', big: true, c: C1 }]],
    },
    modes(s) {
      const st = s.st || [], open = s.lig || 0;
      return [
        { id: 'hizli', label: 'Hızlı Maç', sub: 'Bota karşı, 60 saniye' },
        { id: '2p', label: '2 Oyuncu', sub: 'Aynı klavyede kapışma' },
      ].concat(LEAGUE.map((o, i) => ({ id: 'L' + i, label: 'Lig ' + (i + 1) + ': ' + o.n, sub: i <= open ? stars(st[i] || 0) : 'Önceki rakibi yen', locked: i > open })));
    },
    stat(s) {
      if (!s.played) return '';
      const tot = (s.st || []).reduce((a, b) => a + (b || 0), 0);
      return (s.champ ? '🏆 ' : '') + 'Lig ★' + tot + '/' + LEAGUE.length * 3 + ' • Rekor ' + (s.best || 0) + ' sayı';
    },
    cover, create,
  });
})();
