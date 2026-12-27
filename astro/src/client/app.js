// Каталог у браузері: пошук, фільтри, шторки, кошик.
import {SHOP, CATS, CAT, SLUG, kindOf, nameOf, TGICON, VBICON, CARTICON, SALEICON, GROUPS, SUBS, subOf, MIXED, PRESETS, WARRANTY, NARROW, ALIASES, BOX, TALL, ICONS, icon, duo, illustration, X, ARROW, $, esc, NF, money, plural, goods, num, TR, translit, flat, toastT, toast, copyText, SKIP, CYR, bare, titleCase, brandModel, byFeatures, TOPMODEL, loadType, LOOKALIKE, BRANDFIX, MODELBRAND, fixBrand, COUNTRY, featsOf, TYPOS, tidy, DIM, parse} from '../lib/core.js';

/* ---------- пошук: бренд, модель, ID, категорія, кирилиця → латиниця ---------- */
let INDEX = [];
function buildIndex(list) {
  INDEX = list.map(p => { const c = CAT[p.cat] || {name: '', terms: []};
    return {p, brand: p.brand.toLowerCase(), model: p.model.toLowerCase(), mflat: flat(p.model), id: p.id.toLowerCase(),
      aliases: (ALIASES[p.brand] || []).join(' '), cat: [c.name, ...c.terms].join(' ').toLowerCase(), text: p.text.toLowerCase()}; });
}
function search(q) {
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return null;
  let res = null;
  for (const w of words) {
    const vars = new Set([w, flat(w)]); if (CYR.test(w)) vars.add(translit(w));
    const cur = new Map();
    for (const r of INDEX) {
      let best = null;
      const hit = (score, field, at, len) => { if (!best || score < best.score) best = {score, brand: [], model: [], id: []}; if (field && score <= best.score) best[field].push([at, at + len - 1]); };
      for (const v of vars) {
        if (v.length < 1) continue;
        let i;
        if ((i = r.id.indexOf(v)) >= 0) hit(i === 0 ? 0 : .05, 'id', i, v.length);
        if (v.length < 2) continue;
        if ((i = r.brand.indexOf(v)) >= 0) hit(i === 0 ? .02 : .1, 'brand', i, v.length);
        if (r.aliases.includes(v)) hit(.03, 'brand', 0, r.brand.length);
        if ((i = r.model.indexOf(v)) >= 0) hit(i === 0 ? .04 : .1, 'model', i, v.length);
        else if (r.mflat.includes(v)) hit(.12);
        if (r.cat.includes(v)) hit(.3);
        if (v.length >= 3 && r.text.includes(v)) hit(.5);
      }
      if (best) cur.set(r.p.key, best);
    }
    if (res === null) res = cur;
    else { const nx = new Map(); for (const [k, h] of cur) { const o = res.get(k); if (o) nx.set(k, {score: o.score + h.score, brand: [...o.brand, ...h.brand], model: [...o.model, ...h.model], id: [...o.id, ...h.id]}); } res = nx; }
    if (!res.size) break;
  }
  return res;
}
function hl(text, ranges) {
  if (!ranges || !ranges.length) return esc(text);
  const rs = [...ranges].sort((a, b) => a[0] - b[0]), m = [];
  for (const r of rs) { const l = m[m.length - 1]; l && r[0] <= l[1] + 1 ? l[1] = Math.max(l[1], r[1]) : m.push([...r]); }
  let out = '', c = 0;
  for (const [a, b] of m) { out += esc(text.slice(c, a)) + '<mark>' + esc(text.slice(a, b + 1)) + '</mark>'; c = b + 1; }
  return out + esc(text.slice(c));
}

/* ---------- стан, URL ---------- */
let ALL = [], BY = new Map(), BRANDS = [], PMAX = 50000, UPDATED = '';
const EMPTY = {q: '', cat: null, sub: null, brands: [], cond: [], load: [], narrow: false};
// Товарів за раз (далі «Показати ще»); SHOWALL — користувач натиснув «Дивитися всі» на вітрині.
const STEP = 20;
let LIMIT = STEP, SHOWALL = false;
let qT = null;  // таймер пошуку під час набору
let S = {...EMPTY}, HITS = null, openId = null, draft = null, CATMENU = false, CNT = new Map(), SALES = 0, SUBN = new Map();
const ints = v => v != null && v !== '' && !isNaN(+v) ? +v : undefined;
const pair = v => { if (!v) return [undefined, undefined]; const [a, b] = v.split('-'); return [ints(a), ints(b)]; };
const listp = v => v ? v.split(',').filter(Boolean) : [];
function fromURL() {
  const u = new URLSearchParams(location.search), s = {...EMPTY};
  s.q = u.get('q') || ''; const c = u.get('cat'); s.cat = CAT[c] ? c : null; s.sub = subOf(s.cat, u.get('sub')) ? u.get('sub') : null;
  [s.pmin, s.pmax] = pair(u.get('price')); [s.wmin, s.wmax] = pair(u.get('w')); [s.hmin, s.hmax] = pair(u.get('h')); [s.dmin, s.dmax] = pair(u.get('d'));
  s.brands = listp(u.get('brand')); s.cond = listp(u.get('cond')).filter(x => x === 'used' || x === 'new');
  s.load = listp(u.get('load')).filter(x => x === 'front' || x === 'top');
  if (s.cat === 'washers' && !s.sub && s.load.length === 1) [s.sub, s.load] = [s.load[0], []];  // старі посилання ?load=top
  s.kg = ints(u.get('kg')); s.narrow = u.get('narrow') === '1';
  s.war = ints(u.get('war')); const so = u.get('sort'); s.sort = ['new', 'cheap', 'expensive'].includes(so) ? so : undefined;
  return s;
}
function toURL(s, p) {
  const u = new URLSearchParams(), r = (a, b) => a == null && b == null ? '' : `${a ?? ''}-${b ?? ''}`, set = (k, v) => v && u.set(k, v);
  set('q', s.q.trim()); set('cat', s.cat); set('sub', s.sub); set('price', r(s.pmin, s.pmax)); set('brand', s.brands.join(',')); set('cond', s.cond.join(','));
  if (s.cat === 'washers') { set('load', s.load.join(',')); set('kg', s.kg && String(s.kg)); set('narrow', s.narrow && '1'); }
  set('w', r(s.wmin, s.wmax)); set('h', r(s.hmin, s.hmax)); set('d', r(s.dmin, s.dmax)); set('war', s.war && String(s.war)); set('sort', s.sort); set('p', p);
  const q = u.toString(); return location.pathname + (q ? '?' + q : '');
}
function setState(next) {
  S = next; LIMIT = STEP; SHOWALL = false; history.replaceState(history.state, '', toURL(S, openId)); render();
}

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
    if (s.load.length && !s.load.includes(p.load)) return false;
    if (s.kg && !((p.kg ?? 0) >= s.kg)) return false;
    if (s.narrow && !(p.depth != null && p.depth <= NARROW)) return false;
  }
  if (s.wmin != null && !(p.width >= s.wmin)) return false;
  if (s.wmax != null && !(p.width <= s.wmax)) return false;
  if (s.hmin != null && !(p.height >= s.hmin)) return false;
  if (s.hmax != null && !(p.height <= s.hmax)) return false;
  if (s.dmin != null && !(p.depth >= s.dmin)) return false;
  if (s.dmax != null && !(p.depth <= s.dmax)) return false;
  if (s.war && !(p.warrantyMonths >= s.war)) return false;
  return true;
}
const sortMode = s => s.sort || (s.q.trim() ? 'relevance' : 'new');
function results(s, hits) {
  const l = ALL.filter(p => pass(p, s, hits)), m = sortMode(s), byNew = (a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id);
  return l.sort((a, b) => m === 'cheap' ? (a.price ?? 1e12) - (b.price ?? 1e12) : m === 'expensive' ? (b.price ?? -1) - (a.price ?? -1) : m === 'relevance' && (hits.get(a.key).score - hits.get(b.key).score) || byNew(a, b));
}
const countBy = (s, hits, skip, f) => { const m = new Map(); for (const p of ALL) if (pass(p, s, hits, skip)) m.set(f(p), (m.get(f(p)) || 0) + 1); return m; };
const nFilters = s => !!s.sub + (s.pmin != null || s.pmax != null) + s.brands.length + s.cond.length + (s.cat === 'washers' ? s.load.length + !!s.kg + !!s.narrow : 0) + (s.wmin != null || s.wmax != null) + (s.hmin != null || s.hmax != null) + (s.dmin != null || s.dmax != null) + !!s.war;
const range = (a, b, u = '') => a != null && b != null ? `${money(a)}–${money(b)}${u}` : a != null ? `від ${money(a)}${u}` : `до ${money(b)}${u}`;

/* ---------- відмальовка ---------- */
const pct = p => Math.round((1 - p.price / p.oldPrice) * 100);
const deal = (p, big) => p.oldPrice && p.price ? `<div class="deal${big ? ' pdeal' : ''}"><s class="old"><span class="vh">Стара ціна: </span>${money(p.oldPrice)} грн</s>${big ? `<span class="save pct">−${pct(p)}%</span>` : ''}<span class="save">Економія ${money(p.oldPrice - p.price)} грн</span></div>` : '';
const sticker = (price, size = 'm') => `<span class="sticker ${size}"><span class="vh">Ціна: </span><span>${money(price)}</span><span class="cur">${SHOP.currency}</span></span>`;
const frame = (p, i = 0, eager) => p.photos[i]
  ? `<div class="frame"><img src="${esc(p.photos[i])}" alt="${esc(nameOf(p))}, фото ${i + 1}" loading="${eager ? 'eager' : 'lazy'}" decoding="async" draggable="false" data-cat="${p.cat}"></div>`
  : `<div class="frame">${illustration(p.cat, 'Фото ще немає, схематичне зображення: ' + (CAT[p.cat]?.name || ''))}</div>`;
function card(p, hit, compact, eager) {
  const flags = (p.reserved ? '<span class="hold">Бронь</span>' : '') + (p.isNew ? '<span class="isnew">Нова</span>' : '');
  return `<article class="card${compact ? ' compact' : ''}"><a href="${esc(toURL(S, p.id))}" data-open="${esc(p.id)}">
    <div class="photo">${frame(p, 0, eager)}${flags ? `<span class="flags">${flags}</span>` : ''}${p.oldPrice && p.price ? `<span class="off" aria-label="Знижка ${pct(p)}%">−${pct(p)}%</span>` : ''}</div>
    ${p.price ? `<div class="prow">${sticker(p.price)}</div>` : ''}${compact ? '' : deal(p)}
    <h3 class="ctitle">${kindOf(p) ? `<span class="model">${esc(kindOf(p))}</span> ` : ''}<span class="brand">${hl(p.brand, hit?.brand)}</span> <span class="model">${hl(p.model, hit?.model)}</span></h3>
    ${!compact && p.chips.length ? `<ul class="pills" aria-label="Характеристики">${p.chips.map(c => `<li>${esc(c)}</li>`).join('')}</ul>` : ''}</a>${cartBtn(p)}</article>`;
}

function render() {
  HITS = search(S.q);
  !qT && $('#q').value !== S.q && ($('#q').value = S.q);  // поки людина друкує, поле не чіпаємо
  $('#qclear').hidden = !S.q;
  const cc = countBy(S, HITS, 'cat', p => p.cat);
  const sale = ALL.filter(p => p.oldPrice && pass(p, S, HITS, 'cat')).length;
  const car = '<svg class="car" viewBox="0 0 12 12" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3 4.5l3 3 3-3"/></svg>';
  // Смуга над товарами: лише кнопка меню «Категорії» (з назвою вибраної категорії) і «Розпродаж». Самі категорії — у меню.
  const pick = S.cat && S.cat !== 'sale' ? CAT[S.cat].name : '';
  // Вітрина: головна без пошуку, категорії й фільтрів. На ній «Розпродаж» — плитка, тож кнопку над товарами ховаємо.
  const home = !SHOWALL && !S.q.trim() && !S.cat && !nFilters(S) && !S.sort;
  $('#cats').innerHTML = (SALES && !home ? `<button type="button" class="chip sale" data-cat="sale" aria-pressed="${S.cat === 'sale'}">${SALEICON}Розпродаж<span class="cnt">${sale}</span></button>` : '') +
    infoChips();
  $('#cats').classList.toggle('nothome', !home);
  renderMenu(cc, sale);
  $('#catmore').classList.toggle('on', !!pick);
  const nf = nFilters(S);
  $('#fopen').classList.toggle('on', !!nf); $('#fopen span').textContent = `Фільтри${nf ? ` (${nf})` : ''}`;
  const act = activeChips(S);
  $('#active').hidden = !act.length;
  $('#active').innerHTML = act.map((a, i) => `<button type="button" class="achip" data-rm="${i}" aria-label="Прибрати фільтр: ${esc(a.label)}">${esc(a.label)}${X(12)}</button>`).join('') + (act.length ? '<button type="button" class="reset" data-resetall>Скинути все</button>' : '');
  const list = results(S, HITS), m = sortMode(S);
  $('#count').textContent = goods(list.length);
  $('#sort').innerHTML = (S.q.trim() ? '<option value="relevance">За збігом</option>' : '') + [['new', 'Новіші'], ['cheap', 'Дешевші'], ['expensive', 'Дорожчі']].map(([v, l]) => `<option value="${v}">${l}</option>`).join('');
  $('#sort').value = m;
  $('.toolbar').style.display = home ? 'none' : ''; $('#intro').hidden = !home;
  const shown = list.slice(0, LIMIT), left = list.length - shown.length;
  const more = left ? `<div class="morebtn"><button type="button" class="btn ghost" data-more>Показати ще ${Math.min(STEP, left)}</button><small>Показано ${shown.length} з ${list.length}</small></div>` : '';
  $('#list').innerHTML = home ? homeA(list) : list.length
    ? `<ul class="grid">${shown.map((p, i) => `<li>${card(p, HITS?.get(p.key), false, i < 4)}</li>`).join('')}</ul>` + more + wish()
    : `<div class="empty"><h2>${ALL.length ? 'Нічого не знайшли' : LOADERR ? 'Не вдалося завантажити каталог' : 'Каталог оновлюється'}</h2><p>${ALL.length ? 'Спробуйте інший запит або приберіть фільтри. Або напишіть, що шукаєте, — повідомимо, коли з’явиться.' : LOADERR ? 'Перевірте інтернет і оновіть сторінку.' : 'Товари з’являться після першого оновлення.'}</p>${ALL.length ? `<div class="row"><a class="btn tg2" href="${tgLink(wishText())}" target="_blank" rel="noopener" data-track="click-telegram">${TGICON}Повідомити, коли з’явиться</a><button type="button" class="btn ghost" data-resetall>Скинути фільтри</button></div>` : ''}</div>`;
}
/* ---------- вітрина ---------- */
function homeA(list) {
  const cats = GROUPS.flatMap(g => g[1]).filter(id => CNT.get(id)).sort((a, b) => CNT.get(b) - CNT.get(a)).slice(0, 8);
  const tile = (id, nm, n, cls = '') => `<li><button type="button" class="tile ${cls}" data-cat="${id}">${duo(id, 30)}<span><b>${esc(nm)}</b></span></button></li>`;
  const shelf = (title, items, btn) => items.length ? `<section class="shelf"><div class="shead2"><h2>${title}</h2>${btn}</div><ul class="hrow">${items.slice(0, 10).map(p => `<li>${card(p, null, true)}</li>`).join('')}</ul></section>` : '';
  const sale = list.filter(p => p.oldPrice && p.price).sort((a, b) => pct(b) - pct(a));
  return promo() + `<ul class="tiles">${SALES ? tile('sale', 'Розпродаж', SALES, 'sale') : ''}${cats.map(id => tile(id, CAT[id].short, CNT.get(id))).join('')}</ul>`
    // Картку «Викуп» прибрали з головної — тепер це кнопка поруч із «Доставка і оплата».
    + shelf('Ви переглядали', SEEN.map(id => BY.get(id)).filter(Boolean), '<button type="button" class="clr" data-seenclr>Очистити</button>')
    + shelf('Найбільші знижки', sale, `<button type="button" data-cat="sale">Усі ${SALES} →</button>`)
    + shelf('Нові надходження', list, `<button type="button" data-showall>Усі →</button>`)
    + `<button type="button" class="btn primary allbtn" data-showall>Дивитися всі ${goods(list.length)}</button>`;
}
// Підкатегорії, що мають товари; одну-єдину, яка збігається з усією категорією («Теплові 22» з 22 сушильних), не показуємо.
const subsOf = id => { const xs = (SUBS[id] || []).filter(x => SUBN.get(id + '/' + x[0])); return xs.length === 1 && SUBN.get(id + '/' + xs[0][0]) === CNT.get(id) ? [] : xs; };
// Меню категорій: дві колонки. Ліворуч категорії, праворуч вибрана (MCUR): «Дивитися всі», підкатегорії з фото, бренди. На телефоні — на весь екран.
let MCUR = null;
const GRIDICON = $('#catmore').innerHTML, CATLABEL = $('#catmore').title;
function renderMenu(cc, sale) {
  menuState();
  if (!CATMENU || !ALL.length) return;
  const ids = [...(SALES ? ['sale'] : []), ...GROUPS.flatMap(g => g[1]).filter(id => CNT.get(id))];
  const cur = ids.includes(MCUR) ? MCUR : ids.find(id => id !== 'sale'), name = id => id === 'sale' ? 'Розпродаж' : CAT[id].name;
  const list = ALL.filter(p => inCat(p, cur) && pass(p, S, HITS, 'cat')), used = new Set(), brands = new Map();
  for (const p of list) if (p.brand) brands.set(p.brand, (brands.get(p.brand) || 0) + 1);
  // Фото підкатегорії — перше з її товарів, без повторів між сусідніми картками.
  const pic = l => { const p = l.find(x => x.photos[0] && !used.has(x.id)); if (!p) return duo(cur); used.add(p.id); return `<img src="${esc(p.photos[0])}" alt="" loading="lazy" decoding="async" data-cat="${cur}">`; };
  const rail = $('#catmenu .mrail')?.scrollTop || 0;
  $('#catmenu').innerHTML = `<div class="mhead"><h2>Категорії</h2><button type="button" class="iconbtn" data-mclose aria-label="Закрити">${X(16)}</button></div>
    <div class="mbody"><div class="mrail">${ids.map(id => `<button type="button" class="mcat${id === 'sale' ? ' msale' : ''}${id === 'sale' ? sale ? '' : ' zero' : cc.get(id) ? '' : ' zero'}" data-mcur="${id}" aria-pressed="${id === cur}">${duo(id, 26)}<span>${esc(name(id))}</span></button>`).join('')}</div>
    <div class="mpane"><h3>${esc(name(cur))}</h3><button type="button" class="btn primary mall" data-cat="${cur}">Дивитися всі ${list.length}</button>`
    + (cur !== 'sale' && subsOf(cur).length ? `<div class="msubs">${subsOf(cur).map(([sid, nm, f]) => { const l = list.filter(f); return `<button type="button" class="msub${l.length ? '' : ' zero'}" data-cat="${cur}" data-sub="${sid}" aria-pressed="${S.cat === cur && S.sub === sid}"><span class="mpic">${pic(l)}</span><b>${esc(nm)}</b><span class="cnt">${l.length}</span></button>`; }).join('')}</div>` : '')
    + (brands.size > 1 ? `<p class="mlabel">Бренди</p><div class="mbrands">${[...brands].sort((x, y) => y[1] - x[1]).slice(0, 8).map(([b, k]) => `<button type="button" class="mbrand" data-cat="${cur}" data-brand="${esc(b)}" aria-pressed="${S.cat === cur && S.brands.includes(b)}">${esc(b)}<span class="cnt">${k}</span></button>`).join('')}</div>` : '') + '</div></div>';
  $('#catmenu .mrail').scrollTop = rail;
}
// Кнопка в шапці: меню закрите — чотири квадратики, відкрите — хрестик. Поки меню відкрите на телефоні, сторінка під ним не гортається.
function menuState() {
  const b = $('#catmore'), on = String(CATMENU); $('#catmenu').hidden = !CATMENU; document.documentElement.classList.toggle('menu-open', CATMENU);
  if (b.getAttribute('aria-expanded') === on) return;
  b.setAttribute('aria-expanded', on); b.innerHTML = CATMENU ? X(20) : GRIDICON; b.title = CATMENU ? 'Закрити меню' : CATLABEL; b.setAttribute('aria-label', b.title);
}
const menuClose = () => { CATMENU = false; menuState(); $('#catmore').focus({preventScroll: true}); };
function activeChips(s) {
  const a = [], add = (label, rm) => a.push({label, rm});
  s.cat && s.cat !== 'sale' && add(CAT[s.cat].name, x => ({...x, cat: null, sub: null}));
  const sub = subOf(s.cat, s.sub); sub && add(sub[1], x => ({...x, sub: null}));  // вибрана підкатегорія (з меню або «Фільтрів»)
  if (s.pmin != null || s.pmax != null) { const pr = PRESETS.find(r => r.min === s.pmin && r.max === s.pmax); add(pr ? pr.label : range(s.pmin, s.pmax, ' грн'), x => ({...x, pmin: undefined, pmax: undefined})); }
  s.brands.forEach(b => add(b, x => ({...x, brands: x.brands.filter(y => y !== b)})));
  s.cond.forEach(c => add(c === 'new' ? 'нова' : 'бу', x => ({...x, cond: x.cond.filter(y => y !== c)})));
  if (s.cat === 'washers') {
    s.load.forEach(l => add(l === 'front' ? 'Фронтальне' : 'Вертикальне', x => ({...x, load: x.load.filter(y => y !== l)})));
    s.kg && add(`від ${s.kg} кг`, x => ({...x, kg: undefined}));
    s.narrow && add(`Вузькі, до ${NARROW} см`, x => ({...x, narrow: false}));
  }
  (s.wmin != null || s.wmax != null) && add(`Ширина ${range(s.wmin, s.wmax, ' см')}`, x => ({...x, wmin: undefined, wmax: undefined}));
  (s.hmin != null || s.hmax != null) && add(`Висота ${range(s.hmin, s.hmax, ' см')}`, x => ({...x, hmin: undefined, hmax: undefined}));
  (s.dmin != null || s.dmax != null) && add(`Глибина ${range(s.dmin, s.dmax, ' см')}`, x => ({...x, dmin: undefined, dmax: undefined}));
  s.war && add(`Гарантія від ${s.war} міс`, x => ({...x, war: undefined}));
  return a;
}

/* ---------- шторки ---------- */
function sheetOpen(el) {
  if (!el.hidden && el.classList.contains('shown')) return;
  el._ret = document.activeElement; el.hidden = false; document.documentElement.classList.add('no-scroll');
  requestAnimationFrame(() => requestAnimationFrame(() => { el.classList.add('shown'); el.querySelector('.panel').focus({preventScroll: true}); }));
}
function sheetClose(el) {
  if (el.hidden) return;
  el.classList.remove('shown');
  setTimeout(() => { el.hidden = true; if ($('#fsheet').hidden && $('#psheet').hidden && $('#csheet').hidden && $('#bsheet').hidden && $('#ksheet').hidden && $('#isheet').hidden) document.documentElement.classList.remove('no-scroll'); el._ret?.focus?.({preventScroll: true}); }, 260);
}
for (const el of [$('#fsheet'), $('#psheet'), $('#csheet'), $('#bsheet'), $('#ksheet'), $('#isheet')]) {
  el.querySelectorAll('[data-close]').forEach(b => { if (b.tagName === 'BUTTON') b.innerHTML = X(16); b.onclick = () => el.id === 'psheet' ? closeProduct() : sheetClose(el); });
  el.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.stopPropagation(); el.id === 'psheet' ? closeProduct() : sheetClose(el); }
    if (e.key === 'Tab') { const f = el.querySelectorAll('a[href],button:not([disabled]),input,select,[tabindex]:not([tabindex="-1"])'); if (!f.length) return;
      const a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
  });
}

// Свайп вниз закриває шторку (телефон): тягнемо за ручку/шапку або будь-де, коли вміст прокручено до самого верху.
// Горизонтальні свайпи (галерея фото, «Схожі») не чіпаємо: напрям визначаємо за першим рухом пальця.
for (const el of [$('#fsheet'), $('#psheet'), $('#csheet'), $('#bsheet'), $('#ksheet'), $('#isheet')]) {
  const panel = el.querySelector('.panel'), body = el.querySelector('.sbody');
  let y0, x0, t0, dy = 0, mode = '';
  panel.addEventListener('touchstart', e => {
    if (innerWidth >= 760 || e.touches.length > 1 || e.target.closest('input,select,textarea')) { mode = 'no'; return; }
    y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; t0 = Date.now(); dy = 0;
    mode = e.target.closest('.handle,.shead,.mini') || !body.contains(e.target) || body.scrollTop <= 0 ? '' : 'no';
  }, {passive: true});
  panel.addEventListener('touchmove', e => {
    if (mode === 'no') return;
    const d = e.touches[0].clientY - y0, dx = e.touches[0].clientX - x0;
    if (!mode) { if (Math.abs(d) < 6 && Math.abs(dx) < 6) return; mode = d > 0 && Math.abs(d) > Math.abs(dx) && body.scrollTop <= 0 ? 'drag' : 'no'; if (mode === 'no') return; panel.style.transition = 'none'; }
    dy = Math.max(0, d); panel.style.transform = `translateY(${dy}px)`; e.preventDefault();
  }, {passive: false});
  const end = () => {
    if (mode !== 'drag') { mode = ''; return; }
    mode = ''; panel.style.transition = '';
    const fast = dy / Math.max(1, Date.now() - t0) > .5;
    if (dy > Math.min(140, panel.offsetHeight * .25) || (fast && dy > 30)) { panel.style.transform = ''; sheetClose(el); if (el.id === 'psheet') closeProduct(); }  // спершу ховаємо (history.back асинхронний)
    else panel.style.transform = '';
  };
  panel.addEventListener('touchend', end); panel.addEventListener('touchcancel', end);
}

/* ---------- фільтри ---------- */
const LI = 500;
function renderFilters() {
  const f = draft, bc = countBy(f, HITS, 'brands', p => p.brand), lo = f.pmin ?? 0, hi = f.pmax ?? PMAX, pc = v => (Math.min(Math.max(v, 0), PMAX)) / PMAX * 100;
  const chip = (on, label, attrs, cnt) => `<button type="button" class="chip" aria-pressed="${on}" ${attrs}>${esc(label)}${cnt != null ? `<span class="cnt">${cnt}</span>` : ''}</button>`;
  const fields = (k, label) => `<p class="sub">${label}</p><div class="fields"><label class="field"><span>від</span><input inputmode="numeric" data-f="${k}min" value="${f[k + 'min'] ?? ''}" placeholder="—" aria-label="${label}, від"></label><label class="field"><span>до</span><input inputmode="numeric" data-f="${k}max" value="${f[k + 'max'] ?? ''}" placeholder="—" aria-label="${label}, до"></label></div>`;
  // Категорія і підкатегорія — ті самі, що в рядку над товарами.
  const cc = countBy(f, HITS, 'cat', p => p.cat), all = [...cc.values()].reduce((a, b) => a + b, 0);
  cc.set('sale', ALL.filter(p => p.oldPrice && pass(p, f, HITS, 'cat')).length);
  const cchip = id => { const n = cc.get(id) || 0, on = f.cat === id; return !on && !n ? '' : chip(on, CAT[id].name, `data-fcat="${id}"`, n); };
  const subs = subsOf(f.cat), inc = subs.length ? ALL.filter(p => inCat(p, f.cat) && pass(p, f, HITS, 'sub')) : [];
  $('#fbody').innerHTML = `<div class="fwrap">
    <fieldset class="fsec"><legend>Категорія</legend><div class="row">${chip(!f.cat, 'Усі', 'data-fcat=""', all)}${SALES ? cchip('sale') : ''}</div>
      ${GROUPS.map(([g, ids]) => { const row = ids.filter(id => CNT.get(id)).map(cchip).join(''); return row ? `<p class="sub">${esc(g)}</p><div class="row">${row}</div>` : ''; }).join('')}
      ${subs.length ? `<p class="sub">Підкатегорії: ${esc(CAT[f.cat].name.toLowerCase())}</p><div class="row">${chip(!f.sub, 'Усі', 'data-fsub=""', inc.length)}${subs.map(([id, nm, fn]) => chip(f.sub === id, nm, `data-fsub="${id}"`, inc.filter(fn).length)).join('')}</div>` : ''}</fieldset>
    <fieldset class="fsec"><legend>Ціна</legend>
      <div class="fields"><label class="field"><span>від</span><input inputmode="numeric" data-f="pmin" value="${f.pmin != null ? money(f.pmin) : ''}" placeholder="0" aria-label="Ціна, від"><span>грн</span></label>
      <label class="field"><span>до</span><input inputmode="numeric" data-f="pmax" value="${f.pmax != null ? money(f.pmax) : ''}" placeholder="${money(PMAX)}" aria-label="Ціна, до"><span>грн</span></label></div>
      <div class="slider" style="--a:${pc(lo)}%;--b:${pc(hi)}%"><div class="track"></div>
        <input type="range" min="0" max="${PMAX}" step="${LI}" value="${Math.min(lo, PMAX)}" data-r="lo" aria-label="Ціна, від" aria-valuetext="${money(lo)} грн">
        <input type="range" min="0" max="${PMAX}" step="${LI}" value="${Math.max(hi, 0)}" data-r="hi" aria-label="Ціна, до" aria-valuetext="${money(hi)} грн"></div>
      <div class="row">${PRESETS.map(r => chip(f.pmin === r.min && f.pmax === r.max, r.label, `data-fp="${r.id}"`)).join('')}</div></fieldset>
    <fieldset class="fsec"><legend>Бренд</legend><div class="row">${BRANDS.map(b => { const n = bc.get(b) || 0, on = f.brands.includes(b); return !on && !n ? '' : chip(on, b, `data-fb="${esc(b)}"`, n); }).join('')}</div></fieldset>
    <fieldset class="fsec"><legend>Стан</legend><div class="row">${chip(f.cond.includes('used'), 'бу', 'data-fc="used"')}${chip(f.cond.includes('new'), 'нова', 'data-fc="new"')}</div></fieldset>
    ${f.cat === 'washers' ? `<fieldset class="fsec"><legend>Для пральних машин</legend>
      <p class="sub">Завантаження</p><div class="row">${[0, 5, 6, 7, 8].map(k => chip((f.kg || 0) === k, k ? `від ${k} кг` : 'Будь-яке', `data-fk="${k}"`)).join('')}</div>
      <label class="switch"><input type="checkbox" data-fn ${f.narrow ? 'checked' : ''}><span>Вузькі, до ${NARROW} см</span></label></fieldset>` : ''}
    <fieldset class="fsec"><legend>Розміри, см</legend><p class="sub hint">Під нішу чи кут: впишіть її розміри в поля «до»</p>${fields('h', 'Висота')}${fields('w', 'Ширина')}${fields('d', 'Глибина')}</fieldset>
    <fieldset class="fsec"><legend>Гарантія</legend><div class="row">${WARRANTY.map(w => chip((f.war || 0) === w, w ? `від ${w} міс` : 'Будь-яка', `data-fw="${w}"`)).join('')}</div></fieldset>
  </div>`;
  updApply();
}
function updApply() { const n = results(draft, HITS).length; $('#fapply').textContent = `Показати ${goods(n)}`; $('#fapply').disabled = !n; }
function setDraft(patch, rerender = true) {
  const st = $('#fbody').scrollTop; draft = {...draft, ...patch};
  if (rerender) { renderFilters(); $('#fbody').scrollTop = st; } else updApply();
}
const toggle = (arr, v) => arr.includes(v) ? arr.filter(x => x !== v) : [...arr, v];
$('#fbody').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.fcat != null) setDraft({cat: d.fcat || null, sub: null});
  else if (d.fsub != null) setDraft({sub: d.fsub || null});
  else if (d.fp) { const r = PRESETS.find(x => x.id === d.fp), on = draft.pmin === r.min && draft.pmax === r.max; setDraft(on ? {pmin: undefined, pmax: undefined} : {pmin: r.min, pmax: r.max}); }
  else if (d.fb) setDraft({brands: toggle(draft.brands, d.fb)});
  else if (d.fc) setDraft({cond: toggle(draft.cond, d.fc)});
  else if (d.fk != null) setDraft({kg: +d.fk || undefined});
  else if (d.fw != null) setDraft({war: +d.fw || undefined});
});
$('#fbody').addEventListener('input', e => {
  const t = e.target, d = t.dataset;
  if (d.fn != null) return setDraft({narrow: t.checked});
  if (d.f) {
    const v = parseInt(t.value.replace(/\D/g, ''), 10), val = isNaN(v) ? undefined : v;
    if (d.f[0] === 'p' && val != null) t.value = money(val);
    setDraft({[d.f]: val}, false);
    if (d.f[0] === 'p') syncSlider();
    return;
  }
  if (d.r) {
    const lo = draft.pmin ?? 0, hi = draft.pmax ?? PMAX;
    let a = lo, b = hi; if (d.r === 'lo') a = Math.min(+t.value, hi - LI); else b = Math.max(+t.value, lo + LI);
    t.value = d.r === 'lo' ? a : b;
    draft = {...draft, pmin: a <= 0 ? undefined : a, pmax: b >= PMAX ? undefined : b};
    $('[data-f=pmin]').value = draft.pmin != null ? money(draft.pmin) : ''; $('[data-f=pmax]').value = draft.pmax != null ? money(draft.pmax) : '';
    syncSlider(); updApply();
  }
});
$('#fbody').addEventListener('change', e => { if (e.target.dataset.r || e.target.dataset.f?.[0] === 'p') { const st = $('#fbody').scrollTop; renderFilters(); $('#fbody').scrollTop = st; } });
function syncSlider() {
  const lo = draft.pmin ?? 0, hi = draft.pmax ?? PMAX, pc = v => Math.min(Math.max(v, 0), PMAX) / PMAX * 100, sl = $('#fbody .slider');
  sl.style.setProperty('--a', pc(lo) + '%'); sl.style.setProperty('--b', pc(hi) + '%');
  sl.querySelector('[data-r=lo]').value = Math.min(lo, PMAX); sl.querySelector('[data-r=hi]').value = hi;
}
$('#freset').onclick = () => setDraft({pmin: undefined, pmax: undefined, brands: [], cond: [], load: [], kg: undefined, narrow: false, wmin: undefined, wmax: undefined, hmin: undefined, hmax: undefined, dmin: undefined, dmax: undefined, war: undefined});
$('#fapply').onclick = () => { setState(draft); sheetClose($('#fsheet')); };

/* ---------- картка товару ---------- */
const msg = p => `Добрий день! Цікавить ID ${p.id}, ${nameOf(p)}${p.price ? `, ${money(p.price)} грн` : ''} ${p.url || ''}`.trim() + codeMsg(!onSale(p));
// Рядок із кодом у кожному готовому повідомленні: менеджер бачить, що клієнт із сайту.
// На товари з розпродажу (є стара ціна) знижка за код не діє, але сам код лишаємо: він показує, що клієнт із сайту.
const onSale = p => !!(p.oldPrice && p.price);
const codeMsg = (ok = true) => !SHOP.code ? '' : ok ? `\nКод знижки з сайту: ${SHOP.code} (${offTxt()})` : `\nКод з сайту: ${SHOP.code}`;
function specsOf(p) {
  return [['Стан', p.isNew ? 'Нова' : 'Бу'], [p.dkg ? 'Завантаження прання' : 'Завантаження', p.kg && `${p.kg} кг`], ['Завантаження сушіння', p.dkg && `${p.dkg} кг`], ['Віджим', p.rpm && `${p.rpm} об/хв`],
    ['Тип завантаження', p.load && (p.load === 'front' ? 'Фронтальне' : 'Вертикальне')], ['Система охолодження', p.cooling],
    ['Місткість', p.sets && `до ${p.sets} комплектів`], ['Діагональ', p.diag && `${p.diag}″`],
    ['Тип плити', {gas:'Газова', electric:'Електрична', combi:'Комбінована'}[p.stove]],
    ['Тип', p.cat === 'hobs' && (p.gas ? 'Газова' : /індукц/i.test(p.text) ? 'Індукційна' : 'Електрична')],
    ['Тип', {heatpump:'Тепловий (тепловий насос)', heater:'Теновий'}[p.dry]], ...featsOf(p.text, p.text.toLowerCase(), p.cat),  // рахуємо лише для відкритого товару, а не для всіх 800 під час завантаження
    ['Висота', p.height && `${p.height} см`], ['Ширина', p.width && `${p.width} см`], ['Глибина', p.depth && `${p.depth} см`]].filter(r => r[1]);
}
/* Характеристики моделі з інтернету (specs-web.json): лише те, чого немає в дописі. Допис завжди головніший.
   Значення: число (одиниця додається тут) або текст; текст двома мовами — ["укр", "рус"]. */
const RUV = document.documentElement.lang === 'ru';
let WEB = new Map();
const webKey = p => `${p.brand} ${p.model}`.toUpperCase().replace(/[^0-9A-ZА-ЯІЇЄҐ]/g, '');
// Модель у дописі буває з регіональним хвостом («/EO», «/UA»), серією спереду («2200 series EP2220/10») чи кодом після неї («RS68CG883DS9EF9752»).
const webGet = p => { const K = s => s.toUpperCase().replace(/[^0-9A-ZА-ЯІЇЄҐ]/g, ''), b = K(p.brand || ''), full = webKey(p);
  for (const m of [String(p.model || '').replace(/\/[A-Z0-9]{1,3}$/i, ''), String(p.model || '').split(/\s+/).pop()]) { const w = WEB.get(b + K(m)); if (w) return w; }
  let best = null, bl = 0; for (const k of WEB.keys()) if (k.length > bl && k.length >= b.length + 6 && k.startsWith(b) && full.startsWith(k)) { best = k; bl = k.length; }
  return best && WEB.get(best); };
const WSPEC = [
  ['energy', 'Клас енергоспоживання', 'Класс энергопотребления'],
  ['kwh', 'Споживання енергії', 'Потребление энергии', 'кВт·год/рік', 'кВт·ч/год'],
  ['kwhc', 'Енергія за цикл', 'Энергия за цикл', 'кВт·год', 'кВт·ч'],
  ['vol', 'Загальний об’єм', 'Общий объём', 'л'],
  ['volf', 'Холодильна камера', 'Холодильная камера', 'л'],
  ['volz', 'Морозильна камера', 'Морозильная камера', 'л'],
  ['ovol', 'Об’єм духовки', 'Объём духовки', 'л'],
  ['defrost', 'Розморожування', 'Разморозка'],
  ['climate', 'Кліматичний клас', 'Климатический класс'],
  ['frz', 'Заморожування', 'Заморозка', 'кг/добу', 'кг/сутки'],
  ['auton', 'Тримає холод без світла', 'Держит холод без света', 'год', 'ч', 'до '],
  ['prog', 'Програм', 'Программ'],
  ['wclass', 'Клас прання', 'Класс стирки'],
  ['sclass', 'Клас віджиму', 'Класс отжима'],
  ['cond', 'Клас конденсації', 'Класс конденсации'],
  ['water', 'Витрата води за цикл', 'Расход воды за цикл', 'л'],
  ['noise', 'Рівень шуму', 'Уровень шума', 'дБ'],
  ['noises', 'Шум під час віджиму', 'Шум при отжиме', 'дБ'],
  ['clean', 'Очищення', 'Очистка'],
  ['tmax', 'Макс. температура', 'Макс. температура', '°C'],
  ['power', 'Потужність', 'Мощность', 'Вт'],
  ['bar', 'Тиск помпи', 'Давление помпы', 'бар'],
  ['tank', 'Резервуар для води', 'Резервуар для воды', 'л'],
  ['air', 'Продуктивність', 'Производительность', 'м³/год', 'м³/ч'],
  ['res', 'Роздільна здатність', 'Разрешение'],
  ['hz', 'Частота оновлення', 'Частота обновления', 'Гц'],
  ['hdr', 'HDR', 'HDR'],
  ['os', 'Smart TV', 'Smart TV'],
  ['sound', 'Звук', 'Звук'],
  ['hdmi', 'HDMI', 'HDMI'],
  ['height', 'Висота', 'Высота', 'см'],
  ['width', 'Ширина', 'Ширина', 'см'],
  ['depth', 'Глибина', 'Глубина', 'см'],
  ['size', 'Габарити (Д×Ш×В)', 'Габариты (Д×Ш×В)', 'см'],
  ['tvsize', 'Розміри без підставки (Ш×В×Г)', 'Размеры без подставки (Ш×В×Г)', 'см'],
  ['weight', 'Вага', 'Вес', 'кг'],
  ['maxu', 'Макс. вага користувача', 'Макс. вес пользователя', 'кг', 'кг', 'до '],
  ['fly', 'Вага маховика', 'Вес маховика', 'кг'],
  ['stride', 'Довжина кроку', 'Длина шага', 'см'],
  ['speed', 'Макс. швидкість', 'Макс. скорость', 'км/год', 'км/ч'],
  ['motor', 'Двигун', 'Двигатель'],
  ['feat', 'Особливості', 'Особенности'],
];
// Розміри й параметри тренажерів: пропускаємо, якщо вони вже є в дописі (перевіряємо за даними, а не за підписом — на ru/ підписи перекладені).
const WOWN = {height: p => p.height, width: p => p.width, depth: p => p.depth, size: p => p.height || p.width,
  maxu: p => /вага користувача/i.test(p.text), fly: p => /маховик/i.test(p.text), stride: p => /довжина кроку/i.test(p.text), speed: p => /км\s*\/?\s*год/i.test(p.text)};
function webSpecs(p, own) {
  const w = WEB.get(webKey(p)) || webGet(p); if (!w) return null;
  const have = new Set(own.map(r => String(r[0]).toLowerCase()));
  const rows = WSPEC.filter(([k, uk]) => w.s[k] != null && !have.has(uk.toLowerCase()) && !(WOWN[k] && WOWN[k](p)) && !(k === 'defrost' && p.cooling) && !(k === 'air' && /м³/.test(p.text || '')))
    .map(([k, uk, ru, u, ur, pre]) => {
      let v = w.s[k]; v = Array.isArray(v) ? v[RUV ? 1 : 0] : String(v);
      const unit = RUV ? (ur ?? u) : u;
      return [RUV ? ru : uk, `${pre || ''}${v}${unit ? ' ' + unit : ''}`];
    });
  return rows.length ? {rows, site: w.site, src: w.src} : null;
}
function specsHtml(p) {
  const own = specsOf(p), web = webSpecs(p, own);
  return own.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('') + (web ? `<div class="mfh">${RUV ? 'По данным производителя' : 'За даними виробника'}</div>`
    + web.rows.map(([k, v]) => `<div class="mf"><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')
    + `<div class="src">${RUV ? 'Справочно, для новой модели' : 'Довідково, для нової моделі'} (${RUV ? 'источник' : 'джерело'}: <a href="${esc(web.src)}" target="_blank" rel="noopener nofollow">${esc(web.site)}</a>). ${p.isNew ? '' : RUV ? 'Конкретный бу экземпляр может отличаться — уточняйте в Telegram или Viber.' : 'Конкретний бу екземпляр може відрізнятися — уточнюйте в Telegram чи Viber.'}</div>` : '');
}
function renderProduct(p) {
  const n = Math.max(p.photos.length, 1);
  // Схожі: та сама категорія; вище ті, що з тих самих підкатегорій (No Frost, низькі, вузькі…), вільні (не бронь) і ближчі за ціною.
  const subs = (SUBS[p.cat] || []).filter(x => x[2](p)), same = x => subs.filter(s => s[2](x)).length - (SUBS[p.cat] || []).filter(s => !s[2](p) && s[2](x)).length;
  const gap = x => p.price && x.price ? Math.abs(Math.log(x.price / p.price)) : 9;
  const sim = ALL.filter(x => x.cat === p.cat && x.key !== p.key).map(x => [x, gap(x) - same(x) * .35 + (x.reserved ? .5 : 0)]).sort((a, b) => a[1] - b[1]).slice(0, 8).map(a => a[0]);
  $('#psheet .panel').setAttribute('aria-label', nameOf(p));
  $('#pmini').textContent = nameOf(p);
  $('#pbody').innerHTML = `<article class="pwrap">
    <div class="gallery"><div class="gtrack" tabindex="${n > 1 ? 0 : -1}" aria-roledescription="галерея" aria-label="${esc(nameOf(p))}: ${n} фото">${Array.from({length: n}, (_, i) => `<div class="slide">${frame(p, i, i === 0)}</div>`).join('')}</div>
      ${n > 1 ? `<div class="dots" aria-hidden="true">${Array.from({length: n}, (_, i) => `<span class="${i ? '' : 'on'}"></span>`).join('')}</div>
      <button type="button" class="nav prev" data-g="-1" aria-label="Попереднє фото" disabled>${ARROW('l')}</button><button type="button" class="nav next" data-g="1" aria-label="Наступне фото">${ARROW('r')}</button>` : ''}</div>
    <div class="pmain">
      ${p.price ? `<div class="prow">${sticker(p.price, 'l')}</div>${deal(p, 1)}` : ''}
      <h2 class="ptitle">${kindOf(p) ? esc(kindOf(p)) + ' ' : ''}<span class="brand">${esc(p.brand)}</span> ${esc(p.model)}</h2>
      ${kindOf(p) ? '' : `<p class="pcat">${esc(CAT[p.cat]?.name || '')}</p>`}
      <div class="idrow"><b>ID ${esc(p.id)}</b><button type="button" class="copy" data-copy aria-live="polite">Скопіювати</button>
        ${p.reserved ? '<span class="holdtag">Бронь</span>' : '<span class="oktag">В наявності</span>'}</div>
      ${codeInProduct(p)}
      ${p.reserved ? `<p class="notice">Товар заброньований. Можемо написати вам, якщо бронь зніметься.<br><a class="link" href="${tgLink(`Добрий день! ID ${p.id}, ${nameOf(p)} зараз у броні. Напишіть, будь ласка, якщо звільниться. ${linkOf(p)}`)}" target="_blank" rel="noopener" data-track="click-telegram">Повідомити, коли звільниться →</a></p>` : ''}
      <section class="pblock"><h3 class="h3">Характеристики</h3><dl class="specs">${specsHtml(p)}</dl></section>
      <section class="pblock info"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6l7-3z"/><path d="M8.8 12.2l2.2 2.2 4.2-4.4"/></svg>
        <div><h3 class="h3">${p.warrantyText ? `Гарантія ${esc(p.warrantyText)}` : 'Гарантія — уточнюйте'}</h3><p class="muted">Перевіряємо кожен прилад перед продажем. Якщо щось не так — ремонт або заміна.</p></div></section>
      <section class="pblock info"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 6.5h11v10h-11zM13.5 9.5h4l3.5 3.5v3.5h-7.5"/><circle cx="6.5" cy="17.5" r="1.8" fill="var(--soft)"/><circle cx="17" cy="17.5" r="1.8" fill="var(--soft)"/></svg>
        <div><h3 class="h3">Доставка по Києву та Україні</h3><p class="muted">Деталі й вартість підкажемо в Telegram чи Viber.</p></div></section>
      <section class="pblock info"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 1 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/></svg>
        <div><h3 class="h3">Де подивитись</h3><p>м. ${esc(SHOP.city)}, ${esc(SHOP.address)} (${esc(SHOP.addressHint)})</p><a class="link" href="${SHOP.mapUrl}" target="_blank" rel="noopener">Відкрити на карті</a></div></section>
    </div>
    ${sim.length ? `<section class="similar"><h3 class="h3">Схожі товари</h3><div class="simrow">${sim.map(x => card(x, null, true)).join('')}</div></section>` : ''}
  </article>`;
  pfoot(p);
  $('#pbody').scrollTop = 0; $('#pmini').classList.remove('on');
  const tr = $('#pbody .gtrack');
  tr.onscroll = () => { const i = Math.round(tr.scrollLeft / tr.clientWidth); $('#pbody').querySelectorAll('.dots span').forEach((d, k) => d.className = k === i ? 'on' : ''); const pv = $('#pbody .prev'), nx = $('#pbody .next'); if (pv) { pv.disabled = i === 0; nx.disabled = i >= n - 1; } };
}
// Низ картки товару: «У кошик» (або «У кошику» — відкриває кошик) і месенджери.
function pfoot(p) {
  const on = inCart(p.id);
  $('#pfoot').innerHTML = `<button type="button" class="btn block ${on ? 'incart' : 'primary'}" data-pcart>${on ? '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' : CARTICON.replace('<svg', '<svg width="20" height="20"')}${on ? 'У кошику' : 'У кошик'}</button>
    <a class="btn tg2" href="${tgLink(msg(p))}" target="_blank" rel="noopener">${TGICON}Telegram</a>
    <a class="btn vb" href="viber://chat?number=%2B${SHOP.viber}" data-viber>${VBICON}Viber</a>`;
}
$('#pbody').addEventListener('scroll', e => $('#pmini').classList.toggle('on', e.target.scrollTop > 120));
$('#pbody').addEventListener('click', async e => {
  const g = e.target.closest('[data-g]'); if (g) { const tr = $('#pbody .gtrack'); tr.scrollBy({left: +g.dataset.g * tr.clientWidth, behavior: 'smooth'}); return; }
  const c = e.target.closest('[data-copy]'); if (c) { if (await copyText(BY.get(openId).id)) { c.textContent = 'Скопійовано'; setTimeout(() => c.textContent = 'Скопіювати', 1600); } return; }
});
// «Поділитися»: посилання лише на товар (без фільтрів). На телефоні — системне меню, де нема — копіюємо посилання.
const linkOf = p => location.origin + location.pathname + '?p=' + encodeURIComponent(p.id);
async function share(p) {
  const url = linkOf(p), title = nameOf(p), text = `${title}${p.price ? `, ${money(p.price)} грн` : ''}`;
  track('click-share', p);
  if (navigator.share) { try { await navigator.share({title, text, url}); return; } catch (e) { if (e.name === 'AbortError') return; } }
  if (await copyText(url)) toast('Посилання на товар скопійовано');
}
$('#pshare').onclick = () => share(BY.get(openId));
// Рахуємо кліки на месенджери (якщо скрипт статистики заблоковано — просто пропускаємо).
const track = (path, p) => { try { window.goatcounter?.count?.({path, title: p ? `ID ${p.id} ${nameOf(p)}`.trim() : '', event: true}); } catch {} };
$('#pfoot').addEventListener('click', e => {
  if (e.target.closest('[data-pcart]')) { const p = BY.get(openId); if (inCart(p.id)) openCart(); else { addCart(p); pfoot(p); } return; }
  const a = e.target.closest('a'); if (a) track(a.hasAttribute('data-viber') ? 'click-viber' : 'click-telegram', BY.get(openId));
  if (e.target.closest('[data-viber]')) copyText(msg(BY.get(openId))).then(ok => ok && toast('Текст скопійовано — вставте його у Viber')); });
function showProduct(id, mode) {
  const p = BY.get(id); if (!p) return;
  if (mode === 'push') history.pushState({sheet: 1}, '', toURL(S, id)); else if (mode === 'replace') history.replaceState(history.state, '', toURL(S, id));
  openId = id; renderProduct(p); sheetOpen($('#psheet')); markSeen(id);
}
// «Ви переглядали»: останні 12 відкритих товарів (лише в цьому браузері).
let SEEN = []; try { SEEN = JSON.parse(localStorage.getItem('seen') || '[]').filter(x => typeof x === 'string'); } catch {}
function markSeen(id) { SEEN = [id, ...SEEN.filter(x => x !== id)].slice(0, 12); try { localStorage.setItem('seen', JSON.stringify(SEEN)); } catch {} }
function closeProduct() {
  if (history.state?.sheet) history.back();
  else { openId = null; history.replaceState(null, '', toURL(S, null)); sheetClose($('#psheet')); }
}
addEventListener('popstate', () => {
  S = fromURL(); const p = new URLSearchParams(location.search).get('p'); render();
  if (p && BY.has(p)) { openId = p; renderProduct(BY.get(p)); sheetOpen($('#psheet')); } else { openId = null; sheetClose($('#psheet')); }
});

/* ---------- події сторінки ---------- */
$('#qclear').innerHTML = X(14);
// Пошук: перемальовуємо список, коли людина на мить зупинилась, а не на кожну літеру (на слабких телефонах не гальмує набір).
$('#q').addEventListener('input', e => { clearTimeout(qT); const v = e.target.value; qT = setTimeout(() => { qT = null; setState({...S, q: v}); }, v ? 180 : 0); });
$('#qclear').onclick = () => { clearTimeout(qT); qT = null; setState({...S, q: ''}); $('#q').focus(); };
$('#sort').onchange = e => setState({...S, sort: e.target.value === 'relevance' ? undefined : e.target.value});
$('#catmore').onclick = () => { CATMENU = !CATMENU; MCUR = S.cat; render(); };  // відкриваємо на поточній категорії
$('#cats').onclick = e => {
  const b = e.target.closest('[data-cat]'); if (!b) return; const c = b.dataset.cat || null; setState({...S, cat: S.cat === c ? null : c, sub: null});
};
$('#catmenu').onclick = e => {
  if (e.target.closest('[data-mclose]')) return menuClose();
  const m = e.target.closest('[data-mcur]'); if (m) { MCUR = m.dataset.mcur; render(); return $(`[data-mcur="${MCUR}"]`).focus({preventScroll: true}); }
  const b = e.target.closest('button[data-cat]'); if (!b) return;
  CATMENU = false; setState({...S, cat: b.dataset.cat, sub: b.dataset.sub || null, ...(b.dataset.brand && {brands: [b.dataset.brand]})}); scrollTo({top: 0}); };
document.addEventListener('keydown', e => { if (e.key === 'Escape' && CATMENU) menuClose(); });
$('#fopen').onclick = () => { draft = {...S}; renderFilters(); sheetOpen($('#fsheet')); };
document.addEventListener('click', e => {
  if (e.target.closest('[data-more]')) { LIMIT += STEP; return render(); }
  if (e.target.closest('[data-showall]')) { SHOWALL = true; render(); return $('.toolbar').scrollIntoView({behavior: 'smooth'}); }
  const tc = e.target.closest('#list [data-cat]'); if (tc) { setState({...S, cat: tc.dataset.cat, sub: null}); return scrollTo({top: 0}); }
  // Назва й емблема в шапці — на головну (вітрину): скидаємо пошук, категорію й фільтри.
  if (!(e.metaKey || e.ctrlKey || e.shiftKey || e.button) && e.target.closest('[data-home]')) { e.preventDefault(); CATMENU = false; setState({...EMPTY}); return scrollTo({top: 0, behavior: 'smooth'}); }
  if (e.target.closest('[data-resetall]')) return setState({...EMPTY, sort: S.sort});
  const rm = e.target.closest('[data-rm]'); if (rm) return setState(activeChips(S)[+rm.dataset.rm].rm(S));
  const a = e.target.closest('a[data-open]');
  if (a && !(e.metaKey || e.ctrlKey || e.shiftKey || e.button)) { e.preventDefault(); showProduct(a.dataset.open, openId ? 'replace' : 'push'); }
});
$('#list').addEventListener('click', e => { const a = e.target.closest('[data-track]'); if (a) track(a.dataset.track);
  if (e.target.closest('[data-seenclr]')) { SEEN = []; try { localStorage.removeItem('seen'); } catch {} render(); } });
document.addEventListener('error', e => { const i = e.target; if (i.tagName === 'IMG' && i.dataset.cat) i.parentNode.innerHTML = illustration(i.dataset.cat, 'Фото недоступне'); }, true);

/* ---------- банер, «Повідомити, коли з'явиться» ---------- */
const tgLink = t => `https://t.me/${SHOP.tg}?text=${encodeURIComponent(t)}`;
/* ---------- викуп і вивіз старої техніки ---------- */
const BUYICON = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 6.5h11v9h-11zM13.5 9.5h4l3 3v3h-7"/><circle cx="6.5" cy="17.5" r="1.8"/><circle cx="16.5" cy="17.5" r="1.8"/><path d="M5.5 11l1.7 1.7L10.5 9.4"/></svg>';
const BUY = {
  title: 'Викупимо або вивеземо вашу стару техніку',
  short: 'Купуємо робочу й несправну. Вивіз безкоштовно по Києву та області.',
  items: ['Купуємо робочу й несправну побутову техніку: пральні машини, холодильники, морозильні камери, мікрохвильовки, газові та електроплити.',
    'Вивеземо безкоштовно й акуратно — по Києву та області, у зручний для вас час.',
    'Кожну техніку оцінюємо індивідуально: надішліть фото та модель — назвемо ціну.'],
  no: 'Техніку, старшу за 15 років, і бойлери не беремо.',
  ask: 'Добрий день! Хочу продати / здати стару техніку: ',
};
const buyBtns = () => `<a class="btn tgb" href="${tgLink(BUY.ask)}" target="_blank" rel="noopener" data-track="click-telegram">${TGICON}Telegram</a><a class="btn vb" href="viber://chat?number=%2B${SHOP.viber}" data-track="click-viber">${VBICON}Viber</a>`;
const fmtPhone = n => n.replace(/^(\d{3})(\d{2})(\d{3})(\d{2})(\d{2})$/, '+$1 ($2) $3 $4 $5');
const buyPhone = () => fmtPhone(SHOP.phone);
// Картка на головній під плитками категорій; натиск відкриває шторку з умовами (умови — з оголошень на OLX).
const buyCard = () => SHOP.buyback ? `<button type="button" class="buy" data-buy><span class="bico">${BUYICON}</span><span><b>${BUY.title}</b><small>${BUY.short}</small></span><span class="go">Детальніше</span></button>` : '';
// Що не беремо — жовта плашка, щоб не пропустили.
const buyNo = () => `<p class="bno"><small>Зверніть увагу</small>${BUY.no.replace(/(старшу за 15 років|бойлери)/g, '<b>$1</b>')}</p>`;
function buyOpen() {
  $('#bbody').innerHTML = `<p class="blead">Не знаєте, куди подіти стару пральну машину чи холодильник? Напишіть нам.</p><ul class="blist">${BUY.items.map(t => `<li>${t}</li>`).join('')}</ul>${buyNo()}
    <p class="blead">Або телефонуйте: <a class="btel" href="tel:+${SHOP.phone}">${buyPhone()}</a></p>`;
  $('#bfoot').innerHTML = buyBtns().replace(/class="btn /g, 'class="btn block ');
  sheetOpen($('#bsheet'));
}
document.addEventListener('click', e => { if (e.target.closest('[data-buy]')) buyOpen(); });
$('#bsheet').addEventListener('click', e => { const a = e.target.closest('[data-track]'); if (a) track(a.dataset.track); });
/* ---------- про магазин і доставку ---------- */
const IC = {
  about: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 10.5 12 4l8.5 6.5"/><path d="M5.5 9v10.5h13V9"/><path d="M10 19.5v-5h4v5"/></svg>',
  delivery: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 6.5h11v9h-11zM13.5 9.5h4l3 3v3h-7"/><circle cx="6.5" cy="17.5" r="1.8"/><circle cx="16.5" cy="17.5" r="1.8"/></svg>',
  shield: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5 19 6v5.5c0 4.3-3 7.6-7 9-4-1.4-7-4.7-7-9V6z"/><path d="m8.8 12 2.2 2.2 4.2-4.4"/></svg>',
  pin: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/></svg>',
  card: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h4"/></svg>',
  doc: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3.5h8l4 4v13H6z"/><path d="M14 3.5v4h4M9 12h6M9 16h4"/></svg>',
  phone: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h3.5l1.5 4-2 1.3a10 10 0 0 0 6.7 6.7L16 14l4 1.5V19a1.5 1.5 0 0 1-1.6 1.5C10.3 20 4 13.7 3.5 5.6A1.5 1.5 0 0 1 5 4z"/></svg>',
  chat: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5h16v10H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/></svg>',
  clock: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
};
function infoOpen(sec) {
  if (sec === 'warranty' || sec === 'contacts') return infoMore(sec);
  const about = sec === 'about';
  $('#ititle').textContent = about ? 'Про нас' : 'Доставка і оплата';
  $('#isheet .panel').setAttribute('aria-label', $('#ititle').textContent);
  $('#ibody').innerHTML = about ? `<div class="istats"><div><b>15 років</b><small>на ринку</small></div><div><b>до 1000</b><small>одиниць техніки</small></div><div><b>до 3 років</b><small>гарантії</small></div></div>
    <section class="isec"><p>«Техніка з Європи» — магазин вживаної побутової техніки з Німеччини та Європи в Києві. Уже 15 років допомагаємо купити якісну європейську техніку дешевше, ніж нову.</p>
      <p>Кожну одиницю перевіряємо перед продажем. Приходьте в магазин: порівняєте моделі наживо, а ми підкажемо, що підійде саме вам.</p>
      <div class="irow">${IC.pin}<span>м. ${SHOP.city}, ${SHOP.address}<small>${SHOP.addressHint} · <a href="${SHOP.mapUrl}" target="_blank" rel="noopener">Маршрут</a></small></span></div>
      <div class="irow">${IC.clock}<span>${SHOP.hours}</span></div></section>`
    : `<section class="isec">
      <div class="irow">${IC.delivery}<span>Доставка по Києву та по всій Україні<small>Вартість і терміни підкажемо — напишіть модель і місто</small></span></div>
      <div class="irow">${IC.card}<span>Відправка по Україні — після повної оплати<small>Оплата на рахунок ФОП, реквізити надішлемо в месенджері</small></span></div>
      <div class="irow">${IC.doc}<span>Працюємо офіційно як ФОП</span></div>
      <div class="irow">${IC.pin}<span>Самовивіз із магазину в Києві<small>Оплата на місці, при отриманні</small></span></div></section>`;
  $('#ibody').insertAdjacentHTML('beforeend', `<p class="blead">Телефон: <a class="btel" href="tel:+${SHOP.phone}">${buyPhone()}</a></p>`);
  const ask = about ? 'Добрий день! ' : 'Добрий день! Питання щодо доставки й оплати: ';
  $('#ifoot').innerHTML = `<a class="btn block tgb" href="${tgLink(ask)}" target="_blank" rel="noopener" data-track="click-telegram">${TGICON}Telegram</a><a class="btn block vb" href="viber://chat?number=%2B${SHOP.viber}" data-track="click-viber">${VBICON}Viber</a>`;
  sheetOpen($('#isheet'));
  $('#ibody').scrollTop = 0;
}
// Шторки «Гарантія» і «Контакти».
function infoMore(sec) {
  const w = sec === 'warranty';
  $('#ititle').textContent = w ? 'Гарантія' : 'Контакти';
  $('#isheet .panel').setAttribute('aria-label', $('#ititle').textContent);
  $('#ibody').innerHTML = w ? `<section class="isec">
      <div class="irow">${IC.shield}<span>Гарантія від 3 місяців до 3 років<small>Термін залежить від товару — підкажемо для конкретної моделі</small></span></div>
      <div class="irow">${IC.doc}<span>Перевіряємо техніку перед продажем<small>Можна подивитися наживо в магазині</small></span></div>
      <div class="irow">${IC.chat}<span>Якщо щось не так — напишіть нам<small>Telegram, Viber або телефон — допоможемо розібратися</small></span></div></section>`
    : `<section class="isec">
      <div class="irow">${IC.phone}<span><a class="btel" href="tel:+${SHOP.phone}">${buyPhone()}</a><small>Телефон</small></span></div>
      <div class="irow">${IC.chat}<span><a href="viber://chat?number=%2B${SHOP.viber}" data-track="click-viber">${fmtPhone(SHOP.viber)}</a><small>Viber</small></span></div>
      <div class="irow">${IC.chat}<span><a href="https://t.me/${SHOP.tg}" target="_blank" rel="noopener" data-track="click-telegram">${SHOP.tg[0] === '+' ? fmtPhone(SHOP.tg.slice(1)) : '@' + SHOP.tg}</a><small>Telegram</small></span></div>
      <div class="irow">${IC.pin}<span>м. ${SHOP.city}, ${SHOP.address}<small>${SHOP.addressHint} · <a href="${SHOP.mapUrl}" target="_blank" rel="noopener">Маршрут</a></small></span></div>
      <div class="irow">${IC.clock}<span>${SHOP.hours}</span></div></section>`;
  const ask = w ? 'Добрий день! Питання щодо гарантії: ' : 'Добрий день! ';
  $('#ifoot').innerHTML = `<a class="btn block tgb" href="${tgLink(ask)}" target="_blank" rel="noopener" data-track="click-telegram">${TGICON}Telegram</a><a class="btn block vb" href="viber://chat?number=%2B${SHOP.viber}" data-track="click-viber">${VBICON}Viber</a>`;
  sheetOpen($('#isheet'));
  $('#ibody').scrollTop = 0;
}
document.addEventListener('click', e => { const b = e.target.closest('[data-info]'); if (b) infoOpen(b.dataset.info); });
$('#isheet').addEventListener('click', e => { const a = e.target.closest('[data-track]'); if (a) track(a.dataset.track); });
// Кнопки «Про нас», «Доставка і оплата», «Гарантія», «Контакти» в рядку з «Категорії» — кожна відкриває свою шторку.
const infoChips = () => `<button type="button" class="chip ichip" data-info="about">${IC.about}Про нас</button><button type="button" class="chip ichip" data-info="delivery">${IC.delivery}Доставка і оплата</button>` + (SHOP.buyback ? `<button type="button" class="chip ichip buyc" data-buy>${BUYICON}Викуп техніки</button>` : '') + `<button type="button" class="chip ichip" data-info="warranty">${IC.shield}Гарантія</button><button type="button" class="chip ichip" data-info="contacts">${IC.phone}Контакти</button>`;
/* ---------- знижка за код із сайту ---------- */
const kcode = () => `<span class="kcode">${esc(SHOP.code)}</span>`;
// Знижка за код: у гривнях (codeOff) або, поки діє новорічний код, у відсотках (codePct).
const offTxt = () => SHOP.codePct ? `−${SHOP.codePct}%` : `−${SHOP.codeOff} грн`;
const offOf = base => SHOP.codePct ? Math.round(base * SHOP.codePct / 100) : Math.min(SHOP.codeOff, base);
const nyTill = () => { const d = SHOP.nyCode.until.split('-'); return `${+d[2]} ${['січня','лютого','березня','квітня','травня','червня','липня','серпня','вересня','жовтня','листопада','грудня'][d[1] - 1]}`; };
const nyCodeSlide = () => `<button type="button" class="bfs nys" data-kopen>${NYTREE}<span class="big" aria-hidden="true">−${SHOP.codePct}%</span><span><span class="up">До Нового року</span><b>Код ${kcode()} — ще −${SHOP.codePct}%</b><small>Назвіть код у Telegram, Viber або в магазині. До ${nyTill()}, крім розпродажу.</small></span></button>`;
// Варіант «b»: смужка над шапкою на всіх сторінках.
if (SHOP.nyStyle === 'b') document.querySelector('.page')?.insertAdjacentHTML('afterbegin', `<button type="button" class="nyrib" data-kopen><span aria-hidden="true">🎄</span> <b>−${SHOP.codePct}% до Нового року</b> з кодом ${kcode()} <span class="go" aria-hidden="true">›</span></button>`);
// Слайд у банері на головній і купон у товарі.
const codeSlide = () => SHOP.codePct ? nyCodeSlide() : SHOP.code ? `<button type="button" class="bfs gold" data-kopen><span class="big" aria-hidden="true">−${SHOP.codeOff}</span><span><span class="up">Код знижки з сайту</span><b>${kcode()} — ще −${SHOP.codeOff} грн</b><small>Назвіть код у Telegram, Viber або в магазині. Крім розпродажу.</small></span></button>` : '';
const codeInProduct = p => !SHOP.code ? '' : onSale(p) ? `<button type="button" class="kpon no" data-kopen><span class="kt"><b>Знижка за код ${kcode()} не діє на товари з розпродажу</b><small>Ціна цього товару вже знижена.</small></span><span class="go">›</span></button>` : `<button type="button" class="kpon" data-kopen><span class="kv">${SHOP.codePct ? `−${SHOP.codePct}%` : `−${SHOP.codeOff}<small style="font-size:.55em"> грн</small>`}</span><span class="kt"><b>Ваш код: ${kcode()}</b><small>Назвіть його в чаті або покажіть цей екран у магазині</small></span><span class="go">›</span></button>`;
// Кошик: рядок зі знижкою й сума з кодом (знижка на замовлення, але не на товари з розпродажу).
function codeTotal(sum, live) {
  const base = live.filter(p => !onSale(p)).reduce((a, p) => a + (p.price || 0), 0), off = offOf(base);
  const note = SHOP.code && live.some(onSale) ? `<p class="cnote">Знижка за код не діє на товари з розпродажу.</p>` : '';
  if (!SHOP.code || !off) return `<div class="ctotal"><span>Разом</span><b>${money(sum)} грн</b></div>` + note;
  return note + `<div class="crow"><span>Знижка за код ${kcode()}</span><span>−${money(off)} грн</span></div><div class="ctotal"><span>Разом з кодом</span><span><s>${money(sum)}</s><b>${money(Math.max(sum - off, 0))} грн</b></span></div>`;
}
function codeOpen() {
  track('code-open');
  $('#kbody').innerHTML = `<div class="kticket"><small>Код знижки з сайту</small>${kcode()}<span class="kv">${offTxt()}</span><button type="button" class="kcopy" data-kcopy>Скопіювати код</button></div>
    <ol class="ksteps"><li><span>Пишете нам у <b>Telegram або Viber</b> з сайту — код уже є в готовому повідомленні.</span></li>
    <li><span>Приходите <b>в магазин</b> — покажіть цей екран продавцю або просто назвіть код.</span></li>
    ${SHOP.codePct ? `<li><span>Знижку ${SHOP.codePct}% віднімемо від ціни покупки. Діє до ${nyTill()} включно.</span></li>` : `<li><span>Знижку ${SHOP.codeOff} грн віднімемо від ціни покупки.</span></li>`}</ol>
    <p class="bno"><small>Зверніть увагу</small>Код <b>не діє на товари з розпродажу</b> (з перекресленою старою ціною).</p>
    <p class="blead">м. ${esc(SHOP.city)}, ${esc(SHOP.address)} · ${esc(SHOP.hours)}</p>`;
  $('#kfoot').innerHTML = `<a class="btn tgb block" href="${tgLink('Добрий день!' + codeMsg())}" target="_blank" rel="noopener" data-track="click-telegram">${TGICON}Telegram</a><a class="btn vb block" href="viber://chat?number=%2B${SHOP.viber}" data-track="click-viber" data-kviber>${VBICON}Viber</a>`;
  sheetOpen($('#ksheet'));
}
document.addEventListener('click', e => { if (e.target.closest('[data-kopen]')) codeOpen(); });
$('#ksheet').addEventListener('click', async e => {
  const a = e.target.closest('[data-track]'); if (a) track(a.dataset.track);
  if (e.target.closest('[data-kviber]')) copyText('Добрий день!' + codeMsg()).then(ok => ok && toast('Текст із кодом скопійовано — вставте його у Viber'));
  const c = e.target.closest('[data-kcopy]'); if (c && await copyText(SHOP.code)) { c.textContent = 'Скопійовано'; setTimeout(() => c.textContent = 'Скопіювати код', 1600); }
});
function promo() {
  const sale = ALL.filter(p => p.oldPrice && p.price), top = sale.length ? Math.max(...sale.map(pct)) : 0;
  if (!SHOP.promo && !top) return '';
  const big = SHOP.promo ? '%' : `−${top}%`;
  // Сьогоднішня дата в Києві у вигляді 2026-11-30 — щоб Black Friday вимкнувся сам.
  const today = new Intl.DateTimeFormat('en-CA', {timeZone: 'Europe/Kyiv'}).format(new Date());
  if (!SHOP.promo && top && SHOP.blackFridayUntil && today <= SHOP.blackFridayUntil) {
    const [, m, d] = SHOP.blackFridayUntil.split('-'), until = `${+d} ${['січня','лютого','березня','квітня','травня','червня','липня','серпня','вересня','жовтня','листопада','грудня'][m - 1]}`;
    const timer = `<span class="timer" data-left aria-label="До кінця акції">${leftHTML(BF_END)}</span>`;
    const best = [...sale].sort((a, b) => pct(b) - pct(a));
    const pic = p => p.photos[0] ? `<span class="fr"><img src="${esc(p.photos[0])}" alt="" loading="lazy" decoding="async" draggable="false" data-cat="${p.cat}"></span>` : illustration(p.cat, '');
    const byCat = new Map(); for (const p of sale) { const c = byCat.get(p.cat) || []; c.push(p); byCat.set(p.cat, c); }
    const cats = [...byCat].sort((a, b) => b[1].length - a[1].length).slice(0, 2), p = best[0];
    const slides = [`<button type="button" class="bfs" data-cat="sale"><span class="big" aria-hidden="true">${esc(big)}</span><span><span class="up">Black Friday</span><b>${goods(sale.length)} зі знижкою</b>${timer}</span></button>`,
        `<a class="bfs red" href="${esc(toURL(S, p.id))}" data-open="${esc(p.id)}"><span class="pimg">${pic(p)}<span class="dpct">−${pct(p)}%</span></span><span><span class="up">Найбільша знижка</span><b>${esc(nameOf(p))}</b><small><strong>${money(p.price)} ${SHOP.currency}</strong><s>${money(p.oldPrice)} ${SHOP.currency}</s></small></span></a>`,
        codeSlide(),
        ...cats.map(([c, xs], i) => `<button type="button" class="bfs${i ? '' : ' blue'}" data-cat="sale"><span class="big" aria-hidden="true">−${Math.max(...xs.map(pct))}%</span><span><span class="up">${esc(CAT[c].name)}</span><b>${goods(xs.length)} зі знижкою</b><small>Лише до ${until}</small></span></button>`)].filter(Boolean);
    return slidesHTML(slides, 'Black Friday');
  }
  // Новорічний час: зелений слайд із ялинкою і відліком до Нового року + найбільша знижка + код.
  if (NY && top) {
    const best = [...sale].sort((a, b) => pct(b) - pct(a))[0], pic = p => p.photos[0] ? `<span class="fr"><img src="${esc(p.photos[0])}" alt="" loading="lazy" decoding="async" draggable="false" data-cat="${p.cat}"></span>` : illustration(p.cat, '');
    const before = Date.now() < new Date(NY_END());
    const note = before ? `<span class="timer" data-left="ny" aria-label="До Нового року">${leftHTML(NY_END, NY_LEFT)}</span>` : `<small>Знижки до −${top}%. Кількість обмежена</small>`;
    return slidesHTML([SHOP.codePct && codeSlide(), `<button type="button" class="bfs nys" data-cat="sale">${NYTREE}<span class="big" aria-hidden="true">${esc(big)}</span><span><span class="up">${before ? 'Новорічний розпродаж' : 'Різдвяні знижки'}</span><b>${goods(sale.length)} зі знижкою</b>${note}</span></button>`,
      `<a class="bfs red" href="${esc(toURL(S, best.id))}" data-open="${esc(best.id)}"><span class="pimg">${pic(best)}<span class="dpct">−${pct(best)}%</span></span><span><span class="up">Найбільша знижка</span><b>${esc(nameOf(best))}</b><small><strong>${money(best.price)} ${SHOP.currency}</strong><s>${money(best.oldPrice)} ${SHOP.currency}</s></small></span></a>`,
      !SHOP.codePct && codeSlide()].filter(Boolean), 'Новорічні знижки');
  }
  // Після Black Friday: банер розпродажу + слайд із кодом (якщо код увімкнено).
  if (SHOP.code) return slidesHTML([`<button type="button" class="bfs red" data-cat="sale"><span class="big" aria-hidden="true">${esc(big)}</span><span><span class="up">Розпродаж</span><b>${esc(SHOP.promo || 'Розпродаж техніки')}</b><small>${esc(SHOP.promoNote || `${goods(sale.length)} зі знижкою до −${top}%. Кількість обмежена`)}</small></span></button>`, codeSlide()], 'Акції');
  return `<button type="button" class="promo" data-cat="sale"><span class="big" aria-hidden="true">${esc(big)}</span><span><b>${esc(SHOP.promo || 'Розпродаж техніки')}</b><small>${esc(SHOP.promoNote || `${goods(sale.length)} зі знижкою до −${top}%. Кількість обмежена`)}</small></span><span class="go">Дивитися →</span></button>`;
}
// Новорічне оформлення: чи діє зараз (або ?ny=1 / ?ny=0), гірлянда, сніг, шапка на лого.
const NY_LEFT = 'До Нового року';
const NY = (() => {
  const q = new URLSearchParams(location.search).get('ny'); if (q) return q === '1';
  const t = new Intl.DateTimeFormat('en-CA', {timeZone: 'Europe/Kyiv'}).format(new Date());
  return !!SHOP.newYear && t >= SHOP.newYear.from && t <= SHOP.newYear.until;
})();
const NYTREE = `<svg class="nytree" viewBox="0 0 120 134" aria-hidden="true"><path d="M60 6 L84 44 H72 L96 78 H82 L110 116 H10 L38 78 H24 L48 44 H36 Z" fill="#1f9a5a" stroke="#0b3a23" stroke-width="2" stroke-linejoin="round"/><rect x="52" y="116" width="16" height="14" rx="2" fill="#7a4a22"/><path d="M60 0l3 6h6l-5 4 2 6-6-4-6 4 2-6-5-4h6z" fill="#ffd34d"/><circle cx="52" cy="40" r="4" fill="#ff3b30"/><circle cx="70" cy="62" r="4.5" fill="#ffd34d"/><circle cx="44" cy="72" r="4.5" fill="#3d8bff"/><circle cx="80" cy="96" r="5" fill="#ff3b30"/><circle cx="36" cy="104" r="5" fill="#ffd34d"/><circle cx="60" cy="92" r="4.5" fill="#fff"/></svg>`;
if (NY) {
  document.documentElement.classList.add('ny');
  const g = document.createElement('div'); g.className = 'garland'; g.setAttribute('aria-hidden', 'true'); g.innerHTML = '<i></i>'.repeat(48); document.body.prepend(g);
  document.querySelector('.header .logolink')?.insertAdjacentHTML('beforeend', '<svg class="nyhat" viewBox="0 0 36 31" aria-hidden="true"><path d="M5 24 C7 12 15 3 26 4 C31 5 33 10 32 15 C29 11 25 10 22 13 C26 17 28 21 29 24 Z" fill="#e0261b"/><rect x="2" y="21" width="29" height="8" rx="4" fill="#fff" stroke="#e3e6ea"/><circle cx="32" cy="16" r="4" fill="#fff" stroke="#e3e6ea"/></svg>');
  const n = matchMedia('(min-width:960px)').matches ? 36 : 20, r = (a, b) => a + Math.random() * (b - a);
  const sn = document.createElement('div'); sn.className = 'snow'; sn.setAttribute('aria-hidden', 'true');
  sn.innerHTML = Array.from({length: n}, () => { const t = r(10, 20); return `<i style="--x:${r(0, 100).toFixed(1)}%;--s:${r(9, 17).toFixed(0)}px;--t:${t.toFixed(1)}s;--d:-${r(0, t).toFixed(1)}s;--w:${r(-50, 50).toFixed(0)}px">${Math.random() < .6 ? '❄' : '•'}</i>`; }).join('');
  document.body.append(sn);
}
const slidesHTML = (slides, label) => `<section class="bfslides" aria-label="${label}"><div class="bftrack" data-slides>${slides.join('')}</div><div class="bfdots" aria-hidden="true">${slides.map((_, i) => `<i${i ? '' : ' class="on"'}></i>`).join('')}</div></section>`;
// Скільки лишилось до кінця Black Friday (кінець дня за Києвом; у листопаді Київ — UTC+2).
const BF_END = () => SHOP.blackFridayUntil + 'T23:59:59+02:00', NY_END = () => '2027-01-01T00:00:00+02:00';
function leftHTML(end, label) {
  const ms = Math.max(0, new Date(end()) - Date.now()), s = Math.floor(ms / 1000);
  const box = (n, l) => `<b>${String(n).padStart(2, '0')}<small>${l}</small></b>`;
  return `<i>${label || 'Залишилось'}</i>${box(Math.floor(s / 86400), 'дн')}${box(Math.floor(s / 3600) % 24, 'год')}${box(Math.floor(s / 60) % 60, 'хв')}${box(s % 60, 'сек')}`;
}
setInterval(() => document.querySelectorAll('[data-left]').forEach(el => el.innerHTML = el.dataset.left ? leftHTML(NY_END, NY_LEFT) : leftHTML(BF_END)), 1000);
// Слайди банера гортаються самі кожні 5 с. Якщо людина торкнулась — чекаємо 6 с.
// Хто вимкнув анімації в системі (prefers-reduced-motion) — нічого не рухається само, лише гортання пальцем.
const CALM = matchMedia('(prefers-reduced-motion: reduce)');
let HOLD = 0, SLIDE_T = Date.now();
['pointerdown', 'touchstart', 'wheel'].forEach(t => document.addEventListener(t, e => { if (e.target.closest?.('[data-slides]')) HOLD = Date.now() + 6000; }, {passive: true}));
setInterval(() => {
  if (CALM.matches || Date.now() < HOLD || document.hidden) return;
  const t = document.querySelector('[data-slides]');
  if (t && Date.now() - SLIDE_T > 5000) { SLIDE_T = Date.now(); const n = Math.round(t.scrollLeft / t.clientWidth) + 1; t.scrollTo({left: n * t.clientWidth >= t.scrollWidth - 1 ? 0 : n * t.clientWidth, behavior: 'smooth'}); }
}, 500);
document.addEventListener('scroll', e => { const t = e.target; if (t.matches?.('[data-slides]')) { const n = Math.round(t.scrollLeft / t.clientWidth); t.nextElementSibling.querySelectorAll('i').forEach((x, i) => x.classList.toggle('on', i === n)); } }, true);
// Що саме шукає людина: запит + вибрана категорія й фільтри.
const wishText = () => { const w = [S.q.trim() && `«${S.q.trim()}»`, S.cat === 'sale' && 'розпродаж', ...activeChips(S).map(a => a.label)].filter(Boolean);
  return `Добрий день! Шукаю: ${w.join(', ') || 'техніку'}. Напишіть, будь ласка, коли з’явиться.`; };
const wish = () => S.q.trim() || S.cat || nFilters(S) ? `<div class="wish"><div><b>Не знайшли потрібне?</b><p>Напишіть, що шукаєте, — повідомимо, щойно з’явиться.</p></div><a class="btn tg2" href="${tgLink(wishText())}" target="_blank" rel="noopener" data-track="click-telegram">${TGICON}Повідомити, коли з’явиться</a></div>` : '';

/* ---------- кошик: зберігається в браузері, надсилається повідомленням у Telegram/Viber ---------- */
let CART = [];
try { CART = JSON.parse(localStorage.getItem('cart') || '[]').filter(x => x && x.id); } catch {}
const fullName = p => (kindOf(p) ? '' : (CAT[p.cat]?.one ? CAT[p.cat].one + ' ' : '')) + nameOf(p);
const inCart = id => CART.some(x => x.id === id);
const saveCart = () => { try { localStorage.setItem('cart', JSON.stringify(CART)); } catch {} updCart(); };
const cartBtn = p => `<button type="button" class="tocart" data-cart="${esc(p.id)}" aria-pressed="${inCart(p.id)}" aria-label="${inCart(p.id) ? 'Прибрати з кошика' : 'Додати в кошик'}: ${esc(nameOf(p))}" title="${inCart(p.id) ? 'У кошику' : 'У кошик'}">${inCart(p.id) ? '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' : CARTICON}</button>`;
function addCart(p) {
  if (inCart(p.id)) return;
  CART.push({id: p.id, n: fullName(p), pr: p.price || 0}); saveCart(); track('cart-add', p);
  const b = $('#cartn'); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
  toast('Додано в кошик');
}
const rmCart = id => { CART = CART.filter(x => x.id !== id); saveCart(); };
// Товари з кошика, які ще є в каталозі (проданих уже немає в products.json).
const cartLive = () => CART.map(x => BY.get(x.id)).filter(Boolean);
const cartMsg = () => { const l = cartLive(), sum = l.reduce((a, p) => a + (p.price || 0), 0);
  return `Добрий день! Хочу замовити:\n${l.map((p, i) => `${i + 1}. ID ${p.id} — ${fullName(p)}${p.price ? ` — ${money(p.price)} грн` : ''}\n${linkOf(p)}`).join('\n')}\nРазом: ${goods(l.length)}${sum ? `, ${money(sum)} грн` : ''}` + codeMsg(l.some(p => !onSale(p))); };
function updCart() {
  const live = cartLive(), n = CART.length, sum = live.reduce((a, p) => a + (p.price || 0), 0);
  $('#cartn').hidden = !n; $('#cartn').textContent = n;
  $('#cartopen').setAttribute('aria-label', n ? `Кошик: ${goods(n)}` : 'Кошик');
  $('#cartbar').hidden = !n; document.documentElement.classList.toggle('has-cart', !!n);
  $('#cartbar').innerHTML = `${CARTICON.replace('<svg', '<svg width="22" height="22"')}<span>${goods(n)}${sum ? ` · ${money(sum)} грн` : ''}</span><span class="sum">Оформити →</span>`;
  document.querySelectorAll('[data-cart]').forEach(b => { const p = BY.get(b.dataset.cart); if (p) b.outerHTML = cartBtn(p); });
  if (!$('#csheet').hidden) renderCart();
}
function renderCart() {
  const sum = cartLive().reduce((a, p) => a + (p.price || 0), 0);
  $('#ctitle').textContent = CART.length ? `Кошик · ${goods(CART.length)}` : 'Кошик';
  if (!CART.length) {
    $('#cbody').innerHTML = `<div class="cempty">${CARTICON}<b>Кошик порожній</b><p>Натискайте кнопку з візком на товарах, які сподобались, а потім надішліть список нам одним повідомленням.</p></div>`;
    $('#cfoot').innerHTML = `<button type="button" class="btn primary block" data-close>До каталогу</button>`;
    $('#cfoot [data-close]').onclick = () => sheetClose($('#csheet')); return;
  }
  $('#cbody').innerHTML = `<ul class="citems">${CART.map(x => { const p = BY.get(x.id);
    return `<li${p ? '' : ' class="gone"'}>${p ? `<button type="button" class="th" data-copen="${esc(x.id)}" aria-label="Відкрити ${esc(x.n)}">${p.photos[0] ? `<img src="${esc(p.photos[0])}" alt="" loading="lazy" data-cat="${p.cat}">` : illustration(p.cat, '')}</button>` : `<span class="th"></span>`}
      <button type="button" class="nm" ${p ? `data-copen="${esc(x.id)}"` : 'disabled'}><b>${esc(p ? fullName(p) : x.n)}</b><small>${p ? `ID ${esc(x.id)}${p.reserved ? ' · бронь' : ''}` : 'Уже продано'}</small></button>
      ${p?.price ? `<span class="pr">${money(p.price)} грн</span>` : ''}<button type="button" class="iconbtn" data-crm="${esc(x.id)}" aria-label="Прибрати ${esc(x.n)}">${X(14)}</button></li>`; }).join('')}</ul>
    ${sum ? codeTotal(sum, cartLive()) : ''}
    <p class="chint">Це ще не оплата. Надішліть список нам у Telegram або Viber — перевіримо наявність і домовимось про огляд чи доставку.</p>
    <button type="button" class="cclear" data-cclear>Очистити кошик</button>`;
  const ok = cartLive().length;
  $('#cfoot').innerHTML = `<a class="btn tg2 block" href="${ok ? tgLink(cartMsg()) : '#'}" target="_blank" rel="noopener" data-csend="telegram"${ok ? '' : ' aria-disabled="true"'}>${TGICON}Надіслати в Telegram</a><a class="btn vb" href="viber://chat?number=%2B${SHOP.viber}" data-csend="viber">${VBICON}Viber</a>`;
}
function openCart() { renderCart(); sheetOpen($('#csheet')); }
$('#cartopen').onclick = openCart; $('#cartbar').onclick = openCart;
$('#cbody').addEventListener('click', e => {
  const r = e.target.closest('[data-crm]'); if (r) return rmCart(r.dataset.crm);
  if (e.target.closest('[data-cclear]')) { CART = []; return saveCart(); }
  const o = e.target.closest('[data-copen]'); if (o) { sheetClose($('#csheet')); showProduct(o.dataset.copen, openId ? 'replace' : 'push'); }
});
$('#cfoot').addEventListener('click', e => {
  const a = e.target.closest('[data-csend]'); if (!a) return;
  if (!cartLive().length) { e.preventDefault(); return; }
  try { window.goatcounter?.count?.({path: 'click-' + a.dataset.csend, title: `Кошик: ${goods(cartLive().length)}`, event: true}); } catch {}
  if (a.dataset.csend === 'viber') copyText(cartMsg()).then(ok => ok && toast('Список скопійовано — вставте його у Viber'));
});
// Кнопка на картці товару: додати / прибрати.
document.addEventListener('click', e => { const b = e.target.closest('[data-cart]'); if (!b) return; e.stopPropagation(); const p = BY.get(b.dataset.cart); if (!p) return;
  if (inCart(p.id)) { rmCart(p.id); toast('Прибрано з кошика'); } else addCart(p); }, true);

function footer() {
  const t = UPDATED ? new Date(UPDATED) : null;
  // Низ сторінки: адреса з картою, години, доставка, кнопки месенджерів; розділи — згорнутим списком (посилання лишаються в коді для Google).
  const ph = SHOP.viber.replace(/^(\d{3})(\d{2})(\d{3})(\d{2})(\d{2})$/, '+$1 ($2) $3 $4 $5');
  const cats = GROUPS.flatMap(g => g[1]).filter(id => CNT.get(id) && SLUG[id]);
  $('#footer').innerHTML = `<div class="fcard">
    <div class="finfo">
      <a class="frow" href="${SHOP.mapUrl}" target="_blank" rel="noopener"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg><span>м. ${esc(SHOP.city)}, ${esc(SHOP.address)}<small>${esc(SHOP.addressHint)} · <u>Відкрити на карті →</u></small></span></a>
      <p class="frow"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg><span>${esc(SHOP.hours)}</span></p>
    </div>
    <div class="fask"><div class="fbtns"><a class="btn tgb" href="https://t.me/${SHOP.tg}" target="_blank" rel="noopener" data-track="click-telegram">${TGICON}Telegram</a><a class="btn vb" href="viber://chat?number=%2B${SHOP.viber}" data-track="click-viber">${VBICON}Viber</a></div><small class="fph"><a href="tel:+${SHOP.viber}">${ph}</a></small></div>
  </div>
  <details class="fcats"><summary>Усі розділи сайту (${cats.length})<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3 4.5l3 3 3-3"/></svg></summary>
  <nav aria-label="Розділи каталогу">${cats.map(id => `<a href="katalog/${SLUG[id]}/">${esc(CAT[id].name)}</a>`).join('')}</nav></details>
  <div class="fbot"><div class="fmeta">${t && !isNaN(t) ? `<p class="fupd"><i></i>Наявність оновлено ${t.toLocaleString('uk-UA', {day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit'})}</p>` : ''}<p class="fcopy">© ${new Date().getFullYear()} ${esc(SHOP.name)} · ${esc(SHOP.city)}</p></div>
  <p class="flang" role="group" aria-label="Мова сайту"><b aria-current="true">UA</b><a href="ru/" hreflang="ru" lang="ru" data-lang="ru">RU</a></p></div>`;
  $('#footer').onclick = e => { const a = e.target.closest('[data-track]'); if (a) track(a.dataset.track); };
}
// Дані підвантажуємо з повтором: якщо мобільний інтернет на мить зник, каталог не лишається порожнім.
const getJSON = (u, n = 3) => fetch(u, {cache: 'no-cache'}).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
  .catch(e => n > 1 ? new Promise(ok => setTimeout(ok, 1500)).then(() => getJSON(u, n - 1)) : Promise.reject(e));
let LOADERR = false;
const webP = getJSON('/specs-web.json', 1).then(d => { WEB = new Map(Object.entries(d.items || {})); }).catch(() => {});
getJSON('/products.json').catch(() => { LOADERR = true; return {products: []}; }).then(d => webP.then(() => d)).then(d => {
  const seen = new Set();
  ALL = (d.products || []).map(parse).filter(p => p && !seen.has(p.id) && seen.add(p.id));
  BY = new Map(ALL.map(p => [p.id, p])); UPDATED = d.updated || '';
  BRANDS = [...new Set(ALL.map(p => p.brand).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  PMAX = Math.ceil(Math.max(1000, ...ALL.map(p => p.price || 0)) / 1000) * 1000;
  CNT = new Map(); for (const p of ALL) CNT.set(p.cat, (CNT.get(p.cat) || 0) + 1);
  SALES = ALL.filter(p => p.oldPrice).length; SUBN = new Map(Object.entries(SUBS).flatMap(([c, xs]) => xs.map(([id, , f]) => [c + '/' + id, ALL.filter(p => inCat(p, c) && f(p)).length])));
  buildIndex(ALL); S = fromURL(); render(); footer(); updCart();
  const p = new URLSearchParams(location.search).get('p'); if (p && BY.has(p)) showProduct(p);
});
