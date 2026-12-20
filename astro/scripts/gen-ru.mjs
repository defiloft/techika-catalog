// Російська головна: копія української (index.astro, core.js, app.js) з перекладеним інтерфейсом.
// Фрагменти для заміни — у ../scripts/ru-app.tsv (спільні з живим сайтом). Запускається перед збиранням (npm run build).
// Розбір дописів (core.js від «розбір допису») не перекладаємо: там регулярки на українські слова.
import fs from 'node:fs';
import path from 'node:path';
import * as RU from '../../scripts/ru.mjs';

const A = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const read = f => fs.readFileSync(path.join(A, f), 'utf8');
const write = (f, s) => { fs.mkdirSync(path.dirname(path.join(A, f)), {recursive: true}); fs.writeFileSync(path.join(A, f), s); };

const pairs = read('../scripts/ru-app.tsv').split('\n').filter(l => l && !l.startsWith('#')).map(l => l.split('\t'));
const variants = s => [s];
let page = read('src/pages/index.astro'), app = read('src/client/app.js'), core = read('src/lib/core.js');
const at = core.indexOf('/* ---------- розбір допису'); let ch = core.slice(0, at); const ct = core.slice(at);
const missed = [];
for (const [uk, ru] of pairs) {
  let hit = false;
  for (const [u, r] of variants(uk).map((u, i) => [u, variants(ru)[i]])) {
    for (const k of ['page', 'app', 'ch']) {
      const v = {page, app, ch}[k];
      if (v.includes(u)) { hit = true; const n = v.split(u).join(r); if (k === 'page') page = n; else if (k === 'app') app = n; else ch = n; }
    }
    if (hit) break;
  }
  if (!hit) missed.push(uk);
}
const SKIP = ["var H='uk',P='ru/'", '<a href="./" data-home>Техніка з Європи <span class="tagline">Вигідно!</span>'];  // вибір мови на /new/ вимкнено; старий рядок шапки
missed.splice(0, missed.length, ...missed.filter(m => !SKIP.includes(m)));
if (missed.length) console.warn(`gen-ru: не знайшов ${missed.length} фрагм.:\n  ` + missed.join('\n  '));

// Назви розділів і переклад характеристик — під час роботи сторінки (CATS потрібні розбору дописів українською).
const ruBoot = `/* ---------- російська версія (генерує astro/scripts/gen-ru.mjs — правте українську) ---------- */
const RU_CAT_SRC = {NAME: ${JSON.stringify(RU.NAME)}, SHORT: ${JSON.stringify(RU.SHORT)}, ONE: ${JSON.stringify(RU.ONE || {})}};
for (const c of CATS) { const r = {name: RU_CAT_SRC.NAME[c.id] || c.name, short: RU_CAT_SRC.SHORT[c.id] || c.short, ...(c.one && {one: RU_CAT_SRC.ONE[c.id] || c.one})}; c.terms = [...c.terms, c.name.toLowerCase(), r.name.toLowerCase()]; Object.assign(c, r); }
Object.assign(SLUG, ${JSON.stringify(RU.SLUG)});
const RU_WORDS = ${JSON.stringify(RU.WORDS)};
const TRL = ${RU.tr.toString().replace('WORDS[', 'RU_WORDS[')};

`;
const ic = ch.indexOf('/* ---------- іконки');
ch = ch.slice(0, ic) + ruBoot + ch.slice(ic);
core = ch + ct;
// експортуємо й TRL, якщо app його використовує
if (/\bTRL\b/.test(app)) core = core.replace(/\nexport \{/, '\nexport {TRL, ');
const imp = app.match(/^import \{([^}]*)\} from '\.\.\/lib\/core\.js';/m);
app = app.replace(imp[0], `import {${/\bTRL\b/.test(app) ? 'TRL, ' : ''}${imp[1]}} from './core.js';`);

const SITE = 'https://techika.com.ua/';
const TITLE = 'Бытовая техника из Европы бу — Киев, доставка по Украине | Техника из Европы';
const DESC = 'Бу бытовая техника из Германии и Европы: стиральные и сушильные машины, холодильники, посудомойки, плиты, духовки, кофемашины, телевизоры, тренажеры. Проверенная, с гарантией. Киев, ул. Вадима Гетьмана, 1, доставка по Украине.';
const esc = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
page = page.replace("import '../styles/site.css';", "import '../../styles/site.css';")
  .replace("import '../client/app.js';", "import '../../ru/app.js';")
  .replace("import '../client/motion.js';", "import '../../client/motion.js';")
  .replace('<a class="logolink" href="./" data-home', '<a class="logolink" href="ru/" data-home')  // з <base href="../"> «./» вело б на українську
  .replace('<html lang="uk">', '<html lang="ru">')
  .replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<base href="../">')  // як у живому ru/: посилання таблиці — від кореня сайту
  .replace(/<title>[^<]*<\/title>/, `<title>${esc(TITLE)}</title>`)
  .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(DESC)}">`)
  .replace('content="uk_UA"', 'content="ru_UA"')
  .replace(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${esc(TITLE)}">`)
  .replace(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${esc(DESC)}">`)
  .replace(`<meta property="og:url" content="${SITE}">`, `<meta property="og:url" content="${SITE}ru/">`);
write('src/ru/core.js', core);
write('src/ru/app.js', app);
write('src/pages/ru/index.astro', page);
console.log(`gen-ru: готово, перекладено ${pairs.length - missed.length} з ${pairs.length} фрагментів`);
