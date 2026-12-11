/* ==========================================================
   MAYIN TARLASI  (1P mantık bulmacası)
   - Sol tık: aç  •  Sağ tık: bayrak  •  Açık sayıya tık: çevresini aç
   - Klavye: oklar imleç, Space aç, F bayrak
   - Dokunmatik: dokun aç, basılı tut bayrak, BAYRAK düğmesi bayrak modu
   - İlk tık her zaman güvenli, boş alanlar zincirleme açılır.
   - Kolay 9x9, Orta 16x16, Zor 30x16 (en iyi süreler).
   - Macera: 12 bölüm; Radar (Q), İpucu (E), Kalkan; hazine
     sandıkları, süre sınırlı bölümler, yıldızlar.
   ========================================================== */
(function () {
  'use strict';
  const W = 960, H = 540;
  const NUMC = ['', '#00c8ff', '#39ff88', '#ff3b5a', '#b26bff', '#ff8a1f', '#00f0ff', '#ff2bd6', '#ffffff'];
  const CLASSIC = { kolay: [9, 9, 10], orta: [16, 16, 40], zor: [30, 16, 99] };
  const ADV = [
    { c: 8, r: 8, m: 8, par: 40, name: 'Çayır' },
    { c: 9, r: 9, m: 12, par: 60, name: 'Bahçe' },
    { c: 10, r: 10, m: 16, par: 80, name: 'Hazine Koyu', tr: 4 },
    { c: 12, r: 10, m: 22, par: 100, name: 'Kumul' },
    { c: 12, r: 12, m: 28, par: 130, name: 'Kayalık', tl: 240 },
    { c: 14, r: 12, m: 34, par: 160, name: 'Buz Gölü', tr: 5 },
    { c: 16, r: 12, m: 40, par: 190, name: 'Bataklık' },
    { c: 16, r: 14, m: 48, par: 220, name: 'Volkan Eteği', tl: 330 },
    { c: 18, r: 14, m: 56, par: 260, name: 'Kristal Mağara', tr: 6 },
    { c: 20, r: 14, m: 66, par: 300, name: 'Çöl Fırtınası', tl: 420 },
    { c: 24, r: 15, m: 82, par: 380, name: 'Terk Edilmiş Üs', tr: 8 },
    { c: 30, r: 16, m: 99, par: 480, name: 'Son Cephe', tl: 720 },
  ];

  function cover(ctx, w, h, t) {
    ctx.save(); ctx.scale(w / 320, h / 200);
    ctx.fillStyle = '#0a0a18'; ctx.fillRect(0, 0, 320, 200);
    const s = 22, ox = 72, oy = 40;
    const map = ['11211.', '1M2M1.', '11211.', '..1F1.', '..111.', '......'];
    for (let r = 0; r < 6; r++) for (let c = 0; c < 8; c++) {
      const ch = (map[r] || '')[c] || '#';
      const x = ox + c * s, y = oy + r * s * 0.68 + 10;
      void y;
    }
    for (let r = 0; r < 6; r++) for (let c = 0; c < 8; c++) {
      const ch = c < 6 ? map[r][c] : '#';
      const x = ox + c * s, y = oy + r * s;
      if (y > 180) continue;
      const open = ch !== '#' && ch !== 'F' && !(ch === 'M' && Math.sin(t * 3) < 0.3);
      ctx.fillStyle = open ? '#141230' : '#2a2660'; ctx.fillRect(x + 1, y + 1, s - 2, s - 2);
      if (!open) { ctx.fillStyle = 'rgba(255,255,255,.15)'; ctx.fillRect(x + 2, y + 2, s - 4, 3); }
      if (ch === 'F') RG.text(ctx, '⚑', x + s / 2, y + s / 2 + 1, { size: 13, color: '#ff3b5a', shadow: false });
      if (open && /[1-8]/.test(ch)) RG.text(ctx, ch, x + s / 2, y + s / 2 + 1, { size: 13, color: NUMC[+ch], shadow: false });
      if (open && ch === 'M') { ctx.fillStyle = '#ff3b3b'; ctx.beginPath(); ctx.arc(x + s / 2, y + s / 2, 6, 0, 7); ctx.fill(); }
    }
    RG.text(ctx, 'MAYIN TARLASI', 160, 22, { size: 24, color: '#ff3b5a', glow: '#ff3b5a' });
    ctx.restore();
  }

  function create(host) {
    const mode = String(host.mode || 'kolay');
    const S = () => host.load();
    const adv = mode.indexOf('macera') === 0;
    let lv = adv ? (parseInt(mode.split('-')[1], 10) || 0) : -1;
    let scene = mode === 'macera' ? 'map' : 'play';
    let mapSel = Math.min(ADV.length - 1, (S().unlocked || 1) - 1);
    const parts = new RG.Particles();
    const floats = [];
    let time = 0, shake = 0;

    let C, R, M, cs, ox, oy, cells, started, state, stateT, timer, flags, opened, cur, kb, flagMode, boomList, boomT, treasures, coinsGot;
    let items, usedItem, radarArm, radar, timeLimit, hitCell;

    // fare / dokunmatik
    const cv = host.canvas;
    const toXY = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
    let press = null, clicks = [];
    const pd = (e) => {
      const p = toXY(e);
      if (e.pointerType === 'mouse') { clicks.push({ x: p[0], y: p[1], btn: e.button }); return; }
      press = { x: p[0], y: p[1], t: performance.now(), done: false, id: e.pointerId };
    };
    const pm = (e) => { if (press && press.id === e.pointerId) { const p = toXY(e); if (Math.hypot(p[0] - press.x, p[1] - press.y) > 18) press.moved = true; } };
    const pu = (e) => {
      if (!press || press.id !== e.pointerId) return;
      if (!press.done && !press.moved) clicks.push({ x: press.x, y: press.y, btn: 0 });
      press = null;
    };
    const ctxm = (e) => e.preventDefault();
    cv.addEventListener('pointerdown', pd); cv.addEventListener('pointermove', pm); window.addEventListener('pointerup', pu); cv.addEventListener('contextmenu', ctxm);

    function setup() {
      let spec;
      if (adv) { const L = ADV[lv]; spec = [L.c, L.r, L.m]; timeLimit = L.tl || 0; }
      else { spec = CLASSIC[mode] || CLASSIC.kolay; timeLimit = 0; }
      [C, R, M] = spec;
      cs = Math.floor(Math.min(44, 880 / C, 440 / R));
      ox = Math.floor((W - C * cs) / 2); oy = 70 + Math.floor((450 - R * cs) / 2);
      cells = [];
      for (let i = 0; i < C * R; i++) cells.push({ mine: false, open: false, flag: false, n: 0, tr: false, anim: 0 });
      started = false; state = 'play'; stateT = 0; timer = 0; flags = 0; opened = 0;
      cur = [Math.floor(C / 2), Math.floor(R / 2)]; kb = false; flagMode = false;
      boomList = []; boomT = 0; treasures = 0; coinsGot = 0;
      items = adv ? { radar: 1, hint: 1, shield: 1 } : { radar: 0, hint: 0, shield: 0 };
      usedItem = false; radarArm = false; radar = null; hitCell = -1;
    }
    const idx = (c, r) => r * C + c;
    function neigh(c, r) {
      const out = [];
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const x = c + dx, y = r + dy;
        if (x >= 0 && y >= 0 && x < C && y < R) out.push([x, y]);
      }
      return out;
    }
    function plant(sc, sr) {
      const safe = new Set([idx(sc, sr)]);
      for (const [x, y] of neigh(sc, sr)) safe.add(idx(x, y));
      let k = 0;
      while (k < M) {
        const i = Math.floor(Math.random() * C * R);
        if (safe.has(i) || cells[i].mine) continue;
        cells[i].mine = true; k++;
      }
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) cells[idx(c, r)].n = neigh(c, r).filter(([x, y]) => cells[idx(x, y)].mine).length;
      if (adv && ADV[lv].tr) {
        let t = 0;
        while (t < ADV[lv].tr) {
          const i = Math.floor(Math.random() * C * R);
          if (cells[i].mine || cells[i].tr || safe.has(i)) continue;
          cells[i].tr = true; t++;
        }
      }
      started = true;
    }
    function reveal(c, r) {
      const st = [[c, r]];
      let cnt = 0;
      while (st.length) {
        const [x, y] = st.pop(), cl = cells[idx(x, y)];
        if (cl.open || cl.flag) continue;
        cl.open = true; cl.anim = 0.25 + cnt * 0.004; opened++; cnt++;
        if (cl.tr) { cl.tr = false; treasures++; coinsGot += 25; floats.push({ x: ox + x * cs + cs / 2, y: oy + y * cs, txt: '💰 +25', col: '#ffcf3a', t: 0 }); host.sfx('coin'); parts.burst(ox + x * cs + cs / 2, oy + y * cs + cs / 2, { n: 18, color: ['#ffcf3a', '#fff'], speed: 200 }); }
        if (cl.n === 0 && !cl.mine) for (const [a, b] of neigh(x, y)) if (!cells[idx(a, b)].open) st.push([a, b]);
      }
      return cnt;
    }
    function openCell(c, r) {
      const cl = cells[idx(c, r)];
      if (cl.flag) return;
      if (!started) plant(c, r);
      if (cl.open) return chord(c, r);
      if (cl.mine) return hitMine(c, r);
      const n = reveal(c, r);
      host.sfx(n > 8 ? 'whoosh' : 'click');
      checkWin();
    }
    function chord(c, r) {
      const cl = cells[idx(c, r)];
      if (!cl.n) return;
      const nb = neigh(c, r);
      const f = nb.filter(([x, y]) => cells[idx(x, y)].flag).length;
      if (f !== cl.n) { host.sfx('tick'); return; }
      for (const [x, y] of nb) {
        const o = cells[idx(x, y)];
        if (o.open || o.flag) continue;
        if (o.mine) { hitMine(x, y); if (state !== 'play') return; continue; }
        reveal(x, y);
      }
      host.sfx('click');
      checkWin();
    }
    function hitMine(c, r) {
      const cl = cells[idx(c, r)];
      const px = ox + c * cs + cs / 2, py = oy + r * cs + cs / 2;
      if (items.shield > 0) {
        items.shield--; usedItem = true;
        cl.flag = true; flags++;
        host.sfx('zap'); shake = 8;
        parts.burst(px, py, { n: 26, color: ['#b26bff', '#fff'], speed: 240 });
        floats.push({ x: px, y: py - 10, txt: 'KALKAN KORUDU!', col: '#b26bff', t: 0 });
        return;
      }
      hitCell = idx(c, r);
      cl.open = true;
      state = 'boom'; stateT = 0; host.sfx('explosion'); shake = 18;
      parts.burst(px, py, { n: 50, color: ['#ff3b3b', '#ffcf3a', '#fff'], speed: 360, life: 1 });
      boomList = [];
      for (let i = 0; i < cells.length; i++) if (cells[i].mine && i !== hitCell && !cells[i].flag) boomList.push(i);
      boomList.sort(() => Math.random() - 0.5);
      boomT = 0;
    }
    function toggleFlag(c, r) {
      const cl = cells[idx(c, r)];
      if (cl.open) return;
      cl.flag = !cl.flag; flags += cl.flag ? 1 : -1;
      host.sfx(cl.flag ? 'tick' : 'click');
    }
    function checkWin() {
      if (opened < C * R - M) return;
      state = 'win'; stateT = 0; host.sfx('win');
      for (let i = 0; i < cells.length; i++) if (cells[i].mine && !cells[i].flag) { cells[i].flag = true; flags++; }
      for (let k = 0; k < 6; k++) parts.burst(RG.rand(200, 760), RG.rand(120, 400), { n: 30, color: ['#ff2bd6', '#00f0ff', '#ffe94a', '#39ff88'], speed: 300, life: 1.2, gravity: 200 });
      const s = S(), t = Math.round(timer * 10) / 10;
      result = { time: t, rec: false, stars: 0 };
      if (adv) {
        const L = ADV[lv];
        const st = 1 + (timer <= L.par ? 1 : 0) + (!usedItem ? 1 : 0);
        const stars = Object.assign({}, s.stars || {});
        stars[lv] = Math.max(stars[lv] || 0, st);
        host.save({ stars, unlocked: Math.max(s.unlocked || 1, lv + 2), coins: (s.coins || 0) + coinsGot + 10 * st, wins: (s.wins || 0) + 1 });
        result.stars = st;
      } else {
        const k = 'best_' + mode;
        result.rec = !s[k] || t < s[k];
        const upd = { wins: (s.wins || 0) + 1, ['win_' + mode]: (s['win_' + mode] || 0) + 1 };
        if (result.rec) upd[k] = t;
        host.save(upd);
      }
    }
    let result = null;
    function lose() {
      state = 'lost'; stateT = 0; host.sfx('lose');
      const s = S();
      host.save({ losses: (s.losses || 0) + 1 });
    }
    function useHint() {
      if (items.hint <= 0 || state !== 'play') return host.sfx('hit');
      if (!started) return;
      // açık alana komşu güvenli hücre
      const cand = [];
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
        const cl = cells[idx(c, r)];
        if (cl.open || cl.mine || cl.flag) continue;
        if (neigh(c, r).some(([x, y]) => cells[idx(x, y)].open)) cand.push([c, r]);
      }
      if (!cand.length) return;
      items.hint--; usedItem = true;
      const [c, r] = RG.pick(cand);
      reveal(c, r); host.sfx('powerup');
      parts.burst(ox + c * cs + cs / 2, oy + r * cs + cs / 2, { n: 20, color: ['#39ff88', '#fff'], speed: 180 });
      checkWin();
    }

    function cellAt(x, y) {
      const c = Math.floor((x - ox) / cs), r = Math.floor((y - oy) / cs);
      if (c < 0 || r < 0 || c >= C || r >= R) return null;
      return [c, r];
    }

    if (scene === 'play') setup();

    function update(dt) {
      time += dt;
      parts.update(dt);
      if (shake > 0) shake = Math.max(0, shake - 40 * dt);
      for (let i = floats.length - 1; i >= 0; i--) { const f = floats[i]; f.t += dt; f.y -= 26 * dt; if (f.t > 1.3) floats.splice(i, 1); }
      const cl = clicks; clicks = [];
      if (scene === 'map') return updateMap(cl);
      stateT += dt;
      for (const c of cells) if (c.anim > 0) c.anim = Math.max(0, c.anim - dt);
      if (radar) { radar.t -= dt; if (radar.t <= 0) radar = null; }
      if (state === 'boom') {
        boomT += dt;
        while (boomList.length && boomT > 0.06) {
          boomT -= 0.06;
          const i = boomList.shift(); cells[i].open = true;
          const c = i % C, r = Math.floor(i / C);
          parts.burst(ox + c * cs + cs / 2, oy + r * cs + cs / 2, { n: 8, color: ['#ff3b3b', '#ffcf3a'], speed: 150 });
          host.sfx('hit'); shake = Math.max(shake, 4);
        }
        if (!boomList.length && stateT > 0.8) lose();
        return;
      }
      if (state === 'win' || state === 'lost') {
        if (stateT > 0.8 && (host.hit('Space') || host.hit('Enter') || cl.length)) {
          if (state === 'win' && adv && lv + 1 < ADV.length) { lv++; setup(); }
          else if (adv && state === 'win') { scene = 'map'; }
          else setup();
        }
        if (adv && stateT > 0.8 && host.hit('KeyM')) scene = 'map';
        return;
      }
      if (started) timer += dt;
      if (timeLimit && timer >= timeLimit) { timer = timeLimit; const any = cells.findIndex((c) => c.mine && !c.open); items.shield = 0; if (any >= 0) hitMine(any % C, Math.floor(any / C)); return; }
      // uzun basış = bayrak
      if (press && !press.done && !press.moved && performance.now() - press.t > 380) {
        press.done = true;
        const p = cellAt(press.x, press.y);
        if (p) { toggleFlag(p[0], p[1]); if (navigator.vibrate) try { navigator.vibrate(25); } catch (e) { /* yok */ } }
      }
      // klavye
      const mv = (dx, dy) => { cur[0] = RG.clamp(cur[0] + dx, 0, C - 1); cur[1] = RG.clamp(cur[1] + dy, 0, R - 1); kb = true; };
      if (host.hit('ArrowLeft') || host.hit('KeyA')) mv(-1, 0);
      if (host.hit('ArrowRight') || host.hit('KeyD')) mv(1, 0);
      if (host.hit('ArrowUp') || host.hit('KeyW')) mv(0, -1);
      if (host.hit('ArrowDown') || host.hit('KeyS')) mv(0, 1);
      if (host.hit('KeyG')) { flagMode = !flagMode; host.sfx('click'); }
      if (host.hit('KeyE')) useHint();
      if (host.hit('KeyQ') && items.radar > 0 && started) { radarArm = !radarArm; host.sfx('zap'); }
      const act = (c, r, flag) => {
        if (radarArm) {
          radarArm = false; items.radar--; usedItem = true; host.sfx('powerup');
          radar = { c, r, t: 2.5 };
          return;
        }
        if (flag) toggleFlag(c, r); else openCell(c, r);
      };
      if (kb && host.hit('Space')) act(cur[0], cur[1], flagMode);
      if (kb && host.hit('KeyF')) act(cur[0], cur[1], true);
      for (const k of cl) {
        const p = cellAt(k.x, k.y);
        if (!p) { // panel düğmeleri
          if (k.y > 14 && k.y < 54) {
            if (k.x > 560 && k.x < 660 && items.radar > 0 && started) { radarArm = !radarArm; host.sfx('zap'); }
            if (k.x > 670 && k.x < 770) useHint();
            if (k.x > 780 && k.x < 940) { flagMode = !flagMode; host.sfx('click'); }
          }
          continue;
        }
        kb = false;
        if (k.btn === 1) { chord(p[0], p[1]); continue; }
        act(p[0], p[1], k.btn === 2 || flagMode);
        if (state !== 'play') break;
      }
    }
    function updateMap(cl) {
      const s = S(), un = s.unlocked || 1;
      const mv = (d) => { mapSel = RG.clamp(mapSel + d, 0, ADV.length - 1); host.sfx('tick'); };
      if (host.hit('ArrowRight') || host.hit('KeyD')) mv(1);
      if (host.hit('ArrowLeft') || host.hit('KeyA')) mv(-1);
      if (host.hit('ArrowDown') || host.hit('KeyS')) mv(4);
      if (host.hit('ArrowUp') || host.hit('KeyW')) mv(-4);
      let go = host.hit('Space') || host.hit('Enter');
      for (const k of cl) {
        const c = Math.floor((k.x - 80) / 205), r = Math.floor((k.y - 110) / 120);
        if (c >= 0 && c < 4 && r >= 0 && r < 3) { const i = r * 4 + c; if (i === mapSel) go = true; else { mapSel = i; host.sfx('tick'); } }
      }
      if (go) { if (mapSel < un) { lv = mapSel; scene = 'play'; setup(); host.sfx('click'); } else { host.sfx('hit'); shake = 5; } }
    }

    function draw(ctx) {
      ctx.save();
      if (shake > 0) ctx.translate(RG.rand(-shake, shake) * 0.5, RG.rand(-shake, shake) * 0.5);
      const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0a0a1a'); g.addColorStop(1, '#16102a');
      ctx.fillStyle = g; ctx.fillRect(-10, -10, W + 20, H + 20);
      if (scene === 'map') drawMap(ctx); else drawPlay(ctx);
      parts.draw(ctx);
      for (const f of floats) { ctx.globalAlpha = RG.clamp(1.3 - f.t, 0, 1); RG.text(ctx, f.txt, f.x, f.y, { size: 14, color: f.col }); ctx.globalAlpha = 1; }
      ctx.restore();
    }
    function drawPlay(ctx) {
      // HUD
      ctx.fillStyle = 'rgba(5,3,15,.8)'; ctx.fillRect(0, 0, W, 64);
      const title = adv ? (lv + 1) + '. ' + ADV[lv].name : ({ kolay: 'KOLAY 9x9', orta: 'ORTA 16x16', zor: 'ZOR 30x16' })[mode];
      RG.text(ctx, title, 20, 22, { size: 16, color: '#ff3b5a', align: 'left' });
      RG.text(ctx, '💣 ' + (M - flags), 20, 46, { size: 15, color: '#fff', align: 'left' });
      const tShow = timeLimit ? Math.max(0, timeLimit - timer) : timer;
      RG.text(ctx, (timeLimit ? '⏳ ' : '⏱ ') + Math.floor(tShow / 60) + ':' + String(Math.floor(tShow % 60)).padStart(2, '0'), 150, 46, { size: 15, color: timeLimit && tShow < 30 ? '#ff3b3b' : '#00f0ff', align: 'left' });
      const best = adv ? 'Hedef ★ ' + ADV[lv].par + ' sn' : S()['best_' + mode] ? 'Rekor ' + S()['best_' + mode].toFixed(1) + ' sn' : 'Rekor -';
      RG.text(ctx, best, 290, 46, { size: 12, color: '#8f87bd', align: 'left', shadow: false });
      if (adv) RG.text(ctx, '💰 ' + coinsGot + '   🛡 ' + items.shield, 290, 22, { size: 12, color: '#ffcf3a', align: 'left', shadow: false });
      const btn = (x, w, label, on, en) => {
        ctx.fillStyle = on ? 'rgba(255,255,255,.2)' : 'rgba(255,255,255,.06)'; ctx.fillRect(x, 16, w, 36);
        ctx.strokeStyle = en ? (on ? '#fff' : '#5a5590') : '#2a2550'; ctx.lineWidth = on ? 2.5 : 1.5; ctx.strokeRect(x, 16, w, 36);
        RG.text(ctx, label, x + w / 2, 34, { size: 12, color: en ? '#fff' : '#4a4570', shadow: false });
      };
      if (adv) { btn(560, 100, '📡 RADAR ' + items.radar + ' (Q)', radarArm, items.radar > 0); btn(670, 100, '💡 İPUCU ' + items.hint + ' (E)', false, items.hint > 0); }
      btn(780, 160, flagMode ? '⚑ BAYRAK MODU AÇIK' : '⚑ Bayrak modu (G)', flagMode, true);
      // ızgara
      ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fillRect(ox - 6, oy - 6, C * cs + 12, R * cs + 12);
      ctx.strokeStyle = flagMode ? '#ff3b5a' : radarArm ? '#00f0ff' : '#3a2c74'; ctx.lineWidth = 2; ctx.strokeRect(ox - 6, oy - 6, C * cs + 12, R * cs + 12);
      const fs = Math.floor(cs * 0.55);
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
        const cl = cells[idx(c, r)], x = ox + c * cs, y = oy + r * cs;
        if (!cl.open) {
          const hov = kb && cur[0] === c && cur[1] === r;
          ctx.fillStyle = (c + r) % 2 ? '#2a2660' : '#2f2b6a'; ctx.fillRect(x + 1, y + 1, cs - 2, cs - 2);
          ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.fillRect(x + 2, y + 2, cs - 4, Math.max(2, cs * 0.12));
          ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(x + 2, y + cs - 2 - Math.max(2, cs * 0.1), cs - 4, Math.max(2, cs * 0.1));
          if (cl.flag) {
            const wrong = state === 'lost' && !cl.mine;
            ctx.fillStyle = '#ddd'; ctx.fillRect(x + cs * 0.45, y + cs * 0.2, 2, cs * 0.6);
            ctx.fillStyle = wrong ? '#888' : '#ff3b5a';
            ctx.beginPath(); ctx.moveTo(x + cs * 0.47, y + cs * 0.2); ctx.lineTo(x + cs * 0.78, y + cs * 0.33); ctx.lineTo(x + cs * 0.47, y + cs * 0.46); ctx.fill();
            if (wrong) { ctx.strokeStyle = '#ff3b3b'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + 4, y + 4); ctx.lineTo(x + cs - 4, y + cs - 4); ctx.stroke(); }
          }
          if (hov) { ctx.strokeStyle = '#ffe94a'; ctx.lineWidth = 2; ctx.strokeRect(x + 2, y + 2, cs - 4, cs - 4); }
          continue;
        }
        const k = cl.anim > 0 ? 1 - cl.anim / 0.3 : 1;
        ctx.fillStyle = idx(c, r) === hitCell ? '#6a1010' : '#141230'; ctx.fillRect(x + 1, y + 1, cs - 2, cs - 2);
        if (k < 1) { ctx.fillStyle = 'rgba(120,100,255,' + (1 - k) * 0.6 + ')'; ctx.fillRect(x + 1, y + 1, cs - 2, cs - 2); }
        if (cl.mine) {
          ctx.save(); ctx.shadowColor = '#ff3b3b'; ctx.shadowBlur = 10;
          ctx.fillStyle = '#ff3b3b'; ctx.beginPath(); ctx.arc(x + cs / 2, y + cs / 2, cs * 0.25, 0, 7); ctx.fill(); ctx.restore();
          ctx.strokeStyle = '#ff3b3b'; ctx.lineWidth = 2;
          for (let a = 0; a < 4; a++) { const an = a * Math.PI / 4; ctx.beginPath(); ctx.moveTo(x + cs / 2 + Math.cos(an) * cs * 0.38, y + cs / 2 + Math.sin(an) * cs * 0.38); ctx.lineTo(x + cs / 2 - Math.cos(an) * cs * 0.38, y + cs / 2 - Math.sin(an) * cs * 0.38); ctx.stroke(); }
          ctx.fillStyle = '#fff'; ctx.fillRect(x + cs * 0.4, y + cs * 0.38, 3, 3);
        } else if (cl.n) {
          ctx.save(); ctx.font = 'bold ' + fs + 'px ' + RG.FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.shadowColor = NUMC[cl.n]; ctx.shadowBlur = 8; ctx.fillStyle = NUMC[cl.n]; ctx.fillText(String(cl.n), x + cs / 2, y + cs / 2 + 1); ctx.restore();
        }
      }
      if (radar) {
        for (const [c, r] of [[radar.c, radar.r]].concat(neigh(radar.c, radar.r))) {
          const cl = cells[idx(c, r)], x = ox + c * cs, y = oy + r * cs;
          ctx.strokeStyle = 'rgba(0,240,255,' + Math.min(1, radar.t) + ')'; ctx.lineWidth = 2; ctx.strokeRect(x + 2, y + 2, cs - 4, cs - 4);
          if (cl.mine && !cl.open) { ctx.fillStyle = 'rgba(255,59,59,' + Math.min(0.8, radar.t) + ')'; ctx.beginPath(); ctx.arc(x + cs / 2, y + cs / 2, cs * 0.2, 0, 7); ctx.fill(); }
        }
      }
      if (!started && state === 'play') RG.text(ctx, adv && ADV[lv].tr ? 'Bu bölümde ' + ADV[lv].tr + ' hazine sandığı gizli!' : 'İlk tık her zaman güvenli', 480, H - 14, { size: 13, color: '#8f87bd' });
      else if (radarArm) RG.text(ctx, 'RADAR: taramak istediğin hücreye tıkla (3x3)', 480, H - 14, { size: 13, color: '#00f0ff' });
      if (state === 'win' || state === 'lost') {
        ctx.fillStyle = 'rgba(0,0,0,' + Math.min(0.7, stateT * 2) + ')'; ctx.fillRect(0, 170, W, 190);
        const win = state === 'win';
        RG.text(ctx, win ? 'TARLA TEMİZLENDİ!' : 'BOOM!', 480, 210, { size: 40, color: win ? '#39ff88' : '#ff3b3b', glow: win ? '#39ff88' : '#ff3b3b' });
        if (win && adv) {
          for (let i = 0; i < 3; i++) { const on = i < result.stars && stateT > 0.3 + i * 0.25; RG.text(ctx, '★', 400 + i * 80, 262, { size: 44, color: on ? '#ffe94a' : '#3a3560', glow: on ? '#ffe94a' : null }); }
          RG.text(ctx, 'Süre ' + Math.floor(timer) + ' sn (★ ≤ ' + ADV[lv].par + ')   •   ' + (usedItem ? 'Güç kullanıldı' : '★ Güç kullanmadan') + '   •   💰 +' + (coinsGot + 10 * result.stars), 480, 302, { size: 13, color: '#fff' });
        } else if (win) RG.text(ctx, 'Süre ' + result.time.toFixed(1) + ' sn' + (result.rec ? '   •   YENİ REKOR!' : ''), 480, 262, { size: 18, color: result.rec ? '#ffe94a' : '#fff' });
        else RG.text(ctx, 'Açılan güvenli kare: ' + opened + ' / ' + (C * R - M), 480, 262, { size: 16, color: '#fff' });
        if (stateT > 0.8) RG.text(ctx, adv ? (win ? 'Space / tık: sonraki bölüm   •   M: harita' : 'Space / tık: tekrar dene   •   M: harita') : 'Space / tık: yeni oyun', 480, 336, { size: 14, color: '#00f0ff' });
      }
    }
    function drawMap(ctx) {
      const s = S(), un = s.unlocked || 1, st = s.stars || {};
      let total = 0; for (const k in st) total += st[k];
      RG.text(ctx, 'MAYIN MACERASI', 480, 40, { size: 28, color: '#ff3b5a', glow: '#ff3b5a' });
      RG.text(ctx, '★ ' + total + ' / 36   •   💰 ' + (s.coins || 0) + '   •   Kazanılan oyun ' + (s.wins || 0), 480, 74, { size: 13, color: '#ffe94a' });
      ADV.forEach((L, i) => {
        const x = 80 + (i % 4) * 205, y = 110 + Math.floor(i / 4) * 120, open = i < un, sel = i === mapSel;
        ctx.fillStyle = open ? '#16132e' : '#0c0a1c'; ctx.fillRect(x, y, 190, 106);
        ctx.strokeStyle = sel ? '#fff' : open ? '#ff3b5a' : '#2a2550'; ctx.lineWidth = sel ? 3 : 1.5; ctx.strokeRect(x, y, 190, 106);
        RG.text(ctx, open ? (i + 1) + '. ' + L.name : '🔒 ' + (i + 1), x + 95, y + 22, { size: 14, color: open ? '#fff' : '#4a4570' });
        if (open) {
          RG.text(ctx, L.c + 'x' + L.r + ' • ' + L.m + ' mayın', x + 95, y + 46, { size: 11, color: '#8f87bd', shadow: false });
          RG.text(ctx, L.tr ? '💰 ' + L.tr + ' hazine' : L.tl ? '⏳ ' + Math.floor(L.tl / 60) + ' dk sınır' : 'Klasik', x + 95, y + 64, { size: 11, color: L.tr ? '#ffcf3a' : L.tl ? '#ff8a1f' : '#5a5590', shadow: false });
          const n = st[i] || 0;
          RG.text(ctx, '★'.repeat(n) + '☆'.repeat(3 - n), x + 95, y + 88, { size: 16, color: n ? '#ffe94a' : '#3a3560', shadow: false });
        }
      });
      RG.text(ctx, 'Her bölümde 1 Radar, 1 İpucu, 1 Kalkan • Kullanmazsan ★ • Oklar / tık: seç • Space: başla', 480, H - 18, { size: 12, color: '#8f87bd' });
    }

    return {
      update, draw,
      destroy() { cv.removeEventListener('pointerdown', pd); cv.removeEventListener('pointermove', pm); window.removeEventListener('pointerup', pu); cv.removeEventListener('contextmenu', ctxm); },
    };
  }

  Portal.register('mayin-tarlasi', {
    controls: [['Sol tık', 'Aç'], ['Sağ tık', 'Bayrak'], ['Oklar + Space / F', 'Klavye'], ['Q / E', 'Radar / İpucu']],
    touch: (mode) => ({
      tap: false,
      left: [[{ dpad: ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'] }]],
      // Radar / İpucu sadece Macera'da var; klasik modlarda sadece bayrak
      right: [mode === 'macera'
        ? [{ k: 'KeyG', l: '⚑', c: '#ff3b5a' }, { k: 'KeyQ', l: '📡', c: '#00f0ff' }, { k: 'KeyE', l: '💡', c: '#39ff88' }]
        : [{ k: 'KeyG', l: '⚑', c: '#ff3b5a' }], [{ k: 'Space', l: 'AÇ', big: true, c: '#ffe94a' }]],
    }),
    modes(save) {
      const t = (k) => (save['best_' + k] ? 'Rekor ' + save['best_' + k].toFixed(1) + ' sn' : 'Rekor yok');
      let st = 0; for (const k in save.stars || {}) st += save.stars[k];
      return [
        { id: 'kolay', label: 'Kolay 9x9', sub: '10 mayın • ' + t('kolay') },
        { id: 'orta', label: 'Orta 16x16', sub: '40 mayın • ' + t('orta') },
        { id: 'zor', label: 'Zor 30x16', sub: '99 mayın • ' + t('zor'), devices: 'tablet-pc' },
        { id: 'macera', label: 'Macera', sub: '12 bölüm • ★ ' + st + '/36' },
      ];
    },
    stat(save) { return save.wins ? save.wins + ' zafer' + (save.best_kolay ? ' • Kolay ' + save.best_kolay.toFixed(1) + ' sn' : '') : ''; },
    cover, create,
  });
})();
