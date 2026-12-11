/* ==========================================================
   LABİRENT TANK SAVAŞI
   1. Oyuncu: W A S D + Space   •   2. Oyuncu: Ok tuşları + Enter
   1P modunda 2. tank yapay zeka botudur.
   ========================================================== */
(function () {
  'use strict';
  const TH = 6;            // duvar kalınlığı
  const TR = 13;           // tank yarıçapı
  const MAX_BULLETS = 5;
  // mermi ömrü: hangisi önce dolarsa — 6 saniye veya 5 sekme
  const BULLET_LIFE = 6, BULLET_BOUNCES = 5;
  const WEAPONS = {
    laser: { name: 'LAZER', color: '#ff2bd6' },
    shotgun: { name: 'SAÇMA', color: '#ffe94a' },
    homing: { name: 'GÜDÜMLÜ', color: '#ff7a1f' },
  };

  function drawTank(ctx, x, y, a, color, weapon, t) {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(a);
    ctx.fillStyle = '#111';
    ctx.fillRect(-14, -12, 28, 6); ctx.fillRect(-14, 6, 28, 6);
    ctx.fillStyle = 'rgba(255,255,255,.25)';
    const off = ((t * 30) % 6);
    for (let i = -14 + off; i < 14; i += 6) { ctx.fillRect(i, -12, 2, 6); ctx.fillRect(i, 6, 2, 6); }
    ctx.fillStyle = color;
    ctx.fillRect(-12, -8, 24, 16);
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(-12, 4, 24, 4);
    ctx.fillStyle = weapon ? WEAPONS[weapon].color : '#ddd';
    ctx.fillRect(0, -2.5, 19, 5);
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(0, 0, 7, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
  }

  function cover(ctx, w, h, t) {
    ctx.fillStyle = '#0d1410'; ctx.fillRect(0, 0, w, h);
    ctx.save(); ctx.scale(w / 320, h / 200);
    ctx.strokeStyle = '#2f5a3e'; ctx.lineWidth = 2;
    for (let x = 20; x < 320; x += 40) for (let y = 20; y < 200; y += 40) { ctx.strokeRect(x, y, 40, 40); }
    ctx.fillStyle = '#7fe0a8';
    const segs = [[20, 20, 280, 4], [20, 176, 280, 4], [20, 20, 4, 160], [296, 20, 4, 160], [100, 60, 4, 80], [180, 20, 4, 80], [140, 120, 80, 4], [220, 100, 4, 80]];
    for (const s of segs) ctx.fillRect(...s);
    // seken mermi izi
    ctx.strokeStyle = '#ff2bd6'; ctx.lineWidth = 2; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(70, 140); ctx.lineTo(150, 60); ctx.lineTo(178, 88); ctx.lineTo(250, 150); ctx.stroke();
    ctx.setLineDash([]);
    const p = (t * 0.6) % 1;
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(70 + 80 * p, 140 - 80 * p, 3, 0, 7); ctx.fill();
    drawTank(ctx, 60, 150, -0.8 + Math.sin(t * 2) * 0.2, '#39ff88', null, t);
    drawTank(ctx, 255, 150, Math.PI + 0.6, '#ff4d6d', 'laser', t);
    RG.text(ctx, 'TANK SAVAŞI', 160, 190, { size: 18, color: '#39ff88', glow: '#39ff88' });
    ctx.restore();
  }

  // Sefer: 10 komutan, her maç 3 tur alan kazanır. Bot gittikçe daha hızlı düşünür, daha isabetli ateş eder, mermiden kaçar.
  // ★ maçı kazan  ★ en fazla 1 tur kaybet  ★ 3-0 kazan
  const LEAGUE = [
    { n: 'Er Paslı', think: 0.5, fire: 0.12, tol: 0.09, dodge: 0.1, spd: 0.8 },
    { n: 'Onbaşı Tozlu', think: 0.42, fire: 0.18, tol: 0.08, dodge: 0.2, spd: 0.85 },
    { n: 'Çavuş Çelik', think: 0.35, fire: 0.24, tol: 0.07, dodge: 0.3, spd: 0.9 },
    { n: 'Teğmen Tırtıl', think: 0.3, fire: 0.3, tol: 0.065, dodge: 0.4, spd: 0.92 },
    { n: 'Yüzbaşı Yaylım', think: 0.25, fire: 0.35, tol: 0.06, dodge: 0.5, spd: 0.95 },
    { n: 'Binbaşı Bumerang', think: 0.2, fire: 0.4, tol: 0.055, dodge: 0.6, spd: 0.97 },
    { n: 'Yarbay Yankı', think: 0.17, fire: 0.45, tol: 0.05, dodge: 0.7, spd: 1.0 },
    { n: 'Albay Alev', think: 0.14, fire: 0.5, tol: 0.05, dodge: 0.8, spd: 1.02 },
    { n: 'General Granit', think: 0.12, fire: 0.6, tol: 0.045, dodge: 0.9, spd: 1.05 },
    { n: 'Mareşal Mermi', think: 0.1, fire: 0.75, tol: 0.04, dodge: 1, spd: 1.08 },
  ];
  const DEF_BOT = { think: 0.12, fire: 0.5, tol: 0.05, dodge: 1, spd: 1 };
  const WIN_AT = 3;
  const stars = (n) => '★★★'.slice(0, n) + '☆☆☆'.slice(0, 3 - n);

  function create(host) {
    const lig = /^L\d+$/.test(host.mode || '') ? +host.mode.slice(1) : -1;
    const BOTP = lig >= 0 ? LEAGUE[lig] : DEF_BOT;
    const vsBot = host.mode === '1p' || lig >= 0;
    let matchOver = false, earned = 0, matchT = 0;
    const parts = new RG.Particles();
    const sv = host.load();
    let maze, walls, tanks, bullets, crates, lasers, roundOver, roundWinner = null, roundT, crateT, shake, roundNo = 0, banner = 0;
    const scores = [0, 0];
    let streak = 0;

    /* ---------- Labirent üretimi ---------- */
    function genMaze() {
      const cols = RG.randInt(8, 11), rows = RG.randInt(4, 6);
      const cs = Math.floor(Math.min(920 / cols, 460 / rows));
      const ox = Math.floor((960 - cols * cs) / 2), oy = 60 + Math.floor((470 - rows * cs) / 2);
      const H = [], V = []; // H[r][c]: r satırının üst kenarı, V[r][c]: c sütununun sol kenarı
      for (let r = 0; r <= rows; r++) { H.push([]); for (let c = 0; c < cols; c++) H[r].push(true); }
      for (let r = 0; r < rows; r++) { V.push([]); for (let c = 0; c <= cols; c++) V[r].push(true); }
      const seen = rows * cols, vis = new Array(seen).fill(false);
      const stack = [[RG.randInt(0, cols - 1), RG.randInt(0, rows - 1)]];
      vis[stack[0][1] * cols + stack[0][0]] = true;
      while (stack.length) {
        const [c, r] = stack[stack.length - 1];
        const n = [];
        if (c > 0 && !vis[r * cols + c - 1]) n.push([c - 1, r, 'L']);
        if (c < cols - 1 && !vis[r * cols + c + 1]) n.push([c + 1, r, 'R']);
        if (r > 0 && !vis[(r - 1) * cols + c]) n.push([c, r - 1, 'U']);
        if (r < rows - 1 && !vis[(r + 1) * cols + c]) n.push([c, r + 1, 'D']);
        if (!n.length) { stack.pop(); continue; }
        const [nc, nr, d] = RG.pick(n);
        if (d === 'L') V[r][c] = false; else if (d === 'R') V[r][c + 1] = false;
        else if (d === 'U') H[r][c] = false; else H[r + 1][c] = false;
        vis[nr * cols + nc] = true;
        stack.push([nc, nr]);
      }
      // döngüler için bazı iç duvarları kaldır
      for (let r = 1; r < rows; r++) for (let c = 0; c < cols; c++) if (H[r][c] && Math.random() < 0.28) H[r][c] = false;
      for (let r = 0; r < rows; r++) for (let c = 1; c < cols; c++) if (V[r][c] && Math.random() < 0.28) V[r][c] = false;
      const rects = [];
      for (let r = 0; r <= rows; r++) for (let c = 0; c < cols; c++) if (H[r][c]) rects.push({ x: ox + c * cs - TH / 2, y: oy + r * cs - TH / 2, w: cs + TH, h: TH });
      for (let r = 0; r < rows; r++) for (let c = 0; c <= cols; c++) if (V[r][c]) rects.push({ x: ox + c * cs - TH / 2, y: oy + r * cs - TH / 2, w: TH, h: cs + TH });
      return { cols, rows, cs, ox, oy, H, V, rects };
    }

    const cellOf = (x, y) => [RG.clamp(Math.floor((x - maze.ox) / maze.cs), 0, maze.cols - 1), RG.clamp(Math.floor((y - maze.oy) / maze.cs), 0, maze.rows - 1)];
    const cellCenter = (c, r) => [maze.ox + (c + 0.5) * maze.cs, maze.oy + (r + 0.5) * maze.cs];
    function neighbors(c, r) {
      const n = [];
      if (c > 0 && !maze.V[r][c]) n.push([c - 1, r]);
      if (c < maze.cols - 1 && !maze.V[r][c + 1]) n.push([c + 1, r]);
      if (r > 0 && !maze.H[r][c]) n.push([c, r - 1]);
      if (r < maze.rows - 1 && !maze.H[r + 1][c]) n.push([c, r + 1]);
      return n;
    }
    function bfs(from, to) {
      const key = (c, r) => r * maze.cols + c;
      const prev = new Map(); prev.set(key(from[0], from[1]), null);
      const q = [from];
      while (q.length) {
        const cur = q.shift();
        if (cur[0] === to[0] && cur[1] === to[1]) break;
        for (const nb of neighbors(cur[0], cur[1])) {
          const k = key(nb[0], nb[1]);
          if (!prev.has(k)) { prev.set(k, cur); q.push(nb); }
        }
      }
      const path = [];
      let cur = to;
      if (!prev.has(key(to[0], to[1]))) return [];
      while (cur) { path.unshift(cur); cur = prev.get(key(cur[0], cur[1])); }
      return path;
    }

    function pointInWall(x, y, rad) {
      for (const w of walls) if (x > w.x - rad && x < w.x + w.w + rad && y > w.y - rad && y < w.y + w.h + rad) return true;
      return false;
    }
    function pushOutCircle(o, rad) {
      for (const w of walls) {
        const cx = RG.clamp(o.x, w.x, w.x + w.w), cy = RG.clamp(o.y, w.y, w.y + w.h);
        let dx = o.x - cx, dy = o.y - cy;
        const d2 = dx * dx + dy * dy;
        if (d2 < rad * rad) {
          if (d2 === 0) { // merkez duvarın içinde
            const l = o.x - w.x, r = w.x + w.w - o.x, u = o.y - w.y, b = w.y + w.h - o.y, m = Math.min(l, r, u, b);
            if (m === l) o.x = w.x - rad; else if (m === r) o.x = w.x + w.w + rad; else if (m === u) o.y = w.y - rad; else o.y = w.y + w.h + rad;
          } else {
            const d = Math.sqrt(d2);
            o.x = cx + (dx / d) * rad; o.y = cy + (dy / d) * rad;
          }
        }
      }
    }
    /** Seken bir merminin yolunu adım adım izler; cb(x,y,dist) true dönerse durur */
    function trace(x, y, a, len, step, rad, cb) {
      let dx = Math.cos(a) * step, dy = Math.sin(a) * step, dist = 0;
      const pts = [[x, y]];
      while (dist < len) {
        let bounced = false;
        if (pointInWall(x + dx, y, rad)) { dx = -dx; bounced = true; } else x += dx;
        if (pointInWall(x, y + dy, rad)) { dy = -dy; bounced = true; } else y += dy;
        if (bounced) pts.push([x, y]);
        dist += step;
        if (cb && cb(x, y, dist)) { pts.push([x, y]); return { pts, hit: true }; }
      }
      pts.push([x, y]);
      return { pts, hit: false };
    }

    function newRound() {
      roundNo++;
      maze = genMaze(); walls = maze.rects;
      bullets = []; crates = []; lasers = []; parts.list.length = 0;
      roundOver = false; roundWinner = null; roundT = 0; crateT = 4; shake = 0; banner = 1.4;
      // tankları birbirinden uzak hücrelere yerleştir
      const c1 = [RG.randInt(0, 1), RG.randInt(0, maze.rows - 1)];
      const c2 = [RG.randInt(maze.cols - 2, maze.cols - 1), RG.randInt(0, maze.rows - 1)];
      const flip = Math.random() < 0.5;
      const spots = flip ? [c2, c1] : [c1, c2];
      const colors = ['#39ff88', '#ff4d6d'];
      tanks = spots.map((s, i) => {
        const [x, y] = cellCenter(s[0], s[1]);
        return {
          id: i, x, y, a: RG.rand(0, Math.PI * 2), color: colors[i], alive: true, cd: 0, weapon: null,
          bot: vsBot && i === 1, ai: { path: [], repath: 0, aimA: null, aimT: 0, stuck: 0, lx: x, ly: y, back: 0, dodge: 0, dodgeDir: 1, think: 0 },
        };
      });
    }
    newRound();

    function fire(t) {
      const n = bullets.filter((b) => b.owner === t && !b.pellet).length;
      if (t.cd > 0) return;
      let bx = t.x + Math.cos(t.a) * 18, by = t.y + Math.sin(t.a) * 18;
      if (pointInWall(bx, by, 3)) { bx = t.x; by = t.y; }
      if (t.weapon === 'laser') {
        const victims = new Set();
        const res = trace(bx, by, t.a, 1500, 2, 0.5, (x, y, d) => {
          for (const o of tanks) if (o.alive && o !== t && RG.dist(x, y, o.x, o.y) < TR) victims.add(o);
          return false;
        });
        lasers.push({ pts: res.pts, life: 0.5 });
        host.sfx('laser'); shake = 6;
        victims.forEach((v) => killTank(v));
        t.weapon = null; t.cd = 0.4;
        return;
      }
      if (t.weapon === 'shotgun') {
        for (let i = 0; i < 9; i++) {
          const a = t.a + RG.rand(-0.38, 0.38);
          const sp = RG.rand(240, 300);
          bullets.push({ x: bx, y: by, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 2.5, life: 1.1, age: 0, owner: t, pellet: true, bounces: 2 });
        }
        host.sfx('heavy'); shake = 5; t.weapon = null; t.cd = 0.4;
        return;
      }
      if (t.weapon === 'homing') {
        bullets.push({ x: bx, y: by, vx: Math.cos(t.a) * 150, vy: Math.sin(t.a) * 150, r: 5, life: 7, age: 0, owner: t, homing: true, bounces: 99 });
        host.sfx('whoosh'); t.weapon = null; t.cd = 0.4;
        return;
      }
      if (n >= MAX_BULLETS) return;
      bullets.push({ x: bx, y: by, vx: Math.cos(t.a) * 190, vy: Math.sin(t.a) * 190, r: 3.5, life: BULLET_LIFE, age: 0, owner: t, bounces: BULLET_BOUNCES });
      t.cd = 0.18;
      host.sfx('shoot');
    }

    function killTank(t) {
      if (!t.alive || roundOver) return; // ilk ölümde tur biter, sonraki isabetler sayılmaz
      t.alive = false;
      const rest = tanks.filter((o) => o.alive);
      if (rest.length === 1) {
        roundOver = true; roundT = 0; roundWinner = rest[0];
        scores[roundWinner.id]++;
        if (lig >= 0 && scores[roundWinner.id] >= WIN_AT) {
          matchOver = true; matchT = 0;
          if (roundWinner.id === 0) {
            earned = 1 + (scores[1] <= 1 ? 1 : 0) + (scores[1] === 0 ? 1 : 0);
            const s = host.load(), st = (s.st || []).slice();
            st[lig] = Math.max(st[lig] || 0, earned);
            const o = { st, lig: Math.max(s.lig || 0, Math.min(LEAGUE.length - 1, lig + 1)) };
            if (lig === LEAGUE.length - 1) o.champ = true;
            host.save(o);
          }
        }
        if (vsBot) {
          if (roundWinner.id === 0) {
            streak++;
            const s = host.load();
            host.save({ wins: (s.wins || 0) + 1, bestStreak: Math.max(s.bestStreak || 0, streak) });
            setTimeout(() => host.sfx('win'), 400);
          } else { streak = 0; setTimeout(() => host.sfx('lose'), 400); }
        } else setTimeout(() => host.sfx('win'), 400);
      }
      parts.burst(t.x, t.y, { n: 50, color: [t.color, '#ffe94a', '#ff7a1f', '#fff'], speed: 300, life: 0.9, drag: 2, size: 6 });
      parts.burst(t.x, t.y, { n: 16, color: ['#444', '#777'], speed: 80, life: 1.5, size: 10 });
      host.sfx('explosion'); shake = 12;
    }

    /* ---------- Yapay zeka ---------- */
    function botThink(t, dt) {
      const ai = t.ai;
      const enemy = tanks.find((o) => o !== t && o.alive);
      let fwd = 0, turn = 0, shoot = false;
      if (!enemy) return { fwd, turn, shoot };
      ai.think -= dt; ai.repath -= dt;

      // 1) Tehlike: yaklaşan mermi var mı?
      if (ai.dodge <= 0) {
        for (const b of bullets) {
          if (b.owner === t) continue;
          const sp = Math.hypot(b.vx, b.vy) || 1;
          for (let k = 1; k <= 8; k++) {
            const px = b.x + b.vx * k * 0.07, py = b.y + b.vy * k * 0.07;
            if (RG.dist(px, py, t.x, t.y) < 26 && (b.dodgeRoll === undefined ? Math.random() : b.dodgeRoll) < BOTP.dodge) {
              // mermi yönüne dik kaç
              const perp = Math.atan2(b.vy, b.vx) + Math.PI / 2;
              ai.dodgeDir = Math.cos(perp - t.a) >= 0 ? 1 : -1;
              ai.dodge = 0.35;
              break;
            }
          }
          if (ai.dodge > 0) break;
          void sp;
          if (b.dodgeRoll === undefined) b.dodgeRoll = Math.random();
        }
      }

      // 2) Nişan arama: sekme dahil vuruş açısı bul
      if (ai.think <= 0 && t.cd <= 0) {
        ai.think = BOTP.think;
        const len = t.weapon === 'laser' ? 1400 : t.weapon === 'shotgun' ? 220 : 650;
        const cands = [Math.atan2(enemy.y - t.y, enemy.x - t.x)];
        for (let k = -12; k <= 12; k++) cands.push(t.a + k * 0.07);
        let best = null, bestD = 1e9;
        for (const a of cands) {
          const sx = t.x + Math.cos(a) * 18, sy = t.y + Math.sin(a) * 18;
          if (pointInWall(sx, sy, 3)) continue;
          let selfHit = false;
          const r = trace(sx, sy, a, len, 5, 3.5, (x, y, d) => {
            return RG.dist(x, y, enemy.x, enemy.y) < TR + 2;
          });
          if (r.hit && !selfHit) {
            const diff = Math.abs(RG.angleDiff(t.a, a));
            if (diff < bestD) { bestD = diff; best = a; }
          }
        }
        ai.aimA = best; ai.aimT = best != null ? 0.6 : 0;
      }
      ai.aimT -= dt;
      if (ai.aimA != null && ai.aimT > 0) {
        const d = RG.angleDiff(t.a, ai.aimA);
        turn = RG.clamp(d * 8, -1, 1);
        if (Math.abs(d) < BOTP.tol && Math.random() < BOTP.fire) { shoot = true; ai.aimA = null; }
      } else {
        // 3) Navigasyon: kutu veya düşmana BFS
        if (ai.repath <= 0 || !ai.path.length) {
          ai.repath = 0.5;
          let goal = cellOf(enemy.x, enemy.y);
          if (!t.weapon && crates.length) {
            const c = crates.reduce((a, b) => (RG.dist(a.x, a.y, t.x, t.y) < RG.dist(b.x, b.y, t.x, t.y) ? a : b));
            if (RG.dist(c.x, c.y, t.x, t.y) < RG.dist(enemy.x, enemy.y, t.x, t.y) * 1.2) goal = cellOf(c.x, c.y);
          }
          ai.path = bfs(cellOf(t.x, t.y), goal);
          if (ai.path.length > 1) ai.path.shift();
        }
        if (ai.path.length) {
          const [nc, nr] = ai.path[0];
          const [tx, ty] = cellCenter(nc, nr);
          if (RG.dist(tx, ty, t.x, t.y) < maze.cs * 0.3) ai.path.shift();
          const want = Math.atan2(ty - t.y, tx - t.x);
          const d = RG.angleDiff(t.a, want);
          turn = RG.clamp(d * 5, -1, 1);
          fwd = Math.abs(d) < 0.6 ? 1 : Math.abs(d) < 1.4 ? 0.3 : 0;
          // aynı hücredeyse çok yaklaşma
          if (RG.dist(enemy.x, enemy.y, t.x, t.y) < maze.cs * 0.7) fwd = 0;
        }
      }
      // takılma kontrolü
      ai.stuck += dt;
      if (ai.stuck > 0.8) {
        if (RG.dist(ai.lx, ai.ly, t.x, t.y) < 6 && fwd > 0) { ai.back = 0.45; ai.path = []; }
        ai.stuck = 0; ai.lx = t.x; ai.ly = t.y;
      }
      if (ai.back > 0) { ai.back -= dt; fwd = -1; turn = 0.6; }
      if (ai.dodge > 0) { ai.dodge -= dt; fwd = ai.dodgeDir; }
      return { fwd, turn, shoot };
    }

    function update(dt) {
      parts.update(dt);
      if (shake > 0) shake = Math.max(0, shake - dt * 30);
      if (banner > 0) banner -= dt;
      for (const l of lasers) l.life -= dt;
      lasers = lasers.filter((l) => l.life > 0);

      const ctrls = [
        { f: 'KeyW', b: 'KeyS', l: 'KeyA', r: 'KeyD', s: 'Space' },
        { f: 'ArrowUp', b: 'ArrowDown', l: 'ArrowLeft', r: 'ArrowRight', s: 'Enter' },
      ];
      for (const t of tanks) {
        if (!t.alive) continue;
        t.cd -= dt;
        let fwd, turn, shoot;
        if (t.bot) ({ fwd, turn, shoot } = botThink(t, dt));
        else {
          const c = ctrls[t.id];
          const ax = host.stick ? host.stick(c.f) : null;
          if (ax) {
            // joystick: tank itilen yöne döner ve o yöne sürer
            const m = Math.min(1, Math.hypot(ax.x, ax.y));
            let diff = Math.atan2(ax.y, ax.x) - t.a;
            diff = Math.atan2(Math.sin(diff), Math.cos(diff));
            turn = Math.max(-1, Math.min(1, diff * 4));
            fwd = Math.abs(diff) < 1.2 ? m * Math.cos(diff) : 0;
          } else {
            fwd = (host.down(c.f) ? 1 : 0) - (host.down(c.b) ? 1 : 0);
            turn = (host.down(c.r) ? 1 : 0) - (host.down(c.l) ? 1 : 0);
          }
          shoot = host.hit(c.s);
        }
        t.a += turn * 3.3 * dt;
        const sp = (fwd > 0 ? 125 * fwd : 90 * fwd) * (t.bot ? BOTP.spd : 1);
        t.x += Math.cos(t.a) * sp * dt; t.y += Math.sin(t.a) * sp * dt;
        pushOutCircle(t, TR); pushOutCircle(t, TR);
        if (shoot) fire(t);
        // kutu toplama
        for (let i = crates.length - 1; i >= 0; i--) {
          const c = crates[i];
          if (RG.dist(c.x, c.y, t.x, t.y) < 24) {
            t.weapon = c.type; crates.splice(i, 1); host.sfx('powerup');
            parts.burst(c.x, c.y, { n: 18, color: WEAPONS[c.type].color, speed: 140, life: 0.5 });
          }
        }
      }
      // tanklar birbirine girmesin
      const [a, b] = tanks;
      if (a.alive && b.alive) {
        const d = RG.dist(a.x, a.y, b.x, b.y);
        if (d < TR * 2 && d > 0) {
          const push = (TR * 2 - d) / 2, nx = (b.x - a.x) / d, ny = (b.y - a.y) / d;
          a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
          pushOutCircle(a, TR); pushOutCircle(b, TR);
        }
      }

      // mermiler
      for (let i = bullets.length - 1; i >= 0; i--) {
        const bl = bullets[i];
        bl.age += dt; bl.life -= dt;
        if (bl.homing && bl.age > 0.7) {
          const target = tanks.filter((o) => o.alive && o !== bl.owner).sort((p, q) => RG.dist(p.x, p.y, bl.x, bl.y) - RG.dist(q.x, q.y, bl.x, bl.y))[0];
          if (target) {
            let tx = target.x, ty = target.y;
            const path = bfs(cellOf(bl.x, bl.y), cellOf(target.x, target.y));
            if (path.length > 1) [tx, ty] = cellCenter(path[1][0], path[1][1]);
            const cur = Math.atan2(bl.vy, bl.vx), want = Math.atan2(ty - bl.y, tx - bl.x);
            const na = cur + RG.clamp(RG.angleDiff(cur, want), -3.2 * dt, 3.2 * dt);
            bl.vx = Math.cos(na) * 150; bl.vy = Math.sin(na) * 150;
          }
          if (Math.random() < 0.6) parts.burst(bl.x, bl.y, { n: 1, color: ['#ff7a1f', '#888'], speed: 20, life: 0.5, size: 4 });
        }
        const sub = 3;
        for (let s = 0; s < sub; s++) {
          const sdt = dt / sub;
          let bounced = false;
          if (pointInWall(bl.x + bl.vx * sdt, bl.y, bl.r)) { bl.vx = -bl.vx; bounced = true; } else bl.x += bl.vx * sdt;
          if (pointInWall(bl.x, bl.y + bl.vy * sdt, bl.r)) { bl.vy = -bl.vy; bounced = true; } else bl.y += bl.vy * sdt;
          if (bounced) { bl.bounces--; if (!bl.pellet && bl.bounces >= 0) host.sfx('bounce'); }
          if (bl.bounces < 0) break;
        }
        let dead = bl.life <= 0 || bl.bounces < 0;
        if (dead && !bl.pellet && !bl.homing) parts.burst(bl.x, bl.y, { n: 6, color: ['#fff', '#888'], speed: 60, life: 0.3, size: 3 });
        for (const t of tanks) {
          if (!t.alive || dead) continue;
          if (t === bl.owner) continue; // kendi mermin seni vurmaz
          if (RG.dist(bl.x, bl.y, t.x, t.y) < TR + bl.r) { killTank(t); dead = true; }
        }
        if (dead) {
          if (bl.homing) parts.burst(bl.x, bl.y, { n: 20, color: ['#ff7a1f', '#ffe94a'], speed: 160, life: 0.5 });
          bullets.splice(i, 1);
        }
      }

      // silah kutuları
      crateT -= dt;
      if (crateT <= 0 && !roundOver) {
        crateT = RG.rand(6, 10);
        if (crates.length < 3) {
          for (let tries = 0; tries < 20; tries++) {
            const [x, y] = cellCenter(RG.randInt(0, maze.cols - 1), RG.randInt(0, maze.rows - 1));
            if (tanks.every((t) => RG.dist(t.x, t.y, x, y) > 90) && crates.every((c) => RG.dist(c.x, c.y, x, y) > 50)) {
              crates.push({ x, y, type: RG.pick(Object.keys(WEAPONS)), t: 0 });
              host.sfx('tick');
              break;
            }
          }
        }
      }
      for (const c of crates) c.t += dt;

      // tur sonu
      if (roundOver) {
        roundT += dt;
        if (matchOver) {
          matchT += dt;
          if (matchT > 1.6 && (host.hit('Space') || host.hit('Enter'))) {
            if (earned && lig < LEAGUE.length - 1) host.setMode('L' + (lig + 1)); else host.setMode(host.mode);
          }
        } else if (roundT > 2.4) newRound();
      }
    }

    function draw(ctx) {
      const t = performance.now() / 1000;
      ctx.save();
      if (shake > 0) ctx.translate(RG.rand(-shake, shake), RG.rand(-shake, shake));
      ctx.fillStyle = '#0a0f0c'; ctx.fillRect(-20, -20, 1000, 580);
      // zemin karoları
      for (let r = 0; r < maze.rows; r++) for (let c = 0; c < maze.cols; c++) {
        ctx.fillStyle = (r + c) % 2 ? '#121b15' : '#0f1712';
        ctx.fillRect(maze.ox + c * maze.cs, maze.oy + r * maze.cs, maze.cs, maze.cs);
      }
      // kutular
      for (const c of crates) {
        const s = Math.min(1, c.t * 4), bob = Math.sin(t * 4 + c.x) * 2;
        ctx.save(); ctx.translate(c.x, c.y + bob); ctx.scale(s, s);
        ctx.fillStyle = '#2a2140'; ctx.fillRect(-12, -12, 24, 24);
        ctx.strokeStyle = WEAPONS[c.type].color; ctx.lineWidth = 2; ctx.strokeRect(-12, -12, 24, 24);
        ctx.fillStyle = WEAPONS[c.type].color;
        ctx.font = 'bold 14px ' + RG.FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(c.type === 'laser' ? 'Z' : c.type === 'shotgun' ? '⁂' : '➶', 0, 1);
        ctx.restore();
      }
      // duvarlar
      ctx.fillStyle = '#7fe0a8';
      ctx.shadowColor = '#39ff88'; ctx.shadowBlur = 8;
      for (const w of walls) ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.shadowBlur = 0;
      // lazer nişan çizgisi
      for (const tk of tanks) {
        if (!tk.alive || tk.weapon !== 'laser' || tk.bot) continue;
        const r = trace(tk.x + Math.cos(tk.a) * 18, tk.y + Math.sin(tk.a) * 18, tk.a, 160, 4, 0.5);
        ctx.strokeStyle = 'rgba(255,43,214,.45)'; ctx.setLineDash([3, 5]); ctx.lineWidth = 1.5;
        ctx.beginPath(); r.pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke();
        ctx.setLineDash([]);
      }
      // tanklar
      for (const tk of tanks) if (tk.alive) drawTank(ctx, tk.x, tk.y, tk.a, tk.color, tk.weapon, t);
      // mermiler
      for (const b of bullets) {
        // ömrü bitmek üzere olan mermi yanıp söner
        const fading = !b.pellet && (b.life < 1 || b.bounces === 0);
        ctx.globalAlpha = fading ? 0.35 + 0.65 * (Math.sin(performance.now() / 45) > 0 ? 1 : 0) : 1;
        if (b.homing) {
          const a = Math.atan2(b.vy, b.vx);
          ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(a);
          ctx.fillStyle = '#ff7a1f'; ctx.fillRect(-7, -3, 12, 6);
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(5, -3); ctx.lineTo(9, 0); ctx.lineTo(5, 3); ctx.fill();
          ctx.restore();
        } else {
          ctx.fillStyle = b.pellet ? '#ffe94a' : '#fff';
          ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      // lazerler
      for (const l of lasers) {
        ctx.save();
        ctx.globalAlpha = l.life / 0.5;
        ctx.strokeStyle = '#ff2bd6'; ctx.lineWidth = 6; ctx.shadowColor = '#ff2bd6'; ctx.shadowBlur = 20;
        ctx.beginPath(); l.pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
        ctx.restore();
      }
      parts.draw(ctx);
      ctx.restore();

      // HUD
      ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(0, 0, 960, 44);
      const names = vsBot ? ['SEN', lig >= 0 ? BOTP.n.toLocaleUpperCase('tr') : 'BOT'] : ['1. OYUNCU', '2. OYUNCU'];
      for (let i = 0; i < 2; i++) {
        const x = i ? 700 : 260;
        drawTank(ctx, x - 90, 22, i ? Math.PI : 0, tanks[i].color, tanks[i].weapon, 0);
        RG.text(ctx, names[i] + '  ' + scores[i], x, 22, { size: 18, color: tanks[i].color });
        if (tanks[i].weapon) RG.text(ctx, WEAPONS[tanks[i].weapon].name, x + 110, 22, { size: 11, color: WEAPONS[tanks[i].weapon].color });
      }
      RG.text(ctx, lig >= 0 ? 'SEFER ' + (lig + 1) + ' • TUR ' + roundNo : 'TUR ' + roundNo, 480, 22, { size: 13, color: '#7fe0a8' });
      if (banner > 0) RG.text(ctx, 'TUR ' + roundNo + ' • HAZIR OL!', 480, 270, { size: 34, color: '#39ff88', glow: '#39ff88' });
      if (matchOver && matchT > 0.6) {
        ctx.fillStyle = 'rgba(0,0,0,.7)'; ctx.fillRect(0, 190, 960, 170);
        RG.text(ctx, earned ? 'SEFERİ KAZANDIN!' : BOTP.n.toLocaleUpperCase('tr') + ' KAZANDI', 480, 235, { size: 38, color: earned ? '#39ff88' : '#ff4d6d', glow: '#000' });
        RG.text(ctx, scores[0] + ' - ' + scores[1] + (earned ? '   ' + stars(earned) : ''), 480, 280, { size: 22, color: '#ffe94a' });
        RG.text(ctx, '★ kazan  •  ★ en fazla 1 tur kaybet  •  ★ 3-0', 480, 306, { size: 11, color: '#8f87bd', shadow: false });
        if (matchT > 1.6) RG.text(ctx, earned && lig < LEAGUE.length - 1 ? 'Space / Enter: Sıradaki komutan' : 'Space / Enter: Tekrar', 480, 336, { size: 14, color: '#00f0ff' });
      } else if (roundOver && roundT > 0.5 && roundWinner) {
        RG.text(ctx, names[roundWinner.id] + ' KAZANDI!', 480, 270, { size: 40, color: roundWinner.color, glow: '#000' });
      }
      if (vsBot && sv.wins) RG.text(ctx, 'Toplam galibiyet: ' + (host.load().wins || 0), 480, 528, { size: 11, color: '#4c7a5d', shadow: false });
    }
    return { update, draw };
  }

  Portal.register('labirent-tank', {
    controls: [['WASD', 'Sür'], ['Space', 'Ateş'], ['Oklar', '2P sür'], ['Enter', '2P ateş']],
    touch: (mode) => mode === '2p' ? {
      leftTitle: '1P', rightTitle: '2P', tap: false,
      left: [[{ stick: ['KeyW', 'KeyS', 'KeyA', 'KeyD'], c: '#39ff88' }, { k: 'Space', l: 'ATEŞ', c: '#39ff88' }]],
      right: [[{ k: 'Enter', l: 'ATEŞ', c: '#ff2bd6' }, { stick: ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'], c: '#ff2bd6' }]],
    } : {
      left: [[{ stick: ['KeyW', 'KeyS', 'KeyA', 'KeyD'], c: '#39ff88' }]],
      right: [[{ k: 'Space', l: 'ATEŞ', big: true, c: '#39ff88' }]],
    },
    modes(s) {
      const st = s.st || [], open = s.lig || 0;
      return [
        { id: '1p', label: '1 Oyuncu', sub: 'Akıllı bota karşı' },
        { id: '2p', label: '2 Oyuncu', sub: 'Aynı klavyede kapışma' },
      ].concat(LEAGUE.map((o, i) => ({ id: 'L' + i, label: 'Sefer ' + (i + 1) + ': ' + o.n, sub: i <= open ? stars(st[i] || 0) + ' • 3 tur alan kazanır' : 'Önceki komutanı yen', locked: i > open })));
    },
    stat(s) {
      const tot = (s.st || []).reduce((a, b) => a + (b || 0), 0);
      if (!s.wins && !tot) return '';
      return (s.champ ? '🏆 ' : '') + (tot ? 'Sefer ★' + tot + '/' + LEAGUE.length * 3 + ' • ' : '') + 'Bota karşı ' + (s.wins || 0) + ' galibiyet';
    },
    cover, create,
  });
})();
