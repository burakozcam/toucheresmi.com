import path from 'node:path';
import {academicGradeKey,academicBranchKey} from '../lib/academic-grade';
import {sameStudentIdentity} from '../lib/student-identity';
import type {HighSchoolQuestion} from '../lib/high-school-key';
import type {YksScoredRow,YksRow} from '../lib/yks-core';
import {academicSignature,metricMean,academicDevelopment,type AcademicObservation} from '../lib/academic-development';
import {drawBrandLogo} from './brand-logo';
const PDFDocument=require('pdfkit');
export type YksReportContext={academicYear?:string;schoolId:string;schoolName:string;examName:string;examType:string;language?:string|null;recordedAt?:string;examDate:string|null;revision:number;evaluationId:string;snapshot:any;questions:HighSchoolQuestion[];sourceRows:YksRow[];history?:AcademicObservation[];historyDateLabel?:string;linkedTyt?:{snapshot:any;id:string}|null;demo?:boolean};
export function questionAnalysis(context:YksReportContext,student:YksScoredRow){
 const row=context.sourceRows.find(r=>r.line===student.line);if(!row)return [];
 return context.questions.filter(q=>q.booklet===student.booklet).filter(q=>student.religion==='alternative'?q.lesson!=='Din Kültürü':!q.alternative).map(q=>{
  const binding=context.snapshot.profile.tests.find((b:any)=>b.test===q.test),position=q.alternative?(context.snapshot.profile.alternativeStart??context.snapshot.rules.alternativeStart??0)+q.number-1:q.testNumber;
  const mark=binding?row.blocks[binding.block]?.[position-1]?.trim()??'':'';
  const state=q.answer==='X'?'İptal':['H','T'].includes(q.answer)||mark===q.answer?'Doğru':!mark||mark==='*'&&context.snapshot.rules.multipleMark==='blank'?'Boş':'Yanlış';
  return {test:q.test,lesson:q.lesson,number:q.number,key:q.answer,mark:mark||'—',state,outcomeCode:q.outcomeCode||'',outcomeName:q.outcomeName||'',topic:q.topic||''};
 });
}
export function yksStudentReport(context:YksReportContext,line:number){
 const matches=context.snapshot.students.filter((s:YksScoredRow)=>s.line===line);if(matches.length!==1||matches[0].held||matches[0].issues.length)throw Error('Öğrenci satırı tekil ve değerlendirilmiş olmalı.');
 const student=matches[0] as YksScoredRow,cohort=context.snapshot.students.filter((s:YksScoredRow)=>!s.held&&!s.issues.length&&academicSignature(s)===academicSignature(student)),classmates=cohort.filter((s:YksScoredRow)=>academicGradeKey(s.grade)===academicGradeKey(student.grade)&&academicBranchKey(s.branch)===academicBranchKey(student.branch));
 const rank=(rows:YksScoredRow[])=>1+rows.filter(s=>s.total.net>student.total.net+1e-8).length;
 const answers=questionAnalysis(context,student),outcomes=new Map<string,{label:string;correct:number;wrong:number;blank:number;questions:number}>();
 for(const q of answers){if(q.state==='İptal'||!q.outcomeCode&&!q.outcomeName)continue;const key=JSON.stringify([q.lesson,q.outcomeCode,q.outcomeName]),v=outcomes.get(key)??{label:[q.lesson,q.outcomeCode,q.outcomeName].filter(Boolean).join(' · '),correct:0,wrong:0,blank:0,questions:0};v.questions++;if(q.state==='Doğru')v.correct++;else if(q.state==='Yanlış')v.wrong++;else v.blank++;outcomes.set(key,v);}
 const linked=context.linkedTyt?.snapshot.students.filter((s:YksScoredRow)=>s.studentId&&s.studentId===student.studentId&&sameStudentIdentity(s,student)&&!s.held&&!s.issues.length)??[];
 return {student,answers,outcomes:[...outcomes.values()],school:{rank:rank(cohort),count:cohort.length},classroom:{rank:rank(classmates),count:classmates.length},lessons:Object.entries(student.lessons).map(([name,m])=>({name,...m,school:metricMean(cohort,'lessons',name),classroom:metricMean(classmates,'lessons',name)})),history:academicDevelopment(context.history??[],5),linkedTyt:linked.length===1?linked[0]:null};
}
const num=(v:unknown)=>typeof v==='number'&&Number.isFinite(v)?v.toLocaleString('tr-TR',{maximumFractionDigits:2}):'—';
/** Scoped data only. A4, embedded Turkish fonts, wrapped rows and explicit continuation pages. */
export function yksReportPdf(context:YksReportContext,options:{kind:'cards'|'school'|'classes';line?:number;grade?:string;branch?:string}):Promise<Buffer>{return new Promise((resolve,reject)=>{
 const doc=new PDFDocument({size:'A4',margin:32,autoFirstPage:false,bufferPages:true,info:{Title:'YKS sınav raporu',Author:'Kurumsal Sınav'}}),chunks:Buffer[]=[];
 doc.on('data',(b:Buffer)=>chunks.push(b));doc.on('end',()=>resolve(Buffer.concat(chunks)));doc.on('error',reject);
 doc.registerFont('R',path.join(__dirname,'../assets/fonts/LiberationSans-Regular.ttf'));doc.registerFont('B',path.join(__dirname,'../assets/fonts/LiberationSans-Bold.ttf'));
 let y=32,title='';let tableHeader:{cells:string[];sizes:number[]}|null=null;const width=531,bottom=778;
 const text=(value:string,x:number,top:number,w=width,size=9,bold=false)=>doc.font(bold?'B':'R').fontSize(size).fillColor('#172d3b').text(value,x,top,{width:w,lineGap:2});
 function page(label:string){title=label;doc.addPage();drawBrandLogo(doc,32,30,26);text('KURUMSAL SINAV',68,30,490,15,true);text(label,68,51,490,10,true);y=77;text(context.examName,32,y,width,12,true);y+=doc.heightOfString(context.examName,{width})+8;const scope=`${context.schoolName} · ${context.examType==='LISE_GENEL'?'Genel lise':context.examType}${context.language?' · '+context.language:''} · ${context.examDate||'Sınav tarihi belirtilmedi'} · Sürüm ${context.revision}`;doc.font('R').fontSize(8);const scopeHeight=doc.heightOfString(scope,{width,lineGap:2});text(scope,32,y,width,8);y+=scopeHeight+18;}
 function ensure(height:number){if(y+height>bottom)page(title.replace(/(?: · devam)+$/,'')+' · devam');}
 function paragraph(value:string,bold=false){tableHeader=null;y+=5;doc.font(bold?'B':'R').fontSize(9);const h=doc.heightOfString(value,{width,lineGap:2})+10;ensure(h);text(value,32,y,width,9,bold);y+=h;}
 function row(cells:string[],sizes:number[],header=false){doc.font(header?'B':'R').fontSize(8);const h=Math.max(22,...cells.map((c,i)=>doc.heightOfString(c,{width:width*sizes[i]-10,lineGap:2})+10));if(y+h>bottom){page(title.replace(/(?: · devam)+$/,'')+' · devam');if(!header&&tableHeader)row(tableHeader.cells,tableHeader.sizes,true);}if(header)tableHeader={cells,sizes};let x=32;cells.forEach((c,i)=>{const w=width*sizes[i];doc.rect(x,y,w,h).fillAndStroke(header?'#e6edf2':'#ffffff','#c1cbd2');text(c,x+5,y+5,w-10,8,header);x+=w;});y+=h;}
 const students=(context.snapshot.students as YksScoredRow[]).filter(s=>!s.held&&!s.issues.length&&(!options.line||s.line===options.line)&&(!options.grade||academicGradeKey(s.grade)===academicGradeKey(options.grade))&&(!options.branch||academicBranchKey(s.branch)===academicBranchKey(options.branch)));
 if(!students.length){reject(Error('Seçimde değerlendirilmiş öğrenci yok.'));return;}
 try{
 if(options.kind==='cards')for(const student of students){const model=yksStudentReport(context,student.line);page('ÖĞRENCİ SONUÇ VE ANALİZ BELGESİ');if(context.demo)paragraph('TAMAMEN SENTETİK DEMO — gerçek öğrenci veya kurum kaydı değildir.',true);
 paragraph(`${student.name} · Öğrenci no ${student.studentNo||'Eksik — manuel kontrol'} · ${student.grade}/${student.branch} · Kitapçık ${student.booklet}`,true);
 row(['Doğru','Yanlış','Boş','İptal','Toplam net'],[.2,.2,.2,.2,.2],true);row([student.total.correct,student.total.wrong,student.total.blank,student.total.cancelled,student.total.net].map(num),[.2,.2,.2,.2,.2]);
 const scoring=(student as any).scoring;paragraph(`Deneme puanı: ${scoring?.score??'Hesaplanmadı'}${scoring?.reason?' · '+scoring.reason:''}. Puan yöntemi: ${context.snapshot.scoring?.label??'Profil seçilmedi'}. Resmî ÖSYM puanı veya yerleştirme sonucu değildir.`);
 if(context.snapshot.scoring)paragraph(`Profil: ${context.snapshot.scoring.spec.name} · sürüm ${context.snapshot.scoring.revision} · yöntem ${context.snapshot.scoring.spec.method} · doğrulama ${context.snapshot.scoring.spec.verification}`);
 paragraph(`Net sırası · Kurum ${model.school.rank}/${model.school.count} · Sınıf/şube ${model.classroom.rank}/${model.classroom.count}. Katılım, bu kaynakta aynı yapıyla değerlendirilmiş kayıtlardır. Genel/Türkiye sırası hesaplanmadı.`);
 row(['Test / ders / alt ders','Soru','D','Y','B','İptal','Net'],[.4,.1,.1,.1,.1,.1,.1],true);
 for(const [group,label]of [['tests','Test'],['lessons','Ders'],['subLessons','Alt ders']] as const)for(const [name,m]of Object.entries(student[group]))row([label+' · '+name,m.capacity,m.correct,m.wrong,m.blank,m.cancelled,m.net].map(v=>typeof v==='number'?num(v):v),[.4,.1,.1,.1,.1,.1,.1]);
 ensure(180);paragraph('Ders netleri ve gerçek grup ortalamaları',true);
 for(const m of model.lessons){doc.font('R').fontSize(8);const h=Math.max(25,doc.heightOfString(m.name,{width:170,lineGap:2})+5);ensure(h);text(m.name,32,y,170,8);const baseline=230,scale=130/Math.max(1,m.capacity);doc.moveTo(baseline-50,y+14).lineTo(365,y+14).strokeColor('#99a8b2').stroke();const value=m.net*scale;doc.rect(value<0?baseline+value:baseline,y+4,Math.max(1,Math.abs(value)),8).fill('#274e65');text(`${num(m.net)} / sınıf ${num(m.classroom?.net)} / kurum ${num(m.school?.net)}`,375,y,188,7);y+=h;}
 if(model.linkedTyt){paragraph(`Açık TYT bağlantısı: ${context.linkedTyt!.id}. Aynı kurum öğrenci ID’si doğrulandı.`,true);row(['TYT net','AYT net','Birleşik puan'],[.33,.33,.34],true);row([num(model.linkedTyt.total.net),num(student.total.net),String(scoring?.score??'Hesaplanmadı')],[.33,.33,.34]);}
 paragraph(`Net = doğru${context.snapshot.profile.wrongPenalty===0?'':` − yanlış/${context.snapshot.profile.wrongPenalty??4}`}. X iptal edilen sorudur ve nete katılmaz; H/T herkese doğru kuralı olarak uygulanır.`);paragraph('Güçlü ve tekrar edilebilecek dersler',true);for(const m of model.lessons)paragraph(`${m.name}: ${m.capacity-m.cancelled<5?'Yorum için sınırlı soru':m.correct/Math.max(1,m.capacity-m.cancelled)>=.8?'En az %80 doğru gözlemi':'Tekrar edilebilecek alan'} · ${m.correct}/${m.capacity-m.cancelled} doğru.`);paragraph('Soru bazında öğrenci cevabı / anahtar',true);row(['Test / ders','Soru','Öğrenci','Anahtar','Durum'],[.45,.1,.15,.15,.15],true);for(const q of model.answers)row([q.test+' / '+q.lesson,String(q.number),q.mark,q.key,q.state],[.45,.1,.15,.15,.15]);
 paragraph('Gerçek kazanım analizi',true);if(!model.outcomes.length)paragraph('Cevap anahtarında kazanım bilgisi bulunmuyor; kazanım başarısı üretilmedi.');for(const o of model.outcomes)row([o.label,`${o.correct} D / ${o.wrong} Y / ${o.blank} B`,num(o.correct/o.questions*100)+'%'],[.6,.25,.15]);
 paragraph('Gerçek konu bilgileri',true);const topics=new Map<string,{correct:number;count:number}>();for(const q of model.answers){if(!q.topic||q.state==='İptal')continue;const key=q.lesson+' · '+q.topic,v=topics.get(key)??{correct:0,count:0};v.count++;if(q.state==='Doğru')v.correct++;topics.set(key,v);}if(!topics.size)paragraph('Cevap anahtarında konu bilgisi bulunmuyor.');for(const [name,v]of topics)row([name,`${v.correct}/${v.count} doğru`,num(v.correct/v.count*100)+'%'],[.6,.25,.15]);paragraph('Son karşılaştırılabilir kayıtlar'+(context.historyDateLabel?' · '+context.historyDateLabel:''),true);paragraph(model.history.note);if(!model.history.exams.length)paragraph('Bu öğrenci için karşılaştırılabilir geçmiş kayıt bulunmuyor.');for(const e of [...model.history.exams].reverse())row([e.name,e.date.slice(0,10),num(e.student.total.net)],[.6,.25,.15]);
 }else{
  page(options.kind==='school'?'KURUM BAŞARI RAPORU':'SINIF VE ŞUBE KARŞILAŞTIRMASI');paragraph(`${students.length} değerlendirilmiş katılımcı. ${context.snapshot.counts.held} bekletilen, ${context.snapshot.counts.pending} kontrol bekleyen kaynak satırı sıralamaya alınmadı. Kurum nüfusu bilinmediğinden katılım yüzdesi üretilmedi.`);
  const groups=new Map<string,YksScoredRow[]>();for(const s of students){const key=s.grade+'/'+s.branch+' · '+academicSignature(s);groups.set(key,[...(groups.get(key)??[]),s]);}
  for(const members of groups.values()){paragraph(`${members[0].grade}/${members[0].branch} · ${members.length} katılımcı`,true);row(['Ders','Ort. doğru','Ort. yanlış','Ort. boş','Ort. net'],[.4,.15,.15,.15,.15],true);for(const name of Object.keys(members[0].lessons)){const m=metricMean(members,'lessons',name)!;row([name,num(m.correct),num(m.wrong),num(m.blank),num(m.net)],[.4,.15,.15,.15,.15]);}}
  paragraph('Toplam net dağılımı (sayısal aralık / katılımcı)',true);const bins=new Map<number,number>();for(const s of students){const bucket=Math.floor(s.total.net/10)*10;bins.set(bucket,(bins.get(bucket)??0)+1);}for(const [bucket,count]of [...bins].sort((a,b)=>a[0]-b[0]))row([`${bucket} ≤ net < ${bucket+10}`,String(count)],[.7,.3]);
  row(['Öğrenci no / ad','Sınıf','D','Y','B','Net'],[.45,.15,.1,.1,.1,.1],true);for(const s of students)row([s.studentNo+' · '+s.name,s.grade+'/'+s.branch,num(s.total.correct),num(s.total.wrong),num(s.total.blank),num(s.total.net)],[.45,.15,.1,.1,.1,.1]);
 }
 const range=doc.bufferedPageRange();for(let i=0;i<range.count;i++){doc.switchToPage(i);text(`Kurumsal Sınav · ${context.demo?'Sentetik demo · ':''}${i+1}/${range.count} · Deneme değerlendirmesi; resmî sonuç değildir.`,32,795,width,7);}
 doc.end();
 }catch(error){doc.destroy();reject(error);}
});}
