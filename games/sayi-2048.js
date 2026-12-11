/* ==========================================================
   NEON 2048  (1P sayı birleştirme bulmacası)
   - Oklar / WASD veya kaydırma: tüm taşları kaydır
   - Aynı sayılar birleşir. 2048'e ulaş, sonra devam et.
   - U: Geri Al (1 hak)  •  B: Bomba (en küçük taşları siler)
   - K: Karıştır  (Bomba 256'da, Karıştır 512'de kazanılır)
   - Modlar: Klasik 4x4, Büyük 5x5, Mini 3x3, 3 dk Zamana Karşı,
     20 görev (taş engeller, hamle sınırı, yıldızlar), Temalar.
   ========================================================== */
(function () {
  'use strict';
  const W = 960, H = 540, BOARD = 440, BXC = 480, BYC = 288;
  const THEMES = [
    { id: 'neon', name: 'Neon', req: 0, bg: '#0d0a22', cell: '#1a1540', cols: ['#e8e6ff', '#c8c0ff', '#00c8ff', '#00f0ff', '#39ff88', '#a8ff3a', '#ffe94a', '#ffb03a', '#ff8a1f', '#ff3b5a', '#ff2bd6', '#b26bff', '#ffffff'] },
    { id: 'pastel', name: 'Pastel', req: 256, bg: '#1a1426', cell: '#2a2238', cols: ['#f6e6ff', '#ffd6e8', '#ffc6c6', '#ffdcb0', '#fff0a8', '#d6ffb0', '#b0ffd6', '#b0f0ff', '#b0c8ff', '#d0b0ff', '#ffb0f0', '#ff9ac0', '#ffffff'] },
    { id: 'ates', name: 'Ateş', req: 512, bg: '#140604', cell: '#2a0e08', cols: ['#4a1a10', '#6a2a10', '#8a3a10', '#b04a10', '#d06010', '#f07a10', '#ff9a1f', '#ffb83a', '#ffd04a', '#ffe06a', '#fff08a', '#fff6c0', '#ffffff'] },
    { id: 'okyanus', name: 'Okyanus', req: 1024, bg: '#020c18', cell: '#0a1e33', cols: ['#0e3050', '#104068', '#105080', '#106098', '#1070b0', '#1090c8', '#10b0d8', '#30d0e0', '#60e8e8', '#90f0e0', '#c0fff0', '#e0fff8', '#ffffff'] },
    { id: 'altin', name: 'Altın', req: 2048, bg: '#120e04', cell: '#241c08', cols: ['#3a2e10', '#5a4614', '#7a5e18', '#9a761c', '#ba8e20', '#d0a028', '#e0b030', '#f0c040', '#ffd050', '#ffe070', '#fff090', '#fff6c0', '#ffffff'] },
  ];
  const MISSIONS = [
    { n: 4, target: 128, moves: 120 }, { n: 4, target: 256, moves: 200 }, { n: 3, target: 128, moves: 150 },
    { n: 4, target: 256, moves: 220, stones: 1 }, { n: 5, target: 512, moves: 350 }, { n: 4, target: 512, moves: 380 },
    { n: 4, target: 256, moves: 250, stones: 2 }, { n: 3, target: 256, moves: 320 }, { n: 5, target: 1024, moves: 650 },
    { n: 4, target: 512, moves: 430, stones: 1 }, { n: 4, target: 1024, moves: 800 }, { n: 5, target: 512, moves: 460, stones: 3 },
    { n: 3, target: 512, moves: 650 }, { n: 4, target: 512, moves: 520, stones: 2 }, { n: 5, target: 2048, moves: 1300 },
    { n: 4, target: 1024, moves: 950, stones: 1 }, { n: 6, target: 2048, moves: 1250 }, { n: 4, target: 2048, moves: 1500 },
    { n: 5, target: 1024, moves: 950, stones: 4 }, { n: 4, target: 4096, moves: 3200 },
  ];
  const log2 = (v) => Math.round(Math.log(v) / Math.LN2);

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function tileCol(th, v) { return th.cols[Math.min(th.cols.length - 1, log2(v) - 1)]; }
  function drawTile(ctx, x, y, s, v, th, scale, t) {
    ctx.save();
    ctx.translate(x + s / 2, y + s / 2); ctx.scale(scale, scale);
    if (v < 0) {
      ctx.fillStyle = '#3a3550'; rr(ctx, -s / 2, -s / 2, s, s, s * 0.12); ctx.fill();
      ctx.strokeStyle = '#5a5570'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-s * 0.3, -s * 0.1); ctx.lineTo(-s * 0.05, s * 0.05); ctx.lineTo(s * 0.25, -s * 0.2); ctx.moveTo(-s * 0.05, s * 0.05); ctx.lineTo(0, s * 0.3); ctx.stroke();
      ctx.restore(); return;
    }
    const col = tileCol(th, v), big = v >= 2048;
    ctx.shadowColor = col; ctx.shadowBlur = big ? 26 + Math.sin(t * 5) * 8 : v >= 128 ? 16 : 6;
    ctx.fillStyle = col; rr(ctx, -s / 2, -s / 2, s, s, s * 0.12); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,255,255,.14)'; rr(ctx, -s / 2 + 5, -s / 2 + 4, s - 10, s * 0.16, s * 0.07); ctx.fill();
    const str = String(v), len = str.length;
    const fs = Math.floor(s * (len <= 2 ? 0.46 : len === 3 ? 0.38 : len === 4 ? 0.3 : 0.24));
    const dark = log2(v) <= 2 || th.id === 'pastel' || (th.id !== 'neon' && log2(v) >= 9);
    ctx.font = 'bold ' + fs + 'px ' + RG.FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = dark ? '#1a1230' : '#fff';
    if (!dark) { ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowOffsetY = 2; }
    ctx.fillText(str, 0, 2);
    ctx.restore();
  }

  function cover(ctx, w, h, t) {
    ctx.save(); ctx.scale(w / 320, h / 200);
    const th = THEMES[0];
    ctx.fillStyle = th.bg; ctx.fillRect(0, 0, 320, 200);
    const vals = [2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048, 4, 8, 2, 64, 16];
    const s = 34, ox = 90, oy = 40;
    for (let i = 0; i < 16; i++) {
      const r = Math.floor(i / 4), c = i % 4;
      ctx.fillStyle = th.cell; rr(ctx, ox + c * (s + 4), oy + r * (s + 4), s, s, 4); ctx.fill();
      const v = vals[(i + Math.floor(t * 2)) % vals.length];
      drawTile(ctx, ox + c * (s + 4), oy + r * (s + 4), s, v, th, i === 10 ? 1 + Math.sin(t * 6) * 0.06 : 1, t);
    }
    RG.text(ctx, 'NEON 2048', 128, 22, { size: 24, color: '#ffe94a', glow: '#ffe94a' });
    ctx.restore();
  }

  function create(host) {
    const mode = String(host.mode || 'klasik');
    const S = () => host.load();
    let scene = mode === 'gorev' ? 'list' : mode === 'tema' ? 'themes' : 'play';
    let listSel = Math.min(MISSIONS.length - 1, (S().mUnlocked || 1) - 1), themeSel = 0;
    let theme = THEMES.find((x) => x.id === S().theme) || THEMES[0];
    const parts = new RG.Particles();
    const pops = [];
    let time = 0, shake = 0;

    // kaydırma
    const cv = host.canvas;
    let sw = null, swipeQ = null, clickPt = null;
    const toXY = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
    const pd = (e) => { sw = toXY(e); };
    const pu = (e) => {
      if (!sw) return;
      const [x, y] = toXY(e), dx = x - sw[0], dy = y - sw[1];
      if (Math.hypot(dx, dy) > 30) swipeQ = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'R' : 'L') : (dy > 0 ? 'D' : 'U');
      else clickPt = [x, y];
      sw = null;
    };
    cv.addEventListener('pointerdown', pd); window.addEventListener('pointerup', pu);

    let n, grid, tiles, score, moves, undo, bombs, shuffles, snap, best, won, state, stateT, mission, mIdx, timeLeft, nid = 1, maxTile, anim;
    let milestones;
    function cellSize() { return (BOARD - 12 * (n + 1)) / n; }
    function cellXY(r, c) { const s = cellSize(); return [BXC - BOARD / 2 + 12 + c * (s + 12), BYC - BOARD / 2 + 12 + r * (s + 12)]; }

    function newGame(size, m) {
      n = size; mission = m || null;
      grid = []; for (let r = 0; r < n; r++) grid.push(new Array(n).fill(null));
      tiles = []; score = 0; moves = 0; undo = 1; bombs = 0; shuffles = 0; snap = null; won = false; maxTile = 2; anim = 0;
      milestones = {};
      state = 'play'; stateT = 0; timeLeft = mode === 'zaman' ? 180 : 0;
      if (m && m.stones) {
        for (let i = 0; i < m.stones; i++) {
          const free = emptyCells().filter(([r, c]) => !(r === 0 && c === 0));
          const [r, c] = RG.pick(free);
          place({ v: -1, r, c });
        }
      }
      spawn(); spawn();
      anim = 1;
    }
    function emptyCells() { const out = []; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (!grid[r][c]) out.push([r, c]); return out; }
    function place(t) { t.id = nid++; t.fr = t.r; t.fc = t.c; t.born = 0; t.pop = 0; grid[t.r][t.c] = t; tiles.push(t); return t; }
    function spawn() {
      const e = emptyCells();
      if (!e.length) return;
      const [r, c] = RG.pick(e);
      const t = place({ v: Math.random() < 0.9 ? 2 : 4, r, c });
      t.born = 1;
    }
    function snapshot() { return { g: grid.map((row) => row.map((t) => (t ? t.v : 0))), score, moves, maxTile }; }
    function restore(sn) {
      tiles = []; grid = []; for (let r = 0; r < n; r++) grid.push(new Array(n).fill(null));
      sn.g.forEach((row, r) => row.forEach((v, c) => { if (v) place({ v, r, c }); }));
      score = sn.score; moves = sn.moves; maxTile = sn.maxTile;
    }

    function line(dir, i) {
      const out = [];
      for (let k = 0; k < n; k++) {
        if (dir === 'L') out.push([i, k]); else if (dir === 'R') out.push([i, n - 1 - k]);
        else if (dir === 'U') out.push([k, i]); else out.push([n - 1 - k, i]);
      }
      return out;
    }
    function move(dir) {
      const before = snapshot();
      let moved = false, gained = 0, mergedVals = [];
      const ng = []; for (let r = 0; r < n; r++) ng.push(new Array(n).fill(null));
      for (const t of tiles) { t.fr = t.r; t.fc = t.c; t.merged = false; }
      const dead = [];
      for (let i = 0; i < n; i++) {
        const cells = line(dir, i);
        let target = 0, last = null;
        for (let k = 0; k < n; k++) {
          const [r, c] = cells[k], t = grid[r][c];
          if (!t) continue;
          if (t.v < 0) { ng[r][c] = t; target = k + 1; last = null; continue; }
          if (last && last.v === t.v && !last.merged) {
            t.r = last.r; t.c = last.c; t.dead = true; dead.push(t);
            last.v *= 2; last.merged = true; last.pop = 1;
            gained += last.v; mergedVals.push(last);
            moved = true;
          } else {
            const [tr, tc] = cells[target];
            if (tr !== r || tc !== c) moved = true;
            t.r = tr; t.c = tc; ng[tr][tc] = t; last = t; target++;
          }
        }
      }
      if (!moved) { for (const t of tiles) { t.r = t.fr; t.c = t.fc; } return false; }
      grid = ng; snap = before; moves++;
      score += gained; anim = 0;
      deadTiles = dead;
      tiles = tiles.filter((t) => !t.dead);
      host.sfx(mergedVals.length ? (mergedVals.some((t) => t.v >= 128) ? 'coin' : 'bounce') : 'click');
      for (const t of mergedVals) {
        const [x, y] = cellXY(t.r, t.c), s = cellSize();
        parts.burst(x + s / 2, y + s / 2, { n: 6 + log2(t.v), color: [tileCol(theme, t.v), '#fff'], speed: 120 + log2(t.v) * 15, life: 0.5 });
        if (t.v > maxTile) { maxTile = t.v; onNewMax(t.v, x + s / 2, y + s / 2); }
      }
      if (mergedVals.length >= 3) { pop('KOMBO x' + mergedVals.length + '!', '#ff2bd6'); score += mergedVals.length * 10; }
      spawn();
      afterMove();
      return true;
    }
    let deadTiles = [];
    function onNewMax(v, x, y) {
      if (v >= 64) { pop(String(v) + '!', tileCol(theme, v)); shake = Math.min(12, log2(v)); }
      if (v >= 256 && !milestones[v]) {
        milestones[v] = true;
        if (v === 256 || v >= 1024) { bombs++; pop('+1 BOMBA (B)', '#ff3b3b', 40); }
        if (v === 512 || v >= 2048) { shuffles++; pop('+1 KARIŞTIR (K)', '#00f0ff', 70); }
        if (v === 1024) { undo++; pop('+1 GERİ AL (U)', '#39ff88', 100); }
        host.sfx('powerup');
        parts.burst(x, y, { n: 40, color: ['#fff', tileCol(theme, v)], speed: 320, life: 1 });
      }
      if (v === 2048 && !won && !mission) { won = true; state = 'won'; stateT = 0; host.sfx('win'); saveBest(); }
    }
    function pop(txt, col, dy) { pops.push({ txt, col, t: 0, y: 70 + (dy || 0) }); }
    function canMove() {
      if (emptyCells().length) return true;
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
        const v = grid[r][c].v;
        if (v < 0) continue;
        if (c + 1 < n && grid[r][c + 1].v === v) return true;
        if (r + 1 < n && grid[r + 1][c].v === v) return true;
      }
      return false;
    }
    function afterMove() {
      if (mission && maxTile >= mission.target) return finishMission(true);
      if (mission && moves >= mission.moves) return finishMission(false);
      if (!canMove()) {
        if (bombs > 0 || shuffles > 0 || (undo > 0 && snap)) { pop('SIKIŞTIN! U / B / K kullan', '#ffe94a'); return; }
        endGame();
      }
    }
    function useUndo() {
      if (undo <= 0 || !snap || state !== 'play') { host.sfx('hit'); return; }
      undo--; restore(snap); snap = null; anim = 1; host.sfx('whoosh'); pop('GERİ ALINDI', '#39ff88');
    }
    function useBomb() {
      if (bombs <= 0 || state !== 'play') { host.sfx('hit'); return; }
      const vals = tiles.filter((t) => t.v > 0).map((t) => t.v);
      if (vals.length < 2) return;
      const min = Math.min(...vals);
      bombs--; host.sfx('explosion'); shake = 12;
      for (const t of tiles.slice()) if (t.v === min) {
        const [x, y] = cellXY(t.r, t.c), s = cellSize();
        parts.burst(x + s / 2, y + s / 2, { n: 20, color: ['#ff3b3b', '#ffcf3a', '#fff'], speed: 260 });
        grid[t.r][t.c] = null; tiles.splice(tiles.indexOf(t), 1);
      }
      snap = null;
    }
    function useShuffle() {
      if (shuffles <= 0 || state !== 'play') { host.sfx('hit'); return; }
      shuffles--; host.sfx('powerup');
      const mv = tiles.filter((t) => t.v > 0), spots = [];
      for (const t of mv) { spots.push([t.r, t.c]); grid[t.r][t.c] = null; }
      // büyükten küçüğe, köşeden yılan düzeni
      mv.sort((a, b) => b.v - a.v);
      const order = [];
      for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) order.push([r, r % 2 ? n - 1 - k : k]);
      let oi = 0;
      for (const t of mv) {
        while (oi < order.length && grid[order[oi][0]][order[oi][1]]) oi++;
        const [r, c] = order[oi++];
        t.fr = t.r; t.fc = t.c; t.r = r; t.c = c; grid[r][c] = t;
      }
      anim = 0; deadTiles = []; snap = null;
      pop('DÜZENLENDİ!', '#00f0ff');
    }
    function saveBest() {
      const s = S(), k = 'best_' + mode, kt = 'tile_' + mode;
      const rec = score > (s[k] || 0);
      host.save({ [k]: Math.max(s[k] || 0, score), [kt]: Math.max(s[kt] || 0, maxTile), maxTile: Math.max(s.maxTile || 0, maxTile), games: (s.games || 0) + (state === 'over' ? 1 : 0) });
      return rec;
    }
    let rec = false;
    function endGame() { state = 'over'; stateT = 0; host.sfx('lose'); rec = saveBest(); }
    function finishMission(win) {
      state = win ? 'mwin' : 'mlose'; stateT = 0;
      if (!win) { host.sfx('lose'); return; }
      host.sfx('win');
      const ratio = moves / mission.moves;
      const st = 1 + (ratio <= 0.75 ? 1 : 0) + (ratio <= 0.55 ? 1 : 0);
      const s = S(), stars = Object.assign({}, s.mStars || {});
      stars[mIdx] = Math.max(stars[mIdx] || 0, st);
      host.save({ mStars: stars, mUnlocked: Math.max(s.mUnlocked || 1, mIdx + 2), maxTile: Math.max(s.maxTile || 0, maxTile) });
      lastStars = st;
      parts.burst(480, 270, { n: 80, color: ['#ffe94a', '#ff2bd6', '#00f0ff', '#39ff88'], speed: 420, life: 1.3 });
    }
    let lastStars = 0;

    function startMission(i) { mIdx = i; scene = 'play'; newGame(MISSIONS[i].n, MISSIONS[i]); }
    if (scene === 'play') newGame(mode === 'buyuk' ? 5 : mode === 'mini' ? 3 : 4, null);

    function update(dt) {
      time += dt;
      parts.update(dt);
      if (shake > 0) shake = Math.max(0, shake - 40 * dt);
      for (let i = pops.length - 1; i >= 0; i--) { pops[i].t += dt; pops[i].y -= 20 * dt; if (pops[i].t > 1.5) pops.splice(i, 1); }
      const sq = swipeQ; swipeQ = null;
      const cp = clickPt; clickPt = null;
      if (scene === 'list') return updateList(cp);
      if (scene === 'themes') return updateThemes();
      stateT += dt;
      anim = Math.min(1, anim + dt / 0.11);
      for (const t of tiles) { if (t.born > 0 && anim >= 1) t.born = Math.max(0, t.born - dt * 7); if (t.pop > 0 && anim >= 1) t.pop = Math.max(0, t.pop - dt * 6); }
      if (state === 'won') { if (stateT > 0.8 && (host.hit('Space') || host.hit('Enter') || cp)) { state = 'play'; } return; }
      if (state !== 'play') {
        if (stateT > 0.8 && (host.hit('Space') || host.hit('Enter') || cp)) {
          if (state === 'mwin') { if (mIdx + 1 < MISSIONS.length) startMission(mIdx + 1); else scene = 'list'; }
          else if (state === 'mlose') startMission(mIdx);
          else newGame(n, null);
        }
        if (mission && stateT > 0.8 && host.hit('KeyM')) scene = 'list';
        return;
      }
      if (mode === 'zaman') { timeLeft -= dt; if (timeLeft <= 0) { timeLeft = 0; endGame(); return; } }
      if (anim < 0.6) return;
      let d = sq;
      if (host.hit('ArrowLeft') || host.hit('KeyA')) d = 'L';
      if (host.hit('ArrowRight') || host.hit('KeyD')) d = 'R';
      if (host.hit('ArrowUp') || host.hit('KeyW')) d = 'U';
      if (host.hit('ArrowDown') || host.hit('KeyS')) d = 'D';
      if (d) { anim = 1; move(d); }
      if (host.hit('KeyU')) useUndo();
      if (host.hit('KeyB')) useBomb();
      if (host.hit('KeyK')) useShuffle();
      if (cp) {
        // yan panel düğmeleri
        if (cp[0] > 740 && cp[0] < 920) {
          if (cp[1] > 300 && cp[1] < 344) useUndo();
          else if (cp[1] > 352 && cp[1] < 396) useBomb();
          else if (cp[1] > 404 && cp[1] < 448) useShuffle();
        }
      }
    }
    function updateList(cp) {
      const s = S(), un = s.mUnlocked || 1;
      const mv = (d) => { listSel = RG.clamp(listSel + d, 0, MISSIONS.length - 1); host.sfx('tick'); };
      if (host.hit('ArrowRight') || host.hit('KeyD')) mv(1);
      if (host.hit('ArrowLeft') || host.hit('KeyA')) mv(-1);
      if (host.hit('ArrowDown') || host.hit('KeyS')) mv(5);
      if (host.hit('ArrowUp') || host.hit('KeyW')) mv(-5);
      let go = host.hit('Space') || host.hit('Enter');
      if (cp) {
        const c = Math.floor((cp[0] - 60) / 170), r = Math.floor((cp[1] - 100) / 92);
        if (c >= 0 && c < 5 && r >= 0 && r < 4) { const i = r * 5 + c; if (i === listSel) go = true; else { listSel = i; host.sfx('tick'); } }
      }
      if (go) { if (listSel < un) { host.sfx('click'); startMission(listSel); } else { host.sfx('hit'); shake = 5; } }
    }
    function updateThemes() {
      const s = S();
      if (host.hit('ArrowRight') || host.hit('KeyD') || host.hit('ArrowDown')) { themeSel = (themeSel + 1) % THEMES.length; host.sfx('tick'); }
      if (host.hit('ArrowLeft') || host.hit('KeyA') || host.hit('ArrowUp')) { themeSel = (themeSel + THEMES.length - 1) % THEMES.length; host.sfx('tick'); }
      if (host.hit('Space') || host.hit('Enter')) {
        const T = THEMES[themeSel];
        if ((s.maxTile || 0) >= T.req) { theme = T; host.save({ theme: T.id }); host.sfx('powerup'); } else { host.sfx('hit'); shake = 5; }
      }
    }

    function draw(ctx) {
      ctx.save();
      if (shake > 0) ctx.translate(RG.rand(-shake, shake) * 0.5, RG.rand(-shake, shake) * 0.5);
      ctx.fillStyle = theme.bg; ctx.fillRect(-10, -10, W + 20, H + 20);
      ctx.strokeStyle = 'rgba(255,255,255,.03)';
      for (let i = 0; i < 24; i++) { ctx.beginPath(); ctx.moveTo(i * 44 - (time * 10) % 44, 0); ctx.lineTo(i * 44 - 200 - (time * 10) % 44, H); ctx.stroke(); }
      if (scene === 'list') drawList(ctx);
      else if (scene === 'themes') drawThemes(ctx);
      else drawPlay(ctx);
      parts.draw(ctx);
      ctx.restore();
    }
    function drawPlay(ctx) {
      const s = cellSize();
      ctx.save(); ctx.shadowColor = tileCol(theme, Math.max(4, maxTile)); ctx.shadowBlur = 20;
      ctx.fillStyle = theme.cell; rr(ctx, BXC - BOARD / 2, BYC - BOARD / 2, BOARD, BOARD, 16); ctx.fill(); ctx.restore();
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { const [x, y] = cellXY(r, c); ctx.fillStyle = 'rgba(0,0,0,.3)'; rr(ctx, x, y, s, s, s * 0.12); ctx.fill(); }
      const e = 1 - Math.pow(1 - anim, 3);
      const drawT = (t, dead) => {
        const [x0, y0] = cellXY(t.fr, t.fc), [x1, y1] = cellXY(t.r, t.c);
        const x = RG.lerp(x0, x1, e), y = RG.lerp(y0, y1, e);
        let sc = 1;
        if (t.born > 0) sc = anim < 1 ? 0 : 1 - t.born;
        if (t.pop > 0 && anim >= 1) sc = 1 + Math.sin((1 - t.pop) * Math.PI) * 0.15;
        if (dead) sc = 1;
        drawTile(ctx, x, y, s, dead ? t.v : t.merged && anim < 1 ? t.v / 2 : t.v, theme, sc, time);
      };
      if (anim < 1) for (const t of deadTiles) drawT(t, true);
      for (const t of tiles) drawT(t, false);
      // sol panel
      const panel = (x, y, w, h) => { ctx.fillStyle = 'rgba(255,255,255,.05)'; rr(ctx, x, y, w, h, 10); ctx.fill(); };
      panel(40, 70, 180, 64); RG.text(ctx, 'PUAN', 130, 88, { size: 12, color: '#8f87bd', shadow: false }); RG.text(ctx, String(score), 130, 114, { size: 24, color: '#fff' });
      const best = S()['best_' + mode] || 0;
      panel(40, 146, 180, 64); RG.text(ctx, 'REKOR', 130, 164, { size: 12, color: '#8f87bd', shadow: false }); RG.text(ctx, String(Math.max(best, score)), 130, 190, { size: 22, color: '#ffe94a' });
      panel(40, 222, 180, 64); RG.text(ctx, 'EN BÜYÜK TAŞ', 130, 240, { size: 12, color: '#8f87bd', shadow: false }); RG.text(ctx, String(maxTile), 130, 266, { size: 22, color: tileCol(theme, maxTile) });
      panel(40, 298, 180, 64); RG.text(ctx, 'HAMLE', 130, 316, { size: 12, color: '#8f87bd', shadow: false }); RG.text(ctx, mission ? moves + ' / ' + mission.moves : String(moves), 130, 342, { size: 20, color: mission && moves > mission.moves * 0.85 ? '#ff3b3b' : '#fff' });
      if (mode === 'zaman') { panel(40, 374, 180, 64); RG.text(ctx, 'SÜRE', 130, 392, { size: 12, color: '#8f87bd', shadow: false }); RG.text(ctx, Math.floor(timeLeft / 60) + ':' + String(Math.floor(timeLeft % 60)).padStart(2, '0'), 130, 418, { size: 22, color: timeLeft < 20 ? '#ff3b3b' : '#00f0ff' }); }
      if (mission) {
        panel(740, 70, 180, 140);
        RG.text(ctx, 'GÖREV ' + (mIdx + 1), 830, 92, { size: 14, color: '#00f0ff' });
        RG.text(ctx, 'Hedef taş', 830, 118, { size: 11, color: '#8f87bd', shadow: false });
        drawTile(ctx, 800, 128, 60, mission.target, theme, 1, time);
        RG.text(ctx, n + 'x' + n + (mission.stones ? ' • ' + mission.stones + ' taş' : ''), 830, 200, { size: 11, color: '#cfc8ff', shadow: false });
      } else {
        panel(740, 70, 180, 140);
        RG.text(ctx, ({ klasik: 'KLASİK 4x4', buyuk: 'BÜYÜK 5x5', mini: 'MİNİ 3x3', zaman: '3 DAKİKA' })[mode] || '', 830, 92, { size: 14, color: '#00f0ff' });
        RG.text(ctx, 'Bu modda en büyük', 830, 122, { size: 11, color: '#8f87bd', shadow: false });
        RG.text(ctx, String(Math.max(S()['tile_' + mode] || 0, maxTile)), 830, 150, { size: 26, color: '#ffe94a' });
        RG.text(ctx, '256: bomba • 512: karıştır', 830, 186, { size: 10, color: '#8f87bd', shadow: false });
      }
      const btn = (y, label, cnt, col, key) => {
        ctx.fillStyle = cnt > 0 ? 'rgba(255,255,255,.08)' : 'rgba(255,255,255,.02)'; rr(ctx, 740, y, 180, 44, 10); ctx.fill();
        ctx.strokeStyle = cnt > 0 ? col : '#2a2550'; ctx.lineWidth = 2; rr(ctx, 740, y, 180, 44, 10); ctx.stroke();
        RG.text(ctx, label + ' (' + key + ')', 756, y + 22, { size: 13, color: cnt > 0 ? '#fff' : '#5a5580', align: 'left' });
        RG.text(ctx, '×' + cnt, 906, y + 22, { size: 15, color: cnt > 0 ? col : '#5a5580', align: 'right' });
      };
      btn(300, '↶ GERİ AL', undo, '#39ff88', 'U');
      btn(352, '✸ BOMBA', bombs, '#ff3b3b', 'B');
      btn(404, '⇄ KARIŞTIR', shuffles, '#00f0ff', 'K');
      RG.text(ctx, 'NEON 2048', 480, 34, { size: 26, color: tileCol(theme, Math.max(8, maxTile)), glow: tileCol(theme, Math.max(8, maxTile)) });
      for (const p of pops) { ctx.globalAlpha = RG.clamp(1.5 - p.t, 0, 1); RG.text(ctx, p.txt, 480, p.y + 440, { size: 18, color: p.col, glow: p.col }); ctx.globalAlpha = 1; }
      const banner = (a, lines, col) => {
        ctx.fillStyle = 'rgba(0,0,0,' + Math.min(0.72, stateT * 2) + ')'; ctx.fillRect(0, 0, W, H);
        RG.text(ctx, a, 480, 200, { size: 44, color: col, glow: col });
        lines.forEach((l, i) => RG.text(ctx, l, 480, 260 + i * 28, { size: 16, color: '#fff' }));
      };
      if (state === 'won') banner('2048!', ['Muhteşem! Puan ' + score, stateT > 0.8 ? 'Space / dokun: devam et (4096 seni bekliyor)' : ''], '#ffe94a');
      if (state === 'over') banner(mode === 'zaman' ? 'SÜRE DOLDU' : 'HAMLE KALMADI', ['Puan ' + score + '   •   En büyük taş ' + maxTile + (rec ? '   •   YENİ REKOR!' : ''), stateT > 0.8 ? 'Space / dokun: yeni oyun' : ''], rec ? '#ffe94a' : '#ff3b3b');
      if (state === 'mlose') banner('HAMLE BİTTİ', ['Hedef: ' + mission.target + '   •   Ulaştığın: ' + maxTile, stateT > 0.8 ? 'Space: tekrar dene   •   M: görevler' : ''], '#ff3b3b');
      if (state === 'mwin') {
        banner('GÖREV TAMAM!', ['', '', stateT > 0.8 ? 'Space: sonraki görev   •   M: görevler' : ''], '#39ff88');
        for (let i = 0; i < 3; i++) { const on = i < lastStars && stateT > 0.3 + i * 0.25; RG.text(ctx, '★', 400 + i * 80, 268, { size: 50, color: on ? '#ffe94a' : '#3a3560', glow: on ? '#ffe94a' : null }); }
        RG.text(ctx, moves + ' hamle  (★★ ≤ ' + Math.floor(mission.moves * 0.75) + ',  ★★★ ≤ ' + Math.floor(mission.moves * 0.55) + ')', 480, 316, { size: 13, color: '#cfc8ff' });
      }
    }
    function drawList(ctx) {
      const s = S(), un = s.mUnlocked || 1, st = s.mStars || {};
      let total = 0; for (const k in st) total += st[k];
      RG.text(ctx, '2048 GÖREVLERİ', 480, 40, { size: 28, color: '#ffe94a', glow: '#ffe94a' });
      RG.text(ctx, '★ ' + total + ' / ' + MISSIONS.length * 3, 480, 72, { size: 14, color: '#ffe94a' });
      MISSIONS.forEach((m, i) => {
        const x = 60 + (i % 5) * 170, y = 100 + Math.floor(i / 5) * 92, open = i < un, sel = i === listSel;
        ctx.fillStyle = open ? 'rgba(255,255,255,.06)' : 'rgba(255,255,255,.02)'; rr(ctx, x, y, 156, 80, 10); ctx.fill();
        ctx.strokeStyle = sel ? '#fff' : open ? '#ffe94a' : '#2a2550'; ctx.lineWidth = sel ? 3 : 1.5; rr(ctx, x, y, 156, 80, 10); ctx.stroke();
        if (open) {
          drawTile(ctx, x + 10, y + 14, 50, m.target, theme, 1, time);
          RG.text(ctx, (i + 1) + '. ' + m.n + 'x' + m.n, x + 110, y + 24, { size: 13, color: '#fff' });
          RG.text(ctx, m.moves + ' hamle' + (m.stones ? ' • ' + m.stones + '🪨' : ''), x + 110, y + 44, { size: 10, color: '#8f87bd', shadow: false });
          const n2 = st[i] || 0;
          RG.text(ctx, '★'.repeat(n2) + '☆'.repeat(3 - n2), x + 110, y + 64, { size: 13, color: n2 ? '#ffe94a' : '#3a3560', shadow: false });
        } else RG.text(ctx, '🔒 ' + (i + 1), x + 78, y + 40, { size: 18, color: '#4a4570' });
      });
      RG.text(ctx, 'Oklar / dokun: seç   •   Space / tekrar dokun: başla', 480, H - 20, { size: 12, color: '#8f87bd' });
    }
    function drawThemes(ctx) {
      const s = S();
      RG.text(ctx, 'TEMALAR', 480, 40, { size: 28, color: '#ffe94a', glow: '#ffe94a' });
      RG.text(ctx, 'Rekor taşın: ' + (s.maxTile || 0) + '  (temalar en büyük taşınla açılır)', 480, 72, { size: 13, color: '#cfc8ff' });
      THEMES.forEach((T, i) => {
        const x = 60 + i * 172, y = 110, open = (s.maxTile || 0) >= T.req, sel = i === themeSel, on = T.id === theme.id;
        ctx.fillStyle = T.bg; rr(ctx, x, y, 156, 320, 12); ctx.fill();
        ctx.strokeStyle = sel ? '#fff' : on ? '#39ff88' : '#2a2550'; ctx.lineWidth = sel ? 3 : 2; rr(ctx, x, y, 156, 320, 12); ctx.stroke();
        [2, 8, 32, 128, 512, 2048].forEach((v, k) => drawTile(ctx, x + 14 + (k % 2) * 66, y + 20 + Math.floor(k / 2) * 66, 60, v, T, 1, time));
        if (!open) { ctx.fillStyle = 'rgba(0,0,0,.6)'; rr(ctx, x, y, 156, 320, 12); ctx.fill(); }
        RG.text(ctx, T.name, x + 78, y + 236, { size: 17, color: '#fff' });
        RG.text(ctx, on ? '✔ SEÇİLİ' : open ? 'Space: kullan' : '🔒 ' + T.req + ' taşı yap', x + 78, y + 266, { size: 12, color: on ? '#39ff88' : open ? '#cfc8ff' : '#ff8a1f' });
      });
      RG.text(ctx, '← →: seç   •   Space: kullan', 480, H - 20, { size: 12, color: '#8f87bd' });
    }

    return { update, draw, destroy() { cv.removeEventListener('pointerdown', pd); window.removeEventListener('pointerup', pu); } };
  }

  Portal.register('sayi-2048', {
    controls: [['Oklar / WASD / kaydır', 'Kaydır'], ['U', 'Geri al'], ['B', 'Bomba'], ['K', 'Karıştır']],
    touch: () => ({
      tap: false,
      // taşlar parmakla kaydırılır (yön pedi gerekmez); güçler solda dar bir sütunda
      left: [[{ col: [{ k: 'KeyU', l: '↶', c: '#39ff88' }, { k: 'KeyB', l: '✸', c: '#ff3b3b' }, { k: 'KeyK', l: '⇄', c: '#00f0ff' }] }]],
      right: [[{ k: 'Space', l: 'TAMAM', c: '#ffe94a' }]],
    }),
    modes(save) {
      let st = 0; for (const k in save.mStars || {}) st += save.mStars[k];
      return [
        { id: 'klasik', label: 'Klasik 4x4', sub: 'Rekor ' + (save.best_klasik || 0) + ' • Taş ' + (save.tile_klasik || 0) },
        { id: 'buyuk', label: 'Büyük 5x5', sub: 'Rekor ' + (save.best_buyuk || 0) },
        { id: 'mini', label: 'Mini 3x3', sub: 'Zor! Rekor ' + (save.best_mini || 0) },
        { id: 'zaman', label: '3 Dakika', sub: 'Zamana karşı • Rekor ' + (save.best_zaman || 0) },
        { id: 'gorev', label: 'Görevler', sub: '20 görev • ★ ' + st + '/60' },
        { id: 'tema', label: 'Temalar', sub: 'En büyük taş ' + (save.maxTile || 0) },
      ];
    },
    stat(save) { return save.maxTile ? 'En büyük taş ' + save.maxTile + ' • Rekor ' + (save.best_klasik || 0) : ''; },
    cover, create,
  });
})();
