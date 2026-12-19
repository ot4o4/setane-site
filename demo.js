// Interactive 3D phone demo faithful to the real Setane 3.8.64 Android app (SetaneHome.java).
(() => {
  const root = $('#demo'), host = $('#mainModel'), home = $('#demoHome'), theater = $('#theater');
  const phone = window.createSetanePhone(host);
  const screen = $('.stp-panel', root);

  const TABS = [
    ['une', 'Tendances'], ['sen', 'Sénégal'], ['sony', 'Sony Ciné'], ['cin', 'Films'],
    ['ser', 'Séries'], ['sport', 'Sport'], ['plus', 'TV'], ['trace', 'Trace'],
    ['div', 'Divertissement'], ['plu', 'Pluto TV'], ['afr', 'Afrique'], ['ara', 'Arabe'],
    ['fra', 'Francophonie'], ['monde', 'Monde'], ['ev', 'Événements'], ['arte', 'ARTE']
  ];

  const DECK = [
    { key: 'sen', img: 'assets/demo-app/sen.webp', art: 'SÉNÉGAL', title: 'Chaînes du Sénégal', sub: 'TFM, RTS, 2STV, Sen TV, Walf… en direct', type: 'Chaînes TV', live: true, count: '28 chaînes', icon: 'ch-tv' },
    { key: 'ser', img: 'assets/demo-app/ser.webp', art: 'SÉRIES SN', title: 'Séries sénégalaises', sub: 'Les feuilletons dont tout Dakar parle', type: 'Séries', live: false, count: '', icon: 'ch-clap' },
    { key: 'cin', img: 'assets/demo-app/cin.webp', art: 'CINÉMA', title: 'Cinéma', sub: 'Films du monde, patrimoine africain, ARTE', type: 'Films', live: false, count: '', icon: 'ch-film' },
    { key: 'sport', img: 'assets/demo-app/sport.webp', art: 'SPORT', title: 'Sport', sub: 'Football et grands matchs en direct', type: 'Sport', live: true, count: '24 chaînes', icon: 'ch-ball' },
    { key: 'sony', img: 'assets/demo-app/sony.webp', art: 'SONY CINÉ', title: 'Sony Ciné', sub: 'Action, thrillers et grands films en continu', type: 'Films', live: true, count: '24 chaînes', icon: 'ch-film' },
    { key: 'trace', img: 'assets/demo-app/trace.webp', art: 'MUSIQUE', title: 'Musique', sub: 'Trace, concerts et clips d’Afrique', type: 'Musique', live: true, count: '18 chaînes', icon: 'ch-music' },
    { key: 'plus', img: 'assets/demo-app/plus.webp', art: 'CHAÎNES', title: 'Toutes les chaînes', sub: 'Plus de 6 000 chaînes de 143 pays', type: 'Chaînes TV', live: true, count: '6 000+ chaînes', icon: 'ch-grid' }
  ];

  const CHANNELS = [
    { key: 'tfm', title: 'TFM', group: 'sn', sub: 'Sénégal', icon: 'ch-tv', sq: true },
    { key: 'rts1', title: 'RTS 1', group: 'sn', sub: 'Sénégal', icon: 'ch-tv', sq: false },
    { key: 'sentv', title: 'SEN TV', group: 'sn', sub: 'Sénégal', icon: 'ch-tv', sq: true },
    { key: 'walf', title: 'Walf TV', group: 'sn', sub: 'Sénégal', icon: 'ch-tv', sq: true },
    { key: '2stv', title: '2STV', group: 'sn', sub: 'Sénégal', icon: 'ch-tv', sq: true },
    { key: '7tv', title: '7TV', group: 'sn', sub: 'Sénégal', icon: 'ch-tv', sq: true },
    { key: 'leral', title: 'Leral TV', group: 'sn', sub: 'Sénégal', icon: 'ch-tv', sq: true },
    { key: 'rts2', title: 'RTS 2', group: 'sn', sub: 'Sénégal', icon: 'ch-tv', sq: false },
    { key: 'bein', title: 'beIN SPORTS XTRA', group: 'sport', sub: 'Sport', icon: 'ch-ball', sq: false },
    { key: 'fifa', title: 'FIFA+ French', group: 'sport', sub: 'Sport', icon: 'ch-ball', sq: false },
    { key: 'lequipe', title: 'L’Équipe', group: 'sport', sub: 'Sport', icon: 'ch-ball', sq: false },
    { key: 'france24', title: 'France 24', group: 'info', sub: 'Info', icon: 'ch-news', sq: false },
    { key: 'africa24', title: 'Africa 24', group: 'info', sub: 'Info', icon: 'ch-news', sq: false },
    { key: 'aljazeera', title: 'Al Jazeera', group: 'info', sub: 'Info', icon: 'ch-news', sq: false },
    { key: 'sony', title: 'Sony One Hits Action', group: 'culture', sub: 'Films', icon: 'ch-film', sq: false },
    { key: 'trace', title: 'Trace Urban', group: 'culture', sub: 'Musique', icon: 'ch-music', sq: false }
  ];

  const ROWS = [
    { heading: 'Le meilleur du Sénégal', withAll: true, items: CHANNELS.filter(c => c.group === 'sn') },
    { heading: 'Sport', withAll: false, items: CHANNELS.filter(c => c.group === 'sport') },
    { heading: 'Info', withAll: false, items: CHANNELS.filter(c => c.group === 'info') },
    { heading: 'Films & musique', withAll: false, items: CHANNELS.filter(c => c.group === 'culture') }
  ];

  const CATALOG_SECTIONS = [
    {
      name: 'À la une',
      items: [
        { key: 'sen', img: 'assets/demo-app/sen.webp', art: 'SÉNÉGAL', sub: 'TFM, RTS, 2STV, Sen TV, Walf…', icon: 'ch-tv' },
        { key: 'ser', img: 'assets/demo-app/ser.webp', art: 'SÉRIES SN', sub: 'Les feuilletons de Dakar', icon: 'ch-clap' },
        { key: 'cin', img: 'assets/demo-app/cin.webp', art: 'FILMS', sub: 'Cinéma du monde et d’Afrique', icon: 'ch-film' },
        { key: 'sony', img: 'assets/demo-app/sony.webp', art: 'SONY CINÉ', sub: 'Action et thrillers en continu', icon: 'ch-film' },
        { key: 'sport', img: 'assets/demo-app/sport.webp', art: 'SPORT', sub: 'Football et grands matchs', icon: 'ch-ball' },
        { key: 'trace', img: 'assets/demo-app/trace.webp', art: 'MUSIQUE', sub: 'Trace, concerts et clips', icon: 'ch-music' }
      ]
    },
    {
      name: 'Divertissement & culture',
      items: [
        { key: 'div', img: 'assets/demo-app/div.webp', art: 'DIVERTISSEMENT', sub: 'Jeux, cuisine, voyages', icon: 'ch-smile' },
        { key: 'plu', img: 'assets/demo-app/plu.webp', art: 'PLUTO TV', sub: 'Films, séries et docs gratuits', icon: 'ch-tv' },
        { key: 'arte', img: 'assets/demo-app/arte.webp', art: 'ARTE', sub: 'Cinéma, documentaires, concerts', icon: 'ch-film' },
        { key: 'ev', img: 'assets/demo-app/ev.webp', art: 'ÉVÉNEMENTS', sub: 'Festivals et grands rendez-vous', icon: 'ch-star' }
      ]
    },
    {
      name: 'Le monde',
      items: [
        { key: 'afr', img: 'assets/demo-app/afr.webp', art: 'AFRIQUE', sub: 'Les chaînes du continent', icon: 'ch-globe' },
        { key: 'ara', img: 'assets/demo-app/ara.webp', art: 'ARABE', sub: 'Info, divertissement, Coran', icon: 'ch-globe' },
        { key: 'fra', img: 'assets/demo-app/fra.webp', art: 'FRANCOPHONIE', sub: 'France, Belgique, Suisse, Canada', icon: 'ch-globe' },
        { key: 'monde', img: 'assets/demo-app/monde.webp', art: 'MONDE', sub: 'Des chaînes de 143 pays', icon: 'ch-globe' },
        { key: 'plus', img: 'assets/demo-app/plus.webp', art: 'TOUTES', sub: 'Plus de 6 000 chaînes', icon: 'ch-grid' }
      ]
    },
    {
      name: 'Pour toi',
      items: [
        { key: 'fav', img: null, art: 'MA LISTE', sub: 'Tes chaînes favorites', icon: 'heart' },
        { key: 'bib', img: null, art: 'MA BIBLIO', sub: 'Tes programmes enregistrés', icon: 'ch-star' },
        { key: 'rec', img: null, art: 'REPRENDRE', sub: 'Là où tu t’es arrêté', icon: 'ch-tv' }
      ]
    }
  ];

  const ALL_CATS = CATALOG_SECTIONS.flatMap(s => s.items);
  const favKeys = new Set(['tfm', 'rts1', 'bein', 'france24']);

  const badgeIcon = id => id === 'heart'
    ? '<svg viewBox="0 0 24 24"><use href="#heart"/></svg>'
    : '<svg viewBox="0 0 24 24"><use href="#' + id + '"/></svg>';

  function coverHTML({ img, icon: ic, logo, sq, captionTitle, captionSub, cls = '', attrs = '' }) {
    const inner = img
      ? '<img class="ac-art" src="' + img + '" alt="" draggable="false" loading="lazy">'
      : '<span class="ac-tile">' + badgeIcon(ic) + '</span>';
    const foot = logo
      ? '<span class="ac-logo"><img class="' + (sq ? 'sq' : '') + '" src="' + logo + '" alt="" draggable="false" loading="lazy"></span>'
      : captionTitle
        ? '<span class="ac-cap"><strong>' + captionTitle + '</strong><em>' + (captionSub || '') + '</em></span>'
        : '';
    return '<button type="button" class="ac-card ' + cls + '" ' + attrs + '>'
      + '<span class="ac-panel">' + inner + foot + '</span>'
      + '<svg viewBox="0 0 200 291.0345" class="ac-outline" preserveAspectRatio="none"><use href="#ch-shape"/></svg>'
      + '<span class="ac-badge" aria-hidden="true">' + badgeIcon(ic) + '</span>'
      + '</button>';
  }

  function channelCardHTML(ch, extraCls = '') {
    return coverHTML({
      img: 'assets/chaines/ch-' + ch.key + '.webp',
      icon: ch.icon,
      logo: 'assets/chaines/lg-' + ch.key + '.webp',
      sq: ch.sq,
      cls: 'ac-ch ' + extraCls,
      attrs: 'data-play-ch="' + ch.key + '" aria-label="Regarder ' + ch.title + '"'
    });
  }

  const dockButtons = [
    ['home', 'house', 'Accueil'],
    ['search', 'search', 'Rechercher'],
    ['fav', 'heart', 'Ma liste'],
    ['cats', 'grid', 'Catégories'],
    ['settings', 'gear', 'Paramètres']
  ];

  screen.insertAdjacentHTML('afterbegin',
    '<div class="showcase">'
    + '<div class="app-amb" aria-hidden="true"><span class="amb-layer a is-on"></span><span class="amb-layer b"></span></div>'
    + '<div class="app-topshade" aria-hidden="true"></div>'
    + '<div class="mobile-tabs" role="tablist" aria-label="Rubriques Setane">'
    + TABS.map(([id, label], i) => '<button type="button" role="tab" data-tab="' + id + '" class="' + (i === 0 ? 'on' : '') + '" aria-selected="' + (i === 0) + '">' + label + '</button>').join('')
    + '</div>'
    + '<div class="mobile-home">'
    + '<div class="app-scroll">'
    + '<div class="fan" role="group" aria-label="Carrousel des rubriques Setane">'
    + DECK.map((c, i) => coverHTML({
      img: c.img,
      icon: c.icon,
      cls: 'ac-deck',
      attrs: 'data-card="' + i + '" aria-label="' + c.title + ', ouvrir la rubrique"'
    })).join('')
    + '</div>'
    + '<div class="mobile-meta"></div>'
    + '<div class="mdots" aria-hidden="true"></div>'
    + '<div class="app-rows">'
    + ROWS.map(row => '<section class="app-row"><header class="app-row-head"><b>' + row.heading + '</b>'
      + (row.withAll ? '<button type="button" class="app-pill-btn" data-panel="all">Tout voir</button>' : '')
      + '</header><div class="app-strip">' + row.items.map(ch => channelCardHTML(ch)).join('') + '</div></section>'
    ).join('')
    + '</div></div></div>'
    + '<div class="app-tabview" inert></div>'
    + '<div class="mini-dock" role="navigation" aria-label="Navigation Setane">'
    + '<span class="dock-lens" aria-hidden="true"></span>'
    + dockButtons.map(([id, ic, label], i) => '<button type="button" data-dock="' + id + '" class="' + (i === 0 ? 'on' : '') + '" aria-label="' + label + '">' + icon(ic) + '</button>').join('')
    + '</div>'
    + '<div class="app-panel" inert></div>'
    + '<div class="film" inert>'
    + '<video src="assets/setane.mp4" poster="assets/setane-mobile.webp" preload="metadata" muted playsinline aria-label="Lecteur vidéo Setane"></video>'
    + '<div class="film-top"><span class="film-live"><i></i>EN DIRECT</span><b class="film-title">Setane</b></div>'
    + '<div class="film-bar"><button type="button" class="video-toggle" aria-label="Pause">' + icon('pause') + '</button><input type="range" min="0" max="1000" step="1" value="0" aria-label="Position dans la vidéo"><span>0:00</span><button type="button" class="exit-film" aria-label="Fermer la vidéo">' + icon('close') + '</button></div>'
    + '</div>'
    + '</div>'
  );

  const ui = $('.showcase', root);
  const ambLayers = $$('.amb-layer', ui);
  const tabBar = $('.mobile-tabs', ui);
  const homeView = $('.mobile-home', ui);
  const homeScroll = $('.app-scroll', ui);
  const tabView = $('.app-tabview', ui);
  const panelEl = $('.app-panel', ui);
  const dockEl = $('.mini-dock', ui);
  const dockLens = $('.dock-lens', ui);
  const film = $('.film', ui);
  const filmTitle = $('.film-title', film);
  const video = $('video', film);
  const range = $('input', film);
  const fan = $('.fan', ui);
  const pause = $('.demo-pause', root);
  const fullscreen = $('.demo-size', root);
  const slides = $$('[data-card]', ui);
  const titles = $('.mobile-meta', ui);
  const dots = $('.mdots', ui);

  let index = 0;
  let activeTab = 'une';
  let mode = 'home'; // 'home' | 'tab' | 'panel' | 'video'
  let auto = false;
  let scene = 0;
  let timeout = 0;
  let fromTour = false;
  let ambActive = 0;

  const visible = () => !document.hidden && !modal.open && theater.open;

  function setAmbience(src) {
    if (!src) return;
    const next = 1 - ambActive;
    ambLayers[next].style.backgroundImage = 'url("' + src + '")';
    ambLayers[next].classList.add('is-on');
    ambLayers[ambActive].classList.remove('is-on');
    ambActive = next;
  }

  function lightDock(idx) {
    const btns = $$('[data-dock]', dockEl);
    btns.forEach((b, i) => b.classList.toggle('on', i === idx));
    if (idx < 0) {
      dockLens.style.opacity = '0';
    } else {
      dockLens.style.opacity = '1';
      dockLens.style.transform = 'translateX(' + (idx * 100) + '%)';
    }
  }

  function sync() {
    const isPlaying = mode === 'video' ? !video.paused : auto;
    const name = isPlaying ? 'pause' : 'play';
    const label = isPlaying ? 'Mettre en pause' : 'Lancer la démo';
    for (const btn of [pause, $('.video-toggle', film)]) {
      btn.innerHTML = icon(name);
      btn.setAttribute('aria-label', label);
      btn.title = label;
    }
  }

  function move(k) {
    index = (k + DECK.length) % DECK.length;
    const c = DECK[index];
    slides.forEach((node, i) => {
      let pos = (i - index + DECK.length) % DECK.length;
      if (pos > 3) pos -= DECK.length;
      node.dataset.pos = pos;
      node.classList.toggle('off', Math.abs(pos) > 2);
      node.tabIndex = pos === 0 ? 0 : -1;
      node.setAttribute('aria-hidden', pos !== 0);
    });
    const chips = [
      '<span>' + c.type + '</span>',
      '<span class="' + (c.live ? 'is-live' : '') + '">' + (c.live ? '● En direct' : 'À la demande') + '</span>',
      c.count ? '<span>' + c.count + '</span>' : ''
    ].join('');
    titles.innerHTML = '<b>' + c.title + '</b><small>' + c.sub + '</small><div class="mtags">' + chips + '</div>';
    dots.innerHTML = DECK.map((_, i) => '<i class="' + (i === index ? 'on' : '') + '"></i>').join('');
    setAmbience(c.img);
  }

  function setMode(next) {
    mode = next;
    root.classList.toggle('wide', next === 'video');
    root.classList.toggle('details', next !== 'home');
    ui.classList.toggle('has-panel', next === 'panel');
    ui.classList.toggle('in-tab', next === 'tab');
    homeView.inert = next !== 'home';
    tabView.inert = next !== 'tab';
    panelEl.inert = next !== 'panel';
    film.inert = next !== 'video';
    if (next !== 'video') video.pause();
    sync();
  }

  function selectTab(id) {
    activeTab = id;
    const btns = $$('[data-tab]', tabBar);
    let targetBtn = null;
    btns.forEach(b => {
      const on = b.dataset.tab === id;
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', String(on));
      if (on) targetBtn = b;
    });
    if (targetBtn) {
      const left = targetBtn.offsetLeft - (tabBar.clientWidth - targetBtn.offsetWidth) / 2;
      tabBar.scrollTo({ left: Math.max(0, left), behavior: reduced.matches ? 'instant' : 'smooth' });
    }
    if (id === 'une') {
      lightDock(0);
      setMode('home');
      setAmbience(DECK[index].img);
      return;
    }
    lightDock(id === 'fav' ? 2 : -1);
    const cat = DECK.find(d => d.key === id) || ALL_CATS.find(c => c.key === id) || DECK[0];
    const match = id === 'sen' ? CHANNELS.filter(c => c.group === 'sn')
      : id === 'sport' ? CHANNELS.filter(c => c.group === 'sport')
      : id === 'sony' || id === 'cin' || id === 'arte' ? CHANNELS.filter(c => c.key === 'sony' || c.group === 'culture')
      : id === 'trace' ? CHANNELS.filter(c => c.key === 'trace' || c.group === 'sn').slice(0, 4)
      : id === 'afr' || id === 'ara' || id === 'fra' || id === 'monde' ? CHANNELS.filter(c => c.group === 'info' || c.group === 'sn').slice(0, 6)
      : CHANNELS.slice(0, 8);
    if (cat.img) setAmbience(cat.img);
    const label = (TABS.find(t => t[0] === id) || [id, cat.title || cat.art])[1];
    tabView.innerHTML = '<div class="app-scroll">'
      + '<div class="tab-hero">'
      + '<span class="ac-badge tab-badge">' + badgeIcon(cat.icon || 'ch-tv') + '</span>'
      + '<h3>' + (cat.title || label) + '</h3>'
      + '<p>' + (cat.sub || 'Chaînes et programmes en direct sur Setane') + '</p>'
      + '<button type="button" class="tab-play" data-play-title="' + (cat.title || label) + '">' + icon('play') + ' Regarder en direct</button>'
      + '</div>'
      + '<div class="tab-grid-label">Chaînes disponibles</div>'
      + '<div class="app-grid-2">' + match.map(ch => channelCardHTML(ch)).join('') + '</div>'
      + '</div>';
    setMode('tab');
  }

  function openPanel(heading, bodyHTML) {
    panelEl.innerHTML = '<div class="panel-head"><h3>' + heading + '</h3><button type="button" class="panel-close" data-close-panel>Fermer</button></div>'
      + '<div class="panel-body">' + bodyHTML + '</div>';
    setMode('panel');
  }

  function closePanel() {
    if (mode !== 'panel') return;
    if (activeTab === 'une') { lightDock(0); setMode('home'); }
    else { lightDock(-1); setMode('tab'); }
  }

  function showCategoriesPanel() {
    const html = CATALOG_SECTIONS.map(sec =>
      '<div class="panel-sec">' + sec.name + '</div>'
      + '<div class="app-grid-2 app-grid-cat">'
      + sec.items.map(c => coverHTML({
        img: c.img,
        icon: c.icon,
        captionTitle: c.art,
        captionSub: c.sub,
        cls: 'ac-cat',
        attrs: 'data-open-cat="' + c.key + '" aria-label="' + c.art + '"'
      })).join('')
      + '</div>'
    ).join('');
    openPanel('Catégories', html);
  }

  function showAllPanel() {
    const html = '<div class="panel-sec">Rubriques</div>'
      + '<div class="app-grid-2">'
      + DECK.map(c => coverHTML({
        img: c.img,
        icon: c.icon,
        captionTitle: c.art,
        captionSub: c.sub,
        cls: 'ac-cat',
        attrs: 'data-open-cat="' + c.key + '" aria-label="' + c.title + '"'
      })).join('')
      + '</div>'
      + '<div class="panel-sec">Meilleures chaînes</div>'
      + '<div class="app-grid-2">' + CHANNELS.map(ch => channelCardHTML(ch)).join('') + '</div>';
    openPanel('Toutes les rubriques', html);
  }

  function showSettingsPanel() {
    const rows = [
      ['ch-star', 'Mises à jour', 'Version 3.8.64 · à jour', ''],
      ['search', 'Assistant SETANE', 'Demande une chaîne ou un programme', 'data-panel="search"'],
      ['ch-film', 'Présentation de Setane', 'La vidéo de l’application', 'data-play-title="Présentation de Setane"'],
      ['heart', 'Ma biblio', 'Tes chaînes et programmes enregistrés', 'data-panel="fav"']
    ];
    const html = '<div class="set-list">'
      + rows.map(([ic, name, detail, attr]) =>
        '<button type="button" class="set-item" ' + attr + '>'
        + '<span class="set-badge">' + (ic === 'search' ? icon('search') : badgeIcon(ic)) + '</span>'
        + '<span class="set-copy"><b>' + name + '</b><small>' + detail + '</small></span>'
        + '</button>'
      ).join('')
      + '<p class="set-about">SETANE 3.8.64 · Android 7.0+ · 11,61 Mo</p>'
      + '</div>';
    openPanel('Paramètres', html);
  }

  function showFavPanel() {
    const items = CHANNELS.filter(c => favKeys.has(c.key));
    const html = '<div class="panel-sec">Tes chaînes favorites</div>'
      + '<div class="app-grid-2">' + items.map(ch => channelCardHTML(ch)).join('') + '</div>';
    openPanel('Ma liste', html);
  }

  function showSearchPanel() {
    const renderList = q => {
      const term = (q || '').trim().toLowerCase();
      const found = term
        ? CHANNELS.filter(c => (c.title + ' ' + c.sub).toLowerCase().includes(term))
        : CHANNELS;
      return found.length
        ? '<div class="app-grid-2">' + found.map(ch => channelCardHTML(ch)).join('') + '</div>'
        : '<p class="set-about">Aucune chaîne trouvée pour « ' + term + ' ».</p>';
    };
    openPanel('Rechercher',
      '<div class="app-search"><input type="search" id="appSearchInput" placeholder="TFM, RTS 1, Sport, Trace…" autocomplete="off"></div>'
      + '<div id="appSearchRes">' + renderList('') + '</div>'
    );
    const inp = $('#appSearchInput', panelEl);
    const res = $('#appSearchRes', panelEl);
    if (inp) {
      inp.oninput = () => { res.innerHTML = renderList(inp.value); };
      setTimeout(() => inp.focus({ preventScroll: true }), 120);
    }
  }

  function stop() {
    clearTimeout(timeout);
    auto = false;
    fromTour = false;
    if (mode === 'video') video.pause();
    sync();
  }

  function videoPlay() {
    video.muted = true;
    video.play().catch(() => { if (mode === 'video') stop(); });
  }

  function play(wasAuto, titleText = 'Setane') {
    clearTimeout(timeout);
    fromTour = wasAuto;
    auto = wasAuto;
    filmTitle.textContent = titleText;
    phone.reset();
    setMode('video');
    video.currentTime = 0;
    videoPlay();
  }

  function schedule(ms) {
    clearTimeout(timeout);
    if (!visible() || !auto || mode === 'video') return;
    timeout = setTimeout(() => {
      if (!visible() || !auto) return;
      scene++;
      if (scene === 1) { move(1); schedule(2500); }
      else if (scene === 2) { move(3); schedule(2500); }
      else if (scene === 3) { showCategoriesPanel(); schedule(2800); }
      else { closePanel(); move(0); play(true, 'Chaînes du Sénégal'); }
    }, ms);
  }

  function begin() {
    clearTimeout(timeout);
    auto = true;
    scene = 0;
    phone.reset();
    activeTab = 'une';
    selectTab('une');
    homeScroll.scrollTop = 0;
    move(0);
    schedule(3200);
  }

  function manualMove(d) {
    stop();
    phone.reset();
    if (mode !== 'home') selectTab('une');
    move(index + d);
  }

  function toggle() {
    if (mode === 'video') {
      if (video.paused) { if (video.ended) video.currentTime = 0; videoPlay(); }
      else video.pause();
    } else if (auto) stop();
    else begin();
  }

  function toggleTheater() {
    if (theater.open) { theater.close(); return; }
    theater.append(root);
    theater.showModal();
    fullscreen.innerHTML = icon('close');
    fullscreen.setAttribute('aria-label', 'Fermer la démo');
    fullscreen.focus({ preventScroll: true });
    if (auto) schedule(2800);
  }

  theater.addEventListener('close', () => {
    stop();
    home.append(root);
    fullscreen.innerHTML = icon('expand');
    fullscreen.setAttribute('aria-label', 'Agrandir la démo');
    if (mode !== 'home') selectTab('une');
  });

  $('#playDemo').onclick = () => { toggleTheater(); begin(); };
  fullscreen.onclick = toggleTheater;
  $('.demo-prev', root).onclick = () => manualMove(-1);
  $('.demo-next', root).onclick = () => manualMove(1);
  pause.onclick = toggle;
  $('.video-toggle', film).onclick = toggle;
  video.onclick = toggle;
  $('.exit-film', film).onclick = () => {
    stop();
    if (activeTab === 'une') { lightDock(0); setMode('home'); }
    else { lightDock(-1); setMode('tab'); }
  };
  video.onplay = video.onpause = sync;
  video.ontimeupdate = () => {
    range.value = 1000 * video.currentTime / (video.duration || 9);
    $('span', film.querySelector('.film-bar')).textContent = '0:' + String(Math.floor(video.currentTime)).padStart(2, '0');
  };
  range.oninput = () => { if (video.duration) video.currentTime = video.duration * (range.value / 1000); };
  video.onended = () => {
    if (fromTour) begin();
    else { stop(); selectTab('une'); }
  };

  let gesture = null, ignoreUntil = 0;
  fan.onpointerdown = e => { gesture = [e.clientX, e.clientY]; fan.setPointerCapture(e.pointerId); stop(); };
  fan.onpointerup = e => {
    if (!gesture) return;
    const dx = e.clientX - gesture[0], dy = e.clientY - gesture[1];
    gesture = null; ignoreUntil = performance.now() + 280;
    if (Math.abs(dx) > 16 && Math.abs(dx) > Math.abs(dy)) { manualMove(dx < 0 ? 1 : -1); return; }
    if (Math.abs(dy) > 16) return;
    const r = fan.getBoundingClientRect(), x = (e.clientX - r.left) / r.width;
    if (x < .2 || x > .8) manualMove(x < .2 ? -1 : 1);
    else selectTab(DECK[index].key);
  };
  fan.onpointercancel = () => { gesture = null; };

  ui.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || b.closest('.film')) return;
    if (b.closest('.fan') && performance.now() < ignoreUntil) return;
    stop();

    if (b.hasAttribute('data-close-panel')) { closePanel(); return; }
    if (b.hasAttribute('data-play-ch')) {
      const ch = CHANNELS.find(c => c.key === b.dataset.playCh);
      play(false, ch ? ch.title : 'Setane');
      return;
    }
    if (b.hasAttribute('data-play-title')) {
      play(false, b.dataset.playTitle || 'Setane');
      return;
    }
    if (b.hasAttribute('data-card')) {
      selectTab(DECK[index].key);
      return;
    }
    if (b.hasAttribute('data-tab')) {
      selectTab(b.dataset.tab);
      return;
    }
    if (b.hasAttribute('data-open-cat')) {
      const k = b.dataset.openCat;
      if (k === 'fav' || k === 'bib' || k === 'rec') showFavPanel();
      else selectTab(k);
      return;
    }
    if (b.hasAttribute('data-panel')) {
      const p = b.dataset.panel;
      if (p === 'all') showAllPanel();
      else if (p === 'search') showSearchPanel();
      else if (p === 'fav') showFavPanel();
      return;
    }
    if (b.hasAttribute('data-dock')) {
      const d = b.dataset.dock;
      if (d === 'home') {
        selectTab('une');
        homeScroll.scrollTo({ top: 0, behavior: reduced.matches ? 'instant' : 'smooth' });
        move(0);
      } else if (d === 'search') { lightDock(1); showSearchPanel(); }
      else if (d === 'fav') { lightDock(2); showFavPanel(); }
      else if (d === 'cats') { lightDock(3); showCategoriesPanel(); }
      else if (d === 'settings') { lightDock(4); showSettingsPanel(); }
    }
  });

  root.addEventListener('keydown', e => {
    if (e.target.matches('input') || mode === 'video') return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      if (mode === 'home') {
        e.preventDefault(); e.stopPropagation();
        manualMove(e.key === 'ArrowLeft' ? -1 : 1);
      }
    }
  }, true);

  function visibility() {
    if (!visible()) {
      clearTimeout(timeout);
      if (!video.paused) { video.dataset.resume = 'yes'; video.pause(); }
    } else if (mode === 'video' && video.dataset.resume === 'yes') {
      delete video.dataset.resume; videoPlay();
    } else if (auto) schedule(3000);
  }
  new MutationObserver(visibility).observe(modal, { attributes: true, attributeFilter: ['open'] });
  document.addEventListener('visibilitychange', visibility);
  reduced.addEventListener('change', () => { if (reduced.matches) stop(); });

  // Preload the 7 real deck covers smoothly.
  DECK.forEach(c => { const im = new Image(); im.src = c.img; });
  move(0);
  lightDock(0);
  sync();
})();
