// Test only: result serialization sizes are estimates, not PostgreSQL wire/Neon billing.
const Module=require('node:module'),original=Module._load;
const metrics={sql:0,sqlMs:0,resultBytes:0,resultRows:0,operations:{},errors:{}};
function bytes(value){try{return Buffer.byteLength(JSON.stringify(value,(_k,v)=>typeof v==='bigint'?v.toString():v)||'')}catch{return 0}}
Module._load=function(id,parent,isMain){const loaded=original.apply(this,arguments);if(id!=='@prisma/client')return loaded;
 class Client extends loaded.PrismaClient{constructor(options={}){super({...options,log:[{emit:'event',level:'query'}]});this.$on('query',e=>{metrics.sql++;metrics.sqlMs+=e.duration});const base=this,extended=this.$extends({query:{$allOperations:async({model,operation,args,query})=>{let result;try{result=await query(args);}catch(e){const code=typeof e.code==='string'?e.code:'unknown';metrics.errors[code]=(metrics.errors[code]||0)+1;throw e;}const size=bytes(result);metrics.resultBytes+=size;metrics.resultRows+=Array.isArray(result)?result.length:result?1:0;const key=(model||'raw')+'.'+operation;metrics.operations[key]=(metrics.operations[key]||0)+1;return result}}});return new Proxy(extended,{get(target,key,receiver){if(key==='$on')return base.$on.bind(base);return Reflect.get(target,key,receiver)}});}}
 return {...loaded,PrismaClient:Client};};
module.exports={metrics,bytes,snapshot:()=>structuredClone(metrics),reset:()=>{metrics.sql=metrics.sqlMs=metrics.resultBytes=metrics.resultRows=0;metrics.operations={};metrics.errors={}}};
