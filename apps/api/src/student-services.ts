import {summarizeStudentNote} from '../lib/note-summary';
import {opticalAccountSnapshot} from './result-student-links';
import {readResultSnapshot} from "./result-snapshot-validation";
import {prisma} from './db';
import {studentExam,studentInsights,type StudentExam} from './student-insights';
import {resultStudent} from './reader-core';
import {isDeleted,mergeStudentData,snapshotFingerprint} from './result-data';
import {opticalSummary} from './optical-core';
import {SecurityError} from './security-errors';
import {assistantReply,recognize,intentPhrases,type Intent} from './student-assistant';
import {studentWeather} from './student-weather';
import {z} from 'zod';
import type {Snapshot} from './optical-review';
import {activityKinds} from '../lib/kai-activities';
import {parseKaiInternet} from '../lib/kai-internet';

const assistantIntentSchema=z.enum(Object.keys(intentPhrases) as [Intent,...Intent[]]);
export const assistantInput=z.object({message:z.string().trim().min(1,"Sorunuzu yazın.").max(500,"Sorunuz en fazla 500 karakter olabilir."),context:z.object({intent:assistantIntentSchema.optional(),lastIntent:assistantIntentSchema.optional(),examId:z.string().max(100).optional(),lesson:z.string().max(80).optional(),outcome:z.string().max(200).optional(),activity:z.object({kind:z.enum(activityKinds),step:z.number().int().min(0).max(2)}).strict().optional()}).strict().optional()}).strict();
export async function accountInsights(userId:string,limit:3|5|10=5,onlyComparable=false,mistakePage?:number){
 // Select lightweight grants first. Snapshot JSON is loaded only for candidate exam groups.
 const access=await prisma.studentResultAccess.findMany({where:{userId,result:{studentPublished:true,nextRevision:null,school:{active:true}}},select:{id:true,studentNo:true,result:{select:{id:true,keyId:true,academicYear:true,createdAt:true,key:{select:{publication:{select:{examDate:true,publisher:{select:{name:true}}}}}}}}},orderBy:[{result:{createdAt:'desc'}},{id:'asc'}],take:mistakePage===undefined?100:10001});
 if(mistakePage!==undefined&&access.length>10000)throw new SecurityError(422,'Yanlış defteri 10.000 kaynak kaydı sınırını aşıyor; kurumunuzdan destek isteyin.');
 const cohorts=[...new Set(access.map(a=>a.result.keyId+'\0'+a.result.academicYear))],pageCohorts=mistakePage===undefined?null:new Set(cohorts.slice((mistakePage-1)*10,mistakePage*10));
 const seen=new Set<string>(),exams:StudentExam[]=[];
 for(const candidate of access){const cohort=candidate.result.keyId+'\0'+candidate.result.academicYear;if(seen.has(cohort)||pageCohorts&&!pageCohorts.has(cohort))continue;seen.add(cohort);
 const grants=access.filter(a=>a.result.keyId===candidate.result.keyId&&a.result.academicYear===candidate.result.academicYear),rows=await prisma.opticalResult.findMany({where:{id:{in:grants.map(a=>a.result.id)},studentPublished:true,nextRevision:null,school:{active:true}},select:{id:true,seriesId:true,schoolId:true,academicYear:true,snapshot:true,createdAt:true},orderBy:{createdAt:'asc'}});
 let combined:Snapshot|undefined;
 for(const row of rows){if(isDeleted(row.snapshot))continue;const grant=grants.find(g=>g.result.id===row.id)!,visible=await opticalAccountSnapshot(prisma,row,readResultSnapshot(row.snapshot),grant.studentNo,userId);if(!visible)continue;const snapshot=visible as Snapshot,own=resultStudent(snapshot,grant.studentNo) as Snapshot['data']['students'][number],data={...snapshot.data,students:[own]};
 if(combined){if(snapshotFingerprint(combined)!==snapshotFingerprint(snapshot))throw new SecurityError(409,'Sınav yüklemeleri farklı anahtar sürümlerinde; kurumunuzdan kontrol isteyin.');const merged=mergeStudentData(combined.data,data);combined={...snapshot,data:merged,summary:opticalSummary(merged,snapshot.penalty)};}else combined={...snapshot,data,summary:opticalSummary(data,snapshot.penalty)};}
 if(!combined)continue;if(combined.data.students.length!==1)throw new SecurityError(409,'Öğrenci bağlantıları tutarlı değil; kurumunuzdan kontrol isteyin.');
 exams.push({...studentExam(combined,combined.data.students[0].id,candidate.id,candidate.result.createdAt),...(mistakePage!==undefined?{publisher:candidate.result.key?.publication?.publisher?.name??'',examDate:candidate.result.key?.publication?.examDate?.toISOString()??null}:{})});if(exams.filter(e=>!onlyComparable||e.scale===exams[0].scale).length===limit)break;
 }
 return {...studentInsights(exams,limit,onlyComparable),...(mistakePage===undefined?{}:{page:mistakePage,hasMore:cohorts.length>mistakePage*10})};
}
/** Mirrors Announcement Center's date/source rules; role targets never become public to students. */
export async function studentAnnouncements(schoolId:string|null|undefined,userId?:string){
 const now=new Date();return prisma.announcement.findMany({where:{AND:[{state:'ACTIVE',startsAt:{lte:now},OR:[{endsAt:null},{endsAt:{gt:now}}]},{OR:[{audience:'ALL'},...(schoolId?[{audience:'SCHOOL_IDS',targets:{some:{targetId:schoolId}}}]:[]),...(userId?[{audience:'USER_IDS',targets:{some:{targetId:userId}}}]:[])]},{OR:[{source:{not:'ANSWER_KEY'}},{publication:{published:true,publishedAt:{lte:now},publisher:{active:true},OR:[{opticalKey:{active:true}},{files:{some:{category:'ANSWER_KEY'}}}]}}]}]},select:{id:true,title:true,summary:true,category:true,source:true,sourceEvent:true,releaseDate:true,createdAt:true,updatedAt:true,startsAt:true,publication:{select:{id:true,examName:true,grade:true,published:true,publishedAt:true,publisher:{select:{name:true,active:true}},opticalKey:{select:{active:true}},_count:{select:{files:{where:{category:'ANSWER_KEY'}}}}}}},orderBy:[{startsAt:'desc'},{id:'desc'}],take:100});
}
export async function studentWeatherLocation(schoolId:string|null|undefined){
 if(!schoolId)return undefined;
 const school=await prisma.school.findFirst({where:{id:schoolId,active:true},select:{city:true,district:true}});
 return school?{city:school.city,district:school.district}:undefined;
}
export async function respondToStudent(input:unknown,insights:ReturnType<typeof studentInsights>,announcements:Awaited<ReturnType<typeof studentAnnouncements>>,activity:Parameters<typeof assistantReply>[4]&{location?:{city:string|null;district:string|null}}={}){
 const parsedInput=assistantInput.parse(input),message=parsedInput.message;
 let context=parsedInput.context?{...parsedInput.context}:undefined;
 if(context?.examId&&!insights.exams.some(e=>e.id===context.examId))throw new SecurityError(404,'Bu sınav bağlamına erişim yok.');
 if(parseKaiInternet(message))return assistantReply(message,insights,context,announcements,activity);
 if(/^notumu özetle:/i.test(message)){const content=message.slice(message.indexOf(':')+1).trim();return {text:summarizeStudentNote(content),context:{...context,lastIntent:'notes' as const},scope:'Yalnız bu mesajda paylaştığın not. Yeni bilgi veya açıklama eklenmedi.'}}
 if(message==='Sonucumu göster')return assistantReply('Son sonucumu göster',insights,context,announcements,activity);
 if(/yanlışlarımı izleyerek öğren/i.test(message)){const exam=insights.exams[0];return {text:!exam?'Henüz erişebildiğin yayımlanmış sınav yok.':exam.wrongQuestions?.length?'Son sınavındaki yanlış soruları derslerine göre inceleyebilirsin.':'Son sınavında yanlış yapılan soru yok.',wrongQuestions:exam?.wrongQuestions??[],context:{intent:'latest' as const,examId:exam?.id},actions:exam?[{kind:'report' as const,id:exam.id,label:'Karnemi aç'}]:[]};}
 if(/(?:en\s+son|son\s+sınav|son\s+deneme)/i.test(message)&&!/önceki|geçen/i.test(message))if(context){context.examId=insights.exams[0]?.id;context.outcome=undefined;context.lesson=undefined;}
 const parsed=recognize(message,insights.exams.flatMap(exam=>exam.lessons.map(row=>row.lesson)),context);
 if(parsed.intent==='weather')return{text:await studentWeather(activity.location,/yarin|yarın/i.test(message)),context:{...context,lastIntent:'weather' as const}};
 if((parsed.intent==='wrong'||parsed.intent==='outcomes')&&/soru|numara|goster|göster/i.test(message)){
  const exam=parsed.previous?insights.exams[1]:insights.exams.find(value=>value.id===context?.examId)??insights.exams[0];
  if(!exam)return{text:'Bu soru için erişime açık yayımlanmış sınav verisi yok.',context};
  const number=message.match(/(\d+)\.?\s*soru|soru(?:nun|su)?\s*(\d+)/i),questionNumber=number?Number(number[1]??number[2]):undefined;
  const questions=(exam.wrongQuestions??[]).filter(question=>(!parsed.lesson||question.lesson===parsed.lesson)&&(!questionNumber||question.number===questionNumber));
  return{text:questions.length?`${exam.name} sınavındaki yanlış sorular ve kazanımları aşağıda.`:'Seçtiğin sınav veya derste gösterilecek yanlış soru bulunmuyor.',wrongQuestions:questions,context:{intent:parsed.intent,examId:exam.id,lesson:parsed.lesson??context?.lesson}};
 }
 if(parsed.intent==='videos'){
  const exam=parsed.previous?insights.exams[1]:insights.exams.find(value=>value.id===context?.examId)??insights.exams[0];
  if(!exam)return{text:'Bu soru için erişime açık yayımlanmış sınav verisi yok.',context};
  const numberMatch=message.match(/(\d+)\.?\s*soru|soru(?:nun|su)?\s*(\d+)/i),number=numberMatch?.[1]??numberMatch?.[2];
  let questions=exam.wrongQuestions??[];
  if(parsed.lesson)questions=questions.filter(question=>question.lesson===parsed.lesson);
  if(context?.outcome&&!/yanlışlarımın videolarını göster/i.test(message))questions=questions.filter(question=>question.outcome===context.outcome);
  const normalized=message.toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i');
  const matchingTopics=questions.filter(question=>{const words=question.outcome.toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').split(/\s+/).filter(word=>word.length>3);return words.length&&words.every(word=>normalized.includes(word));});
  if(matchingTopics.length)questions=matchingTopics;
  if(number)questions=questions.filter(question=>question.number===Number(number));
  const resultContext={intent:'videos' as const,examId:exam.id,lesson:parsed.lesson??context?.lesson,...(questions[0]?.outcome?{outcome:questions[0].outcome}:{})};
  return{text:questions.length?'Yanlış soruların ve kazanım eşleşmeleri aşağıda. İlgili konuyu YouTube’da arayıp kendi seçtiğin videoyu izleyebilirsin.':'Bu sınavda seçtiğin ders veya soruya ait yanlış kazanım kaydı yok.',wrongQuestions:questions,context:resultContext};
 }
 return assistantReply(message,insights,context,announcements,activity);
}
