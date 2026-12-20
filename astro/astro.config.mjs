import {defineConfig} from 'astro/config';

// Нова версія сайту. Поки що збирається в ../new (techika.com.ua/new/), живий сайт не чіпаємо.
export default defineConfig({
  site: 'https://techika.com.ua',
  base: '/new/',
  outDir: '../new',
  build: {format: 'directory', inlineStylesheets: 'always'},
  compressHTML: true,
});
