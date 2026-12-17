import {z} from 'zod';

export const yksScoreTypes=['TYT','SAY','EA','SÖZ','DİL'] as const;
export const tytScoreTests=['Türkçe','Sosyal Bilimler','Temel Matematik','Fen Bilimleri'] as const;
export const aytScoreTests=['Edebiyat-Sosyal Bilimler 1','Sosyal Bilimler 2','Matematik','Fen Bilimleri'] as const;
export const scoreComponents={TYT:{TYT:[...tytScoreTests],AYT:[] as string[]},SAY:{TYT:[...tytScoreTests],AYT:['Matematik','Fen Bilimleri']},EA:{TYT:[...tytScoreTests],AYT:['Edebiyat-Sosyal Bilimler 1','Matematik']},SÖZ:{TYT:[...tytScoreTests],AYT:['Edebiyat-Sosyal Bilimler 1','Sosyal Bilimler 2']},DİL:{TYT:[...tytScoreTests],AYT:[] as string[]}};
export const scoreMethods={ESTIMATED:'KurumsalSınav tahmini deneme puanı',PUBLISHER:'Yayınevine özel doğrulanmış deneme puanı',EMPIRICAL:'İlgili referans sınava ait ampirik deneme modeli'} as const;
export const scoreVerificationLabels={UNVERIFIED:'Yönetici tanımı; yayınevi formülü doğrulanmadı',DOCUMENTED:'Kaynak belgesiyle doğrulanmış',REFERENCE_FIT:'Yalnız ilgili referans sınavda ampirik inceleme'} as const;
export const scoreScopeLabels={GENERAL:'Genel',PUBLISHER:'Yayınevine özel',EXAM:'Sınava özel'} as const;
export const scoreStatusLabels={DRAFT:'Taslak',ACTIVE:'Etkin',ARCHIVED:'Arşivlenmiş'} as const;
// Decimal text is canonical input. No exponent notation, truncation or implicit integer conversion.
export const scoreDecimal=z.string().trim().regex(/^-?(?:0|[1-9]\d{0,6})(?:\.\d{1,9})?$/,'En fazla 9 ondalık basamaklı sonlu bir sayı girin.');
const term=z.object({examType:z.enum(['TYT','AYT']).optional(),test:z.enum([...tytScoreTests,...aytScoreTests]),lesson:z.string().trim().max(100).default(''),subLesson:z.string().trim().max(100).default(''),coefficient:scoreDecimal}).strict();
export const scoreSpecSchema=z.object({
 name:z.string().trim().min(3).max(160),description:z.string().trim().max(2000),scoreType:z.enum(yksScoreTypes),
 scope:z.enum(['GENERAL','PUBLISHER','EXAM']),publisherId:z.string().min(1).max(100).nullable(),publicationId:z.string().min(1).max(100).nullable(),
 method:z.enum(['ESTIMATED','PUBLISHER','EMPIRICAL']),verification:z.enum(['UNVERIFIED','DOCUMENTED','REFERENCE_FIT']),source:z.string().trim().max(4000),
 status:z.enum(['DRAFT','ACTIVE','ARCHIVED']),formula:z.literal('LINEAR_NET'),base:scoreDecimal,terms:z.array(term).min(1).max(40),
 precision:z.number().int().min(0).max(6),rounding:z.enum(['HALF_UP','HALF_EVEN','TRUNCATE']),
 conditions:z.object({requireTurkishOrMathHalfNet:z.boolean()}).strict(),
}).strict().superRefine((v,c)=>{
 const fail=(message:string)=>c.addIssue({code:'custom',message});
 if(v.scope==='GENERAL'&&(v.publisherId||v.publicationId)||v.scope==='PUBLISHER'&&(!v.publisherId||v.publicationId)||v.scope==='EXAM'&&!v.publicationId)fail('Genel/yayınevi/sınav kapsamı ile bağlantıları eşleşmiyor.');
 if(v.method==='PUBLISHER'&&(v.verification!=='DOCUMENTED'||v.source.length<10||v.scope==='GENERAL'))fail('Yayınevi yöntemi için belgelenmiş kaynak ve yayınevi/sınav kapsamı gerekir.');
 if(v.method==='EMPIRICAL'&&(v.verification!=='REFERENCE_FIT'||v.scope!=='EXAM'||v.source.length<10))fail('Ampirik model yalnız kaynaklı ilgili sınava bağlanabilir.');
 if(v.method==='ESTIMATED'&&v.verification!=='UNVERIFIED')fail('Tahmini yöntem doğrulanmış yayınevi etiketi taşıyamaz.');
 if(v.status==='ACTIVE'){
  if(v.scoreType==='DİL')fail('DİL puanlaması gerçek kaynakla doğrulanmadı.');
  const components=scoreComponents[v.scoreType];for(const kind of ['TYT','AYT'] as const){const actual=new Set(v.terms.filter(t=>(t.examType??'TYT')===kind).map(t=>t.test)),required:string[]=components[kind];if(required.some(t=>!actual.has(t as any))||[...actual].some(t=>!required.includes(t)))fail('Puan türünün gerekli TYT/AYT testleri tam ve yalnız bir kez kapsanmalı.');}
 }
 for(let i=0;i<v.terms.length;i++)for(let j=0;j<i;j++){
  const a=v.terms[i],b=v.terms[j];
  if((a.examType??'TYT')===(b.examType??'TYT')&&a.test===b.test&&(!a.lesson||!b.lesson||a.lesson===b.lesson&&(!a.subLesson||!b.subLesson||a.subLesson===b.subLesson)))fail('Aynı soruları kapsayan test/ders/alt ders katsayıları birlikte kullanılamaz.');
 }
 if(v.terms.some(t=>t.subLesson&&!t.lesson))fail('Alt ders katsayısı için ders de seçilmelidir.');
});
export type YksScoreSpec=z.output<typeof scoreSpecSchema>;
export const scoreSelectionSchema=z.object({profileId:z.string().min(1).max(100),revision:z.number().int().positive()}).strict().nullable().default(null);
export type ScoreSelection=z.output<typeof scoreSelectionSchema>;
export function profilePriority(spec:Pick<YksScoreSpec,'scope'>){return {EXAM:0,PUBLISHER:1,GENERAL:2}[spec.scope];}
