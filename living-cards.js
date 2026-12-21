/* Bluff City - living cards
 * Brings a full-art card to life without changing the art itself:
 *  - 3D tilt that follows the mouse / finger / phone tilt, with a moving glare
 *  - gold foil shine sweeping over the frame, title plate and badges
 *  - each character gets its own small effects painted on top of their picture
 * Use:  LivingCards.mount(cardElement, 'tycoon')   // the element must contain the card <img>
 * Everything is drawn in the card's own pixel space (429 x 600) so effects stay
 * pinned to the art at any size.
 */
(function () {
  var CW = 429, CH = 600;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  var css =
    '.lc{position:relative;transform-style:preserve-3d;will-change:transform;transition:box-shadow .3s}' +
    '.lc>img{display:block;width:100%;height:100%;object-fit:cover}' +
    '.lc-fx{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;border-radius:inherit}' +
    '.lc-glare{position:absolute;inset:0;pointer-events:none;border-radius:inherit;mix-blend-mode:overlay;' +
    'background:radial-gradient(circle at var(--gx,50%) var(--gy,30%),#ffffffaa 0%,#ffffff33 22%,#ffffff00 55%)}';
  var styled = false;
  function addStyle() { if (styled) return; styled = true; var s = document.createElement('style'); s.textContent = css; document.head.appendChild(s); }

  /* ---------- shared drawing helpers ---------- */
  function glow(color, size) {
    size = size || 64;
    var c = document.createElement('canvas'); c.width = c.height = size;
    var g = c.getContext('2d'), r = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    r.addColorStop(0, color); r.addColorStop(0.4, color.replace(/[\d.]+\)$/, '0.4)')); r.addColorStop(1, color.replace(/[\d.]+\)$/, '0)'));
    g.fillStyle = r; g.fillRect(0, 0, size, size); return c;
  }
  function starSprite() {
    var s = 96, c = document.createElement('canvas'); c.width = c.height = s;
    var g = c.getContext('2d'); g.translate(s / 2, s / 2); g.globalCompositeOperation = 'lighter';
    var core = g.createRadialGradient(0, 0, 0, 0, 0, s * .16); core.addColorStop(0, '#fffef0'); core.addColorStop(1, 'rgba(255,220,140,0)');
    g.fillStyle = core; g.beginPath(); g.arc(0, 0, s * .16, 0, 7); g.fill();
    for (var i = 0; i < 4; i++) {
      g.save(); g.rotate(i * Math.PI / 4); var long = i % 2 === 0;
      var ray = g.createLinearGradient(-s / 2, 0, s / 2, 0);
      ray.addColorStop(0, 'rgba(255,230,160,0)'); ray.addColorStop(.5, long ? '#fffbe8' : 'rgba(255,240,200,.6)'); ray.addColorStop(1, 'rgba(255,230,160,0)');
      g.fillStyle = ray; g.beginPath(); g.ellipse(0, 0, long ? s / 2 : s / 3.2, s * .022, 0, 0, 7); g.fill(); g.restore();
    }
    return c;
  }
  var SP = null;
  function sprites() {
    if (SP) return SP;
    SP = { smoke: glow('rgba(215,215,222,1)'), ember: glow('rgba(255,120,40,1)'), gold: glow('rgba(255,200,90,1)'),
      warm: glow('rgba(255,214,140,1)'), white: glow('rgba(255,255,255,1)'), star: starSprite() };
    return SP;
  }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function blit(ctx, sp, x, y, r, a) { if (a <= .004) return; ctx.globalAlpha = a > 1 ? 1 : a; ctx.drawImage(sp, x - r, y - r, r * 2, r * 2); }
  function roundRect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

  /* ---------- per-character scenes ---------- */
  var SCENES = {};

  // The Monopolist: cigar smoke, glowing ember, glinting coin and gold, twinkling skyline,
  // shimmering harbour, gold dust in the lamplight.
  SCENES.tycoon = {
    foil: '#f3c759',
    // gold parts of the card the foil shine runs over (card pixels)
    gold: function (ctx) {
      ctx.beginPath();
      ctx.rect(0, 0, CW, CH); ctx.rect(9, 9, CW - 18, CH - 18);                 // outer frame
      roundRect(ctx, 22, 515, 386, 47, 10);                                      // title plate
      ctx.moveTo(90, 52); ctx.arc(52, 52, 38, 0, 7);                             // BANKER badge
      roundRect(ctx, 312, 27, 98, 42, 20);                                       // x3 badge
    },
    init: function (s) {
      s.smoke = []; s.acc = 0; s.flash = []; s.nextGlint = 1;
      s.lights = [];
      var zones = [[92, 14, 140, 118], [140, 10, 172, 90], [172, 40, 226, 118], [238, 10, 300, 60]];
      zones.forEach(function (z) {
        var n = Math.round((z[2] - z[0]) * (z[3] - z[1]) / 110);
        for (var i = 0; i < n; i++) s.lights.push({ x: rnd(z[0], z[2]), y: rnd(z[1], z[3]), ph: rnd(0, 7), sp: rnd(.4, 2.2), a: rnd(.15, .6), off: Math.random() < .2 ? rnd(0, 14) : -1 });
      });
      s.dust = [];
      for (var d = 0; d < 40; d++) s.dust.push({ x: rnd(10, 420), y: rnd(150, 350), vx: rnd(-3, 3), vy: rnd(-7, -2), r: rnd(.8, 2), ph: rnd(0, 7) });
    },
    GLINTS: [
      { x: 357, y: 124, s: 22 },   // coin
      { x: 351, y: 133, s: 14 },   // coin edge
      { x: 247, y: 170, s: 14 },   // tie knot
      { x: 392, y: 205, s: 16 },   // watch
      { x: 408, y: 300, s: 15 },   // coin stack
      { x: 404, y: 334, s: 13 },   // coin stack
      { x: 268, y: 276, s: 12 },   // watch chain
      { x: 160, y: 12, s: 16 }     // tower spire
    ],
    step: function (s, t, dt) {
      // smoke from the cigar's lit end
      s.acc += dt * 16;
      while (s.acc > 1) { s.acc--; s.smoke.push({ x: 112 + rnd(-2, 2), y: 98, vx: rnd(-1, 4), vy: rnd(-20, -13), age: 0, life: rnd(3.5, 5.5), ph: rnd(0, 7), r0: rnd(3, 5) }); }
      for (var i = s.smoke.length - 1; i >= 0; i--) {
        var p = s.smoke[i]; p.age += dt;
        if (p.age > p.life) { s.smoke.splice(i, 1); continue; }
        p.x += (p.vx + Math.sin(p.age * 1.6 + p.ph) * 6) * dt; p.y += p.vy * dt; p.vy *= 1 - .05 * dt;
      }
      for (i = 0; i < s.dust.length; i++) {
        var q = s.dust[i]; q.x += (q.vx + Math.sin(t * .8 + q.ph) * 2) * dt; q.y += q.vy * dt;
        if (q.y < 120) { q.y = 350; q.x = rnd(10, 420); }
      }
      s.nextGlint -= dt;
      if (s.nextGlint <= 0) {
        var g = Math.random() < .35 ? this.GLINTS[0] : this.GLINTS[(Math.random() * this.GLINTS.length) | 0];
        s.flash.push({ x: g.x, y: g.y, s: g.s * 1.9, age: 0, life: .8, rot: rnd(-.3, .3) });
        s.nextGlint = rnd(.3, .8);
      }
      for (i = s.flash.length - 1; i >= 0; i--) { s.flash[i].age += dt; if (s.flash[i].age > s.flash[i].life) s.flash.splice(i, 1); }
    },
    draw: function (ctx, s, t, SPR) {
      var i, a;
      // skyline windows twinkling
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = '#ffd27a';
      for (i = 0; i < s.lights.length; i++) {
        var L = s.lights[i];
        a = L.a * (.6 + .4 * Math.sin(t * L.sp + L.ph));
        if (L.off >= 0 && ((t + L.off) % 14) < 2) a *= .1;
        ctx.globalAlpha = Math.min(1, a * 1.8); ctx.fillRect(L.x - .5, L.y - .5, 2.2, 2.6);
      }
      // harbour shimmer: little light streaks sliding on the water
      for (i = 0; i < 14; i++) {
        var wx = 95 + ((i * 37 + t * (8 + i % 3 * 4)) % 125), wy = 98 + (i * 7) % 22;
        ctx.globalAlpha = .45 + .35 * Math.sin(t * 2 + i);
        ctx.fillRect(wx, wy, 7 + (i % 3) * 4, 1.5);
      }
      // warm lamp glow, slow breathing light top-left
      blit(ctx, SPR.warm, 12, 70, 75, .32 + .14 * Math.sin(t * 1.3));
      // cigar ember
      var e = .55 + .3 * Math.sin(t * 2.4) + .15 * Math.sin(t * 7.1);
      blit(ctx, SPR.ember, 111, 101, 16, e); blit(ctx, SPR.ember, 111, 101, 30, e * .35);
      blit(ctx, SPR.white, 111, 101, 3.5, e);
      // smoke
      ctx.globalCompositeOperation = 'screen';
      for (i = 0; i < s.smoke.length; i++) {
        var p = s.smoke[i], u = p.age / p.life;
        blit(ctx, SPR.smoke, p.x, p.y, p.r0 + p.age * 9, .6 * Math.min(1, p.age / .5) * Math.pow(1 - u, 1.3));
      }
      ctx.globalCompositeOperation = 'lighter';
      // coin: steady warm glow
      var cp = Math.pow(.5 + .5 * Math.sin(t * 2.2), 2); blit(ctx, SPR.gold, 357, 128, 34, .4 + .45 * cp); blit(ctx, SPR.white, 357, 127, 7, .3 + .5 * cp);
      // gold dust floating in the light
      for (i = 0; i < s.dust.length; i++) {
        var q = s.dust[i];
        blit(ctx, SPR.gold, q.x, q.y, q.r * 3.6, .55 + .45 * Math.sin(t * 2.5 + q.ph));
      }
      // star glints
      for (i = 0; i < s.flash.length; i++) {
        var f = s.flash[i], fu = f.age / f.life, sz = f.s * Math.sin(fu * Math.PI);
        ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.rot + fu * .7);
        ctx.globalAlpha = Math.sin(fu * Math.PI); ctx.drawImage(SPR.star, -sz, -sz, sz * 2, sz * 2); ctx.restore();
      }
    }
  };

  /* ---------- helpers shared by the other six cards ---------- */
  // the frame, title plate and both badges sit in the same place on every card
  function FRAME(ctx) {
    ctx.beginPath();
    ctx.rect(0, 0, CW, CH); ctx.rect(9, 9, CW - 18, CH - 18);
    roundRect(ctx, 22, 515, 386, 47, 10);
    ctx.moveTo(90, 52); ctx.arc(52, 52, 38, 0, 7);
    roundRect(ctx, 312, 27, 98, 42, 20);
  }
  var CACHE = {};
  function G(rgb) { return CACHE['g' + rgb] || (CACHE['g' + rgb] = glow('rgba(' + rgb + ',1)')); }
  function STAR(rgb) {
    if (CACHE['s' + rgb]) return CACHE['s' + rgb];
    var s = 96, c = document.createElement('canvas'); c.width = c.height = s;
    var g = c.getContext('2d'); g.translate(s / 2, s / 2); g.globalCompositeOperation = 'lighter';
    var core = g.createRadialGradient(0, 0, 0, 0, 0, s * .16); core.addColorStop(0, '#ffffff'); core.addColorStop(1, 'rgba(' + rgb + ',0)');
    g.fillStyle = core; g.beginPath(); g.arc(0, 0, s * .16, 0, 7); g.fill();
    for (var i = 0; i < 4; i++) {
      g.save(); g.rotate(i * Math.PI / 4); var long = i % 2 === 0;
      var ray = g.createLinearGradient(-s / 2, 0, s / 2, 0);
      ray.addColorStop(0, 'rgba(' + rgb + ',0)'); ray.addColorStop(.5, long ? '#ffffff' : 'rgba(' + rgb + ',.7)'); ray.addColorStop(1, 'rgba(' + rgb + ',0)');
      g.fillStyle = ray; g.beginPath(); g.ellipse(0, 0, long ? s / 2 : s / 3.2, s * .022, 0, 0, 7); g.fill(); g.restore();
    }
    return (CACHE['s' + rgb] = c);
  }
  // twinkling windows / city lights inside rectangles [x0,y0,x1,y1]
  function Lights(zones, per) {
    var L = [];
    zones.forEach(function (z) {
      var n = Math.round((z[2] - z[0]) * (z[3] - z[1]) / (per || 110));
      for (var i = 0; i < n; i++) L.push({ x: rnd(z[0], z[2]), y: rnd(z[1], z[3]), ph: rnd(0, 7), sp: rnd(.4, 2.2), a: rnd(.2, .65), off: Math.random() < .2 ? rnd(0, 14) : -1 });
    });
    return L;
  }
  function drawLights(ctx, L, t, color) {
    ctx.fillStyle = color;
    for (var i = 0; i < L.length; i++) {
      var l = L[i], a = l.a * (.6 + .4 * Math.sin(t * l.sp + l.ph));
      if (l.off >= 0 && ((t + l.off) % 14) < 2) a *= .1;
      ctx.globalAlpha = Math.min(1, a * 1.8); ctx.fillRect(l.x - .5, l.y - .5, 2.2, 2.6);
    }
  }
  // star glints that pop on shiny spots: list of {x,y,s}
  function Glints(list, min, max) { this.list = list; this.min = min; this.max = max; this.next = .3; this.f = []; }
  Glints.prototype.step = function (dt) {
    this.next -= dt;
    if (this.next <= 0) {
      var g = this.list[(Math.random() * this.list.length) | 0];
      this.f.push({ x: g.x, y: g.y, s: g.s * 1.9, age: 0, life: .8, rot: rnd(-.3, .3) });
      this.next = rnd(this.min, this.max);
    }
    for (var i = this.f.length - 1; i >= 0; i--) { this.f[i].age += dt; if (this.f[i].age > this.f[i].life) this.f.splice(i, 1); }
  };
  Glints.prototype.draw = function (ctx, sp) {
    for (var i = 0; i < this.f.length; i++) {
      var f = this.f[i], u = f.age / f.life, k = Math.sin(u * Math.PI), sz = f.s * k;
      ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.rot + u * .7);
      ctx.globalAlpha = k; ctx.drawImage(sp, -sz, -sz, sz * 2, sz * 2); ctx.restore();
    }
  };
  // slanted rain streaks over the picture (stops above the text box)
  function Rain(n, slant, vMin, vMax, lMin, lMax) {
    var r = { d: [], slant: slant, splash: [] };
    for (var i = 0; i < n; i++) r.d.push({ x: rnd(-40, CW), y: rnd(0, 352), v: rnd(vMin, vMax), l: rnd(lMin, lMax) });
    return r;
  }
  function stepRain(r, dt, splashRate, sx0, sx1, sy0, sy1) {
    for (var i = 0; i < r.d.length; i++) {
      var d = r.d[i]; d.y += d.v * dt; d.x += d.v * r.slant * dt;
      if (d.y > 352) { d.y = rnd(-30, 0); d.x = rnd(-40, CW); }
    }
    if (splashRate) {
      r.acc = (r.acc || 0) + dt * splashRate;
      while (r.acc > 1) { r.acc--; r.splash.push({ x: rnd(sx0, sx1), y: rnd(sy0, sy1), age: 0 }); }
      for (i = r.splash.length - 1; i >= 0; i--) { r.splash[i].age += dt; if (r.splash[i].age > .35) r.splash.splice(i, 1); }
    }
  }
  function drawRain(ctx, r, color, alpha, width) {
    ctx.save(); ctx.beginPath(); ctx.rect(9, 9, CW - 18, 343); ctx.clip();
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.globalAlpha = alpha; ctx.beginPath();
    for (var i = 0; i < r.d.length; i++) { var d = r.d[i]; ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - d.l * r.slant, d.y - d.l); }
    ctx.stroke();
    ctx.lineWidth = 1;
    for (i = 0; i < r.splash.length; i++) {
      var s = r.splash[i], u = s.age / .35;
      ctx.globalAlpha = alpha * 1.6 * (1 - u); ctx.beginPath(); ctx.ellipse(s.x, s.y, 1 + u * 7, .5 + u * 2.2, 0, 0, 7); ctx.stroke();
    }
    ctx.restore();
  }
  // jagged lightning: a list of points from (x1,y1) to (x2,y2)
  function makeBolt(x1, y1, x2, y2, d) {
    var out = [[x1, y1]];
    (function split(ax, ay, bx, by, dd, depth) {
      if (!depth) { out.push([bx, by]); return; }
      var nx = -(by - ay), ny = bx - ax, len = Math.hypot(nx, ny) || 1, o = rnd(-dd, dd);
      var mx = (ax + bx) / 2 + nx / len * o, my = (ay + by) / 2 + ny / len * o;
      split(ax, ay, mx, my, dd / 2, depth - 1); split(mx, my, bx, by, dd / 2, depth - 1);
    })(x1, y1, x2, y2, d, 5);
    return out;
  }
  function drawBolt(ctx, p, rgb, a) {
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    [[7, .16, 'rgb(' + rgb + ')'], [3, .5, 'rgb(' + rgb + ')'], [1.2, 1, '#ffffff']].forEach(function (w) {
      ctx.globalAlpha = a * w[1]; ctx.strokeStyle = w[2]; ctx.lineWidth = w[0]; ctx.beginPath(); ctx.moveTo(p[0][0], p[0][1]);
      for (var k = 1; k < p.length; k++) ctx.lineTo(p[k][0], p[k][1]);
      ctx.stroke();
    });
  }
  function Motes(n, x0, x1, y0, y1, vy) {
    var m = [];
    for (var i = 0; i < n; i++) m.push({ x: rnd(x0, x1), y: rnd(y0, y1), vx: rnd(-3, 3), vy: vy * rnd(.5, 1.3), r: rnd(.8, 2), ph: rnd(0, 7), x0: x0, x1: x1, y0: y0, y1: y1 });
    return m;
  }
  function stepMotes(m, t, dt) {
    for (var i = 0; i < m.length; i++) {
      var q = m[i]; q.x += (q.vx + Math.sin(t * .8 + q.ph) * 3) * dt; q.y += q.vy * dt;
      if (q.y < q.y0) { q.y = q.y1; q.x = rnd(q.x0, q.x1); } else if (q.y > q.y1) { q.y = q.y0; q.x = rnd(q.x0, q.x1); }
    }
  }
  function drawMotes(ctx, m, t, sp, size, alpha) {
    for (var i = 0; i < m.length; i++) { var q = m[i]; blit(ctx, sp, q.x, q.y, q.r * size, alpha * (.55 + .45 * Math.sin(t * 2.5 + q.ph))); }
  }
  function flick(t, seed) { return .75 + .15 * Math.sin(t * 9 + seed) + .1 * Math.sin(t * 23 + seed * 3); }

  // The Dictator: candle flames, purple lightning in the tall windows, a charged pointing finger
  // sending sparks toward his target, gleaming brass buttons.
  SCENES.general = {
    foil: '#c08bff', gold: FRAME,
    init: function (s) {
      s.lights = Lights([[262, 120, 300, 330], [330, 60, 400, 330], [300, 190, 330, 330]], 90);
      s.glints = new Glints([{ x: 84, y: 210, s: 12 }, { x: 103, y: 270, s: 12 }, { x: 117, y: 330, s: 12 }, { x: 24, y: 165, s: 14 }, { x: 72, y: 120, s: 10 }, { x: 229, y: 190, s: 12 }], .4, 1);
      s.motes = Motes(26, 150, 420, 40, 340, -8);
      s.sparks = []; s.sAcc = 0; s.next = 1.5; s.bolt = null;
    },
    FLAMES: [[160, 151], [169, 146], [178, 150], [187, 156], [409, 232], [419, 238]],
    step: function (s, t, dt) {
      s.glints.step(dt); stepMotes(s.motes, t, dt);
      s.sAcc += dt * 7;
      while (s.sAcc > 1) { s.sAcc--; s.sparks.push({ x: 336, y: 268, vx: rnd(25, 60), vy: rnd(-12, 14), age: 0, life: rnd(.6, 1.2) }); }
      for (var i = s.sparks.length - 1; i >= 0; i--) { var p = s.sparks[i]; p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.age > p.life) s.sparks.splice(i, 1); }
      s.next -= dt;
      if (s.next <= 0) { var x = rnd(285, 395); s.bolt = { p: makeBolt(x, 12, x + rnd(-40, 40), rnd(170, 290), 60), age: 0 }; s.next = rnd(3, 6); }
      if (s.bolt) { s.bolt.age += dt; if (s.bolt.age > .55) s.bolt = null; }
    },
    draw: function (ctx, s, t) {
      ctx.globalCompositeOperation = 'lighter';
      drawLights(ctx, s.lights, t, '#dcbcff');
      if (s.bolt) {
        var u = s.bolt.age / .55, a = (1 - u) * (u < .15 || (u > .3 && u < .42) ? 1 : .45);
        ctx.save(); ctx.beginPath(); ctx.rect(255, 12, 160, 330); ctx.clip();
        ctx.globalAlpha = a * .28; ctx.fillStyle = '#b98cff'; ctx.fillRect(255, 12, 160, 330);
        drawBolt(ctx, s.bolt.p, '190,140,255', a);
        ctx.restore();
      }
      var f = this.FLAMES;
      for (var i = 0; i < f.length; i++) {
        var k = flick(t, i * 1.7);
        blit(ctx, G('255,150,60'), f[i][0], f[i][1], 13 * k, .55 * k);
        blit(ctx, G('255,235,190'), f[i][0], f[i][1] - 1, 3.2 * k, .95);
      }
      var p = Math.pow(.5 + .5 * Math.sin(t * 3), 2);
      blit(ctx, G('180,110,255'), 335, 268, 30 + 8 * p, .35 + .4 * p);
      blit(ctx, G('255,255,255'), 335, 268, 5, .5 + .4 * p);
      for (i = 0; i < s.sparks.length; i++) { var q = s.sparks[i], qa = 1 - q.age / q.life; blit(ctx, G('200,150,255'), q.x, q.y, 4, qa * .9); }
      drawMotes(ctx, s.motes, t, G('200,150,255'), 3, .5);
      s.glints.draw(ctx, STAR('255,215,150'));
    }
  };

  // Bodyguard: the hex shield ripples out from his palm, sparks crackle on its rim,
  // the radio light blinks, light slides across his sunglasses.
  SCENES.blocker = {
    foil: '#6cbcff', gold: FRAME,
    CX: 342, CY: 215, RX: 84, RY: 148, HX: 333, HY: 262,
    init: function (s) {
      s.lights = Lights([[12, 60, 105, 330], [270, 20, 420, 75]], 100);
      s.hex = []; var r = 14, w = Math.sqrt(3) * r;
      for (var row = 0, y = this.CY - this.RY; y < this.CY + this.RY; row++, y += r * 1.5)
        for (var x = this.CX - this.RX + (row % 2 ? w / 2 : 0); x < this.CX + this.RX; x += w) {
          var e = Math.pow((x - this.CX) / this.RX, 2) + Math.pow((y - this.CY) / this.RY, 2);
          if (e < 1) s.hex.push({ x: x, y: y, d: Math.hypot(x - this.HX, y - this.HY), e: e, ph: rnd(0, 7) });
        }
      s.arc = null; s.next = 1;
    },
    step: function (s, t, dt) {
      s.next -= dt;
      if (s.next <= 0) {
        var a0 = rnd(0, 6.28), a1 = a0 + rnd(.4, .9);
        s.arc = { p: makeBolt(this.CX + Math.cos(a0) * this.RX, this.CY + Math.sin(a0) * this.RY, this.CX + Math.cos(a1) * this.RX, this.CY + Math.sin(a1) * this.RY, 14), age: 0 };
        s.next = rnd(.8, 2.2);
      }
      if (s.arc) { s.arc.age += dt; if (s.arc.age > .3) s.arc = null; }
    },
    draw: function (ctx, s, t) {
      ctx.globalCompositeOperation = 'lighter';
      drawLights(ctx, s.lights, t, '#a8d8ff');
      // ripple rings travel out from the palm every 2 seconds
      var R = (t * 130) % 260, fade = 1 - R / 260, r = 13;
      ctx.lineWidth = 1.3; ctx.strokeStyle = '#9ad8ff'; ctx.fillStyle = '#5fb0ff';
      for (var i = 0; i < s.hex.length; i++) {
        var h = s.hex[i], k = Math.exp(-Math.pow((h.d - R) / 18, 2)) * fade;
        var a = .1 + .08 * Math.sin(t * 2 + h.ph) + .85 * k + (h.e > .82 ? .15 : 0);
        ctx.globalAlpha = Math.min(1, a);
        ctx.beginPath();
        for (var j = 0; j < 6; j++) { var an = Math.PI / 6 + j * Math.PI / 3, px = h.x + Math.cos(an) * r, py = h.y + Math.sin(an) * r; j ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
        ctx.closePath(); ctx.stroke();
        if (k > .2) { ctx.globalAlpha = k * .3; ctx.fill(); }
      }
      blit(ctx, G('120,190,255'), this.HX, this.HY, 50, .3 + .25 * Math.sin(t * 2.5));
      if (s.arc) drawBolt(ctx, s.arc.p, '120,200,255', 1 - s.arc.age / .3);
      // radio light
      var on = (t % 1.3) < .18;
      blit(ctx, G('255,60,60'), 106, 92, on ? 9 : 4, on ? 1 : .25);
      // light sliding across the sunglasses every 4 seconds
      var g = ((t % 4) / 1.1);
      if (g < 1) {
        ctx.save(); ctx.beginPath(); ctx.ellipse(141, 88, 21, 12, -.15, 0, 7); ctx.ellipse(184, 78, 18, 11, -.15, 0, 7); ctx.clip();
        var x = 110 + g * 110, gr = ctx.createLinearGradient(x - 12, 0, x + 12, 0);
        gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.globalAlpha = 1; ctx.fillStyle = gr; ctx.fillRect(100, 55, 120, 50); ctx.restore();
      }
    }
  };

  // The Dishonored: rain on the highway, splashes on the road, buzzing street lamps,
  // drifting mist, a car's headlights coming out of the dark, his coin glinting.
  SCENES.thief = {
    foil: '#46d6cb', gold: FRAME,
    init: function (s) {
      s.rain = Rain(90, .1, 520, 720, 10, 18);
      s.glints = new Glints([{ x: 66, y: 158, s: 20 }, { x: 61, y: 168, s: 12 }, { x: 214, y: 245, s: 10 }], .35, .9);
      s.mist = []; for (var i = 0; i < 7; i++) s.mist.push({ x: rnd(-60, 430), y: rnd(150, 260), v: rnd(5, 11), r: rnd(40, 70) });
      s.car = -2;
    },
    LAMPS: [[241, 90, 1], [274, 123, .7], [289, 141, .5], [297, 152, .4]],
    step: function (s, t, dt) {
      stepRain(s.rain, dt, 10, 230, 420, 290, 350); s.glints.step(dt);
      for (var i = 0; i < s.mist.length; i++) { var m = s.mist[i]; m.x += m.v * dt; if (m.x > 500) m.x = -80; }
      s.car += dt; if (s.car > 9) s.car = 0;
    },
    draw: function (ctx, s, t) {
      ctx.globalCompositeOperation = 'screen';
      for (var i = 0; i < s.mist.length; i++) blit(ctx, G('190,215,215'), s.mist[i].x, s.mist[i].y, s.mist[i].r, .13);
      ctx.globalCompositeOperation = 'lighter';
      for (i = 0; i < this.LAMPS.length; i++) {
        var L = this.LAMPS[i], k = flick(t, i) * (i === 0 && (t % 7) < .25 ? .2 : 1);
        blit(ctx, G('255,240,200'), L[0], L[1], 22 * L[2] * k, .55 * k);
        blit(ctx, G('255,255,255'), L[0], L[1], 3.5 * L[2], .9 * k);
      }
      // headlights: far away, growing as the car comes closer
      if (s.car < 3.5) {
        var u = s.car / 3.5, a = Math.sin(u * Math.PI), x = 302 - u * 38, y = 168 + u * 80, sp = 2 + u * 9;
        blit(ctx, G('255,250,225'), x - sp, y, 3 + u * 10, a * .9); blit(ctx, G('255,250,225'), x + sp, y, 3 + u * 10, a * .9);
        ctx.globalAlpha = a * .35; ctx.fillStyle = '#fff6dc'; ctx.fillRect(x - sp - 1, y + 4, 2 + sp * 2, 20 + u * 30);
      }
      blit(ctx, G('80,255,140'), 398, 106, (t % 1.6) < .15 ? 7 : 3, (t % 1.6) < .15 ? 1 : .3);
      blit(ctx, G('255,205,100'), 66, 162, 16, .3 + .25 * Math.pow(.5 + .5 * Math.sin(t * 2.2), 2));
      ctx.globalCompositeOperation = 'source-over';
      drawRain(ctx, s.rain, '#d4ebf0', .38, 1);
      ctx.globalCompositeOperation = 'lighter';
      s.glints.draw(ctx, STAR('255,225,150'));
    }
  };

  // The Doctor: the syringe glows with a heartbeat, a drop forms at the needle,
  // the surgical lamp hums and flickers, dust floats in its light, glass and steel catch the light.
  SCENES.medic = {
    foil: '#ff9f45', gold: FRAME,
    init: function (s) {
      s.glints = new Glints([{ x: 238, y: 83, s: 14 }, { x: 267, y: 89, s: 12 }, { x: 302, y: 266, s: 16 }, { x: 20, y: 222, s: 10 }, { x: 38, y: 252, s: 10 }, { x: 16, y: 300, s: 10 }, { x: 45, y: 330, s: 10 }, { x: 69, y: 70, s: 14 }], .3, .8);
      s.motes = Motes(34, 250, 425, 30, 340, -5);
      s.drop = 0;
    },
    step: function (s, t, dt) { s.glints.step(dt); stepMotes(s.motes, t, dt); s.drop += dt; if (s.drop > 3) s.drop = 0; },
    draw: function (ctx, s, t) {
      ctx.globalCompositeOperation = 'lighter';
      // lamp: steady hum with the odd stutter
      var k = flick(t, 2) * ((t % 5.3) < .12 ? .35 : 1);
      blit(ctx, G('255,200,120'), 392, 70, 60, .35 * k);
      blit(ctx, G('255,240,210'), 384, 76, 12, .8 * k); blit(ctx, G('255,240,210'), 410, 58, 10, .7 * k);
      var k2 = flick(t, 5);
      blit(ctx, G('255,170,80'), 345, 245, 22 * k2, .45 * k2);
      drawMotes(ctx, s.motes, t, G('255,215,160'), 3, .45);
      // heartbeat: lub-dub every 1.2 s
      var b = t % 1.2, beat = Math.exp(-Math.pow((b - .05) / .06, 2)) + .7 * Math.exp(-Math.pow((b - .3) / .06, 2));
      for (var i = 0; i < 4; i++) blit(ctx, G('255,140,30'), 73 + i * 6, 82 + i * 13, 12 + beat * 8, .35 + .5 * beat);
      // the drop at the needle tip grows, then falls
      if (s.drop < 2) blit(ctx, G('255,170,60'), 68, 67, 1 + s.drop * 2.4, .9);
      else { var u = s.drop - 2; blit(ctx, G('255,170,60'), 68 - u * 4, 67 + u * u * 120, 5 * (1 - u), 1 - u); }
      s.glints.draw(ctx, STAR('255,220,170'));
    }
  };

  // The Exchange: three cards float and turn around her raised hand trailing sparks,
  // pink city lights flicker, a light rain falls, her diamond mark and earring glint.
  SCENES.trickster = {
    foil: '#ff5a78', gold: FRAME,
    init: function (s) {
      s.lights = Lights([[300, 190, 420, 330], [380, 175, 420, 240]], 80);
      s.rain = Rain(45, .15, 380, 520, 8, 14);
      s.glints = new Glints([{ x: 243, y: 123, s: 13 }, { x: 196, y: 128, s: 12 }, { x: 398, y: 108, s: 16 }, { x: 38, y: 256, s: 14 }], .4, 1);
      s.trail = []; s.tAcc = 0;
    },
    CARDS: [['\u2666', '#d0213c'], ['\u2660', '#16121a'], ['\u2665', '#d0213c']],
    pos: function (i, t) {
      var a = t * 1.1 + i * 2.094;
      return { x: 352 + Math.cos(a) * 50, y: 150 + Math.sin(a) * 22 - 10, z: Math.sin(a), rot: Math.sin(t * 1.7 + i) * .5 + .3 };
    },
    step: function (s, t, dt) {
      stepRain(s.rain, dt); s.glints.step(dt);
      s.tAcc += dt * 18;
      while (s.tAcc > 1) { s.tAcc--; var p = this.pos((Math.random() * 3) | 0, t); s.trail.push({ x: p.x + rnd(-6, 6), y: p.y + rnd(-6, 6), age: 0 }); }
      for (var i = s.trail.length - 1; i >= 0; i--) { s.trail[i].age += dt; s.trail[i].y += 8 * dt; if (s.trail[i].age > .8) s.trail.splice(i, 1); }
    },
    draw: function (ctx, s, t) {
      ctx.globalCompositeOperation = 'lighter';
      drawLights(ctx, s.lights, t, '#ff8fc0');
      for (var i = 0; i < s.trail.length; i++) blit(ctx, G('255,110,150'), s.trail[i].x, s.trail[i].y, 3, 1 - s.trail[i].age / .8);
      ctx.globalCompositeOperation = 'source-over';
      drawRain(ctx, s.rain, '#ffd0de', .25, 1);
      // back cards first, then front ones
      var order = [0, 1, 2].map(function (i) { return { i: i, p: this.pos(i, t) }; }, this).sort(function (a, b) { return a.p.z - b.p.z; });
      for (var n = 0; n < 3; n++) {
        var c = order[n], p = c.p, sc = .8 + .3 * (p.z + 1) / 2, flip = Math.cos(t * 2 + c.i * 2);
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(sc * Math.max(.12, Math.abs(flip)), sc);
        ctx.globalAlpha = .7 + .3 * (p.z + 1) / 2;
        ctx.shadowColor = 'rgba(255,80,120,.8)'; ctx.shadowBlur = 10;
        if (flip > 0) {
          ctx.fillStyle = '#fbf6f0'; roundRect(ctx, -11, -15, 22, 30, 3); ctx.fill(); ctx.shadowBlur = 0;
          ctx.fillStyle = this.CARDS[c.i][1]; ctx.font = 'bold 16px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(this.CARDS[c.i][0], 0, 1);
        } else {
          ctx.fillStyle = '#8c1028'; roundRect(ctx, -11, -15, 22, 30, 3); ctx.fill(); ctx.shadowBlur = 0;
          ctx.strokeStyle = '#ffb3c4'; ctx.lineWidth = 1; roundRect(ctx, -8, -12, 16, 24, 2); ctx.stroke();
        }
        ctx.restore();
      }
      ctx.globalCompositeOperation = 'lighter';
      s.glints.draw(ctx, STAR('255,170,200'));
    }
  };

  // The Hitman: heavy rain, a cold glint running along his wire, the alley lamp buzzing,
  // lightning lighting up the alley, wet leather gloves catching the light.
  SCENES.assassin = {
    foil: '#e3e8f2', gold: FRAME,
    init: function (s) {
      s.lights = Lights([[280, 80, 330, 150], [360, 120, 420, 330]], 90);
      s.rain = Rain(130, .06, 650, 850, 12, 22);
      s.glints = new Glints([{ x: 85, y: 262, s: 12 }, { x: 385, y: 268, s: 12 }, { x: 47, y: 328, s: 10 }, { x: 236, y: 148, s: 10 }], .6, 1.4);
      s.next = 4; s.flash = -1;
    },
    step: function (s, t, dt) {
      stepRain(s.rain, dt, 12, 20, 410, 335, 350); s.glints.step(dt);
      s.next -= dt; if (s.next <= 0) { s.flash = 0; s.next = rnd(6, 10); }
      if (s.flash >= 0) { s.flash += dt; if (s.flash > .7) s.flash = -1; }
    },
    draw: function (ctx, s, t) {
      ctx.globalCompositeOperation = 'lighter';
      drawLights(ctx, s.lights, t, '#e6eeff');
      var k = flick(t, 4) * ((t % 4.7) < .1 || ((t % 4.7) > .18 && (t % 4.7) < .24) ? .15 : 1);
      blit(ctx, G('210,225,255'), 352, 18, 46, .4 * k); blit(ctx, G('255,255,255'), 352, 16, 7, .9 * k);
      // the wire: a faint sheen plus a bright glint that runs along it every 2.5 s
      ctx.globalAlpha = .3 + .1 * Math.sin(t * 5); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(97, 241); ctx.lineTo(368, 239); ctx.stroke();
      var u = (t % 2.5) / .9;
      if (u < 1) {
        var x = 97 + u * 271, y = 241 - u * 2, gr = ctx.createLinearGradient(x - 40, 0, x + 40, 0);
        gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.globalAlpha = 1; ctx.strokeStyle = gr; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 40, y); ctx.lineTo(x + 40, y); ctx.stroke();
        ctx.save(); ctx.translate(x, y); ctx.rotate(t); ctx.globalAlpha = Math.sin(u * Math.PI); ctx.drawImage(STAR('220,230,255'), -14, -14, 28, 28); ctx.restore();
      }
      if (s.flash >= 0) {
        var f = s.flash / .7, a = (f < .12 ? 1 : f < .25 ? .3 : f < .35 ? .8 : (1 - f) * .6);
        ctx.save(); ctx.beginPath(); ctx.rect(9, 9, CW - 18, 343); ctx.clip();
        ctx.globalAlpha = a * .35; ctx.fillStyle = '#dfe8ff'; ctx.fillRect(0, 0, CW, 352); ctx.restore();
      }
      ctx.globalCompositeOperation = 'source-over';
      drawRain(ctx, s.rain, '#dfe6f2', .33, 1);
      ctx.globalCompositeOperation = 'lighter';
      s.glints.draw(ctx, STAR('220,230,255'));
    }
  };

  /* ---------- the engine ---------- */
  var cards = [], raf = 0, last = 0, T = 0, backup = 0, SPEED = 1;   // SPEED: slow motion for testing
  // keep going even where a host page pauses requestAnimationFrame: a timer steps in if a frame is late
  function schedule() { raf = requestAnimationFrame(frame); clearTimeout(backup); backup = setTimeout(function () { if (raf) { cancelAnimationFrame(raf); frame(performance.now()); } }, 60); }
  var gyro = null;
  addEventListener('deviceorientation', function (e) {
    if (e.gamma == null) return;
    gyro = { x: Math.max(-1, Math.min(1, e.gamma / 30)), y: Math.max(-1, Math.min(1, (e.beta - 40) / 30)) };
  }, { passive: true });

  // the game's role names -> scene names
  var ROLE = { tycoon: 'tycoon', smuggler: 'thief', hitman: 'assassin', bodyguard: 'blocker', fixer: 'trickster', dictator: 'general', doctor: 'medic' };
  var KEPT = {};   // scene state kept across re-renders, by opts.keep
  // mount(el, key, {keep: 'some-id'}): key is a scene or a game role; with keep, a card that the
  // page rebuilds picks up where it left off instead of starting over
  function mount(el, key, opts) {
    key = ROLE[key] || key;
    var scene = SCENES[key];
    if (!scene || el.__lc) return null;
    addStyle();
    var SPR = sprites();
    el.classList.add('lc');
    var cv = document.createElement('canvas'); cv.className = 'lc-fx';
    var glare = document.createElement('div'); glare.className = 'lc-glare';
    el.appendChild(cv); el.appendChild(glare);
    var c = { el: el, cv: cv, ctx: cv.getContext('2d'), glare: glare, scene: scene, key: key, s: {}, SPR: SPR, mate: null, react: null,
      tx: 0, ty: 0, px: 0, py: 0, hover: false, lastInput: -9, dpr: 1, w: 0, h: 0 };
    var kept = opts && opts.keep && KEPT[opts.keep];
    if (kept && kept.key === key) { c.s = kept.s; c.px = kept.px; c.py = kept.py; } else scene.init(c.s);
    if (opts && opts.keep) { c.keep = opts.keep; KEPT[opts.keep] = { key: key, s: c.s, px: 0, py: 0 }; }
    function size() {
      var r = el.getBoundingClientRect(); c.w = r.width; c.h = r.height;
      c.dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.max(1, Math.round(r.width * c.dpr)); cv.height = Math.max(1, Math.round(r.height * c.dpr));
    }
    size();
    if (window.ResizeObserver) new ResizeObserver(size).observe(el);
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect();
      c.tx = ((e.clientX - r.left) / r.width - .5) * 2; c.ty = ((e.clientY - r.top) / r.height - .5) * 2;
      c.hover = true; c.lastInput = T;
    });
    el.addEventListener('pointerleave', function () { c.hover = false; });
    el.__lc = c; cards.push(c);
    if (!raf) { last = 0; schedule(); }
    return c;
  }

  function frame(now) {
    raf = 0;
    cards = cards.filter(function (c) { return c.el.isConnected; });
    if (!cards.length) return;
    var dt = (last ? Math.min((now - last) / 1000, .05) : .016) * SPEED; last = now; T += dt;
    for (var i = 0; i < cards.length; i++) { try { tick(cards[i], dt); } catch (err) { console.error(err); } }
    try { stepPairs(dt); } catch (err) { console.error(err); }
    schedule();
  }

  function tick(c, dt) {
    var r = c.el.getBoundingClientRect();
    if (r.width < 2) return;   // off screen: skip the work
    // where the card should lean: pointer > phone tilt > slow idle sway
    var gx, gy;
    if (c.hover) { gx = c.tx; gy = c.ty; }
    else if (c.mate && c.mate.hover) {   // its neighbour is being looked at: lean toward it
      var mr = c.mate.el.getBoundingClientRect(); gx = (mr.left + mr.width / 2 > r.left + r.width / 2 ? .8 : -.8); gy = -.15;
    }
    else if (gyro) { gx = gyro.x; gy = gyro.y; }
    else { gx = Math.sin(T * .9 + r.left * .01) * 1; gy = Math.sin(T * .63 + 1) * .7; }
    c.px += (gx - c.px) * Math.min(1, dt * 5); c.py += (gy - c.py) * Math.min(1, dt * 5);
    if (c.keep && KEPT[c.keep] && KEPT[c.keep].s === c.s) { KEPT[c.keep].px = c.px; KEPT[c.keep].py = c.py; }
    var k = reduce ? 0 : 1;
    var bump = c.react ? Math.max(0, 1 - (T - c.react.t) / .45) : 0;   // a quick jolt when something from its neighbour hits it
    c.el.style.transform = 'perspective(900px) rotateY(' + (c.px * 14 * k).toFixed(2) + 'deg) rotateX(' + (-c.py * 14 * k).toFixed(2) + 'deg)' + ' scale(' + ((c.hover ? 1.03 : 1) + bump * .05 * k).toFixed(3) + ')';
    c.glare.style.setProperty('--gx', (50 + c.px * 40).toFixed(1) + '%');
    c.glare.style.setProperty('--gy', (40 + c.py * 40).toFixed(1) + '%');
    c.glare.style.opacity = (.5 + Math.hypot(c.px, c.py) * .5).toFixed(2);

    if (!reduce) c.scene.step(c.s, T, dt);
    var ctx = c.ctx, m = c.dpr * c.w / CW;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, c.cv.width, c.cv.height);
    ctx.setTransform(m, 0, 0, c.dpr * c.h / CH, 0, 0);
    if (!reduce) c.scene.draw(ctx, c.s, T, c.SPR);
    foil(ctx, c, T);
    if (c.react && !reduce) {
      var ra = (T - c.react.t) / .6;
      if (ra < 1) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (1 - ra) * .4; ctx.fillStyle = 'rgb(' + c.react.rgb + ')'; ctx.fillRect(0, 0, CW, CH); }
      else c.react = null;
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }

  // gold shine: a bright diagonal band that follows the tilt and sweeps by every few seconds,
  // clipped to the gold parts of the card so the art itself stays clean
  function foil(ctx, c, t) {
    var sc = c.scene; if (!sc.gold) return;
    ctx.save();
    sc.gold(ctx); ctx.clip('evenodd');
    ctx.globalCompositeOperation = 'lighter';
    var col = sc.foil;
    var pos = ((t * .4) % 1.6) - .3 + c.px * .15;            // sweeps corner to corner, then rests
    if (pos > -.1 && pos < 1.1) {
      var gr = ctx.createLinearGradient(0, 0, CW, CH), w = .09;
      var a0 = Math.min(1, Math.max(0, pos - w)), a1 = Math.min(1, Math.max(0, pos)), a2 = Math.min(1, Math.max(0, pos + w));
      gr.addColorStop(0, col + '00');
      if (a0 > 0 && a0 < a1) gr.addColorStop(a0, col + '00');
      gr.addColorStop(a1, '#fffbe9');
      if (a2 < 1 && a2 > a1) gr.addColorStop(a2, col + '00');
      gr.addColorStop(1, col + '00');
      ctx.globalAlpha = 1; ctx.fillStyle = gr; ctx.fillRect(0, 0, CW, CH);
    }
    // a softer constant sheen that shifts with the tilt
    var sh = ctx.createLinearGradient(0, 0, CW, CH);
    var o = .5 + c.px * .3;
    sh.addColorStop(Math.max(0, o - .3), col + '00'); sh.addColorStop(o, col + '55'); sh.addColorStop(Math.min(1, o + .3), col + '00');
    ctx.globalAlpha = .6; ctx.fillStyle = sh; ctx.fillRect(0, 0, CW, CH);
    ctx.restore();
  }

  /* ---------- cards in the same hand play off each other ----------
   * LivingCards.pair([elA, elB], {when}) links two mounted cards. Every few seconds one of them
   * reaches over to the other, drawn on a see-through layer laid over both: the Monopolist
   * tosses it a coin, the Dictator arcs lightning into it, the Bodyguard throws his shield around
   * it, and so on. The card that gets hit jolts and flashes. Hovering one makes the other lean
   * toward it. when(): optional check, return false to hold the show (e.g. a menu is over them).
   */
  var PAIRS = [], PAIRNEXT = {};
  function pair(els, opts) {
    var cs = els.map(function (e) { return e && e.__lc; }).filter(Boolean);
    if (cs.length !== 2) return null;
    PAIRS = PAIRS.filter(function (p) {
      if (cs.indexOf(p.a) < 0 && cs.indexOf(p.b) < 0) return true;
      p.cv.remove(); return false;
    });
    var cv = document.createElement('canvas');
    cv.style.cssText = 'position:fixed;left:0;top:0;pointer-events:none;z-index:' + ((opts && opts.z) || 15);
    document.body.appendChild(cv);
    var key = cs[0].key + '+' + cs[1].key;
    var p = { a: cs[0], b: cs[1], cv: cv, ctx: cv.getContext('2d'), ev: null, key: key, when: opts && opts.when };
    cs[0].mate = cs[1]; cs[1].mate = cs[0];
    if (!PAIRNEXT[key]) PAIRNEXT[key] = { next: T + 2.5, turn: 0 };
    PAIRS.push(p);
    return p;
  }
  // a point on a card, from card pixels to the screen
  function cpt(c, x, y) { var r = c.el.getBoundingClientRect(); return { x: r.left + x / CW * r.width, y: r.top + y / CH * r.height }; }
  function cmid(c) { return cpt(c, CW / 2, CH * .4); }
  function hit(c, rgb) { c.react = { t: T, rgb: rgb }; }
  function arc(a, b, u, h) { return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u - Math.sin(u * Math.PI) * h }; }
  function coin(ctx, x, y, r, spin) {
    blit(ctx, G('255,200,90'), x, y, r * 2.6, .7);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    var w = Math.max(.15, Math.abs(Math.cos(spin)));
    var g = ctx.createRadialGradient(x - r * .3, y - r * .3, 0, x, y, r);
    g.addColorStop(0, '#fff6c0'); g.addColorStop(.45, '#ffd34d'); g.addColorStop(1, '#a06a00');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, r * w, r, 0, 0, 7); ctx.fill();
    ctx.globalCompositeOperation = 'lighter';
  }
  function once(ev, name) { if (ev[name]) return false; ev[name] = 1; return true; }

  // what each character does to its neighbour
  function pickEvent(k, other) {
    if (k === other) return 'twin';
    return { tycoon: 'coin', thief: other === 'tycoon' ? 'steal' : 'flip', general: 'bolt', blocker: 'shield',
      assassin: other === 'blocker' ? 'wireShield' : 'wire', trickster: 'float', medic: 'pulse' }[k] || 'twin';
  }
  var EVENTS = {
    coin: { dur: 1.1, draw: function (ctx, u, e) {     // the Monopolist tosses a coin over
      var a = cpt(e.from, 357, 128), b = cmid(e.to);
      for (var i = 4; i >= 0; i--) { var q = arc(a, b, Math.max(0, u - i * .035), 110); blit(ctx, G('255,210,110'), q.x, q.y, 6 - i, .5 - i * .1); }
      var p = arc(a, b, u, 110); coin(ctx, p.x, p.y, 9 * e.sc, u * 22);
      if (u > .9 && once(e, 'h')) hit(e.to, '255,200,90');
      if (u > .9) blit(ctx, STAR('255,220,150'), b.x, b.y, 30 * (1 - u) * 10, 1);
    } },
    steal: { dur: 1.2, draw: function (ctx, u, e) {    // the Dishonored lifts a coin off the Monopolist
      var a = cpt(e.to, 357, 128), b = cpt(e.from, 66, 162);
      if (u < .25) blit(ctx, G('70,214,203'), a.x, a.y, 26, Math.sin(u / .25 * Math.PI));
      if (u > .15) { var v = (u - .15) / .85, p = arc(a, b, v, 80); coin(ctx, p.x, p.y, 8 * e.sc, v * 18); if (v > .95 && once(e, 'h')) hit(e.from, '70,214,203'); }
      if (u > .1 && once(e, 'g')) hit(e.to, '255,200,90');
    } },
    flip: { dur: 1.4, draw: function (ctx, u, e) {     // the Dishonored flips his coin over and catches it back
      var a = cpt(e.from, 66, 162), b = cmid(e.to), go = u < .5, v = go ? u * 2 : (u - .5) * 2;
      var p = go ? arc(a, b, v, 90) : arc(b, a, v, 90); coin(ctx, p.x, p.y, 8 * e.sc, u * 30);
      if (!go && once(e, 'h')) hit(e.to, '70,214,203');
    } },
    bolt: { dur: .8, draw: function (ctx, u, e) {      // the Dictator's finger arcs lightning into it
      var a = cpt(e.from, 335, 268), b = cmid(e.to);
      if (!e.pts || e.age - e.gen > .06) { e.pts = makeBolt(a.x, a.y, b.x, b.y, Math.hypot(b.x - a.x, b.y - a.y) * .18); e.gen = e.age; }
      var on = u < .2 || (u > .3 && u < .55) || (u > .62 && u < .72);
      if (on) { drawBolt(ctx, e.pts, '190,140,255', 1); blit(ctx, G('190,130,255'), b.x, b.y, 40, .6); blit(ctx, G('220,190,255'), a.x, a.y, 14, .9); }
      if (u > .05 && once(e, 'h')) hit(e.to, '170,110,255');
      if (u > .62 && once(e, 'h2')) hit(e.to, '170,110,255');
    } },
    shield: { dur: 1.3, draw: function (ctx, u, e) {   // the Bodyguard throws his shield around it
      var a = cpt(e.from, 333, 262), r = e.to.el.getBoundingClientRect(), b = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      var go = Math.min(1, u / .35), p = { x: a.x + (b.x - a.x) * go, y: a.y + (b.y - a.y) * go }, R = (.15 + .55 * go) * r.height, al = u < .35 ? 1 : Math.max(0, 1 - (u - .6) / .4);
      ctx.globalAlpha = al * .9; ctx.strokeStyle = '#9ad8ff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(p.x, p.y, R * .72, R, 0, 0, 7); ctx.stroke();
      ctx.globalAlpha = al * .18; ctx.fillStyle = '#5fb0ff'; ctx.fill();
      ctx.globalAlpha = al * .7; ctx.lineWidth = 1; ctx.beginPath();
      for (var i = 0; i < 18; i++) { var an = i / 18 * Math.PI * 2 + T; ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + Math.cos(an) * R * .72, p.y + Math.sin(an) * R); }
      ctx.stroke();
      if (u > .35 && once(e, 'h')) hit(e.to, '110,190,255');
    } },
    wire: { dur: 1.1, draw: function (ctx, u, e) {     // the Hitman's wire stretches over to it
      var a = cpt(e.from, 368, 239), tr = e.to.el.getBoundingClientRect(), fr = e.from.el.getBoundingClientRect();
      if (tr.left < fr.left) a = cpt(e.from, 97, 241);
      var b = cmid(e.to), v = Math.min(1, u / .3), al = u < .7 ? 1 : (1 - u) / .3, x = a.x + (b.x - a.x) * v, y = a.y + (b.y - a.y) * v;
      ctx.globalAlpha = al; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(x, y); ctx.stroke();
      var g = (u * 2.2) % 1; blit(ctx, G('230,238,255'), a.x + (x - a.x) * g, a.y + (y - a.y) * g, 12, al);
      if (u > .3 && once(e, 'h')) hit(e.to, '230,235,255');
    } },
    wireShield: { dur: 1.2, draw: function (ctx, u, e) {   // the Hitman's wire whips at the Bodyguard, who stops it cold
      var a = cpt(e.from, 368, 239), fr = e.from.el.getBoundingClientRect(), tr = e.to.el.getBoundingClientRect();
      if (tr.left < fr.left) a = cpt(e.from, 97, 241);
      var b = cpt(e.to, 333, 262), v = Math.min(1, u / .35), x = a.x + (b.x - a.x) * v, y = a.y + (b.y - a.y) * v;
      if (u < .6) { ctx.globalAlpha = 1; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(x, y); ctx.stroke(); }
      if (u > .35) {
        var w = (u - .35) / .65; ctx.globalAlpha = 1 - w; ctx.strokeStyle = '#9ad8ff'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(b.x, b.y, 10 + w * 50, 0, 7); ctx.stroke();
        for (var i = 0; i < 8; i++) { var an = i / 8 * 6.28 + 1; blit(ctx, G('140,210,255'), b.x + Math.cos(an) * w * 60, b.y + Math.sin(an) * w * 40, 4, 1 - w); }
        if (once(e, 'h')) { hit(e.to, '110,190,255'); hit(e.from, '230,235,255'); }
      }
    } },
    float: { dur: 1.6, draw: function (ctx, u, e) {    // one of the Exchange's cards drifts over and comes back
      var a = cpt(e.from, 380, 150), b = cmid(e.to), go = u < .5, v = go ? u * 2 : (u - .5) * 2, p = go ? arc(a, b, v, 70) : arc(b, a, v, 70);
      var fl = Math.cos(u * 12);
      blit(ctx, G('255,110,150'), p.x, p.y, 22, .6);
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.sin(u * 9) * .5); ctx.scale(Math.max(.12, Math.abs(fl)) * e.sc, e.sc);
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
      ctx.fillStyle = fl > 0 ? '#fbf6f0' : '#8c1028'; roundRect(ctx, -9, -13, 18, 26, 3); ctx.fill();
      if (fl > 0) { ctx.fillStyle = '#d0213c'; ctx.font = 'bold 13px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('\u2666', 0, 1); }
      ctx.restore(); ctx.globalCompositeOperation = 'lighter';
      if (!go && once(e, 'h')) hit(e.to, '255,90,120');
    } },
    pulse: { dur: 1.3, draw: function (ctx, u, e) {    // the Doctor's heartbeat runs across into it
      var a = cpt(e.from, 68, 67), b = cmid(e.to), n = 40, upto = Math.min(n, Math.floor(u / .6 * n)), al = u < .7 ? 1 : (1 - u) / .3;
      var dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
      ctx.globalAlpha = al; ctx.strokeStyle = '#ffb36b'; ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.beginPath();
      for (var i = 0; i <= upto; i++) {
        var t = i / n, spike = t > .42 && t < .58 ? [0, -.3, 1, -.6, .4, 0][Math.floor((t - .42) / .16 * 6)] || 0 : 0, o = spike * 26;
        var x = a.x + dx * t + nx * o, y = a.y + dy * t + ny * o; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        if (i === upto) blit(ctx, G('255,170,80'), x, y, 10, al);
      }
      ctx.stroke();
      if (u > .6 && once(e, 'h')) hit(e.to, '255,150,60');
    } },
    twin: { dur: 1, draw: function (ctx, u, e) {       // two of the same: a beam links them and both light up
      var a = cmid(e.from), b = cmid(e.to), al = Math.sin(u * Math.PI);
      var g = ctx.createLinearGradient(a.x, a.y, b.x, b.y); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.globalAlpha = al; ctx.strokeStyle = g; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      if (u > .3 && once(e, 'h')) { var col = e.from.scene.foil || '#ffffff', rgb = parseInt(col.slice(1, 3), 16) + ',' + parseInt(col.slice(3, 5), 16) + ',' + parseInt(col.slice(5, 7), 16); hit(e.from, rgb); hit(e.to, rgb); }
    } }
  };
  function stepPairs(dt) {
    for (var i = PAIRS.length - 1; i >= 0; i--) {
      var p = PAIRS[i];
      if (!p.a.el.isConnected || !p.b.el.isConnected) {
        p.cv.remove(); if (p.a.mate === p.b) p.a.mate = null; if (p.b.mate === p.a) p.b.mate = null; PAIRS.splice(i, 1); continue;
      }
      var ra = p.a.el.getBoundingClientRect(), rb = p.b.el.getBoundingClientRect(), m = 90;
      var L = Math.min(ra.left, rb.left) - m, Tp = Math.min(ra.top, rb.top) - m * 1.6, w = Math.max(ra.right, rb.right) + m - L, h = Math.max(ra.bottom, rb.bottom) + m - Tp;
      var dpr = Math.min(window.devicePixelRatio || 1, 2), W = Math.round(w * dpr), H = Math.round(h * dpr);
      if (p.cv.width !== W || p.cv.height !== H) { p.cv.width = W; p.cv.height = H; p.cv.style.width = w + 'px'; p.cv.style.height = h + 'px'; }
      p.cv.style.transform = 'translate(' + L + 'px,' + Tp + 'px)';
      var ctx = p.ctx; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);
      ctx.setTransform(dpr, 0, 0, dpr, -L * dpr, -Tp * dpr);   // draw in screen coordinates
      var st = PAIRNEXT[p.key], ok = !reduce && (!p.when || p.when()) && ra.width > 2 && rb.width > 2;
      if (!p.ev && ok && T >= st.next) {
        var from = st.turn % 2 ? p.b : p.a, to = from === p.a ? p.b : p.a; st.turn++;
        var name = pickEvent(from.key, to.key), E = EVENTS[name];
        p.ev = { name: name, dur: E.dur, draw: E.draw, from: from, to: to, age: 0, sc: Math.max(.9, ra.width / 110) };
      }
      if (p.ev) {
        p.ev.age += dt; var u = p.ev.age / p.ev.dur;
        if (u >= 1 || !ok) { p.ev = null; st.next = T + rnd(4, 7); }
        else { ctx.globalCompositeOperation = 'lighter'; p.ev.draw(ctx, u, p.ev); }
      }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
  }
  // for testing: play a reaction right now
  function play(p, name, fromB) {
    var E = EVENTS[name]; if (!p || !E) return;
    var from = fromB ? p.b : p.a; p.ev = { name: name, dur: E.dur, draw: E.draw, from: from, to: from === p.a ? p.b : p.a, age: 0, sc: Math.max(.9, from.el.getBoundingClientRect().width / 110) };
  }

  window.LivingCards = { mount: mount, pair: pair, play: play, speed: function (v) { SPEED = v; }, scenes: SCENES, has: function (k) { return !!SCENES[ROLE[k] || k]; } };
})();
