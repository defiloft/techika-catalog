// Статичні сторінки розділів і товарів (обома мовами) — див. src/lib/seo.js.
import {buildPages} from '../lib/seo.js';

let cache;
const pages = () => cache ||= buildPages();

export function getStaticPaths() {
  return [...pages().out.keys()].map(path => ({params: {path}}));
}

export function GET({params}) {
  return new Response(pages().out.get(params.path), {headers: {'Content-Type': 'text/html; charset=utf-8'}});
}
