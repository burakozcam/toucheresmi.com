# v2.1.4 — cPanel yayın komutları

Bu komutlar bu hazırlıkta çalıştırılmadı. Önce mevcut bakım/yedek/geri dönüş prosedürünü uygulayın; API/Web sağlık denetimi için çalışır durumda, kullanıcı yazmaları bakımda kapalı olmalıdır. Fiziksel cihaz kabulü yapılmadı; standart sesin dinamik yanıt sınırı sürer.

**Önce statik arşivi yükleyin:** yerel teslimdeki `kai-v214-static.tar.gz` dosyasını cPanel Dosya Yöneticisi/SFTP ile `/home/kurums22/release-assets/kai-v214-static.tar.gz` konumuna, web kökü dışında koyun. Bu klasörü gerekirse oluşturun. Ağırlıklar Git'te yoktur. Arşiv 222.936.087 byte; SHA-256 aşağıda sabittir. `KS214_COMMIT` yerine teslimdeki tam 40 karakter SHA kullanılmalıdır; ham teslim komutları bu alanı dolu içerir.

Migration farkı sıfır: migrate/generate/install çalıştırmayın. Canlı DB/Client kapısı Quick Publish içinde salt okunurdur; kapı başarısızsa atlamayın. cPanel Node.js 22 ve mevcut kilitli bağımlılıklar kullanılmalıdır.

```bash
set -euo pipefail
set +x
cd /home/kurums22/github-deploy
KS214_COMMIT=__RELEASE_COMMIT__
[[ "$KS214_COMMIT" =~ ^[0-9a-f]{40}$ ]]
test "$(git branch --show-current)" = main
test -z "$(git status --porcelain)"
git fetch origin main
test "$(git rev-parse origin/main)" = "$KS214_COMMIT"
git merge-base --is-ancestor HEAD "$KS214_COMMIT"
git merge --ff-only "$KS214_COMMIT"
test "$(git rev-parse HEAD)" = "$KS214_COMMIT"
sha256sum --check docs/v212-migration-checksums.sha256
/home/kurums22/nodevenv/web/22/bin/node - <<'NODE'
const fs=require('fs');
for(const file of ['package.json','apps/api/package.json','apps/web/package.json'])if(JSON.parse(fs.readFileSync(file)).version!=='2.1.4')throw Error('Sürüm uyuşmazlığı');
const lock=JSON.parse(fs.readFileSync('package-lock.json'));
for(const key of ['','apps/api','apps/web'])if(lock.packages[key].version!=='2.1.4')throw Error('Lock sürümü uyuşmazlığı');
NODE
printf '%s  %s\n' 'bbdc63bbfed0b32419d4f9fc3c5a47c3c06038067004b81f2708f655665c0250' /home/kurums22/release-assets/kai-v214-static.tar.gz | sha256sum --check -
KS214_UNPACK=$(mktemp -d /home/kurums22/release-assets/kai-v214-XXXXXX)
tar --extract --gzip --file=/home/kurums22/release-assets/kai-v214-static.tar.gz --directory="$KS214_UNPACK" --no-same-owner --no-same-permissions
export KS_VOICE_ASSET_ROOT="$KS214_UNPACK/kai-v214"
/home/kurums22/nodevenv/web/22/bin/node scripts/voice-distribution.cjs verify-pack "$KS_VOICE_ASSET_ROOT"
export KS_BUILD_API_HEAP_MB=1536 KS_BUILD_WEB_HEAP_MB=1024
export KS_LOW_RESOURCE_BUILD=1 UV_THREADPOOL_SIZE=1 RAYON_NUM_THREADS=1
export NEXT_TELEMETRY_DISABLED=1 PRISMA_GENERATE_SKIP_AUTOINSTALL=1
export NEXT_PUBLIC_API_URL=https://api.kurumsalsinav.com
export WEB_ORIGIN=https://kurumsalsinav.com
/home/kurums22/nodevenv/web/22/bin/node scripts/quick-publish.cjs
```

Quick Publish temiz main/sabit commit, bağımlılık/Node/kaynak, DB/Client, dar animasyon staging, model lisans/hash/boyut, iki seri build, statik izin, yedek/rollback ve kaynak değişmezliği kapılarını uygular. Sonrasında API/Web sağlık/commit kontrolü ve 54 ses dosyasının canlı HTTP checksum/MIME/nosniff kontrolü çalışır. Mevcut canlı Next config korunur; kaynak header işlevi geçici wrapper'a eklenir.

Sağlık/statik denetim hatasında tekrar build başlatmayın. Sorunu giderdikten sonra yalnız aşağıdaki salt okunur kontrolleri yeniden çalıştırın:

```bash
/home/kurums22/nodevenv/web/22/bin/node scripts/verify-release.cjs \
  --api https://api.kurumsalsinav.com --web https://kurumsalsinav.com \
  --build-dir /home/kurums22/web/.next --version 2.1.4 --commit "$KS214_COMMIT" --attempts 6
/home/kurums22/nodevenv/web/22/bin/node scripts/voice-distribution.cjs verify-http https://kurumsalsinav.com
```

Geri dönüş gerekiyorsa bu yayının çıktısında verilen doğrulanmış eşlenik yedeği seçin; API/Web ve model statikleri aynı dosya günlüğünden geri alınır. Aşağıdaki argüman gerçek yedek yolu olmalıdır:

```bash
/home/kurums22/nodevenv/web/22/bin/node scripts/quick-publish.cjs rollback /home/kurums22/release-backups/quick-BU_YAYININ_YEDEGI
```

Otomatik DB restore yoktur. Fiziksel cihaz kabulü, hosting/TLS/cache/kota ve saha performansı yerelde tamamlanmış sayılmaz. Model çıkarımı istemcidedir; paket yalnız statik sunulur. Hiçbir başka projeye dokunmayın.
