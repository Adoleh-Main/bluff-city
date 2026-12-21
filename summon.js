/* Bluff City - card summons on the table
 * A character card rises out of a player's seat, lands flat on a glowing summoning circle in
 * the middle of the table, stands up in a pillar of light (alive, through living-cards.js),
 * does its move, then flies back to its owner.
 *
 *   BluffFX.summon({ role, img, move, from: {x,y}, at: {x,y}, to: {x,y}, title, sub, n, targetEl, shake })
 *   -> Promise that resolves when it's done (about 3.8 s, 3 s for a block)
 *
 * role: tycoon, smuggler, hitman, bodyguard, fixer, dictator, doctor (colours the circle and light)
 * move: interest  - 3 gold coins rise from the bank into the Monopolist's hand
 *       steal     - n coins fly out of the target's seat (to) into the Dishonored's hand
 *       hit       - the Hitman's wire whips across to the target and cuts an X there
 *       execute   - the Dictator's finger throws purple lightning at the target
 *       swap      - two cards fly from the deck into the Exchange's hand, two fly back
 *       revive    - the Doctor's heartbeat line, then light flows back to the player
 *       block     - a shield bursts out in front of the card (shorter summon)
 * Never blocks clicks. Uses LivingCards when it is loaded so the summoned card moves.
 */
(function () {
  // circle / light colours per character: main, light, glow
  var THEME = {
    tycoon: ['#ffd76a', '#fff6c8', '#ffc83d'], dictator: ['#c08bff', '#f1e2ff', '#9a55ff'], bodyguard: ['#6cbcff', '#e2f3ff', '#2f8dff'],
    smuggler: ['#46d6cb', '#dcfffb', '#17b3a6'], doctor: ['#ff9f45', '#fff0de', '#ff7a1a'], fixer: ['#ff5a78', '#ffe1e8', '#e8264b'],
    hitman: ['#e3e8f2', '#ffffff', '#a9b6cc']
  };
  var css =
    '.bsm{position:fixed;left:0;top:0;width:100vw;height:100vh;height:100dvh;z-index:9998;pointer-events:none;overflow:hidden}' +
    '.bsm-dim{position:absolute;inset:0;background:radial-gradient(circle at var(--cx) var(--cy),#0000 0,#0000 18%,#000a 70%);opacity:0}' +
    '.bsm-circle{position:absolute;left:0;top:0;width:var(--d);height:var(--d);margin:calc(var(--d)/-2) 0 0 calc(var(--d)/-2);opacity:0}' +
    '.bsm-circle i{position:absolute;inset:0;border-radius:50%}' +
    '.bsm-circle .r1{border:3px solid var(--k);box-shadow:0 0 18px var(--k3),inset 0 0 18px var(--k3);animation:bsmspin 6s linear infinite}' +
    '.bsm-circle .r2{inset:12%;border:2px dashed var(--k2);animation:bsmspin 4s linear infinite reverse}' +
    '.bsm-circle .r3{inset:4%;background:repeating-conic-gradient(var(--k) 0 2deg,#0000 2deg 30deg);-webkit-mask:radial-gradient(circle,#0000 62%,#000 63%,#000 70%,#0000 71%);mask:radial-gradient(circle,#0000 62%,#000 63%,#000 70%,#0000 71%);animation:bsmspin 9s linear infinite}' +
    '.bsm-circle .r4{inset:26%;background:radial-gradient(circle,var(--k2) 0,color-mix(in srgb,var(--k) 40%,#0000) 35%,#0000 70%)}' +
    '.bsm-pillar{position:absolute;left:0;top:0;width:calc(var(--d)*.7);height:140vh;margin-left:calc(var(--d)*-.35);background:linear-gradient(90deg,#0000,color-mix(in srgb,var(--k) 35%,#0000) 30%,color-mix(in srgb,var(--k2) 80%,#0000) 50%,color-mix(in srgb,var(--k) 35%,#0000) 70%,#0000);filter:blur(6px);opacity:0;transform-origin:50% 100%}' +
    '.bsm-rays{position:absolute;left:0;top:0;width:150vmax;height:150vmax;margin:-75vmax 0 0 -75vmax;translate:var(--cx) var(--ty);background:repeating-conic-gradient(color-mix(in srgb,var(--k) 22%,#0000) 0 6deg,#0000 6deg 18deg);-webkit-mask:radial-gradient(circle,#000 0,#0000 55%);mask:radial-gradient(circle,#000 0,#0000 55%);opacity:0;animation:bsmspin 14s linear infinite}' +
    '.bsm-card{position:absolute;left:0;top:0;height:var(--h);aspect-ratio:429/600;will-change:transform,opacity;filter:drop-shadow(0 0 22px var(--k3)) drop-shadow(0 18px 30px #000c)}' +
    '.bsm-card .bsm-in{width:100%;height:100%;border-radius:calc(var(--h)*.035);overflow:hidden}' +
    '.bsm-card img{width:100%;height:100%;display:block;object-fit:cover}' +
    '.bsm-title{position:absolute;left:0;top:0;transform:translate(-50%,0);white-space:nowrap;text-align:center;font:900 clamp(24px,6.2vw,56px)/1 Georgia,"Times New Roman",serif;letter-spacing:.08em;color:var(--k2);' +
    '-webkit-text-stroke:1.5px #000a;text-shadow:0 0 18px var(--k3),0 4px 0 #0009,0 6px 16px #000;opacity:0}' +
    '.bsm-title small{display:block;font:700 clamp(14px,3.4vw,24px)/1.3 system-ui,sans-serif;letter-spacing:.02em;-webkit-text-stroke:0;color:var(--k);text-shadow:0 2px 8px #000}' +
    '.bsm-coin{position:absolute;left:0;top:0;width:var(--c);height:var(--c);margin:calc(var(--c)/-2) 0 0 calc(var(--c)/-2);border-radius:50%;' +
    'background:radial-gradient(circle at 35% 30%,#fff7c2,#ffd34d 38%,#c98a0e 72%,#7a4f00);box-shadow:0 0 14px #ffc83d,inset 0 0 0 3px #f7c948,inset 0 0 0 5px #a06a00;' +
    'display:flex;align-items:center;justify-content:center;font:900 calc(var(--c)*.5)/1 Georgia,serif;color:#7a4f00}' +
    '.bsm-pc{position:absolute;left:0;top:0;width:calc(var(--c)*1.3);height:calc(var(--c)*1.82);margin:calc(var(--c)*-.91) 0 0 calc(var(--c)*-.65);border-radius:5px;' +
    'background:repeating-linear-gradient(45deg,#8c1028 0 5px,#a8183a 5px 10px);border:2px solid #ffd1dc;box-shadow:0 0 14px #ff5a78}' +
    '.bsm-spark{position:absolute;left:0;top:0;width:8px;height:8px;margin:-4px 0 0 -4px;border-radius:50%;background:var(--k2);box-shadow:0 0 10px 3px var(--k3)}' +
    '.bsm-flash{position:absolute;left:0;top:0;width:220px;height:220px;margin:-110px 0 0 -110px;border-radius:50%;background:radial-gradient(circle,#fff 0,var(--hit,#ff3b3b) 25%,#0000 70%);opacity:0}' +
    '.bsm-x{position:absolute;left:0;top:0;width:0;height:0}' +
    '.bsm-x i{position:absolute;left:-55px;top:-4px;width:110px;height:8px;border-radius:4px;background:linear-gradient(90deg,#0000,#fff 20%,#ff5d5d 50%,#fff 80%,#0000);box-shadow:0 0 16px #ff3b3b;transform-origin:50% 50%}' +
    '.bsm-line{position:absolute;left:0;top:0;height:3px;margin-top:-1.5px;transform-origin:0 50%;border-radius:2px;background:linear-gradient(90deg,#fff,#dfe8ff 60%,#fff);box-shadow:0 0 10px #fff,0 0 22px #b7c8ff}' +
    '.bsm-svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}' +
    '.bsm-shield{position:absolute;left:0;top:0;width:var(--sw);height:var(--sw);margin:calc(var(--sw)/-2) 0 0 calc(var(--sw)/-2);border-radius:50%;' +
    'background:radial-gradient(circle,#0000 52%,color-mix(in srgb,var(--k) 45%,#0000) 64%,var(--k2) 69%,#0000 72%),' +
    'repeating-conic-gradient(color-mix(in srgb,var(--k) 30%,#0000) 0 8deg,#0000 8deg 20deg);box-shadow:0 0 40px var(--k3),inset 0 0 50px var(--k3);opacity:0}' +
    '@keyframes bsmspin{to{rotate:360deg}}' +
    '@media (prefers-reduced-motion:reduce){.bsm-circle i,.bsm-rays{animation:none}}';
  var styled = false;
  function style() { if (styled) return; styled = true; var s = document.createElement('style'); s.textContent = css; document.head.appendChild(s); }
  function el(cls, parent, html) { var d = document.createElement('div'); d.className = cls; if (html) d.innerHTML = html; parent.appendChild(d); return d; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function at(x, y, extra) { return 'translate(' + x + 'px,' + y + 'px)' + (extra || ''); }

  /* ---- sound (WebAudio, made on the spot; silent until the player has tapped the page) ---- */
  var AC = null;
  function ac() {
    if (AC) return AC.state === 'running' ? AC : null;
    try { if (!(navigator.userActivation && navigator.userActivation.hasBeenActive)) return null; AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
    if (AC.state !== 'running') AC.resume();
    return AC;
  }
  function tone(type, f0, f1, dur, vol, delay) {
    var a = ac(); if (!a) return;
    var t = a.currentTime + (delay || 0), o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.0005, t + dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + .05);
  }
  var SND = {
    whoosh: function () { tone('sawtooth', 180, 900, .45, .05); tone('sine', 90, 360, .5, .08); },
    boom: function () { tone('sine', 120, 40, .5, .25); tone('triangle', 260, 90, .3, .08); },
    ding: function (k) { var f = 1320 * Math.pow(1.122, k); tone('sine', f, 0, .5, .09); tone('sine', f * 2.01, 0, .3, .04); },
    zap: function () { tone('sawtooth', 1900, 70, .28, .08); tone('square', 70, 30, .35, .09); },
    slash: function () { tone('sawtooth', 3000, 300, .18, .06); tone('triangle', 900, 120, .25, .07); },
    flick: function () { tone('triangle', 1400, 500, .09, .07); },
    beat: function () { tone('sine', 70, 40, .16, .3); tone('sine', 66, 38, .14, .22, .22); },
    shield: function () { tone('sine', 420, 880, .35, .08); tone('triangle', 210, 140, .5, .1); }
  };

  /* ---- the moves (run while the card stands; t = 0 when it has just stood up) ---- */
  var MOVES = {
    interest: function (k) {
      var hand = k.pt(357, 128), n = 3;
      for (var i = 0; i < n; i++) (function (j) {
        k.later(j * 260, function () {
          var sx = k.at.x + (j - 1) * k.D * .28, sy = k.at.y + k.H * .02;
          coinFlight(k, { x: sx, y: sy }, hand, 720, function () { SND.ding(j); burst(k.root, hand.x, hand.y, 10, .6); });
        });
      })(i);
    },
    steal: function (k) {
      var hand = k.pt(66, 162), n = k.o.n == null ? 2 : k.o.n, from = k.o.to || k.at;
      if (k.o.targetEl) shakeEl(k.o.targetEl);
      if (!n) { burst(k.root, from.x, from.y, 8, .5); return; }
      for (var i = 0; i < n; i++) (function (j) {
        k.later(j * 300, function () { coinFlight(k, from, hand, 820, function () { SND.ding(j + 1); burst(k.root, hand.x, hand.y, 10, .6); }); });
      })(i);
    },
    hit: function (k) {
      var a = k.pt(97, 241), b = k.pt(368, 239), to = k.o.to || k.at;
      // the wire flashes from glove to glove, then whips out to the target
      line(k, a, b, 260, 0);
      k.later(380, function () {
        SND.slash(); var mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        line(k, mid, to, 240, 1);
        k.later(220, function () { xMark(k, to, '#ff3b3b'); if (k.o.targetEl) shakeEl(k.o.targetEl); });
      });
    },
    execute: function (k) {
      var f = k.pt(335, 268), to = k.o.to || k.at;
      for (var i = 0; i < 3; i++) k.later(i * 300, function () {
        SND.zap(); bolt(k, f, to, '#c08bff');
        flash(k, to, '#a35bff'); if (k.o.targetEl) shakeEl(k.o.targetEl);
      });
      burst(k.root, f.x, f.y, 14, .7);
    },
    swap: function (k) {
      var hand = k.pt(380, 190), deck = { x: k.at.x, y: k.at.y + k.H * .04 };
      for (var i = 0; i < 2; i++) (function (j) {
        k.later(j * 180, function () { SND.flick(); cardFlight(k, deck, hand, 520, j); });
        k.later(700 + j * 180, function () { SND.flick(); cardFlight(k, hand, deck, 520, j + 2); });
      })(i);
    },
    revive: function (k) {
      // a heartbeat line runs across under the card twice, then the light goes back to the player
      var y = k.stand.y + k.H * .56, x0 = k.stand.x - k.CW * .95, x1 = k.stand.x + k.CW * .95;
      var pts = [], w = x1 - x0;
      [[0, 0], [.3, 0], [.34, -.2], [.38, .55], [.43, -1], [.48, .35], [.52, 0], [.62, 0], [.65, -.25], [.7, .3], [.74, 0], [1, 0]]
        .forEach(function (p) { pts.push((x0 + p[0] * w).toFixed(1) + ',' + (y + p[1] * k.H * .14).toFixed(1)); });
      var svg = svgLayer(k);
      svg.innerHTML = '<polyline points="' + pts.join(' ') + '" fill="none" stroke="#ffb36b" stroke-width="4" stroke-linejoin="round" stroke-linecap="round" style="filter:drop-shadow(0 0 6px #ff7a1a)"/>';
      var pl = svg.firstChild, L = pl.getTotalLength ? pl.getTotalLength() : 1000;
      pl.style.strokeDasharray = L; pl.style.strokeDashoffset = L;
      pl.animate([{ strokeDashoffset: L }, { strokeDashoffset: 0, offset: .45 }, { strokeDashoffset: 0, opacity: 1, offset: .8 }, { strokeDashoffset: -L, opacity: 0 }], { duration: 1300, fill: 'forwards' });
      SND.beat(); k.later(650, SND.beat);
      k.later(900, function () { if (k.o.to) coinFlight(k, k.pt(68, 67), k.o.to, 600, null, true); });
    },
    block: function (k) {
      SND.shield();
      var c = k.pt(214, 330), sh = el('bsm-shield', k.root);
      sh.style.setProperty('--sw', (k.H * 1.25) + 'px');
      sh.animate([{ transform: at(c.x, c.y, ' scale(.2)'), opacity: 0 }, { transform: at(c.x, c.y, ' scale(1.05)'), opacity: 1, offset: .3 },
        { transform: at(c.x, c.y, ' scale(1)'), opacity: .85, offset: .7 }, { transform: at(c.x, c.y, ' scale(1.25)'), opacity: 0 }], { duration: 1100, fill: 'forwards' });
      burst(k.root, c.x, c.y, 22, 1.4);
    }
  };

  function coinFlight(k, from, to, ms, done, glowOnly) {
    var c = el(glowOnly ? 'bsm-spark' : 'bsm-coin', k.root, glowOnly ? '' : '$');
    if (glowOnly) { c.style.width = c.style.height = '22px'; c.style.margin = '-11px 0 0 -11px'; }
    var midY = Math.min(from.y, to.y) - 60;
    c.animate([
      { transform: at(from.x, from.y, ' scale(.3) rotateY(0deg)'), opacity: 0 },
      { transform: at(from.x, from.y - 30, ' scale(1) rotateY(360deg)'), opacity: 1, offset: .3 },
      { transform: at((from.x + to.x) / 2, midY, ' scale(1.1) rotateY(720deg)'), opacity: 1, offset: .65 },
      { transform: at(to.x, to.y, ' scale(.55) rotateY(1080deg)'), opacity: 1 }
    ], { duration: ms, easing: 'cubic-bezier(.4,0,.3,1)', fill: 'forwards' });
    k.later(ms, function () { c.remove(); if (done) done(); });
  }
  function cardFlight(k, from, to, ms, i) {
    var c = el('bsm-pc', k.root), r = (i % 2 ? 1 : -1) * 540;
    c.animate([{ transform: at(from.x, from.y, ' rotate(0deg) scale(.6)'), opacity: 0 }, { transform: at((from.x + to.x) / 2 + (i % 2 ? 40 : -40), Math.min(from.y, to.y) - 50, ' rotate(' + r / 2 + 'deg) scale(1.1)'), opacity: 1, offset: .5 },
      { transform: at(to.x, to.y, ' rotate(' + r + 'deg) scale(.7)'), opacity: 0 }], { duration: ms, easing: 'ease-in-out', fill: 'forwards' });
    k.later(ms, function () { c.remove(); burst(k.root, to.x, to.y, 6, .4); });
  }
  function line(k, a, b, ms, fade) {
    var d = el('bsm-line', k.root), len = Math.hypot(b.x - a.x, b.y - a.y), ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
    d.style.width = len + 'px';
    d.animate([{ transform: at(a.x, a.y, ' rotate(' + ang + 'deg) scaleX(0)'), opacity: 1 }, { transform: at(a.x, a.y, ' rotate(' + ang + 'deg) scaleX(1)'), opacity: 1, offset: .6 },
      { transform: at(a.x, a.y, ' rotate(' + ang + 'deg) scaleX(1)'), opacity: fade ? 0 : .8 }], { duration: ms, fill: 'forwards' });
    k.later(ms + 400, function () { d.remove(); });
  }
  function xMark(k, p, color) {
    var x = el('bsm-x', k.root, '<i></i><i></i>'); x.style.transform = at(p.x, p.y);
    var bars = x.children;
    bars[0].animate([{ transform: 'rotate(45deg) scaleX(0)' }, { transform: 'rotate(45deg) scaleX(1)', offset: .3 }, { transform: 'rotate(45deg) scaleX(1)', opacity: 1, offset: .8 }, { transform: 'rotate(45deg) scaleX(1.1)', opacity: 0 }], { duration: 900, fill: 'forwards' });
    bars[1].animate([{ transform: 'rotate(-45deg) scaleX(0)' }, { transform: 'rotate(-45deg) scaleX(0)', offset: .2 }, { transform: 'rotate(-45deg) scaleX(1)', offset: .5 }, { transform: 'rotate(-45deg) scaleX(1)', opacity: 1, offset: .8 }, { transform: 'rotate(-45deg) scaleX(1.1)', opacity: 0 }], { duration: 900, fill: 'forwards' });
    flash(k, p, color); k.later(950, function () { x.remove(); });
  }
  function flash(k, p, color) {
    var f = el('bsm-flash', k.root); f.style.setProperty('--hit', color);
    f.animate([{ transform: at(p.x, p.y, ' scale(.3)'), opacity: 1 }, { transform: at(p.x, p.y, ' scale(1.3)'), opacity: 0 }], { duration: 450, fill: 'forwards' });
    k.later(470, function () { f.remove(); });
  }
  function svgLayer(k) {
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('class', 'bsm-svg'); k.root.appendChild(s); return s;
  }
  function bolt(k, a, b, color) {
    var s = svgLayer(k), n = 12, dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len, pts = [];
    for (var i = 0; i <= n; i++) { var t = i / n, o = (i === 0 || i === n) ? 0 : rnd(-1, 1) * Math.min(40, len * .1); pts.push((a.x + dx * t + nx * o).toFixed(1) + ',' + (a.y + dy * t + ny * o).toFixed(1)); }
    var p = pts.join(' ');
    s.innerHTML = '<polyline points="' + p + '" fill="none" stroke="' + color + '" stroke-width="9" opacity=".35" stroke-linejoin="round"/>' +
      '<polyline points="' + p + '" fill="none" stroke="' + color + '" stroke-width="4" stroke-linejoin="round"/>' +
      '<polyline points="' + p + '" fill="none" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/>';
    s.style.filter = 'drop-shadow(0 0 8px ' + color + ')';
    s.animate([{ opacity: 1 }, { opacity: .4, offset: .3 }, { opacity: 1, offset: .45 }, { opacity: 0 }], { duration: 280, fill: 'forwards' });
    k.later(300, function () { s.remove(); });
  }
  function shakeEl(e) {
    if (e && e.animate) e.animate([{ translate: '0 0' }, { translate: '-6px 0' }, { translate: '6px 0' }, { translate: '-4px 0' }, { translate: '0 0' }], { duration: 300 });
  }
  // little sparks flying out of a point
  function burst(root, x, y, n, power) {
    for (var i = 0; i < n; i++) {
      var s = el('bsm-spark', root), a = Math.random() * Math.PI * 2, r = (40 + Math.random() * 80) * power;
      s.animate([{ transform: at(x, y, ' scale(1)'), opacity: 1 },
        { transform: at(x + Math.cos(a) * r, y + Math.sin(a) * r * .6 - 20, ' scale(.2)'), opacity: 0 }],
        { duration: 500 + Math.random() * 400, easing: 'cubic-bezier(.1,.8,.3,1)', fill: 'forwards' });
      (function (sp) { setTimeout(function () { sp.remove(); }, 950); })(s);
    }
  }

  var DEFAULT_MOVE = { tycoon: 'interest', smuggler: 'steal', hitman: 'hit', dictator: 'execute', fixer: 'swap', doctor: 'revive', bodyguard: 'block' };

  function summon(o) {
    style();
    o = o || {};
    var move = o.move || DEFAULT_MOVE[o.role] || 'none', block = move === 'block';
    var W = innerWidth, Hh = innerHeight;
    var ctr = o.at || { x: W / 2, y: Hh / 2 }, from = o.from || { x: W / 2, y: Hh };
    var H = Math.min(Hh * .5, 430, W * .62 * 600 / 429), CW = H * 429 / 600;   // standing card size
    var D = Math.min(W * .8, H * 1.35);                                            // circle size
    var stand = { x: ctr.x, y: Math.max(H / 2 + 12, ctr.y - H * .42) };           // card centre when standing
    var th = THEME[o.role] || THEME.tycoon;
    var root = el('bsm', document.documentElement);
    [['--cx', ctr.x + 'px'], ['--cy', ctr.y + 'px'], ['--ty', stand.y + 'px'], ['--d', D + 'px'], ['--h', H + 'px'], ['--c', Math.max(26, H * .09) + 'px'],
      ['--k', th[0]], ['--k2', th[1]], ['--k3', th[2]]].forEach(function (v) { root.style.setProperty(v[0], v[1]); });
    var dim = el('bsm-dim', root), rays = el('bsm-rays', root), circle = el('bsm-circle', root, '<i class="r4"></i><i class="r3"></i><i class="r1"></i><i class="r2"></i>');
    var pillar = el('bsm-pillar', root);
    var card = el('bsm-card', root), inner = el('bsm-in', card);
    var img = new Image(); img.alt = ''; img.src = o.img || ''; inner.appendChild(img);
    if (window.LivingCards && o.role && LivingCards.has(o.role)) LivingCards.mount(inner, o.role);
    var title = el('bsm-title', root, (o.title || '') + (o.sub ? '<small>' + o.sub + '</small>' : ''));
    title.style.left = stand.x + 'px'; title.style.top = Math.min(Hh - 90, stand.y + H / 2 + 10) + 'px';

    var T = block ? 3000 : 3800, UP = .38;   // UP: when the card has stood up
    var tf = function (x, y, s, rx) { return at(x, y, ' translate(-50%,-50%) perspective(900px) rotateX(' + rx + 'deg) scale(' + s + ')'); };
    var flat = { x: ctr.x, y: ctr.y - H * .05 };
    card.animate([
      { transform: tf(from.x, from.y, .16, 68), opacity: 0, offset: 0 },
      { transform: tf(from.x, from.y - 20, .22, 68), opacity: 1, offset: .07 },
      { transform: tf(flat.x, flat.y, .5, 72), opacity: 1, offset: .24, easing: 'cubic-bezier(.2,.8,.2,1.25)' },
      { transform: tf(stand.x, stand.y, 1, 0), opacity: 1, offset: UP },
      { transform: tf(stand.x, stand.y - 6, 1.02, 0), opacity: 1, offset: .62 },
      { transform: tf(stand.x, stand.y, 1, 0), opacity: 1, offset: .8 },
      { transform: tf(from.x, from.y, .14, 30), opacity: 0, offset: 1 }
    ], { duration: T, easing: 'ease-in-out', fill: 'forwards' });
    var cT = function (s) { return at(ctr.x, ctr.y, ' scaleY(.36) scale(' + s + ')'); };
    circle.animate([{ opacity: 0, transform: cT(.2) }, { opacity: 1, transform: cT(1), offset: .14 }, { opacity: 1, transform: cT(1), offset: .8 }, { opacity: 0, transform: cT(1.3) }], { duration: T, fill: 'forwards' });
    dim.animate([{ opacity: 0 }, { opacity: 1, offset: .15 }, { opacity: 1, offset: .82 }, { opacity: 0 }], { duration: T, fill: 'forwards' });
    var pT = function (s) { return 'translate(' + ctr.x + 'px,calc(' + ctr.y + 'px - 140vh)) scaleX(' + s + ')'; };
    pillar.animate([{ opacity: 0, transform: pT(.2) }, { opacity: 0, offset: .26 }, { opacity: 1, transform: pT(1.1), offset: .36 }, { opacity: .35, transform: pT(.8), offset: .6 }, { opacity: 0, transform: pT(.8) }], { duration: T, fill: 'forwards' });
    rays.animate([{ opacity: 0 }, { opacity: 0, offset: .33 }, { opacity: 1, offset: .4 }, { opacity: .7, offset: .78 }, { opacity: 0, offset: .86 }], { duration: T, fill: 'forwards' });
    title.animate([{ opacity: 0, transform: 'translate(-50%,14px) scale(.7)' }, { opacity: 0, offset: .38 }, { opacity: 1, transform: 'translate(-50%,0) scale(1.08)', offset: .44 },
      { opacity: 1, transform: 'translate(-50%,0) scale(1)', offset: .78 }, { opacity: 0, transform: 'translate(-50%,-10px) scale(1)', offset: .85 }], { duration: T, fill: 'forwards' });

    var timers = [];
    function later(ms, f) { timers.push(setTimeout(f, ms)); }
    later(T * .05, SND.whoosh);
    later(T * UP, function () {
      SND.boom();
      if (o.shake && o.shake.animate) o.shake.animate([{ translate: '0 0' }, { translate: '0 6px' }, { translate: '0 -4px' }, { translate: '0 2px' }, { translate: '0 0' }], { duration: 320 });
      burst(root, stand.x, stand.y + H * .45, 18, 1);
    });
    var k = {
      o: o, root: root, stand: stand, H: H, CW: CW, D: D, at: ctr, later: later,
      pt: function (x, y) { return { x: stand.x + (x / 429 - .5) * CW, y: stand.y + (y / 600 - .5) * H }; }   // card pixel -> screen
    };
    if (MOVES[move]) later(T * (UP + .05), function () { try { MOVES[move](k); } catch (e) { console.warn(e); } });
    return new Promise(function (res) {
      later(T + 60, function () { root.remove(); if (o.onDone) o.onDone(); res(); });
    });
  }
  summon.duration = function (move) { return move === 'block' ? 3000 : 3800; };

  window.BluffFX = window.BluffFX || {};
  window.BluffFX.summon = summon;
})();
