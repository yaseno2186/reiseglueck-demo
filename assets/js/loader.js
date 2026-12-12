/* Intro-Ladebildschirm "Flugzeugfenster" (Markup: .intro-loader in index.html, Stile: loader.css).
   Ablauf: vier Ausblicke im Fenster, der Zähler folgt dem echten Ladezustand (vier Fotos + Schriften), mindestens ~3,3 s als Marke.
   Dann öffnet sich das Fenster (clip-path) bis zum Vollbild. Das letzte Foto ist das Hero-Foto im Startzustand des Hero-Zooms
   (Skalierung 1.18); im selben Frame wird `intro` entfernt (Hero startet) und der Loader blendet weich aus.
   Einmal pro Sitzung (sessionStorage "rg-intro"). Klick, Touch, Escape, Enter oder Leertaste überspringen; Sicherheits-Timeouts. */
(function () {
  'use strict';
  var root = document.documentElement, el = document.querySelector('.intro-loader');
  if (!el || !root.classList.contains('intro-run')) return;

  var slides = [].slice.call(el.querySelectorAll('.il-slide')), imgs = slides.map(function (s) { return s.querySelector('img'); });
  var caps = [].slice.call(el.querySelectorAll('.il-cap')), view = el.querySelector('.il-view');
  var numEl = el.querySelector('.il-num'), stepEl = el.querySelector('.il-step'), pctEl = el.querySelector('.il-pct'), barEl = el.querySelector('.il-bar i');
  var clamp = function (x, a, b) { return Math.min(b, Math.max(a, x)); };
  var eio = function (x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  var HERO_SCALE = 1.18, IMG_W = 2400, IMG_H = 1656, CROWN_X = .681, CROWN_Y = .513, POS_X = .62, POS_Y = .88; // palm crown inside strand-palmen-*.webp

  /* ---------- window geometry: the window sits where the hero's palm crown will be ---------- */
  var geo = null;
  function layout() {
    var m = document.querySelector('.hero-media'), r = m ? m.getBoundingClientRect() : null;
    var W = r && r.width ? r.width : el.clientWidth, H = r && r.height ? r.height : el.clientHeight;
    var sc = Math.max(W / IMG_W, H / IMG_H), dw = IMG_W * sc, dh = IMG_H * sc;
    var cx = (W - dw) * POS_X + CROWN_X * dw, cy = (H - dh) * POS_Y + CROWN_Y * dh;
    cx = W / 2 + (cx - W / 2) * HERO_SCALE; cy = H / 2 + (cy - H / 2) * HERO_SCALE;
    var narrow = el.clientWidth < 768;
    var wh = narrow ? Math.min(el.clientHeight * .46, 520) : Math.min(el.clientHeight * .7, 760), ww = Math.round(wh * .62);
    if (narrow) { ww = Math.min(ww, el.clientWidth * .6); wh = Math.round(ww / .62); }
    var rim = Math.round(clamp(wh * .05, 14, 44)), pad = rim + 14;
    var x = narrow ? el.clientWidth / 2 : clamp(cx, ww / 2 + pad, el.clientWidth - ww / 2 - pad);
    var y = narrow ? el.clientHeight * .1 + wh / 2 + rim : el.clientHeight / 2;
    geo = { l: Math.round(x - ww / 2), t: Math.round(y - wh / 2), w: ww, h: wh, rx: Math.round(ww * .5), ry: Math.round(wh * .27), rim: rim };
    var s = el.style;
    s.setProperty('--wl', geo.l + 'px'); s.setProperty('--wt', geo.t + 'px');
    s.setProperty('--wr', (el.clientWidth - geo.l - geo.w) + 'px'); s.setProperty('--wb', (el.clientHeight - geo.t - geo.h) + 'px');
    s.setProperty('--ww', geo.w + 'px'); s.setProperty('--wh', geo.h + 'px');
    s.setProperty('--rx', geo.rx + 'px'); s.setProperty('--ry', geo.ry + 'px'); s.setProperty('--rim', geo.rim + 'px');
    s.setProperty('--cx', (x / el.clientWidth * 100).toFixed(1) + '%');
  }
  function clipFrom() {
    return 'inset(' + geo.t + 'px ' + (el.clientWidth - geo.l - geo.w) + 'px ' + (el.clientHeight - geo.t - geo.h) + 'px ' + geo.l + 'px round ' + geo.rx + 'px / ' + geo.ry + 'px)';
  }
  layout();
  addEventListener('resize', function () { if (!finished && !opening) layout(); });

  /* ---------- real loading: four photos (decoded) + fonts ---------- */
  var total = imgs.length + 1, done = 0, decoded = imgs.map(function () { return false; });
  function tick() { done++; }
  imgs.forEach(function (img, i) {
    if (img.dataset.srcset) img.srcset = img.dataset.srcset;
    img.src = img.dataset.src;
    var ok = function () { if (!decoded[i]) { decoded[i] = true; tick(); } };
    (img.decode ? img.decode() : Promise.reject()).then(ok, function () {
      if (img.complete) ok(); else { img.addEventListener('load', ok); img.addEventListener('error', ok); }
    });
  });
  var fontsDone = false;
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(function () { fontsDone = true; tick(); }, function () { fontsDone = true; tick(); });

  /* ---------- progress, captions, photos ---------- */
  var t0 = performance.now(), shown = 0, idx = -1, finished = false, opening = false, raf = 0;
  function setIndex(i) {
    if (i === idx) return;
    idx = i;
    slides.forEach(function (s, k) { s.classList.toggle('is-on', k <= i && k >= i - 1); });
    caps.forEach(function (c, k) { c.classList.toggle('is-on', k === i); c.classList.toggle('is-past', k < i); });
    el.classList.toggle('il-final-on', i === slides.length - 1);
    stepEl.textContent = ('0' + (i + 1)).slice(-2) + ' / ' + slides.length;
  }
  function render(p) {
    var pct = Math.round(p * 100);
    pctEl.textContent = ('00' + pct).slice(-3) + ' %'; numEl.textContent = pct < 10 ? '0' + pct : String(pct);
    barEl.style.transform = 'scaleX(' + p + ')';
    var want = Math.min(slides.length - 1, Math.floor(p * slides.length + 1e-6)), i = want;
    while (i > 0 && !decoded[i]) i--;          // never show a photo that is not ready
    setIndex(Math.max(i, 0));
  }
  function frame(now) {
    raf = 0;
    if (finished) return;
    var t = now - t0;
    var target = eio(clamp((t - 300) / 3600, 0, 1));
    var cap = t > 4800 ? 1 : done / total;
    var p = Math.min(target, cap);
    if (p > shown) shown = p;
    render(shown);
    if (shown >= 1 && !opening) { opening = true; setTimeout(open, 260); }
    if (!opening) raf = requestAnimationFrame(frame);
  }

  /* ---------- opening: window grows to full screen, then hand over to the hero ---------- */
  var lastSlide = slides[slides.length - 1];
  function open() {
    if (finished) return;
    el.classList.add('il-out');
    var end = 'inset(0px 0px 0px 0px round 0px / 0px)';
    if (view.animate) {
      var a = view.animate([{ clipPath: clipFrom() }, { clipPath: end }], { duration: 1000, easing: 'cubic-bezier(.77, 0, .175, 1)', fill: 'forwards' });
      a.onfinish = handover;
    } else { view.style.clipPath = end; setTimeout(handover, 600); }
  }
  function handover(fast) {
    if (finished) return;
    finished = true;
    if (raf) cancelAnimationFrame(raf);
    try { sessionStorage.setItem('rg-intro', '1'); } catch (e) {}
    removeEventListener('wheel', stop, { passive: false }); removeEventListener('touchmove', stop, { passive: false });
    // same frame: the hero starts its zoom, the loader's last photo runs the identical zoom and then fades away
    lastSlide.classList.add('is-on', 'il-zoom'); el.classList.add('il-final-on');
    root.classList.remove('intro');
    var end = function () { root.classList.remove('intro-run'); if (el.parentNode) el.parentNode.removeChild(el); };
    if (el.animate) {
      var f = el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: fast === true ? 260 : 700, easing: 'cubic-bezier(.23, 1, .32, 1)', fill: 'forwards' });
      f.onfinish = end;
    } else setTimeout(end, 300);
  }

  /* ---------- skip, scroll lock, safety ---------- */
  function skip() {
    if (finished) return;
    var a = view.getAnimations ? view.getAnimations() : []; a.forEach(function (x) { x.onfinish = null; x.cancel(); });
    el.classList.add('il-out'); view.style.clipPath = 'inset(0px 0px 0px 0px round 0px / 0px)';
    imgs[imgs.length - 1].style.transition = 'none'; slides.forEach(function (s) { s.classList.add('is-on'); });
    handover(true);
  }
  function stop(e) { if (!finished) e.preventDefault(); }
  addEventListener('wheel', stop, { passive: false }); addEventListener('touchmove', stop, { passive: false });
  el.addEventListener('pointerdown', skip);
  addEventListener('keydown', function (e) { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') skip(); });
  setTimeout(function () { if (!finished && !opening) { opening = true; shown = 1; render(1); open(); } }, 6500);   // slow device / photo never loads
  setTimeout(function () { if (!finished) skip(); }, 9000);

  // start: first photo ready (or 1.2 s at the latest), then the window appears
  var first = imgs[0].decode ? imgs[0].decode().catch(function () {}) : Promise.resolve();
  Promise.race([first, new Promise(function (r) { setTimeout(r, 1200); })]).then(function () {
    if (finished) return;
    el.classList.add('il-on'); t0 = performance.now(); render(0); raf = requestAnimationFrame(frame);
  });
})();
