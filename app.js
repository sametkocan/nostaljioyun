/* ==========================================================
   NOSTALJİOYUN • Portal motoru
   ----------------------------------------------------------
   - Oyun listesi: games/registry.js  (Portal.list(...))
   - Her oyun: games/<id>.js  ->  Portal.register('<id>', { ... })
   - Oyun dosyaları tembel yüklenir: kart ekrana yaklaşınca ya da oyun açılınca
     (Portal.load). 40+ oyunda ana sayfa tüm dosyaları birden indirmez.
   - Klasik <script> yükleme kullanılır (ES module değil), böylece
     site hem GitHub Pages'te hem de dosyaya çift tıklayınca (file://) çalışır.

   OYUN MODÜLÜ SÖZLEŞMESİ (games/<id>.js):
     Portal.register('id', {
       controls: [['WASD', 'Hareket'], ...],     // üst barda gösterilir
       modes: [{id, label, sub}] | function(save) => [...],   // opsiyonel
       cover(ctx, w, h, t) { ... },               // kart kapağını çizer
       stat(save) { return 'Rekor: 120'; },        // kartta gösterilen bilgi
       create(host) { return { update(dt), draw(ctx), destroy() } },
       touch(mode) { return { left, right, tap } }  // opsiyonel: dokunmatik tuşlar
     });

   DOKUNMATİK TUŞLAR (telefon / tablet):
     touch fonksiyonu seçilen moda göre ekrandaki tuşları tarif eder.
     Tuşlar normal klavye kodlarını basar; oyunun ayrıca bir şey yapmasına gerek yok.
       left / right : satır dizisi (alttaki satır en sonda). Her satır öğe dizisidir:
         { k: 'Space', l: 'ATEŞ', big: true, c: '#ff3b3b' }   -> tuş (k dizi de olabilir)
         { dpad: ['KeyW', 'KeyS', 'KeyA', 'KeyD'] }          -> yön pedi (yukarı, aşağı, sol, sağ)
         { stick: ['KeyW', 'KeyS', 'KeyA', 'KeyD'] }         -> analog joystick (serbest hareketli oyunlar)
             8 yönlü tuş basar; ayrıca host.stick('KeyW') -> {x, y} (-1..1) ya da null
         { col: [öğe, öğe] }                                -> alt alta öğeler
       leftTitle / rightTitle : köşe başlığı (2 kişilik modlarda "1P" gibi)
       tap : ekrana (oyun alanına) dokununca basılacak tuş. Varsayılan 'Enter'; false = kapalı.

   host nesnesi:
     host.W, host.H (960x540), host.ctx, host.mode
     host.down('KeyA')   -> tuş basılı mı
     host.hit('Space')   -> bu karede yeni mi basıldı
     host.stick('KeyW')  -> o kodu içeren joystick tutuluyorsa {x, y} (-1..1), yoksa null
     host.sfx('jump')    -> sentezlenmiş efekt sesi
     host.load() / host.save(obj) -> localStorage kayıt
     host.setMode(id)    -> başka moda/bölüme geç (oyunu yeniden kurar)
   ========================================================== */
(function () {
  'use strict';

  /* ---------------- Yardımcılar ---------------- */
  const RG = (window.RG = {});
  RG.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  RG.lerp = (a, b, t) => a + (b - a) * t;
  RG.rand = (a, b) => a + Math.random() * (b - a);
  RG.randInt = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
  RG.pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  RG.dist = (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1);
  RG.angleDiff = (a, b) => {
    let d = (b - a) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return d;
  };
  RG.rectsOverlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  RG.FONT = '"Lucida Console", "Courier New", Consolas, monospace';

  /** Neon yazı */
  /** Dokunmatik tuşlar açıkken oyun içi klavye ipuçlarını dokunmaya çevirir
      ("Space / Enter: Tekrar" -> "Dokun: Tekrar", "R: tekrar" -> "↻: tekrar"). */
  RG.touchUI = false; RG.tapOK = false;
  /** dokunulabilir alanlar: oyun her karede çizdiği menü öğesi için RG.hot(x, y, w, h, fn) der;
      oyun alanına dokunulunca / tıklanınca o öğenin fn'i çalışır (dükkan, harita, görev listesi). */
  RG.hots = [];
  RG.hot = function (x, y, w, h, fn) { RG.hots.push([x, y, w, h, fn]); };
  /** öğe zaten seçiliyse onayla (tuşa bas), değilse seç: dükkanlarda "seç, tekrar dokun: al" */
  RG.pickOrPress = function (isSel, select, code) { return () => { if (isSel()) RG.press(code || 'Space'); else select(); }; };
  /** renk körü modu: renkli parçalarda şekil çizen oyunlar bunu okur */
  RG.cbMode = (function () { try { return localStorage.getItem('retroarcade._cb') === '1'; } catch (e) { return false; } })();
  /** renk körü işareti: i. renk için ayırt edilir şekil (daire içinde) */
  RG.cbMark = function (ctx, i, x, y, r, col) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = col || 'rgba(0,0,0,.6)'; ctx.strokeStyle = col || 'rgba(0,0,0,.6)'; ctx.lineWidth = Math.max(1.5, r * 0.22);
    const k = r * 0.55;
    ctx.beginPath();
    switch (((i % 8) + 8) % 8) {
      case 0: ctx.arc(0, 0, k * 0.55, 0, 7); ctx.fill(); break;                                   // nokta
      case 1: ctx.moveTo(-k, 0); ctx.lineTo(k, 0); ctx.stroke(); break;                           // yatay çizgi
      case 2: ctx.moveTo(0, -k); ctx.lineTo(k, k * 0.8); ctx.lineTo(-k, k * 0.8); ctx.closePath(); ctx.fill(); break; // üçgen
      case 3: ctx.rect(-k * 0.7, -k * 0.7, k * 1.4, k * 1.4); ctx.fill(); break;                   // kare
      case 4: ctx.moveTo(-k, -k); ctx.lineTo(k, k); ctx.moveTo(k, -k); ctx.lineTo(-k, k); ctx.stroke(); break; // çarpı
      case 5: ctx.moveTo(-k, 0); ctx.lineTo(k, 0); ctx.moveTo(0, -k); ctx.lineTo(0, k); ctx.stroke(); break;   // artı
      case 6: ctx.arc(0, 0, k * 0.8, 0, 7); ctx.stroke(); break;                                  // halka
      default: ctx.moveTo(0, -k); ctx.lineTo(k, 0); ctx.lineTo(0, k); ctx.lineTo(-k, 0); ctx.closePath(); ctx.fill(); // elmas
    }
    ctx.restore();
  };
  RG.touchText = function (str) {
    if (typeof str !== 'string') return str;
    if (RG.hots.length) {
      // dokunulabilir menü (dükkan, harita): "Oklar: seç • Space: satın al" -> "Dokun: seç • Tekrar dokun: satın al"
      str = str.replace(/(?:Oklar|↑\s*↓|←\s*→)(?:\s*\/\s*(?:tık|dokun))?\s*:?\s*seç/g, 'Dokun: seç')
        .replace(/←\s*→\s*gemi/g, 'gemiye dokun')
        .replace(/(?:Space|Enter)(?:\s*\/\s*(?:Space|Enter|tık|tekrar dokun))*\s*:?\s*(?=satın al|al\b|kullan|giy|oyna|başla)/g, 'Tekrar dokun: ');
    }
    if (str.indexOf(':') < 0) return str;
    if (RG.tapOK) str = str.replace(/(?:Space|Enter)(?:\s*\/\s*(?:Space|Enter|tık|dokun|tekrar dokun))*\s*:\s*/g, (m) => (/Enter|dokun/.test(m) ? 'Dokun: ' : m));
    return str.replace(/(^|•\s*)R: /g, '$1↻: ');
  };
  RG.text = function (ctx, str, x, y, o) {
    o = o || {};
    if (RG.touchUI) str = RG.touchText(str);
    let size = o.size || 20;
    // küçük ekranda (oyun alanı küçültülmüşken) çok küçük yazıları biraz büyüt
    if (RG.smallBoost && size < 13 && ctx.canvas && ctx.canvas.id === 'game-canvas') size += (13 - size) * 0.5;
    ctx.save();
    ctx.font = (o.bold === false ? '' : 'bold ') + size + 'px ' + RG.FONT;
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = o.baseline || 'middle';
    if (o.shadow !== false) {
      ctx.fillStyle = 'rgba(0,0,0,.85)';
      ctx.fillText(str, x + 3, y + 3);
    }
    if (o.glow) { ctx.shadowColor = o.glow; ctx.shadowBlur = 14; }
    ctx.fillStyle = o.color || '#fff';
    ctx.fillText(str, x, y);
    ctx.restore();
  };

  /** Basit parçacık sistemi */
  RG.Particles = class {
    constructor() { this.list = []; }
    burst(x, y, o) {
      o = o || {};
      const n = o.n || 12;
      for (let i = 0; i < n; i++) {
        const a = o.angle != null ? o.angle + RG.rand(-(o.spread || Math.PI), o.spread || Math.PI) : RG.rand(0, Math.PI * 2);
        const s = RG.rand(o.speedMin || 40, o.speed || 220);
        this.list.push({
          x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
          life: RG.rand((o.life || 0.6) * 0.5, o.life || 0.6), max: o.life || 0.6,
          size: RG.rand((o.size || 4) * 0.5, o.size || 4),
          color: Array.isArray(o.color) ? RG.pick(o.color) : o.color || '#fff',
          g: o.gravity || 0, drag: o.drag || 0, square: o.square !== false,
        });
      }
    }
    update(dt) {
      const L = this.list;
      for (let i = L.length - 1; i >= 0; i--) {
        const p = L[i];
        p.life -= dt;
        if (p.life <= 0) { L.splice(i, 1); continue; }
        p.vy += p.g * dt;
        if (p.drag) { p.vx *= 1 - p.drag * dt; p.vy *= 1 - p.drag * dt; }
        p.x += p.vx * dt; p.y += p.vy * dt;
      }
    }
    draw(ctx) {
      for (const p of this.list) {
        ctx.globalAlpha = RG.clamp(p.life / p.max, 0, 1);
        ctx.fillStyle = p.color;
        const s = p.size;
        if (p.square) ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s);
        else { ctx.beginPath(); ctx.arc(p.x, p.y, s / 2, 0, 7); ctx.fill(); }
      }
      ctx.globalAlpha = 1;
    }
  };

  /* ---------------- Kayıt (localStorage) ---------------- */
  const store = {
    get(id) { try { return JSON.parse(localStorage.getItem('retroarcade.' + id)) || {}; } catch (e) { return {}; } },
    set(id, obj) { try { localStorage.setItem('retroarcade.' + id, JSON.stringify(obj)); } catch (e) { /* gizli mod */ } },
  };
  RG.store = store;
  /** portal geneli bilgiler: oyun başına açılma sayısı ve son açılma zamanı */
  const meta = {
    all() { try { return JSON.parse(localStorage.getItem('retroarcade._meta')) || {}; } catch (e) { return {}; } },
    played(id) {
      const m = this.all(), o = m[id] || { n: 0, t: 0 };
      o.n++; o.t = Date.now(); m[id] = o;
      this.write(m);
    },
    write(m) { try { localStorage.setItem('retroarcade._meta', JSON.stringify(m)); } catch (e) { /* gizli mod */ } },
    set(id, key, val) {
      const m = this.all(), o = m[id] || { n: 0, t: 0 };
      if (o[key] === val) return;
      o[key] = val; m[id] = o; this.write(m);
    },
  };
  RG.meta = meta;
  /** bir oyunun toplanan yıldızı: mod açıklamalarındaki "★ 12/36" toplamları ya da ★★☆ üçlüleri sayılır */
  function starsOf(impl, save) {
    if (!impl || !impl.modes) return 0;
    let ms;
    try { ms = typeof impl.modes === 'function' ? impl.modes(save) : impl.modes; } catch (e) { return 0; }
    let tot = 0, tri = 0, hasTot = false;
    for (const m of ms || []) {
      const t = (m.label || '') + ' ' + (m.sub || '');
      const mm = t.match(/★\s*(\d+)\s*\/\s*\d+/);
      if (mm) { hasTot = true; tot += +mm[1]; continue; }
      const tr = t.match(/[★☆]{3}/);
      if (tr) tri += (tr[0].match(/★/g) || []).length;
    }
    return hasTot ? tot + tri : tri;
  }

  /* ---------------- Ses: Web Audio ile sentez ---------------- */
  const Sound = {
    ac: null, master: null, noiseBuf: null, last: {},
    muted: localStorage.getItem('retroarcade.muted') === '1',
    vol: (function () { const v = parseFloat(localStorage.getItem('retroarcade.vol')); return isNaN(v) ? 1 : RG.clamp(v, 0, 1); })(),
    gainNow() { return this.muted ? 0 : 0.5 * this.vol; },
    init() {
      if (this.ac) { if (this.ac.state === 'suspended') this.ac.resume(); return; }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ac = new AC();
      this.master = this.ac.createGain();
      this.master.gain.value = this.gainNow();
      // kompresör: patlama gibi yüksek efektler diğerlerini bastırmasın
      const comp = this.ac.createDynamicsCompressor ? this.ac.createDynamicsCompressor() : null;
      if (comp) {
        comp.threshold.value = -18; comp.knee.value = 12; comp.ratio.value = 4; comp.attack.value = 0.003; comp.release.value = 0.2;
        this.master.connect(comp); comp.connect(this.ac.destination);
      } else this.master.connect(this.ac.destination);
      const len = this.ac.sampleRate;
      this.noiseBuf = this.ac.createBuffer(1, len, this.ac.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    },
    setMuted(m) {
      this.muted = m;
      localStorage.setItem('retroarcade.muted', m ? '1' : '0');
      if (this.master) this.master.gain.value = this.gainNow();
      if (typeof Music !== 'undefined') Music.applyGain();
    },
    setVol(v) {
      this.vol = RG.clamp(v, 0, 1);
      try { localStorage.setItem('retroarcade.vol', String(this.vol)); } catch (e) { /* gizli mod */ }
      if (this.master) this.master.gain.value = this.gainNow();
    },
    tone(o) {
      const ac = this.ac, t = ac.currentTime + (o.delay || 0);
      const osc = ac.createOscillator(), g = ac.createGain();
      osc.type = o.type || 'square';
      osc.frequency.setValueAtTime(o.f0, t);
      if (o.f1) osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.f1), t + o.dur);
      const v = o.vol == null ? 0.2 : o.vol;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(v, t + (o.attack || 0.005));
      g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
      osc.connect(g); g.connect(this.master);
      osc.start(t); osc.stop(t + o.dur + 0.02);
    },
    noise(o) {
      const ac = this.ac, t = ac.currentTime + (o.delay || 0);
      const src = ac.createBufferSource(); src.buffer = this.noiseBuf;
      const f = ac.createBiquadFilter(); f.type = o.filter || 'lowpass';
      f.frequency.setValueAtTime(o.f0 || 2000, t);
      if (o.f1) f.frequency.exponentialRampToValueAtTime(o.f1, t + o.dur);
      const g = ac.createGain();
      g.gain.setValueAtTime(o.vol == null ? 0.3 : o.vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
      src.connect(f); f.connect(g); g.connect(this.master);
      src.start(t, Math.random() * 0.5); src.stop(t + o.dur + 0.02);
    },
    play(name) {
      if (!this.ac || this.muted) return;
      const now = performance.now();
      if (this.last[name] && now - this.last[name] < 35) return; // aynı sesi üst üste yığma
      this.last[name] = now;
      const fx = SFX[name];
      if (fx) fx(this);
    },
  };
  /* ---------------- Müzik: her oyuna kendi küçük chiptune döngüsü ----------------
     Oyunun kimliğinden (id) tohumlanan rastgele üretici ile ton, tempo, akor dizisi ve
     melodi seçilir; aynı oyun hep aynı şarkıyı çalar. Ayrı aç/kapat + ses seviyesi. */
  const Music = {
    on: localStorage.getItem('retroarcade._music') !== '0',
    vol: (function () { const v = parseFloat(localStorage.getItem('retroarcade._mvol')); return isNaN(v) ? 0.6 : RG.clamp(v, 0, 1); })(),
    g: null, timer: 0, step: 0, nextT: 0, song: null, playing: false,
    ensure() {
      if (!Sound.ac) return false;
      if (!this.g) { this.g = Sound.ac.createGain(); this.g.connect(Sound.ac.destination); }
      this.applyGain();
      return true;
    },
    level() { return this.on && !Sound.muted ? 0.13 * this.vol : 0; },
    applyGain() { if (this.g) this.g.gain.setTargetAtTime(this.level(), Sound.ac.currentTime, 0.05); },
    setVol(v) {
      this.vol = RG.clamp(v, 0, 1);
      try { localStorage.setItem('retroarcade._mvol', String(this.vol)); } catch (e) { /* gizli mod */ }
      this.applyGain();
    },
    setOn(b) {
      this.on = b;
      try { localStorage.setItem('retroarcade._music', b ? '1' : '0'); } catch (e) { /* gizli mod */ }
      this.applyGain();
    },
    compose(id, tags) {
      let h = 2166136261;
      for (let i = 0; i < id.length; i++) { h ^= id.charCodeAt(i); h = Math.imul(h, 16777619); }
      const rnd = () => { h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
      const pick = (a) => a[Math.floor(rnd() * a.length)];
      const calm = tags.indexOf('Zeka') >= 0 || tags.indexOf('Strateji') >= 0;
      const fast = tags.indexOf('Aksiyon') >= 0 || tags.indexOf('Refleks') >= 0;
      const bpm = calm ? 84 + Math.floor(rnd() * 20) : fast ? 128 + Math.floor(rnd() * 24) : 108 + Math.floor(rnd() * 20);
      const scale = pick(calm ? [[0, 2, 4, 7, 9], [0, 2, 4, 5, 7, 9, 11]] : [[0, 2, 3, 5, 7, 8, 10], [0, 2, 3, 5, 7, 9, 10], [0, 2, 4, 5, 7, 9, 11]]);
      const root = 45 + Math.floor(rnd() * 8);
      const prog = pick([[0, 5, 3, 4], [0, 3, 4, 4], [0, 5, 6, 4], [0, 4, 5, 3], [0, 0, 3, 4]]);
      const deg = (d) => scale[((d % scale.length) + scale.length) % scale.length] + 12 * Math.floor(d / scale.length);
      // 8 ölçü x 8 sekizlik melodi (rastgele yürüyüş, bazı boşluklarla)
      const mel = [];
      let pos = 4;
      for (let i = 0; i < 64; i++) {
        if (i % 32 >= 24 && i % 8 >= 6) { mel.push(null); continue; }
        if (rnd() < (calm ? 0.35 : 0.22)) { mel.push(null); continue; }
        pos = RG.clamp(pos + pick([-2, -1, -1, 0, 1, 1, 2, 3, -3]), 0, scale.length * 2);
        mel.push(pos);
      }
      // ikinci yarı ilk yarının hafif değişmiş tekrarı (akılda kalsın)
      for (let i = 32; i < 64; i++) if (i % 8 < 5 && mel[i - 32] != null) mel[i] = mel[i - 32];
      return {
        dt: 60 / bpm / 2, root, prog, mel, deg, calm,
        lead: pick(['square', 'triangle', 'square']), arp: !calm || rnd() < 0.5, drums: !calm,
      };
    },
    note(type, midi, t, dur, v) {
      const ac = Sound.ac, o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.value = 440 * Math.pow(2, (midi - 69) / 12);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(v, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(this.g);
      o.start(t); o.stop(t + dur + 0.02);
    },
    hat(t, v) {
      const ac = Sound.ac, src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
      src.buffer = Sound.noiseBuf; f.type = 'highpass'; f.frequency.value = 7000;
      g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
      src.connect(f); f.connect(g); g.connect(this.g);
      src.start(t, Math.random() * 0.5); src.stop(t + 0.06);
    },
    schedule(step, t) {
      const S = this.song, i = step % 64, bar = Math.floor(i / 8), beat = i % 8;
      const chord = S.prog[bar % 4];
      if (beat % 2 === 0) this.note('triangle', S.root - 12 + S.deg(chord), t, S.dt * 1.8, 0.5);
      if (S.arp) this.note('square', S.root + 12 + S.deg(chord + [0, 2, 4, 2][beat % 4]), t, S.dt * 0.8, 0.07);
      const m = S.mel[i];
      if (m != null) this.note(S.lead, S.root + 12 + S.deg(m), t, S.dt * (S.calm ? 1.8 : 1.1), 0.16);
      if (S.drums) {
        if (beat % 2 === 1) this.hat(t, 0.12);
        if (beat === 0 || beat === 4) this.note('sine', 36, t, 0.12, 0.6);
      }
    },
    play(id, tags) {
      if (!this.ensure()) return;
      if (!this.song || this.song.id !== id) { this.song = this.compose(id, tags || []); this.song.id = id; this.step = 0; }
      this.resume();
    },
    resume() {
      if (!this.song || !this.ensure()) return;
      clearInterval(this.timer);
      this.nextT = Sound.ac.currentTime + 0.08;
      this.timer = setInterval(() => this.tick(), 30);
      this.playing = true;
    },
    tick() {
      const ac = Sound.ac;
      if (!ac || !this.song) return;
      if (this.nextT < ac.currentTime - 0.05) this.nextT = ac.currentTime + 0.03; // sekme arka plandaydı: geçmişi çalma
      while (this.nextT < ac.currentTime + 0.15) {
        if (this.level() > 0) this.schedule(this.step, this.nextT);
        this.nextT += this.song.dt; this.step++;
      }
    },
    stop() { clearInterval(this.timer); this.timer = 0; this.playing = false; },
  };
  RG.music = Music;

  const SFX = {
    jump: (s) => s.tone({ type: 'square', f0: 260, f1: 720, dur: 0.13, vol: 0.12 }),
    flip: (s) => s.tone({ type: 'triangle', f0: 520, f1: 180, dur: 0.12, vol: 0.2 }),
    shoot: (s) => { s.tone({ type: 'square', f0: 880, f1: 160, dur: 0.09, vol: 0.1 }); s.noise({ dur: 0.05, f0: 4000, vol: 0.1 }); },
    explosion: (s) => { s.noise({ dur: 0.7, f0: 1400, f1: 60, vol: 0.55 }); s.tone({ type: 'sine', f0: 140, f1: 35, dur: 0.5, vol: 0.4 }); },
    hit: (s) => { s.noise({ dur: 0.09, f0: 1600, f1: 300, vol: 0.35 }); s.tone({ type: 'square', f0: 180, f1: 60, dur: 0.09, vol: 0.15 }); },
    heavy: (s) => { s.noise({ dur: 0.35, f0: 900, f1: 50, vol: 0.6 }); s.tone({ type: 'sine', f0: 110, f1: 30, dur: 0.35, vol: 0.5 }); },
    kick: (s) => { s.tone({ type: 'sine', f0: 200, f1: 50, dur: 0.14, vol: 0.45 }); s.noise({ dur: 0.05, f0: 2500, vol: 0.15 }); },
    whoosh: (s) => s.noise({ dur: 0.15, f0: 600, f1: 3000, vol: 0.12, filter: 'bandpass' }),
    bounce: (s) => s.tone({ type: 'sine', f0: 420, f1: 180, dur: 0.07, vol: 0.18 }),
    tick: (s) => s.tone({ type: 'square', f0: 1200, dur: 0.03, vol: 0.06 }),
    coin: (s) => { s.tone({ type: 'square', f0: 988, dur: 0.07, vol: 0.12 }); s.tone({ type: 'square', f0: 1319, dur: 0.18, vol: 0.12, delay: 0.07 }); },
    laser: (s) => s.tone({ type: 'sawtooth', f0: 1800, f1: 90, dur: 0.4, vol: 0.18 }),
    zap: (s) => { s.tone({ type: 'sawtooth', f0: 90, f1: 600, dur: 0.25, vol: 0.2 }); s.noise({ dur: 0.3, f0: 5000, f1: 1500, vol: 0.25, filter: 'highpass' }); },
    powerup: (s) => [440, 554, 659, 880].forEach((f, i) => s.tone({ type: 'triangle', f0: f, dur: 0.1, vol: 0.18, delay: i * 0.06 })),
    die: (s) => { s.tone({ type: 'square', f0: 440, f1: 50, dur: 0.6, vol: 0.18 }); s.noise({ dur: 0.4, f0: 1200, f1: 100, vol: 0.25 }); },
    win: (s) => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => s.tone({ type: 'square', f0: f, dur: 0.14, vol: 0.12, delay: i * 0.1 })),
    lose: (s) => [392, 330, 262, 196].forEach((f, i) => s.tone({ type: 'triangle', f0: f, dur: 0.2, vol: 0.2, delay: i * 0.16 })),
    goal: (s) => { [523, 659, 784, 1047].forEach((f, i) => s.tone({ type: 'square', f0: f, dur: 0.12, vol: 0.12, delay: i * 0.08 })); s.noise({ dur: 1.4, f0: 1200, vol: 0.18, filter: 'bandpass' }); },
    whistle: (s) => { s.tone({ type: 'sine', f0: 2300, dur: 0.25, vol: 0.18 }); s.tone({ type: 'sine', f0: 2500, dur: 0.45, vol: 0.18, delay: 0.28 }); },
    door: (s) => s.tone({ type: 'triangle', f0: 200, f1: 500, dur: 0.3, vol: 0.15 }),
    click: (s) => s.tone({ type: 'square', f0: 660, dur: 0.04, vol: 0.08 }),
  };
  RG.sound = Sound;

  /* ---------------- Klavye ---------------- */
  const keys = { down: new Set(), hit: new Set() };
  const BLOCK = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Enter', 'Tab']);

  /* ---------------- Cihaz etiketleri ---------------- */
  // Kartlardaki mini cihaz kutucukları
  const DEVICES = {
    'mobil-pc': { chips: [['📱 Mobil', 'mob'], ['💻 PC', 'pc']], tip: 'Telefon, tablet ve bilgisayarda oynanır' },
    'tablet-pc': { chips: [['📲 Tablet', 'tab'], ['💻 PC', 'pc']], tip: 'Bilgisayarda veya tablette (iki kişi tek ekranda) oynanır' },
    'mobil': { chips: [['📱 Mobil', 'mob']], tip: 'Dokunmatik ekran için' },
    'pc': { chips: [['💻 PC', 'pc']], tip: 'Klavye / fare gerekir' },
  };

  /* ---------------- Portal ---------------- */
  RG.press = (code) => keys.hit.add(code);
  const Portal = (window.Portal = {
    entries: [], impls: {}, current: null,
    CATEGORIES: ['Tümü', '★ Favoriler', '📱 Mobil', '2 Kişilik', 'Aksiyon', 'Refleks', 'Strateji', 'Zeka', 'Beceri', 'Spor'],

    /** registry.js bu fonksiyonla oyun listesini verir */
    list(entries) { this.entries = entries; },

    /** her oyun dosyası kendini buraya kaydeder */
    register(id, impl) {
      this.impls[id] = impl;
      const card = document.querySelector('.card[data-id="' + id + '"]');
      if (card) this.paintCard(card, id);
    },

    boot() {
      this.bindSettings();
      this.buildFilters();
      this.buildGrid();
      // Oyun dosyaları tembel yüklenir: kart ekrana yaklaşınca (kapak için) ya da oyun açılınca.
      // 40+ oyunda ana sayfa tüm dosyaları birden indirmez.
      this.observeCards();
      this.bindStage();
      window.addEventListener('pointerdown', () => Sound.init(), { once: false });
      window.addEventListener('touchend', () => Sound.init(), { passive: true });
      this.bindTouch();
      window.addEventListener('keydown', (ev) => this.onKey(ev, true));
      window.addEventListener('keyup', (ev) => this.onKey(ev, false));
      window.addEventListener('blur', () => { keys.down.clear(); if (this.current) this.setPaused(true); });
      window.addEventListener('resize', () => { this.fit(); this.paintLocks(); });
      // geri/ileri tuşu ya da adres çubuğunda #oyun=... değişince
      window.addEventListener('popstate', () => {
        const mm = location.hash.match(/^#oyun=([\w-]+)/);
        if (mm) this.openFromLink(mm[1]);
        else if (this.current) this.close(true);
      });
      // URL'de #oyun=id varsa doğrudan aç (paylaşılabilir link)
      const m = location.hash.match(/^#oyun=([\w-]+)/);
      if (m) this.openFromLink(m[1]);
    },

    /** linkten oyun aç: cihaz kilidine bakar, açık başka oyun varsa ona geçer */
    openFromLink(id) {
      const e = this.entries.find((x) => x.id === id);
      if (!e) return;
      if (this.current && this.current.id === id) return;
      if (this.deviceLock(e)) {
        if (this.current) this.close(true);
        history.replaceState(null, '', location.pathname + location.search);
        const card = document.querySelector('.card[data-id="' + id + '"]');
        if (card) { card.scrollIntoView({ block: 'center' }); this.tryOpen(id, card); }
        return;
      }
      this.load(id).then(() => {
        if (!this.impls[id] || (this.current && this.current.id === id)) return;
        if (this.current) this.close(true);
        this.open(id);
      });
    },

    /* ---------- Ayarlar: ses seviyesi, ilerleme yedeği, oyun sıfırlama ---------- */
    bindSettings() {
      const btn = document.getElementById('btn-settings'), box = document.getElementById('settings');
      if (!btn || !box) return;
      btn.onclick = () => { this.renderSettings(); box.hidden = false; };
      const hide = () => { box.hidden = true; this.keyCapture = null; };
      box.addEventListener('click', (ev) => { if (ev.target === box) hide(); });
      window.addEventListener('keydown', (ev) => { if (ev.code === 'Escape' && !box.hidden && !this.keyCapture) hide(); });
    },
    renderSettings() {
      const box = document.getElementById('settings');
      const opts = this.entries.map((e) => '<option value="' + e.id + '"></option>').join('');
      box.innerHTML =
        '<div class="modal-in">' +
        '<button class="modal-x" aria-label="Kapat">✕</button><h2>⚙ AYARLAR</h2>' +
        '<section><h3>🔊 Ses</h3>' +
        '<label class="row">Efekt sesi <input type="range" id="set-vol" min="0" max="100" step="5"><b id="set-vol-v"></b></label>' +
        '<label class="row" id="set-mus-row">Müzik <input type="range" id="set-mus" min="0" max="100" step="5"><b id="set-mus-v"></b></label>' +
        '</section>' +
        '<section><h3>💾 İlerleme yedeği</h3>' +
        '<p>Yıldızlar, rekorlar, jetonlar ve yükseltmeler sadece bu tarayıcıda saklanır. Yedeği indirip başka cihazda ya da tarayıcı verisi silinince geri yükleyebilirsin.</p>' +
        '<div class="row"><button class="btn" id="set-exp">⬇ Yedeği indir</button><button class="btn" id="set-imp">⬆ Yedeği yükle</button><input type="file" id="set-file" accept=".json,application/json" hidden></div>' +
        '<p class="msg" id="set-msg"></p></section>' +
        '<section><h3>⌨ Tuş değiştir</h3>' +
        '<p>Aynı klavyede 2 kişi oynarken bazı tuşlar birlikte algılanmıyorsa ya da başka tuş istiyorsan: önce basacağın tuşa, sonra onun yerine geçeceği oyun tuşuna bas.</p>' +
        '<div class="row"><button class="btn" id="set-key-add">+ Tuş eşle</button><span class="msg" id="set-key-msg"></span></div>' +
        '<ul class="keymap" id="set-keys"></ul></section>' +
        '<section><h3>🎨 Görünüm</h3>' +
        '<label class="row"><input type="checkbox" id="set-cb"> Renk körü modu (renkli toplar, ışıklar ve bloklar üstünde şekil/desen)</label></section>' +
        '<section><h3>🗑 Oyun ilerlemesini sıfırla</h3>' +
        '<div class="row"><select id="set-game">' + opts + '</select><button class="btn danger" id="set-reset">Sıfırla</button></div>' +
        '<p class="msg" id="set-rmsg"></p></section></div>';
      box.querySelectorAll('#set-game option').forEach((o, i) => { o.textContent = this.entries[i].title; });
      box.querySelector('.modal-x').onclick = () => { box.hidden = true; this.keyCapture = null; };
      const vol = box.querySelector('#set-vol'), vv = box.querySelector('#set-vol-v');
      vol.value = Math.round(Sound.vol * 100); vv.textContent = vol.value + '%';
      vol.oninput = () => { Sound.init(); Sound.setVol(vol.value / 100); vv.textContent = vol.value + '%'; };
      vol.onchange = () => Sound.play('coin');
      const mrow = box.querySelector('#set-mus-row');
      if (RG.music) {
        const mus = box.querySelector('#set-mus'), mv = box.querySelector('#set-mus-v');
        mus.value = Math.round(RG.music.vol * 100); mv.textContent = mus.value + '%';
        mus.oninput = () => { RG.music.setVol(mus.value / 100); mv.textContent = mus.value + '%'; };
      } else mrow.hidden = true;
      const msg = box.querySelector('#set-msg');
      box.querySelector('#set-exp').onclick = () => {
        const data = {};
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && k.indexOf('retroarcade.') === 0) data[k] = localStorage.getItem(k);
        }
        const blob = new Blob([JSON.stringify({ site: 'NostaljiOyun', v: 1, date: new Date().toISOString(), data }, null, 1)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'nostaljioyun-yedek-' + new Date().toISOString().slice(0, 10) + '.json';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        msg.textContent = '✔ Yedek indirildi (' + Object.keys(data).length + ' kayıt).';
      };
      const file = box.querySelector('#set-file');
      box.querySelector('#set-imp').onclick = () => file.click();
      file.onchange = () => {
        const f = file.files && file.files[0];
        if (!f) return;
        const rd = new FileReader();
        rd.onload = () => {
          try {
            const j = JSON.parse(rd.result);
            if (!j || j.site !== 'NostaljiOyun' || typeof j.data !== 'object') throw new Error('biçim');
            let n = 0;
            for (const k in j.data) if (k.indexOf('retroarcade.') === 0 && typeof j.data[k] === 'string') { localStorage.setItem(k, j.data[k]); n++; }
            msg.textContent = '✔ ' + n + ' kayıt yüklendi. Sayfa yenileniyor...';
            setTimeout(() => location.reload(), 900);
          } catch (e) { msg.textContent = '✖ Bu dosya bir NostaljiOyun yedeği değil.'; }
        };
        rd.readAsText(f);
        file.value = '';
      };
      // tuş eşleme
      const kl = box.querySelector('#set-keys'), kmsg = box.querySelector('#set-key-msg');
      const nice = (c) => c.replace(/^Key/, '').replace(/^Digit/, '').replace(/^Arrow(Up|Down|Left|Right)$/, (m, d) => ({ Up: '↑', Down: '↓', Left: '←', Right: '→' })[d]).replace(/^Numpad/, 'Num');
      const paintKeys = () => {
        kl.innerHTML = '';
        for (const from in this.keymap) {
          const li = document.createElement('li');
          li.innerHTML = '<kbd></kbd> → <kbd></kbd> <button class="btn" title="Sil">✕</button>';
          li.querySelectorAll('kbd')[0].textContent = nice(from);
          li.querySelectorAll('kbd')[1].textContent = nice(this.keymap[from]);
          li.querySelector('button').onclick = () => { delete this.keymap[from]; saveKeys(); paintKeys(); };
          kl.appendChild(li);
        }
      };
      const saveKeys = () => { try { localStorage.setItem('retroarcade._keymap', JSON.stringify(this.keymap)); } catch (e) { /* gizli mod */ } };
      paintKeys();
      box.querySelector('#set-key-add').onclick = (ev) => {
        ev.currentTarget.blur();
        let from = null;
        kmsg.textContent = '1) Kullanmak istediğin tuşa bas...';
        this.keyCapture = (code) => {
          if (code === 'Escape') { this.keyCapture = null; kmsg.textContent = 'İptal edildi.'; return; }
          if (!from) { from = code; kmsg.textContent = '2) ' + nice(code) + ' hangi oyun tuşu gibi davransın? O tuşa bas...'; return; }
          this.keyCapture = null;
          if (from === code) { kmsg.textContent = 'Aynı tuş, değişiklik yok.'; return; }
          this.keymap[from] = code; saveKeys(); paintKeys();
          kmsg.textContent = '✔ ' + nice(from) + ' artık ' + nice(code) + ' gibi çalışır.';
        };
      };
      const cb = box.querySelector('#set-cb');
      cb.checked = RG.cbMode;
      cb.onchange = () => { RG.cbMode = cb.checked; try { localStorage.setItem('retroarcade._cb', cb.checked ? '1' : '0'); } catch (e) { /* gizli mod */ } this.refreshCards(); };
      const sel = box.querySelector('#set-game'), rb = box.querySelector('#set-reset'), rmsg = box.querySelector('#set-rmsg');
      let armed = '';
      sel.onchange = () => { armed = ''; rb.textContent = 'Sıfırla'; };
      rb.onclick = () => {
        const id = sel.value, e = this.entries.find((x) => x.id === id);
        if (armed !== id) { armed = id; rb.textContent = 'Emin misin? Tekrar bas'; rmsg.textContent = e.title + ' oyunundaki tüm ilerleme silinecek.'; return; }
        try { localStorage.removeItem('retroarcade.' + id); } catch (er) { /* gizli mod */ }
        armed = ''; rb.textContent = 'Sıfırla';
        rmsg.textContent = '✔ ' + e.title + ' sıfırlandı.';
        this.refreshCards();
      };
    },

    /* ---------- Tembel yükleme ---------- */
    loading: {},
    /** games/<id>.js dosyasını bir kez yükler; Promise döner */
    load(id) {
      if (this.impls[id]) return Promise.resolve();
      if (this.loading[id]) return this.loading[id];
      this.loading[id] = new Promise((res) => {
        const s = document.createElement('script');
        s.src = 'games/' + id + '.js';
        s.onload = () => res();
        s.onerror = () => { console.warn('Oyun yüklenemedi:', id); delete this.loading[id]; res(); };
        document.body.appendChild(s);
      });
      return this.loading[id];
    },
    observeCards() {
      const cards = document.querySelectorAll('.card[data-id]');
      if (!('IntersectionObserver' in window)) { cards.forEach((c) => this.load(c.dataset.id)); return; }
      const io = new IntersectionObserver((list) => {
        for (const en of list) if (en.isIntersecting) { io.unobserve(en.target); this.load(en.target.dataset.id); }
      }, { rootMargin: '300px 0px' });
      cards.forEach((c) => io.observe(c));
    },

    /* ---------- Ana ekran ---------- */
    filter: 'Tümü', query: '',
    buildFilters() {
      const nav = document.getElementById('filters');
      const keepX = nav.scrollLeft;
      nav.innerHTML = '';
      for (const c of this.CATEGORIES) {
        const b = document.createElement('button');
        b.className = 'chip' + (c === this.filter ? ' active' : '');
        b.textContent = c;
        b.onclick = () => { this.filter = c; this.buildFilters(); this.applyFilter(); };
        nav.appendChild(b);
      }
      nav.scrollLeft = keepX;
      const search = document.getElementById('search');
      search.oninput = () => { this.query = search.value.toLocaleLowerCase('tr'); this.applyFilter(); };
      const sort = document.getElementById('sort');
      if (sort) {
        sort.value = this.sortBy;
        sort.onchange = () => {
          this.sortBy = sort.value;
          try { localStorage.setItem('retroarcade.sort', this.sortBy); } catch (e) { /* gizli mod */ }
          this.applySort();
        };
      }
      // telefonda kategori şeridi kayıyorsa kenarda solma efekti (kaydırılabildiğini gösterir)
      const edge = () => {
        const more = nav.scrollWidth > nav.clientWidth + 4;
        nav.classList.toggle('more-r', more && nav.scrollLeft + nav.clientWidth < nav.scrollWidth - 4);
        nav.classList.toggle('more-l', more && nav.scrollLeft > 4);
      };
      if (!nav._edge) {
        nav._edge = true;
        nav.addEventListener('scroll', edge, { passive: true });
        window.addEventListener('resize', edge);
      }
      requestAnimationFrame(edge);
    },
    sortBy: (function () { try { return localStorage.getItem('retroarcade.sort') || 'oneri'; } catch (e) { return 'oneri'; } })(),
    /** kartları seçilen sıraya dizer (oneri: yeni rozetliler önce, sonra liste sırası) */
    applySort() {
      const grid = document.getElementById('grid');
      const idx = {}; this.entries.forEach((e, i) => { idx[e.id] = i; });
      const m = meta.all(), by = this.sortBy;
      const cards = Array.from(grid.querySelectorAll('.card[data-id]'));
      const ent = (c) => this.entries[idx[c.dataset.id]];
      const key = {
        oneri: (a, b) => ((ent(b).yeni ? 1 : 0) - (ent(a).yeni ? 1 : 0)) || idx[a.dataset.id] - idx[b.dataset.id],
        yeni: (a, b) => idx[b.dataset.id] - idx[a.dataset.id],
        az: (a, b) => ent(a).title.localeCompare(ent(b).title, 'tr'),
        cok: (a, b) => ((m[b.dataset.id] || {}).n || 0) - ((m[a.dataset.id] || {}).n || 0) || idx[a.dataset.id] - idx[b.dataset.id],
        son: (a, b) => ((m[b.dataset.id] || {}).t || 0) - ((m[a.dataset.id] || {}).t || 0) || idx[a.dataset.id] - idx[b.dataset.id],
      }[by] || null;
      if (!key) return;
      cards.sort(key).forEach((c) => grid.appendChild(c));
      grid.querySelectorAll('.card.soon').forEach((c) => grid.appendChild(c)); // "Yakında" kartları hep en sonda
    },
    applyFilter() {
      let shown = 0;
      document.querySelectorAll('.card[data-id]').forEach((card) => {
        const e = this.entries.find((x) => x.id === card.dataset.id);
        const okCat = this.filter === 'Tümü' || e.tags.indexOf(this.filter) >= 0 ||
          (this.filter === '📱 Mobil' && /mobil|tablet/.test(e.devices || '')) ||
          (this.filter === '★ Favoriler' && this.favs.indexOf(e.id) >= 0);
        const okQ = !this.query || (e.title + ' ' + e.desc).toLocaleLowerCase('tr').indexOf(this.query) >= 0;
        card.hidden = !(okCat && okQ);
        if (!card.hidden) shown++;
      });
      // "Yakında" kartları sadece filtresiz tam listede görünür
      document.querySelectorAll('.card.soon').forEach((c) => { c.hidden = this.filter !== 'Tümü' || !!this.query; });
      const empty = document.getElementById('empty');
      empty.hidden = shown > 0;
      empty.textContent = this.filter === '★ Favoriler' ? 'Henüz favori yok. Kartlardaki ☆ işaretine dokunarak ekleyebilirsin.' : 'Bu filtrede oyun yok.';
    },
    favs: (function () { try { return JSON.parse(localStorage.getItem('retroarcade._favs')) || []; } catch (e) { return []; } })(),
    toggleFav(id) {
      const i = this.favs.indexOf(id);
      if (i >= 0) this.favs.splice(i, 1); else this.favs.push(id);
      try { localStorage.setItem('retroarcade._favs', JSON.stringify(this.favs)); } catch (e) { /* gizli mod */ }
      document.querySelectorAll('.card[data-id="' + id + '"] .fav').forEach((b) => this.paintFav(b, id));
      if (this.filter === '★ Favoriler') this.applyFilter();
    },
    paintFav(b, id) {
      const on = this.favs.indexOf(id) >= 0;
      b.textContent = on ? '★' : '☆';
      b.classList.toggle('on', on);
      b.title = on ? 'Favorilerden çıkar' : 'Favorilere ekle';
    },
    /** başlık altındaki ilerleme şeridi: toplam yıldız, oynanan oyun, rütbe + son oynananlar */
    paintProgress() {
      const box = document.getElementById('progress');
      if (!box) return;
      const m = meta.all();
      let stars = 0, played = 0;
      for (const e of this.entries) { const o = m[e.id]; if (!o) continue; if (o.n) played++; stars += o.st || 0; }
      const RANKS = [[0, 'Acemi'], [10, 'Çaylak'], [40, 'Oyuncu'], [100, 'Usta'], [200, 'Şampiyon'], [350, 'Efsane']];
      let r = 0; while (r < RANKS.length - 1 && stars >= RANKS[r + 1][0]) r++;
      const next = RANKS[r + 1];
      const badges = [];
      if (played >= 5) badges.push('🧭 Kaşif');
      if (played >= this.entries.length) badges.push('🏅 Hepsini Denedi');
      if (this.favs.length >= 3) badges.push('💖 Sadık');
      box.innerHTML = '<span class="pg-st">★ <b></b> yıldız</span><span class="pg-pl">🎮 <b></b> oyun denendi</span><span class="pg-rk">🏆 <b></b></span><span class="pg-bd"></span>';
      box.querySelector('.pg-st b').textContent = stars;
      box.querySelector('.pg-pl b').textContent = played + '/' + this.entries.length;
      box.querySelector('.pg-rk b').textContent = RANKS[r][1] + (next ? ' (sonraki: ' + next[1] + ' ' + next[0] + '★)' : '');
      box.querySelector('.pg-bd').textContent = badges.join('  ');
      box.title = 'Yıldızlar oyunlardaki bölüm/lig yıldızlarından toplanır. Rütbeler: ' + RANKS.map((x) => x[1] + ' ' + x[0] + '★').join(', ');
      // son oynananlar
      const rec = document.getElementById('recent');
      const list = this.entries.filter((e) => m[e.id] && m[e.id].t).sort((a, b) => m[b.id].t - m[a.id].t).slice(0, 5);
      rec.hidden = !list.length;
      rec.innerHTML = '<span class="rc-t">Son oynadıkların:</span>';
      for (const e of list) {
        const b = document.createElement('button');
        b.className = 'chip rc';
        b.textContent = e.title.split(':')[0];
        b.style.borderColor = e.color || '';
        b.onclick = () => { const c = document.querySelector('.card[data-id="' + e.id + '"]'); if (c) this.tryOpen(e.id, c); };
        rec.appendChild(b);
      }
    },
    randomGame() {
      const pool = this.entries.filter((e) => !this.deviceLock(e));
      if (!pool.length) return;
      const m = meta.all();
      // önce hiç oynanmamışlardan seç, yoksa hepsinden
      const fresh = pool.filter((e) => !(m[e.id] && m[e.id].n));
      const list = fresh.length ? fresh : pool;
      const e = list[Math.floor(Math.random() * list.length)];
      const c = document.querySelector('.card[data-id="' + e.id + '"]');
      if (c) this.tryOpen(e.id, c);
    },
    buildGrid() {
      const grid = document.getElementById('grid');
      grid.innerHTML = '';
      for (const e of this.entries) {
        const card = document.createElement('div');
        card.className = 'card';
        card.dataset.id = e.id;
        card.tabIndex = 0;
        card.style.setProperty('--accent', e.color || '#00f0ff');
        const two = /2P|3P|4P/.test(e.players);
        const dev = DEVICES[e.devices] || DEVICES.pc;
        card.innerHTML =
          '<canvas width="320" height="200"></canvas>' +
          '<span class="badge' + (two ? ' two' : '') + '">' + e.players + '</span>' +
          (e.yeni ? '<span class="new-badge">YENİ</span>' : '') +

          '<span class="play">OYNA ▶</span>' +
          '<div class="info"><h3></h3><div class="devs" title="' + dev.tip + '">' +
          dev.chips.map((c) => '<span class="dchip d-' + c[1] + '">' + c[0] + '</span>').join('') +
          '<span class="dchip d-lock">🔒 Kilitli</span></div><div class="tags"></div><div class="stat none">Yükleniyor...</div></div>';
        card.querySelector('h3').textContent = e.title;
        const fav = document.createElement('button');
        fav.className = 'fav';
        this.paintFav(fav, e.id);
        fav.onclick = (ev) => { ev.stopPropagation(); this.toggleFav(e.id); };
        fav.onkeydown = (ev) => ev.stopPropagation();
        card.appendChild(fav);
        card.title = e.desc;
        const tags = card.querySelector('.tags');
        for (const t of e.tags) { const s = document.createElement('span'); s.className = 'tag'; s.textContent = t; tags.appendChild(s); }
        card.onclick = () => this.tryOpen(e.id, card);
        card.onkeydown = (ev) => { if (ev.key === 'Enter') this.tryOpen(e.id, card); };
        // hover'da kapak animasyonu
        let raf = 0;
        card.onmouseenter = () => {
          const t0 = performance.now();
          const loop = (now) => { this.drawCover(card, e.id, (now - t0) / 1000); raf = requestAnimationFrame(loop); };
          raf = requestAnimationFrame(loop);
        };
        card.onmouseleave = () => { cancelAnimationFrame(raf); this.drawCover(card, e.id, 0); };
        grid.appendChild(card);
        this.drawCover(card, e.id, 0);
      }
      // Yer tutucu "Yakında" kartları: her zaman 3 tane, listenin sonunda
      const soon = 3;
      for (let i = 0; i < soon; i++) {
        const c = document.createElement('div');
        c.className = 'card soon';
        c.innerHTML = '<canvas width="320" height="200"></canvas><div class="info"><h3>Yakında...</h3><div class="tags"><span class="tag">Yeni oyun</span></div><div class="stat none">&nbsp;</div></div>';
        const cx = c.querySelector('canvas').getContext('2d');
        cx.fillStyle = '#0b0918'; cx.fillRect(0, 0, 320, 200);
        RG.text(cx, '?', 160, 100, { size: 80, color: '#3a2c74' });
        grid.appendChild(c);
      }
      this.applySort();
      this.paintLocks();
      this.applyFilter();
      this.paintProgress();
      const rnd = document.getElementById('btn-random');
      if (rnd) rnd.onclick = () => this.randomGame();
    },
    /** Bu cihazda oynanamayan oyun (ör. dokunmatik telefonda PC oyunu) -> kilitli */
    deviceLock(e) {
      if (!this.touchOn()) return null;
      const d = e.devices || 'pc';
      const phone = Math.min(window.innerWidth, window.innerHeight) < 600;
      if (d === 'pc') return 'Girmek için bilgisayardan bağlanmanız gerekir 💻';
      if (d === 'tablet-pc' && phone) return 'Girmek için tablet veya bilgisayardan bağlanmanız gerekir';
      return null;
    },
    paintLocks() {
      document.querySelectorAll('.card[data-id]').forEach((card) => {
        const e = this.entries.find((x) => x.id === card.dataset.id);
        const msg = this.deviceLock(e);
        card.classList.toggle('locked', !!msg);
        let lk = card.querySelector('.lock');
        if (msg && !lk) {
          lk = document.createElement('div');
          lk.className = 'lock';
          lk.innerHTML = '<b>🔒</b><span></span>';
          card.appendChild(lk);
        }
        if (lk) { lk.hidden = !msg; lk.querySelector('span').textContent = msg || ''; }
      });
    },
    tryOpen(id, card) {
      const e = this.entries.find((x) => x.id === id);
      if (this.deviceLock(e)) {
        card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake');
        card.classList.add('show-lock');
        clearTimeout(card._lt);
        card._lt = setTimeout(() => card.classList.remove('show-lock'), 2200);
        return;
      }
      if (this.impls[id]) this.open(id);
      else { card.classList.add('loading'); this.load(id).then(() => { card.classList.remove('loading'); this.open(id); }); }
    },
    drawCover(card, id, t) {
      const cv = card.querySelector('canvas'), ctx = cv.getContext('2d');
      const impl = this.impls[id];
      ctx.save();
      if (impl && impl.cover) impl.cover(ctx, cv.width, cv.height, t);
      else {
        // oyun dosyası henüz yüklenmedi: oyunun renginde basit yer tutucu (ad + nokta animasyonu yok, sabit)
        const e = this.entries.find((x) => x.id === id) || {};
        const col = e.color || '#00f0ff';
        const g = ctx.createLinearGradient(0, 0, 0, cv.height);
        g.addColorStop(0, '#0b0918'); g.addColorStop(1, '#1a1338');
        ctx.fillStyle = g; ctx.fillRect(0, 0, cv.width, cv.height);
        ctx.globalAlpha = 0.25; ctx.fillStyle = col;
        for (let i = 0; i < 6; i++) ctx.fillRect(0, 150 + i * 9, cv.width, 3);
        ctx.globalAlpha = 1;
        const words = (e.title || '').split(':')[0].toLocaleUpperCase('tr').split(' ');
        const lines = words.length > 2 ? [words.slice(0, Math.ceil(words.length / 2)).join(' '), words.slice(Math.ceil(words.length / 2)).join(' ')] : words.length === 2 && words.join(' ').length > 12 ? words : [words.join(' ')];
        lines.forEach((ln, i) => RG.text(ctx, ln, 160, 92 + (i - (lines.length - 1) / 2) * 34, { size: 26, color: col, glow: col }));
      }
      ctx.restore();
    },
    paintCard(card, id) {
      this.drawCover(card, id, 0);
      const impl = this.impls[id], st = card.querySelector('.stat');
      const save = store.get(id);
      const txt = impl.stat ? impl.stat(save) : '';
      const stars = starsOf(impl, save);
      meta.set(id, 'st', stars);
      let none = '';
      if (!txt) {
        const played = (meta.all()[id] || {}).n;
        // hiç oynanmamış oyunda (bilgisayarda) kısa kontrol özeti göster
        const c = (impl.controls || []).slice(0, 2).map((x) => x[0] + ' ' + x[1]).join(' • ');
        none = !played && c && !this.touchOn() ? '⌨ ' + c : played ? 'Oynandı' : 'Henüz oynanmadı';
      }
      st.textContent = (txt || none) + (stars && txt.indexOf('★') < 0 ? '  ★ ' + stars : '');
      st.classList.toggle('none', !txt && !stars);
      st.title = st.textContent;
      clearTimeout(this._pgT);
      this._pgT = setTimeout(() => this.paintProgress(), 60);
    },
    refreshCards() {
      document.querySelectorAll('.card[data-id]').forEach((c) => { if (this.impls[c.dataset.id]) this.paintCard(c, c.dataset.id); });
      if (this.sortBy === 'cok' || this.sortBy === 'son') this.applySort();
    },

    /* ---------- Oyun sahnesi ---------- */
    bindStage() {
      this.canvas = document.getElementById('game-canvas');
      this.ctx = this.canvas.getContext('2d');
      document.getElementById('btn-home').onclick = (ev) => { ev.currentTarget.blur(); this.confirmAct('home', 'Ana menüye dönmek için ◀ düğmesine tekrar bas', () => this.close()); };
      document.getElementById('btn-restart').onclick = (ev) => { ev.currentTarget.blur(); this.askRestart(); };
      document.getElementById('btn-mode').onclick = (ev) => { ev.currentTarget.blur(); this.confirmAct('mode', 'Mod menüsüne dönmek için ☰ düğmesine tekrar bas', () => this.showModes()); };
      const snd = document.getElementById('btn-sound');
      const paint = () => {
        snd.innerHTML = Sound.muted ? '<span class="ic">🔇</span><span class="lbl"> Ses Kapalı</span>' : '<span class="ic">🔊</span><span class="lbl"> Ses Açık</span>';
        snd.classList.toggle('off', Sound.muted);
      };
      snd.onclick = (ev) => { ev.currentTarget.blur(); Sound.init(); Sound.setMuted(!Sound.muted); paint(); };
      paint();
      document.getElementById('btn-pause').onclick = (ev) => {
        ev.currentTarget.blur();
        if (this.current && this.current.inst) this.setPaused(!this.current.paused);
      };
      const mbtn = document.getElementById('btn-music');
      const mpaint = () => {
        mbtn.innerHTML = '<span class="ic">🎵</span><span class="lbl"> Müzik ' + (Music.on ? 'Açık' : 'Kapalı') + '</span>';
        mbtn.classList.toggle('off', !Music.on);
      };
      mbtn.onclick = (ev) => {
        ev.currentTarget.blur(); Sound.init(); Music.setOn(!Music.on); mpaint();
        const cur = this.current;
        if (Music.on && cur && cur.inst && !cur.paused && !Music.playing) Music.play(cur.id, cur.entry.tags);
      };
      mpaint();
      const tbtn = document.getElementById('btn-touch');
      tbtn.onclick = (ev) => {
        ev.currentTarget.blur();
        localStorage.setItem('retroarcade.touch', this.touchOn() ? '0' : '1');
        this.applyTouch();
      };
      const full = document.getElementById('btn-full');
      const de = document.documentElement;
      const canFull = !!(de.requestFullscreen || de.webkitRequestFullscreen);
      full.hidden = !canFull;
      full.onclick = (ev) => {
        ev.currentTarget.blur();
        const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
        if (fsEl) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
        const req = de.requestFullscreen ? de.requestFullscreen({ navigationUI: 'hide' }) : de.webkitRequestFullscreen();
        // telefonda yan çevirmeyi dene (desteklenmezse sessizce geç)
        Promise.resolve(req).then(() => {
          // Chrome/Edge: kısa Esc oyunu duraklatsın, tam ekrandan çıkmak için Esc basılı tutulur
          if (navigator.keyboard && navigator.keyboard.lock) navigator.keyboard.lock(['Escape']).catch(() => {});
          if (screen.orientation && screen.orientation.lock && this.touchOn()) screen.orientation.lock('landscape').catch(() => {});
        }).catch(() => {});
      };
      document.addEventListener('fullscreenchange', () => {
        this.fit();
        if (!document.fullscreenElement) {
          if (navigator.keyboard && navigator.keyboard.unlock) navigator.keyboard.unlock();
          const cur = this.current;
          if (cur && cur.inst && !cur.paused) this.setPaused(true);
        }
      });
      // oyun alanına dokununca (ör. "Space / Enter: devam" ekranları) tanımlı tuşu bas
      this.canvas.addEventListener('pointerdown', (ev) => {
        const cur0 = this.current;
        if (cur0 && cur0.inst && !cur0.paused && RG.hots.length) {
          const r = this.canvas.getBoundingClientRect();
          const x = (ev.clientX - r.left) * 960 / r.width, y = (ev.clientY - r.top) * 540 / r.height;
          for (let i = RG.hots.length - 1; i >= 0; i--) {
            const h = RG.hots[i];
            if (x >= h[0] && x <= h[0] + h[2] && y >= h[1] && y <= h[1] + h[3]) { try { h[4](); } catch (e) { console.warn(e); } return; }
          }
        }
        if (ev.pointerType === 'mouse') return;
        const cur = this.current;
        if (cur && cur.inst && !cur.paused && cur.tap) keys.hit.add(cur.tap);
      });
      this.applyTouch();
    },

    /* ---------- Dokunmatik tuşlar ---------- */
    touchSeen: false,
    tPtr: new Map(),      // pointerId -> { dpad: el|null, stick: el|null, axis, codes: Set }
    tActive: new Set(),   // şu an dokunmatikten basılı tutulan kodlar
    touchOn() {
      const p = localStorage.getItem('retroarcade.touch');
      return p === '1' || (p !== '0' && this.touchSeen);
    },
    applyTouch() {
      const on = this.touchOn();
      document.body.classList.toggle('touch-ui', on);
      RG.touchUI = on && !!this.current;
      document.body.classList.toggle('can-touch', on || this.touchSeen || navigator.maxTouchPoints > 0);
      const b = document.getElementById('btn-touch');
      b.innerHTML = '<span class="ic">🎮</span><span class="lbl"> Tuşlar ' + (on ? 'Açık' : 'Kapalı') + '</span>';
      b.classList.toggle('off', !on);
      if (!on) this.touchRelease();
      this.paintLocks();
      this.fit();
      // dokunmatik cihazda küçük "bilgisayar önerilir" notu (kapatılınca bir daha çıkmaz)
      const note = document.getElementById('pc-note');
      note.hidden = !on || localStorage.getItem('retroarcade.pcnote') === '0';
      document.getElementById('pc-note-x').onclick = () => { note.hidden = true; localStorage.setItem('retroarcade.pcnote', '0'); };
    },
    bindTouch() {
      const mq = window.matchMedia && window.matchMedia('(pointer: coarse)');
      const fine = window.matchMedia && window.matchMedia('(any-pointer: fine)').matches;
      this.touchSeen = !!(mq && mq.matches) || (navigator.maxTouchPoints > 0 && !fine);
      window.addEventListener('touchstart', () => {
        if (!this.touchSeen) { this.touchSeen = true; this.applyTouch(); }
      }, { passive: true });
      const layer = document.getElementById('touch');
      const end = (ev) => {
        const st = this.tPtr.get(ev.pointerId);
        if (!st) return;
        if (st.stick) st.stick.querySelector('.tc-knob').style.transform = '';
        if (st.stick) st.stick.classList.remove('on');
        this.tPtr.delete(ev.pointerId);
        this.touchSync();
      };
      layer.addEventListener('pointerdown', (ev) => {
        const el = ev.target.closest('.tc-btn, .tc-dpad, .tc-stick');
        if (!el) return;
        ev.preventDefault();
        Sound.init();
        try { el.setPointerCapture(ev.pointerId); } catch (e) { /* eski tarayıcı */ }
        const stick = el.classList.contains('tc-stick') ? el : null;
        if (stick) {
          // aynı joystick'i tutan eski parmak varsa bırak (tek parmak kontrol eder)
          for (const [id, o] of this.tPtr) if (o.stick === stick) this.tPtr.delete(id);
          stick.classList.add('on');
        }
        this.tPtr.set(ev.pointerId, { dpad: el.classList.contains('tc-dpad') ? el : null, stick, axis: null, codes: new Set() });
        this.touchPoint(ev);
      });
      layer.addEventListener('pointermove', (ev) => { if (this.tPtr.has(ev.pointerId)) this.touchPoint(ev); });
      layer.addEventListener('pointerup', end);
      layer.addEventListener('pointercancel', end);
      layer.addEventListener('lostpointercapture', end);
      layer.addEventListener('contextmenu', (ev) => ev.preventDefault());
      this.applyTouch();
    },
    touchPoint(ev) {
      const st = this.tPtr.get(ev.pointerId);
      const codes = new Set();
      if (st.stick) {
        // analog joystick: topuz parmağı izler, yön + şiddet (0..1) hesaplanır
        const r = st.stick.getBoundingClientRect();
        const R = r.width * 0.36;
        let dx = ev.clientX - (r.left + r.width / 2), dy = ev.clientY - (r.top + r.height / 2);
        const len = Math.hypot(dx, dy);
        if (len > R) { dx = dx / len * R; dy = dy / len * R; }
        st.stick.querySelector('.tc-knob').style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px)';
        const m = Math.min(1, len / R);
        if (m > 0.2) {
          const ax = dx / Math.max(1e-6, Math.hypot(dx, dy)), ay = dy / Math.max(1e-6, Math.hypot(dx, dy));
          const mm = (m - 0.2) / 0.8;  // ölü bölge sonrası 0..1
          st.axis = { x: ax * mm, y: ay * mm };
          const k = st.stick.dataset.stick.split(',');
          if (ay < -0.5) codes.add(k[0]);
          if (ay > 0.5) codes.add(k[1]);
          if (ax < -0.5) codes.add(k[2]);
          if (ax > 0.5) codes.add(k[3]);
        } else st.axis = null;
      } else if (st.dpad) {
        // yön pedi: parmak pedin dışına kaysa da merkeze göre yön hesaplanır (8 yön)
        const r = st.dpad.getBoundingClientRect();
        const dx = ev.clientX - (r.left + r.width / 2), dy = ev.clientY - (r.top + r.height / 2);
        const len = Math.hypot(dx, dy);
        if (len > r.width * 0.12) {
          const ax = dx / len, ay = dy / len, k = st.dpad.dataset.dpad.split(',');
          if (ay < -0.38) codes.add(k[0]);
          if (ay > 0.38) codes.add(k[1]);
          if (ax < -0.38) codes.add(k[2]);
          if (ax > 0.38) codes.add(k[3]);
        }
      } else {
        // tuşlar arasında parmağı kaydırmak serbest (ör. ◀ ▶ arası)
        const el = document.elementFromPoint(ev.clientX, ev.clientY);
        const b = el && el.closest('#touch .tc-btn');
        if (b) b.dataset.k.split(',').forEach((c) => codes.add(c));
      }
      st.codes = codes;
      this.touchSync();
    },
    touchSync() {
      const all = new Set();
      for (const st of this.tPtr.values()) st.codes.forEach((c) => all.add(c));
      let pressed = false;
      for (const c of all) {
        if (!this.tActive.has(c)) {
          if (!keys.down.has(c)) keys.hit.add(c);
          keys.down.add(c);
          pressed = true;
        }
      }
      for (const c of this.tActive) if (!all.has(c)) keys.down.delete(c);
      this.tActive = all;
      if (pressed && navigator.vibrate) { try { navigator.vibrate(8); } catch (e) { /* yok */ } }
      document.querySelectorAll('#touch [data-k]').forEach((el) => {
        el.classList.toggle('on', el.dataset.k.split(',').some((c) => all.has(c)));
      });
    },
    touchRelease() {
      for (const c of this.tActive) keys.down.delete(c);
      this.tPtr.clear();
      document.querySelectorAll('#touch .tc-knob').forEach((el) => { el.style.transform = ''; });
      this.tActive = new Set();
      document.querySelectorAll('#touch .on').forEach((el) => el.classList.remove('on'));
    },
    buildTouch() {
      const cur = this.current, layer = document.getElementById('touch');
      this.touchRelease();
      layer.innerHTML = '';
      if (!cur) return;
      const t = cur.impl.touch;
      const spec = (typeof t === 'function' ? t(cur.mode) : t) || {};
      cur.tap = spec.tap === undefined ? 'Enter' : spec.tap;
      RG.tapOK = !!cur.tap; RG.touchUI = this.touchOn();
      const item = (it) => {
        if (it.col) {
          const d = document.createElement('div');
          d.className = 'tc-col';
          it.col.forEach((x) => d.appendChild(item(x)));
          return d;
        }
        if (it.stick) {
          const d = document.createElement('div');
          d.className = 'tc-stick';
          d.dataset.stick = it.stick.join(',');
          if (it.c) d.style.setProperty('--c', it.c);
          ['u', 'd', 'l', 'r'].forEach((p, i) => {
            const a = document.createElement('span');
            a.className = 'tc-tick tc-' + p;
            a.dataset.k = it.stick[i];
            a.textContent = ['▲', '▼', '◀', '▶'][i];
            d.appendChild(a);
          });
          const kn = document.createElement('span');
          kn.className = 'tc-knob';
          d.appendChild(kn);
          return d;
        }
        if (it.dpad) {
          const d = document.createElement('div');
          d.className = 'tc-dpad';
          d.dataset.dpad = it.dpad.join(',');
          const arrows = ['▲', '▼', '◀', '▶'], pos = ['u', 'd', 'l', 'r'];
          it.dpad.forEach((code, i) => {
            const a = document.createElement('span');
            a.className = 'tc-arm tc-' + pos[i];
            a.dataset.k = code;
            a.textContent = arrows[i];
            d.appendChild(a);
          });
          return d;
        }
        const b = document.createElement('div');
        b.className = 'tc-btn' + (it.big ? ' big' : '') + (it.l && it.l.length > 2 ? ' word' : '');
        b.dataset.k = [].concat(it.k).join(',');
        b.textContent = it.l;
        if (it.c) b.style.setProperty('--c', it.c);
        return b;
      };
      let count = 0;
      for (const side of ['left', 'right']) {
        const box = document.createElement('div');
        box.className = 'tc-side tc-' + side;
        const title = spec[side + 'Title'];
        if (title) {
          const h = document.createElement('div');
          h.className = 'tc-title';
          h.textContent = title;
          box.appendChild(h);
        }
        for (const row of spec[side] || []) {
          const r = document.createElement('div');
          r.className = 'tc-row';
          row.forEach((it) => { r.appendChild(item(it)); count++; });
          box.appendChild(r);
        }
        layer.appendChild(box);
      }
      layer.classList.toggle('empty', count === 0);
      this.fit();
    },
    fit() {
      if (!this.current) return;
      const wrap = document.getElementById('stage-wrap');
      const touch = document.body.classList.contains('touch-ui');
      const pad = touch ? 4 : 16;
      const w = wrap.clientWidth - pad;
      let h = wrap.clientHeight - pad;
      // dikey telefonda oyun üstte, tuşlar altta
      const portrait = touch && h > w;
      wrap.classList.toggle('portrait', portrait);
      const layer = document.getElementById('touch');
      const hasCtrls = !layer.classList.contains('empty');
      if (touch && hasCtrls) this.scaleTouch(layer, portrait);
      if (portrait && hasCtrls) h -= document.getElementById('touch').offsetHeight + 10;
      let s = Math.max(0.1, Math.min(w / 960, h / 540));
      if (touch && hasCtrls && !portrait) {
        // yatay ekranda yan tuşlar oyunun üstüne binmesin: gerekirse oyunu en fazla %12 küçült
        let side = 0;
        layer.querySelectorAll('.tc-side').forEach((el) => { side = Math.max(side, el.offsetWidth); });
        const avoid = (w - 2 * (side + 6)) / 960;
        if (avoid < s) s = Math.max(avoid, s * 0.88);
      }
      this.canvas.style.width = Math.floor(960 * s) + 'px';
      this.canvas.style.height = Math.floor(540 * s) + 'px';
      RG.smallBoost = touch && s < 0.8;
      // dikey ekranda oyunu tuşların üstündeki boşluğun ortasına al (üstte sıkışıp kalmasın)
      this.canvas.style.marginTop = portrait ? Math.max(0, Math.floor((h - 540 * s) / 2)) + 'px' : '';
    },
    // tuşlar ekrana sığmazsa (ör. dikey telefonda 2 kişilik) orantılı küçült
    scaleTouch(layer, portrait) {
      layer.style.setProperty('--ts', '1');
      const vw = window.innerWidth, vh = window.innerHeight;
      let need = 0;
      layer.querySelectorAll('.tc-side').forEach((s) => { need += s.scrollWidth; });
      need += 40;
      let k = Math.min(1, vw / Math.max(1, need));
      const maxH = portrait ? vh * 0.42 : vh * 0.66;
      k = Math.min(k, maxH / Math.max(1, layer.scrollHeight));
      if (k < 0.99) layer.style.setProperty('--ts', Math.max(0.55, k).toFixed(3));
    },
    open(id) {
      const impl = this.impls[id];
      const entry = this.entries.find((e) => e.id === id);
      if (!impl || !entry) return;
      Sound.init();
      if (location.hash !== '#oyun=' + id) history.pushState(null, '', '#oyun=' + id);
      meta.played(id);
      this.current = { id, impl, entry, inst: null, mode: null, paused: false };
      document.getElementById('home').hidden = true;
      document.getElementById('stage').hidden = false;
      document.getElementById('game-title').textContent = entry.title;
      const ctr = document.getElementById('game-controls');
      ctr.innerHTML = '';
      for (const [k, label] of impl.controls || []) {
        const span = document.createElement('span');
        span.className = 'ctrl';
        span.innerHTML = '<kbd></kbd>';
        span.firstChild.textContent = k;
        span.appendChild(document.createTextNode(label));
        ctr.appendChild(span);
      }
      document.getElementById('btn-mode').hidden = !impl.modes;
      this.buildTouch();
      this.fit();
      if (impl.modes) this.showModes(); else this.start(null);
      this.loop();
    },
    /** Nasıl oynanır: oyunun açıklaması + kontroller (dokunmatikte ekrandaki tuş adları) */
    helpHTML(withDesc, open) {
      const cur = this.current;
      if (!cur) return '';
      const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
      let keys = '';
      if (this.touchOn()) {
        keys = '<li>Ekrandaki tuşları kullan. Bekleme ekranlarında oyuna dokunmak devam ettirir.</li>';
      } else {
        for (const [k, l] of cur.impl.controls || []) keys += '<li><kbd>' + esc(k) + '</kbd> ' + esc(l) + '</li>';
        keys += '<li><kbd>Esc</kbd> Duraklat</li><li><kbd>R</kbd> Yeniden başlat (2 kez)</li>';
      }
      const body = (withDesc ? '<p class="help-desc">' + esc(cur.entry.desc) + '</p>' : '') + '<ul class="help-keys">' + keys + '</ul>';
      return withDesc
        ? '<details class="help"' + (open ? ' open' : '') + '><summary>❔ Nasıl oynanır</summary>' + body + '</details>'
        : '<div class="help">' + body + '</div>';
    },
    getModes() {
      const m = this.current.impl.modes;
      return typeof m === 'function' ? m(store.get(this.current.id)) : m;
    },
    showModes() {
      const cur = this.current;
      if (!cur || !cur.impl.modes) return;
      if (cur.inst && cur.inst.destroy) cur.inst.destroy();
      cur.inst = null;
      const ov = document.getElementById('overlay');
      ov.hidden = false;
      // ilk açılışta "Nasıl oynanır" açık gelir, sonra kapalı (tıklayınca açılır)
      const first = ((meta.all()[cur.id] || {}).n || 0) <= 1;
      ov.innerHTML = '<h2></h2><p>Bir mod seç</p><div class="mode-list"></div>' + this.helpHTML(true, first);
      ov.querySelector('h2').textContent = cur.entry.title;
      // uzun mod listesinde aşağıda daha fazlası olduğunu göster
      const more = document.createElement('div');
      more.className = 'more-hint'; more.textContent = '▼ Aşağıda daha fazlası var';
      ov.appendChild(more);
      const upd = () => { more.hidden = ov.scrollTop + ov.clientHeight >= ov.scrollHeight - 8; };
      ov.onscroll = upd; setTimeout(upd, 30);
      const list = ov.querySelector('.mode-list');
      const modes = this.getModes();
      if (modes.length > 9) list.classList.add('many');
      modes.forEach((m, i) => {
        const b = document.createElement('button');
        b.className = 'mode-btn';
        const devLock = m.devices && this.deviceLock({ devices: m.devices });
        b.disabled = !!m.locked || !!devLock;
        b.innerHTML = '<span></span><small></small>';
        b.firstChild.textContent = (m.locked ? '🔒 ' : devLock ? '📵 ' : '') + m.label;
        b.lastChild.textContent = devLock ? 'Telefonda kapalı • tablet veya bilgisayardan oyna' : m.sub || '';
        b.onclick = () => { Sound.play('click'); this.start(m.id); };
        list.appendChild(b);
        if (i === 0) setTimeout(() => b.focus(), 0);
      });
    },
    start(mode) {
      const cur = this.current;
      if (!cur) return;
      if (cur.inst && cur.inst.destroy) cur.inst.destroy();
      document.getElementById('overlay').hidden = true;
      cur.mode = mode;
      cur.paused = false;
      keys.down.clear(); keys.hit.clear();
      this.buildTouch();
      const id = cur.id, self = this;
      const host = {
        W: 960, H: 540, ctx: this.ctx, canvas: this.canvas, mode,
        down: (code) => keys.down.has(code),
        hit: (code) => keys.hit.has(code),
        stick: (code) => {
          for (const st of self.tPtr.values()) {
            if (st.stick && st.axis && st.stick.dataset.stick.split(',').indexOf(code) >= 0) return st.axis;
          }
          return null;
        },
        sfx: (name) => Sound.play(name),
        load: () => store.get(id),
        save: (obj) => { store.set(id, Object.assign(store.get(id), obj)); },
        setMode: (m) => setTimeout(() => self.start(m), 0),
        modes: () => self.getModes(),
      };
      cur.t0 = performance.now();
      RG.hots.length = 0;
      Music.play(id, cur.entry.tags);
      this.restartAsk = 0; this.toast('');
      cur.inst = cur.impl.create(host);
    },
    restart() {
      const cur = this.current;
      if (!cur) return;
      if (cur.impl.modes && cur.mode == null) return this.showModes();
      this.start(cur.mode);
    },
    /** yeniden başlatma: ilk basışta uyarı, 2.5 sn içinde ikinci basışta başlat.
        Oyun 5 sn'den kısa süredir açıksa (ör. hemen tekrar dene) onay sormaz. */
    restartAsk: 0, askKind: '',
    askRestart() {
      this.confirmAct('restart', this.touchOn() ? 'Baştan başlamak için ↻ düğmesine tekrar bas' : 'Baştan başlamak için R\'ye tekrar bas', () => this.restart());
    },
    /** oyun 5 sn'den uzun süredir oynanıyorsa ilerlemeyi silen işlemden önce ikinci basış ister */
    confirmAct(kind, msg, fn) {
      const cur = this.current;
      if (!cur) return;
      const now = performance.now();
      if (!cur.inst || cur.paused || now - (cur.t0 || 0) < 5000 || (this.restartAsk && this.askKind === kind && now - this.restartAsk < 2500)) {
        this.restartAsk = 0; this.toast('');
        return fn();
      }
      this.restartAsk = now; this.askKind = kind;
      this.toast(msg, 2500);
    },
    toast(msg, ms) {
      let el = document.getElementById('toast');
      if (!el) {
        el = document.createElement('div');
        el.id = 'toast'; el.className = 'toast';
        document.getElementById('stage-wrap').appendChild(el);
      }
      clearTimeout(this._toastT);
      el.textContent = msg || '';
      el.classList.toggle('on', !!msg);
      if (msg) this._toastT = setTimeout(() => el.classList.remove('on'), ms || 2500);
    },
    setPaused(p) {
      const cur = this.current;
      if (!cur || !cur.inst) return;
      cur.paused = p;
      if (p) Music.stop(); else Music.resume();
      const ov = document.getElementById('overlay');
      if (p) {
        ov.hidden = false;
        ov.innerHTML = '<h2>DURAKLATILDI</h2><p>Devam etmek için Esc veya ekrana dokun / tıkla</p>' + this.helpHTML(false);
        this.touchRelease();
        ov.onclick = () => this.setPaused(false);
      } else { ov.hidden = true; ov.onclick = null; }
    },
    close(fromPop) {
      const cur = this.current;
      if (!cur) return;
      if (cur.inst && cur.inst.destroy) cur.inst.destroy();
      cancelAnimationFrame(this.raf);
      this.current = null;
      Music.stop();
      RG.touchUI = false;
      document.getElementById('overlay').hidden = true;
      document.getElementById('overlay').onclick = null;
      this.touchRelease();
      document.getElementById('touch').innerHTML = '';
      document.getElementById('stage').hidden = true;
      document.getElementById('home').hidden = false;
      if (!fromPop) history.pushState(null, '', location.pathname + location.search);
      this.refreshCards();
    },
    keymap: (function () { try { return JSON.parse(localStorage.getItem('retroarcade._keymap')) || {}; } catch (e) { return {}; } })(),
    onKey(ev, isDown) {
      if (this.keyCapture) { if (isDown) { ev.preventDefault(); this.keyCapture(ev.code); } return; }
      if (!this.current) return;
      // Ayarlar > Tuş değiştir: fiziksel tuş başka bir tuş gibi davranır
      const code = this.keymap[ev.code] || ev.code;
      if (code !== ev.code && (code === 'Tab' || code === 'Space' || code.indexOf('Arrow') === 0 || code === 'Enter')) ev.preventDefault();
      if (BLOCK.has(code)) ev.preventDefault();
      if (isDown) {
        Sound.init();
        if (code === 'Escape') { if (this.current.inst) this.setPaused(!this.current.paused); return; }
        if (code === 'KeyR' && !ev.repeat && this.current.inst) { this.askRestart(); return; }
        if (!keys.down.has(code)) keys.hit.add(code);
        keys.down.add(code);
      } else keys.down.delete(code);
    },
    loop() {
      cancelAnimationFrame(this.raf);
      const STEP = 1 / 60;
      let last = performance.now(), acc = 0;
      const frame = (now) => {
        const cur = this.current;
        if (!cur) return;
        acc += Math.min(0.1, (now - last) / 1000);
        last = now;
        if (cur.inst && !cur.paused) {
          while (acc >= STEP) {
            cur.inst.update(STEP);
            keys.hit.clear();
            acc -= STEP;
          }
          RG.hots.length = 0;
          cur.inst.draw(this.ctx);
        } else {
          acc = 0;
          if (!cur.inst) { // mod seçim ekranının arkası
            const c = this.ctx;
            c.fillStyle = '#05030f'; c.fillRect(0, 0, 960, 540);
            if (cur.impl.cover) { c.save(); c.globalAlpha = 0.35; c.scale(3, 2.7); cur.impl.cover(c, 320, 200, now / 1000); c.restore(); }
          }
        }
        this.raf = requestAnimationFrame(frame);
      };
      this.raf = requestAnimationFrame(frame);
    },
  });
})();
