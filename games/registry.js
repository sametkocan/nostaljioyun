/* ==========================================================
   OYUN LİSTESİ (merkezi kayıt)
   ----------------------------------------------------------
   Yeni oyun eklemek için:
     1) games/<id>.js dosyasını oluştur (şablon: games/_sablon.js)
     2) Aşağıdaki listeye bir satır ekle.
   devices (cihaz etiketi): 'mobil-pc' (telefon+tablet+PC), 'tablet-pc', 'mobil', 'pc'
     Dokunmatik tuşları games/<id>.js içindeki touch(mode) tanımlar (bkz. app.js).
   Kategori etiketleri: '2 Kişilik', 'Aksiyon', 'Refleks', 'Strateji', 'Beceri', 'Spor'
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
    devices: 'tablet-pc',
    color: '#ff6a1f',
  },
  {
    id: 'labirent-tank',
    title: 'Labirent Tank Savaşı',
    desc: 'Seken mermiler, lazer, saçma ve güdümlü füzeler. Bota karşı veya aynı klavyede 2 kişi.',
    tags: ['2 Kişilik', 'Aksiyon'],
    players: '1P / 2P',
    devices: 'mobil-pc',
    color: '#39ff88',
  },
  {
    id: 'elektrik-adam',
    title: 'Elektrik Adam',
    desc: 'Neon çöp adam arena dövüşü. 7 düşman türü, boss, zincir kombolar, kontra, atılma ve zaman bükme.',
    tags: ['Aksiyon', 'Refleks'],
    players: '1P',
    devices: 'mobil-pc',
    color: '#00f0ff',
  },
  {
    id: 'yercekimi-kosucusu',
    title: 'Yerçekimi Koşucusu',
    desc: 'Tek tuşla yerçekimini çevir, dönen testerelerden kaç, bitiş çizgisine ilk sen var. Her tur farklı harita; 2 veya 4 kişi, botlu ya da botsuz.',
    tags: ['Refleks', '2 Kişilik'],
    players: '1P / 2P / 4P',
    devices: 'mobil-pc',
    color: '#ff2bd6',
  },
  {
    id: 'kafa-topu',
    title: 'Kafa Topu: Arena Futbol',
    desc: '60 saniyelik kafa futbolu. Falso, direk fiziği ve altın gol. Bota karşı veya 2 kişi.',
    tags: ['Spor', '2 Kişilik'],
    players: '1P / 2P',
    devices: 'mobil-pc',
    color: '#ffe94a',
  },
  {
    id: 'zombi-kusatmasi',
    title: 'Zombi Kuşatması',
    desc: 'Üstten görünüm hayatta kalma. Sonsuz dalga, 4 bölge, kayıt noktaları, 6 silah, varil tuzakları ve x10 kombo. Tek başına ya da aynı klavyede 2 kişi.',
    tags: ['Aksiyon', '2 Kişilik'],
    players: '1P / 2P',
    devices: 'mobil-pc',
    color: '#ff3b3b',
  },
  {
    id: 'korsan-topu',
    title: 'Korsan Topu',
    desc: 'Sıra tabanlı top atışı. Rüzgarı hesapla, ahşap ve taş kaleleri yık, korsanları suya düşür. 15 bölümlük kampanya veya 2 kişi.',
    tags: ['Strateji', '2 Kişilik'],
    players: '1P / 2P',
    devices: 'mobil-pc',
    color: '#ff8a1f',
  },
  {
    id: 'kule-savunma',
    title: 'Kule Savunma',
    desc: 'Okçu, Topçu ve Büyücü kulelerini kur, yükselt, kaleyi koru. 4 harita x 10 dalga, 7 düşman türü, meteor büyüsü ve Zor mod.',
    tags: ['Strateji'],
    players: '1P',
    devices: 'mobil-pc',
    color: '#39ff88',
  },
  {
    id: 'balon-avcisi',
    title: 'Balon Avcısı',
    desc: 'Zıplayan dev balonları zıpkınla ikiye böl, hepsini patlat. 30 bölüm, 6 dünya, kırılan platformlar ve güçlendirmeler. 1 veya 2 kişi.',
    tags: ['Refleks', '2 Kişilik'],
    players: '1P / 2P',
    devices: 'mobil-pc',
    color: '#ff5ae0',
  },
  {
    id: 'usta-parkurcu',
    title: 'Usta Parkurcu',
    desc: 'Gerçekçi direksiyon ve geri vitesle aracı sarı alana doğru yönde park et. Dar sokaklar, dubalar, paralel ve garaj park. 16 bölüm, 3 çarpma hakkı.',
    tags: ['Beceri'],
    players: '1P',
    devices: 'mobil-pc',
    color: '#00c8ff',
  },
]);
