# v2.1.3 — cPanel yayın komutları

Paketleme engeli giderildi; tam commit hash'ini teslim sonucundan girin. Bu komutlar bu oturumda çalıştırılmadı. Migration farkı yok: migrate/generate/install çalıştırmayın. Mevcut bakım, doğrulanmış yedek ve geri dönüş prosedürünü koruyun. Quick Publish sağlık kontrolü için API/Web çalışır durumda, kullanıcı yazmaları bakımda kapalı olmalıdır. Sadece bu projeyi yönetin. Mevcut DB/Client kapısı salt okunur; bu hazırlıkta canlı DB'ye bağlanılmadı. KAI prototipinin fiziksel ses/mobil ve nihai ses kabulü önceki rapordaki kapsamıyla açık; üretim güvenlik kapıları korunur.

```bash
set -euo pipefail
set +x
cd /home/kurums22/github-deploy
read -r -p 'Onaylı yayının tam commit SHA değeri: ' KS213_COMMIT
[[ "$KS213_COMMIT" =~ ^[0-9a-f]{40}$ ]]
test "$(git branch --show-current)" = main
test -z "$(git status --porcelain)"
git fetch origin main
test "$(git rev-parse origin/main)" = "$KS213_COMMIT"
git merge-base --is-ancestor HEAD "$KS213_COMMIT"
git merge --ff-only "$KS213_COMMIT"
test "$(git rev-parse HEAD)" = "$KS213_COMMIT"
sha256sum --check docs/v212-migration-checksums.sha256
/home/kurums22/nodevenv/web/22/bin/node - <<'NODE'
const fs=require('fs');
for(const f of ['package.json','apps/api/package.json','apps/web/package.json'])if(JSON.parse(fs.readFileSync(f)).version!=='2.1.3')throw Error('Sürüm uyuşmazlığı');
NODE
export KS_BUILD_API_HEAP_MB=1536 KS_BUILD_WEB_HEAP_MB=1024
export KS_LOW_RESOURCE_BUILD=1 UV_THREADPOOL_SIZE=1 RAYON_NUM_THREADS=1
export NEXT_TELEMETRY_DISABLED=1 PRISMA_GENERATE_SKIP_AUTOINSTALL=1
export NEXT_PUBLIC_API_URL=https://api.kurumsalsinav.com
export WEB_ORIGIN=https://kurumsalsinav.com
/home/kurums22/nodevenv/web/22/bin/node scripts/quick-publish.cjs
/home/kurums22/nodevenv/web/22/bin/node scripts/verify-release.cjs \
  --api https://api.kurumsalsinav.com --web https://kurumsalsinav.com \
  --build-dir /home/kurums22/web/.next --version 2.1.3 --commit "$KS213_COMMIT" --attempts 6
```

Bu komutlar cPanel'de mevcut akışın seri build'lerini yapar; yerel kabul testleri/build'leri bu hazırlıkta tekrarlanmadı. Eski commit etiketli yerel build doğrudan canlıya kopyalanmaz. Health hatasında yeni build döngüsü başlatmayın; mevcut uygulama durumunu düzeltip yalnız verify komutunu çalıştırın. Mevcut güvenlik/DB/Client/bağımlılık/kaynak/statik/rollback kapıları atlanmaz. Rollback gerektiğinde yalnız Quick Publish'in bu yayına ait doğrulanmış eşlenik yedeği mevcut işletim prosedürüyle seçilir; otomatik DB restore yapılmaz.
