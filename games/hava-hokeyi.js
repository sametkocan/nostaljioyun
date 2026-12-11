/* ==========================================================
   HAVA HOKEYİ ARENA  (1v1, 7 gole ilk ulaşan)
   1. Oyuncu: WASD   •   2. Oyuncu: Ok tuşları   (1P modlarında bot)
   Fare / dokunmatik: kendi yarında tokmağı sürükle (tablette 2 parmakla 2 kişi).
   Modlar: Lig (10 rakip, farklı masalar, 3 yıldız), Hızlı Maç, 2 Oyuncu
   ========================================================== */
(function () {
  'use strict';
  const W = 960, H = 540, L = 40, R = 920, T = 60, B = 524, CX = (L + R) / 2, CY = (T + B) / 2;
  const MR = 32, PR = 19, WIN = 7, MAXP = 1650;
  const C1 = '#00f0ff', C2 = '#ff2bd6';

  const TABLES = {
    klasik: { n: 'Klasik Masa', goal: 78, bumpers: [] },
    engel: { n: 'Engelli Masa', goal: 78, bumpers: [{ x: CX, y: T + 70, r: 34 }, { x: CX, y: B - 70, r: 34 }] },
    dar: { n: 'Dar Kale', goal: 58, bumpers: [] },
    ikili: { n: 'Çift Disk', goal: 78, bumpers: [], pucks: 2 },
    merkez: { n: 'Merkez Kaya', goal: 72, bumpers: [{ x: CX, y: CY, r: 46 }] },
    kayan: { n: 'Kayan Engel', goal: 78, bumpers: [{ x: CX, y: CY, r: 30, move: 1 }] },
  };
  const TKEYS = Object.keys(TABLES);
  const LEAGUE = [
    { n: 'Acemi Ali', s: 0.1, t: 'klasik' }, { n: 'Buzcu Burcu', s: 0.22, t: 'klasik' },
    { n: 'Kaleci Kerem', s: 0.34, t: 'engel' }, { n: 'Sekme Sena', s: 0.44, t: 'merkez' },
    { n: 'Çift Çağan', s: 0.52, t: 'ikili' }, { n: 'Dar Defne', s: 0.6, t: 'dar' },
    { n: 'Kaygan Kaya', s: 0.68, t: 'kayan' }, { n: 'Şimşek Selin', s: 0.78, t: 'engel' },
    { n: 'Robot H-9', s: 0.88, t: 'ikili' }, { n: 'Buz Kralı Baran', s: 1.0, t: 'dar' },
  ];
  const stars = (n) => '★★★'.slice(0, n) + '☆☆☆'.slice(0, 3 - n);

  function pointerPad(host, cb) {
    const cv = host.canvas, ptrs = new Map();
    const pos = (ev) => { const r = cv.getBoundingClientRect(); return { x: (ev.clientX - r.left) / r.width * W, y: (ev.clientY - r.top) / r.height * H }; };
    const down = (ev) => { const p = pos(ev); ptrs.set(ev.pointerId, p.x < CX ? 0 : 1); cb(ptrs.get(ev.pointerId), p); };
    const move = (ev) => {
      const p = pos(ev);
      if (ptrs.has(ev.pointerId)) cb(ptrs.get(ev.pointerId), p);
      else if (ev.pointerType === 'mouse') cb(-1, p);
    };
    const up = (ev) => { if (ptrs.has(ev.pointerId)) { cb(ptrs.get(ev.pointerId), null); ptrs.delete(ev.pointerId); } };
    cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    return () => { cv.removeEventListener('pointerdown', down); cv.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); };
  }

  function drawTable(ctx, tb, t, bumpers) {
    ctx.fillStyle = '#04020c'; ctx.fillRect(0, 0, W, H);
    const g = ctx.createRadialGradient(CX, CY, 40, CX, CY, 520);
    g.addColorStop(0, '#13204a'); g.addColorStop(1, '#070b22');
    ctx.fillStyle = g; ctx.fillRect(L, T, R - L, B - T);
    // hava delikleri
    ctx.fillStyle = 'rgba(120,180,255,.10)';
    for (let x = L + 20; x < R; x += 30) for (let y = T + 18; y < B; y += 30) ctx.fillRect(x, y, 2, 2);
    // çizgiler
    ctx.strokeStyle = 'rgba(255,60,90,.55)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(CX, T); ctx.lineTo(CX, B); ctx.stroke();
    ctx.beginPath(); ctx.arc(CX, CY, 70, 0, 7); ctx.stroke();
    ctx.strokeStyle = 'rgba(80,150,255,.45)';
    ctx.beginPath(); ctx.arc(L, CY, tb.goal + 50, -Math.PI / 2, Math.PI / 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(R, CY, tb.goal + 50, Math.PI / 2, Math.PI * 1.5); ctx.stroke();
    // kenarlar
    ctx.save(); ctx.shadowColor = '#7b5cff'; ctx.shadowBlur = 16; ctx.strokeStyle = '#8f7bff'; ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(L, CY - tb.goal); ctx.lineTo(L, T); ctx.lineTo(R, T); ctx.lineTo(R, CY - tb.goal);
    ctx.moveTo(R, CY + tb.goal); ctx.lineTo(R, B); ctx.lineTo(L, B); ctx.lineTo(L, CY + tb.goal);
    ctx.stroke(); ctx.restore();
    // kaleler
    ctx.save(); ctx.shadowBlur = 20;
    ctx.shadowColor = C1; ctx.fillStyle = C1; ctx.fillRect(L - 14, CY - tb.goal, 8, tb.goal * 2);
    ctx.shadowColor = C2; ctx.fillStyle = C2; ctx.fillRect(R + 6, CY - tb.goal, 8, tb.goal * 2);
    ctx.restore();
    for (const b of bumpers) {
      ctx.save(); ctx.shadowColor = '#ffe94a'; ctx.shadowBlur = 18 + Math.sin(t * 4) * 6;
      ctx.fillStyle = '#2a2140'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fill();
      ctx.strokeStyle = '#ffe94a'; ctx.lineWidth = 4; ctx.stroke(); ctx.restore();
    }
  }
  function drawMallet(ctx, x, y, c) {
    ctx.save(); ctx.shadowColor = c; ctx.shadowBlur = 24;
    ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, MR, 0, 7); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.arc(x, y, MR * 0.68, 0, 7); ctx.fill();
    ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, MR * 0.42, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.arc(x - 6, y - 7, MR * 0.18, 0, 7); ctx.fill();
    ctx.restore();
  }
  function drawPuck(ctx, p) {
    for (let i = 0; i < p.trail.length; i += 2) {
      ctx.globalAlpha = i / p.trail.length * 0.35; ctx.fillStyle = '#ffe94a';
      ctx.beginPath(); ctx.arc(p.trail[i], p.trail[i + 1], PR * (0.5 + i / p.trail.length * 0.5), 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.save(); ctx.shadowColor = '#ffe94a'; ctx.shadowBlur = 18;
    ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(p.x, p.y, PR, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ffe94a'; ctx.lineWidth = 4; ctx.stroke();
    ctx.restore();
  }

  function cover(ctx, w, h, t) {
    ctx.save(); ctx.scale(w / W, h / H);
    drawTable(ctx, TABLES.klasik, t, []);
    const px = CX + Math.sin(t * 1.7) * 300, py = CY + Math.sin(t * 2.9) * 160;
    drawPuck(ctx, { x: px, y: py, trail: [] });
    drawMallet(ctx, 180 + Math.sin(t * 1.7) * 40, CY + Math.sin(t * 2.9 - 0.6) * 120, C1);
    drawMallet(ctx, 780 - Math.sin(t * 1.7) * 40, CY + Math.sin(t * 2.9 + 0.6) * 120, C2);
    RG.text(ctx, 'HAVA HOKEYİ', CX, 120, { size: 70, color: '#fff', glow: C1 });
    ctx.restore();
  }

  function create(host) {
    const mode = host.mode || 'hizli';
    const two = mode === '2p';
    const lig = /^L\d+$/.test(mode) ? +mode.slice(1) : -1;
    const opp = lig >= 0 ? LEAGUE[lig] : { n: 'BOT', s: 0.55, t: RG.pick(TKEYS) };
    const tb = TABLES[two ? RG.pick(TKEYS) : opp.t];
    const bumpers = tb.bumpers.map((b) => Object.assign({}, b));
    const parts = new RG.Particles();
    const mallets = [0, 1].map((i) => ({ i, x: i ? R - 90 : L + 90, y: CY, vx: 0, vy: 0, ptr: null, ai: { rt: 0, tx: 0, ty: 0, mode: 'def' } }));
    let pucks = [], score = [0, 0], state = 'ready', stT = 0, shake = 0, clock = 0, done = false, earned = 0, lastGoal = -1, wallSfx = 0;
    const detach = pointerPad(host, (side, p) => {
      if (side === -1) side = (two && p.x > CX) ? 1 : 0;
      if (!two) side = 0;
      mallets[side].ptr = p;
    });

    function resetPucks(toward) {
      pucks = [];
      const n = tb.pucks || 1;
      for (let k = 0; k < n; k++) {
        const side = toward == null ? (k % 2 ? 1 : 0) : toward;
        pucks.push({ x: side === 0 ? CX - 140 : CX + 140, y: n > 1 ? CY + (k ? 90 : -90) : CY, vx: 0, vy: 0, trail: [], out: false });
      }
      mallets[0].x = L + 90; mallets[0].y = CY; mallets[1].x = R - 90; mallets[1].y = CY;
      for (const m of mallets) { m.vx = m.vy = 0; }
      state = 'ready'; stT = 0;
    }
    resetPucks(Math.random() < 0.5 ? 0 : 1);

    function bot(m, dt) {
      const s = opp.s, ai = m.ai;
      ai.rt -= dt;
      if (ai.rt <= 0) {
        ai.rt = RG.lerp(0.22, 0.03, s);
        // en tehlikeli disk: bana doğru gelen veya bende olan
        let p = pucks[0];
        if (pucks.length > 1) p = pucks.reduce((a, b) => ((b.x > a.x) ? b : a));
        const look = RG.lerp(0.05, 0.22, s);
        const fx = p.x + p.vx * look, fy = RG.clamp(p.y + p.vy * look, T + PR, B - PR);
        const mine = fx > CX + 10;
        const slowOrToward = p.vx > -200;
        if (mine && slowOrToward) {
          // diskin arkasına geç ve rakip kaleye doğru vur
          const gx = L, gy = CY + RG.rand(-tb.goal, tb.goal) * 0.6;
          const ang = Math.atan2(fy - gy, fx - gx);
          const behind = { x: fx + Math.cos(ang) * (MR + PR + 6), y: fy + Math.sin(ang) * (MR + PR + 6) };
          if (m.x < fx + 8) { ai.tx = fx + 70; ai.ty = fy + (fy > CY ? -60 : 60); } // yanlış taraftaysa dolaş
          else if (RG.dist(m.x, m.y, behind.x, behind.y) < 24) { ai.tx = fx - Math.cos(ang) * 60; ai.ty = fy - Math.sin(ang) * 60; }
          else { ai.tx = behind.x; ai.ty = behind.y; }
        } else {
          // savunma: kale ile disk arasında dur
          const dx = R - 70;
          ai.tx = dx - (1 - s) * 10; ai.ty = RG.clamp(CY + (fy - CY) * 0.55, CY - tb.goal, CY + tb.goal);
        }
        ai.tx += RG.rand(-1, 1) * (1 - s) * 30; ai.ty += RG.rand(-1, 1) * (1 - s) * 30;
      }
      const sp = RG.lerp(420, 1000, s);
      return { x: ai.tx, y: ai.ty, sp };
    }

    function goal(scorer) {
      score[scorer]++; lastGoal = scorer; shake = 12;
      host.sfx('goal');
      for (let i = 0; i < 3; i++) parts.burst(scorer ? L : R, CY + RG.rand(-60, 60), { n: 30, color: [scorer ? C2 : C1, '#fff', '#ffe94a'], speed: 420, life: 1 });
      if (score[scorer] >= WIN) return finish();
      state = 'goal'; stT = 0;
    }
    function finish() {
      state = 'end'; stT = 0;
      if (done) return; done = true;
      host.sfx('whistle');
      if (two) { setTimeout(() => host.sfx('win'), 600); return; }
      const s = host.load(), won = score[0] > score[1];
      const upd = { played: (s.played || 0) + 1, wins: (s.wins || 0) + (won ? 1 : 0), goals: (s.goals || 0) + score[0] };
      if (lig >= 0) {
        earned = won ? 1 + (score[1] <= 2 ? 1 : 0) + (clock < 120 ? 1 : 0) : 0;
        const st = (s.st || []).slice(); st[lig] = Math.max(st[lig] || 0, earned); upd.st = st;
        if (won) upd.lig = Math.max(s.lig || 0, Math.min(LEAGUE.length - 1, lig + 1));
        if (won && lig === LEAGUE.length - 1) upd.champ = 1;
      }
      host.save(upd);
      setTimeout(() => host.sfx(won ? 'win' : 'lose'), 600);
    }

    function update(dt) {
      parts.update(dt);
      stT += dt;
      if (shake > 0) shake = Math.max(0, shake - dt * 30);
      if (wallSfx > 0) wallSfx -= dt;
      for (const b of bumpers) if (b.move) b.y = CY + Math.sin(clock * 1.3) * 150;
      if (state === 'end') {
        if (stT > 1.2 && (host.hit('Space') || host.hit('Enter') || host.hit('Tap'))) {
          if (lig >= 0 && score[0] > score[1] && lig < LEAGUE.length - 1) host.setMode('L' + (lig + 1));
          else host.setMode(mode);
        }
        return;
      }
      if (state === 'goal') { if (stT > 1.4) resetPucks(lastGoal === 0 ? 1 : 0); return; }
      if (state === 'ready' && stT > 0.8) { state = 'play'; host.sfx('whistle'); }
      if (state === 'play') clock += dt;

      // tokmaklar
      const KEYS = [['KeyW', 'KeyS', 'KeyA', 'KeyD'], ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']];
      for (const m of mallets) {
        const human = m.i === 0 || two;
        let tx = null, ty = null, sp = 1500;
        if (human) {
          const k = KEYS[m.i];
          let ix = (host.down(k[3]) ? 1 : 0) - (host.down(k[2]) ? 1 : 0), iy = (host.down(k[1]) ? 1 : 0) - (host.down(k[0]) ? 1 : 0);
          if (!two) { ix += (host.down('ArrowRight') ? 1 : 0) - (host.down('ArrowLeft') ? 1 : 0); iy += (host.down('ArrowDown') ? 1 : 0) - (host.down('ArrowUp') ? 1 : 0); }
          ix = RG.clamp(ix, -1, 1); iy = RG.clamp(iy, -1, 1);
          if (ix || iy) {
            m.ptr = null;
            const len = Math.hypot(ix, iy), MAX = 720;
            m.vx = RG.lerp(m.vx, ix / len * MAX, Math.min(1, dt * 12));
            m.vy = RG.lerp(m.vy, iy / len * MAX, Math.min(1, dt * 12));
          } else if (m.ptr) { tx = m.ptr.x; ty = m.ptr.y; }
          else { m.vx *= 1 - Math.min(1, dt * 10); m.vy *= 1 - Math.min(1, dt * 10); }
        } else if (state === 'play') { const b = bot(m, dt); tx = b.x; ty = b.y; sp = b.sp; }
        if (tx != null) {
          const dx = tx - m.x, dy = ty - m.y, d = Math.hypot(dx, dy);
          const want = Math.min(sp, d * 18);
          const vx = d > 0.5 ? dx / d * want : 0, vy = d > 0.5 ? dy / d * want : 0;
          m.vx = RG.lerp(m.vx, vx, Math.min(1, dt * (human ? 30 : 14)));
          m.vy = RG.lerp(m.vy, vy, Math.min(1, dt * (human ? 30 : 14)));
        }
        if (state !== 'play' && state !== 'ready') { m.vx = m.vy = 0; }
        const ox = m.x, oy = m.y;
        m.x += m.vx * dt; m.y += m.vy * dt;
        const minX = m.i ? CX + MR : L + MR, maxX = m.i ? R - MR : CX - MR;
        m.x = RG.clamp(m.x, minX, maxX); m.y = RG.clamp(m.y, T + MR, B - MR);
        for (const b of bumpers) {
          const d = RG.dist(m.x, m.y, b.x, b.y), md = MR + b.r;
          if (d < md && d > 0) { m.x = b.x + (m.x - b.x) / d * md; m.y = b.y + (m.y - b.y) / d * md; }
        }
        m.rvx = (m.x - ox) / dt; m.rvy = (m.y - oy) / dt; // gerçek hız (çarpışma için)
      }

      if (state !== 'play') return;
      // diskler
      const SUB = 6, sdt = dt / SUB;
      for (let s = 0; s < SUB; s++) {
        for (const p of pucks) {
          if (p.out) continue;
          p.x += p.vx * sdt; p.y += p.vy * sdt;
          const fr = 1 - 0.08 * sdt; p.vx *= fr; p.vy *= fr;
          // duvarlar
          const inMouth = Math.abs(p.y - CY) < tb.goal - PR * 0.3;
          if (p.y < T + PR) { p.y = T + PR; p.vy = Math.abs(p.vy) * 0.92; wallHit(p); }
          if (p.y > B - PR) { p.y = B - PR; p.vy = -Math.abs(p.vy) * 0.92; wallHit(p); }
          if (!inMouth) {
            if (p.x < L + PR) { p.x = L + PR; p.vx = Math.abs(p.vx) * 0.92; wallHit(p); }
            if (p.x > R - PR) { p.x = R - PR; p.vx = -Math.abs(p.vx) * 0.92; wallHit(p); }
          } else {
            // kale ağzının köşe direkleri
            for (const cy of [CY - tb.goal, CY + tb.goal]) for (const cx of [L, R]) circleHit(p, cx, cy, 4, null, 0.85);
            if (p.x < L - PR) { p.out = true; goal(1); return; }
            if (p.x > R + PR) { p.out = true; goal(0); return; }
          }
          for (const b of bumpers) circleHit(p, b.x, b.y, b.r, null, 1.0);
          for (const m of mallets) circleHit(p, m.x, m.y, MR, m, 0.95);
          const sp = Math.hypot(p.vx, p.vy);
          if (sp > MAXP) { p.vx *= MAXP / sp; p.vy *= MAXP / sp; }
        }
        if (pucks.length > 1) {
          const a = pucks[0], b = pucks[1];
          const d = RG.dist(a.x, a.y, b.x, b.y);
          if (d < PR * 2 && d > 0) {
            const nx = (b.x - a.x) / d, ny = (b.y - a.y) / d, pen = PR * 2 - d;
            a.x -= nx * pen / 2; a.y -= ny * pen / 2; b.x += nx * pen / 2; b.y += ny * pen / 2;
            const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
            if (vn < 0) { a.vx += vn * nx; a.vy += vn * ny; b.vx -= vn * nx; b.vy -= vn * ny; host.sfx('tick'); }
          }
        }
      }
      for (const p of pucks) { p.trail.push(p.x, p.y); if (p.trail.length > 20) p.trail.splice(0, 2); }
    }
    function wallHit(p) {
      const sp = Math.hypot(p.vx, p.vy);
      if (sp > 150 && wallSfx <= 0) { host.sfx('bounce'); wallSfx = 0.05; }
    }
    function circleHit(p, cx, cy, r, m, e) {
      const dx = p.x - cx, dy = p.y - cy, d = Math.hypot(dx, dy), md = r + PR;
      if (d >= md || d === 0) return;
      const nx = dx / d, ny = dy / d;
      p.x = cx + nx * md; p.y = cy + ny * md;
      const mvx = m ? m.rvx || 0 : 0, mvy = m ? m.rvy || 0 : 0;
      const rvx = p.vx - mvx, rvy = p.vy - mvy, vn = rvx * nx + rvy * ny;
      if (vn < 0) {
        p.vx -= (1 + e) * vn * nx; p.vy -= (1 + e) * vn * ny;
        if (m) {
          const pow = -vn;
          if (pow > 250) { host.sfx('hit'); shake = Math.max(shake, Math.min(6, pow / 300)); parts.burst(p.x - nx * PR, p.y - ny * PR, { n: 10, color: m.i ? C2 : C1, speed: 200, life: 0.3 }); }
          else host.sfx('tick');
        } else if (-vn > 150) host.sfx('bounce');
      }
      // disk tokmağın altında sıkışmasın
      if (m && p.x < L + PR && Math.abs(p.y - CY) >= tb.goal) p.x = L + PR;
    }

    function draw(ctx) {
      const t = performance.now() / 1000;
      ctx.save();
      if (shake > 0) ctx.translate(RG.rand(-shake, shake), RG.rand(-shake, shake));
      drawTable(ctx, tb, t, bumpers);
      for (const p of pucks) if (!p.out) drawPuck(ctx, p);
      for (const m of mallets) drawMallet(ctx, m.x, m.y, m.i ? C2 : C1);
      parts.draw(ctx);
      ctx.restore();
      const names = two ? ['P1', 'P2'] : ['SEN', opp.n.toLocaleUpperCase('tr')];
      RG.text(ctx, names[0], 160, 30, { size: 16, color: C1 });
      RG.text(ctx, names[1], 800, 30, { size: 16, color: C2 });
      RG.text(ctx, score[0] + '  :  ' + score[1], CX, 30, { size: 30, color: '#fff', glow: '#7b5cff' });
      const mm = Math.floor(clock / 60), ss = Math.floor(clock % 60);
      RG.text(ctx, mm + ':' + (ss < 10 ? '0' : '') + ss + '  •  ' + tb.n + (lig >= 0 ? '  •  LİG ' + (lig + 1) : ''), CX, 52, { size: 11, color: '#8f87bd', shadow: false });
      if (state === 'ready') RG.text(ctx, 'HAZIR', CX, CY - 120, { size: 30, color: '#fff' });
      if (state === 'goal') {
        const k = 1 + Math.sin(stT * 12) * 0.06;
        RG.text(ctx, 'GOL!', CX, CY - 110, { size: Math.round(72 * k), color: lastGoal ? C2 : C1, glow: '#fff' });
      }
      if (state === 'end' && stT > 0.3) {
        ctx.fillStyle = 'rgba(0,0,0,.72)'; ctx.fillRect(0, 150, W, 240);
        const w = score[0] > score[1] ? 0 : 1;
        RG.text(ctx, 'MAÇ BİTTİ  ' + score[0] + ' - ' + score[1], CX, 190, { size: 20, color: '#ccc' });
        RG.text(ctx, two ? names[w] + ' KAZANDI!' : w === 0 ? 'KAZANDIN!' : names[1] + ' KAZANDI', CX, 240, { size: 44, color: w ? C2 : C1, glow: '#fff' });
        if (lig >= 0) {
          RG.text(ctx, stars(earned), CX, 290, { size: 34, color: '#ffe94a', glow: '#ffe94a' });
          RG.text(ctx, '★ Kazan   ★ En fazla 2 gol ye   ★ 2 dakikadan kısa sürede kazan', CX, 325, { size: 12, color: '#8f87bd' });
          if (w === 0 && lig === LEAGUE.length - 1) RG.text(ctx, '🏆 BUZ ARENASI ŞAMPİYONU!', CX, 350, { size: 18, color: '#ffe94a' });
        }
        if (stT > 1.2) RG.text(ctx, lig >= 0 && w === 0 && lig < LEAGUE.length - 1 ? 'Space / Enter: Sonraki rakip' : 'Space / Enter: Tekrar', CX, 372, { size: 14, color: '#00f0ff' });
      }
    }
    return { update, draw, destroy: detach };
  }

  Portal.register('hava-hokeyi', {
    controls: [['WASD', '1P'], ['Oklar', '2P'], ['Fare', 'Sürükle']],
    // Dokunmatikte tuş yok: tokmağı parmakla sürükle (2 kişide her oyuncu kendi yarısında)
    touch: () => ({ tap: 'Tap', left: [], right: [] }),
    modes(s) {
      const st = s.st || [], open = s.lig || 0;
      return [
        { id: 'hizli', label: 'Hızlı Maç', sub: 'Bota karşı, rastgele masa' },
        { id: '2p', label: '2 Oyuncu', sub: 'Klavye veya tablette 2 parmak' },
      ].concat(LEAGUE.map((o, i) => ({ id: 'L' + i, label: 'Lig ' + (i + 1) + ': ' + o.n, sub: i <= open ? TABLES[o.t].n + ' ' + stars(st[i] || 0) : 'Önceki rakibi yen', locked: i > open })));
    },
    stat(s) {
      if (!s.played) return '';
      const tot = (s.st || []).reduce((a, b) => a + (b || 0), 0);
      return (s.champ ? '🏆 ' : '') + 'Lig ★' + tot + '/' + LEAGUE.length * 3 + ' • ' + (s.wins || 0) + ' galibiyet';
    },
    cover, create,
  });
})();
