# KURUMSALSINAV v1.8.3 sürüm raporu

Çalışma tarihi: 15 Aralık 2026, Europe/Istanbul. Başlangıç v1.8.2. Ana, API, Web, lockfile ve HTML sürüm etiketi **1.8.3**.

Yerel geliştirme tamamlandı. **536/536 test başarılı; fail, skipped, cancelled ve todo 0.** Önceki 506 test korundu; 30 yeni senaryo eklendi. API/Web TypeScript ve production build kontrolleri geçti. Commit, push, deploy, canlı DB bağlantısı/değişikliği ve migration yapılmadı. Bu rapor yayın onayı değildir.

## Dört geliştirme

### 1. Sınav ve cevap anahtarı yönetimi

Kayıtlar tek sütunlu kompakt listede gösterilir. Ad, gerçek sınıf metadata’sı, yayınevi, yayın ve sınav tarihi ayrılır. Liste araması, filtreler, toplu işlemler ve üç küçük yayın aşaması korunur. Detayı kapat düğmesi içerik genişliğindedir. PDF paylaşımı/kitapçık indirme, cevap/kazanım inceleme ve düzenleme birlikte; yayından kaldırma/silme ayrı işlem grubundadır. Silme düğmesi açık/koyu temada beyaz yazılı koyu kırmızıdır. Kapak, dosya değiştirme, yayınevi aktarımı, teknik ayrıntılar, anahtar editörü ve mevcut işlemler korunur.

Eski `.answer-key-card` iki sütun kuralı ve checkbox’ın bütün grid sütunlarını kaplaması görsel kontrolde bulundu; yönetim listesinde açıkça düzeltildi. 1366, 768 ve 375 px açık/koyu tema kontrolleri yapıldı.

### 2. Sınav bilgilerini düzenleme

**Sınav Bilgilerini Düzenle** işlemi satır özetinde görünür. Ad, yayınevi, sınıf ve **`PublishedAnswerKey.examDate`** düzenlenir. `publishedAt` yayın tarihidir; sınav tarihi olarak yeniden kullanılmaz. Yeni metadata rotası yalnız SUPER_ADMIN yetkisiyle çalışır; güncel `updatedAt`, mükerrer sınav kontrolü ve mevcut yayınevi aktarımının kilit/önizleme kapsamı kullanılır. Yayınevi değişikliğinin bayi bölge izinlerine etkisi onaydan önce açıklanır. Takvim kayıtlarının ayrı tarihleri otomatik değiştirilmez.

Sınıf rozetinin kaynağı `PublishedAnswerKey.grade` alanıdır. Yeni sınav formlarının varsayılan **8** değeri, dosyadan gelen **5. sınıf** adından bağımsız kalabiliyordu. Varsayılan kaldırıldı; sınıf açıkça seçilir. Ad metninden sınıf çıkarılmaz. Canlı kayıtlar incelenmedi veya topluca düzeltilmedi.

Sınıf değişiminde kaldırılmış/eski revizyonlar dahil kayıtlı sonuçların `expectedGrade` değeri kontrol edilir. Hedef sınıfla uyuşmayan veya sınıfı belirsiz sonuç varsa 409 döner. Uyumlu metadata düzeltmesi mümkündür. Dosya düzenleme üzerinden aynı kontrol atlanamaz. Değerlendirme kaydı yazılırken de aynı sınav kilidi altında sınıf/yayınevi yeniden kontrol edilir.

Cevaplar, katsayılar, kitapçık eşleştirmeleri, kazanımlar, sonuç snapshot’ları ve erişim kimlikleri değiştirilmez; puanlar yeniden hesaplanmaz. Sınav kataloğu, sonuç görünümü, kişisel sonuç listesi, portal ve üretilen raporlar güncel ad/tarihi sunum katmanında kullanır. Tarihî snapshot adları ve arşivdeki PDF metinleri korunur.

### 3. Veri silme klasör ağacı

Dört aşamalı kart arayüzü yerine yayınevi → sınav → kurum ağacı kullanılır. Kurumun altında değerlendirme dosyaları gerektiğinde açılır. Bağımsız chevron/klasör simgeleri, alfabetik API sırası, arama, tümünü aç/kapat, tekli ve üst klasör/toplu seçim vardır. Arama artık yayınevi, güncel sınav adı ve kurum adını kapsar.

Dallar 25 kayıtlık sayfalarda isteğe bağlı yüklenir; en fazla dört metadata isteği eşzamanlı çalışır. Üst klasör seçimi, görünür sayfa/arama dışındakiler dahil yalnız yetkili kurum kapsamını içerir. Bu davranış arayüzde yazılıdır. İşlem başına 200 seçim ve 1.000 değerlendirme sınırı açık hatayla bildirilir; sessizce kesilmez.

Önizleme yayınevi/sınav/kurum/değerlendirme/öğrenci **kaydı** sayılarını gösterir. Öğrenci sayısı değerlendirmelerdeki kayıt toplamıdır; kurumlar arası benzersiz fiziksel kişi sayısı diye sunulmaz. Kullanıcı ONAYLA yazmadan uygulama yapılamaz. Önizleme tokenı kullanıcıya, seçime, kaldırılmışlık durumuna ve güncel snapshot özetlerine bağlıdır; 10 dakika sonra biter. Onayda yetki ve kapsam yeniden sorgulanır. Seri revizyonları tek transaction’da, mevcut geri alınabilir mekanizmayla değiştirilir. Geri alma öğrenci yayınını kapalı tutar. TXT arşivi ve dosya kullanım bağları silinmez. Okunamayan snapshot sessizce boş nesneye dönüştürülmez.

### 4. PDF’den Optik TXT Oluşturucu

Rota: **`/pdf-optik-donusturucu`**. PDF araç kataloğu, ikonlar, dinamik araç sayısı, bayi araç yetkisi ve yardım envanteri güncellendi. Katalog 16’dan 17 araca çıktı. Hesap/portal oturumu ve mevcut araç yetkilendiricisi kullanılır. Analiz ve indirme öncesinde `optical-txt` yetkisi doğrulanır; misafir dosya çalışma alanına erişemez.

PDF dosyaları yerel PDF.js ve yerel worker ile tarayıcıda işlenir. Sayfalar sırayla okunur, ilerleme gösterilir; her dosya/sayfa hatası ayrı tutulur. Manuel okuyucu seçimi ilgili PDF’yi yeniden analiz eder. Metin katmanı olmayan, şifreli/bozuk veya yapısı doğrulanmayan belgelerden otomatik TXT çıkarılmaz. Harici OCR/AI servisi, dosya yükleme API’si veya yeni DB deposu yoktur. Öğrenci alanları loglanmaz. İş durdurma/çalışmayı temizleme/bileşenden ayrılma worker ve geçici kaynakları bırakır; indirme URL’leri iptal edilir.

Önizleme 25 öğrenci/sayfa, kaynak dosya/sayfa, ders bazında soru ve işaret sayıları, durum/uyarı, düzenleme ve listeden çıkarma içerir. Ad/soyad için 7108 alanları ayrı düzenlenir; kaynak görünen ad korunabilir. Her soru numarası A/B/C/D/boş/özel işaret olarak düzenlenebilir. Kitapçık düzeltme cevap sırasını dönüştürmez. Kurum adı/kodu topluca düzenlenebilir; kod açık seçimle boş bırakılabilir.

Farklı PDF’ler başlangıçta ayrı çıktı gruplarıdır. Aynı sınava ait oldukları açıkça onaylanırsa, metadata ve soru yapısı da eşleşen kayıtlar ortak gruba alınabilir. Sınav adı, yayınevi, sınıf, tarih veya ders kapasitesi farklı kayıtlar tek TXT’ye girmez. Güçlü kimlikte mükerrer/çelişen kayıtlar işaretlenir; cevaplar otomatik birleştirilmez. Bir öğrencinin tamamlayıcı sayfaları ancak aynı güçlü kimlik, aynı başlıklar ve ayrık ders tablolarıyla birleşir. Kimliksiz veya başlıksız devam sayfaları için genel birleştirme garantisi verilmez.

## Okuyucular ve gerçek PDF sonuçları

Örnekler Masaüstü’nde bulundu; kaynaklar değiştirilmedi ve depoya eklenmedi. Dosya adı/yayınevi okuyucu seçmez. Algılama belge içindeki başlık ve cevap tablosu yapısını kullanır. Belirsiz/çakışan algılama kullanıcıya seçim/hata olarak döner.

| Okuyucu | Gerçek kaynak | Sayfa / öğrenci | Soru konumu | Bağımsız soru karşılaştırması | Kitapçık |
|---|---|---:|---:|---:|---|
| Okulizyon | `okulizyon.pdf` | 7 / 7 | 630 | **630/630** | 6 A, 1 B |
| Fernus | `fernus karne.pdf` | 1 / 1 | 75 | **75/75** | 1 A |
| AKBİM / Özdebir | `downloadreport.pdf` | 67 / 67 | 6.030 | **6.030/6.030** | 45 A, 22 B |
| Toplam | Üç PDF | **75 / 75** | **6.735** | **6.735/6.735** | 52 A, 23 B |

Bunlar dolu harf adedi değil, boşlar dahil numaralı cevap konumlarıdır. Üç kaynağın bütün öğrencilerinde ad, numara, sınıf ve kurum alanı okunmuştur. Maskeli TC’ler boş bırakılır; cinsiyet veya eksik kurum kodu üretilmez.

- **Okulizyon:** `SONUÇ BELGESİ`, `Soru No`, ders ve `Cevap Anh.` satırları ayrılır. Öğrencinin üstteki dizisi ile alttaki anahtar ayrı koordinatlardan okunur. Sabit aralıklı soru cetveli boş hücre konumlarını korur. Sağdaki kazanım analizi cevap kaynağı değildir. Gerçek örnek 8. sınıf/Nartest içerir; Ankara yayınevine sabitleme yoktur.
- **Fernus:** N / D / Ö başlıkları, ders/kitapçık ve gerçek soru numaraları okunur. Öğrenci yalnız **Ö** sütunundan alınır; D sütunu doğrulama anahtarıdır. Eksik hücreler numarasına göre boş kalır. Yanlış küçük harf, işaretlenen gerçek harf olarak korunur. Gerçek örnek 6. sınıf/Fenomen ve 75 sorudur; Hız yayınevine sabitleme yoktur.
- **AKBİM:** MEB kodu/şube/öğrenci başlıkları, kitapçık dizisi, ders soru sayıları ve onlu cevap blokları kullanılır. `ÖĞRENCİ CEVABI` satırları anahtardan ayrıdır; blok arası boşluklar ve soru konumları korunur. Alt kazanım tabloları okunmaz. Gerçek örnek O8126, 8. sınıf ve 90 sorudur.

Büyük/küçük harf değişimi A/B kitapçık sırasını değiştirmez. İptal/herkese doğruya ait anahtar işaretleri öğrenci cevabına yazılmaz. Özel anahtar karakteri veya basılı D/Y/B toplamıyla fark varsa uyarı gösterilir; cevaplar düzeltilmez. Net karşılaştırmasında yaygın 0/3/4 yanlış götürme kuralları hesaba katılır. Kaynakların özel puan profiliyle her sayının aynı olması, gerçek cevap çıkarımının şartı veya kanıtı olarak kullanılmaz.

### Bağımsız doğrulama ve anonimleştirme

`extract-v183-card-reference.py` Poppler bbox çıktısından bağımsız cevap yuvaları çıkarır. Uygulama okuyucuları PDF.js metin/koordinat modelini kullanır. Bütün 75 sayfanın her dersindeki her soru iki yöntem arasında karşılaştırıldı. Kaynak SHA-256 değerleri anonim referansta bağlıdır.

Kalıcı fixture’lar öğrenci/kurum/numara/sınıf-şube başlıkları değiştirilmiş koordinat listeleri ve A→C/B→D/C→A/D→B döndürülmüş cevap referanslarıdır. Gerçek PDF, TXT, TC veya öğrenci adı fixture’a taşınmaz. Dosyalar kaynak raporun soru yapısını ve boş konumlarını korur; uydurma gerçek-veri testi diye sunulmaz.

Tekrar üretim:

```sh
python3 scripts/extract-v183-card-reference.py <Masaüstü-klasörü> <anonim-referans.json>
node scripts/anonymize-v183-pdf-pages.cjs <Masaüstü-klasörü> <anonim-fixture-klasörü>
node --import tsx scripts/verify-v183-local.cjs <Masaüstü-klasörü>
```

## 7108 dönüşümünün sınırları

API’nin mevcut 7108 layout’u ortak JSON tanımına alındı; konum/değerleri değiştirilmedi. Üretici aynı tanımı kullanır. Özgün indirilebilir FMT ile alan başlangıcı/uzunluğu ve sabitler kontrol edilir. Özgün FMT ayrıca byte eşitliğiyle indirilebilir.

171 karakter; 1–4 `7108`, 5–10 kurum kodu, 11–15 numara, 16–25 ad, 26–35 soyad, 36 sınıf, 37 şube, 38–48 TC, 49 cinsiyet, 50 oturum, 51 kitapçık. Dersler 52/72/92/112/132/152 başlangıçlı 20 karakterlik alanlardır. UTF-8 ve CRLF kullanılır; satır sonundaki dolgu boşlukları kesilmez. Eksik bilgiler boş kalır. 20’den uzun ders, taşan ad/no/kod/şube veya birden fazla ders kitapçığı tek alana sessizce sığdırılmaz.

**Önemli kabul sınırı:** Gerçek 75 kaydın tamamı ilk okunduğu başlıklarla doğrudan indirilebilir durumda değildir. Okulizyon örneğindeki `XX` şube gibi bir karakterden uzun alanlar, Fernus örneğindeki 10 karakteri aşan ad alanı ve AKBİM örneğindeki yedi haneli MEB kodu gibi kapasiteler açık düzenleme gerektirir. Ad/kodu otomatik kısaltmak veya kurum kodunun son/ilk hanesini atmak uygulanmadı.

- Kalıcı anonim örneklerde **75/75** model → 7108 TXT → mevcut 7108 okuyucusu döngüsü geçti; öğrenci numarası, Türkçe ad, sınıf/şube, kitapçık ve her cevap karşılaştırıldı.
- Gerçek PDF çalıştırmasında, yalnız başlıklar açıkça anonim ve kapasiteye uygun değerlerle değiştirilerek **75/75 yapısal döngü** geçti; gerçek cevaplar ve kitapçıklar aynen kaldı. Bu, kaynak başlıkların kayıpsız 7108’e sığdığı iddiası değildir.
- Soru yapısı/çapraz anahtarı bu döngüde fiziksel sıra eşleştirmesiyle sınanır. Yeni bir resmî çapraz anahtar veya karne puanı doğrulandığı iddia edilmez.
- Hatalı kayıt/sayfa varsa yalnız geçerli grubun indirilmesi ayrı açık onay gerektirir. Uyarılar için de inceleme onayı gerekir. Eksik/çelişen kayıtlar otomatik tamamlanmaz.

## Son kontroller

| Kontrol | Sonuç |
|---|---|
| Başlangıç `npm test` | 506/506 |
| Nihai `npm test` | **536/536; fail/skipped/cancelled/todo 0** |
| Yeni v1.8.3 senaryoları | **30/30**; tam pakete dahildir |
| API `npx tsc -p apps/api/tsconfig.json --noEmit --incremental false` | Geçti |
| Web `npx tsc -p apps/web/tsconfig.json --noEmit --incremental false` | Geçti |
| API production build | Geçti |
| Web production build | Geçti; Node 22.23.5; API adresi yalnız localhost |
| Üretim tarayıcı kabulü | 1366/768/375 px × açık/koyu: 6 kombinasyon; üç ekran, metadata kaydı, tekli/toplu kaldırma ve geri alma; pageerror 0 |
| Gerçek tarayıcı PDF akışı | Yerel worker, 75 soruluk gerçek PDF, açık ad alanı düzeltmesi, TXT indirme, okuyucuyu manuel değiştirme, bozuk ikinci PDF’de sağlam kaydı koruma geçti |
| Eski araç / misafir kabulü | PDF birleştirici, PDF metin editörü ve misafir dosya erişim engeli ayrıca kontrol edildi |
| Statik varlık izinleri | Public 126 dosya / 15 klasör; derlenmiş static 164 dosya / 54 klasör; hata 0 |
| `git diff --check` | Geçti |

Depoda `npm run lint` tanımı ve proje ESLint/TypeScript lint bağımlılığı bulunmuyor. Sistem ESLint’in Babel parserı eksik sistem bağımlılığı nedeniyle doğrudan TS/TSX üzerinde başlatılamadı. Alternatif olarak değişen TS/TSX’in ES2019 çıktıları ve JS/CJS dosyaları sistem ESLint 6.4.0 ile debugger, sabit koşul, yinelenen argüman/anahtar, typeof ve constructor kurallarından geçirildi: hata 0. `node scripts/lint-v183-changes.cjs` ile tekrar çalıştırılabilir (ortamda ESLint bulunmalıdır). Bu dar kontrol tam TypeScript/React lint paketi diye raporlanmıyor. TypeScript’in iki proje kontrolü ayrıca geçti. Yeni lint/npm bağımlılığı eklenmedi.

Testler silinmedi, skip/only eklenmedi veya güvenlik beklentileri gevşetilmedi. Yetki/transaction testleri izole bellek doubles’ıdır; canlı Aiven veya gerçek kurum hesabı entegrasyonu değildir. Tarayıcı testleri gerçek production Web/PDF worker’ını, kontrollü localhost API fixture’larını kullanır.

## Doğrulanmayan varyantlar ve kalan sınırlar

- Üç yazılımın sağlanan örnek yapıları doğrulandı. Farklı yıl/tasarım, koordinat, karma sayfa veya başlıksız devam varyantlarına evrensel destek iddiası yoktur; yapı doğrulanmazsa kayıt durur.
- Gerçek örneklerde 6 ve 8. sınıf vardır. 5/7 ve değişen soru sayıları sentetik model/7108 regresyonlarıyla sınandı; gerçek 5/7 PDF karne kabulü yapılmadı.
- Çok sayfalı tek öğrenci için güçlü kimlik ve ayrık ders tabloları testi vardır. Kimliksiz veya belirsiz sayfalar ad benzerliğinden birleştirilmez.
- Metin katmansız/taranmış karneler için OCR desteği yoktur. Görselden cevap tahmini yapılmaz.
- Büyük veri için dosya/sayfa/çıktı sınırları ve sayfalama uygulanır; düşük güçlü gerçek cihazda 2.000 sayfalık benchmark yapılmadı. Dosya başına 50 MB, çalışma başına 30 PDF/150 MB, PDF başına 2.000 sayfa ve TXT başına 5.000 kayıt sınırları vardır.
- Canlı metadata kayıtları, gerçek bayi/kurum hesabı, hosting Passenger ve canlı DB üzerinde kabul yapılmadı. Yayın veya veri düzeltmesi için bu çalışma otomatik onay değildir.

## Veritabanı ve yayın

Prisma şeması, migration zinciri, Aiven bağlantısı, cPanel/Passenger/Node yapılandırması ve quick-publish mekanizması değiştirilmedi. Yeni DB alanı/tablosu yoktur. Mevcut `examDate`, metadata, audit ve JSON soft-delete alanları kullanılır. Sınav dosyaları/öğrenci sonuçları/hesap bağları silinmedi. Kaynak gerçek belgeler depoya alınmadı.

## Değişen ve eklenen dosyalar

Aşağıdaki liste bu sürümün uygulama, anonim fixture, test ve rapor dosyalarını kapsar. Yardım envanteri yenilenirken yayınevi logo alanının mevcut üç kontrolüne de eksik yardım kimlikleri eklendi; işlevi değiştirilmedi.

- `apps/api/lib/dealer-capabilities.ts`
- `apps/api/lib/layout-7108.json`
- `apps/api/lib/original-7108.json`
- `apps/api/package.json`
- `apps/api/src/exam-metadata.ts`
- `apps/api/src/optical-core.ts`
- `apps/api/src/optical-routes.ts`
- `apps/api/src/reader-routes.ts`
- `apps/api/src/report-metadata.ts`
- `apps/api/src/result-deletion.ts`
- `apps/api/src/result-routes.ts`
- `apps/api/src/server.ts`
- `apps/api/src/student-portal.ts`
- `apps/web/app/layout.tsx`
- `apps/web/app/panel/answer-key-management.tsx`
- `apps/web/app/panel/exam-management.tsx`
- `apps/web/app/panel/exam-metadata-editor.tsx`
- `apps/web/app/panel/help-controls.json`
- `apps/web/app/panel/publisher-logo-field.tsx`
- `apps/web/app/panel/result-deletion.tsx`
- `apps/web/app/pdf-duzenleyici/editor.tsx`
- `apps/web/app/pdf-duzenleyici/tool-catalog.ts`
- `apps/web/app/pdf-duzenleyici/tool-guidance.ts`
- `apps/web/app/pdf-optik-donusturucu/converter.tsx`
- `apps/web/app/pdf-optik-donusturucu/page.tsx`
- `apps/web/app/tools-dashboard.tsx`
- `apps/web/app/v183.css`
- `apps/web/lib/pdf-optical/browser.ts`
- `apps/web/lib/pdf-optical/geometry.ts`
- `apps/web/lib/pdf-optical/model.ts`
- `apps/web/lib/pdf-optical/readers/akbim.ts`
- `apps/web/lib/pdf-optical/readers/fernus.ts`
- `apps/web/lib/pdf-optical/readers/index.ts`
- `apps/web/lib/pdf-optical/readers/okulizyon.ts`
- `apps/web/lib/pdf-optical/txt7108.ts`
- `apps/web/lib/tool-icons.json`
- `apps/web/package.json`
- `docs/v139-help-inventory.json`
- `docs/v183-release-report.md`
- `index.html`
- `package-lock.json`
- `package.json`
- `scripts/anonymize-v183-pdf-pages.cjs`
- `scripts/extract-v183-card-reference.py`
- `scripts/help-inventory.cjs`
- `scripts/lint-v183-changes.cjs`
- `scripts/verify-v183-local.cjs`
- `tests/e2e/v183-browser.cjs`
- `tests/e2e/v183-existing-tools.cjs`
- `tests/fixtures/v183/akbim-pages-anonymous.json`
- `tests/fixtures/v183/card-reference-anonymous.json`
- `tests/fixtures/v183/fernus-pages-anonymous.json`
- `tests/fixtures/v183/okulizyon-pages-anonymous.json`
- `tests/run.ts`
- `tests/v183.test.ts`
