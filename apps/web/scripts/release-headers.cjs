'use strict';
// Add only local media and the private preference route; preserve existing CSP/hosting rules.
function releaseHeaders(rows=[]){
 const output=rows.map(row=>({...row,headers:row.headers.map(header=>{
  if(header.key.toLowerCase()!=='content-security-policy')return {...header};
  let value=header.value;
  if(/(?:^|;)\s*media-src\b/.test(value))value=value.replace(/((?:^|;)\s*media-src[^;]*)/,part=>part.includes('blob:')?part:part+' blob:');
  else value+="; media-src 'self' blob:";
  return {...header,value};
 })}));
 if(!output.some(row=>row.source==='/eposta-tercihleri'))output.push({source:'/eposta-tercihleri',headers:[{key:'Cache-Control',value:'private, no-store'},{key:'Referrer-Policy',value:'no-referrer'},{key:'X-Robots-Tag',value:'noindex, nofollow'}]});
 for(const source of ['/gizlilik-basvurusu','/google-ile-giris'])if(!output.some(row=>row.source===source))output.push({source,headers:[{key:'Cache-Control',value:'private, no-store'},{key:'Referrer-Policy',value:'no-referrer'},{key:'X-Robots-Tag',value:'noindex, nofollow'}]});
 // Installed cPanel next.config may predate v2.1.4; the staging wrapper uses
 // this source-owned function so worker policies cannot silently disappear.
 const workerPolicies={
  '/voice-engine/seda-worker.js':"default-src 'none'; script-src 'self' blob: 'wasm-unsafe-eval'; connect-src 'self'; worker-src 'self' blob:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'",
  '/voice-engine/vosk-worker.js':"default-src 'none'; script-src 'self' blob: 'wasm-unsafe-eval'; connect-src 'self' blob:; worker-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'"
 };
 for(const [source,value] of Object.entries(workerPolicies)){
  for(const row of output)if(row.source===source)row.headers=row.headers.filter(h=>h.key.toLowerCase()!=='content-security-policy');
  output.push({source,headers:[{key:'Content-Security-Policy',value}]});
 }
 for(const source of ['/voice-assets/:path*','/voice-engine/:path*'])output.push({source,headers:[{key:'Cache-Control',value:'public, max-age=0, must-revalidate'},{key:'X-Content-Type-Options',value:'nosniff'}]});
 for(const source of ['/','/demo/ogrenci','/sonuclarim'])output.push({source,headers:[{key:'Permissions-Policy',value:'camera=(self), microphone=(self), on-device-speech-recognition=(self), geolocation=()'}]});
 return output.filter(row=>row.headers.length);
}
module.exports={releaseHeaders};
