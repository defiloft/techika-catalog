// Новий сайт «Техніка з Європи», написаний з нуля (грудень 2026). Одна сторінка, дві мови, плавні переходи.
import {SHOP, CATS, CAT, SALE_ICON, off, load} from './data.js';
import {T} from './i18n.js';

const ROOT = new URL('../', import.meta.url);
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const money = n => Math.round(n).toLocaleString('uk-UA').replace(/\s/g, '\u202f');
const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- стан ---------- */
const store = {get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }};
let LANG = (() => { const q = new URLSearchParams(location.search).get('lang'); if (q === 'ru' || q === 'uk') return q;
  const s = store.get('lang'); if (s === 'ru' || s === 'uk') return s;
  return /^ru/i.test(navigator.language || '') ? 'ru' : 'uk'; })();
const R = () => LANG === 'ru' ? 1 : 0;
const t = (k, ...a) => { const v = T[k][R()]; return typeof v === 'function' ? v(...a) : v; };
const L = pair => pair[R()];

let ALL = [], READY = false, LIMIT = 24;
let CART = store.get('cart', []).filter(x => x && x.id), FAV = store.get('fav', []);
let V = fromURL();
function fromURL() { const u = new URLSearchParams(location.search); return {cat: u.get('cat') || '', q: u.get('q') || ''}; }
function toURL() { const u = new URLSearchParams(); if (LANG === 'ru') u.set('lang', 'ru'); if (V.cat) u.set('cat', V.cat); if (V.q) u.set('q', V.q);
  const s = u.toString(); return location.pathname + (s ? '?' + s : ''); }

/* ---------- іконки ---------- */
const svg = (d, s = 24, w = 1.7) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const IC = {
  search: 'M11 4.5a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13zM20 20l-4.2-4.2',
  cart: 'M3 4h2.3l2.2 10.5h10.3l2-7.5H6.4M9.5 19.5h.01M17 19.5h.01',
  grid: 'M5 4h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM15 4h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM5 14h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1zM15 14h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1z',
  home: 'M4 10.5 12 4l8 6.5M6 9v10.5h12V9M10 19.5v-5h4v5', truck: 'M2.5 6.5h11v9h-11zM13.5 9.5h4l3 3v3h-7M6.5 17.5a1.8 1.8 0 1 0 0 .01M16.5 17.5a1.8 1.8 0 1 0 0 .01',
  recycle: 'M7 7.5 9.5 3.5l2.6 4M5 12l-2 3.5h5M19 12l2 3.5h-5M9.5 3.5 6 9.5M14 20.5h-7l-1.5-2.5M21 15.5l-3.5 5h-3.5M15.5 7.5 18 12',
  shield: 'M12 3.5 19 6v5.5c0 4.3-3 7.6-7 9-4-1.4-7-4.7-7-9V6zM8.8 12l2.2 2.2 4.2-4.4', phone: 'M5 4h3.5l1.5 4-2 1.3a10 10 0 0 0 6.7 6.7L16 14l4 1.5V19a1.5 1.5 0 0 1-1.6 1.5C10.3 20 4 13.7 3.5 5.6A1.5 1.5 0 0 1 5 4z',
  heart: 'M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 7.5 2.8C19.5 15.4 12 20 12 20z', arrow: 'M5 12h14M13 6l6 6-6 6', down: 'M6 9l6 6 6-6', left: 'M19 12H5M11 6l-6 6 6 6',
  logo: 'M4 9h12v12H4zM4 12h12M6.5 10.5h2M10 16.5a2.5 2.5 0 1 1 0 .01M18 4h3v17h-3zM18 9h3M19.5 6v1.5M19.5 11v2M7 7l1-3h4l1 3',
};
const catIcon = (id, s) => svg(id === 'sale' ? SALE_ICON : CAT[id].icon, s);

/* ---------- фото: плавна поява після завантаження ---------- */
const src = u => /^https?:/.test(u) ? u : new URL(u, ROOT).pathname;
const img = (p, cls = '', eager = false) => p.photos[0]
  ? `<img class="${cls}" src="${esc(src(p.photos[0]))}" alt="${esc(name(p))}" loading="${eager ? 'eager' : 'lazy'}" decoding="async" onload="this.classList.add('ok')" onerror="this.closest('.pic')?.classList.add('nophoto');this.remove()">`
  : '';
const name = p => [p.brand, p.model].filter(Boolean).join(' ');

/* ---------- шапка ---------- */
function header() {
  const n = CART.length;
  return `<div class="bar">
      <a class="brand" href="${toURLfor({})}" data-go="home" aria-label="${t('shop')}"><span class="mark">${svg(IC.logo, 40, 1.5)}</span><span class="bt"><span class="bname">${t('shop')}</span><span class="slogan">${t('slogan')}</span></span></a>
      <label class="search">${svg(IC.search, 20, 2)}<span class="vh">${t('search')}</span><input id="q" type="search" placeholder="${t('search')}" value="${esc(V.q)}" autocomplete="off" spellcheck="false" enterkeyhint="search"></label>
      <div class="acts">
        <div class="langsel"><button type="button" class="chip lang" data-langmenu aria-haspopup="true" aria-label="${t('lang')}">${LANG === 'ru' ? 'RU' : 'UA'}${svg(IC.down, 14, 2.2)}</button>
          <div class="langlist" role="menu" hidden><button type="button" role="menuitem" data-lang="uk" aria-current="${LANG === 'uk'}">UA · Українська</button><button type="button" role="menuitem" data-lang="ru" aria-current="${LANG === 'ru'}">RU · Русский</button></div></div>
        <button type="button" class="circle" data-soon aria-label="${t('cart')}">${svg(IC.cart, 22)}<span class="badge"${n ? '' : ' hidden'}>${n}</span></button>
        <button type="button" class="circle" data-go="all" aria-label="${t('menu')}">${svg(IC.grid, 22)}</button>
      </div>
    </div>
    <nav class="pills">${[['about', IC.home], ['delivery', IC.truck], ['buyback', IC.recycle], ['warranty', IC.shield], ['contacts', IC.phone]]
      .map(([k, ic], i) => `<button type="button" class="pill${i ? '' : ' on'}" data-soon>${svg(ic, 20)}${t(k)}</button>`).join('')}</nav>`;
}
const toURLfor = v => { const u = new URLSearchParams(); if (LANG === 'ru') u.set('lang', 'ru'); for (const [k, x] of Object.entries(v)) if (x) u.set(k, x); const s = u.toString(); return location.pathname + (s ? '?' + s : ''); };

/* ---------- банер: найбільші знижки ---------- */
let SLIDE = 0;
function hero(list) {
  if (!list.length) return '';
  return `<section class="hero" aria-roledescription="carousel"><div class="slides">${list.map((p, i) => `<article class="slide${i === SLIDE ? ' on' : ''}" aria-hidden="${i !== SLIDE}">
      <div class="htxt"><p class="kicker">${t('biggest')}</p><h2>${esc(name(p))}</h2>
        <p class="hprice"><b>${money(p.price)} ${t('cur')}</b><s>${money(p.was)} ${t('cur')}</s></p>
        <button type="button" class="dark" data-soon>${t('more')} ${svg(IC.arrow, 18, 2)}</button></div>
      <div class="hpic pic">${img(p, '', i === 0)}</div><span class="hoff">−${off(p)}%</span></article>`).join('')}</div>
    ${list.length > 1 ? `<div class="dots">${list.map((_, i) => `<button type="button" data-slide="${i}" aria-label="${i + 1}"${i === SLIDE ? ' class="on"' : ''}></button>`).join('')}</div>` : ''}</section>`;
}
function showSlide(i) {
  const s = document.querySelectorAll('.slide'); if (!s.length) return;
  SLIDE = (i + s.length) % s.length;
  s.forEach((x, k) => { x.classList.toggle('on', k === SLIDE); x.setAttribute('aria-hidden', k !== SLIDE); });
  document.querySelectorAll('.dots button').forEach((x, k) => x.classList.toggle('on', k === SLIDE));
}

/* ---------- плитки категорій ---------- */
function tiles() {
  const cnt = id => ALL.filter(p => p.cat === id).length;
  const ids = CATS.map(c => c.id).filter(id => id !== 'other' && cnt(id) >= 3).sort((a, b) => cnt(b) - cnt(a)).slice(0, 8);
  return `<nav class="tiles" aria-label="${t('menu')}">${[['sale', t('sale')], ...ids.map(id => [id, L(CAT[id].name)])]
    .map(([id, nm]) => `<a class="tile${id === 'sale' ? ' sale' : ''}" href="${toURLfor({cat: id})}" data-cat="${id}">${catIcon(id, 30)}<span>${esc(nm)}</span></a>`).join('')}</nav>`;
}

/* ---------- картка товару ---------- */
const inCart = id => CART.some(x => x.id === id), isFav = id => FAV.includes(id);
function card(p) {
  return `<article class="card rise">
    <a class="pic" href="${toURLfor({p: p.id})}" data-p="${esc(p.id)}">${img(p)}${off(p) ? `<span class="off">−${off(p)}%</span>` : ''}</a>
    <button type="button" class="heart${isFav(p.id) ? ' on' : ''}" data-fav="${esc(p.id)}" aria-pressed="${isFav(p.id)}" aria-label="${isFav(p.id) ? t('favOn') : t('fav')}">${svg(IC.heart, 20, 1.8)}</button>
    <div class="info"><p class="price"><b>${money(p.price)} ${t('cur')}</b>${p.was ? `<s>${money(p.was)} ${t('cur')}</s>` : ''}</p>
      <a class="nm" href="${toURLfor({p: p.id})}" data-p="${esc(p.id)}">${esc(name(p))}</a></div>
    <button type="button" class="tocart${inCart(p.id) ? ' on' : ''}" data-cart="${esc(p.id)}" aria-pressed="${inCart(p.id)}" aria-label="${inCart(p.id) ? t('inCart') : t('toCart')}">${svg(IC.cart, 20)}</button>
  </article>`;
}
const shelf = (title, items, link) => items.length ? `<section class="shelf"><header class="shead"><h2>${title}</h2>${link}</header><div class="row">${items.map(card).join('')}</div></section>` : '';

/* ---------- сторінки ---------- */
function homeView() {
  const sales = ALL.filter(p => p.was).sort((a, b) => off(b) - off(a));
  return hero(sales.slice(0, 4)) + tiles()
    + shelf(t('topSales'), sales.slice(0, 10), `<a class="more" href="${toURLfor({cat: 'sale'})}" data-cat="sale">${t('allGoods')} ${svg(IC.arrow, 18, 2)}</a>`)
    + shelf(t('fresh'), ALL.slice(0, 10), `<a class="more" href="${toURLfor({cat: 'all'})}" data-cat="all">${t('allGoods')} ${svg(IC.arrow, 18, 2)}</a>`)
    + `<div class="center"><button type="button" class="blue" data-cat="all">${t('showAll', ALL.length)}</button></div>`;
}
const norm = s => s.toLowerCase().replace(/[^0-9a-zа-яіїєґ]/gi, '');
function results() {
  let l = V.cat === 'sale' ? ALL.filter(p => p.was).sort((a, b) => off(b) - off(a)) : V.cat && V.cat !== 'all' ? ALL.filter(p => p.cat === V.cat) : ALL;
  const q = norm(V.q);
  if (q) l = l.filter(p => norm(`${p.id} ${p.brand} ${p.model} ${L(CAT[p.cat].name)} ${L(CAT[p.cat].one)}`).includes(q));
  return l;
}
function listView() {
  const l = results(), title = V.q ? t('results', V.q) : V.cat === 'sale' ? t('sale') : CAT[V.cat] ? L(CAT[V.cat].name) : t('allGoods');
  return `<section class="list"><a class="backlink" href="${toURLfor({})}" data-go="home">${svg(IC.left, 18, 2)}${t('back')}</a>
    <header class="lhead"><h1>${esc(title)}</h1><span>${t('found', l.length)}</span></header>
    ${l.length ? `<div class="grid">${l.slice(0, LIMIT).map(card).join('')}</div>${l.length > LIMIT ? `<div class="center"><button type="button" class="ghost" data-moreitems>${t('loadMore')}</button></div>` : ''}`
      : `<div class="empty"><h2>${t('nothing')}</h2><p>${t('nothingHint')}</p><button type="button" class="blue" data-cat="all">${t('allGoods')}</button></div>`}</section>`;
}
const skeleton = () => `<div class="hero sk"></div><div class="tiles">${'<span class="tile sk"></span>'.repeat(9)}</div><div class="row">${'<span class="card sk"></span>'.repeat(5)}</div>`;

/* ---------- малювання ---------- */
function render() {
  document.documentElement.lang = LANG;
  document.title = `${t('shop')} — ${t('slogan').replace('!', '')}`;
  const focus = document.activeElement?.id === 'q', caret = focus ? $('#q').selectionStart : 0;
  $('#note').textContent = t('preview');
  $('#strip').innerHTML = SHOP.code ? `🎄 <b>${t('stripA', SHOP.codePct)}</b> ${t('stripB')} <span class="code">${esc(SHOP.code)}</span>` : '';
  $('#top').innerHTML = header();
  $('#main').innerHTML = !READY ? skeleton() : V.cat || V.q ? listView() : homeView();
  if (focus) { const q = $('#q'); q.focus(); q.setSelectionRange(caret, caret); }
  history.replaceState(history.state, '', toURL());
  reveal();
}
// Плавна зміна сторінки: браузер сам переливає старий кадр у новий (View Transitions), де це вміють.
function smooth(fn) {
  if (CALM || !document.startViewTransition) { fn(); return; }
  document.startViewTransition(fn);
}
// Картки з’являються знизу, коли доходять до екрана.
const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), {rootMargin: '0px 0px -8% 0px'}) : null;
function reveal() {
  const els = document.querySelectorAll('.rise:not(.in)');
  if (!io || CALM) { els.forEach(e => e.classList.add('in')); return; }
  els.forEach((e, i) => { e.style.transitionDelay = `${Math.min(i % 6, 5) * 45}ms`; io.observe(e); });
}

/* ---------- дії ---------- */
let toastT;
function toast(s) { const e = $('#toast'); e.textContent = s; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2400); }
function go(v) { smooth(() => { V = {cat: '', q: '', ...v}; LIMIT = 24; history.pushState({}, '', toURL()); render(); scrollTo({top: 0}); }); }
function setLang(l) { if (l === LANG) return; smooth(() => { LANG = l; store.set('lang', l); render(); }); }
const keepScroll = fn => { const y = scrollY; fn(); scrollTo(0, y); };

document.addEventListener('click', e => {
  const a = e.target.closest('[data-go],[data-cat],[data-p],[data-lang],[data-langmenu],[data-fav],[data-cart],[data-slide],[data-soon],[data-moreitems]');
  const lm = $('.langlist'); if (lm && !lm.hidden && !e.target.closest('.langsel')) lm.hidden = true;
  if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
  const d = a.dataset; e.preventDefault();
  if (d.langmenu != null) { const m = $('.langlist'); m.hidden = !m.hidden; return; }
  if (d.lang) return setLang(d.lang);
  if (d.go === 'home') return go({});
  if (d.go === 'all') return go({cat: 'all'});
  if (d.cat) return go({cat: d.cat});
  if (d.p) return toast(t('soon'));
  if (d.slide) { showSlide(+d.slide); HOLD = Date.now() + 8000; return; }
  if (d.moreitems != null) { LIMIT += 24; return keepScroll(render); }
  if (d.fav) { const on = !isFav(d.fav); FAV = on ? [...FAV, d.fav] : FAV.filter(x => x !== d.fav); store.set('fav', FAV);
    document.querySelectorAll(`[data-fav="${CSS.escape(d.fav)}"]`).forEach(b => { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); });
    return toast(on ? t('favAdded') : t('favRemoved')); }
  if (d.cart) { const p = ALL.find(x => x.id === d.cart); if (!p) return; const on = !inCart(p.id);
    CART = on ? [...CART, {id: p.id, n: name(p), pr: p.price}] : CART.filter(x => x.id !== p.id); store.set('cart', CART);
    document.querySelectorAll(`[data-cart="${CSS.escape(p.id)}"]`).forEach(b => { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', on ? t('inCart') : t('toCart')); });
    const bd = $('.badge'); bd.hidden = !CART.length; bd.textContent = CART.length; bd.classList.remove('pop'); void bd.offsetWidth; bd.classList.add('pop');
    return toast(on ? t('added') : t('removed')); }
  if (d.soon != null) return toast(t('soon'));
});
let qT;
document.addEventListener('input', e => { if (e.target.id !== 'q') return; clearTimeout(qT); qT = setTimeout(() => { V = {...V, q: e.target.value.trim()}; LIMIT = 24; render(); }, 200); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('.langlist') && !$('.langlist').hidden) $('.langlist').hidden = true; });
addEventListener('popstate', () => smooth(() => { V = fromURL(); render(); }));

// Банер гортається сам кожні 6 с; пауза, коли людина торкнулась чи навела мишу.
let HOLD = 0;
document.addEventListener('pointerover', e => { if (e.target.closest?.('.hero')) HOLD = Date.now() + 4000; });
setInterval(() => { if (!CALM && !document.hidden && Date.now() > HOLD) showSlide(SLIDE + 1); }, 6000);
// Свайп банера на телефоні.
let sx = null;
document.addEventListener('touchstart', e => { sx = e.target.closest('.hero') ? e.touches[0].clientX : null; }, {passive: true});
document.addEventListener('touchend', e => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 40) { showSlide(SLIDE + (dx < 0 ? 1 : -1)); HOLD = Date.now() + 8000; } sx = null; }, {passive: true});

/* ---------- старт ---------- */
render();
load(ROOT).then(d => { ALL = d.list; READY = true; smooth(render); }).catch(() => { READY = true; render(); });
