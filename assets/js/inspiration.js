/* Inspiration: Suche + Themen-Filter (Liste) und Artikel-Ansicht (artikel?a=slug). Ohne JS bleibt die Liste vollständig sichtbar. */
(function () {
  'use strict';
  var grid = document.getElementById('insp-grid');
  if (grid) {
    var q = document.getElementById('insp-q'), chips = [].slice.call(document.querySelectorAll('.chip')), empty = document.getElementById('insp-empty');
    var cards = [].slice.call(grid.children), tag = '';
    var run = function () {
      var t = q.value.trim().toLowerCase(), n = 0;
      cards.forEach(function (c) {
        var ok = (!tag || c.dataset.tags.split(',').indexOf(tag) > -1) && (!t || c.dataset.text.indexOf(t) > -1);
        c.hidden = !ok; if (ok) n++;
      });
      empty.hidden = n > 0;
    };
    q.addEventListener('input', run);
    chips.forEach(function (b) {
      b.addEventListener('click', function () {
        tag = b.dataset.tag; chips.forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); run();
      });
    });
    return;
  }
  var body = document.getElementById('a-body'), data = window.INSPIRATION || [];
  if (!body) return;
  var slug = new URLSearchParams(location.search).get('a'), a = data.filter(function (x) { return x.slug === slug; })[0];
  if (!a) { body.innerHTML = '<p>Diesen Artikel gibt es nicht. <a href="inspiration">Zurück zur Inspiration</a></p>'; return; }
  document.title = a.title + ' | ReiseGlück Reisebüro';
  document.getElementById('page-title').textContent = a.title;
  document.getElementById('a-crumb').textContent = a.title;
  document.getElementById('a-tags').textContent = a.tags.join(', ') + ' · ' + a.date;
  document.getElementById('a-lead').textContent = a.excerpt;
  var im = document.getElementById('a-img');
  im.src = 'assets/img/' + a.img + '-1600.webp'; im.srcset = 'assets/img/' + a.img + '-800.webp 800w, assets/img/' + a.img + '-1600.webp 1600w'; im.sizes = '(min-width: 900px) 880px, 92vw';
  body.innerHTML = '';
  a.body.forEach(function (p) { var e = document.createElement('p'); e.textContent = p; body.appendChild(e); });
})();
