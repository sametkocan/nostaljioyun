/* ==========================================================
   RENKLİ BALONCUK  (1P balon atma bulmacası)
   - Fare ile nişan al, tıkla: at  •  ← →: nişan, Space: at
   - Dokunmatik: parmağınla nişan al, bırakınca atılır
   - C / sağ tık / sıradaki balona dokun: balonları değiştir
   - Aynı renkten 3+ balon patlar; bağlantısı kesilenler düşer.
   - Iska atışlarda tavan aşağı iner. Alt çizgiye değerse biter.
   - Özel balonlar: Bomba (çevresini patlatır), Gökkuşağı
     (değdiği renk olur), Yıldız (o renkteki tüm balonları siler),
     Taş (patlamaz, sadece düşürülebilir).
   - Macera: 30 bölüm, yıldızlar • Sonsuz mod: satırlar iner.
   ========================================================== */
(function () {
  'use strict';
  const W = 960, H = 540, R = 18, D = R * 2, RH = R * Math.sqrt(3), COLS = 13;
  const FX = 480 - (COLS * D + R) / 2, FW = COLS * D + R, FY = 46, SX = 480, SY = 488, DANGER = 452;
  const COL = ['#ff3b5a', '#ffe94a', '#39ff88', '#00c8ff', '#b26bff', '#ff8a1f'];
  const NAMES = ['Kırmızı', 'Sarı', 'Yeşil', 'Mavi', 'Mor', 'Turuncu'];

  function seeded(seed) { let s = seed % 2147483647 || 1; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }
  function levelSpec(lv) {
    const rnd = seeded(lv * 4241 + 11);
    const colors = Math.min(6, 3 + Math.floor(lv / 6));
    const rows = Math.min(10, 5 + Math.floor(lv / 4));
    const pat = lv % 6;
    const g = [];
    for (let r = 0; r < rows; r++) {
      const row = [];
      const n = r % 2 ? COLS - 1 : COLS;
      for (let c = 0; c < n; c++) {
        let on = true;
        if (pat === 1) on = Math.abs(c - n / 2) < 2 + r * 0.8;
        if (pat === 2) on = (c + r) % 4 !== 0;
        if (pat === 3) on = r < 2 || c < 3 || c > n - 4 || r === rows - 1;
        if (pat === 4) on = Math.abs(c - n / 2) > r * 0.7 - 1;
        if (pat === 5) on = rnd() < 0.85;
        if (r < 2) on = true;
        if (!on) { row.push(null); continue; }
        // renk kümeleri (aynı renk komşuları ihtimali)
        let k;
        if (c > 0 && row[c - 1] && rnd() < 0.45) k = row[c - 1].k;
        else if (r > 0 && g[r - 1][c] && rnd() < 0.35) k = g[r - 1][c].k;
        else k = Math.floor(rnd() * colors);
        let t = 'n';
        if (lv >= 8 && rnd() < Math.min(0.1, (lv - 6) * 0.008)) t = 's';
        row.push({ k, t });
      }
      g.push(row);
    }
    const par = Math.round(rows * COLS / 3.2);
    return { g, colors, par, drop: Math.max(4, 8 - Math.floor(lv / 6)) };
  }

  function drawBubble(ctx, x, y, b, t, r) {
    r = r || R;
    ctx.save();
    if (b.t === 's') {
      ctx.fillStyle = '#5a5670'; ctx.beginPath(); ctx.arc(x, y, r - 1, 0, 7); ctx.fill();
      ctx.strokeStyle = '#3a3650'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x - r * 0.5, y - r * 0.2); ctx.lineTo(x, y + r * 0.1); ctx.lineTo(x + r * 0.4, y - r * 0.4); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.beginPath(); ctx.arc(x - r * 0.35, y - r * 0.35, r * 0.25, 0, 7); ctx.fill();
      ctx.restore(); return;
    }
    let col = b.t === 'rb' ? 'hsl(' + ((t * 200) % 360) + ',100%,60%)' : b.t === 'bomb' ? '#2a2a3a' : b.t === 'star' ? '#ffffff' : COL[b.k];
    ctx.shadowColor = col; ctx.shadowBlur = 10;
    const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
    g.addColorStop(0, '#fff'); g.addColorStop(0.25, col); g.addColorStop(1, b.t === 'bomb' ? '#000' : shade(col));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r - 1, 0, 7); ctx.fill();
    ctx.shadowBlur = 0;
    if (b.t === 'bomb') {
      ctx.strokeStyle = '#ffcf3a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + r * 0.3, y - r * 0.6); ctx.quadraticCurveTo(x + r * 0.7, y - r * 1.1, x + r * 0.9, y - r * 0.8); ctx.stroke();
      if (Math.floor(t * 8) % 2) { ctx.fillStyle = '#ff3b3b'; ctx.beginPath(); ctx.arc(x + r * 0.9, y - r * 0.8, 3, 0, 7); ctx.fill(); }
      RG.text(ctx, '✸', x, y + 1, { size: r * 0.9, color: '#ff3b3b', shadow: false });
    }
    if (b.t === 'star') RG.text(ctx, '★', x, y + 1, { size: r * 1.1, color: '#ffcf3a', shadow: false });
    // renk körü modu: her renkte farklı şekil
    if (RG.cbMode && RG.cbMark && b.t !== 'rb' && b.t !== 'bomb' && b.t !== 'star' && b.k != null) RG.cbMark(ctx, b.k, x, y, r * 0.8, 'rgba(0,0,0,.6)');
    ctx.restore();
  }
  function shade(c) {
    if (c.charAt(0) !== '#') return '#222';
    const n = parseInt(c.slice(1), 16);
    return 'rgb(' + ((n >> 16) * 0.45 | 0) + ',' + (((n >> 8) & 255) * 0.45 | 0) + ',' + ((n & 255) * 0.45 | 0) + ')';
  }

  function cover(ctx, w, h, t) {
    ctx.save(); ctx.scale(w / 320, h / 200);
    const g = ctx.createLinearGradient(0, 0, 0, 200); g.addColorStop(0, '#120a2a'); g.addColorStop(1, '#2a0f3a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 320, 200);
    for (let r = 0; r < 4; r++) for (let c = 0; c < (r % 2 ? 11 : 12); c++) drawBubble(ctx, 28 + c * 24 + (r % 2 ? 12 : 0), 46 + r * 21, { k: (c * 7 + r * 3) % 6, t: 'n' }, t, 12);
    const a = -Math.PI / 2 + Math.sin(t * 1.5) * 0.6;
    ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.setLineDash([4, 6]); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(160, 180); ctx.lineTo(160 + Math.cos(a) * 80, 180 + Math.sin(a) * 80); ctx.stroke(); ctx.setLineDash([]);
    drawBubble(ctx, 160, 180, { k: 3, t: 'n' }, t, 12);
    RG.text(ctx, 'RENKLİ BALONCUK', 160, 20, { size: 22, color: '#ff5ae0', glow: '#ff5ae0' });
    ctx.restore();
  }

  function create(host) {
    const mode = String(host.mode || 'macera');
    const S = () => host.load();
    const endless = mode === 'sonsuz';
    let lv = mode.indexOf('lv') === 0 ? parseInt(mode.slice(2), 10) : Math.min(30, S().unlocked || 1);
    if (mode === 'macera') lv = 1;
    const parts = new RG.Particles();
    const floats = [];
    let time = 0, shake = 0;

    // nişan (fare / dokunmatik)
    const cv = host.canvas;
    const toXY = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
    let aimPt = null, shootQ = false, swapQ = false, touching = false, tapQ = false;
    const pm = (e) => { if (e.pointerType === 'mouse' || touching) aimPt = toXY(e); };
    const pd = (e) => {
      const p = toXY(e); tapQ = true;
      if (Math.hypot(p[0] - (SX + 90), p[1] - SY) < 30) { swapQ = true; return; }
      if (e.pointerType === 'mouse') { if (e.button === 2) swapQ = true; else { aimPt = p; shootQ = true; } return; }
      touching = true; aimPt = p;
    };
    const pu = (e) => { if (touching && e.pointerType !== 'mouse') { touching = false; aimPt = toXY(e); shootQ = true; } };
    const ctxm = (e) => e.preventDefault();
    cv.addEventListener('pointermove', pm); cv.addEventListener('pointerdown', pd); window.addEventListener('pointerup', pu); cv.addEventListener('contextmenu', ctxm);

    let grid, rowsOff, colors, cur, next, shot, angle, shots, misses, dropEvery, ceil, score, state, stateT, falling, popping, combo, par, spawnRowT, endlessRows;
    const rowLen = (r) => ((r + rowsOff) % 2 ? COLS - 1 : COLS);
    const pos = (r, c) => [FX + R + c * D + ((r + rowsOff) % 2 ? R : 0), FY + ceil + R + r * RH];

    function setup() {
      let spec;
      if (endless) {
        const g = [];
        for (let r = 0; r < 6; r++) { const row = []; for (let c = 0; c < (r % 2 ? COLS - 1 : COLS); c++) row.push({ k: Math.floor(Math.random() * 4), t: 'n' }); g.push(row); }
        spec = { g, colors: 4, par: 0, drop: 0 };
      } else spec = levelSpec(lv);
      grid = spec.g.map((row) => row.map((b) => (b ? Object.assign({}, b) : null)));
      rowsOff = 0; colors = spec.colors; par = spec.par; dropEvery = spec.drop; ceil = 0;
      shots = 0; misses = 0; score = 0; combo = 0; falling = []; popping = []; shot = null; angle = -Math.PI / 2;
      spawnRowT = 0; endlessRows = 0;
      cur = makeBall(); next = makeBall();
      state = 'play'; stateT = 0;
    }
    function present() { const s = new Set(); for (const row of grid) for (const b of row) if (b && b.t === 'n') s.add(b.k); return [...s]; }
    function makeBall() {
      const pr = present();
      const pool = pr.length ? pr : [0];
      const r = Math.random();
      let t = 'n';
      if (r < 0.04) t = 'bomb'; else if (r < 0.08) t = 'rb'; else if (r < 0.1 && (endless || lv >= 5)) t = 'star';
      return { k: RG.pick(pool), t };
    }
    function get(r, c) { return grid[r] && c >= 0 && c < rowLen(r) ? grid[r][c] : null; }
    function neigh(r, c) {
      const odd = (r + rowsOff) % 2;
      const d = odd ? [[0, -1], [0, 1], [-1, 0], [-1, 1], [1, 0], [1, 1]] : [[0, -1], [0, 1], [-1, -1], [-1, 0], [1, -1], [1, 0]];
      return d.map(([a, b]) => [r + a, c + b]).filter(([a, b]) => a >= 0 && b >= 0 && b < rowLen(a));
    }
    function ensureRow(r) { while (grid.length <= r) { const n = rowLen(grid.length); grid.push(new Array(n).fill(null)); } }

    function shoot() {
      if (shot || state !== 'play') return;
      shot = { x: SX, y: SY, vx: Math.cos(angle) * 960, vy: Math.sin(angle) * 960, b: cur };
      cur = next; next = makeBall();
      shots++;
      host.sfx('whoosh');
    }
    function swap() { if (shot) return; const t = cur; cur = next; next = t; host.sfx('click'); }

    function snap() {
      const s = shot;
      // en yakın boş hücre
      let best = null, bd = 1e9;
      const rEst = Math.max(0, Math.round((s.y - FY - ceil - R) / RH));
      for (let r = Math.max(0, rEst - 1); r <= rEst + 1; r++) {
        ensureRow(r);
        for (let c = 0; c < rowLen(r); c++) {
          if (get(r, c)) continue;
          const [x, y] = pos(r, c);
          const d = Math.hypot(x - s.x, y - s.y);
          // tavana bağlı ya da komşusu olan hücre
          if (r > 0 && !neigh(r, c).some(([a, b]) => get(a, b))) continue;
          if (d < bd) { bd = d; best = [r, c]; }
        }
      }
      if (!best) best = [0, RG.clamp(Math.round((s.x - FX - R) / D), 0, COLS - 1)];
      const [r, c] = best;
      ensureRow(r);
      grid[r][c] = s.b;
      shot = null;
      resolve(r, c);
    }
    function resolve(r, c) {
      const b = grid[r][c];
      let popped = 0;
      if (b.t === 'bomb') {
        host.sfx('explosion'); shake = 12;
        const [x, y] = pos(r, c);
        parts.burst(x, y, { n: 40, color: ['#ff3b3b', '#ffcf3a', '#fff'], speed: 320 });
        const area = [[r, c]].concat(neigh(r, c));
        for (const [a, bb] of neigh(r, c)) area.push(...neigh(a, bb));
        const seen = new Set();
        for (const [a, bb] of area) { const k = a + ',' + bb; if (seen.has(k)) continue; seen.add(k); if (get(a, bb)) { popCell(a, bb); popped++; } }
      } else if (b.t === 'star') {
        const nb = neigh(r, c).map(([a, bb]) => get(a, bb)).filter((x) => x && x.t === 'n');
        const k = nb.length ? nb[0].k : null;
        popCell(r, c); popped++;
        if (k != null) {
          host.sfx('powerup'); shake = 8;
          for (let a = 0; a < grid.length; a++) for (let bb = 0; bb < rowLen(a); bb++) { const o = get(a, bb); if (o && o.t === 'n' && o.k === k) { popCell(a, bb); popped++; } }
          floats.push({ x: 480, y: 300, txt: 'TÜM ' + NAMES[k].toLocaleUpperCase('tr') + 'LAR!', col: COL[k], t: 0 });
        }
      } else {
        if (b.t === 'rb') {
          const nb = neigh(r, c).map(([a, bb]) => get(a, bb)).filter((x) => x && x.t === 'n');
          b.k = nb.length ? nb[0].k : b.k; b.t = 'n';
        }
        // eşleşme
        const group = [], q = [[r, c]], seen = new Set([r + ',' + c]);
        while (q.length) {
          const [a, bb] = q.pop(); group.push([a, bb]);
          for (const [x, y] of neigh(a, bb)) {
            const k = x + ',' + y, o = get(x, y);
            if (seen.has(k) || !o || o.t !== 'n' || o.k !== b.k) continue;
            seen.add(k); q.push([x, y]);
          }
        }
        if (group.length >= 3) { for (const [a, bb] of group) popCell(a, bb); popped = group.length; host.sfx(group.length > 5 ? 'coin' : 'bounce'); }
        else host.sfx('tick');
      }
      const drop = dropFloating();
      if (popped) {
        combo++;
        const pts = popped * 10 * combo + drop * 30 * combo;
        score += pts;
        const [x, y] = pos(r, c);
        floats.push({ x, y, txt: '+' + pts + (combo > 1 ? ' x' + combo : ''), col: '#fff', t: 0 });
        if (drop >= 4) { floats.push({ x: 480, y: 260, txt: drop + ' BALON DÜŞTÜ!', col: '#00f0ff', t: 0 }); host.sfx('win'); }
        misses = 0;
      } else {
        combo = 0; misses++;
        if (!endless && misses >= dropEvery) { misses = 0; ceil += RH; host.sfx('heavy'); shake = 8; floats.push({ x: 480, y: 120, txt: 'TAVAN İNDİ!', col: '#ff3b3b', t: 0 }); }
      }
      checkEnd();
    }
    function popCell(r, c) {
      const b = grid[r][c];
      if (!b) return;
      const [x, y] = pos(r, c);
      grid[r][c] = null;
      popping.push({ x, y, b, t: 0 });
      parts.burst(x, y, { n: 8, color: [b.t === 'n' ? COL[b.k] : '#fff', '#fff'], speed: 160, life: 0.4 });
    }
    function dropFloating() {
      const seen = new Set(), q = [];
      for (let c = 0; c < rowLen(0); c++) if (get(0, c)) { q.push([0, c]); seen.add('0,' + c); }
      while (q.length) {
        const [r, c] = q.pop();
        for (const [a, b] of neigh(r, c)) { const k = a + ',' + b; if (seen.has(k) || !get(a, b)) continue; seen.add(k); q.push([a, b]); }
      }
      let n = 0;
      for (let r = 0; r < grid.length; r++) for (let c = 0; c < rowLen(r); c++) {
        const b = get(r, c);
        if (b && !seen.has(r + ',' + c)) {
          const [x, y] = pos(r, c);
          falling.push({ x, y, vx: RG.rand(-60, 60), vy: RG.rand(-120, 0), b });
          grid[r][c] = null; n++;
        }
      }
      return n;
    }
    function lowestY() { let m = 0; for (let r = 0; r < grid.length; r++) for (let c = 0; c < rowLen(r); c++) if (get(r, c)) m = Math.max(m, pos(r, c)[1]); return m; }
    function checkEnd() {
      let any = 0;
      for (const row of grid) for (const b of row) if (b && b.t !== 's') any++;
      if (!any && !endless) {
        state = 'win'; stateT = 0; host.sfx('win');
        for (const row of grid) for (let i = 0; i < row.length; i++) if (row[i]) { row[i] = null; }
        const st = 1 + (shots <= par * 1.25 ? 1 : 0) + (shots <= par ? 1 : 0);
        const bonus = Math.max(0, (par * 2 - shots) * 50);
        score += bonus;
        const s = S(), stars = Object.assign({}, s.stars || {});
        stars[lv] = Math.max(stars[lv] || 0, st);
        host.save({ stars, unlocked: Math.max(s.unlocked || 1, lv + 1), best: Math.max(s.best || 0, score) });
        res = { st, bonus };
        for (let k = 0; k < 5; k++) parts.burst(RG.rand(300, 660), RG.rand(100, 300), { n: 30, color: COL, speed: 300, life: 1.2, gravity: 250 });
        return;
      }
      if (lowestY() + R > DANGER) lose();
    }
    let res = null;
    function lose() {
      state = 'lose'; stateT = 0; host.sfx('lose'); shake = 14;
      const s = S();
      if (endless) { res = { rec: score > (s.bestEndless || 0) }; host.save({ bestEndless: Math.max(s.bestEndless || 0, score), bestRows: Math.max(s.bestRows || 0, endlessRows) }); }
      for (let r = 0; r < grid.length; r++) for (let c = 0; c < rowLen(r); c++) { const b = get(r, c); if (b) { const [x, y] = pos(r, c); falling.push({ x, y, vx: RG.rand(-80, 80), vy: RG.rand(-200, 0), b }); grid[r][c] = null; } }
    }
    function addTopRow() {
      rowsOff = (rowsOff + 1) % 2;
      const n = rowLen(0);
      const row = [];
      const cols = Math.min(6, 4 + Math.floor(endlessRows / 12));
      for (let c = 0; c < n; c++) row.push({ k: Math.random() < 0.4 && c > 0 && row[c - 1] ? row[c - 1].k : Math.floor(Math.random() * cols), t: endlessRows > 20 && Math.random() < 0.05 ? 's' : 'n' });
      grid.unshift(row);
      endlessRows++;
      host.sfx('heavy');
      checkEnd();
    }

    setup();

    function update(dt) {
      time += dt;
      parts.update(dt);
      if (shake > 0) shake = Math.max(0, shake - 40 * dt);
      for (let i = floats.length - 1; i >= 0; i--) { const f = floats[i]; f.t += dt; f.y -= 30 * dt; if (f.t > 1.3) floats.splice(i, 1); }
      for (let i = falling.length - 1; i >= 0; i--) { const f = falling[i]; f.vy += 1200 * dt; f.x += f.vx * dt; f.y += f.vy * dt; if (f.y > H + 30) falling.splice(i, 1); }
      for (let i = popping.length - 1; i >= 0; i--) { popping[i].t += dt; if (popping[i].t > 0.2) popping.splice(i, 1); }
      const sh = shootQ, sw = swapQ, tp = tapQ; shootQ = false; swapQ = false; tapQ = false;
      stateT += dt;
      if (state !== 'play') {
        if (stateT > 1 && (host.hit('Space') || host.hit('Enter') || sh || (tp && !touching))) {
          if (state === 'win') { if (lv < 30) { lv++; setup(); } else host.setMode('macera'); }
          else setup();
        }
        return;
      }
      // nişan
      if (host.down('ArrowLeft') || host.down('KeyA')) { angle -= 1.6 * dt; aimPt = null; }
      if (host.down('ArrowRight') || host.down('KeyD')) { angle += 1.6 * dt; aimPt = null; }
      if (aimPt) angle = Math.atan2(aimPt[1] - SY, aimPt[0] - SX);
      angle = RG.clamp(angle, -Math.PI + 0.12, -0.12);
      if (host.hit('Space') || host.hit('ArrowUp') || host.hit('KeyW') || sh) shoot();
      if (host.hit('KeyC') || sw) swap();
      if (endless) {
        spawnRowT += dt;
        const every = Math.max(5, 12 - endlessRows * 0.12);
        if (spawnRowT >= every) { spawnRowT = 0; addTopRow(); }
      }
      if (shot) {
        const steps = 4;
        for (let i = 0; i < steps && shot; i++) {
          shot.x += shot.vx * dt / steps; shot.y += shot.vy * dt / steps;
          if (shot.x < FX + R) { shot.x = FX + R; shot.vx = Math.abs(shot.vx); host.sfx('tick'); }
          if (shot.x > FX + FW - R) { shot.x = FX + FW - R; shot.vx = -Math.abs(shot.vx); host.sfx('tick'); }
          if (shot.y < FY + ceil + R) { snap(); break; }
          let hit = false;
          for (let r = 0; r < grid.length && !hit; r++) for (let c = 0; c < rowLen(r); c++) {
            if (!get(r, c)) continue;
            const [x, y] = pos(r, c);
            if (Math.hypot(x - shot.x, y - shot.y) < D * 0.86) { hit = true; break; }
          }
          if (hit) snap();
        }
      }
    }

    function guide(ctx) {
      let x = SX, y = SY, vx = Math.cos(angle), vy = Math.sin(angle), len = 0;
      ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2; ctx.setLineDash([6, 8]); ctx.lineDashOffset = -time * 40;
      ctx.beginPath(); ctx.moveTo(x, y);
      for (let i = 0; i < 300 && len < 900; i++) {
        x += vx * 6; y += vy * 6; len += 6;
        if (x < FX + R || x > FX + FW - R) { vx = -vx; ctx.lineTo(x, y); }
        if (y < FY + ceil + R) break;
        let hit = false;
        for (let r = 0; r < grid.length && !hit; r++) for (let c = 0; c < rowLen(r); c++) { if (!get(r, c)) continue; const [bx, by] = pos(r, c); if (Math.hypot(bx - x, by - y) < D * 0.86) { hit = true; break; } }
        if (hit) break;
      }
      ctx.lineTo(x, y); ctx.stroke(); ctx.setLineDash([]);
      ctx.restore();
    }
    function draw(ctx) {
      ctx.save();
      if (shake > 0) ctx.translate(RG.rand(-shake, shake) * 0.5, RG.rand(-shake, shake) * 0.5);
      const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#120a2a'); g.addColorStop(1, '#2a0f3a');
      ctx.fillStyle = g; ctx.fillRect(-10, -10, W + 20, H + 20);
      for (let i = 0; i < 18; i++) { ctx.fillStyle = 'rgba(255,90,224,' + (0.04 + (i % 3) * 0.02) + ')'; ctx.beginPath(); ctx.arc((i * 151) % W, (i * 97 + time * 10 * (1 + i % 4)) % (H + 60) - 30, 10 + (i % 5) * 8, 0, 7); ctx.fill(); }
      // alan
      ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fillRect(FX, FY, FW, SY + 30 - FY);
      ctx.strokeStyle = '#ff5ae0'; ctx.lineWidth = 2; ctx.strokeRect(FX, FY, FW, SY + 30 - FY);
      if (ceil > 0) { ctx.fillStyle = '#3a2a5a'; ctx.fillRect(FX, FY, FW, ceil); ctx.fillStyle = '#ff5ae0'; ctx.fillRect(FX, FY + ceil - 3, FW, 3); for (let x = FX + 10; x < FX + FW; x += 30) { ctx.fillStyle = '#6a5a8a'; ctx.fillRect(x, FY + ceil - 12, 10, 6); } }
      ctx.strokeStyle = 'rgba(255,59,59,' + (0.35 + (lowestY() + R > DANGER - 60 ? Math.sin(time * 10) * 0.3 : 0)) + ')'; ctx.setLineDash([10, 8]); ctx.beginPath(); ctx.moveTo(FX, DANGER); ctx.lineTo(FX + FW, DANGER); ctx.stroke(); ctx.setLineDash([]);
      for (let r = 0; r < grid.length; r++) for (let c = 0; c < rowLen(r); c++) { const b = get(r, c); if (b) { const [x, y] = pos(r, c); drawBubble(ctx, x, y, b, time); } }
      for (const p of popping) { ctx.globalAlpha = 1 - p.t / 0.2; drawBubble(ctx, p.x, p.y, p.b, time, R * (1 + p.t * 2)); ctx.globalAlpha = 1; }
      for (const f of falling) drawBubble(ctx, f.x, f.y, f.b, time);
      if (state === 'play') guide(ctx);
      if (shot) drawBubble(ctx, shot.x, shot.y, shot.b, time);
      // nişancı
      ctx.save(); ctx.translate(SX, SY); ctx.rotate(angle + Math.PI / 2);
      ctx.fillStyle = '#4a3a7a'; ctx.fillRect(-8, -46, 16, 40); ctx.fillStyle = '#ff5ae0'; ctx.fillRect(-8, -50, 16, 6);
      ctx.restore();
      ctx.fillStyle = '#2a1a4a'; ctx.beginPath(); ctx.arc(SX, SY + 8, 32, Math.PI, 0); ctx.fill();
      if (cur && state === 'play') drawBubble(ctx, SX, SY, cur, time);
      if (next) { drawBubble(ctx, SX + 90, SY, next, time, R * 0.8); RG.text(ctx, 'SIRADAKİ (C)', SX + 90, SY + 26, { size: 9, color: '#8f87bd', shadow: false }); }
      // HUD
      RG.text(ctx, endless ? 'SONSUZ' : 'BÖLÜM ' + lv + ' / 30', FX - 20, 70, { size: 16, color: '#ff5ae0', align: 'right' });
      RG.text(ctx, 'PUAN', FX - 20, 110, { size: 11, color: '#8f87bd', align: 'right', shadow: false });
      RG.text(ctx, String(score), FX - 20, 132, { size: 22, color: '#fff', align: 'right' });
      RG.text(ctx, 'ATIŞ', FX - 20, 168, { size: 11, color: '#8f87bd', align: 'right', shadow: false });
      RG.text(ctx, String(shots) + (endless ? '' : ' (★★★ ≤ ' + par + ')'), FX - 20, 190, { size: 15, color: '#fff', align: 'right' });
      if (!endless) {
        RG.text(ctx, 'Tavan iner: ' + (dropEvery - misses) + ' ıska', FX - 20, 226, { size: 12, color: dropEvery - misses <= 2 ? '#ff3b3b' : '#cfc8ff', align: 'right' });
        const st = (S().stars || {})[lv] || 0;
        RG.text(ctx, '★'.repeat(st) + '☆'.repeat(3 - st), FX - 20, 260, { size: 18, color: '#ffe94a', align: 'right', shadow: false });
      } else {
        RG.text(ctx, 'Yeni satır: ' + Math.ceil(Math.max(5, 12 - endlessRows * 0.12) - spawnRowT) + ' sn', FX - 20, 226, { size: 12, color: '#cfc8ff', align: 'right' });
        RG.text(ctx, 'Rekor ' + (S().bestEndless || 0), FX - 20, 256, { size: 12, color: '#ffe94a', align: 'right' });
      }
      if (combo > 1) RG.text(ctx, 'KOMBO x' + combo, FX + FW + 20, 110, { size: 18, color: '#ffe94a', align: 'left', glow: '#ffe94a' });
      RG.text(ctx, 'Özel balonlar:', FX + FW + 20, 170, { size: 11, color: '#8f87bd', align: 'left', shadow: false });
      [['bomb', 'Bomba'], ['rb', 'Gökkuşağı'], ['star', 'Yıldız'], ['s', 'Taş']].forEach(([t, n], i) => { drawBubble(ctx, FX + FW + 34, 200 + i * 40, { k: 0, t }, time, 13); RG.text(ctx, n, FX + FW + 56, 200 + i * 40, { size: 12, color: '#cfc8ff', align: 'left', shadow: false }); });
      for (const f of floats) { ctx.globalAlpha = RG.clamp(1.3 - f.t, 0, 1); RG.text(ctx, f.txt, f.x, f.y, { size: 16, color: f.col, glow: f.col }); ctx.globalAlpha = 1; }
      if (state === 'win' || state === 'lose') {
        ctx.fillStyle = 'rgba(0,0,0,' + Math.min(0.7, stateT) + ')'; ctx.fillRect(0, 170, W, 190);
        const win = state === 'win';
        RG.text(ctx, win ? 'BÖLÜM TEMİZ!' : endless ? 'OYUN BİTTİ' : 'BALONLAR İNDİ!', 480, 210, { size: 38, color: win ? '#39ff88' : '#ff3b3b', glow: win ? '#39ff88' : '#ff3b3b' });
        if (win) {
          for (let i = 0; i < 3; i++) { const on = i < res.st && stateT > 0.3 + i * 0.25; RG.text(ctx, '★', 400 + i * 80, 260, { size: 44, color: on ? '#ffe94a' : '#3a3560', glow: on ? '#ffe94a' : null }); }
          RG.text(ctx, shots + ' atış  •  Az atış bonusu +' + res.bonus + '  •  Puan ' + score, 480, 300, { size: 14, color: '#fff' });
        } else RG.text(ctx, 'Puan ' + score + (endless ? '  •  ' + endlessRows + ' satır' + (res && res.rec ? '  •  YENİ REKOR!' : '') : ''), 480, 262, { size: 16, color: '#fff' });
        if (stateT > 1) RG.text(ctx, win ? 'Space / tık: sonraki bölüm' : 'Space / tık: tekrar', 480, 334, { size: 14, color: '#00f0ff' });
      }
      ctx.restore();
    }

    return {
      update, draw,
      destroy() { cv.removeEventListener('pointermove', pm); cv.removeEventListener('pointerdown', pd); window.removeEventListener('pointerup', pu); cv.removeEventListener('contextmenu', ctxm); },
    };
  }

  Portal.register('renkli-baloncuk', {
    controls: [['Fare / ← →', 'Nişan'], ['Tık / Space', 'At'], ['C / Sağ tık', 'Değiştir']],
    touch: () => ({
      tap: false,
      left: [[{ k: 'ArrowLeft', l: '◀' }, { k: 'ArrowRight', l: '▶' }]],
      right: [[{ k: 'KeyC', l: '⇄', c: '#8f87bd' }], [{ k: 'Space', l: 'AT', big: true, c: '#ff5ae0' }]],
    }),
    modes(save) {
      const un = Math.min(30, save.unlocked || 1), st = save.stars || {};
      let total = 0; for (const k in st) total += st[k];
      const list = [{ id: 'macera', label: 'Macera: Bölüm 1', sub: '30 bölüm • ★ ' + total + '/90' }];
      if (un > 1) list.push({ id: 'lv' + un, label: 'Devam: Bölüm ' + un, sub: 'Kaldığın yerden' });
      for (let i = 5; i < un; i += 5) list.push({ id: 'lv' + i, label: 'Bölüm ' + i, sub: '★ ' + (st[i] || 0) + '/3' });
      list.push({ id: 'sonsuz', label: 'Sonsuz', sub: 'Satırlar iner • Rekor ' + (save.bestEndless || 0) });
      return list;
    },
    stat(save) { return save.unlocked ? 'Bölüm ' + Math.min(30, save.unlocked) + '/30' + (save.bestEndless ? ' • Sonsuz ' + save.bestEndless : '') : ''; },
    cover, create,
  });
})();
