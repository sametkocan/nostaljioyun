/* ==========================================================
   MADEN ARABASI EKİBİ  (2 kişilik co-op refleks)
   Vagon üç katlı raylarda hızla ilerler.
   MAKASÇI (W / S): bir sonraki makası yukarı / aşağı ayarlar. Kırık ray, çıkmaz ve TNT'den kaçın, altına uzan.
   NİŞANCI (↑ / ↓ nişan, Enter ateş): tavandan düşen kayaları ve yarasaları vurur.
   Her maden 5 tünel. Tüneller arasında vagon onarılır. 5 maden + Sonsuz koşu.
   Tek kişi: Makasçı ya da Nişancı ol, diğer görevi bot yapsın (veya ikisini birden sen yap).
   ========================================================== */
(function () {
  'use strict';
  const W = 960, H = 540, CX = 250;
  const LANES = [205, 320, 435];
  const MINES = [
    { n: 'Kömür Ocağı', col: '#3a2e26', rock: '#6a5a4a', glow: '#ffb43a', v0: 250, rocks: 0.55, haz2: 0.0, bats: 0, len: 4200 },
    { n: 'Bakır Damarı', col: '#3a2a22', rock: '#8a5a3a', glow: '#ff8a3a', v0: 285, rocks: 0.7, haz2: 0.15, bats: 0.1, len: 4600 },
    { n: 'Kristal Mağara', col: '#1e2a3a', rock: '#4a6a8a', glow: '#7ad8ff', v0: 320, rocks: 0.85, haz2: 0.25, bats: 0.25, len: 5000 },
    { n: 'Lav Tüneli', col: '#3a1a14', rock: '#8a3a2a', glow: '#ff5a2a', v0: 355, rocks: 1.0, haz2: 0.35, bats: 0.3, len: 5400 },
    { n: 'Altın Kalbi', col: '#2e2a14', rock: '#8a7a3a', glow: '#ffd23f', v0: 390, rocks: 1.15, haz2: 0.45, bats: 0.45, len: 5800 },
  ];
  const ROLES = [
    { id: '2p', n: '2 Kişi', d: 'W/S makas  •  ↑/↓ + Enter nişancı' },
    { id: 'sw', n: 'Tek: Makasçı', d: 'Sen makası yönet, bot kayaları vursun' },
    { id: 'gun', n: 'Tek: Nişancı', d: 'Sen kayaları vur, bot makası yönetsin' },
    { id: 'both', n: 'Tek: İkisi Birden', d: 'Bot yok, iki görev de sende' },
  ];
  const stars = (n) => '★★★'.slice(0, n) + '☆☆☆'.slice(0, 3 - n);
  function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

  function drawCart(ctx, x, y, t, aim, lever, hurt, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0);
    if (hurt > 0 && Math.sin(t * 40) > 0) ctx.globalAlpha = 0.45;
    // tekerlekler
    for (const wx of [-30, 30]) {
      ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(wx, -8, 10, 0, 7); ctx.fill();
      ctx.strokeStyle = '#888'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(wx + Math.cos(t * 20) * 8, -8 + Math.sin(t * 20) * 8); ctx.lineTo(wx - Math.cos(t * 20) * 8, -8 - Math.sin(t * 20) * 8); ctx.stroke();
    }
    // makasçı (arkada)
    ctx.fillStyle = '#e8b48a'; ctx.fillRect(-34, -70, 14, 14);
    ctx.fillStyle = '#ffd23f'; ctx.fillRect(-36, -76, 18, 7); ctx.fillStyle = '#fff'; ctx.fillRect(-29, -79, 4, 4);
    ctx.fillStyle = '#4fc3ff'; ctx.fillRect(-36, -56, 18, 22);
    // kol
    ctx.strokeStyle = '#8a8a8a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-44, -20); ctx.lineTo(-44 + lever * -10, -50 + Math.abs(lever) * 4); ctx.stroke();
    ctx.fillStyle = lever < 0 ? '#39ff88' : lever > 0 ? '#ff8a3a' : '#ddd'; ctx.beginPath(); ctx.arc(-44 + lever * -10, -50 + Math.abs(lever) * 4, 5, 0, 7); ctx.fill();
    // nişancı (önde)
    ctx.fillStyle = '#e8b48a'; ctx.fillRect(14, -66, 14, 14);
    ctx.fillStyle = '#c83a3a'; ctx.fillRect(12, -72, 18, 7);
    ctx.fillStyle = '#9be15d'; ctx.fillRect(12, -52, 18, 20);
    ctx.save(); ctx.translate(22, -44); ctx.rotate(aim);
    ctx.fillStyle = '#555'; ctx.fillRect(0, -4, 34, 8); ctx.fillStyle = '#8a5a2a'; ctx.fillRect(-6, -6, 12, 12); ctx.fillStyle = '#ccc'; ctx.fillRect(30, -5, 6, 10);
    ctx.restore();
    // kasa
    ctx.fillStyle = '#6a4a2a'; ctx.beginPath(); ctx.moveTo(-50, -44); ctx.lineTo(50, -44); ctx.lineTo(42, -12); ctx.lineTo(-42, -12); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#8a8a90'; ctx.fillRect(-50, -46, 100, 5); ctx.fillRect(-46, -30, 92, 3);
    ctx.fillStyle = '#3a2a1a'; for (const bx of [-30, 0, 30]) ctx.fillRect(bx - 2, -42, 4, 28);
    ctx.restore();
  }

  function cover(ctx, w, h, t) {
    ctx.save(); ctx.scale(w / W, h / H);
    ctx.fillStyle = '#1a1410'; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 8; i++) { const x = ((i * 160 - t * 120) % (W + 160) + W + 160) % (W + 160) - 80; ctx.fillStyle = '#4a3420'; ctx.fillRect(x, 60, 18, 420); ctx.fillRect(x - 30, 60, 78, 16); ctx.fillStyle = 'rgba(255,180,60,.25)'; ctx.beginPath(); ctx.arc(x + 9, 110, 40, 0, 7); ctx.fill(); }
    for (const ly of LANES) { ctx.fillStyle = '#5a4a3a'; for (let x = (-t * 300) % 30; x < W; x += 30) ctx.fillRect(x, ly, 18, 6); ctx.fillStyle = '#9a9aa0'; ctx.fillRect(0, ly - 3, W, 4); }
    drawCart(ctx, 330, LANES[1], t, -0.8 + Math.sin(t) * 0.3, Math.sin(t * 2) > 0 ? -1 : 1, 0, 0);
    ctx.fillStyle = '#7a6a5a'; ctx.beginPath(); ctx.arc(620, 140 + (t * 120) % 200, 20, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(760, LANES[0] - 20, 10, 0, 7); ctx.fill();
    RG.text(ctx, 'MADEN ARABASI', 520, 150, { size: 60, color: '#ffb43a', glow: '#ff6a3d' });
    RG.text(ctx, 'EKİBİ', 520, 212, { size: 50, color: '#fff', glow: '#ffb43a' });
    ctx.restore();
  }

  function create(host) {
    const mode = host.mode || 'M0';
    const endless = mode === 'sonsuz';
    const mi = endless ? 0 : +mode.slice(1) || 0;
    const parts = new RG.Particles();
    const save0 = host.load();
    let role = save0.role || 0;
    const S = {
      state: 'role', stT: 0, t: 0, tun: 0, M: MINES[mi], hp: 5, maxHp: 5, gold: 0, goldAll: 0, dmg: 0,
      wx: 0, v: 0, lane: 1, laneY: LANES[1], from: 1, trans: 0, sw: 0, aim: -0.7, cool: 0,
      track: null, rocks: [], bullets: [], bats: [], rockT: 2, hurt: 0, shake: 0, msg: null, earned: 0, dist: 0, best: false,
      botSwT: 0, lastJ: -1,
    };
    const sel = { i: role };

    function genTrack(seedN) {
      const M = endless ? MINES[Math.min(4, Math.floor(S.tun / 3))] : S.M;
      const R = rng(seedN * 7919 + 13);
      const L = endless ? 4200 : M.len + S.tun * 300;
      const js = [];
      let x = 700;
      while (x < L) { js.push(x); x += 430 + R() * 240 - Math.min(120, S.tun * 15); }
      const segs = js.map((jx, k) => {
        const nx = js[k + 1] || jx + 600;
        const haz = [null, null, null];
        const gold = [false, false, false];
        if (k > 0) {
          const r = R();
          const hz2 = (endless ? Math.min(0.5, S.tun * 0.05) : M.haz2 + S.tun * 0.03);
          const types = ['gap', 'end', 'tnt'];
          if (r < hz2) { haz[0] = types[Math.floor(R() * 3)]; haz[2] = types[Math.floor(R() * 3)]; }
          else if (r < 0.88) haz[Math.floor(R() * 3)] = types[Math.floor(R() * 3)];
          for (let l = 0; l < 3; l++) if (!haz[l] && R() < 0.4) gold[l] = true;
        }
        return { x: jx, nx, haz, hx: jx + 220 + R() * Math.max(40, nx - jx - 380), gold, gx: jx + 160 + R() * 60, took: [false, false, false], hit: false };
      });
      return { js, segs, len: L };
    }
    function startTunnel() {
      S.track = genTrack((endless ? 777 : mi * 100) + S.tun + (endless ? Math.floor(Math.random() * 1000) : 0));
      if (endless) S.track.len = 1e12;
      S.wx = 0; S.lane = 1; S.from = 1; S.trans = 0; S.laneY = LANES[1]; S.sw = 0; S.lastJ = -1;
      S.rocks = []; S.bullets = []; S.bats = []; S.rockT = 2;
      const M = endless ? MINES[Math.min(4, Math.floor(S.tun / 3))] : S.M;
      S.v = endless ? 250 + S.tun * 18 : M.v0 + S.tun * 14;
      S.state = 'intro'; S.stT = 0;
      for (const sg of S.track.segs) for (let l = 0; l < 3; l++) if (sg.gold[l]) S.goldAll++;
    }
    const bots = () => ({ sw: role === 2, gun: role === 1 });
    const curM = () => (endless ? MINES[Math.min(4, Math.floor(S.tun / 3))] : S.M);

    function crash(why) {
      if (S.hurt > 0) return;
      S.hp -= 1; S.dmg++; S.hurt = 1.4; S.shake = 14; S.v = Math.max(200, S.v * 0.8);
      host.sfx('explosion');
      parts.burst(CX, S.laneY - 30, { n: 30, color: ['#ffb43a', '#888', '#6a4a2a'], speed: 300, life: 0.6 });
      S.msg = { txt: why, t: 1.2 };
      if (S.hp <= 0) over(false);
    }
    function over(won) {
      S.state = won ? 'win' : 'over'; S.stT = 0;
      const s = host.load(), upd = { goldTot: (s.goldTot || 0) + S.gold, played: (s.played || 0) + 1, role };
      if (endless) { if (Math.floor(S.dist) > (s.endless || 0)) { upd.endless = Math.floor(S.dist); S.best = true; } }
      else if (won) {
        S.earned = 1 + (S.dmg <= 1 ? 1 : 0) + (S.gold >= Math.ceil(S.goldAll * 0.6) ? 1 : 0);
        const st = (s.st || []).slice(); st[mi] = Math.max(st[mi] || 0, S.earned); upd.st = st;
        upd.un = Math.max(s.un || 1, Math.min(MINES.length, mi + 2));
        if (mi === MINES.length - 1) upd.champ = 1;
      }
      host.save(upd);
      host.sfx(won ? 'win' : 'lose');
    }

    function nextJunction() {
      const js = S.track.js;
      for (let k = 0; k < js.length; k++) if (js[k] > S.wx + CX) return k;
      return -1;
    }
    function botSwitch(dt) {
      const k = nextJunction(); if (k < 0) return;
      const sg = S.track.segs[k];
      if (S.lastJ === k) return;
      S.botSwT -= dt; if (S.botSwT > 0) return;
      const opts = [S.lane - 1, S.lane, S.lane + 1].filter((l) => l >= 0 && l < 3);
      let best = S.lane, bs = -1e9;
      for (const l of opts) {
        let sc = 0;
        if (sg.haz[l]) sc -= 100;
        if (sg.gold[l]) sc += 5;
        if (l === 1) sc += 1;
        if (l === S.lane) sc += 0.5;
        if (sc > bs) { bs = sc; best = l; }
      }
      S.sw = best < S.lane ? -1 : best > S.lane ? 1 : 0;
      S.lastJ = k; S.botSwT = 0.25;
    }
    function botGun(dt) {
      // en acil kaya / yarasa
      let tgt = null, tb = 1e9;
      const px = CX + 22, py = S.laneY - 44;
      for (const r of S.rocks) { const tt = (S.laneY - 60 - r.y) / Math.max(60, r.vy) + Math.abs(r.sx - CX) / 600; if (r.sx > CX - 30 && r.sx < W && tt < tb) { tb = tt; tgt = r; } }
      for (const b of S.bats) { const tt = (b.sx - CX) / 300; if (b.sx > CX && b.sx < W && tt < tb) { tb = tt; tgt = b; } }
      if (!tgt) { S.aim += (-0.7 - S.aim) * dt * 3; return false; }
      let tx = tgt.sx, ty = tgt.y;
      for (let it = 0; it < 3; it++) {
        const ft = Math.hypot(tx - px, ty - py) / 900 + 0.03;
        tx = tgt.sx - S.v * ft + (tgt.vx || 0) * ft - (tgt.vx ? S.v * 0.2 * ft * -1 : 0);
        ty = tgt.y + (tgt.vy || 0) * ft + 0.5 * (tgt.g || 0) * ft * ft;
      }
      const want = Math.atan2(ty - py, tx - px);
      const dA = RG.angleDiff(S.aim, want);
      S.aim += RG.clamp(dA, -dt * 4, dt * 4);
      return Math.abs(dA) < 0.07;
    }
    function fire() {
      const px = CX + 22, py = S.laneY - 44;
      S.bullets.push({ x: px + Math.cos(S.aim) * 34, y: py + Math.sin(S.aim) * 34, vx: Math.cos(S.aim) * 900, vy: Math.sin(S.aim) * 900, life: 1 });
      S.cool = 0.22; host.sfx('shoot');
    }

    function update(dt) {
      parts.update(dt);
      S.t += dt; S.stT += dt;
      S.shake = Math.max(0, S.shake - dt * 30);
      if (S.msg) { S.msg.t -= dt; if (S.msg.t <= 0) S.msg = null; }
      if (S.state === 'role') {
        if (host.hit('ArrowUp') || host.hit('KeyW') || host.hit('ArrowLeft') || host.hit('KeyA')) { sel.i = (sel.i + 3) % 4; host.sfx('click'); }
        if (host.hit('ArrowDown') || host.hit('KeyS') || host.hit('ArrowRight') || host.hit('KeyD')) { sel.i = (sel.i + 1) % 4; host.sfx('click'); }
        if (host.hit('Enter') || host.hit('Space') || host.hit('Tap')) { role = sel.i; host.save({ role }); startTunnel(); host.sfx('powerup'); }
        return;
      }
      if (S.state === 'over' || S.state === 'win') {
        if (S.stT > 1.5 && (host.hit('Enter') || host.hit('Space') || host.hit('Tap'))) host.setMode(S.state === 'win' && mi < MINES.length - 1 ? 'M' + (mi + 1) : mode);
        return;
      }
      if (S.state === 'between') {
        if (S.stT > 2.2) { S.tun++; startTunnel(); }
        return;
      }
      if (S.state === 'intro') { if (S.stT > 1.6) { S.state = 'run'; S.stT = 0; } }
      const run = S.state === 'run';
      const B = bots();
      // makas
      if (!B.sw) {
        const up = (role === 0 ? host.hit('KeyW') : host.hit('KeyW') || (role !== 3 && host.hit('ArrowUp')));
        const dn = (role === 0 ? host.hit('KeyS') : host.hit('KeyS') || (role !== 3 && host.hit('ArrowDown')));
        if (up) { S.sw = S.sw === -1 ? 0 : -1; host.sfx('click'); }
        if (dn) { S.sw = S.sw === 1 ? 0 : 1; host.sfx('click'); }
      } else botSwitch(dt);
      // nişancı
      S.cool -= dt;
      if (!B.gun) {
        const two = role === 0 || role === 3;
        const u = host.down('ArrowUp') || (!two && host.down('KeyW')), d = host.down('ArrowDown') || (!two && host.down('KeyS'));
        if (u) S.aim = Math.max(-Math.PI + 0.15, S.aim - dt * 2.6);
        if (d) S.aim = Math.min(0.25, S.aim + dt * 2.6);
        if ((host.down('Enter') || host.down('KeyL') || (role !== 0 && host.down('Space'))) && S.cool <= 0) fire();
      } else if (botGun(dt) && S.cool <= 0) fire();
      if (!run) return;
      // ilerleme
      const M = curM();
      S.v += dt * (endless ? 2.5 : 1.2);
      if (S.hurt > 0) S.hurt -= dt;
      const dx = S.v * dt;
      const prevX = S.wx;
      S.wx += dx; S.dist += dx / 10;
      // makas geçişi
      const js = S.track.js;
      for (let k = 0; k < js.length; k++) {
        const jx = js[k];
        if (prevX + CX < jx && S.wx + CX >= jx) {
          const nl = RG.clamp(S.lane + S.sw, 0, 2);
          if (nl !== S.lane) { S.from = S.lane; S.lane = nl; S.trans = 1; host.sfx('whoosh'); }
          S.sw = 0;
          if (B.sw) S.lastJ = k;
        }
      }
      if (S.trans > 0) { S.trans = Math.max(0, S.trans - dx / 150); }
      const k2 = 1 - S.trans, ease = k2 * k2 * (3 - 2 * k2);
      S.laneY = LANES[S.from] + (LANES[S.lane] - LANES[S.from]) * ease;
      // tehlike ve altın
      for (const sg of S.track.segs) {
        if (sg.x > S.wx + W + 200) break;
        if (sg.nx < S.wx - 200) continue;
        const ax = sg.hx - S.wx;
        if (!sg.hit && sg.haz[S.lane] && S.trans < 0.4 && Math.abs(ax - CX) < 30) {
          sg.hit = true;
          crash(sg.haz[S.lane] === 'gap' ? 'Kırık ray!' : sg.haz[S.lane] === 'end' ? 'Çıkmaz yol!' : 'TNT!');
          if (sg.haz[S.lane] === 'tnt') parts.burst(CX + 30, S.laneY - 20, { n: 40, color: ['#ff3b1f', '#ffe94a', '#fff'], speed: 400, life: 0.6 });
        }
        for (let l = 0; l < 3; l++) {
          if (!sg.gold[l] || sg.took[l]) continue;
          const gx = sg.gx - S.wx;
          if (Math.abs(gx - CX) < 40 && Math.abs(LANES[l] - S.laneY) < 40) { sg.took[l] = true; S.gold++; host.sfx('coin'); parts.burst(gx, LANES[l] - 40, { n: 12, color: ['#ffd23f', '#fff'], speed: 160, life: 0.4 }); }
        }
      }
      // kayalar
      S.rockT -= dt;
      const rate = endless ? 0.5 + S.tun * 0.12 : M.rocks + S.tun * 0.08;
      if (S.rockT <= 0) {
        S.rockT = RG.rand(1.2, 2.4) / rate;
        const tf = RG.rand(1.7, 2.4), big = Math.random() < 0.25 + S.tun * 0.03;
        const sx = CX + S.v * tf + RG.rand(-20, 20);
        if (sx < W + 60) {
          const ty = S.laneY - 40;
          S.rocks.push({ wx: S.wx + sx, sx, y: 40, vy: 0, g: 2 * (ty - 40) / (tf * tf), r: big ? 24 : 16, hp: big ? 2 : 1, rot: 0, ty });
          host.sfx('tick');
        }
      }
      for (let i = S.rocks.length - 1; i >= 0; i--) {
        const r = S.rocks[i];
        r.vy += r.g * dt; r.y += r.vy * dt; r.sx = r.wx - S.wx; r.rot += dt * 3;
        if (Math.random() < 0.2) parts.burst(r.sx, r.y - r.r, { n: 1, color: '#776', speed: 30, life: 0.4, size: 3 });
        if (Math.abs(r.sx - CX) < 46 + r.r * 0.5 && r.y > S.laneY - 80 - r.r && r.y < S.laneY) {
          S.rocks.splice(i, 1); crash('Kaya çarptı!'); continue;
        }
        if (r.y > H + 40 || r.sx < -60) { S.rocks.splice(i, 1); continue; }
        if (r.y > r.ty + 40 && Math.random() < 0.5) { parts.burst(r.sx, r.y, { n: 6, color: '#776', speed: 100, life: 0.3 }); }
      }
      // yarasalar
      if (Math.random() < dt * (endless ? Math.min(0.5, S.tun * 0.06) : M.bats + S.tun * 0.03)) {
        S.bats.push({ sx: W + 30, y: RG.rand(80, 200), vx: -RG.rand(120, 200), vy: 0, ph: Math.random() * 6, hp: 1 });
      }
      for (let i = S.bats.length - 1; i >= 0; i--) {
        const b = S.bats[i];
        b.sx += (b.vx - S.v * 0.2) * dt;
        const ty = S.laneY - 60;
        b.vy = (ty - b.y) * 1.2 + Math.sin(S.t * 6 + b.ph) * 60; b.y += b.vy * dt;
        if (Math.abs(b.sx - CX) < 40 && Math.abs(b.y - (S.laneY - 50)) < 40) { S.bats.splice(i, 1); crash('Yarasa sürüsü!'); continue; }
        if (b.sx < -40) S.bats.splice(i, 1);
      }
      // mermiler
      for (let i = S.bullets.length - 1; i >= 0; i--) {
        const b = S.bullets[i];
        b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
        let hit = false;
        for (let j = S.rocks.length - 1; j >= 0; j--) {
          const r = S.rocks[j];
          if (Math.hypot(b.x - r.sx, b.y - r.y) < r.r + 6) {
            hit = true; r.hp--;
            parts.burst(r.sx, r.y, { n: 10, color: [curM().rock, '#aaa'], speed: 200, life: 0.4, size: 5 });
            if (r.hp <= 0) { S.rocks.splice(j, 1); host.sfx('heavy'); S.gold += r.r > 20 ? 1 : 0; }
            else host.sfx('hit');
            break;
          }
        }
        if (!hit) for (let j = S.bats.length - 1; j >= 0; j--) {
          const bt = S.bats[j];
          if (Math.hypot(b.x - bt.sx, b.y - bt.y) < 18) { hit = true; S.bats.splice(j, 1); host.sfx('hit'); parts.burst(bt.sx, bt.y, { n: 10, color: '#8a5aaa', speed: 160 }); break; }
        }
        if (hit || b.life <= 0 || b.x > W + 20 || b.y < 0 || b.y > H) S.bullets.splice(i, 1);
      }
      // tünel sonu
      if (S.wx + CX >= S.track.len) {
        if (S.tun >= 4) over(true);
        else { S.state = 'between'; S.stT = 0; S.hp = Math.min(S.maxHp, S.hp + 1); host.sfx('win'); }
      }
      if (endless) {
        const tr = S.track, lastJ = tr.js[tr.js.length - 1];
        if (S.wx + W + 400 > lastJ) {
          S.tun++; S.msg = { txt: 'HIZLANIYOR! Bölge ' + (S.tun + 1), t: 1.6 }; host.sfx('powerup');
          S.v = Math.max(S.v, 250 + S.tun * 18);
          const nt = genTrack(S.tun * 31 + 7 + Math.floor(Math.random() * 999)), shift = lastJ + 500 - 700;
          nt.js = nt.js.map((x) => x + shift);
          nt.segs.forEach((sg) => { sg.x += shift; sg.nx += shift; sg.hx += shift; sg.gx += shift; });
          const keep = tr.segs.filter((sg) => sg.nx > S.wx - 400);
          S.track = { js: keep.map((sg) => sg.x).concat(nt.js), segs: keep.concat(nt.segs), len: 1e12 };
          for (const sg of nt.segs) for (let l = 0; l < 3; l++) if (sg.gold[l]) S.goldAll++;
        }
      }
    }

    function draw(ctx) {
      const M = curM();
      ctx.save();
      if (S.shake > 0) ctx.translate(RG.rand(-S.shake, S.shake) * 0.5, RG.rand(-S.shake, S.shake) * 0.5);
      ctx.fillStyle = '#0d0a08'; ctx.fillRect(-10, -10, W + 20, H + 20);
      // uzak duvar
      ctx.fillStyle = M.col;
      for (let i = 0; i < 14; i++) { const x = ((i * 90 - S.wx * 0.3) % (W + 90) + W + 90) % (W + 90) - 45; ctx.beginPath(); ctx.ellipse(x, 300 + Math.sin(i * 2.3) * 60, 60, 160, 0, 0, 7); ctx.fill(); }
      // tavan ve taban
      ctx.fillStyle = '#1a140f'; ctx.fillRect(0, 0, W, 36);
      ctx.fillStyle = M.rock; for (let i = 0; i < 24; i++) { const x = ((i * 47 - S.wx * 0.9) % (W + 47) + W + 47) % (W + 47) - 20; ctx.beginPath(); ctx.moveTo(x, 34); ctx.lineTo(x + 14, 34 + 10 + (i * 7) % 14); ctx.lineTo(x + 28, 34); ctx.fill(); }
      ctx.fillStyle = '#1a140f'; ctx.fillRect(0, H - 30, W, 30);
      // destek kirişleri + fener
      for (let i = 0; i < 8; i++) {
        const x = ((i * 180 - S.wx * 0.9) % (W + 180) + W + 180) % (W + 180) - 60;
        ctx.fillStyle = '#4a3420'; ctx.fillRect(x, 36, 16, H - 66); ctx.fillRect(x - 24, 36, 64, 14);
        const lg = ctx.createRadialGradient(x + 8, 80, 2, x + 8, 80, 70);
        lg.addColorStop(0, M.glow + 'aa'); lg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = lg; ctx.fillRect(x - 62, 10, 140, 140);
        ctx.fillStyle = M.glow; ctx.fillRect(x + 4, 74, 8, 10);
      }
      // raylar
      const tr = S.track;
      if (tr) {
        for (let l = 0; l < 3; l++) {
          const y = LANES[l];
          ctx.fillStyle = '#4a3a2a'; for (let x = -((S.wx) % 26); x < W; x += 26) ctx.fillRect(x, y, 16, 7);
          ctx.fillStyle = '#a0a0a8'; ctx.fillRect(0, y - 3, W, 4);
          ctx.fillStyle = '#2a2018'; ctx.fillRect(0, y + 7, W, 4);
        }
        for (const sg of tr.segs) {
          const x = sg.x - S.wx;
          if (x > W + 300) break;
          if (sg.nx - S.wx < -300) continue;
          // makas bağlantıları
          ctx.strokeStyle = 'rgba(160,160,168,.55)'; ctx.lineWidth = 3;
          for (let l = 0; l < 2; l++) {
            ctx.beginPath(); ctx.moveTo(x, LANES[l]); ctx.bezierCurveTo(x + 75, LANES[l], x + 75, LANES[l + 1], x + 150, LANES[l + 1]); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(x, LANES[l + 1]); ctx.bezierCurveTo(x + 75, LANES[l + 1], x + 75, LANES[l], x + 150, LANES[l]); ctx.stroke();
          }
          // makas tabelası
          if (x > CX - 40) {
            const next = nextJunction() >= 0 && tr.js[nextJunction()] === sg.x;
            ctx.fillStyle = next ? '#ffd23f' : '#6a5a3a'; ctx.fillRect(x - 3, LANES[0] - 70, 6, 20);
            if (next) RG.text(ctx, S.sw < 0 ? '▲' : S.sw > 0 ? '▼' : '━', x, LANES[0] - 84, { size: 18, color: S.sw < 0 ? '#39ff88' : S.sw > 0 ? '#ff8a3a' : '#fff' });
          }
          // tehlikeler
          const hx = sg.hx - S.wx;
          for (let l = 0; l < 3; l++) {
            const hz = sg.haz[l], y = LANES[l];
            if (hz === 'gap') {
              ctx.fillStyle = '#0d0a08'; ctx.fillRect(hx - 40, y - 6, 80, 20);
              ctx.fillStyle = '#a0a0a8'; ctx.save(); ctx.translate(hx - 40, y - 2); ctx.rotate(0.4); ctx.fillRect(0, 0, 18, 4); ctx.restore();
              ctx.save(); ctx.translate(hx + 40, y - 2); ctx.rotate(Math.PI - 0.4); ctx.fillRect(0, 0, 18, 4); ctx.restore();
            } else if (hz === 'end') {
              ctx.fillStyle = '#5a4a3a'; ctx.fillRect(hx - 10, y - 50, 70, 50);
              ctx.fillStyle = '#7a6a5a'; for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.arc(hx + k * 14, y - 46 + (k % 2) * 6, 12, 0, 7); ctx.fill(); }
              ctx.fillStyle = '#c83a3a'; ctx.fillRect(hx - 16, y - 40, 8, 40);
            } else if (hz === 'tnt') {
              ctx.fillStyle = '#c83a1a'; ctx.fillRect(hx - 16, y - 40, 32, 40);
              ctx.fillStyle = '#ffd23f'; ctx.fillRect(hx - 16, y - 28, 32, 10);
              RG.text(ctx, 'TNT', hx, y - 23, { size: 10, color: '#000', shadow: false });
              ctx.strokeStyle = '#ddd'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(hx, y - 40); ctx.lineTo(hx + 6, y - 50); ctx.stroke();
              if (Math.sin(S.t * 30) > 0) { ctx.fillStyle = '#ffe94a'; ctx.fillRect(hx + 4, y - 54, 4, 4); }
            }
            if (sg.gold[l] && !sg.took[l]) {
              const gx = sg.gx - S.wx, by = Math.sin(S.t * 4 + l) * 4;
              ctx.save(); ctx.shadowColor = '#ffd23f'; ctx.shadowBlur = 12;
              ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.moveTo(gx - 10, y - 30 + by); ctx.lineTo(gx - 4, y - 42 + by); ctx.lineTo(gx + 8, y - 40 + by); ctx.lineTo(gx + 11, y - 28 + by); ctx.closePath(); ctx.fill();
              ctx.restore();
            }
          }
        }
        // bitiş
        const fx = tr.len - S.wx;
        if (fx < W + 50 && fx > -50) { ctx.fillStyle = '#39ff88'; ctx.fillRect(fx, 60, 8, H - 90); RG.text(ctx, 'ÇIKIŞ', fx, 50, { size: 16, color: '#39ff88' }); }
      }
      // kaya uyarıları
      for (const r of S.rocks) {
        if (r.y < r.ty - 60) { ctx.fillStyle = 'rgba(255,60,40,' + (0.25 + Math.sin(S.t * 20) * 0.15) + ')'; ctx.beginPath(); ctx.ellipse(r.sx, r.ty + 40, r.r, 5, 0, 0, 7); ctx.fill(); }
        ctx.save(); ctx.translate(r.sx, r.y); ctx.rotate(r.rot);
        ctx.fillStyle = M.rock; ctx.beginPath(); for (let i = 0; i < 7; i++) { const a = i * 0.9, d = r.r * (0.8 + (i % 3) * 0.12); ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d); } ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#2a2018'; ctx.lineWidth = 2; ctx.stroke();
        if (r.hp > 1) { ctx.fillStyle = '#2a2018'; ctx.fillRect(-4, -4, 8, 8); }
        ctx.restore();
      }
      for (const b of S.bats) {
        const fl = Math.sin(S.t * 22 + b.ph) * 8;
        ctx.fillStyle = '#6a3a8a'; ctx.beginPath(); ctx.moveTo(b.sx, b.y); ctx.lineTo(b.sx - 16, b.y - 4 + fl); ctx.lineTo(b.sx - 6, b.y + 4); ctx.lineTo(b.sx, b.y + 7); ctx.lineTo(b.sx + 6, b.y + 4); ctx.lineTo(b.sx + 16, b.y - 4 + fl); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ff3b3b'; ctx.fillRect(b.sx - 3, b.y, 2, 2); ctx.fillRect(b.sx + 1, b.y, 2, 2);
      }
      for (const b of S.bullets) { ctx.strokeStyle = '#ffe94a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - b.vx * 0.02, b.y - b.vy * 0.02); ctx.stroke(); }
      if (S.state !== 'role') {
        const tilt = S.trans > 0 ? (LANES[S.lane] - LANES[S.from]) * 0.0016 * Math.sin(S.trans * Math.PI) : 0;
        drawCart(ctx, CX, S.laneY, S.t, S.aim, S.sw, S.hurt, tilt);
        // nişan çizgisi
        const px = CX + 22, py = S.laneY - 44;
        ctx.strokeStyle = 'rgba(255,233,74,.25)'; ctx.setLineDash([6, 8]); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(px + Math.cos(S.aim) * 40, py + Math.sin(S.aim) * 40); ctx.lineTo(px + Math.cos(S.aim) * 260, py + Math.sin(S.aim) * 260); ctx.stroke(); ctx.setLineDash([]);
        if (S.v > 300 && Math.random() < 0.6) parts.burst(CX - 30, S.laneY - 4, { n: 1, color: ['#ffe94a', '#ff8a3a'], speed: 120, angle: Math.PI, spread: 0.5, life: 0.25, size: 3 });
      }
      parts.draw(ctx);
      ctx.restore();
      // HUD
      ctx.fillStyle = 'rgba(10,8,6,.85)'; ctx.fillRect(0, 0, W, 30);
      let hs = ''; for (let i = 0; i < S.maxHp; i++) hs += i < S.hp ? '♥' : '♡';
      RG.text(ctx, hs, 12, 15, { size: 16, align: 'left', color: '#ff4a6a' });
      RG.text(ctx, endless ? 'SONSUZ • ' + Math.floor(S.dist) + ' m' : (mi + 1) + '. ' + S.M.n + ' • Tünel ' + (S.tun + 1) + '/5', 330, 15, { size: 14, color: '#ffb43a' });
      RG.text(ctx, '● ' + S.gold, 560, 15, { size: 15, color: '#ffd23f' });
      RG.text(ctx, Math.round(S.v / 10) + ' km/sa', 650, 15, { size: 13, color: '#ddd' });
      RG.text(ctx, ROLES[role].n, W - 10, 15, { size: 12, align: 'right', color: '#8f87bd' });
      if (S.track && !endless && S.state !== 'role') { ctx.fillStyle = '#333'; ctx.fillRect(0, 27, W, 3); ctx.fillStyle = '#39ff88'; ctx.fillRect(0, 27, W * Math.min(1, (S.wx + CX) / S.track.len), 3); }
      if (S.msg) RG.text(ctx, S.msg.txt, 600, 100, { size: 26, color: '#fff', glow: '#ff3b3b' });
      if (S.state === 'role') {
        ctx.fillStyle = 'rgba(10,8,6,.88)'; ctx.fillRect(220, 70, 520, 400);
        ctx.strokeStyle = '#ffb43a'; ctx.lineWidth = 2; ctx.strokeRect(220, 70, 520, 400);
        RG.text(ctx, endless ? 'SONSUZ KOŞU' : (mi + 1) + '. MADEN: ' + S.M.n.toLocaleUpperCase('tr'), 480, 104, { size: 22, color: '#ffb43a' });
        RG.text(ctx, 'Ekip düzenini seç', 480, 134, { size: 15, color: '#ddd' });
        ROLES.forEach((r, i) => {
          const y = 182 + i * 64, on = sel.i === i;
          ctx.fillStyle = on ? 'rgba(255,180,58,.22)' : 'rgba(255,255,255,.04)'; ctx.fillRect(250, y - 26, 460, 54);
          if (on) { ctx.strokeStyle = '#ffb43a'; ctx.strokeRect(250, y - 26, 460, 54); }
          RG.text(ctx, r.n, 480, y - 7, { size: 18, color: on ? '#fff' : '#bbb' });
          RG.text(ctx, r.d, 480, y + 14, { size: 12, color: '#8f87bd' });
        });
        RG.text(ctx, '↑ ↓ seç  •  Enter / dokun başla', 480, 450, { size: 13, color: '#8f87bd' });
      }
      if (S.state === 'intro') RG.text(ctx, 'TÜNEL ' + (S.tun + 1), 600, 250, { size: 48, color: '#fff', glow: '#ffb43a' });
      if (S.state === 'between') {
        ctx.fillStyle = 'rgba(10,8,6,.7)'; ctx.fillRect(0, 180, W, 150);
        RG.text(ctx, 'TÜNEL ' + (S.tun + 1) + ' TAMAM!', 480, 230, { size: 40, color: '#39ff88', glow: '#39ff88' });
        RG.text(ctx, 'Vagon onarıldı (+1 ♥)  •  Altın ' + S.gold, 480, 280, { size: 18, color: '#ddd' });
      }
      if (S.state === 'over' || S.state === 'win') {
        ctx.fillStyle = 'rgba(5,3,15,.8)'; ctx.fillRect(0, 0, W, H);
        const won = S.state === 'win';
        RG.text(ctx, won ? 'MADEN BİTTİ!' : 'VAGON PARÇALANDI', 480, 160, { size: 52, color: won ? '#39ff88' : '#ff3b3b', glow: won ? '#39ff88' : '#ff3b3b' });
        if (won) {
          RG.text(ctx, stars(S.earned), 480, 230, { size: 48, color: '#ffe94a', glow: '#ffe94a' });
          RG.text(ctx, '✓ 5 tünel   ' + (S.dmg <= 1 ? '✓' : '✗') + ' En fazla 1 kaza   ' + (S.gold >= Math.ceil(S.goldAll * 0.6) ? '✓' : '✗') + ' Altının %60\'ı (' + S.gold + '/' + Math.ceil(S.goldAll * 0.6) + ')', 480, 290, { size: 15, color: '#ddd' });
        } else RG.text(ctx, endless ? Math.floor(S.dist) + ' m' + (S.best ? '  • YENİ REKOR' : '') : 'Tünel ' + (S.tun + 1) + '/5', 480, 240, { size: 24, color: '#ddd' });
        RG.text(ctx, '● ' + S.gold + ' altın', 480, 330, { size: 16, color: '#ffd23f' });
        if (S.stT > 1.5) RG.text(ctx, won && mi < MINES.length - 1 ? 'Enter / dokun: sonraki maden' : 'Enter / dokun: tekrar', 480, 410, { size: 18, color: '#fff' });
      }
    }
    return { update, draw, dbg: () => S };
  }

  Portal.register('maden-arabasi', {
    controls: [['W / S', 'Makas ▲ ▼'], ['↑ / ↓', 'Nişan'], ['Enter', 'Ateş'], ['Tek kişi', 'Rol seçimi oyun başında']],
    touch: () => ({
      tap: 'Tap', leftTitle: 'MAKAS', rightTitle: 'NİŞANCI',
      left: [[{ col: [{ k: 'KeyW', l: '▲', c: '#39ff88' }, { k: 'KeyS', l: '▼', c: '#ff8a3a' }] }]],
      right: [[{ col: [{ k: 'ArrowUp', l: '↺' }, { k: 'ArrowDown', l: '↻' }] }, { k: 'Enter', l: 'ATEŞ', big: true, c: '#ffe94a' }]],
    }),
    modes(s) {
      const un = s.un || 1, st = s.st || [];
      return MINES.map((m, i) => ({ id: 'M' + i, label: (i + 1) + '. ' + m.n, locked: i >= un, sub: i >= un ? 'Önceki madeni bitir' : (st[i] ? stars(st[i]) + ' • ' : '') + '5 tünel' }))
        .concat([{ id: 'sonsuz', label: 'Sonsuz Koşu', sub: 'Rekor ' + (s.endless || 0) + ' m' }]);
    },
    stat(s) {
      if (!s.played) return '';
      const tot = (s.st || []).reduce((a, b) => a + (b || 0), 0);
      return (s.champ ? '🏆 ' : '') + 'Maden ★' + tot + '/15 • ● ' + (s.goldTot || 0) + ' • Sonsuz ' + (s.endless || 0) + ' m';
    },
    cover, create,
  });
})();
