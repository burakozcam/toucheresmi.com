'use strict';
// Read-only gate. Migration and generate remain explicit operator steps.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {createRequire}=require('node:module');
class ReadinessError extends Error {}
const digest=value=>crypto.createHash('sha256').update(value).digest('hex');
// Prisma generate formats columns. Ignore formatting/comments while preserving
// token boundaries and quoted defaults, so an old field/model still fails.
function canonicalSchema(value){
 const tokens=(value.match(/"(?:\\.|[^"\\])*"|\/\/[^\r\n]*|\/\*[\s\S]*?\*\/|[A-Za-z_][A-Za-z0-9_]*|-?\d+(?:\.\d+)?|[^\s]/g)||[]).filter(token=>!token.startsWith('//')&&!token.startsWith('/*'));
 const out=[];let depth=0,attributes=[];
 for(let i=0;i<tokens.length;i++){
  const token=tokens[i];
  // Prisma also sorts model-level @@unique/@@index declarations.
  if(depth===1&&token==='@'&&tokens[i+1]==='@'){
   let end=i+3;
   if(tokens[end]==='('){let brackets=0;do{if(tokens[end]==='(')brackets++;if(tokens[end]===')')brackets--;end++;}while(end<tokens.length&&brackets>0);}
   attributes.push(tokens.slice(i,end).join('\n'));i=end-1;continue;
  }
  if(token==='{')depth++;
  if(token==='}'){
   if(depth===1){out.push(...attributes.sort());attributes=[];}
   depth--;
  }
  out.push(token);
 }
 return out.join('\n');
}
function migrationFiles(schema){
 const root=path.join(path.dirname(schema),'migrations');
 const rows=fs.readdirSync(root,{withFileTypes:true}).filter(e=>e.isDirectory()).map(e=>{
  const file=path.join(root,e.name,'migration.sql');
  return {name:e.name,checksum:digest(fs.readFileSync(file))};
 }).sort((a,b)=>a.name.localeCompare(b.name));
 if(!rows.length)throw new ReadinessError('Kaynak migration zinciri boş.');
 return rows;
}
function verifyMigrationRows(expected,actual){
 if(actual.some(row=>!row.finished_at&&!row.rolled_back_at))throw new ReadinessError('Tamamlanmamış migration var; uygulamalar etkinleştirilemez.');
 for(const row of expected){
  const found=actual.find(v=>v.migration_name===row.name&&v.finished_at&&!v.rolled_back_at);
  if(!found)throw new ReadinessError(`Migration uygulanmamış: ${row.name}. Uygulamalar etkinleştirilemez.`);
  if(found.checksum!==row.checksum)throw new ReadinessError(`Migration checksum farklı: ${row.name}. Yayın durduruldu.`);
 }
}
function generatedClient(apiRoot,schema){
 const resolve=createRequire(path.join(apiRoot,'node_modules/@prisma/client/default.js'));
 let generated;
 try{generated=resolve.resolve('.prisma/client/schema.prisma');}catch{throw new ReadinessError('API nodevenv içinde üretilmiş Prisma şeması yok; gerçek API kökünde generate gerekli.');}
 if(canonicalSchema(fs.readFileSync(generated,'utf8'))!==canonicalSchema(fs.readFileSync(schema,'utf8')))throw new ReadinessError('API Prisma Client kaynak şemayla eşleşmiyor; gerçek API nodevenv üzerinde generate gerekli.');
 return {resolve,schemaHash:digest(canonicalSchema(fs.readFileSync(schema,'utf8')))};
}
async function check({apiRoot,schema,databaseUrl}){
 if(!databaseUrl)throw new ReadinessError('API DATABASE_URL ortamda bulunamadı; veritabanı doğrulanmadı.');
 const {resolve,schemaHash}=generatedClient(apiRoot,schema),expected=migrationFiles(schema);
 const client=resolve('@prisma/client');
 const fields=client.Prisma.dmmf.datamodel.models.find(m=>m.name==='ScoreProfile')?.fields;
 if(!fields?.some(f=>f.name==='examType'&&f.type==='String'))throw new ReadinessError('Üretilmiş Prisma Client içinde v1.5.0 ScoreProfile.examType alanı yok.');
 const db=new client.PrismaClient({datasourceUrl:databaseUrl});
 try{
  const rows=await db.$queryRawUnsafe('SELECT migration_name, checksum, finished_at, rolled_back_at FROM "_prisma_migrations"');
  verifyMigrationRows(expected,rows);
  await db.$queryRawUnsafe('SELECT "examType" FROM "ScoreProfile" LIMIT 0');
  return {migrations:expected.length,schemaHash,profileTypeColumn:true};
 }finally{await db.$disconnect();}
}
module.exports={migrationFiles,verifyMigrationRows,generatedClient,canonicalSchema,check};
if(require.main===module){
 const {values}=require('node:util').parseArgs({options:{'api-root':{type:'string'},schema:{type:'string'}}});
 (async()=>{
  if(!values['api-root']||!values.schema)throw new ReadinessError('API kökü ve kaynak şema gerekli.');
  try{const proof=await check({apiRoot:path.resolve(values['api-root']),schema:path.resolve(values.schema),databaseUrl:process.env.DATABASE_URL});console.log('Migration/Prisma Client doğrulandı:',JSON.stringify(proof));}
  catch(e){if(e instanceof ReadinessError)throw e;throw new ReadinessError('API veritabanı ön kontrolü başarısız. Gizli bağlantı ve sorgu çıktısı yazdırılmadı.');}
 })().catch(e=>{console.error(e.message);process.exitCode=1;});
}
