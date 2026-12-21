// ===== Character pictures (inline SVG, original cartoon art) =====
const INK = '#1c1a22';
const ART_DEFS = `<defs>
<radialGradient id="skin" cx="45%" cy="38%" r="65%"><stop offset="0" stop-color="#f6cda6"/><stop offset=".7" stop-color="#e3a77c"/><stop offset="1" stop-color="#c98a60"/></radialGradient>
<linearGradient id="shine" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<radialGradient id="gold" cx="35%" cy="30%" r="70%"><stop offset="0" stop-color="#fff3b0"/><stop offset=".45" stop-color="#f3c34b"/><stop offset="1" stop-color="#a8770f"/></radialGradient>
<pattern id="stripes" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="6" fill="#f2f2f2"/><rect y="6" width="12" height="6" fill="#1d1d22"/></pattern>
<pattern id="bricks" width="20" height="10" patternUnits="userSpaceOnUse"><rect width="20" height="10" fill="#7a4a3a"/><path d="M0 0H20M0 5H20M10 0V5M0 5V10M20 5V10" stroke="#5a3428" stroke-width="1"/></pattern>
<linearGradient id="suitBlack" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#2a2933"/><stop offset="1" stop-color="#0c0b10"/></linearGradient>
<linearGradient id="suitNavy" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#2b4a75"/><stop offset="1" stop-color="#132643"/></linearGradient>
<linearGradient id="suitPurple" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#5e3585"/><stop offset="1" stop-color="#341b4d"/></linearGradient>
<clipPath id="disc"><circle cx="50" cy="50" r="48"/></clipPath>
</defs>`;
const coin = (x, y, r = 6) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#gold)" stroke="#8a600b" stroke-width="1.2"/><circle cx="${x}" cy="${y}" r="${r * .68}" fill="none" stroke="#8a600b" stroke-width=".8" opacity=".6"/><text x="${x}" y="${y + r * 0.42}" font-size="${r * 1.15}" text-anchor="middle" font-weight="900" fill="#8a600b" font-family="Arial">$</text>`;
// shared body parts
const neck = `<path d="M43 58 H57 V68 Q50 72 43 68Z" fill="#c98a60"/>`;
const ears = `<ellipse cx="31.5" cy="42" rx="3.6" ry="5.5" fill="#e0a277"/><ellipse cx="68.5" cy="42" rx="3.6" ry="5.5" fill="#e0a277"/>`;
const skull = `<ellipse cx="50" cy="40" rx="18.5" ry="20.5" fill="url(#skin)" stroke="#a86f48" stroke-width=".8"/>`;
const nose = `<path d="M50 42 Q48 48 50.5 49.5 Q53 49 52 47" stroke="#a86f48" stroke-width="1.3" fill="none" stroke-linecap="round"/>`;
const eye = (x, y = 40, look = 0) => `<ellipse cx="${x}" cy="${y}" rx="2.8" ry="3" fill="#fff"/><circle cx="${x + look}" cy="${y + .3}" r="1.7" fill="${INK}"/><circle cx="${x + look + .6}" cy="${y - .4}" r=".5" fill="#fff"/>`;
const brows = (y = 34, tilt = 0, col = '#3b2a1a') => `<path d="M39 ${y + tilt} Q43 ${y - 2} 47 ${y}" stroke="${col}" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M53 ${y} Q57 ${y - 2} 61 ${y + tilt}" stroke="${col}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
const cheeks = `<ellipse cx="39" cy="49" rx="3.5" ry="2" fill="#e88" opacity=".35"/><ellipse cx="61" cy="49" rx="3.5" ry="2" fill="#e88" opacity=".35"/>`;
const shoulders = (fill, stroke = '#0006') => `<path d="M10 104 Q12 72 36 66 L50 74 L64 66 Q88 72 90 104Z" fill="${fill}" stroke="${stroke}" stroke-width="1"/>`;
const shirtV = (c = '#f4f4f4') => `<path d="M38 66 L50 84 L62 66 L56 64 L50 72 L44 64Z" fill="${c}"/>`;
const lapels = (c) => `<path d="M38 66 L46 86 L42 70Z M62 66 L54 86 L58 70Z" fill="${c}" opacity=".9"/>`;
const scene = (inner) => `<g clip-path="url(#disc)"><circle cx="50" cy="50" r="48" fill="#0003"/>${inner}</g>`;
const frame = `<circle cx="50" cy="50" r="48" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="1.5"/>`;

const ART = {
  // Tycoon (Interest): banker in a top hat, monocle, gold watch chain, vault behind
  tycoon: scene(`<rect width="100" height="100" fill="#2c1d40"/>
      <circle cx="78" cy="30" r="17" fill="#6b5b7a"/><circle cx="78" cy="30" r="13" fill="#857398" stroke="#4d3f5c" stroke-width="2"/>
      <path d="M78 19 V41 M67 30 H89 M70 22 L86 38 M86 22 L70 38" stroke="#4d3f5c" stroke-width="1.6"/><circle cx="78" cy="30" r="3" fill="#4d3f5c"/>
      <g>${coin(14, 74, 6)}${coin(14, 66, 6)}${coin(14, 58, 6)}${coin(24, 76, 6)}</g>
      ${shoulders('url(#suitPurple)')}${shirtV()}${lapels('#2a143e')}
      <path d="M43 68 L50 72 L43 76Z M57 68 L50 72 L57 76Z" fill="#e8b84a"/><circle cx="50" cy="72" r="1.8" fill="#b58a1e"/>
      <path d="M60 86 Q68 92 74 86" stroke="#f3c34b" stroke-width="1.4" fill="none"/>${coin(76, 86, 4)}
      ${neck}${ears}${skull}
      <rect x="33" y="10" width="34" height="18" rx="2" fill="#141218"/><rect x="33" y="10" width="34" height="18" rx="2" fill="url(#shine)"/>
      <rect x="27" y="25" width="46" height="5" rx="2.5" fill="#141218"/><rect x="33" y="22" width="34" height="3.4" fill="#e8b84a"/>
      ${brows(35, 1)}${eye(43, 41)}${eye(57, 41)}
      <circle cx="57" cy="41" r="5.2" fill="none" stroke="#f3c34b" stroke-width="1.5"/><path d="M62 43 Q66 54 62 62" stroke="#f3c34b" stroke-width=".8" fill="none"/>
      ${nose}<path d="M40 50 Q45 46 50 49 Q55 46 60 50 Q55 52 50 50.5 Q45 52 40 50Z" fill="#4a2e1a"/>
      <path d="M45 54 Q50 57 55 54" stroke="${INK}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`) + frame,
  // Hitman (Eliminate): bald, sharp black suit, red tie, earpiece, red scope behind
  hitman: scene(`<rect width="100" height="100" fill="#2a0f12"/>
      <circle cx="50" cy="42" r="34" fill="none" stroke="#c0392b" stroke-width="1.4" opacity=".7"/><circle cx="50" cy="42" r="22" fill="none" stroke="#c0392b" stroke-width="1" opacity=".5"/>
      <path d="M50 2 V18 M50 66 V80 M4 42 H20 M80 42 H96" stroke="#c0392b" stroke-width="1.4" opacity=".7"/>
      ${shoulders('url(#suitBlack)')}${shirtV()}${lapels('#000')}
      <path d="M48.3 70 H51.7 L54 92 L50 97 L46 92Z" fill="#c0392b"/><path d="M48.3 70 H51.7 L51 74 H49Z" fill="#8e1d14"/>
      ${neck}${ears}${skull}
      <ellipse cx="50" cy="28" rx="13" ry="6" fill="#fff" opacity=".22"/>
      <path d="M38 36 L47 38.5 M62 36 L53 38.5" stroke="#3b2a1a" stroke-width="2.6" stroke-linecap="round"/>
      ${eye(43, 42)}${eye(57, 42)}${nose}
      <path d="M44 54 H56" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M69 44 Q74 47 71 55" stroke="#9aa" stroke-width="1.6" fill="none"/><circle cx="68.5" cy="43" r="1.6" fill="#333"/>`) + frame,
  // Bodyguard: crew cut, dark glasses, earpiece, navy suit, security stripes
  bodyguard: scene(`<rect width="100" height="100" fill="#10233d"/>
      <path d="M-10 20 L110 -20 M-10 40 L110 0 M-10 60 L110 20" stroke="#ffffff" stroke-opacity=".06" stroke-width="8"/>
      <path d="M50 8 L70 15 V30 Q70 44 50 52 Q30 44 30 30 V15Z" fill="#2980b9" opacity=".35"/>
      ${shoulders('url(#suitNavy)', '#0008')}${shirtV()}${lapels('#0d1a2e')}<rect x="48.3" y="70" width="3.4" height="24" fill="#0b1626"/>
      <path d="M28 86 Q30 80 36 80" stroke="#c9d6e5" stroke-width="1" fill="none"/>
      ${neck}${ears}${skull}
      <path d="M31.5 38 Q30 18 50 17 Q70 18 68.5 38 Q64 27 50 26.5 Q36 27 31.5 38Z" fill="#2a1d12"/>
      <rect x="35" y="36" width="13.5" height="8" rx="3.5" fill="${INK}"/><rect x="51.5" y="36" width="13.5" height="8" rx="3.5" fill="${INK}"/>
      <path d="M48.5 39 H51.5" stroke="${INK}" stroke-width="2"/><path d="M37 38 L42 38" stroke="#fff" stroke-opacity=".4" stroke-width="1.2"/><path d="M53.5 38 L58.5 38" stroke="#fff" stroke-opacity=".4" stroke-width="1.2"/>
      ${nose}<path d="M45 54 Q50 52.5 55 54" stroke="${INK}" stroke-width="1.8" fill="none" stroke-linecap="round"/>
      <path d="M68 42 Q74 48 66 62" stroke="#ccc" stroke-width="1.3" fill="none"/>`) + frame,
  // Sori (Give Me That Shit): masked thief in a beanie and striped shirt, money sack, moonlit rooftop
  smuggler: scene(`<rect width="100" height="100" fill="#0f1830"/>
      <circle cx="80" cy="20" r="9" fill="#f5f0cf"/><circle cx="84" cy="17" r="8" fill="#0f1830"/>
      <circle cx="18" cy="14" r=".9" fill="#fff"/><circle cx="30" cy="24" r=".7" fill="#fff"/><circle cx="62" cy="10" r=".8" fill="#fff"/>
      <path d="M0 70 H22 V58 H34 V66 H100 V100 H0Z" fill="#090f20"/>
      ${shoulders('url(#stripes)', '#0009')}
      <path d="M64 74 Q80 66 88 82 Q93 100 74 100 Q58 100 61 86 Q61 78 64 74Z" fill="#b08a55" stroke="#6e5230" stroke-width="1"/>
      <path d="M64 74 Q71 69 77 73" stroke="#6e5230" stroke-width="2.4" fill="none"/>${coin(75, 88, 7)}
      ${neck}${ears}${skull}
      <path d="M30.5 36 Q30 14 50 14 Q70 14 69.5 36Z" fill="#26262b"/><path d="M36 18 Q50 12 64 18" stroke="#3a3a42" stroke-width="2" fill="none"/>
      <rect x="29" y="31" width="42" height="7" rx="3.5" fill="#3a3a42"/><circle cx="50" cy="12" r="4" fill="#3a3a42"/>
      <path d="M30 38.5 H70 V46 Q60 49 50 47 Q40 49 30 46Z" fill="#111"/>
      <ellipse cx="42.5" cy="42" rx="4.3" ry="3" fill="#fff"/><ellipse cx="57.5" cy="42" rx="4.3" ry="3" fill="#fff"/>
      <circle cx="43.5" cy="42" r="1.8" fill="${INK}"/><circle cx="58.5" cy="42" r="1.8" fill="${INK}"/>
      ${nose}<path d="M43 54 Q50 58.5 57 53" stroke="${INK}" stroke-width="1.8" fill="none" stroke-linecap="round"/>
      <g fill="#7b6650" opacity=".5"><circle cx="41" cy="55" r=".7"/><circle cx="45" cy="57.5" r=".7"/><circle cx="55" cy="57.5" r=".7"/><circle cx="59" cy="55" r=".7"/></g>`) + frame,
  // Exchange: jester holding two cards, spotlight and confetti
  fixer: scene(`<rect width="100" height="100" fill="#3a2508"/>
      <path d="M50 -5 L12 100 H88Z" fill="#fff4c4" opacity=".12"/>
      <g opacity=".8"><rect x="14" y="20" width="3" height="3" fill="#e74c3c" transform="rotate(20 15 21)"/><rect x="82" y="34" width="3" height="3" fill="#3498db" transform="rotate(40 83 35)"/><rect x="22" y="44" width="3" height="3" fill="#2ecc71"/><rect x="76" y="12" width="3" height="3" fill="#f1c40f" transform="rotate(15 77 13)"/></g>
      <path d="M10 104 Q12 72 36 66 L50 74 V104Z" fill="#2e7d32"/><path d="M90 104 Q88 72 64 66 L50 74 V104Z" fill="#7b1fa2"/>
      <path d="M34 66 L40 73 L45 66 L50 73 L55 66 L60 73 L66 66 L63 78 H37Z" fill="#f3c34b" stroke="#a8770f" stroke-width=".8"/>
      <g transform="rotate(-16 22 82)"><rect x="12" y="70" width="18" height="25" rx="2.5" fill="#fff" stroke="${INK}" stroke-width="1"/><path d="M21 87 L16 82 A3 3 0 0 1 21 78.5 A3 3 0 0 1 26 82Z" fill="#c0392b"/><text x="14.5" y="76" font-size="5" fill="#c0392b" font-family="Arial" font-weight="700">A</text></g>
      <g transform="rotate(16 78 82)"><rect x="70" y="70" width="18" height="25" rx="2.5" fill="#fff" stroke="${INK}" stroke-width="1"/><path d="M79 77 L84 82 A3 3 0 0 1 79 85.5 A3 3 0 0 1 74 82Z M78 85 L77 89 H81 L80 85Z" fill="${INK}"/><text x="72.5" y="76" font-size="5" fill="${INK}" font-family="Arial" font-weight="700">K</text></g>
      <ellipse cx="22" cy="92" rx="5" ry="4" fill="url(#skin)"/><ellipse cx="78" cy="92" rx="5" ry="4" fill="url(#skin)"/>
      ${neck}${ears}${skull}
      <path d="M31 34 Q24 10 8 10 Q22 18 33 28Z" fill="#7b1fa2"/><path d="M69 34 Q76 10 92 10 Q78 18 67 28Z" fill="#2e7d32"/><path d="M33 31 Q50 2 67 31Z" fill="#c0392b"/>
      <path d="M31 31 Q50 25 69 31 L69 35 Q50 29 31 35Z" fill="#f3c34b"/>
      <circle cx="8" cy="10" r="3.6" fill="url(#gold)"/><circle cx="92" cy="10" r="3.6" fill="url(#gold)"/><circle cx="50" cy="4" r="3.6" fill="url(#gold)"/>
      <path d="M40 39 L43 35.5 L46 39 L43 42.5Z M54 39 L57 35.5 L60 39 L57 42.5Z" fill="#2c6fb3" opacity=".55"/>
      ${eye(43, 40, .6)}${eye(57, 40, .6)}${cheeks}${nose}
      <path d="M39 50 Q50 61 61 50 Q50 55 39 50Z" fill="#8e1d14"/><path d="M42 51.5 Q50 55 58 51.5" stroke="#fff" stroke-width="1.2" fill="none"/>`) + frame,
  // 1 Coin: tired worker in patched clothes against a brick wall, holding one coin
  wage: scene(`<rect width="100" height="100" fill="url(#bricks)"/><rect width="100" height="100" fill="#000" opacity=".35"/>
      ${shoulders('#7d6a56', '#0008')}
      <rect x="24" y="82" width="11" height="9" fill="#6a5847" stroke="#3e3226" stroke-dasharray="2 1.4"/><rect x="62" y="76" width="10" height="8" fill="#94806b" stroke="#3e3226" stroke-dasharray="2 1.4"/>
      <path d="M40 66 L50 76 L60 66" fill="none" stroke="#5c4d3e" stroke-width="2"/>
      <ellipse cx="76" cy="93" rx="6" ry="4.5" fill="url(#skin)"/>${coin(76, 86, 6)}
      ${neck}${ears}${skull}
      <path d="M31.5 38 Q27 20 38 18 Q41 11 50 15 Q59 10 63 18 Q73 19 68.5 38 Q66 26 58 26 Q52 21 46 26 Q37 25 31.5 38Z" fill="#5b4632"/>
      ${brows(36, -2)}${eye(43, 42)}${eye(57, 42)}
      <path d="M39.5 45 Q43 46.5 46.5 45 M53.5 45 Q57 46.5 60.5 45" stroke="#a86f48" stroke-width=".9" fill="none" opacity=".8"/>
      ${nose}<path d="M44 55 Q50 51.5 56 55" stroke="${INK}" stroke-width="1.8" fill="none" stroke-linecap="round"/>
      <g fill="#6b5a48" opacity=".55"><circle cx="40" cy="54" r=".8"/><circle cx="43" cy="57" r=".8"/><circle cx="47" cy="58.5" r=".8"/><circle cx="53" cy="58.5" r=".8"/><circle cx="57" cy="57" r=".8"/><circle cx="60" cy="54" r=".8"/></g>`) + frame,
  // Medium Wage: middleman in a flat cap, glasses and vest, clipboard and two coins, office window
  handout: scene(`<rect width="100" height="100" fill="#22344d"/>
      <rect x="62" y="10" width="30" height="34" fill="#8fb3d9" opacity=".35"/><path d="M77 10 V44 M62 27 H92" stroke="#22344d" stroke-width="2"/>
      ${shoulders('#e8e1d4', '#0006')}<path d="M30 70 L44 104 H56 L70 70 L62 66 L50 80 L38 66Z" fill="#3e4f6a"/>
      <circle cx="50" cy="86" r="1.2" fill="#c9b27c"/><circle cx="50" cy="93" r="1.2" fill="#c9b27c"/><path d="M46 66 L50 72 L54 66" fill="#7a2e2e"/>
      <rect x="13" y="74" width="20" height="25" rx="2" fill="#a77c45"/><rect x="16" y="79" width="14" height="17" fill="#fff"/><rect x="19" y="72" width="8" height="4" rx="1" fill="#777"/>
      <path d="M18 83 h10 M18 87 h10 M18 91 h7" stroke="#999" stroke-width="1"/>${coin(76, 84, 6)}${coin(82, 93, 6)}
      ${neck}${ears}${skull}
      <path d="M30 33 Q31 16 50 16 Q69 16 70 33Z" fill="#6b7f99"/><path d="M28 32 H77 Q76 37 67 36 H30Z" fill="#4b5d78"/><circle cx="50" cy="16.5" r="1.6" fill="#4b5d78"/>
      ${brows(36)}${eye(43, 42)}${eye(57, 42)}
      <circle cx="43" cy="42" r="5.4" fill="#ffffff22" stroke="${INK}" stroke-width="1.4"/><circle cx="57" cy="42" r="5.4" fill="#ffffff22" stroke="${INK}" stroke-width="1.4"/><path d="M48.4 42 h3.2" stroke="${INK}" stroke-width="1.4"/>
      ${nose}<path d="M44 53.5 Q50 57.5 56 53.5" stroke="${INK}" stroke-width="1.8" fill="none" stroke-linecap="round"/>`) + frame,
  // DIE: skull in smoke
  takedown: scene(`<rect width="100" height="100" fill="#1a0c0c"/>
      <g fill="#ffffff" opacity=".06"><circle cx="20" cy="80" r="20"/><circle cx="80" cy="85" r="22"/><circle cx="50" cy="95" r="18"/></g>
      <ellipse cx="50" cy="44" rx="27" ry="26" fill="#efe9df"/><rect x="36" y="58" width="28" height="20" rx="6" fill="#efe9df"/>
      <ellipse cx="50" cy="34" rx="16" ry="9" fill="#fff" opacity=".5"/>
      <path d="M33 44 Q39 36 45 44 Q42 52 37 51 Q33 49 33 44Z" fill="${INK}"/><path d="M67 44 Q61 36 55 44 Q58 52 63 51 Q67 49 67 44Z" fill="${INK}"/>
      <circle cx="39" cy="45" r="1.6" fill="#c0392b"/><circle cx="61" cy="45" r="1.6" fill="#c0392b"/>
      <path d="M50 52 L46 60 H54Z" fill="${INK}"/><path d="M41 68 V77 M46 69 V78 M50 69 V78 M54 69 V78 M59 68 V77" stroke="${INK}" stroke-width="1.8"/>
      <path d="M58 22 L64 30 L60 33" stroke="#b9b0a3" stroke-width="1.2" fill="none"/>`) + frame,
};
ART.racket = ART.tycoon; ART.shakedown = ART.smuggler; ART.hit = ART.hitman; ART.swap = ART.fixer;

const PIC_ALIAS = { racket: 'tycoon', shakedown: 'smuggler', hit: 'hitman', swap: 'fixer' };
function art(key, size = 24) {
  const pic = PICS[PIC_ALIAS[key] || key];
  if (pic) return `<img class="art" src="${esc(pic)}" width="${size}" height="${size}" alt="" style="object-fit:cover;border-radius:${Math.round(size / 5)}px">`;
  const a = ART[key]; if (!a) return '';
  return `<svg class="art" width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true">${ART_DEFS}${a}</svg>`;
}
