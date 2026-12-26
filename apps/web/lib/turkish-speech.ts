/** Spoken presentation only: never change the stored reply, score or student identity. */
const units=['','bir','iki','üç','dört','beş','altı','yedi','sekiz','dokuz'];
const tens=['','on','yirmi','otuz','kırk','elli','altmış','yetmiş','seksen','doksan'];
const ordinals:Record<string,string>={bir:'birinci',iki:'ikinci',üç:'üçüncü',dört:'dördüncü',beş:'beşinci',altı:'altıncı',yedi:'yedinci',sekiz:'sekizinci',dokuz:'dokuzuncu',on:'onuncu',yirmi:'yirminci',otuz:'otuzuncu',kırk:'kırkıncı',elli:'ellinci',altmış:'altmışıncı',yetmiş:'yetmişinci',seksen:'sekseninci',doksan:'doksanıncı',yüz:'yüzüncü',bin:'bininci'};
export function turkishInteger(value:string):string {
 if(!/^\d{1,12}$/.test(value))return value;
 if(/^0\d/.test(value))return [...value].map(n=>units[Number(n)]||'sıfır').join(' ');
 let n=Number(value);if(!n)return 'sıfır';const parts:string[]=[];
 for(const [size,name] of [[1e9,'milyar'],[1e6,'milyon'],[1e3,'bin']] as const){const amount=Math.floor(n/size);if(amount){parts.push(amount===1&&size===1000?'bin':turkishInteger(String(amount))+' '+name);n%=size}}
 const hundred=Math.floor(n/100);if(hundred)parts.push(hundred===1?'yüz':units[hundred]+' yüz');n%=100;
 if(n>=10)parts.push(tens[Math.floor(n/10)]);if(n%10)parts.push(units[n%10]);return parts.join(' ');
}
export function turkishSpeechText(text:string):string {
 let result=text.replace(/\bKAI\b/g,'Kayı').replace(/https?:\/\/\S+/g,'bağlantı').replace(/[_`#]/g,'').replace(/\*\*/g,'');
 result=result.replace(/\b(\d{1,3})\.\s*(sınıf|deneme|soru|sınav|oturum)/gi,(_match,value,label)=>{const words=turkishInteger(value).split(' '),last=words.pop()!;return [...words,ordinals[last]??last].join(' ')+' '+label});
 result=result.replace(/%\s*(\d+(?:[,.]\d+)?)/g,' yüzde $1 ').replace(/(\d+(?:[,.]\d+)?)\s*%/g,' yüzde $1 ');
 result=result.replace(/√\s*(\d+(?:[,.]\d+)?)/g,' karekök $1 ').replace(/²/g,' kare ').replace(/³/g,' küp ');
 result=result.replace(/(\d)\s*[×x*]\s*(?=\d)/g,'$1 çarpı ').replace(/(\d)\s*\/\s*(?=\d)/g,'$1 bölü ').replace(/(\d)\s*\^\s*(?=\d)/g,'$1 üzeri ');
 result=result.replace(/(\d)\s*\+\s*(?=\d)/g,'$1 artı ').replace(/(\d)\s*[−-]\s*(?=\d)/g,'$1 eksi ').replace(/=/g,' eşittir ');
 // Turkish thousands separators have three digits; decimal commas retain their value.
 result=result.replace(/\b\d{1,3}(?:\.\d{3})+(?:,\d+)?\b/g,n=>n.replace(/\./g,''));
 result=result.replace(/(^|[\s(])-(?=\d)/g,'$1eksi ');
 result=result.replace(/\b(\d{1,12})(?:([,.])(\d+))?\b/g,(_match,whole,_separator,fraction)=>{
  const decimal=fraction?(fraction.startsWith('0')?[...fraction].map(n=>turkishInteger(n)).join(' '):turkishInteger(fraction)):'';
  return turkishInteger(whole)+(fraction?' virgül '+decimal:'');
 });
 return result.replace(/\*/g,'').replace(/\s+/g,' ').replace(/\s+([.,;:!?])/g,'$1').trim();
}

export type RecognitionAvailability='available'|'downloadable'|'downloading'|'unavailable'|'unsupported'|'error';
type PackageApi={available?:(options:{langs:string[];processLocally:boolean})=>Promise<string>;install?:(options:{langs:string[];processLocally:boolean})=>Promise<boolean>};
export async function turkishRecognitionAvailability(api:PackageApi):Promise<RecognitionAvailability>{
 if(!api.available)return 'unsupported';
 try{const value=await api.available({langs:['tr-TR'],processLocally:true});return ['available','downloadable','downloading','unavailable'].includes(value)?value as RecognitionAvailability:'error'}catch{return 'error'}
}
/** Call directly from a user click; never download on hydration or open the microphone. */
export function installTurkishRecognition(api:PackageApi):Promise<boolean>{
 if(!api.install)return Promise.resolve(false);
 try{return api.install({langs:['tr-TR'],processLocally:true})}catch{return Promise.resolve(false)}
}
