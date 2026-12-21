// Переносить зібраний сайт (dist/) у корінь репозиторію: головні сторінки, розділи, товари, sitemap і _astro/.
// Сторінки проданих товарів і порожніх розділів прибирає. Решту кореня (img/, products.json…) не чіпає.
import fs from 'node:fs';
import path from 'node:path';

const A = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const DIST = path.join(A, 'dist'), ROOT = path.resolve(A, '..');
const files = d => fs.existsSync(d) ? fs.readdirSync(d, {recursive: true, withFileTypes: true}).filter(e => e.isFile()).map(e => path.relative(d, path.join(e.parentPath, e.name))) : [];

const built = new Set(files(DIST));
if (!built.has('index.html') || !built.has('ru/index.html') || !built.has('sitemap.xml')) throw new Error('publish: збірка неповна, корінь не чіпаю');
let wrote = 0, removed = 0;
for (const f of built) {
  const from = path.join(DIST, f), to = path.join(ROOT, f), s = fs.readFileSync(from);
  if (fs.existsSync(to) && fs.readFileSync(to).equals(s)) continue;
  fs.mkdirSync(path.dirname(to), {recursive: true}); fs.writeFileSync(to, s); wrote++;
}
// Прибираємо в керованих теках те, чого в новій збірці немає.
// _astro/ не чистимо: браузери й GitHub до 10 хв тримають стару сторінку, і вона має знайти свій старий скрипт.
for (const dir of ['tovar', 'katalog', 'ru/tovar', 'ru/katalog'])
  for (const f of files(path.join(ROOT, dir))) {
    const rel = path.join(dir, f);
    if (!built.has(rel)) { fs.rmSync(path.join(ROOT, rel)); removed++; }
  }
// Порожні теки після прибирання.
for (const dir of ['katalog', 'ru/katalog']) {
  const d = path.join(ROOT, dir);
  for (const e of fs.existsSync(d) ? fs.readdirSync(d, {withFileTypes: true}) : [])
    if (e.isDirectory() && !fs.readdirSync(path.join(d, e.name)).length) fs.rmdirSync(path.join(d, e.name));
}
console.log(`publish: ${built.size} файлів, оновлено ${wrote}, прибрано ${removed}`);
