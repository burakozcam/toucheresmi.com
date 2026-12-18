import {SITE_NAME,SITE_URL} from '../config/site';
export const homeTitle='Kurumsal Sınav | Sınav Değerlendirme ve Cevap Anahtarları';
export const homeDescription='Kurumsal Sınav ile deneme sınavı cevap anahtarlarını bulun; LGS ve YKS optik değerlendirme, net analizi ve yetkili sonuç erişimi hakkında bilgi alın.';
export const siteIdentity=[
 {'@context':'https://schema.org','@type':'Organization','@id':`${SITE_URL}/#organization`,name:SITE_NAME,url:SITE_URL,logo:{'@type':'ImageObject',url:`${SITE_URL}/branding/kurumsal-sinav.svg`},description:'Kurumlar için sınav değerlendirme, optik kayıt kontrolü ve yayımlanmış cevap anahtarı platformu.'},
 {'@context':'https://schema.org','@type':'WebSite','@id':`${SITE_URL}/#website`,name:SITE_NAME,alternateName:['KurumsalSınav','kurumsalsinav.com'],url:SITE_URL,inLanguage:'tr-TR',publisher:{'@id':`${SITE_URL}/#organization`}},
];
export function structuredJson(value:unknown){return JSON.stringify(value).replace(/</g,'\\u003c');}
