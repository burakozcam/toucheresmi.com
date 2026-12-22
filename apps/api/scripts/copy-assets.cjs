const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
for(const name of ['lib','assets'])fs.cpSync(path.join(root,name),path.join(root,'dist',name),{recursive:true});
// API health identifies the source commit for ordinary builds as well as Quick Deploy.
const result=require('node:child_process').spawnSync('git',['-C',path.resolve(root,'../..'),'rev-parse','--verify','HEAD^{commit}'],{encoding:'utf8',timeout:5000});
const commit=result.status===0&&/^(?:[0-9a-f]{40}|[0-9a-f]{64})$/i.test(result.stdout?.trim())?result.stdout.trim():'';
fs.mkdirSync(path.join(root,'dist/src'),{recursive:true});
fs.writeFileSync(path.join(root,'dist/src/build-info.json'),JSON.stringify({commit})+'\n');

const crypto=require('node:crypto'),migrations=path.join(root,'prisma/migrations');
const migrationManifest=fs.readdirSync(migrations).filter(name=>fs.existsSync(path.join(migrations,name,'migration.sql'))).sort().map(name=>({name,checksum:crypto.createHash('sha256').update(fs.readFileSync(path.join(migrations,name,'migration.sql'))).digest('hex')}));
fs.writeFileSync(path.join(root,'dist/assets/migrations-manifest.json'),JSON.stringify(migrationManifest)+'\n');
