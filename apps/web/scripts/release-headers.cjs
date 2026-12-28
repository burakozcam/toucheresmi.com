'use strict';
// Preserve hosting/private headers while retiring the former voice-only permissions.
function releaseHeaders(rows=[]){
 const retired=new Set(['/voice-assets/:path*','/voice-engine/:path*','/voice-engine/seda-worker.js','/voice-engine/vosk-worker.js']);
 const output=rows.filter(row=>!retired.has(row.source)).map(row=>({...row,headers:row.headers.map(header=>{
  if(header.key.toLowerCase()==='permissions-policy'){
   let value=header.value;
   for(const feature of ['microphone','on-device-speech-recognition']){
    const rule=new RegExp('(^|,\\s*)'+feature+'\\s*=\\s*\\([^)]*\\)','g');
    value=rule.test(value)?value.replace(rule,(_match,prefix)=>prefix+feature+'=()'):value+', '+feature+'=()';
   }
   return {...header,value};
  }
  if(header.key.toLowerCase()!=='content-security-policy')return {...header};
  let value=header.value;
  if(/(?:^|;)\s*media-src\b/.test(value))value=value.replace(/((?:^|;)\s*media-src[^;]*)/,part=>part.includes('blob:')?part:part+' blob:');
  else value+="; media-src 'self' blob:";
  return {...header,value};
 })}));
 if(!output.some(row=>row.source==='/eposta-tercihleri'))output.push({source:'/eposta-tercihleri',headers:[{key:'Cache-Control',value:'private, no-store'},{key:'Referrer-Policy',value:'no-referrer'},{key:'X-Robots-Tag',value:'noindex, nofollow'}]});
 for(const source of ['/gizlilik-basvurusu','/google-ile-giris'])if(!output.some(row=>row.source===source))output.push({source,headers:[{key:'Cache-Control',value:'private, no-store'},{key:'Referrer-Policy',value:'no-referrer'},{key:'X-Robots-Tag',value:'noindex, nofollow'}]});
 return output;
}
module.exports={releaseHeaders};
