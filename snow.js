/* soft falling snow: replaces the dotted .snow layer with a canvas
   three depths (tiny far flakes, round mid flakes, soft blurry near flakes) plus a few slowly turning crystals */
(function () {
  var host = document.querySelector('.snow');
  if (!host) return;
  var cv = document.createElement('canvas');
  cv.className = host.className;
  cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = 'background:none;animation:none;opacity:1;width:100%;height:100%';
  host.replaceWith(cv);
  var ctx = cv.getContext('2d');
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var W = 0, H = 0, dpr = 1, flakes = [], last = 0, run = true;

  function sprite(r, soft) {
    var s = document.createElement('canvas'), d = Math.ceil(r * 2 + 2);
    s.width = s.height = d;
    var g = s.getContext('2d'), c = d / 2, gr = g.createRadialGradient(c, c, 0, c, c, r);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(soft ? 0.25 : 0.55, 'rgba(255,250,240,' + (soft ? 0.55 : 0.9) + ')');
    gr.addColorStop(1, 'rgba(255,245,230,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(c, c, r, 0, 7); g.fill();
    return s;
  }
  var dot = sprite(16, false), blur = sprite(24, true);

  function crystal(f) {
    ctx.save();
    ctx.translate(f.x, f.y); ctx.rotate(f.rot);
    ctx.strokeStyle = 'rgba(255,255,255,' + f.a + ')';
    ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    ctx.shadowColor = 'rgba(255,230,190,.8)'; ctx.shadowBlur = 6;
    var r = f.r;
    for (var i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(0, -r);
      ctx.moveTo(0, -r * 0.55); ctx.lineTo(-r * 0.28, -r * 0.8);
      ctx.moveTo(0, -r * 0.55); ctx.lineTo(r * 0.28, -r * 0.8);
      ctx.stroke();
      ctx.rotate(Math.PI / 3);
    }
    ctx.restore();
  }

  function make(kind, y) {
    var f = { kind: kind, x: Math.random() * W, y: y == null ? Math.random() * H : y, ph: Math.random() * 6.28, rot: Math.random() * 6.28 };
    if (kind === 0) { f.r = 0.8 + Math.random() * 1; f.v = 16 + Math.random() * 12; f.sw = 6; f.a = 0.5 + Math.random() * 0.35; }
    else if (kind === 1) { f.r = 2 + Math.random() * 1.8; f.v = 30 + Math.random() * 18; f.sw = 14; f.a = 0.8 + Math.random() * 0.2; }
    else if (kind === 2) { f.r = 7 + Math.random() * 9; f.v = 44 + Math.random() * 22; f.sw = 22; f.a = 0.3 + Math.random() * 0.25; }
    else { f.r = 6 + Math.random() * 5; f.v = 24 + Math.random() * 10; f.sw = 18; f.a = 0.75 + Math.random() * 0.25; f.spin = (Math.random() - 0.5) * 0.6; }
    f.fq = 0.3 + Math.random() * 0.5;
    return f;
  }

  function size() {
    var r = cv.getBoundingClientRect();
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var n = Math.min(240, Math.round(W * H / 2600));
    flakes = [];
    for (var i = 0; i < n; i++) flakes.push(make(i % 10 < 5 ? 0 : i % 10 < 9 ? 1 : 2));
    for (var j = 0; j < Math.max(6, Math.round(n / 18)); j++) flakes.push(make(3));
  }

  function draw(t, dt) {
    ctx.clearRect(0, 0, W, H);
    var wind = Math.sin(t * 0.00012) * 8;
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      if (dt) {
        f.y += f.v * dt;
        f.x += (wind + Math.sin(t * 0.001 * f.fq + f.ph) * f.sw * 0.6) * dt;
        if (f.spin) f.rot += f.spin * dt;
        if (f.y - f.r * 3 > H) { flakes[i] = make(f.kind, -f.r * 3); continue; }
        if (f.x < -30) f.x = W + 20; else if (f.x > W + 30) f.x = -20;
      }
      var tw = f.kind === 1 ? 0.75 + 0.25 * Math.sin(t * 0.002 + f.ph) : 1;
      if (f.kind === 3) { crystal(f); continue; }
      var sp = f.kind === 2 ? blur : dot, d = f.r * (f.kind === 2 ? 2.2 : 2.6);
      ctx.globalAlpha = f.a * tw;
      ctx.drawImage(sp, f.x - d / 2, f.y - d / 2, d, d);
    }
    ctx.globalAlpha = 1;
  }

  function loop(t) {
    if (!run) return;
    var dt = last ? Math.min(0.05, (t - last) / 1000) : 0;
    last = t;
    draw(t, dt);
    requestAnimationFrame(loop);
  }

  size();
  addEventListener('resize', function () { size(); if (still) draw(0, 0); });
  if (still) { draw(0, 0); return; }
  document.addEventListener('visibilitychange', function () {
    run = !document.hidden; last = 0;
    if (run) requestAnimationFrame(loop);
  });
  requestAnimationFrame(loop);
})();
