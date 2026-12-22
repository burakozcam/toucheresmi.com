'use strict';
// Read-only synthetic public API. No Prisma imports, credentials, database or production network.
const http = require('node:http');
const publisher = {id:'seo-publisher',name:'Örnek Yayınları',publicSlug:'ornek-yayinlari',description:null,updatedAt:'2026-12-01T10:00:00.000Z',logoUpdatedAt:null,logo:null};
const keys = [
 {id:'seokey1',examName:'Deneme 1',grade:8,educationLevel:'MIDDLE',examType:null,gradeLevels:[],examDate:'2026-12-06T00:00:00.000Z'},
 {id:'seokey2',examName:'Deneme 2',grade:8,educationLevel:'MIDDLE',examType:null,gradeLevels:[],examDate:null},
 {id:'seokey3',examName:'TYT Denemesi',grade:12,educationLevel:'HIGH',examType:'TYT',gradeLevels:[12,13],examDate:null},
 {id:'seokey4',examName:'AYT Denemesi',grade:12,educationLevel:'HIGH',examType:'AYT',gradeLevels:[11,12],examDate:null},
 {id:'seokey5',examName:'YDT Denemesi',grade:12,educationLevel:'HIGH',examType:'YDT',gradeLevels:[12],examDate:null},
].map(k=>({...k,publisher,publishedAt:'2026-12-01T10:00:00.000Z',updatedAt:'2026-12-04T10:00:00.000Z',questionCount:20,lessonCount:1,booklets:['A','B'],files:[],coverImage:null}));
const schedule={id:'seoschedule1',publisherId:publisher.id,publisher,level:'8',sequence:1,examDate:'2026-12-06T00:00:00.000Z',scope:'Sentetik test kapsamı',published:true,answerKey:null,answerKeyId:null};
let outage=false; const counts={};
const server=http.createServer((req,res)=>{
 res.setHeader('Access-Control-Allow-Origin','http://127.0.0.1:3213');
 res.setHeader('Content-Type','application/json; charset=utf-8');
 const u=new URL(req.url,'http://127.0.0.1'),p=u.pathname;
 const send=(body,status=200)=>{res.statusCode=status;res.end(JSON.stringify(body));};
 if(p==='/__fixture/stats')return send(counts);
 if(p==='/__fixture/outage'&&req.method==='POST'){outage=u.searchParams.get('enabled')==='1';return send({outage});}
 counts[p]=(counts[p]||0)+1;
 if(outage)return send({error:'Synthetic service outage'},503);
 if(p==='/api/publisher-pages'||p==='/api/publishers')return send([publisher]);
 if(p==='/api/publisher-pages/'+publisher.publicSlug)return send(publisher);
 if(p==='/api/answer-key-index')return send(keys);
 if(p==='/api/answer-keys'||p==='/api/publisher-pages/'+publisher.publicSlug+'/answer-keys'){
  const filtered=keys.filter(k=>(!u.searchParams.get('dateFrom')||k.examDate&&k.examDate.slice(0,10)>=u.searchParams.get('dateFrom'))&&(!u.searchParams.get('dateTo')||k.examDate&&k.examDate.slice(0,10)<=u.searchParams.get('dateTo'))&&(!u.searchParams.get('publisherId')||k.publisher.id===u.searchParams.get('publisherId'))&&(!u.searchParams.get('examType')||k.examType===u.searchParams.get('examType'))&&(!u.searchParams.get('grade')||k.grade===Number(u.searchParams.get('grade'))||k.gradeLevels.includes(Number(u.searchParams.get('grade'))))&&(!u.searchParams.get('educationLevel')||k.educationLevel===u.searchParams.get('educationLevel')));
  const page=Number(u.searchParams.get('page')||1),limit=Number(u.searchParams.get('limit')||12);
  return send({items:filtered.slice((page-1)*limit,page*limit),page,total:filtered.length,totalPages:Math.max(1,Math.ceil(filtered.length/limit))});
 }
 if(p.startsWith('/api/answer-keys/')){const key=keys.find(k=>k.id===p.split('/')[3]);return send(key||{},key?200:404);}
 if(p==='/api/blog')return send({items:[],pages:1,total:0});
 if(p.startsWith('/api/blog/'))return send({},404);
 if(p==='/api/exam-schedule')return send(!u.searchParams.get('publisherId')||u.searchParams.get('publisherId')===publisher.id?[schedule]:[]);
 if(p==='/api/exam-schedule/'+schedule.id)return send(schedule);
 if(p==='/api/lgs-countdown'||p==='/api/yks-countdown')return send({enabled:false});
 if(p==='/api/home-statistics')return send({enabled:false});
 if(p==='/api/store/status'||p==='/api/campus/status')return send({open:false});
 if(p==='/api/auth/providers')return send({google:false});
 send({},404);
});
server.listen(4213,'127.0.0.1',()=>console.log('SEO synthetic public API ready: 127.0.0.1:4213 (no database)'));
