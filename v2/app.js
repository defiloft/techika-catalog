// Новий сайт «Техніка з Європи», написаний з нуля (грудень 2026). Одна сторінка, дві мови, плавні переходи.
import {SHOP, CATS, CAT, SUBS, SALE_ICON, off, load, indexText, matches} from './data.js';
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
// Стан сторінки = адреса: ?cat=&sub=&q=&sort=&price=&brand=&cond=&kg=&war=&w=&d=&h=
const EMPTY_F = {pmin: 0, pmax: 0, brands: [], cond: [], kg: 0, war: 0, wmax: 0, dmax: 0, hmax: 0};
let V = fromURL();
function fromURL() {
  const u = new URLSearchParams(location.search), n = k => +u.get(k) || 0, pr = (u.get('price') || '').split('-');
  return {cat: u.get('cat') || '', sub: u.get('sub') || '', q: u.get('q') || '', sort: u.get('sort') || '',
    f: {...EMPTY_F, pmin: +pr[0] || 0, pmax: +pr[1] || 0, brands: (u.get('brand') || '').split(',').filter(Boolean), cond: (u.get('cond') || '').split(',').filter(Boolean),
      kg: n('kg'), war: n('war'), wmax: n('w'), dmax: n('d'), hmax: n('h')}};
}
function urlOf(v) {
  const u = new URLSearchParams(), set = (k, x) => x && u.set(k, x), f = v.f || EMPTY_F;
  if (LANG === 'ru') u.set('lang', 'ru');
  set('cat', v.cat); set('sub', v.sub); set('q', v.q); set('sort', v.sort); set('p', v.p);
  set('price', (f.pmin || f.pmax) && `${f.pmin || ''}-${f.pmax || ''}`); set('brand', f.brands.join(',')); set('cond', f.cond.join(','));
  set('kg', f.kg); set('war', f.war); set('w', f.wmax); set('d', f.dmax); set('h', f.hmax);
  const s = u.toString(); return location.pathname + (s ? '?' + s : '');
}
const toURL = () => urlOf(V);
const toURLfor = v => urlOf({f: EMPTY_F, ...v});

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
/* ---------- каталог: відбір, сортування, фільтри ---------- */
let IDX = new Map();
const inScope = (p, v) => v.cat === 'sale' ? !!p.was : !v.cat || v.cat === 'all' || p.cat === v.cat;
const subOf = (v, id) => (SUBS[v.cat] || []).find(x => x[0] === id);
function pass(p, v, skip = '') {
  const f = v.f;
  if (!inScope(p, v)) return false;
  if (v.sub && skip !== 'sub') { const s = subOf(v, v.sub); if (s && !s[2](p)) return false; }
  if (v.q && !matches(IDX.get(p.id), v.q)) return false;
  if (f.pmin && p.price < f.pmin || f.pmax && p.price > f.pmax) return false;
  if (skip !== 'brand' && f.brands.length && !f.brands.includes(p.brand)) return false;
  if (skip !== 'cond' && f.cond.length && !f.cond.includes(p.isNew ? 'new' : 'used')) return false;
  if (f.kg && !(p.kg >= f.kg)) return false;
  if (f.war && !((p.warranty?.months || 0) >= f.war)) return false;
  if (f.wmax && !(p.w && p.w <= f.wmax) || f.dmax && !(p.d && p.d <= f.dmax) || f.hmax && !(p.h && p.h <= f.hmax)) return false;
  return true;
}
const SORTS = {new: null, cheap: (a, b) => a.price - b.price, dear: (a, b) => b.price - a.price, off: (a, b) => off(b) - off(a)};
function results(v = V) {
  const l = ALL.filter(p => pass(p, v)), s = SORTS[v.sort] || (v.cat === 'sale' && !v.sort ? SORTS.off : null);
  return s ? l.slice().sort(s) : l;
}
const nFilters = f => (f.pmin || f.pmax ? 1 : 0) + f.brands.length + f.cond.length + !!f.kg + !!f.war + !!f.wmax + !!f.dmax + !!f.hmax;
const isAppliance = c => !['tv', 'coffee', 'treadmills', 'bikes', 'ellipticals', 'sale', 'all', ''].includes(c);

// Активні фільтри — кружечки з хрестиком.
function activeChips(v) {
  const f = v.f, out = [], cur = t('cur');
  if (f.pmin || f.pmax) out.push([f.pmin && f.pmax ? `${money(f.pmin)}–${money(f.pmax)} ${cur}` : f.pmin ? `${t('from')} ${money(f.pmin)} ${cur}` : `${t('to')} ${money(f.pmax)} ${cur}`, {pmin: 0, pmax: 0}]);
  for (const b of f.brands) out.push([b, {brands: f.brands.filter(x => x !== b)}]);
  for (const c of f.cond) out.push([t(c === 'new' ? 'condNew' : 'condUsed'), {cond: f.cond.filter(x => x !== c)}]);
  if (f.kg) out.push([t('kgFrom', f.kg), {kg: 0}]);
  if (f.war) out.push([t('warFrom', f.war), {war: 0}]);
  if (f.wmax) out.push([`${t('width')} ≤ ${f.wmax} ${t('cm')}`, {wmax: 0}]);
  if (f.dmax) out.push([`${t('depth')} ≤ ${f.dmax} ${t('cm')}`, {dmax: 0}]);
  if (f.hmax) out.push([`${t('height')} ≤ ${f.hmax} ${t('cm')}`, {hmax: 0}]);
  return out;
}
let ACT = [];
function listView() {
  const l = results(), title = V.q && !V.cat ? t('results', V.q) : V.cat === 'sale' ? t('sale') : CAT[V.cat] ? L(CAT[V.cat].name) : t('allGoods');
  const subs = (SUBS[V.cat] || []).map(([id, nm, fn]) => [id, L(nm), ALL.filter(p => pass(p, V, 'sub') && fn(p)).length]).filter(x => x[2]);
  const nAll = ALL.filter(p => pass(p, V, 'sub')).length;
  ACT = activeChips(V); const nf = nFilters(V.f);
  return `<section class="list">
    <nav class="crumbs"><a href="${toURLfor({})}" data-go="home">${t('home')}</a>${svg('M9 6l6 6-6 6', 14, 2)}<span>${esc(title)}</span></nav>
    <header class="lhead"><h1>${esc(title)}</h1><span class="cnt">${t('found', l.length)}</span></header>
    ${V.q && V.cat ? `<p class="qnote">${t('results', esc(V.q))} <button type="button" class="link" data-clearq>${t('clear')}</button></p>` : ''}
    ${subs.length ? `<div class="subs">${[['', t('all'), nAll], ...subs].map(([id, nm, n]) => `<button type="button" class="sub${V.sub === id ? ' on' : ''}" data-sub="${id}">${esc(nm)}<small>${n}</small></button>`).join('')}</div>` : ''}
    <div class="tools"><button type="button" class="fbtn${nf ? ' on' : ''}" data-filters>${svg('M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0M14 4v4M8 10v4M16 16v4', 20, 2)}${t('filters')}${nf ? `<b>${nf}</b>` : ''}</button>
      <label class="sort"><span class="vh">${t('sortBy')}</span><select id="sort">${[['', V.cat === 'sale' ? 'sortOff' : 'sortNew'], ['cheap', 'sortCheap'], ['dear', 'sortDear'], ...(V.cat === 'sale' ? [] : [['off', 'sortOff']])]
        .map(([k, n]) => `<option value="${k}"${V.sort === k ? ' selected' : ''}>${t(n)}</option>`).join('')}</select>${svg(IC.down, 16, 2)}</label></div>
    ${ACT.length ? `<div class="active">${ACT.map(([lbl], i) => `<button type="button" class="achip" data-rm="${i}">${esc(lbl)}${svg('M6 6l12 12M18 6 6 18', 14, 2.2)}</button>`).join('')}<button type="button" class="link" data-reset>${t('resetAll')}</button></div>` : ''}
    ${l.length ? `<div class="grid">${l.slice(0, LIMIT).map(card).join('')}</div>${l.length > LIMIT ? `<div class="center"><button type="button" class="ghost" data-moreitems>${t('loadMore')} · ${Math.min(24, l.length - LIMIT)}</button></div>` : ''}`
      : `<div class="empty">${svg(IC.search, 44, 1.5)}<h2>${t('nothing')}</h2><p>${t('nothingHint')}</p>${nf || V.sub ? `<button type="button" class="blue" data-reset>${t('resetAll')}</button>` : `<button type="button" class="blue" data-cat="all">${t('allGoods')}</button>`}</div>`}</section>`;
}

/* ---------- шторка фільтрів (чернетка D, застосовується кнопкою) ---------- */
let D = null;
const PRICES = [[0, 5000], [5000, 10000], [10000, 20000], [20000, 0]];
function sheetHTML() {
  const base = ALL.filter(p => inScope(p, D) && (!D.q || matches(IDX.get(p.id), D.q)));
  const n = ALL.filter(p => pass(p, D)).length, f = D.f, cur = t('cur');
  const bcount = new Map(); for (const p of ALL.filter(p => p.brand && pass(p, D, 'brand'))) bcount.set(p.brand, (bcount.get(p.brand) || 0) + 1);
  const brands = [...new Set([...bcount.keys(), ...f.brands])].sort((a, b) => (bcount.get(b) || 0) - (bcount.get(a) || 0)).slice(0, 18);
  const ccount = k => ALL.filter(p => pass(p, D, 'cond') && (k === 'new') === p.isNew).length;
  const chip = (on, label, attr, cnt) => `<button type="button" class="fchip${on ? ' on' : ''}" ${attr} aria-pressed="${on}">${esc(label)}${cnt != null ? `<small>${cnt}</small>` : ''}</button>`;
  const num = (k, ph) => `<label class="field"><input inputmode="numeric" data-num="${k}" value="${f[k] ? money(f[k]) : ''}" placeholder="${ph}"></label>`;
  const showKg = D.cat === 'washers' || D.cat === 'dryers', showDims = isAppliance(D.cat);
  return `<div class="shade" data-close></div><aside class="panel" role="dialog" aria-modal="true" aria-label="${t('filters')}">
    <header class="phead"><h2>${t('filters')}</h2><button type="button" class="circle sm" data-close aria-label="${t('close')}">${svg('M6 6l12 12M18 6 6 18', 18, 2)}</button></header>
    <div class="pbody">
      <section><h3>${t('price')}</h3><div class="frow">${PRICES.map(([a, b]) => chip(f.pmin === a && f.pmax === b, a && b ? `${money(a)}–${money(b)}` : a ? `${t('from')} ${money(a)}` : `${t('to')} ${money(b)}`, `data-price="${a}-${b}"`)).join('')}</div>
        <div class="two">${num('pmin', `${t('from')}, ${cur}`)}${num('pmax', `${t('to')}, ${cur}`)}</div></section>
      <section><h3>${t('cond')}</h3><div class="frow">${chip(f.cond.includes('used'), t('condUsed'), 'data-cond="used"', ccount('used'))}${chip(f.cond.includes('new'), t('condNew'), 'data-cond="new"', ccount('new'))}</div></section>
      ${brands.length > 1 ? `<section><h3>${t('brand')}</h3><div class="frow">${brands.map(b => chip(f.brands.includes(b), b, `data-brand="${esc(b)}"`, bcount.get(b) || 0)).join('')}</div></section>` : ''}
      ${showKg ? `<section><h3>${t('load')}</h3><div class="frow">${[0, 6, 7, 8, 9].map(k => chip(f.kg === k, k ? t('kgFrom', k) : t('any'), `data-kg="${k}"`)).join('')}</div></section>` : ''}
      ${showDims ? `<section><h3>${t('size')}</h3><p class="hint">${t('sizeHint')}</p><div class="three">${num('hmax', t('height'))}${num('wmax', t('width'))}${num('dmax', t('depth'))}</div></section>` : ''}
      <section><h3>${t('warranty')}</h3><div class="frow">${[0, 3, 6, 12].map(m => chip(f.war === m, m ? t('warFrom', m) : t('any'), `data-war="${m}"`)).join('')}</div></section>
    </div>
    <footer class="pfoot"><button type="button" class="ghost" data-dreset>${t('reset')}</button><button type="button" class="blue" data-apply${n ? '' : ' disabled'}>${t('show', n)}</button></footer></aside>`;
}
function drawSheet() { const sh = $('#sheet'), st = sh.querySelector('.pbody')?.scrollTop || 0; sh.innerHTML = sheetHTML(); sh.querySelector('.pbody').scrollTop = st; }
function openSheet() { D = structuredClone(V); const sh = $('#sheet'); sh.hidden = false; drawSheet(); document.documentElement.classList.add('lock'); requestAnimationFrame(() => requestAnimationFrame(() => sh.classList.add('open'))); }
function closeSheet() { const sh = $('#sheet'); sh.classList.remove('open'); document.documentElement.classList.remove('lock'); setTimeout(() => { if (!sh.classList.contains('open')) sh.hidden = true; }, 320); }
const draft = patch => { D = {...D, f: {...D.f, ...patch}}; drawSheet(); };
const toggle = (a, x) => a.includes(x) ? a.filter(y => y !== x) : [...a, x];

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
  if (D && !$('#sheet').hidden) drawSheet();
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
function go(v, push = true) { smooth(() => { V = {cat: '', sub: '', q: '', sort: '', ...v, f: v.f || EMPTY_F}; LIMIT = 24; if (push) history.pushState({}, '', toURL()); render(); scrollTo({top: 0}); }); }
const refine = patch => smooth(() => { V = {...V, ...patch}; LIMIT = 24; history.replaceState({}, '', toURL()); render(); });
function setLang(l) { if (l === LANG) return; smooth(() => { LANG = l; store.set('lang', l); render(); }); }
const keepScroll = fn => { const y = scrollY; fn(); scrollTo(0, y); };

document.addEventListener('click', e => {
  const a = e.target.closest('[data-close],[data-filters],[data-apply],[data-dreset],[data-price],[data-cond],[data-brand],[data-kg],[data-war],[data-sub],[data-rm],[data-reset],[data-clearq],[data-go],[data-cat],[data-p],[data-lang],[data-langmenu],[data-fav],[data-cart],[data-slide],[data-soon],[data-moreitems]');
  const lm = $('.langlist'); if (lm && !lm.hidden && !e.target.closest('.langsel')) lm.hidden = true;
  if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
  const d = a.dataset; e.preventDefault();
  if (d.close != null) return closeSheet();
  if (d.filters != null) return openSheet();
  if (d.apply != null) { const v = D; closeSheet(); return refine({f: v.f}); }
  if (d.dreset != null) return draft({...EMPTY_F});
  if (d.price) { const [a, b] = d.price.split('-').map(Number); return draft(D.f.pmin === a && D.f.pmax === b ? {pmin: 0, pmax: 0} : {pmin: a, pmax: b}); }
  if (d.cond) return draft({cond: toggle(D.f.cond, d.cond)});
  if (d.brand) return draft({brands: toggle(D.f.brands, d.brand)});
  if (d.kg != null) return draft({kg: +d.kg});
  if (d.war != null) return draft({war: +d.war});
  if (d.sub != null) return refine({sub: d.sub});
  if (d.rm != null) return refine({f: {...V.f, ...ACT[+d.rm][1]}});
  if (d.reset != null) return refine({sub: '', f: EMPTY_F});
  if (d.clearq != null) { $('#q').value = ''; return refine({q: ''}); }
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
document.addEventListener('input', e => {
  const k = e.target.dataset?.num;
  if (k) { const v = +e.target.value.replace(/\D/g, '') || 0; D.f[k] = v; if (k[0] === 'p' && v) e.target.value = money(v);
    const n = ALL.filter(p => pass(p, D)).length, b = $('[data-apply]'); b.textContent = t('show', n); b.disabled = !n; return; }
  if (e.target.id !== 'q') return; clearTimeout(qT);
  qT = setTimeout(() => { const q = e.target.value.trim(); V = {...V, q}; LIMIT = 24; history.replaceState({}, '', toURL()); render(); }, 180); });
document.addEventListener('change', e => { if (e.target.id === 'sort') refine({sort: e.target.value}); });
document.addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (!$('#sheet').hidden) closeSheet(); else if ($('.langlist') && !$('.langlist').hidden) $('.langlist').hidden = true; });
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
load(ROOT).then(d => { ALL = d.list; IDX = new Map(ALL.map(p => [p.id, indexText(p)])); READY = true; smooth(render); }).catch(() => { READY = true; render(); });
