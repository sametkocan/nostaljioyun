/* ==========================================================
   YERÇEKİMİ KOŞUCUSU  (tek tuşla yerçekimi çevir)
   1P: Space  •  2P: W / ↑  •  4P: Q / P / C / M
   ========================================================== */
(function () {
  'use strict';
  const TOP = 70, BOT = 470, PW = 22, PH = 30, G = 2700;
  const PLAYER_DEFS = {
    '1p': [{ key: 'Space', label: 'Space', color: '#ff2bd6' }],
    '2p': [{ key: 'KeyW', label: 'W', color: '#ff2bd6' }, { key: 'ArrowUp', label: '↑', color: '#00f0ff' }],
    '4p': [
      { key: 'KeyQ', label: 'Q', color: '#ff2bd6' }, { key: 'KeyP', label: 'P', color: '#00f0ff' },
      { key: 'KeyC', label: 'C', color: '#39ff88' }, { key: 'KeyM', label: 'M', color: '#ffe94a' },
    ],
  };

  function drawRunner(ctx, x, y, color, up, t, label) {
    ctx.save();
    ctx.translate(x + PW / 2, y + PH / 2);
    if (up) ctx.scale(1, -1);
    ctx.shadowColor = color; ctx.shadowBlur = 12;
    ctx.fillStyle = color;
    ctx.fillRect(-9, -15, 18, 16);           // gövde+kafa
    const s = Math.sin(t * 22) * 5;
    ctx.fillRect(-7 + s * 0.5, 1, 5, 14);    // bacaklar
    ctx.fillRect(2 - s * 0.5, 1, 5, 14);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#05030f';
    ctx.fillRect(1, -11, 7, 4);              // vizör
    ctx.fillStyle = '#fff'; ctx.fillRect(5, -11, 2, 2);
    ctx.restore();
    if (label) RG.text(ctx, label, x + PW / 2, up ? y + PH + 12 : y - 10, { size: 11, color, shadow: false });
  }

  function cover(ctx, w, h, t) {
    ctx.save(); ctx.scale(w / 320, h / 200);
    ctx.fillStyle = '#0a0418'; ctx.fillRect(0, 0, 320, 200);
    for (let i = 0; i < 30; i++) { ctx.fillStyle = 'rgba(255,255,255,' + (0.2 + (i % 3) * 0.2) + ')'; ctx.fillRect((i * 67 - t * 60 * (1 + i % 3)) % 320 + 320 * (((i * 67 - t * 60 * (1 + i % 3)) % 320) < 0), (i * 37) % 200, 2, 2); }
    ctx.fillStyle = '#ff2bd6'; ctx.shadowColor = '#ff2bd6'; ctx.shadowBlur = 10;
    ctx.fillRect(0, 165, 130, 6); ctx.fillRect(190, 165, 130, 6);
    ctx.fillRect(60, 30, 200, 6);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ff2b4d'; ctx.fillRect(250, 36, 4, 60);
    ctx.save(); ctx.scale(1.2, 1.2);
    const k = (Math.sin(t * 2) + 1) / 2;
    drawRunner(ctx, 70, 108, '#00f0ff', false, t);
    drawRunner(ctx, 120, 30 + 0, '#ff2bd6', true, t);
    ctx.restore();
    void k;
    RG.text(ctx, 'YERÇEKİMİ', 160, 100, { size: 26, color: '#fff', glow: '#ff2bd6' });
    RG.text(ctx, 'KOŞUCUSU', 160, 128, { size: 18, color: '#00f0ff', glow: '#00f0ff' });
    ctx.restore();
  }

  function create(host) {
    const mode = host.mode || '1p';
    const defs = PLAYER_DEFS[mode];
    const multi = defs.length > 1;
    const sv = host.load();
    const parts = new RG.Particles();
    let rects = [], lasers = [], genX = 0, camX = 0, speed = 330, elapsed = 0;
    let countdown = 3, over = false, overT = 0, winner = null, saved = false, newRecord = false;
    const stars = Array.from({ length: 70 }, () => ({ x: Math.random() * 960, y: RG.rand(TOP, BOT), z: RG.rand(0.1, 0.6) }));

    const players = defs.map((d, i) => ({
      ...d, idx: i, x: 260 - i * 26, y: BOT - PH - i * 0, vy: 0, dir: 1, ground: true, alive: true, coyote: 0, dist: 0, deathT: 0,
    }));

    /* ---------- Parça üretimi ---------- */
    function addFloor(x, w) { rects.push({ x, y: BOT, w, h: 540 - BOT + 40, kind: 'floor' }); }
    function addCeil(x, w) { rects.push({ x, y: -40, w, h: TOP + 40, kind: 'ceil' }); }
    function both(w) { addFloor(genX, w); addCeil(genX, w); genX += w; }
    function gen() {
      const d = RG.clamp((genX - 1500) / 22000, 0, 1); // zorluk 0..1
      const r = Math.random();
      // her özel parçadan önce güvenli bölge
      both(RG.rand(170, 320) * (1 - d * 0.35));
      if (r < 0.25) {
        // zemin boşluğu (tavana geç)
        const w = RG.rand(180, 300) + d * 260;
        addCeil(genX, w); genX += w;
      } else if (r < 0.5) {
        // tavan boşluğu (zemine geç)
        const w = RG.rand(180, 300) + d * 260;
        addFloor(genX, w); genX += w;
      } else if (r < 0.62 && d > 0.1) {
        // zikzak
        const w1 = RG.rand(220, 320), w2 = RG.rand(220, 320);
        if (Math.random() < 0.5) { addCeil(genX, w1); genX += w1; addFloor(genX, w2); genX += w2; }
        else { addFloor(genX, w1); genX += w1; addCeil(genX, w2); genX += w2; }
      } else if (r < 0.82) {
        // yarım lazer
        const w = RG.rand(300, 420);
        const top = Math.random() < 0.5;
        const blink = d > 0.25 && Math.random() < 0.4;
        lasers.push({ x: genX + w / 2, y1: top ? TOP : 270, y2: top ? 270 : BOT, blink, phase: Math.random() * 2 });
        both(w);
      } else {
        // engel bloğu
        const w = RG.rand(320, 440);
        const fromFloor = Math.random() < 0.5, ph = RG.rand(130, 200), pw = RG.rand(40, 70);
        both(w);
        rects.push({ x: genX - w / 2 - pw / 2, y: fromFloor ? BOT - ph : TOP, w: pw, h: ph, kind: 'block' });
      }
    }
    both(1100);
    while (genX < 2400) gen();

    function solidHits(p) {
      const out = [];
      for (const r of rects) if (p.x < r.x + r.w && p.x + PW > r.x && p.y < r.y + r.h && p.y + PH > r.y) out.push(r);
      return out;
    }
    function kill(p) {
      if (!p.alive) return;
      p.alive = false; p.deathT = elapsed;
      parts.burst(Math.max(10, p.x - camX + PW / 2), RG.clamp(p.y + PH / 2, 20, 520), { n: 40, color: [p.color, '#fff'], speed: 320, life: 0.8, size: 5 });
      host.sfx('explosion');
    }

    function update(dt) {
      parts.update(dt);
      if (countdown > 0) {
        const prev = Math.ceil(countdown);
        countdown -= dt;
        if (Math.ceil(countdown) !== prev) host.sfx(countdown > 0 ? 'tick' : 'powerup');
        return;
      }
      if (over) {
        overT += dt;
        if (overT > 1.2 && (host.hit('Space') || host.hit('Enter'))) host.setMode(mode);
        return;
      }
      elapsed += dt;
      speed = Math.min(700, 330 + elapsed * 8);
      camX += speed * dt;
      while (genX < camX + 1400) gen();
      rects = rects.filter((r) => r.x + r.w > camX - 200);
      lasers = lasers.filter((l) => l.x > camX - 100);

      for (const p of players) {
        if (!p.alive) continue;
        p.coyote = p.ground ? 0.1 : p.coyote - dt;
        if (host.hit(p.key) && p.coyote > 0) {
          p.dir *= -1; p.ground = false; p.coyote = 0; p.vy = p.dir * 120;
          host.sfx('flip');
          parts.burst(p.x - camX + PW / 2, p.dir > 0 ? p.y : p.y + PH, { n: 8, color: p.color, speed: 120, life: 0.3 });
        }
        // yatay: sabit konuma doğru koş
        const anchor = camX + 300 - p.idx * 24;
        const vx = speed + RG.clamp((anchor - p.x) * 3, -150, 260);
        p.x += vx * dt;
        for (const r of solidHits(p)) if (vx > 0) p.x = Math.min(p.x, r.x - PW);
        // dikey
        p.vy = RG.clamp(p.vy + G * p.dir * dt, -1000, 1000);
        p.y += p.vy * dt;
        p.ground = false;
        for (const r of solidHits(p)) {
          if (p.vy > 0) { p.y = r.y - PH; if (p.dir > 0) p.ground = true; }
          else { p.y = r.y + r.h; if (p.dir < 0) p.ground = true; }
          p.vy = 0;
        }
        // lazer
        for (const l of lasers) {
          const on = !l.blink || ((elapsed + l.phase) % 2.2) < 1.2;
          if (on && p.x + PW > l.x - 3 && p.x < l.x + 3 && p.y + PH > l.y1 && p.y < l.y2) kill(p);
        }
        if (p.x - camX < -PW - 4 || p.y > 560 || p.y < -60) kill(p);
        if (p.alive) p.dist = Math.floor((p.x - 260) / 40);
      }

      const alive = players.filter((p) => p.alive);
      if ((!multi && alive.length === 0) || (multi && alive.length <= 1)) {
        if (multi && alive.length === 1 && !over) { winner = alive[0]; host.sfx('win'); }
        over = true; overT = 0;
        if (!multi && !saved) {
          saved = true;
          const d = players[0].dist;
          if (d > (sv.best || 0)) { newRecord = true; host.save({ best: d }); }
          host.sfx(newRecord ? 'win' : 'lose');
        }
        if (multi) { const s = host.load(); host.save({ multiGames: (s.multiGames || 0) + 1 }); }
      }
    }

    function draw(ctx) {
      const t = performance.now() / 1000;
      const g = ctx.createLinearGradient(0, 0, 0, 540);
      g.addColorStop(0, '#12052b'); g.addColorStop(0.5, '#05030f'); g.addColorStop(1, '#12052b');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 960, 540);
      for (const s of stars) {
        const x = ((s.x - camX * s.z) % 960 + 960) % 960;
        ctx.fillStyle = 'rgba(255,255,255,' + s.z + ')'; ctx.fillRect(x, s.y, 2, 2);
      }
      // hız çizgileri
      ctx.strokeStyle = 'rgba(255,43,214,.08)'; ctx.lineWidth = 1;
      for (let i = 0; i < 12; i++) { const x = ((i * 97 - camX * 1.4) % 960 + 960) % 960; ctx.beginPath(); ctx.moveTo(x, 120 + i * 25); ctx.lineTo(x + 60, 120 + i * 25); ctx.stroke(); }

      // zemin / tavan / bloklar
      for (const r of rects) {
        const x = r.x - camX;
        if (x > 960 || x + r.w < 0) continue;
        ctx.fillStyle = r.kind === 'block' ? '#2a0d3d' : '#160a33';
        ctx.fillRect(x, r.y, r.w, r.h);
        ctx.save();
        ctx.fillStyle = r.kind === 'block' ? '#ff2bd6' : '#00f0ff';
        ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 12;
        if (r.kind === 'floor') ctx.fillRect(x, r.y, r.w, 3);
        else if (r.kind === 'ceil') ctx.fillRect(x, r.y + r.h - 3, r.w, 3);
        else { ctx.strokeStyle = '#ff2bd6'; ctx.lineWidth = 2; ctx.strokeRect(x + 1, r.y + 1, r.w - 2, r.h - 2); }
        ctx.restore();
        // dikey kenar çizgisi
        ctx.fillStyle = 'rgba(0,240,255,.35)';
        if (r.kind !== 'block') { ctx.fillRect(x, r.y, 2, r.h); ctx.fillRect(x + r.w - 2, r.y, 2, r.h); }
      }
      // lazerler
      for (const l of lasers) {
        const x = l.x - camX;
        if (x < -10 || x > 970) continue;
        const on = !l.blink || ((elapsed + l.phase) % 2.2) < 1.2;
        ctx.save();
        ctx.fillStyle = '#555'; ctx.fillRect(x - 7, l.y1 === TOP ? TOP : l.y2 - 8, 14, 8); ctx.fillRect(x - 7, l.y1 === TOP ? l.y2 - 8 : l.y1, 14, 8);
        if (on) {
          ctx.strokeStyle = '#ff2b4d'; ctx.shadowColor = '#ff2b4d'; ctx.shadowBlur = 18; ctx.lineWidth = 4 + Math.sin(t * 40) * 1.5;
          ctx.beginPath(); ctx.moveTo(x, l.y1); ctx.lineTo(x, l.y2); ctx.stroke();
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.shadowBlur = 0; ctx.stroke();
        } else {
          ctx.strokeStyle = 'rgba(255,43,77,.25)'; ctx.setLineDash([4, 6]); ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(x, l.y1); ctx.lineTo(x, l.y2); ctx.stroke();
        }
        ctx.restore();
      }
      // oyuncular
      for (const p of players) if (p.alive) drawRunner(ctx, p.x - camX, p.y, p.color, p.dir < 0, t, multi ? p.label : null);
      parts.draw(ctx);

      // HUD
      if (!multi) {
        RG.text(ctx, players[0].dist + ' m', 480, 30, { size: 26, color: '#fff', glow: '#ff2bd6' });
        RG.text(ctx, 'REKOR ' + Math.max(sv.best || 0, players[0].dist) + ' m', 940, 30, { size: 13, color: '#ffe94a', align: 'right' });
      } else {
        players.forEach((p, i) => {
          RG.text(ctx, '[' + p.label + '] ' + (p.alive ? p.dist + ' m' : 'ELENDİ'), 20 + i * 200, 30, { size: 14, align: 'left', color: p.alive ? p.color : '#555' });
        });
      }
      RG.text(ctx, 'HIZ ' + Math.round(speed / 10), 940, 510, { size: 11, color: '#8f87bd', align: 'right', shadow: false });
      if (countdown > 0) {
        RG.text(ctx, String(Math.ceil(countdown)), 480, 250, { size: 90, color: '#fff', glow: '#ff2bd6' });
        RG.text(ctx, multi ? defs.map((d) => d.label).join(' / ') + ' tuşlarıyla yerçekimini çevir' : 'SPACE ile yerçekimini çevir', 480, 330, { size: 16, color: '#00f0ff' });
      }
      if (over && overT > 0.5) {
        ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(0, 180, 960, 190);
        if (multi) {
          RG.text(ctx, winner ? '[' + winner.label + '] KAZANDI!' : 'BERABERE!', 480, 235, { size: 46, color: winner ? winner.color : '#fff', glow: winner ? winner.color : '#fff' });
          RG.text(ctx, players.map((p) => p.label + ': ' + p.dist + 'm').join('   '), 480, 290, { size: 16, color: '#fff' });
        } else {
          RG.text(ctx, newRecord ? 'YENİ REKOR!' : 'DÜŞTÜN!', 480, 235, { size: 46, color: newRecord ? '#ffe94a' : '#ff2b4d', glow: newRecord ? '#ffe94a' : '#ff2b4d' });
          RG.text(ctx, 'Mesafe: ' + players[0].dist + ' m    Rekor: ' + Math.max(sv.best || 0, players[0].dist) + ' m', 480, 290, { size: 18, color: '#fff' });
        }
        if (overT > 1.2) RG.text(ctx, 'Space / Enter: Tekrar koş', 480, 335, { size: 14, color: '#00f0ff' });
      }
    }
    return { update, draw };
  }

  Portal.register('yercekimi-kosucusu', {
    controls: [['Space', '1P'], ['W / ↑', '2P'], ['Q P C M', '4P']],
    modes: [
      { id: '1p', label: '1 Oyuncu', sub: 'Space • En uzağa koş' },
      { id: '2p', label: '2 Oyuncu', sub: 'W ve ↑ • Son kalan kazanır' },
      { id: '4p', label: '4 Oyuncu', sub: 'Q / P / C / M • Parti modu' },
    ],
    stat(s) { return s.best ? 'Rekor: ' + s.best + ' m' : ''; },
    cover, create,
  });
})();
