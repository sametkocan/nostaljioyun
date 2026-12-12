/* ==========================================================
   KRALIN TEPESİ  (2-4 kişilik aynı klavye parti oyunu)
   Platformlu haritada ışıklı taç alanı periyodik olarak yer değiştirir.
   Alanda TEK BAŞINA durdukça puan toplarsın; 100 puana ilk ulaşan kazanır.
   Rakipleri yumrukla alandan (ve uçurumdan) dışarı at. Aksiyon tuşunu basılı tut: güçlü yumruk.
   Tuşlar: 1P WASD + Space • 2P Oklar + Enter • 3P IJKL + O • 4P Num 8456 + Num0 (TFGH + Y)
   ========================================================== */
(function () {
  'use strict';
  const W = 960, H = 540, PW = 22, PH = 32, G = 1750, JV = 680, SPD = 230, GOAL = 100, RATE = 6.5, MOVE_T = 12;
  const COLORS = ['#00e5ff', '#ff3bb0', '#ffe94a', '#39ff88'];
  const PK = [
    { u: ['KeyW'], d: ['KeyS'], l: ['KeyA'], r: ['KeyD'], a: ['Space', 'KeyE'] },
    { u: ['ArrowUp'], d: ['ArrowDown'], l: ['ArrowLeft'], r: ['ArrowRight'], a: ['Enter', 'ShiftRight'] },
    { u: ['KeyI'], d: ['KeyK'], l: ['KeyJ'], r: ['KeyL'], a: ['KeyO', 'KeyU'] },
    { u: ['Numpad8', 'KeyT'], d: ['Numpad5', 'Numpad2', 'KeyG'], l: ['Numpad4', 'KeyF'], r: ['Numpad6', 'KeyH'], a: ['Numpad0', 'KeyY'] },
  ];
  const KEYNAMES = ['WASD', 'Oklar', 'IJKL', 'Num'];
  const S = (x, y, w, o) => Object.assign({ x, y, w }, o || {});
  // ground: katı zemin parçaları (aradaki boşluklar uçurum) • plats: alttan geçilen platformlar • zones: taç alanı yerleri
  const MAPS = [
    { n: 'Taht Odası', sky: ['#1c0b2a', '#3a1446'], col: '#ffd23a', pit: 'void',
      ground: [S(0, 490, 300), S(390, 490, 180), S(660, 490, 300)],
      plats: [S(90, 390, 170), S(700, 390, 170), S(370, 330, 220), S(130, 240, 170), S(660, 240, 170), S(400, 150, 160)],
      zones: [S(400, 490, 160), S(370, 330, 220), S(130, 240, 170), S(660, 240, 170), S(400, 150, 160), S(60, 490, 180), S(720, 490, 180)] },
    { n: 'Bulut Adaları', sky: ['#0a1a3a', '#2a5a8a'], col: '#ffffff', pit: 'sky',
      ground: [S(60, 470, 230), S(670, 470, 230), S(370, 430, 220)],
      plats: [S(200, 360, 140), S(620, 360, 140), S(400, 290, 160), S(80, 250, 150), S(730, 250, 150), S(380, 160, 200)],
      zones: [S(370, 430, 220), S(60, 470, 230), S(670, 470, 230), S(400, 290, 160), S(380, 160, 200), S(80, 250, 150), S(730, 250, 150)] },
    { n: 'Kale Surları', sky: ['#14100a', '#3a2a14'], col: '#ff9a3a', pit: 'void',
      ground: [S(0, 490, 960)],
      plats: [S(40, 380, 150), S(770, 380, 150), S(250, 300, 140), S(570, 300, 140), S(410, 210, 140), S(80, 190, 120), S(760, 190, 120)],
      zones: [S(410, 490, 140), S(40, 380, 150), S(770, 380, 150), S(410, 210, 140), S(250, 300, 140), S(570, 300, 140), S(80, 190, 120), S(760, 190, 120)],
      edgeOut: true },
    { n: 'Lav Mağarası', sky: ['#1a0504', '#3a0c06'], col: '#ff5a2a', pit: 'lava',
      ground: [S(0, 490, 220), S(320, 490, 320), S(740, 490, 220)],
      plats: [S(180, 400, 180), S(600, 400, 180), S(80, 300, 150), S(730, 300, 150), S(380, 260, 200), S(200, 170, 160), S(600, 170, 160)],
      zones: [S(320, 490, 320), S(380, 260, 200), S(180, 400, 180), S(600, 400, 180), S(200, 170, 160), S(600, 170, 160), S(0, 490, 160)] },
  ];
  const TOUR = [
    { n: 'Köy Meydanı', b: 1, s: 0.2 }, { n: 'Kasaba Tepesi', b: 1, s: 0.35 }, { n: 'Üçlü Taht Kavgası', b: 2, s: 0.3 },
    { n: 'Şövalye Sınavı', b: 1, s: 0.55 }, { n: 'Kalabalık Saray', b: 3, s: 0.4 }, { n: 'Lordlar Finali', b: 2, s: 0.58 },
    { n: 'Tahtın Bekçisi', b: 1, s: 0.8 }, { n: 'Dörtlü İsyan', b: 3, s: 0.62 }, { n: 'İmparator Sınavı', b: 2, s: 0.82 },
    { n: 'Kralların Kralı', b: 3, s: 0.94 },
  ];
  const MODES = {
    b1: { h: 1, b: 1 }, b3: { h: 1, b: 3 }, '2p': { h: 2, b: 0 }, '2pb': { h: 2, b: 2 },
    '3p': { h: 3, b: 0 }, '3pb': { h: 3, b: 1 }, '4p': { h: 4, b: 0 },
  };
  const stars = (n) => '★★★'.slice(0, n) + '☆☆☆'.slice(0, 3 - n);
  const anyDown = (host, ks) => ks.some((k) => host.down(k));
  const anyHit = (host, ks) => ks.some((k) => host.hit(k));

  function drawMap(ctx, m, t) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, m.sky[0]); g.addColorStop(1, m.sky[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if (m.pit === 'sky') {
      ctx.fillStyle = 'rgba(255,255,255,.12)';
      for (let i = 0; i < 8; i++) { const x = (i * 150 + t * 10) % (W + 200) - 100; ctx.beginPath(); ctx.ellipse(x, 80 + (i * 61) % 300, 70, 18, 0, 0, 7); ctx.fill(); }
    } else {
      // kale kuleleri silüeti
      ctx.fillStyle = 'rgba(0,0,0,.3)';
      for (let i = 0; i < 8; i++) { const x = i * 130 + 10, h = 120 + (i * 47) % 110; ctx.fillRect(x, 490 - h, 60, h); for (let k = 0; k < 3; k++) ctx.fillRect(x + k * 22, 490 - h - 12, 14, 12); }
    }
    // uçurum dibi
    if (m.pit === 'lava') {
      const lg = ctx.createLinearGradient(0, 500, 0, H); lg.addColorStop(0, '#ffb020'); lg.addColorStop(1, '#c01000');
      ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(0, H);
      for (let x = 0; x <= W; x += 20) ctx.lineTo(x, 515 + Math.sin(x * 0.05 + t * 3) * 5);
      ctx.lineTo(W, H); ctx.fill();
    } else if (m.pit === 'void') { ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, 500, W, 40); }
    for (const s of m.ground) {
      ctx.fillStyle = m.pit === 'sky' ? '#f0f4ff' : '#2a1e2e'; ctx.fillRect(s.x, s.y, s.w, m.pit === 'sky' ? 22 : H - s.y);
      if (m.pit === 'sky') { ctx.fillStyle = '#c8d6f0'; ctx.fillRect(s.x, s.y + 16, s.w, 8); }
      ctx.fillStyle = m.col; ctx.fillRect(s.x, s.y, s.w, 4);
      if (m.pit !== 'sky') { ctx.fillStyle = 'rgba(255,255,255,.05)'; for (let x = s.x; x < s.x + s.w; x += 40) ctx.fillRect(x, s.y + 12, 36, 18); }
    }
    for (const p of m.plats) {
      ctx.save(); ctx.shadowColor = m.col; ctx.shadowBlur = 10;
      ctx.fillStyle = m.col; ctx.fillRect(p.x, p.y, p.w, 5); ctx.restore();
      ctx.fillStyle = 'rgba(20,10,30,.85)'; ctx.fillRect(p.x, p.y + 5, p.w, 9);
    }
  }
  function drawZone(ctx, z, t, owner, contested, warn) {
    const zh = 96, x = z.x, y = z.y - zh;
    const col = contested ? '#ff3b3b' : owner ? owner.c : '#ffe94a';
    ctx.save();
    const g = ctx.createLinearGradient(0, y, 0, z.y);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, col);
    ctx.globalAlpha = 0.28 + 0.1 * Math.sin(t * 5);
    ctx.fillStyle = g; ctx.fillRect(x, y, z.w, zh);
    ctx.globalAlpha = 1; ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.shadowColor = col; ctx.shadowBlur = 16;
    ctx.setLineDash([10, 6]); ctx.lineDashOffset = -t * 30; ctx.strokeRect(x, y, z.w, zh); ctx.setLineDash([]);
    ctx.restore();
    // taç
    const cx = x + z.w / 2, cy = y - 16 + Math.sin(t * 3) * 4;
    ctx.save(); ctx.translate(cx, cy); ctx.shadowColor = '#ffe94a'; ctx.shadowBlur = 18;
    ctx.fillStyle = '#ffd23a'; ctx.beginPath();
    ctx.moveTo(-18, 8); ctx.lineTo(-18, -6); ctx.lineTo(-9, 2); ctx.lineTo(0, -12); ctx.lineTo(9, 2); ctx.lineTo(18, -6); ctx.lineTo(18, 8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ff3b6b'; ctx.beginPath(); ctx.arc(0, 2, 3, 0, 7); ctx.fill();
    ctx.restore();
    if (warn) RG.text(ctx, 'TAÇ KAYIYOR!', cx, y - 40, { size: 12, color: '#ff8a8a' });
  }
  function drawFighter(ctx, p, t) {
    if (p.dead > 0) return;
    ctx.save(); ctx.translate(p.x, p.y);
    if (p.inv > 0 && Math.floor(t * 14) % 2) ctx.globalAlpha = 0.45;
    const lg = Math.sin(p.walk) * 6;
    // bacaklar
    ctx.strokeStyle = '#ddd'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-4, -12); ctx.lineTo(-4 + lg * 0.6, 0); ctx.moveTo(4, -12); ctx.lineTo(4 - lg * 0.6, 0); ctx.stroke();
    // gövde
    ctx.fillStyle = p.c; ctx.fillRect(-PW / 2 + 2, -PH + 8, PW - 4, PH - 18);
    // kafa
    ctx.fillStyle = '#f5d0a8'; ctx.beginPath(); ctx.arc(0, -PH + 2, 9, 0, 7); ctx.fill();
    ctx.fillStyle = '#000'; ctx.fillRect(p.face * 4 - 1, -PH, 3, 3);
    if (p.crown) { ctx.fillStyle = '#ffd23a'; ctx.beginPath(); ctx.moveTo(-8, -PH - 6); ctx.lineTo(-8, -PH - 13); ctx.lineTo(-3, -PH - 9); ctx.lineTo(0, -PH - 15); ctx.lineTo(3, -PH - 9); ctx.lineTo(8, -PH - 13); ctx.lineTo(8, -PH - 6); ctx.fill(); }
    // kol / yumruk
    const ext = p.punchT > 0 ? 22 : p.charge > 0 ? -4 : 6;
    ctx.strokeStyle = p.c; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, -PH + 14); ctx.lineTo(p.face * (8 + ext), -PH + 14); ctx.stroke();
    ctx.fillStyle = p.charge > 0.35 ? '#ff5a2a' : '#fff';
    ctx.beginPath(); ctx.arc(p.face * (10 + ext), -PH + 14, p.heavy ? 7 : 5, 0, 7); ctx.fill();
    if (p.charge > 0) { ctx.strokeStyle = 'rgba(255,90,42,.8)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, -PH / 2, 22, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, p.charge / 0.7)); ctx.stroke(); }
    if (RG.cbMode) RG.cbMark(ctx, p.i, 0, -PH / 2 - 2, 5, '#000');
    ctx.restore();
    if (p.stunT > 0) RG.text(ctx, '✦ ✦', p.x, p.y - PH - 18, { size: 10, color: '#fff', shadow: false });
    else RG.text(ctx, p.label, p.x, p.y - PH - (p.crown ? 26 : 16), { size: 11, color: p.c, shadow: true });
  }

  function cover(ctx, w, h, t) {
    ctx.save(); ctx.scale(w / W, h / H);
    const m = MAPS[0]; drawMap(ctx, m, t);
    drawZone(ctx, m.zones[1], t, null, false, false);
    const F = [[430, 330, 0, 1], [530, 330, 1, -1], [180, 390, 2, 1], [760, 390, 3, -1]];
    F.forEach((q, i) => drawFighter(ctx, { x: q[0], y: q[1], c: COLORS[i], i, face: q[3], walk: t * 10 + i, punchT: (Math.sin(t * 4 + i) > 0.6) ? 1 : 0, charge: 0, label: (i + 1) + 'P', crown: i === 0, inv: 0, stunT: 0, dead: 0 }, t));
    RG.text(ctx, 'KRALIN TEPESİ', 480, 100, { size: 54, color: '#fff', glow: '#ffd23a' });
    ctx.restore();
  }

  function create(host) {
    const mode = host.mode || 'b1';
    const tour = /^T\d+$/.test(mode) ? +mode.slice(1) : -1;
    const cfg = tour >= 0 ? { h: 1, b: TOUR[tour].b, s: TOUR[tour].s } : Object.assign({ s: 0.55 }, MODES[mode] || MODES.b1);
    const n = cfg.h + cfg.b;
    const parts = new RG.Particles();
    const map = MAPS[tour >= 0 ? tour % MAPS.length : Math.floor(Math.random() * MAPS.length)];
    const sup = map.ground.map((s) => Object.assign({ ground: true }, s)).concat(map.plats);
    const pl = [];
    const spawnX = [150, 810, 330, 630];
    for (let i = 0; i < n; i++) {
      const human = i < cfg.h;
      pl.push({ i, human, c: COLORS[i], label: human ? (i + 1) + 'P' : (n > 2 ? 'BOT ' + (i + 1) : 'BOT'), k: human ? PK[i] : null,
        x: spawnX[i], y: 100, vx: 0, vy: 0, face: i % 2 ? -1 : 1, walk: 0, onGround: false, plat: null, coyote: 0, jbuf: 0, dropT: 0,
        punchT: 0, punchCd: 0, charge: 0, heavy: false, stunT: 0, inv: 0, dead: 0, score: 0, falls: 0, hitsDone: 0, crown: false,
        ai: { t: 0, gx: 480, gy: 490, holdFor: 0 } });
    }
    let state = 'intro', stT = 0, zi = 0, zoneT = MOVE_T, shake = 0, clock = 0, winner = -1, earned = 0, done = false, floats = [];
    let zone = map.zones[0], nextZone = null, contested = false, owner = null, tickAcc = 0;

    function respawn(p) {
      const spots = map.plats.slice().sort((a, b) => a.y - b.y).slice(0, 3);
      const s = spots[Math.floor(Math.random() * spots.length)];
      p.x = s.x + s.w / 2 + RG.rand(-30, 30); p.y = s.y - 120; p.vx = p.vy = 0; p.inv = 1.2; p.stunT = 0; p.charge = 0; p.punchT = 0;
    }
    function pickNextZone() {
      let k; do { k = Math.floor(Math.random() * map.zones.length); } while (map.zones[k] === zone);
      return map.zones[k];
    }

    function inZone(p) { return p.dead <= 0 && p.x > zone.x && p.x < zone.x + zone.w && p.y <= zone.y + 2 && p.y > zone.y - 96; }
    function supportUnder(x, y) {
      for (const s of sup) if (x >= s.x - 4 && x <= s.x + s.w + 4 && s.y >= y - 2) return true;
      return false;
    }

    function navigate(p, gx, gy) {
      const out = { x: 0, jump: false, down: false };
      const dy = gy - p.y;
      let tx = gx;
      if (dy < -40) {
        let best = null, bs = 1e9;
        for (const s of sup) {
          const rise = p.y - s.y;
          if (rise < 25 || rise > 140) continue;
          const cx = RG.clamp(gx, s.x + 18, s.x + s.w - 18);
          const sc = Math.abs(p.x - cx) + Math.abs(s.y - gy) * 0.8;
          if (sc < bs) { bs = sc; best = s; }
        }
        if (best) {
          tx = RG.clamp(p.x, best.x + 14, best.x + best.w - 14);
          if (Math.abs(p.x - tx) < 6) tx = RG.clamp(gx, best.x + 14, best.x + best.w - 14);
          const near = Math.abs(p.x - RG.clamp(p.x, best.x - 10, best.x + best.w + 10)) < 30;
          const dirB = Math.sign(best.x + best.w / 2 - p.x);
          const edge = p.plat && !p.plat.ground && p.plat.w && (p.x + dirB * 22 < p.plat.x || p.x + dirB * 22 > p.plat.x + p.plat.w);
          if (p.onGround && (near || edge)) out.jump = true;
        }
      } else if (dy > 40 && p.plat && !p.plat.ground && Math.abs(p.x - gx) < 150) out.down = true;
      const dx = tx - p.x;
      out.x = Math.abs(dx) < 6 ? 0 : Math.sign(dx);
      // uçurum kontrolü: önünde zemin yoksa
      if (out.x && p.onGround) {
        const ahead = p.x + out.x * 26;
        if (!supportUnder(ahead, p.y)) {
          // karşıda zemin varsa atla, yoksa dur
          const far = p.x + out.x * 150;
          if (supportUnder(far, p.y - 60) && Math.abs(gx - p.x) > 30) out.jump = true; else out.x = 0;
        }
      }
      return out;
    }
    function botThink(p, dt) {
      const s = cfg.s, ai = p.ai;
      ai.t -= dt;
      const zx = zone.x + zone.w / 2;
      if (ai.t <= 0) {
        ai.t = 0.1 + (1 - s) * 0.3 + Math.random() * 0.08;
        ai.gx = RG.clamp(zx + RG.rand(-zone.w * 0.3, zone.w * 0.3), zone.x + 12, zone.x + zone.w - 12); ai.gy = zone.y;
        if (Math.random() < (1 - s) * 0.25) { ai.gx = RG.rand(100, 860); ai.gy = 490; } // acemi bot dalar
      }
      const nav = navigate(p, ai.gx, ai.gy);
      // dövüş
      let act = false, actHeld = false;
      let foe = null, fd = 1e9;
      for (const o of pl) { if (o === p || o.dead > 0) continue; const d = Math.abs(o.x - p.x) + Math.abs(o.y - p.y) * 2; if (d < fd) { fd = d; foe = o; } }
      if (foe && Math.abs(foe.y - p.y) < 34 && Math.abs(foe.x - p.x) < 60 + s * 30) {
        if (inZone(p) || inZone(foe) || Math.random() < 0.4) {
          nav.x = Math.abs(foe.x - p.x) > 30 ? Math.sign(foe.x - p.x) : 0;
          if (nav.x === 0) p.face = Math.sign(foe.x - p.x) || p.face;
          if (p.punchCd <= 0 && ai.holdFor <= 0 && Math.random() < 0.25 + s * 0.5) {
            ai.holdFor = Math.random() < s * 0.6 ? 0.45 : 0.05;
          }
        }
      }
      if (ai.holdFor > 0) {
        ai.holdFor -= dt; actHeld = ai.holdFor > 0;
        if (!ai.pressed) { act = true; ai.pressed = true; }
        if (!actHeld) ai.pressed = false;
      }
      if (nav.jump && Math.random() > 0.2 + s * 0.8) nav.jump = false;
      return { x: nav.x, jump: nav.jump, jumpHeld: nav.jump || p.vy < 0, down: nav.down, act, actHeld };
    }
    function input(p) {
      const st = host.stick ? host.stick(p.k.u[0]) : null;
      let x = (anyDown(host, p.k.r) ? 1 : 0) - (anyDown(host, p.k.l) ? 1 : 0);
      let down = anyDown(host, p.k.d);
      if (st) { x = Math.abs(st.x) > 0.25 ? st.x : 0; down = down || st.y > 0.7; }
      return { x, jump: anyHit(host, p.k.u), jumpHeld: anyDown(host, p.k.u), down, act: anyHit(host, p.k.a), actHeld: anyDown(host, p.k.a) };
    }

    function punch(p, power) {
      p.punchT = 0.14; p.punchCd = power > 0.35 ? 0.6 : 0.38; p.heavy = power > 0.35;
      host.sfx(p.heavy ? 'heavy' : 'whoosh');
      const hx = p.x + p.face * 24;
      for (const o of pl) {
        if (o === p || o.dead > 0 || o.inv > 0) continue;
        if (Math.abs(o.x - hx) < 26 && Math.abs((o.y - PH / 2) - (p.y - PH / 2)) < 30) {
          const k = p.heavy ? 1 + power * 1.4 : 1;
          o.vx = p.face * 360 * k; o.vy = -260 * (p.heavy ? 1.4 : 1); o.stunT = p.heavy ? 0.55 : 0.28; o.charge = 0;
          o.onGround = false; p.hitsDone++;
          host.sfx(p.heavy ? 'explosion' : 'hit'); shake = p.heavy ? 8 : 3;
          parts.burst(o.x, o.y - PH / 2, { n: p.heavy ? 22 : 10, color: [p.c, '#fff', '#ffd23a'], speed: p.heavy ? 280 : 180, life: 0.4 });
        }
      }
    }

    function physics(p, inp, dt) {
      p.punchT = Math.max(0, p.punchT - dt); p.punchCd = Math.max(0, p.punchCd - dt);
      p.stunT = Math.max(0, p.stunT - dt); p.inv = Math.max(0, p.inv - dt); p.dropT = Math.max(0, p.dropT - dt);
      if (p.stunT > 0) inp = { x: 0 };
      // yumruk: bas-bırak (basılı tutunca güç toplar)
      if (inp.act && p.punchCd <= 0 && p.charge <= 0) p.charge = 0.001;
      if (p.charge > 0) {
        if (inp.actHeld && p.stunT <= 0) p.charge = Math.min(0.7, p.charge + dt);
        else { const pw = p.charge; p.charge = 0; if (p.stunT <= 0) punch(p, pw); }
      }
      const sp = SPD * (p.charge > 0.1 ? 0.55 : 1);
      if (p.stunT <= 0 || p.onGround) p.vx += (inp.x * sp - p.vx) * Math.min(1, (p.stunT > 0 ? 2 : 13) * dt);
      if (inp.x && p.stunT <= 0 && p.charge <= 0.1) p.face = Math.sign(inp.x);
      if (inp.jump) p.jbuf = 0.12; else p.jbuf = Math.max(0, p.jbuf - dt);
      p.coyote = p.onGround ? 0.09 : Math.max(0, p.coyote - dt);
      if (p.jbuf > 0 && p.coyote > 0) { p.vy = -JV; p.jbuf = 0; p.coyote = 0; p.onGround = false; host.sfx('jump'); }
      if (!inp.jumpHeld && p.vy < -260 && p.stunT <= 0) p.vy += G * 1.4 * dt;
      if (inp.down && p.onGround && p.plat && !p.plat.ground) { p.dropT = 0.22; p.onGround = false; p.y += 2; }
      p.vy = Math.min(p.vy + G * dt, 1100);
      const prevY = p.y;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (map.edgeOut) { /* kale: kenardan düşülebilir */ }
      else if (p.x < 0 || p.x > W) { /* kenardan çıkan uçar */ }
      p.onGround = false; p.plat = null;
      if (p.vy >= 0) for (const s of sup) {
        if (s.ground ? false : p.dropT > 0) continue;
        if (p.x >= s.x - 6 && p.x <= s.x + s.w + 6 && prevY <= s.y + 1 && p.y >= s.y) { p.y = s.y; p.vy = 0; p.onGround = true; p.plat = s; break; }
      }
      // zemin bloklarının yan duvarları
      for (const s of map.ground) {
        if (p.y > s.y + 4 && p.x > s.x - PW / 2 && p.x < s.x + s.w + PW / 2) {
          if (p.x < s.x + s.w / 2) p.x = s.x - PW / 2; else p.x = s.x + s.w + PW / 2;
          p.vx = 0;
        }
      }
      if (Math.abs(p.vx) > 20 && p.onGround) p.walk += dt * Math.abs(p.vx) / 14;
      // düştü / ekrandan uçtu
      if (p.y > H + 60 || p.x < -80 || p.x > W + 80) {
        p.dead = 1.4; p.falls++; shake = 6;
        const lost = Math.min(p.score, 5); p.score -= lost;
        host.sfx('die');
        parts.burst(RG.clamp(p.x, 10, W - 10), Math.min(p.y, H - 10), { n: 24, color: map.pit === 'lava' ? ['#ffb020', '#ff3b00', '#fff'] : [p.c, '#fff'], speed: 260, life: 0.7, angle: -Math.PI / 2, spread: 1.2 });
        if (lost > 0) floats.push({ x: RG.clamp(p.x, 40, W - 40), y: 470, s: '-' + Math.round(lost), c: '#ff5a5a', t: 1.2 });
      }
    }

    function finish(w) {
      state = 'end'; stT = 0; winner = w;
      if (done) return; done = true;
      host.sfx('whistle');
      const s = host.load();
      const upd = { played: (s.played || 0) + 1, crowns: (s.crowns || 0) + (pl[w].human ? 1 : 0) };
      if (tour >= 0) {
        const won = w === 0;
        const maxOther = Math.max(...pl.slice(1).map((p) => p.score));
        earned = won ? 1 + (maxOther < 60 ? 1 : 0) + (pl[0].falls === 0 ? 1 : 0) : 0;
        const st = (s.st || []).slice(); st[tour] = Math.max(st[tour] || 0, earned); upd.st = st;
        if (won) upd.tour = Math.max(s.tour || 0, Math.min(TOUR.length - 1, tour + 1));
        if (won && tour === TOUR.length - 1) upd.champ = 1;
      }
      host.save(upd);
      setTimeout(() => host.sfx(pl[w].human ? 'win' : 'lose'), 600);
    }

    function update(dt) {
      parts.update(dt);
      stT += dt;
      if (shake > 0) shake = Math.max(0, shake - dt * 30);
      for (const f of floats) { f.t -= dt; f.y -= dt * 30; }
      floats = floats.filter((f) => f.t > 0);
      const anyKey = () => host.hit('Space') || host.hit('Enter') || host.hit('Tap') || PK.slice(0, cfg.h).some((k) => anyHit(host, k.a));
      if (state === 'end') {
        if (stT > 1.5 && anyKey()) {
          if (tour >= 0 && winner === 0 && tour < TOUR.length - 1) host.setMode('T' + (tour + 1));
          else host.setMode(mode);
        }
        return;
      }
      if (state === 'intro') {
        for (const p of pl) physics(p, { x: 0 }, dt);
        if (stT > 1.8) { state = 'play'; host.sfx('whistle'); }
        return;
      }
      clock += dt;
      zoneT -= dt;
      if (zoneT < 2.5 && !nextZone) nextZone = pickNextZone();
      if (zoneT <= 0) { zone = nextZone || pickNextZone(); nextZone = null; zoneT = MOVE_T; host.sfx('powerup'); parts.burst(zone.x + zone.w / 2, zone.y - 50, { n: 24, color: ['#ffd23a', '#fff'], speed: 200, life: 0.5 }); }
      for (const p of pl) {
        if (p.dead > 0) { p.dead -= dt; if (p.dead <= 0) { p.dead = 0; respawn(p); } continue; }
        const inp = p.human ? input(p) : botThink(p, dt);
        physics(p, inp, dt);
      }
      // oyuncu itişmesi (hafif)
      for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) {
        const A = pl[a], B = pl[b]; if (A.dead > 0 || B.dead > 0) continue;
        const dx = B.x - A.x; if (Math.abs(dx) < PW && Math.abs(A.y - B.y) < PH * 0.8) { const pen = (PW - Math.abs(dx)) / 2 * Math.sign(dx || 1); A.x -= pen * 0.5; B.x += pen * 0.5; }
      }
      // puanlama
      const inside = pl.filter((p) => inZone(p));
      contested = inside.length > 1;
      owner = inside.length === 1 ? inside[0] : null;
      for (const p of pl) p.crown = p === owner;
      if (owner) {
        owner.score = Math.min(GOAL, owner.score + RATE * dt);
        tickAcc += dt; if (tickAcc > 0.5) { tickAcc = 0; host.sfx('tick'); }
        if (Math.random() < dt * 12) parts.burst(owner.x, owner.y - PH - 8, { n: 1, color: '#ffd23a', speed: 50, life: 0.5, angle: -Math.PI / 2, spread: 0.8 });
        if (owner.score >= GOAL) finish(owner.i);
      }
    }

    function draw(ctx) {
      const t = performance.now() / 1000;
      ctx.save();
      if (shake > 0) ctx.translate(RG.rand(-shake, shake), RG.rand(-shake, shake));
      drawMap(ctx, map, t);
      if (nextZone) { ctx.globalAlpha = 0.3 + 0.3 * Math.sin(t * 12); ctx.strokeStyle = '#fff'; ctx.setLineDash([4, 6]); ctx.lineWidth = 2; ctx.strokeRect(nextZone.x, nextZone.y - 96, nextZone.w, 96); ctx.setLineDash([]); ctx.globalAlpha = 1; }
      drawZone(ctx, zone, t, owner, contested, zoneT < 2.5);
      for (const p of pl) drawFighter(ctx, p, t);
      parts.draw(ctx);
      for (const f of floats) { ctx.globalAlpha = Math.min(1, f.t * 2); RG.text(ctx, f.s, f.x, f.y, { size: 16, color: f.c, shadow: true }); }
      ctx.globalAlpha = 1;
      ctx.restore();
      // puan çubukları
      pl.forEach((p, k) => {
        const x = 14 + k * 150;
        ctx.fillStyle = 'rgba(5,3,15,.85)'; ctx.fillRect(x, 8, 140, 42);
        ctx.strokeStyle = p.c; ctx.lineWidth = 2; ctx.strokeRect(x, 8, 140, 42);
        RG.text(ctx, (p.crown ? '👑 ' : '') + p.label + (p.human ? ' [' + KEYNAMES[p.i] + ']' : ''), x + 70, 19, { size: 11, color: p.c, shadow: false });
        ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(x + 8, 30, 124, 12);
        ctx.fillStyle = p.c; ctx.fillRect(x + 8, 30, 124 * p.score / GOAL, 12);
        RG.text(ctx, Math.floor(p.score) + '', x + 70, 36, { size: 10, color: '#000', shadow: false });
      });
      RG.text(ctx, map.n, 870, 18, { size: 13, color: '#fff' });
      RG.text(ctx, contested ? '⚔ ÇEKİŞMELİ' : owner ? '👑 ' + owner.label : 'Taç boşta', 870, 38, { size: 12, color: contested ? '#ff5a5a' : owner ? owner.c : '#ffd23a' });
      if (tour >= 0) RG.text(ctx, 'TURNUVA ' + (tour + 1) + '/' + TOUR.length + ': ' + TOUR[tour].n, 480, 64, { size: 11, color: '#8f87bd', shadow: false });
      if (state === 'intro') {
        RG.text(ctx, map.n.toLocaleUpperCase('tr'), 480, 200, { size: 40, color: '#fff', glow: '#ffd23a' });
        RG.text(ctx, 'Taç alanında TEK BAŞINA dur, ' + GOAL + ' puana ilk ulaş!', 480, 240, { size: 16, color: '#ffe94a' });
        RG.text(ctx, 'Aksiyon: yumruk • basılı tut: güçlü yumruk • uçuruma düşen 5 puan kaybeder', 480, 268, { size: 13, color: '#fff' });
      }
      if (state === 'end' && stT > 0.4) {
        ctx.fillStyle = 'rgba(0,0,0,.75)'; ctx.fillRect(0, 160, W, 230);
        const w = pl[winner];
        RG.text(ctx, 'TAHT EL DEĞİŞTİRDİ', 480, 195, { size: 20, color: '#ccc' });
        RG.text(ctx, cfg.h === 1 ? (winner === 0 ? '👑 KRAL SENSİN!' : 'BOT TAHTA OTURDU') : '👑 ' + w.label + ' KRAL!', 480, 245, { size: 42, color: w.c, glow: '#fff' });
        if (tour >= 0) {
          RG.text(ctx, stars(earned), 480, 295, { size: 34, color: '#ffe94a', glow: '#ffe94a' });
          RG.text(ctx, '★ Kazan   ★ Rakipleri 60 puanın altında tut   ★ Hiç düşme', 480, 330, { size: 12, color: '#bbb' });
          if (winner === 0 && tour === TOUR.length - 1) RG.text(ctx, '🏆 TURNUVA ŞAMPİYONU!', 480, 352, { size: 18, color: '#ffe94a' });
        }
        if (stT > 1.5) RG.text(ctx, tour >= 0 && winner === 0 && tour < TOUR.length - 1 ? 'Space / Enter: Sonraki aşama' : 'Space / Enter: Tekrar', 480, 374, { size: 14, color: '#00f0ff' });
      }
    }
    return { update, draw, dbg: () => ({ pl, state, zone, owner, winner }) };
  }

  const ST = (i) => ({ stick: [PK[i].u[0], PK[i].d[0], PK[i].l[0], PK[i].r[0]], c: COLORS[i] });
  const JB = (i, l) => ({ k: PK[i].u[0], l: l || 'ZIPLA', c: COLORS[i] });
  const PB = (i, l) => ({ k: PK[i].a[0], l: l || 'YUMRUK', c: COLORS[i], big: true });
  Portal.register('kralin-tepesi', {
    controls: [['1P', 'WASD + Space'], ['2P', 'Oklar + Enter'], ['3P', 'IJKL + O'], ['4P', 'Num 8456 + Num0 (TFGH + Y)'], ['Aksiyon', 'Yumruk (basılı tut: güçlü)'], ['Aşağı', 'Platformdan in']],
    touch(mode) {
      const h = /^T/.test(mode) ? 1 : (MODES[mode] || { h: 1 }).h;
      if (h === 1) return { tap: 'Tap', left: [[ST(0)]], right: [[{ col: [JB(0), PB(0)] }]] };
      if (h === 2) return { tap: false, leftTitle: '1P', rightTitle: '2P', left: [[ST(0), { col: [JB(0), PB(0, 'VUR')] }]], right: [[{ col: [JB(1), PB(1, 'VUR')] }, ST(1)]] };
      return { tap: false, left: [[ST(2), { col: [JB(2, '↑'), PB(2, '3P')] }], [ST(0), { col: [JB(0, '↑'), PB(0, '1P')] }]], right: h >= 4 ? [[{ col: [JB(3, '↑'), PB(3, '4P')] }, ST(3)], [{ col: [JB(1, '↑'), PB(1, '2P')] }, ST(1)]] : [[{ col: [JB(1, '↑'), PB(1, '2P')] }, ST(1)]] };
    },
    modes(s) {
      const st = s.st || [], open = s.tour || 0;
      return [
        { id: 'b1', label: '1P vs Bot', sub: 'Tek rakip' },
        { id: 'b3', label: '1P vs 3 Bot', sub: 'Taht kavgası' },
        { id: '2p', label: '2 Oyuncu', sub: 'WASD ve Oklar' },
        { id: '2pb', label: '2 Oyuncu + 2 Bot', sub: 'Dörtlü kaos' },
        { id: '3p', label: '3 Oyuncu', sub: '+ IJKL', devices: 'tablet-pc' },
        { id: '3pb', label: '3 Oyuncu + 1 Bot', sub: 'Dörtlü kaos', devices: 'tablet-pc' },
        { id: '4p', label: '4 Oyuncu', sub: '+ Numpad / TFGH', devices: 'tablet-pc' },
      ].concat(TOUR.map((o, i) => ({ id: 'T' + i, label: 'Turnuva ' + (i + 1) + ': ' + o.n, sub: i <= open ? MAPS[i % MAPS.length].n + ' ' + stars(st[i] || 0) : 'Önceki aşamayı kazan', locked: i > open })));
    },
    stat(s) {
      if (!s.played) return '';
      const tot = (s.st || []).reduce((a, b) => a + (b || 0), 0);
      return (s.champ ? '🏆 ' : '') + 'Turnuva ★' + tot + '/' + TOUR.length * 3 + ' • 👑 ' + (s.crowns || 0);
    },
    cover, create,
  });
})();
