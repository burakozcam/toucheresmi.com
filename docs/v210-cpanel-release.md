# v2.1.0 — cPanel sıralı yayın komutları

22 Aralık 2026. Sürüm/commit/main push onaylıdır. **Bu belgedeki canlı komutlar asistan tarafından çalıştırılmadı; operatör çalıştıracaktır.** Kaynak `/home/kurums22/github-deploy`, Web `/home/kurums22/web`, API `/home/kurums22/api`, iki uygulama Node22. [Migration incelemesi](v210-migration-review.md), [hazırlık kabulü](v210-publish-preparation.md).

Kod bloklarını sırayla **aynı Bash terminalinde** çalıştırın. Herhangi bir hata sonraki aşamayı durdurmalıdır. `FINAL_YANITTAKI_COMMIT_SHA` yerine teslimde bildirilen tam SHA’yı yazın; SHA’nın kendisi dosyada tutulmaz, böylece commit’in kendi SHA’sını içermesi gerekmez. Canlıda npm install/ci, genel Node kill, migrate dev/reset, db push, seed veya veri temizleme betiği bu planın parçası değildir. BurakWeb’e işlem yapılmaz.

## 1. Kaynağı sabitleme ve düşük kaynak ortamı

```bash
set -euo pipefail
set +x
umask 077
KS210_SOURCE=/home/kurums22/github-deploy
KS210_API=/home/kurums22/api
KS210_WEB=/home/kurums22/web
KS210_API_NODE=/home/kurums22/nodevenv/api/22/bin/node
KS210_WEB_NODE=/home/kurums22/nodevenv/web/22/bin/node
KS210_COMMIT=FINAL_YANITTAKI_COMMIT_SHA
export KS210_SOURCE KS210_API KS210_WEB KS210_API_NODE KS210_WEB_NODE KS210_COMMIT
export NODE_OPTIONS=--max-old-space-size=768
export UV_THREADPOOL_SIZE=1 RAYON_NUM_THREADS=1 KS_LOW_RESOURCE_BUILD=1
export NEXT_TELEMETRY_DISABLED=1 PRISMA_GENERATE_SKIP_AUTOINSTALL=1
export GOOGLE_OAUTH_ENABLED=false
export PATH=/home/kurums22/nodevenv/api/22/bin:/home/kurums22/nodevenv/web/22/bin:$PATH

[[ "$KS210_COMMIT" =~ ^[0-9a-f]{40}$ ]]
cd "$KS210_SOURCE"
test "$(git branch --show-current)" = main
test -z "$(git status --porcelain)"
git fetch origin main
git merge --ff-only "$KS210_COMMIT"
test "$(git rev-parse HEAD)" = "$KS210_COMMIT"
test -z "$(git status --porcelain)"
sha256sum --check docs/v210-migration-checksums.sha256
"$KS210_API_NODE" -e 'if(process.versions.node.split(".")[0]!=="22")process.exit(1)'
"$KS210_WEB_NODE" -e 'if(process.versions.node.split(".")[0]!=="22")process.exit(1)'
"$KS210_WEB_NODE" - <<'NODE'
const d=require('./scripts/quick-deploy.cjs');
d.lockedDependencies(d.SERVER);
for(const p of ['./package.json','./apps/api/package.json','./apps/web/package.json'])if(require(p).version!=='2.1.0')throw Error('Sürüm uyuşmazlığı');
NODE
df -h /home/kurums22 /tmp
```

Uzak dal beklenmedik şekilde ilerlemişse yeni SHA’yı otomatik kabul etmeyin. Temiz kaynak koşulu başarısızsa reset/clean/stash ile sunucudaki değişiklikleri kaybetmeyin. Mevcut kilit varsa PID doğrulanmadan silmeyin. Paket/Next/SWC uyuşmazlığında burada durun; canlı paketleri gelişigüzel yeniden kurmayın. Quick Publish ayrıca staging/canlı alanlarında ≥1GiB ve dosya yedeği için gereken alanı denetler.

**Google:** cPanel API uygulamasının kalıcı Environment Variables bölümünde de `GOOGLE_OAUTH_ENABLED=false` ayarlayın. Terminal export’u Passenger ortamını kalıcı değiştirmez. Eski API `.env` içinde `true` tanımı varsa aynı ayarı özel editörde false yapın; dosyayı veya secret’ı terminale/Git’e dökmeyin. Gerçek Client ID/Secret eklemeyin. Yeniden başlatma sonrası `/api/auth/providers` kontrolü bunun gerçekten kapalı olduğunu doğrular.

Yayın için yazma trafiğini durdurduğunuz bakım penceresini kullanın. API’yi Prisma Client değiştirilirken cPanel üzerinden durdurun. cPanel/sağlayıcının güvenli request drain/restart yöntemini kullanın; genel `pkill node` çalıştırmayın. Quick Publish yerinde dosya aktarır, tüm Passenger süreçleri için atomik geçiş garantisi vermez.

## 2. Özel yedek ve geri yükleme kontrolü

```bash
mkdir -p /home/kurums22/release-backups
chmod 700 /home/kurums22/release-backups
KS210_BACKUP_DIR="$(mktemp -d /home/kurums22/release-backups/v210-preflight.XXXXXX)"
export KS210_BACKUP_DIR
pg_dump --version
pg_restore --version
read -r -s -p 'API uygulamasının mevcut DATABASE_URL değeri (gizli): ' DATABASE_URL
printf '\n'
export DATABASE_URL
test -n "$DATABASE_URL"
read -r -s -p 'Aynı Aiven DB için pg_dump uyumlu TLS bağlantı URI’si (gizli): ' KS210_PG_DSN
printf '\n'
test -n "$KS210_PG_DSN"
export KS210_PG_DSN
"$KS210_API_NODE" - <<'NODE'
try{
const a=new URL(process.env.DATABASE_URL),b=new URL(process.env.KS210_PG_DSN);
for(const u of [a,b])if(!['postgres:','postgresql:'].includes(u.protocol))throw Error('PostgreSQL URI gerekli');
if(a.hostname!==b.hostname||(a.port||'5432')!==(b.port||'5432')||decodeURIComponent(a.pathname)!==decodeURIComponent(b.pathname))throw Error('Yedek ile migration hedefi farklı; işlem durduruldu');
if(!['require','verify-ca','verify-full'].includes(b.searchParams.get('sslmode')))throw Error('Yedek bağlantısının doğrulanmış TLS ayarı eksik');
console.log('Yedek ve migration DB hedefleri aynı; bağlantı değerleri yazdırılmadı.');
}catch{console.error('Yedek/migration URI, hedef veya TLS kontrolü başarısız; bağlantı değerleri yazdırılmadı.');process.exitCode=1;}
NODE
PGDATABASE="$KS210_PG_DSN" pg_dump --format=custom --no-owner --no-acl --file="$KS210_BACKUP_DIR/database.dump" 2> "$KS210_BACKUP_DIR/pg-dump.log"
unset KS210_PG_DSN
test -s "$KS210_BACKUP_DIR/database.dump"
pg_restore --list "$KS210_BACKUP_DIR/database.dump" > "$KS210_BACKUP_DIR/database-toc.txt"
test -s "$KS210_BACKUP_DIR/database-toc.txt"
sha256sum "$KS210_BACKUP_DIR/database.dump" > "$KS210_BACKUP_DIR/database.sha256"
sha256sum --check "$KS210_BACKUP_DIR/database.sha256"
read -r -p 'Başarılı izole geri yükleme provasının tarih/kayıt referansı: ' KS210_RESTORE_PROOF
test -n "$KS210_RESTORE_PROOF"
printf '%s\n' "$KS210_RESTORE_PROOF" > "$KS210_BACKUP_DIR/restore-proof.txt"
unset KS210_RESTORE_PROOF

"$KS210_API_NODE" - <<'NODE'
const fs=require('fs'),path=require('path'),{createRequire}=require('module');
const backup=process.env.KS210_BACKUP_DIR;
for(const [name,root]of [['api',process.env.KS210_API],['web',process.env.KS210_WEB]]){
 const target=path.join(backup,'config',name);fs.mkdirSync(target,{recursive:true,mode:0o700});
 for(const file of ['.htaccess','.env','.env.production','.env.local','.env.production.local','package.json','next.config.ts','next.config.js','next.config.mjs','prisma/schema.prisma']){
  const from=path.join(root,file);if(!fs.existsSync(from)||!fs.statSync(from).isFile())continue;
  const to=path.join(target,file);fs.mkdirSync(path.dirname(to),{recursive:true,mode:0o700});fs.copyFileSync(from,to,fs.constants.COPYFILE_EXCL);fs.chmodSync(to,0o600);
 }
}
const resolve=createRequire(path.join(process.env.KS210_API,'node_modules/@prisma/client/default.js'));
const clientRoot=path.dirname(resolve.resolve('.prisma/client/schema.prisma'));
fs.cpSync(clientRoot,path.join(backup,'prisma-client-before'),{recursive:true,errorOnExist:true,force:false});
fs.writeFileSync(path.join(backup,'client-location.txt'),clientRoot+'\n',{mode:0o600});
console.log('Özel config/eski şema/Client yedeği alındı; içerikler yazdırılmadı.');
NODE
```

`pg_dump` istemcisi sunucu major sürümünden eski olmamalıdır. cPanel’de araç yoksa veya TLS/erişim başarısızsa durun; Aiven’ın erişilebilir ve geri yüklenebilir yedeğini operatör olarak doğrulamadan migration’a geçmeyin. Dump için **doğrudan DB** adresi ve mevcut doğrulanmış TLS/CA ayarları kullanılır; transaction pooler tercih edilmez. Prisma’ya özgü `schema/connection_limit/pool_timeout` parametrelerini libpq bağlantısına taşımayın; sağlayıcının pg_dump uyumlu bağlantısını gizli girişte kullanın. Parola argv/history’ye yazılmaz. Dump ve dosya listesi Document Root/Git dışında 0700 dizindedir. `pg_restore --list` yalnız biçim/TOC kontrolüdür; başarılı izole geri yükleme provasının yerini tutmaz. Sırf metin girerek yapılmamış prova yapılmış sayılmaz.

Kullanıcı storage’ı, şifreleme anahtarları ve cPanel startup/ortam ayarlarının mevcut yedek prosedürü de erişilebilir olmalıdır. Quick Publish’in eşlenik dosya yedeği DB/storage/nodevenv yedeği değildir. Yukarıdaki Client yedeği çok kullanıcılı başka uygulamalara ortak nodevenv ile çalışılıyorsa paylaşım ayrıca incelenmelidir; paylaşılan Client körlemesine değiştirilmez.

## 3. Canlı migration geçmişini salt okunur doğrulama

```bash
test -n "$DATABASE_URL"
cd "$KS210_SOURCE"
"$KS210_API_NODE" - <<'NODE'
const path=require('path'),{createRequire}=require('module');
const d=require('./scripts/quick-deploy.cjs'),gate=require('./scripts/quick-deploy-db-check.cjs');
const existing=d.liveSettings(d.SERVER.api).env.DATABASE_URL;
if(existing&&existing!==process.env.DATABASE_URL)throw Error('Terminal/API DATABASE_URL uyuşmuyor; değerler yazdırılmadı');
const expected=gate.migrationFiles(path.join(process.env.KS210_SOURCE,'apps/api/prisma/schema.prisma'));
if(expected.length!==57)throw Error('Beklenen migration sayısı 57 değil');
const resolve=createRequire(path.join(process.env.KS210_API,'node_modules/@prisma/client/default.js'));
const {PrismaClient}=resolve('@prisma/client');const db=new PrismaClient({datasourceUrl:process.env.DATABASE_URL});
(async()=>{try{
 const rows=await db.$queryRawUnsafe('SELECT migration_name,checksum,finished_at,rolled_back_at FROM "_prisma_migrations"');
 gate.verifyMigrationRows(expected.slice(0,54),rows);
 for(const row of rows.filter(r=>r.finished_at&&!r.rolled_back_at))if(!expected.some(e=>e.name===row.migration_name&&e.checksum===row.checksum))throw Error('Beklenmeyen migration/checksum');
 const pending=expected.filter(e=>!rows.some(r=>r.migration_name===e.name&&r.finished_at&&!r.rolled_back_at));
 if(pending.some(e=>!expected.slice(54).some(n=>n.name===e.name)))throw Error('Eski migration eksik');
 console.log('Eski 54 doğrulandı; uygulanacak yeni migration:',pending.map(e=>e.name));
}finally{await db.$disconnect();}})().catch(()=>{console.error('Migration ön kontrolü başarısız; canlı dosyalar değiştirilmedi.');process.exitCode=1;});
NODE
KS210_PRISMA_CLI="$("$KS210_API_NODE" -p "require.resolve('prisma/build/index.js',{paths:['/home/kurums22/api']})")"
export KS210_PRISMA_CLI
```

Beklenen yeni üç ad yalnız `20261221010000_yks_student_grants`, `20261221020000_yks_general_and_grant_scope`, `20261221030000_google_identity_flows` olmalıdır. Önceden başarıyla uygulanmışsa yeniden uygulanmaz; checksum yine aynı olmalıdır. Başarısız/yarım migration veya ilk 54 uyuşmazlığı bu aşamada durdurur. Öğrenci/sonuç tablosu okunmaz.

## 4. Üç migration ve gerçek API Client güncellemesi

API cPanel’de durmuşken, diğer değişiklik/migration işlemleri eşzamanlı çalışmıyorken:

```bash
cd "$KS210_API"
"$KS210_API_NODE" "$KS210_PRISMA_CLI" migrate deploy --schema "$KS210_SOURCE/apps/api/prisma/schema.prisma" > "$KS210_BACKUP_DIR/migrate-deploy.log" 2>&1
mkdir -p "$KS210_API/prisma"
cp -p "$KS210_SOURCE/apps/api/prisma/schema.prisma" "$KS210_API/prisma/schema.prisma"
"$KS210_API_NODE" "$KS210_PRISMA_CLI" generate --schema "$KS210_API/prisma/schema.prisma" > "$KS210_BACKUP_DIR/prisma-generate.log" 2>&1
cd "$KS210_SOURCE"
"$KS210_API_NODE" scripts/quick-deploy-db-check.cjs --api-root "$KS210_API" --schema "$KS210_SOURCE/apps/api/prisma/schema.prisma"
```

Client **kaynak deponun veya Web’in node_modules’una değil gerçek API nodevenv’sine** üretilir. `PRISMA_GENERATE_SKIP_AUTOINSTALL=1` eksik paketi otomatik kurdurmaz. CLI doğrudan mevcut API node_modules’undan çözülür; npx paket indirmez. Bir adım başarısızsa durun; özel logu yalnız kendi terminalinizde inceleyin, çıktı/DSN’yi paylaşmayın. Yanlış başarılı sayma/resolve, DROP, reset veya eski SQL değişikliği yapmayın. API şeması kopyası uygulama artefaktıdır; DB öğrencileri değiştirilmez. Kaynak SQL ve 57 checksum tekrar kapıdan geçer.

## 5. Quick Publish ve Passenger

Prisma adımları tamamlanınca API ve Web’i cPanel’de başlatın; bakım penceresinde kullanıcı yazmaları kapalı kalsın. Sıfır kesinti sözü yoktur. Mevcut güvenli drain/restart prosedürü uygulanmadan dosya kopyalama başlatılmamalıdır. Uygulamaları cPanel’de “Stopped” bırakmak Quick Publish’in kendi sağlık kontrolünü başarısız yapar; restart işareti cPanel’de elle durdurulmuş uygulamayı başlatmanın yerine geçmez.

```bash
cd "$KS210_SOURCE"
export NEXT_PUBLIC_API_URL=https://api.kurumsalsinav.com
export WEB_ORIGIN=https://kurumsalsinav.com
"$KS210_WEB_NODE" scripts/quick-publish.cjs
```

Komut staging’de seri API/Web build yapar; `cpus=1`, workerThreads/webpack worker kapalı, heap768MiB, UV/Rayon1 korunur. install/generate/migration yapmaz. EAGAIN veya build hatasında otomatik döngü/tekrar yoktur; aktif cPanel süreç/kota sınırını inceleyin, yalnız ilgili uygulamayı yönetin. Genel kill veya eşzamanlı başka npm build kullanmayın.

Aktarımdan önce özel API/Web release yedeği doğrulanır. Sonra statikler, runtime ve en son BUILD_ID aktarılır; yönetilen güncel+önceki build statikleri tutulur. Eski route cache geri alınabilir biçimde ayrılır. `.env`, storage, nodevenv, Passenger startup ve mevcut tek canlı Next config korunur; kaynak next.config canlıya körlemesine kopyalanmaz. Mevcut v202 `.htaccess` güvenlik bloğu zorunludur; CGI410/HTTPS/proxy kurallarını ayrı incelemeden yeniden yazmayın. KVKK taslakları yalnız yerelde ve Git dışında tutulur; bu public kaynak paketine, uygulama yayınına veya public politikalara kopyalanmaz.

## 6. Yayın sonrası doğrulama

```bash
cd "$KS210_SOURCE"
"$KS210_WEB_NODE" scripts/verify-release.cjs --api https://api.kurumsalsinav.com --web https://kurumsalsinav.com --build-dir "$KS210_WEB/.next" --version 2.1.0 --commit "$KS210_COMMIT" --attempts 6
python3 scripts/v202-security-check.py --web https://kurumsalsinav.com
python3 scripts/v201-postpublish-check.py --web https://kurumsalsinav.com --api https://api.kurumsalsinav.com --version 2.1.0 --commit "$KS210_COMMIT" --redirects
"$KS210_WEB_NODE" - <<'NODE'
(async()=>{const r=await fetch('https://api.kurumsalsinav.com/api/auth/providers',{cache:'no-store',signal:AbortSignal.timeout(15000)});const p=await r.json();if(!r.ok||p.google!==false||p.googleRegistration!==false)throw Error('Google kapalı durumu doğrulanamadı');console.log('Google OAuth kapalı.');})().catch(e=>{console.error(e.message);process.exitCode=1});
NODE
unset DATABASE_URL
```

Admin sağlık ekranında 57/57 migration/checksum, API/DB sağlığı ve eksik metriklerin doğru durumu kontrol edilir. Anonim üç ana rota, yeni demo/rehber/katalog, private no-store/noindex, doğru 404/503, CGI410 ve açık sekmeden geçiş kontrol edilir. Canlı API/DB bilerek durdurulmaz. Özel ekran/rapor kabulünde yalnız önceden onaylı sentetik test hesabı/kurumu kullanılır; gerçek öğrenciler test verisi yapılmaz. Yetkili PDF/ZIP, kurum izolasyonu ve iptal edilmiş oturum reddi gözlenir. Gerçek Google girişi denenmez. Hukuk taslakları, eski veri imhası veya analitik onayı bu yayınla açılmaz. Test hesabı/DSN/öğrenci ekranlarını Git’e veya rapora koymayın.

## 7. Gerekirse kontrollü dosya rollback’i

Yayın çıktısında verilen **bu yayına ait** `release-backups/quick-...` dizinini seçin. Aşağıdaki yer tutucuyu gerçek yedekle değiştirmeden çalıştırmayın. API/Web dosyaları birlikte geri alınır; yeni DB tabloları veya öğrenci verisi silinmez.

```bash
cd /home/kurums22/github-deploy
/home/kurums22/nodevenv/web/22/bin/node scripts/quick-publish.cjs rollback /home/kurums22/release-backups/quick-BU_YAYININ_YEDEGI
```

Önceki sürüm/commit’i release yedeği ve önceki yayın kaydından alın; verify-release’i **geri alınan sürüm/commit** ile ve mevcut geri alınmış `.next` üzerinde tekrar çalıştırın. 2.1.0 beklentisiyle eski sürümü ölçmeyin. Google kapalı, hosting koruması, anonim erişim retleri ve privacy davranışı korunmalıdır. Gerekiyorsa eski API’nin açabileceği eski veri/numara erişimi kapalı tutulur.

Quick Publish rollback’i DB veya Prisma Client’ı geri almaz. Üç eklemeli migration yerinde kalır; yeni grant’ların RESTRICT bağları devam eder. Client üretimi bozulmuşsa API durmuşken `client-location.txt` ve `prisma-client-before` özel yedeğiyle yalnız Client artefaktını kontrollü geri alın; nodevenv veya DB’yi topluca silmeyin. Yeni grant/Google verisi oluştuysa DB yedeğine dönüş ayrı veri kaybı kararıdır; bu komut listesinin otomatik devamı değildir. [Migration uyum sınırları](v210-migration-review.md).
