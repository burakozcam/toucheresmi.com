import {NextRequest,NextResponse} from 'next/server';
import {answerKeyPath} from './answer-key';
// Check only public catalogue resources, before root Suspense can stream a 200.
// No credentials, cookies, student identifiers or arbitrary outbound hosts are forwarded.
export async function publicSeoGate(request:NextRequest){
 const u=request.nextUrl,path=u.pathname,parts=path.split('/').filter(Boolean),page=Number(u.searchParams.get('page')||1);
 const missing=()=>NextResponse.rewrite(new URL('/seo-resource-not-found',request.url),{status:404,headers:{'X-Robots-Tag':'noindex, follow','Cache-Control':'no-store'}});
 const unavailable=()=>new NextResponse('İçerik hizmetine geçici olarak ulaşılamıyor. Lütfen yeniden deneyin.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8','X-Robots-Tag':'noindex, follow','Retry-After':'15','Cache-Control':'no-store'}});
 if(!['cevap-anahtarlari','yayinevleri','blog','sinav-takvimi'].includes(parts[0]))return NextResponse.next();
 if(parts.length>2)return missing();
 let apiPath='',keySlug:string|undefined;
 if(parts.length===2){
  const slug=parts[1];if(slug.length>600)return missing();
  if(parts[0]==='cevap-anahtarlari'){const at=slug.lastIndexOf('-');if(at<1)return missing();keySlug=slug;apiPath='/api/answer-keys/'+encodeURIComponent(slug.slice(at+1));}
  else if(parts[0]==='yayinevleri'){
   const query=new URLSearchParams({page:String(Number.isSafeInteger(page)&&page>0?page:1)});
   for(const key of ['grade','examType']){const value=u.searchParams.get(key);if(value)query.set(key,value);}
   apiPath='/api/publisher-pages/'+encodeURIComponent(slug)+'/answer-keys?'+query;
  }
  else if(parts[0]==='sinav-takvimi')apiPath='/api/exam-schedule/'+encodeURIComponent(slug);
  else apiPath='/api/blog/'+encodeURIComponent(slug);
 }else{
  if(parts[0]==='sinav-takvimi')return NextResponse.next();
  if(parts[0]==='yayinevleri'){
   if(page>1)return missing();
   apiPath='/api/publisher-pages';
  }else{
  const query=new URLSearchParams({page:String(Number.isSafeInteger(page)&&page>0?page:1)});
  if(parts[0]==='cevap-anahtarlari'){query.set('limit','30');for(const name of ['publisherId','grade','search','educationLevel','examType','dateFrom','dateTo']){const value=u.searchParams.get(name);if(value)query.set(name,value);}}
  apiPath='/api/'+(parts[0]==='blog'?'blog':'answer-keys')+'?'+query;
  }
 }
 try{
  const r=await fetch((process.env.NEXT_PUBLIC_API_URL||'http://localhost:4000')+apiPath,{cache:'no-store',signal:AbortSignal.timeout(8000)});
  if(r.status===404)return missing();
  if(r.status===400)return new NextResponse('Sayfa veya filtre seçimi geçersiz.',{status:400,headers:{'X-Robots-Tag':'noindex, follow','Cache-Control':'no-store'}});
  if(!r.ok)return unavailable();
  const data=await r.json();
  if(keySlug){const canonical=answerKeyPath(data);if('/'+parts.join('/')!==canonical)return NextResponse.redirect(new URL(canonical,request.url),308);}
  if((parts.length===1||parts[0]==='yayinevleri')&&page>Math.max(1,Number(data.totalPages??data.pages??1)))return missing();
  return NextResponse.next();
 }catch{return unavailable();}
}
