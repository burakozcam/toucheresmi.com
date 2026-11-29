# KurumsalSınav v1.5.3 yerel teslimi

29 Kasım 2026. Temel yayın commit’i `f87c722`. Değişiklikler çalışma ağacında bırakıldı.

## Toplu yüklemede bulunan engel

Doğru giriş yolu olan **Sınav ve Cevap Anahtarı Yönetimi → Toplu Dosya Ekle** kullanıldı. Bu ekranın kayıt yolu `POST /api/admin/answer-keys`, mevcut kayıt güncellemesinin yolu `PATCH /api/admin/answer-keys/:id`. Ayrı toplu sınav hazırlama API’si bu testin kayıt yolu olarak kullanılmadı.

İndirilenler’de bulunan 63 dosyanın tamamı mevcut okuyucuyla soru tablosuna dönüşüyordu. 63 dosyanın tamamında eksik katsayı vardı. Ekrandaki hazır olma koşulu, eksik katsayısı bulunan ve katsayısız devamı seçilmemiş satırları bekletiyordu. Önceki akış profil uygulaması için ayrı kullanıcı işlemi, profil bulunamayan her dosya için de ayrıntılarda ayrı seçim gerektiriyordu. Bu koşul yerelde doğrulandı. Canlıdaki geçmiş 63 dosyalık girişimin tek ve kesin nedeninin bu olduğu ileri sürülmüyor. Canlı veritabanı ve sunucu günlükleri incelenmedi.

Yeni akış profilleri bir kez yükler, önce uygun yayınevi profilini ardından sınıf ve sınav türüne uygun genel profili uygular. Var olan katsayılar ve başlangıç puanı korunur. Profil bulunamayan dosyalar seçilerek tek onayla katsayısız kaydedilir. Onayda ve satırda puan hesaplanmayacağı gösterilir. Hazır, bekleyen, kaydedilen ve hatalı sayıları ayrı gösterilir. Hatalı dosya değiştirilebilir. Aynı adlı kayıt güncelleme seçimi ve onayı ister. API de toplu güncelleme onayını denetler.

## Kullanılan dosyalar ve gerçek kayıt sonucu

Kaynak klasör `/home/burak/İndirilenler/KurumsalSinav_Cevap_Anahtarlari (1)/Yuklemeye_Hazir`. Klasördeki 63 XLSX’in tamamı kullanıldı. Örnek dosyalar `Adrenalin Yayınları 8.Sınıf Türkiye Geneli Müfredat İzleme - 1.xlsx`, `Ankara Yayınları 5.Sınıf LGS Deneme - 1.xlsx` ve `Okyanus Yayınları 8.Sınıf Classmate Deneme - 2.xlsx`. Bunların kullanıcının geçmişte seçtiği birebir aynı 63 dosya olduğu bağımsız olarak doğrulanamadı.

Karışık seçimde ayrıca bilerek geçersiz içerikli `Ankara Yayınları 5.Sınıf Bozuk.xlsx` kullanıldı. Gerçek dosyalar değiştirilmedi.

| Kontrol | Yerel sonuç |
| --- | --- |
| Önizleme | 64 dosya işlendi. 63 gerçek Excel okundu, bozuk örnek satır hatası verdi. |
| Profil | Test veritabanına eklenen genel 8. sınıf LGS profiliyle 21 dosya hazır oldu. 42 dosya katsayısız devam onayı bekledi. Bu test profili uygulama migration’ına eklenmedi. |
| Onay | 42 dosyaya toplu katsayısız devam onayı verildi. 63 dosya hazır oldu. Son yayın ve dosya onayı verilmeden Kaydet kapalı kaldı. |
| Veritabanı ve dosyalar | 63 PublishedAnswerKey ve etkin cevap anahtarı gerçekten oluştu. Oluşan cevap PDF’leri ve kaynak dosyalarının disk üzerinde bulunduğu kontrol edildi. |
| Hatalı dosya | Bozuk örnek, 63 geçerli kaydı engellemedi. Son sayaç 63 kaydedildi ve 1 hatalı gösterdi. |
| Yayın seçenekleri | İki yayın topluca açıldı. İlk satırın herkese açık yayını, ikinci satırın değerlendirme yayını ayrı kapatıldı ve veritabanındaki değerler kontrol edildi. |
| Kesilen yanıt | İlk başarılı POST’un yanıtı tarayıcıya ulaşmadan kesildi. Makbuz sorgusu kaydı buldu ve satır kaydedildi sayıldı. |
| Yeniden deneme | Aynı POST ve işlem kimliği yeniden gönderildi. Önceki makbuz döndü ve kayıt sayısı 63 kaldı. |
| Güncelleme | İlk dosya mevcut sınava bağlandı. Güncelleme onayı istendi. Onaylı PATCH tamamlandı ve toplam 63 kaldı. |
| Sınavlar ekranı | E-Sınav → Sınavlar ekranının kayıtlı sınavlar seçicisinde 63 sınavın tamamı bulundu. |
| Değerlendirme kataloğu | İlk kayıttan sonra 62 açık kayıt katalogda bulundu. Güncelleme sırasında ilk satırın iki yayın seçimi kapalı bırakıldığı için son durumda değerlendirmeye açık 61 kayıt vardı. |
| Değerlendirmede açma | Son durumdaki 61 kaydın tamamı Sınavlar ekranından açıldı. Her birinde doğru sınav seçiliydi. Yeni ana belge isteği sayısı 0 oldu. |

Testler yerel PostgreSQL 16 konteynerindeki `ks153` veritabanında, ilk tur `public`, son kabul turu bağımsız `acceptance` şemasında yürütüldü. Son kabul turunda da 63 gerçek kayıt elde edildi.

## Diğer değişiklikler ve kabul

- Sınavlar → Ölçme Değerlendirme geçişi panelin mevcut history yönlendirmesine bağlandı. Sol menünün aynı DOM öğesi kaldığı doğrulandı. Hedef ekran yalnız kurum, FMT, değerlendirme sınavları ve TXT arşivi isteklerini yaptı. Geri dönüş ve seçili sınav geçişleri doğrulandı.
- Süper Admin Notlar bölümü başlık/metin oluşturma, düzenleme ve silme içeriyor. Kalıcı AdminNote tablosu hesap sahibine bağlı. Aynı hesapla iki ayrı Chromium oturumu kaydı ve değişikliği gördü. Bayi ve normal hesapların okuma/yazma istekleri 403, başka Süper Admin’in değiştirme/silme istekleri 404 döndü. Diğer Süper Admin’in listesinde not bulunmadı.
- Süper Admin dashboard’u açık destek, bekleyen üyelik, mevcut sistem olaylarındaki son 24 saatlik başarısız işlemler ve herkese açık yayını kapalı cevap anahtarlarını gösteriyor. Kartlar ilgili filtreleri açıyor. Günlük/haftalık sayaçlar, son kayıtlar ve hızlı işlemler mevcut kaynakları kullanıyor. Son toplu yükleme bilgisi mevcut makbuzlardan son kaydedilen dosyayı gösteriyor. Makbuzlarda toplu işlem grubu bulunmadığı için grup büyüklüğü ve tüm grubun sonucu gösterilemiyor.
- Dashboard’un İstanbul gece yarısı ve son 7 gün sınırları, sınırın hemen öncesi ve tam sınırdaki yerel kayıtlarla kontrol edildi. API sağlık isteğine 503 verildiğinde sağlık doğrulanamadı ve sürüm alınamadı durumları gösterildi.
- Dört ana demonun alt kart, çerçeve, ikon ve etkin adım renkleri tamamlandı. Kurum sonuçlarındaki üç rapor kutusu turkuaz, etkin kutu beyaz yazılı doygun turkuaz oldu. Cevapların yeşil/kırmızı anlamları korundu.
- Önceki demo üretiminin 1536 × 1024 kaynak PNG’si `/home/burak/.codex/generated_images/01a218fc-b69d-7350-b471-6c72f1f762b9/exec-67701cd4-45ee-46fb-88ba-55a9c50c49f7.png` yolunda bulundu. Görselde üç mavi el yazısı çözüm satırı var. Mevcut WebP ile eşleşmesi kontrol edildi. Kaynak PNG `apps/web/app/open-ended-solution.png` olarak derlemeye alındı. Ayrı bir kullanıcı kaynaklı farklı özgün PNG bulunamadı.
- El yazısı görseli derlenmiş `/_next/static/media/open-ended-solution.3fb6a628.png` yolundan 200 ve image/png döndü. Yanıt baytları kaynak PNG ile eşleşti. Resmin kutuda gerçek boyutla görünmesi doğrulandı. Dijital formül yedeği kaldırıldı, tarama çıktısı sağda dijital kaldı ve normal harekette üç satırın sırayla görünmesi kontrol edildi. Canlıdaki eski WebP 403 yanıtının sunucu nedeni doğrulanmadı.
- Ana sayfa ve PDF araç yazıları 1440 ve 390 pikselde açık/koyu tema ile kontrol edildi. Azaltılmış harekette demo son karede durdu. Araç başlıkları 800, açıklamalar 400 ağırlıkta ölçüldü. Araç içindeki etiketler kalınlaştırıldı.
- Özlü sözler Bacon, Thoreau ve Newton’dan kaynak bağlantıları ve çeviri notlarıyla tutuluyor. Ekranda kişinin adı ve kaynak var. Sözler dakikada bir, girişte ve elle değişiyor. Önceki 150 özgün KurumsalSınav sözü üç kaynaklı alıntıyla değiştirildi.

## Derlemeler ve testler

API üretim derlemesi, Web üretim derlemesi ve `git diff --check` geçti. Son tam test paketi **339/339** başarılı. İlk çalıştırmada eski kapak testi, v1.5.2’de korunan görsel oranı için 600 piksel yüksekliği bekliyordu. Gerçek 450 × 563 çıktıya uygun beklenti güncellendi. Yardım envanteri yeni kontrollerle güncellendi.

Web derlemesindeki mevcut `styles.css` autoprefixer uyarısı devam ediyor. Derleme başarılı. Yerel derleme kimliği `F87C722D-C37EE0EC-F67FAFED-D2A0D8AF` temel HEAD’e ait. Çalışma ağacındaki v1.5.3 değişiklikleri henüz commit edilmedi.

## Migration ve yayın öncesi

Yeni migration `apps/api/prisma/migrations/20261129010000_admin_notes/migration.sql` yalnız AdminNote tablosunu, sahip ilişkisini ve indeksini oluşturur. Tam migration zinciri iki boş yerel şemada başarıyla uygulandı.

Yayında aynı kaynak ağacından API ve Web derlenmeli. Mevcut süreçte migration deploy ve Prisma generate adımları uygulanmalı. Kaynak PNG ve Web’in derlenmiş static/media çıktısı yayın paketine dahil edilmeli. Gerçek yayın commit’i derleme kimliğine aktarılmalı. Yayın sonrasında kullanıcı tarafından toplu kayıt, Notlar ve API sürümü kontrol edilmeli.

Git durum ve geçmiş komutları salt okunur kullanıldı. Commit, staging, dal değiştirme, push ve deploy işlemleri kullanıcıya bırakıldı. Canlı dosyalar, canlı veritabanı ve ortam dosyaları üzerinde işlem yapılmadı. Başlangıçtaki kullanıcı dosyaları korundu.

Mobil dashboard açık/koyu temada 390 pikselde kontrol edildi. Görsel kanıtlar yerel `test-results/v153/` dizininde bulunuyor.

## Bu teslimde değişen dosyalar

- `CHANGELOG.md`
- `apps/api/lib/score-profile-selection.ts`
- `apps/api/package.json`
- `apps/api/prisma/migrations/20261129010000_admin_notes/migration.sql`
- `apps/api/prisma/schema.prisma`
- `apps/api/src/admin-workspace.ts`
- `apps/api/src/digital-exams.ts`
- `apps/api/src/server.ts`
- `apps/api/src/support.ts`
- `apps/web/app/answer-pdf-options.tsx`
- `apps/web/app/home-demos.tsx`
- `apps/web/app/layout.tsx`
- `apps/web/app/open-ended-solution.png`
- `apps/web/app/panel/admin-dashboard.tsx`
- `apps/web/app/panel/admin-notes.tsx`
- `apps/web/app/panel/announcements.tsx`
- `apps/web/app/panel/answer-key-management.tsx`
- `apps/web/app/panel/bulk-answer-keys.tsx`
- `apps/web/app/panel/e-exam-management.tsx`
- `apps/web/app/panel/exam-workspace.tsx`
- `apps/web/app/panel/help-controls.json`
- `apps/web/app/panel/motivation-banner.tsx`
- `apps/web/app/panel/optical-evaluation.tsx`
- `apps/web/app/panel/page.tsx`
- `apps/web/app/panel/registration-requests.tsx`
- `apps/web/app/panel/support-workspace.tsx`
- `apps/web/app/panel/system-center.tsx`
- `apps/web/app/pdf-duzenleyici/editor.tsx`
- `apps/web/app/site-footer.tsx`
- `apps/web/app/v153.css`
- `apps/web/config/site.ts`
- `apps/web/data/motivational-quotes.json`
- `apps/web/lib/panel-navigation.ts`
- `apps/web/package.json`
- `apps/web/public/araclar/tool-theme.css`
- `docs/v139-help-inventory.json`
- `docs/v153-release-report.md`
- `index.html`
- `package-lock.json`
- `package.json`
- `tests/e2e/v150-acceptance.cjs`
- `tests/features-v2.test.ts`
- `tests/v128.test.ts`
