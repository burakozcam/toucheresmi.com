# KURUMSALSINAV v1.8.4 sürüm raporu

Çalışma tarihi: 15 Aralık 2026, Europe/Istanbul. Başlangıç v1.8.3. Ana paket, API, Web, lockfile ve HTML sürüm etiketi **1.8.4**.

PDF’den Optik TXT Oluşturucu’nun yardımcı alanlar nedeniyle indirmeyi engellemesi düzeltildi. **Gerçek üç PDF’de 75/75 öğrenci, yardımcı alanlara manuel müdahale olmadan indirilebilir. AKBİM: 67/67.** Gerçek cevaplar ve kitapçıklar değiştirilmedi; **6.735/6.735 cevap konumu** bağımsız referansla eşleşti. Gerçek başlıklar anonim değerlerle değiştirilmeden PDF → 7108 TXT → mevcut okuyucu döngüsü tamamlandı.

Commit, push, deploy, canlı DB bağlantısı veya migration yapılmadı.

## Davranış değişiklikleri

- Kurum kodu girişi ve kodu boş bırakma onayı kaldırıldı. PDF’den okunan, altı karaktere sığan kod aynen aktarılır; eksik, uzun veya uygun olmayan kod kesilmeden boş kalır. Kod bir öğrenciyi geçersiz saydırmaz.
- Dönüştürücüde tam 11 rakamlı TC, önizlemede açık gösterilir ve TXT’nin 38–48 alanına aynen yazılır. Düzenlenebilir; kontrol basamağı denetimi indirmeyi engellemez. PDF’de maskeli, eksik veya bulunmayan TC boş bırakılır; rakam tahmini yapılmaz. AKBİM’in TC alanı korunur; Okulizyon/Fernus için açıkça etiketlenmiş isteğe bağlı TC hücresi okunabilir. Diğer ekranların TC gösterimi ve optik okuyucunun kimlik eşleştirme kuralları değiştirilmedi.
- TC, kurum kodu, cinsiyet, şube, öğrenci numarası ve sınav tarihinin eksikliği indirme engeli değildir. Sığmayan öğrenci numarası ve bir karaktere güvenilir biçimde sığmayan şube boş kalır; uyarı gösterilir. Numara ve kurum kodu kısaltılmaz.
- TXT ad/soyadı NFC metninde ilk 10 karaktere kısaltılır; Türkçe harfler korunur. PDF’nin tam adı önizlemede ve salt okunur kaynak alanında kalır. Kullanıcı TXT için hazırlanmış kısa ad/soyadı görebilir ve düzenleyebilir. Kaynak kayıtlar dönüştürme sırasında değiştirilmez.
- Yardımcı alanlar için tek bir çıktı projeksiyonu kullanılır; önizleme ile indirilen değerler aynı kurala bağlıdır. Kontrol karakterleri satır veya cevap sütunu kaydıramaz.
- Basılı D/Y/B ve net farkları, özel anahtar/işaret karşılaştırmasının kesinleştirilememesi uyarıdır. Fernus’ta soru kapasitesi basılı D/Y/B toplamından değil, numaralı cevap tablosundan alınır. Eksik/çakışan soru satırı veya hizalanmayan cevap sütunu kontrolleri korunur.
- Geçerli kayıt varsa TXT düğmesi etkinleşir. Uyarılar için onay kutusu kaldırıldı. Hatalı kayıt/sayfa/dosya varsa dışarıda kalacak kaynak ve sayfa ile hata nedeni listelenir; indirme sırasında açık onay alınır. İptal indirmeyi durdurur. Sıfır geçerli kayıtta düğme kapalıdır ve indirme onayı açılmaz.
- Güvenilir okunamayan cevap, belirsiz/uyuşmayan kitapçık, temsil edilemeyen ders/soru yapısı ve mevcut mükerrer/çelişen kayıt kontrolleri korunur. Farklı sınavların çıktı grupları ayrıdır; aynı sınav PDF’lerini birleştirme onayı korunur.

## Gerçek PDF kabulü

Kaynaklar Masaüstü’ndeki önceki üç PDF’dir. Kaynak SHA-256 değerleri mevcut bağımsız Poppler referansıyla doğrulanır. PDF’ler değiştirilmedi, depoya eklenmedi. Gerçek öğrenci alanları ve cevap dizileri test çıktısına yazdırılmadı.

| Kaynak | Öğrenci | Elle yardımcı alan düzeltmesi olmadan TXT | Bağımsız cevap karşılaştırması | Dosyanın mevcut okuyucuyla yeniden okunması |
|---|---:|---:|---:|---:|
| `okulizyon.pdf` | 7 | **7/7** | **630/630** | **7/7** |
| `fernus karne.pdf` | 1 | **1/1** | **75/75** | **1/1** |
| `downloadreport.pdf` (AKBİM) | 67 | **67/67** | **6.030/6.030** | **67/67** |
| Toplam | **75** | **75/75** | **6.735/6.735** | **75/75** |

Cevap sayısı boşlar dahil numaralı konumlardır. Kaynak başlıklar anonim/kapasiteye uygun başlıklarla değiştirilmedi. Her PDF tek TXT olarak da mevcut 7108 okuyucusuna verildi; öğrenci sayısı, hiçbir satırın reddedilmemesi ve bütün cevaplar karşılaştırıldı. Tekil döngülerde hazırlanan ad/soyadı, numara, kurum kodu, sınıf/şube, TC alanı ve kitapçık da kontrol edildi. Kitapçık dağılımı 52 A / 23 B olarak kaldı. Bu kabul yeni resmî çapraz anahtar veya karne puanlaması doğrulaması değildir.

## Kontroller

| Kontrol | Sonuç |
|---|---|
| Başlangıç `npm test` | **536/536** |
| Nihai `npm test` | **555/555; fail/skipped/cancelled/todo 0** |
| Yeni regresyonlar | **19/19**; tam pakete dahil |
| API TypeScript | Geçti: `npx tsc -p apps/api/tsconfig.json --noEmit --incremental false` |
| Web TypeScript | Geçti: `npx tsc -p apps/web/tsconfig.json --noEmit --incremental false` |
| API production build | Geçti: `npm run build -w @optik/api` |
| Web production build | Geçti: `NEXT_PUBLIC_API_URL=http://127.0.0.1:4184 npm run build -w @optik/web`; Node 22.23.5 |
| Üretim tarayıcı kabulü | Geçti: gerçek yerel PDF.js worker ile 75/75 indirme ve mevcut okuyucu döngüsü; tam TC gösterim/düzenleme; dışlama onayı iptal/kabul; sıfır geçerli kayıt engeli; 1366/768/375 px × açık/koyu, taşma 0; pageerror 0 |
| Dar değişiklik lint kontrolü | Geçti: `node scripts/lint-v183-changes.cjs`; tam TypeScript/React lint paketi değildir |
| Statik izinler | Public 126 dosya / 15 klasör; derlenmiş static 164 dosya / 54 klasör; hata 0 |
| `git diff --check` | Geçti |

Mevcut 536 test silinmedi; skip/only eklenmedi. Bir önceki kapasite reddi testinin **yalnız kullanıcının değiştirdiği yardımcı alan politikası** yeni davranışa uyarlandı. Aynı testte sınıf, fazla soru, geçersiz cevap ve farklı ders kitapçığı reddi korunur. Yeni testler uzun/boş yardımcı alanları, 171 karakter ve sabit cevap konumlarını, Türkçe adları, tam/maskeli TC’yi, TC düzenlemesini, uyarıları, kimlik kesmeme davranışını ve 75 anonim kaydın dosya halinde mevcut okuyucudan geçmesini kapsar. Anonim fixture’lar değiştirilmedi.

Tarayıcı testi 11 gerçek yerel worker oturumu kullandı; öğrenci verisi taşıyan ağ isteği **0** idi. Hesap ve yetkilendirme yanıtları kontrollü localhost fixture’larıdır; canlı kurum/portal hesabı veya hosting kabulü yapılmadı.

TC ve öğrenci bilgileri tarayıcı belleği ve kullanıcının yerel indirmesi içinde kalır. Yetki isteklerine öğrenci alanı eklenmedi. Dosya yükleme API’si, harici OCR/AI servisi veya yeni veri deposu yoktur. Mevcut hesap/portal oturumu, analiz ve indirme öncesi `optical-txt` yetki kontrolü korunur.

## Tekrar çalıştırma

```sh
npm test
node --import tsx scripts/verify-v184-local.cjs /home/burak/Masaüstü
npx tsc -p apps/api/tsconfig.json --noEmit --incremental false
npx tsc -p apps/web/tsconfig.json --noEmit --incremental false
npm run build -w @optik/api
NEXT_PUBLIC_API_URL=http://127.0.0.1:4184 npm run build -w @optik/web
```

Tarayıcı testi için son Web derlemesini `NEXT_PUBLIC_API_URL=http://127.0.0.1:4184 npm run start -w @optik/web -- --hostname 127.0.0.1 --port 3184` ile başlatın, ardından `node --import tsx tests/e2e/v184-browser.cjs /home/burak/Masaüstü` çalıştırın. Test kendi izole localhost yetki fixture’ını 4184 portunda açar; canlı API veya DB kullanmaz. Ortamda Playwright ve Chrome bulunmalıdır. Test gerçek öğrenci verisi içeren ekran görüntüsü veya TXT artefaktı saklamaz.

## Kapsam ve dosyalar

7108 layout’u, alan başlangıçları/uzunlukları, sabitler ve özgün FMT değiştirilmedi. Satırlar **171 karakter**, UTF-8 ve CRLF’dir; sonda dolgu boşlukları korunur. Cevaplar yeniden sıralanmaz veya uydurulmaz. Diğer araçların davranışı, optik değerlendirme sistemi, Prisma şeması, migration zinciri ve yayın yapılandırması değiştirilmedi. Gerçek kaynak dışındaki bütün tasarım/yıl varyantlarına evrensel destek veya metin katmansız PDF için OCR iddiası yoktur.

Uygulama değişiklikleri dönüştürücü ve `apps/web/lib/pdf-optical/` içindedir. Kaldırılan/eklenen kontrollerin yardım envanteri `apps/web/app/panel/help-controls.json` ve `docs/v139-help-inventory.json` içinde yenilendi. Sürüm dosyaları ana/API/Web `package.json`, `package-lock.json` ve `index.html` dosyalarıdır. `tests/v184.test.ts`, `tests/e2e/v184-browser.cjs`, `scripts/verify-v184-local.cjs` ve bu rapor eklendi; `tests/run.ts` yeni testleri kapsar; `tests/v183.test.ts` içindeki ilgili yardımcı alan beklentisi güncellendi.
