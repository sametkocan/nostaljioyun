/* ==========================================================
   REFLEKS & HAFIZA  (1P desen takibi + refleks)
   - Panelin yaktığı ışık ve nota dizisini aynen tekrar et.
   - Her turda dizi 1 adım uzar ve hızlanır.
   - 4 ışık: Oklar / WASD / 1-4  •  6 ışık: 1-6 veya Q W E / A S D
   - Fare ya da dokunarak da basılır.
   - Modlar: Klasik 4, Klasik 6, Ters Sıra, Karışık Panel
     (ışıklar yer değiştirir), Sadece Ses (5. turdan sonra ışık yok),
     Refleks Avı (yanan ışığa hızlı bas, kırmızı tuzaklara basma).
   - Her oyunda 1 "İkinci Şans". Puanlar deneyim (XP) olur,
     rütbe atladıkça yeni ses setleri açılır.
   ========================================================== */
(function () {
  'use strict';
  const W = 960, H = 540, CX = 480, CY = 292, RIN = 74, ROUT = 206;
  const PAD_COL = ['#39ff88', '#ff3b5a', '#ffe94a', '#00c8ff', '#b26bff', '#ff8a1f'];
  const PAD_NAME = ['Yeşil', 'Kırmızı', 'Sarı', 'Mavi', 'Mor', 'Turuncu'];
  const FREQ = [329.6, 392.0, 440.0, 523.3, 587.3, 659.3];
  const RANKS = [[0, 'Çaylak'], [100, 'Dikkatli'], [300, 'Keskin Göz'], [600, 'Hafıza Ustası'], [1000, 'Refleks Ninja'], [1600, 'Zihin Bükücü'], [2500, 'Neon Dahi'], [4000, 'Efsane']];
  const KITS = [
    { id: 'synth', name: 'Synth', rank: 0, play: (s, f, d) => { s.tone({ type: 'square', f0: f, dur: d, vol: 0.09 }); s.tone({ type: 'sawtooth', f0: f / 2, dur: d, vol: 0.05 }); } },
    { id: 'piyano', name: 'Piyano', rank: 1, play: (s, f, d) => { s.tone({ type: 'triangle', f0: f, dur: d + 0.25, vol: 0.22 }); s.tone({ type: 'sine', f0: f * 2, dur: d, vol: 0.05 }); } },
    { id: '8bit', name: '8-Bit', rank: 2, play: (s, f, d) => { [1, 1.25, 1.5].forEach((m, i) => s.tone({ type: 'square', f0: f * m, dur: 0.06, vol: 0.08, delay: i * 0.05 })); s.tone({ type: 'square', f0: f, dur: d, vol: 0.07, delay: 0.15 }); } },
    { id: 'kristal', name: 'Kristal', rank: 4, play: (s, f, d) => { s.tone({ type: 'sine', f0: f * 2, dur: d + 0.4, vol: 0.18 }); s.tone({ type: 'sine', f0: f * 3, dur: d, vol: 0.06, delay: 0.03 }); } },
    { id: 'org', name: 'Org', rank: 6, play: (s, f, d) => { s.tone({ type: 'sawtooth', f0: f / 2, dur: d + 0.1, vol: 0.08 }); s.tone({ type: 'sine', f0: f, dur: d + 0.1, vol: 0.12 }); s.tone({ type: 'triangle', f0: f * 1.5, dur: d, vol: 0.06 }); } },
  ];
  const MODES = {
    k4: { n: 4, name: 'Klasik 4' }, k6: { n: 6, name: 'Klasik 6' }, ters: { n: 4, name: 'Ters Sıra', rev: true },
    karisik: { n: 4, name: 'Karışık Panel', shuffle: true }, ses: { n: 4, name: 'Sadece Ses', blind: 5 }, refleks: { n: 6, name: 'Refleks Avı', reflex: true },
  };
  const rankOf = (xp) => { let i = 0; for (let k = 0; k < RANKS.length; k++) if (xp >= RANKS[k][0]) i = k; return i; };

  function padPath(ctx, i, n, slot, grow) {
    const span = Math.PI * 2 / n, a0 = -Math.PI / 2 - span / 2 + slot * span + 0.05, a1 = a0 + span - 0.1;
    const ro = ROUT + (grow || 0), ri = RIN;
    ctx.beginPath(); ctx.arc(CX, CY, ro, a0, a1); ctx.arc(CX, CY, ri, a1, a0, true); ctx.closePath();
    void i;
  }
  function drawPads(ctx, n, order, lit, t, dim, labels) {
    for (let slot = 0; slot < n; slot++) {
      const i = order[slot], on = lit[i] || 0, col = PAD_COL[i];
      ctx.save();
      padPath(ctx, i, n, slot, on * 8);
      if (on > 0) { ctx.shadowColor = col; ctx.shadowBlur = 40 * on; }
      ctx.fillStyle = col; ctx.globalAlpha = (dim ? 0.12 : 0.22) + on * 0.78; ctx.fill();
      ctx.globalAlpha = 1; ctx.shadowBlur = 0;
      ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.stroke();
      ctx.restore();
      if (RG.cbMode && RG.cbMark) {
        // renk körü modu: her ışığın kendi şekli (yer değiştirse de şekil ışıkla gider)
        const span = Math.PI * 2 / n, a = -Math.PI / 2 + slot * span, rm = (RIN + ROUT) / 2 + (labels ? 34 : 0);
        RG.cbMark(ctx, i, CX + Math.cos(a) * rm, CY + Math.sin(a) * rm, 18, on > 0.3 ? '#05030f' : 'rgba(255,255,255,.85)');
      }
      if (labels) {
        const span = Math.PI * 2 / n, a = -Math.PI / 2 + slot * span, rm = (RIN + ROUT) / 2;
        RG.text(ctx, labels[slot], CX + Math.cos(a) * rm, CY + Math.sin(a) * rm, { size: 16, color: on > 0.3 ? '#05030f' : '#fff', shadow: false });
      }
    }
  }

  function cover(ctx, w, h, t) {
    ctx.save(); ctx.scale(w / 320, h / 200);
    ctx.fillStyle = '#07051a'; ctx.fillRect(0, 0, 320, 200);
    ctx.save(); ctx.translate(160, 112); ctx.scale(0.36, 0.36); ctx.translate(-CX, -CY);
    const lit = [0, 0, 0, 0]; lit[Math.floor(t * 2.5) % 4] = 1;
    drawPads(ctx, 4, [0, 1, 2, 3], lit, t);
    ctx.fillStyle = '#0d0a22'; ctx.beginPath(); ctx.arc(CX, CY, RIN - 6, 0, 7); ctx.fill();
    RG.text(ctx, String(3 + Math.floor(t) % 9), CX, CY, { size: 54, color: '#fff' });
    ctx.restore();
    RG.text(ctx, 'REFLEKS & HAFIZA', 160, 20, { size: 22, color: '#b26bff', glow: '#b26bff' });
    ctx.restore();
  }

  function create(host) {
    const mode = String(host.mode || 'k4');
    const S = () => host.load();
    const isKit = mode === 'sesler';
    const M = MODES[mode] || MODES.k4;
    const n = M.n;
    const parts = new RG.Particles();
    const floats = [];
    let time = 0, shake = 0, kitSel = 0;
    let kit = KITS.find((k) => k.id === S().kit) || KITS[0];

    const cv = host.canvas;
    let taps = [];
    const pd = (e) => {
      const r = cv.getBoundingClientRect();
      const x = (e.clientX - r.left) * W / r.width, y = (e.clientY - r.top) * H / r.height;
      taps.push([x, y]);
    };
    cv.addEventListener('pointerdown', pd);

    let seq, order, lit, state, stateT, showI, round, inputI, second, score, xpGain, rec, combo;
    // refleks
    let lives, targets, spawnT, hits, rWindow, rTime;
    function playNote(i, d) {
      const s = RG.sound;
      if (!s.ac || s.muted) return;
      kit.play(s, FREQ[i], d || 0.3);
    }
    function reset() {
      seq = []; order = []; for (let i = 0; i < n; i++) order.push(i);
      lit = new Array(6).fill(0);
      round = 0; score = 0; second = 1; xpGain = 0; rec = false; combo = 0;
      lives = 3; targets = []; spawnT = 1; hits = 0; rWindow = 1.1; rTime = 0;
      state = 'intro'; stateT = 0;
    }
    function nextRound() {
      round++;
      seq.push(Math.floor(Math.random() * n));
      if (M.shuffle && round > 1) {
        // panel döner / karışır
        if (round % 2) { order.unshift(order.pop()); floats.push({ x: CX, y: 80, txt: 'PANEL DÖNDÜ!', col: '#00f0ff', t: 0 }); }
        else { const a = Math.floor(Math.random() * n); let b = (a + 1 + Math.floor(Math.random() * (n - 1))) % n; [order[a], order[b]] = [order[b], order[a]]; floats.push({ x: CX, y: 80, txt: 'İKİ IŞIK YER DEĞİŞTİ!', col: '#00f0ff', t: 0 }); }
        host.sfx('whoosh');
      }
      startShow();
    }
    function startShow() { state = 'show'; stateT = -0.5; showI = 0; inputI = 0; }
    const onDur = () => Math.max(0.16, 0.52 - round * 0.022);
    const gapDur = () => onDur() * 0.45;
    const expected = () => (M.rev ? seq[seq.length - 1 - inputI] : seq[inputI]);

    function press(i) {
      if (i == null || i >= n) return;
      lit[i] = 1;
      if (M.reflex) return reflexPress(i);
      if (state !== 'input') { playNote(i, 0.15); return; }
      playNote(i, 0.25);
      if (i === expected()) {
        inputI++;
        const ang = -Math.PI / 2 + order.indexOf(i) * Math.PI * 2 / n, rm = (RIN + ROUT) / 2;
        parts.burst(CX + Math.cos(ang) * rm, CY + Math.sin(ang) * rm, { n: 8, color: [PAD_COL[i], '#fff'], speed: 140, life: 0.4 });
        if (inputI >= seq.length) {
          score += round * 10; state = 'good'; stateT = 0;
          if (round % 5 === 0) { host.sfx('win'); floats.push({ x: CX, y: 80, txt: round + '. TUR! +' + round * 5 + ' bonus', col: '#ffe94a', t: 0 }); score += round * 5; }
          else host.sfx('coin');
        }
      } else fail(i);
    }
    function fail(i) {
      host.sfx('die'); shake = 14;
      const want = expected();
      lit = new Array(6).fill(0); lit[want] = 1;
      if (second > 0) {
        second--; state = 'second'; stateT = 0;
        floats.push({ x: CX, y: 80, txt: 'İKİNCİ ŞANS! Dizi tekrar gösterilecek', col: '#ffe94a', t: 0 });
        return;
      }
      state = 'over'; stateT = 0; lastWrong = i; finish();
    }
    let lastWrong = -1;
    function finish() {
      host.sfx('lose');
      const s = S();
      const k = 'best_' + mode, val = M.reflex ? score : round - 1;
      rec = val > (s[k] || 0);
      xpGain = M.reflex ? Math.floor(score / 10) : Math.floor(score / 5);
      const xp = (s.xp || 0) + xpGain;
      const before = rankOf(s.xp || 0), after = rankOf(xp);
      newRank = after > before ? RANKS[after][1] : null;
      newKit = KITS.filter((k2) => k2.rank > before && k2.rank <= after).map((k2) => k2.name);
      host.save({ [k]: Math.max(s[k] || 0, val), xp, games: (s.games || 0) + 1 });
      if (newRank) host.sfx('powerup');
    }
    let newRank = null, newKit = [];

    // refleks avı
    function reflexPress(i) {
      if (state !== 'input') return;
      const t = targets.find((x) => x.i === i);
      if (!t) { lives--; host.sfx('hit'); shake = 8; combo = 0; floats.push({ x: CX, y: CY, txt: 'YANLIŞ!', col: '#ff3b3b', t: 0 }); checkLives(); return; }
      targets.splice(targets.indexOf(t), 1);
      if (t.trap) { lives--; host.sfx('die'); shake = 12; combo = 0; floats.push({ x: CX, y: CY, txt: 'TUZAK!', col: '#ff3b3b', t: 0 }); checkLives(); return; }
      combo++; hits++;
      const fast = 1 - t.t / t.w;
      const pts = Math.round((10 + fast * 20) * (t.gold ? 3 : 1) * (1 + Math.min(4, Math.floor(combo / 5)) * 0.5));
      score += pts;
      playNote(i, 0.12);
      const ang = -Math.PI / 2 + order.indexOf(i) * Math.PI * 2 / n, rm = (RIN + ROUT) / 2;
      parts.burst(CX + Math.cos(ang) * rm, CY + Math.sin(ang) * rm, { n: t.gold ? 24 : 10, color: [t.gold ? '#ffcf3a' : PAD_COL[i], '#fff'], speed: 200, life: 0.4 });
      floats.push({ x: CX + Math.cos(ang) * rm, y: CY + Math.sin(ang) * rm - 20, txt: '+' + pts, col: t.gold ? '#ffcf3a' : '#fff', t: 0 });
      if (t.gold) host.sfx('coin');
    }
    function checkLives() { if (lives <= 0) { state = 'over'; stateT = 0; finish(); } }

    function padAt(x, y) {
      const dx = x - CX, dy = y - CY, d = Math.hypot(dx, dy);
      if (d < RIN - 10 || d > ROUT + 20) return null;
      const span = Math.PI * 2 / n;
      let a = Math.atan2(dy, dx) + Math.PI / 2 + span / 2;
      a = ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      return order[Math.floor(a / span) % n];
    }
    function keyPad() {
      const slotKeys = n === 4
        ? [['ArrowUp', 'KeyW', 'Digit1'], ['ArrowRight', 'KeyD', 'Digit2'], ['ArrowDown', 'KeyS', 'Digit3'], ['ArrowLeft', 'KeyA', 'Digit4']]
        : [['Digit1', 'KeyQ'], ['Digit2', 'KeyW'], ['Digit3', 'KeyE'], ['Digit4', 'KeyD'], ['Digit5', 'KeyS'], ['Digit6', 'KeyA']];
      for (let s = 0; s < n; s++) if (slotKeys[s].some((k) => host.hit(k))) return order[s];
      return null;
    }
    // dokunmatikte ışıkların üstünde klavye tuşu yazmaz (ışığa doğrudan dokunulur)
    const labelsFor = () => (RG.touchUI ? null : n === 4 ? ['↑ 1', '→ 2', '↓ 3', '← 4'] : ['1 Q', '2 W', '3 E', '4 D', '5 S', '6 A']);

    reset();

    function update(dt) {
      time += dt;
      parts.update(dt);
      if (shake > 0) shake = Math.max(0, shake - 40 * dt);
      for (let i = floats.length - 1; i >= 0; i--) { const f = floats[i]; f.t += dt; f.y -= 24 * dt; if (f.t > 1.4) floats.splice(i, 1); }
      for (let i = 0; i < 6; i++) lit[i] = Math.max(0, lit[i] - dt * 4);
      const tp = taps; taps = [];
      if (isKit) return updateKits(tp);
      stateT += dt;
      const start = host.hit('Space') || host.hit('Enter') || tp.some(([x, y]) => Math.hypot(x - CX, y - CY) < RIN);
      if (state === 'intro') {
        if (start || tp.length) { if (M.reflex) { state = 'input'; stateT = 0; } else nextRound(); }
        return;
      }
      if (state === 'over') { if (stateT > 1 && (start || tp.length)) reset(); return; }
      if (M.reflex) return updateReflex(dt, tp);
      if (state === 'show') {
        const on = onDur(), gap = gapDur(), step = on + gap;
        if (stateT >= 0) {
          const k = Math.floor(stateT / step);
          if (k !== showI && k <= seq.length) showI = k;
          const into = stateT - k * step;
          if (k < seq.length) {
            const idx = M.rev ? seq[k] : seq[k];
            const blind = M.blind && round > M.blind;
            if (into < on) { if (!blind) lit[idx] = Math.max(lit[idx], 1); if (into < dt * 1.5) playNote(idx, on); }
          } else { state = 'input'; stateT = 0; inputI = 0; }
        }
        return;
      }
      if (state === 'good') { if (stateT > 0.7) nextRound(); return; }
      if (state === 'second') { if (stateT > 1.4) startShow(); return; }
      if (state === 'input') {
        press(keyPad());
        for (const [x, y] of tp) { const p = padAt(x, y); if (p != null) press(p); }
        // süre sınırı: her basış için 5 sn
        if (stateT > 5 + inputI * 2.5 && state === 'input') { floats.push({ x: CX, y: 80, txt: 'SÜRE DOLDU', col: '#ff3b3b', t: 0 }); fail(-1); }
      }
    }
    function updateReflex(dt, tp) {
      rTime += dt;
      rWindow = Math.max(0.38, 1.1 - rTime * 0.012);
      spawnT -= dt;
      if (spawnT <= 0) {
        spawnT = Math.max(0.28, 0.9 - rTime * 0.009) * RG.rand(0.7, 1.2);
        const free = [0, 1, 2, 3, 4, 5].filter((i) => !targets.some((t) => t.i === i));
        if (free.length) {
          const i = RG.pick(free), r = Math.random();
          targets.push({ i, t: 0, w: rWindow, gold: r < 0.1, trap: rTime > 8 && r > 0.85 });
        }
      }
      for (let k = targets.length - 1; k >= 0; k--) {
        const t = targets[k]; t.t += dt;
        if (t.t >= t.w) {
          targets.splice(k, 1);
          if (!t.trap) { lives--; combo = 0; host.sfx('hit'); floats.push({ x: CX, y: CY + 40, txt: 'KAÇTI!', col: '#ff8a1f', t: 0 }); checkLives(); if (state !== 'input') return; }
        }
      }
      press(keyPad());
      for (const [x, y] of tp) { const p = padAt(x, y); if (p != null) press(p); }
    }
    function updateKits(tp) {
      const s = S(), rk = rankOf(s.xp || 0);
      if (host.hit('ArrowRight') || host.hit('KeyD') || host.hit('ArrowDown')) { kitSel = (kitSel + 1) % KITS.length; host.sfx('tick'); }
      if (host.hit('ArrowLeft') || host.hit('KeyA') || host.hit('ArrowUp')) { kitSel = (kitSel + KITS.length - 1) % KITS.length; host.sfx('tick'); }
      for (const [x, y] of tp) { const i = Math.floor((x - 60) / 172); if (y > 140 && y < 420 && i >= 0 && i < KITS.length) { kitSel = i; host.sfx('tick'); } }
      const K = KITS[kitSel];
      if (host.hit('Space') || host.hit('Enter') || tp.length) {
        if (rk >= K.rank) { kit = K; host.save({ kit: K.id }); [0, 2, 4, 5].forEach((i, j) => setTimeout(() => playNote(i, 0.2), j * 140)); }
        else { host.sfx('hit'); shake = 5; }
      }
    }

    function draw(ctx) {
      ctx.save();
      if (shake > 0) ctx.translate(RG.rand(-shake, shake) * 0.5, RG.rand(-shake, shake) * 0.5);
      ctx.fillStyle = '#07051a'; ctx.fillRect(-10, -10, W + 20, H + 20);
      for (let i = 0; i < 6; i++) { ctx.strokeStyle = 'rgba(178,107,255,' + (0.05 + 0.03 * Math.sin(time * 2 + i)) + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(CX, CY, ROUT + 30 + i * 26 + Math.sin(time + i) * 4, 0, 7); ctx.stroke(); }
      if (isKit) drawKits(ctx); else drawGame(ctx);
      parts.draw(ctx);
      for (const f of floats) { ctx.globalAlpha = RG.clamp(1.4 - f.t, 0, 1); RG.text(ctx, f.txt, f.x, f.y, { size: 18, color: f.col, glow: f.col }); ctx.globalAlpha = 1; }
      ctx.restore();
    }
    function drawGame(ctx) {
      const showLit = lit.slice();
      if (M.reflex) for (const t of targets) { showLit[t.i] = Math.max(showLit[t.i], 1 - t.t / t.w * 0.3); }
      drawPads(ctx, n, order, showLit, time, state === 'show', labelsFor());
      if (M.reflex) for (const t of targets) {
        const slot = order.indexOf(t.i), span = Math.PI * 2 / n, a = -Math.PI / 2 + slot * span, rm = (RIN + ROUT) / 2;
        const x = CX + Math.cos(a) * rm, y = CY + Math.sin(a) * rm;
        ctx.strokeStyle = t.trap ? '#ff3b3b' : t.gold ? '#ffcf3a' : '#fff'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(x, y, 34, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - t.t / t.w)); ctx.stroke();
        if (t.trap) RG.text(ctx, '✖', x, y, { size: 30, color: '#ff3b3b' });
        if (t.gold) RG.text(ctx, '★', x, y, { size: 30, color: '#ffcf3a' });
      }
      // merkez
      ctx.save(); ctx.shadowColor = '#b26bff'; ctx.shadowBlur = 20;
      ctx.fillStyle = '#0d0a22'; ctx.beginPath(); ctx.arc(CX, CY, RIN - 8, 0, 7); ctx.fill();
      ctx.strokeStyle = '#b26bff'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
      let mid = '', sub = '';
      if (state === 'intro') { mid = '▶'; sub = 'BAŞLA'; }
      else if (M.reflex) { mid = String(score); sub = '♥'.repeat(Math.max(0, lives)); }
      else if (state === 'show') { mid = String(round); sub = 'İZLE'; }
      else if (state === 'input') { mid = String(round); sub = M.rev ? 'TERSTEN!' : 'SIRA SENDE'; }
      else if (state === 'good') { mid = '✔'; sub = 'HARİKA'; }
      else if (state === 'second') { mid = '!'; sub = 'TEKRAR İZLE'; }
      else { mid = ''; sub = ''; }
      RG.text(ctx, mid, CX, CY - 8, { size: mid.length > 3 ? 26 : 40, color: '#fff' });
      RG.text(ctx, sub, CX, CY + 30, { size: 11, color: state === 'input' ? '#39ff88' : '#cfc8ff', shadow: false });
      if (state === 'input' && !M.reflex) {
        for (let k = 0; k < seq.length; k++) { ctx.fillStyle = k < inputI ? '#39ff88' : '#2a2550'; ctx.beginPath(); ctx.arc(CX - (seq.length - 1) * 7 + k * 14, CY + 228, 4, 0, 7); ctx.fill(); }
      }
      // yan panel
      const s = S(), rk = rankOf(s.xp || 0);
      RG.text(ctx, M.name.toLocaleUpperCase('tr'), 40, 50, { size: 20, color: '#b26bff', align: 'left' });
      RG.text(ctx, M.reflex ? 'Rekor ' + (s['best_' + mode] || 0) + ' puan' : 'Rekor ' + (s['best_' + mode] || 0) + ' tur', 40, 80, { size: 13, color: '#ffe94a', align: 'left' });
      if (!M.reflex) RG.text(ctx, 'İkinci şans: ' + (second ? '♥' : '-'), 40, 106, { size: 13, color: '#ff5a7a', align: 'left' });
      RG.text(ctx, 'Puan ' + score + (combo >= 5 ? '  •  Seri x' + combo : ''), 40, 132, { size: 13, color: '#fff', align: 'left' });
      RG.text(ctx, 'Rütbe: ' + RANKS[rk][1], W - 40, 50, { size: 15, color: '#00f0ff', align: 'right' });
      const nx = RANKS[Math.min(RANKS.length - 1, rk + 1)][0], px = RANKS[rk][0];
      ctx.fillStyle = '#1a1530'; ctx.fillRect(W - 220, 66, 180, 8);
      ctx.fillStyle = '#00f0ff'; ctx.fillRect(W - 220, 66, rk >= RANKS.length - 1 ? 180 : 180 * ((s.xp || 0) - px) / (nx - px), 8);
      RG.text(ctx, 'XP ' + (s.xp || 0) + (rk < RANKS.length - 1 ? ' / ' + nx : ''), W - 40, 90, { size: 11, color: '#8f87bd', align: 'right', shadow: false });
      RG.text(ctx, 'Ses: ' + kit.name, W - 40, 112, { size: 11, color: '#8f87bd', align: 'right', shadow: false });
      if (M.shuffle) RG.text(ctx, 'Renkleri takip et, yerler değişir!', 40, H - 30, { size: 12, color: '#00f0ff', align: 'left' });
      if (M.blind) RG.text(ctx, round > M.blind ? 'IŞIKLAR KAPALI: sadece sesi dinle!' : (M.blind - round + 1) + ' tur sonra ışıklar kapanacak', 40, H - 30, { size: 12, color: '#ff8a1f', align: 'left' });
      if (M.blind && RG.sound.muted) {
        // ses kapalıyken bu mod oynanamaz: belirgin uyarı
        ctx.fillStyle = 'rgba(40,0,10,.9)'; ctx.fillRect(CX - 300, 150, 600, 64);
        ctx.strokeStyle = '#ff3b5a'; ctx.lineWidth = 3; ctx.strokeRect(CX - 300, 150, 600, 64);
        RG.text(ctx, '🔇 SES KAPALI', CX, 172, { size: 20, color: '#ff3b5a', glow: '#ff3b5a' });
        RG.text(ctx, 'Bu mod sesle oynanır • üstteki Ses düğmesiyle sesi aç', CX, 198, { size: 13, color: '#fff' });
      }
      if (M.reflex && state === 'intro') RG.text(ctx, 'Yanan ışığa hemen bas • ★ altın x3 • ✖ kırmızı tuzağa basma', CX, H - 26, { size: 13, color: '#cfc8ff' });
      if (state === 'over') {
        ctx.fillStyle = 'rgba(0,0,0,' + Math.min(0.75, stateT * 2) + ')'; ctx.fillRect(0, 0, W, H);
        RG.text(ctx, M.reflex ? 'OYUN BİTTİ' : lastWrong === -1 ? 'SÜRE DOLDU!' : 'YANLIŞ IŞIK!', 480, 170, { size: 40, color: '#ff3b3b', glow: '#ff3b3b' });
        if (!M.reflex && lastWrong >= -1) RG.text(ctx, 'Doğrusu: ' + PAD_NAME[expected()] , 480, 214, { size: 16, color: PAD_COL[expected()] });
        RG.text(ctx, M.reflex ? score + ' puan  •  ' + hits + ' isabet' : (round - 1) + ' tur tamamlandı  •  ' + score + ' puan', 480, 252, { size: 18, color: '#fff' });
        RG.text(ctx, '+' + xpGain + ' XP' + (rec ? '   •   YENİ REKOR!' : ''), 480, 284, { size: 16, color: rec ? '#ffe94a' : '#00f0ff' });
        if (newRank) RG.text(ctx, 'RÜTBE ATLADIN: ' + newRank.toLocaleUpperCase('tr') + (newKit.length ? '  •  Yeni ses: ' + newKit.join(', ') : ''), 480, 318, { size: 15, color: '#39ff88', glow: '#39ff88' });
        if (stateT > 1) RG.text(ctx, 'Space / dokun: tekrar', 480, 362, { size: 14, color: '#00f0ff' });
      }
    }
    function drawKits(ctx) {
      const s = S(), rk = rankOf(s.xp || 0);
      RG.text(ctx, 'SES SETLERİ', 480, 40, { size: 28, color: '#b26bff', glow: '#b26bff' });
      RG.text(ctx, 'Rütbe: ' + RANKS[rk][1] + '  •  XP ' + (s.xp || 0) + '  (yeni setler rütbeyle açılır)', 480, 74, { size: 13, color: '#cfc8ff' });
      KITS.forEach((K, i) => {
        const x = 60 + i * 172, open = rk >= K.rank, sel = i === kitSel, on = K.id === kit.id;
        ctx.fillStyle = '#0f0c22'; ctx.fillRect(x, 140, 156, 280);
        ctx.strokeStyle = sel ? '#fff' : on ? '#39ff88' : '#2a2550'; ctx.lineWidth = sel ? 3 : 2; ctx.strokeRect(x, 140, 156, 280);
        for (let b = 0; b < 8; b++) { const hgt = 20 + Math.abs(Math.sin(time * (2 + i) + b * 0.8)) * (open ? 60 : 10); ctx.fillStyle = open ? PAD_COL[(b + i) % 6] : '#2a2550'; ctx.fillRect(x + 20 + b * 15, 300 - hgt, 10, hgt); }
        RG.text(ctx, K.name, x + 78, 340, { size: 18, color: '#fff' });
        RG.text(ctx, on ? '✔ SEÇİLİ' : open ? 'Space / dokun: dinle + seç' : '🔒 ' + RANKS[K.rank][1], x + 78, 372, { size: 11, color: on ? '#39ff88' : open ? '#cfc8ff' : '#ff8a1f', shadow: false });
      });
      RG.text(ctx, 'Rütbeler: ' + RANKS.map((r) => r[1] + ' ' + r[0]).join(' • '), 480, 470, { size: 10, color: '#8f87bd', shadow: false });
    }

    return { update, draw, destroy() { cv.removeEventListener('pointerdown', pd); } };
  }

  Portal.register('refleks-hafiza', {
    controls: [['Oklar / 1-4', '4 ışık'], ['1-6 / QWE ASD', '6 ışık'], ['Tık / Dokun', 'Işığa bas']],
    touch: () => ({ tap: false, left: [], right: [] }),
    modes(save) {
      const r = rankOf(save.xp || 0);
      const b = (k) => save['best_' + k] || 0;
      return [
        { id: 'k4', label: 'Klasik 4', sub: 'Rekor ' + b('k4') + ' tur' },
        { id: 'k6', label: 'Klasik 6', sub: 'Rekor ' + b('k6') + ' tur' },
        { id: 'ters', label: 'Ters Sıra', sub: 'Diziyi tersten çal • Rekor ' + b('ters') },
        { id: 'karisik', label: 'Karışık Panel', sub: 'Işıklar yer değiştirir • Rekor ' + b('karisik') },
        { id: 'ses', label: 'Sadece Ses', sub: '5. turdan sonra ışık yok • Rekor ' + b('ses') },
        { id: 'refleks', label: 'Refleks Avı', sub: 'Hızlı ol, tuzaklara dikkat • Rekor ' + b('refleks') },
        { id: 'sesler', label: 'Ses Setleri', sub: 'Rütbe: ' + RANKS[r][1] },
      ];
    },
    stat(save) { return save.xp ? RANKS[rankOf(save.xp)][1] + ' • Klasik rekor ' + (save.best_k4 || 0) + ' tur' : ''; },
    cover, create,
  });
})();
