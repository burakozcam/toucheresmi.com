import {z} from 'zod';
import {yksEncodings} from './yks-text';
import {yks129,tyt129Profile,yks129Fmt,yksRulesSchema} from './yks-format';
import {standardHighSchool} from './high-school-key';

export const yksExamTypes=['TYT','AYT','YDT','LISE_GENEL'] as const;
export const fieldNames=['schoolCode','studentNo','grade','branch','identityOrPhone','booklet','name','area','session','group'] as const;
const field=z.object({start:z.number().int().min(1).max(2000),length:z.number().int().min(1).max(200)}).strict();
export const academicBindingSchema=z.object({examType:z.enum(yksExamTypes),tests:z.array(z.object({test:z.string().min(1).max(80),block:z.number().int().min(0).max(7)}).strict()).min(1).max(8),wrongPenalty:z.number().int().min(0).max(10).optional(),alternativeStart:z.number().int().min(1).max(2000).nullable(),sessionValues:z.array(z.string().regex(/^[A-Z0-9]$/)).max(10)}).strict();
export const yksFormatSpecSchema=z.object({name:z.string().trim().min(3).max(160),description:z.string().max(1000).default(''),width:z.number().int().min(80).max(2000),encoding:z.enum(yksEncodings).default('auto'),
 fields:z.object(Object.fromEntries(fieldNames.map(n=>[n,field.optional()])) as Record<typeof fieldNames[number],z.ZodOptional<typeof field>>).strict(),
 blocks:z.array(z.object({id:z.string().regex(/^[a-zA-Z0-9_-]{1,30}$/),start:z.number().int().positive().max(2000),length:z.number().int().min(1).max(300)}).strict()).min(1).max(8),
 literals:z.array(z.object({start:z.number().int().positive(),text:z.string().min(1).max(100)}).strict()).max(20).default([]),
 booklets:z.array(z.enum(['A','B','C','D'])).min(1).max(4),areaCodes:z.array(z.string().regex(/^[A-Z0-9]$/)).max(10).default([]),profiles:z.array(academicBindingSchema).max(4),status:z.enum(['DRAFT','ACTIVE','ARCHIVED']),originalFmt:z.string().max(64000).default(''),
}).strict().superRefine((s,c)=>{
 const fail=(message:string)=>c.addIssue({code:'custom',message});const occupied=new Set<number>();
 for(const f of [...Object.values(s.fields).filter(Boolean),...s.blocks,...s.literals.map(l=>({start:l.start,length:l.text.length}))] as {start:number;length:number}[]){if(f.start+f.length-1>s.width)fail('Alan satır sınırını aşıyor.');for(let p=f.start;p<f.start+f.length;p++){if(occupied.has(p))fail('TXT karakter alanları çakışıyor.');occupied.add(p)}}
 if(!s.fields.name||!s.fields.booklet)fail('Ad soyad ve kitapçık alanı gerekir.');
 if(new Set(s.booklets).size!==s.booklets.length||new Set(s.blocks.map(b=>b.id)).size!==s.blocks.length||new Set(s.profiles.map(p=>p.examType)).size!==s.profiles.length)fail('Kitapçık, blok ve profil kimlikleri yinelenemez.');
 if(s.status==='ACTIVE'&&!s.profiles.length)fail('Etkin format için açık akademik profil eşlemesi gerekir.');
 for(const p of s.profiles){if(p.examType==='LISE_GENEL'){if(p.wrongPenalty===undefined)fail('Genel lise için net kuralını açıkça tanımlayın.');if(p.alternativeStart!==null)fail('Genel lise alternatif alan kullanmaz; dersleri açıkça eşleyin.');if(new Set(p.tests.map(t=>t.test)).size!==p.tests.length||new Set(p.tests.map(t=>t.block)).size!==p.tests.length||p.tests.some(t=>!s.blocks[t.block]))fail('Genel lise testleri tekil ve mevcut bloklara açıkça eşlenmeli.');continue;}if(p.wrongPenalty!==undefined&&p.wrongPenalty!==4)fail('TYT/AYT/YDT net kuralı değiştirilemez.');const tests=standardHighSchool[p.examType];if(p.tests.length!==Object.keys(tests).length||new Set(p.tests.map(t=>t.test)).size!==p.tests.length||new Set(p.tests.map(t=>t.block)).size!==p.tests.length)fail('Akademik testler benzersiz ve tam eşlenmeli.');
  for(const t of p.tests){const lessons=tests[t.test],count=lessons?Object.values(lessons).reduce((a,b)=>a+b,0):Infinity,b=s.blocks[t.block];if(!b||b.length<count)fail('Akademik test cevap bloğuna sığmıyor.');if(p.alternativeStart&&lessons?.['Din Kültürü']&&(p.alternativeStart<=count||p.alternativeStart+lessons['Din Kültürü']-1>b.length))fail('Alternatif alan standart testin sonrasında ve blok içinde olmalı.');}
 }
});
export type YksFormatSpec=z.output<typeof yksFormatSpecSchema>;
export type YksPhysicalFormat={id:string;version:string;revision:number;revisionId:string|null;spec:YksFormatSpec;system:boolean;verified:Partial<Record<typeof yksExamTypes[number],boolean>>};
export const palmeFmt=`62=47=04=D=*= =\r\n07=16=02=09=K=D=0123456789=X2=KURUM KODU=\r\n07=16=12=17=K=D=0123456789=X2=ÖĞRENCİ NUMARASI=\r\n02=06=19=19=K=D=09~10~11~12~MZ~=X2=SINIF=\r\n02=30=20=20=K=D=ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ=X2=ŞUBE=\r\n21=30=02=12=K=D=0123456789=X2=T.C=\r\n21=24=16=16=K=D=ABCD=X2=KİTAPÇIK TÜRÜ=\r\n34=62=02=21=K=D=ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ=X2=ADI SOYADI=\r\n17=56=24=28=K=Y=ABCDE=X2=TÜRKÇE- EDEBİYAT=\r\n17=62=30=34=K=Y=ABCDE=X2=SOSYAL=\r\n17=56=36=40=K=Y=ABCDE=X2=MATEMATİK=\r\n17=56=42=46=K=Y=ABCDE=X2=FEN=\r\n01=01=07=16=K=Y=1  2  3  4=X2=ALAN=\r\n28=30=15=15=K=D=1 2=X2=OTURUM=\r\n`;
const bindings=(examType:'TYT'|'AYT',alternativeStart:number|null,sessionValues:string[])=>({examType,tests:Object.keys(standardHighSchool[examType]).map((test,block)=>({test,block})),alternativeStart,sessionValues});
export const systemYksFormats:YksPhysicalFormat[]=[
 {id:yks129.id,version:yks129.version,revision:1,revisionId:null,system:true,verified:{TYT:true},spec:yksFormatSpecSchema.parse({name:yks129.name,width:yks129.width,blocks:yks129.blocks,literals:yks129.literals,fields:yks129.fields,booklets:['A','B'],areaCodes:[],profiles:[bindings('TYT',null,[])],status:'ACTIVE',originalFmt:yks129Fmt})},
 {id:'yks:palme-8051:v1',version:'8051-217-v1',revision:1,revisionId:null,system:true,verified:{AYT:true,TYT:false},spec:yksFormatSpecSchema.parse({name:'Palme TYT-AYT 8051',description:'AYT gerçek 17 kayıtla doğrulandı. TYT yalnız fiziksel eşleme ve sentetik test; alan kodlarının akademik anlamı doğrulanmadı.',width:217,encoding:'auto',fields:{schoolCode:{start:1,length:8},studentNo:{start:9,length:6},grade:{start:15,length:2},branch:{start:17,length:1},identityOrPhone:{start:18,length:11},booklet:{start:29,length:1},name:{start:30,length:20},area:{start:216,length:1},session:{start:217,length:1}},blocks:[{id:'block1',start:50,length:40},{id:'block2',start:90,length:46},{id:'block3',start:136,length:40},{id:'block4',start:176,length:40}],literals:[],booklets:['A','B','C','D'],areaCodes:['1','2','3','4'],profiles:[bindings('TYT',null,['1']),bindings('AYT',41,['2'])],status:'ACTIVE',originalFmt:palmeFmt})},
];
// Keep the proven legacy 129 definition untouched; extend only the new academic reader's inputs.
const override=z.object({...yksRulesSchema.shape.overrides.unwrap().element.shape,booklet:z.enum(['A','B','C','D']).optional(),grade:z.string().trim().regex(/^(|9|09|10|11|12|M|MZ)$/).optional()}).strict();
export const academicRulesSchema=z.object({...yksRulesSchema.shape,alternativeStart:z.number().int().min(1).max(2000).nullable().default(null),overrides:z.array(override).max(5000).default([])}).strict().superRefine((v,c)=>{if(new Set(v.overrides.map(o=>o.line)).size!==v.overrides.length)c.addIssue({code:'custom',message:'Aynı satır için birden fazla düzeltme gönderilemez.'})});
export type AcademicRules=z.output<typeof academicRulesSchema>;
export function bindingId(format:YksPhysicalFormat,examType:string){return format.id===yks129.id?tyt129Profile.id:format.id==='yks:palme-8051:v1'?`${examType.toLowerCase()}:8051:v1`:`${format.id}:${examType}`;}
export function encodeFmt(text:string){return Buffer.from(text.replace(/[ĞİŞğış]/g,c=>String.fromCharCode(({Ğ:208,İ:221,Ş:222,ğ:240,ı:253,ş:254} as Record<string,number>)[c])),'latin1');}
