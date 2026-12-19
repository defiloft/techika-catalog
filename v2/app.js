// Новий сайт каталогу (крок 1): дві мови на одній сторінці, шапка, головна, список товарів.
// Дані й розбір дописів — у core.js (глобальні SHOP, CATS, CAT, parse, search…), російські назви й переклад — ../scripts/ru.mjs.
import * as RU from '../scripts/ru.mjs';
import {T, RUW, SPEC_RU} from './i18n.js';

/* ---------- мова ---------- */
// Сайт лежить у корені (techika.com.ua/, /ru/) або поки що в /v2/. ROOT — корінь сайту з даними й фото.
const ROOT = new URL('../', import.meta.url), PREVIEW = location.pathname.startsWith(ROOT.pathname + 'v2/') || !location.pathname.startsWith(ROOT.pathname);
// Адреса сторінки мови: на справжньому сайті — / і /ru/, у перегляді — ?lang=ru.
const homePath = lang => PREVIEW ? location.pathname : ROOT.pathname + (lang === 'ru' ? 'ru/' : '');
let L = (() => {
  if (!PREVIEW) return location.pathname.startsWith(ROOT.pathname + 'ru/') ? 'ru' : 'uk';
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
// Для повідомлень: завжди з типом товару («Пральна машина Bosch …»).
const fullName = p => kind(p) ? pname(p) : [p.washdry ? (ru() ? 'Стирально-сушильная машина' : 'Прально-сушильна машина') : ru() ? RU.ONE[p.cat] : CAT[p.cat]?.one, pname(p)].filter(Boolean).join(' ');
const chip = c => ru() ? RU.tr(c) : c;
const w = s => ru() ? RUW[s] || s : s;  // назви груп/підкатегорій із core.js
const pct = p => Math.round((1 - p.price / p.oldPrice) * 100);
const src = u => /^https?:/.test(u) ? u : new URL(u, ROOT).pathname;
const langQ = () => PREVIEW && ru() ? 'lang=ru&' : '';
const plink = p => homePath(L) + '?' + langQ() + 'p=' + encodeURIComponent(p.id);

/* ---------- стан і URL ---------- */
let UPDATED = '', ALL = [], CNT = new Map(), SALES = 0, LIMIT = 20, LOADED = false, BRANDS = [], PMAX = 50000;
const EMPTY = {q: '', cat: null, sub: null, all: false, brands: [], cond: [], narrow: false};
const ints = v => v != null && v !== '' && !isNaN(+v) ? +v : undefined;
const pair = v => { if (!v) return [undefined, undefined]; const [a, b] = v.split('-'); return [ints(a), ints(b)]; };
const listp = v => v ? v.split(',').filter(Boolean) : [];
function fromURL() {
  const u = new URLSearchParams(location.search), s = {...EMPTY}, c = u.get('cat');
  s.q = u.get('q') || ''; s.cat = CAT[c] || c === 'sale' ? c : null; s.sub = subOf(s.cat, u.get('sub')) ? u.get('sub') : null; s.all = u.get('all') === '1';
  [s.pmin, s.pmax] = pair(u.get('price')); [s.wmin, s.wmax] = pair(u.get('w')); [s.hmin, s.hmax] = pair(u.get('h')); [s.dmin, s.dmax] = pair(u.get('d'));
  s.brands = listp(u.get('brand')); s.cond = listp(u.get('cond')).filter(x => x === 'used' || x === 'new');
  s.kg = ints(u.get('kg')); s.narrow = u.get('narrow') === '1'; s.war = ints(u.get('war'));
  const so = u.get('sort'); s.sort = ['new', 'cheap', 'expensive'].includes(so) ? so : undefined;
  return s;
}
let S = fromURL(), P = new URLSearchParams(location.search).get('p');
function urlNow() {
  const u = new URLSearchParams(), r = (a, b) => a == null && b == null ? '' : `${a ?? ''}-${b ?? ''}`, set = (k, v) => v && u.set(k, v);
  set('lang', PREVIEW && ru() && 'ru'); set('q', S.q.trim()); set('cat', S.cat); set('sub', S.sub); set('all', S.all && !S.cat && '1');
  set('price', r(S.pmin, S.pmax)); set('brand', S.brands.join(',')); set('cond', S.cond.join(','));
  if (S.cat === 'washers') { set('kg', S.kg && String(S.kg)); set('narrow', S.narrow && '1'); }
  set('w', r(S.wmin, S.wmax)); set('h', r(S.hmin, S.hmax)); set('d', r(S.dmin, S.dmax)); set('war', S.war && String(S.war)); set('sort', S.sort); set('p', P);
  const q = u.toString(); return homePath(L) + (q ? '?' + q : '');
}
const syncURL2 = () => history.replaceState(history.state, '', urlNow());
/* ---------- фільтрація ---------- */
const inCat = (p, c) => c === 'sale' ? !!p.oldPrice : p.cat === c;
function pass(p, s, hits, skip) {
  if (hits && !hits.has(p.key)) return false;
  if (skip !== 'cat' && s.cat && !inCat(p, s.cat)) return false;
  if (skip !== 'cat' && skip !== 'sub' && s.sub && !subOf(s.cat, s.sub)?.[2](p)) return false;
  if (s.pmin != null && !(p.price >= s.pmin)) return false;
  if (s.pmax != null && !(p.price <= s.pmax)) return false;
  if (skip !== 'brands' && s.brands.length && !s.brands.includes(p.brand)) return false;
  if (s.cond.length && !s.cond.includes(p.isNew ? 'new' : 'used')) return false;
  if (s.cat === 'washers' && skip !== 'cat') {
    if (s.kg && !((p.kg ?? 0) >= s.kg)) return false;
    if (s.narrow && !(p.depth != null && p.depth <= NARROW)) return false;
  }
  for (const [k, f] of [['w', 'width'], ['h', 'height'], ['d', 'depth']]) {
    if (s[k + 'min'] != null && !(p[f] >= s[k + 'min'])) return false;
    if (s[k + 'max'] != null && !(p[f] <= s[k + 'max'])) return false;
  }
  if (s.war && !(p.warrantyMonths >= s.war)) return false;
  return true;
}
const sortMode = s => s.sort || (s.q.trim() ? 'relevance' : 'new');
function results(s, hits) {
  const l = ALL.filter(p => pass(p, s, hits)), m = sortMode(s), byNew = (a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id);
  return l.sort((a, b) => m === 'cheap' ? (a.price ?? 1e12) - (b.price ?? 1e12) : m === 'expensive' ? (b.price ?? -1) - (a.price ?? -1) : m === 'relevance' && hits && (hits.get(a.key).score - hits.get(b.key).score) || byNew(a, b));
}
const countBy = (s, hits, skip, f) => { const m = new Map(); for (const p of ALL) if (pass(p, s, hits, skip)) m.set(f(p), (m.get(f(p)) || 0) + 1); return m; };
const nFilters = s => (s.pmin != null || s.pmax != null) + s.brands.length + s.cond.length + (s.cat === 'washers' ? !!s.kg + !!s.narrow : 0) + (s.wmin != null || s.wmax != null) + (s.hmin != null || s.hmax != null) + (s.dmin != null || s.dmax != null) + !!s.war;
const home = () => !S.cat && !S.q.trim() && !S.all && !nFilters(S) && !S.sort;
const subsOf = id => { const xs = (SUBS[id] || []).filter(x => ALL.some(p => inCat(p, id) && x[2](p))); return xs.length > 1 ? xs : []; };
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
  return `${SHOP.codePct ? `<button type="button" class="strip" data-sh="code">🎄 <b>−${SHOP.codePct}% ${t('stripA')}</b> ${t('stripB')} <span class="kcode">${esc(SHOP.code)}</span> <span aria-hidden="true">›</span></button>` : ''}
  <div class="top">
    <a class="brand" href="./" data-home aria-label="${t('home')}">${LOGO}<span class="shop">${t('shop')} <span class="tag">${t('tagline')}</span></span></a>
    <label class="search"><span class="vh">${t('searchLabel')}</span>${ICON.search}<input id="q" type="search" placeholder="${t('search')}" value="${esc(S.q)}" autocomplete="off" spellcheck="false" enterkeyhint="search"></label>
    <div class="hbtns">
      <div class="lang" role="group" aria-label="${t('langLabel')}"><button type="button" data-lang="uk" aria-pressed="${!ru()}">UA</button><button type="button" data-lang="ru" aria-pressed="${ru()}">RU</button></div>
      <button type="button" class="round" data-sh="cart" aria-label="${t('cart')}">${ICON.cart}<span class="badge"${n ? '' : ' hidden'}>${n}</span></button>
      <button type="button" class="round" data-showall aria-label="${t('cats')}">${ICON.grid}</button>
    </div>
  </div>
  <nav class="pills" aria-label="${t('about')}">
    <button type="button" class="pill main" data-sh="about">${ICON.home}${t('about')}</button>
    <button type="button" class="pill" data-sh="delivery">${ICON.truck}${t('delivery')}</button>
    <button type="button" class="pill green" data-sh="buy">${ICON.recycle}${t('buyback')}</button>
    <button type="button" class="pill" data-sh="warranty">${ICON.shield}${t('warranty')}</button>
    <button type="button" class="pill" data-sh="contacts">${ICON.phone}${t('contacts')}</button>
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
    + (SHOP.buyback ? `<button type="button" class="buy" data-sh="buy"><span class="bico">${ICON.recycle}</span><span><b>${t('buyTitle')}</b><small>${t('buyShort')}</small></span><span class="go">${t('more')} ${ICON.arrow}</span></button>` : '')
    + shelf(t('shelfSale'), sale, `<button type="button" class="link" data-cat="sale">${t('all')} ${SALES} ${ICON.arrow}</button>`)
    + shelf(t('shelfNew'), ALL, `<button type="button" class="link" data-showall>${t('all')} ${ICON.arrow}</button>`)
    + `<button type="button" class="btn primary wide" data-showall>${t('showAll', ALL.length)}</button>`;
}
function activeChips(s) {
  const r = (a, b, u = '') => a != null && b != null ? `${money(a)}–${money(b)}${u}` : a != null ? `${t('from')} ${money(a)}${u}` : `${t('to')} ${money(b)}${u}`, out = [];
  if (s.pmin != null || s.pmax != null) out.push([r(s.pmin, s.pmax, ' ' + t('cur')), {pmin: undefined, pmax: undefined}]);
  for (const b of s.brands) out.push([b, {brands: s.brands.filter(x => x !== b)}]);
  for (const c of s.cond) out.push([c === 'new' ? t('newOne') : t('used'), {cond: s.cond.filter(x => x !== c)}]);
  if (s.cat === 'washers' && s.kg) out.push([t('fromKg', s.kg), {kg: undefined}]);
  if (s.cat === 'washers' && s.narrow) out.push([t('narrow', NARROW), {narrow: false}]);
  for (const k of ['h', 'w', 'd']) if (s[k + 'min'] != null || s[k + 'max'] != null) out.push([`${t({h: 'height', w: 'width', d: 'depth'}[k])} ${r(s[k + 'min'], s[k + 'max'], ' см')}`, {[k + 'min']: undefined, [k + 'max']: undefined}]);
  if (s.war) out.push([`${t('fWar')} ${t('fromMonths', s.war)}`, {war: undefined}]);
  return out;
}
let ACT = [];
function listView() {
  const hits = search(S.q), list = results(S, hits), m = sortMode(S), nf = nFilters(S);
  const shown = list.slice(0, LIMIT), left = list.length - shown.length;
  const title = S.cat ? catName(S.cat) : t('allGoods'), subs = S.cat ? subsOf(S.cat) : [];
  const sc = subs.length ? ALL.filter(p => pass(p, S, hits, 'sub')) : [];
  ACT = activeChips(S);
  return `<div class="lhead"><button type="button" class="link" data-home>${t('back')}</button><h1>${esc(title)}</h1><span class="count">${t('count', list.length)}</span></div>`
    + (subs.length ? `<nav class="subs">${[['', t('fAll'), () => true], ...subs].map(([id, nm, f]) => `<button type="button" class="sub${sc.filter(f).length ? '' : ' zero'}" data-sub="${id}" aria-pressed="${(S.sub || '') === id}">${esc(id ? w(nm) : nm)}<span>${sc.filter(f).length}</span></button>`).join('')}</nav>` : '')
    + `<div class="toolbar"><button type="button" class="fbtn${nf ? ' on' : ''}" data-fopen><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>${t('filters')}${nf ? ` · ${nf}` : ''}</button>
      <label class="sort"><span class="vh">${t('sortLabel')}</span><select id="sort">${(S.q.trim() ? [['relevance', t('sortRel')]] : []).concat([['new', t('sortNew')], ['cheap', t('sortCheap')], ['expensive', t('sortExp')]]).map(([v, l]) => `<option value="${v}"${v === m ? ' selected' : ''}>${l}</option>`).join('')}</select></label></div>`
    + (ACT.length ? `<div class="active">${ACT.map(([l], i) => `<button type="button" class="achip" data-rm="${i}" aria-label="${t('rmFilter')}: ${esc(l)}">${esc(l)} <span aria-hidden="true">×</span></button>`).join('')}<button type="button" class="link" data-resetall>${t('reset')}</button></div>` : '')
    + (list.length ? `<ul class="grid">${shown.map((p, i) => `<li>${card(p, i < 4)}</li>`).join('')}</ul>`
      + (left ? `<div class="morebox"><button type="button" class="btn ghost" data-more>${t('showMore', Math.min(20, left))}</button><small>${t('shown', shown.length, list.length)}</small></div>` : '')
      : `<div class="empty"><h2>${t('nothing')}</h2><p>${t('nothingHint')}</p></div>`);
}

/* ---------- шторка «Фільтри» ---------- */
let D = null;  // чернетка фільтрів, поки шторка відкрита
const STEPP = 500;
function filtersHTML() {
  const f = D, hits = search(S.q), bc = countBy(f, hits, 'brands', p => p.brand), cc = countBy(f, hits, 'cat', p => p.cat);
  const all = [...cc.values()].reduce((a, b) => a + b, 0); cc.set('sale', ALL.filter(p => p.oldPrice && pass(p, f, hits, 'cat')).length);
  const ch = (on, label, attrs, n) => `<button type="button" class="fchip" aria-pressed="${on}" ${attrs}>${esc(label)}${n != null ? `<span>${n}</span>` : ''}</button>`;
  const cch = id => { const n = cc.get(id) || 0, on = f.cat === id; return !on && !n ? '' : ch(on, catName(id), `data-fcat="${id}"`, n); };
  const fld = (k, label) => `<p class="flab">${label}</p><div class="fields"><label class="field"><span>${t('from')}</span><input inputmode="numeric" data-f="${k}min" value="${f[k + 'min'] ?? ''}" placeholder="—"></label><label class="field"><span>${t('to')}</span><input inputmode="numeric" data-f="${k}max" value="${f[k + 'max'] ?? ''}" placeholder="—"></label></div>`;
  return `<section class="fsec"><h3>${t('fCat')}</h3><div class="frow">${ch(!f.cat, t('fAll'), 'data-fcat=""', all)}${SALES ? cch('sale') : ''}</div>
      ${GROUPS.map(([g, ids]) => { const row = ids.filter(id => CNT.get(id)).map(cch).join(''); return row ? `<p class="flab">${esc(w(g))}</p><div class="frow">${row}</div>` : ''; }).join('')}</section>
    <section class="fsec"><h3>${t('fPrice')}</h3>
      <div class="fields"><label class="field"><span>${t('from')}</span><input inputmode="numeric" data-f="pmin" value="${f.pmin != null ? money(f.pmin) : ''}" placeholder="0"><span>${t('cur')}</span></label>
      <label class="field"><span>${t('to')}</span><input inputmode="numeric" data-f="pmax" value="${f.pmax != null ? money(f.pmax) : ''}" placeholder="${money(PMAX)}"><span>${t('cur')}</span></label></div>
      <div class="frow">${PRESETS.map(r => ch(f.pmin === r.min && f.pmax === r.max, w(r.label), `data-fp="${r.id}"`)).join('')}</div></section>
    <section class="fsec"><h3>${t('fBrand')}</h3><div class="frow">${BRANDS.map(b => { const n = bc.get(b) || 0, on = f.brands.includes(b); return !on && !n ? '' : ch(on, b, `data-fb="${esc(b)}"`, n); }).join('')}</div></section>
    <section class="fsec"><h3>${t('fCond')}</h3><div class="frow">${ch(f.cond.includes('used'), t('used'), 'data-fc="used"')}${ch(f.cond.includes('new'), t('newOne'), 'data-fc="new"')}</div></section>
    ${f.cat === 'washers' ? `<section class="fsec"><h3>${t('fWasher')}</h3><p class="flab">${t('fLoad')}</p><div class="frow">${[0, 5, 6, 7, 8].map(k => ch((f.kg || 0) === k, k ? t('fromKg', k) : t('anyLoad'), `data-fk="${k}"`)).join('')}</div>
      <label class="switch"><input type="checkbox" data-fn ${f.narrow ? 'checked' : ''}><span>${t('narrow', NARROW)}</span></label></section>` : ''}
    <section class="fsec"><h3>${t('fSize')}</h3><p class="hint">${t('sizeHint')}</p>${fld('h', t('height'))}${fld('w', t('width'))}${fld('d', t('depth'))}</section>
    <section class="fsec"><h3>${t('fWar')}</h3><div class="frow">${WARRANTY.map(m => ch((f.war || 0) === m, m ? t('fromMonths', m) : t('anyWar'), `data-fw="${m}"`)).join('')}</div></section>`;
}
function renderSheet() {
  const sh = $('#fsheet'); if (sh.hidden) return;
  const body = sh.querySelector('.fbody'), st = body?.scrollTop || 0, n = results(D, search(S.q)).length;
  sh.innerHTML = `<div class="backdrop" data-fclose></div><div class="panel" role="dialog" aria-modal="true" aria-label="${t('filters')}">
    <header class="phead"><h2>${t('filters')}</h2><button type="button" class="round sm" data-fclose aria-label="${t('close')}">×</button></header>
    <div class="fbody">${filtersHTML()}</div>
    <footer class="pfoot"><button type="button" class="btn ghost" data-freset>${t('resetShort')}</button><button type="button" class="btn primary" data-fapply${n ? '' : ' disabled'}>${t('apply', n)}</button></footer></div>`;
  sh.querySelector('.fbody').scrollTop = st;
}
const openSheet = () => { D = JSON.parse(JSON.stringify(S)); $('#fsheet').hidden = false; document.body.classList.add('locked'); renderSheet(); requestAnimationFrame(() => $('#fsheet').classList.add('shown')); };
const closeSheet = () => { $('#fsheet').classList.remove('shown'); document.body.classList.remove('locked'); setTimeout(() => { $('#fsheet').hidden = true; }, 220); };
const draft = patch => { D = {...D, ...patch}; renderSheet(); };
const toggle = (arr, v) => arr.includes(v) ? arr.filter(x => x !== v) : [...arr, v];
/* ---------- сторінка товару ---------- */
let WEB = new Map();
const BYID = id => ALL.find(x => x.id === id);
const onSale = p => !!(p.oldPrice && p.price);
const offTxt = () => SHOP.codePct ? `−${SHOP.codePct}%` : `−${SHOP.codeOff} грн`;
const tgLink = s => `https://t.me/${SHOP.tg}?text=${encodeURIComponent(s)}`;
const pageLink = p => location.origin + plink(p);
const codeLine = p => !SHOP.code ? '' : '\n' + (onSale(p) ? t('msgCodeOnly', SHOP.code) : t('msgCode', SHOP.code, offTxt()));
const codeLine0 = (ok = true) => !SHOP.code ? '' : '\n' + (ok ? t('msgCode', SHOP.code, offTxt()) : t('msgCodeOnly', SHOP.code));
const msg = p => `${t('msgHi', p.id, fullName(p), p.price && money(p.price))} ${pageLink(p)}` + codeLine(p);
const sr = s => ru() ? SPEC_RU[s] || RU.tr(s) : s;
function ownSpecs(p) {
  return [['Стан', p.isNew ? 'Нова' : 'Бу'], [p.dkg ? 'Завантаження прання' : 'Завантаження', p.kg && `${p.kg} кг`], ['Завантаження сушіння', p.dkg && `${p.dkg} кг`], ['Віджим', p.rpm && `${p.rpm} об/хв`],
    ['Тип завантаження', p.load && (p.load === 'front' ? 'Фронтальне' : 'Вертикальне')], ['Система охолодження', p.cooling],
    ['Місткість', p.sets && `до ${p.sets} комплектів`], ['Діагональ', p.diag && `${p.diag}″`],
    ['Тип плити', {gas: 'Газова', electric: 'Електрична', combi: 'Комбінована'}[p.stove]],
    ['Тип', p.cat === 'hobs' && (p.gas ? 'Газова' : /індукц/i.test(p.text) ? 'Індукційна' : 'Електрична')],
    ['Тип', {heatpump: 'Тепловий (тепловий насос)', heater: 'Теновий'}[p.dry]], ...(p.feats || []),
    ['Висота', p.height && `${p.height} см`], ['Ширина', p.width && `${p.width} см`], ['Глибина', p.depth && `${p.depth} см`]].filter(r => r[1]);
}
// Характеристики моделі з інтернету (../specs-web.json): лише те, чого немає в дописі.
const WSPEC = [['energy', 'Клас енергоспоживання', 'Класс энергопотребления'], ['kwh', 'Споживання енергії', 'Потребление энергии', 'кВт·год/рік', 'кВт·ч/год'],
  ['kwhc', 'Енергія за цикл', 'Энергия за цикл', 'кВт·год', 'кВт·ч'], ['vol', 'Загальний об’єм', 'Общий объём', 'л'], ['volf', 'Холодильна камера', 'Холодильная камера', 'л'],
  ['volz', 'Морозильна камера', 'Морозильная камера', 'л'], ['ovol', 'Об’єм духовки', 'Объём духовки', 'л'], ['defrost', 'Розморожування', 'Разморозка'],
  ['climate', 'Кліматичний клас', 'Климатический класс'], ['frz', 'Заморожування', 'Заморозка', 'кг/добу', 'кг/сутки'], ['auton', 'Тримає холод без світла', 'Держит холод без света', 'год', 'ч', 'до '],
  ['prog', 'Програм', 'Программ'], ['wclass', 'Клас прання', 'Класс стирки'], ['sclass', 'Клас віджиму', 'Класс отжима'], ['cond', 'Клас конденсації', 'Класс конденсации'],
  ['water', 'Витрата води за цикл', 'Расход воды за цикл', 'л'], ['noise', 'Рівень шуму', 'Уровень шума', 'дБ'], ['noises', 'Шум під час віджиму', 'Шум при отжиме', 'дБ'],
  ['clean', 'Очищення', 'Очистка'], ['tmax', 'Макс. температура', 'Макс. температура', '°C'], ['power', 'Потужність', 'Мощность', 'Вт'], ['bar', 'Тиск помпи', 'Давление помпы', 'бар'],
  ['tank', 'Резервуар для води', 'Резервуар для воды', 'л'], ['air', 'Продуктивність', 'Производительность', 'м³/год', 'м³/ч'], ['res', 'Роздільна здатність', 'Разрешение'],
  ['hz', 'Частота оновлення', 'Частота обновления', 'Гц'], ['hdr', 'HDR', 'HDR'], ['os', 'Smart TV', 'Smart TV'], ['sound', 'Звук', 'Звук'], ['hdmi', 'HDMI', 'HDMI'],
  ['height', 'Висота', 'Высота', 'см'], ['width', 'Ширина', 'Ширина', 'см'], ['depth', 'Глибина', 'Глубина', 'см'], ['size', 'Габарити (Д×Ш×В)', 'Габариты (Д×Ш×В)', 'см'],
  ['tvsize', 'Розміри без підставки (Ш×В×Г)', 'Размеры без подставки (Ш×В×Г)', 'см'], ['weight', 'Вага', 'Вес', 'кг'], ['maxu', 'Макс. вага користувача', 'Макс. вес пользователя', 'кг', 'кг', 'до '],
  ['fly', 'Вага маховика', 'Вес маховика', 'кг'], ['stride', 'Довжина кроку', 'Длина шага', 'см'], ['speed', 'Макс. швидкість', 'Макс. скорость', 'км/год', 'км/ч'],
  ['motor', 'Двигун', 'Двигатель'], ['feat', 'Особливості', 'Особенности']];
const WOWN = {height: p => p.height, width: p => p.width, depth: p => p.depth, size: p => p.height || p.width,
  maxu: p => /вага користувача/i.test(p.text), fly: p => /маховик/i.test(p.text), stride: p => /довжина кроку/i.test(p.text), speed: p => /км\s*\/?\s*год/i.test(p.text)};
const K = s => String(s || '').toUpperCase().replace(/[^0-9A-ZА-ЯІЇЄҐ]/g, '');
function webOf(p) {
  const b = K(p.brand), full = b + K(p.model); if (WEB.has(full)) return WEB.get(full);
  for (const m of [String(p.model || '').replace(/\/[A-Z0-9]{1,3}$/i, ''), String(p.model || '').split(/\s+/).pop()]) { const x = WEB.get(b + K(m)); if (x) return x; }
  let best = null, bl = 0; for (const k of WEB.keys()) if (k.length > bl && k.length >= b.length + 6 && k.startsWith(b) && full.startsWith(k)) { best = k; bl = k.length; }
  return best && WEB.get(best);
}
function webSpecs(p, ownUk) {
  const x = webOf(p); if (!x) return null;
  const have = new Set(ownUk.map(r => r.toLowerCase()));
  const rows = WSPEC.filter(([k, uk]) => x.s[k] != null && !have.has(uk.toLowerCase()) && !(WOWN[k] && WOWN[k](p)) && !(k === 'defrost' && p.cooling) && !(k === 'air' && /м³/.test(p.text || '')))
    .map(([k, uk, rus, u, ur, pre]) => { let v = x.s[k]; v = Array.isArray(v) ? v[ru() ? 1 : 0] : String(v); const unit = ru() ? (ur ?? u) : u; return [ru() ? rus : uk, `${pre || ''}${v}${unit ? ' ' + unit : ''}`]; });
  return rows.length ? {rows, site: x.site, src: x.src} : null;
}
function similarOf(p) {
  const subs = (SUBS[p.cat] || []).filter(x => x[2](p)), same = x => subs.filter(s => s[2](x)).length - (SUBS[p.cat] || []).filter(s => !s[2](p) && s[2](x)).length;
  const gap = x => p.price && x.price ? Math.abs(Math.log(x.price / p.price)) : 9;
  return ALL.filter(x => x.cat === p.cat && x.key !== p.key).map(x => [x, gap(x) - same(x) * .35 + (x.reserved ? .5 : 0)]).sort((a, b) => a[1] - b[1]).slice(0, 10).map(a => a[0]);
}
const TG = '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M21.4 4.2 2.9 11.3c-1.1.4-1.1 1.1-.2 1.4l4.7 1.5 1.8 5.6c.2.6.4.8.9.8.4 0 .6-.2.9-.5l2.3-2.2 4.7 3.5c.9.5 1.5.2 1.7-.8l3.1-14.6c.3-1.3-.5-1.9-1.4-1.6zM9.6 14.4l8.6-5.4c.4-.3.8-.1.5.2l-7.1 6.4-.3 3.2z"/></svg>';
const VB = '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3c5 0 8 2.6 8 7.5S17 18 12 18c-.8 0-1.6-.1-2.4-.3L6 20v-3.4C4.6 15.3 4 13.2 4 10.5 4 5.6 7 3 12 3z"/><path d="M9.5 8.5c.3 1.8 2.2 3.7 4 4M12.5 7.5a2.5 2.5 0 0 1 2.5 2.5"/></svg>';
function productView() {
  const p = BYID(P);
  if (!p) return `<div class="empty"><h2>${t('notFound')}</h2><button type="button" class="btn primary" data-home>${t('back')}</button></div>`;
  const n = Math.max(p.photos.length, 1), ownUk = ownSpecs(p), own = ownUk.map(([k, v]) => [sr(k), sr(String(v))]);
  const web = webSpecs(p, ownUk.map(r => r[0]));
  const sim = similarOf(p), on = inCart(p.id);
  const ph = i => p.photos[i] ? `<img src="${esc(src(p.photos[i]))}" alt="${esc(pname(p))}, ${i + 1}" loading="${i ? 'lazy' : 'eager'}" decoding="async" draggable="false">` : illustration(p.cat, '');
  return `<article class="prod">
    <button type="button" class="link pback" data-pback>${t('back').replace(/^← /, '← ')}</button>
    <div class="pgrid">
      <div class="gal"><div class="gtrack">${Array.from({length: n}, (_, i) => `<div class="gslide">${ph(i)}</div>`).join('')}</div>
        ${n > 1 ? `<div class="dots" aria-hidden="true">${Array.from({length: n}, (_, i) => `<i${i ? '' : ' class="on"'}></i>`).join('')}</div>
        <button type="button" class="gnav prev" data-g="-1" aria-label="${t('prev')}" disabled>‹</button><button type="button" class="gnav next" data-g="1" aria-label="${t('next')}">›</button>` : ''}
        ${onSale(p) ? `<span class="off big">−${pct(p)}%</span>` : ''}</div>
      <div class="pinfo">
        <h1 class="ptitle">${kind(p) ? esc(kind(p)) + ' ' : ''}<b>${esc(p.brand)}</b> ${esc(p.model)}</h1>
        ${kind(p) ? '' : `<p class="pcat">${esc(catName(p.cat))}</p>`}
        ${p.price ? `<div class="pprice">${price(p.price, 'xl')}${onSale(p) ? `<s>${money(p.oldPrice)} ${t('cur')}</s><span class="save">${t('save', money(p.oldPrice - p.price))}</span>` : ''}</div>` : ''}
        <div class="idrow"><b>ID ${esc(p.id)}</b><button type="button" class="link" data-copy="${esc(p.id)}">${t('copy')}</button>${p.reserved ? `<span class="tagx hold">${t('reserved')}</span>` : `<span class="tagx ok">${t('inStock')}</span>`}<button type="button" class="link" data-share>${t('share')}</button></div>
        ${SHOP.code ? `<button type="button" class="kpon${onSale(p) ? ' no' : ''}" data-sh="code"><b>${onSale(p) ? t('codeNo', SHOP.code) : t('codeOk', SHOP.code, offTxt())}</b><small>${onSale(p) ? t('codeNoSub') : t('codeOkSub')}</small></button>` : ''}
        ${p.reserved ? `<p class="notice">${t('holdNote')} <a class="link" href="${esc(tgLink(t('msgHold', p.id, fullName(p)) + ' ' + pageLink(p)))}" target="_blank" rel="noopener" data-track="click-telegram">${t('holdBtn')} →</a></p>` : ''}
        <div class="pbtns"><button type="button" class="btn ${on ? 'ghost' : 'primary'}" data-cart="${esc(p.id)}">${ICON.cart}${on ? t('inCart') : t('addCart')}</button>
          <a class="btn tg" href="${esc(tgLink(msg(p)))}" target="_blank" rel="noopener" data-track="click-telegram">${TG}Telegram</a>
          <a class="btn vb" href="viber://chat?number=%2B${SHOP.viber}" data-viber data-track="click-viber">${VB}Viber</a></div>
        <section class="pblock"><h2>${t('specs')}</h2><dl class="specs">${own.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
          ${web ? `<h3 class="mfh">${t('maker')}</h3><dl class="specs">${web.rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl><p class="src">${esc(t('makerNote', web.site, !p.isNew))} <a class="link" href="${esc(web.src)}" target="_blank" rel="noopener nofollow">↗</a></p>` : ''}</section>
        <section class="pblock info">${ICON.shield}<div><h3>${t('warTitle', p.warrantyText && (ru() ? RU.tr(p.warrantyText) : p.warrantyText))}</h3><p>${t('warText')}</p></div></section>
        <section class="pblock info">${ICON.truck}<div><h3>${t('delTitle')}</h3><p>${t('delText')}</p></div></section>
        <section class="pblock info">${ICON.home}<div><h3>${t('whereTitle')}</h3><p>${esc(t('addr'))}</p><a class="link" href="${esc(SHOP.mapUrl)}" target="_blank" rel="noopener">${t('map')}</a></div></section>
      </div>
    </div>
    ${sim.length ? `<section class="shelf"><div class="shead"><h2>${t('similar')}</h2></div><ul class="row">${sim.map(x => `<li>${card(x)}</li>`).join('')}</ul></section>` : ''}
  </article>`;
}
function initGallery() {
  const tr = $('.gtrack'); if (!tr) return;
  tr.onscroll = () => { const i = Math.round(tr.scrollLeft / tr.clientWidth), n = tr.children.length;
    document.querySelectorAll('.gal .dots i').forEach((d, k) => d.classList.toggle('on', k === i));
    const pv = $('.gnav.prev'), nx = $('.gnav.next'); if (pv) { pv.disabled = i === 0; nx.disabled = i >= n - 1; } };
}
const openProduct = id => { P = id; history.pushState({p: id}, '', urlNow()); render(); scrollTo({top: 0}); };
addEventListener('popstate', () => { S = fromURL(); P = new URLSearchParams(location.search).get('p'); render(); });
const track = (path, p) => { if (PREVIEW) return; try { window.goatcounter?.count?.({path, title: p ? `ID ${p.id} ${pname(p)}` : '', event: true}); } catch {} };
async function copyTxt(s) { try { await navigator.clipboard.writeText(s); return true; } catch { const a = document.createElement('textarea'); a.value = s; a.style.cssText = 'position:fixed;opacity:0'; document.body.append(a); a.select(); const ok = document.execCommand('copy'); a.remove(); return ok; } }

/* ---------- шторки: кошик, код знижки, викуп, про нас, доставка, гарантія, контакти ---------- */
let SH = null;
const IC = {
  pin: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/></svg>',
  card: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h4"/></svg>',
  doc: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3.5h8l4 4v13H6z"/><path d="M14 3.5v4h4M9 12h6M9 16h4"/></svg>',
  chat: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5h16v10H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/></svg>',
  clock: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
  x: '<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 3l8 8M11 3l-8 8"/></svg>',
};
const fmtPhone = n => n.replace(/^(\d{3})(\d{2})(\d{3})(\d{2})(\d{2})$/, '+$1 ($2) $3 $4 $5');
const saveCart = () => { try { localStorage.setItem('cart', JSON.stringify(CART)); } catch {} const y = scrollY; render(); scrollTo(0, y); };
const cartLive = () => CART.map(x => BYID(x.id)).filter(Boolean);
const offOf = base => SHOP.codePct ? Math.round(base * SHOP.codePct / 100) : Math.min(SHOP.codeOff, base);
const goods = n => t('count', n);
const cartMsg = () => { const l = cartLive(), sum = l.reduce((a, p) => a + (p.price || 0), 0);
  return t('cartMsg', l.map((p, i) => `${i + 1}. ID ${p.id} — ${fullName(p)}${p.price ? ` — ${money(p.price)} ${t('cur')}` : ''}\n${pageLink(p)}`).join('\n'), goods(l.length) + (sum ? `, ${money(sum)} ${t('cur')}` : '')) + codeLine0(l.some(p => !onSale(p))); };
const tillTxt = () => { const d = (SHOP.nyCode?.until || '').split('-'); return d.length === 3 ? `${+d[2]} ${t('months')[d[1] - 1]}` : ''; };
const kcode = () => `<span class="kcode">${esc(SHOP.code)}</span>`;
const irow = (ic, a, b) => `<div class="irow">${ic}<span>${a}${b ? `<small>${b}</small>` : ''}</span></div>`;
const msgBtns = (text, viberAttr = '') => `<a class="btn tg" href="${esc(tgLink(text))}" target="_blank" rel="noopener" data-track="click-telegram">${TG}Telegram</a><a class="btn vb" href="viber://chat?number=%2B${SHOP.viber}" data-track="click-viber"${viberAttr}>${VB}Viber</a>`;
const telLine = lbl => `<p class="ilead">${lbl} <a class="btel" href="tel:+${SHOP.phone}">${fmtPhone(SHOP.phone)}</a></p>`;
const where = () => irow(IC.pin, t('addrShort'), `${t('metro')} · <a class="link" href="${esc(SHOP.mapUrl)}" target="_blank" rel="noopener">${t('route')}</a>`) + irow(IC.clock, t('hours'));
function infoHTML(k) {
  if (k === 'cart') {
    const live = cartLive(), sum = live.reduce((a, p) => a + (p.price || 0), 0);
    if (!CART.length) return [t('cartTitle', 0), `<div class="cempty">${ICON.cart}<b>${t('cartEmpty')}</b><p>${t('cartEmptyHint')}</p></div>`, `<button type="button" class="btn primary" data-shclose>${t('toCatalog')}</button>`];
    const base = live.filter(p => !onSale(p)).reduce((a, p) => a + (p.price || 0), 0), off = SHOP.code ? offOf(base) : 0;
    const items = CART.map(x => { const p = BYID(x.id);
      return `<li${p ? '' : ' class="gone"'}>${p ? `<button type="button" class="th" data-cview="${esc(x.id)}">${p.photos[0] ? `<img src="${esc(src(p.photos[0]))}" alt="" loading="lazy">` : illustration(p.cat, '')}</button>` : '<span class="th"></span>'}
        <button type="button" class="nm" ${p ? `data-cview="${esc(x.id)}"` : 'disabled'}><b>${esc(p ? pname(p) : x.n)}</b><small>${p ? `ID ${esc(x.id)}${p.reserved ? ' · ' + t('hold') : ''}` : t('sold')}</small></button>
        ${p?.price ? `<span class="pr">${money(p.price)} ${t('cur')}</span>` : ''}<button type="button" class="round sm" data-crm="${esc(x.id)}" aria-label="${t('remove')}">${IC.x}</button></li>`; }).join('');
    const note = SHOP.code && live.some(onSale) ? `<p class="cnote">${t('codeNotSale')}</p>` : '';
    const tot = !sum ? '' : !off ? `<div class="ctotal"><span>${t('total')}</span><b>${money(sum)} ${t('cur')}</b></div>` + note
      : note + `<div class="crow"><span>${t('codeLine', kcode())}</span><span>−${money(off)} ${t('cur')}</span></div><div class="ctotal"><span>${t('totalCode')}</span><span><s>${money(sum)}</s> <b>${money(Math.max(sum - off, 0))} ${t('cur')}</b></span></div>`;
    const ok = live.length;
    return [t('cartTitle', CART.length), `<ul class="citems">${items}</ul>${tot}<p class="chint">${t('cartHint')}</p><button type="button" class="link cclear" data-cclear>${t('cartClear')}</button>`,
      `<a class="btn tg grow" href="${ok ? esc(tgLink(cartMsg())) : '#'}" target="_blank" rel="noopener" data-csend="telegram"${ok ? '' : ' aria-disabled="true"'}>${TG}${t('sendTg')}</a><a class="btn vb" href="viber://chat?number=%2B${SHOP.viber}" data-csend="viber">${VB}Viber</a>`];
  }
  if (k === 'code') return [t('codeTitle'), `<div class="kticket"><small>${t('codeFrom')}</small>${kcode()}<span class="kv">${offTxt()}</span><button type="button" class="link" data-kcopy>${t('copyCode')}</button></div>
    <ol class="ksteps"><li>${t('codeS1')}</li><li>${t('codeS2')}</li><li>${SHOP.codePct ? t('codeS3pct', SHOP.codePct, tillTxt()) : t('codeS3uah', SHOP.codeOff)}</li></ol>
    <p class="bno"><small>${t('attention')}</small>${t('codeNoSale')}</p><p class="ilead">${t('addrShort')} · ${t('hours')}</p>`, msgBtns(t('hello') + codeLine0(), ' data-kviber')];
  if (k === 'buy') return [t('buyback'), `<p class="ilead">${t('buyLead')}</p><ul class="blist">${t('buyItems').map(x => `<li>${x}</li>`).join('')}</ul><p class="bno"><small>${t('attention')}</small>${t('buyNo')}</p>${telLine(t('orCall'))}`, msgBtns(t('buyAsk'))];
  if (k === 'about') return [t('about'), `<div class="istats"><div><b>${t('st1')}</b><small>${t('st1s')}</small></div><div><b>${t('st2')}</b><small>${t('st2s')}</small></div><div><b>${t('st3')}</b><small>${t('st3s')}</small></div></div>
    <section class="isec"><p>${t('aboutP1')}</p><p>${t('aboutP2')}</p>${where()}</section>${telLine(t('phoneLbl'))}`, msgBtns(t('hello') + ' ')];
  if (k === 'delivery') return [t('delivery'), `<section class="isec">${irow(ICON.truck, t('dl1'), t('dl1s'))}${irow(IC.card, t('dl2'), t('dl2s'))}${irow(IC.doc, t('dl3'))}${irow(IC.pin, t('dl4'), t('dl4s'))}</section>${telLine(t('phoneLbl'))}`, msgBtns(t('dlAsk'))];
  if (k === 'warranty') return [t('warranty'), `<section class="isec">${irow(ICON.shield, t('wr1'), t('wr1s'))}${irow(IC.doc, t('wr2'), t('wr2s'))}${irow(IC.chat, t('wr3'), t('wr3s'))}</section>${telLine(t('phoneLbl'))}`, msgBtns(t('hello') + ' ')];
  return [t('contacts'), `<section class="isec">${irow(ICON.phone, `<a class="btel" href="tel:+${SHOP.phone}">${fmtPhone(SHOP.phone)}</a>`, t('phoneS'))}
    ${irow(IC.chat, `<a href="viber://chat?number=%2B${SHOP.viber}" data-track="click-viber">${fmtPhone(SHOP.viber)}</a>`, 'Viber')}
    ${irow(IC.chat, `<a href="https://t.me/${SHOP.tg}" target="_blank" rel="noopener" data-track="click-telegram">@${SHOP.tg}</a>`, 'Telegram')}${where()}</section>`, msgBtns(t('hello') + ' ')];
}
function renderInfo() {
  const sh = $('#isheet'); if (sh.hidden || !SH) return;
  const st = sh.querySelector('.fbody')?.scrollTop || 0, [title, body, foot] = infoHTML(SH);
  sh.innerHTML = `<div class="backdrop" data-shclose></div><div class="panel" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <header class="phead"><h2>${esc(title)}</h2><button type="button" class="round sm" data-shclose aria-label="${t('close')}">×</button></header>
    <div class="fbody ibody">${body}</div><footer class="pfoot">${foot}</footer></div>`;
  sh.querySelector('.fbody').scrollTop = st;
}
const openInfo = k => { SH = k; track(k === 'code' ? 'code-open' : 'sheet-' + k); const sh = $('#isheet'); sh.hidden = false; document.body.classList.add('locked'); renderInfo(); requestAnimationFrame(() => sh.classList.add('shown')); };
const closeInfo = () => { const sh = $('#isheet'); SH = null; sh.classList.remove('shown'); document.body.classList.remove('locked'); setTimeout(() => { if (!SH) sh.hidden = true; }, 220); };
function cartBar() {
  const b = $('#cartbar'), n = CART.length, sum = cartLive().reduce((a, p) => a + (p.price || 0), 0);
  b.hidden = !n || !LOADED; document.body.classList.toggle('has-cart', !b.hidden);
  b.innerHTML = `${ICON.cart}<span>${goods(n)}${sum ? ` · ${money(sum)} ${t('cur')}` : ''}</span><span class="go">${t('checkout')} →</span>`;
}

/* ---------- низ сторінки ---------- */
function footer() {
  const cats = GROUPS.flatMap(g => g[1]).filter(id => CNT.get(id) && SLUG[id]), d = UPDATED ? new Date(UPDATED) : null;
  const seo = id => ROOT.pathname + (ru() ? `ru/katalog/${RU.SLUG?.[id] || SLUG[id]}/` : `katalog/${SLUG[id]}/`);
  return `<div class="fcard"><div class="finfo">
      ${irow(IC.pin, t('addrShort'), `${t('metro')} · <a class="link" href="${esc(SHOP.mapUrl)}" target="_blank" rel="noopener">${t('route')}</a>`)}
      ${irow(IC.clock, t('hours'))}${irow(ICON.truck, t('dl1'), t('dl1s'))}</div>
    <div class="fask"><b>${t('fAsk')}</b><div class="fbtns">${msgBtns(t('hello') + ' ')}</div><a class="btel" href="tel:+${SHOP.viber}">${fmtPhone(SHOP.viber)}</a></div></div>
    <div class="fpills">${['about', 'delivery', 'buy', 'warranty', 'contacts'].map(k => `<button type="button" class="link" data-sh="${k}">${t(k === 'buy' ? 'buyback' : k)}</button>`).join('')}</div>
    <details class="fcats"><summary>${t('fAllSec', cats.length)}</summary><nav aria-label="${t('cats')}">${cats.map(id => `<a href="${seo(id)}">${esc(catName(id))}</a>`).join('')}</nav></details>
    <div class="fbot"><div>${d && !isNaN(d) ? `<p class="fupd"><i></i>${t('fUpd', d.toLocaleString(ru() ? 'ru-RU' : 'uk-UA', {day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit'}))}</p>` : ''}<p>© ${new Date().getFullYear()} ${t('shop')} · ${ru() ? 'Киев' : SHOP.city}</p></div>
      <div class="lang" role="group" aria-label="${t('langLabel')}"><button type="button" data-lang="uk" aria-pressed="${!ru()}">UA</button><button type="button" data-lang="ru" aria-pressed="${ru()}">RU</button></div></div>`;
}

function render() {
  document.documentElement.lang = L;
  document.title = `${t('shop')} | ${t('tagline').replace('!', '')}`;
  const q = document.activeElement?.id === 'q';
  $('#head').innerHTML = header();
  if (q) { const i = $('#q'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }
  $('#main').innerHTML = !LOADED ? `<p class="loading">${t('loading')}</p>` : P ? productView() : home() ? homeView() : listView();
  if (P && LOADED) initGallery();
  $('#note').textContent = PREVIEW ? t('preview') : ''; $('#note').hidden = !PREVIEW;
  $('#foot').innerHTML = LOADED ? footer() : '';
  renderSheet(); renderInfo(); cartBar();
  syncURL2();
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
const go = patch => { P = null; Object.assign(S, patch); LIMIT = 20; render(); scrollTo({top: 0}); };
document.addEventListener('click', e => {
  const pa = e.target.closest('a[href*="p="]');
  if (pa && !e.ctrlKey && !e.metaKey && !e.shiftKey && e.button === 0 && !pa.target) { const id = new URL(pa.href).searchParams.get('p'); if (id) { e.preventDefault(); return openProduct(id); } }
  const b = e.target.closest('[data-kviber],[data-sh],[data-shclose],[data-crm],[data-cclear],[data-csend],[data-kcopy],[data-cview],[data-pback],[data-g],[data-copy],[data-share],[data-viber],[data-track],[data-lang],[data-home],[data-cat],[data-showall],[data-more],[data-cart],[data-soon],[data-sub],[data-fopen],[data-fclose],[data-freset],[data-fapply],[data-rm],[data-resetall],[data-fcat],[data-fp],[data-fb],[data-fc],[data-fk],[data-fw]');
  if (!b) return;
  const d = b.dataset;
  if (d.lang) return setLang(d.lang);
  if (d.track) track(d.track, BYID(P));
  if (b.hasAttribute('data-viber')) { const p = BYID(P); if (p) copyTxt(msg(p)).then(ok => ok && toast(t('viberCopied'))); return; }
  if (d.csend) { if (!cartLive().length) { e.preventDefault(); return; } track('click-' + d.csend); if (d.csend === 'viber') copyTxt(cartMsg()).then(ok => ok && toast(t('listCopied'))); return; }
  if (b.hasAttribute('data-kviber')) { copyTxt(t('hello') + codeLine0()).then(ok => ok && toast(t('codeCopiedViber'))); return; }
  if (b.tagName === 'A') return;
  e.preventDefault();
  if (d.sh) return openInfo(d.sh);
  if (b.hasAttribute('data-shclose')) return closeInfo();
  if (d.crm) { CART = CART.filter(x => x.id !== d.crm); return saveCart(); }
  if (b.hasAttribute('data-cclear')) { CART = []; return saveCart(); }
  if (d.cview) { closeInfo(); return openProduct(d.cview); }
  if (b.hasAttribute('data-kcopy')) { copyTxt(SHOP.code).then(ok => ok && toast(t('copied'))); return; }
  if (b.hasAttribute('data-pback')) { if (history.state?.p) return history.back(); P = null; render(); return; }
  if (d.g) { const tr = $('.gtrack'); return tr.scrollBy({left: +d.g * tr.clientWidth, behavior: 'smooth'}); }
  if (d.copy) { copyTxt(d.copy).then(ok => ok && (b.textContent = t('copied'))); return; }
  if (b.hasAttribute('data-share')) { const p = BYID(P), url = pageLink(p); track('click-share', p);
    if (navigator.share) { navigator.share({title: pname(p), url}).catch(() => {}); return; } copyTxt(url).then(ok => ok && toast(t('linkCopied'))); return; }
  if (d.fcat != null) return draft({cat: d.fcat || null, sub: null});
  if (d.fp) { const r = PRESETS.find(x => x.id === d.fp), on = D.pmin === r.min && D.pmax === r.max; return draft(on ? {pmin: undefined, pmax: undefined} : {pmin: r.min, pmax: r.max}); }
  if (d.fb) return draft({brands: toggle(D.brands, d.fb)});
  if (d.fc) return draft({cond: toggle(D.cond, d.fc)});
  if (d.fk != null) return draft({kg: +d.fk || undefined});
  if (d.fw != null) return draft({war: +d.fw || undefined});
  if (b.hasAttribute('data-fopen')) return openSheet();
  if (b.hasAttribute('data-fclose')) return closeSheet();
  if (b.hasAttribute('data-freset')) return draft({pmin: undefined, pmax: undefined, brands: [], cond: [], kg: undefined, narrow: false, wmin: undefined, wmax: undefined, hmin: undefined, hmax: undefined, dmin: undefined, dmax: undefined, war: undefined});
  if (b.hasAttribute('data-fapply')) { closeSheet(); return go({...D, all: !D.cat || S.all}); }
  if (d.rm != null) return go(ACT[+d.rm][1]);
  if (b.hasAttribute('data-resetall')) return go({pmin: undefined, pmax: undefined, brands: [], cond: [], kg: undefined, narrow: false, wmin: undefined, wmax: undefined, hmin: undefined, hmax: undefined, dmin: undefined, dmax: undefined, war: undefined});
  if (d.sub != null) { const y = scrollY; S.sub = d.sub || null; LIMIT = 20; render(); return scrollTo(0, y); }
  if (b.hasAttribute('data-home')) return go({...EMPTY});
  if (d.cat) return go({cat: d.cat, sub: null, all: false});
  if (b.hasAttribute('data-showall')) return go({cat: null, sub: null, all: true});
  if (b.hasAttribute('data-more')) { LIMIT += 20; return render(); }
  if (d.cart) {
    const p = ALL.find(x => x.id === d.cart); if (!p) return;
    if (inCart(p.id)) { CART = CART.filter(x => x.id !== p.id); toast(t('removed')); } else { CART.push({id: p.id, n: fullName(p), pr: p.price || 0}); toast(t('added')); track('cart-add', p); }
    saveCart();
    const y = scrollY; render(); scrollTo(0, y); return;
  }
  if (b.hasAttribute('data-soon')) toast(t('soon'));
});
document.addEventListener('change', e => {
  if (e.target.id === 'sort') { S.sort = e.target.value === 'relevance' ? undefined : e.target.value; LIMIT = 20; render(); }
  if (e.target.matches('[data-fn]')) draft({narrow: e.target.checked});
  if (e.target.matches('[data-f]')) renderSheet();
});
document.addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (!$('#isheet').hidden) closeInfo(); else if (!$('#fsheet').hidden) closeSheet(); });
let qT;
document.addEventListener('input', e => {
  const f = e.target.dataset?.f;
  if (f) { const v = parseInt(e.target.value.replace(/\D/g, ''), 10); D = {...D, [f]: isNaN(v) ? undefined : v}; if (f[0] === 'p' && !isNaN(v)) e.target.value = money(v);
    const n = results(D, search(S.q)).length, a = $('[data-fapply]'); a.textContent = t('apply', n); a.disabled = !n; return; }
  if (e.target.id !== 'q') return; clearTimeout(qT); qT = setTimeout(() => { S.q = e.target.value; LIMIT = 20; render(); }, 180); });
// Слайди банера: самі гортаються кожні 5 с, крапки показують поточний.
setInterval(() => { const tr = $('.htrack'); if (!tr || tr.matches(':hover')) return; const n = tr.children.length, i = Math.round(tr.scrollLeft / tr.clientWidth); tr.scrollTo({left: ((i + 1) % n) * tr.clientWidth, behavior: 'smooth'}); }, 5000);
document.addEventListener('scroll', e => { const tr = e.target; if (!tr.classList?.contains('htrack')) return; const i = Math.round(tr.scrollLeft / tr.clientWidth); document.querySelectorAll('.dots i').forEach((d, k) => d.classList.toggle('on', k === i)); }, true);

/* ---------- дані ---------- */
render();
const webP = fetch(new URL('specs-web.json', ROOT), {cache: 'no-cache'}).then(r => r.json()).then(d => { WEB = new Map(Object.entries(d.items || {})); }).catch(() => {});
fetch(new URL('products.json', ROOT), {cache: 'no-cache'}).then(r => r.json()).catch(() => ({products: []})).then(d => webP.then(() => d)).then(d => {
  const ids = new Set();
  ALL = (d.products || []).map(parse).filter(p => p && !ids.has(p.id) && ids.add(p.id));
  CNT = new Map(); for (const p of ALL) CNT.set(p.cat, (CNT.get(p.cat) || 0) + 1);
  SALES = ALL.filter(p => p.oldPrice).length;
  BRANDS = [...new Set(ALL.map(p => p.brand).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  PMAX = Math.ceil(Math.max(1000, ...ALL.map(p => p.price || 0)) / 1000) * 1000;
  UPDATED = d.updated || ''; buildIndex(ALL); LOADED = true; render();
});
