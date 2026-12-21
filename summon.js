/* Bluff City - card summon on the table
 * A character card rises out of a player's seat, lands flat on a glowing summoning circle in
 * the middle of the table, stands up in a pillar of light (alive, through living-cards.js),
 * does its move, then flies back to its owner.
 *
 *   BluffFX.summon({ role: 'tycoon', img: 'pics/cards/monopolist.jpg', from: {x, y}, at: {x, y},
 *                    title: 'INTEREST', sub: '+3 coins', name: 'Sara' })
 *   -> Promise that resolves when it's done (about 3.8 s)
 *
 * Roles with a move of their own: tycoon (pulls 3 gold coins from the bank into his hand).
 * Any other role does the plain summon. Never blocks clicks. Needs no other file, but uses
 * LivingCards when it is loaded so the summoned card moves.
 */
(function () {
  var css =
    '.bsm{position:fixed;left:0;top:0;width:100vw;height:100vh;height:100dvh;z-index:9998;pointer-events:none;overflow:hidden}' +
    '.bsm-dim{position:absolute;inset:0;background:radial-gradient(circle at var(--cx) var(--cy),#0000 0,#0000 18%,#000a 70%);opacity:0}' +
    '.bsm-circle{position:absolute;left:0;top:0;width:var(--d);height:var(--d);margin:calc(var(--d)/-2) 0 0 calc(var(--d)/-2);transform:translate(var(--cx),var(--cy)) scaleY(.36);opacity:0}' +
    '.bsm-circle i{position:absolute;inset:0;border-radius:50%}' +
    '.bsm-circle .r1{border:3px solid #ffd76a;box-shadow:0 0 18px #ffc83d,inset 0 0 18px #ffc83d;animation:bsmspin 6s linear infinite}' +
    '.bsm-circle .r2{inset:12%;border:2px dashed #ffe39a;animation:bsmspin 4s linear infinite reverse}' +
    '.bsm-circle .r3{inset:4%;background:repeating-conic-gradient(#ffd76a 0 2deg,#0000 2deg 30deg);-webkit-mask:radial-gradient(circle,#0000 62%,#000 63%,#000 70%,#0000 71%);mask:radial-gradient(circle,#0000 62%,#000 63%,#000 70%,#0000 71%);animation:bsmspin 9s linear infinite}' +
    '.bsm-circle .r4{inset:26%;background:radial-gradient(circle,#fff6c8 0,#ffcf4a66 35%,#0000 70%)}' +
    '.bsm-pillar{position:absolute;left:0;top:0;width:calc(var(--d)*.7);height:140vh;margin-left:calc(var(--d)*-.35);transform:translate(var(--cx),calc(var(--cy) - 140vh));background:linear-gradient(90deg,#0000,#ffe9a855 30%,#fff7dccc 50%,#ffe9a855 70%,#0000);filter:blur(6px);opacity:0;transform-origin:50% 100%}' +
    '.bsm-rays{position:absolute;left:0;top:0;width:150vmax;height:150vmax;margin:-75vmax 0 0 -75vmax;translate:var(--cx) var(--ty);background:repeating-conic-gradient(#ffd76a33 0 6deg,#0000 6deg 18deg);-webkit-mask:radial-gradient(circle,#000 0,#0000 55%);mask:radial-gradient(circle,#000 0,#0000 55%);opacity:0;animation:bsmspin 14s linear infinite}' +
    '.bsm-card{position:absolute;left:0;top:0;height:var(--h);aspect-ratio:429/600;will-change:transform,opacity;filter:drop-shadow(0 0 22px #ffcf4acc) drop-shadow(0 18px 30px #000c)}' +
    '.bsm-card .bsm-in{width:100%;height:100%;border-radius:calc(var(--h)*.035);overflow:hidden}' +
    '.bsm-card img{width:100%;height:100%;display:block;object-fit:cover}' +
    '.bsm-title{position:absolute;left:0;top:0;transform:translate(-50%,0);white-space:nowrap;text-align:center;font:900 clamp(26px,6.5vw,56px)/1 Georgia,"Times New Roman",serif;letter-spacing:.08em;color:#fff4c8;' +
    '-webkit-text-stroke:1.5px #6b4200;text-shadow:0 0 18px #ffbf2e,0 4px 0 #6b4200,0 6px 16px #000;opacity:0}' +
    '.bsm-title small{display:block;font:700 clamp(14px,3.4vw,24px)/1.3 system-ui,sans-serif;letter-spacing:.02em;-webkit-text-stroke:0;color:#ffe08a;text-shadow:0 2px 8px #000}' +
    '.bsm-coin{position:absolute;left:0;top:0;width:var(--c);height:var(--c);margin:calc(var(--c)/-2) 0 0 calc(var(--c)/-2);border-radius:50%;' +
    'background:radial-gradient(circle at 35% 30%,#fff7c2,#ffd34d 38%,#c98a0e 72%,#7a4f00);box-shadow:0 0 14px #ffc83d,inset 0 0 0 3px #f7c948,inset 0 0 0 5px #a06a00;' +
    'display:flex;align-items:center;justify-content:center;font:900 calc(var(--c)*.5)/1 Georgia,serif;color:#7a4f00}' +
    '.bsm-spark{position:absolute;left:0;top:0;width:8px;height:8px;margin:-4px 0 0 -4px;border-radius:50%;background:#fff6c8;box-shadow:0 0 10px 3px #ffc83d}' +
    '@keyframes bsmspin{to{rotate:360deg}}' +
    '@media (prefers-reduced-motion:reduce){.bsm-circle i,.bsm-rays{animation:none}}';
  var styled = false;
  function style() { if (styled) return; styled = true; var s = document.createElement('style'); s.textContent = css; document.head.appendChild(s); }
  function el(cls, parent, html) { var d = document.createElement('div'); d.className = cls; if (html) d.innerHTML = html; parent.appendChild(d); return d; }

  /* ---- sound (WebAudio, made on the spot; silent if audio isn't allowed yet) ---- */
  var AC = null;
  function ac() {
    if (AC) return AC.state === 'running' ? AC : null;
    try { if (!(navigator.userActivation && navigator.userActivation.hasBeenActive)) return null; AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
    return AC.state === 'running' ? AC : (AC.resume(), AC);
  }
  function tone(type, f0, f1, dur, vol, delay) {
    var a = ac(); if (!a) return;
    var t = a.currentTime + (delay || 0), o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.0005, t + dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + .05);
  }
  function whoosh() { tone('sawtooth', 180, 900, .45, .05); tone('sine', 90, 360, .5, .08); }
  function boom() { tone('sine', 120, 40, .5, .25); tone('triangle', 260, 90, .3, .08); }
  function ding(k) { var f = 1320 * Math.pow(1.122, k); tone('sine', f, 0, .5, .09); tone('sine', f * 2.01, 0, .3, .04); }

  function summon(o) {
    style();
    o = o || {};
    var W = innerWidth, Hh = innerHeight;
    var at = o.at || { x: W / 2, y: Hh / 2 }, from = o.from || { x: W / 2, y: Hh };
    var H = Math.min(Hh * .5, 430, W * .62 * 600 / 429), CW = H * 429 / 600;   // standing card size
    var D = Math.min(W * .8, H * 1.35);                                            // circle size
    var stand = { x: at.x, y: Math.max(H / 2 + 12, at.y - H * .42) };              // card centre when standing
    var root = el('bsm', document.documentElement);
    root.style.setProperty('--cx', at.x + 'px'); root.style.setProperty('--cy', at.y + 'px'); root.style.setProperty('--ty', stand.y + 'px');
    root.style.setProperty('--d', D + 'px'); root.style.setProperty('--h', H + 'px'); root.style.setProperty('--c', Math.max(26, H * .09) + 'px');
    var dim = el('bsm-dim', root), rays = el('bsm-rays', root), circle = el('bsm-circle', root, '<i class="r4"></i><i class="r3"></i><i class="r1"></i><i class="r2"></i>');
    var pillar = el('bsm-pillar', root);
    var card = el('bsm-card', root), inner = el('bsm-in', card);
    var img = new Image(); img.alt = ''; img.src = o.img || ''; inner.appendChild(img);
    if (window.LivingCards && o.role && LivingCards.has(o.role)) LivingCards.mount(inner, o.role);
    var title = el('bsm-title', root, (o.title || '') + (o.sub ? '<small>' + o.sub + '</small>' : ''));
    title.style.left = stand.x + 'px'; title.style.top = Math.min(Hh - 90, stand.y + H / 2 + 10) + 'px';

    var T = 3800, tf = function (x, y, s, rx) { return 'translate(' + x + 'px,' + y + 'px) translate(-50%,-50%) perspective(900px) rotateX(' + rx + 'deg) scale(' + s + ')'; };
    card.style.left = card.style.top = '0';
    card.style.marginLeft = '0';
    var flat = { x: at.x, y: at.y - H * .05 };
    card.animate([
      { transform: tf(from.x, from.y, .16, 68), opacity: 0, offset: 0 },
      { transform: tf(from.x, from.y - 20, .22, 68), opacity: 1, offset: .07 },
      { transform: tf(flat.x, flat.y, .5, 72), opacity: 1, offset: .24, easing: 'cubic-bezier(.2,.8,.2,1.25)' },
      { transform: tf(stand.x, stand.y, 1, 0), opacity: 1, offset: .38 },
      { transform: tf(stand.x, stand.y - 6, 1.02, 0), opacity: 1, offset: .62 },
      { transform: tf(stand.x, stand.y, 1, 0), opacity: 1, offset: .8 },
      { transform: tf(from.x, from.y, .14, 30), opacity: 0, offset: 1 }
    ], { duration: T, easing: 'ease-in-out', fill: 'forwards' });
    circle.animate([{ opacity: 0, transform: 'translate(' + at.x + 'px,' + at.y + 'px) scaleY(.36) scale(.2)' }, { opacity: 1, transform: 'translate(' + at.x + 'px,' + at.y + 'px) scaleY(.36) scale(1)', offset: .14 },
      { opacity: 1, transform: 'translate(' + at.x + 'px,' + at.y + 'px) scaleY(.36) scale(1)', offset: .8 }, { opacity: 0, transform: 'translate(' + at.x + 'px,' + at.y + 'px) scaleY(.36) scale(1.3)' }], { duration: T, fill: 'forwards' });
    dim.animate([{ opacity: 0 }, { opacity: 1, offset: .15 }, { opacity: 1, offset: .82 }, { opacity: 0 }], { duration: T, fill: 'forwards' });
    pillar.animate([{ opacity: 0, transform: 'translate(' + at.x + 'px,calc(' + at.y + 'px - 140vh)) scaleX(.2)' }, { opacity: 0, offset: .26 },
      { opacity: 1, transform: 'translate(' + at.x + 'px,calc(' + at.y + 'px - 140vh)) scaleX(1.1)', offset: .36 },
      { opacity: .35, transform: 'translate(' + at.x + 'px,calc(' + at.y + 'px - 140vh)) scaleX(.8)', offset: .6 }, { opacity: 0 }], { duration: T, fill: 'forwards' });
    rays.animate([{ opacity: 0 }, { opacity: 0, offset: .33 }, { opacity: 1, offset: .4 }, { opacity: .7, offset: .78 }, { opacity: 0, offset: .86 }], { duration: T, fill: 'forwards' });
    title.animate([{ opacity: 0, transform: 'translate(-50%,14px) scale(.7)' }, { opacity: 0, offset: .38 }, { opacity: 1, transform: 'translate(-50%,0) scale(1.08)', offset: .44 },
      { opacity: 1, transform: 'translate(-50%,0) scale(1)', offset: .78 }, { opacity: 0, transform: 'translate(-50%,-10px) scale(1)', offset: .85 }], { duration: T, fill: 'forwards' });

    var timers = [];
    function later(ms, f) { timers.push(setTimeout(f, ms)); }
    later(T * .05, whoosh);
    later(T * .38, function () {
      boom();
      if (o.shake && o.shake.animate) o.shake.animate([{ translate: '0 0' }, { translate: '0 6px' }, { translate: '0 -4px' }, { translate: '0 2px' }, { translate: '0 0' }], { duration: 320 });
      burst(root, stand.x, stand.y + H * .45, 18, 1);
    });
    if ((o.role === 'tycoon' || o.coins) && o.role !== 'none') {
      // three coins rise out of the bank on the table and fly into his raised hand
      var hand = { x: stand.x + (357 / 429 - .5) * CW, y: stand.y + (128 / 600 - .5) * H };
      var n = o.coins || 3;
      for (var i = 0; i < n; i++) (function (k) {
        later(T * .45 + k * 260, function () {
          var sx = at.x + (k - (n - 1) / 2) * D * .28, sy = at.y + H * .02;
          var c = el('bsm-coin', root, '$');
          c.animate([
            { transform: 'translate(' + sx + 'px,' + sy + 'px) scale(.3) rotateY(0deg)', opacity: 0 },
            { transform: 'translate(' + sx + 'px,' + (sy - 30) + 'px) scale(1) rotateY(360deg)', opacity: 1, offset: .35 },
            { transform: 'translate(' + ((sx + hand.x) / 2) + 'px,' + (Math.min(sy, hand.y) - 60) + 'px) scale(1.1) rotateY(720deg)', opacity: 1, offset: .7 },
            { transform: 'translate(' + hand.x + 'px,' + hand.y + 'px) scale(.55) rotateY(1080deg)', opacity: 1 }
          ], { duration: 720, easing: 'cubic-bezier(.4,0,.3,1)', fill: 'forwards' });
          later(720, function () { c.remove(); ding(k); burst(root, hand.x, hand.y, 10, .6); });
        });
      })(i);
    }
    return new Promise(function (res) {
      later(T + 60, function () { root.remove(); if (o.onDone) o.onDone(); res(); });
    });
  }
  // little gold sparks flying out of a point
  function burst(root, x, y, n, power) {
    for (var i = 0; i < n; i++) {
      var s = el('bsm-spark', root), a = Math.random() * Math.PI * 2, r = (40 + Math.random() * 80) * power;
      s.animate([{ transform: 'translate(' + x + 'px,' + y + 'px) scale(1)', opacity: 1 },
        { transform: 'translate(' + (x + Math.cos(a) * r) + 'px,' + (y + Math.sin(a) * r * .6 - 20) + 'px) scale(.2)', opacity: 0 }],
        { duration: 500 + Math.random() * 400, easing: 'cubic-bezier(.1,.8,.3,1)', fill: 'forwards' });
      (function (sp) { setTimeout(function () { sp.remove(); }, 950); })(s);
    }
  }

  window.BluffFX = window.BluffFX || {};
  window.BluffFX.summon = summon;
})();
