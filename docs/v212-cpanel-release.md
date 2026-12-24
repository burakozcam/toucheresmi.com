# v2.1.2 — kontrollü cPanel terminal komutları

Kullanıcı GitHub main push’unu onayladı; **cPanel yayını, üretim yedeği ve migration bu oturumda çalıştırılmadı**. Aşağıdaki bloklar sonraki kontrollü terminal oturumu içindir. Aynı Bash terminalinde sırayla ilerleyin; hata durumunda sonraki bloğa geçmeyin. Değişkenleri ve gizli girişleri ChatGPT’ye yapıştırmayın. Sürümün kısmi özellik sınırları [yerel kabul raporunda](v212-delivery.md) korunur.

Kaynak `/home/kurums22/github-deploy`, API `/home/kurums22/api`, Web `/home/kurums22/web`, Node22. Gerçek konum farklıysa burada durup yolları doğrulayın. Yeni npm kurulumu, seed, migrate dev/reset, db push, force push, genel pkill veya BurakWeb işlemi yoktur. cPanel’e henüz bağlanılmadığından mevcut paket/CA/PostgreSQL araçları varsayılmayıp kapıda kontrol edilir.

## 1. Temiz kaynağı tam SHA’ya sabitleme — yayın başlatmaz

Son yanıtta verilen tam commit SHA’sını girin. Başka bir commit otomatik kabul edilmez.

```bash
set -euo pipefail
set +x
umask 077
KS212_SOURCE=/home/kurums22/github-deploy
KS212_API=/home/kurums22/api
KS212_WEB=/home/kurums22/web
KS212_API_NODE=/home/kurums22/nodevenv/api/22/bin/node
KS212_WEB_NODE=/home/kurums22/nodevenv/web/22/bin/node
read -r -p 'Sonuç raporundaki tam v2.1.2 commit SHA: ' KS212_COMMIT
[[ "$KS212_COMMIT" =~ ^[0-9a-f]{40}$ ]]
export KS212_SOURCE KS212_API KS212_WEB KS212_API_NODE KS212_WEB_NODE KS212_COMMIT
export PATH=/home/kurums22/nodevenv/api/22/bin:/home/kurums22/nodevenv/web/22/bin:$PATH
export KS_BUILD_API_HEAP_MB=1536 KS_BUILD_WEB_HEAP_MB=1024
export KS_LOW_RESOURCE_BUILD=1 UV_THREADPOOL_SIZE=1 RAYON_NUM_THREADS=1
export NEXT_TELEMETRY_DISABLED=1 PRISMA_GENERATE_SKIP_AUTOINSTALL=1
export NEXT_PUBLIC_API_URL=https://api.kurumsalsinav.com
export WEB_ORIGIN=https://kurumsalsinav.com
cd "$KS212_SOURCE"
test "$(git branch --show-current)" = main
test -z "$(git status --porcelain)"
git fetch origin main
test "$(git rev-parse origin/main)" = "$KS212_COMMIT"
git merge-base --is-ancestor HEAD "$KS212_COMMIT"
git merge --ff-only "$KS212_COMMIT"
test "$(git rev-parse HEAD)" = "$KS212_COMMIT"
test -z "$(git status --porcelain)"
sha256sum --check docs/v212-migration-checksums.sha256
"$KS212_WEB_NODE" - <<'NODE'
const fs=require('fs'),path=require('path'),d=require('./scripts/quick-deploy.cjs');
for(const name of ['package.json','apps/api/package.json','apps/web/package.json'])if(JSON.parse(fs.readFileSync(name)).version!=='2.1.2')throw Error('Sürüm uyuşmazlığı');
const count=fs.readdirSync('apps/api/prisma/migrations',{withFileTypes:true}).filter(e=>e.isDirectory()&&fs.existsSync(path.join('apps/api/prisma/migrations',e.name,'migration.sql'))).length;
if(count!==64)throw Error('Migration sayısı 64 değil');
d.lockedDependencies(d.SERVER);
d.deploymentPreflight(d.SERVER,{api:d.liveSettings(d.SERVER.api),web:d.liveSettings(d.SERVER.web)});
console.log('Temiz kaynak / 2.1.2 / 64 SQL / mevcut bağımlılıklar doğrulandı.');
NODE
```

Kirli kaynak veya farklı soy ağacı varsa reset/clean/stash ile çalışmalar silinmez; burada durulur. Hem `ca6cfe0` hem uzlaştırılmış `8aea7be` hem heap düzeltmesi `3039778` yeni release’in atalarıdır. API1536/Web1024 değerleri yalnız build çocuklarına geçer; dış `NODE_OPTIONS` ile ikinci heap değeri eklemeyin. Heap toplam RSS veya LVE limiti değildir. Yerel Web build ağacı yaklaşık1,72GiB toplam RSS gözlemledi; API1536 ile sunucuda aynı tepe varsayılmaz. Build’ler seri, NextCPU1, UV/Rayon1 ve NPROC rezerv kapısı korunur; rezervi yükselterek kapı atlanmaz.

## 2. Bakım ve etkili mevcut ayarlar

**cPanel’de yalnız API ve Web’i STOP edin; uygulama yazmalarını ve bu uygulamalara ait devam eden işleri güvenli şekilde durdurun.** DB ve storage yedeği aynı yazmasız bakım aralığında alınmalıdır. Başka projeye ait süreç durdurmayın. Mevcut SMTP/CAPTCHA/Google/Passenger ayarlarını değiştirmeyin.

```bash
read -r -p 'API/Web STOP, işler boş ve uygulama yazmaları kapalı mı? EVET: ' KS212_MAINTENANCE
 test "$KS212_MAINTENANCE" = EVET
KS212_MAINT_PID=$$
export KS212_MAINT_PID
"$KS212_WEB_NODE" - <<'NODE'
const fs=require('fs'),lock=process.env.KS212_SOURCE+'/.quick-deploy.lock';const fd=fs.openSync(lock,'wx',0o600);fs.writeFileSync(fd,process.env.KS212_MAINT_PID);fs.closeSync(fd);
NODE
mkdir -p /home/kurums22/release-backups
chmod 700 /home/kurums22/release-backups
KS212_BACKUP="$(mktemp -d /home/kurums22/release-backups/v212-before.XXXXXXXX)"
export KS212_BACKUP
read -r -s -p 'API’nin mevcut DATABASE_URL değeri (gizli): ' DATABASE_URL
printf '\n'
export DATABASE_URL
test -n "$DATABASE_URL"
read -r -p 'API’nin mevcut etkili STORAGE_DIR mutlak yolu: ' KS212_STORAGE
export KS212_STORAGE
if ! "$KS212_API_NODE" - <<'NODE'
const d=require('./scripts/quick-deploy.cjs');process.exit((process.env.MFA_ENCRYPTION_KEY||d.liveSettings(d.SERVER.api).env.MFA_ENCRYPTION_KEY)?0:1);
NODE
then
  read -r -s -p 'cPanel API’de zaten var olan MFA_ENCRYPTION_KEY (yenisini üretmeyin): ' MFA_ENCRYPTION_KEY
  printf '\n'
  export MFA_ENCRYPTION_KEY
fi
"$KS212_API_NODE" - <<'NODE'
const fs=require('fs'),path=require('path'),crypto=require('crypto'),{createRequire}=require('module'),d=require('./scripts/quick-deploy.cjs');
const e=d.liveSettings(d.SERVER.api).env,backup=process.env.KS212_BACKUP;
if(e.DATABASE_URL&&e.DATABASE_URL!==process.env.DATABASE_URL)throw Error('Terminal ve API DB değeri farklı; değerler gösterilmedi');
const key=process.env.MFA_ENCRYPTION_KEY||e.MFA_ENCRYPTION_KEY;
if(!/^[a-fA-F0-9]{64}$/.test(key||''))throw Error('Mevcut MFA anahtarı doğrulanamadı; yeni anahtar üretmeyin');
if(e.MFA_ENCRYPTION_KEY&&e.MFA_ENCRYPTION_KEY!==key)throw Error('Terminal ve API MFA anahtarı farklı');
const storage=fs.realpathSync(process.env.KS212_STORAGE),configured=process.env.STORAGE_DIR||e.STORAGE_DIR;
if(configured&&fs.realpathSync(path.resolve(process.env.KS212_API,configured))!==storage)throw Error('Storage yapılandırması farklı');
if(!fs.statSync(storage).isDirectory()||storage==='/home/kurums22'||storage==='/'||backup===storage||backup.startsWith(storage+'/'))throw Error('Özel storage/backup yolu güvenli değil');
for(const publicRoot of [process.env.KS212_SOURCE,path.join(process.env.KS212_WEB,'public')])if(storage===publicRoot||storage.startsWith(publicRoot+'/'))throw Error('Storage Git/public alanında olmamalı');
const files=[];
for(const [name,root]of [['api',process.env.KS212_API],['web',process.env.KS212_WEB]])for(const relative of ['.env','.env.production','.env.local','.env.production.local','.htaccess','package.json','next.config.ts','next.config.js','next.config.mjs','prisma/schema.prisma']){
 const from=path.join(root,relative);if(!fs.existsSync(from))continue;
 if(fs.lstatSync(from).isSymbolicLink()||!fs.statSync(from).isFile())throw Error('Yapılandırma dosyası yolu incelenmeli');
 const to=path.join(backup,'config',name,relative);fs.mkdirSync(path.dirname(to),{recursive:true,mode:0o700});fs.copyFileSync(from,to,fs.constants.COPYFILE_EXCL);fs.chmodSync(to,0o600);
 files.push({path:from,sha256:crypto.createHash('sha256').update(fs.readFileSync(from)).digest('hex'),protected:/^\.env|^\.htaccess|^next\.config/.test(relative)});
}
const resolve=createRequire(path.join(process.env.KS212_API,'node_modules/@prisma/client/default.js')),clientRoot=path.dirname(resolve.resolve('.prisma/client/schema.prisma'));
fs.cpSync(clientRoot,path.join(backup,'prisma-client-before'),{recursive:true,errorOnExist:true,force:false});
fs.writeFileSync(path.join(backup,'client-location.txt'),clientRoot+'\n',{mode:0o600});
fs.writeFileSync(path.join(backup,'mfa-key.private'),key,{mode:0o600,flag:'wx'});
fs.writeFileSync(path.join(backup,'runtime-before.json'),JSON.stringify({storage,mfaSha256:crypto.createHash('sha256').update(key).digest('hex'),files},null,2),{mode:0o600});
console.log('Özel config/Client/MFA yedeği hazır; anahtarlar gösterilmedi.');
NODE
```

Bu özel yedek gerçek sır ve kişisel veri içerecektir: Git/Document Root dışında tutun, paylaşmayın ve mevcut şifreli/off-site yedek prosedürünüzle koruyun. 0700/0600 şifreleme değildir. cPanel Environment Variables’da yalnız saklanan değerler (özellikle JWT_SECRET/TXT_STORAGE_KEY) mevcut güvenli kasanıza ayrıca yedeklenmelidir. MFA anahtarı kopyalanır, yeniden üretilmez; cPanel’de aynı değer korunur. Terminal export’u Passenger Environment Variables’ı değiştirmez.

## 3. Aynı Aiven DB ve özel STORAGE_DIR yedeği

Aiven’ın mevcut proje CA dosyasını kullanın; SSL doğrulamasını kapatmayın. PostgreSQL istemcisi sunucu major sürümünden eski olmamalı. `pg_dump` biçimi ve version kuralı [PostgreSQL18 belgesinde](https://www.postgresql.org/docs/18/app-pgdump.html), `verify-full`/CA davranışı [Aiven TLS belgesinde](https://aiven.io/docs/platform/concepts/tls-ssl-certificates) açıklanır. Aiven, son kopyada kaynak yazmalarının durmasını önerir. [Aiven aktarım belgesi](https://aiven.io/docs/products/postgresql/howto/migrate-pg-dump-restore)

```bash
command -v pg_dump
command -v pg_restore
command -v psql
command -v tar
pg_dump --version
pg_restore --version
read -r -s -p 'Aynı Aiven DB’nin doğrudan libpq yedek URI’si (gizli): ' KS212_PG_DSN
printf '\n'
read -r -p 'Mevcut Aiven proje CA dosyasının mutlak yolu: ' KS212_CA
export KS212_PG_DSN KS212_CA
"$KS212_API_NODE" - <<'NODE'
const fs=require('fs'),path=require('path'),{spawnSync}=require('child_process');
try{
 const a=new URL(process.env.DATABASE_URL),b=new URL(process.env.KS212_PG_DSN);
 for(const u of [a,b])if(!u.hostname||!u.username||!/^[A-Za-z0-9_][A-Za-z0-9_.-]*$/.test(decodeURIComponent(u.pathname.slice(1)))||!['postgres:','postgresql:'].includes(u.protocol))throw Error();
 for(const key of ['hostname','pathname','username'])if(decodeURIComponent(a[key])!==decodeURIComponent(b[key]))throw Error();
 if((a.port||'5432')!==(b.port||'5432'))throw Error();
 if(!path.isAbsolute(process.env.KS212_CA)||!fs.statSync(process.env.KS212_CA).isFile())throw Error();
 // Backup-only libpq parameters. The application's DATABASE_URL is not changed.
 const allowed=new Set(['sslmode','sslrootcert','connect_timeout','application_name','channel_binding']);
 for(const key of b.searchParams.keys())if(!allowed.has(key))throw Error();
 b.searchParams.set('sslmode','verify-full');b.searchParams.set('sslrootcert',process.env.KS212_CA);
 const env={PATH:process.env.PATH,HOME:process.env.HOME,LANG:process.env.LANG||'C.UTF-8',PGHOST:b.hostname,PGPORT:b.port||'5432',PGUSER:decodeURIComponent(b.username),PGPASSWORD:decodeURIComponent(b.password),PGDATABASE:decodeURIComponent(b.pathname.slice(1)),PGSSLMODE:'verify-full',PGSSLROOTCERT:process.env.KS212_CA,PGCONNECT_TIMEOUT:'15',PGCHANNELBINDING:b.searchParams.get('channel_binding')||'prefer',PGAPPNAME:'ks-v212-backup'};
 const version=spawnSync('psql',['-X','-A','-t','--no-password','-c','SHOW server_version_num'],{env,encoding:'utf8'});
 if(version.status!==0||!/^\d+\s*$/.test(version.stdout))throw Error();
 const tool=spawnSync('pg_dump',['--version'],{encoding:'utf8'}),client=Number(tool.stdout?.match(/(\d+)\.\d+/)?.[1]);
 if(!client||client<Math.floor(Number(version.stdout.trim())/10000))throw Error();
 const log=fs.openSync(path.join(process.env.KS212_BACKUP,'pg-dump.log'),'wx',0o600);
 const result=spawnSync('pg_dump',['--no-password','--format=custom','--no-owner','--no-acl','--file='+path.join(process.env.KS212_BACKUP,'database.dump')],{env,stdio:['ignore',log,log]});fs.closeSync(log);
 if(result.error||result.status!==0)throw Error();
 fs.copyFileSync(process.env.KS212_CA,path.join(process.env.KS212_BACKUP,'aiven-ca.pem'),fs.constants.COPYFILE_EXCL);
 console.log('Aynı DB için TLS doğrulamalı mantıksal yedek alındı; bağlantı gösterilmedi.');
}catch{console.error('Yedek hedefi/TLS/istemci/pg_dump doğrulaması başarısız. Özel logu kontrollü inceleyin; migration’a geçmeyin.');process.exitCode=1;}
NODE
unset KS212_PG_DSN
test -s "$KS212_BACKUP/database.dump"
pg_restore --list "$KS212_BACKUP/database.dump" > "$KS212_BACKUP/database-toc.txt"
test -s "$KS212_BACKUP/database-toc.txt"
tar --acls --xattrs --numeric-owner -C "$KS212_STORAGE" -cpf "$KS212_BACKUP/storage.tar" .
test -s "$KS212_BACKUP/storage.tar"
tar -tf "$KS212_BACKUP/storage.tar" > "$KS212_BACKUP/storage-entries.private.txt"
tar --compare --acls --xattrs -f "$KS212_BACKUP/storage.tar" -C "$KS212_STORAGE" > "$KS212_BACKUP/storage-verify.private.log" 2>&1
(cd "$KS212_BACKUP" && sha256sum database.dump storage.tar > backup.sha256 && sha256sum --check backup.sha256)
```

Bağlantı URI'si `PGDATABASE` içine tek parça konmaz: host/port/user/password/dbname ayrı libpq ortam alanlarına ayrılır. Çocuk sürece yalnız gerekli ortam aktarılır; bağlantı/parola argv veya stdout'a yazılmaz. Standart olmayan DB adında komut durur. Alanların davranışı [PostgreSQL18 ortam belgesinde](https://www.postgresql.org/docs/18/libpq-envars.html) açıklanır.

Araç yoksa, TLS/izin/disk hatası varsa veya yedek eksikse durun. `tar` symlink’i korur; özel storage dışına işaret eden bir linkin hedef verisi bu arşive dahil olmuş sayılmaz. Böyle bir kurulum varsa mevcut özel dosya yedek prosedürünü tamamlamadan devam etmeyin. Mantıksal DB dump servis ayarları, Aiven rol/PITR politikası veya fiziksel cluster yedeği değildir.

### Ayrı, boş geri yükleme hedefinde doğrulama

TOC ve hash, başarılı geri yükleme provasının yerine geçmez. Aşağıdaki ayrı blok, **yalnız operatörün sağladığı boş, özel felaket kurtarma DB’sine** restore eder; üretim hedefi reddedilir. Restore verileri uygulama geliştirme/QA verisi olarak kullanılmaz. Bu blok da burada çalıştırılmadı.

```bash
read -r -s -p 'Üretimden farklı, yetkili boş restore DB URI’si (gizli): ' KS212_RESTORE_DSN
printf '\n'
read -r -p 'Restore hedefinin CA dosyası: ' KS212_RESTORE_CA
export KS212_RESTORE_DSN KS212_RESTORE_CA
"$KS212_API_NODE" - <<'NODE'
const fs=require('fs'),path=require('path'),{spawnSync}=require('child_process');
try{
 const live=new URL(process.env.DATABASE_URL),target=new URL(process.env.KS212_RESTORE_DSN);
 if(!target.hostname||!target.username||!/^[A-Za-z0-9_][A-Za-z0-9_.-]*$/.test(decodeURIComponent(target.pathname.slice(1)))||!['postgres:','postgresql:'].includes(target.protocol)||live.hostname===target.hostname&&(live.port||'5432')===(target.port||'5432')&&decodeURIComponent(live.pathname)===decodeURIComponent(target.pathname))throw Error();
 if(!path.isAbsolute(process.env.KS212_RESTORE_CA)||!fs.statSync(process.env.KS212_RESTORE_CA).isFile())throw Error();
 const allowed=new Set(['sslmode','sslrootcert','connect_timeout','application_name','channel_binding']);for(const key of target.searchParams.keys())if(!allowed.has(key))throw Error();
 target.searchParams.set('sslmode','verify-full');target.searchParams.set('sslrootcert',process.env.KS212_RESTORE_CA);
 const env={PATH:process.env.PATH,HOME:process.env.HOME,LANG:process.env.LANG||'C.UTF-8',PGHOST:target.hostname,PGPORT:target.port||'5432',PGUSER:decodeURIComponent(target.username),PGPASSWORD:decodeURIComponent(target.password),PGDATABASE:decodeURIComponent(target.pathname.slice(1)),PGSSLMODE:'verify-full',PGSSLROOTCERT:process.env.KS212_RESTORE_CA,PGCONNECT_TIMEOUT:'15',PGCHANNELBINDING:target.searchParams.get('channel_binding')||'prefer',PGAPPNAME:'ks-v212-restore'};
 const empty=spawnSync('psql',['-X','-A','-t','--no-password','-c',"SELECT count(*) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname NOT IN ('pg_catalog','information_schema') AND n.nspname NOT LIKE 'pg_toast%' AND c.relkind IN ('r','p','v','m','S','f')"],{env,encoding:'utf8'});
 if(empty.status!==0||empty.stdout.trim()!=='0')throw Error();
 const restoreEnv=env;
 const log=fs.openSync(path.join(process.env.KS212_BACKUP,'restore-test.log'),'wx',0o600),result=spawnSync('pg_restore',['--no-password','--exit-on-error','--single-transaction','--no-owner','--no-acl','--dbname',restoreEnv.PGDATABASE,path.join(process.env.KS212_BACKUP,'database.dump')],{env:restoreEnv,stdio:['ignore',log,log]});
 fs.closeSync(log);if(result.error||result.status!==0)throw Error();
 fs.writeFileSync(path.join(process.env.KS212_BACKUP,'restore-accepted.json'),JSON.stringify({restoredAt:new Date().toISOString(),separateEmptyTargetChecked:true,restoreExitCode:0}),{mode:0o600});console.log('Ayrı boş DB’de restore tamamlandı.');
}catch{console.error('Restore kabulü başarısız; migration’a geçmeyin. Ayrıntı özel logdadır.');process.exitCode=1;}
NODE
unset KS212_RESTORE_DSN KS212_RESTORE_CA
```

## 4. Yıl verisine dokunmadan 62 mevcut migration’ı kontrol etme

```bash
cd "$KS212_SOURCE"
"$KS212_API_NODE" - <<'NODE'
const fs=require('fs'),path=require('path'),{createRequire}=require('module'),gate=require('./scripts/quick-deploy-db-check.cjs');
const expected=gate.migrationFiles(path.join(process.env.KS212_SOURCE,'apps/api/prisma/schema.prisma'));
const additions=['20261224010000_portal_code_vault','20261224020000_note_workspace'];
if(expected.length!==64||JSON.stringify(expected.slice(-2).map(r=>r.name))!==JSON.stringify(additions))throw Error('64 SQL / iki yeni migration uyuşmuyor');
if(!fs.existsSync(path.join(process.env.KS212_BACKUP,'restore-accepted.json')))throw Error('Ayrı restore kabulü yok');
const {PrismaClient}=createRequire(path.join(process.env.KS212_API,'node_modules/@prisma/client/default.js'))('@prisma/client'),db=new PrismaClient({datasourceUrl:process.env.DATABASE_URL});
(async()=>{try{const rows=await db.$queryRawUnsafe('SELECT migration_name,checksum,finished_at,rolled_back_at FROM "_prisma_migrations"');
 gate.verifyMigrationRows(expected.slice(0,62),rows);
 const active=rows.filter(r=>r.finished_at&&!r.rolled_back_at);
 if(active.some(row=>!expected.some(e=>e.name===row.migration_name&&e.checksum===row.checksum)))throw Error();
 const pending=expected.filter(e=>!active.some(row=>row.migration_name===e.name));
 if(pending.some(row=>!additions.includes(row.name)))throw Error();
 console.log('62 eski SQL checksum eşit. Bekleyen yeni migration:',pending.map(row=>row.name));
}finally{await db.$disconnect();}})().catch(()=>{console.error('Migration ön kontrolü başarısız; içerik/bağlantı gösterilmedi.');process.exitCode=1;});
NODE
```

Eksik/eski/yarım migration, yabancı checksum veya 62 yerine daha eski sürüm varsa yalnız iki yeni migration varsayımıyla devam edilmez. `AdminNote.ownerId` nullable olur ama mevcut sahipler korunur; yeni XOR sahiplik kontrolü mevcut doğru admin notlarında geçerlidir. `StudentPortal.codeCiphertext` nullable’dır; eski hash-only kodlar döndürülmez. Schema-only otomatik down migration yoktur.

## 5. İki migration, gerçek API dizininde Client ve tam 64 doğrulaması

API/Web hâlâ STOP, yazmalar kapalı ve yedek/restore başarılı olmalıdır. Aynı anda başka operatör bakım/yayın başlatmamalıdır.

```bash
cd "$KS212_SOURCE"
test "$(git rev-parse HEAD)" = "$KS212_COMMIT"
test -z "$(git status --porcelain)"
sha256sum --check docs/v212-migration-checksums.sha256
(cd "$KS212_BACKUP" && sha256sum --check backup.sha256)
"$KS212_WEB_NODE" - <<'NODE'
const fs=require('fs'),path=require('path'),lock=process.env.KS212_SOURCE+'/.quick-deploy.lock';
if(fs.readFileSync(lock,'utf8')!==process.env.KS212_MAINT_PID)throw Error('Bakım kilidi sahibi değişmiş');
const modules=fs.realpathSync(path.join(process.env.KS212_API,'node_modules')),webModules=fs.realpathSync(path.join(process.env.KS212_WEB,'node_modules'));
if(modules===webModules||!modules.startsWith('/home/kurums22/nodevenv/api/22/'))throw Error('API nodevenv ayrı/dedike değil; generate yapmadan inceleyin');
NODE
KS212_PRISMA_CLI="$("$KS212_API_NODE" -p "require.resolve('prisma/build/index.js',{paths:[process.env.KS212_API]})")"
export KS212_PRISMA_CLI
cd "$KS212_API"
"$KS212_API_NODE" "$KS212_PRISMA_CLI" migrate deploy --schema "$KS212_SOURCE/apps/api/prisma/schema.prisma" > "$KS212_BACKUP/migrate-deploy.log" 2>&1
mkdir -p "$KS212_API/prisma"
cp -p "$KS212_SOURCE/apps/api/prisma/schema.prisma" "$KS212_API/prisma/schema.prisma"
"$KS212_API_NODE" "$KS212_PRISMA_CLI" generate --schema "$KS212_API/prisma/schema.prisma" > "$KS212_BACKUP/prisma-generate.log" 2>&1
cd "$KS212_SOURCE"
"$KS212_API_NODE" scripts/quick-deploy-db-check.cjs --api-root "$KS212_API" --schema "$KS212_SOURCE/apps/api/prisma/schema.prisma"
"$KS212_API_NODE" - <<'NODE'
const path=require('path'),{createRequire}=require('module'),gate=require('./scripts/quick-deploy-db-check.cjs');
const expected=gate.migrationFiles(path.join(process.env.KS212_SOURCE,'apps/api/prisma/schema.prisma'));
const {PrismaClient}=createRequire(path.join(process.env.KS212_API,'node_modules/@prisma/client/default.js'))('@prisma/client'),db=new PrismaClient({datasourceUrl:process.env.DATABASE_URL});
(async()=>{try{const rows=await db.$queryRawUnsafe('SELECT migration_name,checksum,finished_at,rolled_back_at FROM "_prisma_migrations"');gate.verifyMigrationRows(expected,rows);const active=rows.filter(r=>r.finished_at&&!r.rolled_back_at);if(expected.length!==64||active.length!==64)throw Error();console.log('64/64 migration + kaynak Prisma Client doğrulandı.');}finally{await db.$disconnect()}})().catch(()=>{console.error('64 migration doğrulanamadı; uygulamaları açmayın.');process.exitCode=1});
NODE
```

Client depo/Web node_modules’una değil gerçek API nodevenv’sine üretilir. Prisma CLI eksikse paket indirmeden durun. Nodevenv paylaşılmışsa gerçek API Client konumu ayrıca doğrulanmadan generate çalıştırmayın. Başarısızlıkta uygulamaları açmayın; özel logları ve eski Client/şema yedeğini koruyun. Kilit aktif işlem doğrulanmadan silinmez.

## 6. MFA/config koruma kontrolü ve Quick Publish

Önce aşağıdaki koruma kontrolünü tanımlayın. MFA değeri veya hash’i stdout’a çıkmaz. Bu dosya/env kontrolüdür; cPanel Environment Variables’daki değerin elle değiştirilmemesi operatör sorumluluğudur.

```bash
ks212_guard() {
  "$KS212_API_NODE" - <<'NODE'
const fs=require('fs'),crypto=require('crypto'),path=require('path'),d=require('./scripts/quick-deploy.cjs');
const before=JSON.parse(fs.readFileSync(path.join(process.env.KS212_BACKUP,'runtime-before.json'))),current=d.liveSettings(d.SERVER.api).env;
const key=process.env.MFA_ENCRYPTION_KEY||current.MFA_ENCRYPTION_KEY;
if(!key||crypto.createHash('sha256').update(key).digest('hex')!==before.mfaSha256)throw Error('MFA değişmiş veya doğrulanamıyor');
if(current.MFA_ENCRYPTION_KEY&&current.MFA_ENCRYPTION_KEY!==key)throw Error('Etkin MFA değeri farklı');
for(const item of before.files.filter(f=>f.protected))if(!fs.existsSync(item.path)||crypto.createHash('sha256').update(fs.readFileSync(item.path)).digest('hex')!==item.sha256)throw Error('Korunan yapılandırma dosyası değişmiş');
const configured=process.env.STORAGE_DIR||current.STORAGE_DIR;if(configured&&fs.realpathSync(path.resolve(process.env.KS212_API,configured))!==before.storage)throw Error('Storage değişmiş');
console.log('Mevcut MFA/config/storage korunuyor; değerler gösterilmedi.');
NODE
}
ks212_guard
"$KS212_WEB_NODE" - <<'NODE'
const fs=require('fs'),lock=process.env.KS212_SOURCE+'/.quick-deploy.lock';if(fs.readFileSync(lock,'utf8')!==process.env.KS212_MAINT_PID)throw Error('Bakım kilidi sahibi değişmiş');fs.unlinkSync(lock);
NODE
```

Şimdi cPanel’de **API/Web START** yapın; kullanıcı yazmaları bakımda kapalı kalsın. Böylece Quick Publish son HTTP kontrolünü çalıştırabilir. Başlatılmış olması kullanıcı trafiğini açmak değildir. Ardından:

```bash
cd "$KS212_SOURCE"
test "$(git rev-parse HEAD)" = "$KS212_COMMIT"
test -z "$(git status --porcelain)"
KS_BUILD_API_HEAP_MB=1536 KS_BUILD_WEB_HEAP_MB=1024 \
  "$KS212_WEB_NODE" scripts/quick-publish.cjs
ks212_guard
"$KS212_WEB_NODE" scripts/verify-release.cjs \
  --api https://api.kurumsalsinav.com \
  --web https://kurumsalsinav.com \
  --build-dir "$KS212_WEB/.next" --version 2.1.2 --commit "$KS212_COMMIT" --attempts 6
```

Quick Publish mevcut lock/DB/Client/NPROC/bağımlılık/`.htaccess`/statik/rollback kapılarını aynen kullanır; migrate/generate yapmaz. Kaynak API heap1536/Web1024 ortamı stage build çocuklarına aktarılır; Passenger runtime heap/worker sayısı değiştirilmez. Build başarısızsa dosya aktarımı başlamaz. Aktarım başladıktan sonra hata olursa otomatik rollback varsayılmaz. Sırf health başarısız diye tekrar build etmeyin: cPanel uygulama durumunu düzeltip yalnız verify-release’i tekrarlayın.

Kullanıcı yazmalarını açmadan önce: API/Web2.1.2, tam SHA/prefix,64 migration, yönetici MFA, kişisel kodla öğrenci girişi/asistan/karne, yetkili PDF/Excel, kurum izolasyonu, kod iptalinde eski oturum reddi ve cPanel LVE/pool durumunu doğrulayın. Eski hash-only kodu kontrol uğruna döndürmeyin; onaylı sentetik kurum kullanın. Üretim verisini geliştirici QA ortamına kopyalamayın.

## 7. Gerektiğinde mevcut eşlenik dosya rollback’i

Sadece kritik sorun olduğunda, yeni yazmaları durdurup Quick Publish’in bildirdiği bu yayına ait **eşlenik API/Web yedeğini** seçin. Rastgele eski yedek veya otomatik DB restore kullanılmaz.

```bash
cd "$KS212_SOURCE"
read -r -p 'Bu yayının doğrulanmış Quick Publish yedek dizini: ' KS212_ROLLBACK
case "$KS212_ROLLBACK" in /home/kurums22/release-backups/quick-*) ;; *) exit 1 ;; esac
test -f "$KS212_ROLLBACK/release.json"
"$KS212_WEB_NODE" scripts/quick-publish.cjs rollback "$KS212_ROLLBACK"
ks212_guard
```

Rollback bağlantı otoritesi/statik/config güvenlik kapıları korunur. Bu komut DB migration’larını, storage’ı veya Prisma Client’ı geri almaz. İki eklemeli migration yerinde kalır. Uygulama yedeği DB yedeği değildir; v2.1.2’de oluşmuş not/kod verisi varsa DB restore ayrı veri kaybı kararıdır. Eski Client bozulduysa API STOP altında özel `prisma-client-before` ve `config/api/prisma/schema.prisma` yedeğiyle yalnız gerçek API Client/şema artefaktını operatör olarak geri alın; nodevenv veya DB’yi topluca silmeyin. Eski sürümün sağlık ve yetkilerini ayrıca doğrulayın.

İş bitince gizli terminal değişkenlerini kaldırın; özel yedekleri silmeyin:

```bash
unset DATABASE_URL MFA_ENCRYPTION_KEY KS212_PG_DSN KS212_RESTORE_DSN KS212_RESTORE_CA
```
