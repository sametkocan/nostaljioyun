/* ==========================================================
   VAHŞİ BATI DÜELLOSU  (hızlı çekiş refleks düellosu)
   İki kovboy kasabanın ana caddesinde karşı karşıya. "HAZIR..." yazısından
   sonra rastgele bir anda "ATEŞ!" belirir: ilk basan rakibini vurur.
   Erken basan diskalifiye olur ve turu kaybeder. 5 tur, 3 alan kazanır.
   Üst aşamalarda sahte işaretler (BEKLE!, ATEŞ ETME!...) çıkar.
   Tuşlar: 1P Space (W) • 2P Enter (↑). Tek kişide Space veya Enter.
   Modlar: Hızlı Düello, 2 Oyuncu, Ödül Avı (10 kanun kaçağı), Refleks Testi.
   ========================================================== */
(function () {
  'use strict';
  const W = 960, H = 540, GY = 430, WIN = 3;
  const C1 = '#4fc3ff', C2 = '#ff5a4a';
  // Ödül avı: r = ort. tepki (ms), v = sapma, fake = sahte işaret düzeyi, early = erken basma olasılığı
  const OUTLAWS = [
    { n: 'Sarhoş Pete', r: 470, v: 90, fake: 0, early: 0.12, bounty: 50, col: '#b07a4a' },
    { n: 'Toz Jack', r: 420, v: 70, fake: 0, early: 0.05, bounty: 80, col: '#8a6a3a' },
    { n: 'Çakal Billy', r: 380, v: 60, fake: 1, early: 0.04, bounty: 120, col: '#6a7a4a' },
    { n: 'Kızıl Rosa', r: 345, v: 50, fake: 1, early: 0.02, bounty: 180, col: '#b0304a' },
    { n: 'Tek Göz Hank', r: 320, v: 45, fake: 1, early: 0.02, bounty: 250, col: '#555' },
    { n: 'Doc Hollow', r: 295, v: 40, fake: 2, early: 0.01, bounty: 350, col: '#3a3a6a' },
    { n: 'Kartal Gözlü Sam', r: 270, v: 35, fake: 2, early: 0, bounty: 500, col: '#7a5a2a' },
    { n: 'Dul Morgan', r: 248, v: 30, fake: 2, early: 0, bounty: 700, col: '#222' },
    { n: 'Şimşek Kid', r: 225, v: 25, fake: 3, early: 0, bounty: 1000, col: '#d0a020' },
    { n: 'Kara Gölge', r: 205, v: 20, fake: 3, early: 0, bounty: 2000, col: '#111' },
  ];
  const FAKES = ['BEKLE!', 'ATEŞ ETME!', 'AT... EŞ?', 'HAZIR OL', 'SAKİN!', 'ATLAS!', 'ATEŞ?'];
  const TEST_N = 10;
  const RANKS = [[200, 'Şimşek'], [240, 'Silahşor'], [280, 'Şerif'], [330, 'Kovboy'], [400, 'Çiftçi'], [9999, 'Kaplumbağa']];
  const rankOf = (ms) => RANKS.find((r) => ms < r[0])[1];
  const stars = (n) => '★★★'.slice(0, n) + '☆☆☆'.slice(0, 3 - n);

  function beep(o) { const S = RG.sound; if (S && S.ac && !S.muted) S.tone(o); }
  function gunshot() {
    const S = RG.sound; if (!S || !S.ac || S.muted) return;
    S.noise({ dur: 0.35, f0: 2600, f1: 200, vol: 0.55 });
    S.tone({ type: 'sine', f0: 160, f1: 40, dur: 0.25, vol: 0.4 });
  }
  function bell(f) { beep({ type: 'sine', f0: f || 1480, dur: 0.6, vol: 0.18 }); beep({ type: 'sine', f0: (f || 1480) * 2.01, dur: 0.3, vol: 0.06 }); }

  /* ---------------- çizim ---------------- */
  function drawTown(ctx, t, flash) {
    const g = ctx.createLinearGradient(0, 0, 0, GY);
    g.addColorStop(0, '#2a1440'); g.addColorStop(0.45, '#c2453a'); g.addColorStop(0.8, '#ffb347'); g.addColorStop(1, '#ffd27a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, GY);
    // güneş
    ctx.fillStyle = 'rgba(255,230,150,.9)'; ctx.beginPath(); ctx.arc(480, 300, 70, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,200,120,.25)'; ctx.beginPath(); ctx.arc(480, 300, 110, 0, 7); ctx.fill();
    // mesalar
    ctx.fillStyle = '#7a3a3a';
    ctx.beginPath(); ctx.moveTo(0, 330); ctx.lineTo(60, 330); ctx.lineTo(80, 290); ctx.lineTo(190, 290); ctx.lineTo(215, 330);
    ctx.lineTo(620, 330); ctx.lineTo(650, 270); ctx.lineTo(720, 270); ctx.lineTo(740, 310); ctx.lineTo(830, 310); ctx.lineTo(850, 330); ctx.lineTo(W, 330); ctx.lineTo(W, GY); ctx.lineTo(0, GY); ctx.fill();
    // binalar
    const bld = (x, w, h, col, sign) => {
      ctx.fillStyle = col; ctx.fillRect(x, GY - h, w, h);
      ctx.fillRect(x - 6, GY - h - 18, w + 12, 22); // cephe
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(x, GY - 70, w, 6);
      ctx.fillStyle = '#2a1608';
      for (let i = 0; i < 2; i++) ctx.fillRect(x + 14 + i * (w - 52), GY - h + 26, 24, 30);
      ctx.fillRect(x + w / 2 - 16, GY - 60, 32, 60);
      ctx.fillStyle = '#e8c080'; ctx.fillRect(x + w / 2 - 44, GY - h - 14, 88, 16);
      RG.text(ctx, sign, x + w / 2, GY - h - 6, { size: 11, color: '#3a1a08', shadow: false });
    };
    bld(10, 150, 150, '#5a3418', 'SALON');
    bld(180, 110, 120, '#6a4020', 'BANKA');
    bld(670, 120, 130, '#5a3a20', 'ŞERİF');
    bld(810, 140, 160, '#4e2e16', 'OTEL');
    // saat kulesi
    ctx.fillStyle = '#4a2a12'; ctx.fillRect(452, GY - 170, 56, 170);
    ctx.beginPath(); ctx.moveTo(446, GY - 170); ctx.lineTo(480, GY - 205); ctx.lineTo(514, GY - 170); ctx.fill();
    ctx.fillStyle = '#f2e2b8'; ctx.beginPath(); ctx.arc(480, GY - 140, 16, 0, 7); ctx.fill();
    ctx.strokeStyle = '#2a1608'; ctx.lineWidth = 2; ctx.beginPath();
    ctx.moveTo(480, GY - 140); ctx.lineTo(480, GY - 152); ctx.moveTo(480, GY - 140); ctx.lineTo(480 + Math.cos(t * 0.5) * 9, GY - 140 + Math.sin(t * 0.5) * 9); ctx.stroke();
    // zemin
    const gg = ctx.createLinearGradient(0, GY, 0, H);
    gg.addColorStop(0, '#d9a066'); gg.addColorStop(1, '#a86c3c');
    ctx.fillStyle = gg; ctx.fillRect(0, GY, W, H - GY);
    ctx.fillStyle = 'rgba(90,50,20,.25)';
    for (let i = 0; i < 14; i++) ctx.fillRect((i * 137) % W, GY + 20 + (i * 53) % 90, 40 + (i % 3) * 20, 3);
    if (flash > 0) { ctx.fillStyle = 'rgba(255,255,255,' + flash + ')'; ctx.fillRect(0, 0, W, H); }
  }

  function drawCowboy(ctx, x, face, col, p, t) {
    ctx.save();
    ctx.translate(x, GY);
    if (p.dead > 0) { ctx.translate(0, -p.dead * 12); ctx.rotate(-face * p.dead * 1.45); }
    ctx.scale(face, 1);
    const br = Math.sin(t * 2 + x) * 1.2; // nefes
    // gölge
    if (!p.dead) { ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(0, 2, 34, 6, 0, 0, 7); ctx.fill(); }
    // bacaklar
    ctx.fillStyle = '#3a2a20';
    ctx.fillRect(-14, -62, 11, 62); ctx.fillRect(4, -62, 11, 62);
    ctx.fillStyle = '#1a100a'; ctx.fillRect(-18, -8, 18, 8); ctx.fillRect(2, -8, 20, 8); // çizme
    // palto
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.moveTo(-22, -128 + br); ctx.lineTo(20, -128 + br); ctx.lineTo(26, -44); ctx.lineTo(10, -48); ctx.lineTo(0, -70); ctx.lineTo(-10, -48); ctx.lineTo(-28, -44); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(-4, -126 + br, 6, 60);
    // kemer + kılıf
    ctx.fillStyle = '#5a3a1a'; ctx.fillRect(-20, -74, 42, 7);
    ctx.fillStyle = '#d8b04a'; ctx.fillRect(-2, -74, 6, 7);
    ctx.fillStyle = '#4a2a10'; ctx.fillRect(14, -72, 10, 24);
    // arka kol
    ctx.strokeStyle = col; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-14, -120 + br); ctx.lineTo(-20, -84); ctx.stroke();
    // baş
    ctx.fillStyle = '#e0a878'; ctx.beginPath(); ctx.arc(2, -144 + br, 13, 0, 7); ctx.fill();
    ctx.fillStyle = p.band || '#c02a2a'; ctx.fillRect(-10, -136 + br, 24, 8); // bandana
    ctx.fillStyle = '#1a1010'; ctx.fillRect(7, -148 + br, 3, 3); // göz
    // şapka
    if (p.hat !== false) {
      ctx.fillStyle = '#3a2412';
      ctx.beginPath(); ctx.ellipse(2, -154 + br, 26, 5, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-12, -154 + br); ctx.lineTo(-9, -172 + br); ctx.lineTo(13, -172 + br); ctx.lineTo(16, -154 + br); ctx.fill();
      ctx.fillStyle = '#7a4a20'; ctx.fillRect(-11, -159 + br, 26, 4);
    }
    // silah kolu (draw 0 = kılıfta, 1 = nişanda)
    const d = p.draw || 0;
    const sx = 14, sy = -120 + br;
    const ang = RG.lerp(1.35, -0.02, d);
    const ex = sx + Math.cos(ang) * 22, ey = sy + Math.sin(ang) * 22;
    const ang2 = RG.lerp(1.55, -0.02, Math.min(1, d * 1.3));
    const hx = ex + Math.cos(ang2) * 20, hy = ey + Math.sin(ang2) * 20;
    ctx.strokeStyle = col; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.lineTo(hx, hy); ctx.stroke();
    ctx.save(); ctx.translate(hx, hy); ctx.rotate(ang2);
    ctx.fillStyle = '#9aa0a8'; ctx.fillRect(0, -4, 22, 5);
    ctx.fillStyle = '#5a3a1a'; ctx.fillRect(-2, -2, 8, 11);
    ctx.restore();
    ctx.fillStyle = '#e0a878'; ctx.beginPath(); ctx.arc(hx, hy, 5, 0, 7); ctx.fill();
    if (p.muzzle > 0) {
      const mx = hx + Math.cos(ang2) * 26, my = hy + Math.sin(ang2) * 26;
      ctx.fillStyle = 'rgba(255,240,150,' + p.muzzle + ')';
      ctx.beginPath(); ctx.moveTo(mx, my - 9); ctx.lineTo(mx + 36, my); ctx.lineTo(mx, my + 9); ctx.fill();
      ctx.fillStyle = 'rgba(255,160,40,' + p.muzzle + ')'; ctx.beginPath(); ctx.arc(mx + 4, my, 8, 0, 7); ctx.fill();
    }
    ctx.restore();
  }

  function cover(ctx, w, h, t) {
    ctx.save(); ctx.scale(w / W, h / H);
    const fl = (t % 3) > 2.9 ? 0.5 : 0;
    drawTown(ctx, t, 0);
    const d = (t % 3) > 2.7 ? 1 : 0;
    drawCowboy(ctx, 220, 1, '#2a5a8a', { draw: d, muzzle: (t % 3) > 2.75 && (t % 3) < 2.85 ? 1 : 0 }, t);
    drawCowboy(ctx, 740, -1, '#8a2a2a', { draw: Math.min(1, d * 0.6) }, t);
    RG.text(ctx, 'VAHŞİ BATI', 480, 150, { size: 72, color: '#ffe2a0', glow: '#ff6a1f' });
    RG.text(ctx, (t % 3) > 2.7 ? 'ATEŞ!' : 'HAZIR...', 480, 215, { size: 40, color: (t % 3) > 2.7 ? '#ff3b3b' : '#fff' });
    if (fl) { ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(0, 0, W, H); }
    ctx.restore();
  }

  /* ---------------- oyun ---------------- */
  function create(host) {
    const mode = host.mode || 'b';
    const lv = /^L\d+$/.test(mode) ? +mode.slice(1) : -1;
    const test = mode === 'test';
    const two = mode === '2p';
    const foe = lv >= 0 ? OUTLAWS[lv] : { n: 'Haydut', r: 300, v: 45, fake: 1, early: 0.02, bounty: 0, col: '#8a2a2a' };
    const parts = new RG.Particles();
    const P = [
      { name: two ? '1P' : 'SEN', c: C1, coat: '#2a5a8a', band: '#2a7ac0', keys: two ? ['Space', 'KeyW'] : ['Space', 'Enter', 'KeyW', 'ArrowUp'], wins: 0, x: 230, face: 1 },
      { name: two ? '2P' : foe.n.toLocaleUpperCase('tr'), c: C2, coat: two ? '#8a2a2a' : foe.col, band: '#c02a2a', keys: two ? ['Enter', 'ArrowUp'] : [], wins: 0, x: 730, face: -1, bot: !two && !test },
    ];
    for (const p of P) Object.assign(p, { draw: 0, dead: 0, hat: true, muzzle: 0, ms: null, early: false });
    let round = 0, state = 'walk', stT = 0, waitT = 0, sigT = 0, flash = 0, shake = 0;
    let fakes = [], fakeShow = null, botT = 0, botEarlyT = -1, roundRes = null, done = false, earned = 0, lostRound = false;
    const reactions = [];
    const tumble = { x: -60, y: GY + 30, r: 0, on: false };
    let hatFly = null;
    // test modu
    let tCount = 0; const tRes = [];

    // milisaniye hassas giriş zamanları
    const times = {};
    const onKey = (e) => { if (!e.repeat) times[e.code] = performance.now(); };
    const onPtr = (e) => { const el = e.target && e.target.closest && e.target.closest('[data-k]'); if (el) el.dataset.k.split(',').forEach((c) => { times[c] = performance.now(); }); };
    window.addEventListener('keydown', onKey, true);
    document.addEventListener('pointerdown', onPtr, true);
    function pressTime(p) {
      let best = null;
      for (const k of p.keys) if (host.hit(k)) { const tk = times[k] && performance.now() - times[k] < 120 ? times[k] : performance.now(); best = best == null ? tk : Math.min(best, tk); }
      if (best == null && !two && p === P[0] && host.hit('Tap')) best = performance.now();
      return best;
    }

    function setupRound() {
      for (const p of P) Object.assign(p, { draw: 0, dead: 0, muzzle: 0, ms: null, early: false });
      P[0].hat = P[1].hat = true; hatFly = null;
      state = 'walk'; stT = 0; roundRes = null; fakeShow = null;
      waitT = RG.rand(1.6, 4.6);
      const fl = test ? 1 + (tCount > 4 ? 1 : 0) : foe.fake;
      fakes = [];
      const nf = fl ? RG.randInt(0, fl) : 0;
      for (let i = 0; i < nf; i++) fakes.push({ at: RG.rand(0.5, waitT - 0.4), txt: RG.pick(FAKES), done: false, snd: Math.random() < 0.5 });
      botEarlyT = P[1].bot && Math.random() < foe.early ? RG.rand(0.4, waitT - 0.1) : -1;
      if (Math.random() < 0.5) { tumble.on = true; tumble.x = -60; }
    }
    setupRound();

    function shoot(sh, tg, ms) {
      sh.draw = 1; sh.muzzle = 1; gunshot(); flash = 0.35; shake = 8;
      tg.dead = 0.01; tg.hat = false;
      hatFly = { x: tg.x, y: GY - 160, vx: -tg.face * 180, vy: -320, r: 0, face: -tg.face };
      parts.burst(tg.x - tg.face * 6, GY - 110, { n: 18, color: ['#ffd27a', '#c8b08a', '#fff'], speed: 180, life: 0.6, angle: tg.face < 0 ? 0 : Math.PI, spread: 0.8 });
      sh.ms = ms;
    }

    function endRound(winIdx, why) {
      state = 'result'; stT = 0;
      roundRes = { w: winIdx, why };
      if (winIdx >= 0) {
        P[winIdx].wins++;
        if (!two && winIdx === 1) lostRound = true;
        setTimeout(() => host.sfx(winIdx === 0 || two ? 'coin' : 'lose'), 500);
      }
      if (P[0].wins >= WIN || P[1].wins >= WIN) finishMatch();
    }
    function finishMatch() {
      if (done) return; done = true;
      state = 'end'; stT = 0;
      const s = host.load();
      const upd = { played: (s.played || 0) + 1 };
      const best = reactions.length ? Math.min.apply(null, reactions) : null;
      if (best != null) upd.best = Math.min(s.best || 9999, Math.round(best));
      if (lv >= 0) {
        const won = P[0].wins >= WIN;
        earned = won ? 1 + (!lostRound ? 1 : 0) + (best != null && best < 250 ? 1 : 0) : 0;
        const st = (s.st || []).slice(); st[lv] = Math.max(st[lv] || 0, earned); upd.st = st;
        if (won) {
          upd.lv = Math.max(s.lv || 0, Math.min(OUTLAWS.length - 1, lv + 1));
          if (!(s.st || [])[lv]) upd.bounty = (s.bounty || 0) + foe.bounty;
          if (lv === OUTLAWS.length - 1) upd.legend = 1;
        }
      }
      host.save(upd);
      setTimeout(() => host.sfx(two || P[0].wins >= WIN ? 'win' : 'lose'), 1200);
    }

    function update(dt) {
      parts.update(dt);
      stT += dt;
      flash = Math.max(0, flash - dt * 1.5); shake = Math.max(0, shake - dt * 30);
      for (const p of P) { p.muzzle = Math.max(0, p.muzzle - dt * 8); if (p.dead > 0) p.dead = Math.min(1, p.dead + dt * 2.6); }
      if (hatFly) { hatFly.vy += 900 * dt; hatFly.x += hatFly.vx * dt; hatFly.y += hatFly.vy * dt; hatFly.r += dt * 8 * hatFly.face; if (hatFly.y > GY - 6) { hatFly.y = GY - 6; hatFly.vy *= -0.3; hatFly.vx *= 0.6; } }
      if (tumble.on) { tumble.x += 140 * dt; tumble.r += dt * 6; tumble.y = GY + 30 - Math.abs(Math.sin(tumble.x / 40)) * 18; if (tumble.x > W + 60) tumble.on = false; }
      if (Math.random() < dt * 3) parts.burst(RG.rand(0, W), GY + RG.rand(0, 100), { n: 1, color: 'rgba(240,200,150,.6)', speed: 40, life: 1.5, angle: 0, spread: 0.3 });

      const anyKey = () => host.hit('Space') || host.hit('Enter') || host.hit('Tap') || host.hit('KeyW') || host.hit('ArrowUp');
      if (state === 'end') {
        if (stT > 1.8 && anyKey()) {
          if (lv >= 0 && P[0].wins >= WIN && lv < OUTLAWS.length - 1) host.setMode('L' + (lv + 1));
          else host.setMode(mode);
        }
        return;
      }
      if (state === 'testEnd') { if (stT > 1.5 && anyKey()) host.setMode('test'); return; }
      if (state === 'result') {
        if (stT > 2.4) {
          if (test) { if (tCount >= TEST_N) return finishTest(); setupRound(); return; }
          if (roundRes.why !== 'none') round++;
          setupRound();
        }
        return;
      }
      if (state === 'walk') {
        // walk-in sırasında basmak sayılmaz
        if (stT > 1.1) { state = 'ready'; stT = 0; bell(740); }
        return;
      }
      if (state === 'ready') {
        // sahte işaretler
        for (const f of fakes) if (!f.done && stT >= f.at) { f.done = true; fakeShow = { txt: f.txt, t: 0.7 }; if (f.snd) bell(RG.pick([520, 900, 1150])); }
        if (fakeShow) { fakeShow.t -= dt; if (fakeShow.t <= 0) fakeShow = null; }
        // erken basma
        for (let i = 0; i < 2; i++) {
          const p = P[i];
          if (p.bot) continue;
          if (test && i === 1) continue;
          if (pressTime(p) != null) {
            p.early = true; host.sfx('lose');
            if (test) { tRes.push(null); tCount++; state = 'result'; stT = 0; roundRes = { w: -1, why: 'early' }; return; }
            return endRound(1 - i, 'early');
          }
        }
        if (botEarlyT > 0 && stT >= botEarlyT) { P[1].early = true; host.sfx('lose'); return endRound(0, 'early'); }
        if (stT >= waitT) {
          state = 'fire'; stT = 0; sigT = performance.now(); flash = 0.5; fakeShow = null;
          bell(1480); host.sfx('whistle');
          const r = Math.max(150, foe.r + RG.rand(-foe.v, foe.v) + (Math.random() < 0.1 ? RG.rand(30, 120) : 0));
          botT = sigT + r;
        }
        return;
      }
      if (state === 'fire') {
        // önce insanların basışları (gerçek zaman damgasıyla), sonra bot
        const cand = [];
        for (let i = 0; i < 2; i++) {
          const p = P[i];
          if (p.bot || (test && i === 1)) continue;
          const tp = pressTime(p);
          if (tp != null) cand.push({ i, t: Math.max(sigT + 1, tp) });
        }
        if (P[1].bot && performance.now() >= botT) cand.push({ i: 1, t: botT });
        if (cand.length) {
          cand.sort((a, b) => a.t - b.t);
          const w = cand[0], ms = w.t - sigT;
          if (test) {
            tRes.push(ms); tCount++; reactions.push(ms);
            P[0].draw = 1; P[0].muzzle = 1; gunshot(); P[0].ms = ms; flash = 0.3;
            parts.burst(745, GY - 110, { n: 22, color: ['#3a8a4a', '#9fe0a0', '#fff'], speed: 240, life: 0.7, gravity: 600 });
            state = 'result'; stT = 0; roundRes = { w: 0, why: 'test' };
            return;
          }
          if (!P[w.i].bot) reactions.push(ms);
          shoot(P[w.i], P[1 - w.i], ms);
          if (cand[1]) P[1 - w.i].ms = cand[1].t - sigT;
          return endRound(w.i, 'shot');
        }
        // kimse basmazsa
        if (stT > 2.5) {
          if (test) { tRes.push(null); tCount++; state = 'result'; stT = 0; roundRes = { w: -1, why: 'slow' }; return; }
          state = 'result'; stT = 0; roundRes = { w: -1, why: 'none' };
        }
        // rakip silahını yavaş yavaş çeker (görsel)
        if (P[1].bot) P[1].draw = Math.min(0.8, Math.max(0, (performance.now() - sigT) / Math.max(1, botT - sigT)) * 0.8);
      }
    }
    function finishTest() {
      state = 'testEnd'; stT = 0;
      const ok = tRes.filter((x) => x != null);
      const miss = tRes.length - ok.length;
      const avg = ok.length ? ok.reduce((a, b) => a + b, 0) / ok.length + miss * 60 : 999;
      const s = host.load();
      const upd = { played: (s.played || 0) + 1 };
      if (ok.length) upd.best = Math.min(s.best || 9999, Math.round(Math.min.apply(null, ok)));
      if (ok.length >= TEST_N / 2) upd.tbest = Math.min(s.tbest || 9999, Math.round(avg));
      host.save(upd);
      roundRes = { avg, miss, prev: s.tbest };
      host.sfx('win');
    }

    function draw(ctx) {
      const t = performance.now() / 1000;
      ctx.save();
      if (shake > 0) ctx.translate(RG.rand(-shake, shake), RG.rand(-shake, shake));
      drawTown(ctx, t, 0);
      if (tumble.on) {
        ctx.save(); ctx.translate(tumble.x, tumble.y); ctx.rotate(tumble.r);
        ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 2;
        for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(0, 0, 14 + (i % 3) * 3, i, i + 2.4); ctx.stroke(); }
        ctx.restore();
      }
      // yürüyüş: oyuncular yerlerine gelir
      const walk = state === 'walk' ? Math.min(1, stT / 1.1) : 1;
      const xs = [RG.lerp(380, P[0].x, walk), RG.lerp(580, P[1].x, walk)];
      drawCowboy(ctx, xs[0], 1, P[0].coat, { draw: P[0].draw, dead: P[0].dead, hat: P[0].hat, muzzle: P[0].muzzle, band: P[0].band }, t);
      if (!test) drawCowboy(ctx, xs[1], -1, P[1].coat, { draw: P[1].draw, dead: P[1].dead, hat: P[1].hat, muzzle: P[1].muzzle, band: P[1].band }, t);
      else {
        // test modunda hedef şişeler
        ctx.fillStyle = '#5a3418'; ctx.fillRect(690, GY - 90, 110, 90);
        if (!(state === 'result' && roundRes && roundRes.w === 0)) { ctx.fillStyle = '#3a8a4a'; ctx.fillRect(738, GY - 128, 14, 38); ctx.fillRect(742, GY - 140, 6, 12); }
      }
      if (hatFly) {
        ctx.save(); ctx.translate(hatFly.x, hatFly.y); ctx.rotate(hatFly.r);
        ctx.fillStyle = '#3a2412'; ctx.beginPath(); ctx.ellipse(0, 0, 26, 5, 0, 0, 7); ctx.fill();
        ctx.fillRect(-12, -18, 24, 18); ctx.restore();
      }
      parts.draw(ctx);
      ctx.restore();
      if (flash > 0) { ctx.fillStyle = 'rgba(255,255,255,' + flash * 0.6 + ')'; ctx.fillRect(0, 0, W, H); }

      // skor tabelası
      if (!test) {
        for (let i = 0; i < 2; i++) {
          const p = P[i], x = i ? W - 190 : 20;
          ctx.fillStyle = 'rgba(40,20,8,.85)'; ctx.fillRect(x, 12, 170, 50);
          ctx.strokeStyle = p.c; ctx.lineWidth = 2; ctx.strokeRect(x, 12, 170, 50);
          RG.text(ctx, p.name + (p.bot ? '' : ' [' + (i === 0 ? (two ? 'Space' : 'Space/Enter') : 'Enter') + ']'), x + 85, 26, { size: 11, color: p.c, shadow: false });
          for (let r = 0; r < WIN; r++) { ctx.fillStyle = r < p.wins ? '#ffd24a' : 'rgba(255,255,255,.15)'; drawStar(ctx, x + 55 + r * 30, 46, 9); }
        }
        RG.text(ctx, 'TUR ' + (round + 1) + ' / 5', 480, 24, { size: 14, color: '#ffe2a0' });
        if (lv >= 0) RG.text(ctx, 'ÖDÜL AVI ' + (lv + 1) + '/10 • $' + foe.bounty, 480, 44, { size: 11, color: '#ffd27a', shadow: false });
      } else {
        RG.text(ctx, 'REFLEKS TESTİ  ' + Math.min(TEST_N, tCount + (state === 'result' ? 0 : 1)) + ' / ' + TEST_N, 480, 24, { size: 16, color: '#ffe2a0' });
        tRes.forEach((r, i) => RG.text(ctx, r == null ? '✗' : Math.round(r) + '', 60 + i * 90, 60, { size: 14, color: r == null ? '#ff5a4a' : '#fff' }));
      }

      // işaretler
      const cx = 480, cy = 170;
      if (state === 'walk') RG.text(ctx, round === 0 && !test ? 'İlk basan vurur, erken basan elenir!' : 'Yerini al...', cx, cy, { size: 20, color: '#fff' });
      if (state === 'ready') {
        RG.text(ctx, 'HAZIR...', cx, cy, { size: 46, color: '#fff', glow: '#000' });
        if (fakeShow) RG.text(ctx, fakeShow.txt, cx, cy + 60, { size: 34, color: '#ffe94a', glow: '#ff9a1f' });
      }
      if (state === 'fire') RG.text(ctx, 'ATEŞ!', cx, cy, { size: 84 + Math.sin(t * 40) * 3, color: '#ff2a2a', glow: '#ffe94a' });
      if (state === 'result' && roundRes) {
        if (test) {
          const r = tRes[tRes.length - 1];
          RG.text(ctx, r == null ? (roundRes.why === 'early' ? 'ERKEN! ✗' : 'ÇOK YAVAŞ ✗') : Math.round(r) + ' ms', cx, cy, { size: 50, color: r == null ? '#ff5a4a' : '#ffe94a', glow: '#000' });
          if (r != null) RG.text(ctx, rankOf(r), cx, cy + 50, { size: 22, color: '#fff' });
        } else if (roundRes.why === 'early') {
          const e = P[0].early ? P[0] : P[1];
          RG.text(ctx, e.name + ' ERKEN ÇEKTİ!', cx, cy, { size: 36, color: '#ff5a4a', glow: '#000' });
          RG.text(ctx, 'DİSKALİFİYE • Tur ' + P[1 - P.indexOf(e)].name + "'in", cx, cy + 44, { size: 18, color: '#fff' });
        } else if (roundRes.why === 'none') {
          RG.text(ctx, 'KİMSE ATEŞ ETMEDİ', cx, cy, { size: 32, color: '#fff' });
          RG.text(ctx, 'Tur tekrar oynanacak', cx, cy + 40, { size: 16, color: '#ddd' });
        } else {
          const w = P[roundRes.w];
          RG.text(ctx, w.name + ' VURDU!', cx, cy, { size: 40, color: w.c, glow: '#000' });
          RG.text(ctx, Math.round(w.ms) + ' ms', cx, cy + 46, { size: 26, color: '#ffe94a' });
          const l = P[1 - roundRes.w];
          if (l.ms != null) RG.text(ctx, l.name + ': ' + Math.round(l.ms) + ' ms', cx, cy + 80, { size: 14, color: '#ddd' });
        }
      }
      if (state === 'end' && stT > 0.6) {
        ctx.fillStyle = 'rgba(20,8,0,.8)'; ctx.fillRect(0, 150, W, 250);
        const p1 = P[0].wins >= WIN;
        RG.text(ctx, 'DÜELLO BİTTİ', cx, 185, { size: 20, color: '#ddd' });
        RG.text(ctx, two ? (p1 ? '1P' : '2P') + ' KAZANDI!' : p1 ? 'KASABANIN KAHRAMANI SENSİN!' : foe.n.toLocaleUpperCase('tr') + ' KAZANDI', cx, 230, { size: two ? 46 : 34, color: p1 ? C1 : C2, glow: '#fff' });
        const best = reactions.length ? Math.round(Math.min.apply(null, reactions)) : null;
        RG.text(ctx, 'Skor ' + P[0].wins + ' - ' + P[1].wins + (best ? '   •   En hızlı: ' + best + ' ms' : ''), cx, 272, { size: 16, color: '#fff' });
        if (lv >= 0) {
          RG.text(ctx, stars(earned), cx, 310, { size: 34, color: '#ffe94a', glow: '#ffe94a' });
          RG.text(ctx, '★ Kazan   ★ Hiç tur kaybetme   ★ 250 ms altı bir çekiş', cx, 344, { size: 12, color: '#ccc' });
          if (p1 && lv === OUTLAWS.length - 1) RG.text(ctx, '🏆 EFSANE SİLAHŞOR!', cx, 366, { size: 18, color: '#ffe94a' });
        }
        if (stT > 1.8) RG.text(ctx, lv >= 0 && p1 && lv < OUTLAWS.length - 1 ? 'Ateş tuşu: Sıradaki kaçak' : 'Ateş tuşu: Tekrar', cx, 386, { size: 14, color: '#00f0ff' });
      }
      if (state === 'testEnd') {
        ctx.fillStyle = 'rgba(20,8,0,.85)'; ctx.fillRect(0, 140, W, 260);
        const r = roundRes;
        RG.text(ctx, 'ORTALAMA', cx, 180, { size: 20, color: '#ddd' });
        RG.text(ctx, r.avg < 900 ? Math.round(r.avg) + ' ms' : '—', cx, 232, { size: 56, color: '#ffe94a', glow: '#ff6a1f' });
        RG.text(ctx, r.avg < 900 ? 'Unvan: ' + rankOf(r.avg) : 'Yeterli atış yok', cx, 284, { size: 22, color: '#fff' });
        RG.text(ctx, 'Iska / erken: ' + r.miss + ' (her biri +60 ms ceza)' + (r.prev ? '   •   Rekor: ' + Math.min(r.prev, Math.round(r.avg)) + ' ms' : ''), cx, 320, { size: 13, color: '#ccc' });
        if (stT > 1.5) RG.text(ctx, 'Ateş tuşu: Tekrar dene', cx, 370, { size: 14, color: '#00f0ff' });
      }
    }
    function drawStar(ctx, x, y, r) {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
      ctx.fill();
    }
    function destroy() { window.removeEventListener('keydown', onKey, true); document.removeEventListener('pointerdown', onPtr, true); }
    return { update, draw, destroy };
  }

  Portal.register('vahsi-bati', {
    controls: [['Space / W', '1P ateş'], ['Enter / ↑', '2P ateş'], ['Erken basma', 'Diskalifiye']],
    touch(mode) {
      if (mode === '2p') return { tap: false, leftTitle: '1P', rightTitle: '2P', left: [[{ k: 'Space', l: 'ATEŞ', big: true, c: C1 }]], right: [[{ k: 'Enter', l: 'ATEŞ', big: true, c: C2 }]] };
      return { tap: 'Tap', left: [], right: [[{ k: 'Space', l: 'ATEŞ', big: true, c: '#ff3b3b' }]] };
    },
    modes(s) {
      const st = s.st || [], open = s.lv || 0;
      return [
        { id: 'b', label: 'Hızlı Düello', sub: 'Bota karşı, 5 tur' },
        { id: '2p', label: '2 Oyuncu', sub: 'Space ve Enter' },
        { id: 'test', label: 'Refleks Testi', sub: s.tbest ? 'Rekor ort. ' + s.tbest + ' ms' : '10 atış, ortalama ms' },
      ].concat(OUTLAWS.map((o, i) => ({ id: 'L' + i, label: 'Ödül ' + (i + 1) + ': ' + o.n, sub: i <= open ? '$' + o.bounty + ' ' + stars(st[i] || 0) : 'Önceki kaçağı yakala', locked: i > open })));
    },
    stat(s) {
      if (!s.played) return '';
      const tot = (s.st || []).reduce((a, b) => a + (b || 0), 0);
      return (s.legend ? '🏆 ' : '') + 'Ödül ★' + tot + '/30' + (s.best ? ' • En hızlı ' + s.best + ' ms' : '') + (s.bounty ? ' • $' + s.bounty : '');
    },
    cover, create,
  });
})();
