require('./v168-env.cjs');
const http=require('http'),{app}=require('../../apps/api/src/server.ts'),{prisma}=require('../../apps/api/src/db.ts');
const publisher={id:'v169-publisher',name:'Örnek Yayınları'};
const items=[{id:'v169-a',examName:'Birinci Deneme',grade:8,publisher},{id:'v169-b',examName:'Görselli Deneme',grade:8,publisher,coverImage:'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="800" height="120"><rect width="800" height="120" fill="#365886"/></svg>')},{id:'v169-c',examName:'2026_Son_Deneme_8.pdf',grade:8,publisher,coverImage:'/v169-deliberately-missing-cover.png'}];
const server=http.createServer((q,r)=>{if(q.url.startsWith('/api/answer-keys?limit=10&page=1')){r.setHeader('Content-Type','application/json');r.end(JSON.stringify({items,total:3,pages:1}));return;}app(q,r)}).listen(4000,'127.0.0.1',()=>console.log('V169 existing disposable acceptance API ready'));
process.once('SIGTERM',()=>server.close(async()=>{await prisma.$disconnect();process.exit(0)}));
