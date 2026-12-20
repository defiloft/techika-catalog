import {defineConfig} from 'astro/config';

// Сайт techika.com.ua. Astro збирає в dist/, а scripts/publish.mjs переносить результат у корінь репозиторію,
// звідки його віддає GitHub Pages (тут же лежать products.json, img/ і решта даних бота).
export default defineConfig({
  site: 'https://techika.com.ua',
  base: '/',
  outDir: './dist',
  build: {format: 'directory', inlineStylesheets: 'always'},
  compressHTML: true,
});
