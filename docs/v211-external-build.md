# v2.1.1 — harici build fizibilitesi, etkinleştirilmedi

22 Aralık 2026. Mevcut Quick Publish korunur. Otomatik yayın workflow'u veya artifact yükleme yolu oluşturulmadı. Hedef sunucunun mimarisi, glibc/OpenSSL sürümü ve native paket kabulü henüz ölçülmediği için harici artifact üretime uygun ilan edilmez.

| Alan | Mevcut durum ve kabul şartı |
| --- | --- |
| Node | Kaynak Node 22 ile doğrulandı. CI ve Passenger aynı ana sürüm/uyumlu ABI kullanmalı; sürüm/OS/arch manifestte yer almalı. |
| Native bağımlılık | Sharp ve Prisma engine vardır. Hedef Linux mimarisi, glibc ve OpenSSL belirlenmeden bir Ubuntu artifact'i taşınamaz. Ortam bilgisi salt okunur operatör ölçümü gerektirir. |
| Prisma | Bu proje Prisma 6 kullanır. Engine hedefi doğrulanmalı; Client generate sentetik/placeholder loopback yapılandırmasıyla yapılmalı, üretim DB bilgisi CI'ya taşınmamalı. Generate migration uygulamaz. |
| Next.js | Mevcut uygulama standart `.next` çıktısı ve Passenger başlangıcını kullanır; standalone'a dönüştürülmedi. `public`, `.next/static`, korumalı server-assets ve mevcut başlangıç dosyası birlikte ele alınmalı. |
| Build değişkenleri | `NEXT_PUBLIC_API_URL` gibi derlemeye gömülen açık değerler hedefe uygun olmalı. Runtime sırları yalnız hosting ortamında kalmalı. `.env` hiçbir artifact'e alınmamalı. |
| Uygulama girdileri | Lock dosyasına bağlı install, kaynak commit'i, yayınlanacak sürümün 62 migration checksum'u, bağımlılık sürümleri ve artifact hash manifesti birlikte doğrulanmalı. Kaynak/Git/depo/storage/yedekler artifact içine eklenmemeli. |
| Aktarım | Doğrulanmış artifact önce özel staging'e açılmalı. Mutlak yol, traversal ve symlink reddedilmeli; bütünlük/izin kontrolleri mevcut Quick Publish kapılarına bağlanmalı. Henüz uygulama yok. |
| Migration | Ayrı onaylı bakım adımıdır. Aktarım kendi başına migrate/generate/reset yapmamalı; mevcut DB kapısı korunmalı. |
| Passenger | Mevcut startup file ve ortam tanımı korunmalı. Ayrı port açarak yeni sürekli servis varsayılmamalı. Hosting drain/restart ve eski sekme kabulü gerekir. |
| Rollback | API/Web çift yedek, iki build statikleri, route cache ve BUILD_ID aktarım sırası korunmalı. DB/storage geri yükleme uygulama rollback'ine dahil edilmemeli. |
| Sırlar | CI'ya canlı DATABASE_URL, gerçek öğrenci verisi, storage veya production dump verilmemeli. Artifact içinde `.env`/oturum/kod bulunmadığı bağımsız doğrulanmalı. |

Sonuç: teknik olarak araştırılabilir bir alternatif; hedef uyumluluğu ve uçtan uca artifact kabulü olmadan mevcut yayın yöntemi değiştirilmez. CI yapılandırması, artifact paketleyici/uygulayıcı ve kesintisiz yayın bu teslimde tamamlanmadı.

Kaynaklar: [Prisma 6 farklı OS dağıtımı](https://www.prisma.io/docs/orm/v6/prisma-client/deployment/deploy-to-a-different-os), [Next.js output dosya izleme ve standalone kapsamı](https://nextjs.org/docs/pages/api-reference/config/next-config-js/output), [Passenger uygulama başlangıcı](https://www.phusionpassenger.com/docs/tutorials/quickstart/node/). Belgeler 22 Aralık 2026 tarihinde kontrol edildi; güncel Next.js dokümanındaki tüm seçeneklerin projedeki 15.5.29 sürümünde bulunduğu varsayılmadı.
