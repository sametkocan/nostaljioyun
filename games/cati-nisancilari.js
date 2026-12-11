/* ==========================================================
   ÇATI KESKİN NİŞANCILARI  (iki tuşlu fizik düellosu)
   İki nişancı çatının üstünde, sürekli öne arkaya sallanıyor.
   Sadece iki tuş var:
     ZIPLA: sallandığın yöne doğru zıplarsın (öne eğikken ileri, arkaya eğikken geri).
     ATEŞ : basılı tuttukça kol yukarı kalkar, bırakınca ateş eder.
   Mermi rakibi geri iter (havadayken daha çok), silah da seni geri teper.
   Rakibi çatıdan düşüren turu alır. 5 tur: 3 alan kazanır.
   Her tur farklı çatı ve silah. 20 saniyeden sonra çatı kenarları çöker.
   Tuşlar: 1P W zıpla, E ateş • 2P ↑ zıpla, Enter ateş (tek kişide hepsi çalışır).
   Modlar: Bota Karşı, 2 Oyuncu, 10 aşamalı Kariyer (yıldızlı, kayıtlı).
   ========================================================== */
(function () {
  'use strict';
  const W = 960, H = 540, GRAV = 1500, JUMP = 600, WIN = 3, ROOF = 380;
  const C1 = '#4fc3ff', C2 = '#ff5a4a';
  const ROOFS = [
    { n: 'Düz Çatı', segs: [[230, 730]], fr: 6 },
    { n: 'Bacalı Çatı', segs: [[220, 740]], fr: 6, chim: true },
    { n: 'Buzlu Çatı', segs: [[230, 730]], fr: 1.1, ice: true },
    { n: 'Dar Çatı', segs: [[300, 660]], fr: 6 },
    { n: 'Kırık Çatı', segs: [[200, 440], [520, 760]], fr: 6 },
  ];
  // spd = mermi hızı, k = itme, rec = geri tepme, cd = bekleme, n = saçma sayısı, spr = saçılma, g = mermi düşüşü, life = menzil (s)
  const GUNS = [
    { n: 'Tabanca', spd: 1300, k: 340, rec: 70, cd: 0.45, n1: 1, spr: 0, g: 120, life: 1.2, col: '#ffe94a' },
    { n: 'Pompalı', spd: 1000, k: 110, rec: 190, cd: 0.8, n1: 5, spr: 0.13, g: 260, life: 0.45, col: '#ffb347' },
    { n: 'Keskin Nişancı', spd: 2600, k: 520, rec: 150, cd: 1.2, n1: 1, spr: 0, g: 0, life: 1, col: '#9fe0ff' },
    { n: 'Makineli', spd: 1400, k: 140, rec: 45, cd: 0.55, n1: 1, burst: 3, spr: 0.04, g: 100, life: 1, col: '#ff7aff' },
  ];
  const CAREER = [
    { n: 'Güvercin Avcısı', s: 0.15 }, { n: 'Antenci Cemil', s: 0.25 }, { n: 'Baca Temizleyicisi', s: 0.35 },
    { n: 'Kiremit Kral', s: 0.45 }, { n: 'Gece Bekçisi', s: 0.52 }, { n: 'Çatı Kedisi', s: 0.6 },
    { n: 'Paraşütçü', s: 0.68 }, { n: 'Yağmur Avcısı', s: 0.76 }, { n: 'Gökdelen Hayaleti', s: 0.85 },
    { n: 'Şehrin Efendisi', s: 0.93 },
  ];
  const stars = (n) => '★★★'.slice(0, n) + '☆☆☆'.slice(0, 3 - n);
  function bang(heavy) {
    const S = RG.sound; if (!S || !S.ac || S.muted) return;
    S.noise({ dur: heavy ? 0.4 : 0.18, f0: heavy ? 3000 : 4500, f1: 300, vol: heavy ? 0.5 : 0.35 });
    S.tone({ type: 'square', f0: heavy ? 220 : 420, f1: 60, dur: heavy ? 0.25 : 0.1, vol: 0.15 });
  }

  function drawCity(ctx, t) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#070418'); g.addColorStop(0.6, '#2a1650'); g.addColorStop(1, '#5a2a5a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 50; i++) { ctx.fillStyle = 'rgba(255,255,255,' + (0.25 + 0.25 * Math.sin(t * 1.5 + i * 3)) + ')'; ctx.fillRect((i * 197) % W, (i * 89) % 230, 2, 2); }
    ctx.fillStyle = '#fff6d8'; ctx.beginPath(); ctx.arc(820, 90, 38, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,246,216,.08)'; ctx.beginPath(); ctx.arc(820, 90, 80, 0, 7); ctx.fill();
    // uzak binalar
    const far = [[0, 250, 70], [60, 210, 60], [130, 270, 80], [215, 190, 55], [280, 240, 90], [380, 170, 50], [440, 230, 75], [530, 200, 60], [600, 260, 85], [700, 180, 55], [760, 230, 70], [840, 200, 65], [900, 250, 60]];
    ctx.fillStyle = '#1a1036';
    for (const [x, y, w] of far) ctx.fillRect(x, y, w, H);
    ctx.fillStyle = 'rgba(255,210,120,.35)';
    far.forEach(([x, y, w], i) => { for (let yy = y + 14; yy < 470; yy += 22) for (let xx = x + 8; xx < x + w - 10; xx += 16) if (((xx * 7 + yy * 3 + i) % 5) < 2) ctx.fillRect(xx, yy, 6, 9); });
    // liman suyu
    const wg = ctx.createLinearGradient(0, 470, 0, H);
    wg.addColorStop(0, '#102a50'); wg.addColorStop(1, '#06142a');
    ctx.fillStyle = wg; ctx.fillRect(0, 470, W, H - 470);
    ctx.strokeStyle = 'rgba(160,200,255,.25)'; ctx.lineWidth = 2;
    for (let i = 0; i < 12; i++) { const x = (i * 97 + t * 25) % (W + 60) - 30, y = 482 + (i % 4) * 14; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 30, y); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,246,216,.15)'; ctx.fillRect(800, 478, 40, 4); ctx.fillRect(790, 500, 60, 3);
  }
  function drawRoof(ctx, segs, roof, t) {
    for (const [a, b] of segs) {
      if (b - a < 4) continue;
      // bina gövdesi
      ctx.fillStyle = '#2a1a2a'; ctx.fillRect(a + 6, ROOF + 18, b - a - 12, 200);
      ctx.fillStyle = 'rgba(255,220,140,.5)';
      for (let y = ROOF + 36; y < 480; y += 30) for (let x = a + 20; x < b - 26; x += 34) if (((x + y) / 2) % 3 < 2) ctx.fillRect(x, y, 12, 16);
      // çatı yüzeyi
      ctx.fillStyle = roof.ice ? '#bfe8ff' : '#7a4a3a'; ctx.fillRect(a, ROOF, b - a, 18);
      ctx.fillStyle = roof.ice ? '#e8f8ff' : '#9a5a44'; ctx.fillRect(a, ROOF, b - a, 5);
      ctx.fillStyle = 'rgba(0,0,0,.25)';
      if (!roof.ice) for (let x = a + 10; x < b - 4; x += 22) ctx.fillRect(x, ROOF + 7, 2, 9);
    }
    if (roof.chim) {
      ctx.fillStyle = '#6a3a2a'; ctx.fillRect(458, ROOF - 70, 44, 70);
      ctx.fillStyle = '#4a2a1a'; ctx.fillRect(452, ROOF - 78, 56, 12);
      ctx.strokeStyle = 'rgba(0,0,0,.3)'; ctx.lineWidth = 1;
      for (let y = ROOF - 64; y < ROOF; y += 12) { ctx.beginPath(); ctx.moveTo(458, y); ctx.lineTo(502, y); ctx.stroke(); }
      ctx.fillStyle = 'rgba(200,200,220,.12)';
      for (let i = 0; i < 4; i++) { const k = (t * 0.4 + i / 4) % 1; ctx.beginPath(); ctx.arc(480 + Math.sin(k * 6 + i) * 10, ROOF - 85 - k * 90, 8 + k * 14, 0, 7); ctx.fill(); }
    }
  }

  // nişancı çizimi: ayak (x,y), eğilme lean, kol açısı aim (dünya, yukarı +)
  function drawShooter(ctx, p, t) {
    const f = p.face;
    ctx.save(); ctx.translate(p.x, p.y);
    ctx.scale(f, 1);
    ctx.rotate(p.lean);
    // bacaklar
    ctx.strokeStyle = '#2a2a3a'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    const air = p.ground ? 0 : 1;
    ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(-7 - air * 4, -2 + air * -6); ctx.moveTo(0, -22); ctx.lineTo(7 + air * 6, -2 + air * -8); ctx.stroke();
    ctx.fillStyle = '#111'; ctx.fillRect(-12 - air * 4, -4 - air * 6, 10, 5); ctx.fillRect(4 + air * 6, -4 - air * 8, 11, 5);
    // gövde (ceket)
    ctx.fillStyle = p.coat; ctx.beginPath(); ctx.moveTo(-10, -22); ctx.lineTo(10, -22); ctx.lineTo(9, -50); ctx.lineTo(-9, -50); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.15)'; ctx.fillRect(-2, -50, 3, 28);
    // kafa
    ctx.fillStyle = '#f0c49c'; ctx.beginPath(); ctx.arc(1, -62, 11, 0, 7); ctx.fill();
    ctx.fillStyle = '#111'; ctx.fillRect(5, -65, 3, 3);
    // şapka
    if (p.hat === 'cap') { ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(1, -66, 11, Math.PI, 0); ctx.fill(); ctx.fillRect(4, -68, 14, 4); }
    else if (p.hat === 'band') { ctx.fillStyle = p.c; ctx.fillRect(-10, -70, 22, 5); ctx.fillRect(-15, -68, 6, 3); }
    else { ctx.fillStyle = '#222'; ctx.fillRect(-10, -78, 22, 10); ctx.fillRect(-14, -69, 30, 3); ctx.fillStyle = p.c; ctx.fillRect(-10, -71, 22, 3); }
    ctx.restore();
    // kol + silah (dünya açısıyla)
    const sh = shoulder(p);
    const dx = Math.cos(p.aimW) * f, dy = -Math.sin(p.aimW);
    ctx.strokeStyle = p.coat; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(sh.x, sh.y); ctx.lineTo(sh.x + dx * 20, sh.y + dy * 20); ctx.stroke();
    ctx.save(); ctx.translate(sh.x + dx * 20, sh.y + dy * 20); ctx.rotate(Math.atan2(dy, dx));
    const len = p.gun.n === 'Keskin Nişancı' ? 34 : p.gun.n === 'Pompalı' ? 26 : p.gun.n === 'Makineli' ? 24 : 14;
    ctx.fillStyle = '#3a3a44'; ctx.fillRect(-4, -3, len, 6);
    ctx.fillStyle = '#5a3a2a'; ctx.fillRect(-4, 0, 7, 8);
    if (p.gun.n === 'Keskin Nişancı') { ctx.fillStyle = '#222'; ctx.fillRect(4, -8, 12, 4); }
    if (p.flash > 0) { ctx.fillStyle = 'rgba(255,230,120,' + p.flash * 5 + ')'; ctx.beginPath(); ctx.moveTo(len, -6); ctx.lineTo(len + 20, 0); ctx.lineTo(len, 6); ctx.fill(); }
    ctx.restore();
    // nişan çizgisi (ateş tuşu basılıyken)
    if (p.hold >= 0 && p.showAim) {
      ctx.strokeStyle = p.c; ctx.globalAlpha = 0.35; ctx.setLineDash([5, 7]); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(sh.x + dx * 40, sh.y + dy * 40); ctx.lineTo(sh.x + dx * 150, sh.y + dy * 150); ctx.stroke();
      ctx.setLineDash([]); ctx.globalAlpha = 1;
    }
  }
  function shoulder(p) { return { x: p.x + p.face * Math.sin(p.lean) * 46, y: p.y - Math.cos(p.lean) * 46 }; }
  function head(p) { return { x: p.x + p.face * Math.sin(p.lean) * 62, y: p.y - Math.cos(p.lean) * 62 }; }

  function cover(ctx, w, h, t) {
    ctx.save(); ctx.scale(w / W, h / H);
    drawCity(ctx, t);
    drawRoof(ctx, ROOFS[1].segs, ROOFS[1], t);
    const l1 = Math.sin(t * 2.2) * 0.35, l2 = Math.sin(t * 2.2 + 2) * 0.35;
    const aim = ((t * 0.8) % 1) * 1.1;
    drawShooter(ctx, { x: 340, y: ROOF, face: 1, lean: l1, aimW: aim - l1 * 0.6, c: C1, coat: '#1f4a7a', hat: 'cap', gun: GUNS[0], ground: true, hold: 0, showAim: true, flash: 0 }, t);
    drawShooter(ctx, { x: 620, y: ROOF - Math.abs(Math.sin(t * 3)) * 40, face: -1, lean: l2, aimW: 0.2, c: C2, coat: '#7a1f2a', hat: 'band', gun: GUNS[2], ground: false, hold: -1, flash: 0 }, t);
    RG.text(ctx, 'ÇATI NİŞANCILARI', 480, 160, { size: 64, color: '#fff', glow: '#ffb347' });
    ctx.restore();
  }

  function create(host) {
    const mode = host.mode || 'b';
    const lv = /^L\d+$/.test(mode) ? +mode.slice(1) : -1;
    const two = mode === '2p';
    const skill = lv >= 0 ? CAREER[lv].s : 0.5;
    const parts = new RG.Particles();
    const P = [0, 1].map((i) => ({
      i, c: i ? C2 : C1, coat: i ? '#7a1f2a' : '#1f4a7a', hat: i ? 'band' : 'cap',
      name: i ? (two ? '2P' : (lv >= 0 ? CAREER[lv].n.toLocaleUpperCase('tr') : 'BOT')) : (two ? '1P' : 'SEN'),
      bot: i === 1 && !two, wins: 0, phase: i * 2.1,
      keys: i === 0 ? (two ? { j: ['KeyW'], f: ['KeyE'] } : { j: ['KeyW', 'ArrowUp'], f: ['KeyE', 'Enter', 'Space'] }) : { j: ['ArrowUp'], f: ['Enter'] },
    }));
    if (lv === CAREER.length - 1) P[1].hat = 'top';
    let round = 0, state = 'intro', stT = 0, roundT = 0, matchT = 0, roof = ROOFS[0], gun = GUNS[0], segs = [], bullets = [], shake = 0;
    let done = false, earned = 0, lostRound = false, rWinner = -1, splash = [];
    const ai = { cd: 1, target: 0.3, jumpCd: 0 };
    // tur sırası: önce düz çatı + tabanca, sonra karışık
    const rOrder = [0, 1, 2, 3, 4].sort(() => Math.random() - 0.5); rOrder.unshift(rOrder.splice(rOrder.indexOf(0), 1)[0]);
    const gOrder = [0, 1, 2, 3].sort(() => Math.random() - 0.5); gOrder.unshift(gOrder.splice(gOrder.indexOf(0), 1)[0]); gOrder.push(RG.randInt(0, 3));

    function setupRound() {
      roof = ROOFS[rOrder[round % rOrder.length]];
      gun = GUNS[gOrder[round % gOrder.length]];
      segs = roof.segs.map((s) => s.slice());
      const L = segs[0][0], R = segs[segs.length - 1][1];
      P[0].x = L + 90; P[1].x = R - 90;
      for (const p of P) Object.assign(p, { y: ROOF, vx: 0, vy: 0, ground: true, lean: 0, wob: 0, wobV: 0, hold: -1, aimW: 0, cd: 0.4, flash: 0, fallen: false, burst: 0, burstT: 0, gun, showAim: !p.bot });
      bullets = []; roundT = 0; state = 'intro'; stT = 0; rWinner = -1;
      ai.cd = RG.rand(0.6, 1.4); ai.jumpCd = 0.5;
    }
    setupRound();

    function groundAt(x) { for (const [a, b] of segs) if (x >= a && x <= b) return true; return false; }
    function chimHit(x, y) { return roof.chim && x > 458 && x < 502 && y > ROOF - 78; }

    function shoot(p) {
      const sh = shoulder(p);
      for (let k = 0; k < gun.n1; k++) {
        const a = p.aimW + RG.rand(-gun.spr, gun.spr);
        const dx = Math.cos(a) * p.face, dy = -Math.sin(a);
        bullets.push({ x: sh.x + dx * 40, y: sh.y + dy * 40, vx: dx * gun.spd * RG.rand(0.95, 1.05), vy: dy * gun.spd, life: gun.life, by: p.i, k: gun.k });
      }
      const rec = gun.rec * (p.ground ? 1 : 1.8);
      p.vx -= Math.cos(p.aimW) * p.face * rec; if (!p.ground) p.vy += Math.sin(p.aimW) * rec * 0.6;
      p.wobV -= 2.5 * (gun.rec / 100);
      p.flash = 0.08; bang(gun.k > 300 || gun.n1 > 1);
      parts.burst(sh.x + Math.cos(p.aimW) * p.face * 44, sh.y - Math.sin(p.aimW) * 44, { n: 6, color: ['#fff', gun.col], speed: 120, life: 0.2 });
    }

    function botThink(p, o, dt) {
      const out = { jump: false, fire: false };
      ai.cd -= dt; ai.jumpCd -= dt;
      const sh = shoulder(p), hd = head(o);
      // hedef: rakibin gövdesi, havadaysa biraz önü
      const tx = o.x + o.vx * 0.08, ty = (o.y - 40) + o.vy * 0.08;
      const want = Math.atan2(-(ty - sh.y), Math.abs(tx - sh.x));
      const L = segs[0][0], R = segs[segs.length - 1][1];
      const edgeD = p.face < 0 ? R - p.x : p.x - L; // arkamdaki kenara uzaklık
      // kaçınma: rakip nişan alıyor ve namlu bana dönüyorsa zıpla (geriye eğikken ve kenardayken asla)
      const oSh = shoulder(o);
      const oWant = Math.atan2(-((p.y - 40) - oSh.y), Math.abs(p.x - oSh.x));
      if (o.hold >= 0 && Math.abs(o.aimW - oWant) < 0.18 && p.ground && ai.jumpCd <= 0 && p.lean > -0.05 && (edgeD > 130 || p.lean > 0.1) && Math.random() < skill * 0.12) { out.jump = true; ai.jumpCd = 0.8; }
      // kenara yakınsa öne eğik anı kollayıp merkeze zıpla
      if (edgeD < 60 + skill * 60 && p.ground && p.lean > 0.08 && ai.jumpCd <= 0 && Math.random() < 0.2 + skill * 0.6) { out.jump = true; ai.jumpCd = 0.5; }
      // kırık çatıda boşluğa düşme
      if (roof.segs.length > 1 && p.ground && Math.abs(p.x - (p.face < 0 ? segs[1][0] : segs[0][1])) < 25 && p.lean < 0 && ai.jumpCd <= 0) { out.jump = true; ai.jumpCd = 0.6; }
      const risky = !p.ground && edgeD < 170 * skill + 40; // havada geri tepme kenardan düşürebilir
      // ateş
      if (p.hold < 0) {
        if (ai.cd <= 0 && p.cd <= 0 && !risky && !(edgeD < 40 && Math.random() > skill)) { out.fire = true; ai.target = want + RG.rand(-1, 1) * (1 - skill) * 0.35; }
      } else {
        out.fire = true;
        const reached = p.aimW >= ai.target || p.hold > 1.15;
        if (reached) { out.fire = false; ai.cd = RG.rand(0.25, 0.9) * (1.6 - skill); }
      }
      return out;
    }

    function endRound(w) {
      if (state !== 'play') return;
      state = 'fall'; stT = 0; rWinner = w;
      if (w >= 0) { P[w].wins++; if (!two && w === 1) lostRound = true; }
      setTimeout(() => host.sfx(w < 0 ? 'lose' : (two || w === 0) ? 'coin' : 'lose'), 300);
    }
    function finish() {
      if (done) return; done = true;
      state = 'end'; stT = 0;
      const s = host.load(), upd = { played: (s.played || 0) + 1 };
      const won = P[0].wins >= WIN;
      if (lv >= 0) {
        earned = won ? 1 + (!lostRound ? 1 : 0) + (matchT < 60 ? 1 : 0) : 0;
        const st = (s.st || []).slice(); st[lv] = Math.max(st[lv] || 0, earned); upd.st = st;
        if (won) upd.lv = Math.max(s.lv || 0, Math.min(CAREER.length - 1, lv + 1));
        if (won && lv === CAREER.length - 1) upd.champ = 1;
      }
      if (!two && won) upd.wins = (s.wins || 0) + 1;
      host.save(upd);
      setTimeout(() => host.sfx(two || won ? 'win' : 'lose'), 400);
    }

    function update(dt) {
      parts.update(dt);
      stT += dt; shake = Math.max(0, shake - dt * 30);
      for (const s of splash) s.t += dt;
      const anyKey = () => host.hit('Space') || host.hit('Enter') || host.hit('Tap') || host.hit('KeyE') || host.hit('KeyW') || host.hit('ArrowUp');
      if (state === 'end') {
        if (stT > 1.5 && anyKey()) {
          if (lv >= 0 && P[0].wins >= WIN && lv < CAREER.length - 1) host.setMode('L' + (lv + 1));
          else host.setMode(mode);
        }
        return;
      }
      if (state === 'intro') { sway(dt); if (stT > 1.5) { state = 'play'; stT = 0; host.sfx('whistle'); } return; }
      if (state === 'play') { roundT += dt; matchT += dt; }
      // çatı kenarları çöker
      if (state === 'play' && roundT > 20) {
        const sp = 14 * dt;
        segs[0][0] += sp; segs[segs.length - 1][1] -= sp;
        if (Math.random() < dt * 8) parts.burst(segs[0][0], ROOF + 6, { n: 2, color: '#7a4a3a', speed: 60, life: 0.8, gravity: 600 });
        if (Math.random() < dt * 8) parts.burst(segs[segs.length - 1][1], ROOF + 6, { n: 2, color: '#7a4a3a', speed: 60, life: 0.8, gravity: 600 });
      }
      sway(dt);
      for (const p of P) {
        const o = P[1 - p.i];
        p.face = o.x >= p.x ? 1 : -1;
        p.cd -= dt; p.flash = Math.max(0, p.flash - dt);
        let jump = false, fireDown = false;
        if (state === 'play' && !p.fallen) {
          if (p.bot) { const c = botThink(p, o, dt); jump = c.jump; fireDown = c.fire; }
          else {
            jump = p.keys.j.some((k) => host.hit(k)) || (!two && host.hit('Tap'));
            fireDown = p.keys.f.some((k) => host.down(k));
          }
        }
        if (jump && p.ground) {
          p.vy = -JUMP; p.ground = false;
          p.vx += p.face * Math.sin(p.lean) * 340;
          host.sfx('jump');
        }
        // ateş: basılı tut = kol kalkar, bırak = ateş
        if (fireDown && p.hold < 0 && p.cd <= 0) p.hold = 0;
        if (p.hold >= 0) {
          p.hold += dt;
          if (!fireDown) { p.hold = -1; shoot(p); p.cd = gun.cd; if (gun.burst) { p.burst = gun.burst - 1; p.burstT = 0.08; } }
        }
        if (p.burst > 0) { p.burstT -= dt; if (p.burstT <= 0) { p.burst--; p.burstT = 0.08; shoot(p); } }
        const lift = p.hold >= 0 ? Math.min(1.3, p.hold * 1.25) : 0;
        p.aimW = -0.12 + lift - p.lean * 0.6;
        // fizik
        p.vy += GRAV * dt;
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (!p.fallen && p.vy >= 0 && p.y >= ROOF && p.y - p.vy * dt <= ROOF + 2 && groundAt(p.x)) {
          if (!p.ground && p.vy > 300) parts.burst(p.x, ROOF, { n: 5, color: roof.ice ? '#fff' : '#9a5a44', speed: 80, life: 0.3 });
          p.y = ROOF; p.vy = 0; p.ground = true;
        } else if (p.y > ROOF + 1 || !groundAt(p.x)) p.ground = false;
        if (p.ground) p.vx *= Math.exp(-roof.fr * dt);
        else p.vx *= Math.exp(-0.15 * dt);
        // baca: gövde çarpışması
        if (roof.chim && p.y > ROOF - 78) {
          if (p.x > 446 && p.x < 480) { p.x = 446; p.vx = Math.min(0, p.vx) * -0.2; }
          if (p.x < 514 && p.x >= 480) { p.x = 514; p.vx = Math.max(0, p.vx) * -0.2; }
        }
        if (roof.chim && p.vy >= 0 && p.x > 452 && p.x < 508 && p.y >= ROOF - 78 && p.y - p.vy * dt <= ROOF - 76) { p.y = ROOF - 78; p.vy = 0; p.ground = true; }
        if (p.ground && p.y < ROOF - 1 && !(p.x > 452 && p.x < 508)) p.ground = false;
        // düşme
        if (!p.fallen && p.y > ROOF + 40) { p.fallen = true; host.sfx('die'); shake = 6; }
        if (p.fallen && p.y > 480 && !p.splashed) { p.splashed = true; splash.push({ x: p.x, t: 0 }); parts.burst(p.x, 480, { n: 30, color: ['#9fd0ff', '#fff'], speed: 260, life: 0.8, gravity: 700, angle: -Math.PI / 2, spread: 0.8 }); host.sfx('explosion'); }
      }
      // mermiler
      for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i];
        b.life -= dt; b.vy += gun.g * dt;
        const steps = 3;
        let dead = b.life <= 0;
        for (let s = 0; s < steps && !dead; s++) {
          b.x += b.vx * dt / steps; b.y += b.vy * dt / steps;
          if (chimHit(b.x, b.y)) { dead = true; parts.burst(b.x, b.y, { n: 6, color: '#9a5a44', speed: 100, life: 0.3 }); host.sfx('bounce'); break; }
          const o = P[1 - b.by];
          if (o.fallen) continue;
          const hd = head(o), shd = shoulder(o);
          const headHit = Math.hypot(b.x - hd.x, b.y - hd.y) < 12;
          const bodyHit = segDist(b.x, b.y, o.x, o.y - 4, shd.x, shd.y) < 11;
          if (headHit || bodyHit) {
            dead = true;
            const dir = Math.sign(b.vx) || 1;
            const k = b.k * (headHit ? 1.35 : 1) * (o.ground ? 1 : 1.35);
            o.vx += dir * k; o.vy -= k * 0.42; o.ground = false;
            o.wobV += dir * o.face * (headHit ? 7 : 4);
            shake = Math.max(shake, headHit ? 7 : 4);
            host.sfx(headHit ? 'heavy' : 'hit');
            parts.burst(b.x, b.y, { n: headHit ? 18 : 10, color: headHit ? ['#ffe94a', '#fff'] : ['#ff5a4a', '#fff'], speed: 200, life: 0.4 });
          }
        }
        if (dead || b.x < -40 || b.x > W + 40 || b.y > H) bullets.splice(i, 1);
      }
      if (state === 'play') {
        const f0 = P[0].fallen, f1 = P[1].fallen;
        if (f0 || f1) endRound(f0 && f1 ? -1 : f0 ? 1 : 0);
      }
      if (state === 'fall' && stT > 1.8) {
        if (P[0].wins >= WIN || P[1].wins >= WIN) return finish();
        if (rWinner >= 0) round++;
        splash = []; for (const p of P) p.splashed = false;
        setupRound();
      }
    }
    function sway(dt) {
      for (const p of P) {
        p.phase += dt * (2.1 + (p.ground ? 0 : 1.2));
        p.wobV += (-34 * p.wob - 5 * p.wobV) * dt; p.wob += p.wobV * dt;
        p.lean = Math.sin(p.phase) * 0.38 + p.wob;
      }
    }
    function segDist(px, py, ax, ay, bx, by) {
      const vx = bx - ax, vy = by - ay, l2 = vx * vx + vy * vy;
      const t = RG.clamp(((px - ax) * vx + (py - ay) * vy) / l2, 0, 1);
      return Math.hypot(px - ax - vx * t, py - ay - vy * t);
    }

    function draw(ctx) {
      const t = performance.now() / 1000;
      ctx.save();
      if (shake > 0) ctx.translate(RG.rand(-shake, shake), RG.rand(-shake, shake));
      drawCity(ctx, t);
      drawRoof(ctx, segs, roof, t);
      for (const p of P) drawShooter(ctx, p, t);
      for (const b of bullets) {
        ctx.strokeStyle = gun.col; ctx.lineWidth = 3; ctx.shadowColor = gun.col; ctx.shadowBlur = 8;
        const l = gun.spd > 2000 ? 0.025 : 0.012;
        ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - b.vx * l, b.y - b.vy * l); ctx.stroke();
        ctx.shadowBlur = 0;
      }
      for (const s of splash) if (s.t < 1) { ctx.strokeStyle = 'rgba(200,230,255,' + (1 - s.t) + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(s.x, 482, 20 + s.t * 70, 5 + s.t * 8, 0, 0, 7); ctx.stroke(); }
      parts.draw(ctx);
      ctx.restore();
      // HUD
      for (let i = 0; i < 2; i++) {
        const p = P[i], x = i ? W - 210 : 20;
        ctx.fillStyle = 'rgba(5,3,15,.8)'; ctx.fillRect(x, 12, 190, 48);
        ctx.strokeStyle = p.c; ctx.lineWidth = 2; ctx.strokeRect(x, 12, 190, 48);
        RG.text(ctx, (p.name.length > 16 ? p.name.slice(0, 16) : p.name) + (p.bot ? '' : two ? (i ? ' [↑ Enter]' : ' [W E]') : ''), x + 95, 26, { size: 11, color: p.c, shadow: false });
        for (let r = 0; r < WIN; r++) { ctx.fillStyle = r < p.wins ? p.c : 'rgba(255,255,255,.15)'; ctx.fillRect(x + 50 + r * 34, 38, 24, 12); }
      }
      RG.text(ctx, 'TUR ' + (round + 1) + ' • ' + roof.n + ' • ' + gun.n, 480, 24, { size: 14, color: '#fff' });
      if (lv >= 0) RG.text(ctx, 'KARİYER ' + (lv + 1) + '/10', 480, 46, { size: 11, color: '#ffd27a', shadow: false });
      if (state === 'play' && roundT > 17 && roundT < 21) RG.text(ctx, 'ÇATI ÇÖKÜYOR!', 480, 110, { size: 24, color: '#ff5a4a', glow: '#000' });
      if (state === 'intro') {
        RG.text(ctx, 'TUR ' + (round + 1), 480, 150, { size: 46, color: '#fff', glow: '#ffb347' });
        RG.text(ctx, roof.n.toLocaleUpperCase('tr') + '  •  ' + gun.n.toLocaleUpperCase('tr'), 480, 195, { size: 20, color: gun.col });
        if (round === 0 && P[0].wins + P[1].wins === 0) RG.text(ctx, RG.touchUI ? 'ZIPLA • ATEŞ tuşunu basılı tut, bırak: ateş' : two ? 'W / ↑ zıpla • E / Enter basılı tut, bırak: ateş' : 'W zıpla • E (Enter/Space) basılı tut, bırak: ateş', 480, 232, { size: 14, color: '#ddd' });
      }
      if (state === 'fall' && stT > 0.3) {
        const w = rWinner >= 0 ? P[rWinner] : null;
        RG.text(ctx, w ? w.name + ' TURU ALDI!' : 'İKİSİ DE DÜŞTÜ!', 480, 150, { size: 36, color: w ? w.c : '#fff', glow: '#000' });
      }
      if (state === 'end' && stT > 0.3) {
        ctx.fillStyle = 'rgba(0,0,0,.78)'; ctx.fillRect(0, 150, W, 230);
        const won = P[0].wins >= WIN;
        RG.text(ctx, 'MAÇ BİTTİ  ' + P[0].wins + ' - ' + P[1].wins, 480, 185, { size: 20, color: '#ddd' });
        RG.text(ctx, two ? (won ? '1P' : '2P') + ' KAZANDI!' : won ? 'ÇATILARIN HAKİMİ SENSİN!' : P[1].name + ' KAZANDI', 480, 232, { size: 36, color: won ? C1 : C2, glow: '#fff' });
        if (lv >= 0) {
          RG.text(ctx, stars(earned), 480, 280, { size: 32, color: '#ffe94a', glow: '#ffe94a' });
          RG.text(ctx, '★ Kazan   ★ Hiç tur kaybetme   ★ 60 saniyeden kısa sürede bitir', 480, 312, { size: 12, color: '#ccc' });
          if (won && lv === CAREER.length - 1) RG.text(ctx, '🏆 ŞEHRİN YENİ EFENDİSİ!', 480, 336, { size: 18, color: '#ffe94a' });
        }
        if (stT > 1.5) RG.text(ctx, lv >= 0 && won && lv < CAREER.length - 1 ? 'Bir tuşa bas: Sıradaki rakip' : 'Bir tuşa bas: Tekrar', 480, 360, { size: 14, color: '#00f0ff' });
      }
    }
    return { update, draw };
  }

  Portal.register('cati-nisancilari', {
    controls: [['W', '1P zıpla'], ['E', '1P ateş (tut-bırak)'], ['↑', '2P zıpla'], ['Enter', '2P ateş']],
    touch(mode) {
      if (mode === '2p') return {
        tap: false, leftTitle: '1P', rightTitle: '2P',
        left: [[{ k: 'KeyW', l: 'ZIPLA', big: true, c: C1 }, { k: 'KeyE', l: 'ATEŞ', big: true, c: '#ffe94a' }]],
        right: [[{ k: 'Enter', l: 'ATEŞ', big: true, c: '#ffe94a' }, { k: 'ArrowUp', l: 'ZIPLA', big: true, c: C2 }]],
      };
      return { tap: false, left: [[{ k: 'KeyW', l: 'ZIPLA', big: true, c: C1 }]], right: [[{ k: 'KeyE', l: 'ATEŞ', big: true, c: '#ffe94a' }]] };
    },
    modes(s) {
      const st = s.st || [], open = s.lv || 0;
      return [
        { id: 'b', label: 'Bota Karşı', sub: '5 tur, 3 alan kazanır' },
        { id: '2p', label: '2 Oyuncu', sub: 'W+E ve ↑+Enter' },
      ].concat(CAREER.map((o, i) => ({ id: 'L' + i, label: 'Kariyer ' + (i + 1) + ': ' + o.n, sub: i <= open ? stars(st[i] || 0) : 'Önceki rakibi yen', locked: i > open })));
    },
    stat(s) {
      if (!s.played) return '';
      const tot = (s.st || []).reduce((a, b) => a + (b || 0), 0);
      return (s.champ ? '🏆 ' : '') + 'Kariyer ★' + tot + '/30' + (s.wins ? ' • ' + s.wins + ' galibiyet' : '');
    },
    cover, create,
  });
})();
