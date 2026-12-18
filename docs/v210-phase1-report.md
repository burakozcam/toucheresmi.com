# v2.1.0 — Aşama 1: toplu lise/YKS yükleme

18 Aralık 2026, temel `190b565`. Yerel uygulama ve sentetik kabul; canlı olay/katalog doğrulaması açık. Commit, push, canlı migration veya yayın yapılmadı.

## Bulgular

Lise panelinde dosyalar seri `await fetch` ile işleniyor; istek/yanıt gövdesi için süre sınırı bulunmuyordu. Bir yanıtın tamamlanmaması sonraki dosyalara geçilmesini engeller. Kaydetme sayacı yalnız `candidates.length` gösteriyor; seçilen dosya toplamı ile karıştırılabiliyor. `success` durumu taslak ve yayımlanan kayıtları ayırmıyordu. Kaynak kodu `published:false` ile başlıyor: dosyanın başarıyla kaydedilmesi, halka açık yayımlanması anlamına gelmiyor.

Bu mekanizmalar kodda doğrulandı. Canlı 18/32 olayının ağ veya Passenger logu sunulmadığından hangi isteğin neden tamamlanmadığı kesinleştirilmedi. 58 gerçek Excel dosyası sunulmadı. Bu rapor sentetik yeniden üretimi gerçek olayın kesin teşhisi gibi sunmaz.

LGS dosya adı çıkarıcısı Türkçe transliterasyon, noktalama/boşluk normalizasyonu ve yayınevi eki sözlüğü kullanıyordu. Lise API'si yalnız tam adın küçük harf eşitliğini kullanıyordu. Ortak normalizasyon çıkarıldı; lise tarafı tam normalize kimlikte **tek etkin kayıt** ister. LGS'nin dosya adı içinde sözcük sınırıyla araması korunur.

## Değişiklikler

- `apps/web/lib/bounded-upload.ts`: en fazla iki eşzamanlı iş; her dosya bağımsız sonuçlanır. 45 saniyelik süre sınırı yanıt gövdesini de kapsar. Zaman aşımı/bağlantı kopması sunucu yazmasının iptal edildiği anlamına gelmez; kayıtta sonuç belirsiz olarak gösterilir.
- `apps/web/app/panel/high-school-keys.tsx`: kuyruk/önizleme/kontrol bekleyen/hazır/işlenen/taslak/yayımlanan/hatalı/belirsiz/atlanan sayıları, toplam dosya ve işlem alt toplamı ayrı. Başarısız önizlemeler özgün File nesnesiyle tekrar çalışır. Kaydetme yalnız kalan dosyaları alır; belirsiz içerik değiştirilmeden tekrar gönderilir. Başarıyla kaydedilen/atlanan dosyalar tekrar işlenmez. Aynı kaynak yayınevindeki bekleyen dosyalara açık toplu eşleştirme var.
- `apps/api/lib/publisher-match.ts`, lise API ve LGS dosya adı çıkarıcısı: ortak Türkçe normalizasyon; benzerlik veya alt dize lise eşleşmesi yapılmaz. Çakışma/etkin olmayan kayıt otomatik seçilmez. Kaydetme kontrolü de aynı katalog eşleştirmesini uygular.
- `apps/api/lib/high-school-key.ts`: açık Excel metadata'sında türün küçük harf yazımı ve MEZUN/MZ kabul edilir. 9–12, TYT/AYT/YDT ve lise genel ayrımı mevcut akademik şemayla doğrulanır. Dosya adından eksik sınıf/tür uydurulmaz.
- Lise transaction süresi 15 sn, bağlantı bekleme 5 sn ile sınırlandı. Mevcut SHA-256 içerik tekilleştirmesi ve yayınevi advisory kilidi korundu; yeni migration yok.

Tekrar devam etme aynı sayfadaki bellekteki dosyalarla çalışır. Sayfa kapatılır/yenilenirse kaynaklar yeniden seçilir; sunucu digest'i aynı kayıtları atlar. Kalıcı tarayıcıya özel anahtar içeriği yazan bir iş günlüğü eklenmedi. Mevcut kaydın üzerine yazıldığı sırada yanıt kaybında eski sürüm 409 verebilir; katalogdan güncel kaydı açma gerekliliği sürer. Yeni kayıt tekrarında tekilleştirme tarayıcıda doğrulandı.

## Kanıtlar

- Başlangıç `npm test`: 664/664, 65,2 sn.
- Yeni 6 test: 58/102/250 işte eşzamanlılık üst sınırı, bağımsız hata ve kalanlara devam, asılı yanıt gövdesi, etkin yayınevi varyasyon/çakışma ve açık metadata ayrıştırması.
- Tarihsel v200 testindeki `Sentetik` → `Sentetik Yayınları` beklentisi yeni istenen ek normalizasyonu nedeniyle güncellendi. Belirsiz ikinci etkin kayıtta null beklentisi eklendi; benzer `Sentetik Akademi` kaydı eşleştirilmez. İlk bütün koşum bu eski beklenti nedeniyle 669/670 oldu; kabul sayısı sayılmadı.
- İzole PostgreSQL: 54 migration yeni boş `ks_v210` veritabanına uygulandı; uygulanan checksum'lar kaynak dosyalarla eşleşti. Yeni migration yok. Canlı verilerin bütünlüğünün test edildiği iddia edilmez; canlıya bağlanılmadı.
- Gerçek HTTP/XLSX: 58 dosya 4.394 ms, 102 dosya 7.231 ms, 250 dosya 17.107 ms. 410/410 başarılı; her grupta 3 yeniden gönderim atlandı, kayıt sayısı değişmedi. Dört sentetik etkin yayınevi kaydı korundu. Türler 9/10/11/12/TYT/AYT/YDT arasında dağıtıldı, tarihler boştu. Dört yayınevi adı sentetik katalogda sınandı; **canlı etkin kayıtlar doğrulanmadı**.
- Test süreci RSS grup sonunda yaklaşık 270/288/379 MiB. Aynı süreç Excel dosyalarını da ürettiği için ayrık API belleği veya tepe RAM değildir. cPanel RAM/CPU limiti sunulmadı; hosting kapasite garantisi verilmez.
- Production Chrome: 1366×900 ve 390×900, açık/koyu, 4 koşul, sayfa hatası 0, yatay sayfa taşması yok. Bir önizleme isteği kesilip kalanlarla birlikte tamamlandı. Kayıt sunucuda tamamlandıktan sonra yanıt kesildi; tekrarında üç aynı dosya tek taslak kaydına indirildi.
- API/Web TypeScript ve production build geçti. Tam regresyonun son sonucu `test-results/v210/tests.log` içindedir; ilerleme kaydına kabul sonrası işlenir.

## Tekrar çalıştırma

`node --import tsx tests/v210-upload.test.ts`, `npm test`, `npx tsc --noEmit -p apps/api/tsconfig.json`, `npx tsc --noEmit -p apps/web/tsconfig.json`.

HTTP testi `tests/e2e/v210-env.cjs` sözleşmesindeki boş izole PostgreSQL'i ister. Önce `node -r ./tests/e2e/v210-env.cjs node_modules/prisma/build/index.js migrate deploy --schema apps/api/prisma/schema.prisma`, ardından `node tests/e2e/v210-upload.cjs`. Verileri silmez; dolu katalogda durur. Aynı DB üzerinde körlemesine tekrar etmeyin.

Tarayıcı için API `node tests/e2e/v210-serve.cjs`, Web `NEXT_PUBLIC_API_URL=http://127.0.0.1:4191` ile derlenip 3190'da başlatılır; `node tests/e2e/v210-upload-browser.cjs`. Oturum token'ı yalnız ignored `test-results/v210/auth.json` içinde 0600'dür; Git'e eklenmez. Kanıtların tamamı sentetiktir.

## Kullanıcının canlı log bulguları ve kesinti eki

Kullanıcı API stderr'de çok sayıda P1001, iki P1017 ve 1791. satırda P2024 bulunduğunu bildirdi. Zaman damgası/havuz ayrıntısı yok; 18/32 olayıyla doğrudan ilişki **kanıtlanmadı**. API stderr 112 KB, Web stderr 532 KB bildirildi; özgün dosyalar bu çalışma alanına verilmedi. Canlı bağlantı limitleri veya hosting ayarları değiştirilmedi.

İzole PostgreSQL'de yalnız test istemcisinin backend'i `pg_terminate_backend` ile kapatıldı: **gerçek P1017** alındı. Test istemcisi özel olarak `connection_limit=1&pool_timeout=1` ile başlatılıp bağlantı 2 saniye meşgul edildi: HTTP'de **gerçek P2024**, 503 ve takip kodu doğrulandı; bağlantı serbest kalınca aynı uç nokta tekrar çalıştı. Üretim istemcisi URL'sine bu seçenekler eklenmedi.

Kullanılmayan yerel porta bağlantı denemesi gerçek `PrismaClientInitializationError` üretti; bu sürümde `code/errorCode` yoktu. Hata mesajından P1001 tahmin edilmedi. Sınıf temelli kesinti sınıflandırması ve `errorCode` desteği eklendi. Lise önizlemesindeki catch, veritabanı kesintisini artık Excel doğrulama hatası olan 400'e çevirmiyor; merkezi 503 işleyicisine geçiriyor.

Gerçek kesinti hata nesneleri ayrıca HTTP kayıt bağımlılığına enjekte edildi: ilk 5 dosyada 3 başarı/2 hata; yalnız kalan iki dosyanın devamıyla 5 kayıt oluştu. Enjeksiyon testi gerçek fiziksel kesinti ile aynı anda yapılan toplu üretim yükü iddiası değildir. Önceki tarayıcı kabulü sunucu yazısından sonra yanıtın kaybolmasını ayrıca kapsar.

`request-diagnostics.ts`: bütün yanıtlar sunucunun ürettiği `X-Request-Id` taşır. Veritabanı ve genel 500 hataları JSON yanıtında aynı takip kodunu verir. Veritabanı yazmasına bağlı olmayan JSONL tanılama kaydı; UTC zaman, sabit route şablonu, HTTP durum, süre, güvenli hata kodu, süreç RSS ve anonim upload batch/item UUID'lerini içerir. İstemci bildirimli total/completed/active/pending sayaçları doğrulanır, kaynağı açıkça etiketlenir; güvenlik/yetki kararında kullanılmaz. Ham Error/message/stack, SQL, URL parametreleri, IP, kullanıcı/kurum kimlikleri, token, dosya adı veya içerik kaydedilmez.

Depolama: `STORAGE_DIR/diagnostics-v210/requests.jsonl` ve `.1/.2`, dosya başına 1 MiB (toplam 3 MiB), dosya izinleri 0600/dizin 0700; çok süreçli sahiplik kilidiyle döndürme. Bellekte en fazla 128 bekleyen kayıt; yoğunluk/disk hatasında uygulama devam eder, düşürülen sayı sonraki başarılı kayda yazılır. Tanılama tam denetim arşivi garantisi değildir. Mevcut audit ve erişim kontrolleri korunur. Eski Passenger/API/Web stderr dosyaları değiştirilmedi; bunların haricî hosting rotasyonu bu kodun kapsamı dışındadır ve işletim talimatında ayrıca ele alınmalıdır.

Üç ek birim testi: anonim sayaç allowlist/sınırları, üç sınırlı dosyaya gerçek rotasyon/izinler/disk hatasında devam ve Prisma hata biçimleri. Kanıt: `diagnostics-unit.log`, `database-failures.json`; başarısız ilk test denemeleri kabul sayısına eklenmedi.

Son bütün kabul: **673/673**, 0 başarısız/atlanan/iptal/todo, 63,5 sn (Aşama 2 dahil). Son üretim Web/API ile yükleme tarayıcı kabulü de tekrar geçti.
