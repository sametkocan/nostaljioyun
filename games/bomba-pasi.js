/* ==========================================================
   BOMBA PASI: SICAK PATATES  (2-4 kişilik aynı klavye parti oyunu)
   Platformlu arenada bir oyuncunun elinde geri sayan dinamit var.
   Dinamiti tutan, başka birine dokunarak bombayı devreder ve kısa süre hızlanır.
   Süre bitince bomba kimdeyse elenir; son kalan turu alır. 3 tur alan kazanır.
   Tuşlar: 1P WASD + Space • 2P Oklar + Enter • 3P IJKL + O • 4P Num 8456 + Num0 (TFGH + Y)
   Yukarı: zıpla • Aşağı: platformdan in • Aksiyon: atılma (dash)
   ========================================================== */
(function () {
  'use strict';
  const W = 960, H = 540, PW = 22, PH = 30, G = 1750, JV = 660, SPD = 235, WIN = 3;
  const COLORS = ['#00e5ff', '#ff3bb0', '#ffe94a', '#39ff88'];
  const PK = [
    { u: ['KeyW'], d: ['KeyS'], l: ['KeyA'], r: ['KeyD'], a: ['Space', 'KeyE'] },
    { u: ['ArrowUp'], d: ['ArrowDown'], l: ['ArrowLeft'], r: ['ArrowRight'], a: ['Enter', 'ShiftRight'] },
    { u: ['KeyI'], d: ['KeyK'], l: ['KeyJ'], r: ['KeyL'], a: ['KeyO', 'KeyU'] },
    { u: ['Numpad8', 'KeyT'], d: ['Numpad5', 'Numpad2', 'KeyG'], l: ['Numpad4', 'KeyF'], r: ['Numpad6', 'KeyH'], a: ['Numpad0', 'KeyY'] },
  ];
  const KEYNAMES = ['WASD', 'Oklar', 'IJKL', 'Num'];
  const P = (x, y, w, o) => Object.assign({ x, y, w, x0: x }, o || {});
  const ARENAS = [
    { n: 'Çatı Katı', sky: ['#1a0b2e', '#3b1450'], col: '#b06cff',
      plats: [P(80, 400, 200), P(680, 400, 200), P(380, 315, 200), P(90, 225, 190), P(680, 225, 190), P(395, 135, 170)] },
    { n: 'Sarmal Ekran', wrap: true, sky: ['#04162a', '#0a3a4a'], col: '#3fe0ff',
      plats: [P(0, 400, 170), P(790, 400, 170), P(330, 390, 300), P(160, 290, 220), P(580, 290, 220), P(0, 190, 140), P(820, 190, 140), P(380, 160, 200)] },
    { n: 'Zıplama Parkı', sky: ['#1f0a14', '#4a1626'], col: '#ff6a8a',
      pads: [P(130, 500, 60), P(770, 500, 60), P(450, 300, 60)],
      plats: [P(330, 410, 300), P(400, 300, 160), P(60, 260, 180), P(720, 260, 180), P(300, 130, 360)] },
    { n: 'Asansör Fabrikası', sky: ['#14140a', '#3a3410'], col: '#ffd23a',
      plats: [P(380, 410, 200), P(100, 320, 150, { mv: 150, sp: 0.9 }), P(700, 320, 150, { mv: 150, sp: 0.9, ph: Math.PI }), P(380, 225, 200), P(120, 140, 170, { mv: 90, sp: 1.3 }), P(670, 140, 170, { mv: 90, sp: 1.3, ph: 2 })] },
    { n: 'Buzlu Depo', ice: true, sky: ['#08142a', '#1a3a5a'], col: '#bfeaff',
      plats: [P(60, 410, 240), P(660, 410, 240), P(330, 330, 300), P(60, 240, 200), P(700, 240, 200), P(360, 150, 240)] },
  ];
  const TOUR = [
    { n: 'Mahalle Arası', b: 1, s: 0.2 }, { n: 'Okul Bahçesi', b: 1, s: 0.35 }, { n: 'Üçlü Telaş', b: 2, s: 0.3 },
    { n: 'Lunapark', b: 1, s: 0.55 }, { n: 'Kalabalık Panik', b: 3, s: 0.4 }, { n: 'Fitil Finali', b: 2, s: 0.58 },
    { n: 'Kaçış Ustası', b: 1, s: 0.8 }, { n: 'Dörtlü Kaos', b: 3, s: 0.62 }, { n: 'Barut Sınavı', b: 2, s: 0.82 },
    { n: 'Dinamit Kralı', b: 3, s: 0.94 },
  ];
  const MODES = {
    b1: { h: 1, b: 1 }, b3: { h: 1, b: 3 }, '2p': { h: 2, b: 0 }, '2pb': { h: 2, b: 2 },
    '3p': { h: 3, b: 0 }, '3pb': { h: 3, b: 1 }, '4p': { h: 4, b: 0 },
  };
  const stars = (n) => '★★★'.slice(0, n) + '☆☆☆'.slice(0, 3 - n);
  const anyDown = (host, ks) => ks.some((k) => host.down(k));
  const anyHit = (host, ks) => ks.some((k) => host.hit(k));
  const GROUND = 500;

  function drawArena(ctx, ar, t) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, ar.sky[0]); g.addColorStop(1, ar.sky[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // şehir silüeti
    ctx.fillStyle = 'rgba(0,0,0,.35)';
    for (let i = 0; i < 16; i++) { const bw = 50 + (i * 37) % 40, bh = 80 + (i * 53) % 140; ctx.fillRect(i * 62 - 10, GROUND - bh, bw, bh); }
    ctx.fillStyle = 'rgba(255,230,120,.25)';
    for (let i = 0; i < 40; i++) ctx.fillRect((i * 97) % W, GROUND - 30 - (i * 41) % 170, 4, 5);
    // zemin
    ctx.fillStyle = '#120a1e'; ctx.fillRect(0, GROUND, W, H - GROUND);
    ctx.fillStyle = ar.col; ctx.fillRect(0, GROUND, W, 4);
    for (const p of ar.plats) {
      ctx.save(); ctx.shadowColor = ar.col; ctx.shadowBlur = 12;
      ctx.fillStyle = ar.ice ? '#dff4ff' : ar.col; ctx.fillRect(p.x, p.y, p.w, 5); ctx.restore();
      ctx.fillStyle = 'rgba(20,10,40,.85)'; ctx.fillRect(p.x, p.y + 5, p.w, 9);
      if (p.mv) { ctx.fillStyle = '#000'; for (let k = 8; k < p.w; k += 22) ctx.fillRect(p.x + k, p.y + 8, 10, 3); }
      if (ar.wrap) { // kenardan taşan platformlar karşı taraftan görünür
        if (p.x + p.w > W) { ctx.fillStyle = ar.col; ctx.fillRect(p.x - W, p.y, p.w, 5); }
      }
    }
    if (ar.pads) for (const p of ar.pads) {
      const s = 0.6 + 0.4 * Math.sin(t * 6);
      ctx.fillStyle = '#ff2bd6'; ctx.fillRect(p.x, p.y - 8, p.w, 8);
      ctx.fillStyle = 'rgba(255,43,214,' + (0.25 * s) + ')'; ctx.fillRect(p.x + 6, p.y - 40, p.w - 12, 32);
      RG.text(ctx, '▲', p.x + p.w / 2, p.y - 18, { size: 14, color: '#fff', shadow: false });
    }
    if (ar.wrap) {
      ctx.fillStyle = 'rgba(63,224,255,' + (0.25 + 0.15 * Math.sin(t * 4)) + ')';
      ctx.fillRect(0, 0, 4, H); ctx.fillRect(W - 4, 0, 4, H);
    }
  }
  function drawRunner(ctx, p, t, bomb, timer) {
    if (p.out && p.fade >= 1) return;
    ctx.save(); ctx.translate(p.x, p.y);
    ctx.globalAlpha = p.out ? 1 - p.fade : 1;
    const sq = p.onGround ? 1 + Math.abs(Math.sin(p.walk)) * 0.06 : 0.92;
    ctx.scale(1 / sq, sq);
    if (p.boostT > 0) { ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(-p.face * 26 - 8, -PH + 6, 16, PH - 10); }
    // gövde
    ctx.fillStyle = p.c; ctx.beginPath();
    ctx.moveTo(-PW / 2 + 4, -PH); ctx.lineTo(PW / 2 - 4, -PH); ctx.quadraticCurveTo(PW / 2, -PH, PW / 2, -PH + 6);
    ctx.lineTo(PW / 2, -4); ctx.lineTo(-PW / 2, -4); ctx.lineTo(-PW / 2, -PH + 6); ctx.quadraticCurveTo(-PW / 2, -PH, -PW / 2 + 4, -PH); ctx.fill();
    // bacaklar
    const lg = Math.sin(p.walk) * 5;
    ctx.fillStyle = '#1a1030'; ctx.fillRect(-7 + lg * 0.4, -5, 5, 5); ctx.fillRect(2 - lg * 0.4, -5, 5, 5);
    // gözler
    ctx.fillStyle = '#fff'; ctx.fillRect(p.face * 3 - 6, -PH + 7, 5, 7); ctx.fillRect(p.face * 3 + 1, -PH + 7, 5, 7);
    ctx.fillStyle = '#000'; ctx.fillRect(p.face * 3 - 4 + p.face, -PH + 9, 2, 4); ctx.fillRect(p.face * 3 + 3 + p.face, -PH + 9, 2, 4);
    if (bomb) { ctx.fillStyle = '#000'; ctx.fillRect(-4, -9, 8, 2); } // endişeli ağız
    if (RG.cbMode) RG.cbMark(ctx, p.i, 0, -PH / 2 + 4, 5, '#000');
    if (p.stunT > 0) RG.text(ctx, '✦', Math.cos(t * 12) * 10, -PH - 6, { size: 10, color: '#fff', shadow: false });
    ctx.restore();
    if (bomb) {
      // elinde dinamit
      const bx = p.x + p.face * 8, by = p.y - PH - 14 + Math.sin(t * 20) * (timer < 3 ? 2 : 0);
      ctx.save(); ctx.translate(bx, by); ctx.rotate(0.25 * p.face);
      ctx.fillStyle = '#d0202a'; ctx.fillRect(-4, -8, 8, 18); ctx.fillRect(-11, -8, 7, 18); ctx.fillRect(4, -8, 7, 18);
      ctx.fillStyle = '#2a1a10'; ctx.fillRect(-12, -2, 24, 3);
      ctx.strokeStyle = '#ddd'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -8); ctx.quadraticCurveTo(5, -16, 2, -20); ctx.stroke();
      ctx.fillStyle = Math.random() < 0.5 ? '#ffe94a' : '#ff8a1f'; ctx.beginPath(); ctx.arc(2, -21, 3 + Math.random() * 2, 0, 7); ctx.fill();
      ctx.restore();
      const tc = timer < 3 ? '#ff3b3b' : timer < 6 ? '#ffb020' : '#fff';
      RG.text(ctx, Math.ceil(timer) + '', bx, by - 34, { size: timer < 3 ? 22 : 16, color: tc, glow: tc });
    } else RG.text(ctx, p.label, p.x, p.y - PH - 12, { size: 11, color: p.c, shadow: true });
  }

  function cover(ctx, w, h, t) {
    ctx.save(); ctx.scale(w / W, h / H);
    const ar = ARENAS[0]; drawArena(ctx, ar, t);
    const R = [[200, 400, 0], [470, 315, 1], [760, 400, 2], [520, GROUND, 3]];
    R.forEach((q, i) => drawRunner(ctx, { x: q[0] + Math.sin(t * 3 + i) * 30, y: q[1], c: COLORS[i], i, face: i % 2 ? -1 : 1, walk: t * 12 + i, onGround: true, label: (i + 1) + 'P', stunT: 0, boostT: 0 }, t, i === 1, 4 - (t % 4)));
    RG.text(ctx, 'BOMBA PASI', 480, 100, { size: 58, color: '#fff', glow: '#ff3b3b' });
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
        x: 0, y: 0, vx: 0, vy: 0, face: 1, walk: 0, onGround: false, plat: null, coyote: 0, jbuf: 0, dropT: 0,
        dashT: 0, dashCd: 0, boostT: 0, stunT: 0, passCd: 0, out: false, fade: 0, wins: 0, passes: 0,
        ai: { t: 0, gx: 0, gy: 0, jumpHold: 0, wander: 0 } });
    }
    let round = 0, state = 'intro', stT = 0, ar = ARENAS[0], roundWinner = -1, shake = 0, clock = 0;
    let holder = -1, timer = 0, nextBombT = 0, lastTick = 0, boom = null;
    let done = false, earned = 0, lostRound = false, champ = -1;
    const order = [0, 1, 2, 3, 4].sort(() => Math.random() - 0.5);
    order.unshift(order.splice(order.indexOf(0), 1)[0]);

    function setupRound() {
      ar = ARENAS[order[round % order.length]];
      clock = 0;
      for (const p of ar.plats) p.x = p.x0;
      const xs = [120, 840, 330, 630];
      const sh = [0, 1, 2, 3].sort(() => Math.random() - 0.5);
      for (let k = 0; k < n; k++) {
        const p = pl[k];
        p.x = xs[sh[k]]; p.y = GROUND; p.vx = p.vy = 0; p.face = p.x < 480 ? 1 : -1;
        p.onGround = true; p.plat = null; p.dashT = 0; p.dashCd = 0; p.boostT = 0; p.stunT = 0; p.passCd = 0;
        p.out = false; p.fade = 0; p.ai.t = 0;
      }
      holder = -1; nextBombT = 1.2; boom = null;
      state = 'intro'; stT = 0;
    }
    setupRound();

    function giveBomb() {
      const alive = pl.filter((p) => !p.out);
      // ilk bombayı merkeze en yakın olana değil rastgele birine ver
      const p = alive[Math.floor(Math.random() * alive.length)];
      holder = p.i; p.passCd = 0.6;
      const base = alive.length > 2 ? RG.rand(11, 16) : RG.rand(9, 13);
      timer = base; lastTick = Math.ceil(timer);
      host.sfx('powerup');
      parts.burst(p.x, p.y - PH, { n: 16, color: ['#ffe94a', '#ff8a1f'], speed: 160, life: 0.5 });
    }

    // ---- bot yol bulma (tek yönlü platformlar) ----
    function supports() { return [{ x: -2000, y: GROUND, w: 5000, ground: true }].concat(ar.plats); }
    function wrapDx(a, b) { let d = b - a; if (ar.wrap) { if (d > W / 2) d -= W; if (d < -W / 2) d += W; } return d; }
    function navigate(p, gx, gy) {
      const out = { x: 0, jump: false, down: false };
      const dy = gy - p.y;
      let tx = gx;
      if (dy < -40) {
        // hedef yukarıda: bir üst basamak seç
        let best = null, bs = 1e9;
        for (const s of supports()) {
          if (s.ground) continue;
          const rise = p.y - s.y;
          if (rise < 25 || rise > 135) continue;
          const cx = RG.clamp(gx, s.x + 18, s.x + s.w - 18);
          const sc = Math.abs(wrapDx(p.x, cx)) + Math.abs(s.y - gy) * 0.8;
          if (sc < bs) { bs = sc; best = s; }
        }
        if (best) {
          tx = RG.clamp(p.x, best.x + 14, best.x + best.w - 14);
          if (Math.abs(wrapDx(p.x, tx)) < 6) tx = RG.clamp(gx, best.x + 14, best.x + best.w - 14);
          const near = Math.abs(wrapDx(p.x, RG.clamp(p.x, best.x - 10, best.x + best.w + 10))) < 30;
          const dirB = Math.sign(best.x + best.w / 2 - p.x);
          const edge = p.plat && !p.plat.ground && p.plat.w && (p.x + dirB * 22 < p.plat.x || p.x + dirB * 22 > p.plat.x + p.plat.w);
          if (p.onGround && (near || edge)) out.jump = true;
        }
      } else if (dy > 40 && p.plat && !p.plat.ground) {
        // hedef aşağıda: platformdan in
        if (Math.abs(wrapDx(p.x, gx)) < 140) out.down = true;
      }
      // pad (zıplatıcı) yakınsa ve hedef çok yukarıdaysa üstüne yürü
      if (ar.pads && dy < -150) {
        let bp = null, bd = 1e9;
        for (const pd of ar.pads) if (Math.abs(pd.y - p.y) < 30) { const d = Math.abs(pd.x + pd.w / 2 - p.x); if (d < bd) { bd = d; bp = pd; } }
        if (bp && bd < 300) tx = bp.x + bp.w / 2;
      }
      const dx = wrapDx(p.x, tx);
      out.x = Math.abs(dx) < 8 ? 0 : Math.sign(dx);
      return out;
    }
    function botThink(p, dt) {
      const s = cfg.s, ai = p.ai;
      ai.t -= dt;
      const alive = pl.filter((o) => !o.out && o !== p);
      if (!alive.length) return { x: 0 };
      const H0 = holder >= 0 ? pl[holder] : null;
      if (ai.t <= 0) {
        ai.t = 0.12 + (1 - s) * 0.35 + Math.random() * 0.1;
        if (holder === p.i) {
          // en yakın (veya en zayıf) hedefi kovala
          let best = null, bd = 1e9;
          for (const o of alive) { const d = Math.abs(wrapDx(p.x, o.x)) + Math.abs(o.y - p.y) * 1.3 + (o.human ? -20 * s : 0); if (d < bd) { bd = d; best = o; } }
          ai.gx = best.x + best.vx * 0.25 * s; ai.gy = best.y; ai.tgt = best;
        } else if (H0) {
          // bombacıdan uzak bir nokta seç
          let best = null, bs = -1e9;
          for (const sp of supports()) {
            for (const fx of [0.15, 0.5, 0.85]) {
              const x = sp.ground ? fx * W : sp.x + sp.w * fx, y = sp.y;
              if (x < 10 || x > W - 10) continue;
              const dh = Math.hypot(wrapDx(H0.x, x), (y - H0.y) * 1.4);
              const dm = Math.hypot(wrapDx(p.x, x), y - p.y);
              const sc = dh - dm * (0.25 + 0.3 * s) + (Math.random() - 0.5) * 60 * (1 - s);
              if (sc > bs) { bs = sc; best = { x, y }; }
            }
          }
          ai.gx = best.x; ai.gy = best.y; ai.tgt = null;
        } else { ai.gx = 480 + Math.sin(clock + p.i) * 300; ai.gy = GROUND; }
      }
      if (ai.tgt && !ai.tgt.out) { ai.gx = ai.tgt.x; ai.gy = ai.tgt.y; }
      const nav = navigate(p, ai.gx, ai.gy);
      let dash = false;
      if (p.dashCd <= 0 && s > 0.3 && Math.random() < s * 0.08) {
        if (holder === p.i && ai.tgt && Math.abs(wrapDx(p.x, ai.tgt.x)) < 130 && Math.abs(ai.tgt.y - p.y) < 30 && Math.sign(wrapDx(p.x, ai.tgt.x)) === nav.x) dash = true;
        if (H0 && holder !== p.i && Math.hypot(wrapDx(p.x, H0.x), H0.y - p.y) < 110 && nav.x !== 0) dash = true;
      }
      if (nav.jump && Math.random() > s * 0.9 + 0.1) nav.jump = Math.random() < 0.5; // acemi botlar zıplamayı kaçırır
      return { x: nav.x, jump: nav.jump, jumpHeld: nav.jump || p.vy < 0, down: nav.down, dash };
    }

    function input(p) {
      const st = host.stick ? host.stick(p.k.u[0]) : null;
      let x = (anyDown(host, p.k.r) ? 1 : 0) - (anyDown(host, p.k.l) ? 1 : 0);
      let jump = anyHit(host, p.k.u), jumpHeld = anyDown(host, p.k.u), down = anyDown(host, p.k.d);
      if (st) { x = Math.abs(st.x) > 0.25 ? st.x : 0; down = down || st.y > 0.7; }
      return { x, jump, jumpHeld, down, dash: anyHit(host, p.k.a) };
    }

    function physics(p, inp, dt) {
      p.dashCd = Math.max(0, p.dashCd - dt); p.boostT = Math.max(0, p.boostT - dt); p.stunT = Math.max(0, p.stunT - dt);
      p.passCd = Math.max(0, p.passCd - dt); p.dropT = Math.max(0, p.dropT - dt);
      if (p.stunT > 0) inp = { x: 0 };
      let sp = SPD * (p.boostT > 0 ? 1.38 : 1) * (holder === p.i ? 1.06 : 1);
      if (inp.dash && p.dashCd <= 0) {
        p.dashT = 0.17; p.dashCd = 1.7; const dir = inp.x ? Math.sign(inp.x) : p.face;
        p.vx = dir * 720; host.sfx('whoosh');
        parts.burst(p.x, p.y - 12, { n: 8, color: p.c, speed: 120, life: 0.3, angle: dir > 0 ? Math.PI : 0, spread: 0.5 });
      }
      if (p.dashT > 0) { p.dashT -= dt; p.vy = Math.min(p.vy, 60); }
      else {
        const target = inp.x * sp;
        const acc = ar.ice ? (p.onGround ? 3.2 : 4) : 14;
        p.vx += (target - p.vx) * Math.min(1, acc * dt);
      }
      if (inp.x) p.face = Math.sign(inp.x);
      // zıplama (tampon + coyote)
      if (inp.jump) p.jbuf = 0.12; else p.jbuf = Math.max(0, p.jbuf - dt);
      p.coyote = p.onGround ? 0.09 : Math.max(0, p.coyote - dt);
      if (p.jbuf > 0 && p.coyote > 0) { p.vy = -JV; p.jbuf = 0; p.coyote = 0; p.onGround = false; host.sfx('jump'); }
      if (!inp.jumpHeld && p.vy < -260) p.vy += G * 1.4 * dt; // kısa zıplama
      if (inp.down && p.onGround && p.plat && !p.plat.ground) { p.dropT = 0.22; p.onGround = false; p.y += 2; }
      p.vy = Math.min(p.vy + G * dt, 1100);
      const prevY = p.y;
      // hareketli platform taşır
      if (p.onGround && p.plat && p.plat.dx) p.x += p.plat.dx;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (ar.wrap) { if (p.x < 0) p.x += W; if (p.x > W) p.x -= W; }
      else if (p.x < PW / 2) { p.x = PW / 2; p.vx = Math.abs(p.vx) * 0.3; } else if (p.x > W - PW / 2) { p.x = W - PW / 2; p.vx = -Math.abs(p.vx) * 0.3; }
      p.onGround = false; p.plat = null;
      if (p.vy >= 0) {
        if (p.y >= GROUND) { p.y = GROUND; p.vy = 0; p.onGround = true; p.plat = { ground: true }; }
        else if (p.dropT <= 0) for (const s of ar.plats) {
          const inX = (p.x >= s.x - 6 && p.x <= s.x + s.w + 6) || (ar.wrap && p.x + W >= s.x && p.x + W <= s.x + s.w);
          if (inX && prevY <= s.y + 1 && p.y >= s.y) { p.y = s.y; p.vy = 0; p.onGround = true; p.plat = s; break; }
        }
      }
      if (ar.pads && p.onGround) for (const pd of ar.pads) {
        if (p.x > pd.x && p.x < pd.x + pd.w && Math.abs(p.y - pd.y) < 2) { p.vy = -1060; p.onGround = false; host.sfx('bounce'); parts.burst(p.x, p.y, { n: 10, color: '#ff2bd6', speed: 150, life: 0.4, angle: -Math.PI / 2, spread: 0.6 }); }
      }
      if (Math.abs(p.vx) > 20 && p.onGround) p.walk += dt * Math.abs(p.vx) / 14;
    }

    function finishRound(winner) {
      state = 'roundEnd'; stT = 0; roundWinner = winner;
      if (winner >= 0) {
        pl[winner].wins++; host.sfx('coin');
        if (tour >= 0 && winner !== 0) lostRound = true;
        if (pl[winner].wins >= WIN) { champ = winner; return finishMatch(); }
      } else if (tour >= 0) lostRound = true;
    }
    function finishMatch() {
      state = 'end'; stT = 0;
      if (done) return; done = true;
      host.sfx('whistle');
      const s = host.load();
      const upd = { played: (s.played || 0) + 1, passes: (s.passes || 0) + pl.filter((p) => p.human).reduce((a, p) => a + p.passes, 0) };
      if (tour >= 0) {
        const won = champ === 0;
        earned = won ? 1 + (!lostRound ? 1 : 0) + (pl[0].passes >= 8 ? 1 : 0) : 0;
        const st = (s.st || []).slice(); st[tour] = Math.max(st[tour] || 0, earned); upd.st = st;
        if (won) upd.tour = Math.max(s.tour || 0, Math.min(TOUR.length - 1, tour + 1));
        if (won && tour === TOUR.length - 1) upd.champ = 1;
      }
      host.save(upd);
      setTimeout(() => host.sfx(pl[champ].human ? 'win' : 'lose'), 600);
    }

    function explode() {
      const p = pl[holder];
      p.out = true; p.fade = 0; shake = 14;
      host.sfx('explosion');
      boom = { x: p.x, y: p.y - PH / 2, t: 0 };
      parts.burst(p.x, p.y - PH / 2, { n: 50, color: ['#ffe94a', '#ff8a1f', '#ff3b3b', '#fff'], speed: 380, life: 0.9 });
      // yakındakiler savrulur
      for (const o of pl) if (!o.out) {
        const dx = wrapDx(p.x, o.x), d = Math.hypot(dx, o.y - p.y);
        if (d < 150) { o.vx += Math.sign(dx || 1) * (420 - d * 2); o.vy = -380; o.stunT = 0.3; }
      }
      holder = -1;
      const alive = pl.filter((o) => !o.out);
      if (alive.length <= 1) finishRound(alive.length ? alive[0].i : -1);
      else nextBombT = 1.6;
    }

    function update(dt) {
      parts.update(dt);
      stT += dt;
      if (shake > 0) shake = Math.max(0, shake - dt * 30);
      if (boom) { boom.t += dt; if (boom.t > 0.7) boom = null; }
      for (const p of pl) if (p.out) p.fade = Math.min(1, p.fade + dt * 1.5);
      const anyKey = () => host.hit('Space') || host.hit('Enter') || host.hit('Tap') || PK.slice(0, cfg.h).some((k) => anyHit(host, k.a));
      if (state === 'end') {
        if (stT > 1.5 && anyKey()) {
          if (tour >= 0 && champ === 0 && tour < TOUR.length - 1) host.setMode('T' + (tour + 1));
          else host.setMode(mode);
        }
        return;
      }
      if (state === 'roundEnd') { if (stT > 2.4) { round++; setupRound(); } return; }
      if (state === 'intro') { if (stT > 1.6) { state = 'play'; host.sfx('whistle'); } return; }
      clock += dt;
      for (const s of ar.plats) if (s.mv) { const nx = s.x0 + Math.sin(clock * s.sp + (s.ph || 0)) * s.mv; s.dx = nx - s.x; s.x = nx; }
      for (const p of pl) {
        if (p.out) continue;
        const inp = p.human ? input(p) : botThink(p, dt);
        physics(p, inp, dt);
      }
      // bomba
      if (holder < 0) { nextBombT -= dt; if (nextBombT <= 0) giveBomb(); }
      else {
        timer -= dt;
        const c = Math.ceil(timer);
        if (c !== lastTick) { lastTick = c; host.sfx(c <= 3 ? 'zap' : 'tick'); }
        else if (timer < 2 && Math.random() < dt * 8) host.sfx('tick');
        const hp = pl[holder];
        if (Math.random() < dt * 30) parts.burst(hp.x + hp.face * 10, hp.y - PH - 34, { n: 1, color: ['#ffe94a', '#ff8a1f'], speed: 60, life: 0.3 });
        if (timer <= 0) explode();
        else if (hp.passCd <= 0) {
          for (const o of pl) {
            if (o === hp || o.out) continue;
            if (Math.abs(wrapDx(hp.x, o.x)) < PW && Math.abs(hp.y - o.y) < PH) {
              holder = o.i; o.passCd = 0.7; o.stunT = 0.22; hp.boostT = 1.6; hp.passes++;
              const dir = Math.sign(wrapDx(hp.x, o.x)) || 1;
              o.vx += dir * 200; hp.vx -= dir * 120; o.vy = Math.min(o.vy, -180);
              host.sfx('hit'); shake = Math.max(shake, 4);
              parts.burst((hp.x + o.x) / 2, hp.y - PH / 2, { n: 14, color: ['#ffe94a', '#fff'], speed: 200, life: 0.35 });
              break;
            }
          }
        }
      }
    }

    function draw(ctx) {
      const t = performance.now() / 1000;
      ctx.save();
      if (shake > 0) ctx.translate(RG.rand(-shake, shake), RG.rand(-shake, shake));
      drawArena(ctx, ar, t);
      for (const p of pl) {
        drawRunner(ctx, p, t, holder === p.i, timer);
        if (ar.wrap && !p.out && (p.x < 30 || p.x > W - 30)) { const q = Object.assign({}, p, { x: p.x < 30 ? p.x + W : p.x - W }); drawRunner(ctx, q, t, holder === p.i, timer); }
      }
      if (boom) {
        const r = 30 + boom.t * 260;
        ctx.fillStyle = 'rgba(255,220,120,' + (0.7 - boom.t) + ')'; ctx.beginPath(); ctx.arc(boom.x, boom.y, r, 0, 7); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,' + (0.8 - boom.t) + ')'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(boom.x, boom.y, r * 1.2, 0, 7); ctx.stroke();
      }
      parts.draw(ctx);
      ctx.restore();
      if (holder >= 0 && timer < 3) { ctx.fillStyle = 'rgba(255,0,0,' + (0.08 + 0.08 * Math.sin(t * 20)) + ')'; ctx.fillRect(0, 0, W, H); }
      pl.forEach((p, k) => {
        const x = 14 + k * 124;
        ctx.fillStyle = 'rgba(5,3,15,.82)'; ctx.fillRect(x, 8, 116, 42);
        ctx.strokeStyle = p.c; ctx.lineWidth = 2; ctx.strokeRect(x, 8, 116, 42);
        RG.text(ctx, p.label + (p.human ? ' [' + KEYNAMES[p.i] + ']' : ''), x + 58, 20, { size: 11, color: p.c, shadow: false });
        for (let r = 0; r < WIN; r++) { ctx.fillStyle = r < p.wins ? p.c : 'rgba(255,255,255,.15)'; ctx.beginPath(); ctx.arc(x + 22 + r * 18, 37, 6, 0, 7); ctx.fill(); }
        RG.text(ctx, p.out ? '💥' : holder === p.i ? '🧨' : '', x + 96, 37, { size: 13, color: '#fff', shadow: false });
      });
      RG.text(ctx, 'TUR ' + (round + 1) + ' • ' + ar.n, 830, 20, { size: 13, color: '#fff' });
      if (holder >= 0) RG.text(ctx, '🧨 ' + timer.toFixed(1), 830, 42, { size: 16, color: timer < 3 ? '#ff3b3b' : '#ffe94a' });
      else if (state === 'play') RG.text(ctx, 'Bomba geliyor...', 830, 42, { size: 13, color: '#ffb020', shadow: false });
      if (tour >= 0) RG.text(ctx, 'TURNUVA ' + (tour + 1) + '/' + TOUR.length + ': ' + TOUR[tour].n, 830, 60, { size: 11, color: '#8f87bd', shadow: false });
      if (state === 'intro') {
        RG.text(ctx, 'TUR ' + (round + 1), 480, 210, { size: 44, color: '#fff', glow: '#ff3b3b' });
        RG.text(ctx, ar.n.toLocaleUpperCase('tr') + (ar.wrap ? ' • KENARLARDAN GEÇ' : ar.ice ? ' • KAYGAN' : ar.pads ? ' • ZIPLATICILAR' : ''), 480, 255, { size: 18, color: '#ffe94a' });
        if (round === 0) RG.text(ctx, 'Dinamit sende mi? Birine dokun, devret ve hızlan! • Aksiyon: atıl', 480, 288, { size: 14, color: '#fff' });
      }
      if (state === 'roundEnd') {
        const w = roundWinner >= 0 ? pl[roundWinner] : null;
        RG.text(ctx, w ? w.label + ' TURU ALDI!' : 'BERABERE!', 480, 110, { size: 36, color: w ? w.c : '#fff', glow: '#fff' });
      }
      if (state === 'end' && stT > 0.4) {
        ctx.fillStyle = 'rgba(0,0,0,.75)'; ctx.fillRect(0, 160, W, 230);
        const w = pl[champ];
        RG.text(ctx, 'MAÇ BİTTİ', 480, 195, { size: 20, color: '#ccc' });
        RG.text(ctx, cfg.h === 1 ? (champ === 0 ? 'PATLAMADAN KAZANDIN!' : 'BOT KAZANDI') : w.label + ' KAZANDI!', 480, 245, { size: 44, color: w.c, glow: '#fff' });
        if (tour >= 0) {
          RG.text(ctx, stars(earned), 480, 295, { size: 34, color: '#ffe94a', glow: '#ffe94a' });
          RG.text(ctx, '★ Kazan   ★ Hiç tur kaybetme   ★ Maçta 8+ kez bomba devret (' + pl[0].passes + ')', 480, 330, { size: 12, color: '#bbb' });
          if (champ === 0 && tour === TOUR.length - 1) RG.text(ctx, '🏆 TURNUVA ŞAMPİYONU!', 480, 352, { size: 18, color: '#ffe94a' });
        }
        if (stT > 1.5) RG.text(ctx, tour >= 0 && champ === 0 && tour < TOUR.length - 1 ? 'Space / Enter: Sonraki aşama' : 'Space / Enter: Tekrar', 480, 374, { size: 14, color: '#00f0ff' });
      }
    }
    return { update, draw, dbg: () => ({ pl, state, round, holder, timer }) };
  }

  const ST = (i) => ({ stick: [PK[i].u[0], PK[i].d[0], PK[i].l[0], PK[i].r[0]], c: COLORS[i] });
  const JB = (i, l) => ({ k: PK[i].u[0], l: l || 'ZIPLA', c: COLORS[i], big: true });
  const DB = (i) => ({ k: PK[i].a[0], l: 'ATIL', c: COLORS[i] });
  Portal.register('bomba-pasi', {
    controls: [['1P', 'WASD + Space'], ['2P', 'Oklar + Enter'], ['3P', 'IJKL + O'], ['4P', 'Num 8456 + Num0 (TFGH + Y)'], ['Yukarı / Aşağı', 'Zıpla / platformdan in'], ['Aksiyon', 'Atıl']],
    touch(mode) {
      const h = /^T/.test(mode) ? 1 : (MODES[mode] || { h: 1 }).h;
      if (h === 1) return { tap: 'Tap', left: [[ST(0)]], right: [[{ col: [DB(0), JB(0)] }]] };
      if (h === 2) return { tap: false, leftTitle: '1P', rightTitle: '2P', left: [[ST(0), { col: [DB(0), JB(0)] }]], right: [[{ col: [DB(1), JB(1)] }, ST(1)]] };
      return { tap: false, left: [[ST(2), JB(2, '3P')], [ST(0), JB(0, '1P')]], right: h >= 4 ? [[JB(3, '4P'), ST(3)], [JB(1, '2P'), ST(1)]] : [[JB(1, '2P'), ST(1)]] };
    },
    modes(s) {
      const st = s.st || [], open = s.tour || 0;
      return [
        { id: 'b1', label: '1P vs Bot', sub: 'Tek rakip' },
        { id: 'b3', label: '1P vs 3 Bot', sub: 'Dörtlü panik' },
        { id: '2p', label: '2 Oyuncu', sub: 'WASD ve Oklar' },
        { id: '2pb', label: '2 Oyuncu + 2 Bot', sub: 'Dörtlü kaos' },
        { id: '3p', label: '3 Oyuncu', sub: '+ IJKL', devices: 'tablet-pc' },
        { id: '3pb', label: '3 Oyuncu + 1 Bot', sub: 'Dörtlü kaos', devices: 'tablet-pc' },
        { id: '4p', label: '4 Oyuncu', sub: '+ Numpad / TFGH', devices: 'tablet-pc' },
      ].concat(TOUR.map((o, i) => ({ id: 'T' + i, label: 'Turnuva ' + (i + 1) + ': ' + o.n, sub: i <= open ? (o.b + 1) + ' oyuncu ' + stars(st[i] || 0) : 'Önceki aşamayı kazan', locked: i > open })));
    },
    stat(s) {
      if (!s.played) return '';
      const tot = (s.st || []).reduce((a, b) => a + (b || 0), 0);
      return (s.champ ? '🏆 ' : '') + 'Turnuva ★' + tot + '/' + TOUR.length * 3 + ' • ' + (s.passes || 0) + ' pas';
    },
    cover, create,
  });
})();
