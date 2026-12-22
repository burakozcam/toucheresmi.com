import {serviceGuides} from './service-guides';
import {publicPageMetadata} from './seo';
import {SITE_URL} from '../config/site';
import {glossaryDetails} from './glossary-details';
import {learningGuides} from './learning-guides';
import {pdfGuides} from './pdf-guides';
export const privateSeoPaths=['/gizlilik-basvurusu','/google-ile-giris','/gecici-giris','/panel/:path*','/sonuclar/:path*','/sonuclarim/:path*','/login','/sifremi-unuttum','/hesap-kur/:path*','/fmt-paylasim/:path*','/dosya-paylasim/:path*','/pdf-paylasim/:path*','/eposta-tercihleri','/uye-ol','/release-candidate'];
export function seoPage(value:unknown){const n=Number(typeof value==='string'?value:1);return Number.isSafeInteger(n)&&n>0&&n<=100000?n:1;}
export function listingMetadata(path:string,title:string,description:string,page:number,filtered=false){
 const canonical=page>1?`${path}?page=${page}`:path;
 return {...publicPageMetadata({path:canonical,title:page>1?`${title} · Sayfa ${page}`:title,description:page>1?`${description} Sayfa ${page}.`:description}),...(filtered?{robots:{index:false,follow:true}}:{})};
}
export function breadcrumbData(items:{name:string;path:string}[]){return {'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:items.map((item,i)=>({'@type':'ListItem',position:i+1,name:item.name,item:SITE_URL+item.path}))};}
export const educationSitemapPaths=['/net-hesaplama','/rehberler',...glossaryDetails.map(a=>'/sinav-sozlugu/'+a.slug),...learningGuides.map(a=>'/rehberler/'+a.slug),...pdfGuides.map(a=>'/pdf-araclari/'+a.slug)];
export const staticSitemapPaths=['/demo','/','/cevap-anahtarlari','/sinav-degerlendir','/sinav-takvimi','/calisma-plani','/pdf-duzenleyici','/verilerinizin-guvenligi','/blog','/sinav-sozlugu','/contact','/kullanim-kosullari','/hakkimizda','/yayinevleri','/pdf-optik-donusturucu',...serviceGuides.map(g=>'/'+g.slug),...educationSitemapPaths];
export function indexableSitemapUrl(value:string){
 try{const u=new URL(value);if(u.origin!==SITE_URL||u.hash)return false;
  const allowed=staticSitemapPaths.includes(u.pathname)||['/magaza','/kampus'].includes(u.pathname)||/^\/(?:cevap-anahtarlari|yayinevleri|sinav-takvimi|blog)\/[a-zA-Z0-9%-]+$/.test(u.pathname)||u.pathname==='/yayinevleri';
  if(!allowed)return false;
  return !u.search||([...u.searchParams.keys()].length===1&&u.searchParams.has('page')&&/^[2-9]\d*$|^1\d+$/.test(u.searchParams.get('page')??'')&&['/blog','/cevap-anahtarlari','/yayinevleri'].includes(u.pathname));
 }catch{return false;}
}
export function googleVerification(value:string|undefined){return value&&/^[A-Za-z0-9_-]{10,200}$/.test(value.trim())?value.trim():undefined;}
