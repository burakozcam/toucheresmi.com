import {kaiText} from './kai-dialogue';

export type KaiInternetCard={query:string;platform:'google'|'youtube'|'site';site?:'haberturk'};
const sites={haberturk:'https://www.haberturk.com/'} as const;
/** A deliberately conservative local filter. Search providers still control their results. */
export function safeKaiQuery(query:string){
 const text=kaiText(query).replace(/\s/g,'');
 return query.length>=2&&query.length<=160&&!/[<>\u0000-\u001f\u007f]/u.test(query)
  &&!/(?:https?:|javascript:|data:|www\.|@|\b\d[\d\s-]{6,}\d\b)/iu.test(query)
  &&!/18\s*\+/u.test(query)
  &&!/(porn|porno|xxx|nsfw|onlyfans|seks|sexual|cinsel|erotik|nude|naked|ciplak|mastur|fetis|yetiskinvideo|tecavuz|pedofil|intihar|kendimioldur|kendinezarar|selfharm|suicide|bomba[sy]ap|bombayap|buildabomb|makeabomb|silahyap|uyusturucu|cocaine|kokain|esrar|kumar|bahis|casino|betting|hackle|sifrecal|sifreler|ogrencinumar|tckimlik|telefonnumar|evadres|okuladres|ogrencilist|sinavsonuclarim)/.test(text);
}
export function validInternetCard(value:unknown):value is KaiInternetCard{
 const v=value as KaiInternetCard;
 return !!v&&typeof v==='object'&&typeof v.query==='string'&&safeKaiQuery(v.query)
  &&['google','youtube','site'].includes(v.platform)&&(v.site===undefined||v.site==='haberturk')
  &&(v.platform!=='site'||v.site==='haberturk'&&v.query==='Habertürk');
}
export function internetLinks(card:KaiInternetCard){
 if(!validInternetCard(card))return null;
 const google=new URL('https://www.google.com/search');google.searchParams.set('q',card.query);google.searchParams.set('safe','active');
 const youtube=new URL('https://www.youtube.com/results');youtube.searchParams.set('search_query',card.query);youtube.searchParams.set('safety_mode','true');
 return {google:google.href,youtube:youtube.href,...(card.site?{site:sites[card.site]}:{})};
}
export function parseKaiInternet(message:string):{card?:KaiInternetCard;error?:string}|null{
 const normalized=kaiText(message);
 if(/^(?:haberturk u|haberturku|haberturk)(?: sitesini)? ac$/.test(normalized))return {card:{query:'Habertürk',platform:'site',site:'haberturk'}};
 if(!/(?:google|youtube|internette|internetten|arama baglantisi|\barastir\b|\bcal$)/.test(normalized))return null;
 // Never treat a request to open an arbitrary address as a trusted website.
 if(/\b(?:acma|arastirma|calma|bulma)\b/.test(normalized)||/\barama\b/.test(normalized)&&!normalized.includes('arama baglantisi'))return {error:'Bağlantı hazırlamadım. Aramak istediğin konuyu açıkça yazabilirsin.'};
 const platform=/youtube|\bcal$/.test(normalized)?'youtube':'google';
 let query=message.trim().replace(/[.!?]+$/u,'')
  .replace(/^(?:Google|YouTube)(?:['’]?(?:dan|den|tan|ten|da|de|ta|te))?\s+/iu,'')
  .replace(/^İnternet(?:ten|te)\s+/iu,'')
  .replace(/\s+(?:için\s+)?(?:arama\s+bağlantısı\s+hazırla|Google['’]?(?:da|de)\s+ara|YouTube['’]?(?:da|dan|de|den)\s+(?:ara|bul)|araştır|ara|çal|bul)$/iu,'').trim();
 if(!safeKaiQuery(query))return {error:'Bu arama için güvenli bir bağlantı hazırlayamıyorum. Kişisel bilgi içermeyen, yaşına uygun bir konu seçebilirsin.'};
 return {card:{query,platform}};
}
