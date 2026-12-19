// Ядро каталогу: налаштування магазину, категорії, іконки, розбір дописів із Telegram і пошук.
// Скопійовано з index.html (старий сайт) — під час заміни старого сайту новим лишиться тільки ця копія.
/* ---------- налаштування магазину ---------- */
const SHOP = {
  name: 'Техніка з Європи', tagline: 'Вигідно', currency: 'грн',
  tg: 'domforttop', phone: '380962771101', viber: '380962771101', // phone — для дзвінків, viber — номер у Viber
  address: 'вул. Вадима Гетьмана, 1', city: 'Київ', addressHint: 'метро Шулявська', hours: '10:00–19:00, без вихідних',
  // Банер на головній. Порожньо — банер сам пише про розпродаж («Знижки до −N%»). Можна вписати свій текст, напр. 'Чорна п’ятниця: −10% на все'.
  promo: '', promoNote: '',
  // Black Friday: до цієї дати (включно, за київським часом) банер чорний з написом «Black Friday», після — знову звичайний «Розпродаж техніки».
  blackFridayUntil: '2026-11-30',
  // Новорічне оформлення: гірлянда вгорі, легкий сніг, шапка Діда Мороза на лого, новорічний слайд банера.
  // Діє з from до until включно (за київським часом). Перевірити будь-коли: ?ny=1, вимкнути: ?ny=0. Вимкнути зовсім: newYear: null.
  newYear: {from: '2026-12-06', until: '2027-01-14'},
  // Картка «Викупимо або вивеземо вашу стару техніку» на головній. false — сховати.
  buyback: true,
  // Знижка за код із сайту: клієнт називає код у Telegram/Viber або на касі — так видно, що продаж прийшов із сайту.
  // code — сам код, codeOff — знижка в гривнях. code: '' — вимкнути.
  // Показуємо картку-купон на головній і купон у кожному товарі.
  code: 'САЙТ200', codeOff: 200,
  // Новорічний код: з from до until включно (за київським часом) замість звичайного коду діє цей — знижка pct% (крім розпродажу).
  // style: 'a' — слайд у банері на головній; 'b' — ще й смужка над шапкою на всіх сторінках. Перевірити: ?nyp=a|b, вимкнути: ?nyp=0 або nyCode: null.
  nyCode: {code: 'НОВИЙРІК', pct: 10, from: '2026-12-13', until: '2026-12-31', style: 'b'},
};
(() => {
  const q = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('nyp'), c = SHOP.nyCode;
  const t = new Intl.DateTimeFormat('en-CA', {timeZone: 'Europe/Kyiv'}).format(new Date());
  const style = q ? (q === '0' ? '' : q) : c && t >= c.from && t <= c.until ? c.style || 'a' : '';
  if (c && style) Object.assign(SHOP, {code: c.code, codePct: c.pct, nyStyle: style});
})();
SHOP.mapUrl = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(SHOP.address + ', ' + SHOP.city);

// Категорії сайту. Канал Telegram → категорія; пральні/сушильні та холодильники/морозильні
// розділяємо за текстом допису (kw); terms — слова для пошуку.
const CATS = [
  // ch: канали, з яких категорія береться цілком; kw: як упізнати її за текстом допису (усередині змішаного каналу та в каналі знижок).
  {id:'washers', one:'Пральна машина', name:'Пральні машини', short:'Пральні', ch:'pralni_sushylni_mashyny', kw:/пральн|прально|\d{3,4}\s*об/i, terms:['пралка','пральна','стиралка','стиральная']},
  {id:'dryers', one:'Сушильна машина', name:'Сушильні машини', short:'Сушильні', kw:/^(?![\s\S]*(?:прально|завантаження прання))[\s\S]*(?:сушильн|сушарк|сушка|теплов\S* насос|dryer|trockner)/i, terms:['сушка','сушильна','сушильная']},
  {id:'fridges', one:'Холодильник', name:'Холодильники', short:'Холодильники', ch:'holodylnyky_ta_morozylni_kamery', kw:/холодильн|side.by.side|винн[аі] шаф/i, terms:['холодильник']},
  {id:'freezers', one:'Морозильна камера', name:'Морозильні камери', short:'Морозильні', ch:'morozylni_kamery', kw:/морозил|freezer|gefrier/i, terms:['морозилка','морозильна','морозильник']},
  {id:'dishwashers', one:'Посудомийна машина', name:'Посудомийні машини', short:'Посудомийні', ch:'posudomyini_mashyny', kw:/посудомий|комплект/i, terms:['посудомийка','посудомойка','посудомийна']},
  {id:'hobs', one:'Варильна поверхня', name:'Варильні поверхні', short:'Варильні', kw:/варильн/i, terms:['варильна поверхня','варочна','індукційна','конфорки']},
  {id:'stoves', one:'Плита', name:'Плити', short:'Плити', ch:'plyty_gas_electro', kw:/плит/i, terms:['плита','газова','електроплита']},
  {id:'ovens', one:'Духова шафа', name:'Духові шафи', short:'Духові', ch:'duhovi_shafy_varylni_poverhni', kw:/духов/i, terms:['духовка','духова шафа','духовий']},
  {id:'micro', one:'Мікрохвильова піч', name:'Мікрохвильові печі', short:'Мікрохвильовки', kw:/мікрохвил|свч|microwave/i, terms:['мікрохвильовка','микроволновка','свч']},
  {id:'hoods', one:'Витяжка', name:'Витяжки', short:'Витяжки', ch:'vytiazhky', kw:/витяжк|м³|м3/i, terms:['витяжка','вытяжка']},
  {id:'coffee', one:'Кавомашина', name:'Кавомашини', short:'Кавомашини', ch:'kavomashyny', kw:/кав[аио]|кофе|в зернах|еспресо/i, terms:['кавомашина','кофемашина','кава']},
  {id:'tvs', one:'Телевізор', name:'Телевізори', short:'Телевізори', ch:'smart_tv_domfort', kw:/телевіз|діагональ|дюйм|smart tv/i, terms:['телевізор','телевизор','тв','tv']},
  {id:'treadmills', one:'Бігова доріжка', name:'Бігові доріжки', short:'Бігові доріжки', ch:['sportyvni_trenagery', 'bigovi_dorizhky'], kw:/бігов/i, terms:['бігова доріжка','беговая дорожка','тренажер']},
  {id:'bikes', one:'Велотренажер', name:'Велотренажери', short:'Велотренажери', ch:'velotrenagery', kw:/велотрен/i, terms:['велотренажер','тренажер']},
  {id:'orbitreks', one:'Орбітрек', name:'Орбітреки', short:'Орбітреки', ch:'orbitreky', kw:/орбітрек|орбитрек|еліпт/i, terms:['орбітрек','орбитрек','тренажер']},
  {id:'other', name:'Інша техніка', short:'Інше', terms:[]},  // окремо не показуємо: такі товари видно в «Усі»
  {id:'sale', name:'Розпродаж', short:'Розпродаж', terms:['розпродаж','знижка','акція','уцінка']},  // не категорія товару, а добірка: усе зі старою ціною
];
const CAT = Object.fromEntries(CATS.map(c => [c.id, c]));
// Адреси статичних сторінок розділів для Google (генерує scripts/seo.mjs, там такий самий список).
const SLUG = {washers:'pralni-mashyny', dryers:'sushylni-mashyny', fridges:'kholodylnyky', freezers:'morozylni-kamery', dishwashers:'posudomyini-mashyny', hobs:'varylni-poverkhni', stoves:'plyty', ovens:'dukhovi-shafy', micro:'mikrokhvylovi-pechi', hoods:'vytiazhky', coffee:'kavomashyny', tvs:'televizory', treadmills:'bigovi-dorizhky', bikes:'velotrenazhery', orbitreks:'orbitreky', sale:'rozprodazh'};
// Назва товару. Коли в дописі лише бренд, без моделі, додаємо вид техніки: «Морозильна камера Siemens», а не просто «Siemens».
const kindOf = p => p.model ? '' : p.washdry ? 'Прально-сушильна машина' : CAT[p.cat]?.one || '';
const nameOf = p => [kindOf(p), p.brand, p.model].filter(Boolean).join(' ');
const TGICON = '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M21.4 4.2 2.9 11.3c-1.1.4-1.1 1.1-.2 1.4l4.7 1.5 1.8 5.6c.2.6.4.8.9.8.4 0 .6-.2.9-.5l2.3-2.2 4.7 3.5c.9.5 1.5.2 1.7-.8l3.1-14.6c.3-1.3-.5-1.9-1.4-1.6zM9.6 14.4l8.6-5.4c.4-.3.8-.1.5.2l-7.1 6.4-.3 3.2z"/></svg>';
const VBICON = '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.8c5 0 8.6 2.4 8.6 8.2s-3.6 8-8.6 8c-.9 0-1.8-.1-2.6-.3L6 21v-3.2C4.2 16.4 3.4 14.2 3.4 11 3.4 5.2 7 2.8 12 2.8z"/><path d="M9.2 7.6c.4-.2.8 0 1 .4l.6 1.3c.1.3 0 .6-.2.8l-.4.4c.4 1 1.3 1.9 2.3 2.3l.4-.4c.2-.2.5-.3.8-.2l1.3.6c.4.2.6.6.4 1-.4 1-1.4 1.5-2.4 1.1-2.2-.8-3.9-2.5-4.7-4.7-.4-1 .1-2 .9-2.6z" fill="currentColor" stroke="none"/></svg>';
const CARTICON = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h2.2l2.3 11h10.8l2-8H6.4"/><circle cx="9.5" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/></svg>';
const SALEICON = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3.5 12.6V4.5a1 1 0 0 1 1-1h8.1l8 8a1.4 1.4 0 0 1 0 2l-6.6 6.6a1.4 1.4 0 0 1-2 0z"/><circle cx="8.5" cy="8.5" r="1.6"/></svg>';
// Групи для розгорнутого списку категорій.
const GROUPS = [
  ['Прання і сушіння', ['washers', 'dryers']],
  ['Кухня', ['fridges', 'freezers', 'dishwashers', 'stoves', 'ovens', 'hobs', 'hoods', 'micro', 'coffee']],
  ['Спорт', ['treadmills', 'orbitreks', 'bikes']],
  ['Телевізори', ['tvs']],
];
// Підкатегорії: рядок під категоріями і пункти в меню «Усі категорії». Товар може бути в кількох (напр. No Frost і низький).
const SUBS = {
  washers: [['front', 'Фронтальні', p => p.load === 'front'], ['top', 'Вертикальні', p => p.load === 'top'], ['washdry', 'Прально-сушильні', p => p.washdry]],
  fridges: [['nofrost', 'No Frost', p => p.cooling === 'No Frost'], ['drip', 'Крапельні', p => p.cooling === 'Крапельна'],
    ['low', 'Низькі, до 1 м', p => p.height < 100], ['sbs', 'Side-by-side', p => p.width >= 80]],
  freezers: [['tall', 'Високі', p => p.height >= 100], ['low', 'Низькі, до 1 м', p => p.height < 100], ['nofrost', 'No Frost', p => p.cooling === 'No Frost']],
  dryers: [['heatpump', 'Теплові', p => p.dry === 'heatpump'], ['heater', 'Тенові', p => p.dry === 'heater']],
  hobs: [['gas', 'Газові', p => p.gas], ['induction', 'Індукційні', p => !p.gas && /індукц/i.test(p.text)], ['electric', 'Електричні', p => !p.gas && !/індукц/i.test(p.text)]],
  dishwashers: [['w60', 'Повнорозмірні, 60 см', p => p.width >= 55], ['w45', 'Вузькі, 45 см', p => p.width < 55]],
  stoves: [['gas', 'Газові', p => p.stove === 'gas'], ['combi', 'Комбіновані', p => p.stove === 'combi'], ['electric', 'Електричні', p => p.stove === 'electric']],
};
const subOf = (c, id) => (SUBS[c] || []).find(x => x[0] === id);
// Канали, де разом кілька видів техніки: ці категорії відокремлюємо за текстом допису.
const MIXED = {pralni_sushylni_mashyny:['dryers'], holodylnyky_ta_morozylni_kamery:['freezers'], duhovi_shafy_varylni_poverhni:['hobs', 'micro'], sportyvni_trenagery:['bikes', 'orbitreks']};
const PRESETS = [{id:'lt8', label:'до 8 000 грн', max:8000}, {id:'8to20', label:'8 000–20 000 грн', min:8000, max:20000}, {id:'gt20', label:'від 20 000 грн', min:20000}];
const WARRANTY = [0, 1, 3, 6];
const NARROW = 45;
const ALIASES = {Bosch:['бош','босх'],Siemens:['сіменс','сименс'],Miele:['міле','миле'],AEG:['аег'],Electrolux:['електролюкс','электролюкс'],Samsung:['самсунг'],LG:['лж','елджі','элджи'],Whirlpool:['вірпул','вирпул'],Beko:['беко'],Liebherr:['лібхер','либхер'],Candy:['канді','канди'],Haier:['хаєр','хайер'],Gorenje:['гореньє','горенье'],Philips:['філіпс','филипс'],Hisense:['хайсенс','хісенс'],Smeg:['смег'],Indesit:['індезит','индезит'],Ariston:['аристон','арістон'],Xiaomi:['сяомі','ксиаоми'],Krups:['крупс'],Saeco:['саеко'],Zanussi:['занусі','занусси'],Hotpoint:['хотпоінт']};

/* ---------- іконки (сітка 48×48) ---------- */
const BOX = 'M9 5h30a2 2 0 0 1 2 2v34a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z', TALL = 'M14 3h20a2 2 0 0 1 2 2v38a2 2 0 0 1-2 2H14a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z';
const ICONS = {
  washers:[BOX,'M7 13h34M11 9h6M32 9h5M33.5 28a9.5 9.5 0 1 1-19 0a9.5 9.5 0 1 1 19 0zM19 28a5 5 0 0 1 5-5'],
  dryers:[BOX,'M7 13h34M11 9h10M33 9h4M33.5 28a9.5 9.5 0 1 1-19 0a9.5 9.5 0 1 1 19 0zM19.5 26.5c1.5-1.2 3-1.2 4.5 0s3 1.2 4.5 0M19.5 30.5c1.5-1.2 3-1.2 4.5 0s3 1.2 4.5 0'],
  fridges:[TALL,'M12 17h24M16 8v5M16 21v8'],
  freezers:[TALL,'M12 15h24M12 26h24M12 36h24M21 9h6M21 20.5h6M21 31h6M21 40.5h6'],
  dishwashers:[BOX,'M7 12h34M11 8.5h4M30 8.5h7M18 17h12M7 38h34'],
  stoves:['M9 12h30a2 2 0 0 1 2 2v27a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V14a2 2 0 0 1 2-2z','M7 19h34M12 9.5h8M28 9.5h8M12 15.5h.01M18 15.5h.01M30 15.5h.01M36 15.5h.01M13 23h22a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H13a1 1 0 0 1-1-1V24a1 1 0 0 1 1-1zM17 26.5h14'],
  ovens:[BOX,'M7 13h34M12 9h.01M17 9h.01M30 9h6M13 18h22a1 1 0 0 1 1 1v17a1 1 0 0 1-1 1H13a1 1 0 0 1-1-1V19a1 1 0 0 1 1-1zM17 22h14'],
  hoods:['M18 6h12v13l12 9v6H6v-6l12-9z','M6 28h36M21 31h6'],
  coffee:['M12 4h24a2 2 0 0 1 2 2v36a2 2 0 0 1-2 2H12a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z','M10 13h28M15 8.5h6M30 8.5h3M20 19v5M28 19v5M17 28h14v7a3 3 0 0 1-3 3h-8a3 3 0 0 1-3-3zM10 40h28'],
  tvs:['M6 9h36a2 2 0 0 1 2 2v22a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V11a2 2 0 0 1 2-2z','M24 35v8M14 44h20'],
  hobs:[BOX,'M21 17a5 5 0 1 1-10 0a5 5 0 1 1 10 0zM36 17a4 4 0 1 1-8 0a4 4 0 1 1 8 0zM20 32a4 4 0 1 1-8 0a4 4 0 1 1 8 0zM37 32a5 5 0 1 1-10 0a5 5 0 1 1 10 0z'],
  micro:['M5 10h38a2 2 0 0 1 2 2v24a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V12a2 2 0 0 1 2-2z','M9 15h23v18H9zM38 15v5M38 26h.01M38 30h.01M8 38v3M40 38v3'],
  treadmills:['M5 41h37l2-4H7z','M39 37L34 12M29 11h9M35 19h-9M10 41v3M38 41v3'],
  bikes:['M8 42h32','M18 42l4-24M15 17h10M22 30h11M41 32a7 7 0 1 1-14 0a7 7 0 1 1 14 0zM34 25l-4-13M27 11h7'],
  orbitreks:['M5 42h38','M34 35a10 4 0 1 1-20 0a10 4 0 1 1 20 0zM38 42V9M38 9l-6-3M18 33l8-21M23 11l6-2'],
  other:['M17 4v10M31 4v10M12 14h24v8a12 12 0 0 1-24 0z','M24 34v10M20 22h8'],
};
const icon = (c, s = 20) => { const [b, d] = ICONS[c] || [BOX, '']; return `<svg width="${s}" height="${s}" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="${b}"/><path d="${d}"/></svg>`; };
const illustration = (c, label) => { const [b, d] = ICONS[c] || [BOX, '']; const k = 1.9;
  return `<svg viewBox="0 0 120 150" preserveAspectRatio="xMidYMax slice" role="img" aria-label="${esc(label)}"><rect width="120" height="150" fill="#E3E6EA"/><rect y="104" width="120" height="46" fill="#3A3F45"/><rect y="100" width="120" height="4" fill="#24272B"/><path d="M0 126h120M38 104L28 150M82 104l10 46" stroke="#fff" stroke-opacity=".06" stroke-width=".6"/><ellipse cx="60" cy="132.5" rx="38" ry="2.8" fill="#000" opacity=".35"/><g transform="translate(${60 - 24 * k} ${132 - 45 * k}) scale(${k})" stroke="#24272B" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"><path d="${b}" fill="#fff"/><path d="${d}" fill="none"/></g></svg>`; };
const X = s => `<svg width="${s}" height="${s}" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 4l8 8M12 4l-8 8"/></svg>`;
const ARROW = d => `<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${d === 'l' ? 'M11 4L6 9l5 5' : 'M7 4l5 5-5 5'}"/></svg>`;

/* ---------- утиліти ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const NF = new Intl.NumberFormat('uk-UA');
const money = n => NF.format(n).replace(/\s/g, ' ');
const plural = (n, a, b, c) => { const d = Math.abs(n) % 100, f = d % 10; return d > 10 && d < 20 ? c : f > 1 && f < 5 ? b : f === 1 ? a : c; };
const goods = n => `${n} ${plural(n, 'товар', 'товари', 'товарів')}`;
const num = s => { const n = parseFloat(String(s).replace(',', '.')); return isNaN(n) ? undefined : n; };
const TR = {а:'a',б:'b',в:'v',г:'g',ґ:'g',д:'d',е:'e',є:'ye',ж:'zh',з:'z',и:'i',і:'i',ї:'i',й:'y',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'h',ц:'ts',ч:'ch',ш:'sh',щ:'sch',ь:'',ъ:'',ы:'y',э:'e',ю:'yu',я:'ya',ё:'yo',"'":'','’':''};
const translit = s => s.split('').map(c => TR[c] ?? c).join('');
const flat = s => s.toLowerCase().replace(/[\s\-_./]/g, '');
let toastT;
const toast = t => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 3200); };
async function copyText(t) {
  try { await navigator.clipboard.writeText(t); return true; }
  catch { const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.append(a); a.select(); const ok = document.execCommand('copy'); a.remove(); return ok; }
}

/* ---------- розбір допису з Telegram ---------- */
const SKIP = /^(?:№|ID\b|ID[:\s#]*\d)|ціна|грн|знижка|^(?:new|сток|ctok|stock|розпродаж|мхп|mxп|mxp)$/i, CYR = /[а-яіїєґ]/;
const bare = l => l.replace(/^[^\p{L}\p{N}№]+|[^\p{L}\p{N})\]/+.-]+$/gu, '').trim();
const titleCase = b => /^[A-Z]{4,}$/.test(b) ? b[0] + b.slice(1).toLowerCase() : b;

function brandModel(text) {
  const lines = text.split('\n').map(bare).filter(Boolean);
  // Назва — перший рядок, що починається латиницею. Перед нею бувають позначки й вид техніки
  // («Під вбудову», «Медичний», «Бігова доріжка», «Орбітрек ProForm 320»): їх пропускаємо або відрізаємо.
  let i = -1, name = '';
  for (let j = 0, seen = 0; j < lines.length && seen < 5; j++) {
    if (SKIP.test(lines[j])) continue;
    seen++;
    const l = lines[j].replace(/\s+/g, ' ').replace(/^(?:[а-яіїєґʼ'’-]+ )+(?=[A-Za-z])/i, '');
    if (/^[A-Za-z]/.test(l)) { i = j; name = l; break; }
  }
  if (i < 0) return ['', ''];
  // Рядок-код перед назвою («SPT188NSH», потім «HouseFit HT-9200HP»): беремо наступну назву, якщо вона є.
  if (/^\S*\d\S*$/.test(name)) { const [b2, m2] = brandModel(lines.slice(i + 1).join('\n')); if (b2 && !/\d/.test(b2)) return [b2, m2]; }
  let [brand, ...rest] = name.split(' '), model = rest.join(' ');
  const nx = lines[i + 1];
  if (nx && /\d/.test(nx) && !CYR.test(nx) && nx.length <= 40) model = (model + ' ' + nx).trim();
  return [brand, model];
}

// Дописи з каналу знижок часто без назви виду техніки: впізнаємо за характеристиками.
function byFeatures(t) {
  if (/система\s+охолодження|крапельн|no\s?frost/i.test(t)) return CAT.fridges;
  if (/автопідпал|газ-контроль|під балон|склокераміка|інфрачервон/i.test(t)) return CAT.stoves;
  if (/гриль|конвекц|конвенц/i.test(t)) return CAT.ovens;
  if (/індукц/i.test(t)) return CAT.hobs;
}
// Вертикальна пральна: так написано в описі, відома серія моделі, або габарити «40–46 см завширшки, 80+ заввишки»
// (фронтальні не бувають вужчими за ~50 см; продавці пишуть «Ширина 40 см Глибина 60 см»).
const TOPMODEL = /^(?:EWT|EW\dT|TDLR|TDLX|WITP|BTW|ITW|ZWQ|ZWY|ARTF|AWE\s?6|AWE\s?5|WOT|WOR|L\dTB|LTX|CST|TF\d|WT\d|WVT)/i;
function loadType(low, model, width, height) {
  if (/вертикальн|верхн\S* завантаж|завантаження зверху|top.?load|toplader/.test(low)) return 'top';
  if (/фронтальн/.test(low)) return 'front';
  if (TOPMODEL.test(model) || (width && width <= 46 && (!height || height >= 80))) return 'top';
  return 'front';
}
// Дублі брендів: кирилиця замість латиниці («Аmica»), описки, модель злиплась з брендом.
const LOOKALIKE = {'Ј':'J','ј':'j','а':'a','е':'e','о':'o','р':'p','с':'c','х':'x','і':'i','к':'k','м':'m','т':'t','в':'b','н':'h','А':'A','Е':'E','О':'O','Р':'P','С':'C','Х':'X','І':'I','К':'K','М':'M','Т':'T','В':'B','Н':'H'};
const BRANDFIX = {cndy:'Candy', evermed:'Evermed', fitlogic:'FitLogic', grindig:'Grundig', 'grünhelm':'Grunhelm', indeit:'Indesit', libherr:'Liebherr',
  'pro-form':'ProForm', proform:'ProForm', zaanussi:'Zanussi', phillips:'Philips', technogym:'Technogym', ikea:'IKEA'};
const MODELBRAND = [[/^EW\d/i, 'Electrolux'], [/^DHQA/i, 'Hisense']];
function fixBrand(brand, model) {
  if (/[a-z]/i.test(brand)) brand = brand.replace(/[а-яіА-ЯІ]/g, c => LOOKALIKE[c] || c);
  const glued = brand.match(/^(Hisense|Samsung|Bosch|Gorenje|Electrolux)([A-Z]{2,}\d.*)$/i);  // «HisenseDHQA903VT»
  if (glued) [brand, model] = [glued[1], model || glued[2]];
  brand = BRANDFIX[brand.toLowerCase()] || brand;
  // Модель: кирилиця замість латиниці («С138G.016», «ЕС777Е») — інакше пошук латиницею не знаходить. Справжні кириличні коди (КШД) не чіпаємо.
  const lat = model.replace(/[а-яіјА-ЯІЈ]/g, c => LOOKALIKE[c] || c);
  if (/\d/.test(model) && !/[а-яіїєґА-ЯІЇЄҐ]/.test(lat)) model = lat;
  model = model.replace(/^[^\p{L}\p{N}]+/u, '').replace(/(\d)(Index\d)/, '$1 $2');  // «/ EFTERSMAK», «CP40560Index21E»
  if (/\d/.test(brand) && !model) { const mb = MODELBRAND.find(([re]) => re.test(brand)); if (mb) [brand, model] = [mb[1], brand]; }  // у полі бренду — модель
  return [brand, model];
}
// Решта характеристик з допису, яких немає в окремих полях: таблиця «Характеристики» на картці товару.
// Беремо лише те, що реально написано в дописі; [назва, значення].
const COUNTRY = {TR:'Туреччина', DE:'Німеччина', PL:'Польща', IT:'Італія', CN:'Китай', SI:'Словенія', CZ:'Чехія', ES:'Іспанія', FR:'Франція', SE:'Швеція', UA:'Україна', RS:'Сербія', HU:'Угорщина', SK:'Словаччина', AT:'Австрія'};
function featsOf(t, low, cat) {
  const F = [], g = re => (t.match(re) || [])[1], up = s => s && s[0].toUpperCase() + s.slice(1);
  const has = (re, name, yes = 'Є') => re.test(low) && F.push([name, yes]);
  const flag = (re, name) => { const m = low.match(re); if (m) F.push([name, /^(?:є|так)$/.test(m[1]) ? 'Є' : 'Немає']); };
  // Плити, духові, варильні, мікрохвильовки
  flag(/конве[кн]ц\S*[\s:-]*(є|так|немає|нема|ні)(?![а-яіїє])/, 'Конвекція');
  flag(/гриль(?:\s+(?:електр|газ)\S*)?[\s:-]*(є|так|немає|нема|ні)(?![а-яіїє])/, 'Гриль');
  flag(/а\S{0,2}опідпал\S*[\s:-]*(є|так|немає|нема|ні)(?![а-яіїє])/, 'Автопідпал');
  flag(/газ\s*-?\s*контроль[\s:-]*(є|так|немає|нема|ні)(?![а-яіїє])/, 'Газ-контроль');
  if (cat === 'stoves' || cat === 'hobs' || cat === 'ovens') {
    const top = [/склокерам/.test(low) && 'склокераміка', cat !== 'hobs' && /індукц/.test(low) && 'індукція', /інфрачерв/.test(low) && 'інфрачервоне нагрівання',
      /чавунн\S* решітк/.test(low) && 'чавунні решітки', /турбоко[мн]форк/.test(low) && 'турбоконфорка'].filter(Boolean);
    if (top.length) F.push(['Поверхня', up(top.join(', '))]);
  }
  // Тренажери
  const lt = g(/тип(?:\s+навантаження)?[\s:]+([а-яіїє]*(?:магн|маніт|гідравл|механ)[а-яіїє]*)/i);
  if (lt && cat !== 'treadmills') F.push(['Тип навантаження', /електр/i.test(lt) ? 'Електромагнітний' : /гідр/i.test(lt) ? 'Гідравлічний' : /механ/i.test(lt) ? 'Механічний' : 'Магнітний']);
  const lv = g(/(\d{1,2})\s*рів\S*\s+навантаж/i); lv && F.push(['Рівнів навантаження', lv]);
  const fw = g(/маховик\S*\D{0,5}(\d{1,2}(?:[.,]\d)?)\s*кг/i); fw && F.push(['Вага маховика', `${fw.replace(',', '.')} кг`]);
  const st = g(/довжин\S* кроку\D{0,5}(\d{2}(?:\s*[-–]\s*\d{2})?)\s*см/i); st && F.push(['Довжина кроку', `${st.replace(/\s/g, '')} см`]);
  const tt = g(/тип доріжки\s+([а-яіїє]+)/i); tt && F.push(['Тип доріжки', up(tt.toLowerCase())]);
  const sp = g(/швидкість\D{0,5}(\d{1,2}(?:[.,]\d)?)\s*км/i); sp && F.push(['Макс. швидкість', `${sp} км/год`]);
  const ang = g(/(?:кут\S* нахилу|регул\S* кут\S*(?: нахилу)?)[\s:]+([^\n]+)/i);
  if (ang) F.push(['Кут нахилу', up(ang.trim().replace(/\s+/g, ' ').replace(/\s*до\s+(\d+)\s*$/, ' до $1°'))]);
  const belt = t.match(/полотн\S*\D{0,5}(\d{2,3})\s*[xх×*]\s*(\d{2,3})/i);
  if (belt) { const [a, b] = [+belt[1], +belt[2]].sort((x, y) => y - x); F.push(['Бігове полотно', `${a}×${b} см`]); }
  const mu = g(/вага користувача\D{0,5}(\d{2,3})/i); mu && F.push(['Макс. вага користувача', `до ${mu} кг`]);
  // Телевізори
  const mx = g(/тип матриці[\s:]+([^\s,]+)/i); mx && F.push(['Тип матриці', mx.toUpperCase()]);
  if (cat === 'tvs') { /smart\s*(?:tv)?\s*не працює/i.test(t) ? F.push(['Smart TV', 'Не працює']) : has(/smart\s*tv/, 'Smart TV'); has(/без пульта/, 'Комплектація', 'Без пульта'); }
  // Кавомашини, витяжки
  const ct = cat === 'coffee' && (g(/тип[\s:]+([^\n]+)/i) || (/зернов\S* кав/.test(low) && 'в зернах'));
  ct && F.push(['Тип кави', up(ct.trim().replace(/\s+/g, ' ').replace(/[.;]+$/, '').toLowerCase())]);
  flag(/регулювання помолу[\s:-]*(є|так|немає|нема|ні)(?![а-яіїє])/, 'Регулювання помолу');
  has(/дві чашки/, 'Дві чашки за раз'); has(/підігрів чашок/, 'Підігрів чашок');
  const air = g(/(\d{3,4})\s*м[³3]/i); air && F.push(['Продуктивність', `до ${air} м³/год`]);
  // Загальне
  has(/під вбудову|вбудован/, 'Вбудовування', 'Під вбудову');
  has(/медичн/, 'Призначення', 'Медична');
  const yr = g(/(?:дата|рік)\s+(?:виробництва|виготовлення)\D{0,5}(\d{4})/i); yr && F.push(['Рік виготовлення', yr]);
  const made = t.match(/виготовлено в\s*((?:[\u{1F1E6}-\u{1F1FF}]{2})|[А-ЯІЇЄ][а-яіїє]+)/iu);
  if (made) { const f = made[1], code = /^[\u{1F1E6}-\u{1F1FF}]/u.test(f) ? [...f].map(c => String.fromCharCode(c.codePointAt(0) - 0x1F1E6 + 65)).join('') : ''; F.push(['Виробництво', code ? COUNTRY[code] || code : f]); }
  return F;
}
// Описки з дописів: виправляємо текст, який показуємо на картці й на сторінках товарів (розбір нижче розуміє обидва варіанти).
const TYPOS = {глиьина: 'глибина', шириша: 'ширина', виста: 'висота', крпальна: 'крапельна', крапелна: 'крапельна', капельна: 'крапельна',
  хохолодження: 'охолодження', електроманітний: 'електромагнітний', електромагнійти: 'електромагнітний', манітний: 'магнітний', авопідпал: 'автопідпал',
  комфорки: 'конфорки', турбокомфорка: 'турбоконфорка', чугунні: 'чавунні', конвенція: 'конвекція', капучінатор: 'капучинатор', цеігетьмана: 'Гетьмана'};
const tidy = t => t
  .replace(/(?<=[а-яіїєґ])i/gi, c => c === 'i' ? 'і' : 'І')                 // «місяцi» з латинською i
  .replace(/(\d\s*)ф?[cс]м(?![a-zа-яіїєґ])/gi, '$1см')                    // «53 cм» (латинська c), «52 фсм»
  .replace(/[а-яіїєґ]+/gi, w => { const r = TYPOS[w.toLowerCase()]; return !r ? w : w[0] === w[0].toLowerCase() && r[0] === r[0].toLowerCase() ? r : r[0].toUpperCase() + r.slice(1); });
function parse(p) {
  const t = tidy(p.text || ''), low = t.toLowerCase();
  if (!/\bID[:\s#]*\d{4,}/i.test(t) && !p.price) return null;          // реклама, «як нас знайти»
  if (/продано|sold out/i.test(t)) return null;
  let brand = p.brand || '', model = p.model || '';
  // Старий парсер клав у бренд «ID110274», «8423», позначки «СТОК»/«МХП» або код («SPT188NSH»): беремо назву з тексту.
  if (!/\p{L}/u.test(brand) || /^(?:ID|№)\d|ціна/i.test(brand) || /^(?:сток|ctok|stock|мхп|mxп|mxp|new)$/i.test(brand) || (/\d/.test(brand) && !model)) { const bm = brandModel(t); if (bm[0]) [brand, model] = bm; }  // старий парсер: «ID110274», «8423»
  brand = titleCase(brand); model = model.trim();
  [brand, model] = fixBrand(brand, model);
  // Категорія: за каналом; у змішаному каналі й у каналі знижок — за назвою джерела пересилання та текстом.
  const own = CATS.filter(c => [].concat(c.ch || []).includes(p.channel)), kw = x => x && CATS.find(c => c.kw && c.kw.test(x));
  let cat = (MIXED[p.channel] || []).map(id => CAT[id]).find(c => c.kw.test(t)) || own[0] || kw(p.from) || kw(t) || byFeatures(t) || CAT.other;
  // Одиниці пишуть як завгодно: «см», «cм» (латинська c), «cm», описка «фсм», або без одиниць у кінці рядка («Глибина 51»).
  const UNIT = '\\s*(?:ф?[сc][мm]|(?=[^\\S\\n]*(?:\\n|$)))';
  const cm = w => { const m = t.match(new RegExp(w + '[^\\d\\n]{0,14}?(\\d{2,3}(?:[.,]\\d)?)[.,]?' + UNIT, 'i')); return m ? num(m[1]) : undefined; };
  // Плюс описки й скорочення з реальних дописів: «Виста», «Шириша», «Глиьина», «Глиб.».
  let height = cm('(?:висота|виста|вис\\.)'), width = cm('(?:ширина|шириша|шир\\.)'), depth = cm('(?:глибина|глиьина|глиб\\.?)');
  // Описка «Ширина» двічі (ID110458: «Висота 177 / Ширина 91 / Ширина 75»): друга «ширина» після висоти й ширини — це глибина.
  if (depth == null && height != null) { const ws = [...t.matchAll(new RegExp('(?:ширина|шириша|шир\\.)[^\\d\\n]{0,14}?(\\d{2,3}(?:[.,]\\d)?)[.,]?' + UNIT, 'gi'))]; if (ws.length === 2) depth = num(ws[1][1]); }
  const dims = t.replace(/^.*полотн.*$/gim, '').match(/(\d{2,3})\s*[xх×*]\s*(\d{2,3})(?:\s*[xх×*]\s*(\d{2,3}))?\s*(?:см|cm)/i);
  if (dims && height == null) [height, width, depth] = [num(dims[1]), num(dims[2]), dims[3] ? num(dims[3]) : undefined];
  if (cat.id === 'ovens' && height && height < 40) cat = CAT.micro;  // мікрохвильовки приходять з каналу духових: висота 25–32 см
  // Варильні поверхні теж приходять з каналу духових і пишуться без висоти: лише «Ширина … Глибина 51–52 см».
  if (cat.id === 'ovens' && height >= 80) cat = CAT.stoves;  // окремостояча плита 85 см у каналі духових
  if (cat.id === 'freezers' && /холодильн\S* камер/.test(low)) cat = CAT.fridges;  // «Холодильна камера … Морозильна камера» — двокамерний холодильник
  if ((cat.id === 'ovens' || cat.id === 'other') && height == null && (depth >= 40 && depth <= 58 || /газ-?\s?контроль|автопідпал|індукц|інфрачерв|склокерам|конфорк|блини/.test(low))) cat = CAT.hobs;
  const rpm = (t.match(/(\d{3,4})\s*(?:об|rpm)/i) || [])[1];
  // Сушильні Bosch/Electrolux приходять з каналу пральних з підписом лише «Тенова»: без віджиму й зі «сушильною» серією моделі — це сушильна.
  if (cat.id === 'washers' && !rpm && !/прально|завантаження\s+(?:прання|суш)/.test(low) && (/(?:^|\n)\s*тенов|теплов\S* насос/.test(low) || /^(?:WT[A-Z]|EW\dH|DV\d|DHQA)/i.test(model))) cat = CAT.dryers;
  // Кілограми — завантаження лише в пральних і сушильних (у тренажерах «кг» — це вага користувача чи маховика).
  const kg = (cat.id === 'washers' || cat.id === 'dryers') ? (t.match(/(\d+(?:[.,]\d)?)\s*кг/i) || [])[1] : undefined;
  const wl = t.split('\n').find(l => /гаранті/i.test(l)) || '';
  const wm = wl.match(/(\d+)\s*(міс|день|дні|днів|рік|роки|років)/i);
  const wu = wm && wm[2].toLowerCase(), wn = wm && +wm[1];
  const warrantyText = wm ? `${wn} ${wu.startsWith('міс') ? plural(wn, 'місяць', 'місяці', 'місяців') : wu.startsWith('д') ? plural(wn, 'день', 'дні', 'днів') : plural(wn, 'рік', 'роки', 'років')}` : '';
  const warrantyMonths = wm ? (/міс/i.test(wm[2]) ? +wm[1] : /рік|рок/i.test(wm[2]) ? +wm[1] * 12 : +wm[1] / 30) : 0;
  const isNew = /(^|\n)[^\wа-яіїє\n]*(?:new|нова|новий|нове)[^\wа-яіїє\n]*(?=\n|$)/i.test(t) || /в упаковці|в плівці|нова техніка/i.test(t);
  const reserved = /(^|[^а-яіїє])(?:бронь|заброньован|резерв)/i.test(t);
  // «Ціна 9999 грн / Нова ціна 7999 грн» → показуємо нову ціну і закреслену стару.
  let price = p.price, oldPrice;
  // Буває «Нова ціна 29999 / Нова ціна 26 499»: діє остання нова ціна.
  const novas = [...t.matchAll(/нова\s+ціна[:\s-]*(\d[\d \u00a0]*)\s*грн/gi)].map(m => +m[1].replace(/\D/g, ''));
  const nova = novas[novas.length - 1], first = Math.max(...[...t.matchAll(/ціна[:\s-]*(\d[\d \u00a0]*)\s*грн/gi)].map(m => +m[1].replace(/\D/g, '')), 0) || undefined;
  if (nova) { price = nova; if (first > nova) oldPrice = first; }
  const diag = (t.match(/діагональ\D{0,5}(\d{2,3})/i) || [])[1], sets = (t.match(/(\d{1,2})(?:-?ти)?\s*комплект/i) || [])[1];
  const cooling = /no ?frost/i.test(t) ? 'No Frost' : /к[ра]{1,3}п[аеі]?л\S*н/i.test(t) ? 'Крапельна' : /компресорн/i.test(t) ? 'Компресорна' : '';
  const chips = [];
  // Сушильні: тип (як підкатегорії в меню) — першим чипом на картці.
  const dry = cat.id !== 'dryers' ? '' : /теплов\S* насос|heat ?pump|wärmepumpe/.test(low) ? 'heatpump' : /(?:^|[^а-яіїє])тен(?:ов|ом|\b|[^а-яіїє])|конденсац|вентиляц|витяжн/.test(low) ? 'heater' : '';
  if (dry) chips.push(dry === 'heatpump' ? 'Тепловий' : 'Теновий');
  if (cat.id === 'washers' || cat.id === 'dryers') { kg && chips.push(`${kg.replace(',', '.')} кг`); rpm && chips.push(`${rpm} об`); }
  if (cooling) chips.push(cooling);
  if (sets) chips.push(`${sets} компл.`);
  if (diag) chips.push(`${diag}″`);
  if (height && width) chips.push(`${height}×${width}${depth ? '×' + depth : ''} см`);
  for (const c of p.chips || []) if (chips.length < 3 && !chips.some(x => x.split(' ')[0] === c.split(' ')[0]) && !/см$/.test(c)) chips.push(c);
  return {
    id: String(p.pid || p.id), key: p.id, cat: cat.id, brand, model, price, oldPrice,
    photos: [...new Set([...(p.images || []), ...(p.extra || [])])], date: p.date || '', url: p.url, text: t,  // extra — фото з теми «Запит фото» за ID
    washdry: cat.id === 'washers' && /прально.?сушильн|завантаження\s+суш/i.test(t),  // прально-сушильна: підкатегорія в «Пральних»
    isNew, reserved, warrantyText, warrantyMonths, dkg: num((t.match(/(\d+(?:[.,]\d)?)\s*кг\s+завантаження\s+суш/i) || [])[1] || ''), height, width, depth, feats: featsOf(t, low, cat.id),
    kg: kg ? num(kg) : undefined, rpm, cooling, diag, sets, chips: chips.slice(0, 3),
    load: cat.id === 'washers' ? loadType(low, model, width, height) : '',
    gas: (cat.id === 'stoves' || cat.id === 'hobs') && /газ|підпал/.test(low),
    // Плити: газова конфорка + електродуховка = комбінована. У дописах так прямо не пишуть, але конвекція («Конвекція є»),
    // електрогриль чи електроконфорка бувають лише з електрикою.
    stove: cat.id !== 'stoves' ? '' : !/газ|підпал/.test(low) ? 'electric'
      : /комбінов|гриль\s+електр|конфорка\s*-?\s*електр|конве[кн]ц\S*\s+(?:є|так)/.test(low) ? 'combi' : 'gas',
    // Сушильні: з тепловим насосом або тенові (конденсаційні/вентиляційні з ТЕНом). Без жодної згадки — не відносимо нікуди.
    dry,
  };
}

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

