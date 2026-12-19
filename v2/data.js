// Дані магазину: розбір дописів із Telegram (products.json) у товари. Написано з нуля, грудень 2026.

export const SHOP = {
  phone: '380962771101', viber: '380962771101', tg: 'domforttop',
  address: ['вул. Вадима Гетьмана, 1', 'ул. Вадима Гетьмана, 1'], city: ['Київ', 'Киев'], metro: ['метро Шулявська', 'метро Шулявская'],
  hours: '10:00–19:00', code: 'НОВИЙРІК', codePct: 10, codeUntil: '2026-12-31',
};

// Категорії: id, назва uk/ru, однина uk/ru, іконка (шлях SVG 24×24).
export const CATS = [
  ['fridges', 'Холодильники', 'Холодильники', 'Холодильник', 'Холодильник', 'M7 2.5h10a1.5 1.5 0 0 1 1.5 1.5v16a1.5 1.5 0 0 1-1.5 1.5H7A1.5 1.5 0 0 1 5.5 20V4A1.5 1.5 0 0 1 7 2.5zM5.5 9.5h13M8.5 5.5v2M8.5 12.5v3'],
  ['washers', 'Пральні', 'Стиральные', 'Пральна машина', 'Стиральная машина', 'M5.5 2.5h13a1.5 1.5 0 0 1 1.5 1.5v16a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 20V4a1.5 1.5 0 0 1 1.5-1.5zM4 7h16M7 4.8h3M12 9.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9zM10 14.5c1-1 3 1 4 0'],
  ['stoves', 'Плити', 'Плиты', 'Плита', 'Плита', 'M5.5 6.5h13A1.5 1.5 0 0 1 20 8v12a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 20V8a1.5 1.5 0 0 1 1.5-1.5zM4 10.5h16M7 3.5h3M14 3.5h3M7.5 13.5h9v5h-9z'],
  ['ovens', 'Духові', 'Духовые', 'Духова шафа', 'Духовой шкаф', 'M4.5 4h15A1.5 1.5 0 0 1 21 5.5v13a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5v-13A1.5 1.5 0 0 1 4.5 4zM3 8h18M6.5 11h11v6h-11z'],
  ['freezers', 'Морозильні', 'Морозильные', 'Морозильна камера', 'Морозильная камера', 'M12 2.5v19M3.8 7.2l16.4 9.6M3.8 16.8l16.4-9.6M9.5 3.5 12 6l2.5-2.5M9.5 20.5 12 18l2.5 2.5M3.4 10.6l3.3.8-.9 3.3M20.6 13.4l-3.3-.8.9-3.3M3.4 13.4l3.3-.8-.9-3.3M20.6 10.6l-3.3.8.9 3.3'],
  ['dryers', 'Сушильні', 'Сушильные', 'Сушильна машина', 'Сушильная машина', 'M5.5 2.5h13a1.5 1.5 0 0 1 1.5 1.5v16a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 20V4a1.5 1.5 0 0 1 1.5-1.5zM4 7h16M7 4.8h3M12 9.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9zM12 12a2 2 0 1 1 0 4 2 2 0 0 1 0-4z'],
  ['dishwashers', 'Посудомийні', 'Посудомоечные', 'Посудомийна машина', 'Посудомоечная машина', 'M5.5 2.5h13a1.5 1.5 0 0 1 1.5 1.5v16a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 20V4a1.5 1.5 0 0 1 1.5-1.5zM4 7.5h16M7 5h.01M10 5h.01M8.5 11h7'],
  ['hobs', 'Варильні', 'Варочные', 'Варильна поверхня', 'Варочная поверхность', 'M4.5 3.5h15A1.5 1.5 0 0 1 21 5v14a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 19V5a1.5 1.5 0 0 1 1.5-1.5zM8.5 6.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM15.5 6.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM8.5 13a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM15.5 13a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5z'],
  ['hoods', 'Витяжки', 'Вытяжки', 'Витяжка', 'Вытяжка', 'M10 3h4v6h-4zM4 15l3-6h10l3 6zM4 15h16v2H4z'],
  ['coffee', 'Кавомашини', 'Кофемашины', 'Кавомашина', 'Кофемашина', 'M6 3h12v5H6zM7 8v10a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2V8M10 13h4v3h-4zM6 21h12'],
  ['tv', 'Телевізори', 'Телевизоры', 'Телевізор', 'Телевизор', 'M3.5 4.5h17A1.5 1.5 0 0 1 22 6v10a1.5 1.5 0 0 1-1.5 1.5h-17A1.5 1.5 0 0 1 2 16V6a1.5 1.5 0 0 1 1.5-1.5zM8 21h8M12 17.5V21'],
  ['treadmills', 'Бігові доріжки', 'Беговые дорожки', 'Бігова доріжка', 'Беговая дорожка', 'M3 18.5h15l3-3M16 5.5l2.5 10M14.5 5.5h3.5M6 21h.01M18 21h.01'],
  ['bikes', 'Велотренажери', 'Велотренажеры', 'Велотренажер', 'Велотренажер', 'M8 17a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0zM16 5h3l-2 7M9 8h6M12 8l-4.5 9M12 8l3 9h4'],
  ['ellipticals', 'Орбітреки', 'Орбитреки', 'Орбітрек', 'Орбитрек', 'M11 15a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM7 15l8-3 5 6M15 12l1-9M13 3h5M14 21h7'],
  ['other', 'Інше', 'Другое', '', '', 'M4 7l8-4 8 4v10l-8 4-8-4zM4 7l8 4 8-4M12 11v10'],
].map(([id, uk, ru, oneUk, oneRu, icon]) => ({id, name: [uk, ru], one: [oneUk, oneRu], icon}));
export const CAT = Object.fromEntries(CATS.map(c => [c.id, c]));
export const SALE_ICON = 'M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8zM7.5 7.5h.01';

// Канал → категорія за замовчуванням; змішані канали уточнюємо за словами в дописі.
const BY_CHANNEL = {holodylnyky_ta_morozylni_kamery: 'fridges', morozylni_kamery: 'freezers', pralni_sushylni_mashyny: 'washers', plyty_gas_electro: 'stoves',
  duhovi_shafy_varylni_poverhni: 'ovens', posudomyini_mashyny: 'dishwashers', vytiazhky: 'hoods', kavomashyny: 'coffee', smart_tv_domfort: 'tv',
  bigovi_dorizhky: 'treadmills', velotrenagery: 'bikes', orbitreky: 'ellipticals'};
const WORDS = [['freezers', /морозильн\w* (камер|скрин|ларь)/], ['fridges', /холодильн/], ['dryers', /сушильн\w* машин|тепловий насос|конденсаційн/], ['washers', /пральн|оберт|об\/хв/],
  ['dishwashers', /посудомий|комплект/], ['hobs', /варильн|поверхн/], ['stoves', /плит/], ['ovens', /духов|духова/], ['hoods', /витяжк/], ['coffee', /кав|кофе/],
  ['tv', /телевіз|smart tv|діагональ|дюйм/], ['treadmills', /бігов/], ['bikes', /велотрен|маховик/], ['ellipticals', /орбітрек|еліпс/]];

const num = s => s == null ? 0 : +String(s).replace(/\s+/g, '').replace(',', '.') || 0;
const grab = (t, re) => { const m = t.match(re); return m ? num(m[1]) : 0; };

function categoryOf(p, t) {
  const low = t.toLowerCase(), ch = BY_CHANNEL[p.channel];
  if (ch === 'washers') return /тепловий насос|сушильн|конденсац/.test(low) && !/оберт|об\/хв|віджим/.test(low) ? 'dryers' : 'washers';
  if (ch === 'ovens') return /варильн|поверхн|конфорк/.test(low) && !/духов/.test(low) ? 'hobs' : grab(t, /висота\s*(\d+)/i) >= 80 ? 'stoves' : 'ovens';
  if (ch === 'fridges') return /морозильн/.test(low) && !/холодильн/.test(low) ? 'freezers' : 'fridges';
  if (ch) return ch;
  for (const [id, re] of WORDS) if (re.test(low)) return id;
  // Канал знижок: слів про тип немає — пізнаємо за характеристиками й моделлю.
  const name = `${p.brand} ${p.model}`.toUpperCase();
  if (/SAECO|DELONGHI|DE'LONGHI|JURA|MELITTA|KRUPS|PHILIPS EP|NIVONA/.test(name)) return 'coffee';
  if (/TURBOAIR|FABER|ELICA|CATA\b|PYRAMIDA|ELEYUS/.test(name)) return 'hoods';
  const tall = grab(t, /висота\D{0,4}(\d+)/i) >= 80;
  if (/гриль|конвекц|автопідпал|газ-контроль|інфрачервон/.test(low)) return tall ? 'stoves' : /гриль|конвекц/.test(low) ? 'ovens' : 'hobs';
  if (/індукц|конфорк|чугунн|склокерам/.test(low)) return 'hobs';
  if (/^SAMSUNG NK|^BOSCH D[WFH]/.test(name)) return 'hoods';
  if (/no\s*frost|крапельн|камер/.test(low) || /^(SAMSUNG|LG) R[SBLFT]|^LG G[BCS]|^BOSCH K[GIA]|^SIEMENS K[GIA]/.test(name)) return 'fridges';
  if (/^(BOSCH|SIEMENS|NEFF) [HBC][BMNR]|^AEG B|^ELECTROLUX E[OBK]/.test(name)) return 'ovens';
  if (grab(t, /(\d+(?:[.,]\d)?)\s*кг/i) && /оберт|об/.test(low)) return 'washers';
  if (grab(t, /висота\D{0,4}(\d+)/i) >= 120) return 'fridges';
  return 'other';
}

function warrantyOf(t) {
  const m = t.match(/гаранті\S*\s*(\d+)\s*(міс|рік|рок|дн)/i) || t.match(/(\d+)\s*(міс|рік|рок|дн)\S*\s*гаранті/i);
  if (!m) return null;
  const n = +m[1], u = m[2].toLowerCase();
  return {n, unit: u.startsWith('дн') ? 'd' : u.startsWith('міс') ? 'm' : 'y', months: u.startsWith('дн') ? n / 30 : u.startsWith('міс') ? n : n * 12};
}

// Описки в брендах у дописах.
const BRAND_FIX = {cndy: 'Candy', electolux: 'Electrolux', ellectrolux: 'Electrolux', grindig: 'Grundig', indsesit: 'Indesit', 'аmica': 'Amica', 'grünhelm': 'Grunhelm', evermed: 'Evermed', delonghi: "De'Longhi"};

// Назва з тексту, коли бот не розпізнав бренд і модель: перший змістовний рядок після цін.
const META = /^(ID\s*\d|тип\s|макс|.*ціна|.*знижк|.*\bNEW\b|.*сток|.*медичн|товар з|вул\.|гаранті|\d+\s*(міс|дн))/i;
const TYPE = /^(степпер|бігова доріжка|орбітрек|велотренажер|холодильник|морозильна камера|пральна машина|кавомашина|телевізор)\s*/i;
function nameFrom(t, skip = '') {
  const lines = t.split('\n').map(l => l.replace(/[^\p{L}\p{N}\s.\/+-]/gu, '').trim()).filter(l => l && l !== skip && !/^(ctok|сток|mxп|мхп)$/i.test(l));
  const i = lines.findIndex(l => !META.test(l)); if (i < 0) return ['', ''];
  let first = lines[i].replace(TYPE, '').trim(), next = lines[i + 1] || '';
  if (!first) { first = next; next = lines[i + 2] || ''; }
  if (!/\s/.test(first) && /^[\p{Lu}\d][\p{L}\d.\/-]*\d[\p{L}\d.\/-]*$/u.test(next) && !META.test(next)) first += ' ' + next;
  const [b, ...m] = first.split(/\s+/); return [b || '', m.join(' ')];
}

// Один допис → товар (або null, якщо це не товар).
export function toProduct(p) {
  const t = String(p.text || ''), id = String(p.pid || (t.match(/ID\s*(\d+)/) || [])[1] || '');
  const prices = [...t.matchAll(/ціна\D{0,6}(\d[\d\s]{2,8}?)\s*грн/gi)].map(m => num(m[1])).filter(Boolean);
  const price = prices.length > 1 ? prices[prices.length - 1] : prices[0] || num(p.price);
  const was = prices.length > 1 ? Math.max(...prices.slice(0, -1)) : 0;
  let brand = String(p.brand || '').trim(), model = String(p.model || '').trim();
  const glued = brand.match(/^(Hisense|Samsung|Bosch|Beko|Gorenje)([A-Z0-9-]{5,})$/);
  if (glued) [brand, model] = [glued[1], (glued[2] + ' ' + model).trim()];
  if (/^ID\d|^(ctok|сток|mxп|new|як)$/i.test(brand) || /\d/.test(brand) && !model) [brand, model] = nameFrom(t, /\d/.test(brand) && /^(SPT|ID)/.test(brand) ? brand : '');
  if (/\d/.test(brand) && !/\p{Ll}/u.test(brand) && !model) [brand, model] = ['', brand];  // у дописі лише модель
  if (brand === 'El' && /^Fresco/.test(model)) [brand, model] = ['El Fresco', model.replace(/^Fresco\s*/, '')];
  brand = BRAND_FIX[brand.toLowerCase()] || brand;
  if (!id || !price || !(brand || model)) return null;
  const cat = categoryOf(p, t), low = t.toLowerCase();
  const photos = [...new Set([...(p.images || []), ...(p.extra || [])])];
  const cooling = /no\s*frost|ноу\s*фрост/i.test(t) ? 'nofrost' : /крапельн/i.test(t) ? 'drip' : '';
  return {
    id, cat, brand, model, price, was: was > price ? was : 0, photos, date: p.date || '', text: t,
    isNew: /\bNEW\b/.test(t), stock: /СТОК/i.test(t),
    kg: grab(t, /(\d+(?:[.,]\d)?)\s*кг\s*завантаж/i), rpm: grab(t, /(\d{3,4})\s*(?:оберт|об\/?хв|об\b)/i),
    h: grab(t, /висота\D{0,4}(\d+(?:[.,]\d)?)/i), w: grab(t, /ширина\D{0,4}(\d+(?:[.,]\d)?)/i), d: grab(t, /глибина\D{0,4}(\d+(?:[.,]\d)?)/i),
    cooling, diag: grab(t, /(\d{2,3})\s*(?:дюйм|″|")/i), sets: grab(t, /(\d{1,2})\s*комплект/i),
    heatpump: /тепловий насос/.test(low), warranty: warrantyOf(t),
    fuel: /газ|автопідпал/.test(low) ? (/електр|духовка електр|електродухов/.test(low) ? 'combi' : 'gas') : /електр|склокерам|індукц|інфрачерв/.test(low) ? 'electric' : '',
    induction: /індукц/.test(low), grill: /гриль\s*(є|так)/.test(low), smart: /smart/i.test(t),
  };
}
export const off = p => p.was ? Math.round((1 - p.price / p.was) * 100) : 0;

export async function load(root) {
  const r = await fetch(new URL('products.json', root), {cache: 'no-cache'}); const d = await r.json(), seen = new Set(), list = [];
  for (const raw of d.products || []) { const p = toProduct(raw); if (p && !seen.has(p.id)) { seen.add(p.id); list.push(p); } }
  list.sort((a, b) => (b.date > a.date) - (b.date < a.date));
  // Один бренд — одне написання (Ardo/ARDO → найчастіше).
  const spell = new Map(); for (const p of list) { const k = p.brand.toLowerCase(), m = spell.get(k) || new Map(); m.set(p.brand, (m.get(p.brand) || 0) + 1); spell.set(k, m); }
  for (const p of list) { const m = spell.get(p.brand.toLowerCase()); p.brand = [...m].sort((a, b) => b[1] - a[1])[0][0]; }
  return {list, updated: d.updated || ''};
}

// Підрозділи категорій: id, назва uk/ru, умова.
export const SUBS = {
  washers: [['narrow', ['Вузькі, до 45 см', 'Узкие, до 45 см'], p => p.d && p.d <= 45], ['big', ['Від 8 кг', 'От 8 кг'], p => p.kg >= 8], ['fast', ['Віджим від 1400', 'Отжим от 1400'], p => p.rpm >= 1400]],
  fridges: [['nofrost', ['No Frost', 'No Frost'], p => p.cooling === 'nofrost'], ['drip', ['Крапельні', 'Капельные'], p => p.cooling === 'drip'], ['tall', ['Високі, від 180 см', 'Высокие, от 180 см'], p => p.h >= 180], ['small', ['Невеликі, до 1 м', 'Небольшие, до 1 м'], p => p.h && p.h < 100], ['wide', ['Широкі, від 70 см', 'Широкие, от 70 см'], p => p.w >= 70]],
  freezers: [['tall', ['Високі', 'Высокие'], p => p.h >= 100], ['low', ['Низькі, до 1 м', 'Низкие, до 1 м'], p => p.h && p.h < 100], ['nofrost', ['No Frost', 'No Frost'], p => p.cooling === 'nofrost']],
  stoves: [['gas', ['Газові', 'Газовые'], p => p.fuel === 'gas'], ['combi', ['Комбіновані', 'Комбинированные'], p => p.fuel === 'combi'], ['electric', ['Електричні', 'Электрические'], p => p.fuel === 'electric'], ['narrow', ['Вузькі, до 50 см', 'Узкие, до 50 см'], p => p.w && p.w <= 50]],
  hobs: [['gas', ['Газові', 'Газовые'], p => p.fuel === 'gas'], ['induction', ['Індукційні', 'Индукционные'], p => p.induction], ['electric', ['Електричні', 'Электрические'], p => p.fuel === 'electric' && !p.induction]],
  ovens: [['grill', ['З грилем', 'С грилем'], p => p.grill], ['gas', ['Газові', 'Газовые'], p => p.fuel === 'gas']],
  dishwashers: [['narrow', ['Вузькі, 45 см', 'Узкие, 45 см'], p => p.w && p.w <= 45], ['full', ['Повнорозмірні, 60 см', 'Полноразмерные, 60 см'], p => p.w >= 55]],
  dryers: [['heatpump', ['З тепловим насосом', 'С тепловым насосом'], p => p.heatpump], ['big', ['Від 8 кг', 'От 8 кг'], p => p.kg >= 8]],
};

// Пошук: усі слова запиту мають знайтися в описі товару. Знає російські й українські назви та бренди кирилицею.
const ALIAS = {бош: 'bosch', сименс: 'siemens', сіменс: 'siemens', самсунг: 'samsung', лж: 'lg', электролюкс: 'electrolux', електролюкс: 'electrolux', аег: 'aeg', миле: 'miele', міле: 'miele',
  горенье: 'gorenje', гореньє: 'gorenje', беко: 'beko', индезит: 'indesit', індезит: 'indesit', вирпул: 'whirlpool', вірпул: 'whirlpool', ханса: 'hansa', аристон: 'ariston',
  либхер: 'liebherr', лібхер: 'liebherr', хайсенс: 'hisense', хісенс: 'hisense', занусси: 'zanussi', занусі: 'zanussi', канди: 'candy', кенді: 'candy', шарп: 'sharp', саеко: 'saeco', делонги: 'delonghi', бу: 'бу', б: 'бу'};
export const norm = s => String(s).toLowerCase().replace(/ё/g, 'е').replace(/[ʼ’']/g, '').replace(/[^0-9a-zа-яіїєґ]+/gi, ' ').trim();
export function indexText(p) {
  const c = CAT[p.cat];
  return norm([p.id, p.brand, p.model, String(p.model).replace(/[\s\-\/]/g, ''), ...c.name, ...c.one, p.was ? 'знижка скидка розпродаж распродажа' : '',
    p.isNew ? 'нова новая новый new' : 'бу вживана б/у', p.cooling === 'nofrost' ? 'no frost нофрост' : p.cooling === 'drip' ? 'крапельна капельная' : '',
    p.fuel === 'gas' ? 'газова газовая' : p.fuel === 'electric' ? 'електрична электрическая' : p.fuel === 'combi' ? 'комбінована комбинированная' : '', p.induction ? 'індукційна индукционная' : '',
    p.kg ? p.kg + 'кг' : '', p.heatpump ? 'тепловий насос тепловой насос' : ''].join(' '));
}
export function matches(idx, q) {
  const words = norm(q).split(' ').filter(Boolean).map(w => ALIAS[w] || w);
  return words.every(w => idx.includes(w.length > 4 ? w.slice(0, -1) : w));
}
