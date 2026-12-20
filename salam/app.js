/* SETANE 3.8.66 — version web (iPhone / iPad / ordinateur / TV), alignée sur l'app Android :
 * fond sombre flouté au motif africain cinéma, carrousel Tendances à cartes découpées,
 * rangées de chaînes aux affiches thématiques, dock sans contour aux icônes jaunes
 * (en bas sur mobile, à gauche façon Stremio sur grand écran). */
'use strict';

const API = location.hostname === 'setane.ot404.com'
  ? 'https://hermes11.vps.webdock.cloud/setane'
  : '/setane';
const $ = (s) => document.querySelector(s);
const KEY_TOK = 'setane_tok', KEY_DEV = 'setane_dev', KEY_FAV = 'setane_fav', KEY_REC = 'setane_rec', KEY_TAB = 'setane_tab',
      KEY_WKEY = 'setane_wkey';

let CH = [];
let LIST = [];
let PLAY_LIST = [];
let PLAY_IDX = 0;
let tab = localStorage.getItem(KEY_TAB) || 'une';
let hls = null;
let deckPos = 0;
let deckIdx = 0;
let tabShown = 0;
let dockActive = 0;
const TAB_BATCH = 48;

const favs = new Set(JSON.parse(localStorage.getItem(KEY_FAV) || '[]'));
let recent = JSON.parse(localStorage.getItem(KEY_REC) || '[]');
const saveFavs = () => localStorage.setItem(KEY_FAV, JSON.stringify([...favs]));

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const lc = (s) => String(s || '').toLowerCase();
const hasAny = (s, words) => words.some((w) => s.includes(w));

function toast(t) {
  const el = $('#toast'); el.textContent = t; el.classList.add('on');
  clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 1800);
}
function deviceId() {
  let d = localStorage.getItem(KEY_DEV);
  if (!d) { d = 'web-' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36); localStorage.setItem(KEY_DEV, d); }
  return d;
}
const token = () => localStorage.getItem(KEY_TOK) || '';

/* ------------------------------------------------------------------ session & auth */
let renewing = null;
function renew() {
  if (renewing) return renewing;
  const key = localStorage.getItem(KEY_WKEY) || '';
  if (!key) return Promise.resolve(false);
  renewing = fetch(API + '/v1/session', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ deviceId: deviceId(), key }),
  }).then((r) => r.json()).then((j) => {
    if (!j || !j.ok || !j.token) return false;
    localStorage.setItem(KEY_TOK, j.token);
    return true;
  }).catch(() => false).finally(() => { renewing = null; });
  return renewing;
}

let keying = null;
function ensureKey() {
  if (localStorage.getItem(KEY_WKEY) || !token() || keying) return Promise.resolve(!!localStorage.getItem(KEY_WKEY));
  keying = fetch(API + '/v1/key', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ token: token() }),
  }).then((r) => r.json()).then((j) => {
    if (!j || !j.ok || !j.key) return false;
    localStorage.setItem(KEY_WKEY, j.key);
    if (j.token) localStorage.setItem(KEY_TOK, j.token);
    return true;
  }).catch(() => false).finally(() => { keying = null; });
  return keying;
}

function syncOtpSlots() {
  const inp = $('#code');
  if (!inp) return;
  const digits = (inp.value || '').replace(/\D/g, '').slice(0, 6);
  if (inp.value !== digits) inp.value = digits;
  const focused = document.activeElement === inp;
  const slots = document.querySelectorAll('#otpWrap .otp-d');
  slots.forEach((slot, i) => {
    const ch = digits[i] || '';
    slot.textContent = ch;
    slot.classList.toggle('filled', !!ch);
    slot.classList.toggle('on', focused && i === Math.min(digits.length, 5));
  });
}

function showBlocked(on, msg) {
  const el = $('#blocked');
  el.classList.toggle('on', on);
  const wrap = $('#otpWrap');
  const card = $('#agCard');
  if (msg !== undefined) {
    $('#codeErr').textContent = msg || '';
    if (wrap) wrap.classList.toggle('err', !!msg);
    if (msg && card) {
      card.classList.remove('shake');
      void card.offsetWidth;
      card.classList.add('shake');
    }
  }
  syncOtpSlots();
  if (on) setTimeout(() => { $('#code').focus(); syncOtpSlots(); }, 220);
}
async function submitCode() {
  const code = ($('#code').value || '').replace(/\D/g, '');
  if (code.length !== 6) return showBlocked(true, 'Entrez les 6 chiffres de votre code.');
  const btn = $('#btnCode');
  btn.disabled = true;
  btn.innerHTML = '<i class="sp" aria-hidden="true"></i><span>Vérification…</span>';
  try {
    const r = await fetch(API + '/v1/webcode', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ code, deviceId: deviceId() }),
    });
    const j = await r.json();
    if (!j.ok) return showBlocked(true, j.error || 'Code refusé. Vérifiez les 6 chiffres.');
    localStorage.setItem(KEY_TOK, j.token);
    if (j.key) localStorage.setItem(KEY_WKEY, j.key);
    if (j.number) toast('Appareil ' + j.number + ' activé');
    showBlocked(false, '');
    loadCatalog();
  } catch (e) {
    showBlocked(true, 'Connexion impossible. Réessayez.');
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<span>Ouvrir SETANE</span>';
  }
}

/* ------------------------------------------------------------------ onglets & catalogue */
const FRANCO = ['France & généralistes', 'Belgique, Suisse, Canada', 'Antilles, Haïti & Outre-mer', 'Info',
  'Découverte & art de vivre', 'Jeunesse'];
const DIV_CATS = ['Divertissement', 'Humour', 'Cuisine', 'Voyage', 'Auto', 'Art de vivre', 'Famille', 'Détente', 'Culture'];
const KIDS_CATS = ['Jeunesse', 'Animation'];
const DOC_CATS = ['Documentaires', 'Nature', 'Éducation'];
const FIRST_FR = ['SN', 'FR', 'BE', 'CH', 'CA', 'CI', 'CM', 'MA', 'TN', 'DZ', 'ML', 'GN', 'BF', 'BJ', 'TG', 'NE', 'CD', 'CG', 'GA', 'MG', 'HT', 'LU', 'MC'];
const frRank = (c) => { const i = FIRST_FR.indexOf(String(c.country || '').toUpperCase()); return i < 0 ? 99 : i; };
const isSen = (c) => lc(c.group).startsWith('sénégal');
const hasLogo = (c) => ((c && c.logo) || '').startsWith('https:') ? 0 : 1;

const TABS = [
  ['une', 'Tendances', () => []],
  ['sen', 'Sénégal', () => CH.filter(isSen)],
  ['sport', 'Sport', () => {
    const l = CH.filter((c) => c.cat === 'Sport' || /sport/i.test(c.group || ''));
    const tete = (c) => {
      const n = lc(c.name).replace('\u2019', "'");
      if (n.startsWith('bein sports xtra')) return n.includes('espa') ? 1 : 0;
      if (n.startsWith('fifa+')) return 2;
      if (n.startsWith("l'equipe")) return 3;
      if (n.startsWith('real madrid')) return 4;
      if (n.startsWith('red bull')) return 5;
      if (n.startsWith('trace sport')) return 6;
      return 9;
    };
    return l.sort((a, b) => tete(a) - tete(b) || frRank(a) - frRank(b) || hasLogo(a) - hasLogo(b));
  }],
  ['cin', 'Cinéma', () => CH.filter((c) => c.group === 'Sony Ciné' || c.group === 'Films & séries' || c.cat === 'Films' || c.cat === 'Séries')
    .sort((a, b) => ((a.group === 'Sony Ciné' ? 0 : 1) - (b.group === 'Sony Ciné' ? 0 : 1))
      || ((a.group === 'Films & séries' ? 0 : 1) - (b.group === 'Films & séries' ? 0 : 1))
      || frRank(a) - frRank(b) || hasLogo(a) - hasLogo(b))],
  ['info', 'Info', () => {
    const l = CH.filter((c) => c.group === 'Info' || c.group === 'Arabe · Info' || c.cat === 'Info');
    const tete = (c) => {
      const n = lc(c.name);
      if (n === 'france 24') return 0;
      if (n === 'africa 24') return 1;
      if (n === 'al jazeera') return 2;
      if (n.startsWith('africanews')) return 3;
      if (n === 'bfm tv') return 4;
      if (n === 'franceinfo') return 5;
      if (n.startsWith('euronews')) return 6;
      if (c.group === 'Info') return 7;
      return 12;
    };
    return l.sort((a, b) => tete(a) - tete(b) || frRank(a) - frRank(b) || hasLogo(a) - hasLogo(b));
  }],
  ['trace', 'Musique', () => CH.filter((c) => lc(c.name).startsWith('trace') || c.group === 'Musique' || c.group === 'Arabe · Musique'
      || /musi|classica|jazz|concert|stingray|mtv|vevo/i.test((c.name || '') + ' ' + (c.cat || '')))
    .sort((a, b) => {
      const r = (c) => {
        const n = lc(c.name);
        if (n === 'trace urban') return 0;
        if (n.startsWith('trace')) return 1;
        if (n.includes('a2i music')) return 2;
        if (n.includes('qello') || n.includes('iconcerts')) return 3;
        if (n.includes('stingray')) return 4;
        return 8;
      };
      return r(a) - r(b) || frRank(a) - frRank(b) || hasLogo(a) - hasLogo(b);
    })],
  ['div', 'Divertissement', () => CH.filter((c) => lc(c.name).includes('red bull') || c.group === 'Jeunesse'
      || c.group === 'Découverte & art de vivre' || DIV_CATS.includes(c.cat) || KIDS_CATS.includes(c.cat) || DOC_CATS.includes(c.cat))
    .sort((a, b) => ((a.group === 'Jeunesse' || a.group === 'Découverte & art de vivre') ? 0 : 1)
      - ((b.group === 'Jeunesse' || b.group === 'Découverte & art de vivre') ? 0 : 1)
      || frRank(a) - frRank(b) || hasLogo(a) - hasLogo(b))],
  ['afr', 'Afrique', () => CH.filter((c) => c.group === 'Afrique' || c.group === 'monde:Afrique' || lc(c.group).startsWith('arabe') || c.group === 'Maghreb')
    .sort((a, b) => ((a.group === 'Afrique' ? 0 : a.group === 'monde:Afrique' ? 1 : 2) - (b.group === 'Afrique' ? 0 : b.group === 'monde:Afrique' ? 1 : 2))
      || hasLogo(a) - hasLogo(b))],
  ['monde', 'Monde', () => CH.filter((c) => FRANCO.includes(c.group) || lc(c.group).startsWith('monde:'))
    .sort((a, b) => (FRANCO.includes(a.group) ? 0 : 1) - (FRANCO.includes(b.group) ? 0 : 1) || frRank(a) - frRank(b) || hasLogo(a) - hasLogo(b))],
  ['sony', 'Sony Ciné', () => CH.filter((c) => c.group === 'Sony Ciné')],
  ['kids', 'Jeunesse & mangas', () => CH.filter((c) => c.group === 'Jeunesse' || KIDS_CATS.includes(c.cat))
    .sort((a, b) => ((a.group === 'Jeunesse' ? 0 : 1) - (b.group === 'Jeunesse' ? 0 : 1)) || frRank(a) - frRank(b) || hasLogo(a) - hasLogo(b))],
  ['doc', 'Découverte & docs', () => CH.filter((c) => c.group === 'Découverte & art de vivre' || DOC_CATS.includes(c.cat) || /rmc (decouverte|story)/i.test(c.name || ''))
    .sort((a, b) => ((a.group === 'Découverte & art de vivre' ? 0 : 1) - (b.group === 'Découverte & art de vivre' ? 0 : 1)) || frRank(a) - frRank(b) || hasLogo(a) - hasLogo(b))],
  ['ara', 'Monde arabe', () => CH.filter((c) => lc(c.group).startsWith('arabe') || c.group === 'Maghreb')],
  ['fra', 'Francophonie', () => CH.filter((c) => FRANCO.includes(c.group))],
  ['pay', 'Payants', () => []],
  ['plus', 'Toutes', () => CH.slice()],
  ['fav', 'Ma liste', () => CH.filter((c) => favs.has(c.n))],
  ['rec', 'Reprendre', () => recent.map((n) => CH.find((c) => c.n === n)).filter(Boolean)],
];

// Barre d'onglets du haut minimaliste et équilibrée (9 grands domaines ; les sous-catalogues restent dans Catégories)
const TOP_TABS = ['une', 'sen', 'sport', 'cin', 'info', 'trace', 'div', 'afr', 'monde'];

const DECK = [
  { key: 'sen', img: 'sen', title: 'Chaînes du Sénégal', sub: 'TFM, RTS, 2STV, Sen TV, Walf… en direct', type: 'Chaînes TV', live: true, icon: 'i-tv' },
  { key: 'sport', img: 'sport', title: 'Sport', sub: 'Football, MMA, tennis et grands matchs en direct', type: 'Sport', live: true, icon: 'i-ball' },
  { key: 'cin', img: 'cin', title: 'Cinéma & séries', sub: 'Sony Ciné, Pluto Ciné, films et séries 24/7', type: 'Films', live: true, icon: 'i-film' },
  { key: 'info', img: 'th-info', title: 'Info en direct', sub: 'France 24, Africa 24, Al Jazeera, BFM TV…', type: 'Info', live: true, icon: 'i-news' },
  { key: 'trace', img: 'trace', title: 'Musique', sub: 'Trace Urban, concerts Stingray, jazz et classique', type: 'Musique', live: true, icon: 'i-note' },
  { key: 'div', img: 'div', title: 'Divertissement', sub: 'Jeunesse, mangas, découverte, cuisine et voyages', type: 'Culture', live: true, icon: 'i-smile' },
  { key: 'monde', img: 'monde', title: 'Monde & Afrique', sub: 'Des milliers de chaînes de 143 pays en direct', type: 'Chaînes TV', live: true, icon: 'i-globe' },
];

const PICKS = [
  { name: 'TFM', row: 'Sénégal', img: 'ch-tfm', lg: 'lg-tfm', icon: 'i-tv' },
  { name: 'RTS 1', row: 'Sénégal', img: 'ch-rts1', lg: 'lg-rts1', icon: 'i-tv' },
  { name: 'SEN TV', row: 'Sénégal', img: 'ch-sentv', lg: 'lg-sentv', icon: 'i-tv' },
  { name: 'Walf TV', row: 'Sénégal', img: 'ch-walf', lg: 'lg-walf', icon: 'i-tv' },
  { name: '2STV', row: 'Sénégal', img: 'ch-2stv', lg: 'lg-2stv', icon: 'i-tv' },
  { name: '7TV', row: 'Sénégal', img: 'ch-7tv', lg: 'lg-7tv', icon: 'i-tv' },
  { name: 'Leral TV', row: 'Sénégal', img: 'ch-leral', lg: 'lg-leral', icon: 'i-tv' },
  { name: 'RTS 2', row: 'Sénégal', img: 'ch-rts2', lg: 'lg-rts2', icon: 'i-tv' },
  { name: 'beIN SPORTS XTRA', row: 'Sport', img: 'ch-bein', lg: 'lg-bein', icon: 'i-ball' },
  { name: 'FIFA+ French', row: 'Sport', img: 'ch-fifa', lg: 'lg-fifa', icon: 'i-ball' },
  { name: "L'Equipe", row: 'Sport', img: 'ch-lequipe', lg: 'lg-lequipe', icon: 'i-ball' },
  { name: 'France 24', row: 'Info', img: 'ch-france24', lg: 'lg-france24', icon: 'i-news' },
  { name: 'Africa 24', row: 'Info', img: 'ch-africa24', lg: 'lg-africa24', icon: 'i-news' },
  { name: 'Al Jazeera', row: 'Info', img: 'ch-aljazeera', lg: 'lg-aljazeera', icon: 'i-news' },
  { name: 'Sony One Hits Action', row: 'Films', img: 'ch-sony', lg: 'lg-sony', icon: 'i-film' },
  { name: 'Trace Urban', row: 'Musique', img: 'ch-trace', lg: 'lg-trace', icon: 'i-note' },
];

const HOME_CATALOGS = [
  { id: 'sen', title: 'Le meilleur du Sénégal', all: 'sen', limit: 14, names: [
    'TFM', 'RTS 1', 'SEN TV', 'Walf TV', '2STV', '7TV', 'Leral TV', 'RTS 2',
    'Rewmi TV', 'Seneweb TV', 'SunuLabel TV', 'GMS TV', 'A2i TV', 'Touba TV'
  ] },
  { id: 'sport', title: 'Sport & grands matchs', all: 'sport', limit: 14, names: [
    'beIN SPORTS XTRA', 'FIFA+ French', "L'Equipe", 'Real Madrid TV', 'Red Bull TV', 'Trace Sport Stars',
    'PFL MMA', 'FightBox', 'Tennis Channel', 'CBS Sports HQ', 'NBC Sports NOW', 'Sportitalia Solocalcio',
    'Motorvision', 'beIN SPORTS XTRA en Español'
  ] },
  { id: 'cin', title: 'Cinéma & Sony Ciné', all: 'cin', limit: 14, names: [
    'Sony One Hits Action', 'Sony One Hits Comedie', 'Sony One Blacklist', 'Sony One Favoris',
    'Sony Movies', 'Cine Sony', 'Cine Action by Pluto TV', 'Cine by Pluto TV',
    'Cine Thrillers by Pluto TV', 'Cine Sci-Fi by Pluto TV', 'Cine Horreur by Pluto TV',
    'Cine Romance by Pluto TV', "Cine d'Asie by Pluto TV", 'Cine Western by Pluto TV'
  ] },
  { id: 'info', title: 'Info & actualités', all: 'info', limit: 12, names: [
    'France 24', 'Africa 24', 'Al Jazeera', 'Africanews French', 'BFM TV', 'franceinfo',
    'Euronews French', 'CNews', 'TV5MONDE Info', 'BFM Business', 'i24NEWS French', 'Afrique Media'
  ] },
  { id: 'trace', title: 'Musique & concerts', all: 'trace', limit: 12, names: [
    'Trace Urban', 'Trace Latina', 'A2i Music', 'Qello Concerts by Stingray', 'Stingray iConcerts',
    'Stingray DJAZZ', 'Stingray Smooth Jazz', 'Stingray Classic Rock', 'Stingray Hit List',
    "Stingray Nothin' But 90s", "Stingray Everything '80s", 'Stingray Karaoke'
  ] },
  { id: 'kids', title: 'Jeunesse & mangas', all: 'kids', limit: 12, names: [
    'One Piece FR', 'Naruto', 'Naruto Shippuden', 'Detective Conan France', "Bob l'eponge",
    'Inazuma Eleven', 'Mr Bean Animated FR', 'ADN TV+', 'Crunchyroll',
    'Pluto TV Super Kids', 'Pluto TV Toons FR', 'TiVi5MONDE'
  ] },
  { id: 'doc', title: 'Découverte & documentaires', all: 'doc', limit: 11, names: [
    'RMC Decouverte', 'RMC Story', 'Pluto TV Histoire', 'Pluto TV Animaux', 'Pluto TV Aventure',
    'Love Nature', 'TV5MONDE Chefs', 'Voyages & Saveurs', 'BBC Travel', 'The Jamie Oliver Channel', 'Dossiers FBI'
  ] },
  { id: 'div', title: 'Divertissement & culture', all: 'div', limit: 10, names: [
    'Pluto TV Cuisine', "Pluto TV 90's Classics", 'Pluto TV ANIME GO!', 'Pluto TV Brigade Criminelle',
    "FashionTV Paris L'Original", 'Gusto TV', 'Generations TV', 'France Inter (vidéo)',
    'Le Figaro TV Ile-de-France', 'Kajou TV'
  ] },
  { id: 'afr', title: 'Afrique en direct', all: 'afr', limit: 12, names: [
    'Africa 24 Sport', 'CRTV Sports and Entertainment SD', 'Ivoire Channel', 'Espace TV',
    'Savane TV', 'Tele Sahel', 'RTNB TV', 'TVC Benin', 'CAM 10 TV', 'Balafon TV', 'Afrik Info TV', 'Eden TV'
  ] },
  { id: 'ara', title: 'Monde arabe', all: 'ara', limit: 10, names: [
    'Al Jazeera', 'Alarabiya', 'Al Hadath', 'Al Araby TV', 'Al Arabiya Business',
    'Al Jazeera Mubasher', 'AL24 News', 'Al Ekhbariya', 'Al Ghad TV', 'Bahrain Sports 1'
  ] },
];

const CATALOG_SECTIONS = [
  {
    title: 'À la une',
    items: [
      { key: 'sen', img: 'sen', art: 'SÉNÉGAL', sub: 'TFM, RTS, 2STV, Sen TV, Walf…', icon: 'i-tv' },
      { key: 'sport', img: 'sport', art: 'SPORT', sub: 'Football, MMA, tennis et directs', icon: 'i-ball' },
      { key: 'cin', img: 'cin', art: 'CINÉMA', sub: 'Sony Ciné, films et séries 24/7', icon: 'i-film' },
      { key: 'info', img: 'th-info', art: 'INFO', sub: 'France 24, Africa 24, Al Jazeera…', icon: 'i-news' },
      { key: 'trace', img: 'trace', art: 'MUSIQUE', sub: 'Trace, concerts, classique et jazz', icon: 'i-note' },
      { key: 'div', img: 'div', art: 'DIVERTISSEMENT', sub: 'Culture, jeux, cuisine et voyages', icon: 'i-smile' },
    ],
  },
  {
    title: 'Thématiques',
    items: [
      { key: 'sony', img: 'sony', art: 'SONY CINÉ', sub: 'Action et thrillers en continu', icon: 'i-film' },
      { key: 'kids', img: 'th-kids', art: 'JEUNESSE', sub: 'Mangas, animés et dessins animés', icon: 'i-smile' },
      { key: 'doc', img: 'th-doc', art: 'DÉCOUVERTE', sub: 'Histoire, nature, science et cuisine', icon: 'i-tv' },
      { key: 'pay', img: 'ev', art: 'PAYANTS', sub: 'Offres officielles à l’unité', icon: 'i-star' },
    ],
  },
  {
    title: 'Le monde',
    items: [
      { key: 'afr', img: 'afr', art: 'AFRIQUE', sub: 'Les chaînes du continent', icon: 'i-globe' },
      { key: 'ara', img: 'ara', art: 'MONDE ARABE', sub: 'Info, divertissement, Coran', icon: 'i-globe' },
      { key: 'fra', img: 'fra', art: 'FRANCOPHONIE', sub: 'France, Belgique, Suisse, Canada', icon: 'i-globe' },
      { key: 'monde', img: 'monde', art: 'MONDE', sub: 'Des chaînes de 143 pays', icon: 'i-globe' },
      { key: 'plus', img: 'plus', art: 'TOUTES', sub: 'Tout le catalogue en direct', icon: 'i-grid' },
    ],
  },
  {
    title: 'Pour toi',
    items: [
      { key: 'fav', img: 'th-musique', art: 'MA LISTE', sub: 'Tes chaînes favorites', icon: 'i-heart-f' },
      { key: 'rec', img: 'th-doc', art: 'REPRENDRE', sub: 'Là où tu t’es arrêté', icon: 'i-tv' },
    ],
  },
];

function uniq(a) { const s = new Set(); return a.filter((c) => !s.has(c.n) && s.add(c.n)); }
const tabDef = (k) => TABS.find((t) => t[0] === k) || TABS[0];

function shortGroup(c) {
  const g = c.group || '';
  if (g.startsWith('monde:')) return c.pays || g.slice(6);
  return g.replace(' & généralistes', '');
}
const kind = (c) => (c.k === 'yt' || c.k === 'dm') ? "Dans l'appli" : 'Direct 24/7';
function logoSrc(c) {
  const l = (c && c.logo) || '';
  return l.startsWith('https:') ? l : '';
}

/* Affiche unique par chaîne (120 affiches dédiées) + bassins thématiques variés pour tout le catalogue */
const CHANNEL_ART = {
  'rewmi tv': 'ch-rewmi-tv', 'seneweb tv': 'ch-seneweb-tv', 'sunulabel tv': 'ch-sunulabel-tv',
  'gms tv': 'ch-gms-tv', 'a2i tv': 'ch-a2i-tv', 'touba tv': 'ch-touba-tv',
  'real madrid tv': 'ch-real-madrid-tv', 'red bull tv': 'ch-red-bull-tv', 'trace sport stars': 'ch-trace-sport-stars',
  'pfl mma': 'ch-pfl-mma', 'fightbox': 'ch-fightbox', 'tennis channel': 'ch-tennis-channel',
  'cbs sports hq': 'ch-cbs-sports-hq', 'nbc sports now': 'ch-nbc-sports-now',
  'sportitalia solocalcio': 'ch-sportitalia-solocalcio', 'motorvision': 'ch-motorvision',
  'bein sports xtra en español': 'ch-bein-sports-xtra-en-espanol',
  'sony one hits comedie': 'ch-sony-one-hits-comedie', 'sony one blacklist': 'ch-sony-one-blacklist',
  'sony one favoris': 'ch-sony-one-favoris', 'sony movies': 'ch-sony-movies', 'cine sony': 'ch-cine-sony',
  'cine action by pluto tv': 'ch-cine-action-by-pluto-tv', 'cine by pluto tv': 'ch-cine-by-pluto-tv',
  'cine thrillers by pluto tv': 'ch-cine-thrillers-by-pluto-tv', 'cine sci-fi by pluto tv': 'ch-cine-sci-fi-by-pluto-tv',
  'cine horreur by pluto tv': 'ch-cine-horreur-by-pluto-tv', 'cine romance by pluto tv': 'ch-cine-romance-by-pluto-tv',
  "cine d'asie by pluto tv": 'ch-cine-dasie-by-pluto-tv', 'cine western by pluto tv': 'ch-cine-western-by-pluto-tv',
  'africanews french': 'ch-africanews-french', 'bfm tv': 'ch-bfm-tv', 'franceinfo': 'ch-franceinfo',
  'euronews french': 'ch-euronews-french', 'cnews': 'ch-cnews', 'tv5monde info': 'ch-tv5monde-info',
  'bfm business': 'ch-bfm-business', 'i24news french': 'ch-i24news-french', 'afrique media': 'ch-afrique-media',
  'trace latina': 'ch-trace-latina', 'a2i music': 'ch-a2i-music',
  'qello concerts by stingray': 'ch-qello-concerts-by-stingray', 'stingray iconcerts': 'ch-stingray-iconcerts',
  'stingray djazz': 'ch-stingray-djazz', 'stingray smooth jazz': 'ch-stingray-smooth-jazz',
  'stingray classic rock': 'ch-stingray-classic-rock', 'stingray hit list': 'ch-stingray-hit-list',
  "stingray nothin' but 90s": 'ch-stingray-nothin-but-90s', "stingray everything '80s": 'ch-stingray-everything-80s',
  'stingray karaoke': 'ch-stingray-karaoke',
  'one piece fr': 'ch-one-piece-fr', 'naruto': 'ch-naruto', 'naruto shippuden': 'ch-naruto-shippuden',
  'detective conan france': 'ch-detective-conan-france', "bob l'eponge": 'ch-bob-leponge',
  'inazuma eleven': 'ch-inazuma-eleven', 'mr bean animated fr': 'ch-mr-bean-animated-fr',
  'adn tv+': 'ch-adn-tv', 'crunchyroll': 'ch-crunchyroll', 'pluto tv super kids': 'ch-pluto-tv-super-kids',
  'pluto tv toons fr': 'ch-pluto-tv-toons-fr', 'tivi5monde': 'ch-tivi5monde',
  'rmc decouverte': 'ch-rmc-decouverte', 'rmc story': 'ch-rmc-story',
  'pluto tv histoire': 'ch-pluto-tv-histoire', 'pluto tv animaux': 'ch-pluto-tv-animaux',
  'pluto tv aventure': 'ch-pluto-tv-aventure', 'love nature': 'ch-love-nature',
  'tv5monde chefs': 'ch-tv5monde-chefs', 'voyages & saveurs': 'ch-voyages-saveurs',
  'bbc travel': 'ch-bbc-travel', 'the jamie oliver channel': 'ch-the-jamie-oliver-channel',
  'dossiers fbi': 'ch-dossiers-fbi',
  'pluto tv cuisine': 'ch-pluto-tv-cuisine', "pluto tv 90's classics": 'ch-pluto-tv-90s-classics',
  'pluto tv anime go!': 'ch-pluto-tv-anime-go', 'pluto tv brigade criminelle': 'ch-pluto-tv-brigade-criminelle',
  "fashiontv paris l'original": 'ch-fashiontv-paris-loriginal', 'gusto tv': 'ch-gusto-tv',
  'generations tv': 'ch-generations-tv', 'france inter (vidéo)': 'ch-france-inter-video',
  'le figaro tv ile-de-france': 'ch-le-figaro-tv-ile-de-france', 'kajou tv': 'ch-kajou-tv',
  'africa 24 sport': 'ch-africa-24-sport', 'crtv sports and entertainment sd': 'ch-crtv-sports-and-entertainment-sd',
  'ivoire channel': 'ch-ivoire-channel', 'espace tv': 'ch-espace-tv', 'savane tv': 'ch-savane-tv',
  'tele sahel': 'ch-tele-sahel', 'rtnb tv': 'ch-rtnb-tv', 'tvc benin': 'ch-tvc-benin',
  'cam 10 tv': 'ch-cam-10-tv', 'balafon tv': 'ch-balafon-tv', 'afrik info tv': 'ch-afrik-info-tv',
  'eden tv': 'ch-eden-tv',
  'alarabiya': 'ch-alarabiya', 'al hadath': 'ch-al-hadath', 'al araby tv': 'ch-al-araby-tv',
  'al arabiya business': 'ch-al-arabiya-business', 'al jazeera mubasher': 'ch-al-jazeera-mubasher',
  'al24 news': 'ch-al24-news', 'al ekhbariya': 'ch-al-ekhbariya', 'al ghad tv': 'ch-al-ghad-tv',
  'bahrain sports 1': 'ch-bahrain-sports-1',
};

const ART_POOLS = {
  foot: ['ch-bein', 'ch-fifa', 'ch-real-madrid-tv', 'ch-sportitalia-solocalcio', 'ch-africa-24-sport', 'ch-lequipe', 'sport'],
  combat: ['ch-pfl-mma', 'ch-fightbox', 'ch-trace-sport-stars'],
  auto: ['ch-motorvision', 'ch-bahrain-sports-1', 'ch-red-bull-tv', 'ch-bein-sports-xtra-en-espanol'],
  sport: ['ch-tennis-channel', 'ch-nbc-sports-now', 'ch-cbs-sports-hq', 'ch-lequipe', 'ch-red-bull-tv', 'ch-trace-sport-stars', 'ch-crtv-sports-and-entertainment-sd', 'ch-bein', 'ch-fifa', 'ch-real-madrid-tv', 'sport'],
  action: ['ch-sony', 'ch-cine-action-by-pluto-tv', 'ch-sony-movies', 'sony'],
  thriller: ['ch-cine-thrillers-by-pluto-tv', 'ch-sony-one-blacklist', 'ch-pluto-tv-brigade-criminelle', 'ch-dossiers-fbi'],
  cine: ['ch-sony-movies', 'ch-cine-sony', 'ch-cine-by-pluto-tv', 'ch-sony-one-favoris', 'ch-cine-action-by-pluto-tv', 'ch-cine-thrillers-by-pluto-tv', 'ch-cine-romance-by-pluto-tv', 'ch-cine-sci-fi-by-pluto-tv', 'ch-sony-one-hits-comedie', 'ch-cine-dasie-by-pluto-tv', 'ch-cine-western-by-pluto-tv', 'cin', 'ser'],
  anime: ['ch-one-piece-fr', 'ch-naruto', 'ch-naruto-shippuden', 'ch-detective-conan-france', 'ch-inazuma-eleven', 'ch-adn-tv', 'ch-crunchyroll', 'ch-pluto-tv-anime-go'],
  kids: ['ch-bob-leponge', 'ch-mr-bean-animated-fr', 'ch-pluto-tv-super-kids', 'ch-pluto-tv-toons-fr', 'ch-tivi5monde', 'th-kids'],
  jazz: ['ch-stingray-djazz', 'ch-stingray-smooth-jazz', 'th-jazz'],
  rock: ['ch-stingray-classic-rock', 'ch-qello-concerts-by-stingray', 'ch-stingray-iconcerts'],
  retro: ['ch-stingray-everything-80s', 'ch-stingray-nothin-but-90s', 'ch-pluto-tv-90s-classics'],
  urban: ['ch-trace', 'ch-a2i-music', 'ch-generations-tv', 'ch-balafon-tv', 'trace'],
  music: ['ch-stingray-hit-list', 'ch-stingray-iconcerts', 'ch-qello-concerts-by-stingray', 'ch-stingray-karaoke', 'ch-a2i-music', 'ch-stingray-classic-rock', 'ch-stingray-smooth-jazz', 'ch-trace-latina', 'th-musique'],
  food: ['ch-tv5monde-chefs', 'ch-the-jamie-oliver-channel', 'ch-pluto-tv-cuisine', 'ch-gusto-tv', 'th-lifestyle'],
  nature: ['ch-pluto-tv-animaux', 'ch-love-nature', 'ch-pluto-tv-aventure'],
  travel: ['ch-voyages-saveurs', 'ch-bbc-travel', 'ch-pluto-tv-aventure'],
  doc: ['ch-rmc-decouverte', 'ch-rmc-story', 'ch-pluto-tv-histoire', 'ch-pluto-tv-aventure', 'ch-love-nature', 'arte', 'th-doc'],
  biz: ['ch-bfm-business', 'ch-al-arabiya-business'],
  infoAfr: ['ch-africa24', 'ch-africanews-french', 'ch-afrique-media', 'ch-afrik-info-tv'],
  infoAra: ['ch-aljazeera', 'ch-alarabiya', 'ch-al-hadath', 'ch-al-araby-tv', 'ch-al-jazeera-mubasher', 'ch-al24-news', 'ch-al-ekhbariya', 'ch-al-ghad-tv'],
  info: ['ch-france24', 'ch-bfm-tv', 'ch-franceinfo', 'ch-cnews', 'ch-euronews-french', 'ch-tv5monde-info', 'ch-i24news-french', 'ch-le-figaro-tv-ile-de-france', 'th-info'],
  sen: ['ch-tfm', 'ch-rts1', 'ch-sentv', 'ch-walf', 'ch-2stv', 'ch-7tv', 'ch-leral', 'ch-rts2', 'ch-rewmi-tv', 'ch-seneweb-tv', 'ch-sunulabel-tv', 'ch-gms-tv', 'ch-a2i-tv', 'ch-touba-tv', 'sen'],
  afr: ['ch-africa-24-sport', 'ch-crtv-sports-and-entertainment-sd', 'ch-ivoire-channel', 'ch-espace-tv', 'ch-savane-tv', 'ch-tele-sahel', 'ch-rtnb-tv', 'ch-tvc-benin', 'ch-cam-10-tv', 'ch-balafon-tv', 'ch-afrik-info-tv', 'ch-eden-tv', 'ch-kajou-tv', 'afr'],
  ara: ['ch-aljazeera', 'ch-alarabiya', 'ch-al-hadath', 'ch-al-araby-tv', 'ch-al-arabiya-business', 'ch-al-jazeera-mubasher', 'ch-al24-news', 'ch-al-ekhbariya', 'ch-al-ghad-tv', 'ch-bahrain-sports-1', 'ara'],
  world: ['ch-france-inter-video', 'ch-le-figaro-tv-ile-de-france', 'ch-tv5monde-info', 'ch-euronews-french', 'ch-rmc-decouverte', 'ch-rmc-story', 'ch-bbc-travel', 'ch-voyages-saveurs', 'ch-fashiontv-paris-loriginal', 'fra', 'monde', 'div', 'plus'],
};

function pickPool(pool, seed) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return pool[(h >>> 0) % pool.length];
}

function themeArtFor(c) {
  const n = lc(c.name), g = lc(c.group), cat = lc(c.cat);
  const all = `${n} ${cat} ${g}`;
  const pick = PICKS.find((p) => lc(p.name) === n);
  if (pick) return { bg: `art/${pick.img}.webp`, lg: `art/${pick.lg}.webp`, icon: pick.icon };

  let icon = 'i-tv';
  if (hasAny(all, ['sport', 'foot', 'fifa', 'bein', 'espn', 'mma', 'fight', 'tennis', 'motor', 'racing', 'calcio', 'madrid'])) icon = 'i-ball';
  else if (hasAny(all, ['info', 'news', 'actualit', 'bfm', 'cnews', 'cnn', 'jazeera', 'arabiya', 'hadath', 'figaro', 'euronews'])) icon = 'i-news';
  else if (hasAny(all, ['film', 'sony', 'ciné', 'cine', 'movie', 'cinema', 'thriller', 'horreur', 'western', 'sci-fi'])) icon = 'i-film';
  else if (hasAny(all, ['musique', 'music', 'classica', 'jazz', 'opera', 'opéra', 'trace', 'mtv', 'concert', 'stingray', 'karaoke', 'rock'])) icon = 'i-note';
  else if (hasAny(all, ['jeunesse', 'kids', 'divertissement', 'comédie', 'comedy', 'anime', 'manga', 'toon', 'naruto', 'one piece', 'conan'])) icon = 'i-smile';
  else if (hasAny(all, ['arabe', 'monde:', 'afrique', 'africa'])) icon = 'i-globe';

  const exact = CHANNEL_ART[n];
  if (exact) return { bg: `art/${exact}.webp`, lg: '', icon };

  const seed = `${n}|${c.n || 0}`;
  let bg;
  if (hasAny(n, ['classica', 'mezzo', 'opera', 'opéra', 'symphon', 'philharm', 'classical', 'mozart', 'beethoven'])) bg = 'th-classique';
  else if (hasAny(n, ['jazz', 'soul', 'blues', 'lounge', 'chill', 'qwest'])) bg = pickPool(ART_POOLS.jazz, seed);
  else if (hasAny(n, ['latina', 'salsa', 'reggaeton', 'bachata'])) bg = 'ch-trace-latina';
  else if (hasAny(n, ['rock', 'metal', 'punk', 'guitar'])) bg = pickPool(ART_POOLS.rock, seed);
  else if (hasAny(n, ['80s', '90s', '80', '90', 'retro', 'rétro', 'classic', 'oldies', 'nostalg'])) bg = pickPool(ART_POOLS.retro, seed);
  else if (hasAny(n, ['trace', 'afro', 'hip-hop', 'hiphop', 'rap', 'urban', 'bblack', 'reggae'])) bg = pickPool(ART_POOLS.urban, seed);
  else if (hasAny(all, ['religion', 'coran', 'quran', 'islam', 'makkah', 'madinah', 'touba', 'mourid', 'al bayane', 'iqraa', 'kto', 'ewtn', 'gospel', 'bible', 'church', 'faith'])) bg = hasAny(n, ['touba', 'mourid']) ? 'ch-touba-tv' : 'th-religion';
  else if (hasAny(all, ['anime', 'manga', 'otaku', 'shonen', 'naruto', 'one piece', 'dragon ball', 'crunchyroll', 'adn', 'conan', 'inazuma'])) bg = pickPool(ART_POOLS.anime, seed);
  else if (hasAny(all, ['jeunesse', 'kids', 'enfant', 'cartoon', 'toon', 'disney', 'gulli', 'nick', 'tiji', 'boing', 'boomerang', 'junior', 'piwi', 'baby'])) bg = pickPool(ART_POOLS.kids, seed);
  else if (hasAny(all, ['mma', 'ufc', 'fight', 'boxe', 'boxing', 'karate', 'wrestling', 'combat'])) bg = pickPool(ART_POOLS.combat, seed);
  else if (hasAny(all, ['motor', 'moto', 'racing', 'f1', 'formula', 'rally', 'nascar', 'auto'])) bg = pickPool(ART_POOLS.auto, seed);
  else if (hasAny(all, ['foot', 'soccer', 'calcio', 'fifa', 'madrid', 'barca', 'liga', 'goal'])) bg = pickPool(ART_POOLS.foot, seed);
  else if (hasAny(all, ['tennis'])) bg = 'ch-tennis-channel';
  else if (hasAny(all, ['sport', 'bein', 'espn', 'eurosport', 'equipe', 'nba', 'nfl', 'golf', 'rugby', 'basket', 'olympic'])) bg = pickPool(ART_POOLS.sport, seed);
  else if (hasAny(all, ['cuisine', 'cook', 'food', 'chef', 'kitchen', 'gastro', 'saveur', 'culinar', 'taste'])) bg = pickPool(ART_POOLS.food, seed);
  else if (hasAny(all, ['fashion', 'mode ', 'déco', 'deco', 'maison', 'lifestyle', 'style', 'beauty'])) bg = hasAny(n, ['fashion', 'mode']) ? 'ch-fashiontv-paris-loriginal' : 'th-lifestyle';
  else if (hasAny(all, ['horreur', 'horror', 'scary', 'terror', 'frisson'])) bg = 'ch-cine-horreur-by-pluto-tv';
  else if (hasAny(all, ['sci-fi', 'scifi', 'science-fiction', 'space', 'syfy'])) bg = 'ch-cine-sci-fi-by-pluto-tv';
  else if (hasAny(all, ['western', 'cowboy'])) bg = 'ch-cine-western-by-pluto-tv';
  else if (hasAny(all, ['romance', 'romantic', 'amour', 'love story', 'novela'])) bg = 'ch-cine-romance-by-pluto-tv';
  else if (hasAny(all, ['asie', 'asia', 'korea', 'k-drama', 'bollywood', 'china'])) bg = 'ch-cine-dasie-by-pluto-tv';
  else if (hasAny(all, ['thriller', 'crime', 'polic', 'polar', 'fbi', 'enquêt', 'enquet', 'mystery', 'detective'])) bg = pickPool(ART_POOLS.thriller, seed);
  else if (hasAny(all, ['comédie', 'comedie', 'comedy', 'humour', 'rire', 'sitcom'])) bg = 'ch-sony-one-hits-comedie';
  else if (hasAny(all, ['action', 'sony'])) bg = pickPool(ART_POOLS.action, seed);
  else if (hasAny(all, ['animal', 'nature', 'wild', 'wildlife', 'safari', 'earth', 'nat geo', 'national geo'])) bg = pickPool(ART_POOLS.nature, seed);
  else if (hasAny(all, ['voyage', 'travel', 'trek', 'escape', 'touris'])) bg = pickPool(ART_POOLS.travel, seed);
  else if (n.includes('arte')) bg = 'arte';
  else if (hasAny(all, ['doc', 'découverte', 'decouverte', 'science', 'histoire', 'history', 'planète', 'planete', 'discovery', 'ushuaia'])) bg = pickPool(ART_POOLS.doc, seed);
  else if (hasAny(all, ['business', 'finance', 'bourse', 'bloomberg', 'cnbc', 'économ', 'econom'])) bg = pickPool(ART_POOLS.biz, seed);
  else if (hasAny(all, ['info', 'news', 'actualit', 'journal', 'bfm', 'cnews', 'lci', 'euronews', 'cnn', 'bbc ', 'france 24', 'al jazeera', 'i24', 'africanews'])) {
    if (hasAny(all, ['afrique', 'africa'])) bg = pickPool(ART_POOLS.infoAfr, seed);
    else if (hasAny(all, ['arabe', 'jazeera', 'arabiya', 'hadath', 'ghad', 'al24', 'ekhbariya'])) bg = pickPool(ART_POOLS.infoAra, seed);
    else bg = pickPool(ART_POOLS.info, seed);
  }
  else if (hasAny(all, ['musique', 'music', 'mtv', 'nrj', 'vevo', 'hits', 'pop ', 'melody', 'rfm', 'mcm', 'club', 'concert', 'stingray', 'karaoke'])) bg = pickPool(ART_POOLS.music, seed);
  else if (hasAny(all, ['film', 'ciné', 'cine', 'movie', 'cinema', 'série', 'serie', 'drama', 'hollywood', 'rakuten', 'paramount', 'tcm', 'pluto'])) bg = pickPool(ART_POOLS.cine, seed);
  else if (hasAny(all, ['sénégal', 'senegal', 'dakar'])) bg = pickPool(ART_POOLS.sen, seed);
  else if (hasAny(all, ['arabe', 'maghreb', 'mbc', 'rotana', 'dubai', 'qatar', 'egypt', 'maroc', 'alger', 'tunis'])) bg = pickPool(ART_POOLS.ara, seed);
  else if (hasAny(all, ['afrique', 'africa', 'cameroun', 'ivoire', 'benin', 'mali', 'guinee', 'burkina', 'congo', 'niger', 'togo', 'gabon'])) bg = pickPool(ART_POOLS.afr, seed);
  else bg = pickPool(ART_POOLS.world, seed);

  return { bg: `art/${bg}.webp`, lg: '', icon };
}

function setBackdrop(src) {
  const bd = $('#bdImg');
  if (!src) return;
  if (bd.dataset.src === src) return;
  bd.dataset.src = src;
  bd.style.opacity = '0.35';
  bd.onload = () => { bd.style.opacity = '0.92'; };
  bd.src = src;
}

/* ------------------------------------------------------------------ SVG carte Setane */
const EDGE_SVG = '<svg class="scard-edge" viewBox="0 0 200 291.0345" preserveAspectRatio="none"><use href="#ch-shape" fill="none" stroke="url(#ch-edge)" stroke-width="1.4"/></svg>';

function channelCardHtml(c, listKey, idx) {
  const th = themeArtFor(c);
  const remoteLogo = logoSrc(c);
  const logo = th.lg || remoteLogo;
  const isPill = !th.lg && !!remoteLogo;
  const isFav = favs.has(c.n);
  return `
    <div class="scard" role="button" tabindex="0" data-play="${c.n}" data-list="${esc(listKey)}" data-idx="${idx}" aria-label="${esc(c.name)}">
      <div class="scard-body">
        <img class="scard-bg" loading="lazy" src="${th.bg}" alt="">
        <div class="scard-grad"></div>
        ${logo
          ? `<div class="scard-logo ${isPill ? 'pill' : ''}"><img loading="lazy" src="${esc(logo)}" alt="" referrerpolicy="no-referrer" onerror="this.parentNode.outerHTML='<div class=scard-title>${esc(c.name).replace(/'/g, '')}</div>'"></div>`
          : `<div class="scard-title">${esc(c.name)}</div>`}
      </div>
      ${EDGE_SVG}
      <div class="scard-badge"><svg><use href="#${th.icon}"/></svg></div>
      <button class="scard-fav ${isFav ? 'on' : ''}" type="button" data-fav="${c.n}" aria-label="${isFav ? 'Retirer des favoris' : 'Ajouter aux favoris'}"><svg><use href="#${isFav ? 'i-heart-f' : 'i-heart'}"/></svg></button>
      <button class="scard-info" type="button" data-fiche="${c.n}" aria-label="Fiche de ${esc(c.name)}"><svg><use href="#i-info"/></svg></button>
    </div>`;
}

function paintFavButtons(num) {
  const on = favs.has(num);
  document.querySelectorAll(`[data-fav="${num}"]`).forEach((btn) => {
    btn.classList.toggle('on', on);
    btn.setAttribute('aria-label', on ? 'Retirer des favoris' : 'Ajouter aux favoris');
    const u = btn.querySelector('use');
    if (u) u.setAttribute('href', on ? '#i-heart-f' : '#i-heart');
  });
  paintPlayerFav();
}

function paintPlayerFav() {
  const btn = $('#pFav');
  if (!btn) return;
  const cur = playSession && playSession.channel;
  const on = !!(cur && favs.has(cur.n));
  btn.classList.toggle('on', on);
  btn.setAttribute('aria-label', on ? 'Retirer des favoris' : 'Ajouter aux favoris');
  const u = btn.querySelector('use');
  if (u) u.setAttribute('href', on ? '#i-heart-f' : '#i-heart');
}

function toggleFav(num) {
  if (!num) return;
  if (favs.has(num)) { favs.delete(num); toast('Retirée des favoris'); }
  else { favs.add(num); toast('Ajoutée aux favoris'); }
  saveFavs();
  paintFavButtons(num);
  if (tab === 'une' && !$('#player').classList.contains('on')) renderHome();
  else if (tab === 'fav') renderTabGrid();
}

/* ------------------------------------------------------------------ onglets & dock */
function buildTabs() {
  const visible = TOP_TABS.map(tabDef);
  const parentMap = { sony: 'cin', kids: 'div', doc: 'div', ara: 'afr', fra: 'monde', plus: 'monde' };
  const activeKey = parentMap[tab] || tab;
  $('#tabs').innerHTML = visible.map(([k, n]) =>
    `<button type="button" data-t="${k}" class="${k === activeKey ? 'on' : ''}">${esc(n)}</button>`
  ).join('');
  scrollActiveTab();
}

function scrollActiveTab() {
  const on = $('#tabs .on');
  if (on) {
    const bar = $('#tabs');
    bar.scrollTo({ left: Math.max(0, on.offsetLeft - (bar.clientWidth - on.clientWidth) / 2), behavior: 'smooth' });
  }
}

function setDock(idx) {
  dockActive = idx;
  const btns = [...document.querySelectorAll('.dock-btn')];
  btns.forEach((b, i) => {
    const on = i === idx;
    b.classList.toggle('on', on);
    if (i === 0) b.querySelector('use').setAttribute('href', on ? '#i-home-f' : '#i-home');
    if (i === 2) b.querySelector('use').setAttribute('href', on ? '#i-heart-f' : '#i-heart');
  });
  const lens = $('#dockLens');
  if (idx < 0) {
    lens.style.opacity = '0';
  } else {
    lens.style.opacity = '1';
    const isRail = window.innerWidth >= 900;
    lens.style.transform = isRail ? `translateY(${idx * 58}px)` : `translateX(${idx * 100}%)`;
  }
}

function closePanels() {
  $('#catsPanel').classList.remove('on');
  $('#settingsPanel').classList.remove('on');
  $('#search').classList.remove('on');
  $('#pay').classList.remove('on');
}

function openTab(key) {
  closePanels();
  if (key === 'pay') { openPay(); setDock(-1); return; }
  tab = key;
  if (key !== 'fav' && key !== 'rec') localStorage.setItem(KEY_TAB, tab);
  buildTabs();
  $('#appMain').scrollTo({ top: 0, behavior: 'instant' });
  if (tab === 'une') {
    $('#homeView').hidden = false;
    $('#tabView').hidden = true;
    setDock(0);
    renderHome();
  } else {
    $('#homeView').hidden = true;
    $('#tabView').hidden = false;
    setDock(tab === 'fav' ? 2 : -1);
    renderTabGrid();
  }
}

/* ------------------------------------------------------------------ accueil Tendances */
function initDeck() {
  const el = $('#deck');
  el.innerHTML = DECK.map((d, i) => `
    <div class="scard" data-deck="${i}" role="button" tabindex="-1" aria-label="${esc(d.title)}">
      <div class="scard-body">
        <img class="scard-bg" src="art/${d.img}.webp" alt="">
        <div class="scard-grad"></div>
        <div class="card-dim"></div>
      </div>
      ${EDGE_SVG}
      <div class="scard-badge"><svg><use href="#${d.icon}"/></svg></div>
    </div>`).join('');
  $('#deckDots').innerHTML = DECK.map((_, i) => `<i data-dot="${i}"></i>`).join('');
  layoutDeck(deckIdx);
}

function layoutDeck(p) {
  deckPos = p;
  const count = DECK.length;
  const cards = $('#deck').children;
  const cardW = cards[0] ? cards[0].offsetWidth || 195 : 195;
  const cardH = cards[0] ? cards[0].offsetHeight || 284 : 284;
  for (let i = 0; i < count; i++) {
    let delta = i - p;
    delta -= count * Math.round(delta / count);
    const d = Math.abs(delta);
    const card = cards[i];
    const alpha = Math.min(1, Math.max(0, 3 - d));
    const scale = 1 - 0.135 * Math.min(2.4, d);
    const tx = cardW * delta * (0.20 - 0.016 * Math.min(2, d));
    const ty = -cardH * 0.008 * d;
    const rot = delta * 4.9;
    const z = Math.round(10 * Math.max(0, 3 - d));
    card.style.opacity = String(alpha);
    card.style.zIndex = String(z);
    card.style.transform = `translate(-50%,-50%) translate3d(${tx.toFixed(1)}px,${ty.toFixed(1)}px,0) rotate(${rot.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
    const dim = (Math.min(1, d) * 0.28 + Math.min(1, Math.max(0, d - 1)) * 0.22);
    const dimEl = card.querySelector('.card-dim');
    if (dimEl) dimEl.style.opacity = dim.toFixed(3);
  }
  const active = ((Math.round(p) % count) + count) % count;
  if (active !== deckIdx || !$('#deckTitle').dataset.ready) {
    deckIdx = active;
    updateDeckMeta();
  }
}

function updateDeckMeta() {
  const d = DECK[deckIdx];
  const n = tabDef(d.key)[2]().length;
  $('#deckTitle').textContent = d.title;
  $('#deckTitle').dataset.ready = '1';
  $('#deckSub').textContent = d.sub;
  const tags = [
    `<span>${esc(d.type)}</span>`,
    `<span class="live">${d.live ? '● En direct' : 'À la demande'}</span>`,
    n > 0 ? `<span>${n.toLocaleString('fr-FR')} chaînes</span>` : '',
  ];
  $('#deckTags').innerHTML = tags.join('');
  [...$('#deckDots').children].forEach((dot, i) => dot.classList.toggle('on', i === deckIdx));
  if (tab === 'une') setBackdrop(`art/${d.img}.webp`);
}

function goDeck(target) {
  const count = DECK.length;
  const end = target + count * Math.round((deckPos - target) / count);
  layoutDeck(end);
}

const HOME_LISTS = {};
let TV_HERO_STATE = null;

function setTvHero(c, rowTitle, listKey, idx) {
  if (!c) return;
  const th = themeArtFor(c);
  TV_HERO_STATE = { c, listKey, idx };
  const kicker = $('#tvHeroKicker');
  const title = $('#tvHeroTitle');
  const sub = $('#tvHeroSub');
  const tags = $('#tvHeroTags');
  const poster = $('#tvHeroPoster');
  const favBtn = $('#tvHeroFav');
  if (kicker) kicker.textContent = `EN DIRECT · ${(rowTitle || shortGroup(c) || 'SETANE').toUpperCase()}`;
  if (title) title.textContent = c.name;
  if (sub) sub.textContent = `${shortGroup(c) || 'Télévision'} · ${c.cat || 'Chaîne en direct'} · N° ${c.n}`;
  if (tags) {
    tags.innerHTML = [
      `<span class="gold">● ${esc(kind(c))}</span>`,
      c.cat ? `<span>${esc(c.cat)}</span>` : '',
      shortGroup(c) ? `<span>${esc(shortGroup(c))}</span>` : '',
    ].join('');
  }
  if (poster && poster.dataset.src !== th.bg) {
    poster.dataset.src = th.bg;
    poster.src = th.bg;
  }
  if (favBtn) {
    const on = favs.has(c.n);
    favBtn.classList.toggle('on', on);
    const u = favBtn.querySelector('use');
    if (u) u.setAttribute('href', on ? '#i-heart-f' : '#i-heart');
    const sp = favBtn.querySelector('span');
    if (sp) sp.textContent = on ? 'Dans ma liste' : 'Ma liste';
  }
  if (tab === 'une' && window.innerWidth >= 900) setBackdrop(th.bg);
}

function findChannelByName(name) {
  const target = lc(name);
  return CH.find((c) => lc(c.name) === target) || CH.find((c) => lc(c.name).startsWith(target)) || null;
}

function renderHome() {
  if (!$('#deck').children.length) initDeck();
  else updateDeckMeta();

  const sections = [];
  const recList = recent.map((n) => CH.find((c) => c.n === n)).filter(Boolean).slice(0, 10);
  if (recList.length) sections.push({ id: 'rec', title: 'Reprendre', items: recList, all: 'rec' });

  const favList = CH.filter((c) => favs.has(c.n)).slice(0, 10);
  if (favList.length) sections.push({ id: 'fav', title: 'Ma liste', items: favList, all: 'fav' });

  for (const r of HOME_CATALOGS) {
    const picked = r.names.map((name) => findChannelByName(name)).filter(Boolean);
    const seen = new Set(picked.map((c) => c.n));
    if (picked.length < r.limit) {
      const extra = tabDef(r.all)[2]();
      for (const c of extra) {
        if (picked.length >= r.limit) break;
        if (!seen.has(c.n)) { seen.add(c.n); picked.push(c); }
      }
    }
    const items = uniq(picked).slice(0, r.limit);
    if (items.length) sections.push({ id: r.id, title: r.title, items, all: r.all });
  }

  Object.keys(HOME_LISTS).forEach((k) => delete HOME_LISTS[k]);
  $('#homeRows').innerHTML = sections.map((sec) => {
    HOME_LISTS[sec.id] = sec.items;
    return `
      <div class="hrow">
        <div class="hrow-head">
          <h2>${esc(sec.title)}</h2>
          <button type="button" class="hrow-all" data-goto-tab="${sec.all}">Tout voir</button>
        </div>
        <div class="hrow-strip">
          ${sec.items.map((c, i) => channelCardHtml(c, sec.id, i)).join('')}
        </div>
      </div>`;
  }).join('');

  if (sections.length && sections[0].items.length) {
    const firstSec = sections.find((s) => s.id === 'sen') || sections[0];
    setTvHero(firstSec.items[0], firstSec.title, firstSec.id, 0);
  }
}

/* ------------------------------------------------------------------ vue onglet catégorie */
function renderTabGrid() {
  const def = tabDef(tab);
  LIST = def[2]();
  $('#tabTitle').textContent = def[1];
  $('#tabCount').textContent = LIST.length ? `${LIST.length.toLocaleString('fr-FR')} chaînes en direct` : '';
  $('#tabPlayFirst').hidden = !LIST.length;

  const grid = $('#tabGrid');
  const empty = $('#emptyTab');
  const more = $('#tabMore');
  if (!LIST.length) {
    grid.innerHTML = '';
    more.hidden = true;
    empty.hidden = false;
    empty.innerHTML = tab === 'fav'
      ? '<div><b>Ma liste est vide</b>Touche ♥ sur une chaîne ou dans le lecteur pour l’ajouter à tes favoris.</div>'
      : tab === 'rec'
        ? '<div><b>Rien à reprendre</b>Les chaînes regardées apparaîtront ici automatiquement.</div>'
        : '<div><b>Aucune chaîne</b>Cet onglet est vide pour le moment.</div>';
    return;
  }
  empty.hidden = true;
  tabShown = 0;
  grid.innerHTML = '';
  appendTabBatch();

  const firstArt = themeArtFor(LIST[0]);
  setBackdrop(firstArt.bg);
}

function appendTabBatch() {
  const slice = LIST.slice(tabShown, tabShown + TAB_BATCH);
  if (!slice.length) return;
  const html = slice.map((c, i) => channelCardHtml(c, 'tab', tabShown + i)).join('');
  $('#tabGrid').insertAdjacentHTML('beforeend', html);
  tabShown += slice.length;
  $('#tabMore').hidden = tabShown >= LIST.length;
}

/* ------------------------------------------------------------------ panneaux Catégories & Paramètres */
function openCategories() {
  closePanels();
  $('#catsBody').innerHTML = CATALOG_SECTIONS.map((sec) => `
    <div class="cat-sec-title">${esc(sec.title)}</div>
    <div class="cat-grid">
      ${sec.items.map((it) => `
        <div class="scard" role="button" tabindex="0" data-cat-open="${it.key}" aria-label="${esc(it.art)}">
          <div class="scard-body">
            <img class="scard-bg" loading="lazy" src="art/${it.img}.webp" alt="">
            <div class="scard-grad"></div>
            <div class="scard-cap"><b>${esc(it.art)}</b><span>${esc(it.sub)}</span></div>
          </div>
          ${EDGE_SVG}
          <div class="scard-badge"><svg><use href="#${it.icon}"/></svg></div>
        </div>`).join('')}
    </div>`).join('');
  $('#catsPanel').classList.add('on');
  setDock(3);
}

function openSettings() {
  closePanels();
  const dev = deviceId();
  $('#settingsBody').innerHTML = `
    <button type="button" class="set-row" data-set="refresh">
      <span class="set-badge"><svg><use href="#i-tv"/></svg></span>
      <div><b>Actualiser les chaînes</b><span>Recharger le catalogue en direct (${CH.length.toLocaleString('fr-FR')} chaînes)</span></div>
    </button>
    <button type="button" class="set-row" data-set="search">
      <span class="set-badge"><svg><use href="#i-search"/></svg></span>
      <div><b>Rechercher une chaîne</b><span>Par nom, numéro, pays ou thème</span></div>
    </button>
    <button type="button" class="set-row" data-set="fav">
      <span class="set-badge"><svg><use href="#i-heart-f"/></svg></span>
      <div><b>Ma liste</b><span>${favs.size} chaîne${favs.size > 1 ? 's' : ''} enregistrée${favs.size > 1 ? 's' : ''}</span></div>
    </button>
    <button type="button" class="set-row" data-set="pay">
      <span class="set-badge"><svg><use href="#i-star"/></svg></span>
      <div><b>Chaînes payantes officielles</b><span>Voir les offres à l’unité des diffuseurs</span></div>
    </button>
    <button type="button" class="set-row" data-set="install">
      <span class="set-badge"><svg><use href="#i-globe"/></svg></span>
      <div><b>Installer sur iPhone / iPad</b><span>Ajouter l’icône SETANE plein écran sur l’écran d’accueil</span></div>
    </button>
    <button type="button" class="set-row" data-set="code">
      <span class="set-badge"><svg><use href="#i-gear"/></svg></span>
      <div><b>Code d’accès</b><span>Entrer un nouveau code d’activation WhatsApp</span></div>
    </button>
    <div class="set-about">
      SETANE Web 3.8.68 · iOS &amp; TV · Appareil ${esc(dev)}
    </div>`;
  $('#settingsPanel').classList.add('on');
  setDock(4);
}

/* ------------------------------------------------------------------ chargement catalogue */
async function loadCatalog() {
  const isLocalDemo = (location.hostname === '127.0.0.1' || location.hostname === 'localhost') && location.search.includes('demo=1');
  if (isLocalDemo) {
    CH = [
      { n: 1, name: 'TFM', group: 'Sénégal', pays: 'Sénégal', country: 'SN', cat: 'Généraliste', k: 'hls', logo: '' },
      { n: 2, name: 'RTS 1', group: 'Sénégal', pays: 'Sénégal', country: 'SN', cat: 'Généraliste', k: 'hls', logo: '' },
      { n: 3, name: 'SEN TV', group: 'Sénégal', pays: 'Sénégal', country: 'SN', cat: 'Généraliste', k: 'hls', logo: '' },
      { n: 4, name: 'Walf TV', group: 'Sénégal', pays: 'Sénégal', country: 'SN', cat: 'Info', k: 'hls', logo: '' },
      { n: 5, name: '2STV', group: 'Sénégal', pays: 'Sénégal', country: 'SN', cat: 'Divertissement', k: 'hls', logo: '' },
      { n: 6, name: '7TV', group: 'Sénégal', pays: 'Sénégal', country: 'SN', cat: 'Info', k: 'hls', logo: '' },
      { n: 7, name: 'Leral TV', group: 'Sénégal', pays: 'Sénégal', country: 'SN', cat: 'Info', k: 'hls', logo: '' },
      { n: 8, name: 'RTS 2', group: 'Sénégal', pays: 'Sénégal', country: 'SN', cat: 'Culture', k: 'hls', logo: '' },
      { n: 20, name: 'beIN SPORTS XTRA', group: 'Sport', pays: 'France', country: 'FR', cat: 'Sport', k: 'hls', logo: '' },
      { n: 21, name: 'FIFA+ French', group: 'Sport', pays: 'France', country: 'FR', cat: 'Sport', k: 'hls', logo: '' },
      { n: 22, name: "L'Equipe", group: 'Sport', pays: 'France', country: 'FR', cat: 'Sport', k: 'hls', logo: '' },
      { n: 30, name: 'France 24', group: 'Info', pays: 'France', country: 'FR', cat: 'Info', k: 'hls', logo: '' },
      { n: 31, name: 'Africa 24', group: 'Afrique', pays: 'Cameroun', country: 'CM', cat: 'Info', k: 'hls', logo: '' },
      { n: 32, name: 'Al Jazeera', group: 'Arabe', pays: 'Qatar', country: 'QA', cat: 'Info', k: 'hls', logo: '' },
      { n: 40, name: 'Sony One Hits Action', group: 'Sony Ciné', pays: 'France', country: 'FR', cat: 'Films', k: 'hls', logo: '' },
      { n: 50, name: 'Trace Urban', group: 'Musique', pays: 'France', country: 'FR', cat: 'Musique', k: 'hls', logo: '' },
      { n: 51, name: 'Stingray Classica', group: 'Musique', pays: 'Canada', country: 'CA', cat: 'Musique', k: 'hls', logo: '' },
    ];
    buildTabs();
    openTab(tab === 'pay' ? 'une' : tab);
    return;
  }

  let t = token();
  if (!t && !(await renew())) return showBlocked(true);
  t = token();
  try {
    let r = await fetch(API + '/v1/catalog?t=' + encodeURIComponent(t), { cache: 'no-store' });
    if (r.status === 401 && (await renew())) {
      r = await fetch(API + '/v1/catalog?t=' + encodeURIComponent(token()), { cache: 'no-store' });
    }
    if (r.status === 401) { localStorage.removeItem(KEY_TOK); return showBlocked(true, 'Entrez à nouveau votre code d’accès.'); }
    const j = await r.json();
    if (!j.ok) return showBlocked(true, j.error || '');
    ensureKey();
    CH = j.channels;
    buildTabs();
    openTab(tab === 'pay' ? 'une' : tab);
  } catch (e) {
    $('#homeView').hidden = true;
    $('#tabView').hidden = false;
    $('#emptyTab').hidden = false;
    $('#emptyTab').innerHTML = '<div><b>Pas de réseau</b>Vérifiez votre connexion puis ouvrez Paramètres › Actualiser.</div>';
  }
}

/* ------------------------------------------------------------------ lecteur (fiabilisé iOS / HLS / ACAN) */
let playSeq = 0;
let playSession = null;

function fetchT(url, opts, ms = 10000) {
  const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctl ? setTimeout(() => ctl.abort(), ms) : 0;
  return fetch(url, Object.assign({}, opts || {}, ctl ? { signal: ctl.signal } : {}))
    .finally(() => { if (timer) clearTimeout(timer); });
}

function teardownPlayer() {
  if (playSession) {
    const s = playSession;
    playSession = null;
    if (s.guardTimer) clearTimeout(s.guardTimer);
    if (s.retryTimer) clearTimeout(s.retryTimer);
    if (s.unmuteTimer) clearTimeout(s.unmuteTimer);
    if (s.stallTimer) clearInterval(s.stallTimer);
    if (s.unmuteCleanup) { try { s.unmuteCleanup(); } catch (_) {} }
  }
  if (hls) { try { hls.destroy(); } catch (_) {} hls = null; }
  const st = $('#pStage');
  if (st) {
    const oldV = st.querySelector('video');
    if (oldV) {
      try { oldV.pause(); oldV.removeAttribute('src'); oldV.load(); } catch (_) {}
    }
    st.innerHTML = '';
  }
}

function relayUrl(u, chNum) {
  if (!u || u.includes('/v1/hls?')) return u;
  const b64 = btoa(unescape(encodeURIComponent(u))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `${API}/v1/hls?t=${encodeURIComponent(token())}&n=${chNum || 0}&u=${b64}`;
}

function start(v, msg, sess) {
  if (!sess || sess.seq !== playSeq) return;
  if (sess.unmuteCleanup) { sess.unmuteCleanup(); sess.unmuteCleanup = null; }
  if (sess.unmuteTimer) { clearTimeout(sess.unmuteTimer); sess.unmuteTimer = 0; }
  v.play().catch((err) => {
    if (sess.seq !== playSeq) return;
    if (err && err.name === 'AbortError') {
      v.addEventListener('canplay', () => {
        if (sess.seq === playSeq && v.paused) start(v, msg, sess);
      }, { once: true });
      return;
    }
    v.muted = true;
    v.play().then(() => {
      if (sess.seq !== playSeq) return;
      msg.textContent = 'Touchez l’écran pour activer le son';
      const evs = ['touchend', 'click', 'pointerup'];
      const clear = () => { if (!v.muted && v.volume > 0 && msg.textContent.startsWith('Touchez l’écran')) msg.textContent = ''; };
      const cleanup = () => {
        evs.forEach((e) => $('#player').removeEventListener(e, un, true));
        v.removeEventListener('volumechange', clear);
        if (sess.unmuteTimer) { clearTimeout(sess.unmuteTimer); sess.unmuteTimer = 0; }
      };
      const un = () => {
        if (sess.seq !== playSeq) return cleanup();
        v.muted = false; if (!v.volume) v.volume = 1;
        if (v.paused) v.play().catch(() => {});
        msg.textContent = '';
        cleanup();
        sess.unmuteCleanup = null;
      };
      sess.unmuteCleanup = cleanup;
      evs.forEach((e) => $('#player').addEventListener(e, un, true));
      v.addEventListener('volumechange', clear);
      sess.unmuteTimer = setTimeout(() => {
        if (sess.seq === playSeq && msg.textContent.startsWith('Touchez l’écran')) msg.textContent = '';
      }, 6000);
    }).catch(() => {
      if (sess.seq === playSeq) msg.textContent = 'Touchez ▶ pour lancer la lecture.';
    });
  });
}

async function acanUrl(c) {
  const head = await fetchT(`${API}/v1/acan?n=${c.n}`, { cache: 'no-store' }, 9000)
    .then((r) => r.json()).catch(() => null);
  if (!head || !head.ok) return null;
  try {
    if (head.id) {
      const d = await fetchT(`https://tveapi.acan.group/myapiv2/directplayback/${head.id}/json?platform=web`, { cache: 'no-store' }, 9000)
        .then((r) => r.json()).catch(() => null);
      const exact = d && (d.web_url || d.android_url || '');
      if (exact) {
        const m0 = await fetchT(exact, { cache: 'no-store' }, 8000).then((r) => r.text()).catch(() => '');
        if (m0.includes('#EXTM3U') && !m0.includes('#EXT-X-STREAM-INF') && !m0.includes('#EXTINF')) return 'off';
        return exact;
      }
    }
    const api = await fetchT('https://tveapi.acan.group/myapiv2/directplayback/2/json?platform=web', { cache: 'no-store' }, 9000)
      .then((r) => r.json());
    const web = (api && api.web_url) || '';
    const mTok = web.match(/(?:wmsAuthSign|signature)=([^&]+)/);
    const tok = mTok ? mTok[1] : '';
    if (!tok) return null;
    const url = `https://live1.acangroup.org:1929/${head.path}?wmsAuthSign=${tok}`;
    const m = await fetchT(url, { cache: 'no-store' }, 8000).then((r) => r.text()).catch(() => '');
    if (m.includes('#EXTM3U') && !m.includes('#EXT-X-STREAM-INF') && !m.includes('#EXTINF')) return 'off';
    return url;
  } catch (e) { return null; }
}

async function streamUrl(c, silent) {
  const isAcan = c.k === 'acan' || (c.url || '').includes('/setane/live/acan/');
  if (isAcan) {
    const u = await acanUrl(c);
    if (u === 'off') { if (!silent) toast('Cette chaîne ne diffuse pas en ce moment'); return null; }
    if (!u) { if (!silent) toast('Chaîne indisponible, réessayez'); return null; }
    return { url: u, rawUrl: u, relay: false, isAcan: true };
  }
  let r, j = {};
  try {
    r = await fetchT(`${API}/v1/play?n=${c.n}&t=${encodeURIComponent(token())}`, { cache: 'no-store' }, 10000);
    j = await r.json().catch(() => ({}));
    if (r.status === 401 && (await renew())) {
      r = await fetchT(`${API}/v1/play?n=${c.n}&t=${encodeURIComponent(token())}`, { cache: 'no-store' }, 10000);
      j = await r.json().catch(() => ({}));
    }
  } catch (e) {
    if (!silent) toast('Réseau lent, nouvelle tentative…');
    return null;
  }
  if (r.status === 401) { localStorage.removeItem(KEY_TOK); showBlocked(true, 'Entrez à nouveau votre code d’accès.'); return null; }
  if (r.status === 402 && j.error === 'pay-per-view') { ppvAsk(c, j); return null; }
  if (!j.ok) { if (!silent) toast(j.error || 'Chaîne indisponible'); if (r.status === 403) showBlocked(true, j.error); return null; }
  const rawUrl = j.url;
  const useRelay = !!(j.relay || rawUrl.startsWith('http://'));
  return { url: useRelay ? relayUrl(rawUrl, c.n) : rawUrl, rawUrl, relay: useRelay, isAcan: false };
}

async function play(c, playlist, idx) {
  if (!c) return;
  if (playlist && playlist.length) {
    PLAY_LIST = playlist;
    PLAY_IDX = typeof idx === 'number' ? idx : Math.max(0, playlist.findIndex((x) => x.n === c.n));
  } else if (!PLAY_LIST.length) {
    PLAY_LIST = [c];
    PLAY_IDX = 0;
  }
  recent = [c.n, ...recent.filter((n) => n !== c.n)].slice(0, 30);
  localStorage.setItem(KEY_REC, JSON.stringify(recent));

  if (c.k === 'yt') {
    const w = window.open('', '_blank');
    const info = await streamUrl(c);
    if (info && info.url && w) w.location.href = info.url; else if (w) w.close();
    return;
  }

  const seq = ++playSeq;
  teardownPlayer();

  $('#pName').textContent = c.name;
  $('#pSub').textContent = shortGroup(c);
  const lg = $('#pLogo'), nm = $('#pNum');
  if (lg) {
    const th = themeArtFor(c);
    const src = th.lg || logoSrc(c);
    if (src) { lg.src = src; lg.style.display = ''; } else { lg.removeAttribute('src'); lg.style.display = 'none'; }
  }
  if (nm) nm.textContent = 'N° ' + c.n;
  $('#player').classList.add('on');
  CTL.show(true);
  const st = $('#pStage');
  const msg = $('#pMsg');
  msg.textContent = 'Chargement…';

  // Pré-création synchrone du <video> dans le geste utilisateur iOS (préserve l'autoplay audio).
  const v = c.k === 'dm' ? null : document.createElement('video');
  if (v) {
    v.playsInline = true;
    v.disablePictureInPicture = false;
    v.removeAttribute('disablepictureinpicture');
    v.setAttribute('playsinline', '');
    v.setAttribute('webkit-playsinline', '');
    v.setAttribute('x-webkit-airplay', 'allow');
    v.preload = 'auto';
    v.autoplay = true;
    v.controls = false;
    st.appendChild(v);
  }

  const sess = {
    seq, channel: c, v, url: '', rawUrl: '', usingRelay: false, isAcan: false, mode: '', tries: 0,
    mediaErrAt: 0, mediaErrCount: 0, hasPlayed: false,
    lastTime: -1, lastProgress: Date.now(), recovering: false,
    guardTimer: 0, retryTimer: 0, stallTimer: 0, unmuteTimer: 0, unmuteCleanup: null,
    triedHlsFallback: false, wasPlayingOnHide: false,
    retryNow: null,
  };
  playSession = sess;
  paintPlayerFav();

  const info = await streamUrl(c);
  if (seq !== playSeq || !$('#player').classList.contains('on')) return;
  if (!info || !info.url) { stop(); return; }
  sess.url = info.url;
  sess.rawUrl = info.rawUrl;
  sess.usingRelay = info.relay;
  sess.isAcan = info.isAcan;

  if (c.k === 'dm') {
    st.innerHTML = `<iframe src="${esc(info.url)}" allow="autoplay; fullscreen" allowfullscreen></iframe>`;
    msg.textContent = '';
    return;
  }

  const MAX_RETRIES = 6;
  const BACKOFF = [1200, 2500, 4500, 6500, 9000, 12000];
  const canNative = !!v.canPlayType('application/vnd.apple.mpegurl');
  const canHlsJs = !!(window.Hls && Hls.isSupported());

  const showFail = () => {
    if (seq !== playSeq) return;
    sess.recovering = false;
    msg.innerHTML = '<div>Cette chaîne ne répond pas pour le moment.</div><button type="button" class="pmsg-retry">Réessayer</button>';
    const btn = msg.querySelector('.pmsg-retry');
    if (btn) btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (seq === playSeq) play(c, PLAY_LIST, PLAY_IDX);
    });
  };

  const resetVideoEl = () => {
    try { v.pause(); v.removeAttribute('src'); v.load(); } catch (_) {}
  };

  const destroyHlsOnly = () => {
    if (hls) { try { hls.destroy(); } catch (_) {} hls = null; }
  };

  const tryRelaySwitch = () => {
    if (sess.usingRelay || sess.isAcan || !sess.rawUrl || !token()) return false;
    sess.usingRelay = true;
    sess.url = relayUrl(sess.rawUrl, c.n);
    sess.recovering = false;
    sess.lastProgress = Date.now();
    msg.textContent = 'Connexion via relais…';
    if (sess.mode === 'hls' && canHlsJs) mountHls(sess.url);
    else mountNative(sess.url);
    return true;
  };

  const reconnect = async (refreshUrl) => {
    if (seq !== playSeq || sess.recovering) return;
    if (sess.tries >= MAX_RETRIES) return showFail();
    sess.recovering = true;
    sess.tries++;
    const wait = BACKOFF[Math.min(sess.tries - 1, BACKOFF.length - 1)];
    msg.textContent = `Reconnexion… (${sess.tries}/${MAX_RETRIES})`;
    clearTimeout(sess.guardTimer);
    clearTimeout(sess.retryTimer);
    sess.retryTimer = setTimeout(async () => {
      if (seq !== playSeq || !$('#player').classList.contains('on')) return;
      let nextUrl = sess.url;
      if (refreshUrl) {
        const fresh = await streamUrl(c, true);
        if (seq !== playSeq || !$('#player').classList.contains('on')) return;
        if (fresh && fresh.url) {
          sess.rawUrl = fresh.rawUrl;
          sess.isAcan = fresh.isAcan;
          nextUrl = (sess.usingRelay && !fresh.isAcan) ? relayUrl(fresh.rawUrl, c.n) : fresh.url;
        }
      }
      sess.url = nextUrl;
      sess.recovering = false;
      sess.lastProgress = Date.now();
      if (sess.mode === 'hls' && canHlsJs) mountHls(nextUrl);
      else mountNative(nextUrl);
    }, wait);
  };

  sess.retryNow = () => {
    if (seq !== playSeq) return;
    sess.tries = 0;
    sess.recovering = false;
    clearTimeout(sess.retryTimer);
    reconnect(true);
  };

  const mountHls = (srcUrl) => {
    if (seq !== playSeq) return;
    if (!canHlsJs) return showFail();
    sess.mode = 'hls';
    clearTimeout(sess.guardTimer);
    destroyHlsOnly();
    resetVideoEl();
    hls = new Hls({
      enableWorker: true,
      lowLatencyMode: false,
      backBufferLength: 10,
      maxBufferLength: 15,
      maxMaxBufferLength: 30,
      maxBufferHole: 0.5,
      liveSyncDurationCount: 3,
      liveMaxLatencyDurationCount: 8,
      capLevelToPlayerSize: true,
      manifestLoadingTimeOut: 12000,
      manifestLoadingMaxRetry: 2,
      levelLoadingTimeOut: 12000,
      levelLoadingMaxRetry: 2,
      fragLoadingTimeOut: 15000,
      fragLoadingMaxRetry: 3,
    });
    hls.loadSource(srcUrl);
    hls.attachMedia(v);
    hls.on(Hls.Events.MANIFEST_PARSED, () => {
      if (seq !== playSeq) return;
      start(v, msg, sess);
    });
    hls.on(Hls.Events.ERROR, (_, d) => {
      if (seq !== playSeq || !d.fatal) return;
      if (d.type === Hls.ErrorTypes.MEDIA_ERROR) {
        const now = Date.now();
        if (now - sess.mediaErrAt > 15000) sess.mediaErrCount = 0;
        sess.mediaErrAt = now;
        sess.mediaErrCount++;
        if (sess.mediaErrCount === 1) return hls && hls.recoverMediaError();
        if (sess.mediaErrCount === 2) {
          if (hls) { hls.swapAudioCodec(); hls.recoverMediaError(); }
          return;
        }
        sess.mediaErrCount = 0;
        return reconnect(true);
      }
      if (d.type === Hls.ErrorTypes.NETWORK_ERROR) {
        const code = d.response && d.response.code;
        // CORS bloqué (code 0 ou absent) ou 403 Referer/UA : bascule immédiate sur le relais sécurisé /v1/hls
        if ((!code || code === 403) && tryRelaySwitch()) return;
        const authOrGone = code === 401 || code === 403 || code === 404 || code === 410;
        if (!authOrGone && sess.tries < 2 && hls) {
          sess.tries++;
          msg.textContent = `Reconnexion… (${sess.tries}/${MAX_RETRIES})`;
          clearTimeout(sess.retryTimer);
          sess.retryTimer = setTimeout(() => { if (seq === playSeq && hls) hls.startLoad(); }, 1400 * sess.tries);
          return;
        }
        return reconnect(true);
      }
      reconnect(true);
    });
  };

  const mountNative = (srcUrl) => {
    if (seq !== playSeq) return;
    sess.mode = 'native';
    destroyHlsOnly();
    clearTimeout(sess.guardTimer);
    if (v.getAttribute('src')) resetVideoEl();
    sess.lastProgress = Date.now();
    v.src = srcUrl;
    start(v, msg, sess);
    sess.guardTimer = setTimeout(() => {
      if (seq !== playSeq || sess.recovering) return;
      if (!v.currentTime && v.readyState < 2) {
        if (tryRelaySwitch()) return;
        if (canHlsJs && !sess.triedHlsFallback) {
          sess.triedHlsFallback = true;
          mountHls(sess.url);
        } else {
          reconnect(true);
        }
      }
    }, 9000);
  };

  v.addEventListener('playing', () => {
    if (seq !== playSeq) return;
    clearTimeout(sess.guardTimer);
    sess.hasPlayed = true;
    sess.recovering = false;
    sess.lastProgress = Date.now();
    if (!v.muted) msg.textContent = '';
    updateMediaSession(c, true);
  });

  v.addEventListener('pause', () => {
    if (seq !== playSeq) return;
    updateMediaSession(c, false);
  });

  v.addEventListener('enterpictureinpicture', () => { if (seq === playSeq) CTL.paint(); });
  v.addEventListener('leavepictureinpicture', () => {
    if (seq !== playSeq) return;
    CTL.paint();
    if ($('#player').classList.contains('on') && v.paused && !v.error) v.play().catch(() => {});
  });
  v.addEventListener('webkitpresentationmodechanged', () => {
    if (seq !== playSeq) return;
    CTL.paint();
    if (v.webkitPresentationMode === 'inline' && $('#player').classList.contains('on') && v.paused && !v.error) {
      setTimeout(() => { if (seq === playSeq && v.paused && !v.error) v.play().catch(() => {}); }, 200);
    }
  });

  v.addEventListener('timeupdate', () => {
    if (seq !== playSeq) return;
    if (v.currentTime !== sess.lastTime) {
      sess.lastTime = v.currentTime;
      sess.lastProgress = Date.now();
      if (sess.tries > 0 && v.currentTime > 1) sess.tries = 0;
    }
  });

  v.addEventListener('waiting', () => {
    if (seq !== playSeq || sess.recovering || v.paused) return;
    if (!msg.textContent) msg.textContent = 'Mise en mémoire tampon…';
  });

  v.addEventListener('error', () => {
    if (seq !== playSeq || sess.mode !== 'native') return;
    if (!sess.hasPlayed && tryRelaySwitch()) return;
    if (!sess.hasPlayed && canHlsJs && !sess.triedHlsFallback) {
      sess.triedHlsFallback = true;
      mountHls(sess.url);
    } else {
      reconnect(true);
    }
  });

  v.addEventListener('ended', () => {
    if (seq !== playSeq) return;
    reconnect(true);
  });

  v.addEventListener('webkitendfullscreen', () => {
    if (seq !== playSeq) return;
    CTL.show(true);
    setTimeout(() => {
      if (seq === playSeq && $('#player').classList.contains('on') && v.paused && !v.error) {
        v.play().catch(() => {});
      }
    }, 250);
  });

  // Chien de garde anti-gel : relance proprement si le flux direct reste figé > 14 s (ex. jeton ACAN expiré ou micro-coupure 4G/Wi-Fi).
  sess.stallTimer = setInterval(() => {
    const inPip = isPipActive(v);
    if (seq !== playSeq || sess.recovering || (document.hidden && !inPip) || v.paused) return;
    if (Date.now() - sess.lastProgress > 14000) reconnect(true);
  }, 4000);

  if (canNative) mountNative(info.url);
  else mountHls(info.url);
}

function isPipActive(v) {
  if (!v) return false;
  if (document.pictureInPictureElement === v) return true;
  if (v.webkitPresentationMode === 'picture-in-picture') return true;
  return false;
}

function updateMediaSession(c, playing) {
  if (!('mediaSession' in navigator) || !c) return;
  try {
    const th = themeArtFor(c);
    const art = th.lg || logoSrc(c) || 'icon-512.png';
    navigator.mediaSession.metadata = new MediaMetadata({
      title: c.name,
      artist: 'SETANE · ' + shortGroup(c),
      album: 'En direct',
      artwork: [{ src: art, sizes: '512x512', type: 'image/png' }],
    });
    navigator.mediaSession.playbackState = playing ? 'playing' : 'paused';
  } catch (_) {}
}

function stop() {
  playSeq++;
  const v = $('#pStage video');
  if (v && document.pictureInPictureElement === v && document.exitPictureInPicture) {
    document.exitPictureInPicture().catch(() => {});
  }
  if (v && v.webkitPresentationMode === 'picture-in-picture' && v.webkitSetPresentationMode) {
    try { v.webkitSetPresentationMode('inline'); } catch (_) {}
  }
  teardownPlayer();
  if ('mediaSession' in navigator) { try { navigator.mediaSession.playbackState = 'none'; } catch (_) {} }
  $('#pMsg').textContent = '';
  $('#player').classList.remove('on');
  if (tab === 'une') renderHome();
}

document.addEventListener('visibilitychange', () => {
  const s = playSession;
  if (!s || !s.v || !$('#player').classList.contains('on')) return;
  if (document.hidden) {
    s.wasPlayingOnHide = !s.v.paused;
    // Tente automatiquement la fenêtre flottante (PiP) quand le navigateur l'autorise à la sortie.
    if (s.wasPlayingOnHide && !isPipActive(s.v)) {
      if (s.v.webkitSupportsPresentationMode && s.v.webkitSupportsPresentationMode('picture-in-picture')) {
        try { s.v.webkitSetPresentationMode('picture-in-picture'); } catch (_) {}
      } else if (document.pictureInPictureEnabled && s.v.requestPictureInPicture) {
        s.v.requestPictureInPicture().catch(() => {});
      }
      // Maintient la lecture audio en arrière-plan si le navigateur tente de la suspendre.
      setTimeout(() => {
        if (playSession === s && document.hidden && s.wasPlayingOnHide && s.v.paused && !s.v.error) {
          s.v.play().catch(() => {});
        }
      }, 300);
    }
    return;
  }
  s.lastProgress = Date.now();
  if (s.wasPlayingOnHide) {
    const sk = s.v.seekable;
    if (sk && sk.length && (!isFinite(s.v.duration) || s.v.duration === 0)) {
      const edge = sk.end(sk.length - 1);
      if (edge - s.v.currentTime > 12) { try { s.v.currentTime = Math.max(sk.start(sk.length - 1), edge - 2); } catch (_) {} }
    }
    if (s.v.paused) s.v.play().catch(() => { if (s.retryNow) s.retryNow(); });
  }
});

/* ------------------------------------------------------------------ offres payantes & PPV */
let PPV = null;
async function openPay() {
  $('#pay').classList.add('on');
  if (!PPV) {
    try { PPV = await (await fetch('ppv.json', { cache: 'no-store' })).json(); } catch (e) { PPV = []; }
  }
  $('#payList').innerHTML = PPV.map((p) => `
    <div class="pcard">
      <div class="t"><div class="nm">${esc(p.n)}</div><div class="zn">${esc(p.zone)}</div></div>
      <div class="wh">${esc(p.what)}</div>
      <div class="pr">${esc(p.price)}</div>
      <a class="go" href="${esc(p.url)}" target="_blank" rel="noopener">PAYER · REGARDER</a>
    </div>`).join('') || '<div class="emptyTab"><b>Aucune offre</b></div>';
}

let ppvCur = null;
function ppvAsk(c, info) {
  ppvCur = c;
  $('#ppvLabel').textContent = (info.label || c.name) + ' — N° ' + c.n;
  $('#ppvPrice').textContent = (info.price ? info.price.toLocaleString('fr-FR') : '—') + ' F CFA';
  const wa = 'https://wa.me/' + String(info.whatsapp || '221772947958').replace(/\D/g, '') +
    '?text=' + encodeURIComponent('Code pour ' + (info.label || c.name) + ' (chaîne ' + c.n + ')');
  $('#ppvWa').href = wa;
  $('#ppvCode').value = '';
  $('#ppvErr').textContent = '';
  $('#ppv').classList.add('on');
  setTimeout(() => $('#ppvCode').focus(), 250);
}
async function ppvSend() {
  const code = ($('#ppvCode').value || '').replace(/\D/g, '');
  if (code.length !== 6) return ($('#ppvErr').textContent = 'Le code fait 6 chiffres.');
  $('#ppvGo').disabled = true;
  try {
    const r = await fetch(API + '/v1/ppv/unlock', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ deviceId: deviceId(), n: ppvCur.n, code }),
    });
    const j = await r.json();
    if (!j.ok) { $('#ppvErr').textContent = j.error || 'Code refusé.'; return; }
    $('#ppv').classList.remove('on');
    toast('Chaîne déverrouillée');
    play(ppvCur, PLAY_LIST, PLAY_IDX);
  } catch (e) {
    $('#ppvErr').textContent = 'Connexion impossible. Réessayez.';
  } finally { $('#ppvGo').disabled = false; }
}
$('#ppvGo').addEventListener('click', ppvSend);
$('#ppvClose').addEventListener('click', () => $('#ppv').classList.remove('on'));
$('#ppvCode').addEventListener('keydown', (e) => { if (e.key === 'Enter') ppvSend(); });

/* ------------------------------------------------------------------ commandes du lecteur */
const CTL = (() => {
  let hide = null;
  const el = () => $('#pCtl');
  const vid = () => $('#pStage video');
  const fmt = (t) => {
    if (!isFinite(t) || t < 0) t = 0;
    const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = Math.floor(t % 60);
    return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0');
  };
  function paint() {
    const v = vid(); if (!v) return;
    const live = !isFinite(v.duration) || v.duration === 0;
    $('#pBar').classList.toggle('live', live);
    $('#pLive').style.display = live ? 'inline-block' : 'none';
    $('#pDot').style.display = live ? 'none' : '';
    if (!live) {
      const k = v.currentTime / v.duration;
      $('#pFill').style.width = (k * 100).toFixed(2) + '%';
      $('#pDot').style.left = (k * 100).toFixed(2) + '%';
      $('#pTime').textContent = fmt(v.currentTime) + ' / ' + fmt(v.duration);
    } else {
      $('#pTime').textContent = fmt(v.currentTime);
    }
    const playing = !v.paused && !v.ended;
    const ic = $('#pPlay').firstElementChild;
    ic.className = 'ic ' + (playing ? 'ic-pause' : 'ic-play');
    $('#pPlay').setAttribute('aria-label', playing ? 'Pause' : 'Lecture');
    const cc = $('#pCC'); if (cc) cc.classList.toggle('off', !(v.textTracks && [...v.textTracks].some((t) => t.mode === 'showing')));
    const pipBtn = $('#pPip'); if (pipBtn) pipBtn.classList.toggle('on', isPipActive(v));
  }
  function show() {
    el().classList.remove('hide');
    clearTimeout(hide);
    hide = setTimeout(() => {
      const v = vid();
      if (v && !v.paused) el().classList.add('hide');
    }, 4200);
  }
  function toggle() {
    if (el().classList.contains('hide')) show(); else el().classList.add('hide');
  }
  function jump(sec) {
    const v = vid(); if (!v) return;
    let lo = 0, hi = isFinite(v.duration) && v.duration > 0 ? v.duration : v.currentTime + 3600;
    const sk = v.seekable;
    if (sk && sk.length) { lo = sk.start(sk.length - 1); hi = sk.end(sk.length - 1); }
    const target = Math.max(lo, Math.min(hi, v.currentTime + sec));
    if (Math.abs(target - v.currentTime) < 0.2) return toast(sec < 0 ? 'Déjà au début du direct' : 'Vous êtes au direct');
    v.currentTime = target;
    paint(); show();
  }
  function neighbour(stepDir) {
    if (!PLAY_LIST.length) return;
    const i = PLAY_IDX + stepDir;
    if (i < 0 || i >= PLAY_LIST.length) return toast(stepDir < 0 ? 'Début de la liste' : 'Fin de la liste');
    PLAY_IDX = i;
    play(PLAY_LIST[i], PLAY_LIST, i);
  }
  function full() {
    const p = $('#player'), v = vid();
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    } else if (p.requestFullscreen) {
      p.requestFullscreen();
    } else if (p.webkitRequestFullscreen) {
      p.webkitRequestFullscreen();
    } else if (v && v.webkitEnterFullscreen) {
      v.webkitEnterFullscreen();
    }
  }
  async function pip() {
    const v = vid(); if (!v) return;
    try {
      if (document.pictureInPictureElement === v && document.exitPictureInPicture) {
        await document.exitPictureInPicture();
        paint(); show();
        return;
      }
      if (v.webkitSupportsPresentationMode && v.webkitSupportsPresentationMode('picture-in-picture')) {
        v.webkitSetPresentationMode(v.webkitPresentationMode === 'picture-in-picture' ? 'inline' : 'picture-in-picture');
        paint(); show();
        return;
      }
      if (document.pictureInPictureEnabled && v.requestPictureInPicture) {
        if (v.readyState < 1) { toast('Attends le démarrage de la vidéo'); return; }
        await v.requestPictureInPicture();
        paint(); show();
        return;
      }
      // Sur iPhone Safari : passer en plein écran natif puis quitter Safari déclenche la fenêtre flottante iOS.
      if (v.webkitEnterFullscreen) {
        v.webkitEnterFullscreen();
        toast('Quitte Safari depuis le plein écran pour la fenêtre flottante');
        return;
      }
      toast('Fenêtre flottante non prise en charge par ce navigateur');
    } catch (_) {
      toast('Lance d’abord la lecture puis appuie sur Fenêtre flottante');
    }
  }
  function subs() {
    const v = vid(); if (!v || !v.textTracks || !v.textTracks.length) return toast('Pas de sous-titres sur cette chaîne');
    const any = [...v.textTracks].some((t) => t.mode === 'showing');
    [...v.textTracks].forEach((t) => { t.mode = any ? 'disabled' : 'showing'; });
    toast(any ? 'Sous-titres désactivés' : 'Sous-titres activés');
    paint(); show();
  }
  function bind() {
    if (bind.done) return; bind.done = true;
    $('#pPlay').addEventListener('click', (e) => { e.stopPropagation(); const v = vid(); if (!v) return;
      if ((v.error || v.readyState === 0) && playSession && playSession.retryNow) { playSession.retryNow(); show(); return; }
      if (v.paused) v.play().catch(() => { if (playSession && playSession.retryNow) playSession.retryNow(); }); else v.pause(); show(); });
    $('#pBack').addEventListener('click', (e) => { e.stopPropagation(); jump(-10); });
    $('#pFwd').addEventListener('click', (e) => { e.stopPropagation(); jump(10); });
    $('#pPrev').addEventListener('click', (e) => { e.stopPropagation(); neighbour(-1); });
    $('#pNext').addEventListener('click', (e) => { e.stopPropagation(); neighbour(1); });
    $('#pFull').addEventListener('click', (e) => { e.stopPropagation(); full(); });
    $('#pPip').addEventListener('click', (e) => { e.stopPropagation(); pip(); });
    $('#pCC').addEventListener('click', (e) => { e.stopPropagation(); subs(); });
    if ('mediaSession' in navigator) {
      try {
        navigator.mediaSession.setActionHandler('play', () => { const v = vid(); if (v) v.play().catch(() => {}); });
        navigator.mediaSession.setActionHandler('pause', () => { const v = vid(); if (v) v.pause(); });
        navigator.mediaSession.setActionHandler('previoustrack', () => neighbour(-1));
        navigator.mediaSession.setActionHandler('nexttrack', () => neighbour(1));
        navigator.mediaSession.setActionHandler('seekbackward', () => jump(-10));
        navigator.mediaSession.setActionHandler('seekforward', () => jump(10));
      } catch (_) {}
    }
    $('#pBar').addEventListener('click', (e) => {
      e.stopPropagation();
      const v = vid(); if (!v || !isFinite(v.duration) || !v.duration) return;
      const r = e.currentTarget.getBoundingClientRect();
      v.currentTime = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * v.duration;
      paint(); show();
    });
    $('#pStage').addEventListener('click', (e) => { e.stopPropagation(); toggle(); });
    el().addEventListener('click', (e) => e.stopPropagation());
    setInterval(() => { if ($('#player').classList.contains('on')) paint(); }, 500);
  }
  return { show, toggle, paint, bind };
})();
CTL.bind();
$('#player').addEventListener('click', () => CTL.toggle());

/* ------------------------------------------------------------------ fiche & recherche */
function fiche(c) {
  if (!c) return;
  const th = themeArtFor(c);
  const src = th.lg || logoSrc(c);
  $('#fLogo').innerHTML = src ? `<img src="${esc(src)}" alt="" referrerpolicy="no-referrer">` : `<span style="color:var(--gold);font-family:Bebas;font-size:20px">${esc(c.name.slice(0, 3))}</span>`;
  $('#fName').textContent = c.name;
  $('#fSub').textContent = `N° ${c.n} · en direct`;
  const paintStar = () => {
    const on = favs.has(c.n);
    $('#fStar').classList.toggle('on', on);
    $('#fStar .ic').className = 'ic ' + (on ? 'ic-star-fill' : 'ic-star');
    const rows = [
      ['Groupe', shortGroup(c)],
      ['Pays', c.pays || '—'],
      ['Thème', c.cat || '—'],
      ['Diffusion', kind(c) === 'Direct 24/7' ? 'Flux en direct, 24 h/24' : 'Direct officiel de la chaîne'],
      ['Ma liste', on ? 'Oui ★' : 'Non'],
    ];
    $('#fRows').innerHTML = rows.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('');
  };
  paintStar();
  $('#fStar').onclick = () => {
    toggleFav(c.n);
    paintStar();
  };
  $('#fWatch').onclick = () => { $('#fiche').classList.remove('on'); play(c, [c], 0); };
  $('#fiche').classList.add('on');
}

function openSearch() {
  closePanels();
  $('#search').classList.add('on');
  setDock(1);
  $('#q').value = '';
  doSearch('');
  setTimeout(() => $('#q').focus(), 60);
}
function doSearch(q) {
  q = lc(q).normalize('NFD').replace(/\p{M}+/gu, '').trim();
  const norm = (s) => lc(s).normalize('NFD').replace(/\p{M}+/gu, '');
  let res;
  if (!q) res = recent.map((n) => CH.find((c) => c.n === n)).filter(Boolean).concat(CH.filter(isSen)).slice(0, 40);
  else if (/^\d+$/.test(q)) res = CH.filter((c) => String(c.n).startsWith(q)).slice(0, 60);
  else res = CH.filter((c) => norm(c.name).includes(q) || norm(c.pays).includes(q) || norm(c.cat).includes(q) || norm(c.group).includes(q))
    .sort((a, b) => (norm(b.name).startsWith(q) - norm(a.name).startsWith(q)) || frRank(a) - frRank(b)).slice(0, 80);
  $('#qList').innerHTML = res.length ? uniq(res).map((c) => {
    const th = themeArtFor(c);
    const src = th.lg || logoSrc(c);
    const isFav = favs.has(c.n);
    return `<div class="qrow" role="button" tabindex="0" data-n="${c.n}">
      <span class="ql ${src ? '' : 'noimg'}">${src ? `<img loading="lazy" src="${esc(src)}" alt="" referrerpolicy="no-referrer">` : esc(c.name.slice(0, 2))}</span>
      <span><b>${esc(c.name)}</b><span>N° ${c.n} · ${esc(shortGroup(c))}</span></span>
      <button class="qfav ${isFav ? 'on' : ''}" type="button" data-fav="${c.n}" aria-label="${isFav ? 'Retirer des favoris' : 'Ajouter aux favoris'}"><svg><use href="#${isFav ? 'i-heart-f' : 'i-heart'}"/></svg></button></div>`;
  }).join('') : '<div class="emptyTab"><div><b>Aucun résultat</b>Essayez un autre nom ou un pays.</div></div>';
}

/* ------------------------------------------------------------------ gestes du carrousel Deck */
(() => {
  const deckEl = $('#deck');
  let downX = 0, downY = 0, startP = 0, downT = 0, dragging = false, pointerId = null;
  deckEl.addEventListener('pointerdown', (e) => {
    if (e.button && e.button !== 0) return;
    pointerId = e.pointerId;
    downX = e.clientX; downY = e.clientY; startP = deckPos; downT = Date.now(); dragging = false;
  });
  deckEl.addEventListener('pointermove', (e) => {
    if (pointerId !== e.pointerId) return;
    const dx = e.clientX - downX, dy = e.clientY - downY;
    if (!dragging && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) {
      dragging = true;
      deckEl.classList.add('dragging');
      try { deckEl.setPointerCapture(pointerId); } catch (_) {}
    }
    if (dragging) {
      const cardW = deckEl.children[0] ? deckEl.children[0].offsetWidth || 195 : 195;
      layoutDeck(startP - dx / (cardW * 0.9));
    }
  });
  const endDrag = (e) => {
    if (pointerId !== e.pointerId) return;
    const dx = e.clientX - downX;
    const dt = Date.now() - downT;
    deckEl.classList.remove('dragging');
    pointerId = null;
    if (dragging) {
      let target = Math.round(deckPos);
      if (Math.abs(dx) > 22 && dt < 340 && target === Math.round(startP)) target += dx < 0 ? 1 : -1;
      goDeck(target);
      dragging = false;
      return;
    }
    const card = e.target.closest('[data-deck]');
    if (!card) return;
    const i = +card.dataset.deck;
    if (i === deckIdx) openTab(DECK[i].key);
    else goDeck(i);
  };
  deckEl.addEventListener('pointerup', endDrag);
  deckEl.addEventListener('pointercancel', () => { deckEl.classList.remove('dragging'); pointerId = null; dragging = false; goDeck(Math.round(deckPos)); });
})();

/* ------------------------------------------------------------------ événements généraux */
$('#tabs').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-t]');
  if (b) openTab(b.dataset.t);
});

$('#dock').addEventListener('click', (e) => {
  const b = e.target.closest('.dock-btn');
  if (!b) return;
  const k = +b.dataset.dock;
  if (k === 0) openTab('une');
  else if (k === 1) openSearch();
  else if (k === 2) openTab('fav');
  else if (k === 3) openCategories();
  else openSettings();
});

document.addEventListener('click', (e) => {
  const favBtn = e.target.closest('[data-fav]');
  if (favBtn) {
    e.stopPropagation();
    toggleFav(+favBtn.dataset.fav);
    return;
  }
  const fBtn = e.target.closest('[data-fiche]');
  if (fBtn) {
    e.stopPropagation();
    const ch = CH.find((x) => x.n === +fBtn.dataset.fiche);
    if (ch) fiche(ch);
    return;
  }
  const playCard = e.target.closest('[data-play]');
  if (playCard) {
    const ch = CH.find((x) => x.n === +playCard.dataset.play);
    if (!ch) return;
    const lk = playCard.dataset.list;
    const list = lk === 'tab' ? LIST : (HOME_LISTS[lk] || [ch]);
    play(ch, list, +playCard.dataset.idx);
    return;
  }
  const openCats = e.target.closest('[data-open-cats]');
  if (openCats) { openCategories(); return; }
  const gotoTab = e.target.closest('[data-goto-tab]');
  if (gotoTab) { openTab(gotoTab.dataset.gotoTab); return; }
  const catCard = e.target.closest('[data-cat-open]');
  if (catCard) { openTab(catCard.dataset.catOpen); return; }
  const setBtn = e.target.closest('[data-set]');
  if (setBtn) {
    const act = setBtn.dataset.set;
    closePanels();
    if (act === 'refresh') { toast('Actualisation…'); loadCatalog(); }
    else if (act === 'search') openSearch();
    else if (act === 'fav') openTab('fav');
    else if (act === 'pay') openPay();
    else if (act === 'install') openInstallSheet(true);
    else if (act === 'code') showBlocked(true, '');
  }
});

$('#tabPlayFirst').addEventListener('click', () => { if (LIST.length) play(LIST[0], LIST, 0); });
$('#tabMore').addEventListener('click', appendTabBatch);
$('#appMain').addEventListener('scroll', () => {
  if ($('#tabView').hidden || tabShown >= LIST.length) return;
  const m = $('#appMain');
  if (m.scrollTop + m.clientHeight > m.scrollHeight - 420) appendTabBatch();
}, { passive: true });

$('#catsClose').addEventListener('click', () => { closePanels(); setDock(tab === 'une' ? 0 : tab === 'fav' ? 2 : -1); });
$('#settingsClose').addEventListener('click', () => { closePanels(); setDock(tab === 'une' ? 0 : tab === 'fav' ? 2 : -1); });
$('#q').addEventListener('input', (e) => doSearch(e.target.value));
$('#qClose').addEventListener('click', () => { $('#search').classList.remove('on'); setDock(tab === 'une' ? 0 : tab === 'fav' ? 2 : -1); });
$('#qList').addEventListener('click', (e) => {
  if (e.target.closest('[data-fav]')) return;
  const r = e.target.closest('.qrow'); if (!r) return;
  const c = CH.find((x) => x.n === +r.dataset.n);
  $('#search').classList.remove('on');
  play(c, [c], 0);
});
$('#fClose').addEventListener('click', () => $('#fiche').classList.remove('on'));
$('#fiche').addEventListener('click', (e) => { if (e.target.id === 'fiche') $('#fiche').classList.remove('on'); });
$('#pClose').addEventListener('click', stop);
$('#pFav').addEventListener('click', (e) => {
  e.stopPropagation();
  if (playSession && playSession.channel) toggleFav(playSession.channel.n);
});
$('#payClose').addEventListener('click', () => { $('#pay').classList.remove('on'); setDock(tab === 'une' ? 0 : tab === 'fav' ? 2 : -1); });
$('#btnCode').addEventListener('click', submitCode);
$('#code').addEventListener('input', () => {
  if ($('#otpWrap')) $('#otpWrap').classList.remove('err');
  $('#codeErr').textContent = '';
  syncOtpSlots();
  if (($('#code').value || '').replace(/\D/g, '').length === 6) submitCode();
});
$('#code').addEventListener('focus', syncOtpSlots);
$('#code').addEventListener('blur', syncOtpSlots);
$('#code').addEventListener('keydown', (e) => { if (e.key === 'Enter') submitCode(); });
if ($('#otpWrap')) $('#otpWrap').addEventListener('click', () => { $('#code').focus(); syncOtpSlots(); });

if ($('#tvHeroPlay')) {
  $('#tvHeroPlay').addEventListener('click', () => {
    if (!TV_HERO_STATE) return;
    const list = HOME_LISTS[TV_HERO_STATE.listKey] || [TV_HERO_STATE.c];
    openPlayer(list, TV_HERO_STATE.idx || 0);
  });
}
if ($('#tvHeroFav')) {
  $('#tvHeroFav').addEventListener('click', () => {
    if (!TV_HERO_STATE || !TV_HERO_STATE.c) return;
    toggleFav(TV_HERO_STATE.c.n);
    setTvHero(TV_HERO_STATE.c, $('#tvHeroKicker')?.textContent?.replace(/^EN DIRECT · /, '') || '', TV_HERO_STATE.listKey, TV_HERO_STATE.idx);
  });
}
const previewHomeCard = (target) => {
  if (window.innerWidth < 900) return;
  const card = target && target.closest ? target.closest('#homeRows .scard[data-list]') : null;
  if (!card) return;
  const listKey = card.dataset.list;
  const idx = Number(card.dataset.idx);
  const arr = HOME_LISTS[listKey];
  if (!arr || !arr[idx]) return;
  const rowTitle = card.closest('.hrow')?.querySelector('h2')?.textContent || '';
  setTvHero(arr[idx], rowTitle, listKey, idx);
};
$('#homeRows').addEventListener('mouseover', (e) => previewHomeCard(e.target));
$('#homeRows').addEventListener('focusin', (e) => previewHomeCard(e.target));

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if ($('#player').classList.contains('on')) return stop();
    if ($('#instSheet') && $('#instSheet').classList.contains('on')) return closeInstallSheet();
    if ($('#fiche').classList.contains('on')) return $('#fiche').classList.remove('on');
    closePanels();
    setDock(tab === 'une' ? 0 : tab === 'fav' ? 2 : -1);
    return;
  }
  if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
  if (tab === 'une' && !$('#catsPanel').classList.contains('on') && !$('#settingsPanel').classList.contains('on') && !$('#search').classList.contains('on')) {
    if (e.key === 'ArrowRight') { goDeck(deckIdx + 1); }
    else if (e.key === 'ArrowLeft') { goDeck(deckIdx - 1); }
    else if (e.key === 'Enter' && document.activeElement === $('#deck')) { openTab(DECK[deckIdx].key); }
  }
});

window.addEventListener('resize', () => {
  setDock(dockActive);
  if (tab === 'une' && $('#deck').children.length) layoutDeck(deckIdx);
});

/* ------------------------------------------------------------------ installation iOS / PWA (façon drc.sn/app) */
let deferredInstallPrompt = null;
const isStandaloneApp = () =>
  matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOSDevice = () =>
  (/iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) && !window.MSStream;
const isIOSSafari = () =>
  isIOSDevice() && !/CriOS|FxiOS|EdgiOS|OPiOS|GSA|FBAN|FBAV|Instagram|WhatsApp|Line\/|Snapchat|TikTok/i.test(navigator.userAgent);
const isAndroidDevice = () => /Android/i.test(navigator.userAgent);

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  renderInstallBanner();
});
window.addEventListener('appinstalled', () => {
  localStorage.setItem('setane_inst_done', '1');
  const b = $('#inst'); if (b) b.remove();
  closeInstallSheet();
  toast('SETANE est installée');
});

function closeInstallSheet() {
  const sh = $('#instSheet');
  if (!sh) return;
  sh.classList.remove('on');
  sh.setAttribute('aria-hidden', 'true');
}

async function triggerInstall() {
  if (isStandaloneApp()) { toast('SETANE est déjà installée'); return; }
  if (!isIOSDevice() && deferredInstallPrompt) {
    try {
      deferredInstallPrompt.prompt();
      const res = await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      if (res && res.outcome === 'accepted') {
        localStorage.setItem('setane_inst_done', '1');
        const b = $('#inst'); if (b) b.remove();
        closeInstallSheet();
        toast('SETANE est installée');
        return;
      }
    } catch (_) { deferredInstallPrompt = null; }
  }
  openInstallSheet(true);
}

function openInstallSheet(force) {
  if (isStandaloneApp()) return;
  if (!force && (localStorage.getItem('setane_inst_done') === '1' || localStorage.getItem('setane_inst_sheet_off') === '1')) return;
  let sh = $('#instSheet');
  if (sh) sh.remove();
  const ios = isIOSDevice();
  const safari = isIOSSafari();
  const iosChrome = ios && /CriOS/i.test(navigator.userAgent);
  const inAppBrowser = ios && !safari && !iosChrome;
  const android = isAndroidDevice();
  const shareBadge = '<span class="inst-step-ic"><svg viewBox="0 0 24 24"><path d="M12 2 7.5 6.5 9 8l2-2V15h2V6l2 2 1.5-1.5L12 2ZM5 12v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8h-2v7H7v-7H5Z"/></svg></span>';
  const plusBadge = '<span class="inst-step-ic"><svg viewBox="0 0 24 24"><path d="M19 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2Zm0 16H5V5h14v14Zm-8-2h2v-4h4v-2h-4V7h-2v4H7v2h4v4Z"/></svg></span>';
  const dlSvg = '<svg viewBox="0 0 24 24"><path d="M11 3h2v9.2l3.3-3.3 1.4 1.4L12 16.9l-5.7-5.6 1.4-1.4 3.3 3.3V3ZM5 18h14v2H5v-2Z"/></svg>';
  const arrowDownSvg = '<svg viewBox="0 0 24 24"><path d="M11 4h2v12.2l4.1-4.1 1.4 1.4L12 20l-6.5-6.5 1.4-1.4 4.1 4.1V4Z"/></svg>';

  let body = '';
  if (ios) {
    body = `
      <div class="inst-head">
        <img class="inst-logo" src="icon-180.png" alt="SETANE">
        <div>
          <p class="inst-kicker">Installer sur iPhone / iPad</p>
          <h2>Ajoutez SETANE en 2 gestes.</h2>
        </div>
      </div>
      <div class="inst-badge-no-settings">✓ Sans aller dans Réglages · Sans code iPhone</div>
      ${inAppBrowser
        ? `<div class="inst-warn">Vous êtes dans une appli (WhatsApp, Instagram…). Ouvrez d’abord ce lien dans <b>Safari</b> pour ajouter l’icône en 2 gestes.</div>
           <button type="button" class="inst-cta" id="instCopy">Copier le lien pour Safari</button>
           <p class="inst-or">puis dans Safari :</p>`
        : ''}
      <ol class="inst-steps">
        <li><span>1</span><div>Touchez le bouton <b>Partager</b> ${shareBadge} ${iosChrome ? 'en haut à droite de Chrome' : 'juste en bas au centre de Safari'}.</div></li>
        <li><span>2</span><div>Faites défiler, touchez <b>Sur l’écran d’accueil</b> ${plusBadge} puis <b>Ajouter</b>.</div></li>
      </ol>
      <button type="button" class="inst-ok${inAppBrowser ? '' : ' primary'}" id="instOk">J’ai compris</button>
      <button type="button" class="inst-no" id="instNo">Ne plus afficher</button>
      ${safari ? `<div class="inst-pointer"><span>Bouton Partager juste ici</span>${arrowDownSvg}</div>` : '<p class="inst-note">L’icône SETANE s’ouvre ensuite en plein écran, comme une vraie application.</p>'}`;
  } else {
    body = `
      <div class="inst-head">
        <img class="inst-logo" src="icon-180.png" alt="SETANE">
        <div>
          <p class="inst-kicker">${android ? 'Installer sur Android' : 'Installer l’application'}</p>
          <h2>Ajoutez SETANE à votre écran d’accueil.</h2>
        </div>
      </div>
      <p class="inst-lead">${deferredInstallPrompt
        ? 'Installez l’application en un geste pour un accès direct en plein écran.'
        : 'Ajoutez SETANE sur votre écran d’accueil en trois gestes depuis le menu du navigateur.'}</p>
      ${deferredInstallPrompt
        ? `<button type="button" class="inst-cta" id="instNative">${dlSvg}Installer l’application</button><p class="inst-or">ou depuis le menu du navigateur :</p>`
        : (android ? `<a class="inst-cta" href="https://setane.ot404.com/SETANE-3.8.70.apk">${dlSvg}Télécharger l’app Android (APK)</a><p class="inst-or">ou la version web depuis Chrome :</p>` : '')}
      <ol class="inst-steps">
        <li><span>1</span><div>Ouvrez SETANE dans <b>Chrome</b>.</div></li>
        <li><span>2</span><div>Touchez le menu <b>⋮</b> en haut à droite.</div></li>
        <li><span>3</span><div>Choisissez <b>Installer l’application</b> ou <b>Ajouter à l’écran d’accueil</b>.</div></li>
      </ol>
      <button type="button" class="inst-ok${(!deferredInstallPrompt && !android) ? ' primary' : ''}" id="instOk">J’ai compris</button>
      <button type="button" class="inst-no" id="instNo">Ne plus afficher</button>
      <p class="inst-note">L’app s’ouvrira en plein écran et se mettra à jour automatiquement.</p>`;
  }

  sh = document.createElement('div');
  sh.id = 'instSheet';
  sh.className = 'inst-sheet on';
  sh.setAttribute('aria-hidden', 'false');
  sh.innerHTML = `<div class="inst-card"><button type="button" class="inst-close" id="instClose" aria-label="Fermer">×</button>${body}</div>`;
  document.body.appendChild(sh);

  sh.addEventListener('click', (e) => { if (e.target === sh) closeInstallSheet(); });
  $('#instClose').onclick = closeInstallSheet;
  $('#instOk').onclick = closeInstallSheet;
  $('#instNo').onclick = () => {
    localStorage.setItem('setane_inst_sheet_off', '1');
    closeInstallSheet();
  };
  const nat = $('#instNative');
  if (nat) nat.onclick = triggerInstall;
  const cp = $('#instCopy');
  if (cp) cp.onclick = async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      cp.textContent = 'Lien copié ✓ — collez-le dans Safari';
      toast('Lien copié');
    } catch (_) {
      toast('Copiez l’adresse en haut de l’écran');
    }
  };
}

function renderInstallBanner() {
  const existing = $('#inst');
  if (isStandaloneApp() || localStorage.getItem('setane_inst_done') === '1') {
    if (existing) existing.remove();
    return;
  }
  const dismissedUntil = Number(localStorage.getItem('setane_inst_dismissed') || 0);
  if (dismissedUntil > Date.now() || localStorage.getItem('setane_inst_off') === '1') return;
  if (existing) return;
  const ios = isIOSDevice();
  const el = document.createElement('div');
  el.id = 'inst';
  el.innerHTML = `<img src="icon-180.png" alt="">
    <div class="inst-txt"><b>Installer l’app SETANE</b>
    <span>${ios ? 'iPhone/iPad · plein écran' : 'Accès rapide en plein écran'}</span></div>
    <button type="button" class="go" id="instGo">Installer</button>
    <button type="button" class="inst-x" id="instX" aria-label="Fermer">×</button>`;
  document.body.appendChild(el);
  $('#instGo').onclick = triggerInstall;
  $('#instX').onclick = () => {
    el.remove();
    localStorage.setItem('setane_inst_dismissed', String(Date.now() + 7 * 86400000));
  };
}

function installSheet() {
  renderInstallBanner();
  if (!isStandaloneApp()) {
    setTimeout(() => {
      if (!$('#player').classList.contains('on')) openInstallSheet(false);
    }, 4200);
  }
}
window.showInstall = () => openInstallSheet(true);

/* ----------------------------------------------------- ouverture façon Kya Madd */
function runBootAnimation() {
  const el = $('#boot');
  if (!el) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    el.remove();
    return;
  }
  let started = false;
  let exiting = false;
  let outTimer = 0;
  let endTimer = 0;

  const finish = () => {
    clearTimeout(outTimer);
    clearTimeout(endTimer);
    el.classList.add('done');
    el.remove();
  };
  const exitNow = () => {
    if (exiting) return;
    exiting = true;
    clearTimeout(outTimer);
    el.classList.add('out');
    endTimer = setTimeout(finish, 960);
  };
  const go = () => {
    if (started) return;
    started = true;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      el.classList.add('go');
      outTimer = setTimeout(exitNow, 2050);
    }));
  };

  el.addEventListener('click', exitNow, { once: true });
  const img = el.querySelector('.bt-logo img');
  if (img && typeof img.decode === 'function') {
    Promise.race([img.decode().catch(() => {}), new Promise((r) => setTimeout(r, 450))]).then(go);
  } else {
    go();
  }
}

/* ------------------------------------------------------------------ démarrage */
runBootAnimation();
const isLocalPreview = location.hostname === '127.0.0.1' || location.hostname === 'localhost';
if (navigator.webdriver && !isLocalPreview) {
  document.body.innerHTML = '<p style="padding:40px;text-align:center;color:#9A927F">Accès réservé à l’application SETANE.</p>';
  throw new Error('auto');
}
if (isLocalPreview && location.search.includes('demo=1')) loadCatalog();
else if (token()) loadCatalog();
else renew().then((ok) => (ok ? loadCatalog() : showBlocked(true)));
installSheet();
if ('serviceWorker' in navigator && !isLocalPreview) navigator.serviceWorker.register('sw.js').catch(() => {});
