/* ==========================================================
   KALE SAVUNMA İKİLİSİ  (2 kişilik co-op aksiyon)
   ŞÖVALYE (WASD + Space): kapının önünde savaşır. A/D yürü, W zıpla, S kalkan, Space kılıç (3'lü kombo).
   OKÇU (Oklar + Enter): surun üstünde. ↑/↓ nişan, ←/→ sur boyunca yürü, Enter basılı tut-bırak: güçlü atış.
   Sağdan goblin, kalkanlı goblin, bombacı, kurt binici, yarasa, dev ve boss dalgaları gelir.
   Kapı yıkılırsa kale düşer. Dalga aralarında altınla yükseltme alınır.
   Tek kişi: Tab ile kahraman değiştir, diğerini bot yönetir.
   5 kale x 10 dalga (her kalenin sonunda boss) + Sonsuz mod.
   ========================================================== */
(function () {
  'use strict';
  const W = 960, H = 540, GY = 452, GATE = 178;
  const CASTLES = [
    { n: 'Yeşil Vadi', sky: ['#3a6aa8', '#a8d0e8'], hill: '#3a7a3a', ground: '#4a8a3a', boss: 'ogre', mul: 1 },
    { n: 'Sisli Bataklık', sky: ['#2a3a3a', '#6a8a7a'], hill: '#2a4a3a', ground: '#3a5a3a', boss: 'necro', mul: 1.2 },
    { n: 'Karlı Geçit', sky: ['#5a7aa8', '#d8e8f8'], hill: '#c8d8e8', ground: '#e8f0f8', boss: 'ogre', mul: 1.4 },
    { n: 'Kızıl Çöl', sky: ['#a85a3a', '#f0c080'], hill: '#c08050', ground: '#d8a060', boss: 'necro', mul: 1.6 },
    { n: 'Ejder Dağı', sky: ['#1a0a1a', '#6a2a2a'], hill: '#3a1a1a', ground: '#4a2a22', boss: 'dragon', mul: 1.8 },
  ];
  const EN = {
    goblin: { w: 26, h: 36, hp: 3, spd: 62, dmg: 1, gold: 3, col: '#5aa83a' },
    archer: { w: 26, h: 36, hp: 3, spd: 55, dmg: 1, gold: 5, col: '#7a9a3a' },
    shield: { w: 30, h: 40, hp: 6, spd: 48, dmg: 1, gold: 6, col: '#4a8a5a' },
    bomber: { w: 26, h: 34, hp: 2, spd: 95, dmg: 6, gold: 5, col: '#a8a83a' },
    wolf: { w: 46, h: 34, hp: 4, spd: 130, dmg: 1, gold: 6, col: '#7a6a5a' },
    bat: { w: 30, h: 18, hp: 2, spd: 90, dmg: 1, gold: 4, col: '#6a3a8a', fly: true },
    troll: { w: 56, h: 76, hp: 32, spd: 30, dmg: 3, gold: 25, col: '#6a7a8a' },
    skel: { w: 24, h: 38, hp: 2, spd: 70, dmg: 1, gold: 1, col: '#d8d0b8' },
    ogre: { w: 86, h: 112, hp: 160, spd: 26, dmg: 4, gold: 120, col: '#8a6a4a', boss: true },
    necro: { w: 36, h: 64, hp: 120, spd: 40, dmg: 2, gold: 120, col: '#5a2a8a', boss: true },
    dragon: { w: 120, h: 70, hp: 200, spd: 60, dmg: 3, gold: 200, col: '#a82a2a', boss: true, fly: true },
  };
  const SHOP = [
    { k: 'sword', n: 'Keskin Kılıç', d: 'Şövalye hasarı +%30', base: 30, max: 5 },
    { k: 'armor', n: 'Zırh', d: 'Şövalye canı +3', base: 25, max: 5 },
    { k: 'bow', n: 'Usta Yay', d: 'Ok hasarı +%30', base: 30, max: 5 },
    { k: 'multi', n: 'Çoklu Ok', d: 'Her atışa +1 ok', base: 60, max: 2 },
    { k: 'fire', n: 'Ateşli Ok', d: 'Oklar yakar (alan hasarı)', base: 80, max: 1 },
    { k: 'gatemax', n: 'Demir Kapı', d: 'Kapı canı +40', base: 35, max: 5 },
    { k: 'repair', n: 'Kapıyı Onar', d: 'Kapıyı %50 onar', base: 15, max: 99 },
  ];
  const stars = (n) => '★★★'.slice(0, n) + '☆☆☆'.slice(0, 3 - n);
  const C1 = '#4fc3ff', C2 = '#9be15d';

  function waveList(n, castle, endless) {
    // n: 1..10 (sonsuzda 1..∞)
    const L = [];
    const add = (t, k) => { for (let i = 0; i < k; i++) L.push(t); };
    const m = endless ? Math.floor((n - 1) / 10) : castle;
    const h = Math.floor(m / 2);
    add('goblin', 3 + n + m);
    if (n >= 2 || m >= 1) add('archer', Math.floor(n / 3) + h);
    if (n >= 3 || m >= 1) add('shield', Math.floor(n / 3) + h);
    if (n >= 4 || m >= 2) add('bat', Math.max(1, Math.floor(n / 3) + h));
    if (n >= 5 || m >= 1) add('bomber', Math.max(1, Math.floor((n - 2) / 3) + h));
    if (n >= 6 || m >= 2) add('wolf', Math.max(1, Math.floor((n - 3) / 3) + h));
    if (n >= 7 || (m >= 3 && n >= 4)) add('troll', 1 + Math.floor(m / 3) + (n >= 9 ? 1 : 0));
    for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; }
    if ((!endless && n === 10) || (endless && n % 10 === 0)) L.push(endless ? RG.pick(['ogre', 'necro', 'dragon']) : CASTLES[castle].boss);
    return L;
  }

  /* ---------- çizimler ---------- */
  function drawCastle(ctx, gate, gmax, t, C) {
    // arka sur
    ctx.fillStyle = '#6a6a78'; ctx.fillRect(0, 200, GATE, GY - 200);
    ctx.fillStyle = '#5a5a68';
    for (let y = 210; y < GY; y += 22) for (let x = (y / 22) % 2 ? 0 : 20; x < GATE; x += 40) ctx.fillRect(x + 1, y, 38, 20);
    ctx.fillStyle = '#7a7a88';
    for (let x = 0; x < GATE; x += 30) ctx.fillRect(x, 182, 20, 20);
    ctx.fillStyle = '#7a7a88'; ctx.fillRect(0, 196, GATE + 6, 10);
    // kule
    ctx.fillStyle = '#5a5a68'; ctx.fillRect(10, 110, 60, 90);
    ctx.fillStyle = '#7a7a88'; for (let x = 10; x < 70; x += 16) ctx.fillRect(x, 96, 10, 16);
    ctx.fillStyle = '#2a1a1a'; ctx.fillRect(32, 140, 14, 26);
    ctx.fillStyle = '#c83a3a'; ctx.beginPath(); ctx.moveTo(40, 96); ctx.lineTo(40, 56); ctx.lineTo(40 + 22 + Math.sin(t * 4) * 3, 64); ctx.lineTo(40, 72); ctx.fill();
    ctx.fillStyle = '#333'; ctx.fillRect(39, 56, 2, 40);
    // kapı
    const k = gate / gmax;
    ctx.fillStyle = '#2a1a10'; ctx.fillRect(GATE - 70, GY - 120, 66, 120);
    ctx.fillStyle = k > 0.6 ? '#7a4a22' : k > 0.3 ? '#6a3a1a' : '#4a2a12';
    ctx.fillRect(GATE - 66, GY - 116, 58, 116);
    ctx.fillStyle = '#3a3a3a';
    ctx.fillRect(GATE - 66, GY - 96, 58, 6); ctx.fillRect(GATE - 66, GY - 40, 58, 6);
    if (k < 0.66) { ctx.strokeStyle = '#1a0a05'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(GATE - 50, GY - 110); ctx.lineTo(GATE - 36, GY - 70); ctx.lineTo(GATE - 44, GY - 30); ctx.stroke(); }
    if (k < 0.33) { ctx.beginPath(); ctx.moveTo(GATE - 20, GY - 100); ctx.lineTo(GATE - 30, GY - 60); ctx.lineTo(GATE - 14, GY - 20); ctx.stroke(); }
  }
  function drawKnight(ctx, k, t) {
    const x = k.x, y = k.y, f = k.face;
    ctx.save();
    if (k.hurt > 0 && Math.sin(t * 40) > 0) ctx.globalAlpha = 0.4;
    if (k.dead > 0) ctx.globalAlpha = 0.25;
    const walk = k.ground && Math.abs(k.vx) > 10 ? Math.sin(t * 14) : 0;
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(x, GY, 18, 4, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#5a6070'; ctx.fillRect(x - 10 + walk * 3, y - 18, 8, 18); ctx.fillRect(x + 2 - walk * 3, y - 18, 8, 18);
    ctx.fillStyle = '#9aa4b8'; ctx.fillRect(x - 13, y - 48, 26, 32);
    ctx.fillStyle = C1; ctx.fillRect(x - 13, y - 36, 26, 8);
    ctx.fillStyle = '#b8c0d0'; ctx.fillRect(x - 10, y - 66, 20, 20);
    ctx.fillStyle = '#222'; ctx.fillRect(x + (f > 0 ? 0 : -8), y - 58, 8, 3);
    ctx.fillStyle = '#ff3b3b'; ctx.fillRect(x - 3, y - 74, 6, 9);
    // kalkan
    if (k.block) { ctx.fillStyle = '#c8a040'; ctx.fillRect(x + f * 14 - 5, y - 54, 10, 36); ctx.fillStyle = C1; ctx.fillRect(x + f * 14 - 2, y - 44, 4, 14); }
    // kılıç
    ctx.save(); ctx.translate(x + f * 10, y - 40);
    let a = -0.6;
    if (k.atk > 0) { const p = 1 - k.atk / k.atkDur; a = k.combo === 2 ? -2.6 + p * 4 : k.combo === 1 ? 1.2 - p * 2.4 : -1.4 + p * 2.8; }
    ctx.scale(f, 1); ctx.rotate(a);
    ctx.fillStyle = '#ddd'; ctx.fillRect(0, -2, 38, 4); ctx.fillStyle = '#c8a040'; ctx.fillRect(-4, -5, 6, 10);
    ctx.restore();
    if (k.atk > 0 && k.atk > k.atkDur * 0.4) {
      ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 4; ctx.beginPath();
      ctx.arc(x + f * 10, y - 40, 44, f > 0 ? -1.2 : Math.PI - 1.2 + 0.0, f > 0 ? 1.2 : Math.PI + 1.2); ctx.stroke();
    }
    ctx.restore();
  }
  function drawArcher(ctx, a, t) {
    const x = a.x, y = 196;
    ctx.save();
    ctx.fillStyle = '#4a3a2a'; ctx.fillRect(x - 7, y - 16, 6, 16); ctx.fillRect(x + 1, y - 16, 6, 16);
    ctx.fillStyle = '#3a6a2a'; ctx.fillRect(x - 10, y - 44, 20, 30);
    ctx.fillStyle = C2; ctx.fillRect(x - 10, y - 30, 20, 5);
    ctx.fillStyle = '#e8b48a'; ctx.fillRect(x - 7, y - 60, 14, 15);
    ctx.fillStyle = '#2a5a1a'; ctx.beginPath(); ctx.moveTo(x - 9, y - 58); ctx.lineTo(x + 2, y - 72); ctx.lineTo(x + 10, y - 58); ctx.fill();
    // yay
    ctx.translate(x + 4, y - 36); ctx.rotate(a.ang);
    ctx.strokeStyle = '#8a5a2a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 20, -1.3, 1.3); ctx.stroke();
    const pull = a.draw > 0 ? Math.min(1, a.draw / 0.8) * 14 : 0;
    ctx.strokeStyle = '#ddd'; ctx.lineWidth = 1; ctx.beginPath();
    ctx.moveTo(Math.cos(-1.3) * 20, Math.sin(-1.3) * 20); ctx.lineTo(-pull, 0); ctx.lineTo(Math.cos(1.3) * 20, Math.sin(1.3) * 20); ctx.stroke();
    if (a.draw > 0 || a.cool <= 0) { ctx.fillStyle = '#ddd'; ctx.fillRect(-pull, -1, 30, 2); ctx.fillStyle = a.fire ? '#ff8a1f' : '#aaa'; ctx.fillRect(28 - pull, -2, 5, 4); }
    ctx.restore();
  }
  function drawEnemy(ctx, e, t) {
    const d = EN[e.type], x = e.x, y = e.y, f = -1;
    ctx.save();
    if (e.flash > 0) ctx.filter = 'brightness(3)';
    if (e.burn > 0 && Math.random() < 0.3) { ctx.fillStyle = '#ff8a1f'; ctx.fillRect(x + RG.rand(-d.w / 2, d.w / 2), y - RG.rand(0, d.h), 4, 6); }
    const walk = Math.sin(t * 10 + e.seed) * (e.slow > 0 ? 0.5 : 1);
    if (!d.fly) { ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(x, GY, d.w * 0.6, 4, 0, 0, 7); ctx.fill(); }
    const wind = e.wind > 0;
    switch (e.type) {
      case 'goblin': case 'archer': case 'shield': case 'bomber': case 'skel': {
        const skin = e.type === 'skel' ? '#e8e0c8' : d.col;
        ctx.fillStyle = e.type === 'skel' ? '#bbb' : '#4a3a2a';
        ctx.fillRect(x - 9 + walk * 3, y - 12, 6, 12); ctx.fillRect(x + 3 - walk * 3, y - 12, 6, 12);
        ctx.fillStyle = e.type === 'bomber' ? '#5a3a1a' : e.type === 'skel' ? '#ccc' : '#6a4a2a';
        ctx.fillRect(x - 11, y - 30, 22, 19);
        ctx.fillStyle = skin; ctx.fillRect(x - 9, y - 44, 18, 15);
        ctx.beginPath(); ctx.moveTo(x - 9, y - 40); ctx.lineTo(x - 17, y - 46); ctx.lineTo(x - 9, y - 34); ctx.fill();
        ctx.beginPath(); ctx.moveTo(x + 9, y - 40); ctx.lineTo(x + 17, y - 46); ctx.lineTo(x + 9, y - 34); ctx.fill();
        ctx.fillStyle = e.type === 'skel' ? '#111' : '#ff3b3b'; ctx.fillRect(x - 6, y - 39, 3, 3); ctx.fillRect(x - 1, y - 39, 3, 3);
        if (e.type === 'shield') { ctx.fillStyle = '#7a5a3a'; ctx.fillRect(x - 20, y - 42, 9, 36); ctx.fillStyle = '#aaa'; ctx.fillRect(x - 19, y - 28, 7, 6); }
        else if (e.type === 'archer') { ctx.strokeStyle = '#8a5a2a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x - 12, y - 26, 12, Math.PI / 2 + 0.3, Math.PI * 1.5 - 0.3); ctx.stroke(); }
        else if (e.type === 'bomber') { ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(x, y - 52, 9, 0, 7); ctx.fill(); ctx.fillStyle = Math.sin(t * 30) > 0 ? '#ffe94a' : '#ff3b3b'; ctx.fillRect(x + 3, y - 66, 3, 6); }
        else { ctx.save(); ctx.translate(x - 10, y - 24); ctx.rotate(wind ? 0.9 : e.atk > 0 ? -0.9 : 0.2); ctx.fillStyle = '#999'; ctx.fillRect(-16, -2, 16, 4); ctx.restore(); }
        break;
      }
      case 'wolf': {
        ctx.fillStyle = '#5a4a3a'; ctx.fillRect(x - 22, y - 22, 40, 14);
        ctx.fillRect(x - 20 + walk * 4, y - 10, 5, 10); ctx.fillRect(x + 10 - walk * 4, y - 10, 5, 10);
        ctx.fillRect(x - 32, y - 26, 14, 12); ctx.fillStyle = '#ff3b3b'; ctx.fillRect(x - 29, y - 23, 3, 3);
        ctx.fillStyle = d.col; ctx.fillRect(x - 4, y - 40, 14, 18); ctx.fillStyle = '#5aa83a'; ctx.fillRect(x - 3, y - 52, 12, 12);
        break;
      }
      case 'bat': {
        const fl = Math.sin(t * 20 + e.seed) * 10;
        ctx.fillStyle = d.col; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 18, y - 6 + fl); ctx.lineTo(x - 8, y + 2); ctx.lineTo(x, y + 6); ctx.lineTo(x + 8, y + 2); ctx.lineTo(x + 18, y - 6 + fl); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ff3b3b'; ctx.fillRect(x - 3, y, 2, 2); ctx.fillRect(x + 1, y, 2, 2);
        break;
      }
      case 'troll': case 'ogre': {
        const s = e.type === 'ogre' ? 1.45 : 1;
        ctx.translate(x, y); ctx.scale(s, s);
        ctx.fillStyle = '#4a4a5a'; ctx.fillRect(-20 + walk * 3, -24, 14, 24); ctx.fillRect(6 - walk * 3, -24, 14, 24);
        ctx.fillStyle = e.type === 'ogre' ? '#8a6a4a' : d.col; ctx.fillRect(-26, -62, 52, 40);
        ctx.fillStyle = '#6a4a2a'; ctx.fillRect(-26, -34, 52, 10);
        ctx.fillStyle = e.type === 'ogre' ? '#a8885a' : '#8a9aaa'; ctx.fillRect(-14, -80, 28, 22);
        ctx.fillStyle = '#ff3b3b'; ctx.fillRect(-9, -72, 4, 4); ctx.fillRect(1, -72, 4, 4);
        ctx.fillStyle = '#eee'; ctx.fillRect(-8, -62, 3, 5); ctx.fillRect(5, -62, 3, 5);
        if (e.type === 'ogre') { ctx.fillStyle = '#ffd23f'; ctx.fillRect(-14, -88, 28, 8); ctx.fillRect(-14, -94, 5, 6); ctx.fillRect(-2, -96, 5, 8); ctx.fillRect(9, -94, 5, 6); }
        ctx.save(); ctx.translate(-26, -50); ctx.rotate(wind ? 1.2 : e.atk > 0 ? -1.2 : 0.3);
        ctx.fillStyle = '#6a4a2a'; ctx.fillRect(-40, -5, 40, 10); ctx.fillStyle = '#555'; ctx.fillRect(-46, -9, 14, 18);
        ctx.restore();
        break;
      }
      case 'necro': {
        ctx.fillStyle = '#2a1a3a'; ctx.beginPath(); ctx.moveTo(x - 20, y); ctx.lineTo(x - 12, y - 50); ctx.lineTo(x + 12, y - 50); ctx.lineTo(x + 20, y); ctx.fill();
        ctx.fillStyle = d.col; ctx.fillRect(x - 12, y - 50, 24, 10);
        ctx.fillStyle = '#e8e0c8'; ctx.fillRect(x - 8, y - 64, 16, 14);
        ctx.fillStyle = '#c77dff'; ctx.fillRect(x - 6, y - 59, 3, 3); ctx.fillRect(x + 2, y - 59, 3, 3);
        ctx.fillStyle = '#5a3a1a'; ctx.fillRect(x - 26, y - 76, 4, 76);
        ctx.fillStyle = '#c77dff'; ctx.shadowColor = '#c77dff'; ctx.shadowBlur = 15; ctx.beginPath(); ctx.arc(x - 24, y - 80, 7 + Math.sin(t * 6) * 2, 0, 7); ctx.fill();
        break;
      }
      case 'dragon': {
        const fl = Math.sin(t * 6) * 26;
        ctx.fillStyle = '#7a1a1a';
        ctx.beginPath(); ctx.moveTo(x - 10, y - 30); ctx.lineTo(x + 30, y - 80 - fl); ctx.lineTo(x + 50, y - 30); ctx.fill();
        ctx.fillStyle = d.col; ctx.fillRect(x - 40, y - 34, 90, 30);
        ctx.beginPath(); ctx.moveTo(x + 50, y - 30); ctx.lineTo(x + 100, y - 40 + Math.sin(t * 3) * 8); ctx.lineTo(x + 50, y - 10); ctx.fill();
        ctx.fillRect(x - 70, y - 50, 36, 24);
        ctx.fillStyle = '#ffd23f'; ctx.fillRect(x - 62, y - 44, 5, 5);
        ctx.fillStyle = '#5a0a0a'; ctx.beginPath(); ctx.moveTo(x - 10, y - 30); ctx.lineTo(x + 10, y - 70 + fl); ctx.lineTo(x + 30, y - 30); ctx.fill();
        if (wind) { ctx.fillStyle = 'rgba(255,140,30,' + (0.5 + Math.sin(t * 30) * 0.3) + ')'; ctx.beginPath(); ctx.arc(x - 72, y - 38, 8, 0, 7); ctx.fill(); }
        break;
      }
    }
    ctx.restore();
    if (e.hp < e.max) {
      const bw = d.boss ? 120 : d.w;
      ctx.fillStyle = '#000'; ctx.fillRect(x - bw / 2, y - d.h - 14 - (d.fly ? -20 : 0), bw, 4);
      ctx.fillStyle = d.boss ? '#ff3b3b' : '#39ff88'; ctx.fillRect(x - bw / 2, y - d.h - 14 - (d.fly ? -20 : 0), bw * Math.max(0, e.hp / e.max), 4);
    }
    if (wind && !d.fly) RG.text(ctx, '!', x, y - d.h - 26, { size: 18, color: '#ff3b3b' });
  }

  function cover(ctx, w, h, t) {
    ctx.save(); ctx.scale(w / W, h / H);
    const g = ctx.createLinearGradient(0, 0, 0, GY); g.addColorStop(0, '#3a6aa8'); g.addColorStop(1, '#a8d0e8');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#4a8a3a'; ctx.fillRect(0, GY, W, H - GY);
    drawCastle(ctx, 80, 100, t, CASTLES[0]);
    drawArcher(ctx, { x: 110, ang: -0.3, draw: 0.5, cool: 0 }, t);
    drawKnight(ctx, { x: 300, y: GY, face: 1, vx: 0, ground: true, atk: (t % 1) < 0.25 ? 0.25 - (t % 1) : 0, atkDur: 0.25, combo: 0, hurt: 0, dead: 0 }, t);
    drawEnemy(ctx, { type: 'goblin', x: 420, y: GY, hp: 1, max: 1, seed: 0, flash: 0 }, t);
    drawEnemy(ctx, { type: 'troll', x: 640, y: GY, hp: 1, max: 1, seed: 1, flash: 0 }, t);
    drawEnemy(ctx, { type: 'bat', x: 520, y: 260 + Math.sin(t * 2) * 20, hp: 1, max: 1, seed: 2, flash: 0 }, t);
    RG.text(ctx, 'KALE SAVUNMA', 560, 150, { size: 62, color: '#ffd23f', glow: '#ff8a1f' });
    RG.text(ctx, 'İKİLİSİ', 560, 212, { size: 50, color: '#fff', glow: '#ffd23f' });
    ctx.restore();
  }

  function create(host) {
    const mode = host.mode || '2p0';
    const two = mode.indexOf('2p') === 0;
    const endless = /sonsuz/.test(mode);
    const ci = endless ? 0 : +mode.slice(2) || 0;
    const C = endless ? CASTLES[4] : CASTLES[ci];
    const parts = new RG.Particles();
    const lv = { sword: 0, armor: 0, bow: 0, multi: 0, fire: 0, gatemax: 0, repair: 0 };
    const K = {
      x: 260, y: GY, vx: 0, vy: 0, face: 1, ground: true, hp: 10, max: 10, atk: 0, atkDur: 0.24, cool: 0, combo: 0, comboT: 0,
      block: false, hurt: 0, dead: 0, hit: new Set(), knock: 0,
    };
    const A = { x: 120, ang: -0.25, draw: 0, cool: 0, fire: false };
    const S = {
      t: 0, wave: 0, phase: 'shop', phT: 0, gate: 100, gmax: 100, gold: endless ? 30 : 20 + ci * 25, queue: [], spawnT: 0,
      en: [], arrows: [], eArrows: [], fires: [], ctrl: 0, sel: SHOP.length, kills: 0, dmgGate: 0, earned: 0, best: false, msg: null, shake: 0,
      clouds: Array.from({ length: 6 }, (_, i) => ({ x: i * 180, y: 40 + (i * 37) % 120, s: 0.6 + (i % 3) * 0.3 })),
    };
    const MAXW = endless ? 9999 : 10;
    S.msg = { txt: two ? 'Şövalye: WASD + Space   •   Okçu: Oklar + Enter' : 'Tab: kahraman değiştir (diğerini bot yönetir)', t: 5 };

    const kDmg = () => 1.5 * (1 + lv.sword * 0.3);
    const aDmg = () => 1.6 * (1 + lv.bow * 0.3);
    const price = (it) => it.k === 'repair' ? it.base + S.wave * 3 : Math.round(it.base * Math.pow(1.6, lv[it.k]));

    function startWave() {
      S.wave++; S.phase = 'wave'; S.phT = 0;
      S.queue = waveList(endless ? S.wave : S.wave, ci, endless);
      S.spawnT = 1.2;
      S.msg = { txt: (S.queue.some((q) => EN[q].boss) ? '⚠ BOSS DALGASI ⚠  ' : '') + S.wave + '. DALGA', t: 2.5 };
      host.sfx('whistle');
    }
    function spawn(type) {
      const d = EN[type], mul = (endless ? 1 + (S.wave - 1) * 0.09 : C.mul * (1 + (S.wave - 1) * 0.06));
      const hm = d.boss ? (endless ? 1 + S.wave / 25 : C.mul) : mul;
      const e = {
        type, x: W + 40 + Math.random() * 40, y: d.fly ? (type === 'dragon' ? 220 : RG.rand(200, 330)) : GY,
        hp: d.hp * hm, max: d.hp * hm, seed: Math.random() * 9, flash: 0, wind: 0, atk: 0, cool: RG.rand(0.5, 1.5),
        burn: 0, slow: 0, kb: 0, t: 0, stopX: RG.rand(520, 720), summon: 4,
      };
      S.en.push(e);
      if (d.boss) { S.msg = { txt: { ogre: 'DEV KRAL GELİYOR!', necro: 'NEKROMANSER GELİYOR!', dragon: 'EJDERHA GELİYOR!' }[type], t: 3 }; host.sfx('heavy'); S.shake = 12; }
    }
    function dmgEnemy(e, dmg, src) {
      const d = EN[e.type];
      if (e.type === 'shield' && src === 'sword' && K.y > GY - 20 && e.wind <= 0) {
        // kalkan önden gelen kılıcı keser
        host.sfx('click'); parts.burst(e.x - 18, e.y - 26, { n: 5, color: '#ddd', speed: 120, life: 0.3, size: 3 });
        e.kb = 60; return;
      }
      e.hp -= dmg; e.flash = 0.08;
      parts.burst(e.x, e.y - d.h / 2, { n: 6, color: d.col, speed: 140, life: 0.35, size: 4 });
      if (e.hp <= 0) {
        const i = S.en.indexOf(e); if (i >= 0) S.en.splice(i, 1);
        S.gold += d.gold; S.kills++;
        host.sfx(d.boss ? 'explosion' : 'hit');
        parts.burst(e.x, e.y - d.h / 2, { n: d.boss ? 70 : 14, color: [d.col, '#ffd23f', '#fff'], speed: d.boss ? 400 : 200, life: 0.6 });
        if (e.type === 'bomber') boom(e.x, e.y - 20, 80, false);
      } else host.sfx('kick');
    }
    function boom(x, y, r, gateHit) {
      parts.burst(x, y, { n: 30, color: ['#ff8a1f', '#ffe94a', '#555'], speed: 300, life: 0.6 });
      host.sfx('explosion'); S.shake = 10;
      for (const e of S.en.slice()) if (Math.abs(e.x - x) < r && Math.abs(e.y - y) < r + 30) dmgEnemy(e, 4, 'boom');
      if (!K.dead && Math.abs(K.x - x) < r && Math.abs(K.y - 30 - y) < r) hurtK(2, x);
      if (gateHit) hitGate(6);
    }
    function hitGate(n) {
      S.gate -= n; S.dmgGate += n; S.shake = Math.max(S.shake, 4);
      host.sfx('heavy');
      if (S.gate <= 0 && S.phase !== 'lost') {
        S.gate = 0; S.phase = 'lost'; S.phT = 0; host.sfx('lose');
        const s = host.load();
        const upd = { played: (s.played || 0) + 1 };
        if (endless && S.wave - 1 > (s.endless || 0)) { upd.endless = S.wave - 1; S.best = true; }
        host.save(upd);
      }
    }
    function hurtK(n, fromX) {
      if (K.dead > 0 || K.hurt > 0) return;
      const front = (fromX - K.x) * K.face > 0;
      if (K.block && front) { n *= 0.2; host.sfx('click'); K.vx = -K.face * 120; }
      else host.sfx('hit');
      K.hp -= n; K.hurt = 0.6; K.vx += (K.x < fromX ? -1 : 1) * 160;
      if (K.hp <= 0) { K.hp = 0; K.dead = 5; host.sfx('die'); parts.burst(K.x, K.y - 30, { n: 30, color: [C1, '#ddd'], speed: 220 }); S.msg = { txt: 'Şövalye düştü! 5 sn sonra kapıdan döner', t: 3 }; }
    }

    /* ---------- girdiler ---------- */
    function kIn() {
      if (two) return { l: host.down('KeyA'), r: host.down('KeyD'), j: host.hit('KeyW'), b: host.down('KeyS'), a: host.hit('Space') || host.hit('KeyF') };
      if (S.ctrl === 0) return { l: host.down('KeyA') || host.down('ArrowLeft'), r: host.down('KeyD') || host.down('ArrowRight'), j: host.hit('KeyW') || host.hit('ArrowUp'), b: host.down('KeyS') || host.down('ArrowDown'), a: host.hit('Space') || host.hit('Enter') || host.hit('KeyF') };
      return botK();
    }
    function aIn() {
      if (two) return { u: host.down('ArrowUp'), d: host.down('ArrowDown'), l: host.down('ArrowLeft'), r: host.down('ArrowRight'), f: host.down('Enter') || host.down('KeyL') };
      if (S.ctrl === 1) return { u: host.down('KeyW') || host.down('ArrowUp'), d: host.down('KeyS') || host.down('ArrowDown'), l: host.down('KeyA') || host.down('ArrowLeft'), r: host.down('KeyD') || host.down('ArrowRight'), f: host.down('Space') || host.down('Enter') };
      return botA();
    }
    let botAimT = 0, botHold = 0, botKcool = 0;
    function botK() {
      const o = { l: false, r: false, j: false, b: false, a: false };
      botKcool -= 1 / 60;
      if (K.dead) return o;
      let tgt = null, bd = 1e9;
      for (const e of S.en) { const d = EN[e.type]; if (d.fly && e.y < GY - 120) continue; const dd = Math.abs(e.x - K.x) + (e.x - GATE) * 0.4; if (dd < bd) { bd = dd; tgt = e; } }
      const home = 250;
      if (tgt) {
        const want = tgt.x - (EN[tgt.type].w / 2 + 26) * (tgt.x > K.x ? 1 : -1);
        if (Math.abs(want - K.x) > 10 && Math.abs(tgt.x - K.x) > EN[tgt.type].w / 2 + 22) { o.r = want > K.x; o.l = want < K.x; }
        else { o.r = tgt.x > K.x && K.face < 0; o.l = tgt.x < K.x && K.face > 0; }
        if (tgt.wind > 0 && Math.abs(tgt.x - K.x) < 120 && tgt.type !== 'bomber') o.b = true;
        else if (Math.abs(tgt.x - K.x) < EN[tgt.type].w / 2 + 50) {
          if (tgt.type === 'shield') { o.j = K.ground && Math.random() < 0.05; o.a = !K.ground && K.vy > -100; }
          else o.a = botKcool <= 0;
        }
        if (EN[tgt.type].fly && Math.abs(tgt.x - K.x) < 60 && K.ground) o.j = true;
      } else if (Math.abs(K.x - home) > 20) { o.r = K.x < home; o.l = K.x > home; }
      if (o.a) botKcool = 0.18;
      return o;
    }
    function botA() {
      const o = { u: false, d: false, l: false, r: false, f: false };
      let tgt = null, bd = 1e9;
      for (const e of S.en) {
        if (e.x > W - 20) continue;
        let score = e.x - GATE;
        if (e.type === 'bomber') score -= 250;
        if (EN[e.type].fly) score -= 120;
        if (e.type === 'shield') score -= 150;
        if (EN[e.type].boss) score -= 60;
        if (score < bd) { bd = score; tgt = e; }
      }
      if (!tgt) { A.ang += (-0.2 - A.ang) * 0.05; return o; }
      // balistik: tam güçle (v) hedefe gereken açı
      const ex = tgt.x - 20 * (EN[tgt.type].spd / 60), ey = tgt.y - EN[tgt.type].h / 2;
      const sx = A.x + 4, sy = 196 - 36;
      const v = 780, g = 600, dx = ex - sx, dy = sy - ey;
      const disc = v ** 4 - g * (g * dx * dx + 2 * dy * v * v);
      let want = -0.2;
      if (disc >= 0) want = -Math.atan((v * v - Math.sqrt(disc)) / (g * dx));
      if (A.ang < want - 0.03) o.d = true; else if (A.ang > want + 0.03) o.u = true;
      if (Math.abs(A.ang - want) < 0.08) {
        if (botHold <= 0 && A.cool <= 0 && A.draw <= 0) botHold = 0.82;
      }
      if (botHold > 0) { botHold -= 1 / 60; o.f = botHold > 0; }
      return o;
    }

    function shootArrow(power) {
      const v = 380 + power * 400;
      const n = 1 + lv.multi;
      for (let i = 0; i < n; i++) {
        const a = A.ang + (i - (n - 1) / 2) * 0.07;
        S.arrows.push({ x: A.x + 4 + Math.cos(a) * 20, y: 160 + Math.sin(a) * 20, vx: Math.cos(a) * v, vy: Math.sin(a) * v, fire: lv.fire > 0, dmg: aDmg() * (0.6 + power * 0.6), stuck: 0 });
      }
      host.sfx('whoosh');
    }

    function update(dt) {
      parts.update(dt);
      S.t += dt; S.phT += dt;
      S.shake = Math.max(0, S.shake - dt * 25);
      if (S.msg) { S.msg.t -= dt; if (S.msg.t <= 0) S.msg = null; }
      for (const c of S.clouds) { c.x -= c.s * 10 * dt; if (c.x < -120) c.x = W + 60; }
      if (S.phase === 'lost' || S.phase === 'won') {
        if (S.phT > 1.5 && (host.hit('Enter') || host.hit('Space') || host.hit('Tap'))) {
          if (S.phase === 'won' && ci < CASTLES.length - 1) host.setMode((two ? '2p' : '1p') + (ci + 1)); else host.setMode(mode);
        }
        return;
      }
      if (!two && (host.hit('Tab') || host.hit('ShiftLeft') || host.hit('KeyQ'))) { S.ctrl = 1 - S.ctrl; host.sfx('flip'); S.msg = { txt: (S.ctrl ? 'OKÇU' : 'ŞÖVALYE') + ' sende, diğeri bot', t: 1.5 }; }
      if (S.phase === 'shop') { updShop(); return; }

      // --- şövalye ---
      const ki = kIn();
      if (K.dead > 0) {
        K.dead -= dt;
        if (K.dead <= 0) { K.dead = 0; K.hp = K.max; K.x = GATE + 30; K.y = GY; K.vx = 0; K.hurt = 1.5; host.sfx('powerup'); }
      } else {
        K.block = ki.b && K.ground && K.atk <= 0;
        const sp = K.block ? 70 : 210;
        const mv = (ki.r ? 1 : 0) - (ki.l ? 1 : 0);
        if (mv && K.atk <= 0) K.face = mv;
        K.vx += (mv * sp - K.vx) * Math.min(1, dt * 12);
        if (ki.j && K.ground) { K.vy = -560; K.ground = false; host.sfx('jump'); }
        K.vy += 1500 * dt; K.y += K.vy * dt;
        if (K.y >= GY) { K.y = GY; K.vy = 0; K.ground = true; }
        K.x = RG.clamp(K.x + K.vx * dt, GATE + 14, W - 30);
        K.cool -= dt; K.comboT -= dt; K.hurt = Math.max(0, K.hurt - dt);
        if (ki.a && K.cool <= 0 && !K.block) {
          K.combo = K.comboT > 0 ? (K.combo + 1) % 3 : 0;
          K.atk = K.atkDur; K.cool = K.combo === 2 ? 0.42 : 0.26; K.comboT = 0.55; K.hit.clear();
          host.sfx('whoosh');
        }
        if (K.atk > 0) {
          K.atk -= dt;
          const reach = K.combo === 2 ? 74 : 62;
          for (const e of S.en.slice()) {
            if (K.hit.has(e)) continue;
            const d = EN[e.type];
            const dx = (e.x - K.x) * K.face;
            const top = e.y - (d.fly ? 20 : d.h), bot = e.y + (d.fly ? 10 : 0);
            if (dx > -d.w / 2 - 6 && dx < reach + d.w / 2 && K.y - 76 < bot && K.y > top) {
              K.hit.add(e);
              dmgEnemy(e, kDmg() * (K.combo === 2 ? 2 : 1) * (K.ground ? 1 : 1.3), 'sword');
              if (S.en.includes(e) && !d.boss) e.kb = K.combo === 2 ? 260 : 90;
            }
          }
        }
      }
      // --- okçu ---
      const ai = aIn();
      if (ai.u) A.ang = Math.max(-1.35, A.ang - dt * 1.6);
      if (ai.d) A.ang = Math.min(0.9, A.ang + dt * 1.6);
      if (two || S.ctrl === 1) { if (ai.l) A.x = Math.max(80, A.x - dt * 120); if (ai.r) A.x = Math.min(160, A.x + dt * 120); }
      A.cool -= dt;
      if (ai.f && A.cool <= 0) { A.draw += dt; if (A.draw > 0.05 && A.draw - dt <= 0.05) host.sfx('tick'); }
      else if (A.draw > 0) { shootArrow(Math.min(1, A.draw / 0.8)); A.draw = 0; A.cool = 0.32; }
      A.fire = lv.fire > 0;
      // oklar
      for (let i = S.arrows.length - 1; i >= 0; i--) {
        const a = S.arrows[i];
        if (a.stuck > 0) { a.stuck -= dt; if (a.stuck <= 0) S.arrows.splice(i, 1); continue; }
        a.vy += 600 * dt; a.x += a.vx * dt; a.y += a.vy * dt;
        if (a.fire && Math.random() < 0.5) parts.burst(a.x, a.y, { n: 1, color: ['#ff8a1f', '#ffe94a'], speed: 30, life: 0.3, size: 3 });
        let hit = false;
        for (const e of S.en) {
          const d = EN[e.type];
          const top = d.fly ? e.y - d.h / 2 - 8 : e.y - d.h, bot = d.fly ? e.y + d.h / 2 : e.y;
          if (Math.abs(a.x - e.x) < d.w / 2 + 4 && a.y > top && a.y < bot) {
            dmgEnemy(e, a.dmg, 'arrow');
            if (a.fire) { e.burn = 3; for (const o of S.en) if (o !== e && Math.abs(o.x - e.x) < 50 && !EN[o.type].fly) o.burn = Math.max(o.burn, 1.5); parts.burst(a.x, a.y, { n: 10, color: ['#ff8a1f', '#ffe94a'], speed: 120, life: 0.4 }); }
            hit = true; break;
          }
        }
        if (hit) { S.arrows.splice(i, 1); continue; }
        if (a.y >= GY) { a.y = GY; a.stuck = 1.5; host.sfx('tick'); }
        if (a.x > W + 40) S.arrows.splice(i, 1);
      }
      // düşman okları
      for (let i = S.eArrows.length - 1; i >= 0; i--) {
        const a = S.eArrows[i];
        a.vy += 500 * dt; a.x += a.vx * dt; a.y += a.vy * dt;
        if (!K.dead && Math.abs(a.x - K.x) < 14 && a.y > K.y - 74 && a.y < K.y) { hurtK(1, a.x + 20); S.eArrows.splice(i, 1); continue; }
        if (a.x < GATE && a.y > GY - 130) { hitGate(1); S.eArrows.splice(i, 1); continue; }
        if (a.y > GY || a.x < 0) S.eArrows.splice(i, 1);
      }
      // ateş alanları (ejderha)
      for (let i = S.fires.length - 1; i >= 0; i--) {
        const f = S.fires[i]; f.t -= dt;
        if (Math.random() < 0.6) parts.burst(f.x + RG.rand(-30, 30), GY - 4, { n: 1, color: ['#ff8a1f', '#ffe94a', '#ff3b1f'], speed: 60, angle: -Math.PI / 2, spread: 0.4, life: 0.5, size: 6 });
        if (!K.dead && Math.abs(K.x - f.x) < 36 && K.y > GY - 30) hurtK(1, f.x);
        if (f.t <= 0) S.fires.splice(i, 1);
      }
      // doğma
      if (S.queue.length) {
        S.spawnT -= dt;
        if (S.spawnT <= 0) { spawn(S.queue.shift()); S.spawnT = RG.rand(0.7, 1.6) * Math.max(0.45, 1 - S.wave * 0.04); }
      }
      // düşmanlar
      for (const e of S.en.slice()) updEnemy(e, dt);
      if (!S.queue.length && !S.en.length && S.phase === 'wave') {
        if (S.wave >= MAXW) {
          S.phase = 'won'; S.phT = 0; host.sfx('win');
          const s = host.load();
          S.earned = 1 + (S.gate / S.gmax >= 0.5 ? 1 : 0) + (S.dmgGate <= 30 ? 1 : 0);
          const st = (s.st || []).slice(); st[ci] = Math.max(st[ci] || 0, S.earned);
          host.save({ st, un: Math.max(s.un || 1, Math.min(CASTLES.length, ci + 2)), played: (s.played || 0) + 1, champ: s.champ || ci === CASTLES.length - 1 ? 1 : 0 });
        } else {
          S.phase = 'shop'; S.phT = 0; S.sel = SHOP.length; S.gold += 10 + S.wave * 2;
          host.sfx('coin');
          if (endless) { const s = host.load(); if (S.wave > (s.endless || 0)) host.save({ endless: S.wave }); }
        }
      }
    }
    function updEnemy(e, dt) {
      const d = EN[e.type];
      e.t += dt; e.flash = Math.max(0, e.flash - dt);
      if (e.burn > 0) { e.burn -= dt; e.hp -= dt * 1.2; if (e.hp <= 0) { dmgEnemy(e, 0.01, 'burn'); return; } }
      if (e.kb > 0) { e.x += e.kb * dt * 3; e.kb = Math.max(0, e.kb - dt * 600); }
      const spd = d.spd * (e.slow > 0 ? 0.5 : 1);
      const kNear = !K.dead && Math.abs(K.x - e.x) < d.w / 2 + 34 && K.x < e.x + 10 && Math.abs(K.y - (d.fly ? e.y + 30 : e.y)) < 90;
      const atGate = e.x - d.w / 2 <= GATE + 2;
      // saldırı hazırlığı
      if (e.wind > 0) {
        e.wind -= dt;
        if (e.wind <= 0) {
          e.atk = 0.2;
          if (e.type === 'troll' || e.type === 'ogre') {
            S.shake = 10; host.sfx('heavy');
            parts.burst(e.x - d.w / 2 - 20, GY, { n: 16, color: ['#8a7a5a', '#555'], speed: 200, life: 0.5 });
            if (!K.dead && K.x > e.x - d.w / 2 - 90 && K.x < e.x + 10 && K.ground) { hurtK(d.dmg, e.x); K.vx = -420; }
            if (atGate) hitGate(d.dmg * 3);
          } else if (e.target === 'k') { if (kNear) hurtK(d.dmg, e.x); }
          else if (atGate) hitGate(d.dmg * 2);
          e.cool = e.type === 'ogre' ? 1.6 : 1.1;
        }
        return;
      }
      if (e.atk > 0) e.atk -= dt;
      e.cool -= dt;
      switch (e.type) {
        case 'bomber':
          e.x -= spd * dt;
          if (atGate) { const i = S.en.indexOf(e); if (i >= 0) S.en.splice(i, 1); boom(GATE + 10, GY - 40, 70, true); hitGate(d.dmg * 2); }
          return;
        case 'archer':
          if (e.x > e.stopX) e.x -= spd * dt;
          else if (e.cool <= 0) {
            e.cool = RG.rand(2.2, 3.2);
            const tx = K.dead ? GATE - 20 : K.x, ty = K.dead ? GY - 60 : K.y - 40;
            const T = 0.9 + (e.x - tx) / 900, vx = (tx - e.x) / T, vy = (ty - (e.y - 30) - 0.5 * 500 * T * T) / T;
            S.eArrows.push({ x: e.x - 10, y: e.y - 30, vx, vy });
            host.sfx('whoosh');
          }
          return;
        case 'bat': {
          e.x -= spd * dt; e.y = e.y + Math.sin(e.t * 3 + e.seed) * 40 * dt;
          if (e.x < GATE + 30) { e.y += (GY - 100 - e.y) * dt * 2; if (e.cool <= 0) { hitGate(1); e.cool = 1.2; } e.x = Math.max(e.x, GATE + 20); }
          if (!K.dead && Math.abs(K.x - e.x) < 24 && Math.abs(K.y - 50 - e.y) < 30 && e.cool <= 0) { hurtK(1, e.x); e.cool = 1.2; }
          return;
        }
        case 'necro':
          if (e.x > 760) e.x -= spd * dt;
          if (e.cool <= 0 && S.en.filter((o) => o.type === 'skel').length < 7) {
            e.cool = 4.5; host.sfx('zap');
            for (let i = 0; i < 3 + Math.floor(S.wave / 5); i++) { spawn('skel'); const s = S.en[S.en.length - 1]; s.x = e.x - 40 - i * 30; s.hp = s.max = 2; }
            parts.burst(e.x - 40, GY - 20, { n: 30, color: ['#c77dff', '#5a2a8a'], speed: 200, life: 0.7 });
          }
          return;
        case 'dragon':
          e.y = 210 + Math.sin(e.t * 0.8) * 50;
          if (e.x > 700) e.x -= spd * dt; else e.x += Math.sin(e.t * 0.5) * 40 * dt;
          if (e.cool <= 0) {
            e.wind = 0; e.cool = 3.2;
            const tx = K.dead ? GATE + 40 : K.x;
            for (let i = 0; i < 6; i++) setTimeout(() => {
              if (!S.en.includes(e)) return;
              S.fires.push({ x: tx + RG.rand(-60, 60), t: 2.2 });
            }, i * 120);
            host.sfx('explosion');
            parts.burst(e.x - 72, e.y - 38, { n: 40, color: ['#ff8a1f', '#ffe94a'], speed: 300, angle: Math.atan2(GY - e.y, tx - e.x), spread: 0.3, life: 0.6, size: 7 });
            if (Math.random() < 0.35) { hitGate(3); }
          }
          return;
      }
      // yürüyen yakın dövüşçüler
      if (kNear && e.cool <= 0) { e.wind = e.type === 'troll' || e.type === 'ogre' ? 0.75 : 0.45; e.target = 'k'; return; }
      if (atGate) { if (e.cool <= 0) { e.wind = e.type === 'troll' || e.type === 'ogre' ? 0.75 : 0.5; e.target = 'g'; } return; }
      const block = !K.dead && K.x < e.x && e.x - d.w / 2 - (K.x + 14) < 4 && Math.abs(K.y - e.y) < 50;
      if (!block) e.x -= spd * dt;
    }
    function updShop() {
      const up = host.hit('ArrowUp') || host.hit('KeyW'), dn = host.hit('ArrowDown') || host.hit('KeyS');
      if (up) { S.sel = (S.sel + SHOP.length) % (SHOP.length + 1); host.sfx('click'); }
      if (dn) { S.sel = (S.sel + 1) % (SHOP.length + 1); host.sfx('click'); }
      if (host.hit('Enter') || host.hit('Space') || host.hit('KeyE') || host.hit('Tap')) {
        if (S.sel === SHOP.length) { startWave(); return; }
        const it = SHOP[S.sel], p = price(it);
        if (lv[it.k] >= it.max) { host.sfx('bounce'); return; }
        if (it.k === 'repair' && S.gate >= S.gmax) { host.sfx('bounce'); return; }
        if (S.gold < p) { host.sfx('lose'); return; }
        S.gold -= p; host.sfx('powerup');
        if (it.k === 'repair') S.gate = Math.min(S.gmax, S.gate + S.gmax * 0.5);
        else {
          lv[it.k]++;
          if (it.k === 'armor') { K.max += 3; K.hp = Math.min(K.max, K.hp + 3); }
          if (it.k === 'gatemax') { S.gmax += 40; S.gate += 40; }
        }
      }
      if (K.hp < K.max && !K.dead) K.hp = Math.min(K.max, K.hp + 1 / 60 * 2);
    }

    function draw(ctx) {
      ctx.save();
      if (S.shake > 0) ctx.translate(RG.rand(-S.shake, S.shake) * 0.4, RG.rand(-S.shake, S.shake) * 0.4);
      const g = ctx.createLinearGradient(0, 0, 0, GY); g.addColorStop(0, C.sky[0]); g.addColorStop(1, C.sky[1]);
      ctx.fillStyle = g; ctx.fillRect(-10, -10, W + 20, H + 20);
      ctx.fillStyle = 'rgba(255,255,255,.7)';
      for (const c of S.clouds) { ctx.beginPath(); ctx.ellipse(c.x, c.y, 50 * c.s, 16 * c.s, 0, 0, 7); ctx.ellipse(c.x + 30 * c.s, c.y - 8, 34 * c.s, 14 * c.s, 0, 0, 7); ctx.fill(); }
      ctx.fillStyle = C.hill;
      ctx.beginPath(); ctx.moveTo(0, GY);
      for (let x = 0; x <= W; x += 40) ctx.lineTo(x, GY - 70 - Math.sin(x * 0.008 + 1) * 40 - Math.sin(x * 0.02) * 15);
      ctx.lineTo(W, GY); ctx.fill();
      ctx.fillStyle = C.ground; ctx.fillRect(0, GY, W, H - GY);
      ctx.fillStyle = 'rgba(0,0,0,.12)'; for (let x = 0; x < W; x += 24) ctx.fillRect(x, GY + 6 + (x * 7) % 20, 10, 3);
      drawCastle(ctx, S.gate, S.gmax, S.t, C);
      for (const f of S.fires) { ctx.fillStyle = 'rgba(255,120,30,' + Math.min(0.5, f.t) + ')'; ctx.fillRect(f.x - 34, GY - 8, 68, 8); }
      for (const a of S.arrows) {
        const ang = a.stuck > 0 ? 0.9 : Math.atan2(a.vy, a.vx);
        ctx.save(); ctx.translate(a.x, a.y); ctx.rotate(ang);
        ctx.fillStyle = '#ddd'; ctx.fillRect(-20, -1, 20, 2); ctx.fillStyle = a.fire ? '#ff8a1f' : '#888'; ctx.fillRect(0, -2, 5, 4);
        ctx.fillStyle = '#c83a3a'; ctx.fillRect(-20, -3, 4, 6); ctx.restore();
      }
      for (const a of S.eArrows) { ctx.save(); ctx.translate(a.x, a.y); ctx.rotate(Math.atan2(a.vy, a.vx)); ctx.fillStyle = '#8a6a3a'; ctx.fillRect(-14, -1, 14, 2); ctx.fillStyle = '#333'; ctx.fillRect(0, -2, 4, 4); ctx.restore(); }
      for (const e of S.en) drawEnemy(ctx, e, S.t);
      drawKnight(ctx, K, S.t);
      drawArcher(ctx, A, S.t);
      // nişan çizgisi
      if (A.draw > 0 || (!two && S.ctrl === 1) || two) {
        const pw = Math.min(1, Math.max(A.draw, 0.35) / 0.8), v = 380 + pw * 400;
        let x = A.x + 4, y = 160, vx = Math.cos(A.ang) * v, vy = Math.sin(A.ang) * v;
        ctx.fillStyle = 'rgba(255,255,255,' + (A.draw > 0 ? 0.6 : 0.25) + ')';
        for (let i = 0; i < 14; i++) { for (let k = 0; k < 4; k++) { vy += 600 / 60; x += vx / 60; y += vy / 60; } if (y > GY) break; ctx.fillRect(x - 1.5, y - 1.5, 3, 3); }
      }
      if (!two) {
        const cx = S.ctrl === 0 ? K.x : A.x, cy = S.ctrl === 0 ? K.y - 92 : 112;
        ctx.fillStyle = S.ctrl === 0 ? C1 : C2; ctx.beginPath(); ctx.moveTo(cx, cy + 8 + Math.sin(S.t * 6) * 3); ctx.lineTo(cx - 7, cy - 4 + Math.sin(S.t * 6) * 3); ctx.lineTo(cx + 7, cy - 4 + Math.sin(S.t * 6) * 3); ctx.fill();
      }
      parts.draw(ctx);
      ctx.restore();
      // HUD
      ctx.fillStyle = 'rgba(10,8,20,.75)'; ctx.fillRect(0, 0, W, 30);
      RG.text(ctx, (endless ? 'SONSUZ' : C.n) + ' • Dalga ' + S.wave + (endless ? '' : '/' + MAXW), 12, 15, { size: 14, align: 'left', color: '#ffd23f' });
      RG.text(ctx, 'Kapı', 330, 15, { size: 13, color: '#ddd' });
      ctx.fillStyle = '#222'; ctx.fillRect(360, 8, 160, 14); ctx.fillStyle = S.gate / S.gmax > 0.3 ? '#c8a040' : '#ff3b3b'; ctx.fillRect(360, 8, 160 * S.gate / S.gmax, 14);
      RG.text(ctx, Math.ceil(S.gate) + '/' + S.gmax, 440, 15, { size: 11, color: '#000', shadow: false });
      RG.text(ctx, 'Şövalye', 590, 15, { size: 13, color: C1 });
      ctx.fillStyle = '#222'; ctx.fillRect(630, 8, 110, 14); ctx.fillStyle = C1; ctx.fillRect(630, 8, 110 * K.hp / K.max, 14);
      if (K.dead) RG.text(ctx, Math.ceil(K.dead) + ' sn', 685, 15, { size: 11, color: '#fff' });
      RG.text(ctx, '● ' + S.gold, 800, 15, { size: 15, color: '#ffd23f' });
      if (!two) RG.text(ctx, 'Tab ⇄', W - 10, 15, { size: 12, align: 'right', color: '#8f87bd' });
      if (S.msg) RG.text(ctx, S.msg.txt, S.phase === 'shop' ? 540 : 560, S.phase === 'shop' ? 505 : 70, { size: S.phase === 'shop' ? 15 : 22, color: '#fff', glow: '#ff8a1f' });
      if (S.phase === 'shop') drawShop(ctx);
      if (S.phase === 'lost' || S.phase === 'won') {
        ctx.fillStyle = 'rgba(5,3,15,.8)'; ctx.fillRect(0, 0, W, H);
        const won = S.phase === 'won';
        RG.text(ctx, won ? 'KALE KURTULDU!' : 'KALE DÜŞTÜ', 480, 170, { size: 56, color: won ? '#39ff88' : '#ff3b3b', glow: won ? '#39ff88' : '#ff3b3b' });
        if (won) {
          RG.text(ctx, stars(S.earned), 480, 240, { size: 48, color: '#ffe94a', glow: '#ffe94a' });
          RG.text(ctx, '✓ 10 dalga   ' + (S.gate / S.gmax >= 0.5 ? '✓' : '✗') + ' Kapı %50 üstünde   ' + (S.dmgGate <= 30 ? '✓' : '✗') + ' Kapıya en fazla 30 hasar', 480, 300, { size: 15, color: '#ddd' });
        } else RG.text(ctx, (S.wave) + '. dalgada düştünüz' + (S.best ? ' • YENİ REKOR' : ''), 480, 250, { size: 20, color: '#ddd' });
        RG.text(ctx, S.kills + ' düşman', 480, 340, { size: 16, color: '#8fd' });
        if (S.phT > 1.5) RG.text(ctx, won && ci < CASTLES.length - 1 ? 'Enter / dokun: sonraki kale' : 'Enter / dokun: tekrar', 480, 410, { size: 18, color: '#fff' });
      }
    }
    function drawShop(ctx) {
      ctx.fillStyle = 'rgba(10,8,20,.86)'; ctx.fillRect(240, 70, 600, 400);
      ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2; ctx.strokeRect(240, 70, 600, 400);
      RG.text(ctx, S.wave ? S.wave + '. dalga bitti! Demirci' : 'Demirci • Hazırlan', 540, 96, { size: 20, color: '#ffd23f' });
      RG.text(ctx, '● ' + S.gold + ' altın', 540, 122, { size: 16, color: '#ffe94a' });
      SHOP.forEach((it, i) => {
        const y = 154 + i * 38, on = S.sel === i, lvl = lv[it.k], mx = lvl >= it.max, p = price(it);
        if (RG.hot) RG.hot(250, y - 17, 580, 34, RG.pickOrPress(() => S.sel === i, () => { S.sel = i; host.sfx('click'); }, 'Enter'));
        if (on) { ctx.fillStyle = 'rgba(255,210,63,.18)'; ctx.fillRect(250, y - 17, 580, 34); }
        RG.text(ctx, it.n + (it.max < 99 && it.max > 1 ? ' ' + lvl + '/' + it.max : ''), 262, y - 4, { size: 15, align: 'left', color: mx ? '#777' : '#fff' });
        RG.text(ctx, it.d, 262, y + 11, { size: 11, align: 'left', color: '#8f87bd' });
        RG.text(ctx, mx ? 'TAMAM' : '● ' + p, 820, y, { size: 15, align: 'right', color: mx ? '#39ff88' : S.gold >= p ? '#ffe94a' : '#666' });
      });
      const y = 154 + SHOP.length * 38 + 6, on = S.sel === SHOP.length;
      if (RG.hot) RG.hot(400, y - 16, 280, 34, () => { S.sel = SHOP.length; RG.press('Enter'); });
      ctx.fillStyle = on ? '#ffd23f' : 'rgba(255,210,63,.25)'; ctx.fillRect(400, y - 16, 280, 34);
      RG.text(ctx, '⚔ ' + (S.wave + 1) + '. DALGAYI BAŞLAT', 540, y + 1, { size: 16, color: on ? '#000' : '#fff', shadow: !on });
      RG.text(ctx, '↑ ↓ seç  •  Enter / Space al', 540, 458, { size: 12, color: '#8f87bd' });
    }
    return { update, draw, dbg: () => ({ S, K, A }) };
  }

  Portal.register('kale-savunma-ikilisi', {
    controls: [['WASD', 'Şövalye'], ['Space', 'Kılıç'], ['S', 'Kalkan'], ['↑↓', 'Okçu nişan'], ['Enter', 'Tut-bırak ok'], ['Tab', 'Tek kişide değiştir']],
    touch(mode) {
      if (String(mode).indexOf('2p') === 0) return {
        tap: false, leftTitle: 'ŞÖVALYE', rightTitle: 'OKÇU',
        left: [[{ k: 'KeyW', l: 'ZIPLA', c: C1 }, { k: 'KeyS', l: 'KALKAN' }, { k: 'Space', l: 'KILIÇ', c: '#ff8a1f' }], [{ k: 'KeyA', l: '◀' }, { k: 'KeyD', l: '▶' }]],
        right: [[{ col: [{ k: 'ArrowUp', l: '▲' }, { k: 'ArrowDown', l: '▼' }] }, { k: 'Enter', l: 'OK', big: true, c: C2 }]],
      };
      return {
        tap: false,
        left: [[{ k: 'ArrowUp', l: '▲' }, { k: 'ArrowDown', l: '▼' }], [{ k: 'ArrowLeft', l: '◀' }, { k: 'ArrowRight', l: '▶' }]],
        right: [[{ k: 'Tab', l: '⇄', c: '#ffd23f' }], [{ k: 'Space', l: 'SALDIR', big: true, c: '#ff8a1f' }]],
      };
    },
    modes(s) {
      const un = s.un || 1, st = s.st || [];
      const list = [];
      for (const p of ['2p', '1p']) CASTLES.forEach((c, i) => list.push({
        id: p + i, label: (i + 1) + '. ' + c.n + (p === '1p' ? ' • Tek' : ''), locked: i >= un,
        sub: i >= un ? 'Önceki kaleyi kurtar' : (st[i] ? stars(st[i]) + ' • ' : '') + '10 dalga + boss',
      }));
      list.push({ id: '2p-sonsuz', label: 'Sonsuz (2 Kişi)', sub: 'Rekor ' + (s.endless || 0) + ' dalga' });
      list.push({ id: '1p-sonsuz', label: 'Sonsuz (Tek)', sub: 'Rekor ' + (s.endless || 0) + ' dalga' });
      return list;
    },
    stat(s) {
      if (!s.played) return '';
      const tot = (s.st || []).reduce((a, b) => a + (b || 0), 0);
      return (s.champ ? '🏆 ' : '') + 'Kale ★' + tot + '/15 • Sonsuz ' + (s.endless || 0) + ' dalga';
    },
    cover, create,
  });
})();
