// 404.html: GitHub Pages показує її на кожну адресу, якої немає, і віддає код 404.
// Для проданих товарів це правильний код — Google сам прибирає їх із пошуку, — а людині показуємо схожі товари в наявності.
// Скрипт вставляється в сторінку як є (src/lib/seo.js), без збирання, тому синтаксис — для старих iPhone теж.
(function () {
  var d = document, q = function (s) { return d.querySelector(s); }, path = location.pathname, saved = '';
  // Мова — за тим самим правилом, що й на решті сторінок: вибір людини, потім мова браузера, потім адреса.
  try { saved = localStorage.getItem('lang'); } catch (e) {}
  var L = (navigator.languages || [navigator.language || '']).map(function (x) { return String(x).slice(0, 2).toLowerCase(); });
  var u = L.indexOf('uk'), r = L.indexOf('ru');
  var lang = saved === 'uk' || saved === 'ru' ? saved : r > -1 && (u < 0 || r < u) ? 'ru' : u > -1 ? 'uk' : /^\/ru\//.test(path) ? 'ru' : 'uk';
  if (lang === 'ru') { d.documentElement.lang = 'ru'; d.body.innerHTML = q('#ru').innerHTML; }
  d.addEventListener('click', function (e) {
    var a = e.target.closest('[data-lang]');
    if (a) try { localStorage.setItem('lang', a.dataset.lang); } catch (x) {}
  });

  var h = q('.lost h1'), lead = q('.lost .lead'), box = q('.alike'), grid = q('.alike .grid'), shop = q('.footer b').textContent;
  var say = function (title, text) { h.textContent = title; lead.textContent = text; d.title = title + ' | ' + shop; };
  var lostH = h.textContent, lostText = lead.textContent;
  say(lostH, lostText);

  // /tovar/<ID>.html — товар був на сайті. Який саме — знає tovar/names.json: {ID: [розділ, назва, ціна]}.
  var m = path.match(/\/tovar\/([\w-]+)(\.html)?\/?$/);
  if (!m) return;
  var get = function (url, as) { return fetch(url).then(function (x) { if (!x.ok) throw x.status; return x[as](); }); };
  say(h.dataset.sold, lead.dataset.sold);
  box.hidden = false;
  grid.innerHTML = new Array(5).join('<li><span class="card"><span class="ph"></span></span></li>');  // 4 сірі картки, поки вантажиться
  get('/tovar/names.json', 'json').then(function (names) {
    var x = names[m[1]];
    if (!x) { say(lostH, lostText); throw 'невідомий ID'; }
    var tile = q('.tiles [data-cat="' + x[0] + '"]'), ask = q('.notify a');
    var name = [tile && tile.dataset.one, x[1]].filter(Boolean).join(' ') || 'ID ' + m[1];
    h.insertAdjacentHTML('afterend', '<p class="was"></p>');
    q('.was').textContent = name + (x[1] ? ' · ID ' + m[1] : '');
    ask.href = ask.href.replace('%25', encodeURIComponent(name));  // у готовому тексті на місці «%» — назва товару
    ask.parentNode.hidden = false;
    if (!tile) throw 'розділу немає';
    // Картки беремо зі сторінки розділу; спершу найближчі за ціною. Посилання там відносні — рахуємо їх від адреси розділу.
    return get(tile.href, 'text').then(function (html) {
      var price = function (c) { var p = c.querySelector('.price'); return p ? +p.textContent.replace(/\D/g, '') : Infinity; };
      var cards = [].slice.call(new DOMParser().parseFromString(html, 'text/html').querySelectorAll('.grid .card'))
        .map(function (c, i) { return {c: c, i: i, far: x[2] ? Math.abs(price(c) - x[2]) : 0}; })
        .sort(function (a, b) { return a.far - b.far || a.i - b.i; }).slice(0, 8);
      if (!cards.length) throw 'розділ порожній';
      grid.innerHTML = '';
      cards.forEach(function (o) {
        [['a', 'href'], ['img', 'src']].forEach(function (t) {
          var el = t[0] === 'a' ? o.c : o.c.querySelector('img');
          if (el) el.setAttribute(t[1], new URL(el.getAttribute(t[1]), tile.href).href);
        });
        grid.appendChild(d.createElement('li')).appendChild(d.importNode(o.c, true));
      });
      var all = q('.alike .btn');
      all.href = tile.href; all.textContent += ' «' + tile.textContent + '»';
    });
  }).catch(function () { box.hidden = true; });
})();
