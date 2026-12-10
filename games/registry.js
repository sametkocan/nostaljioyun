/* ==========================================================
   OYUN LİSTESİ (merkezi kayıt)
   ----------------------------------------------------------
   Yeni oyun eklemek için:
     1) games/<id>.js dosyasını oluştur (şablon: games/_sablon.js)
     2) Aşağıdaki listeye bir satır ekle.
   Kategori etiketleri: '2 Kişilik', 'Aksiyon', 'Refleks', 'Spor'
   (Yeni kategori gerekirse app.js -> CATEGORIES dizisine ekle.)
   Portal 20 oyuna kadar büyüyecek şekilde tasarlandı.
   ========================================================== */
Portal.list([
  {
    id: 'ates-ve-su',
    title: 'Ateş ve Su: Element Tapınağı',
    desc: 'İki kişilik co-op bulmaca platform, 10 bölüm. Ateş lavdan, Su sudan geçer; yeşil zehirden ikisi de kaçar.',
    tags: ['2 Kişilik', 'Aksiyon'],
    players: '2P',
    color: '#ff6a1f',
  },
  {
    id: 'labirent-tank',
    title: 'Labirent Tank Savaşı',
    desc: 'Seken mermiler, lazer, saçma ve güdümlü füzeler. Bota karşı veya aynı klavyede 2 kişi.',
    tags: ['2 Kişilik', 'Aksiyon'],
    players: '1P / 2P',
    color: '#39ff88',
  },
  {
    id: 'elektrik-adam',
    title: 'Elektrik Adam',
    desc: 'Neon çöp adam arena dövüşü. 7 düşman türü, boss, zincir kombolar, kontra, atılma ve zaman bükme.',
    tags: ['Aksiyon', 'Refleks'],
    players: '1P',
    color: '#00f0ff',
  },
  {
    id: 'yercekimi-kosucusu',
    title: 'Yerçekimi Koşucusu',
    desc: 'Tek tuşla yerçekimini çevir, dönen testerelerden kaç, bitiş çizgisine ilk sen var. Her tur farklı harita; 2 veya 4 kişi, botlu ya da botsuz.',
    tags: ['Refleks', '2 Kişilik'],
    players: '1P / 2P / 4P',
    color: '#ff2bd6',
  },
  {
    id: 'kafa-topu',
    title: 'Kafa Topu: Arena Futbol',
    desc: '60 saniyelik kafa futbolu. Falso, direk fiziği ve altın gol. Bota karşı veya 2 kişi.',
    tags: ['Spor', '2 Kişilik'],
    players: '1P / 2P',
    color: '#ffe94a',
  },
]);
