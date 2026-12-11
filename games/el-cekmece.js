/* ==========================================================
   EL ÇEKMECE  (tokat refleksi, kırmızı eller)
   Masada iki çift el karşı karşıya. Saldıran vurmaya çalışır, savunan
   elini tam zamanında çeker. Vuruş isabet ederse saldıran puan alır ve
   saldırmaya devam eder. Savunan vuruşu boşa çıkarırsa puan alır ve roller
   değişir. Vuruş başlamadan (ya da aldatmaya) el çeken ERKEN ceza yer:
   puan saldırana gider. Saldıran ÇEK tuşuyla aldatma (çalım) yapabilir.
   Tuşlar: 1P (alttaki) W vur, S çek • 2P (üstteki) ↑ vur, ↓ çek. 7 puan alan kazanır.
   Modlar: 2 Oyuncu, Bota Karşı, 10 rakiplik Mahalle Ligi, Sonsuz Savunma.
   ========================================================== */
(function () {
  'use strict';
  const W = 960, H = 540, CX = 480, MID = 270, WIN = 7, TURN_T = 5;
  const C1 = '#4fc3ff', C2 = '#ffb347';
  const SKIN = ['#f1c49c', '#d9a37a'];
  // Lig: slap = vuruş süresi (s), react = savunma tepkisi (s), flinch = aldatmaya kanma, feint = aldatma sıklığı, guess = tahminle erken çekme
  const LEAGUE = [
    { n: 'Minik Ali', slap: 0.34, react: 0.36, flinch: 0.5, feint: 0.0, guess: 0.04 },
    { n: 'Bakkal Rıza', slap: 0.32, react: 0.33, flinch: 0.45, feint: 0.15, guess: 0.04 },
    { n: 'Sınıf Başkanı', slap: 0.3, react: 0.3, flinch: 0.38, feint: 0.25, guess: 0.05 },
    { n: 'Hızlı Hülya', slap: 0.28, react: 0.28, flinch: 0.32, feint: 0.3, guess: 0.05 },
    { n: 'Kurnaz Kemal', slap: 0.28, react: 0.27, flinch: 0.25, feint: 0.55, guess: 0.06 },
    { n: 'Demir Bilek', slap: 0.26, react: 0.25, flinch: 0.22, feint: 0.35, guess: 0.05 },
    { n: 'Sinsi Selin', slap: 0.25, react: 0.24, flinch: 0.18, feint: 0.6, guess: 0.06 },
    { n: 'Usta Tokatçı', slap: 0.24, react: 0.22, flinch: 0.14, feint: 0.45, guess: 0.05 },
    { n: 'Kedi Refleks', slap: 0.23, react: 0.2, flinch: 0.1, feint: 0.5, guess: 0.04 },
    { n: 'Şimşek Eller', slap: 0.22, react: 0.185, flinch: 0.07, feint: 0.6, guess: 0.04 },
  ];
  const stars = (n) => '★★★'.slice(0, n) + '☆☆☆'.slice(0, 3 - n);

  function slapSound(power) {
    const S = RG.sound; if (!S || !S.ac || S.muted) return;
    S.noise({ dur: 0.18, f0: 5000, f1: 900, vol: 0.5 * power, filter: 'bandpass' });
    S.noise({ dur: 0.08, f0: 1200, vol: 0.35 * power });
  }

  function drawTable(ctx, t) {
    ctx.fillStyle = '#1a0f0a'; ctx.fillRect(0, 0, W, H);
    // masa
    const g = ctx.createLinearGradient(0, 40, 0, H - 40);
    g.addColorStop(0, '#6a3f22'); g.addColorStop(0.5, '#8a5530'); g.addColorStop(1, '#6a3f22');
    ctx.fillStyle = g; ctx.fillRect(110, 30, W - 220, H - 60);
    ctx.strokeStyle = 'rgba(40,20,8,.35)'; ctx.lineWidth = 2;
    for (let i = 0; i < 9; i++) { const y = 60 + i * 52; ctx.beginPath(); ctx.moveTo(110, y); ctx.bezierCurveTo(300, y + 10, 600, y - 12, W - 110, y + 4); ctx.stroke(); }
    ctx.strokeStyle = '#3a2010'; ctx.lineWidth = 8; ctx.strokeRect(110, 30, W - 220, H - 60);
    // orta çizgi
    ctx.setLineDash([10, 10]); ctx.strokeStyle = 'rgba(255,230,180,.18)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(130, MID); ctx.lineTo(W - 130, MID); ctx.stroke(); ctx.setLineDash([]);
    // lamba ışığı
    const lg = ctx.createRadialGradient(CX, MID, 40, CX, MID, 420);
    lg.addColorStop(0, 'rgba(255,220,150,.18)'); lg.addColorStop(1, 'rgba(0,0,0,.45)');
    ctx.fillStyle = lg; ctx.fillRect(0, 0, W, H);
  }

  // dir: +1 eller yukarıyı gösterir (alttaki oyuncu), -1 aşağıyı (üstteki)
  function drawHand(ctx, x, y, dir, side, red, sleeve, skin, palmUp) {
    ctx.save(); ctx.translate(x, y); if (dir < 0) ctx.rotate(Math.PI);
    // kol + kol ağzı
    ctx.fillStyle = sleeve; ctx.fillRect(-30, 46, 60, 240);
    ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(-30, 46, 60, 8);
    ctx.fillStyle = skin; ctx.fillRect(-24, 20, 48, 30);
    // avuç
    ctx.beginPath(); ctx.ellipse(0, 6, 34, 38, 0, 0, 7); ctx.fill();
    // parmaklar
    const fx = [-24, -8, 8, 22], fl = [34, 44, 42, 32];
    for (let i = 0; i < 4; i++) {
      ctx.beginPath(); roundRect(ctx, fx[i] - 7, -26 - fl[i], 15, fl[i] + 10, 7); ctx.fill();
    }
    // başparmak
    ctx.save(); ctx.translate(side * 32, 4); ctx.rotate(side * -0.7);
    ctx.beginPath(); roundRect(ctx, -8, -34, 16, 38, 8); ctx.fill(); ctx.restore();
    // çizgiler
    ctx.strokeStyle = 'rgba(120,60,40,.35)'; ctx.lineWidth = 2;
    if (palmUp) { ctx.beginPath(); ctx.arc(-4, 14, 18, 3.6, 5.4); ctx.stroke(); ctx.beginPath(); ctx.arc(6, 0, 20, 3.4, 4.8); ctx.stroke(); }
    else { for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(fx[i] - 3, -30 - fl[i] * 0.5); ctx.lineTo(fx[i] + 4, -30 - fl[i] * 0.5); ctx.stroke(); } }
    // kızarıklık
    if (red > 0) {
      ctx.globalAlpha = Math.min(0.75, red);
      ctx.fillStyle = '#e8202a';
      ctx.beginPath(); ctx.ellipse(0, -10, 30, 44, 0, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  function cover(ctx, w, h, t) {
    ctx.save(); ctx.scale(w / W, h / H);
    drawTable(ctx, t);
    const k = Math.max(0, Math.sin(t * 3));
    for (const s of [-1, 1]) drawHand(ctx, CX + s * 80, MID - 70 - k * 40, -1, s, 0.3, '#8a4a20', SKIN[1], false);
    for (const s of [-1, 1]) drawHand(ctx, CX + s * 80, MID + 80 - k * 30, 1, s, 0, '#1f6aa0', SKIN[0], true);
    RG.text(ctx, 'EL ÇEKMECE', CX, MID, { size: 76, color: '#fff', glow: '#ff3b3b' });
    if (k > 0.8) RG.text(ctx, 'ŞLAK!', CX + 180, MID, { size: 44, color: '#ffe94a', glow: '#ff3b3b' });
    ctx.restore();
  }

  function create(host) {
    const mode = host.mode || 'b';
    const lv = /^L\d+$/.test(mode) ? +mode.slice(1) : -1;
    const two = mode === '2p';
    const endless = mode === 'sonsuz';
    const bot = lv >= 0 ? LEAGUE[lv] : { n: 'Rakip', slap: 0.27, react: 0.26, flinch: 0.25, feint: 0.35, guess: 0.05 };
    const parts = new RG.Particles();
    // 0 = alttaki (1P), 1 = üstteki (2P / bot)
    const P = [
      { name: two ? '1P' : 'SEN', c: C1, sleeve: '#1f6aa0', skin: SKIN[0], vur: two ? ['KeyW'] : ['KeyW', 'ArrowUp', 'Space'], cek: two ? ['KeyS'] : ['KeyS', 'ArrowDown'], bot: false },
      { name: two ? '2P' : (endless ? 'ANTRENÖR' : bot.n.toLocaleUpperCase('tr')), c: C2, sleeve: two ? '#a0521f' : '#7a2a5a', skin: SKIN[1], vur: ['ArrowUp'], cek: ['ArrowDown'], bot: !two },
    ];
    for (const p of P) Object.assign(p, { score: 0, red: 0, off: 0, offV: 0, pullT: -1, feintT: -1, slapT: -1, early: 0 });
    let att = endless ? 1 : (Math.random() < 0.5 ? 0 : 1);
    let state = 'intro', stT = 0, turnT = 0, shake = 0, msg = null, done = false, earned = 0;
    let slapDur = 0.26, slapHit = false, slapResolved = false;
    const ai = { wait: 0, feints: 0, flinched: false, reactAt: -1 };
    // sonsuz savunma
    let lives = 3, streak = 0, endBot = { slap: 0.34, react: 0, flinch: 0, feint: 0.15, guess: 0 };

    const hitK = (p, ks) => ks.some((k) => host.hit(k)) || (!two && p === P[0] && ks === P[0].vur && host.hit('Tap'));
    function cur() { return endless ? endBot : bot; }

    function newTurn() {
      state = 'aim'; stT = 0; turnT = 0; slapResolved = false; slapHit = false;
      for (const p of P) { p.slapT = -1; p.pullT = -1; p.feintT = -1; }
      ai.wait = RG.rand(0.8, 3.6); ai.feints = 0; ai.flinched = false; ai.reactAt = -1;
    }

    function point(i, why) {
      P[i].score++;
      msg = { txt: why, c: P[i].c, t: 1.3 };
      if (P[i].score >= WIN) return finish();
    }
    function finish() {
      if (done) return; done = true;
      state = 'end'; stT = 0;
      const s = host.load(), upd = { played: (s.played || 0) + 1 };
      if (lv >= 0) {
        const won = P[0].score >= WIN;
        earned = won ? 1 + (P[0].score - P[1].score >= 4 ? 1 : 0) + (P[0].early === 0 ? 1 : 0) : 0;
        const st = (s.st || []).slice(); st[lv] = Math.max(st[lv] || 0, earned); upd.st = st;
        if (won) upd.lv = Math.max(s.lv || 0, Math.min(LEAGUE.length - 1, lv + 1));
        if (won && lv === LEAGUE.length - 1) upd.champ = 1;
      }
      host.save(upd);
      setTimeout(() => host.sfx(two || P[0].score >= WIN ? 'win' : 'lose'), 500);
    }
    function finishEndless() {
      if (done) return; done = true;
      state = 'end'; stT = 0;
      const s = host.load();
      host.save({ played: (s.played || 0) + 1, endless: Math.max(s.endless || 0, streak) });
      earned = s.endless || 0;
      host.sfx('lose');
    }

    function startSlap(i) {
      const p = P[i];
      p.slapT = 0; state = 'slap'; stT = 0;
      slapDur = p.bot ? cur().slap : 0.28;
      host.sfx('whoosh');
    }

    function update(dt) {
      parts.update(dt);
      stT += dt;
      shake = Math.max(0, shake - dt * 30);
      if (msg) { msg.t -= dt; if (msg.t <= 0) msg = null; }
      for (const p of P) {
        p.red = Math.max(0, p.red - dt * 0.02);
        if (p.pullT >= 0) p.pullT += dt;
        if (p.feintT >= 0) { p.feintT += dt; if (p.feintT > 0.25) p.feintT = -1; }
        if (p.slapT >= 0) p.slapT += dt;
      }
      const anyKey = () => host.hit('Space') || host.hit('Enter') || host.hit('Tap') || P.some((p) => !p.bot && (hitK(p, p.vur) || hitK(p, p.cek)));
      if (state === 'end') {
        if (stT > 1.5 && anyKey()) {
          if (lv >= 0 && P[0].score >= WIN && lv < LEAGUE.length - 1) host.setMode('L' + (lv + 1));
          else host.setMode(mode);
        }
        return;
      }
      if (state === 'intro') {
        if (stT > 1.6) newTurn();
        return;
      }
      if (state === 'pause') { if (stT > 1.1) newTurn(); return; }

      const A = P[att], D = P[1 - att];
      // ---- savunanın girdisi ----
      let dPull = false;
      if (D.bot) {
        if (state === 'slap' && ai.reactAt < 0) ai.reactAt = (endless ? endBot.react : bot.react) * RG.rand(0.85, 1.2);
        if (state === 'slap' && ai.reactAt >= 0 && A.slapT >= ai.reactAt && D.pullT < 0) dPull = true;
        if (state === 'aim' && A.feintT > 0.05 && !ai.flinched) { ai.flinched = true; if (Math.random() < bot.flinch) dPull = true; }
        if (state === 'aim' && turnT > 0.7 && Math.random() < bot.guess * dt) dPull = true;
      } else if (hitK(D, D.cek)) dPull = true;
      if (dPull && D.pullT < 0) {
        D.pullT = 0; host.sfx('flip');
        if (state === 'aim') {
          // erken çekme cezası
          D.early++;
          host.sfx('lose');
          if (endless) { lives--; streak = Math.max(0, streak); msg = { txt: 'ERKEN! -1 can', c: '#ff5a4a', t: 1.2 }; state = 'pause'; stT = 0; if (lives <= 0) finishEndless(); return; }
          point(att, D.name + ' ERKEN ÇEKTİ!');
          if (!done) { state = 'pause'; stT = 0; }
          return;
        }
      }

      if (state === 'aim') {
        turnT += dt;
        // ---- saldıranın girdisi ----
        let doSlap = false, doFeint = false;
        if (A.bot) {
          const b = cur();
          ai.wait -= dt;
          if (ai.wait <= 0) {
            if (ai.feints < 3 && Math.random() < b.feint) { doFeint = true; ai.feints++; ai.wait = RG.rand(0.4, 1.6); ai.flinched = false; }
            else doSlap = true;
          }
        } else if (turnT > 0.4) {
          if (hitK(A, A.vur)) doSlap = true;
          else if (hitK(A, A.cek) && A.feintT < 0) doFeint = true;
        }
        if (doFeint) { A.feintT = 0; host.sfx('tick'); }
        if (doSlap) return startSlap(att);
        if (turnT > TURN_T && !endless) {
          msg = { txt: 'SÜRE DOLDU • SIRA DEĞİŞTİ', c: '#fff', t: 1.2 };
          att = 1 - att; state = 'pause'; stT = 0; host.sfx('door');
        }
        return;
      }
      if (state === 'slap') {
        // temas anında karar
        if (!slapResolved && A.slapT >= slapDur) {
          slapResolved = true;
          const dodged = D.pullT >= 0.05; // el yeterince geri çekilmiş olmalı
          if (dodged) {
            host.sfx('whoosh'); shake = 3;
            if (endless) {
              streak++; msg = { txt: 'KAÇTIN! Seri ' + streak, c: '#39ff88', t: 1 };
              endBot.slap = Math.max(0.2, 0.34 - streak * 0.006); endBot.feint = Math.min(0.65, 0.15 + streak * 0.02);
              host.sfx('coin'); state = 'pause'; stT = 0; return;
            }
            point(1 - att, 'KAÇTI! ' + D.name + ' +1');
            att = 1 - att;
          } else {
            slapHit = true;
            D.red = Math.min(1, D.red + 0.18); shake = 12;
            slapSound(1); host.sfx('hit');
            const hy = att === 0 ? MID - 90 : MID + 90;
            parts.burst(CX, hy, { n: 26, color: ['#ffe94a', '#ff5a4a', '#fff'], speed: 320, life: 0.5 });
            if (endless) { lives--; msg = { txt: 'ŞLAK! -1 can', c: '#ff5a4a', t: 1.1 }; state = 'pause'; stT = 0; if (lives <= 0) finishEndless(); return; }
            point(att, 'ŞLAK! ' + A.name + ' +1');
          }
          if (!done) { state = 'pause'; stT = -0.2; }
        }
      }
    }

    // el konumları: 0 = normal, +x = rakibe doğru
    function handOffset(p, i) {
      let o = 0;
      const isA = i === att;
      if (p.slapT >= 0) {
        const k = p.slapT / slapDur;
        o = k < 1 ? Math.pow(k, 2.2) * 150 : (slapHit ? 150 - Math.min(150, (k - 1) * 300) : 150 + Math.min(50, (k - 1) * 250) - Math.max(0, (k - 1.3) * 400));
        o = Math.max(0, o);
      }
      if (p.feintT >= 0) o = Math.sin(Math.min(1, p.feintT / 0.25) * Math.PI) * 28;
      if (p.pullT >= 0) {
        const k = p.pullT;
        o = k < 0.1 ? -k / 0.1 * 150 : k < 0.7 ? -150 : -150 + Math.min(150, (k - 0.7) * 400);
      }
      if (!isA && state === 'aim') o += Math.sin(performance.now() / 300 + i) * 2;
      return o;
    }

    function draw(ctx) {
      const t = performance.now() / 1000;
      ctx.save();
      if (shake > 0) ctx.translate(RG.rand(-shake, shake), RG.rand(-shake, shake));
      drawTable(ctx, t);
      // savunan elleri üstte, saldıranın avuçları yukarı bakar
      const o0 = handOffset(P[0], 0), o1 = handOffset(P[1], 1);
      const base0 = MID + 100, base1 = MID - 100;
      const draw0 = () => { for (const s of [-1, 1]) drawHand(ctx, CX + s * 78, base0 - o0, 1, s, P[0].red, P[0].sleeve, P[0].skin, att === 0); };
      const draw1 = () => { for (const s of [-1, 1]) drawHand(ctx, CX + s * 78, base1 + o1, -1, -s, P[1].red, P[1].sleeve, P[1].skin, att === 1); };
      // saldıran vururken üstte görünür
      if (state === 'slap' || (P[att].slapT >= 0)) { if (att === 0) { draw1(); draw0(); } else { draw0(); draw1(); } }
      else { if (att === 0) { draw0(); draw1(); } else { draw1(); draw0(); } }
      parts.draw(ctx);
      if (slapHit && state === 'pause' && stT < 0.7) {
        ctx.save(); ctx.translate(CX + 250, att === 0 ? MID - 90 : MID + 90); ctx.rotate(-0.2); ctx.scale(1 + Math.max(0, 0.3 - stT), 1 + Math.max(0, 0.3 - stT));
        RG.text(ctx, 'ŞLAK!', 0, 0, { size: 56, color: '#ffe94a', glow: '#ff3b3b' }); ctx.restore();
      }
      ctx.restore();

      // skor kenarları
      const panel = (i, y) => {
        const p = P[i];
        ctx.fillStyle = 'rgba(10,5,2,.8)'; ctx.fillRect(8, y - 34, 96, 68);
        ctx.strokeStyle = p.c; ctx.lineWidth = 2; ctx.strokeRect(8, y - 34, 96, 68);
        RG.text(ctx, p.name.length > 10 ? p.name.slice(0, 10) : p.name, 56, y - 18, { size: 11, color: p.c, shadow: false });
        RG.text(ctx, endless ? (i === 0 ? '♥'.repeat(Math.max(0, lives)) : '') : String(p.score), 56, y + 10, { size: endless ? 20 : 32, color: '#fff' });
        if (!endless) RG.text(ctx, '/ ' + WIN, 88, y + 22, { size: 10, color: '#aaa', shadow: false });
        if (i === att && !done) RG.text(ctx, 'SALDIRAN', 56, y + (i === 0 ? 46 : -46), { size: 12, color: '#ffe94a' });
        else if (!done) RG.text(ctx, 'SAVUNAN', 56, y + (i === 0 ? 46 : -46), { size: 12, color: '#9fe0ff' });
      };
      panel(1, 110); panel(0, H - 110);
      if (endless) RG.text(ctx, 'SONSUZ SAVUNMA • Seri: ' + streak, W - 150, 24, { size: 14, color: '#39ff88' });
      if (lv >= 0) RG.text(ctx, 'MAHALLE LİGİ ' + (lv + 1) + '/10', W - 120, 24, { size: 12, color: '#ffd27a' });
      // tuş ipuçları
      if (!P[0].bot) RG.text(ctx, two ? 'W vur • S çek' : 'W/↑ vur • S/↓ çek/çalım', W - 120, H - 20, { size: 11, color: '#ccc', shadow: false });
      if (two) RG.text(ctx, '↑ vur • ↓ çek', W - 120, 46, { size: 11, color: '#ccc', shadow: false });
      // süre çubuğu
      if (state === 'aim' && !endless) {
        const k = Math.max(0, 1 - turnT / TURN_T);
        const y = att === 0 ? H - 26 : 18;
        ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(CX - 150, y, 300, 8);
        ctx.fillStyle = k < 0.3 ? '#ff5a4a' : P[att].c; ctx.fillRect(CX - 150, y, 300 * k, 8);
      }
      if (state === 'intro') {
        RG.text(ctx, P[att].name + ' BAŞLIYOR', CX, MID - 10, { size: 36, color: P[att].c, glow: '#000' });
        RG.text(ctx, endless ? 'Elini zamanında çek. 3 can.' : 'Vuruş gelmeden çekersen ceza!', CX, MID + 30, { size: 16, color: '#fff' });
      }
      if (msg) {
        ctx.fillStyle = 'rgba(10,5,2,.72)'; ctx.fillRect(130, MID - 26, W - 260, 52);
        RG.text(ctx, msg.txt, CX, MID, { size: 28, color: msg.c, glow: '#000' });
      }
      if (state === 'end' && stT > 0.4) {
        ctx.fillStyle = 'rgba(0,0,0,.78)'; ctx.fillRect(0, 160, W, 220);
        if (endless) {
          RG.text(ctx, 'ANTRENMAN BİTTİ', CX, 200, { size: 22, color: '#ddd' });
          RG.text(ctx, 'SERİ: ' + streak, CX, 250, { size: 52, color: '#39ff88', glow: '#39ff88' });
          RG.text(ctx, 'Rekor: ' + Math.max(earned, streak), CX, 298, { size: 18, color: '#fff' });
        } else {
          const p1 = P[0].score >= WIN;
          RG.text(ctx, 'MAÇ BİTTİ  ' + P[0].score + ' - ' + P[1].score, CX, 195, { size: 20, color: '#ddd' });
          RG.text(ctx, two ? (p1 ? '1P' : '2P') + ' KAZANDI!' : p1 ? 'ELLERİN ÇELİK GİBİ!' : P[1].name + ' KAZANDI', CX, 245, { size: 40, color: p1 ? C1 : C2, glow: '#fff' });
          if (lv >= 0) {
            RG.text(ctx, stars(earned), CX, 292, { size: 32, color: '#ffe94a', glow: '#ffe94a' });
            RG.text(ctx, '★ Kazan   ★ 4+ fark at   ★ Hiç erken çekme', CX, 325, { size: 12, color: '#ccc' });
          }
        }
        if (stT > 1.5) RG.text(ctx, lv >= 0 && P[0].score >= WIN && lv < LEAGUE.length - 1 ? 'Bir tuşa bas: Sıradaki rakip' : 'Bir tuşa bas: Tekrar', CX, 358, { size: 14, color: '#00f0ff' });
      }
    }
    return { update, draw };
  }

  Portal.register('el-cekmece', {
    controls: [['W / S', '1P vur / çek'], ['↑ / ↓', '2P vur / çek'], ['Saldırırken çek', 'Çalım']],
    touch(mode) {
      if (mode === '2p') return {
        tap: false, leftTitle: '1P (alt)', rightTitle: '2P (üst)',
        left: [[{ col: [{ k: 'KeyW', l: 'VUR', big: true, c: C1 }, { k: 'KeyS', l: 'ÇEK', big: true, c: '#9fe0ff' }] }]],
        right: [[{ col: [{ k: 'ArrowUp', l: 'VUR', big: true, c: C2 }, { k: 'ArrowDown', l: 'ÇEK', big: true, c: '#ffd9a0' }] }]],
      };
      return { tap: 'Tap', left: [[{ k: 'KeyS', l: 'ÇEK', big: true, c: '#9fe0ff' }]], right: [[{ k: 'KeyW', l: 'VUR', big: true, c: '#ff5a4a' }]] };
    },
    modes(s) {
      const st = s.st || [], open = s.lv || 0;
      return [
        { id: '2p', label: '2 Oyuncu', sub: 'W/S ve ↑/↓' },
        { id: 'b', label: 'Bota Karşı', sub: '7 puan alan kazanır' },
        { id: 'sonsuz', label: 'Sonsuz Savunma', sub: s.endless ? 'Rekor seri ' + s.endless : 'Hızlanan vuruşlar, 3 can' },
      ].concat(LEAGUE.map((o, i) => ({ id: 'L' + i, label: 'Lig ' + (i + 1) + ': ' + o.n, sub: i <= open ? stars(st[i] || 0) : 'Önceki rakibi yen', locked: i > open })));
    },
    stat(s) {
      if (!s.played) return '';
      const tot = (s.st || []).reduce((a, b) => a + (b || 0), 0);
      return (s.champ ? '🏆 ' : '') + 'Lig ★' + tot + '/30' + (s.endless ? ' • Seri ' + s.endless : '');
    },
    cover, create,
  });
})();
