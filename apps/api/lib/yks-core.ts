import {highSchoolKeySchema,type HighSchoolKey,type HighSchoolQuestion} from './high-school-key';
import {yks129,tyt129Profile,yksRulesSchema,type YksRules} from './yks-format';
import {redactDeclaredLine} from './optical-privacy';
import {studentNameKey} from './student-identity';

export const YKS_ENGINE_VERSION='tyt-net-v1';
export type YksRow={line:number;raw:string;studentNo:string;name:string;grade:string;branch:string;schoolCode:string;area:string;group:string;session:string;booklet:string;identityOrPhone:string;blocks:string[];issues:string[]};
export type YksMetric={capacity:number;correct:number;wrong:number;blank:number;cancelled:number;net:number};
const empty=():YksMetric=>({capacity:0,correct:0,wrong:0,blank:0,cancelled:0,net:0});
export const identityValid=(value:string)=>{
 if(!/^[1-9]\d{10}$/.test(value))return false;const n=[...value].map(Number);
 return (((n[0]+n[2]+n[4]+n[6]+n[8])*7-(n[1]+n[3]+n[5]+n[7]))%10+10)%10===n[9]&&n.slice(0,10).reduce((a,b)=>a+b,0)%10===n[10];
};
export function decodeYks(bytes:Uint8Array,encoding:'auto'|'windows-1254'|'utf-8'='auto'){
 if(!bytes.length||bytes.length>5*1024*1024)throw Error('DAT/TXT dosyası boş veya 5 MiB sınırını aşıyor.');
 let text:string,used=encoding;
 if(encoding==='auto'){try{text=new TextDecoder('utf-8',{fatal:true}).decode(bytes);used='utf-8'}catch{text=new TextDecoder('windows-1254',{fatal:true}).decode(bytes);used='windows-1254'}}
 else text=new TextDecoder(encoding,{fatal:true}).decode(bytes);
 if(text.charCodeAt(0)===0xfeff)text=text.slice(1);
 const lines=text.split(/\r\n|\n|\r/);if(lines.at(-1)==='')lines.pop();
 if(!lines.length||lines.length>5000)throw Error('1–5.000 kayıt satırı desteklenir.');
 const read=(s:string,start:number,length:number)=>s.slice(start-1,start-1+length).trim();
 const rows:YksRow[]=lines.map((raw,i)=>{
  if(raw.length===yks129.width)raw=redactDeclaredLine(raw,yks129);
  const issues:string[]=[];if(raw.length!==yks129.width)issues.push(`Fiziksel uzunluk ${raw.length}; ${yks129.width} bekleniyor.`);
  if(!raw.startsWith('129'))issues.push('129 sabit kayıt kodu eşleşmiyor.');if(/[\x00-\x1f\x7f\ufffd]/.test(raw))issues.push('Geçersiz kontrol/kodlama karakteri.');
  const values=Object.fromEntries(Object.entries(yks129.fields).map(([name,f])=>[name,read(raw,f.start,f.length)])) as any;
  const blocks=yks129.blocks.map(b=>raw.slice(b.start-1,b.start-1+b.length));
  if(blocks.some(b=>/[^ABCDE* ]/.test(b)))issues.push('Cevap bloğunda A–E, boşluk ve * dışında işaret var.');
  if(!values.name)issues.push('Ad soyad eksik.');if(!/^[AB]$/.test(values.booklet))issues.push('Kitapçık eksik veya geçersiz; otomatik A atanmaz.');
  if(values.studentNo&&!/^\d+$/.test(values.studentNo))issues.push('Öğrenci numarası sayısal değil.');
  if(values.grade&&!/^(9|09|10|11|12|M)$/.test(values.grade))issues.push('Sınıf alanı kontrol edilmeli.');
  return {line:i+1,raw,...values,blocks,issues};
 });return {encoding:used,rows,byteLength:bytes.length,physicalCapacity:yks129.physicalCapacity,activeCapacity:120};
}
const add=(m:YksMetric,a:YksMetric)=>{for(const k of ['capacity','correct','wrong','blank','cancelled','net'] as const)m[k]+=a[k];};
function metric(answer:string,mark:string,multipleMark:YksRules['multipleMark']):YksMetric{
 const m=empty();m.capacity=1;
 if(answer==='X')m.cancelled=1;else if(answer==='H'||answer==='T'||answer===mark)m.correct=1;
 else if(mark===' '||mark===''||mark==='*'&&multipleMark==='blank')m.blank=1;else m.wrong=1;
 m.net=m.correct-m.wrong/4;return m;
}
export type YksScoredRow={linkAuthority?:{id?:string;version:number;status:string;profileId:string|null;academicYear:string};sourceIdentity?:{name:string;studentNo:string};matching?:{status:'matched'|'new'|'review'|'unavailable';reason?:string};netPenalty?:number;line:number;studentNo:string;name:string;grade:string;branch:string;schoolCode:string;area:string;group:string;session:string;booklet:string;religion:'religion'|'alternative';identityKind:'national'|'phone-or-unknown'|'empty';issues:string[];warnings:string[];held:boolean;holdReason?:string;studentId?:string;total:YksMetric;tests:Record<string,YksMetric>;lessons:Record<string,YksMetric>;subLessons:Record<string,YksMetric>};
/** No LGS normalization, scoring profile, booklet fallback or student-name inference. */
export function evaluateYks(source:ReturnType<typeof decodeYks>,inputKey:HighSchoolKey,inputRules:YksRules){
 const key=highSchoolKeySchema.parse(inputKey),rules=yksRulesSchema.parse(inputRules);
 if(key.metadata.examType!=='TYT')throw Error('Bu aşamada yalnız TYT profili doğrulandı.');
 if(rules.overrides.some(o=>o.line>source.rows.length))throw Error('Düzeltme satırı kaynak dosyada bulunmuyor.');
 const seenRaw=new Map<string,number>(),seenIdentity=new Map<string,number>();
 const students:YksScoredRow[]=source.rows.map(row=>{
  const change=rules.overrides.find(o=>o.line===row.line),booklet=change?.booklet??row.booklet,religion=change?.religion??rules.religion;
  const name=change?.name??row.name,studentNo=change?.studentNo??row.studentNo,grade=change?.grade??row.grade,branch=change?.branch??row.branch;
  const issues=row.issues.filter(i=>!i.startsWith('Öğrenci numarası sayısal')&&!(change?.booklet&&i.startsWith('Kitapçık'))&&!(change?.name&&i==='Ad soyad eksik.')&&!(change?.studentNo!==undefined&&i.startsWith('Öğrenci numarası sayısal'))&&!(change?.grade!==undefined&&i.startsWith('Sınıf alanı')));
  const warnings:string[]=[];if(row.issues.some(i=>i.startsWith('Öğrenci numarası sayısal')))warnings.push('Öğrenci numarası geçersiz; değerlendirme korunur, kimlik bağlantısı inceleme gerektirir.');
  if(!studentNo)warnings.push('Öğrenci numarası boş; yalnız adla başka öğrenciye bağlanmaz.');
  const identityKind='empty' as const;
  const identity=studentNo&&name?'no:'+studentNo+':'+studentNameKey(name):'';
  if(seenRaw.has(row.raw))issues.push(`Aynı kaynak satırı tekrar ediyor (${seenRaw.get(row.raw)}); açık bekletme kararı gerekir.`);else seenRaw.set(row.raw,row.line);
  if(identity&&seenIdentity.has(identity))issues.push(`Öğrenci kimliği/numarası aynı dosyada yineleniyor (${seenIdentity.get(identity)}).`);else if(identity)seenIdentity.set(identity,row.line);
  const qs=key.questions.filter(q=>q.booklet===booklet),tests:Record<string,YksMetric>={},lessons:Record<string,YksMetric>={},subLessons:Record<string,YksMetric>={},total=empty();
  if(!qs.length)issues.push('Seçilen kitapçık cevap anahtarında bulunmuyor.');
  if(religion==='alternative'&&(!rules.alternativeStart||qs.filter(q=>q.alternative).length!==5))issues.push('Alternatif için beş gerçek cevap ve yönetici onaylı fiziksel başlangıç gerekir.');
  const used=new Set<string>();
  if(!issues.length)for(const test of tyt129Profile.tests){
   const questions=qs.filter(q=>q.test===test.test).filter(q=>religion==='alternative'?q.lesson!=='Din Kültürü':!q.alternative);
   for(const q of questions){
    const position=q.alternative?(rules.alternativeStart??0)+q.number-1:q.testNumber;
    if(position<1||position>row.blocks[test.block].length){issues.push('Akademik soru fiziksel alanın dışında.');break;}
    used.add(test.block+':'+position);const mark=row.blocks[test.block][position-1],score=metric(q.answer,mark,rules.multipleMark);
    add(tests[test.test]??=empty(),score);add(lessons[q.lesson]??=empty(),score);if(q.subLesson)add(subLessons[test.test+' / '+q.subLesson]??=empty(),score);add(total,score);
   }
  }
  const alt=rules.alternativeStart?row.blocks[1].slice(rules.alternativeStart-1,rules.alternativeStart+4):'';
  if(alt.trim()&&row.blocks[1].slice(15,20).trim())warnings.push('Din ve tanımlanan alternatif alan birlikte işaretli; seçilen dal tek başına kullanıldı.');
  let unusedMarks=0;row.blocks.forEach((b,i)=>[...b].forEach((c,j)=>{if(c!==' '&&!used.has(i+':'+(j+1)))unusedMarks++}));
  if(unusedMarks)warnings.push(`${unusedMarks} işaret aktif profil dışında; boş/soru toplamına eklenmedi.`);
  if(!issues.length&&total.capacity!==120)issues.push('Aktif TYT kapasitesi 120 olmalıdır.');
  return {line:row.line,name,studentNo,grade,branch,schoolCode:row.schoolCode,area:row.area,group:row.group,session:row.session,booklet,religion,identityKind,issues,warnings,held:!!change?.holdReason,holdReason:change?.holdReason,studentId:change?.studentId,total,tests,lessons,subLessons};
 });
 return {engineVersion:YKS_ENGINE_VERSION,format:yks129,profile:{...tyt129Profile,alternativeStart:rules.alternativeStart},rules,encoding:source.encoding,sourceRows:students.length,students,
  counts:{ready:students.filter(s=>!s.held&&!s.issues.length).length,pending:students.filter(s=>!s.held&&s.issues.length).length,held:students.filter(s=>s.held).length,warnings:students.filter(s=>s.warnings.length).length}};
}
