/* ==========================================================
   YERÇEKİMİ KOŞUCUSU — v2
   Havada asılı platformlar arasında tek tuşla yerçekimini çevir.
   1P: Space • 2P: W / ↑ • 4P: Q / P / C / M • Botlarla yarış
   Kamera öndeki koşucuyu takip eder; geride kalan elenir.
   ========================================================== */
(function () {
  'use strict';
  const PW = 22, PH = 30, TH = 16, G = 2600, ANCHOR = 380;
  const LANES = [70, 140, 210, 280, 350, 420, 490];
  const COLORS = ['#ff2bd6', '#00f0ff', '#39ff88', '#ffe94a'];
  const MODES = {
    '1p': { humans: [['Space', 'Space']], bots: 0, rounds: false },
    '1p3b': { humans: [['Space', 'Space']], bots: 3, rounds: true },
    '2p': { humans: [['KeyW', 'W'], ['ArrowUp', '↑']], bots: 0, rounds: true },
    '2p2b': { humans: [['KeyW', 'W'], ['ArrowUp', '↑']], bots: 2, rounds: true },
    '4p': { humans: [['KeyQ', 'Q'], ['KeyP', 'P'], ['KeyC', 'C'], ['KeyM', 'M']], bots: 0, rounds: true },
  };
  const WIN_SCORE = 5;

  function drawRunner(ctx, x, y, color, up, t, num, label, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    ctx.translate(x + PW / 2, y + PH / 2);
    if (up) ctx.scale(1, -1);
    const s = Math.sin(t * 22);
    // bacaklar
    ctx.fillStyle = '#1a1530';
    ctx.save(); ctx.translate(-3, 3); ctx.rotate(s * 0.7); ctx.fillRect(-2.5, 0, 5, 12); ctx.fillStyle = color; ctx.fillRect(-3, 10, 8, 4); ctx.restore();
    ctx.fillStyle = '#2a2448';
    ctx.save(); ctx.translate(3, 3); ctx.rotate(-s * 0.7); ctx.fillRect(-2.5, 0, 5, 12); ctx.fillStyle = color; ctx.fillRect(-3, 10, 8, 4); ctx.restore();
    // gövde
    ctx.shadowColor = color; ctx.shadowBlur = 10;
    ctx.fillStyle = '#e9e6ff';
    ctx.fillRect(-7, -9, 14, 13);
    ctx.fillStyle = color; ctx.fillRect(-7, -1, 14, 3);
    // kol
    ctx.save(); ctx.translate(0, -6); ctx.rotate(-s * 0.9); ctx.fillStyle = '#c9c4ee'; ctx.fillRect(-2, 0, 4, 10); ctx.restore();
    // kafa
    ctx.fillStyle = '#f4f2ff'; ctx.fillRect(-6, -17, 13, 9);
    ctx.shadowBlur = 0;
    ctx.fillStyle = color; ctx.fillRect(1, -15, 7, 4); // vizör
    if (num) {
      ctx.save(); if (up) ctx.scale(1, -1);
      ctx.fillStyle = '#05030f'; ctx.font = 'bold 8px ' + RG.FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(num), 0, up ? 3 : -4); ctx.restore();
    }
    ctx.restore();
    if (label) RG.text(ctx, label, x + PW / 2, up ? y + PH + 12 : y - 10, { size: 11, color, shadow: false });
  }

  function drawSky(ctx, camX, t) {
    const g = ctx.createLinearGradient(0, 0, 0, 540);
    g.addColorStop(0, '#120634'); g.addColorStop(0.55, '#3a0f5a'); g.addColorStop(0.8, '#ff4d8d'); g.addColorStop(1, '#ffb36b');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 960, 540);
    // güneş
    ctx.fillStyle = 'rgba(255,214,120,.85)'; ctx.beginPath(); ctx.arc(720, 400, 90, 0, 7); ctx.fill();
    ctx.fillStyle = '#3a0f5a';
    for (let i = 0; i < 6; i++) ctx.fillRect(620, 360 + i * 14, 200, 3 + i);
    // bulutlar
    ctx.fillStyle = 'rgba(255,255,255,.10)';
    for (let i = 0; i < 6; i++) {
      const x = ((i * 260 - camX * 0.08) % 1560 + 1560) % 1560 - 300, y = 70 + (i * 53) % 160;
      ctx.beginPath(); ctx.ellipse(x, y, 90, 18, 0, 0, 7); ctx.ellipse(x + 50, y - 10, 60, 16, 0, 0, 7); ctx.fill();
    }
    // uzak şehir
    for (const [k, col, base] of [[0.15, '#2a0b4a', 380], [0.3, '#1a0733', 430]]) {
      ctx.fillStyle = col;
      for (let i = 0; i < 26; i++) {
        const w = 40 + (i * 29) % 50, h = 60 + (i * 71) % 140;
        const x = ((i * 70 - camX * k) % 1820 + 1820) % 1820 - 100;
        ctx.fillRect(x, base - h + 160, w, h + 200);
      }
    }
  }
  function drawPlatform(ctx, x, y, w, t) {
    ctx.fillStyle = '#1b1635'; ctx.fillRect(x, y, w, TH);
    ctx.fillStyle = '#3d3470'; ctx.fillRect(x, y + 3, w, 3); ctx.fillRect(x, y + TH - 6, w, 3);
    ctx.fillStyle = '#8f87bd';
    for (let i = x + 6; i < x + w - 6; i += 14) ctx.fillRect(i, y + 6, 6, 4);
    ctx.fillStyle = '#00f0ff'; ctx.shadowColor = '#00f0ff'; ctx.shadowBlur = 8;
    ctx.fillRect(x, y, w, 2); ctx.fillRect(x, y + TH - 2, w, 2);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ff2bd6'; ctx.fillRect(x, y, 3, TH); ctx.fillRect(x + w - 3, y, 3, TH);
  }

  function cover(ctx, w, h, t) {
    ctx.save(); ctx.scale(w / 320, h / 200);
    ctx.save(); ctx.scale(1 / 3, 200 / 540); drawSky(ctx, t * 200, t);
    drawPlatform(ctx, 0, 430, 420, t); drawPlatform(ctx, 300, 140, 380, t); drawPlatform(ctx, 620, 350, 340, t); drawPlatform(ctx, 80, 70, 200, t);
    ctx.restore();
    ctx.save(); ctx.scale(1.4, 1.4);
    drawRunner(ctx, 40, 132 / 1.4 * 1.1 - 1, '#00f0ff', false, t, 2);
    drawRunner(ctx, 130, 52 / 1.4 + 1, '#ff2bd6', true, t, 1);
    drawRunner(ctx, 180, 92, '#39ff88', false, t, 3);
    ctx.restore();
    RG.text(ctx, 'YERÇEKİMİ', 160, 104, { size: 26, color: '#fff', glow: '#ff2bd6' });
    RG.text(ctx, 'KOŞUCUSU', 160, 130, { size: 18, color: '#00f0ff', glow: '#00f0ff' });
    ctx.restore();
  }

  function create(host) {
    const modeId = host.mode || '1p';
    const M = MODES[modeId];
    const sv = host.load();
    const parts = new RG.Particles();
    const total = M.humans.length + M.bots;
    const solo = !M.rounds;
    const points = new Array(total).fill(0);
    let plats, corridors, gen, camX, speed, elapsed, runners, state, stateT, roundNo = 0, roundWinner = null, champion = null, newRecord = false, toasts = [];

    /* ---------- Seviye üretimi ---------- */
    function travelTime(d) { d = Math.max(4, d); const v0 = 150; return (-v0 + Math.sqrt(v0 * v0 + 2 * G * d)) / G; }
    function addPlat(x, y, w) { plats.push({ x, y, w, h: TH }); }
    function corridorHit(r) {
      for (const c of corridors) if (r.x < c.x2 && r.x + r.w > c.x1 && r.y < c.y2 && r.y + r.h > c.y1) return true;
      for (const p of plats) if (r.x < p.x + p.w + 40 && r.x + r.w + 40 > p.x && Math.abs(r.y - p.y) < 60) return true;
      return false;
    }
    function genNext() {
      const P = gen.last, g = gen.g;
      const d01 = RG.clamp(gen.count / 60, 0, 1);
      const vlo = speed * 0.95, vhi = Math.min(700, speed + 90 + gen.count * 2);
      const fallLanes = LANES.filter((y) => (g > 0 ? y > P.y + 60 : y < P.y - 60));
      const flipLanes = LANES.filter((y) => (g > 0 ? y < P.y - 60 : y > P.y + 60));
      let flip = Math.random() < 0.62;
      if (flip && !flipLanes.length) flip = false;
      if (!flip && !fallLanes.length) flip = true;
      const by = RG.pick(flip ? flipLanes : fallLanes);
      let d;
      if (!flip) d = g > 0 ? by - P.y : P.y - by;
      else d = g > 0 ? (P.y - PH) - (by + TH) : by - (P.y + TH + PH);
      const tt = travelTime(d);
      const hlo = vlo * tt, hhi = vhi * tt;
      const end = P.x + P.w;
      let bx, bw;
      if (!flip) {
        bx = end - RG.rand(0, 120) + hlo * RG.rand(0, 0.7);
        const bend = end + hhi + RG.rand(160, 420 - d01 * 180);
        bw = bend - bx;
      } else {
        bx = end + hlo - RG.rand(60, 280 - d01 * 120);
        bx = Math.max(bx, P.x + hhi * 0.6);
        const bend = Math.max(bx + 220, end + hhi + RG.rand(140, 420 - d01 * 200));
        bw = bend - bx;
      }
      const B = { x: bx, y: by, w: bw, h: TH };
      const yTop = Math.min(P.y, by) - PH - 8, yBot = Math.max(P.y, by) + TH + PH + 8;
      corridors.push({ x1: Math.min(P.x, bx) - 20, x2: bx + bw + 20, y1: yTop, y2: yBot });
      if (corridors.length > 6) corridors.shift();
      plats.push(B);
      // süs / tuzak platformları (yolu kapatmayacak şekilde)
      const nDecoy = RG.randInt(0, 2);
      for (let k = 0; k < nDecoy; k++) {
        const dr = { x: RG.rand(end - 200, bx + bw - 100), y: RG.pick(LANES), w: RG.rand(70, 220), h: TH };
        if (!corridorHit(dr)) plats.push(dr);
      }
      gen.last = B; gen.g = flip ? -g : g; gen.count++;
    }
    function buildWorld() {
      plats = []; corridors = [];
      const start = { x: -300, y: 420, w: 1250, h: TH };
      plats.push(start);
      addPlat(150, 140, 520);
      gen = { last: start, g: 1, count: 0 };
      corridors.push({ x1: -300, x2: 950, y1: 140, y2: 420 + TH });
      while (gen.last.x + gen.last.w < 2600) genNext();
    }

    function newRound() {
      roundNo++;
      speed = 300; elapsed = 0; camX = 0;
      buildWorld();
      parts.list.length = 0; toasts = [];
      runners = [];
      let idx = 0;
      M.humans.forEach(([key, label]) => { runners.push(mkRunner(idx, key, M.humans.length > 1 || M.bots ? label : null, false)); idx++; });
      for (let b = 0; b < M.bots; b++) { runners.push(mkRunner(idx, null, 'BOT', true)); idx++; }
      state = 'count'; stateT = 0; roundWinner = null;
    }
    function mkRunner(i, key, label, bot) {
      return { i, key, label, bot, color: COLORS[i % 4], num: i + 1, x: 300 - i * 30, y: 420 - PH, vy: 0, g: 1, ground: true, coyote: 0, alive: true, dist: 0, ai: { t: RG.rand(0, 0.1), delay: 0, err: 0.02 } };
    }
    newRound();

    /* ---------- Fizik ---------- */
    function stepRunner(r, dt, list, wantFlip, sim) {
      r.coyote = r.ground ? 0.08 : r.coyote - dt;
      if (wantFlip && r.coyote > 0) {
        r.g = -r.g; r.vy = r.g * 150; r.ground = false; r.coyote = 0;
        if (!sim) { host.sfx('flip'); parts.burst(r.x - camX + PW / 2, r.g > 0 ? r.y : r.y + PH, { n: 8, color: r.color, speed: 120, life: 0.3 }); }
      }
      const sx = r.x - camX;
      const vx = speed * (sx < ANCHOR - 60 ? 1.08 : 1);
      r.x += vx * dt;
      for (const p of list) if (r.x < p.x + p.w && r.x + PW > p.x && r.y < p.y + p.h && r.y + PH > p.y) r.x = Math.min(r.x, p.x - PW);
      r.vy = RG.clamp(r.vy + G * r.g * dt, -1100, 1100);
      r.y += r.vy * dt;
      r.ground = false;
      for (const p of list) {
        if (r.x < p.x + p.w && r.x + PW > p.x && r.y < p.y + p.h && r.y + PH > p.y) {
          if (r.vy > 0) { r.y = p.y - PH; if (r.g > 0) r.ground = true; }
          else { r.y = p.y + p.h; if (r.g < 0) r.ground = true; }
          r.vy = 0;
        }
      }
    }
    function nearPlats(x) { return plats.filter((p) => p.x + p.w > x - 60 && p.x < x + 900); }

    /* ---------- Bot ---------- */
    function simulate(r, flipAt, list) {
      const s = { x: r.x, y: r.y, vy: r.vy, g: r.g, ground: r.ground, coyote: r.coyote };
      const dt = 1 / 30;
      let cam = camX, lastX = s.x;
      for (let k = 0; k < 45; k++) {
        stepRunner(s, dt, list, k === flipAt, true);
        cam += speed * dt;
        if (s.y < -60 || s.y > 600) return k * dt;
        if (s.x - cam < 40) return k * dt; // takıldı
        lastX = s.x;
      }
      return 45 * dt + lastX * 0.00001;
    }
    function botDecide(r, dt) {
      const ai = r.ai;
      if (ai.delay > 0) { ai.delay -= dt; if (ai.delay <= 0 && ai.pending) { ai.pending = false; return true; } return false; }
      ai.t -= dt;
      if (ai.t > 0 || !r.ground) return false;
      ai.t = 0.07;
      const list = nearPlats(r.x);
      const H = 45 / 30 - 0.01;
      const none = simulate(r, -1, list);
      const keep = Math.max(none, simulate(r, 6, list), simulate(r, 12, list));
      const flipNow = simulate(r, 0, list);
      if ((none < H && flipNow >= H) || flipNow > keep + 0.04) {
        ai.pending = true; ai.delay = RG.rand(0.005, 0.04) + (Math.random() < ai.err ? 0.2 : 0);
      }
      return false;
    }

    function kill(r, why) {
      if (!r.alive) return;
      r.alive = false;
      const sx = RG.clamp(r.x - camX + PW / 2, 10, 950), sy = RG.clamp(r.y + PH / 2, 20, 520);
      parts.burst(sx, sy, { n: 40, color: [r.color, '#fff'], speed: 320, life: 0.8, size: 5 });
      host.sfx('explosion');
      if (!solo) toasts.push({ txt: (r.bot ? 'BOT ' + r.num : '[' + r.label + ']') + ' ELENDİ', color: r.color, life: 1.6 });
      void why;
    }

    function update(dt) {
      parts.update(dt);
      for (const t of toasts) t.life -= dt;
      toasts = toasts.filter((t) => t.life > 0);
      stateT += dt;
      if (state === 'count') {
        const prev = Math.ceil(3 - (stateT - dt));
        if (Math.ceil(3 - stateT) !== prev) host.sfx(stateT >= 3 ? 'powerup' : 'tick');
        if (stateT >= 3) { state = 'run'; stateT = 0; }
        return;
      }
      if (state === 'roundEnd') {
        if (stateT > 2.6 && !champion) newRound();
        if (champion && stateT > 1.5 && (host.hit('Space') || host.hit('Enter'))) host.setMode(modeId);
        return;
      }
      if (state === 'over') {
        if (stateT > 1.2 && (host.hit('Space') || host.hit('Enter'))) host.setMode(modeId);
        return;
      }
      elapsed += dt;
      speed = Math.min(640, 300 + elapsed * 6.5);
      while (gen.last.x + gen.last.w < camX + 1700) genNext();
      plats = plats.filter((p) => p.x + p.w > camX - 120);

      for (const r of runners) {
        if (!r.alive) continue;
        const flip = r.bot ? botDecide(r, dt) : host.hit(r.key);
        stepRunner(r, dt, nearPlats(r.x), flip, false);
        r.dist = Math.max(0, Math.floor((r.x - 300) / 40));
      }
      // kamera öndekini izler
      const alive = runners.filter((r) => r.alive);
      const leader = alive.reduce((a, b) => (b.x > a.x ? b : a), alive[0] || runners[0]);
      camX = Math.max(camX + speed * 0.9 * dt, leader.x - ANCHOR);
      for (const r of alive) if (r.y < -70 || r.y > 610 || r.x - camX < -PW) kill(r);

      const left = runners.filter((r) => r.alive);
      if (solo && left.length === 0) {
        state = 'over'; stateT = 0;
        const d = runners[0].dist;
        if (d > (sv.best || 0)) { newRecord = true; host.save({ best: d }); }
        host.sfx(newRecord ? 'win' : 'lose');
      } else if (!solo && left.length <= 1) {
        state = 'roundEnd'; stateT = 0;
        roundWinner = left[0] || null;
        if (roundWinner) {
          points[roundWinner.i]++;
          if (points[roundWinner.i] >= WIN_SCORE) {
            champion = roundWinner;
            if (!champion.bot && M.bots) { const s = host.load(); host.save({ botWins: (s.botWins || 0) + 1 }); }
          }
        }
        host.sfx(roundWinner && !roundWinner.bot ? 'win' : 'lose');
      }
    }

    function draw(ctx) {
      const t = performance.now() / 1000;
      drawSky(ctx, camX, t);
      ctx.save(); ctx.translate(-Math.round(camX), 0);
      for (const p of plats) if (p.x - camX < 980 && p.x + p.w - camX > -20) drawPlatform(ctx, p.x, p.y, p.w, t);
      for (const r of runners) if (r.alive) drawRunner(ctx, r.x, r.y, r.color, r.g < 0, t * (state === 'run' ? 1 : 0.2), total > 1 ? r.num : null, total > 1 && !r.bot ? r.label : null);
      ctx.restore();
      parts.draw(ctx);
      // ekran dışı göstergeleri
      for (const r of runners) {
        if (!r.alive) continue;
        if (r.y < 0) { ctx.fillStyle = r.color; ctx.beginPath(); ctx.moveTo(r.x - camX + 11, 4); ctx.lineTo(r.x - camX + 3, 16); ctx.lineTo(r.x - camX + 19, 16); ctx.fill(); }
        if (r.y > 540) { ctx.fillStyle = r.color; ctx.beginPath(); ctx.moveTo(r.x - camX + 11, 536); ctx.lineTo(r.x - camX + 3, 524); ctx.lineTo(r.x - camX + 19, 524); ctx.fill(); }
      }
      // tehlike kenarı
      const gl = ctx.createLinearGradient(0, 0, 40, 0); gl.addColorStop(0, 'rgba(255,43,77,.45)'); gl.addColorStop(1, 'rgba(255,43,77,0)');
      ctx.fillStyle = gl; ctx.fillRect(0, 0, 40, 540);

      // HUD
      ctx.fillStyle = 'rgba(5,3,15,.6)'; ctx.fillRect(0, 0, 960, 34);
      if (solo) {
        RG.text(ctx, runners[0].dist + ' m', 480, 18, { size: 22, color: '#fff', glow: '#ff2bd6' });
        RG.text(ctx, 'REKOR ' + Math.max(sv.best || 0, runners[0].dist) + ' m', 940, 18, { size: 13, color: '#ffe94a', align: 'right' });
      } else {
        runners.forEach((r, i) => {
          const name = r.bot ? 'BOT ' + r.num : '[' + r.label + ']';
          RG.text(ctx, name + ' ' + '★'.repeat(points[i]) + '☆'.repeat(WIN_SCORE - points[i]), 14 + i * 236, 18, { size: 13, align: 'left', color: r.alive ? r.color : '#555', shadow: false });
        });
      }
      RG.text(ctx, 'HIZ ' + Math.round(speed / 10), 940, 528, { size: 11, color: 'rgba(255,255,255,.6)', align: 'right', shadow: false });
      toasts.forEach((tt, i) => RG.text(ctx, tt.txt, 480, 70 + i * 22, { size: 14, color: tt.color }));

      if (state === 'count') {
        const n = Math.ceil(3 - stateT);
        RG.text(ctx, n > 0 ? String(n) : 'KOŞ!', 480, 250, { size: 90, color: '#fff', glow: '#ff2bd6' });
        const keys = M.humans.map((h) => h[1]).join(' / ');
        RG.text(ctx, (solo ? 'SPACE' : keys) + ' ile yerçekimini çevir • sadece zemindeyken', 480, 330, { size: 15, color: '#00f0ff' });
        if (!solo) RG.text(ctx, 'TUR ' + roundNo + ' • ' + WIN_SCORE + ' tur alan kazanır', 480, 360, { size: 13, color: '#ffe94a' });
      }
      if (state === 'roundEnd') {
        ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(0, 180, 960, 190);
        if (champion) {
          const nm = champion.bot ? 'BOT ' + champion.num : '[' + champion.label + ']';
          RG.text(ctx, nm + ' ŞAMPİYON!', 480, 235, { size: 46, color: champion.color, glow: champion.color });
          RG.text(ctx, points.map((p, i) => (runners[i].bot ? 'BOT ' + runners[i].num : runners[i].label) + ': ' + p).join('    '), 480, 290, { size: 16, color: '#fff' });
          if (stateT > 1.5) RG.text(ctx, 'Space / Enter: Yeni maç', 480, 335, { size: 14, color: '#00f0ff' });
        } else {
          const w = roundWinner;
          RG.text(ctx, w ? (w.bot ? 'BOT ' + w.num : '[' + w.label + ']') + ' TURU ALDI!' : 'BERABERE!', 480, 250, { size: 40, color: w ? w.color : '#fff', glow: w ? w.color : '#fff' });
          RG.text(ctx, 'Sonraki tur hazırlanıyor...', 480, 300, { size: 14, color: '#ccc' });
        }
      }
      if (state === 'over') {
        ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(0, 180, 960, 190);
        RG.text(ctx, newRecord ? 'YENİ REKOR!' : 'DÜŞTÜN!', 480, 235, { size: 46, color: newRecord ? '#ffe94a' : '#ff2b4d', glow: newRecord ? '#ffe94a' : '#ff2b4d' });
        RG.text(ctx, 'Mesafe: ' + runners[0].dist + ' m    Rekor: ' + Math.max(sv.best || 0, runners[0].dist) + ' m', 480, 290, { size: 18, color: '#fff' });
        if (stateT > 1.2) RG.text(ctx, 'Space / Enter: Tekrar koş', 480, 335, { size: 14, color: '#00f0ff' });
      }
    }
    return { update, draw };
  }

  Portal.register('yercekimi-kosucusu', {
    controls: [['Space', '1P'], ['W / ↑', '2P'], ['Q P C M', '4P']],
    modes: [
      { id: '1p', label: 'Tek Kişi', sub: 'Space • En uzağa koş' },
      { id: '1p3b', label: '1P + 3 Bot', sub: 'Botlara karşı yarış • 5 tur' },
      { id: '2p', label: '2 Oyuncu', sub: 'W ve ↑ • Son kalan turu alır' },
      { id: '2p2b', label: '2P + 2 Bot', sub: 'W ve ↑ + iki bot' },
      { id: '4p', label: '4 Oyuncu', sub: 'Q / P / C / M • Parti modu' },
    ],
    stat(s) { return s.best ? 'Rekor: ' + s.best + ' m' + (s.botWins ? ' • Bot maçı ' + s.botWins : '') : ''; },
    cover, create,
  });
})();
