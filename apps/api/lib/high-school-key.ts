import {z} from 'zod';

export const highSchoolTypes=['LISE_GENEL','TYT','AYT','YDT'] as const;
export const highSchoolLanguages=['İngilizce','Almanca','Fransızca','Arapça','Rusça'] as const;
export const highSchoolQuestion=z.object({
  booklet:z.string().regex(/^[A-Z]$/),test:z.string().trim().min(1).max(80),
  lesson:z.string().trim().min(1).max(80),subLesson:z.string().trim().max(80).default(''),
  number:z.number().int().min(1).max(300),testNumber:z.number().int().min(1).max(300),
  answer:z.enum(['A','B','C','D','E','X','H','T']).transform(v=>v==='T'?'H':v),
  topic:z.string().trim().max(300).default(''),outcomeCode:z.string().trim().max(80).default(''),
  outcomeName:z.string().trim().max(1000).default(''),alternative:z.boolean().default(false),
}).strict();
export type HighSchoolQuestion=z.output<typeof highSchoolQuestion>;
export const highSchoolMetadata=z.object({
  publisherName:z.string().trim().min(2).max(180),examName:z.string().trim().min(2).max(180),
  examType:z.enum(highSchoolTypes),gradeLevels:z.array(z.number().int().min(9).max(13)).min(1).max(5)
    .refine(v=>new Set(v).size===v.length,'Sınıflar yinelenemez.').transform(v=>v.sort((a,b)=>a-b)),
  examDate:z.preprocess(v=>typeof v==='string'?(v.trim()||null):v??null,
    z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(v=>!Number.isNaN(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v,'Geçerli sınav tarihi girin.').nullable()),
  language:z.enum(highSchoolLanguages).nullable().default(null),
}).strict().superRefine((v,c)=>{
  if((v.examType==='YDT')!==!!v.language)c.addIssue({code:'custom',message:'Dil yalnız YDT için zorunludur.'});
  if(v.examType==='LISE_GENEL'&&v.gradeLevels.includes(13))c.addIssue({code:'custom',message:'Genel lise denemesi 9–12. sınıflar içindir.'});
});
export type HighSchoolMetadata=z.output<typeof highSchoolMetadata>;
// Main lessons define capacity. Publishers may freely name subLesson, including geometry
// and philosophy-group subdivisions. No scoring or cross-booklet identity is inferred.
export const standardHighSchool:Record<string,Record<string,Record<string,number>>>={
 TYT:{'Türkçe':{'Türkçe':40},'Sosyal Bilimler':{'Tarih':5,'Coğrafya':5,'Felsefe':5,'Din Kültürü':5},'Temel Matematik':{'Matematik':40},'Fen Bilimleri':{'Fizik':7,'Kimya':7,'Biyoloji':6}},
 AYT:{'Edebiyat-Sosyal Bilimler 1':{'Türk Dili ve Edebiyatı':24,'Tarih-1':10,'Coğrafya-1':6},'Sosyal Bilimler 2':{'Tarih-2':11,'Coğrafya-2':11,'Felsefe Grubu':12,'Din Kültürü':6},'Matematik':{'Matematik':40},'Fen Bilimleri':{'Fizik':14,'Kimya':13,'Biyoloji':13}},
 YDT:{'Yabancı Dil':{'Yabancı Dil':80}},
};
export const highSchoolKeySchema=z.object({metadata:highSchoolMetadata,questions:z.array(highSchoolQuestion).min(1).max(6000)}).strict().superRefine(({metadata:m,questions:qs},c)=>{
 const fail=(message:string)=>c.addIssue({code:'custom',message});
 const books=[...new Set(qs.map(q=>q.booklet))];
 for(const book of books){
  const rows=qs.filter(q=>q.booklet===book),tests=[...new Set(rows.map(q=>q.test))];
  for(const test of tests){
   const part=rows.filter(q=>q.test===test),numbers=part.map(q=>q.testNumber).sort((a,b)=>a-b);
   if(numbers.some((n,i)=>n!==i+1))fail(`${book} / ${test}: test soru sırası eksik veya yinelenmiş.`);
   for(const lesson of new Set(part.map(q=>q.lesson))){
    const ns=part.filter(q=>q.lesson===lesson).map(q=>q.number).sort((a,b)=>a-b);
    if(ns.some((n,i)=>n!==i+1))fail(`${book} / ${test} / ${lesson}: ders soru sırası eksik veya yinelenmiş.`);
   }
  }
  const standard=standardHighSchool[m.examType];
  if(standard){
   if(tests.length!==Object.keys(standard).length||tests.some(t=>!standard[t]))fail(`${book}: ${m.examType} testleri standart yapıyla eşleşmiyor.`);
   for(const [test,lessons] of Object.entries(standard)){
    const part=rows.filter(q=>q.test===test),main=part.filter(q=>!q.alternative),alt=part.filter(q=>q.alternative);
    for(const [lesson,count] of Object.entries(lessons))if(main.filter(q=>q.lesson===lesson).length!==count)fail(`${book} / ${test} / ${lesson}: ${count} soru gerekli.`);
    if(main.some(q=>!lessons[q.lesson]))fail(`${book} / ${test}: tanımsız ana ders; alt ayrımı Alt Ders alanına yazın.`);
    const religion=lessons['Din Kültürü']??0;
    if(alt.length&&(alt.length!==religion||!religion||alt.some(q=>q.lesson!=='Alternatif Felsefe')))fail(`${book} / ${test}: alternatif felsefe din kültürü kapasitesinin yerine geçmelidir.`);
   }
  }else if(rows.some(q=>q.alternative))fail('Genel lise denemesinde alternatif işaretlenemez; esnek dersleri ayrı tanımlayın.');
  // Books may reorder outcomes and lessons, but may not silently lose an entire test/lesson.
  if(book!==books[0]){
   const signature=(v:HighSchoolQuestion[])=>JSON.stringify(Object.entries(v.reduce<Record<string,number>>((a,q)=>{const k=JSON.stringify([q.test,q.lesson,q.alternative]);a[k]=(a[k]??0)+1;return a},{})).sort());
   if(signature(rows)!==signature(qs.filter(q=>q.booklet===books[0])))fail(`${book}: test/ders kapasiteleri ilk kitapçıkla eşleşmiyor.`);
  }
 }
});
export type HighSchoolKey=z.output<typeof highSchoolKeySchema>;
export function highSchoolSummary(qs:HighSchoolQuestion[]){
 const booklets=[...new Set(qs.map(q=>q.booklet))].sort(),first=qs.filter(q=>q.booklet===booklets[0]);
 return {questionCount:first.filter(q=>!q.alternative).length,storedQuestionCount:first.length,lessonCount:new Set(first.map(q=>q.lesson)).size,booklets};
}
// One question per row: independent booklets, explicit metadata, no A/B guessing.
export const highSchoolHeaders=['Yayınevi','Sınav Adı','Sınav Türü','Sınıf Seviyeleri','Sınav Tarihi','Dil','Test','Ders','Alt Ders','Kitapçık','Ders Soru No','Test Soru No','Doğru Cevap','Konu','Kazanım Kodu','Kazanım Metni','Alternatif Felsefe'];
export function highSchoolRows(key:HighSchoolKey){const m=key.metadata;return [highSchoolHeaders,...key.questions.map(q=>[m.publisherName,m.examName,m.examType,m.gradeLevels.map(n=>n===13?'Mezun':String(n)).join(','),m.examDate??'',m.language??'',q.test,q.lesson,q.subLesson,q.booklet,q.number,q.testNumber,q.answer,q.topic,q.outcomeCode,q.outcomeName,q.alternative?'EVET':'HAYIR'])];}
export function parseHighSchoolRows(rows:unknown[][]):HighSchoolKey{
 if(!rows[0]||rows[0].length!==highSchoolHeaders.length||highSchoolHeaders.some((h,i)=>rows[0][i]!==h))throw Error('Lise Excel sütunları şablonla tam olarak aynı olmalıdır.');
 let metadata:HighSchoolMetadata|undefined;const questions:HighSchoolQuestion[]=[];
 for(const [i,row] of rows.slice(1).entries()){
  if(row.every(v=>v===''||v===null||v===undefined))continue;
  const text=(n:number)=>String(row[n]??'').trim(),number=(n:number)=>Number(text(n));
  try{
   if(row.length>highSchoolHeaders.length&&row.slice(highSchoolHeaders.length).some(v=>v!==''))throw Error('Fazladan sütun var.');
   const current=highSchoolMetadata.parse({publisherName:text(0),examName:text(1),examType:text(2).toLocaleUpperCase('tr-TR').replace(/LİSE/g,'LISE').replace(/\s+/g,'_'),gradeLevels:text(3).split(',').map(s=>/^(mezun|mz)$/i.test(s.trim())?13:Number(s.trim())),examDate:text(4),language:text(5)||null});
   if(metadata&&JSON.stringify(metadata)!==JSON.stringify(current))throw Error('Bir dosyada yalnız bir sınav ve tutarlı sınav bilgileri bulunabilir.');
   metadata=current;
   if(!['EVET','HAYIR',''].includes(text(16)))throw Error('Alternatif Felsefe EVET veya HAYIR olmalıdır.');
   questions.push(highSchoolQuestion.parse({test:text(6),lesson:text(7),subLesson:text(8),booklet:text(9),number:number(10),testNumber:number(11),answer:text(12),topic:text(13),outcomeCode:text(14),outcomeName:text(15),alternative:text(16)==='EVET'}));
  }catch(e){throw Error(`Excel satır ${i+2}: ${e instanceof z.ZodError?e.issues.map(x=>x.path.join('.')+': '+x.message).join('; '):(e as Error).message}`)}
 }
 return highSchoolKeySchema.parse({metadata,questions});
}
