// Статичні сторінки для Google: розділи (katalog/<розділ>/), товари (tovar/<ID>.html), sitemap.xml — обома мовами.
// І 404.html — її GitHub Pages показує на будь-яку неіснуючу адресу, найчастіше на сторінку проданого товару.
// Збирає Astro (src/pages/[...path].js), розбір дописів — той самий, що й у браузері (core.js).
// Тексти розділів і словник RU — спільні з живим сайтом: scripts/seo-text.mjs, scripts/ru.mjs.
import fs from 'node:fs';
import path from 'node:path';
import * as RU from '../../../scripts/ru.mjs';
import * as TXT from '../../../scripts/seo-text.mjs';
import {CATS, CAT, SLUG, SHOP, SUBS, parse} from './core.js';

const SITE = 'https://techika.com.ua/';
// Збірка не в корінь сайту (перевірка) — сторінки не для Google.
const PREVIEW = import.meta.env.BASE_URL !== '/';
const ROOT = path.resolve(process.cwd(), '..');
// Скрипти мови, Google Ads і Telegram беремо з головної сторінки (src/pages/index.astro), щоб правити в одному місці.
const html = fs.readFileSync(path.join(ROOT, 'astro/src/pages/index.astro'), 'utf8').replaceAll('<script is:inline', '<script');
const LOSTJS = fs.readFileSync(path.join(ROOT, 'astro/src/client/404.js'), 'utf8').trim();

export function buildPages() {
const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'products.json'), 'utf8'));
const seen = new Set();
const ALL = (data.products || []).map(parse).filter(p => p && !seen.has(p.id) && seen.add(p.id))
  .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
const inCat = (p, c) => c === 'sale' ? !!p.oldPrice : p.cat === c;

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const money = n => new Intl.NumberFormat('uk-UA').format(n).replace(/\s/g, ' ');
const src = (x, up) => /^https?:/.test(x) ? x : x.startsWith('/') ? (up === SITE ? SITE + x.slice(1) : x) : up + x;  // фото бувають і посиланнями на Telegram
const file = p => String(p.id).replace(/[^\w-]+/g, '-') + '.html';
const name = p => [p.brand, p.model].filter(Boolean).join(' ');
const day = d => (d || '').slice(0, 10);
const plural = (n, a, b, c) => { const d = Math.abs(n) % 100, f = d % 10; return d > 10 && d < 20 ? c : f > 1 && f < 5 ? b : f === 1 ? a : c; };
// Умови повернення для Google (власник обрав 2026-12-13): 14 днів, як за законом; пересилання за рахунок покупця.
const RETURNS = {'@type': 'MerchantReturnPolicy', applicableCountry: 'UA', returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
  merchantReturnDays: 14, returnMethod: ['https://schema.org/ReturnInStore', 'https://schema.org/ReturnByMail'], returnFees: 'https://schema.org/ReturnFeesCustomerResponsibility'};
const ld = o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
const STORE = {'@type': 'Store', '@id': SITE + '#shop', name: SHOP.name, url: SITE, image: SITE + 'img/emblem.png', telephone: '+' + SHOP.phone,
  address: {'@type': 'PostalAddress', streetAddress: SHOP.address, addressLocality: SHOP.city, addressCountry: 'UA'},
  openingHoursSpecification: {'@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], opens: '10:00', closes: '19:00'},
  sameAs: ['https://t.me/' + SHOP.tg]};

// Мови. Українська — основна (корінь сайту), російська — копія тих самих сторінок у ru/.
// Google бачить їх як переклади одна одної через hreflang, тож кожна ранжується за запитами своєю мовою.
const UK = {
  code: 'uk', locale: 'uk_UA', base: '', slug: SLUG, tr: s => s,
  // Адреси розділів (SLUG) — з index.html; тут лише назви в однині для заголовків товарів.
  one: {washers: 'Пральна машина', dryers: 'Сушильна машина', fridges: 'Холодильник', freezers: 'Морозильна камера',
    dishwashers: 'Посудомийна машина', hobs: 'Варильна поверхня', stoves: 'Плита', ovens: 'Духова шафа', micro: 'Мікрохвильова піч',
    hoods: 'Витяжка', coffee: 'Кавомашина', tvs: 'Телевізор', treadmills: 'Бігова доріжка', bikes: 'Велотренажер', orbitreks: 'Орбітрек', other: 'Техніка'},
  // Рід: «бу» однаково, а «нова/новий» — ні. Скрізь «бу», не «б/в»: так люди шукають і так хоче власник.
  fem: new Set(['washers', 'dryers', 'freezers', 'dishwashers', 'hobs', 'stoves', 'ovens', 'micro', 'hoods', 'coffee', 'treadmills']),
  used: 'бу', newF: 'нова', newM: 'новий', catName: c => c.name,
  // В описі товару — ще «вживана/вживаний» (рід — як у fem).
  usedTitle: 'бу', usedDesc: fem => `бу (${fem ? 'вживана' : 'вживаний'})`,
  shop: SHOP.name, logo: `Техніка з Європи <span>Вигідно!</span>`, home: 'Головна', toHome: 'На головну', sections: 'Розділи каталогу', sectionsShort: 'Розділи:',
  addr: `м. ${SHOP.city}, ${SHOP.address}`, hint: SHOP.addressHint, hours: SHOP.hours, map: 'На карті',
  about: 'вживана та нова побутова техніка з Європи в Києві.',
  goods: n => `${n} ${plural(n, 'товар', 'товари', 'товарів')}`,
  // Заголовки розділів під пошукові запити. За Google Trends (Україна, 2025–2026) люди пишуть «бу» без скісної:
  // «холодильник бу» в ~4 рази частіше за «холодильник б/у», а «б/в» і «вживаний» майже не шукають. Тому «бу» — в title і H1. Тексти розділів — у scripts/seo-text.mjs.
  txt: TXT.UK, kyiv: 'Київ', inKyiv: 'в Києві', ua: TXT.DELIVERY ? ', доставка по Україні' : '', orUa: TXT.DELIVERY ? ' або доставка по Україні' : '',
  catText(c, n, min, brands) {
    const from = min ? `, від ${money(min)} грн` : '', br = brands.length ? `. ${brands.slice(0, 4).join(', ')} та інші` : '';
    if (c.id === 'sale') return {h1: `Уцінена техніка з Європи — розпродаж у Києві`, title: `Уцінена бу техніка з Європи — знижки, Київ${this.ua} | ${this.shop}`,
      desc: `Уцінка і знижки на вживану побутову техніку з Європи${n ? `: ${this.goods(n)} зі зниженою ціною${from}` : ''}. Перевірені, гарантія від 3 місяців до 3 років. ${this.addr}${this.orUa}.`,
      h2: 'Розпродаж вживаної техніки', text: 'Тут уся техніка зі зниженою ціною: пральні машини, холодильники, посудомийки, плити та інше. Знижки оновлюються щодня — що бачите на сторінці, те й в наявності.'};
    const t = this.txt[c.id] || {acc: c.name.toLowerCase(), text: ''};
    // Коротко і з ціною: довші заголовки Google обрізає. Назву магазину він показує сам, над заголовком.
    const nm = t.home ? `${c.name} ${t.home} бу` : `${c.name} бу з Європи`;
    return {h1: `${nm} — Київ${this.ua}`, title: min ? `${nm} від ${money(min)} грн — Київ${this.ua}` : `${nm} — купити в Києві${this.ua}`,
      desc: `Купити ${t.acc} (бу) з Європи: ${n ? `${n} в наявності${from}` : 'повідомимо, коли з’явиться'}. Перевірені, гарантія від 3 місяців до 3 років. ${this.addr}${this.orUa}${br}.`,
      h2: `Купити ${t.acc} ${this.inKyiv}`, text: t.text};
  },
  facts: (n, min, brands, addr, hint, hours) => `${n ? `Зараз в наявності ${UK.goods(n)}${min ? `, ціни від ${money(min)} грн` : ''}.${brands.length ? ` Бренди: ${brands.join(', ')}.` : ''} ` : ''}На кожну одиницю — гарантія від 3 місяців до 3 років. Подивитися й перевірити наживо можна в магазині: ${addr} (${hint}), щодня ${hours}.${TXT.DELIVERY ? ' Відправляємо по всій Україні: у Львів, Одесу, Дніпро, Харків, Запоріжжя та інші міста. Напишіть у Telegram чи Viber, і ми підкажемо вартість доставки.' : ''}`,
  lead: (n, addr, hours) => `${UK.goods(n)} в наявності. Уся техніка — з Європи, перевірена перед продажем, з гарантією. Подивитися наживо: ${addr}, щодня ${hours}.`,
  // Розділ, у якому закінчились товари: сторінка лишається, щоб не втратити місце в Google.
  none: 'Зараз у цьому розділі немає товарів. Напишіть нам — повідомимо, щойно з’являться.', notify: 'Повідомити, коли з’явиться', others: 'Інші розділи',
  wish: x => `Добрий день! Шукаю: ${x}. Напишіть, будь ласка, коли з’явиться.`,
  // 404.html: sold… — сторінка проданого товару, lost… — будь-яка інша неіснуюча адреса.
  soldH: 'Цей товар уже продано', soldText: 'Подивіться схожі товари або напишіть нам, що шукаєте, — повідомимо, коли з’явиться.',
  lostH: 'Такої сторінки немає', lostText: 'Можливо, товар уже продано або в адресі помилка. Оберіть розділ або напишіть нам, що шукаєте.',
  alike: 'Схожі товари в наявності', allIn: 'Усі в розділі', whole: 'Увесь каталог',
  kinds: 'Види', byBrand: 'Бренди', from: 'від', sub: s => s,
  filters: 'Відкрити з фільтрами', fromEU: 'з Європи', forPrice: 'за', warranty: 'гарантія', Warranty: 'Гарантія', look: 'Подивитися',
  // Новорічний код (SHOP.nyCode, варіант «b»): смужка над сторінкою і код у готовому повідомленні.
  nyRib: (c, pct) => `<span aria-hidden="true">🎄</span> <b>−${pct}% до Нового року</b> з кодом <span class="kcode">${c}</span> — назвіть його в Telegram, Viber або в магазині`,
  codeLine: (c, pct) => `\nКод знижки з сайту: ${c} (−${pct}%)`,
  ask: 'Добрий день! Цікавить', photo: 'фото', isNew: 'Нова', isUsed: 'Бу', reserved: 'Заброньовано', inStock: 'В наявності',
  write: 'Написати в Telegram', askAll: 'З усіх питань пишіть:', open: 'Відкрити в каталозі', switchTo: 'ru', switchLabel: 'На русском',
};
const RUL = {
  ...UK, code: 'ru', locale: 'ru_UA', base: 'ru/', slug: RU.SLUG, tr: RU.tr, one: RU.ONE, fem: RU.FEM,
  used: 'бу', newF: 'новая', newM: 'новый', catName: c => RU.NAME[c.id] || c.name,
  usedTitle: 'бу', usedDesc: fem => `бу (${fem ? 'подержанная' : 'подержанный'})`,
  shop: 'Техника из Европы', logo: `Техника из Европы <span>Выгодно!</span>`, home: 'Главная', toHome: 'На главную', sections: 'Разделы каталога', sectionsShort: 'Разделы:',
  addr: `г. Киев, ${RU.tr(SHOP.address)}`, hint: SHOP.addressHint.replace('Шулявська', 'Шулявская'), hours: SHOP.hours.replace('без вихідних', 'без выходных'), map: 'На карте',
  about: 'бу и новая бытовая техника из Европы в Киеве.',
  goods: n => `${n} ${plural(n, 'товар', 'товара', 'товаров')}`,
  txt: TXT.RU, kyiv: 'Киев', inKyiv: 'в Киеве', ua: TXT.DELIVERY ? ', доставка по Украине' : '', orUa: TXT.DELIVERY ? ' или доставка по Украине' : '',
  catText(c, n, min, brands) {
    const from = min ? `, от ${money(min)} грн` : '', br = brands.length ? `. ${brands.slice(0, 4).join(', ')} и другие` : '';
    if (c.id === 'sale') return {h1: 'Уцененная техника из Европы — распродажа в Киеве', title: `Уцененная бу техника из Европы — скидки, Киев${this.ua} | ${this.shop}`,
      desc: `Уценка и скидки на бу бытовую технику из Европы${n ? `: ${this.goods(n)} по сниженной цене${from}` : ''}. Проверенные, гарантия от 3 месяцев до 3 лет. ${this.addr}${this.orUa}.`,
      h2: 'Распродажа бу техники', text: 'Здесь вся техника со сниженной ценой: стиральные машины, холодильники, посудомойки, плиты и другое. Скидки обновляются ежедневно — что видите на странице, то и в наличии.'};
    const nm = this.catName(c), t = this.txt[c.id] || {acc: nm.toLowerCase(), text: ''};
    const tn = t.home ? `${nm} ${t.home} бу` : `${nm} бу из Европы`;
    return {h1: `${tn} — Киев${this.ua}`, title: min ? `${tn} от ${money(min)} грн — Киев${this.ua}` : `${tn} — купить в Киеве${this.ua}`,
      desc: `Купить ${t.acc} бу из Европы: ${n ? `${n} в наличии${from}` : 'сообщим, когда появится'}. Проверенные, гарантия от 3 месяцев до 3 лет. ${this.addr}${this.orUa}${br}.`,
      h2: `Купить ${t.acc} ${this.inKyiv}`, text: t.text};
  },
  facts: (n, min, brands, addr, hint, hours) => `${n ? `Сейчас в наличии ${RUL.goods(n)}${min ? `, цены от ${money(min)} грн` : ''}.${brands.length ? ` Бренды: ${brands.join(', ')}.` : ''} ` : ''}На каждую единицу — гарантия от 3 месяцев до 3 лет. Посмотреть и проверить вживую можно в магазине: ${addr} (${hint}), ежедневно ${hours}.${TXT.DELIVERY ? ' Отправляем по всей Украине: во Львов, Одессу, Днепр, Харьков, Запорожье и другие города. Напишите в Telegram или Viber, и мы подскажем стоимость доставки.' : ''}`,
  lead: (n, addr, hours) => `${RUL.goods(n)} в наличии. Вся техника — из Европы, проверена перед продажей, с гарантией. Посмотреть вживую: ${addr}, ежедневно ${hours}.`,
  none: 'Сейчас в этом разделе нет товаров. Напишите нам — сообщим, как только появятся.', notify: 'Сообщить, когда появится', others: 'Другие разделы',
  wish: x => `Добрый день! Ищу: ${x}. Напишите, пожалуйста, когда появится.`,
  soldH: 'Этот товар уже продан', soldText: 'Посмотрите похожие товары или напишите нам, что ищете, — сообщим, когда появится.',
  lostH: 'Такой страницы нет', lostText: 'Возможно, товар уже продан или в адресе ошибка. Выберите раздел или напишите нам, что ищете.',
  alike: 'Похожие товары в наличии', allIn: 'Все в разделе', whole: 'Весь каталог',
  kinds: 'Виды', byBrand: 'Бренды', from: 'от', sub: s => TXT.SUBS_RU[s] || s,
  filters: 'Открыть с фильтрами', fromEU: 'из Европы', forPrice: 'за', warranty: 'гарантия', Warranty: 'Гарантия', look: 'Посмотреть',
  nyRib: (c, pct) => `<span aria-hidden="true">🎄</span> <b>−${pct}% до Нового года</b> с кодом <span class="kcode">${c}</span> — назовите его в Telegram, Viber или в магазине`,
  codeLine: (c, pct) => `\nКод скидки с сайта: ${c} (−${pct}%)`,
  ask: 'Добрый день! Интересует', photo: 'фото', isNew: 'Новая', isUsed: 'Бу', reserved: 'Забронировано', inStock: 'В наличии',
  write: 'Написать в Telegram', askAll: 'По всем вопросам пишите:', open: 'Открыть в каталоге', switchTo: 'uk', switchLabel: 'Українською',
};
const LANGS = [UK, RUL];
const BY = {uk: UK, ru: RUL};

// Адреса однієї й тієї самої сторінки різними мовами: ключ 'home' | 'cat:<id>' | 'p:<файл>'.
const rel = (L, key) => L.base + (key === 'home' ? '' : key.startsWith('cat:') ? `katalog/${L.slug[key.slice(4)]}/` : `tovar/${key.slice(2)}`);
const urlOf = (L, key) => SITE + rel(L, key);
// Той самий скрипт вибору мови, що й у index.html (там він написаний вручну): беремо його звідти.
const LANGJS = (html.match(/<script>\/\* Мова:[\s\S]*?<\/script>/) || [''])[0];
if (!LANGJS) throw new Error('index.html: не знайшов скрипт вибору мови');
// Тег Google Ads (конверсії Telegram/Viber) — той самий, що в index.html, щоб ID вписувати в одному місці.
const ADSJS = (html.match(/<script>\/\* Google Ads:[\s\S]*?<\/script>/) || [''])[0];
if (!ADSJS) throw new Error('index.html: не знайшов тег Google Ads');
// Telegram на комп’ютері через tg:// — той самий скрипт, що в index.html.
const TGJS = (html.match(/<script>\/\* Telegram на комп’ютері:[\s\S]*?<\/script>/) || [''])[0];
if (!TGJS) throw new Error('index.html: не знайшов скрипт Telegram на комп’ютері');
const langjs = (here, to) => LANGJS.replace(/var H='uk',P='[^']*'/, `var H='${here}',P='${to}'`);
const alternates = key => LANGS.map(L => `<link rel="alternate" hreflang="${L.code}" href="${urlOf(L, key)}">`).join('\n') +
  `\n<link rel="alternate" hreflang="x-default" href="${urlOf(UK, key)}">`;

const COUNT = {};
for (const c of CATS) COUNT[c.id] = ALL.filter(p => inCat(p, c.id)).length;
const CATLIST = CATS.filter(c => SLUG[c.id] && COUNT[c.id]);

// Плитки розділів, у яких є товари. data-… — для 404.html: за ними скрипт знаходить розділ і вид проданого товару.
const tiles = (L, up, skip) => `<ul class="tiles">${CATLIST.filter(c => c.id !== skip).map(c => `<li><a data-cat="${c.id}" data-one="${esc(L.one[c.id])}" href="${up}${rel(L, 'cat:' + c.id)}">${esc(L.catName(c))}</a></li>`).join('')}</ul>`;

// Кнопка «Повідомити, коли з’явиться»: Telegram із готовим текстом про те, що людина шукала.
const notify = (L, what, attr = '') => `<p class="notify"${attr}><a class="btn tg" href="https://t.me/${SHOP.tg}?text=${encodeURIComponent(L.wish(what))}" target="_blank" rel="noopener" data-track="click-telegram">${L.notify}</a></p>`;

// noaddr — сторінка без своєї адреси (404.html): у Google не потрібна, тож без canonical, перекладів і переходу на іншу мову.
function page(L, {key, title, desc, image, up, body, json, noaddr, after = ''}) {
  const canon = urlOf(L, key), other = BY[L.switchTo];
  return `<!doctype html>
<html lang="${L.code}">
<head>
<meta charset="utf-8">
${PREVIEW || noaddr ? '<meta name="robots" content="noindex">\n' : ''}<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${noaddr ? '' : `<link rel="canonical" href="${canon}">
${alternates(key)}
${langjs(L.code, up + rel(other, key))}
`}<meta property="og:type" content="website">
<meta property="og:locale" content="${L.locale}">
<meta property="og:site_name" content="${esc(L.shop)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
${noaddr ? '' : `<meta property="og:url" content="${canon}">
`}<meta property="og:image" content="${image || SITE + 'img/og.png'}">
${image ? '' : '<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n'}<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${image || SITE + 'img/og.png'}">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" type="image/png" sizes="32x32" href="/img/favicon-32.png">
<link rel="icon" type="image/png" sizes="192x192" href="/img/icon-192.png">
<link rel="apple-touch-icon" href="/img/icon-180.png">
<link rel="manifest" href="/site.webmanifest">
<meta name="theme-color" content="#DDE5EF">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="preload" as="style" href="https://fonts.googleapis.com/css2?family=Caveat:wght@700&family=Onest:wght@400;600;700&display=swap">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Caveat:wght@700&family=Onest:wght@400;600;700&display=swap" media="print" onload="this.media='all'">
<noscript><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Caveat:wght@700&family=Onest:wght@400;600;700&display=swap"></noscript>
<link rel="stylesheet" href="${up}katalog/site.css">
${json.map(ld).join('\n')}
<script>window.goatcounter = {path: () => '/'};</script>
<script data-goatcounter="https://techika-catalog.goatcounter.com/count" async src="https://gc.zgo.at/count.js"></script>
${ADSJS}
${TGJS}
</head>
<body>
${frame(L, {key, up, body})}${after}
<script>document.addEventListener('click', e => { const a = e.target.closest('[data-track]'); if (a) try { window.goatcounter?.count?.({path: a.dataset.track, title: document.title, event: true}); } catch {} });</script>
</body>
</html>
`;
}

// Видима частина сторінки: смужка з кодом, шапка, вміст і підвал.
function frame(L, {key, up, body}) {
  const other = BY[L.switchTo];
  // Перемикач мови: на українських сторінках — скромне посилання внизу, на російських — ще й «UA» вгорі.
  const sw = `<a class="lang" href="${up}${rel(other, key)}" hreflang="${other.code}" lang="${other.code}" data-lang="${other.code}">${L.switchLabel}</a>`;
  return `${SHOP.nyStyle === 'b' ? `<p class="nyrib">${L.nyRib(esc(SHOP.code), SHOP.codePct)}</p>\n` : ''}<div class="page">
<header class="header"><a class="logolink" href="${up}${L.base}" aria-label="${L.toHome}"><svg class="logo" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="12" width="24" height="31" rx="3"/><path d="M4 19h24M8 15.5h5M22 15.5h2"/><circle cx="16" cy="31" r="7"/><path d="M12.5 31.5c1.2-1 2.3-1 3.5 0s2.3 1 3.5 0"/><rect x="31" y="5" width="13" height="38" rx="2.5"/><path d="M31 18h13M34.5 9.5v4M34.5 22v6"/></svg></a><a class="shop" href="${up}${L.base}">${L.logo}</a><span class="hlang"><a href="${up}${rel(other, key)}" hreflang="${other.code}" lang="${other.code}" data-lang="${other.code}" title="${L.switchLabel}">${other.code === 'uk' ? 'UA' : 'RU'}</a></span></header>
${body}
<footer class="footer">
  <p><b>${esc(L.shop)}</b> — ${L.about}</p>
  <p>${esc(L.addr)} (${esc(L.hint)}) · ${esc(L.hours)} · <a href="${esc(SHOP.mapUrl)}" target="_blank" rel="noopener">${L.map}</a></p>
  <div class="askrow"><p class="ask">${L.askAll}</p>
  <p class="btns"><a class="btn tg" href="https://t.me/${SHOP.tg}" target="_blank" rel="noopener" data-track="click-telegram"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M21.4 4.2 2.9 11.3c-1.1.4-1.1 1.1-.2 1.4l4.7 1.5 1.8 5.6c.2.6.4.8.9.8.4 0 .6-.2.9-.5l2.3-2.2 4.7 3.5c.9.5 1.5.2 1.7-.8l3.1-14.6c.3-1.3-.5-1.9-1.4-1.6zM9.6 14.4l8.6-5.4c.4-.3.8-.1.5.2l-7.1 6.4-.3 3.2z"/></svg>Telegram</a><a class="btn vb" href="viber://chat?number=%2B${SHOP.viber}" data-track="click-viber"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.8c5 0 8.6 2.4 8.6 8.2s-3.6 8-8.6 8c-.9 0-1.8-.1-2.6-.3L6 21v-3.2C4.2 16.4 3.4 14.2 3.4 11 3.4 5.2 7 2.8 12 2.8z"/><path d="M9.2 7.6c.4-.2.8 0 1 .4l.6 1.3c.1.3 0 .6-.2.8l-.4.4c.4 1 1.3 1.9 2.3 2.3l.4-.4c.2-.2.5-.3.8-.2l1.3.6c.4.2.6.6.4 1-.4 1-1.4 1.5-2.4 1.1-2.2-.8-3.9-2.5-4.7-4.7-.4-1 .1-2 .9-2.6z" fill="currentColor" stroke="none"/></svg>Viber</a></p></div>
  <nav class="cats" aria-label="${L.sections}"><b>${L.sectionsShort}</b>${CATLIST.map(c => `<a href="${up}${L.base}katalog/${L.slug[c.id]}/">${esc(L.catName(c))}</a>`).join('')}</nav>
  <p class="langs">${sw}</p>
</footer>
</div>`;
}

const state = (L, p) => p.isNew ? (L.fem.has(p.cat) ? L.newF : L.newM) : L.used;
// Для title і description товару (див. usedTitle/usedDesc).
const stateTitle = (L, p) => p.isNew ? state(L, p) : L.usedTitle;
const stateDesc = (L, p) => p.isNew ? state(L, p) : L.usedDesc(L.fem.has(p.cat));
const card = (L, p, up) => `<li><a class="card" href="${up}${L.base}tovar/${file(p)}">
  <span class="ph">${p.photos[0] ? `<img src="${esc(src(p.photos[0], up))}" alt="${esc(name(p) || L.one[p.cat])}" loading="lazy" decoding="async">` : ''}${p.oldPrice && p.price ? `<span class="off">−${Math.round((1 - p.price / p.oldPrice) * 100)}%</span>` : ''}</span>
  ${p.price ? `<span class="price">${money(p.price)} <small>грн</small></span>` : ''}
  <span class="nm"><b>${esc(p.brand)}</b> ${esc(p.model)}</span>
  <span class="sub">${esc(L.one[p.cat])}, ${state(L, p)} · ID ${esc(p.id)}</span></a></li>`;

const out = new Map();  // шлях → вміст
const urls = [];        // [ключ сторінки, дата]

// Сторінка розділу є завжди, навіть коли товарів у ньому немає: інакше Google побачив би 404 і викинув її з пошуку.
for (const c of CATS.filter(c => SLUG[c.id])) {
  const items = ALL.filter(p => inCat(p, c.id)), key = 'cat:' + c.id, prices = items.filter(p => p.price).map(p => p.price), min = prices.length ? Math.min(...prices) : 0;
  // Бренди, яких у розділі найбільше (люди часто шукають «Bosch бу», «Miele з Німеччини»).
  const bc = {};
  for (const p of items) if (p.brand && !/^\d/.test(p.brand)) bc[p.brand] = (bc[p.brand] || 0) + 1;
  const brands = Object.entries(bc).sort((a, b) => b[1] - a[1]).slice(0, 6).map(x => x[0]);
  urls.push([key, day(items[0]?.date)]);
  // Скільки чого є і від якої ціни — за видами й брендами: так сторінка відповідає і на «газова плита бу», і на «холодильник Liebherr бу».
  const tally = (label, xs) => { const pr = xs.filter(p => p.price).map(p => p.price); return {label, n: xs.length, min: pr.length ? Math.min(...pr) : 0}; };
  const kinds = (SUBS[c.id] || []).map(([, label, f]) => tally(label, items.filter(f))).filter(x => x.n);
  const makers = c.id === 'sale' ? [] : Object.entries(bc).filter(x => x[1] > 1).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 12).map(([b]) => tally(b, items.filter(p => p.brand === b)));
  for (const L of LANGS) {
    const t = L.catText(c, items.length, min, brands), up = L.base ? '../../../' : '../../', canon = urlOf(L, key);
    const row = (title, xs, tr = s => s) => xs.length ? `<p><b>${title}:</b> ${xs.map(x => esc(`${tr(x.label)} — ${x.n}${x.min ? `, ${L.from} ${money(x.min)} грн` : ''}`)).join('; ')}.</p>\n` : '';
    const body = `<main>
<nav class="crumbs"><a href="${up}${L.base}">${L.home}</a> › <span>${esc(L.catName(c))}</span></nav>
<h1>${esc(t.h1)}</h1>
${items.length ? `<p class="lead">${esc(L.lead(items.length, L.addr, L.hours.replace(/, без вих\S+/, '')))}</p>
<p><a class="btn primary" href="${up}${L.base}?cat=${c.id}">${L.filters}</a></p>
<ul class="grid">${items.map(p => card(L, p, up)).join('')}</ul>` : `<p class="lead">${esc(L.none)}</p>
${notify(L, L.catName(c).toLowerCase())}
<h2>${L.others}</h2>
${tiles(L, up, c.id)}`}
<section class="about">
<h2>${esc(t.h2)}</h2>
${t.text ? `<p>${esc(t.text)}</p>` : ''}
${row(L.kinds, kinds, L.sub)}${row(L.byBrand, makers)}<p>${esc(L.facts(items.length, min, makers.length ? [] : brands, L.addr, L.hint, L.hours.replace(/, без в[иы]х\S+/, '')))}</p>
</section>
</main>`;
    out.set(rel(L, key) + 'index.html', page(L, {key, title: t.title, desc: t.desc, up, body, json: [
      {'@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
        {'@type': 'ListItem', position: 1, name: L.home, item: urlOf(L, 'home')}, {'@type': 'ListItem', position: 2, name: L.catName(c), item: canon}]}]}));
  }
}

// Однакові товари (кілька штук однієї моделі) — інакше в Google однакові заголовки; таким додаємо ID.
const twin = new Map();
for (const p of ALL) { const k = `${p.cat}|${name(p)}|${p.isNew}|${p.price}`; twin.set(k, (twin.get(k) || 0) + 1); }
for (const p of ALL) {
  const c = CAT[p.cat], nm = name(p), key = 'p:' + file(p), dup = twin.get(`${p.cat}|${nm}|${p.isNew}|${p.price}`) > 1;
  urls.push([key, day(p.date)]);
  for (const L of LANGS) {
    const up = L.base ? '../../' : '../', canon = urlOf(L, key), one = L.one[p.cat], cname = L.catName(c);
    const head = `${one} ${nm || 'ID ' + p.id}`;
    const title = `${head} ${stateTitle(L, p)}${dup && nm ? `, ID ${p.id}` : ''}${p.price ? ` — ${money(p.price)} грн` : ''}, ${L.kyiv} | ${L.shop}`;
    const warr = L.tr(p.warrantyText);
    const facts = [L.tr(p.chips.join(', ')), warr && `${L.warranty} ${warr}`].filter(Boolean).join('; ');
    const desc = `${head} ${stateDesc(L, p)} ${L.fromEU}${p.price ? ` ${L.forPrice} ${money(p.price)} грн` : ''}${facts ? ` (${facts})` : ''}. ID ${p.id}. ${L.look}: ${L.addr}${L.orUa}.`;
    const text = L.tr(p.text).split('\n').map(l => l.trim()).filter(Boolean).map(esc).join('<br>');
    const ask = `${L.ask} ID ${p.id}, ${nm}${p.price ? `, ${money(p.price)} грн` : ''}${SHOP.codePct && !p.oldPrice ? L.codeLine(SHOP.code, SHOP.codePct) : ''}`;
    const body = `<main class="product">
<nav class="crumbs"><a href="${up}${L.base}">${L.home}</a> › ${SLUG[p.cat] ? `<a href="${up}${L.base}katalog/${L.slug[p.cat]}/">${esc(cname)}</a>` : esc(cname)} › <span>ID ${esc(p.id)}</span></nav>
<div class="pgrid">
<div class="photos">${p.photos.map((ph, i) => `<img src="${esc(src(ph, up))}" alt="${esc(nm || one)}, ${L.photo} ${i + 1}" ${i ? 'loading="lazy" ' : ''}decoding="async">`).join('')}</div>
<div class="pinfo">
<h1><span>${esc(one)}</span> ${esc(nm || 'ID ' + p.id)}</h1>
${p.price ? `<p class="price big">${money(p.price)} <small>грн</small>${p.oldPrice ? ` <s>${money(p.oldPrice)} грн</s>` : ''}</p>` : ''}
<p class="sub">ID ${esc(p.id)} · ${p.isNew ? L.isNew : L.isUsed} · ${p.reserved ? L.reserved : L.inStock}${warr ? ` · ${L.Warranty} ${esc(warr)}` : ''}</p>
<p class="btns"><a class="btn primary" href="https://t.me/${SHOP.tg}?text=${encodeURIComponent(ask)}" target="_blank" rel="noopener" data-track="click-telegram"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M21.4 4.2 2.9 11.3c-1.1.4-1.1 1.1-.2 1.4l4.7 1.5 1.8 5.6c.2.6.4.8.9.8.4 0 .6-.2.9-.5l2.3-2.2 4.7 3.5c.9.5 1.5.2 1.7-.8l3.1-14.6c.3-1.3-.5-1.9-1.4-1.6zM9.6 14.4l8.6-5.4c.4-.3.8-.1.5.2l-7.1 6.4-.3 3.2z"/></svg>${L.write}</a><a class="btn vb" href="viber://chat?number=%2B${SHOP.viber}" data-track="click-viber"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.8c5 0 8.6 2.4 8.6 8.2s-3.6 8-8.6 8c-.9 0-1.8-.1-2.6-.3L6 21v-3.2C4.2 16.4 3.4 14.2 3.4 11 3.4 5.2 7 2.8 12 2.8z"/><path d="M9.2 7.6c.4-.2.8 0 1 .4l.6 1.3c.1.3 0 .6-.2.8l-.4.4c.4 1 1.3 1.9 2.3 2.3l.4-.4c.2-.2.5-.3.8-.2l1.3.6c.4.2.6.6.4 1-.4 1-1.4 1.5-2.4 1.1-2.2-.8-3.9-2.5-4.7-4.7-.4-1 .1-2 .9-2.6z" fill="currentColor" stroke="none"/></svg>Viber</a></p>
<p class="desc">${text}</p>
<p><a href="${up}${L.base}?p=${encodeURIComponent(p.id)}">${L.open}</a></p>
</div>
</div>
</main>`;
    const product = {'@context': 'https://schema.org', '@type': 'Product', name: `${one} ${nm}`.trim(), sku: p.id,
      ...(p.brand && {brand: {'@type': 'Brand', name: p.brand}}), ...(p.model && {model: p.model}),
      ...(p.photos.length && {image: p.photos.map(x => src(x, SITE))}), description: L.tr(p.text).slice(0, 500),
      ...(p.price && {offers: {'@type': 'Offer', url: canon, price: p.price, priceCurrency: 'UAH',
        itemCondition: p.isNew ? 'https://schema.org/NewCondition' : 'https://schema.org/UsedCondition',
        availability: p.reserved ? 'https://schema.org/LimitedAvailability' : 'https://schema.org/InStock', seller: {'@id': SITE + '#shop'}, hasMerchantReturnPolicy: RETURNS}})};
    out.set(rel(L, key), page(L, {key, title, desc, image: p.photos[0] && src(p.photos[0], SITE), up, body, json: [product, {'@context': 'https://schema.org', ...STORE}]}));
  }
}

// Усі товари, що були на сайті: [розділ, назва, ціна]. Товар продали — сторінки вже немає, а 404.html звідси знає, що це було.
const namesFile = path.join(ROOT, 'tovar/names.json');
const names = fs.existsSync(namesFile) ? JSON.parse(fs.readFileSync(namesFile, 'utf8')) : {};
for (const p of ALL) names[file(p).slice(0, -5)] = [p.cat, name(p), p.price || 0];
out.set('tovar/names.json', '{\n' + Object.entries(names).map(([id, x]) => `${JSON.stringify(id)}:${JSON.stringify(x)}`).join(',\n') + '\n}\n');

// 404.html одна на весь сайт, тож у ній обидві мови: українська — одразу, російська — у <template>. Решту робить src/client/404.js.
// Посилання від кореня: сторінка відкривається за будь-якою адресою.
const lost = L => ({key: 'home', up: '/', body: `<main class="lost">
<h1 data-sold="${esc(L.soldH)}">${L.lostH}</h1>
<p class="lead" data-sold="${esc(L.soldText)}">${L.lostText}</p>
${notify(L, '%', ' hidden')}
<section class="alike" hidden>
<h2>${L.alike}</h2>
<ul class="grid"></ul>
<p><a class="btn" href="/${L.base}">${L.allIn}</a></p>
</section>
<h2>${L.sections}</h2>
${tiles(L, '/')}
<p><a class="btn primary" href="/${L.base}">${L.whole}</a></p>
</main>`});
out.set('404.html', page(UK, {...lost(UK), noaddr: true, title: `${UK.lostH} | ${UK.shop}`, desc: UK.lostText, json: [],
  after: `\n<template id="ru">\n${frame(RUL, lost(RUL))}\n</template>\n<script>\n${LOSTJS}\n</script>`}));

// sitemap: кожна сторінка обома мовами, з посиланнями на переклад (так Google радить для багатомовних сайтів).
const newest = urls.map(u => u[1]).filter(Boolean).sort().pop();
const entry = (L, key, d) => `<url><loc>${esc(urlOf(L, key))}</loc>${d ? `<lastmod>${d}</lastmod>` : ''}${LANGS.map(A => `<xhtml:link rel="alternate" hreflang="${A.code}" href="${esc(urlOf(A, key))}"/>`).join('')}<xhtml:link rel="alternate" hreflang="x-default" href="${esc(urlOf(UK, key))}"/></url>`;
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${LANGS.flatMap(L => [['home', newest], ...urls].map(([k, d]) => entry(L, k, d))).join('\n')}
</urlset>
`;
return {out, sitemap, count: ALL.length};
}
