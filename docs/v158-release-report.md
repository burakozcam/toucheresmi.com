# KurumsalSınav v1.5.8 yerel teslimi

1 Aralık 2026. Temel yayın commit’i `999a3b9` (v1.5.7). Çalışma yerelde yapıldı. Başlangıçta değişmiş olan `docs/mobile-menu-fix.md`, `docs/v142-release-report.md` ve mevcut izlenmeyen dosyalar korundu. Git add/commit/push/pull/reset, dal değişikliği, PR veya Quick deploy yapılmadı. Veridyen, cPanel ve canlı veritabanına erişilmedi.

## Toplu sınav görünürlüğü ve kayıt yolu

Sınav listesindeki **Tümünü Seç (görünen kayıtlar)** ve tekil seçimlerle, mevcut cevap anahtarı yayın düğmesinin yanında **Ölçme Değerlendirme’de Göster** kullanılabilir. Yalnız seçili kayıtlar gönderilir. Sistem yöneticisi yetkisi API’de tekrar doğrulanır; mevcut ekranın yetki kapsamı genişletilmez.

İki işlem de yeni `PATCH /api/admin/answer-keys/:id/visibility` yolunu kullanır. İşlem yalnız açıkça gönderilen görünürlük alanını değiştirir. Veritabanındaki güncel kayıt, dosya düzenleme/yayınevi aktarımıyla aynı sınav kilidi altında okunur. Tarayıcıdaki eski sınav adı, sınıf, tarih, yayınevi, ceza, katsayı ve dosyalar yeniden gönderilmez. Değerlendirmeye açılan sınavın cevap dosyası/soru eşleştirmeleri kontrol edilir. Mevcut anahtarın cevapları veya katsayıları bu işlemle yeniden yazılmaz.

Güncellenen, zaten görünür/yayımlanmış ve başarısız sayıları gösterilir. Başarısızlar ayrı listede sınav adı, güvenli hata ve sunucunun döndürdüğü destek takip koduyla yer alır. Bir satırın hatası sonrakileri durdurmaz. Tekrarlanan istek yeni sınav oluşturmaz.

Gerçek yerel HTTP kabulünde altı uygun kayıt + eksik anahtarlı kayıt + olmayan kayıt denendi: **5 güncellendi / 1 zaten görünür / 2 başarısız**. Altı sınavın tamamı API’nin Ölçme Değerlendirme listesinde yeniden okundu. Herkese açık yayın durumu, dosyalar ve katsayılar korundu. Tarayıcı listesi eskiyken veritabanında değiştirilen sınav adı, sınıf ve ceza da korundu. İkinci istekte altı kayıt da zaten görünürdü; kayıt sayısı altı kaldı.

**Önceki canlı altı kayıt hatası:** Eski multipart toplu yayın şekli, gerçek yerel API’de altı sentetik kayıtla yeniden çalıştırıldı; altısı da HTTP 200 verdi. Canlı hata kaydı veya canlı veri incelenmediği için tarihsel genel sunucu hatasının nedeni **doğrulanamadı**. Eski yolun görünürlük için gereksiz biçimde tüm sınav formunu yeniden kaydetmesi kodda doğrulandı ve toplu/tekil görünürlük işlemleri bu yoldan ayrıldı. Bu, canlı hatanın kesin nedeni olarak sunulmamıştır.

## Öğrenci girişi ve ortak panel

Masaüstünde gece mavisi/mor/turkuaz örnek karne ve grafik, sağda öğrenci giriş kartı bulunur. Görseldeki sayılar açıkça temsili olarak işaretlenmiştir. Telefonda görsel kompaktlaşır; numara formu ve ana düğme 390 × 844 ilk ekranına sığar. İki büyük ikonlu seçenek yalnız seçilen formu açar: **Öğrenci Numaramla** ve **Erişim Kodumla**. Mevcut öğrenci/veli hesabı ikincil bağlantıyla korunur. İl → ilçe → kurum → numara sırası ve kurum yükleme/boş/hata durumları korunur.

Başarılı kişisel kod doğrulamasından sonra, panel verileri hazırlanırken yöneticinin mevcut kilit/Matrix bileşeni “Öğrenci paneline geçiliyor…” metniyle kullanılır. Karakterler yalnız sabit görsel alfabeden rastgele üretilir; bileşene öğrenci numarası, kod, parola veya token verilmez. Veri hazır olunca panel açılır; animasyon için sabit bekleme yoktur. Azaltılmış harekette rastgele karakter ve kilit hareketi durur. Başarısız ilk giriş formda hata gösterir.

Ortak panelin ilk ekranı **Ana Sayfa**. Sol menü yalnız panelde vardır: Ana Sayfa, Sınavlarım, Karnelerim, Öğrenci Asistanı, Oyunlar. Mobil menü açılıp kapanır; menü geçişleri sayfayı yeniden yüklemez. Ana Sayfa’da karşılama, öğrenciye açık kurum duyuruları ve görünür asistan bulunur. Duyuru yoksa boş durum gösterilir.

Numarayla sorgu yalnız mevcut yayımlanmış özetlerle çalışır ve **kişisel oturum/token üretmez**. Karne, analiz, kişisel asistan sorusu veya oyun için aynı panelde kişisel kod istenir. Kurum, normalize öğrenci numarası ve seçili akademik yıl sunucuda kodun gerçek kapsamıyla karşılaştırılır. Başka öğrenci/kurum/yıl kodları oturum üretmeden reddedilir. Seçili bölüm ve bekleyen soru korunur; il/ilçe/kurum yeniden seçtirilmez. Kod ve token POST gövdesi/yetki başlığındadır; URL’ye veya uygulama günlüklerine yazılmaz.

Numarayla paylaşım açıkken kişisel kodla ayrıntıya geçişe izin verilir; bunun için kurumun paylaşım bayrağı değiştirilmez. `publicNumberLookup=false` olan kurumda numarayla sorgu kapalı kalır, kişisel kod çalışır. Kapatılmış akademik yıl hem numara hem portal erişiminde kapalıdır. Kod yenileme/iptal ve sonuç yayın kontrolleri korunur. 16 karakterli mevcut sınav kodları aynı panelde kendi özetini açar; kişisel devam 24 karakterli öğrenci koduyla doğrulanır.

Mevcut öğrenci hesabı da ortak Ana Sayfa/menu tasarımına açılır. Hesap şifre değiştirme, yetkili sonuç/PDF erişimi, atanmış sınav ve dosya bileşenleri korunur. Veli hesabının mevcut çocuk seçimi ve sonuç ekranı korunur.

## Karnelerim ve asistan

Karnede puan, net ve mevcut kurum sıralaması renkli kartlardadır. `null` puan **Hesaplanmadı** olarak gösterilir; sıfıra çevrilmez. Ders kartlarında doğru/yanlış/boş sayıları ve renkli dağılım, geçmiş uygunsa son beş sonuçtaki net grafiği vardır. Konu/kazanımlar açılabilir bölümdedir; yoksa eksik veri açıkça belirtilir. Farklı içerikli sınavlardan kesin gelişim sonucu çıkarılmaz. Gerçek sınav tarihi varsa kullanılır; aksi durumda sonuç kayıt tarihi açıkça etiketlenir. PDF mevcut yetkili üretim yolundan indirilir ve yetki yeniden kontrol edilir.

Asistan karşılama metni harf harf yazılır; hızlı seçenekler ve serbest giriş animasyon tamamlanmadan kullanılabilir. Azaltılmış harekette tam metin doğrudan görünür. Üç başlangıç seçeneği: Son sınavımı göster, Konu eksiklerimi göster, Önceki sınavla karşılaştır. Gönderim kilidi çift gönderimi engeller. Yanıtlarda ilgili takip soruları ve uygun karne bağlantıları vardır. Bekleyen kişisel soru, doğru kod girilince bir kez gönderilir.

“Son sınavım kaç geldi”, “en son denemede ne yaptım”, “son sonucumu göster” aynı son sonuç niyetine gider. “Peki matematikte?” önceki karşılaştırma bağlamını sürdürür. Ders katsayısı sorusunda toplam puan yerine varsa başlangıç puanı hariç katsayılı katkı açıklanır. En çok gelişen ders yalnız aynı soru içeriği ve değerlendirme kurallarındaki iki sonuçla belirlenir. Konu tekrarı/başlangıç önerileri mevcut kazanım kanıtıyla sınırlıdır. Veri yoksa eksik olan söylenir; sonuç/sıra/kazanım üretilmez.

Yeni dış yapay zekâ servisi eklenmedi. Sunucu mevcut yetkili, yayımlanmış son beş uygun sonucu kullanır. Başka öğrenci bağlamı reddedilir; yayından kaldırılan ve silinen sonuçlar kişisel yanıta/PDF’ye alınmaz. Ana sayfadaki “Karnen ve sınav geçmişin hakkında soru sor” demosu temsili verisiyle ayrı kalır.

## Testler, kanıtlar ve sınırlar

- `npm test`: **356/356 başarılı**.
- API üretim derlemesi ve Web üretim derlemesi/tür kontrolü: **başarılı, v1.5.8**.
- `npm run check:static` ve `git diff --check`: başarılı.
- `node tests/e2e/v158-http.cjs`: gerçek HTTP, PostgreSQL ve PDF ile toplu görünürlük, yetki, numara özeti, kapsamlı kod doğrulama, yayımdan kaldırma, kapalı yıl, kodlu kurum, boş veri ve mevcut hesap kabulü başarılı. [HTTP kanıtı](../test-results/v158/http.json), [üretilmiş PDF](../test-results/v158/student-report.pdf).
- `node tests/e2e/v158-browser.cjs`: **dokuz kabul grubu başarılı**. Dört giriş görünümü, Ana Sayfa, numara özeti, yanlış kod, aynı panelde kodla devam ve sorunun bir kez sürdürülmesi, serbest/bağlamlı soru, gerçek PDF indirme, mobil menü/karne, azaltılmış hareket, Matrix gizlilik/hazır olma, boş veri, mevcut hesap/şifre formu, oyun erişimi, toplu işlemler ve tanıtım demosu doğrulandı. [Tarayıcı kanıtı](../test-results/v158/browser.json).
- Tarayıcı toplu işleminde **5 güncellendi / 1 zaten görünür / 1 hatalı** gerçek kayıtla görüldü. Mevcut toplu cevap anahtarı yayını da başarıyla kaydedildi. Gerçek eksik anahtar hatasının yanında, destek kodunun satırda gösterilmesi için bir HTTP 500 yanıtı **yalnız testte taklit edildi**; bu tarihsel canlı hatanın yeniden üretimi değildir.
- Son grafiğe eklenen negatif net desteği sonrası `node tests/e2e/v158-report.cjs`: son Web derlemesinde **masaüstü/telefon × açık/koyu** dört görünüm başarılı. Negatif net sıfır çizgisinin altında, pozitif net üstünde aynı ölçekte; gerçek sınav tarihi ve oturumdan geri açılan panel doğrulandı. Bu ek testin geçici sentetik sonuç/tarih değişiklikleri sonunda geri alındı. [Grafik kanıtı](../test-results/v158/report-chart.json).

Kabul yalnız `127.0.0.1:55455 / ks155 / v158` ayrı şemasında sentetik verilerle yapıldı. `tests/e2e/v158-env.cjs` farklı `DATABASE_URL` değerini reddeder. Mevcut 37 migration bu ayrı şemaya uygulandı; gerçek kullanıcı verisi kullanılmadı. API derlemesi 4159, Web derlemesi `NEXT_PUBLIC_API_URL=http://127.0.0.1:4159` ile 3159 portunda denendi. Tarayıcı ağı localhost/127.0.0.1 dışına kapatıldı. Geçici fixture yalnız `/tmp/ks158-fixture.json` dosyasında 0600 izinlidir; oturumlar rapora/kanıt JSON’larına yazılmadı.

Kabul sonunda bu görevde açılan API/Web süreçleri durduruldu; `ks155-local-test` PostgreSQL konteyneri başlangıçtaki durdurulmuş durumuna geri getirildi. Kanıt dosyaları korundu.

Bu sürüm **yeni migration gerektirmez**. Yerel derleme adresleri yayın ayarı değildir. Yayında v1.5.8 API/Web mevcut yayın ortamı değişkenleriyle yeniden derlenmelidir. Canlı ortam, gerçek okul/öğrenci dosyaları, gerçek CAPTCHA sağlayıcısı ve tarihsel canlı hata nedeni bu yerel kabul kapsamında doğrulanmadı. Yayın kullanıcıya aittir.

## Ekran görüntüleri

Bütün öğrenci/sınav bilgileri sentetiktir. Test ekranları gerçek API ve üretim derlemesinden alınmıştır.

| Görünüm | Açık tema | Koyu tema |
| --- | --- | --- |
| Masaüstü giriş | [Giriş](v158-gorseller/giris-masaustu-acik.png) | [Giriş](v158-gorseller/giris-masaustu-koyu.png) |
| Telefon giriş | [Giriş](v158-gorseller/giris-telefon-acik.png) | [Giriş](v158-gorseller/giris-telefon-koyu.png) |

[Numarayla Ana Sayfa](v158-gorseller/numarayla-ana-sayfa.png), [bağlamlı asistan](v158-gorseller/asistan-karsilastirma.png), [telefon karne](v158-gorseller/karne-telefon-koyu.png), [negatif/pozitif net grafiği](v158-gorseller/net-grafigi-koyu.png), [toplu değerlendirme](v158-gorseller/toplu-degerlendirme.png), [taklit HTTP 500 destek kodu](v158-gorseller/toplu-destek-kodu.png).

Ek PNG’ler, iki gerçek PDF, üç kabul JSON’u ve dört grafik geometri kaydı `test-results/v158/` altındadır. Yerel tekrar için önce API derlenir, `node tests/e2e/v158-serve.cjs` ile sentetik fixture/API hazırlanır, Web yerel API adresiyle derlenip başlatılır. HTTP kabulü ardından, istek sınırları aynı kodla çok sayıda test oturumunu sınırladığı için yalnız test API süreci `--reuse` ile yeniden başlatılarak tarayıcı kabulü çalıştırılabilir; uygulamanın istek sınırları değiştirilmemiştir.

## Bu sürümde değişen dosyalar

- `CHANGELOG.md`
- `apps/api/package.json`
- `apps/api/src/exam-visibility.ts`
- `apps/api/src/portal-scope.ts`
- `apps/api/src/public-results.ts`
- `apps/api/src/reader-routes.ts`
- `apps/api/src/server.ts`
- `apps/api/src/student-assistant.ts`
- `apps/api/src/student-portal.ts`
- `apps/api/src/student-services.ts`
- `apps/web/app/layout.tsx`
- `apps/web/app/panel/answer-key-management.tsx`
- `apps/web/app/panel/help-controls.json`
- `apps/web/app/panel/session-gate.tsx`
- `apps/web/app/sonuclarim/page.tsx`
- `apps/web/app/student-account-password.tsx`
- `apps/web/app/student-arcade.tsx`
- `apps/web/app/student-assistant-greeting.tsx`
- `apps/web/app/student-entry-visual.tsx`
- `apps/web/app/student-login.tsx`
- `apps/web/app/student-portal.tsx`
- `apps/web/app/student-report-view.tsx`
- `apps/web/app/student-result-panel.tsx`
- `apps/web/app/student-workspace.tsx`
- `apps/web/app/v158.css`
- `apps/web/config/site.ts`
- `apps/web/lib/student-chart.ts`
- `apps/web/package.json`
- `docs/v139-help-inventory.json`
- `docs/v158-gorseller/asistan-karsilastirma.png`
- `docs/v158-gorseller/giris-masaustu-acik.png`
- `docs/v158-gorseller/giris-masaustu-koyu.png`
- `docs/v158-gorseller/giris-telefon-acik.png`
- `docs/v158-gorseller/giris-telefon-koyu.png`
- `docs/v158-gorseller/karne-telefon-koyu.png`
- `docs/v158-gorseller/net-grafigi-koyu.png`
- `docs/v158-gorseller/numarayla-ana-sayfa.png`
- `docs/v158-gorseller/toplu-degerlendirme.png`
- `docs/v158-gorseller/toplu-destek-kodu.png`
- `docs/v158-release-report.md`
- `index.html`
- `package-lock.json`
- `package.json`
- `tests/e2e/v158-browser.cjs`
- `tests/e2e/v158-env.cjs`
- `tests/e2e/v158-http.cjs`
- `tests/e2e/v158-report.cjs`
- `tests/e2e/v158-serve.cjs`
- `tests/run.ts`
- `tests/v158.test.ts`
