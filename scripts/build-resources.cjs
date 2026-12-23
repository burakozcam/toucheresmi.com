'use strict';
const fs=require('node:fs'),os=require('node:os');
function positive(value,fallback){if(value===undefined)return fallback;if(!/^\d+$/.test(value)||Number(value)<1||Number(value)>1000000)throw Error('Derleme kaynak sınırı pozitif ve sınırlı bir tamsayı olmalı.');return Number(value);}
/** UID-visible tasks are a diagnostic; CloudLinux LVE visibility may differ.
 * Count Threads once per process: adding processes again would double count. */
function snapshot(){
 let processes=0,threads=0,rss=0,unreadable=0;
 if(process.platform==='linux'&&process.getuid){
  for(const entry of fs.readdirSync('/proc')){
   if(!/^\d+$/.test(entry))continue;
   try{if(fs.statSync('/proc/'+entry).uid!==process.getuid())continue;
    const value=fs.readFileSync('/proc/'+entry+'/status','utf8'),t=/^Threads:\s+(\d+)/m.exec(value),r=/^VmRSS:\s+(\d+)/m.exec(value);
    if(!t){unreadable++;continue;}processes++;threads+=Number(t[1]);rss+=Number(r?.[1]??0)*1024;
   }catch(error){if(error.code!=='ENOENT'&&error.code!=='ESRCH')unreadable++;}
  }
 }
 return {processes:processes||null,threads:processes?threads:null,uidRss:processes?rss:null,unreadable,hostAvailableMemory:os.freemem(),processRss:process.memoryUsage().rss};
}
function policy(env=process.env){return {nproc:positive(env.KS_BUILD_NPROC_LIMIT,250),reserve:positive(env.KS_BUILD_NPROC_RESERVE,50),budget:positive(env.KS_BUILD_THREAD_BUDGET,48)};}
function admission(value,limits){
 if(limits.reserve+limits.budget>=limits.nproc)throw Error('Derleme NPROC rezervi ve bütçesi hesap limitinden küçük olmalı.');
 if(value.threads!==null&&value.threads+limits.budget>limits.nproc-limits.reserve)throw Error(`Derleme NPROC kapısı: görünür ${value.threads} thread + ${limits.budget} derleme bütçesi, ${limits.nproc} limit / ${limits.reserve} rezerv sınırını aşıyor. API/Web bakımını ve LVE ölçümünü kontrol edin. Diğer projelerin süreçlerini sonlandırmayın.`);
}
function diagnosis(){const value=snapshot();return `Kaynak tanısı: ${JSON.stringify(value)}. /proc görünürlüğü LVE sayacı garantisi değildir; ulimit unlimited CloudLinux sınırını kaldırmaz. EAGAIN için LVE NPROC fault ve aynı hesaptaki işleri kontrol edin. Sırlar veya ortam dökümü alınmadı.`;}
module.exports={snapshot,policy,admission,diagnosis};
