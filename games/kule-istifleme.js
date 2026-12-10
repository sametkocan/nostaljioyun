/* ==========================================================
   KULE İSTİFLEME  (1P tek tuş zamanlama)
   - Space / tık / dokun: kayan bloğu durdur
   - Taşan kısım kesilir ve düşer, blok küçülür.
   - Tam hizalama = MÜKEMMEL. Arka arkaya 3+ mükemmel bloğu
     yeniden genişletir. 5'li seri: Yavaşlat, 8'li seri: Dev Blok.
   - Her 25 katta gökyüzü değişir (gündüz, gün batımı, gece, uzay).
   - Altın bloklar: mükemmel koyarsan +5 jeton.
   - Modlar: Sonsuz, 15 görev (rüzgar, hayalet blok, hız),
     Temalar (rekor yüksekliğe göre açılır).
   ========================================================== */
(function () {
  'use strict';
  const W = 960, H = 540, BH = 22, BASE = 170, CX = 480, ISO = 0.5, CS = 0.866;
  const THEMES = [
    { id: 'neon', name: 'Neon', req: 0, hue: (i) => (190 + i * 7) % 360, sat: 90, lit: 58 },
    { id: 'pastel', name: 'Pastel', req: 20, hue: (i) => (330 + i * 9) % 360, sat: 70, lit: 78 },
    { id: 'lav', name: 'Lav', req: 40, hue: (i) => 5 + (i * 3) % 45, sat: 100, lit: 52 },
    { id: 'buz', name: 'Buz', req: 60, hue: (i) => 180 + (i * 4) % 50, sat: 70, lit: 72 },
    { id: 'gokkusagi', name: 'Gökkuşağı', req: 80, hue: (i) => (i * 24) % 360, sat: 95, lit: 60 },
  ];
  const SKIES = [
    ['#5ab8ff', '#c8ecff'], ['#ff7a5a', '#ffd08a'], ['#0a0a3a', '#3a2a7a'], ['#000005', '#0a0420'],
  ];
  const MISSIONS = [
    { h: 15, name: 'İlk Kule' }, { h: 20, sp: 1.2, name: 'Hızlanıyoruz' }, { h: 25, name: 'Göğe Doğru' },
    { h: 15, start: 120, name: 'Dar Temel' }, { h: 30, name: 'Otuz Kat' }, { h: 20, wind: true, name: 'Rüzgarlı Gün' },
    { h: 20, perf: 5, name: '5 Mükemmel' }, { h: 35, sp: 1.3, name: 'Turbo' }, { h: 25, start: 100, name: 'İğne Ucu' },
    { h: 30, wind: true, name: 'Fırtına' }, { h: 40, name: 'Gökdelen' }, { h: 20, ghost: true, name: 'Hayalet Bloklar' },
    { h: 30, perf: 10, name: 'Usta Eller' }, { h: 45, sp: 1.4, name: 'Işık Hızı' }, { h: 50, wind: true, ghost: true, name: 'Efsane Kule' },
  ];

  function lerpCol(a, b, t) {
    const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    const r = ((pa >> 16) * (1 - t) + (pb >> 16) * t) | 0, g = (((pa >> 8) & 255) * (1 - t) + ((pb >> 8) & 255) * t) | 0, bl = ((pa & 255) * (1 - t) + (pb & 255) * t) | 0;
    return 'rgb(' + r + ',' + g + ',' + bl + ')';
  }
  // izometrik kutu
  function box(ctx, x, z, w, d, yb, h, hue, sat, lit, cy, alpha, gold) {
    const P = (px, pz, py) => [CX + (px - pz) * CS, cy + (px + pz) * ISO - py];
    const x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2, yt = yb + h;
    ctx.save();
    if (alpha != null) ctx.globalAlpha = alpha;
    const col = (l) => gold ? 'hsl(45,100%,' + l + '%)' : 'hsl(' + hue + ',' + sat + '%,' + l + '%)';
    const poly = (pts, c) => { ctx.fillStyle = c; ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.fill(); };
    poly([P(x1, z0, yt), P(x1, z1, yt), P(x1, z1, yb), P(x1, z0, yb)], col(lit - 14));
    poly([P(x0, z1, yt), P(x1, z1, yt), P(x1, z1, yb), P(x0, z1, yb)], col(lit - 24));
    poly([P(x0, z0, yt), P(x1, z0, yt), P(x1, z1, yt), P(x0, z1, yt)], col(lit + 6));
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1;
    const t = [P(x0, z0, yt), P(x1, z0, yt), P(x1, z1, yt), P(x0, z1, yt)];
    ctx.beginPath(); t.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.stroke();
    ctx.restore();
  }

  function cover(ctx, w, h, t) {
    ctx.save(); ctx.scale(w / 320, h / 200);
    const g = ctx.createLinearGradient(0, 0, 0, 200); g.addColorStop(0, '#ff7a5a'); g.addColorStop(1, '#ffd08a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 320, 200);
    ctx.save(); ctx.translate(160, 0); ctx.scale(0.45, 0.45); ctx.translate(-480, 0);
    const th = THEMES[0];
    for (let i = 0; i < 12; i++) box(ctx, Math.sin(i * 1.7) * 6, Math.cos(i * 2.3) * 6, BASE - i * 4, BASE - i * 4, i * BH, BH, th.hue(i), th.sat, th.lit, 430, 1);
    const mx = Math.sin(t * 2) * 160;
    box(ctx, mx, 0, BASE - 48, BASE - 48, 12 * BH, BH, th.hue(12), th.sat, th.lit, 430, 1);
    ctx.restore();
    RG.text(ctx, 'KULE İSTİFLEME', 136, 22, { size: 20, color: '#fff', glow: '#ff2bd6' });
    ctx.restore();
  }

  function create(host) {
    const mode = String(host.mode || 'sonsuz');
    const S = () => host.load();
    let scene = mode === 'gorev' ? 'list' : mode === 'tema' ? 'themes' : 'play';
    let listSel = Math.min(MISSIONS.length - 1, (S().mUnlocked || 1) - 1), themeSel = 0;
    let theme = THEMES.find((x) => x.id === S().theme) || THEMES[0];
    const parts = new RG.Particles();
    const pops = [];
    let time = 0, shake = 0;

    const cv = host.canvas;
    let tapQ = false, tapPt = null;
    const pd = (e) => { tapQ = true; const r = cv.getBoundingClientRect(); tapPt = [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
    cv.addEventListener('pointerdown', pd);

    let stack, cur, falling, axis, dir, speed, streak, perfects, camY, state, stateT, mission, mIdx, coins, slowN, score, ripples, bestStreak;
    function note(i) {
      const s = RG.sound;
      if (!s.ac || s.muted) return;
      const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
      const f = 261.6 * Math.pow(2, scale[Math.min(scale.length - 1, i)] / 12);
      s.tone({ type: 'triangle', f0: f, dur: 0.25, vol: 0.18 });
      s.tone({ type: 'sine', f0: f * 2, dur: 0.18, vol: 0.06, delay: 0.02 });
    }
    function reset(m) {
      mission = m || null;
      const b = m && m.start ? m.start : BASE;
      stack = [{ x: 0, z: 0, w: b, d: b, i: 0 }];
      falling = []; ripples = []; axis = 'x'; dir = -1; streak = 0; perfects = 0; camY = 0; coins = 0; slowN = 0; score = 0; bestStreak = 0;
      speed = 230 * (m && m.sp ? m.sp : 1);
      state = 'play'; stateT = 0;
      spawn();
    }
    function spawn() {
      const top = stack[stack.length - 1];
      axis = axis === 'x' ? 'z' : 'x';
      dir = -dir;
      const range = 260;
      cur = { x: top.x, z: top.z, w: top.w, d: top.d, i: stack.length, gold: stack.length % 10 === 9 };
      cur[axis] = (axis === 'x' ? top.x : top.z) + range * (dir > 0 ? -1 : 1);
      cur.v = dir;
    }
    function curSpeed() {
      let s = speed + Math.min(220, stack.length * 4.5);
      if (slowN > 0) s *= 0.55;
      if (mission && mission.wind) s *= 1 + Math.sin(time * 2.3) * 0.35;
      return s;
    }
    function place() {
      const top = stack[stack.length - 1];
      const key = axis, size = axis === 'x' ? 'w' : 'd';
      const delta = cur[key] - top[key];
      const tol = 7;
      const baseY = stack.length * BH;
      if (Math.abs(delta) <= tol) {
        cur[key] = top[key];
        streak++; perfects++; bestStreak = Math.max(bestStreak, streak);
        note(Math.min(10, streak - 1));
        ripples.push({ b: Object.assign({}, cur), t: 0, y: baseY });
        let txt = 'MÜKEMMEL!';
        if (streak >= 3) {
          const maxS = mission && mission.start ? mission.start : BASE;
          const g = Math.min(12, maxS - cur[size]);
          if (g > 0) { cur[size] += g; txt = 'BÜYÜDÜ! +' + Math.round(g); }
        }
        if (streak === 5) { slowN = 6; pops.push({ txt: 'YAVAŞLAT x6', col: '#00f0ff', t: 0, dy: 30 }); host.sfx('powerup'); }
        if (streak === 8) { const maxS = mission && mission.start ? mission.start : BASE; cur.w = Math.max(cur.w, maxS * 0.9); cur.d = Math.max(cur.d, maxS * 0.9); pops.push({ txt: 'DEV BLOK!', col: '#ff2bd6', t: 0, dy: 30 }); host.sfx('powerup'); }
        if (cur.gold) { coins += 5; pops.push({ txt: '+5 JETON', col: '#ffcf3a', t: 0, dy: 60 }); host.sfx('coin'); }
        pops.push({ txt: streak > 1 ? txt + ' x' + streak : txt, col: '#fff', t: 0 });
        score += 2 + streak;
      } else {
        streak = 0;
        const over = Math.abs(delta);
        const keep = cur[size] - over;
        if (keep <= 0) { miss(); return; }
        // düşen parça
        const fallen = Object.assign({}, cur);
        fallen[size] = over;
        fallen[key] = delta > 0 ? top[key] + top[size] / 2 + over / 2 - (top[size] - cur[size]) / 2 : top[key] - top[size] / 2 - over / 2 + (top[size] - cur[size]) / 2;
        const newC = top[key] + delta / 2;
        fallen[key] = delta > 0 ? newC + keep / 2 + over / 2 : newC - keep / 2 - over / 2;
        falling.push({ b: fallen, y: baseY, vy: 0, vx: (delta > 0 ? 1 : -1) * 60, ax: key, rot: 0 });
        cur[size] = keep; cur[key] = newC;
        host.sfx('kick');
        score += 1;
      }
      if (slowN > 0) slowN--;
      stack.push(cur);
      shake = 2;
      if (stack.length % 25 === 1 && stack.length > 1) { pops.push({ txt: (stack.length - 1) + '. KAT!', col: '#ffe94a', t: 0, dy: -40 }); host.sfx('win'); }
      if (mission && stack.length - 1 >= mission.h) {
        if (!mission.perf || perfects >= mission.perf) { finish(true); return; }
      }
      spawn();
    }
    function miss() {
      falling.push({ b: Object.assign({}, cur), y: stack.length * BH, vy: 0, vx: cur.v * 80, ax: axis, rot: 0 });
      cur = null;
      host.sfx('die'); shake = 10;
      finish(false);
    }
    function finish(win) {
      state = 'over'; stateT = 0;
      const h = stack.length - 1, s = S();
      res = { win, h, rec: false, stars: 0 };
      const upd = { coins: (s.coins || 0) + coins };
      if (mission) {
        if (win) {
          const st = 1 + (perfects >= mission.h / 4 ? 1 : 0) + (perfects >= mission.h / 2 ? 1 : 0);
          const stars = Object.assign({}, s.mStars || {});
          stars[mIdx] = Math.max(stars[mIdx] || 0, st);
          upd.mStars = stars; upd.mUnlocked = Math.max(s.mUnlocked || 1, mIdx + 2);
          res.stars = st; host.sfx('win');
          for (let i = 0; i < 4; i++) parts.burst(RG.rand(300, 660), RG.rand(100, 300), { n: 30, color: ['#ffe94a', '#ff2bd6', '#00f0ff'], speed: 300, life: 1.2, gravity: 200 });
        } else host.sfx('lose');
      } else {
        res.rec = h > (s.best || 0);
        upd.best = Math.max(s.best || 0, h);
        upd.bestScore = Math.max(s.bestScore || 0, score);
        upd.bestStreak = Math.max(s.bestStreak || 0, bestStreak);
        if (res.rec) host.sfx('win');
      }
      host.save(upd);
    }
    let res = null;
    function startMission(i) { mIdx = i; scene = 'play'; reset(MISSIONS[i]); }
    if (scene === 'play') reset(null);

    function update(dt) {
      time += dt;
      parts.update(dt);
      if (shake > 0) shake = Math.max(0, shake - 30 * dt);
      for (let i = pops.length - 1; i >= 0; i--) { pops[i].t += dt; if (pops[i].t > 1.2) pops.splice(i, 1); }
      const tap = tapQ; tapQ = false;
      const tp = tapPt; tapPt = null;
      const go = host.hit('Space') || host.hit('Enter') || tap;
      if (scene === 'list') return updateList(go, tap ? tp : null);
      if (scene === 'themes') return updateThemes(go);
      stateT += dt;
      for (let i = falling.length - 1; i >= 0; i--) {
        const f = falling[i]; f.vy += 900 * dt; f.y -= f.vy * dt; f.b[f.ax] += f.vx * dt;
        if (f.y < camY - 600) falling.splice(i, 1);
      }
      for (let i = ripples.length - 1; i >= 0; i--) { ripples[i].t += dt; if (ripples[i].t > 0.6) ripples.splice(i, 1); }
      const target = Math.max(0, stack.length * BH - 200);
      camY += (target - camY) * Math.min(1, dt * 4);
      if (state === 'over') {
        if (stateT > 1 && go) {
          if (mission) { if (res.win && mIdx + 1 < MISSIONS.length) startMission(mIdx + 1); else if (res.win) scene = 'list'; else startMission(mIdx); }
          else reset(null);
        }
        if (mission && stateT > 1 && host.hit('KeyM')) scene = 'list';
        return;
      }
      if (cur) {
        const key = axis, top = stack[stack.length - 1];
        cur[key] += cur.v * curSpeed() * dt;
        const c0 = key === 'x' ? top.x : top.z;
        if (cur[key] > c0 + 270) cur.v = -1;
        if (cur[key] < c0 - 270) cur.v = 1;
      }
      if (go && cur) place();
    }
    function updateList(go, tp) {
      const s = S(), un = s.mUnlocked || 1;
      const mv = (d) => { listSel = RG.clamp(listSel + d, 0, MISSIONS.length - 1); host.sfx('tick'); };
      if (host.hit('ArrowRight') || host.hit('KeyD')) mv(1);
      if (host.hit('ArrowLeft') || host.hit('KeyA')) mv(-1);
      if (host.hit('ArrowDown') || host.hit('KeyS')) mv(5);
      if (host.hit('ArrowUp') || host.hit('KeyW')) mv(-5);
      if (tp) {
        const c = Math.floor((tp[0] - 60) / 170), r = Math.floor((tp[1] - 110) / 120);
        if (c >= 0 && c < 5 && r >= 0 && r < 3) { const i = r * 5 + c; if (i !== listSel) { listSel = i; host.sfx('tick'); go = false; } }
        else go = false;
      }
      if (go) { if (listSel < un) { host.sfx('click'); startMission(listSel); } else { host.sfx('hit'); shake = 5; } }
    }
    function updateThemes(go) {
      const s = S();
      if (host.hit('ArrowRight') || host.hit('KeyD')) { themeSel = (themeSel + 1) % THEMES.length; host.sfx('tick'); }
      if (host.hit('ArrowLeft') || host.hit('KeyA')) { themeSel = (themeSel + THEMES.length - 1) % THEMES.length; host.sfx('tick'); }
      if (go) {
        const T = THEMES[themeSel];
        if ((s.best || 0) >= T.req) { theme = T; host.save({ theme: T.id }); host.sfx('powerup'); } else { host.sfx('hit'); shake = 5; }
      }
    }

    function sky(ctx) {
      const h = stack ? stack.length : 0, k = Math.min(SKIES.length - 1.001, h / 25);
      const i = Math.floor(k), f = k - i;
      const top = lerpCol(SKIES[i][0], SKIES[Math.min(3, i + 1)][0], f), bot = lerpCol(SKIES[i][1], SKIES[Math.min(3, i + 1)][1], f);
      const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, top); g.addColorStop(1, bot);
      ctx.fillStyle = g; ctx.fillRect(-10, -10, W + 20, H + 20);
      if (k > 1.6) for (let s = 0; s < 70; s++) { ctx.fillStyle = 'rgba(255,255,255,' + Math.min(1, k - 1.6) * ((s * 7) % 10) / 10 + ')'; ctx.fillRect((s * 137) % W, (s * 71 + camY * 0.05) % H, 2, 2); }
      if (k < 2) { ctx.globalAlpha = 1 - k / 2; ctx.fillStyle = 'rgba(255,255,255,.6)'; for (let c = 0; c < 5; c++) { const x = ((c * 230 + time * 12) % 1200) - 120, y = 80 + c * 60 + camY * 0.3 % 200; ctx.beginPath(); ctx.ellipse(x, y, 60, 18, 0, 0, 7); ctx.ellipse(x + 40, y - 8, 40, 16, 0, 0, 7); ctx.fill(); } ctx.globalAlpha = 1; }
    }
    function draw(ctx) {
      ctx.save();
      if (shake > 0) ctx.translate(RG.rand(-shake, shake) * 0.5, RG.rand(-shake, shake) * 0.5);
      sky(ctx);
      if (scene === 'list') drawList(ctx);
      else if (scene === 'themes') drawThemes(ctx);
      else drawPlay(ctx);
      parts.draw(ctx);
      ctx.restore();
    }
    function drawPlay(ctx) {
      const cy = 380 + camY;
      // zemin sütunu
      box(ctx, 0, 0, stack[0].w, stack[0].d, -400, 400, theme.hue(0), 25, 22, cy, 1);
      const from = Math.max(0, stack.length - 40);
      for (let i = from; i < stack.length; i++) { const b = stack[i]; box(ctx, b.x, b.z, b.w, b.d, i * BH - BH, BH, theme.hue(i), theme.sat, theme.lit, cy, 1, b.gold); }
      for (const r of ripples) {
        const b = r.b, k = r.t / 0.6, g = 1 + k * 0.5;
        ctx.save(); ctx.globalAlpha = 1 - k;
        const P = (px, pz) => [CX + (px - pz) * CS, cy + (px + pz) * ISO - r.y];
        const x0 = b.x - b.w * g / 2, x1 = b.x + b.w * g / 2, z0 = b.z - b.d * g / 2, z1 = b.z + b.d * g / 2;
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath();
        [P(x0, z0), P(x1, z0), P(x1, z1), P(x0, z1)].forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.stroke();
        ctx.restore();
      }
      if (cur) {
        const ghost = mission && mission.ghost;
        let a = 1;
        if (ghost) { const top = stack[stack.length - 1], d = Math.abs(cur[axis] - (axis === 'x' ? top.x : top.z)); a = RG.clamp(d / 140, 0.08, 1); }
        box(ctx, cur.x, cur.z, cur.w, cur.d, stack.length * BH - BH, BH, theme.hue(stack.length), theme.sat, theme.lit + 6, cy, a, cur.gold);
      }
      for (const f of falling) box(ctx, f.b.x, f.b.z, f.b.w, f.b.d, f.y - BH, BH, theme.hue(f.b.i || 0), theme.sat, theme.lit - 10, cy, 0.9, f.b.gold);
      // HUD
      const h = stack.length - 1;
      RG.text(ctx, String(h), 480, 64, { size: 54, color: '#fff', glow: '#fff' });
      RG.text(ctx, mission ? (mIdx + 1) + '. ' + mission.name + ' • hedef ' + mission.h + ' kat' + (mission.perf ? ' + ' + mission.perf + ' mükemmel' : '') : 'REKOR ' + Math.max(S().best || 0, h), 480, 104, { size: 14, color: '#fff' });
      RG.text(ctx, 'Mükemmel ' + perfects + (streak > 1 ? '  •  Seri x' + streak : '') + (slowN > 0 ? '  •  Yavaş ' + slowN : ''), 20, H - 20, { size: 13, color: '#fff', align: 'left' });
      RG.text(ctx, '● ' + ((S().coins || 0) + coins), W - 20, H - 20, { size: 14, color: '#ffcf3a', align: 'right' });
      if (mission && mission.wind) RG.text(ctx, '🌬 RÜZGAR', W - 20, 30, { size: 13, color: '#fff', align: 'right' });
      for (const p of pops) { ctx.globalAlpha = RG.clamp(1.2 - p.t, 0, 1); RG.text(ctx, p.txt, 480, 150 + (p.dy || 0) - p.t * 30, { size: 22, color: p.col, glow: p.col }); ctx.globalAlpha = 1; }
      if (h === 0 && state === 'play') RG.text(ctx, 'Space / tık / dokun: bloğu bırak', 480, 470, { size: 15, color: '#fff' });
      if (state === 'over') {
        ctx.fillStyle = 'rgba(0,0,0,' + Math.min(0.6, stateT) + ')'; ctx.fillRect(0, 160, W, 200);
        const win = res.win;
        RG.text(ctx, mission ? (win ? 'GÖREV TAMAM!' : 'KULE DURDU') : res.rec ? 'YENİ REKOR!' : 'KULE ' + res.h + ' KAT', 480, 200, { size: 38, color: win || res.rec ? '#ffe94a' : '#fff', glow: win || res.rec ? '#ffe94a' : '#ff2bd6' });
        if (mission && win) for (let i = 0; i < 3; i++) { const on = i < res.stars && stateT > 0.3 + i * 0.25; RG.text(ctx, '★', 400 + i * 80, 250, { size: 44, color: on ? '#ffe94a' : '#3a3560', glow: on ? '#ffe94a' : null }); }
        RG.text(ctx, res.h + ' kat  •  ' + perfects + ' mükemmel  •  en uzun seri ' + bestStreak + '  •  +' + coins + ' jeton', 480, 290, { size: 15, color: '#fff' });
        if (mission && win) RG.text(ctx, '★★: ' + Math.ceil(mission.h / 4) + ' mükemmel   ★★★: ' + Math.ceil(mission.h / 2) + ' mükemmel', 480, 314, { size: 12, color: '#cfc8ff' });
        if (stateT > 1) RG.text(ctx, mission ? (win ? 'Space: sonraki görev  •  M: görevler' : 'Space: tekrar  •  M: görevler') : 'Space / dokun: tekrar', 480, 340, { size: 14, color: '#00f0ff' });
      }
    }
    function drawList(ctx) {
      const s = S(), un = s.mUnlocked || 1, st = s.mStars || {};
      ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(0, 0, W, H);
      let total = 0; for (const k in st) total += st[k];
      RG.text(ctx, 'KULE GÖREVLERİ', 480, 40, { size: 28, color: '#fff', glow: '#ff2bd6' });
      RG.text(ctx, '★ ' + total + ' / 45', 480, 74, { size: 14, color: '#ffe94a' });
      MISSIONS.forEach((m, i) => {
        const x = 60 + (i % 5) * 170, y = 110 + Math.floor(i / 5) * 120, open = i < un, sel = i === listSel;
        ctx.fillStyle = open ? 'rgba(20,16,46,.9)' : 'rgba(10,8,24,.9)'; ctx.fillRect(x, y, 156, 106);
        ctx.strokeStyle = sel ? '#fff' : open ? '#ff2bd6' : '#2a2550'; ctx.lineWidth = sel ? 3 : 1.5; ctx.strokeRect(x, y, 156, 106);
        if (open) {
          RG.text(ctx, (i + 1) + '. ' + m.name, x + 78, y + 20, { size: 12, color: '#fff' });
          RG.text(ctx, m.h + ' kat' + (m.perf ? ' + ' + m.perf + ' mük.' : ''), x + 78, y + 44, { size: 11, color: '#cfc8ff', shadow: false });
          const tags = [m.sp ? 'hızlı' : '', m.start ? 'dar' : '', m.wind ? 'rüzgar' : '', m.ghost ? 'hayalet' : ''].filter(Boolean).join(' • ');
          RG.text(ctx, tags || 'normal', x + 78, y + 64, { size: 10, color: '#8f87bd', shadow: false });
          const n = st[i] || 0;
          RG.text(ctx, '★'.repeat(n) + '☆'.repeat(3 - n), x + 78, y + 88, { size: 15, color: n ? '#ffe94a' : '#3a3560', shadow: false });
        } else RG.text(ctx, '🔒 ' + (i + 1), x + 78, y + 52, { size: 18, color: '#4a4570' });
      });
      RG.text(ctx, 'Oklar / dokun: seç   •   Space / tekrar dokun: başla', 480, H - 20, { size: 12, color: '#fff' });
    }
    function drawThemes(ctx) {
      const s = S();
      ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(0, 0, W, H);
      RG.text(ctx, 'BLOK TEMALARI', 480, 40, { size: 28, color: '#fff', glow: '#ff2bd6' });
      RG.text(ctx, 'Rekor: ' + (s.best || 0) + ' kat  (temalar rekor yüksekliğe göre açılır)', 480, 72, { size: 13, color: '#fff' });
      THEMES.forEach((T, i) => {
        const x = 60 + i * 172, open = (s.best || 0) >= T.req, sel = i === themeSel, on = T.id === theme.id;
        ctx.fillStyle = 'rgba(10,8,30,.85)'; ctx.fillRect(x, 100, 156, 360);
        ctx.strokeStyle = sel ? '#fff' : on ? '#39ff88' : '#2a2550'; ctx.lineWidth = sel ? 3 : 2; ctx.strokeRect(x, 100, 156, 360);
        ctx.save(); ctx.translate(x + 78, 0); ctx.scale(0.42, 0.42); ctx.translate(-480, 0);
        for (let k = 0; k < 10; k++) box(ctx, 0, 0, 160, 160, k * BH, BH, T.hue(k), T.sat, T.lit, 820, open ? 1 : 0.25);
        ctx.restore();
        RG.text(ctx, T.name, x + 78, 400, { size: 16, color: '#fff' });
        RG.text(ctx, on ? '✔ SEÇİLİ' : open ? 'Space: kullan' : '🔒 ' + T.req + ' kat', x + 78, 428, { size: 12, color: on ? '#39ff88' : open ? '#cfc8ff' : '#ff8a1f' });
      });
      RG.text(ctx, '← →: seç   •   Space: kullan', 480, H - 20, { size: 12, color: '#fff' });
    }

    return { update, draw, destroy() { cv.removeEventListener('pointerdown', pd); } };
  }

  Portal.register('kule-istifleme', {
    controls: [['Space / Tık', 'Bloğu bırak']],
    touch: (mode) => (mode === 'sonsuz' ? { tap: false, left: [], right: [] } : {
      tap: false,
      left: [[{ dpad: ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'] }]],
      right: [[{ k: 'Space', l: 'TAMAM', big: true, c: '#ff2bd6' }]],
    }),
    modes(save) {
      let st = 0; for (const k in save.mStars || {}) st += save.mStars[k];
      return [
        { id: 'sonsuz', label: 'Sonsuz', sub: 'Rekor ' + (save.best || 0) + ' kat' },
        { id: 'gorev', label: 'Görevler', sub: '15 görev • ★ ' + st + '/45' },
        { id: 'tema', label: 'Temalar', sub: 'Rekora göre açılır' },
      ];
    },
    stat(save) { return save.best ? 'Rekor ' + save.best + ' kat' : ''; },
    cover, create,
  });
})();
