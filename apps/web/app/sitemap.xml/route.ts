import {publicSitemap,sitemapXml} from '../../lib/public-sitemap';
export const dynamic='force-dynamic';
export async function GET(){
 try{return new Response(sitemapXml(await publicSitemap()),{headers:{'Content-Type':'application/xml; charset=utf-8','Cache-Control':'no-store'}});}
 catch{return new Response('Site haritası geçici olarak hazırlanamadı. Lütfen yeniden deneyin.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8','Retry-After':'15','Cache-Control':'no-store','X-Robots-Tag':'noindex'}});}
}
