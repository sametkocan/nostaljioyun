/* ==========================================================
   BUZ KIRMA: DÜŞEN ZEMİN  (2-4 kişilik aynı klavye parti oyunu)
   Altıgen karolardan oluşan katlı arena. Bastığın karo çatlar ve
   kısa süre sonra çöker. Düşen bir alt kata iner; en alt kattan düşen elenir.
   Son ayakta kalan turu alır, 3 tur alan maçı kazanır.
   Tuşlar: 1P WASD + Space • 2P Oklar + Enter • 3P IJKL + O • 4P Num 8456 + Num0 (ya da TFGH + Y)
   Aksiyon tuşu: zıpla (bir karo üstünden atla, çatlatmadan geç).
   ========================================================== */
(function () {
  'use strict';
  const W = 960, H = 540, CX = 480, CY = 292, PR = 11, WIN = 3, S3 = Math.sqrt(3);
  const COLORS = ['#00e5ff', '#ff3bb0', '#ffe94a', '#39ff88'];
  const PK = [
    { u: ['KeyW'], d: ['KeyS'], l: ['KeyA'], r: ['KeyD'], a: ['Space', 'KeyE'] },
    { u: ['ArrowUp'], d: ['ArrowDown'], l: ['ArrowLeft'], r: ['ArrowRight'], a: ['Enter', 'ShiftRight'] },
    { u: ['KeyI'], d: ['KeyK'], l: ['KeyJ'], r: ['KeyL'], a: ['KeyO', 'KeyU'] },
    { u: ['Numpad8', 'KeyT'], d: ['Numpad5', 'Numpad2', 'KeyG'], l: ['Numpad4', 'KeyF'], r: ['Numpad6', 'KeyH'], a: ['Numpad0', 'KeyY'] },
  ];
  const KEYNAMES = ['WASD', 'Oklar', 'IJKL', 'Num'];
  const LAYER_COL = [['#bfeaff', '#5fb8e8'], ['#d6b8ff', '#8a5fd8'], ['#ffc89a', '#e0783a']];
  // Arenalar: n = altıgen yarıçapı (halka), hr = karo boyu, L = kat sayısı, delay = çökme süresi
  const ARENAS = [
    { n: 'Klasik Buz Gölü', R: 6, hr: 21, L: 2, delay: 1.0, fr: 9 },
    { n: 'Üç Katlı Kule', R: 5, hr: 23, L: 3, delay: 1.0, fr: 9 },
    { n: 'Kaygan Göl', R: 6, hr: 21, L: 2, delay: 1.0, fr: 1.6, ice: true },
    { n: 'Halka Adalar', R: 7, hr: 19, L: 2, delay: 1.0, fr: 9, shape: 'ring' },
    { n: 'Hızlı Çatlak', R: 6, hr: 21, L: 2, delay: 0.6, fr: 9 },
    { n: 'Yıldız Platform', R: 7, hr: 19, L: 3, delay: 0.9, fr: 9, shape: 'star' },
  ];
  const TOUR = [
    { n: 'Donmuş Gölet', b: 1, s: 0.2 }, { n: 'Kayak Köyü', b: 1, s: 0.35 }, { n: 'Üçlü Kayma', b: 2, s: 0.3 },
    { n: 'Buz Sarayı', b: 1, s: 0.55 }, { n: 'Kalabalık Göl', b: 3, s: 0.4 }, { n: 'Kutup Finali', b: 2, s: 0.55 },
    { n: 'Penguen Ustası', b: 1, s: 0.78 }, { n: 'Dörtlü Çöküş', b: 3, s: 0.6 }, { n: 'Buzul Sınavı', b: 2, s: 0.8 },
    { n: 'Buz Kralı', b: 3, s: 0.92 },
  ];
  const MODES = {
    b1: { h: 1, b: 1 }, b3: { h: 1, b: 3 }, '2p': { h: 2, b: 0 }, '2pb': { h: 2, b: 2 },
    '3p': { h: 3, b: 0 }, '3pb': { h: 3, b: 1 }, '4p': { h: 4, b: 0 },
  };
  const stars = (n) => '★★★'.slice(0, n) + '☆☆☆'.slice(0, 3 - n);
  const anyDown = (host, ks) => ks.some((k) => host.down(k));
  const anyHit = (host, ks) => ks.some((k) => host.hit(k));

  // ---- altıgen yardımcıları (sivri tepeli, eksenel koordinat) ----
  function inShape(ar, q, r) {
    const s = -q - r, d = Math.max(Math.abs(q), Math.abs(r), Math.abs(s));
    if (d > ar.R) return false;
    if (ar.shape === 'ring') return d >= 2 || d === 0;
    if (ar.shape === 'star') {
      if (d <= 3) return true;
      const m = Math.min(Math.abs(q), Math.abs(r), Math.abs(s));
      return m <= 1;
    }
    return true;
  }
  const hx = (ar, q, r) => CX + ar.hr * S3 * (q + r / 2);
  const hy = (ar, q, r) => CY + ar.hr * 1.5 * r;
  function pixToHex(ar, x, y) {
    const dx = x - CX, dy = y - CY;
    let q = (S3 / 3 * dx - dy / 3) / ar.hr, r = (2 / 3 * dy) / ar.hr, s = -q - r;
    let rq = Math.round(q), rr = Math.round(r), rs = Math.round(s);
    const dq = Math.abs(rq - q), dr = Math.abs(rr - r), ds = Math.abs(rs - s);
    if (dq > dr && dq > ds) rq = -rr - rs; else if (dr > ds) rr = -rq - rs;
    return rq + ',' + rr;
  }
  function buildLayers(ar) {
    const layers = [];
    for (let l = 0; l < ar.L; l++) {
      const m = new Map();
      for (let q = -ar.R; q <= ar.R; q++) for (let r = -ar.R; r <= ar.R; r++) {
        if (!inShape(ar, q, r)) continue;
        m.set(q + ',' + r, { q, r, x: hx(ar, q, r), y: hy(ar, q, r), crack: -1, gone: false, fallT: 0 });
      }
      layers.push(m);
    }
    return layers;
  }
  function hexPath(ctx, x, y, r) {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = Math.PI / 6 + i * Math.PI / 3;
      const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
      if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    }
    ctx.closePath();
  }
  function drawBg(ctx, t) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#060a1c'); g.addColorStop(1, '#02030a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // derinlik: aşağıda soğuk su
    ctx.fillStyle = 'rgba(30,80,160,.10)';
    for (let i = 0; i < 6; i++) {
      ctx.beginPath(); ctx.ellipse(CX, CY + 30, 420 - i * 50 + Math.sin(t + i) * 6, 230 - i * 28, 0, 0, 7); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,.5)';
    for (let i = 0; i < 40; i++) {
      const x = (i * 197 + t * 8 * (1 + i % 3)) % W, y = (i * 83 + t * 20 * (1 + i % 2)) % H;
      ctx.fillRect(x, y, 2, 2);
    }
  }
  function drawLayers(ctx, ar, layers, t) {
    for (let l = layers.length - 1; l >= 0; l--) {
      const col = LAYER_COL[l % LAYER_COL.length], dim = l > 0;
      for (const tl of layers[l].values()) {
        if (tl.gone && tl.fallT >= 1) continue;
        let x = tl.x, y = tl.y, rr = ar.hr - 1.5, a = 1;
        if (tl.gone) { y += tl.fallT * 40; rr *= 1 - tl.fallT * 0.5; a = 1 - tl.fallT; }
        else if (tl.crack >= 0) { const k = 1 - tl.crack / ar.delay; x += Math.sin(t * 60 + tl.q) * k * 2; y += Math.cos(t * 55 + tl.r) * k * 2; }
        ctx.globalAlpha = a * (dim ? 0.75 : 1);
        // kalınlık (yan yüz)
        ctx.fillStyle = col[1]; hexPath(ctx, x, y + 5, rr); ctx.fill();
        let top = col[0];
        if (tl.crack >= 0 && !tl.gone) {
          const k = 1 - tl.crack / ar.delay;
          top = k > 0.6 ? '#ff7a7a' : k > 0.3 ? '#ffd27a' : '#ffffff';
        }
        ctx.fillStyle = top; hexPath(ctx, x, y, rr); ctx.fill();
        if (dim) { ctx.fillStyle = 'rgba(10,5,30,' + (0.25 + 0.1 * l) + ')'; hexPath(ctx, x, y, rr); ctx.fill(); }
        if (ar.ice && !dim) { ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x - rr * 0.4, y - rr * 0.2); ctx.lineTo(x + rr * 0.1, y - rr * 0.5); ctx.stroke(); }
        if (tl.crack >= 0 && !tl.gone) {
          const k = 1 - tl.crack / ar.delay;
          ctx.strokeStyle = 'rgba(40,20,60,.8)'; ctx.lineWidth = 1.5; ctx.beginPath();
          ctx.moveTo(x - rr * 0.6 * k, y - rr * 0.3); ctx.lineTo(x, y + rr * 0.1); ctx.lineTo(x + rr * 0.5 * k, y - rr * 0.5 * k);
          ctx.moveTo(x, y + rr * 0.1); ctx.lineTo(x + rr * 0.2, y + rr * 0.7 * k);
          ctx.stroke();
        }
      }
    }
    ctx.globalAlpha = 1;
  }
  function drawPenguin(ctx, p, t, ghost) {
    if (p.fall >= 1) return;
    const hop = p.hopT > 0 ? Math.sin((1 - p.hopT / 0.45) * Math.PI) * 14 : 0;
    const s = (1 - p.fall * 0.8) * (1 + hop / 60);
    ctx.save(); ctx.translate(p.x, p.y + p.fall * 30);
    ctx.globalAlpha = (1 - p.fall) * (ghost ? 0.45 : 1);
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(0, 4, PR * s, PR * 0.5 * s, 0, 0, 7); ctx.fill();
    ctx.translate(0, -hop); ctx.scale(s, s);
    const wob = Math.sin(p.walk) * 0.15;
    ctx.rotate(wob);
    ctx.fillStyle = '#1a1a2e'; ctx.beginPath(); ctx.ellipse(0, -8, PR, PR * 1.25, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#f4f4ff'; ctx.beginPath(); ctx.ellipse(0, -6, PR * 0.62, PR * 0.95, 0, 0, 7); ctx.fill();
    ctx.fillStyle = p.c; ctx.fillRect(-PR, -17, PR * 2, 4); // atkı
    ctx.fillStyle = '#ffb020'; ctx.beginPath(); ctx.moveTo(p.fx * 9 - 3, -14); ctx.lineTo(p.fx * 9 + 5 * Math.sign(p.fx || 1), -12); ctx.lineTo(p.fx * 9 - 3, -10); ctx.fill();
    ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(p.fx * 4 - 3, -15, 1.6, 0, 7); ctx.arc(p.fx * 4 + 3, -15, 1.6, 0, 7); ctx.fill();
    if (RG.cbMode) RG.cbMark(ctx, p.i, 0, -4, 5, '#000');
    ctx.restore();
    if (!ghost) RG.text(ctx, p.label, p.x, p.y - 34 - hop, { size: 11, color: p.c, shadow: true });
  }

  function cover(ctx, w, h, t) {
    ctx.save(); ctx.scale(w / W, h / H);
    drawBg(ctx, t);
    const ar = ARENAS[0], ly = buildLayers(ar);
    let k = 0;
    for (const tl of ly[0].values()) { k++; if ((k * 7) % 11 === 0) tl.gone = true, tl.fallT = 1; else if ((k * 5) % 13 === 0) tl.crack = ((t * 0.7 + k) % 1); }
    drawLayers(ctx, ar, ly, t);
    const P = [[-90, -40], [70, 60], [140, -90], [-40, 110]];
    P.forEach((q, i) => drawPenguin(ctx, { x: CX + q[0] + Math.sin(t * 2 + i) * 20, y: CY + q[1], c: COLORS[i], label: (i + 1) + 'P', fall: 0, hopT: 0, walk: t * 10 + i, fx: i % 2 ? -1 : 1, i }, t));
    RG.text(ctx, 'BUZ KIRMA', CX, 60, { size: 58, color: '#fff', glow: '#00e5ff' });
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
        x: 0, y: 0, vx: 0, vy: 0, fx: 1, walk: 0, layer: 0, hopT: 0, hopCd: 0, dropT: 0, out: false, fall: 0, wins: 0, droppedOnce: false,
        ai: { t: 0, a: 0, mx: 0, my: 0 } });
    }
    let round = 0, state = 'intro', stT = 0, ar = ARENAS[0], layers = [], roundT = 0, matchT = 0, roundWinner = -1, shake = 0;
    let done = false, earned = 0, lostRound = false, champ = -1, cleanWin = false;
    const order = [0, 1, 2, 3, 4, 5].sort(() => Math.random() - 0.5);
    order.unshift(order.splice(order.indexOf(0), 1)[0]);

    function setupRound() {
      ar = ARENAS[order[round % order.length]];
      layers = buildLayers(ar);
      roundT = 0;
      for (let k = 0; k < n; k++) {
        const p = pl[k];
        const ang = n === 2 ? (k ? 0 : Math.PI) : Math.PI + k * Math.PI * 2 / n + 0.3;
        const rad = ar.hr * (ar.R - 1.5) * 1.4;
        p.x = CX + Math.cos(ang) * rad * 0.8; p.y = CY + Math.sin(ang) * rad * 0.62;
        // en yakın karoya oturt
        let t0 = null, bd = 1e9;
        for (const tl of layers[0].values()) { const d = RG.dist(tl.x, tl.y, p.x, p.y); if (d < bd) { bd = d; t0 = tl; } }
        if (t0) { p.x = t0.x; p.y = t0.y; }
        p.vx = p.vy = 0; p.layer = 0; p.hopT = 0; p.hopCd = 0; p.dropT = 0; p.out = false; p.fall = 0; p.droppedOnce = false;
        p.fx = Math.cos(ang) > 0 ? -1 : 1; p.ai.t = 0;
      }
      state = 'intro'; stT = 0;
    }
    setupRound();

    const tileAt = (l, x, y) => { const tl = layers[l] && layers[l].get(pixToHex(ar, x, y)); return tl && !tl.gone ? tl : null; };

    // Bot: 16 yönü tarar, ileriye doğru sağlam karo sayısını puanlar
    function botThink(p, dt) {
      const ai = p.ai, s = cfg.s;
      ai.t -= dt;
      if (ai.t <= 0) {
        ai.t = 0.08 + (1 - s) * 0.22 + Math.random() * 0.06;
        const dirs = s > 0.5 ? 16 : 10, look = 3 + Math.round(s * 3);
        // sağlam karoların ağırlık merkezi
        let sx = 0, sy = 0, c = 0;
        for (const tl of layers[p.layer].values()) if (!tl.gone && tl.crack < 0) { sx += tl.x; sy += tl.y; c++; }
        const gx = c ? sx / c : CX, gy = c ? sy / c : CY;
        const ga = Math.atan2(gy - p.y, gx - p.x);
        let best = 0, bs = -1e9, bestHop = false;
        for (let d = 0; d < dirs; d++) {
          const a = d * Math.PI * 2 / dirs;
          let sc = 0, hopWorth = false;
          for (let st = 1; st <= look; st++) {
            const x = p.x + Math.cos(a) * st * ar.hr * 0.95, y = p.y + Math.sin(a) * st * ar.hr * 0.95;
            const tl = layers[p.layer].get(pixToHex(ar, x, y));
            const w = 1 / st;
            if (!tl || tl.gone) {
              if (st === 1) {
                // bir sonraki sağlamsa zıplanabilir
                const x2 = p.x + Math.cos(a) * 2.2 * ar.hr, y2 = p.y + Math.sin(a) * 2.2 * ar.hr;
                const t2 = tileAt(p.layer, x2, y2);
                if (t2 && t2.crack < 0 && p.hopCd <= 0 && s > 0.35) { sc += 0.4; hopWorth = true; continue; }
                sc -= 6; break;
              }
              sc -= 2 * w; break;
            }
            sc += tl.crack < 0 ? 1.2 * w : 0.25 * w * (tl.crack / ar.delay);
          }
          sc += Math.cos(a - ga) * (0.5 + s * 0.4) * Math.min(1, RG.dist(p.x, p.y, gx, gy) / 120);
          sc += Math.cos(a - ai.a) * 0.35; // yön değiştirmeyi sevme
          for (const o of pl) if (o !== p && !o.out && o.layer === p.layer) {
            const od = RG.dist(p.x, p.y, o.x, o.y);
            if (od < 70) sc -= Math.cos(a - Math.atan2(o.y - p.y, o.x - p.x)) * 0.3 * (1 - od / 70);
          }
          sc += (Math.random() - 0.5) * (1 - s) * 1.6;
          if (sc > bs) { bs = sc; best = a; bestHop = hopWorth; }
        }
        ai.a = best; ai.hop = bestHop;
        ai.mx = Math.cos(best); ai.my = Math.sin(best);
      }
      const hop = ai.hop && !tileAt(p.layer, p.x + ai.mx * ar.hr * 0.9, p.y + ai.my * ar.hr * 0.9);
      if (hop) ai.hop = false;
      return { x: ai.mx, y: ai.my, hop };
    }

    function input(p) {
      if (!p.human) return null;
      const st = host.stick ? host.stick(p.k.u[0]) : null;
      let x = (anyDown(host, p.k.r) ? 1 : 0) - (anyDown(host, p.k.l) ? 1 : 0);
      let y = (anyDown(host, p.k.d) ? 1 : 0) - (anyDown(host, p.k.u) ? 1 : 0);
      if (st) { x = st.x; y = st.y; }
      const hop = anyHit(host, p.k.a);
      return { x, y, hop };
    }

    function finishRound(winner) {
      state = 'roundEnd'; stT = 0; roundWinner = winner;
      if (winner >= 0) {
        pl[winner].wins++;
        host.sfx('coin');
        if (tour >= 0 && winner === 0 && !pl[0].droppedOnce) cleanWin = true;
        if (tour >= 0 && winner !== 0) lostRound = true;
        if (pl[winner].wins >= WIN) { champ = winner; return finishMatch(); }
      } else { host.sfx('lose'); if (tour >= 0) lostRound = true; }
    }
    function finishMatch() {
      state = 'end'; stT = 0;
      if (done) return; done = true;
      host.sfx('whistle');
      const s = host.load();
      const upd = { played: (s.played || 0) + 1, rounds: (s.rounds || 0) + pl.filter((p) => p.human).reduce((a, p) => a + p.wins, 0) };
      if (tour >= 0) {
        const won = champ === 0;
        earned = won ? 1 + (!lostRound ? 1 : 0) + (cleanWin ? 1 : 0) : 0;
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
      // çöken karolar her durumda animasyonla düşer
      for (const L of layers) for (const tl of L.values()) {
        if (tl.gone) { if (tl.fallT < 1) tl.fallT = Math.min(1, tl.fallT + dt * 2.5); continue; }
        if (tl.crack >= 0 && state === 'play') {
          tl.crack -= dt;
          if (tl.crack <= 0) {
            tl.gone = true; tl.fallT = 0;
            if (Math.random() < 0.35) parts.burst(tl.x, tl.y, { n: 4, color: ['#fff', '#bfeaff'], speed: 70, life: 0.4 });
            if (Math.random() < 0.15) host.sfx('tick');
          }
        }
      }
      const anyKey = () => host.hit('Space') || host.hit('Enter') || host.hit('Tap') || PK.slice(0, cfg.h).some((k) => anyHit(host, k.a));
      if (state === 'end') {
        for (const p of pl) if (p.out) p.fall = Math.min(1, p.fall + dt * 1.5);
        if (stT > 1.5 && anyKey()) {
          if (tour >= 0 && champ === 0 && tour < TOUR.length - 1) host.setMode('T' + (tour + 1));
          else host.setMode(mode);
        }
        return;
      }
      if (state === 'roundEnd') {
        for (const p of pl) if (p.out) p.fall = Math.min(1, p.fall + dt * 1.5);
        if (stT > 2.2) { round++; setupRound(); }
        return;
      }
      if (state === 'intro') { if (stT > 1.8) { state = 'play'; host.sfx('whistle'); } return; }
      roundT += dt; matchT += dt;
      // uzun süren turlarda karolar kendiliğinden çatlamaya başlar (kenardan içe)
      if (roundT > 35) {
        const lim = ar.R - Math.floor((roundT - 35) / 3);
        for (const L of layers) for (const tl of L.values()) {
          const d = Math.max(Math.abs(tl.q), Math.abs(tl.r), Math.abs(tl.q + tl.r));
          if (!tl.gone && tl.crack < 0 && d > lim) tl.crack = ar.delay;
        }
      }
      for (const p of pl) {
        if (p.out) { p.fall = Math.min(1, p.fall + dt * 1.5); continue; }
        p.hopCd = Math.max(0, p.hopCd - dt);
        // alt kata düşüş animasyonu
        if (p.dropT > 0) {
          p.dropT -= dt;
          p.fall = Math.min(0.6, p.fall + dt * 2);
          if (p.dropT <= 0) {
            p.fall = 0;
            p.layer++;
            if (!tileAt(p.layer, p.x, p.y)) {
              // altında da karo yoksa düşmeye devam
              if (p.layer < ar.L - 1) { p.dropT = 0.35; }
              else eliminate(p);
            } else { host.sfx('bounce'); shake = Math.max(shake, 3); }
          }
          continue;
        }
        const inp = p.human ? input(p) : botThink(p, dt);
        let mx = inp.x, my = inp.y;
        const ml = Math.hypot(mx, my);
        if (ml > 1) { mx /= ml; my /= ml; }
        if (inp.hop && p.hopCd <= 0 && p.hopT <= 0) { p.hopT = 0.45; p.hopCd = 1.6; host.sfx('jump'); }
        const sp = 175, acc = ar.ice ? 380 : 1500;
        p.vx += (mx * sp - p.vx) * Math.min(1, acc / sp * dt) ;
        p.vy += (my * sp - p.vy) * Math.min(1, acc / sp * dt);
        if (ml < 0.1) { const f = Math.exp(-ar.fr * dt); p.vx *= f; p.vy *= f; }
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (Math.abs(p.vx) > 5) p.fx = Math.sign(p.vx);
        if (Math.hypot(p.vx, p.vy) > 20) p.walk += dt * 14;
        // ekran sınırı
        p.x = RG.clamp(p.x, 10, W - 10); p.y = RG.clamp(p.y, 40, H - 6);
        if (p.hopT > 0) { p.hopT -= dt; if (p.hopT <= 0) host.sfx('bounce'); continue; }
        const tl = tileAt(p.layer, p.x, p.y);
        if (tl) { if (tl.crack < 0) tl.crack = ar.delay; }
        else {
          // ayağının altında karo yok: düş
          p.droppedOnce = true;
          if (p.layer < ar.L - 1) { p.dropT = 0.35; host.sfx('whoosh'); parts.burst(p.x, p.y, { n: 8, color: [p.c, '#bfeaff'], speed: 120, life: 0.4 }); }
          else eliminate(p);
        }
      }
      // oyuncular aynı kattaysa birbirini iter
      for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) {
        const A = pl[a], B = pl[b];
        if (A.out || B.out || A.layer !== B.layer || A.dropT > 0 || B.dropT > 0 || A.hopT > 0 || B.hopT > 0) continue;
        const dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy), md = PR * 2;
        if (d < md && d > 0) {
          const nx = dx / d, ny = dy / d, pen = md - d;
          A.x -= nx * pen / 2; A.y -= ny * pen / 2; B.x += nx * pen / 2; B.y += ny * pen / 2;
          const vn = (B.vx - A.vx) * nx + (B.vy - A.vy) * ny;
          if (vn < 0) { A.vx += nx * vn * 0.9; A.vy += ny * vn * 0.9; B.vx -= nx * vn * 0.9; B.vy -= ny * vn * 0.9; if (-vn > 120) host.sfx('hit'); }
        }
      }
      const alive = pl.filter((p) => !p.out);
      if (alive.length <= 1) finishRound(alive.length ? alive[0].i : -1);
    }
    function eliminate(p) {
      p.out = true; p.fall = 0; shake = 8; host.sfx('die');
      parts.burst(p.x, p.y, { n: 26, color: [p.c, '#bfeaff', '#fff'], speed: 220, life: 0.8 });
    }

    function draw(ctx) {
      const t = performance.now() / 1000;
      ctx.save();
      if (shake > 0) ctx.translate(RG.rand(-shake, shake), RG.rand(-shake, shake));
      drawBg(ctx, t);
      drawLayers(ctx, ar, layers, t);
      // alttaki kattakiler, üstte karo varsa hayalet gibi görünür
      const sorted = pl.slice().sort((a, b) => b.layer - a.layer || a.y - b.y);
      for (const p of sorted) {
        const covered = p.layer > 0 && [...Array(p.layer).keys()].some((l) => tileAt(l, p.x, p.y));
        drawPenguin(ctx, p, t, covered);
        if (covered && p.fall < 1) RG.text(ctx, p.label, p.x, p.y - 30, { size: 11, color: p.c, shadow: true });
      }
      parts.draw(ctx);
      ctx.restore();
      // skor panelleri
      pl.forEach((p, k) => {
        const x = 14 + k * 124;
        ctx.fillStyle = 'rgba(5,3,15,.82)'; ctx.fillRect(x, 8, 116, 42);
        ctx.strokeStyle = p.c; ctx.lineWidth = 2; ctx.strokeRect(x, 8, 116, 42);
        RG.text(ctx, p.label + (p.human ? ' [' + KEYNAMES[p.i] + ']' : ''), x + 58, 20, { size: 11, color: p.c, shadow: false });
        for (let r = 0; r < WIN; r++) { ctx.fillStyle = r < p.wins ? p.c : 'rgba(255,255,255,.15)'; ctx.beginPath(); ctx.arc(x + 22 + r * 18, 37, 6, 0, 7); ctx.fill(); }
        RG.text(ctx, p.out ? '✖' : 'K' + (p.layer + 1), x + 96, 37, { size: 11, color: p.out ? '#ff5a5a' : '#cfd8ff', shadow: false });
      });
      RG.text(ctx, 'TUR ' + (round + 1) + ' • ' + ar.n, 830, 20, { size: 13, color: '#fff' });
      RG.text(ctx, ar.L + ' kat • çökme ' + ar.delay.toFixed(1) + ' sn', 830, 38, { size: 11, color: '#8fb8ff', shadow: false });
      if (tour >= 0) RG.text(ctx, 'TURNUVA ' + (tour + 1) + '/' + TOUR.length + ': ' + TOUR[tour].n, 830, 54, { size: 11, color: '#8f87bd', shadow: false });
      if (state === 'intro') {
        RG.text(ctx, 'TUR ' + (round + 1), CX, CY - 40, { size: 44, color: '#fff', glow: '#00e5ff' });
        RG.text(ctx, ar.n.toLocaleUpperCase('tr') + (ar.ice ? ' • KAYGAN!' : ar.delay < 1 ? ' • KAROLAR HIZLI ÇÖKER' : ''), CX, CY + 8, { size: 18, color: '#ffe94a' });
        if (round === 0) RG.text(ctx, 'Durmadan koş! Bastığın karo çöker • Aksiyon tuşu: zıpla', CX, CY + 40, { size: 14, color: '#fff' });
      }
      if (state === 'roundEnd') {
        const w = roundWinner >= 0 ? pl[roundWinner] : null;
        RG.text(ctx, w ? w.label + ' TURU ALDI!' : 'BERABERE!', CX, 100, { size: 36, color: w ? w.c : '#fff', glow: '#fff' });
      }
      if (state === 'end' && stT > 0.4) {
        ctx.fillStyle = 'rgba(0,0,0,.75)'; ctx.fillRect(0, 160, W, 230);
        const w = pl[champ];
        RG.text(ctx, 'MAÇ BİTTİ', CX, 195, { size: 20, color: '#ccc' });
        RG.text(ctx, cfg.h === 1 ? (champ === 0 ? 'BUZ KRALI SENSİN!' : 'BOT KAZANDI') : w.label + ' KAZANDI!', CX, 245, { size: 44, color: w.c, glow: '#fff' });
        if (tour >= 0) {
          RG.text(ctx, stars(earned), CX, 295, { size: 34, color: '#ffe94a', glow: '#ffe94a' });
          RG.text(ctx, '★ Kazan   ★ Hiç tur kaybetme   ★ Bir turu hiç alt kata düşmeden kazan', CX, 330, { size: 12, color: '#bbb' });
          if (champ === 0 && tour === TOUR.length - 1) RG.text(ctx, '🏆 TURNUVA ŞAMPİYONU!', CX, 352, { size: 18, color: '#ffe94a' });
        }
        if (stT > 1.5) RG.text(ctx, tour >= 0 && champ === 0 && tour < TOUR.length - 1 ? 'Space / Enter: Sonraki aşama' : 'Space / Enter: Tekrar', CX, 374, { size: 14, color: '#00f0ff' });
      }
    }
    return { update, draw, dbg: () => ({ pl, state, round, layers, ar }) };
  }

  const ST = (i) => ({ stick: [PK[i].u[0], PK[i].d[0], PK[i].l[0], PK[i].r[0]], c: COLORS[i] });
  const AB = (i, l) => ({ k: PK[i].a[0], l: l, c: COLORS[i], big: true });
  Portal.register('buz-kirma', {
    controls: [['1P', 'WASD + Space'], ['2P', 'Oklar + Enter'], ['3P', 'IJKL + O'], ['4P', 'Num 8456 + Num0 (TFGH + Y)'], ['Aksiyon', 'Zıpla']],
    touch(mode) {
      const h = /^T/.test(mode) ? 1 : (MODES[mode] || { h: 1 }).h;
      if (h === 1) return { tap: 'Tap', left: [[ST(0)]], right: [[AB(0, 'ZIPLA')]] };
      if (h === 2) return { tap: false, leftTitle: '1P', rightTitle: '2P', left: [[ST(0), AB(0, 'ZIP')]], right: [[AB(1, 'ZIP'), ST(1)]] };
      return { tap: false, left: [[ST(2), AB(2, '3P')], [ST(0), AB(0, '1P')]], right: h >= 4 ? [[AB(3, '4P'), ST(3)], [AB(1, '2P'), ST(1)]] : [[AB(1, '2P'), ST(1)]] };
    },
    modes(s) {
      const st = s.st || [], open = s.tour || 0;
      return [
        { id: 'b1', label: '1P vs Bot', sub: 'Tek rakip' },
        { id: 'b3', label: '1P vs 3 Bot', sub: 'Dörtlü çöküş' },
        { id: '2p', label: '2 Oyuncu', sub: 'WASD ve Oklar' },
        { id: '2pb', label: '2 Oyuncu + 2 Bot', sub: 'Dörtlü kaos' },
        { id: '3p', label: '3 Oyuncu', sub: '+ IJKL', devices: 'tablet-pc' },
        { id: '3pb', label: '3 Oyuncu + 1 Bot', sub: 'Dörtlü kaos', devices: 'tablet-pc' },
        { id: '4p', label: '4 Oyuncu', sub: '+ Numpad / TFGH', devices: 'tablet-pc' },
      ].concat(TOUR.map((o, i) => ({ id: 'T' + i, label: 'Turnuva ' + (i + 1) + ': ' + o.n, sub: i <= open ? (o.b + 1) + ' penguen ' + stars(st[i] || 0) : 'Önceki aşamayı kazan', locked: i > open })));
    },
    stat(s) {
      if (!s.played) return '';
      const tot = (s.st || []).reduce((a, b) => a + (b || 0), 0);
      return (s.champ ? '🏆 ' : '') + 'Turnuva ★' + tot + '/' + TOUR.length * 3 + ' • ' + s.played + ' maç';
    },
    cover, create,
  });
})();
