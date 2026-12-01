import {reportFonts} from './report-resources';
import {selectedStudents,type ReportOptions} from './result-pdf';
import {reportBenchmarks} from './report-benchmarks';
import {resultGrade} from '../lib/result-grade';
import {decryptIdentity} from './result-identity';
const PDFDocument=require('pdfkit');
const n=(v:unknown)=>typeof v==='number'&&Number.isFinite(v)?v.toLocaleString('tr-TR',{maximumFractionDigits:3}):'—';
/** Dedicated opt-in design. All geometry is measured; continuation pages repeat table headers. */
export function monochromeReportPdf(view:any,options:ReportOptions):Promise<Buffer>{return new Promise((resolve,reject)=>{
 const doc=new PDFDocument({size:'A4',margin:30,autoFirstPage:false,bufferPages:true,info:{Title:view.keyName,Author:'KurumsalSınav'}}),chunks:Buffer[]=[];doc.on('data',(b:Buffer)=>chunks.push(b));doc.on('error',reject);doc.on('end',()=>resolve(Buffer.concat(chunks)));
 const fonts=reportFonts();doc.registerFont('R',fonts.regular);doc.registerFont('B',fonts.bold);const W=535,bottom=785;let y=0,current:any;
 const benchmarks=view.reportResources?.schoolBenchmarks??reportBenchmarks([{data:view.data,summary:view.summary}]);
 const text=(v:any,x:number,t:number,w:number,size=9,bold=false)=>doc.font(bold?'B':'R').fontSize(size).fillColor('#000000').text(String(v??'—'),x,t,{width:w,lineGap:2});
 const height=(v:any,w:number,bold=false)=>{doc.font(bold?'B':'R').fontSize(9);return doc.heightOfString(String(v??'—'),{width:w,lineGap:2});};
 function page(){doc.addPage();y=30;text('KURUMSALSINAV · ÖĞRENCİ KARNESİ',30,y,W,14,true);y+=26;text(view.keyName,30,y,W,11,true);y+=doc.heightOfString(String(view.keyName),{width:W,lineGap:2})+10;if(current){text(`${current.name} · ${current.branch}`,30,y,W);y+=24;}doc.moveTo(30,y-6).lineTo(565,y-6).lineWidth(.5).strokeColor('#000000').stroke();}
 function line(label:string){const h=height(label,W)+10;if(y+h>bottom)page();text(label,30,y,W);y+=h;}
 function table(title:string,headers:string[],widths:number[],rows:any[][]){
  const rowHeight=(cells:any[],bold=false)=>Math.max(24,...cells.map((c,i)=>height(c,W*widths[i]-12,bold)+12));
  function row(cells:any[],bold=false){const h=rowHeight(cells,bold);let x=30;cells.forEach((c,i)=>{const w=W*widths[i];doc.rect(x,y,w,h).lineWidth(.4).strokeColor('#000000').stroke();text(c,x+6,y+6,w-12,9,bold);x+=w;});y+=h;}
  function header(){text(title,30,y,W,11,true);y+=25;row(headers,true);}
  let headerOnly=false;if(y+80>bottom){page();headerOnly=true;}header();
  for(const cells of rows){let remaining=cells.map(c=>String(c??'—'));while(rowHeight(remaining)>bottom-y){if(!headerOnly){page();header();headerOnly=true;continue;}const available=bottom-y-14;const parts=remaining.map((v,i)=>{let lo=0,hi=v.length;while(lo<hi){const mid=Math.ceil((lo+hi)/2);if(height(v.slice(0,mid),W*widths[i]-12)<=available)lo=mid;else hi=mid-1;}return v.slice(0,lo);});row(parts);remaining=remaining.map((v,i)=>v.slice(parts[i].length));page();header();headerOnly=true;}row(remaining);headerOnly=false;}y+=16;
 }
 try{for(const student of selectedStudents(view,options)){current=student;const start=doc.bufferedPageRange().count;page();const r=view.summary.find((r:any)=>r.id===student.id),rank=view.rankings[student.id]??{},school=benchmarks.grades[resultGrade(student.branch)]??benchmarks.all;
 let no=String(student.studentNo??student.id);if(no.startsWith('tc-'))no='—';else if(options.hideIdentity&&/^\d{11}$/.test(no))no='***********';
 line(`Kurum: ${[view.schoolName,view.reportMetadata?.city,view.reportMetadata?.district].filter(Boolean).join(" / ")}`);if(view.reportMetadata?.examDate||view.reportMetadata?.publisherName)line([view.reportMetadata?.publisherName,view.reportMetadata?.examDate].filter(Boolean).join(" · "));line(`Öğrenci no: ${no}${!options.hideIdentity&&decryptIdentity(student.identityEncrypted)?' · TC: '+decryptIdentity(student.identityEncrypted):''}`);line(`Puan: ${r.score==null?'Hesaplanmadı':n(r.score)} · Toplam net: ${n(r.net)}`);
 const ranks:any[][]=[];if(options.showSchoolParticipation!==false)ranks.push(['Sınıf',n(rank.classRank),n(rank.classCount)],['Kurum',n(rank.schoolRank),n(rank.schoolCount)]);if(options.showGeneralParticipation!==false)ranks.push(['İlçe',n(rank.districtRank),n(rank.districtCount)],['İl',n(rank.cityRank),n(rank.cityCount)],['Genel',n(rank.generalRank),n(rank.generalCount)]);if(ranks.length)table('Sıralama ve katılım',['Kapsam','Sıra','Katılım'],[.5,.25,.25],ranks);
 table('Ders sonuçları',['Ders','D','Y','B','Net',...(options.showSchoolParticipation!==false?['Kurum ort. net']:[])],options.showSchoolParticipation!==false?[.30,.09,.09,.09,.17,.26]:[.4,.12,.12,.12,.24],r.lessons.map((l:any)=>[l.lesson,...(l.missing?['—','—','—','—']:[n(l.correct),n(l.wrong),n(l.blank),n(l.net)]),...(options.showSchoolParticipation!==false?[n(school?.lessons?.[l.lesson])]:[])]));
 if(options.showSchoolParticipation!==false)line(`Kurum puan ortalaması: ${n(school?.score)}`);
 for(const lesson of r.lessons){const qs=view.data.questions.map((q:any,i:number)=>({...q,index:i,position:q.positions?.[student.booklets?.[q.lesson]??'A']??q.number})).filter((q:any)=>q.lesson===lesson.lesson).sort((a:any,b:any)=>a.position-b.position);
 table(`${lesson.lesson} · Kitapçık ${student.booklets?.[lesson.lesson]??'—'} · Cevaplar`,['Soru','Öğrenci','Anahtar','Durum'],[.15,.2,.2,.45],qs.map((q:any)=>{const a=student.answers[q.index],state=lesson.missing?'Değerlendirilmedi':q.answer==='X'?'İptal':q.answer==='H'||a===q.answer?'Doğru':!a||a==='-'||a==='*'&&q.multipleMark==='blank'?'Boş':'Yanlış';return[q.position,lesson.missing?'—':a||'—',q.answer,state];}));
 const outcomes=new Map<string,any>();for(const q of qs){if(lesson.missing||q.answer==='X')continue;const name=q.outcomeName||q.outcomeCode||'Kazanım bilgisi yok',o=outcomes.get(name)??{name,count:0,correct:0,wrong:0,blank:0};o.count++;const a=student.answers[q.index];if(q.answer==='H'||a===q.answer)o.correct++;else if(!a||a==='-'||a==='*'&&q.multipleMark==='blank')o.blank++;else o.wrong++;outcomes.set(name,o);}
 table(`${lesson.lesson} · Kazanım analizi`,['Kazanım','Soru','D','Y','B'],[.60,.10,.10,.10,.10],outcomes.size?[...outcomes.values()].map(o=>[o.name,o.count,o.correct,o.wrong,o.blank]):[['Değerlendirilebilir kazanım verisi yok.','—','—','—','—']]);
 }
 const end=doc.bufferedPageRange().count;for(let i=start;i<end;i++){doc.switchToPage(i);text(`${options.showSiteAddress!==false?'kurumsalsinav.com · ':''}${i-start+1} / ${end-start}`,30,798,W,8);}doc.switchToPage(end-1);
 }}catch(e){reject(e);}doc.end();
});}
