/* Bluff City - "OBJECTION!" challenge burst
 * Include once:  <script src="objection.js"></script>
 * Play it:       BluffFX.objection({ by: 'Sara', target: 'Adnan' })
 *                -> returns a Promise that resolves when the animation is done (~1.9s)
 * Options: text (default 'OBJECTION!'), by, target, shake (element to shake, default
 *          document.body), sound (default true).
 * The overlay never blocks clicks and fades out so the whole table is visible again.
 */
(function () {
  var css =
    '.bfx{position:fixed;left:0;top:0;width:100vw;height:100vh;height:100dvh;z-index:9999;pointer-events:none;display:flex;align-items:center;justify-content:center;overflow:hidden}' +
    '.bfx-flash{position:absolute;inset:0;background:radial-gradient(circle at 50% 50%,#ffffff 0%,#e9d5ff 18%,#a855f7 40%,#a855f700 75%);opacity:0;animation:bfx-flash .5s ease-out forwards}' +
    '.bfx-bolts{position:absolute;inset:0;width:100%;height:100%;overflow:visible}' +
    '.bfx-bolt{opacity:0;animation:bfx-bolt .42s linear forwards}' +
    '.bfx-bolt .o{fill:none;stroke:#a855f7;stroke-width:9;stroke-linejoin:round;stroke-linecap:round;opacity:.55;filter:blur(3px)}' +
    '.bfx-bolt .m{fill:none;stroke:#c4b5fd;stroke-width:4;stroke-linejoin:round;stroke-linecap:round}' +
    '.bfx-bolt .c{fill:none;stroke:#fff;stroke-width:1.6;stroke-linejoin:round;stroke-linecap:round}' +
    '.bfx-bolt .b{stroke-width:.6}' +
    '.bfx-zap{position:absolute;inset:0;background:#efe4ff;mix-blend-mode:screen;opacity:0;animation:bfx-zap .42s linear forwards}' +
    '.bfx-dim{position:absolute;inset:0;background:#0b0a10;opacity:0;animation:bfx-dim 1.9s ease forwards}' +
    '.bfx-rays{position:absolute;left:50%;top:50%;width:220vmax;height:220vmax;margin:-110vmax 0 0 -110vmax;' +
    'background:repeating-conic-gradient(from 0deg,#a855f740 0deg 5deg,#a855f700 5deg 10deg,#22c55e30 10deg 15deg,#22c55e00 15deg 20deg);' +
    '-webkit-mask-image:radial-gradient(circle,#000 0,#000 12%,transparent 45%);mask-image:radial-gradient(circle,#000 0,#000 12%,transparent 45%);' +
    'opacity:0;animation:bfx-rays 1.9s ease-out forwards}' +
    '.bfx-band{position:absolute;left:-10%;right:-10%;top:50%;height:clamp(120px,26vmin,210px);margin-top:calc(clamp(120px,26vmin,210px)/-2);' +
    'background:linear-gradient(180deg,#d8b4fe 0 3px,#7c3aed 3px 6px,#053d24 6px,#0c7a45 30%,#16a34a 48%,#0c7a45 66%,#053d24 calc(100% - 6px),#7c3aed calc(100% - 6px) calc(100% - 3px),#d8b4fe calc(100% - 3px));' +
    'box-shadow:0 0 40px #000c,0 0 26px #a855f766,0 0 0 1px #000;transform:rotate(-6deg);transform-origin:50% 50%;clip-path:inset(0 100% 0 0);animation:bfx-band 1.9s cubic-bezier(.2,.9,.2,1) forwards}' +
    '.bfx-word{position:relative;margin-top:-.14em;max-width:94vw;text-align:center;font:900 clamp(34px,10.5vw,124px)/1 Georgia,"Times New Roman",serif;letter-spacing:.02em;font-style:italic;color:#e9d5ff;' +
    'background:linear-gradient(170deg,#ffffff 0%,#f3e8ff 22%,#c084fc 44%,#7c3aed 52%,#a855f7 62%,#f5d0fe 82%,#ffffff 100%);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;' +
    'filter:drop-shadow(0 3px 0 #2e1065) drop-shadow(0 6px 0 #14052e) drop-shadow(0 0 14px #c084fccc) drop-shadow(0 0 22px #000a);' +
    'transform:rotate(-6deg) scale(3);opacity:0;animation:bfx-word 1.9s cubic-bezier(.2,1.6,.4,1) forwards;white-space:nowrap}' +
    '.bfx-who{position:absolute;left:0;right:0;top:calc(50% + clamp(70px,15vmin,120px));text-align:center;font:700 clamp(14px,3.6vw,22px)/1.2 system-ui,sans-serif;' +
    'color:#f1ece2;text-shadow:0 2px 8px #000,0 0 2px #000;letter-spacing:.06em;text-transform:uppercase;opacity:0;transform:translateY(10px);animation:bfx-who 1.9s ease forwards}' +
    '.bfx-who b{color:#d8b4fe}' +
    '.bfx-card{position:absolute;left:50%;top:50%;width:clamp(26px,6vmin,46px);aspect-ratio:5/7;margin:-20px 0 0 -16px;border-radius:5px;' +
    'background:#f4efff;border:2px solid #a855f7;box-shadow:0 4px 10px #000a;display:flex;align-items:center;justify-content:center;font:700 clamp(14px,3.4vmin,24px)/1 Georgia,serif;' +
    'opacity:0;animation:bfx-card 1.1s cubic-bezier(.15,.8,.3,1) forwards}' +
    '.bfx-shake{animation:bfx-shake .45s cubic-bezier(.36,.07,.19,.97) both}' +
    '@keyframes bfx-flash{0%{opacity:.95}100%{opacity:0}}' +
    '@keyframes bfx-bolt{0%{opacity:0}6%{opacity:1}20%{opacity:.15}32%{opacity:1}55%{opacity:.85}100%{opacity:0}}' +
    '@keyframes bfx-zap{0%{opacity:0}6%{opacity:.5}20%{opacity:0}32%{opacity:.3}100%{opacity:0}}' +
    '@keyframes bfx-dim{0%{opacity:0}10%{opacity:.55}75%{opacity:.55}100%{opacity:0}}' +
    '@keyframes bfx-rays{0%{opacity:0;transform:rotate(0) scale(.6)}12%{opacity:1}75%{opacity:.8}100%{opacity:0;transform:rotate(25deg) scale(1.05)}}' +
    '@keyframes bfx-band{0%{clip-path:inset(0 100% 0 0);transform:rotate(-6deg) translateX(0)}14%{clip-path:inset(0 0 0 0)}78%{clip-path:inset(0 0 0 0);transform:rotate(-6deg) translateX(0);opacity:1}100%{clip-path:inset(0 0 0 0);transform:rotate(-6deg) translateX(30%);opacity:0}}' +
    '@keyframes bfx-word{0%{opacity:0;transform:rotate(-6deg) scale(3)}8%{opacity:0}20%{opacity:1;transform:rotate(-6deg) scale(1)}70%{opacity:1;transform:rotate(-6deg) scale(1.06)}100%{opacity:0;transform:rotate(-6deg) scale(1.5)}}' +
    '@keyframes bfx-who{0%,25%{opacity:0;transform:translateY(10px)}35%,75%{opacity:1;transform:none}100%{opacity:0}}' +
    '@keyframes bfx-card{0%{opacity:0;transform:translate(0,0) rotate(0) scale(.3)}15%{opacity:1}100%{opacity:0;transform:translate(var(--dx),var(--dy)) rotate(var(--r)) scale(1)}}' +
    '@keyframes bfx-shake{10%,90%{transform:translate(-2px,1px)}20%,80%{transform:translate(5px,-3px)}30%,50%,70%{transform:translate(-9px,4px) rotate(-.6deg)}40%,60%{transform:translate(9px,-4px) rotate(.6deg)}}' +
    '@media (prefers-reduced-motion:reduce){.bfx-word{animation:bfx-fade 1.9s ease forwards;transform:rotate(-6deg)}.bfx-band{animation:bfx-fade 1.9s ease forwards;transform:rotate(-6deg)}.bfx-rays,.bfx-card,.bfx-flash,.bfx-bolts,.bfx-zap{display:none}.bfx-shake{animation:none}}' +
    '@keyframes bfx-fade{0%{opacity:0}15%,75%{opacity:1}100%{opacity:0}}';

  var injected = false;
  function inject() {
    if (injected) return;
    injected = true;
    var s = document.createElement('style');
    s.textContent = css;
    document.head.appendChild(s);
  }

  var actx = null;
  function sound() {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
      var t = actx.currentTime;
      // low slam
      var o = actx.createOscillator(), g = actx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(150, t);
      o.frequency.exponentialRampToValueAtTime(42, t + 0.35);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.9, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
      o.connect(g).connect(actx.destination);
      o.start(t); o.stop(t + 0.5);
      // noise crack
      var len = actx.sampleRate * 0.25, buf = actx.createBuffer(1, len, actx.sampleRate), d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
      var n = actx.createBufferSource(), ng = actx.createGain(), f = actx.createBiquadFilter();
      f.type = 'highpass'; f.frequency.value = 900;
      n.buffer = buf; ng.gain.value = 0.35;
      n.connect(f).connect(ng).connect(actx.destination);
      n.start(t);
      // brassy stab
      [392, 494, 587].forEach(function (hz) {
        var so = actx.createOscillator(), sg = actx.createGain();
        so.type = 'sawtooth'; so.frequency.value = hz;
        sg.gain.setValueAtTime(0.0001, t + 0.08);
        sg.gain.exponentialRampToValueAtTime(0.07, t + 0.1);
        sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
        so.connect(sg).connect(actx.destination);
        so.start(t + 0.08); so.stop(t + 0.75);
      });
    } catch (e) { /* audio is optional */ }
  }

  // ---- lightning ----
  function crack(delay) { // short electric crackle to go with each strike
    try {
      if (!actx) return;
      var t = actx.currentTime + delay, len = Math.floor(actx.sampleRate * 0.18);
      var buf = actx.createBuffer(1, len, actx.sampleRate), d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2) * (Math.random() < 0.3 ? 1 : 0.3);
      var n = actx.createBufferSource(), g = actx.createGain(), f = actx.createBiquadFilter();
      f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = 0.7;
      n.buffer = buf; g.gain.value = 0.45;
      n.connect(f).connect(g).connect(actx.destination);
      n.start(t);
    } catch (e) {}
  }
  // jagged path between two points by repeated midpoint displacement
  function jag(x1, y1, x2, y2, rough) {
    var pts = [[x1, y1], [x2, y2]];
    for (var pass = 0; pass < 5; pass++) {
      var next = [pts[0]];
      for (var i = 1; i < pts.length; i++) {
        var a = pts[i - 1], b = pts[i];
        var dx = b[0] - a[0], dy = b[1] - a[1], len = Math.sqrt(dx * dx + dy * dy) || 1;
        var off = (Math.random() - 0.5) * len * rough;
        next.push([(a[0] + b[0]) / 2 - dy / len * off, (a[1] + b[1]) / 2 + dx / len * off], b);
      }
      pts = next;
    }
    return pts;
  }
  function boltSVG(pts, branch) {
    var s = pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
    var cls = branch ? ' b' : '';
    return '<polyline class="o' + cls + '" points="' + s + '"/><polyline class="m' + cls + '" points="' + s + '"/><polyline class="c' + cls + '" points="' + s + '"/>';
  }
  function strike(svg, root, delay, W, H, fromTop) {
    var x1 = W * (0.1 + Math.random() * 0.8), y1 = fromTop ? -20 : H + 20;
    var x2 = W * (0.3 + Math.random() * 0.4), y2 = H * 0.5 + (fromTop ? -H * 0.06 : H * 0.06);
    var main = jag(x1, y1, x2, y2, 0.35);
    var html = boltSVG(main);
    for (var k = 0; k < 3; k++) { // a few forks
      var p = main[3 + Math.floor(Math.random() * (main.length - 8))];
      var ang = Math.atan2(y2 - y1, x2 - x1) + (Math.random() < 0.5 ? -1 : 1) * (0.4 + Math.random() * 0.6);
      var L = Math.min(W, H) * (0.12 + Math.random() * 0.18);
      html += boltSVG(jag(p[0], p[1], p[0] + Math.cos(ang) * L, p[1] + Math.sin(ang) * L, 0.4), true);
    }
    var g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('class', 'bfx-bolt');
    g.style.animationDelay = delay + 's';
    g.innerHTML = html;
    svg.appendChild(g);
    var z = document.createElement('div');
    z.className = 'bfx-zap';
    z.style.animationDelay = delay + 's';
    root.insertBefore(z, root.firstChild.nextSibling);
    crack(delay);
  }

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }

  function objection(opts) {
    opts = opts || {};
    inject();
    var root = document.createElement('div');
    root.className = 'bfx';
    root.setAttribute('role', 'status');
    root.setAttribute('aria-live', 'assertive');
    var who = opts.by
      ? '<b>' + esc(opts.by) + '</b> calls ' + (opts.target ? '<b>' + esc(opts.target) + '</b>\u2019s' : 'the') + ' bluff'
      : '';
    root.innerHTML =
      '<div class="bfx-dim"></div><div class="bfx-rays"></div><div class="bfx-flash"></div><div class="bfx-band"></div>' +
      '<div class="bfx-word">' + esc(opts.text || 'OBJECTION!') + '</div>' +
      (who ? '<div class="bfx-who">' + who + '</div>' : '');

    var suits = ['\u2660', '\u2665', '\u2666', '\u2663'];
    var n = window.innerWidth < 600 ? 8 : 12;
    for (var i = 0; i < n; i++) {
      var c = document.createElement('div');
      c.className = 'bfx-card';
      var suit = suits[i % 4];
      c.textContent = suit;
      c.style.color = (suit === '\u2665' || suit === '\u2666') ? '#b3141f' : '#14121a';
      var ang = (i / n) * Math.PI * 2 + Math.random() * 0.4;
      var dist = 35 + Math.random() * 20;
      c.style.setProperty('--dx', (Math.cos(ang) * dist).toFixed(1) + 'vmax');
      c.style.setProperty('--dy', (Math.sin(ang) * dist).toFixed(1) + 'vmax');
      c.style.setProperty('--r', ((Math.random() * 2 - 1) * 540).toFixed(0) + 'deg');
      c.style.animationDelay = (0.12 + Math.random() * 0.08).toFixed(2) + 's';
      root.appendChild(c);
    }
    // Attach to <html>, not <body>: if anything shakes/transforms the body, a fixed overlay
    // inside it would centre on the whole page instead of the screen.
    document.documentElement.appendChild(root);
    if (opts.sound !== false) sound();

    // lightning: one strike with the slam, then two more crackling across the banner
    var W = window.innerWidth, H = window.innerHeight;
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'bfx-bolts');
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    root.insertBefore(svg, root.querySelector('.bfx-band'));
    strike(svg, root, 0.08, W, H, true);
    strike(svg, root, 0.5, W, H, false);
    strike(svg, root, 0.95, W, H, true);

    var target = opts.shake === false ? null : (opts.shake || document.querySelector('.wrap') || document.body);
    if (target) {
      setTimeout(function () {
        target.classList.remove('bfx-shake');
        void target.offsetWidth;
        target.classList.add('bfx-shake');
        setTimeout(function () { target.classList.remove('bfx-shake'); }, 500);
      }, 300);
    }
    if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) { try { navigator.vibrate([40, 30, 80]); } catch (e) {} }

    return new Promise(function (done) {
      setTimeout(function () { root.remove(); done(); }, 1950);
    });
  }

  window.BluffFX = window.BluffFX || {};
  window.BluffFX.objection = objection;
})();
