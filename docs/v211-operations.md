# v2.1.1 — işletim notları, uygulanmadı

24 Aralık 2026: yerel teknik kabul güncel [devam raporunda](v211-continuation-results.md) ve [aşama kaydında](v211-progress.md). Bu kayıt canlı yayın onayı değildir. Aşağıdaki komutlar asistan tarafından canlıda çalıştırılmadı. Canlı yayın, commit/push ve canlı DB işlemi ayrıca açık kullanıcı yetkisi gerektirir. BurakWeb dosya/süreç/ayarları kapsam dışıdır.

## 24 Aralık 2026 — yapılandırılabilir derleme heap sınırları

`8aea7be` tabanındaki API TypeScript heap hatası için Quick Publish derleme belleği komut ortamından ayrı ayrı seçilir:

| Değişken | Varsayılan | Kapsam |
| --- | --- | --- |
| `KS_BUILD_API_HEAP_MB` | `768` | API TypeScript ve statik dosya alt süreçleri; mevcut salt okunur DB kontrolü |
| `KS_BUILD_WEB_HEAP_MB` | `768` | Web OCR/PDF hazırlığı, Next.js ve miras alan build worker süreçleri |

Değerler 128–8192 MB arasında tamsayı olmalıdır; boş veya geçersiz değerler derleme/aktarım başlamadan reddedilir. Bu V8 old-space ayarıdır, toplam süreç RSS veya hosting RAM kotası değildir. API/Web ayarları birbirinden bağımsızdır. Dışarıdan gelen `NODE_OPTIONS` mevcut izinli build ortamı yaklaşımıyla değiştirilir; seçilen heap yalnız `NODE_OPTIONS` içinde taşınır. Node komut argümanlarında ikinci bir heap sınırı bulunmaz. Runtime Passenger ayarları değişmez.

cPanel kaynak deposunda güncel commit alındıktan sonra API 1536 MB, Web 768 MB için:

```sh
cd /home/kurums22/github-deploy
git pull --ff-only
KS_BUILD_API_HEAP_MB=1536 KS_BUILD_WEB_HEAP_MB=768 \
  /home/kurums22/nodevenv/web/22/bin/node scripts/quick-publish.cjs
```

Bu düzeltme kapsamında komut çalıştırılmadı. Kullanıcı, canlı Aiven üzerindeki 62 migration ve Prisma Client doğrulamasının zaten tamamlandığını bildirdi; migration veya Prisma generate tekrar çalıştırılmadı. Quick Publish'in mevcut salt okunur migration/Client kontrolleri korunur; komut migrate/generate uygulamaz. NPROC rezerv/bütçesi, UV/Rayon=1, Next CPU=1 ve worker kapıları, sıralı API/Web build, yayın kilidi, yedek/rollback, statik aktarım sırası ve başarısız derlemede aktarım yapmama davranışı korunur.

Yerel doğrulama (Node 22.23.5): aşağıdaki paket **73/73**, sıfır hata/atlama. Gerçek sentetik Node alt süreçleri ve onların çocuklarında varsayılan 768/768, yalnız API 1536, yalnız Web 1024 ve API/Web 1536/1024 ayrımı; V8 heap, CLI çakışmaması, geçersiz ayarlarda ret ve özel heap ile yayın/çift rollback doğrulandı. Gerçek uygulama derlemesi veya canlı kapasite testi yapılmadı.

```sh
node --test tests/quick-deploy.test.cjs tests/quick-deploy-db-check.test.cjs tests/build-resources.test.cjs tests/retained-static.test.cjs tests/verify-release.test.cjs
```

## NPROC ön kontrolü

Quick Publish kaynak ön kontrolünde yalnız gerçek hosting kaynak yolu kullanıldığında `/proc` üzerinden aynı UID'nin görünür süreç sayısını, bu süreçlerin `Threads` toplamını ve RSS toplamını okur. Süreç sayısı thread toplamına tekrar eklenmez. `os.freemem` host boş belleğidir; hesap limiti değildir. Görünürlük yoksa değer `null` kalır; CloudLinux LVE sayacı okunmuş gibi davranılmaz. UID sınırı ile LVE sınırı aynı olmayabilir.

Varsayılan ön kontrol: limit 250, rezerv 50, ek build bütçesi 48. Kullanıcının normal 79 thread gözlemi için 79+48 ≤ 200; geçmiş 162 gözlemi için 162+48 > 200 olduğundan yayın derlemeden önce durur. **50/48 saha kalibrasyonu tamamlanmış optimum değerler değildir**; güvenli başlangıç sınırlarıdır. `KS_BUILD_NPROC_LIMIT`, `KS_BUILD_NPROC_RESERVE`, `KS_BUILD_THREAD_BUDGET` pozitif sınırlı tamsayılarla açıkça yapılandırılabilir. Hosting ölçümü olmadan limit yükseltilmemeli. Root kaynak tanısı üretim ortamı dökümü veya child process komut satırı yazdırmaz.

Mevcut düşük kaynak build davranışı korunur: API/Web sıralı; Next CPU=1, webpack build worker kapalı, workerThreads kapalı, mevcut UV/Rayon/NODE_OPTIONS ayarları staging build içindir. Runtime Passenger worker sayısı değiştirilmedi. Başarısız alt süreçte sayısal kaynak tanısı vardır. İç worker'ın EAGAIN ile düşüp yalnız hata durum kodu döndürmesi de bu tanıyı üretir. `ulimit -u unlimited`, LVE NPROC sınırının bulunmadığı anlamına gelmez.

Canlı ölçümde NPROC fault artışı varsa yalnız API/Web'in onaylı bakım/drain adımları uygulanmalı. Toplu `pkill node`, BurakWeb'i durdurma veya sınırı 250'ye kadar doldurma uygulanmamalı. Bellek yeterliliği NPROC yeterliliğini kanıtlamaz.

## ca6cfe0 ve Git geçmişi

Sunucuya erişilmedi; `ca6cfe0` veya GitHub ana dalının içeriği doğrulanmadı. Mevcut yerel HEAD `27f9588` üzerindeki doğrulayıcı dinamik route segmentlerini reddediyordu; kalıcı düzeltme bu çalışma ağacındadır.

Operatör önce aşağıdaki salt okunur karşılaştırmayı yapmalı; `fetch` dışındaki komutlar ağ kullanmaz:

```sh
cd /home/kurums22/github-deploy
git status --short
git log -6 --oneline --decorate
git show --stat ca6cfe0
git fetch origin
git log --left-right --cherry-pick --oneline HEAD...origin/main
git diff ca6cfe0^ ca6cfe0 -- scripts/retained-static.cjs
```

Sunucu commit'i yalnız bir regex yaması olmayabilir; tüm dosya kapsamı incelenmeli. Ayrışmış geçmişte doğrudan pull/ff beklenmemeli. Sunucu HEAD'i ve yerel değişiklikleri özel yedekte koruyup, sunucu commit'ini de içeren geçmiş geliştirme ortamında incelenmiş bir merge ile uzlaştırılmalı. Gerekli commit aktarımı/yayın/push ayrıca onaylanmalı. Aynı metinsel düzeltmenin GitHub'da bulunması commit soy ağacının bir olduğu anlamına gelmez. Sunucuda `reset --hard`, kontrolsüz cherry-pick/merge veya force push kullanılmamalı.

## Onaylı yayın için mevcut yöntem

Yalnız tam v2.1.1 kabulü, geçmiş uzlaştırması ve açık kullanıcı onayından sonra; dal temiz ve remote ile fast-forward uyumluysa:

```sh
cd /home/kurums22/github-deploy
git pull --ff-only
/home/kurums22/nodevenv/web/22/bin/node scripts/quick-publish.cjs
```

Bu devam geliştirmesi beş eklemeli migration getirir; zincir 62 olmuştur. Önceki 57 SQL byte olarak korunur. Hedefte 62 migration checksum ve güncel API Prisma Client kaynak şeması eşleşmeli. Canlıya uygulanmadan önce ayrı açık onay, aynı DB yedeği/restore kabulü ve bakım planı gerekir. Yerel kabul yalnız tmpfs loopback PostgreSQL üzerinde yapıldı. Quick Publish migrate, generate, seed veya reset yapmaz. Bu komutlar mevcut eksik geliştirmeyi yayınlamaya çağrı değildir.

Quick Publish başarısız build'de staging'i temizler ve canlı dosya aktarımına başlamaz. Geçerli statikler önce, sunucu çıktısı sonra, BUILD_ID en son aktarılır. Güncel+önceki build korunur; yalnız manifestte yönetilen, hash'i değişmemiş eski dosyalar kaldırılır. Bilinmeyen/değişmiş dosyalar silinmez. Runtime aktarımının Passenger üzerinde atomik olduğu iddia edilmez.

## Geri dönüş

Onaylı yayın yapıldıktan sonra gerektiğinde mevcut eşlenik API/Web yedeğiyle:

```sh
cd /home/kurums22/github-deploy
/home/kurums22/nodevenv/web/22/bin/node scripts/quick-publish.cjs rollback
```

Yedek yolu/son yayın kaydı önce incelenmeli. v2.1.1 bağlantı otoritesi canlı API'de varsa, bu modülün doğrulanmış önceki kopyasını içermeyen eski API/Web yedeğine rollback ilk dosya yazılmadan durur. Eski API açık ayırma kayıtlarını yok sayarak öğrenci erişimini yeniden açabilir; bu kapı atlanmamalı. Bağlantı modelini koruyan uyumlu çift yedek veya ileri düzeltme kullanılmalı. Bu dosya/manifest kapısı genel DB sürüm uyumluluğu kanıtı değildir. Rollback DB migration'larını geri almaz, kullanıcı storage'ını veya yedeklerini silmez. Başarısız kısmi aktarımda otomatik rollback varsayılmamalı.

Yayın sonrası: API/Web sürüm/commit/health, 62 migration checksum ve güncel Client, yetkili/anonim PDF aracı erişimi, eski sekmede menü/reload/chunk, kurumlar arası erişim reddi, kod iptalinde eski oturum, eksik/çelişkili kimlikte karne alma, LVE NPROC fault ve pool/503 toparlanması doğrulanmalı. Google kapalı kalmalı; gerçek kod/öğrenci verisi loglara veya tanı ekranına taşınmamalı.


## Ortak ağır işlem ve bellek bütçesi

Aynı hesapta bütün Passenger API süreçleri aynı özel `STORAGE_DIR` dosya sistemini kullanmalı. Ortak iki ağır iş, kurum başına bir iş sınırı dosya lease'iyle uygulanır; cross-host koordinasyon değildir. PID/boot/start kimliği ve kernel flock ölü sahip kurtarmasını sınırlar. Yaş tek başına aktif işi düşürmez; eski sürümden sahipliği bilinmeyen `.reap` dizini güvenli kapalı kalır. Canlıda otomatik dizin silme uygulanmaz.

`KS_CPU_ACCOUNT_RAM_MIB` varsayılan4096, `KS_CPU_RESERVE_RAM_MIB` varsayılan768, `KS_CPU_PROCESS_RSS_MIB` varsayılan1024'tür; sınırlı tamsayı kapıları vardır. İki ortak iş sınırı bu ayarlardan yükseltilmez. `CPU_ACCOUNT_PROC_MEMORY=true` yalnız UID `/proc` görünürlüğünün ilgili hosting hesabını temsil ettiği saha doğrulamasından sonra kullanılmalıdır. Host boş belleği hesap RAM limiti değildir.

1.000 karne dört ayrı 250 PDF'lik ZIP'tir. Her paket ve sınav kaynağı ayrı doğrulanır; kaynak/yıl/link değişince eski seçim digest'i reddedilir. 429 kapasite veya kurum adaleti cevapları görünür kalır; üretim limiter'ı gevşetilmez. İptal/restart sonrası özel rapor çıktısı ve lease sahiplikleri temizlenir; aynı akademik kaynağı yeniden değerlendirmez.

## Eklemeli migration kapsamı

- `20261222010000_result_student_links`: yıl profili, güncel bağlantı ve değişmez olay geçmişi; akademik snapshot korumaları sürer.
- `20261222020000_result_link_integrity`: kaynak başına profil tekilliği, yıl ve silme korumaları.
- `20261222030000_exam_workspace_index`: cevap içermeyen türetilmiş 25 satırlık çalışma alanı indeksi.
- `20261222040000_institution_staff`: öğretmen sınıf/yıl kapsamı, davet ve geçmiş.
- `20261223010000_year_roster_accounts`: yıl profili/hesap/portal bağı ve onaylı beklenen katılım listesi.

Eski kayıtlarda backfill/temizleme/reset yayın komutunun parçası değildir. İndeks soğuk istekte mevcut kayıtlar üzerinden hazırlanır; kimlik ilişkisi kullanıcı onaylı merkezden yönetilir. Akademik snapshot'ı değiştirerek öğrenci bağlama uygulanmaz.
