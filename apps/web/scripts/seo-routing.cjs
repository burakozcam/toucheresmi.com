// Only the production public host is normalized. localhost and tool authorization stay unchanged.
const seoRedirects=[
 {source:'/index.html',destination:'/',permanent:true},
 {source:'/login.html',destination:'/login',permanent:true},
 {source:'/:path*',has:[{type:'host',value:'www.kurumsalsinav.com'}],destination:'https://kurumsalsinav.com/:path*',permanent:true},
 {source:'/:path*',has:[{type:'host',value:'kurumsalsinav.com'},{type:'header',key:'x-forwarded-proto',value:'http'}],destination:'https://kurumsalsinav.com/:path*',permanent:true},
];
module.exports={seoRedirects};
