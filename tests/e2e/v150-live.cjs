// Read-only public production audit. No credentials, writes, or result lookups.
const fs=require('node:fs'),assert=require('node:assert/strict');
const BASE='https://kurumsalsinav.com';
const tag=(html,pattern)=>html.match(pattern)?.[1]??'';
(async()=>{
 const read=async(path,options={})=>{const at=performance.now(),r=await fetch(new URL(path,BASE),{...options,signal:AbortSignal.timeout(20000)});return {status:r.status,ms:performance.now()-at,headers:r.headers,html:await r.text(),url:r.url};};
 const home=[];for(let i=0;i<5;i++){const r=await read('/');home.push({status:r.status,ttfbMs:r.ms});}
 const robots=await read('/robots.txt'),sitemap=await read('/sitemap.xml'),list=await read('/cevap-anahtarlari');
 const urls=[...sitemap.html.matchAll(/<loc>([^<]*\/cevap-anahtarlari\/[^<]*)<\/loc>/g)].map(m=>m[1]),entries=[];
 for(let i=0;i<urls.length;i+=4)await Promise.all(urls.slice(i,i+4).map(async url=>{
  const r=await read(url,{headers:{'User-Agent':'Googlebot'}}),path=new URL(url).pathname;
  entries.push({url,status:r.status,ttfbMs:r.ms,title:tag(r.html,/<title>([^<]*)<\/title>/),description:tag(r.html,/<meta name="description" content="([^"]*)"/),canonical:tag(r.html,/<link rel="canonical" href="([^"]*)"/),h1:tag(r.html,/<h1[^>]*>([\s\S]*?)<\/h1>/).replace(/<[^>]*>/g,''),noindex:/<meta name="robots" content="[^"]*noindex/.test(r.html),normalListLink:list.html.includes(`href="${path}"`)});
 }));
 const out={at:new Date().toISOString(),scope:'Public production read-only, prior to deployment; Googlebot HTML is not a Google index inspection.',home,robots:{status:robots.status,text:robots.html},sitemap:{status:sitemap.status,answerUrls:urls.length},entries,searchConsole:'No connected Search Console access; top five by 28-day clicks, impressions, CTR, index status and Google-selected canonical could not be verified.'};
 fs.mkdirSync('test-results/v150',{recursive:true});fs.writeFileSync('test-results/v150/live-public-audit.json',JSON.stringify(out,null,2));console.log('Read-only live audit:',entries.length,'answer URLs;',entries.filter(e=>e.status===200&&e.title&&e.description&&e.canonical===e.url&&e.h1&&!e.noindex&&e.normalListLink).length,'passed all HTML/link checks.');
})().catch(e=>{console.error(e.message);process.exitCode=1;});
