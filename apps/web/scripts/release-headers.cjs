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
 return output;
}
module.exports={releaseHeaders};
