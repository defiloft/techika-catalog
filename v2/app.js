// Новий сайт каталогу (крок 1): дві мови на одній сторінці, шапка, головна, список товарів.
// Дані й розбір дописів — у core.js (глобальні SHOP, CATS, CAT, parse, search…), російські назви й переклад — ../scripts/ru.mjs.
import * as RU from '../scripts/ru.mjs';
import {T} from './i18n.js';

/* ---------- мова ---------- */
let L = (() => {
  const q = new URLSearchParams(location.search).get('lang');
  if (q === 'ru' || q === 'uk') return q;
  try { const s = localStorage.getItem('lang'); if (s === 'ru' || s === 'uk') return s; } catch {}
  const langs = (navigator.languages || [navigator.language || '']).map(x => String(x).slice(0, 2).toLowerCase());
  const u = langs.indexOf('uk'), r = langs.indexOf('ru');
  return r > -1 && (u < 0 || r < u) ? 'ru' : 'uk';
})();
const ru = () => L === 'ru';
const t = (k, ...a) => { const v = T[k][ru() ? 1 : 0]; return typeof v === 'function' ? v(...a) : v; };
const catName = (id, short) => id === 'sale' ? t('sale') : ru() ? (short ? RU.SHORT : RU.NAME)[id] || CAT[id]?.name : (short ? CAT[id]?.short : CAT[id]?.name) || '';
const kind = p => p.model ? '' : p.washdry ? (ru() ? 'Стирально-сушильная машина' : 'Прально-сушильна машина') : ru() ? RU.ONE[p.cat] || '' : CAT[p.cat]?.one || '';
const pname = p => [kind(p), p.brand, p.model].filter(Boolean).join(' ');
const chip = c => ru() ? RU.tr(c) : c;
const pct = p => Math.round((1 - p.price / p.oldPrice) * 100);
const src = u => /^https?:/.test(u) ? u : '../' + u;
// Сторінку товару переносимо на кроці 3 — поки що відкриваємо товар на нинішньому сайті.
const plink = p => (ru() ? '/ru/' : '/') + '?p=' + encodeURIComponent(p.id);

/* ---------- стан ---------- */
let ALL = [], CNT = new Map(), SALES = 0, LIMIT = 20, LOADED = false;
let S = (() => { const u = new URLSearchParams(location.search), c = u.get('cat'); return {cat: CAT[c] || c === 'sale' ? c : null, q: u.get('q') || '', all: u.get('all') === '1'}; })();
const home = () => !S.cat && !S.q.trim() && !S.all;
function syncURL() {
  const u = new URLSearchParams(); if (ru()) u.set('lang', 'ru'); if (S.cat) u.set('cat', S.cat); if (S.q.trim()) u.set('q', S.q.trim()); if (S.all && !S.cat) u.set('all', '1');
  const q = u.toString(); history.replaceState(null, '', location.pathname + (q ? '?' + q : ''));
}
let CART = []; try { CART = JSON.parse(localStorage.getItem('cart') || '[]').filter(x => x && x.id); } catch {}
const inCart = id => CART.some(x => x.id === id);

/* ---------- маленькі шматки розмітки ---------- */
const ICON = {
  cart: '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h2.2l2.3 11h10.8l2-8H6.4"/><circle cx="9.5" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/></svg>',
  grid: '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/></svg>',
  search: '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/></svg>',
  home: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 11l8-6 8 6v8a1 1 0 0 1-1 1h-4v-5h-6v5H5a1 1 0 0 1-1-1z"/></svg>',
  truck: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 6h11v10H3zM14 9h4l3 3v4h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/></svg>',
  recycle: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 19H4.5a1.5 1.5 0 0 1-1.3-2.2L5 13.5M9.5 5.2l1.2-2a1.5 1.5 0 0 1 2.6 0l1.8 3M19 13l1.8 3.3a1.5 1.5 0 0 1-1.3 2.2H12M3 10l2 3.5 3.5-2M14 3l1.5 3.5-3.5 1M15 21.5l-3-3 3-3"/></svg>',
  shield: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="M9 12l2 2 4-4"/></svg>',
  phone: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z"/></svg>',
  arrow: '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8h10M9 4l4 4-4 4"/></svg>',
};
const LOGO = '<svg class="logo" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="12" width="24" height="31" rx="3"/><path d="M4 19h24M8 15.5h5M22 15.5h2"/><circle cx="16" cy="31" r="7"/><path d="M12.5 31.5c1.2-1 2.3-1 3.5 0s2.3 1 3.5 0"/><rect x="31" y="5" width="13" height="38" rx="2.5"/><path d="M31 18h13M34.5 9.5v4M34.5 22v6"/></svg>';
const price = (n, cls = '') => `<span class="price ${cls}">${money(n)} <small>${t('cur')}</small></span>`;
const photo = (p, eager) => p.photos[0]
  ? `<img src="${esc(src(p.photos[0]))}" alt="${esc(pname(p))}" loading="${eager ? 'eager' : 'lazy'}" decoding="async" draggable="false">`
  : illustration(p.cat, '');

function card(p, eager) {
  const flags = (p.reserved ? `<span class="flag hold">${t('reserved')}</span>` : '') + (p.isNew ? `<span class="flag new">${t('isNew')}</span>` : '');
  return `<article class="card"><a href="${esc(plink(p))}">
    <span class="ph">${photo(p, eager)}${flags ? `<span class="flags">${flags}</span>` : ''}${p.oldPrice && p.price ? `<span class="off">−${pct(p)}%</span>` : ''}</span>
    ${p.price ? `<span class="prow">${price(p.price)}</span>` : ''}
    ${p.oldPrice && p.price ? `<span class="old"><s>${money(p.oldPrice)} ${t('cur')}</s></span>` : ''}
    <span class="nm">${kind(p) ? esc(kind(p)) + ' ' : ''}<b>${esc(p.brand)}</b> ${esc(p.model)}</span>
    ${p.chips.length ? `<span class="chips">${p.chips.slice(0, 3).map(c => esc(chip(c))).join(' · ')}</span>` : ''}</a>
    <button type="button" class="tocart" data-cart="${esc(p.id)}" aria-pressed="${inCart(p.id)}" title="${inCart(p.id) ? t('inCart') : t('addCart')}" aria-label="${inCart(p.id) ? t('inCart') : t('addCart')}">${ICON.cart}</button></article>`;
}

/* ---------- частини сторінки ---------- */
function header() {
  const n = CART.length;
  return `${SHOP.codePct ? `<button type="button" class="strip" data-soon>🎄 <b>−${SHOP.codePct}% ${t('stripA')}</b> ${t('stripB')} <span class="kcode">${esc(SHOP.code)}</span> <span aria-hidden="true">›</span></button>` : ''}
  <div class="top">
    <a class="brand" href="./" data-home aria-label="${t('home')}">${LOGO}<span class="shop">${t('shop')} <span class="tag">${t('tagline')}</span></span></a>
    <label class="search"><span class="vh">${t('searchLabel')}</span>${ICON.search}<input id="q" type="search" placeholder="${t('search')}" value="${esc(S.q)}" autocomplete="off" spellcheck="false" enterkeyhint="search"></label>
    <div class="hbtns">
      <div class="lang" role="group" aria-label="${t('langLabel')}"><button type="button" data-lang="uk" aria-pressed="${!ru()}">UA</button><button type="button" data-lang="ru" aria-pressed="${ru()}">RU</button></div>
      <button type="button" class="round" data-soon aria-label="${t('cart')}">${ICON.cart}<span class="badge"${n ? '' : ' hidden'}>${n}</span></button>
      <button type="button" class="round" data-showall aria-label="${t('cats')}">${ICON.grid}</button>
    </div>
  </div>
  <nav class="pills" aria-label="${t('about')}">
    <button type="button" class="pill main" data-soon>${ICON.home}${t('about')}</button>
    <button type="button" class="pill" data-soon>${ICON.truck}${t('delivery')}</button>
    <button type="button" class="pill green" data-soon>${ICON.recycle}${t('buyback')}</button>
    <button type="button" class="pill" data-soon>${ICON.shield}${t('warranty')}</button>
    <button type="button" class="pill" data-soon>${ICON.phone}${t('contacts')}</button>
  </nav>`;
}
function hero(sale) {
  const best = sale.slice(0, 4);
  if (!best.length) return '';
  return `<section class="hero" aria-label="${t('shelfSale')}"><div class="htrack">${best.map((p, i) => `<a class="hslide" href="${esc(plink(p))}">
    <span class="hph">${photo(p, i === 0)}</span><span class="hpct">−${pct(p)}%</span>
    <span class="htxt"><span class="up">${i ? esc(catName(p.cat)) : t('biggest')}</span><b>${esc(pname(p))}</b>
    <span class="hprice">${price(p.price)}<s>${money(p.oldPrice)} ${t('cur')}</s></span><span class="hbtn">${t('more')} ${ICON.arrow}</span></span></a>`).join('')}</div>
    <div class="dots" aria-hidden="true">${best.map((_, i) => `<i${i ? '' : ' class="on"'}></i>`).join('')}</div></section>`;
}
function homeView() {
  const sale = ALL.filter(p => p.oldPrice && p.price).sort((a, b) => pct(b) - pct(a));
  const cats = GROUPS.flatMap(g => g[1]).filter(id => CNT.get(id)).sort((a, b) => CNT.get(b) - CNT.get(a)).slice(0, 8);
  const tile = (id, ic, cls = '') => `<li><button type="button" class="tile ${cls}" data-cat="${id}">${ic}<b>${esc(catName(id, true))}</b></button></li>`;
  const shelf = (title, items, btn) => items.length ? `<section class="shelf"><div class="shead"><h2>${title}</h2>${btn}</div><ul class="row">${items.slice(0, 10).map(p => `<li>${card(p)}</li>`).join('')}</ul></section>` : '';
  return hero(sale)
    + `<ul class="tiles">${SALES ? tile('sale', SALEICON, 'sale') : ''}${cats.map(id => tile(id, icon(id, 30))).join('')}</ul>`
    + shelf(t('shelfSale'), sale, `<button type="button" class="link" data-cat="sale">${t('all')} ${SALES} ${ICON.arrow}</button>`)
    + shelf(t('shelfNew'), ALL, `<button type="button" class="link" data-showall>${t('all')} ${ICON.arrow}</button>`)
    + `<button type="button" class="btn primary wide" data-showall>${t('showAll', ALL.length)}</button>`;
}
function listView() {
  const hits = search(S.q);
  let list = ALL.filter(p => (!S.cat || (S.cat === 'sale' ? !!p.oldPrice : p.cat === S.cat)) && (!hits || hits.has(p.key)));
  if (hits) list.sort((a, b) => hits.get(a.key).score - hits.get(b.key).score);
  const shown = list.slice(0, LIMIT), left = list.length - shown.length;
  const title = S.cat ? catName(S.cat) : t('allGoods');
  return `<div class="lhead"><button type="button" class="link" data-home>${t('back')}</button><h1>${esc(title)}</h1><span class="count">${t('count', list.length)}</span></div>`
    + (list.length ? `<ul class="grid">${shown.map((p, i) => `<li>${card(p, i < 4)}</li>`).join('')}</ul>`
      + (left ? `<div class="morebox"><button type="button" class="btn ghost" data-more>${t('showMore', Math.min(20, left))}</button><small>${t('shown', shown.length, list.length)}</small></div>` : '')
      : `<div class="empty"><h2>${t('nothing')}</h2><p>${t('nothingHint')}</p></div>`);
}
function render() {
  document.documentElement.lang = L;
  document.title = `${t('shop')} | ${t('tagline').replace('!', '')}`;
  const q = document.activeElement?.id === 'q';
  $('#head').innerHTML = header();
  if (q) { const i = $('#q'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }
  $('#main').innerHTML = !LOADED ? `<p class="loading">${t('loading')}</p>` : home() ? homeView() : listView();
  $('#note').textContent = t('preview');
  syncURL();
}

/* ---------- зміна мови: текст стоїть на місці, плавно проявляються лише змінені літери ---------- */
const CALM = matchMedia('(prefers-reduced-motion:reduce)').matches;
const seen = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.bottom > 0 && r.top < innerHeight; };
function texts() {
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {acceptNode: n => {
    const el = n.parentElement; return n.nodeValue.trim() && el && !el.closest('script,style,svg,.vh') && seen(el) ? 1 : 2; }});
  const a = []; while (w.nextNode()) a.push(w.currentNode); return a;
}
function same(o, n) {  // які літери нового тексту є в старому (найдовша спільна підпослідовність)
  const keep = new Array(n.length).fill(false);
  if (!o || o.length * n.length > 40000) return keep;
  const d = Array.from({length: o.length + 1}, () => new Uint16Array(n.length + 1));
  for (let i = o.length - 1; i >= 0; i--) for (let j = n.length - 1; j >= 0; j--) d[i][j] = o[i] === n[j] ? d[i + 1][j + 1] + 1 : Math.max(d[i + 1][j], d[i][j + 1]);
  for (let i = 0, j = 0; i < o.length && j < n.length;) { if (o[i] === n[j]) { keep[j] = true; i++; j++; } else if (d[i + 1][j] >= d[i][j + 1]) i++; else j++; }
  return keep;
}
let morphT;
function setLang(next) {
  if (next === L) return;
  clearTimeout(morphT); document.querySelectorAll('.fx').forEach(b => b.replaceWith(b.textContent));
  const old = CALM ? [] : texts().map(n => n.nodeValue);
  const slide = $('.htrack')?.scrollLeft || 0;
  L = next; try { localStorage.setItem('lang', L); } catch {}
  render();
  if ($('.htrack')) $('.htrack').scrollLeft = slide;
  if (CALM) return;
  const nodes = texts(), top = nodes.length ? Math.max(0, nodes[0].parentElement.getBoundingClientRect().top) : 0, boxes = [];
  nodes.forEach((n, k) => {
    const s = n.nodeValue, keep = same(old[k], s);
    if (keep.every(Boolean)) return;
    const y = Math.max(0, n.parentElement.getBoundingClientRect().top - top) / innerHeight, f = document.createDocumentFragment();
    let i = 0, q = 0;
    for (const part of s.split(/(\s+)/)) {
      if (!part) continue;
      if (/^\s+$/.test(part)) { f.append(part); i += part.length; continue; }
      const w = document.createElement('span'); w.className = 'fxw';
      for (const c of part) {
        if (keep[i]) w.append(c);
        else { const e = document.createElement('span'); e.className = 'fxc'; e.textContent = c; e.style.animationDelay = Math.round(y * 600 + Math.min(q++ * 40, 900)) + 'ms'; w.append(e); }
        i += c.length;
      }
      f.append(w);
    }
    const box = document.createElement('span'); box.className = 'fx'; box.append(f); n.replaceWith(box); boxes.push(box);
  });
  morphT = setTimeout(() => boxes.forEach(b => b.isConnected && b.replaceWith(b.textContent)), 3000);
}

/* ---------- події ---------- */
const toast = s => { const e = $('#toast'); e.textContent = s; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 2600); };
const go = patch => { Object.assign(S, patch); LIMIT = 20; render(); scrollTo({top: 0}); };
document.addEventListener('click', e => {
  const b = e.target.closest('[data-lang],[data-home],[data-cat],[data-showall],[data-more],[data-cart],[data-soon]');
  if (!b) return;
  if (b.dataset.lang) return setLang(b.dataset.lang);
  e.preventDefault();
  if (b.hasAttribute('data-home')) return go({cat: null, q: '', all: false});
  if (b.dataset.cat) return go({cat: b.dataset.cat, all: false});
  if (b.hasAttribute('data-showall')) return go({cat: null, all: true});
  if (b.hasAttribute('data-more')) { LIMIT += 20; return render(); }
  if (b.dataset.cart) {
    const p = ALL.find(x => x.id === b.dataset.cart); if (!p) return;
    if (inCart(p.id)) CART = CART.filter(x => x.id !== p.id); else { CART.push({id: p.id, n: pname(p), pr: p.price || 0}); toast(t('added')); }
    try { localStorage.setItem('cart', JSON.stringify(CART)); } catch {}
    const y = scrollY; render(); scrollTo(0, y); return;
  }
  if (b.hasAttribute('data-soon')) toast(t('soon'));
});
let qT;
document.addEventListener('input', e => { if (e.target.id !== 'q') return; clearTimeout(qT); qT = setTimeout(() => { S.q = e.target.value; LIMIT = 20; render(); }, 180); });
// Слайди банера: самі гортаються кожні 5 с, крапки показують поточний.
setInterval(() => { const tr = $('.htrack'); if (!tr || tr.matches(':hover')) return; const n = tr.children.length, i = Math.round(tr.scrollLeft / tr.clientWidth); tr.scrollTo({left: ((i + 1) % n) * tr.clientWidth, behavior: 'smooth'}); }, 5000);
document.addEventListener('scroll', e => { const tr = e.target; if (!tr.classList?.contains('htrack')) return; const i = Math.round(tr.scrollLeft / tr.clientWidth); document.querySelectorAll('.dots i').forEach((d, k) => d.classList.toggle('on', k === i)); }, true);

/* ---------- дані ---------- */
render();
fetch('../products.json', {cache: 'no-cache'}).then(r => r.json()).catch(() => ({products: []})).then(d => {
  const ids = new Set();
  ALL = (d.products || []).map(parse).filter(p => p && !ids.has(p.id) && ids.add(p.id));
  CNT = new Map(); for (const p of ALL) CNT.set(p.cat, (CNT.get(p.cat) || 0) + 1);
  SALES = ALL.filter(p => p.oldPrice).length;
  buildIndex(ALL); LOADED = true; render();
});
