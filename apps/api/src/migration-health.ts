import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
type Expected={name:string;checksum:string};
type Applied={migration_name:string;checksum:string;finished_at:Date|null;rolled_back_at:Date|null};
export function migrationHealth(expected:Expected[],rows:Applied[]){
 const complete=rows.filter(r=>r.finished_at&&!r.rolled_back_at),pending=expected.filter(e=>!complete.some(r=>r.migration_name===e.name)),mismatched=expected.filter(e=>complete.some(r=>r.migration_name===e.name&&r.checksum!==e.checksum)),unfinished=rows.filter(r=>!r.finished_at&&!r.rolled_back_at);
 return {status:mismatched.length||unfinished.length?'failed':pending.length?'pending':'ok',expected:expected.length,applied:expected.length-pending.length,pending:pending.length,checksumMismatches:mismatched.length,unfinished:unfinished.length,extra:complete.filter(r=>!expected.some(e=>e.name===r.migration_name)).length};
}
export function expectedMigrations():Expected[]{
 const manifest=path.resolve(__dirname,'../assets/migrations-manifest.json');if(fs.existsSync(manifest)){const rows=JSON.parse(fs.readFileSync(manifest,'utf8'));if(!Array.isArray(rows)||!rows.length||rows.some(r=>typeof r.name!=='string'||!/^[a-f0-9]{64}$/.test(r.checksum)))throw Error('Invalid migration manifest');return rows;}
 const directory=path.resolve(__dirname,'../prisma/migrations');if(!fs.existsSync(directory))throw Error('Migration manifest is unavailable');return fs.readdirSync(directory).filter(name=>fs.existsSync(path.join(directory,name,'migration.sql'))).sort().map(name=>({name,checksum:crypto.createHash('sha256').update(fs.readFileSync(path.join(directory,name,'migration.sql'))).digest('hex')}));
}
