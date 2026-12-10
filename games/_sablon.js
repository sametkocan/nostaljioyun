/* ==========================================================
   YENİ OYUN ŞABLONU
   1) Bu dosyayı kopyala: games/benim-oyunum.js
   2) Aşağıdaki 'sablon' kimliğini dosya adıyla aynı yap.
   3) games/registry.js listesine bir satır ekle:
        { id: 'benim-oyunum', title: 'Benim Oyunum', desc: '...',
          tags: ['Aksiyon'], players: '1P', color: '#00f0ff' },
   Not: Bu şablon registry'de olmadığı için portalda görünmez.
   ========================================================== */
(function () {
  'use strict';

  function cover(ctx, w, h, t) {
    ctx.fillStyle = '#0b0918'; ctx.fillRect(0, 0, w, h);
    RG.text(ctx, 'ŞABLON', w / 2, h / 2 + Math.sin(t * 3) * 6, { size: 28, color: '#00f0ff', glow: '#00f0ff' });
  }

  function create(host) {
    // host.W / host.H : 960 x 540 sabit çözünürlük
    // host.mode       : seçilen mod (modes tanımlıysa)
    const p = { x: 480, y: 270 };
    let score = 0;
    const best = host.load().best || 0;

    function update(dt) {               // saniyede 60 kez, dt = 1/60
      const sp = 300 * dt;
      if (host.down('ArrowLeft')) p.x -= sp;
      if (host.down('ArrowRight')) p.x += sp;
      if (host.down('ArrowUp')) p.y -= sp;
      if (host.down('ArrowDown')) p.y += sp;
      if (host.hit('Space')) { score++; host.sfx('coin'); if (score > best) host.save({ best: score }); }
    }
    function draw(ctx) {
      ctx.fillStyle = '#05030f'; ctx.fillRect(0, 0, host.W, host.H);
      ctx.fillStyle = '#ff2bd6'; ctx.fillRect(p.x - 15, p.y - 15, 30, 30);
      RG.text(ctx, 'Skor: ' + score + '   Rekor: ' + Math.max(best, score), 480, 30, { size: 18 });
    }
    function destroy() { /* zamanlayıcı vb. temizliği */ }
    return { update, draw, destroy };
  }

  Portal.register('sablon', {
    controls: [['Oklar', 'Hareket'], ['Space', 'Puan']],
    // Telefon / tablet için ekran tuşları
    touch: () => ({
      left: [[{ dpad: ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'] }]],
      right: [[{ k: 'Space', l: 'PUAN', big: true }]],
    }),
    // modes: [{ id: '1p', label: '1 Oyuncu' }, { id: '2p', label: '2 Oyuncu' }],
    stat(save) { return save.best ? 'Rekor: ' + save.best : ''; },
    cover, create,
  });
})();
