import {isPalmeFmt} from '../lib/yks-boundary';
import {isYksOnlyLayout} from '../lib/yks-boundary';
import {verifiedFmtLayout} from "./verified-fmt";
import type { OpticalLayout } from "./optical-core";
import { inspectFmtCoordinates } from "./fmt-verification";
export const normalizeFmtLabel=(s:string)=>s.replace(/[Ýý]/g,"I").replace(/[Þþ]/g,"Ş").replace(/[Ðð]/g,"Ğ").toLocaleUpperCase("tr-TR").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^A-Z0-9]/g,"");
const fields:Record<string,string>={OG:"id",OGRENCI:"id",OGRENCINO:"id",OGRENCINUMARASI:"id",NUMARA:"id",ADI:"name",AD:"name",ADISOYADI:"name",ADSOYAD:"name",ISIM:"name",SOYADIADI:"name",SOYAD:"surname",SOYADI:"surname",SINIF:"grade",SUBE1:"branch",SUBE2:"branch",SUBE:"branch",KITAPCIK:"booklet",KTURU:"booklet",KITAPCIKTURU:"booklet",TC:"identity",TCTEL:"identity",TCKIMLIK:"identity",TCNOCEPNO:"identity",TCNO:"identity",TCKIMLIKNO:"identity",KURUM:"schoolCode",MEBKODU:"schoolCode",KURUMKODU:"schoolCode",OKULKODU:"schoolCode",CINSIYET:"gender",OTURUM:"session",SINAVNUMARASI:"examNumber"};
const courses:Record<string,string>={TURKCE:"TÜRKÇE",SOSYAL:"SOSYAL",SOSYALBILGILER:"SOSYAL",TARIH:"SOSYAL",INKILAPTARIHI:"SOSYAL",DINKULTURU:"DİN",DIN:"DİN",INGILIZCE:"İNGİLİZCE",MATEMATIK:"MATEMATİK",FEN:"FEN",FENBILIMLERI:"FEN",MAT:"MATEMATİK",ING:"İNGİLİZCE",SOSYALINK:"SOSYAL",DINKULT:"DİN"};
export const fmtFieldKey=(label:string)=>fields[normalizeFmtLabel(label)];
export function analyzeFmt(text:string){
 if(isPalmeFmt(text))throw Error('Palme 8051 yalnız YKS / Lise FMT Merkezi içindir.');
 const lines=text.replace(/^\uFEFF/,"").split(/\r\n|\r|\n/).map((line,index)=>({line,sourceLine:index+1})).filter(row=>row.line.trim());
 const header=lines.shift()?.line.split("=")??[];
 if(header.length<6||!header.slice(0,3).every(v=>/^\d+$/.test(v)))throw new Error("FMT yapısı desteklenen koordinat sözdiziminde değil. Özgün FMT dosyasını kontrol edin; dosya adına göre alan üretilmedi.");
 let layout={lineLength:0,fields:{},lessons:[],literals:[]} as unknown as OpticalLayout;
 const mappings:Array<{sourceLine:number;values:string;coordinates:string;sourceName:string;target:string;start:number;length:number;status:string;reason:string}>=[];let offset=1;
 for(const {line,sourceLine} of lines){
  const p=line.split("="),[r1,r2,c1,c2]=p.slice(0,4).map(Number),name=p[8]?.trim(),mode=p[5];
  if(p.length<10||!name||![r1,r2,c1,c2].every(Number.isInteger)||r1<1||c1<1||r2<r1||c2<c1||!["S","K"].includes(p[4])||p[7]!=="X2"||!["D","Y"].includes(mode))throw new Error(`FMT satır ${sourceLine}: koordinatlar, alan adı veya yön okunamadı.`);
  const key=fmtFieldKey(name),isCourse=!key&&mode==="Y"&&r2-r1+1>1&&/[ABCDE]/.test(p[6])&&/^[ABCDE* .-]+$/.test(p[6]),literal=/^KOD[- ]?\d+$/i.test(name)&&p[6].length===1;
  const length=literal?1:isCourse?r2-r1+1:mode==="D"?c2-c1+1:1;
  let target="ignore",status="Kontrol gerekli";
  if(literal){layout.literals!.push({start:offset,text:p[6]});target="literal";status="Eşleşti";}
  else if(key&&!layout.fields[key as keyof typeof layout.fields]){(layout.fields as Record<string,unknown>)[key]={start:offset,length};target=`field:${key}`;status="Eşleşti";}
  else if(key==='branch'&&layout.fields.branch&&layout.fields.branch.start+layout.fields.branch.length===offset){layout.fields.branch.length+=length;target='field:branch';status='Eşleşti';}
  else if(isCourse){const lesson=courses[normalizeFmtLabel(name)]??name.toLocaleUpperCase("tr-TR");layout.lessons.push({name:lesson,start:offset,length});target=`lesson:${lesson}`;status=courses[normalizeFmtLabel(name)]?"Eşleşti":"Ders adı kontrol edilmeli";}
  mappings.push({sourceLine,values:p[6],coordinates:`satır ${r1}–${r2}, sütun ${c1}–${c2} (${mode})`,sourceName:name,target,start:offset,length,status,reason:"TXT konumu FMT tanım sırasından önerildi; okuyucu çıktısı ile doğrulanmalıdır."});offset+=length;
 }
 layout.lineLength=offset-1;
 if(isYksOnlyLayout(layout))throw Error('Optik 129 yalnız YKS / Lise FMT Merkezi içindir.');
 const verified=verifiedFmtLayout(text);
 if(verified){layout=structuredClone(verified);
 if(layout.lineLength===206){let pos=1;for(const m of mappings){m.start=pos;if(m.sourceName.toLowerCase()==="header")m.length=40;pos+=m.length;}}for(const m of mappings){
  const literal=layout.literals?.find(l=>l.start===m.start),field=Object.entries(layout.fields).find(([,f])=>f?.start===m.start),lesson=layout.lessons.find(l=>l.start===m.start);
  m.target=literal?"literal":field?`field:${field[0]}`:lesson?`lesson:${lesson.name}`:"ignore";
  m.status="Doğrulandı";m.reason="Sağlanan FMT içeriği ve gerçek TXT alan konumlarıyla eşleşen kayıt düzeni.";
 }}
 const issues:string[]=[];for(const key of ["id","name","booklet"]){if(!layout.fields[key as keyof typeof layout.fields]){issues.push(`${key==="id"?"Öğrenci numarası":key==="name"?"Ad soyad":"Kitapçık"} eşleştirmesi gerekli.`);(layout.fields as Record<string,unknown>)[key]={start:0,length:1};}}
 if(!layout.lessons.length)issues.push("En az bir ders cevap alanını eşleştirin.");
 const coordinates=inspectFmtCoordinates(text,layout);issues.push(...coordinates.errors);
 return {layout,mappings,issues:[...new Set(issues)],warnings:[...(verified?[layout.lineLength===206?"MUBA 502: 40 konum header ve 206 fiziksel konum paket fixture’larıyla doğrulandı. Eski 167 konum tanımı ayrı korunur.":"Bu Özdebir düzeninde 1/2/9 kayıt türüdür. Eski FMT ders etiketleri doğrulanmış oturum derslerine eşlendi; başka yayınevlerine uygulanmaz."]:[]),"Optik form koordinatları ile TXT karakter konumları farklıdır. Öneriler, dosyanın alan tanım sırası ve kapasitesinden hesaplanır; gerçek TXT testi ve okuyucu kontrolü gereklidir."],coordinates};
}
