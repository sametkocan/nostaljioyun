/* ==========================================================
   BLOK DÜŞÜRME  (1P düşen blok bulmacası)
   - ← → hareket  •  ↓ yumuşak düşüş  •  Space sert düşüş
   - ↑ / X: sağa döndür  •  Z: sola döndür  •  C / Shift: sakla
   - E: GÜÇ (lazer matkap; 10 satırda bir dolar, alttaki 3 satırı siler)
   - 7 parça, gölge, sonraki 3 parça, saklama, duvar tekmeleri.
   - Her 10 satırda seviye ve hız artar. T-dönüş, kombo,
     arka arkaya bonus, tam temizlik bonusu.
   - Bomba bloklar (3x3 patlar) ve altın bloklar (+10 jeton).
   - Modlar: Maraton, 24 görevlik kampanya, 40 Satır Sprint,
     2 Dakika Skor, Temalar (jetonla açılan blok görünümleri).
   ========================================================== */
(function () {
  'use strict';
  const W = 960, H = 540, COLS = 10, ROWS = 22, HID = 2, CELL = 24;
  const BX = 360, BY = 30;
  const COLORS = { I: '#00f0ff', J: '#3a6aff', L: '#ff8a1f', O: '#ffe94a', S: '#39ff88', T: '#b26bff', Z: '#ff3b5a', X: '#5a5670' };
  const SHAPES = {
    I: [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]],
    J: [[1, 0, 0], [1, 1, 1], [0, 0, 0]],
    L: [[0, 0, 1], [1, 1, 1], [0, 0, 0]],
    O: [[1, 1], [1, 1]],
    S: [[0, 1, 1], [1, 1, 0], [0, 0, 0]],
    T: [[0, 1, 0], [1, 1, 1], [0, 0, 0]],
    Z: [[1, 1, 0], [0, 1, 1], [0, 0, 0]],
  };
  // SRS tekmeleri (y yukarı pozitif)
  const K_JLSTZ = {
    '0>1': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]], '1>0': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
    '1>2': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]], '2>1': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
    '2>3': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]], '3>2': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
    '3>0': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]], '0>3': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  };
  const K_I = {
    '0>1': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]], '1>0': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
    '1>2': [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]], '2>1': [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
    '2>3': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]], '3>2': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
    '3>0': [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]], '0>3': [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],
  };
  const gravityOf = (lv) => Math.pow(Math.max(0.05, 0.8 - (lv - 1) * 0.007), lv - 1);

  /* ---------------- Görevler ---------------- */
  // t: lines | dig | time | tetris | combo | tspin | bomb | rise
  const MISSIONS = [
    { t: 'lines', n: 10, lv: 1, par: 28, name: 'Isınma' },
    { t: 'lines', n: 20, lv: 3, par: 54, name: 'Tempo' },
    { t: 'dig', g: 4, lv: 1, par: 16, name: 'Kazı Başlıyor' },
    { t: 'tetris', n: 1, lv: 2, par: 16, name: 'İlk Dörtlü' },
    { t: 'time', n: 15, s: 90, lv: 3, par: 40, name: 'Saate Karşı' },
    { t: 'combo', n: 3, lv: 2, par: 24, name: 'Zincir' },
    { t: 'bomb', g: 5, n: 3, lv: 2, par: 22, name: 'Bomba İmha' },
    { t: 'dig', g: 8, lv: 3, par: 30, name: 'Derin Kazı' },
    { t: 'tetris', n: 3, lv: 4, par: 44, name: 'Dörtlü Ustası' },
    { t: 'tspin', n: 1, lv: 3, par: 30, name: 'T Dönüşü' },
    { t: 'rise', s: 60, every: 8, lv: 4, par: 10, name: 'Yükselen Zemin' },
    { t: 'lines', n: 30, lv: 6, par: 80, name: 'Hız Treni' },
    { t: 'combo', n: 5, lv: 4, par: 34, name: 'Uzun Zincir' },
    { t: 'bomb', g: 10, n: 6, lv: 4, par: 40, name: 'Mayınlı Kazı' },
    { t: 'time', n: 25, s: 120, lv: 5, par: 66, name: 'Yarış' },
    { t: 'tetris', n: 5, lv: 6, par: 70, name: 'Dörtlü Fırtınası' },
    { t: 'tspin', n: 3, lv: 5, par: 60, name: 'T Ustası' },
    { t: 'rise', s: 90, every: 6, lv: 6, par: 18, name: 'Sel Baskını' },
    { t: 'lines', n: 40, lv: 10, par: 105, name: 'Işık Hızı' },
    { t: 'dig', g: 14, lv: 6, par: 52, name: 'Yerin Dibi' },
    { t: 'combo', n: 7, lv: 6, par: 46, name: 'Sonsuz Zincir' },
    { t: 'bomb', g: 12, n: 9, lv: 7, par: 50, name: 'Bomba Tarlası' },
    { t: 'time', n: 40, s: 150, lv: 8, par: 105, name: 'Son Sürat' },
    { t: 'rise', s: 120, every: 5, lv: 10, par: 26, name: 'Kıyamet' },
  ];
  function missionText(m) {
    switch (m.t) {
      case 'lines': return m.n + ' satır sil';
      case 'dig': return m.g + ' çöp satırını temizle';
      case 'time': return m.s + ' sn içinde ' + m.n + ' satır';
      case 'tetris': return m.n + ' kez 4 satır birden sil';
      case 'combo': return m.n + ' kombo yap';
      case 'tspin': return m.n + ' T-dönüşü ile satır sil';
      case 'bomb': return m.n + ' bomba patlat';
      case 'rise': return m.s + ' sn dayan, zemin yükselir';
    }
    return '';
  }

  /* ---------------- Temalar ---------------- */
  const THEMES = [
    { id: 'neon', name: 'Neon', cost: 0 },
    { id: 'kristal', name: 'Kristal', cost: 150 },
    { id: 'piksel', name: 'Retro Piksel', cost: 300 },
    { id: 'seker', name: 'Şeker', cost: 500 },
    { id: 'lav', name: 'Lav', cost: 800 },
    { id: 'galaksi', name: 'Galaksi', cost: 1200 },
  ];
  function shadeHex(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    if (f > 0) { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; } else { r *= 1 + f; g *= 1 + f; b *= 1 + f; }
    return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')';
  }
  const CB_IDX = {}; Object.keys(COLORS).forEach((k, i) => { CB_IDX[COLORS[k]] = i; });
  function drawCell(ctx, x, y, s, col, theme, t, kind, alpha) {
    const cbI = RG.cbMode && kind !== 'x' && kind !== 'b' && kind !== 'g' ? CB_IDX[col] : undefined;
    ctx.save();
    if (alpha != null) ctx.globalAlpha = alpha;
    if (theme === 'lav' && kind !== 'x') col = 'hsl(' + (10 + Math.sin(t * 3 + x * 0.05 + y * 0.03) * 14) + ',100%,' + (50 + Math.sin(t * 5 + y * 0.1) * 8) + '%)';
    if (theme === 'galaksi' && kind !== 'x') col = 'hsl(' + ((parseInt(col.slice(1, 3), 16) + t * 30 + y * 0.6) % 360) + ',85%,62%)';
    const c = col.charAt(0) === '#' ? col : null;
    if (theme === 'kristal' && c) {
      const g = ctx.createLinearGradient(x, y, x + s, y + s);
      g.addColorStop(0, shadeHex(c, 0.55)); g.addColorStop(0.5, c); g.addColorStop(1, shadeHex(c, -0.5));
      ctx.fillStyle = g; ctx.fillRect(x + 1, y + 1, s - 2, s - 2);
      ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.moveTo(x + 2, y + 2); ctx.lineTo(x + s * 0.6, y + 2); ctx.lineTo(x + 2, y + s * 0.6); ctx.fill();
    } else if (theme === 'piksel') {
      ctx.fillStyle = '#000'; ctx.fillRect(x, y, s, s);
      ctx.fillStyle = col; ctx.fillRect(x + 2, y + 2, s - 4, s - 4);
      ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(x + 4, y + 4, 4, 4);
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(x + s - 6, y + 4, 2, s - 8); ctx.fillRect(x + 4, y + s - 6, s - 8, 2);
    } else if (theme === 'seker') {
      ctx.fillStyle = col; ctx.beginPath();
      const r = s * 0.32;
      ctx.moveTo(x + 2 + r, y + 2); ctx.arcTo(x + s - 2, y + 2, x + s - 2, y + s - 2, r); ctx.arcTo(x + s - 2, y + s - 2, x + 2, y + s - 2, r);
      ctx.arcTo(x + 2, y + s - 2, x + 2, y + 2, r); ctx.arcTo(x + 2, y + 2, x + s - 2, y + 2, r); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.ellipse(x + s * 0.38, y + s * 0.32, s * 0.16, s * 0.09, -0.6, 0, 7); ctx.fill();
    } else {
      ctx.shadowColor = col; ctx.shadowBlur = kind === 'x' ? 0 : 8;
      ctx.fillStyle = col; ctx.fillRect(x + 1, y + 1, s - 2, s - 2);
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(x + 4, y + 4, s - 8, s - 8);
      ctx.fillStyle = col; ctx.fillRect(x + 6, y + 6, s - 12, s - 12);
      ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(x + 2, y + 2, s - 4, 2);
    }
    if (kind === 'b') {
      ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(x + s / 2, y + s / 2 + 1, s * 0.3, 0, 7); ctx.fill();
      ctx.strokeStyle = '#ffcf3a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + s / 2, y + s * 0.22); ctx.lineTo(x + s * 0.68, y + s * 0.1); ctx.stroke();
      if (Math.floor(t * 6) % 2) { ctx.fillStyle = '#ff3b3b'; ctx.fillRect(x + s * 0.64, y + s * 0.04, 4, 4); }
    } else if (kind === 'g') {
      ctx.fillStyle = '#ffcf3a'; ctx.beginPath(); ctx.arc(x + s / 2, y + s / 2, s * 0.26, 0, 7); ctx.fill();
      ctx.fillStyle = '#a07010'; ctx.font = 'bold ' + Math.floor(s * 0.4) + 'px ' + RG.FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('$', x + s / 2, y + s / 2 + 1);
    }
    if (cbI !== undefined && RG.cbMark) RG.cbMark(ctx, cbI, x + s / 2, y + s / 2, s * 0.42, 'rgba(0,0,0,.6)');
    ctx.restore();
  }

  function minosOf(type) {
    const m = SHAPES[type], out = [];
    for (let y = 0; y < m.length; y++) for (let x = 0; x < m.length; x++) if (m[y][x]) out.push([x, y]);
    return out;
  }

  function cover(ctx, w, h, t) {
    ctx.save(); ctx.scale(w / 320, h / 200);
    ctx.fillStyle = '#07051a'; ctx.fillRect(0, 0, 320, 200);
    const s = 16, ox = 80;
    ctx.strokeStyle = 'rgba(120,100,255,.15)';
    for (let x = 0; x <= 10; x++) { ctx.beginPath(); ctx.moveTo(ox + x * s, 40); ctx.lineTo(ox + x * s, 200); ctx.stroke(); }
    const stack = ['IIII.OOJJJ', 'LTTTSSOOJZ', 'LLTSSZZJJZ'];
    stack.forEach((row, r) => [...row].forEach((ch, c) => { if (ch !== '.') drawCell(ctx, ox + c * s, 152 + r * s, s, COLORS[ch], 'neon', t); }));
    const fy = 40 + ((t * 40) % 100);
    for (const [x, y] of minosOf('T')) drawCell(ctx, ox + (3 + x) * s, fy + y * s, s, COLORS.T, 'neon', t);
    for (const [x, y] of minosOf('T')) drawCell(ctx, ox + (3 + x) * s, 136 + y * s - 16, s, COLORS.T, 'neon', t, null, 0.2);
    RG.text(ctx, 'BLOK DÜŞÜRME', 128, 22, { size: 24, color: '#00f0ff', glow: '#00f0ff' });
    ctx.restore();
  }

  /* ---------------- Oyun ---------------- */
  function create(host) {
    const mode = String(host.mode || 'maraton');
    const S = () => host.load();
    let scene = mode === 'gorev' ? 'list' : mode === 'tema' ? 'themes' : 'play';
    let missionIdx = -1, mission = null;
    let listSel = Math.min(MISSIONS.length - 1, (S().mUnlocked || 1) - 1);
    let themeSel = Math.max(0, THEMES.findIndex((x) => x.id === (S().theme || 'neon')));
    let theme = S().theme || 'neon';
    const parts = new RG.Particles();
    const pops = [];
    let time = 0, shake = 0;

    let board, bag, queue, cur, hold, holdUsed, level, lines, score, combo, b2b, pieces, coins, power;
    let gravAcc, lockT, lockResets, lastRot, state, stateT, clearRows, clearT, gameT, das, dasT, softRows;
    let stats, riseT, result, lowest;

    function emptyRow() { return new Array(COLS).fill(null); }
    function reset(m) {
      board = []; for (let i = 0; i < ROWS; i++) board.push(emptyRow());
      bag = []; queue = []; hold = null; holdUsed = false;
      level = m ? m.lv : 1; lines = 0; score = 0; combo = -1; b2b = false; pieces = 0; coins = 0; power = 0;
      gravAcc = 0; lockT = 0; lockResets = 0; lastRot = false; clearRows = []; clearT = 0; gameT = 0; das = 0; dasT = 0;
      stats = { tetris: 0, tspin: 0, bombs: 0, maxCombo: 0, garbage: 0 };
      riseT = 0; result = null;
      if (m && (m.t === 'dig' || m.t === 'bomb')) {
        for (let i = 0; i < m.g; i++) addGarbage(m.t === 'bomb' && i < Math.ceil(m.n * 1.4));
      }
      for (let i = 0; i < 4; i++) queue.push(nextType());
      spawn();
      state = 'ready'; stateT = 0;
    }
    function nextType() {
      if (!bag.length) { bag = Object.keys(SHAPES); for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; } }
      return bag.pop();
    }
    function addGarbage(withBomb) {
      board.shift();
      const row = [];
      const hole = Math.floor(Math.random() * COLS);
      const bombAt = withBomb ? (hole + 1 + Math.floor(Math.random() * (COLS - 1))) % COLS : -1;
      for (let c = 0; c < COLS; c++) row.push(c === hole ? null : { c: COLORS.X, k: c === bombAt ? 'b' : 'x' });
      board.push(row);
    }
    function garbageRows() { let n = 0; for (const r of board) if (r.some((c) => c && (c.k === 'x' || (c.k === 'b' && c.c === COLORS.X)))) n++; return n; }
    function bombsLeft() { let n = 0; for (const r of board) for (const c of r) if (c && c.k === 'b') n++; return n; }

    function makePiece(type) {
      const n = SHAPES[type].length;
      const minos = minosOf(type).map((p) => ({ x: p[0], y: p[1], k: 'n' }));
      // özel blok: maratonda ara sıra altın / bomba
      if (!mission || mission.t === 'lines' || mission.t === 'time') {
        const r = Math.random();
        if (r < 0.07) minos[Math.floor(Math.random() * 4)].k = 'g';
        else if (r < 0.11 && level >= 3) minos[Math.floor(Math.random() * 4)].k = 'b';
      }
      return { type, n, rot: 0, x: type === 'O' ? 4 : 3, y: 0, minos };
    }
    function cells(p, dx, dy, minos) {
      return (minos || p.minos).map((m) => [p.x + m.x + (dx || 0), p.y + m.y + (dy || 0), m.k]);
    }
    function fits(p, dx, dy, minos) {
      for (const [x, y] of cells(p, dx, dy, minos)) {
        if (x < 0 || x >= COLS || y >= ROWS) return false;
        if (y >= 0 && board[y][x]) return false;
      }
      return true;
    }
    function spawn(type) {
      cur = makePiece(type || queue.shift());
      if (!type) queue.push(nextType());
      holdUsed = holdUsed && !!type;
      lockT = 0; lockResets = 0; lastRot = false; gravAcc = 0;
      lowest = cur.y;
      if (fits(cur, 0, 1)) cur.y += 1;
      if (!fits(cur, 0, 0)) gameOver(false);
    }
    function rotate(dir) {
      if (cur.type === 'O') return;
      const from = cur.rot, to = (from + dir + 4) % 4, n = cur.n;
      const minos = cur.minos.map((m) => dir > 0 ? { x: n - 1 - m.y, y: m.x, k: m.k } : { x: m.y, y: n - 1 - m.x, k: m.k });
      const kicks = (cur.type === 'I' ? K_I : K_JLSTZ)[from + '>' + to];
      for (const [kx, ky] of kicks) {
        if (fits(cur, kx, -ky, minos)) {
          cur.x += kx; cur.y -= ky; cur.minos = minos; cur.rot = to;
          lastRot = true; host.sfx('tick');
          touchLock();
          return;
        }
      }
    }
    function touchLock() { if (!fits(cur, 0, 1) && lockResets < 15) { lockT = 0; lockResets++; } }
    function move(dx) { if (fits(cur, dx, 0)) { cur.x += dx; lastRot = false; host.sfx('click'); touchLock(); return true; } return false; }
    function ghostY() { let d = 0; while (fits(cur, 0, d + 1)) d++; return d; }
    function hardDrop() {
      const d = ghostY();
      for (const [x, y] of cells(cur)) parts.burst(BX + x * CELL + 12, BY + (y - HID) * CELL, { n: 1, color: COLORS[cur.type], speed: 60, life: 0.3, angle: -Math.PI / 2, spread: 0.3 });
      cur.y += d; score += d * 2; if (d) lastRot = false;
      shake = 3; host.sfx('kick');
      lockPiece();
    }
    function doHold() {
      if (holdUsed) return;
      const t = cur.type;
      host.sfx('whoosh');
      if (hold) { const h = hold; hold = t; spawn(h); } else { hold = t; spawn(); }
      holdUsed = true;
    }
    function isTSpin() {
      if (cur.type !== 'T' || !lastRot) return false;
      let n = 0;
      for (const [dx, dy] of [[0, 0], [2, 0], [0, 2], [2, 2]]) {
        const x = cur.x + dx, y = cur.y + dy;
        if (x < 0 || x >= COLS || y >= ROWS || (y >= 0 && board[y][x])) n++;
      }
      return n >= 3;
    }
    function lockPiece() {
      const tspin = isTSpin();
      let above = true;
      for (const [x, y, k] of cells(cur)) {
        if (y >= HID) above = false;
        if (y < 0) continue;
        board[y][x] = { c: COLORS[cur.type], k: k === 'n' ? 'n' : k };
      }
      pieces++;
      const full = [];
      for (let y = 0; y < ROWS; y++) if (board[y].every((c) => c)) full.push(y);
      scoreClear(full.length, tspin);
      if (full.length) {
        clearRows = full; clearT = 0; state = 'clearing';
        host.sfx(full.length >= 4 ? 'win' : 'coin');
      } else {
        if (above) return gameOver(false);
        afterLock();
      }
    }
    function scoreClear(n, tspin) {
      const cx = BX + 120, cy = BY + 200;
      if (!n) { combo = -1; if (tspin) { score += 400 * level; pop('T-DÖNÜŞ', '#b26bff'); } return; }
      combo++;
      let base = tspin ? [0, 800, 1200, 1600][n] : [0, 100, 300, 500, 800][n];
      const hard = n >= 4 || tspin;
      let label = tspin ? 'T-DÖNÜŞ ' + ['', 'TEKLİ', 'İKİLİ', 'ÜÇLÜ'][n] : ['', '', 'İKİLİ', 'ÜÇLÜ', 'DÖRTLÜ!'][n];
      if (hard && b2b) { base *= 1.5; label = 'ART ARDA ' + label; }
      b2b = hard ? true : b2b && false;
      score += Math.round(base * level) + (combo > 0 ? 50 * combo * level : 0);
      if (n >= 4) { stats.tetris++; shake = 12; parts.burst(cx, cy, { n: 50, color: ['#00f0ff', '#fff', '#ffe94a'], speed: 380, life: 1 }); }
      if (tspin) stats.tspin++;
      stats.maxCombo = Math.max(stats.maxCombo, combo);
      if (label) pop(label, n >= 4 ? '#00f0ff' : tspin ? '#b26bff' : '#fff');
      if (combo > 0) pop('KOMBO ' + combo, '#ffe94a', 34);
      coins += n + (n >= 4 ? 5 : 0) + (tspin ? 3 : 0);
    }
    function pop(txt, col, dy) { pops.push({ txt, col, t: 0, y: BY + 220 + (dy || 0) }); }
    function finishClear() {
      // bombalar: silinen satırdaki her bomba 3x3 patlar
      const boom = [];
      for (const y of clearRows) for (let x = 0; x < COLS; x++) {
        const c = board[y][x];
        if (c.k === 'g') { coins += 10; score += 200 * level; pop('+10 JETON', '#ffcf3a', -34); host.sfx('coin'); }
        if (c.k === 'b') boom.push([x, y]);
      }
      for (const [bx, by] of boom) {
        stats.bombs++; shake = 14; host.sfx('explosion'); score += 300 * level;
        parts.burst(BX + bx * CELL + 12, BY + (by - HID) * CELL + 12, { n: 40, color: ['#ff3b3b', '#ffcf3a', '#fff'], speed: 320, life: 0.8 });
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const x = bx + dx, y = by + dy;
          if (x < 0 || x >= COLS || y < 0 || y >= ROWS) continue;
          const c = board[y][x];
          if (c && c.k === 'b' && !(dx === 0 && dy === 0) && clearRows.indexOf(y) < 0) { boom.push([x, y]); }
          board[y][x] = clearRows.indexOf(y) >= 0 ? board[y][x] : null;
        }
      }
      for (const y of clearRows) {
        for (let x = 0; x < COLS; x++) parts.burst(BX + x * CELL + 12, BY + (y - HID) * CELL + 12, { n: 2, color: [board[y][x].c, '#fff'], speed: 200, life: 0.6, gravity: 400 });
      }
      clearRows.slice().sort((a, b) => a - b).forEach((y) => { board.splice(y, 1); board.unshift(emptyRow()); });
      const n = clearRows.length;
      lines += n;
      power = Math.min(10, power + n);
      if (board.every((r) => r.every((c) => !c))) { score += 2000 * level; pop('TAM TEMİZLİK!', '#39ff88', -60); host.sfx('powerup'); }
      const newLv = (mission ? mission.lv : 1) + Math.floor(lines / 10);
      if (newLv > level) { level = newLv; pop('SEVİYE ' + level, '#ff2bd6', 70); host.sfx('powerup'); }
      clearRows = [];
      state = 'play';
      afterLock();
    }
    function afterLock() {
      if (checkGoal()) return;
      spawn();
    }
    function usePower() {
      if (power < 10 || state !== 'play') return;
      power = 0; host.sfx('laser'); shake = 10;
      for (let i = 0; i < 3; i++) {
        const y = ROWS - 1;
        for (let x = 0; x < COLS; x++) { const c = board[y][x]; if (c) parts.burst(BX + x * CELL + 12, BY + (y - i - HID) * CELL + 12, { n: 3, color: ['#ff2bd6', '#fff', c.c], speed: 240 }); if (c && c.k === 'g') coins += 10; }
        board.pop(); board.unshift(emptyRow());
      }
      pop('LAZER MATKAP!', '#ff2bd6');
      while (!fits(cur, 0, 0)) cur.y--;
      checkGoal();
    }

    function checkGoal() {
      const m = mission;
      if (mode === 'sprint' && lines >= 40) { finish(true); return true; }
      if (!m) return false;
      let ok = false;
      if (m.t === 'lines' || m.t === 'time') ok = lines >= m.n;
      else if (m.t === 'dig') ok = garbageRows() === 0;
      else if (m.t === 'tetris') ok = stats.tetris >= m.n;
      else if (m.t === 'combo') ok = stats.maxCombo >= m.n;
      else if (m.t === 'tspin') ok = stats.tspin >= m.n;
      else if (m.t === 'bomb') ok = stats.bombs >= m.n;
      if (ok) { finish(true); return true; }
      return false;
    }
    function finish(win) {
      state = 'over'; stateT = 0;
      const s = S();
      const upd = { coins: (s.coins || 0) + coins };
      result = { win, coins, rec: false, stars: 0, newStars: 0 };
      if (mission) {
        if (win) {
          let st = 1;
          if (mission.t === 'rise') st += (lines >= mission.par ? 1 : 0) + (lines >= Math.round(mission.par * 1.5) ? 1 : 0);
          else st += (pieces <= mission.par ? 1 : 0) + (pieces <= Math.round(mission.par * 0.85) ? 1 : 0);
          const stars = Object.assign({}, s.mStars || {});
          const old = stars[missionIdx] || 0;
          if (st > old) { result.newStars = st - old; upd.coins += 20 * (st - old); result.coins += 20 * (st - old); }
          stars[missionIdx] = Math.max(old, st);
          upd.mStars = stars;
          upd.mUnlocked = Math.max(s.mUnlocked || 1, missionIdx + 2);
          result.stars = st;
          host.sfx('win');
        } else host.sfx('lose');
      } else if (mode === 'sprint') {
        if (win) { result.rec = !s.sprint || gameT < s.sprint; if (result.rec) upd.sprint = gameT; host.sfx('win'); } else host.sfx('lose');
      } else {
        const k = mode === 'ultra' ? 'ultra' : 'best';
        result.rec = score > (s[k] || 0);
        if (result.rec) upd[k] = score;
        if (mode === 'maraton') upd.bestLines = Math.max(s.bestLines || 0, lines);
        host.sfx(result.rec ? 'win' : 'lose');
      }
      host.save(upd);
    }
    function gameOver() {
      if (mode === 'ultra' || mode === 'maraton') return finish(false);
      finish(false);
    }

    function startMission(i) { missionIdx = i; mission = MISSIONS[i]; reset(mission); scene = 'play'; }
    if (scene === 'play') reset(null);

    /* ---------------- Güncelleme ---------------- */
    function update(dt) {
      time += dt;
      parts.update(dt);
      if (shake > 0) shake = Math.max(0, shake - 40 * dt);
      for (let i = pops.length - 1; i >= 0; i--) { pops[i].t += dt; pops[i].y -= 26 * dt; if (pops[i].t > 1.3) pops.splice(i, 1); }
      if (scene === 'list') return updateList();
      if (scene === 'themes') return updateThemes();
      stateT += dt;
      if (state === 'ready') { if (stateT > 1.2 || host.hit('Space') || host.hit('Enter')) { state = 'play'; } return; }
      if (state === 'over') {
        if (stateT > 1 && (host.hit('Enter') || host.hit('Space'))) {
          if (mission) {
            if (result.win && missionIdx + 1 < MISSIONS.length) startMission(missionIdx + 1);
            else if (result.win) scene = 'list';
            else startMission(missionIdx);
          } else reset(null);
        }
        if (mission && stateT > 1 && host.hit('KeyM')) { scene = 'list'; listSel = missionIdx; }
        return;
      }
      if (state === 'clearing') { clearT += dt; if (clearT > 0.32) finishClear(); return; }
      gameT += dt;
      // süre hedefleri
      if (mode === 'ultra' && gameT >= 120) return finish(true);
      if (mission && mission.t === 'time' && gameT >= mission.s) return finish(false);
      if (mission && mission.t === 'rise') {
        riseT += dt;
        if (riseT >= mission.every) {
          riseT = 0;
          if (board[0].some((c) => c)) return gameOver();
          addGarbage(false);
          if (!fits(cur, 0, 0)) cur.y--;
          host.sfx('heavy'); shake = 5;
        }
        if (gameT >= mission.s) return finish(true);
      }
      // giriş
      if (host.hit('ArrowUp') || host.hit('KeyX')) rotate(1);
      if (host.hit('KeyZ') || host.hit('ControlLeft')) rotate(-1);
      if (host.hit('KeyC') || host.hit('ShiftLeft') || host.hit('ShiftRight')) doHold();
      if (host.hit('KeyE')) usePower();
      if (state !== 'play') return;
      const L = host.down('ArrowLeft') || host.down('KeyA'), R = host.down('ArrowRight') || host.down('KeyD');
      const dir = L && !R ? -1 : R && !L ? 1 : 0;
      if (dir !== das) { das = dir; dasT = 0; if (dir) move(dir); }
      else if (dir) { dasT += dt; while (dasT > 0.15) { if (!move(dir)) { dasT = 0.15; break; } dasT -= 0.045; } }
      if (host.hit('Space')) { hardDrop(); return; }
      // yerçekimi
      const soft = host.down('ArrowDown') || host.down('KeyS');
      const g = soft ? Math.min(gravityOf(level), 0.035) : gravityOf(level);
      gravAcc += dt;
      while (gravAcc >= g) {
        gravAcc -= g;
        if (fits(cur, 0, 1)) { cur.y++; lastRot = false; if (soft) score += 1; if (cur.y > lowest) { lowest = cur.y; lockResets = 0; } } else break;
      }
      if (!fits(cur, 0, 1)) {
        lockT += dt;
        if (lockT >= 0.5) lockPiece();
      } else lockT = 0;
    }
    function updateList() {
      const s = S(), un = s.mUnlocked || 1;
      const mv = (d) => { listSel = RG.clamp(listSel + d, 0, MISSIONS.length - 1); host.sfx('tick'); };
      if (host.hit('ArrowRight') || host.hit('KeyD')) mv(1);
      if (host.hit('ArrowLeft') || host.hit('KeyA')) mv(-1);
      if (host.hit('ArrowDown') || host.hit('KeyS')) mv(6);
      if (host.hit('ArrowUp') || host.hit('KeyW')) mv(-6);
      if (host.hit('Space') || host.hit('Enter')) { if (listSel < un) { host.sfx('click'); startMission(listSel); } else { host.sfx('hit'); shake = 5; } }
    }
    function updateThemes() {
      const s = S();
      if (host.hit('ArrowRight') || host.hit('KeyD') || host.hit('ArrowDown')) { themeSel = (themeSel + 1) % THEMES.length; host.sfx('tick'); }
      if (host.hit('ArrowLeft') || host.hit('KeyA') || host.hit('ArrowUp')) { themeSel = (themeSel + THEMES.length - 1) % THEMES.length; host.sfx('tick'); }
      if (host.hit('Space') || host.hit('Enter')) {
        const T = THEMES[themeSel], owned = (s.owned || ['neon']).slice();
        if (owned.indexOf(T.id) >= 0) { theme = T.id; host.save({ theme: T.id }); host.sfx('click'); }
        else if ((s.coins || 0) >= T.cost) { owned.push(T.id); theme = T.id; host.save({ owned, theme: T.id, coins: s.coins - T.cost }); host.sfx('powerup'); parts.burst(480, 300, { n: 40, color: ['#ffcf3a', '#fff'], speed: 300 }); }
        else { host.sfx('hit'); shake = 5; }
      }
    }

    /* ---------------- Çizim ---------------- */
    function draw(ctx) {
      ctx.save();
      if (shake > 0) ctx.translate(RG.rand(-shake, shake) * 0.5, RG.rand(-shake, shake) * 0.5);
      if (scene === 'list') drawList(ctx);
      else if (scene === 'themes') drawThemes(ctx);
      else drawPlay(ctx);
      parts.draw(ctx);
      ctx.restore();
    }
    function bg(ctx) {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#07051a'); g.addColorStop(1, '#140a2a');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(0,240,255,.05)';
      for (let i = 0; i < 14; i++) { const x = (i * 97 + time * 8 * (1 + i % 3)) % (W + 40) - 20; ctx.fillRect(x, 0, 2, H); }
    }
    function panel(ctx, x, y, w, h, title) {
      ctx.fillStyle = 'rgba(10,8,30,.85)'; ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = '#3a2c74'; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h);
      if (title) RG.text(ctx, title, x + w / 2, y + 14, { size: 12, color: '#8f87bd', shadow: false });
    }
    function drawMini(ctx, type, x, y, s, dim) {
      if (!type) return;
      const m = minosOf(type), n = SHAPES[type].length;
      let minX = 9, maxX = 0, minY = 9, maxY = 0;
      for (const [a, b] of m) { minX = Math.min(minX, a); maxX = Math.max(maxX, a); minY = Math.min(minY, b); maxY = Math.max(maxY, b); }
      const ox = x - ((maxX - minX + 1) * s) / 2, oy = y - ((maxY - minY + 1) * s) / 2;
      for (const [a, b] of m) drawCell(ctx, ox + (a - minX) * s, oy + (b - minY) * s, s, dim ? '#4a4570' : COLORS[type], theme, time);
      void n;
    }
    function drawPlay(ctx) {
      bg(ctx);
      // tahta
      ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(BX - 4, BY - 4, COLS * CELL + 8, (ROWS - HID) * CELL + 8);
      ctx.save(); ctx.shadowColor = '#00f0ff'; ctx.shadowBlur = 16; ctx.strokeStyle = '#00f0ff'; ctx.lineWidth = 2;
      ctx.strokeRect(BX - 4, BY - 4, COLS * CELL + 8, (ROWS - HID) * CELL + 8); ctx.restore();
      ctx.strokeStyle = 'rgba(120,100,255,.08)'; ctx.lineWidth = 1;
      for (let x = 1; x < COLS; x++) { ctx.beginPath(); ctx.moveTo(BX + x * CELL, BY); ctx.lineTo(BX + x * CELL, BY + (ROWS - HID) * CELL); ctx.stroke(); }
      for (let y = 1; y < ROWS - HID; y++) { ctx.beginPath(); ctx.moveTo(BX, BY + y * CELL); ctx.lineTo(BX + COLS * CELL, BY + y * CELL); ctx.stroke(); }
      for (let y = HID; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
        const c = board[y][x];
        if (!c) continue;
        const px = BX + x * CELL, py = BY + (y - HID) * CELL;
        if (clearRows.indexOf(y) >= 0) {
          const k = clearT / 0.32;
          ctx.fillStyle = 'rgba(255,255,255,' + (1 - k) + ')';
          const sh = CELL * (1 - k);
          ctx.fillRect(px, py + (CELL - sh) / 2, CELL, sh);
          continue;
        }
        drawCell(ctx, px, py, CELL, c.c, theme, time, c.k);
      }
      if (state === 'play' || state === 'ready') {
        const gy = ghostY();
        for (const [x, y] of cells(cur, 0, gy)) if (y >= HID) {
          ctx.strokeStyle = COLORS[cur.type]; ctx.globalAlpha = 0.55; ctx.lineWidth = 2;
          ctx.strokeRect(BX + x * CELL + 2, BY + (y - HID) * CELL + 2, CELL - 4, CELL - 4);
          ctx.globalAlpha = 0.12; ctx.fillStyle = COLORS[cur.type]; ctx.fillRect(BX + x * CELL + 2, BY + (y - HID) * CELL + 2, CELL - 4, CELL - 4);
          ctx.globalAlpha = 1;
        }
        const lockFade = !fits(cur, 0, 1) ? 0.6 + 0.4 * Math.cos(lockT * 20) : 1;
        for (const [x, y, k] of cells(cur)) if (y >= HID) drawCell(ctx, BX + x * CELL, BY + (y - HID) * CELL, CELL, COLORS[cur.type], theme, time, k, lockFade);
      }
      // sol panel
      panel(ctx, 160, 30, 170, 110, 'SAKLA (C)');
      drawMini(ctx, hold, 245, 92, 22, holdUsed);
      panel(ctx, 160, 154, 170, 196, null);
      const rows = [['PUAN', score], ['SEVİYE', level], ['SATIR', lines], ['PARÇA', pieces], ['JETON', '+' + coins]];
      rows.forEach(([a, b], i) => {
        RG.text(ctx, a, 176, 176 + i * 36, { size: 11, color: '#8f87bd', align: 'left', shadow: false });
        RG.text(ctx, String(b), 314, 190 + i * 36, { size: 17, color: i === 4 ? '#ffcf3a' : '#fff', align: 'right' });
      });
      panel(ctx, 160, 364, 170, 70, 'GÜÇ (E)');
      ctx.fillStyle = '#1a1530'; ctx.fillRect(176, 392, 138, 16);
      ctx.fillStyle = power >= 10 ? 'hsl(' + (time * 300 % 360) + ',100%,60%)' : '#ff2bd6'; ctx.fillRect(176, 392, 138 * power / 10, 16);
      RG.text(ctx, power >= 10 ? 'HAZIR! E' : power + ' / 10', 245, 420, { size: 11, color: power >= 10 ? '#fff' : '#8f87bd', shadow: false });
      // sağ panel
      panel(ctx, 630, 30, 170, 230, 'SIRADAKİ');
      queue.slice(0, 3).forEach((t, i) => drawMini(ctx, t, 715, 82 + i * 64, i === 0 ? 24 : 18));
      panel(ctx, 630, 274, 170, 160, null);
      let title, lines2 = [];
      if (mission) {
        title = (missionIdx + 1) + '. ' + mission.name;
        lines2.push(missionText(mission));
        lines2.push(progressText());
        if (mission.t === 'time' || mission.t === 'rise') lines2.push('⏱ ' + Math.max(0, Math.ceil(mission.s - gameT)) + ' sn');
        lines2.push(mission.t === 'rise' ? '★ hedef: ' + mission.par + ' satır' : '★ hedef: ' + mission.par + ' parça');
      } else if (mode === 'sprint') { title = '40 SATIR'; lines2 = ['Kalan: ' + Math.max(0, 40 - lines), '⏱ ' + gameT.toFixed(1) + ' sn', 'Rekor: ' + (S().sprint ? S().sprint.toFixed(1) + ' sn' : '-')]; }
      else if (mode === 'ultra') { title = '2 DAKİKA'; lines2 = ['⏱ ' + Math.max(0, 120 - gameT).toFixed(1) + ' sn', 'Rekor: ' + (S().ultra || 0)]; }
      else { title = 'MARATON'; lines2 = ['Rekor: ' + (S().best || 0), 'En çok satır: ' + (S().bestLines || 0), 'Sonraki seviye: ' + (10 - lines % 10) + ' satır']; }
      RG.text(ctx, title, 715, 296, { size: 13, color: '#00f0ff' });
      lines2.forEach((l, i) => RG.text(ctx, l, 715, 326 + i * 24, { size: l.length > 22 ? 10 : 12, color: '#fff', shadow: false }));
      RG.text(ctx, 'Toplam jeton: ' + (S().coins || 0), 715, 452, { size: 11, color: '#ffcf3a', shadow: false });
      // açılır yazılar
      for (const p of pops) { ctx.globalAlpha = RG.clamp(1.3 - p.t, 0, 1); RG.text(ctx, p.txt, BX + 120, p.y, { size: 20, color: p.col, glow: p.col }); ctx.globalAlpha = 1; }
      if (state === 'ready') {
        ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(BX - 4, 200, COLS * CELL + 8, 100);
        RG.text(ctx, mission ? mission.name.toLocaleUpperCase('tr') : 'HAZIR', BX + 120, 230, { size: 22, color: '#00f0ff', glow: '#00f0ff' });
        RG.text(ctx, mission ? missionText(mission) : mode === 'sprint' ? '40 satırı en hızlı sil' : mode === 'ultra' ? '2 dakikada en yüksek puan' : 'Seviye 1', BX + 120, 262, { size: 12, color: '#fff' });
      }
      if (state === 'over') drawResult(ctx);
    }
    function progressText() {
      const m = mission;
      if (m.t === 'lines' || m.t === 'time') return lines + ' / ' + m.n + ' satır';
      if (m.t === 'dig') return 'Kalan çöp: ' + garbageRows();
      if (m.t === 'tetris') return stats.tetris + ' / ' + m.n + ' dörtlü';
      if (m.t === 'combo') return 'En iyi kombo: ' + Math.max(0, stats.maxCombo) + ' / ' + m.n;
      if (m.t === 'tspin') return stats.tspin + ' / ' + m.n + ' T-dönüşü';
      if (m.t === 'bomb') return stats.bombs + ' / ' + m.n + ' bomba (' + bombsLeft() + ' var)';
      if (m.t === 'rise') return lines + ' satır sildin';
      return '';
    }
    function drawResult(ctx) {
      ctx.fillStyle = 'rgba(0,0,0,' + Math.min(0.78, stateT * 1.5) + ')'; ctx.fillRect(0, 0, W, H);
      const win = result.win;
      let head;
      if (mission) head = win ? 'GÖREV TAMAM!' : 'GÖREV BAŞARISIZ';
      else if (mode === 'sprint') head = win ? 'BİTTİ: ' + gameT.toFixed(2) + ' sn' : 'OYUN BİTTİ';
      else if (mode === 'ultra') head = win ? 'SÜRE DOLDU' : 'OYUN BİTTİ';
      else head = 'OYUN BİTTİ';
      RG.text(ctx, head, 480, 170, { size: 40, color: win ? '#39ff88' : '#ff3b3b', glow: win ? '#39ff88' : '#ff3b3b' });
      if (mission && win) for (let i = 0; i < 3; i++) {
        const on = i < result.stars && stateT > 0.3 + i * 0.25;
        RG.text(ctx, '★', 400 + i * 80, 235, { size: 52, color: on ? '#ffe94a' : '#3a3560', glow: on ? '#ffe94a' : null });
      }
      RG.text(ctx, 'Puan ' + score + '   •   Satır ' + lines + '   •   Parça ' + pieces + '   •   Dörtlü ' + stats.tetris, 480, 290, { size: 15, color: '#fff' });
      RG.text(ctx, '+' + result.coins + ' jeton' + (result.rec ? '   •   YENİ REKOR!' : ''), 480, 320, { size: 15, color: result.rec ? '#ffe94a' : '#ffcf3a' });
      if (stateT > 1) RG.text(ctx, mission ? (win ? 'Space: sonraki görev   •   M: görev listesi' : 'Space: tekrar dene   •   M: görev listesi') : 'Space: tekrar oyna', 480, 370, { size: 14, color: '#00f0ff' });
    }
    function drawList(ctx) {
      const s = S(), un = s.mUnlocked || 1, st = s.mStars || {};
      bg(ctx);
      let total = 0; for (const k in st) total += st[k];
      RG.text(ctx, 'GÖREVLER', 480, 36, { size: 30, color: '#00f0ff', glow: '#00f0ff' });
      RG.text(ctx, '★ ' + total + ' / ' + MISSIONS.length * 3 + '   •   Jeton ' + (s.coins || 0), 480, 68, { size: 14, color: '#ffe94a' });
      MISSIONS.forEach((m, i) => {
        const x = 40 + (i % 6) * 148, y = 96 + Math.floor(i / 6) * 96;
        const open = i < un, sel = i === listSel;
        if (RG.hot) RG.hot(x, y, 136, 84, RG.pickOrPress(() => listSel === i, () => { listSel = i; host.sfx('tick'); }));
        ctx.fillStyle = open ? '#120e2a' : '#0a0818'; ctx.fillRect(x, y, 136, 84);
        ctx.strokeStyle = sel ? '#fff' : open ? '#3a6aff' : '#221d44'; ctx.lineWidth = sel ? 3 : 1.5; ctx.strokeRect(x, y, 136, 84);
        RG.text(ctx, open ? (i + 1) + '. ' + m.name : '🔒 ' + (i + 1), x + 68, y + 20, { size: 11, color: open ? '#fff' : '#4a4570' });
        if (open) RG.text(ctx, missionText(m), x + 68, y + 44, { size: 9, color: '#8f87bd', shadow: false });
        const n = st[i] || 0;
        RG.text(ctx, '★'.repeat(n) + '☆'.repeat(3 - n), x + 68, y + 66, { size: 16, color: n ? '#ffe94a' : '#3a3560', shadow: false });
      });
      const m = MISSIONS[listSel];
      RG.text(ctx, (listSel + 1) + '. ' + m.name + ': ' + missionText(m) + '  •  Başlangıç seviyesi ' + m.lv, 480, H - 44, { size: 14, color: '#00f0ff' });
      RG.text(ctx, 'Oklar: seç   •   Space / Enter: başla', 480, H - 18, { size: 12, color: '#8f87bd' });
    }
    function drawThemes(ctx) {
      const s = S(), owned = s.owned || ['neon'];
      bg(ctx);
      RG.text(ctx, 'BLOK TEMALARI', 480, 40, { size: 30, color: '#ffcf3a', glow: '#ffcf3a' });
      RG.text(ctx, 'Jeton: ' + (s.coins || 0) + '  (satır, dörtlü, altın blok ve görev yıldızlarıyla kazanılır)', 480, 72, { size: 13, color: '#8f87bd' });
      THEMES.forEach((T, i) => {
        const x = 60 + (i % 3) * 290, y = 100 + Math.floor(i / 3) * 200;
        const sel = i === themeSel, has = owned.indexOf(T.id) >= 0, on = theme === T.id;
        if (RG.hot) RG.hot(x, y, 260, 180, RG.pickOrPress(() => themeSel === i, () => { themeSel = i; host.sfx('tick'); }));
        ctx.fillStyle = '#0f0c22'; ctx.fillRect(x, y, 260, 180);
        ctx.strokeStyle = sel ? '#fff' : on ? '#39ff88' : '#2a2550'; ctx.lineWidth = sel ? 3 : 2; ctx.strokeRect(x, y, 260, 180);
        const keys = ['I', 'T', 'S', 'Z', 'L', 'O', 'J'];
        keys.forEach((k, j) => drawCell(ctx, x + 25 + j * 30, y + 40, 28, COLORS[k], T.id, time, j === 2 ? 'g' : j === 5 ? 'b' : 'n'));
        for (let j = 0; j < 7; j++) drawCell(ctx, x + 25 + j * 30, y + 72, 28, COLORS[keys[(j + 3) % 7]], T.id, time);
        RG.text(ctx, T.name, x + 130, y + 130, { size: 17, color: '#fff' });
        RG.text(ctx, on ? '✔ KULLANILIYOR' : has ? 'Sahipsin • Space: kullan' : T.cost + ' jeton • Space: satın al', x + 130, y + 156, { size: 11, color: on ? '#39ff88' : has ? '#8f87bd' : (s.coins || 0) >= T.cost ? '#ffcf3a' : '#ff6a6a', shadow: false });
      });
      RG.text(ctx, 'Oklar: seç   •   Space: satın al / kullan', 480, H - 18, { size: 12, color: '#8f87bd' });
    }

    return { update, draw, destroy() {} };
  }

  Portal.register('blok-dusurme', {
    controls: [['← →', 'Hareket'], ['↓', 'Yumuşak düşüş'], ['Space', 'Sert düşüş'], ['↑ / X  Z', 'Döndür'], ['C', 'Sakla'], ['E', 'Güç']],
    touch: () => ({
      tap: 'Enter',
      left: [[{ k: 'KeyC', l: 'SAKLA', c: '#8f87bd' }, { k: 'KeyE', l: 'GÜÇ', c: '#ff2bd6' }], [{ k: 'ArrowLeft', l: '◀' }, { k: 'ArrowDown', l: '▼' }, { k: 'ArrowRight', l: '▶' }]],
      right: [[{ k: 'KeyZ', l: '↺' }, { k: 'ArrowUp', l: '↻' }], [{ k: 'Space', l: 'DÜŞÜR', big: true, c: '#00f0ff' }]],
    }),
    modes(save) {
      let st = 0; for (const k in save.mStars || {}) st += save.mStars[k];
      return [
        { id: 'maraton', label: 'Maraton', sub: 'Her 10 satırda hızlanır • Rekor ' + (save.best || 0) },
        { id: 'gorev', label: 'Görevler', sub: '24 görev • ★ ' + st + '/72' },
        { id: 'sprint', label: '40 Satır Sprint', sub: save.sprint ? 'Rekor ' + save.sprint.toFixed(1) + ' sn' : 'En hızlı 40 satır' },
        { id: 'ultra', label: '2 Dakika Skor', sub: 'Rekor ' + (save.ultra || 0) },
        { id: 'tema', label: 'Temalar', sub: 'Jeton: ' + (save.coins || 0) },
      ];
    },
    stat(save) {
      let st = 0; for (const k in save.mStars || {}) st += save.mStars[k];
      return save.best || st ? 'Rekor ' + (save.best || 0) + ' • ★ ' + st + '/72' : '';
    },
    cover, create,
  });
})();
