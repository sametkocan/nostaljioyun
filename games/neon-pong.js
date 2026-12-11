/* ==========================================================
   NEON PONG  (1v1 power-up masa tenisi, 11 sayı)
   1. Oyuncu: W S   •   2. Oyuncu: ↑ ↓   (1P modlarında bot)
   Ortada beliren kürelerden topu geçiren son vuruşu yapan güç kazanır.
   Fare / dokunmatik: kendi yarında sürükle.
   Modlar: Lig (12 rakip, 3 yıldız), Hızlı Maç, 2 Oyuncu, Duvar Ralli (sonsuz)
   ========================================================== */
(function () {
  'use strict';
  const W = 960, H = 540, TOP = 56, BOT = 526, PX = [42, 918], PW = 14, BASE_H = 104, BR = 9, WIN = 11;
  const C1 = '#00f0ff', C2 = '#ff2bd6';

  const LEAGUE = [
    { n: 'Çaylak Cem', s: 0.12 }, { n: 'Mahalleli Nur', s: 0.22 }, { n: 'Pinpon Pelin', s: 0.32 },
    { n: 'Hızlı Hakan', s: 0.42 }, { n: 'Duvar Deniz', s: 0.5 }, { n: 'Falso Fikret', s: 0.58, curve: true },
    { n: 'Turbo Tuna', s: 0.65, fast: true }, { n: 'Neon Nehir', s: 0.72 }, { n: 'Robot R-77', s: 0.8 },
    { n: 'Kaptan Kaan', s: 0.86, curve: true }, { n: 'Usta Umut', s: 0.92, fast: true }, { n: 'Efsane Ece', s: 1.0, curve: true, fast: true },
  ];
  const POWERS = {
    big: { l: 'DEV RAKET', c: '#39ff88', ic: '⬆' },
    fast: { l: 'TURBO TOP', c: '#ff8a1f', ic: '»' },
    shrink: { l: 'KÜÇÜLT', c: '#ff3b5a', ic: '⬇' },
    multi: { l: 'ÇOKLU TOP', c: '#ffe94a', ic: '✦' },
    shield: { l: 'KALKAN', c: '#00c8ff', ic: '▮' },
    freeze: { l: 'BUZ', c: '#b8f4ff', ic: '❄' },
  };
  const PKEYS = Object.keys(POWERS);
  const stars = (n) => '★★★'.slice(0, n) + '☆☆☆'.slice(0, 3 - n);

  /* ---------- fare / dokunmatik sürükleme (iki yarı ayrı) ---------- */
  function pointerPad(host, cb) {
    const cv = host.canvas, ptrs = new Map();
    const pos = (ev) => { const r = cv.getBoundingClientRect(); return { x: (ev.clientX - r.left) / r.width * W, y: (ev.clientY - r.top) / r.height * H }; };
    const down = (ev) => { const p = pos(ev); ptrs.set(ev.pointerId, p.x < W / 2 ? 0 : 1); cb(ptrs.get(ev.pointerId), p.y); };
    const move = (ev) => {
      const p = pos(ev);
      if (ptrs.has(ev.pointerId)) cb(ptrs.get(ev.pointerId), p.y);
      else if (ev.pointerType === 'mouse') cb(p.x < W / 2 ? 0 : 1, p.y, true);
    };
    const up = (ev) => { if (ptrs.has(ev.pointerId)) { cb(ptrs.get(ev.pointerId), null); ptrs.delete(ev.pointerId); } };
    cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    return () => { cv.removeEventListener('pointerdown', down); cv.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); };
  }

  function bg(ctx, t, sc) {
    ctx.fillStyle = '#05030f'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(80,60,180,.16)'; ctx.lineWidth = 1;
    for (let x = (t * 20) % 40; x < W; x += 40) { ctx.beginPath(); ctx.moveTo(x, TOP); ctx.lineTo(x, BOT); ctx.stroke(); }
    for (let y = TOP; y < BOT; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    if (sc) {
      RG.text(ctx, String(sc[0]), W / 2 - 120, H / 2, { size: 150, color: 'rgba(0,240,255,.07)', shadow: false });
      RG.text(ctx, String(sc[1]), W / 2 + 120, H / 2, { size: 150, color: 'rgba(255,43,214,.07)', shadow: false });
    }
    ctx.fillStyle = 'rgba(255,255,255,.18)';
    for (let y = TOP + 6; y < BOT; y += 26) ctx.fillRect(W / 2 - 2, y, 4, 13);
    ctx.save(); ctx.shadowColor = '#7b5cff'; ctx.shadowBlur = 12; ctx.fillStyle = '#7b5cff';
    ctx.fillRect(0, TOP - 4, W, 4); ctx.fillRect(0, BOT, W, 4); ctx.restore();
  }
  function paddle(ctx, x, y, h, c, frozen) {
    ctx.save(); ctx.shadowColor = c; ctx.shadowBlur = 22; ctx.fillStyle = frozen ? '#b8f4ff' : c;
    ctx.fillRect(x - PW / 2, y - h / 2, PW, h);
    ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fillRect(x - 2, y - h / 2 + 4, 4, h - 8);
    ctx.restore();
  }

  function cover(ctx, w, h, t) {
    ctx.save(); ctx.scale(w / W, h / H);
    bg(ctx, t, null);
    const by = H / 2 + Math.sin(t * 2.1) * 160, bx = W / 2 + Math.sin(t * 1.3) * 380;
    paddle(ctx, PX[0], H / 2 + Math.sin(t * 1.3 + 0.4) * 150, BASE_H * 1.3, C1);
    paddle(ctx, PX[1], H / 2 + Math.sin(t * 2.1 - 0.4) * 150, BASE_H, C2);
    ctx.save(); ctx.shadowColor = '#fff'; ctx.shadowBlur = 20; ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(bx, by, 14, 0, 7); ctx.fill(); ctx.restore();
    const k = PKEYS[Math.floor(t) % PKEYS.length];
    ctx.save(); ctx.shadowColor = POWERS[k].c; ctx.shadowBlur = 25; ctx.strokeStyle = POWERS[k].c; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(W / 2, 150, 34 + Math.sin(t * 5) * 4, 0, 7); ctx.stroke(); ctx.restore();
    RG.text(ctx, 'NEON PONG', W / 2, 440, { size: 74, color: '#fff', glow: C2 });
    ctx.restore();
  }

  function create(host) {
    const mode = host.mode || 'hizli';
    const save = host.load();
    const two = mode === '2p', wall = mode === 'duvar';
    const lig = /^L\d+$/.test(mode) ? +mode.slice(1) : -1;
    const opp = lig >= 0 ? LEAGUE[lig] : { n: 'BOT', s: 0.55 };
    const parts = new RG.Particles();
    const pads = [0, 1].map((i) => ({ i, y: H / 2, vy: 0, h: BASE_H, big: 0, small: 0, frozen: 0, shield: 0, ptr: null, ai: { ty: H / 2, rt: 0, err: 0 } }));
    let balls = [], orbs = [], orbT = 4, score = [0, 0], state = 'serve', stT = 0, server = Math.random() < 0.5 ? 0 : 1;
    let earned = 0, flash = null, shake = 0, powersTaken = 0, rally = 0, bestRally = 0, done = false, lives = 3, wallScore = 0;
    const detach = pointerPad(host, (side, y, hover) => {
      if (wall) side = 0;
      if (!two && side === 1) side = 0;
      const p = pads[side];
      p.ptr = y;
    });

    function newBall(dir, sp) {
      const a = RG.rand(-0.45, 0.45);
      return { x: W / 2, y: RG.rand(TOP + 120, BOT - 120), vx: Math.cos(a) * sp * dir, vy: Math.sin(a) * sp, sp, curve: 0, last: dir > 0 ? 0 : 1, trail: [], turbo: 0 };
    }
    function serve() {
      balls = []; orbs = [];
      for (const p of pads) { p.big = p.small = p.frozen = 0; }
      state = 'serve'; stT = 0; rally = 0;
    }
    function launch() {
      state = 'play';
      const dir = wall ? 1 : server === 0 ? 1 : -1;
      balls.push(newBall(dir, wall ? 430 : 410 + (opp.fast ? 40 : 0)));
      host.sfx('whoosh');
    }
    serve();

    function padH(p) { return BASE_H * (p.big > 0 ? 1.6 : 1) * (p.small > 0 ? 0.55 : 1) * (wall ? 1.1 : 1); }

    function predictY(b, tx) {
      // duvar yansımalarıyla topun tx'e geldiği y
      if ((tx - b.x) * b.vx <= 0) return H / 2;
      const t = (tx - b.x) / b.vx;
      let y = b.y + b.vy * t + b.curve * t * t * 0.5;
      const span = BOT - TOP - BR * 2;
      let r = (y - TOP - BR) % (span * 2); if (r < 0) r += span * 2;
      return TOP + BR + (r > span ? span * 2 - r : r);
    }
    function bot(p, dt) {
      const s = opp.s, ai = p.ai;
      ai.rt -= dt;
      if (ai.rt <= 0) {
        ai.rt = RG.lerp(0.32, 0.06, s);
        let tgt = null, best = 1e9;
        for (const b of balls) {
          if (b.vx > 0) { const tt = (PX[1] - b.x) / b.vx; if (tt < best) { best = tt; tgt = b; } }
        }
        if (tgt) {
          const py = predictY(tgt, PX[1] - PW);
          ai.err = RG.rand(-1, 1) * RG.lerp(110, 8, s) * (best > 0.6 ? 1 : 0.6);
          // usta botlar topu raketin kenarıyla karşılayıp açı verir
          const aim = s > 0.55 ? (Math.random() < 0.5 ? -1 : 1) * padH(p) * 0.3 * s : 0;
          ai.ty = py + ai.err + aim;
        } else {
          // boştayken güç küresine ya da ortaya kay
          ai.ty = orbs.length && s > 0.5 ? RG.lerp(H / 2, orbs[0].y, 0.4) : H / 2;
        }
      }
      return RG.clamp((ai.ty - p.y) / 40, -1, 1) * RG.lerp(330, 640, s);
    }

    function givePower(k, who) {
      const me = pads[who], other = pads[1 - who];
      powersTaken += two ? 0 : who === 0 ? 1 : 0;
      flash = { t: 1.6, text: POWERS[k].l, c: POWERS[k].c, who };
      host.sfx('powerup');
      if (k === 'big') me.big = 10;
      if (k === 'shrink') { if (wall) me.big = 10; else other.small = 9; }
      if (k === 'freeze') { if (wall) me.big = 6; else other.frozen = 6; }
      if (k === 'shield') me.shield = 1;
      if (k === 'fast') for (const b of balls) if (b.last === who) b.turbo = 1;
      if (k === 'multi' && balls.length < 5) {
        const b0 = balls[0];
        for (let i = 0; i < 2; i++) {
          const a = Math.atan2(b0.vy, b0.vx) + (i ? 0.35 : -0.35);
          balls.push({ x: b0.x, y: b0.y, vx: Math.cos(a) * b0.sp, vy: Math.sin(a) * b0.sp, sp: b0.sp, curve: 0, last: b0.last, trail: [], turbo: 0 });
        }
      }
    }

    function point(winner) {
      shake = 10; host.sfx(wall ? 'die' : 'goal');
      bestRally = Math.max(bestRally, rally);
      if (wall) {
        lives--;
        parts.burst(20, H / 2, { n: 40, color: C2, speed: 380, life: 0.8 });
        if (lives <= 0) return finish();
      } else {
        score[winner]++;
        parts.burst(winner === 0 ? W - 20 : 20, H / 2, { n: 50, color: [winner ? C2 : C1, '#fff', '#ffe94a'], speed: 420, life: 1 });
        server = 1 - winner;
        if (score[winner] >= WIN) return finish();
      }
      serve(); state = 'point'; stT = 0;
    }
    function finish() {
      state = 'end'; stT = 0; balls = [];
      if (done) return; done = true;
      host.sfx('whistle');
      const s = host.load();
      if (wall) {
        const nb = wallScore > (s.wall || 0);
        host.save({ wall: Math.max(s.wall || 0, wallScore) });
        setTimeout(() => host.sfx(nb ? 'win' : 'lose'), 600);
        return;
      }
      if (two) { setTimeout(() => host.sfx('win'), 600); return; }
      const won = score[0] > score[1];
      const upd = { played: (s.played || 0) + 1, wins: (s.wins || 0) + (won ? 1 : 0), rally: Math.max(s.rally || 0, bestRally) };
      if (lig >= 0) {
        const st = (s.st || []).slice();
        const got = won ? 1 + (score[0] - score[1] >= 5 ? 1 : 0) + (powersTaken >= 3 ? 1 : 0) : 0;
        earned = got;
        st[lig] = Math.max(st[lig] || 0, got);
        upd.st = st;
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
      if (flash) { flash.t -= dt; if (flash.t <= 0) flash = null; }
      if (state === 'end') {
        if (stT > 1.2 && (host.hit('Space') || host.hit('Enter') || host.hit('Tap'))) {
          if (lig >= 0 && score[0] > score[1] && lig < LEAGUE.length - 1) host.setMode('L' + (lig + 1));
          else host.setMode(mode);
        }
        return;
      }
      // raketler
      const keys = [['KeyW', 'KeyS'], ['ArrowUp', 'ArrowDown']];
      for (const p of pads) {
        let tv = 0;
        const human = p.i === 0 || two;
        if (wall && p.i === 1) continue;
        if (human) {
          const k = keys[p.i];
          let d = (host.down(k[1]) ? 1 : 0) - (host.down(k[0]) ? 1 : 0);
          if (!two && p.i === 0) d += (host.down('ArrowDown') ? 1 : 0) - (host.down('ArrowUp') ? 1 : 0);
          tv = RG.clamp(d, -1, 1) * 560;
          if (d) p.ptr = null;
          if (p.ptr != null) tv = RG.clamp((p.ptr - p.y) * 14, -900, 900);
        } else tv = bot(p, dt);
        if (p.frozen > 0) tv *= 0.45;
        p.vy = RG.lerp(p.vy, tv, Math.min(1, dt * 18));
        p.y += p.vy * dt;
        const th = padH(p);
        p.h = RG.lerp(p.h, th, Math.min(1, dt * 10));
        p.y = RG.clamp(p.y, TOP + p.h / 2, BOT - p.h / 2);
        p.big = Math.max(0, p.big - dt); p.small = Math.max(0, p.small - dt); p.frozen = Math.max(0, p.frozen - dt);
      }
      if (state === 'point') { if (stT > 1.2) { state = 'serve'; stT = 0; } return; }
      if (state === 'serve') { if (stT > 0.9) launch(); return; }

      // güç küreleri
      orbT -= dt;
      if (orbT <= 0 && orbs.length < 2) {
        orbT = RG.rand(5, 9);
        orbs.push({ x: W / 2 + RG.rand(-120, 120), y: RG.rand(TOP + 60, BOT - 60), k: RG.pick(PKEYS), t: 0, life: 9 });
      }
      for (let i = orbs.length - 1; i >= 0; i--) { const o = orbs[i]; o.t += dt; o.life -= dt; if (o.life <= 0) orbs.splice(i, 1); }

      // toplar (alt adım)
      const SUB = 4, sdt = dt / SUB;
      for (let s = 0; s < SUB && state === 'play'; s++) {
        for (let bi = balls.length - 1; bi >= 0; bi--) {
          const b = balls[bi];
          const mul = b.turbo ? 1.55 : 1;
          b.vy += b.curve * sdt; b.curve *= 1 - 1.2 * sdt;
          b.x += b.vx * mul * sdt; b.y += b.vy * mul * sdt;
          if (b.y < TOP + BR) { b.y = TOP + BR; b.vy = Math.abs(b.vy); host.sfx('bounce'); }
          if (b.y > BOT - BR) { b.y = BOT - BR; b.vy = -Math.abs(b.vy); host.sfx('bounce'); }
          // duvar modu: sağ duvar
          if (wall && b.x > W - 30 - BR && b.vx > 0) {
            b.x = W - 30 - BR; b.vx = -b.vx; b.vy += RG.rand(-80, 80); b.turbo = 0; host.sfx('bounce');
            parts.burst(W - 30, b.y, { n: 8, color: '#7b5cff', speed: 160, life: 0.3, angle: Math.PI, spread: 1.2 });
          }
          for (const p of pads) {
            if (wall && p.i === 1) continue;
            const px = PX[p.i], dirOut = p.i === 0 ? 1 : -1;
            if ((b.vx < 0 && p.i === 0 && b.x - BR < px + PW / 2 && b.x > px - PW) ||
                (b.vx > 0 && p.i === 1 && b.x + BR > px - PW / 2 && b.x < px + PW)) {
              if (Math.abs(b.y - p.y) < p.h / 2 + BR) {
                const off = RG.clamp((b.y - p.y) / (p.h / 2), -1, 1);
                const a = off * 1.0;
                b.sp = Math.min(b.sp * 1.045, 1150);
                b.vx = Math.cos(a) * b.sp * dirOut; b.vy = Math.sin(a) * b.sp;
                b.x = px + dirOut * (PW / 2 + BR);
                // hareketli rakete vurmak falso verir
                const curveK = (p.i === 1 && !two && opp.curve) ? 1.4 : 1;
                b.curve = p.vy * 1.1 * curveK;
                b.turbo = 0; b.last = p.i; rally++;
                if (wall) wallScore += 1 + Math.floor(rally / 10);
                host.sfx('hit'); shake = Math.max(shake, 2 + b.sp / 400);
                parts.burst(b.x, b.y, { n: 12, color: p.i ? C2 : C1, speed: 220, life: 0.35, angle: p.i ? Math.PI : 0, spread: 1 });
              }
            }
          }
          // güç küresi
          for (let i = orbs.length - 1; i >= 0; i--) {
            const o = orbs[i];
            if (RG.dist(b.x, b.y, o.x, o.y) < 30 + BR) {
              orbs.splice(i, 1);
              parts.burst(o.x, o.y, { n: 30, color: POWERS[o.k].c, speed: 300, life: 0.6 });
              if (wall) wallScore += 5;
              givePower(o.k, b.last);
            }
          }
          b.trail.push(b.x, b.y); if (b.trail.length > 24) b.trail.splice(0, 2);
          // kalkan: kale çizgisinde bir kez kurtarır
          for (const side of [0, 1]) {
            const sp = pads[side];
            if (sp.shield && ((side === 0 && b.vx < 0 && b.x < 12) || (side === 1 && b.vx > 0 && b.x > W - 12 && !wall))) {
              sp.shield = 0; b.vx = -b.vx; b.x = side ? W - 12 : 12; b.last = side; host.sfx('zap');
              parts.burst(b.x, b.y, { n: 25, color: '#00c8ff', speed: 300, life: 0.5 });
            }
          }
          // sayı
          const out = b.x < -BR * 2 ? 1 : b.x > W + BR * 2 ? 0 : -1;
          if (out >= 0) {
            balls.splice(bi, 1);
            point(out);
            break;
          }
        }
      }
    }

    function draw(ctx) {
      const t = performance.now() / 1000;
      ctx.save();
      if (shake > 0) ctx.translate(RG.rand(-shake, shake), RG.rand(-shake, shake));
      bg(ctx, t, wall ? null : score);
      if (wall) {
        ctx.save(); ctx.shadowColor = '#7b5cff'; ctx.shadowBlur = 20; ctx.fillStyle = '#7b5cff';
        ctx.fillRect(W - 30, TOP, 8, BOT - TOP); ctx.restore();
      }
      for (const o of orbs) {
        const P = POWERS[o.k], r = 26 + Math.sin(o.t * 6) * 3, a = o.life < 2 ? (Math.sin(o.t * 20) > 0 ? 1 : 0.3) : 1;
        ctx.save(); ctx.globalAlpha = a; ctx.shadowColor = P.c; ctx.shadowBlur = 24; ctx.strokeStyle = P.c; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(o.x, o.y, r, 0, 7); ctx.stroke();
        ctx.fillStyle = P.c + '33'; ctx.fill();
        ctx.rotate(0); RG.text(ctx, P.ic, o.x, o.y + 1, { size: 22, color: P.c, shadow: false });
        ctx.restore();
      }
      for (const p of pads) {
        if (wall && p.i === 1) continue;
        paddle(ctx, PX[p.i], p.y, p.h, p.i ? C2 : C1, p.frozen > 0);
        if (p.shield) { ctx.save(); ctx.shadowColor = '#00c8ff'; ctx.shadowBlur = 16; ctx.fillStyle = 'rgba(0,200,255,.6)'; ctx.fillRect(p.i ? W - 10 : 4, TOP, 6, BOT - TOP); ctx.restore(); }
      }
      for (const b of balls) {
        const c = b.turbo ? '#ff8a1f' : b.last ? C2 : C1;
        for (let i = 0; i < b.trail.length; i += 2) {
          ctx.globalAlpha = (i / b.trail.length) * 0.5; ctx.fillStyle = c;
          ctx.beginPath(); ctx.arc(b.trail[i], b.trail[i + 1], BR * (0.4 + i / b.trail.length * 0.6), 0, 7); ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.save(); ctx.shadowColor = c; ctx.shadowBlur = 20; ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(b.x, b.y, BR, 0, 7); ctx.fill(); ctx.restore();
      }
      parts.draw(ctx);
      ctx.restore();

      // üst bilgi
      const names = wall ? ['SEN', ''] : two ? ['P1', 'P2'] : ['SEN', opp.n.toLocaleUpperCase('tr')];
      if (wall) {
        RG.text(ctx, 'SKOR ' + wallScore, 160, 28, { size: 22, color: C1, glow: C1 });
        RG.text(ctx, 'REKOR ' + Math.max(save.wall || 0, wallScore), 480, 28, { size: 18, color: '#ffe94a' });
        RG.text(ctx, '♥'.repeat(Math.max(0, lives)) + '♡'.repeat(Math.max(0, 3 - lives)), 800, 28, { size: 24, color: C2 });
      } else {
        RG.text(ctx, names[0], 150, 28, { size: 16, color: C1 });
        RG.text(ctx, names[1], 810, 28, { size: 16, color: C2 });
        RG.text(ctx, score[0] + '  :  ' + score[1], 480, 28, { size: 30, color: '#fff', glow: '#7b5cff' });
        if (lig >= 0) RG.text(ctx, 'LİG ' + (lig + 1) + '/' + LEAGUE.length, 300, 28, { size: 12, color: '#8f87bd' });
        RG.text(ctx, 'İLK ' + WIN, 650, 28, { size: 12, color: '#8f87bd' });
      }
      if (rally >= 6 && state === 'play') RG.text(ctx, 'RALLİ ' + rally, 480, BOT - 20, { size: 14, color: '#ffe94a' });
      // aktif güçler
      pads.forEach((p, i) => {
        const L = [];
        if (p.big > 0) L.push(['DEV ' + Math.ceil(p.big), '#39ff88']);
        if (p.small > 0) L.push(['KÜÇÜK ' + Math.ceil(p.small), '#ff3b5a']);
        if (p.frozen > 0) L.push(['BUZ ' + Math.ceil(p.frozen), '#b8f4ff']);
        L.forEach((x, j) => RG.text(ctx, x[0], i ? W - 120 : 120, TOP + 18 + j * 18, { size: 12, color: x[1] }));
      });
      if (flash) {
        const a = Math.min(1, flash.t * 2);
        ctx.globalAlpha = a;
        RG.text(ctx, flash.text, flash.who ? W * 0.72 : W * 0.28, H / 2 - 100, { size: 30, color: flash.c, glow: flash.c });
        ctx.globalAlpha = 1;
      }
      if (state === 'serve' && !wall) RG.text(ctx, server === 0 ? '◀ SERVİS' : 'SERVİS ▶', 480, H / 2 - 150, { size: 18, color: '#ccc' });
      if (state === 'serve' && wall && stT < 0.9 && wallScore === 0) RG.text(ctx, 'TOPU DUVARDA TUT!', 480, H / 2 - 150, { size: 22, color: '#ffe94a' });
      if (state === 'end' && stT > 0.3) {
        ctx.fillStyle = 'rgba(0,0,0,.72)'; ctx.fillRect(0, 150, W, 240);
        if (wall) {
          RG.text(ctx, 'OYUN BİTTİ', 480, 200, { size: 22, color: '#ccc' });
          RG.text(ctx, wallScore + ' PUAN', 480, 255, { size: 50, color: C1, glow: C1 });
          RG.text(ctx, wallScore >= (save.wall || 0) && wallScore > 0 ? 'YENİ REKOR!' : 'Rekor: ' + (save.wall || 0), 480, 305, { size: 18, color: '#ffe94a' });
        } else {
          const w = score[0] > score[1] ? 0 : 1;
          RG.text(ctx, 'MAÇ BİTTİ  ' + score[0] + ' - ' + score[1], 480, 190, { size: 20, color: '#ccc' });
          RG.text(ctx, two ? names[w] + ' KAZANDI!' : w === 0 ? 'KAZANDIN!' : names[1] + ' KAZANDI', 480, 240, { size: 44, color: w ? C2 : C1, glow: '#fff' });
          if (lig >= 0) {
            RG.text(ctx, stars(earned), 480, 290, { size: 34, color: '#ffe94a', glow: '#ffe94a' });
            RG.text(ctx, '★ Kazan   ★ 5+ fark   ★ 3 güç küresi topla', 480, 325, { size: 12, color: '#8f87bd' });
            if (w === 0 && lig === LEAGUE.length - 1) RG.text(ctx, '🏆 NEON PONG ŞAMPİYONU!', 480, 350, { size: 18, color: '#ffe94a' });
          }
        }
        if (stT > 1.2) RG.text(ctx, lig >= 0 && score[0] > score[1] && lig < LEAGUE.length - 1 ? 'Space / Enter: Sonraki rakip' : 'Space / Enter: Tekrar', 480, 372, { size: 14, color: '#00f0ff' });
      }
    }
    return { update, draw, destroy: detach };
  }

  Portal.register('neon-pong', {
    controls: [['W S', '1P'], ['↑ ↓', '2P'], ['Fare', 'Sürükle']],
    touch: (mode) => mode === '2p' ? {
      leftTitle: '1P', rightTitle: '2P', tap: 'Tap',
      left: [[{ col: [{ k: 'KeyW', l: '▲', c: C1 }, { k: 'KeyS', l: '▼', c: C1 }] }]],
      right: [[{ col: [{ k: 'ArrowUp', l: '▲', c: C2 }, { k: 'ArrowDown', l: '▼', c: C2 }] }]],
    } : {
      tap: 'Tap',
      left: [[{ col: [{ k: 'KeyW', l: '▲', c: C1 }, { k: 'KeyS', l: '▼', c: C1 }] }]],
      right: [],
    },
    modes(s) {
      const st = s.st || [], open = s.lig || 0;
      return [
        { id: 'hizli', label: 'Hızlı Maç', sub: 'Bota karşı, 11 sayı' },
        { id: '2p', label: '2 Oyuncu', sub: 'Aynı klavye / tablet' },
        { id: 'duvar', label: 'Duvar Ralli', sub: 'Sonsuz • Rekor ' + (s.wall || 0) },
      ].concat(LEAGUE.map((o, i) => ({ id: 'L' + i, label: 'Lig ' + (i + 1) + ': ' + o.n, sub: i <= open ? stars(st[i] || 0) : 'Önceki rakibi yen', locked: i > open })));
    },
    stat(s) {
      if (!s.played && !s.wall) return '';
      const tot = (s.st || []).reduce((a, b) => a + (b || 0), 0);
      return (s.champ ? '🏆 ' : '') + 'Lig ★' + tot + '/' + LEAGUE.length * 3 + ' • Duvar ' + (s.wall || 0);
    },
    cover, create,
  });
})();
