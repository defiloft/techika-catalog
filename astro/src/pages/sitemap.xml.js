import {buildPages} from '../lib/seo.js';
export const GET = () => new Response(buildPages().sitemap, {headers: {'Content-Type': 'application/xml'}});
