# KurumsalSınav v1.5.4 yerel teslimi

30 Kasım 2026. Temel yayın commit’i `1cc5927`. Değişiklikler çalışma ağacında bırakıldı.

## Sonuç kaydından öğrenci portalına

Normal TXT değerlendirmesinin gerçek kayıt transaction’ına portal hazırlama eklendi. Önizleme portal veya bağlantı oluşturmaz. Kurumun açıkça seçilmiş aktif yılı kullanılır. Aynı kurum, yıl ve normalize öğrenci numarası mevcut portalı bulur. Yeni sonuçlar aynı portala eklenir. Yeniden değerlendirme ve sonuç düzenleme yolları da yıl bilgisini korur.

Kurumun aktif akademik yılı Öğrenci Erişim Kodları ekranından bir kez kaydedilmeli. Yıl seçilmemişse sınav sonucu kaydedilir ve yöneticiye yıl seçme uyarısı gösterilir. Eski sonuçlara tarihinden yıl atanmaz. Geçmiş sonuçlar için kurum, yıl ve sonuçlar seçilerek önizlenen, açık onayla çalışan bir hazırlama akışı eklendi. Bu işlem tekrar çalıştırılabilir.

Öğrenci adları ve mevcut güvenilir kimlik bilgileri kontrol edilir. Çelişki yalnız ilgili öğrenci için PortalMatchIssue kaydı ve yönetici uyarısı oluşturur. Diğer öğrencilerin portal hazırlaması devam eder. Kurum veya akademik yıl sınırları aşılmaz. Önceden çalışan kişisel kodların hash’i korunur. Başında sıfır bulunan eski portal numarası da mevcut normalizasyonla bulunur.

Karneler son geçerli sonuç revizyonundan okunur ve aynı sonuç tekrarlanmaz. Yayımdan kaldırılan veya silinen kayıt, sonuç ve asistan API’lerinden çıkar. Öğrenci hesabı, e-posta ve şifre oluşturulmaz.

## Erişim ve yönetim ekranı

Üst bölümde kurum, akademik yıl, erişim yöntemi ve açık/kapalı durumu bulunur. Kurum düzeyindeki yöntem seçimi mevcut publicNumberLookup alanını kullanır.

- Öğrenci numarası yöntemi il, ilçe, kurum ve numarayla yalnız yayımlanmış sonuç özeti verir. Kişisel oturum üretmez.
- Erişim kodu yönteminde numarayla sorgu kapalıdır. Kişisel kod kurum ve yılı belirler.
- Erişim kodlarını oluştur düğmesi yalnız kodu olmayan, erişimi kapatılmamış öğrencilere kod üretir. Tekrarlama ve sonraki sınav mevcut kodları değiştirmez.
- Kodu yenile eski kodu ve oturum sürümünü geçersiz kılar. Erişimi kapat portal erişimini kapatır.
- Yılı kapat seçili kurum/yılın mevcut oturumlarını da geçersiz kılar. Sonuç ve karne kayıtları korunur.
- Öğrenci listesinde numara, ad, bağlı sonuç sayısı ve erişim durumu gösterilir. Elle sonuç bağlama ve geçmiş kayıt hazırlama ayrı istisnai işlemlerdir.
- Kurum Yönetimi ekranındaki Sonuç erişimi ve yılı kapat düğmesi seçili kurumla aynı yönetim ekranını açar.

Kodlar test günlüklerine, ekran görüntülerine ve bu rapora alınmadı. Yeni üretilen kodlar yalnız yetkili yöneticiye gösterilir ve o yanıttan indirilebilir. Önceden üretilmiş kodların açık metni saklanmaz.

## Öğrenci paneli

Masaüstünde sol menü, mobilde açılır/kapanır menü eklendi. Ana Sayfa, Sınav Sonuçlarım, Karnelerim, Öğrenci Asistanı ve Oyunlar bölümleri aynı oturumla çalışır. Ana sayfada asistan görünür. Menü değişimi yeni ana belge istemez.

Mola Alanı’nın kuş, yılan ve blok oyunları yeniden kullanılır. Oyun bileşenleri Oyunlar ekranı açılınca yüklenir. Portal/yıl izinleri oyun API’sinde kontrol edilir. Yönetim menüleri bu panele eklenmedi.

## Katsayılar

Sınav düzenlemede ve Toplu Dosya Ekle ekranında görünür Varsayılan LGS Katsayıları seçimi eklendi. Mevcut O8126 referansının altı ders katsayısı ve 203,052560 başlangıç puanı uygulanır. Önizleme dersleri mevcut ve yeni katsayılarıyla gösterir. Mevcut katsayı veya başlangıç puanı değişecekse açık onay alınır.

500 Puana Göre Katsayı Hesapla işlemi her sınavın kendi puanlanan soru sayısını kullanır. Başlangıç puanı korunur, tanımlı değilse 0 olur. İptal X soruları paydadan çıkarılır, H soruları mevcut motorun tümü doğru kuralıyla hesaba katılır. Yanlış cezası değiştirilmez. Puanlanabilir soru yoksa açıklama gösterilir. Kayıt hassasiyeti korunur. Formülün tek sorulu sınavlarda da çalışabilmesi için soru katsayısının üst sınırı doğrulama, düzenleme ve içe aktarmada 500’e çıkarıldı. Tek soruda 500 katsayısı üretim API’si üzerinden kaydedilerek doğrulandı. 500’e çok yakın kayan nokta farkı motor çıktısında tam 500’e sabitlenir.

Toplu eklemede Eksik katsayıları otomatik ekle düğmesi seçili dosyalara uygun yayınevi veya sınıf/sınav türü genel profilini uygular. Mevcut değerler korunur. Özel LGS seçimi uygun dosyalar için önizleme oluşturur. Profil bulunamayan dosyaların toplu katsayısız devam onayı korunur.

Normal TXT ekranında arka plandaki FMT/sınav önerisi sürerken değerlendirmeye basıldığında mevcut işlem sınırının 429 döndürmesi tarayıcıda görüldü. Kaydetme düğmesi öneri işleminin bitmesini bekleyecek şekilde düzeltildi.

## Yerel kabul kanıtları

Testler PostgreSQL 16 üzerindeki yalnız yerel `v154` şemasında, gerçek Express API, üretim Next derlemesi ve Chromium ile yürütüldü. Kullanıcıya ait yeni sınav verisi bu talimatta verilmedi. Kabul için 15515 numaralı temsili öğrenci, yeni GPT Ortaokulu test kurumları ve temsili TXT/XLSX dosyaları kullanıldı.

| Akış | Doğrulanan sonuç |
| --- | --- |
| İki normal sınav | Tarayıcıdaki normal TXT yükleme/değerlendirme ve sonuç yayını düğmeleriyle iki sınav kaydedildi. Tek portal ve iki karne oluştu. Elle sonuç bağlama yapılmadı. |
| Hesap oluşturmama | İki sonuç kaydının öncesi ve sonrasında User sayısı aynı kaldı. |
| Portal girişi | Kurum ekranından üretilen kodla giriş yapıldı. İlk ekran Ana Sayfa ve görünür Öğrenci Asistanı oldu. İki karne ve PDF indirmesi açıldı. |
| Asistan ve oyunlar | Son sınav sorusuna öğrencinin 500 puanlık sonucu döndü. Kuş, yılan ve blok oyunlarının canvas’ları açıldı. Başka portalın karne kimliğiyle indirme 404 aldı. |
| Menü | Öğrenci menüsünde gezilirken yeni ana belge isteği 0 oldu. Mobil menü açılıp kapandı ve 390 pikselde yatay taşma görülmedi. |
| Yeniden kayıt ve kod üretimi | Aynı TXT yeniden değerlendirilince mevcut sonuç kullanıldı. Portal ve karne çoğalmadı. Kod üretimini tekrarlamak yeni kod üretmedi. Sonraki sınavda önceki kod korundu. |
| Kurum ve yıl ayrımı | Aynı öğrenci numarası farklı kurumda ve farklı akademik yıllarda ayrı kaldı. Sonuç revizyonu tek son karne olarak göründü. |
| Kimlik çelişkisi | Aynı numaradaki farklı adlı öğrenci uyarı aldı. Aynı TXT’deki diğer öğrencinin portalı oluşturuldu. |
| Yayın ve silme | Yayından kaldırılan karne listeden çıktı. Silinen sonuç asistanın kanıt kümesinden de çıktı. |
| Kod yenileme | Eski kodla giriş başarısız oldu. Eski oturum 401 aldı. |
| Yıl kapatma | Açık oturum ve mevcut kodla erişim sona erdi. Sonuç veritabanında korundu. |
| Numarayla sorgu | Başında sıfır olan numara normalleştirildi. Numarayla sorgu yalnız özet döndürdü. Kod moduna geçince numarayla sorgu 403 aldı. |
| Geçmiş kayıt | Önizlemede eski kaydın yılı boş kaldı. Seçilen yıl onaylanınca bağlandı. İki kez hazırlamada kopya oluşmadı ve mevcut eski kod korundu. |
| LGS referansı | Altı dersin referans katsayıları API ile kaydedilip yeniden okundu. Gerçek altı dersli TXT değerlendirmesi 220,408573 verdi, PDF 220,409 gösterdi. |
| 73 soruda tam puan | Arayüzden toplu kaydedilen 73 soruluk anahtar düzenlemede 100 başlangıç puanıyla tekrar hesaplanıp kaydedildi ve yeniden açıldı. Aynı anahtarla gerçek TXT değerlendirmesi ve PDF tam 500 puan gösterdi. |
| Otomatik eksik katsayı düğmesi | Yerel genel ve yayınevi test profilleri hazırlandı. Yayınevi profili öncelikli uygulandı. Düğme iki dosyaya eksik katsayı eklediğini, diğer dosyada profil bulunamadığını gösterdi. Test profilleri yalnız yerel şemaya aittir. |
| Karışık toplu kayıt | 73 ve 80 soruluk dosyaların katsayıları ayrı hesaplandı. Profil bulunmayan dosya katsayısız onayla kaydedildi, bozuk dosya diğerlerini engellemedi. Ayrıca LGS seçimiyle ayrı bir dosya kaydedildi. Son kabul turunda toplam dört toplu sınav kaydı doğrulandı. |
| Ana sayfa | Alttaki iki demo 1440 ve 390 pikselde, açık ve koyu temada kontrol edildi. Renkli 3 piksel dış çerçeveler ve beyaz üst çubuk yazıları doğrulandı. Azaltılmış hareket kullanıldı. |

Görseller ve makine tarafından okunabilir kabul çıktıları yerel `test-results/v154/` dizinindedir. Erişim kodları bu kanıtlara dahil edilmedi.

## Derlemeler ve testler

- API üretim derlemesi geçti.
- Web üretim derlemesi geçti.
- Son tam test paketi 342/342 başarılı.
- `git diff --check` ve statik dosya denetimi geçti.
- Mevcut `styles.css` autoprefixer uyarısı derlemeyi engellemiyor.
- Yerel derleme kimliği temel HEAD’den alınır. v1.5.4 çalışma ağacı henüz commit edilmedi.

Yeniden çalıştırılabilir yerel kabul dosyaları `tests/e2e/v154-env.cjs`, `v154-http.cjs`, `v154-more.cjs`, `v154-browser.cjs` ve `v154-serve.cjs`. Ortam dosyası yalnız ayrılmış yerel test şemasını kabul eder. `v154-http.cjs --serve` ilk test verilerini ve geçici yönetici oturumunu hazırlar. `v154-more.cjs` ek veri/yıl senaryolarını, `v154-browser.cjs` arayüz kabulünü yürütür. `v154-serve.cjs` üretim API çıktısını aynı test ortamında açar. Geçici oturum dosyası `/tmp/ks154-fixture.json` yolunda 0600 izniyle tutulur ve kişisel öğrenci kodu içermez.

## Migration ve yayın öncesi

İki yeni migration hazırlanıp yalnız yerel test veritabanında uygulandı.

- `20261130010000_automatic_student_portals` kurumun aktif yılını, sonuç yılını, kod bekleyen/kapalı portal alanlarını, SchoolResultYear ve PortalMatchIssue tablolarını ekler. Mevcut kod hash’lerini değiştirmez.
- `20261130020000_year_scoped_uploads` eski yükleme tekillik indeksini akademik yıl kapsamına taşır. Böylece aynı TXT farklı yıllarda birbirini engellemez.

Yayından önce mevcut süreçte migration deploy ve Prisma generate uygulanmalı, API ile Web aynı v1.5.4 kaynak ağacından derlenmeli. Kurumlar için açıkça seçilen aktif yıl kaydedilmeli. Geçmiş sonuçlar gerektiğinde kurum ve yıl seçilip önizlenerek hazırlanmalı.

Canlı veriyle kabul yapılmadı. Git ve yayın işlemleri kullanıcıya bırakıldı. Çalışma başındaki kullanıcı değişiklikleri korundu.

## Bu teslimde değişen dosyalar

- `CHANGELOG.md`
- `apps/api/lib/optical-import/parsers/common.js`
- `apps/api/lib/score-adjustment.ts`
- `apps/api/package.json`
- `apps/api/prisma/migrations/20261130010000_automatic_student_portals/migration.sql`
- `apps/api/prisma/migrations/20261130020000_year_scoped_uploads/migration.sql`
- `apps/api/prisma/schema.prisma`
- `apps/api/src/automatic-portals.ts`
- `apps/api/src/batch-reevaluation.ts`
- `apps/api/src/digital-exams.ts`
- `apps/api/src/optical-core.ts`
- `apps/api/src/optical-routes.ts`
- `apps/api/src/public-results.ts`
- `apps/api/src/result-edit.ts`
- `apps/api/src/result-routes.ts`
- `apps/api/src/student-portal.ts`
- `apps/web/app/layout.tsx`
- `apps/web/app/panel/bulk-answer-keys.tsx`
- `apps/web/app/panel/coefficient-profiles.tsx`
- `apps/web/app/panel/exam-results.tsx`
- `apps/web/app/panel/fmt-guess.tsx`
- `apps/web/app/panel/help-controls.json`
- `apps/web/app/panel/optical-evaluation.tsx`
- `apps/web/app/panel/optical-key-editor.tsx`
- `apps/web/app/panel/optical-question-row.tsx`
- `apps/web/app/panel/school-management.tsx`
- `apps/web/app/panel/scoring-settings.tsx`
- `apps/web/app/panel/student-code-management.tsx`
- `apps/web/app/sonuclarim/page.tsx`
- `apps/web/app/student-arcade.tsx`
- `apps/web/app/student-portal.tsx`
- `apps/web/app/student-result-panel.tsx`
- `apps/web/app/v154.css`
- `apps/web/lib/optical-admin-validation.ts`
- `apps/web/package.json`
- `docs/v139-help-inventory.json`
- `docs/v154-release-report.md`
- `index.html`
- `package-lock.json`
- `package.json`
- `tests/e2e/v154-browser.cjs`
- `tests/e2e/v154-env.cjs`
- `tests/e2e/v154-http.cjs`
- `tests/e2e/v154-more.cjs`
- `tests/e2e/v154-serve.cjs`
- `tests/run.ts`
- `tests/unit-security-fixtures.ts`
- `tests/v154.test.ts`
