// ===== YOUR OWN PICTURES =====
// To use your own picture, upload it to the "pics" folder of the repo and put its file name here,
// for example  tycoon: 'pics/banker.png'.  Leave '' to keep the drawn picture.
const PICS = {
  wage: '',        // 1 Coin
  handout: '',     // Medium Wage
  tycoon: '',      // Tycoon card + Interest
  smuggler: '',    // Sori card + Give Me That Shit
  hitman: '',      // Hitman card + Eliminate
  bodyguard: '',   // Bodyguard card
  fixer: '',       // Exchange card + Swap
  takedown: '',    // DIE
};
// ===== Character pictures (inline SVG, original cartoon art) =====
const SKIN = '#e9b48a', INK = '#1c1a22';
const head = (extra = '') => `<rect x="44" y="56" width="12" height="10" fill="${SKIN}"/><circle cx="50" cy="40" r="19" fill="${SKIN}"/>${extra}`;
const body = (suit, extra = '') => `<path d="M14 100 Q14 66 50 63 Q86 66 86 100Z" fill="${suit}"/>${extra}`;
const eyes = (y = 40) => `<circle cx="43" cy="${y}" r="2.3" fill="${INK}"/><circle cx="57" cy="${y}" r="2.3" fill="${INK}"/>`;
const smile = `<path d="M43 49 Q50 54 57 49" stroke="${INK}" stroke-width="2" fill="none" stroke-linecap="round"/>`;
const flat = `<path d="M44 50 H56" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`;
const frown = `<path d="M44 51 Q50 47 56 51" stroke="${INK}" stroke-width="2" fill="none" stroke-linecap="round"/>`;
const coin = (x, y, r = 6) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#f3c34b" stroke="#a87a12" stroke-width="1.5"/><text x="${x}" y="${y + r * 0.45}" font-size="${r * 1.3}" text-anchor="middle" font-weight="900" fill="#a87a12" font-family="Arial">$</text>`;

const ART = {
  // Interest / Tycoon: banker with top hat, monocle, bow tie
  tycoon: body('#4b2a6b', `<path d="M42 66 L50 74 L58 66" fill="#fff"/><path d="M44 70 L50 73 L44 76Z M56 70 L50 73 L56 76Z" fill="#e8b84a"/>${coin(74, 86, 8)}`) +
    head(`<rect x="34" y="12" width="32" height="14" rx="2" fill="${INK}"/><rect x="28" y="24" width="44" height="5" rx="2" fill="${INK}"/><rect x="34" y="20" width="32" height="3" fill="#e8b84a"/>` +
      eyes() + `<circle cx="57" cy="40" r="5" fill="none" stroke="#e8b84a" stroke-width="1.6"/><path d="M62 42 Q66 52 64 58" stroke="#e8b84a" stroke-width="1" fill="none"/>` +
      `<path d="M41 47 Q45 44 50 47 Q55 44 59 47" stroke="#5a3b22" stroke-width="3" fill="none" stroke-linecap="round"/>` + smile),
  // Eliminate / Hitman: bald, black suit, red tie, earpiece
  hitman: body('#16151b', `<path d="M42 66 L50 74 L58 66" fill="#fff"/><path d="M48 70 L52 70 L54 90 L50 95 L46 90Z" fill="#c0392b"/>`) +
    head(`<path d="M33 34 Q50 16 67 34" fill="#f5c9a3" opacity=".5"/>` +
      `<path d="M38 36 L47 38 M62 36 L53 38" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>` + eyes(41) + flat +
      `<path d="M69 42 q4 2 2 8" stroke="#333" stroke-width="2" fill="none"/>`),
  // Bodyguard: crew cut, sunglasses, earpiece, navy suit
  bodyguard: body('#1d3557', `<path d="M42 66 L50 74 L58 66" fill="#fff"/><rect x="48" y="70" width="4" height="22" fill="#0b1626"/>`) +
    head(`<path d="M31 36 Q32 18 50 18 Q68 18 69 36 Q60 27 50 27 Q40 27 31 36Z" fill="#3b2a1a"/>` +
      `<rect x="36" y="36" width="12" height="7" rx="3" fill="${INK}"/><rect x="52" y="36" width="12" height="7" rx="3" fill="${INK}"/><rect x="47" y="38" width="6" height="2" fill="${INK}"/>` + flat +
      `<path d="M69 40 q5 4 0 12" stroke="#bbb" stroke-width="1.8" fill="none"/>`),
  // Give Me That Shit / Sori: masked robber with beanie, striped shirt, money sack
  smuggler: body('#ddd', `<path d="M14 100 Q14 66 50 63 Q86 66 86 100Z" fill="url(#stripes)"/>` +
      `<path d="M66 72 Q78 66 84 80 Q88 96 72 98 Q60 98 62 84 Q62 76 66 72Z" fill="#b08a55"/><path d="M66 72 Q72 68 76 72" stroke="#7a5a2e" stroke-width="2" fill="none"/>${coin(73, 87, 6)}`) +
    head(`<path d="M31 34 Q31 16 50 16 Q69 16 69 34Z" fill="#2b2b2b"/><rect x="30" y="30" width="40" height="6" rx="3" fill="#444"/>` +
      `<path d="M31 37 H69 V45 Q50 49 31 45Z" fill="${INK}"/><ellipse cx="43" cy="41" rx="4" ry="3" fill="#fff"/><ellipse cx="57" cy="41" rx="4" ry="3" fill="#fff"/>` +
      `<circle cx="43" cy="41" r="1.8" fill="${INK}"/><circle cx="57" cy="41" r="1.8" fill="${INK}"/><path d="M44 51 Q50 55 57 50" stroke="${INK}" stroke-width="2" fill="none" stroke-linecap="round"/>`),
  // Exchange: joker / jester holding two cards
  fixer: body('#7b1fa2', `<path d="M14 100 Q14 66 50 63 L50 100Z" fill="#2e7d32"/><path d="M36 66 L44 72 L50 66 L56 72 L64 66 L60 76 L40 76Z" fill="#f3c34b"/>` +
      `<g transform="rotate(-14 24 80)"><rect x="14" y="68" width="16" height="22" rx="2" fill="#fff" stroke="${INK}"/><path d="M22 85 L16.5 79.5 A3.2 3.2 0 0 1 22 75.5 A3.2 3.2 0 0 1 27.5 79.5Z" fill="#c0392b"/></g>` +
      `<g transform="rotate(14 76 80)"><rect x="70" y="68" width="16" height="22" rx="2" fill="#fff" stroke="${INK}"/><path d="M78 73 L83.5 78.5 A3.2 3.2 0 0 1 78 82.5 A3.2 3.2 0 0 1 72.5 78.5Z M77 82 L76 86 H80 L79 82Z" fill="${INK}"/></g>`) +
    head(`<path d="M30 32 Q26 10 12 12 Q24 18 32 28Z" fill="#7b1fa2"/><path d="M70 32 Q74 10 88 12 Q76 18 68 28Z" fill="#2e7d32"/><path d="M33 30 Q50 6 67 30Z" fill="#c0392b"/>` +
      `<circle cx="12" cy="12" r="3.5" fill="#f3c34b"/><circle cx="88" cy="12" r="3.5" fill="#f3c34b"/><circle cx="50" cy="8" r="3.5" fill="#f3c34b"/>` +
      `<path d="M40 36 l3 -3 l3 3 M54 36 l3 -3 l3 3" stroke="${INK}" stroke-width="1.5" fill="none"/>` + eyes(41) +
      `<path d="M40 48 Q50 58 60 48" stroke="#c0392b" stroke-width="2.5" fill="none" stroke-linecap="round"/>`),
  // 1 Coin: poor man, messy hair, patched shirt, one coin
  wage: body('#8d7b68', `<rect x="26" y="80" width="10" height="9" fill="#6d5c4a" stroke="#4e4033" stroke-dasharray="2 1.5"/><rect x="62" y="74" width="9" height="8" fill="#a08c77" stroke="#4e4033" stroke-dasharray="2 1.5"/>${coin(76, 90, 6)}`) +
    head(`<path d="M31 36 Q28 18 40 18 Q42 12 50 16 Q58 11 62 18 Q72 18 69 36 Q66 26 58 26 Q52 22 46 26 Q36 25 31 36Z" fill="#5b4632"/>` +
      eyes(41) + `<path d="M39 37 l7 1 M54 38 l7 -1" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>` + frown +
      `<g fill="#6b5a48" opacity=".55"><circle cx="40" cy="52" r=".9"/><circle cx="44" cy="55" r=".9"/><circle cx="50" cy="56" r=".9"/><circle cx="56" cy="55" r=".9"/><circle cx="60" cy="52" r=".9"/></g>`),
  // Medium Wage: middleman in a flat cap and vest with a clipboard and 2 coins
  handout: body('#556b8d', `<path d="M38 64 L50 100 L62 64 Q50 70 38 64Z" fill="#e8e1d4"/><path d="M42 66 L50 100 L58 66" fill="#3e4f6a"/>` +
      `<rect x="16" y="74" width="18" height="22" rx="2" fill="#c9a26b"/><rect x="19" y="78" width="12" height="15" fill="#fff"/><path d="M21 82 h8 M21 86 h8 M21 90 h5" stroke="#999" stroke-width="1"/>${coin(74, 86, 6)}${coin(80, 94, 6)}`) +
    head(`<path d="M30 32 Q32 17 50 17 Q68 17 70 32Z" fill="#6b7f99"/><path d="M28 31 H76 Q74 35 66 34 H30Z" fill="#4b5d78"/>` +
      `<circle cx="43" cy="41" r="5" fill="none" stroke="${INK}" stroke-width="1.5"/><circle cx="57" cy="41" r="5" fill="none" stroke="${INK}" stroke-width="1.5"/><path d="M48 41 h4" stroke="${INK}" stroke-width="1.5"/>` +
      eyes(41) + smile),
  // DIE: skull
  takedown: `<circle cx="50" cy="44" r="28" fill="#eee"/><rect x="36" y="62" width="28" height="18" rx="5" fill="#eee"/>` +
    `<circle cx="39" cy="44" r="8" fill="${INK}"/><circle cx="61" cy="44" r="8" fill="${INK}"/><path d="M50 52 L45 61 H55Z" fill="${INK}"/>` +
    `<path d="M42 70 V80 M50 70 V80 M58 70 V80" stroke="${INK}" stroke-width="2.5"/>`,
};
ART.racket = ART.tycoon; ART.shakedown = ART.smuggler; ART.hit = ART.hitman; ART.swap = ART.fixer;

const ART_DEFS = `<defs><pattern id="stripes" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="5" fill="#f2f2f2"/><rect y="5" width="10" height="5" fill="#222"/></pattern></defs>`;
const PIC_ALIAS = { racket: 'tycoon', shakedown: 'smuggler', hit: 'hitman', swap: 'fixer' };
function art(key, size = 24) {
  const pic = PICS[PIC_ALIAS[key] || key];
  if (pic) return `<img class="art" src="${esc(pic)}" width="${size}" height="${size}" alt="" style="object-fit:cover;border-radius:${Math.round(size / 5)}px">`;
  const a = ART[key]; if (!a) return '';
  return `<svg class="art" width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true">${ART_DEFS}${a}</svg>`;
}
