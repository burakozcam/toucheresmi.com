> **Ara sürüm kararı (18 Aralık 2026):** Kullanıcı tamamlanan 1,2,8–12 için **v2.0.1** yayın hazırlığını istedi. [Ara sürüm raporu](v201-release-report.md) · [cPanel talimatı](v201-cpanel-release.md). Paketler 2.0.1'e hazırlandı; commit/push/yayın hâlâ yapılmadı, rapordan sonra onay bekleniyor. Aşağıdaki 2.0.0 ifadeleri önceki çalışma dilimlerinin tarihsel durumudur.

<!-- Öncelik güncellemesi: 8 → 9 → 10 → 11 → 12, ardından 3–7 ve 13–15. Hiçbir görev iptal edilmedi. -->
# v2.1.0 ilerleme kaydı

Temel: `190b565` (v2.0.0), 18 Aralık 2026. Kullanıcının 15 aşamalı görevi sürüyor. Commit, push, canlı migration ve yayın yetkisi yok; bunlar yapılmadı. Mevcut `outputs/` kullanıcı dosyaları korunur. Depoda/üst proje dizininde AGENTS.md bulunamadı.

## Sıra ve kabul kapıları

1. **Yerel kabul geçti; canlı olay ilişkisi açık:** yükleme kuyruğu, güvenli tekrar, yayınevi/sınıf eşleştirme. Başlangıç 664/664 test geçti. Yeni 6 birim test geçti; API/Web TypeScript ve API build geçti. İzole 54 migration, 410 dosyalık HTTP, 4 tarayıcı koşulu, gerçek P2024/P1017 ve devam kabulü geçti. Son regresyon 673/673 (61,8 sn). Ayrıntı: [Aşama 1](v210-phase1-report.md).
2. **Yerel kabul geçti; canlı 18 kayıt alanları doğrulanmadı:** halka açık HIGH cevap anahtarları ve metadata ile toplu yayın. TYT/AYT/YDT HTTP, cache/filtre/öneri/yayınevi ve 4 tarayıcı koşulu geçti. [Aşama 2](v210-phase2-report.md). Son bütün regresyon 673/673 (63,5 sn).
3. Bekliyor: TYT/AYT/YDT öğrenci PDF karneleri.
4. Bekliyor: açık TYT–AYT bağı ile birleşik karne ve sürüm güncelliği.
5. Bekliyor: kurum/sınıf/toplu PDF/ZIP ve Excel raporları.
6. Bekliyor: FMT arama/filtre, TYT kaynak arama/sayfalama, referans regresyonları.
7. Bekliyor: çıkış/giriş güvenlik doğrulaması ve bildirim.
8. **Araştırma tamamlandı:** [rakip SEO raporu](v210-phase8-seo-analysis.md). Google kesin sıra/GSC/backlink sayıları erişilemedi; bunlar iddia edilmez.
9. **Yerel kabul tamamlandı:** [marka SEO raporu](v210-phase9-brand-seo.md).
10. **Yerel kabul tamamlandı:** [teknik SEO raporu](v210-phase10-technical-seo.md). Canlı edge HTTPS kurulumu onaylı yayına bağlıdır.
11. **Yerel kabul tamamlandı:** [özgün içerik raporu](v210-phase11-content.md).
12. **Yerel teknik hazırlık ve kabul tamamlandı:** [Search Console/iç bağlantılar](v210-phase12-search-console.md). Hesap doğrulama ve gönderim yapılmadı.
13. Bekliyor: önce/sonra laboratuvar performansı.
14. Bekliyor: tema/mobil/klavye/erişilebilirlik kabulü.
15. Bekliyor: bütün regresyonlar, sürüm hazırlığı ve cPanel talimatları.

## Devam bilgisi

- Test kanıtları: Git dışındaki `test-results/v210/`. `baseline.json`: 54 migration ve seçili korunan dosyaların SHA-256 başlangıcı. `baseline-tests.log`: 664/664 (65,2 sn).
- Yeni kod: `publisher-match.ts`, `bounded-upload.ts`; lise paneli ve lise API eşleştirme. LGS dosya adı çıkarıcısı aynı normalizasyon yardımcısını kullanır; değerlendirme motoruna dokunulmadı.
- İzole DB: `ks-v210-db`, yalnız `127.0.0.1:55494`, `ks_v210`. Test ortamı sözleşmesi `tests/e2e/v210-env.cjs`; uzak veya farklı URL reddedilir. Canlı `.env` içeriği okunmadı.
- HTTP test komutu: `node tests/e2e/v210-upload.cjs`. Boş sentetik anahtar kataloğu ister; veri silmez/resetlemez. Daha sonraki tekrar için yeni izole DB kullanın; bu betiği dolu DB üzerinde körlemesine çalıştırmayın.
- Kuyruk birim test komutu: `node --import tsx tests/v210-upload.test.ts`. Sandbox'taki `node --test` çocuk süreç çalıştırması başarısız olduğundan doğrudan Node test kaydı kullanıldı.
- İlk HTTP denemesi 4190'ın Fetch engelli portlar listesinde olması nedeniyle HTTP'ye ulaşmadan başarısız oldu; test portu 4191'e düzeltildi. Başarılı kabul olarak sayılmadı.
- İlk yeni deadline testindeki mock sayacı eşzamanlı değişkene baktığı için düzeltildi; 6/6 son doğrudan koşum esas alınır.
- 18/32 canlı olayının logları ve gerçek etkin yayınevi kataloğu sağlanmadı. Kod kusurları kanıtlanabilir; canlı olayın kesin kök nedeni veya canlı katalog doğrulaması iddia edilmeyecek. Kullanıcıdan anonim log/katalog bilgisi asenkron istendi.
- Her aşamanın ayrıntı raporu kabul sonrası yazılacak. Sürüm numarası henüz yükseltilmedi; 15 aşamanın tamamlandığı iddia edilmiyor.

Kullanıcı log bulguları: P1001/P1017/P2024 mevcut; 18/32 ile doğrudan ilişki kanıtlanmadı. Yapılandırılmış sınırlı dosya tanılaması eklendi. `tests/e2e/v210-database-failures.cjs` yalnız izole DB ile gerçek havuz/bağlantı kesilmesi ve HTTP devamını test eder; yeniden koşum sentetik exam sequence değerleriyle çakışabilir, yeni katalog/sequence kullanın.

## Son doğrulanmış durum

18 Aralık 2026 SEO öncelik paketi yerelde tamamlandı: **[ölçülebilir SEO sonuçları](v210-seo-results.md)**. İlk iki aşama korundu. 680/680 test; API/Web TypeScript ve production build; 242 sitemap sayfası, 20 ek bağlantı, 11 özel noindex, 7 gerçek 404, 40 tarayıcı koşulu ve ilk iki aşamanın tarayıcı regresyonları geçti. 116 korunan dosya aynı; 54 migration değişmedi. Yerel önce/sonra 12'şer laboratuvar ölçümü rapordadır; Google sıralaması/saha CWV artışı iddia edilmez.

**3–7 ve 13–15 henüz tamamlanmadı; v2.1.0 tamamlanmış veya yayına hazır değildir.** Sonraki iş Aşama 3: mevcut LGS mimarisinden yararlanarak ayrı YKS rapor modeli/PDF, gerçek veriye bağlı karşılaştırmalar ve yetkili indirme. Sonra 4,5,6,7,13,14,15; hiçbir görev iptal edilmedi. PDF skill daha önce okundu; uygulamaya geçerken kullanıcıya bildirilmeli ve PDF'ler Poppler ile görsel doğrulanmalı. Henüz yeni YKS PDF üretimi eklenmedi. Rehberlerde bu özellikler tamamlanmış gibi vaat edilmez; tamamlanınca rehber kapsamı da güncellenmeli.

SEO tamamlanınca hesaba/canlıya bağlı kalanlar: Search Console gerçek token/DNS sahiplik doğrulaması, sitemap gönderimi ve URL Inspection; cPanel HTTP/www edge kuralı; yayın sonrası Google sorgu ölçümleri. Bunlar uygulanmadı, kullanıcının commit/push/yayın yasağı sürüyor. Ayrıntı Aşama 12 raporundadır.

Devam için `test-results/v210-seo/` kanıtlarını kullanın. Kod veya ortam değişmeden başarılı 242 URL/40 tarayıcı kabulünü baştan koşmak gerekmez. Son API 4191, Web 3190 ve DB 55494 yalnız yerel sentetik testler içindir. `tests/e2e/v210-serve.cjs` API açılışında auth.json yeniler; dosya hazır olmadan tarayıcı testi başlatmayın. Dolu sentetik katalogda boş DB isteyen yükleme testini körlemesine çalıştırmayın. Özgün test kaynakları/çıktılar korunur.

Kalan teknik sınırlar: yönetim liste ucu hâlâ bütün kayıtların soru dizilerini döndürüyor; büyük katalog için özet liste + ayrıntı ve sayfalama Aşama 13'te ele alınmalı. Aynı sayfa belleğinden yükleme devamı var; yenilemede dosya tekrar seçimi gerekir. Güncellenen mevcut kayıtta kayıp yanıtın eski sürümle tekrarı 409 verebilir. Bunlar bitmiş özellik gibi raporlanmamalı. SEO ön kontrolü başarılı bazı detaylarda ek bir zaman sınırlı public API isteği yapar; sonraki performans çalışmasında ölçülmeli.

SEO çalışma dilimi sonunda 3190 Web ve 4191 API kapatıldı; `ks-v210-db` tekrar **pause** edildi ve sentetik verisi korundu. Devamda `docker unpause ks-v210-db` yeterlidir. Paket sürümleri hâlâ 2.0.0; tamamlanmayan v2.1.0'a etiket verilmedi. Son kaynak değişikliğinden sonra 680 test/iki build/kabul tamamlandı; yalnız raporlar güncellendi. Son kontrol: 242 public URL, 40 tarayıcı koşulu, 116 korunan dosya ve `git diff --check` temiz. Sıradaki uygulama işi Aşama 3'tür.


## v2.0.1 ara sürüm adayı — son hazırlık

Kullanıcı talebi doğrultusunda paketler ve statik etiket **2.0.1** oldu. 680/680 son test (76,9 sn), API/Web TypeScript ve production build, yerel Client generate, 54/54 izole DB migration checksum, 116 korunan dosya ve 81 dosyalık önerilen commit kapsamı denetimi geçti. Yeni migration yok. 44 salt okunur yayın sonrası kontrol ve yerel 503/Retry-After 15 komutu doğrulandı. Git index boş; stage/commit/push/yayın yapılmadı. [Ara sürüm raporu](v201-release-report.md) ve [cPanel talimatı](v201-cpanel-release.md) hazırlanmıştır; kullanıcının onayı beklenir.

Bu ara sürüm kararı Aşama 3–7 ve 13–15'i iptal etmez veya tamamlandı saymaz. v2.1.0 için sonraki uygulama işi Aşama 3 olarak kalır. Canlı config birleşimi ve HTTPS/TLS topolojisi henüz doğrulanmadı; Quick Publish'in canlı next.config'i koruduğu yayın talimatında açıkça belirtilir.

## v2.0.1 commit / push yetkisi

Kullanıcı v2.0.1 için yalnız `v201-commit-files.txt` listesindeki 81 dosyanın stage edilmesini, `Release v2.0.1 - SEO and high school upload stabilization` mesajıyla commit oluşturulmasını ve `main` dalına GitHub push yapılmasını açıkça onayladı. Önce son release audit, staged kapsam/mahremiyet ve `git diff --cached --check` doğrulanır. Bu yetki canlı sunucu, cPanel, DB, DNS veya yayın değişikliği içermez; cPanel yayınını kullanıcı yapacaktır. Kalan v2.1.0 Aşama 3–7 ve 13–15 aynen korunur. Commit SHA ve push sonucu işlem sonunda kullanıcıya bildirilir; önceki “onay bekleniyor” notları bu kayıt öncesinin tarihsel durumudur.
