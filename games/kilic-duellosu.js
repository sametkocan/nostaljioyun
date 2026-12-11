/* ==========================================================
   KILIÇ DÜELLOSU  (eskrim, zamanlama ve okuma oyunu)
   İki eskrimci pistte. İleri-geri adım at, yüksek ya da alçak gard al,
   hamle yap. Hamle, kılıcının o anki yüksekliğine gider:
     - Rakibin gardı aynı yükseklikteyse SAVRULUR, sen sersemlersin.
     - Gard farklıysa İSABET.
     - Hamle hazırlanırken gardı değiştirirsen ALDATMA olur (yükseklik değişir).
     - Gelen hamleye son anda gard değiştirip karşılarsan KUSURSUZ KONTRA.
     - İkiniz aynı yükseklikte aynı anda saldırırsanız kılıçlar çarpışır.
     - Pist dışına itilen, rakibe puan verir.
   İlk 5 isabeti alan kazanır.
   Tuşlar: 1P A/D adım, W/S gard, F (Space) hamle • 2P ←/→, ↑/↓, Enter (L).
   ========================================================== */
(function () {
  'use strict';
  const W = 960, H = 540, FY = 430, PL = 90, PR = 870, WIN = 5;
  const C1 = '#4fc3ff', C2 = '#ff4a5a';
  const REACH = 150, LUNGE = 48, WIND = 0.17, ACT = 0.1, REC = 0.34;
  const ARENAS = [
    { n: 'Mum Işıklı Salon', sky: ['#1a0e22', '#3a1c2a'], floor: '#5a3a28', deco: 'candle' },
    { n: 'Kale Avlusu', sky: ['#0e1a2e', '#2a3a5a'], floor: '#4a4a52', deco: 'castle' },
    { n: 'Gemi Güvertesi', sky: ['#0a1830', '#e07a4a'], floor: '#7a5030', deco: 'ship' },
    { n: 'Ay Işığında Çatı', sky: ['#05030f', '#1a1440'], floor: '#3a2a3a', deco: 'moon' },
  ];
  // Turnuva: react = gard tepkisi (s), agg = saldırganlık, feint = aldatma, spd = adım hızı çarpanı
  const TOUR = [
    { n: 'Çırak Emre', react: 0.42, agg: 0.35, feint: 0.0, read: 0.2, col: '#7ac070' },
    { n: 'Kadet Lale', react: 0.38, agg: 0.45, feint: 0.05, read: 0.3, col: '#d0a0ff' },
    { n: 'Muhafız Orhan', react: 0.34, agg: 0.3, feint: 0.1, read: 0.45, col: '#a0a0a0' },
    { n: 'Hırçın Baran', react: 0.33, agg: 0.75, feint: 0.1, read: 0.3, col: '#ff8a3a' },
    { n: 'Kurnaz Defne', react: 0.3, agg: 0.5, feint: 0.4, read: 0.45, col: '#ff6ad5' },
    { n: 'Şövalye Tarık', react: 0.27, agg: 0.5, feint: 0.2, read: 0.6, col: '#c0c8d8' },
    { n: 'Gölge Mira', react: 0.25, agg: 0.6, feint: 0.45, read: 0.6, col: '#5a4a8a' },
    { n: 'Usta Kenan', react: 0.23, agg: 0.55, feint: 0.35, read: 0.75, col: '#e0c060' },
    { n: 'Kılıç Ustası Aras', react: 0.21, agg: 0.65, feint: 0.45, read: 0.8, col: '#40d0c0' },
    { n: 'Büyük Usta Kara', react: 0.19, agg: 0.7, feint: 0.5, read: 0.9, col: '#222' },
  ];
  const stars = (n) => '★★★'.slice(0, n) + '☆☆☆'.slice(0, 3 - n);
  function clang() {
    const S = RG.sound; if (!S || !S.ac || S.muted) return;
    S.tone({ type: 'triangle', f0: 2400, f1: 1800, dur: 0.35, vol: 0.14 });
    S.tone({ type: 'square', f0: 3600, f1: 3000, dur: 0.12, vol: 0.05 });
    S.noise({ dur: 0.06, f0: 6000, vol: 0.2, filter: 'highpass' });
  }

  function drawArena(ctx, ar, t) {
    const g = ctx.createLinearGradient(0, 0, 0, FY);
    g.addColorStop(0, ar.sky[0]); g.addColorStop(1, ar.sky[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, FY);
    if (ar.deco === 'candle') {
      for (let i = 0; i < 5; i++) {
        const x = 110 + i * 185;
        ctx.fillStyle = '#2a1520'; ctx.fillRect(x - 40, 60, 80, 220); // pencere/perde
        ctx.fillStyle = '#6a1a2a'; ctx.fillRect(x - 46, 50, 14, 250); ctx.fillRect(x + 32, 50, 14, 250);
        ctx.fillStyle = '#d8c8a0'; ctx.fillRect(x - 3, 300, 6, 24);
        const fl = Math.sin(t * 12 + i) * 2;
        ctx.fillStyle = '#ffd04a'; ctx.beginPath(); ctx.ellipse(x, 292 + fl * 0.3, 4, 8 + fl, 0, 0, 7); ctx.fill();
        const lg = ctx.createRadialGradient(x, 292, 2, x, 292, 80);
        lg.addColorStop(0, 'rgba(255,200,90,.35)'); lg.addColorStop(1, 'rgba(255,200,90,0)');
        ctx.fillStyle = lg; ctx.fillRect(x - 80, 212, 160, 160);
      }
    } else if (ar.deco === 'castle') {
      ctx.fillStyle = '#2a3040';
      for (let i = 0; i < 12; i++) ctx.fillRect(i * 84, 150, 60, 40);
      ctx.fillRect(0, 180, W, FY - 180);
      ctx.strokeStyle = 'rgba(0,0,0,.3)'; ctx.lineWidth = 2;
      for (let y = 200; y < FY; y += 30) for (let x = (y / 30 % 2) * 40; x < W; x += 80) ctx.strokeRect(x, y, 80, 30);
      ctx.fillStyle = '#1a1e2a'; ctx.beginPath(); ctx.moveTo(420, FY); ctx.lineTo(420, 280); ctx.arc(480, 280, 60, Math.PI, 0); ctx.lineTo(540, FY); ctx.fill();
      for (const x of [200, 760]) { ctx.fillStyle = '#ff7a2a'; ctx.beginPath(); ctx.ellipse(x, 250 + Math.sin(t * 9 + x) * 2, 7, 13, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#3a2a1a'; ctx.fillRect(x - 4, 262, 8, 30); }
    } else if (ar.deco === 'ship') {
      ctx.fillStyle = 'rgba(255,200,120,.8)'; ctx.beginPath(); ctx.arc(760, 260, 50, 0, 7); ctx.fill();
      ctx.fillStyle = '#123050'; ctx.fillRect(0, 300, W, 60);
      ctx.strokeStyle = 'rgba(255,255,255,.2)'; for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.moveTo(((i * 140 + t * 30) % W), 320 + (i % 3) * 12); ctx.lineTo(((i * 140 + t * 30) % W) + 40, 320 + (i % 3) * 12); ctx.stroke(); }
      ctx.fillStyle = '#4a2a14'; ctx.fillRect(470, 20, 16, FY - 20); ctx.fillRect(300, 70, 360, 10);
      ctx.fillStyle = 'rgba(240,230,210,.85)'; ctx.beginPath(); ctx.moveTo(310, 80); ctx.quadraticCurveTo(400, 160 + Math.sin(t) * 8, 310, 260); ctx.lineTo(650, 260); ctx.quadraticCurveTo(560, 160 + Math.sin(t) * 8, 650, 80); ctx.fill();
      ctx.fillStyle = '#6a3a1a'; ctx.fillRect(0, 360, W, 14);
      for (let x = 10; x < W; x += 50) ctx.fillRect(x, 360, 8, FY - 360);
    } else {
      ctx.fillStyle = '#f0f0ff'; ctx.beginPath(); ctx.arc(720, 110, 46, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(240,240,255,.1)'; ctx.beginPath(); ctx.arc(720, 110, 90, 0, 7); ctx.fill();
      for (let i = 0; i < 40; i++) { ctx.fillStyle = 'rgba(255,255,255,' + (0.3 + 0.3 * Math.sin(t * 2 + i)) + ')'; ctx.fillRect((i * 173) % W, (i * 71) % 220, 2, 2); }
      ctx.fillStyle = '#0e0a20';
      const bx = [0, 90, 170, 260, 380, 470, 600, 700, 820, 900];
      bx.forEach((x, i) => ctx.fillRect(x, 230 + (i * 37) % 90, 80, FY));
      ctx.fillStyle = 'rgba(255,220,120,.5)';
      bx.forEach((x, i) => { for (let k = 0; k < 4; k++) if ((i + k) % 3) ctx.fillRect(x + 12 + (k % 2) * 34, 260 + (i * 37) % 90 + Math.floor(k / 2) * 36, 12, 16); });
    }
    // pist
    ctx.fillStyle = ar.floor; ctx.fillRect(0, FY, W, H - FY);
    ctx.fillStyle = '#c8c8d0'; ctx.fillRect(PL - 10, FY, PR - PL + 20, 14);
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(PL - 10, FY + 14, PR - PL + 20, 6);
    ctx.fillStyle = '#ff4a4a'; ctx.fillRect(PL - 10, FY, 6, 14); ctx.fillRect(PR + 4, FY, 6, 14);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(479, FY, 2, 14);
    ctx.fillStyle = '#ffd24a'; ctx.fillRect(PL + 90, FY, 3, 14); ctx.fillRect(PR - 93, FY, 3, 14);
  }

  // fencer çizimi
  function drawFencer(ctx, f, t) {
    const x = f.x, face = f.face;
    ctx.save(); ctx.translate(x, FY);
    if (f.down > 0) { ctx.rotate(-face * f.down * 0.25); }
    ctx.scale(face, 1);
    const lunge = f.lungeK || 0;
    const bob = f.act === 'idle' ? Math.sin(t * 5 + f.seed) * 1.5 : 0;
    const suit = '#f4f4f8', acc = f.c;
    // gölge
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(10, 2, 46 + lunge * 20, 6, 0, 0, 7); ctx.fill();
    // bacaklar (en garde): arka bacak, ön bacak
    const hipX = -4 + lunge * 10, hipY = -70 + bob + lunge * 10;
    const frontFoot = 34 + lunge * 40, backFoot = -34 - lunge * 6;
    const step = f.stepPh ? Math.sin(f.stepPh) * 6 : 0;
    ctx.strokeStyle = suit; ctx.lineWidth = 13; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(hipX, hipY); ctx.lineTo(backFoot * 0.6 - step, -34); ctx.lineTo(backFoot - step, -4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(hipX, hipY); ctx.lineTo(frontFoot * 0.7 + step, -38 + lunge * 6); ctx.lineTo(frontFoot + step, -4); ctx.stroke();
    ctx.fillStyle = '#222'; ctx.fillRect(backFoot - step - 10, -6, 18, 6); ctx.fillRect(frontFoot + step - 6, -6, 20, 6);
    // gövde
    const shX = hipX + 8 + lunge * 16, shY = hipY - 52;
    ctx.strokeStyle = suit; ctx.lineWidth = 24;
    ctx.beginPath(); ctx.moveTo(hipX, hipY); ctx.lineTo(shX, shY); ctx.stroke();
    ctx.strokeStyle = acc; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(hipX - 2, hipY - 4); ctx.lineTo(shX - 2, shY + 6); ctx.stroke();
    // arka kol (yukarıda dengede)
    ctx.strokeStyle = suit; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(shX - 6, shY + 4); ctx.lineTo(shX - 30, shY - 10 + lunge * 30); ctx.lineTo(shX - 26 - lunge * 20, shY - 34 + lunge * 50); ctx.stroke();
    // kafa + maske
    ctx.fillStyle = suit; ctx.beginPath(); ctx.arc(shX + 6, shY - 20, 14, 0, 7); ctx.fill();
    ctx.fillStyle = '#1a1a22'; ctx.beginPath(); ctx.ellipse(shX + 14, shY - 20, 8, 13, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(160,160,180,.6)'; ctx.lineWidth = 1;
    for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(shX + 9, shY - 20 + k * 4); ctx.lineTo(shX + 20, shY - 20 + k * 4); ctx.stroke(); }
    ctx.fillStyle = acc; ctx.fillRect(shX - 8, shY - 6, 18, 5);
    // kılıç kolu
    const hand = swordHand(f);
    ctx.strokeStyle = suit; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(shX + 4, shY + 6); ctx.lineTo((shX + hand.x) / 2 + 4, (shY + hand.y) / 2 + 12); ctx.lineTo(hand.x, hand.y); ctx.stroke();
    ctx.fillStyle = acc; ctx.beginPath(); ctx.arc(hand.x, hand.y, 6, 0, 7); ctx.fill();
    // kılıç: kabza + çanak + ince bıçak
    ctx.save(); ctx.translate(hand.x, hand.y); ctx.rotate(hand.a);
    ctx.fillStyle = '#c8b060'; ctx.beginPath(); ctx.ellipse(6, 0, 4, 11, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#e8eef8'; ctx.lineWidth = 3; ctx.shadowColor = f.glow ? acc : 'transparent'; ctx.shadowBlur = f.glow ? 12 : 0;
    ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(8 + hand.len, 0); ctx.stroke();
    ctx.shadowBlur = 0; ctx.fillStyle = '#fff'; ctx.fillRect(6 + hand.len, -2, 4, 4);
    ctx.restore();
    ctx.restore();
    if (f.act === 'stun') RG.text(ctx, '✦ ✦', x, FY - 175 + Math.sin(t * 12) * 3, { size: 14, color: '#ffe94a', shadow: false });
  }
  // yerel koordinatta (face'e göre ölçeklenmiş) el ve bıçak açısı
  function swordHand(f) {
    const lunge = f.lungeK || 0;
    const high = f.guard === 'H';
    let x = 44, y = high ? -132 : -100, a = high ? -0.32 : 0.28, len = 92;
    if (f.act === 'wind') { const k = Math.min(1, f.actT / f.windDur); x = 44 - k * 18; y += (f.atkH === 'H' ? -6 : 6) * k; a = f.atkH === 'H' ? -0.1 : 0.12; }
    if (f.act === 'thrust' || (f.act === 'rec' && f.actT < 0.12)) {
      x = 70 + lunge * 30; y = f.atkH === 'H' ? -118 + lunge * 10 : -78 + lunge * 10; a = f.atkH === 'H' ? -0.02 : 0.1;
    }
    if (f.act === 'stun') { x = 30; y = -90; a = 0.9; }
    if (f.act === 'parryFx') { a += Math.sin(f.actT * 40) * 0.15; }
    return { x, y, a, len };
  }

  function cover(ctx, w, h, t) {
    ctx.save(); ctx.scale(w / W, h / H);
    drawArena(ctx, ARENAS[0], t);
    const k = (Math.sin(t * 2) + 1) / 2;
    drawFencer(ctx, { x: 380, face: 1, c: C1, guard: 'H', act: k > 0.7 ? 'thrust' : 'idle', atkH: 'H', lungeK: k > 0.7 ? 1 : 0, seed: 1, actT: 0 }, t);
    drawFencer(ctx, { x: 600, face: -1, c: C2, guard: 'H', act: 'idle', seed: 2, actT: 0 }, t);
    RG.text(ctx, 'KILIÇ DÜELLOSU', 480, 160, { size: 66, color: '#fff', glow: '#4fc3ff' });
    ctx.restore();
  }

  function create(host) {
    const mode = host.mode || 'b';
    const lv = /^L\d+$/.test(mode) ? +mode.slice(1) : -1;
    const two = mode === '2p';
    const prof = lv >= 0 ? TOUR[lv] : { n: 'Rakip', react: 0.3, agg: 0.5, feint: 0.25, read: 0.5, col: C2 };
    const arena = ARENAS[lv >= 0 ? lv % ARENAS.length : RG.randInt(0, ARENAS.length - 1)];
    const parts = new RG.Particles();
    const K = [
      two ? { l: ['KeyA'], r: ['KeyD'], u: ['KeyW'], d: ['KeyS'], a: ['KeyF', 'Space'] }
        : { l: ['KeyA', 'ArrowLeft'], r: ['KeyD', 'ArrowRight'], u: ['KeyW', 'ArrowUp'], d: ['KeyS', 'ArrowDown'], a: ['KeyF', 'Space', 'Enter', 'KeyL'] },
      { l: ['ArrowLeft'], r: ['ArrowRight'], u: ['ArrowUp'], d: ['ArrowDown'], a: ['Enter', 'KeyL', 'Numpad0'] },
    ];
    const F = [0, 1].map((i) => ({
      i, face: i ? -1 : 1, c: i ? (two ? C2 : prof.col === '#222' ? '#ff3b3b' : prof.col) : C1, name: i ? (two ? '2P' : prof.n.toLocaleUpperCase('tr')) : (two ? '1P' : 'SEN'),
      bot: i === 1 && !two, keys: K[i], score: 0, seed: i * 3,
    }));
    let state = 'intro', stT = 0, msg = null, done = false, earned = 0, shake = 0, slow = 0, conceded = 0, perfects = 0, lamp = null;
    const ai = { next: 0, wantGuard: 'H', reactAt: -1, seenAtk: null, moveDir: 0, moveT: 0 };

    function reset() {
      F[0].x = 330; F[1].x = 630;
      for (const f of F) Object.assign(f, { vx: 0, guard: 'H', act: 'idle', actT: 0, atkH: 'H', lungeK: 0, feinted: false, guardT: 9, riposte: 0, down: 0, stepPh: 0, windDur: WIND, glow: false });
      ai.next = RG.rand(0.5, 1.2); ai.reactAt = -1; ai.seenAtk = null;
      state = 'intro'; stT = 0;
    }
    reset();

    const press = (f, arr) => arr.some((k) => host.hit(k));
    const hold = (f, arr) => arr.some((k) => host.down(k));
    const dist = () => F[1].x - F[0].x;

    function setGuard(f, g) {
      if (f.guard === g) return;
      f.guard = g; f.guardT = 0; host.sfx('tick');
      if (f.act === 'wind' && !f.feinted) { f.atkH = g; f.feinted = true; f.windDur += 0.07; }
    }
    function attack(f) {
      if (f.act !== 'idle') return;
      f.act = 'wind'; f.actT = 0; f.atkH = f.guard; f.feinted = false;
      f.windDur = f.riposte > 0 ? WIND * 0.5 : WIND;
      f.glow = f.riposte > 0;
      host.sfx('whoosh');
    }

    function point(i, why) {
      F[i].score++;
      if (i === 1 && !two) conceded++;
      lamp = { i, t: 0 };
      msg = { txt: why, c: F[i].c };
      state = 'point'; stT = 0; slow = 0.6;
      F[1 - i].down = 0.01;
      host.sfx('hit');
      if (F[i].score >= WIN) finish();
    }
    function finish() {
      if (done) return; done = true;
      const s = host.load(), upd = { played: (s.played || 0) + 1, perf: (s.perf || 0) + perfects };
      if (lv >= 0) {
        const won = F[0].score >= WIN;
        earned = won ? 1 + (conceded <= 2 ? 1 : 0) + (perfects >= 1 ? 1 : 0) : 0;
        const st = (s.st || []).slice(); st[lv] = Math.max(st[lv] || 0, earned); upd.st = st;
        if (won) upd.lv = Math.max(s.lv || 0, Math.min(TOUR.length - 1, lv + 1));
        if (won && lv === TOUR.length - 1) upd.champ = 1;
      }
      host.save(upd);
      setTimeout(() => { host.sfx(two || F[0].score >= WIN ? 'win' : 'lose'); }, 900);
    }

    function botControl(f, o, dt) {
      const out = { mv: 0, g: null, atk: false }; // mv: +1 rakibe doğru, -1 geri
      const d = Math.abs(f.x - o.x);
      // gelen hamleye tepki
      if (o.act === 'wind' || o.act === 'thrust') {
        const key = o.atkH + (o.feinted ? 'f' : '');
        if (ai.seenAtk !== key) { ai.seenAtk = key; ai.reactAt = stT + prof.react * RG.rand(0.8, 1.25) * (o.feinted ? 1.15 : 1); }
        if (stT >= ai.reactAt) {
          if (Math.random() < 0.85 + prof.read * 0.15) out.g = o.atkH;
          // menzil dışına kaçma
          if (d > REACH - 10 && Math.random() < prof.read) out.mv = -1; // geri kaç
        }
        return out;
      }
      ai.seenAtk = null;
      // açık yakala: rakip toparlanıyor / sersem
      if ((o.act === 'rec' || o.act === 'stun') && d < REACH + LUNGE - 6 && f.act === 'idle') {
        if (f.guard === o.guard && Math.random() < prof.read) out.g = o.guard === 'H' ? 'L' : 'H';
        out.atk = true; return out;
      }
      ai.next -= 1 / 60;
      // mesafe yönetimi
      const ideal = REACH + 30 - prof.agg * 40;
      ai.moveT -= 1 / 60;
      if (ai.moveT <= 0) { ai.moveDir = d > ideal + 20 ? 1 : d < ideal - 30 ? -1 : RG.pick([-1, 0, 0, 1]); ai.moveT = RG.rand(0.15, 0.5); }
      out.mv = ai.moveDir;
      if ((f.face < 0 && f.x > PR - 50) || (f.face > 0 && f.x < PL + 50)) out.mv = 1;
      // saldırı kararı
      if (ai.next <= 0 && f.act === 'idle' && d < REACH + LUNGE - 8) {
        ai.next = RG.rand(0.5, 1.6) * (1.3 - prof.agg);
        if (Math.random() < 0.3 + prof.agg * 0.6) {
          // rakibin gardının tersine saldır (zeki rakip önce gardını ayarlar)
          const tgt = o.guard === 'H' ? 'L' : 'H';
          if (Math.random() < 0.5 + prof.read * 0.5) out.g = tgt;
          out.atk = true;
          ai.feintPlan = Math.random() < prof.feint;
        }
      } else if (Math.random() < 0.004) out.g = f.guard === 'H' ? 'L' : 'H';
      // aldatma: hazırlık sırasında rakip gardını değiştirdiyse ya da planlıysa yükseklik değiştir
      if (f.act === 'wind' && !f.feinted) {
        if (ai.feintPlan && f.actT > 0.05) { out.g = f.atkH === 'H' ? 'L' : 'H'; ai.feintPlan = false; }
        else if (o.guard === f.atkH && f.actT > prof.react * 0.6 && Math.random() < prof.read) out.g = f.atkH === 'H' ? 'L' : 'H';
      }
      return out;
    }

    function resolve(a, b) {
      // a'nın hamlesi b'ye ulaştı
      if (b.act === 'thrust' || (b.act === 'wind' && b.actT > b.windDur * 0.7)) {
        if (b.atkH === a.atkH) { // kılıç çarpışması
          clang(); shake = 6; slow = 0.25;
          const mx = (a.x + b.x) / 2;
          parts.burst(mx, FY - (a.atkH === 'H' ? 118 : 80), { n: 30, color: ['#fff', '#ffe94a', '#9fe0ff'], speed: 320, life: 0.45 });
          for (const f of [a, b]) { f.act = 'rec'; f.actT = 0; f.vx = -f.face * 520; }
          msg = { txt: 'ÇARPIŞMA!', c: '#fff', t: 0.8 };
          return;
        }
      }
      const guarding = (b.act === 'idle' || b.act === 'wind') && b.guard === a.atkH;
      if (guarding) {
        const perfect = b.guardT < 0.14;
        clang(); shake = perfect ? 9 : 5;
        parts.burst(b.x - b.face * 30, FY - (a.atkH === 'H' ? 125 : 90), { n: perfect ? 40 : 18, color: perfect ? ['#ffe94a', '#fff'] : ['#fff', '#9fe0ff'], speed: perfect ? 380 : 220, life: 0.4 });
        a.act = 'stun'; a.actT = perfect ? -0.35 : 0; a.vx = -a.face * (perfect ? 560 : 420);
        if (b.act === 'wind') { b.act = 'idle'; b.actT = 0; }
        b.riposte = 0.7;
        if (perfect) {
          slow = 0.45;
          msg = { txt: 'KUSURSUZ KONTRA!', c: '#ffe94a', t: 1 };
          if (b === F[0] && !two) perfects++; else if (two) perfects++;
        } else msg = { txt: 'SAVUŞTURMA', c: '#9fe0ff', t: 0.7 };
        return;
      }
      // isabet
      parts.burst(b.x, FY - (a.atkH === 'H' ? 115 : 70), { n: 30, color: [a.c, '#fff'], speed: 260, life: 0.5 });
      shake = 10;
      point(a.i, 'İSABET! ' + a.name + (a.atkH === 'H' ? ' (üst)' : ' (alt)'));
    }

    function update(dt) {
      parts.update(dt);
      if (slow > 0) { slow -= dt; dt *= 0.35; }
      stT += dt;
      shake = Math.max(0, shake - dt * 30);
      if (msg && msg.t != null) { msg.t -= dt; if (msg.t <= 0) msg = null; }
      if (lamp) lamp.t += dt;
      const anyKey = () => host.hit('Space') || host.hit('Enter') || host.hit('Tap') || host.hit('KeyF');
      if (state === 'end') {
        if (stT > 1.5 && anyKey()) {
          if (lv >= 0 && F[0].score >= WIN && lv < TOUR.length - 1) host.setMode('L' + (lv + 1));
          else host.setMode(mode);
        }
        return;
      }
      if (state === 'point') {
        for (const f of F) { if (f.down > 0) f.down = Math.min(1, f.down + dt * 3); f.lungeK = Math.max(0, f.lungeK - dt * 2); }
        if (stT > 1.5) {
          if (done) { state = 'end'; stT = 0; return; }
          msg = null; lamp = null; reset();
        }
        return;
      }
      if (state === 'intro') {
        if (stT > 1.3) { state = 'play'; stT = 0; host.sfx('whistle'); msg = { txt: 'ALLEZ!', c: '#fff', t: 0.6 }; }
        return;
      }
      // ---- oyuncular ----
      for (const f of F) {
        const o = F[1 - f.i];
        f.guardT += dt; f.riposte = Math.max(0, f.riposte - dt); if (!f.riposte) f.glow = false;
        let mv = 0, g = null, atk = false;
        if (f.bot) { const c = botControl(f, o, dt); mv = c.mv * f.face; g = c.g; atk = c.atk; }
        else {
          if (hold(f, f.keys.l)) mv -= 1; if (hold(f, f.keys.r)) mv += 1;
          if (press(f, f.keys.u)) g = 'H'; if (press(f, f.keys.d)) g = 'L';
          if (press(f, f.keys.a) || (!two && f.i === 0 && host.hit('Tap'))) atk = true;
          // bot modu: mv dünya yönünde; bot için yön face'e göre
        }
        if (g && f.act !== 'stun' && f.act !== 'thrust') setGuard(f, g);
        if (atk) attack(f);
        // durum makinesi
        f.actT += dt;
        if (f.act === 'wind' && f.actT >= f.windDur) { f.act = 'thrust'; f.actT = 0; f.hitDone = false; host.sfx('jump'); }
        if (f.act === 'thrust') {
          f.lungeK = Math.min(1, f.actT / ACT);
          if (!f.hitDone) {
            const tip = f.x + f.face * (REACH + LUNGE * f.lungeK);
            if ((o.x - tip) * f.face < 16) { f.hitDone = true; resolve(f, o); if (state !== 'play') return; }
          }
          if (f.act === 'thrust' && f.actT >= ACT) { f.act = 'rec'; f.actT = 0; if (!f.hitDone) host.sfx('whoosh'); }
        } else if (f.act === 'rec') {
          f.lungeK = Math.max(0, f.lungeK - dt / REC);
          if (f.actT >= REC) { f.act = 'idle'; f.actT = 0; f.lungeK = 0; }
        } else if (f.act === 'stun') {
          f.lungeK = Math.max(0, f.lungeK - dt * 4);
          if (f.actT >= 0.5) { f.act = 'idle'; f.actT = 0; }
        }
        // hareket
        const canMove = f.act === 'idle' || f.act === 'wind';
        const sp = f.act === 'wind' ? 70 : (mv * f.face > 0 ? 200 : 230);
        if (canMove && mv) { f.x += mv * sp * dt; f.stepPh += dt * 14; } else f.stepPh *= 0.8;
        f.x += f.vx * dt; f.vx *= Math.exp(-7 * dt);
      }
      // çakışma önleme
      const minD = 70;
      if (dist() < minD) { const push = (minD - dist()) / 2; F[0].x -= push; F[1].x += push; }
      // pist dışı
      if (F[0].x < PL) return point(1, F[0].name + ' PİST DIŞI!');
      if (F[1].x > PR) return point(0, F[1].name + ' PİST DIŞI!');
    }

    function draw(ctx) {
      const t = performance.now() / 1000;
      ctx.save();
      if (shake > 0) ctx.translate(RG.rand(-shake, shake), RG.rand(-shake, shake));
      drawArena(ctx, arena, t);
      for (const f of F) drawFencer(ctx, f, t);
      parts.draw(ctx);
      ctx.restore();
      // skor tabelası (eskrim lambaları)
      ctx.fillStyle = 'rgba(5,5,12,.85)'; ctx.fillRect(330, 10, 300, 62);
      ctx.strokeStyle = '#555'; ctx.lineWidth = 2; ctx.strokeRect(330, 10, 300, 62);
      for (let i = 0; i < 2; i++) {
        const f = F[i], x = i ? 580 : 380;
        const on = lamp && lamp.i === i && Math.floor(lamp.t * 6) % 2 === 0;
        ctx.fillStyle = on ? (i ? '#ff3b3b' : '#39ff88') : '#222';
        ctx.shadowColor = on ? ctx.fillStyle : 'transparent'; ctx.shadowBlur = on ? 18 : 0;
        ctx.beginPath(); ctx.arc(x, 42, 14, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
        RG.text(ctx, String(f.score), i ? 530 : 430, 42, { size: 34, color: f.c });
        RG.text(ctx, f.name.length > 14 ? f.name.slice(0, 14) : f.name, i ? 800 : 160, 26, { size: 14, color: f.c });
        // gard göstergesi
        RG.text(ctx, 'Gard: ' + (f.guard === 'H' ? '▲ ÜST' : '▼ ALT'), i ? 800 : 160, 48, { size: 12, color: '#ccc', shadow: false });
      }
      RG.text(ctx, '-', 480, 42, { size: 24, color: '#888' });
      if (lv >= 0) RG.text(ctx, 'TURNUVA ' + (lv + 1) + '/10 • ' + arena.n, 480, 88, { size: 11, color: '#aaa', shadow: false });
      if (state === 'intro') {
        RG.text(ctx, 'EN GARDE', 480, 200, { size: 46, color: '#fff', glow: '#4fc3ff' });
        if (F[0].score + F[1].score === 0) RG.text(ctx, 'Rakibin gardının tersine saldır • Gelen hamleyi aynı gardla karşıla', 480, 245, { size: 14, color: '#ddd' });
      }
      if (msg) RG.text(ctx, msg.txt, 480, 170, { size: 30, color: msg.c, glow: '#000' });
      if (state === 'end' && stT > 0.2) {
        ctx.fillStyle = 'rgba(0,0,0,.78)'; ctx.fillRect(0, 150, W, 230);
        const p1 = F[0].score >= WIN;
        RG.text(ctx, 'MAÇ BİTTİ  ' + F[0].score + ' - ' + F[1].score, 480, 185, { size: 20, color: '#ddd' });
        RG.text(ctx, two ? (p1 ? '1P' : '2P') + ' KAZANDI!' : p1 ? 'TOUCHÉ! KAZANDIN!' : F[1].name + ' KAZANDI', 480, 232, { size: 40, color: p1 ? C1 : F[1].c, glow: '#fff' });
        if (lv >= 0) {
          RG.text(ctx, stars(earned), 480, 280, { size: 32, color: '#ffe94a', glow: '#ffe94a' });
          RG.text(ctx, '★ Kazan   ★ En fazla 2 isabet al   ★ 1 kusursuz kontra yap', 480, 312, { size: 12, color: '#ccc' });
          if (p1 && lv === TOUR.length - 1) RG.text(ctx, '🏆 BÜYÜK USTA SENSİN!', 480, 336, { size: 18, color: '#ffe94a' });
        }
        if (stT > 1.5) RG.text(ctx, lv >= 0 && p1 && lv < TOUR.length - 1 ? 'Hamle tuşu: Sıradaki rakip' : 'Hamle tuşu: Tekrar', 480, 360, { size: 14, color: '#00f0ff' });
      }
    }
    return { update, draw };
  }

  Portal.register('kilic-duellosu', {
    controls: [['A / D', '1P adım'], ['W / S', '1P gard üst/alt'], ['F / Space', '1P hamle'], ['← → ↑ ↓', '2P'], ['Enter / L', '2P hamle']],
    touch(mode) {
      if (mode === '2p') return {
        tap: false, leftTitle: '1P', rightTitle: '2P',
        left: [[{ dpad: ['KeyW', 'KeyS', 'KeyA', 'KeyD'] }, { k: 'KeyF', l: 'HAMLE', big: true, c: C1 }]],
        right: [[{ k: 'Enter', l: 'HAMLE', big: true, c: C2 }, { dpad: ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'] }]],
      };
      return {
        tap: false,
        left: [[{ dpad: ['KeyW', 'KeyS', 'KeyA', 'KeyD'] }]],
        right: [[{ col: [{ k: 'KeyW', l: '▲ GARD' }, { k: 'KeyS', l: '▼ GARD' }] }, { k: 'KeyF', l: 'HAMLE', big: true, c: '#ff5a4a' }]],
      };
    },
    modes(s) {
      const st = s.st || [], open = s.lv || 0;
      return [
        { id: 'b', label: 'Bota Karşı', sub: '5 isabet alan kazanır' },
        { id: '2p', label: '2 Oyuncu', sub: 'WASD+F ve Oklar+Enter' },
      ].concat(TOUR.map((o, i) => ({ id: 'L' + i, label: 'Turnuva ' + (i + 1) + ': ' + o.n, sub: i <= open ? ARENAS[i % ARENAS.length].n + ' ' + stars(st[i] || 0) : 'Önceki rakibi yen', locked: i > open })));
    },
    stat(s) {
      if (!s.played) return '';
      const tot = (s.st || []).reduce((a, b) => a + (b || 0), 0);
      return (s.champ ? '🏆 ' : '') + 'Turnuva ★' + tot + '/30' + (s.perf ? ' • ' + s.perf + ' kusursuz kontra' : '');
    },
    cover, create,
  });
})();
