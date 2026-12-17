import {z} from 'zod';
// Physical reader fields, independent of TYT/AYT curriculum. One byte per CP1254 cell.
export const yks129={id:'yks:sekonic-129:v1',name:'Optik 129 · SEKONIC',version:'129-222-v1',width:222,
 fields:{schoolCode:{start:4,length:8},studentNo:{start:12,length:5},name:{start:17,length:20},identityOrPhone:{start:37,length:11},area:{start:48,length:1},grade:{start:49,length:2},branch:{start:51,length:1},group:{start:52,length:3},session:{start:55,length:1},booklet:{start:56,length:1}},
 literals:[{start:1,text:'129'}],blocks:[{id:'block1',start:57,length:40},{id:'block2',start:97,length:46},{id:'block3',start:143,length:40},{id:'block4',start:183,length:40}],physicalCapacity:166} as const;
export const tyt129Profile={id:'tyt:129:v1',name:'TYT · 120 aktif soru',formatId:yks129.id,version:1,examType:'TYT',activeCapacity:120,wrongPerCorrect:4,cancelledRule:'exclude',universalCorrectRule:'all',
 tests:[{test:'Türkçe',block:0,count:40},{test:'Sosyal Bilimler',block:1,count:20},{test:'Temel Matematik',block:2,count:40},{test:'Fen Bilimleri',block:3,count:20}],
 alternativeVerified:false,alternativeStart:null};
export const yks129Fmt=`61=46=04=D=*= =\r\n01=01=10=10=K=D=1=X2=KOD-1=\r\n10=10=10=10=K=D=2=X2=KOD-2=\r\n30=30=02=02=K=D=9=X2=KOD-3=\r\n01=10=02=09=K=D=0123456789=X2=OKUL KODU=\r\n01=10=11=15=K=D=0123456789=X2=ÖĞRENCİ NO=\r\n33=61=02=21=K=D=ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ=X2=ADI SOYADI=\r\n20=29=02=12=K=D=0123456789=X2=TC/TEL=\r\n02=08=22=22=K=D=1 2 3 4=X2=ALAN=\r\n01=09=18=18=K=D=  1 1 1  =X2=SINIF-1=\r\n01=09=18=18=K=D=9 0 1 2 M=X2=SINIF-2=\r\n01=29=19=19=K=D=ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ=X2=ŞUBE=\r\n20=29=14=16=K=D=0123456789=X2=GRUP=\r\n10=11=34=34=K=D=12=X2=OTURUM NO=\r\n13=13=08=10=K=Y=A B=X2=KİTAPÇIK=\r\n16=55=24=28=K=Y=ABCDE=X2=TÜRKÇE=\r\n16=61=30=34=K=Y=ABCDE=X2=SOSYAL BİLİMLER=\r\n16=55=36=40=K=Y=ABCDE=X2=MATEMATİK=\r\n16=55=42=46=K=Y=ABCDE=X2=FEN BİLİMLERİ=\r\n`;
/** Boundary check only. Never install this format in the legacy reader registry. */
export function isYks129Layout(value:unknown){const v=value as any;return !!v&&v.lineLength===222&&Array.isArray(v.lessons)&&v.lessons.length===4&&v.lessons.every((l:any,i:number)=>!!l&&l.start===yks129.blocks[i].start&&l.length===yks129.blocks[i].length);}
export const yksRulesSchema=z.object({multipleMark:z.enum(['wrong','blank']),religion:z.enum(['religion','alternative']),
 alternativeStart:z.number().int().min(21).max(42).nullable().default(null),
 overrides:z.array(z.object({line:z.number().int().positive().max(5000),booklet:z.enum(['A','B']).optional(),religion:z.enum(['religion','alternative']).optional(),
 name:z.string().trim().min(1).max(100).optional(),studentNo:z.string().trim().max(30).regex(/^\d*$/).optional(),grade:z.string().trim().regex(/^(|9|09|10|11|12|M)$/).optional(),branch:z.string().trim().max(20).optional(),
 studentId:z.string().max(100).optional(),holdReason:z.string().trim().min(3).max(300).optional()}).strict()).max(5000).default([]),
 note:z.string().trim().max(500).default(''),ackWarnings:z.boolean().default(false)}).strict().superRefine((v,c)=>{if(new Set(v.overrides.map(o=>o.line)).size!==v.overrides.length)c.addIssue({code:'custom',message:'Aynı satır için birden fazla düzeltme gönderilemez.'});});
export type YksRules=z.output<typeof yksRulesSchema>;
