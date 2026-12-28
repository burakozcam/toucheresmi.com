# Yazılı öğrenci asistanına dönüş — işlem öncesi inceleme

27 Aralık 2026. Ses ve yerel model geliştirmesi kapatıldı. Kullanıcının 20:26:30 UTC tarihli salt okunur cPanel envanteri incelendi. Canlı yayın, commit/push veya kalıcı silme yapılmadı; aşağıdaki toplu işlemler onay bekliyor.

## Hazır yerel değişiklik

Git tabanı `27f95885e72afef14895cbb2d712a6e0d902abfb`: model/ses içermeyen çalışan yazılı asistan. Yalnız asistanın deneysel genişlemeleri ayrıldı. Bütün depo geri alınmadı. Mevcut v2.1.2 Türkçe tanıma kuralları, notlar/sayaç, sonuç eşleştirme ve güncel yetki düzeltmeleri korundu; bu nedenle bütün dosyalar eski commit ile birebir değiştirilmedi.

- Yazılı akış mevcut `/api/student-assistant` ve `/api/student-portal/assistant` JSON uçlarından devam eder. Qwen çağrısı, model sohbet yükü, uzun native zaman aşımı ve ses yanıt alanları kaldırıldı. Yabancı sınav bağlamı reddi ve yanıttan hemen önce hesap/portal yetkisi doğrulaması korunur.
- Deneysel sohbet etkinlikleri, medya arama kartı, ses ayarları, mikrofon, STT/TTS, Vosk/Seda çalışanları ve model/pilot yayın araçları etkin kaynak ağacından çıkarıldı.
- Orb mevcut çizimden ayrıldı: `apps/web/app/assistant-orb.tsx` ve `apps/web/lib/assistant-orb/`. Şekil/renk shader metni ve `render-budget.js` önceki dosyalarla aynı; ses örnekleme bağlantıları kaldırıldı. Gerçek yazma/bekleme durumu, tema, reduced-motion, görünürlük ve kaynak temizliği korunur. Diğer mevcut animasyonlar değiştirilmedi.
- Paket manifestleri ve lock dosyası değişmedi. Uzak `main` ayrıca salt okunur doğrulandı: `f81379117d2e4ca8ffd335dfe2481158e6384edf`. Standart yayına hazırlanmış ayrı aday bu güncel tabana dayanır; eski yerel HEAD üzerine toplu yayın yapılmaz. Uzak kaynaktan yalnız 56 metin dosyası okundu; model/medya indirilmedi. Standart yayın kodundaki yalnız ses paketi ve eski renderer hazırlığı/HTTP doğrulama bağları kaldırıldı. Eski canlı Next yapılandırması korunurken mikrofon izninin yeniden açılmasını önleyen kaynak kontrollü başlık düzeltmesi eklendi. Ayrı Qwen/Ollama/Vosk/TTS npm bağımlılığı bulunmadı; özel motor/model varlıkları arşive alındı. Kampüs için kullanılan `three` ve PDF/OCR bağımlılıkları korundu. Sistem veya başka projeyle ortak olabilecek kurulum kaldırılmadı.
- `160` doğrulanmış deneysel kök / `21054` dosya / `4174.05` MiB özel, Git dışı `.manual-deploy/kai-retirement/quarantine/` alanına atomik yeniden adlandırmayla taşındı. `26` sembolik bağlantının hedefleri izlenmedi. Önceki derlenmiş API/Web dosyaları ayrıca `build-before/` altında tutuldu.

Tam yollar, sınıflar, gerekçeler ve dosya SHA-256 kimlikleri: `.manual-deploy/kai-retirement/quarantine-manifest.json`. Başlangıç kaynak kopyaları: aynı dizinin `before/` altı. Kaynak düzeltmesi ve eski artefaktların geri alınması için bu yedekler korunur.

## Doğrulama

- API ve Web üretim derlemeleri başarılı; migration/generate veya model indirme/çıkarım testi çalıştırılmadı.
- Mevcut genel pakette 765 testin 764'ü ilk seferde geçti. Tek hata, kaldırılmış kontrolleri sayan yardım envanteriydi; envanter düzeltildi ve ilgili v139 dosyası ile yazılı/izin testleri yeniden geçti. Başarılı genel paket gereksiz tekrar edilmedi.
- Altı yazılı asistan, erişim iptali, sınırlandırılmış giriş ve mevcut sayaç/demo güvenliği testi geçti. Standart yayın ve geri dönüşte 64 test; statik geçmiş ve salt okunur sunucu envanteri testleri geçti.
- Tarayıcı kabulü: gerçek yerel deterministik demo ve sentetik HTTP; çok mesajlı bağlam, mobil/masaüstü, iki tema, Orb/reduced-motion/görünürlük, analiz, yeni sohbet, karne erişim iptali ve geç yanıt koruması. Mikrofon/ses/model çağrıları sıfır. Son JSON: `.manual-deploy/kai-retirement/browser-results.json`.
- Derlemedeki mevcut autoprefixer uyarıları `styles.css`, `home-campus.css`, `v164.css`, `v167.css` kaynaklıdır; bu dosyalar değiştirilmedi. Yerel demo süreleri sunucu API performansı veya saha kabulü sayılmaz.

## Canlıda birlikte incelenip onaylanacak işlemler

| Sıra | İşlem | Koruma |
|---|---|---|
| 1 | Salt okunur cPanel envanterini gerçek dosya yolları, sahiplik ve küçük kaynak hashleriyle uzlaştır | Bilinmeyen veya değiştirilmiş dosya otomatik silinmez; büyük model dosyası yeniden test edilmez |
| 2 | Yalnız bu asistan düzeltmesini mevcut sunucu kaynağına çakışmasız birleştir; eski model/ses uçlarını ve bağlarını kaldır | Başka kaynak, öğrenci, SEO, sınav veya yetki değişikliği üzerine yazılmaz; Git/hash kapıları atlanmaz |
| 3 | İncelenmiş temiz kaynakla mevcut `scripts/quick-publish.cjs deploy` akışını kullan | Eşleşen API/Web derlemesi, mevcut kaynak/kapasite kapıları, dosya yedeği, sağlık ve rollback kaydı korunur; commit/push/yayın ayrıca onaylanır |
| 4 | Yayın kabulünden sonra yalnız kimliği doğrulanmış eski API/Web ses/model dosyalarını özel karantinaya taşı | Standart aktarım eski dosyaları kendiliğinden temizlemez; bu yüzden kalan dosyalar envanterden tek tek değerlendirilir. Eski Next statik parçaları mevcut sınırlı statik geçmiş/rollback mekanizmasına bırakılır |
| 5 | Yalnız iptal edilen geliştirmelere ait runtime/model/kit dosyalarını onaylanan listeden temizle | Sağlam yazılı sürüm ve geri dönüş noktası kesinleşmeden kalıcı silme yok. Yedek ve kurtarma kayıtları kalıcı silme listesinin dışında tutulur |

**Envanterde doğrulanan sunucu adayları:** `/home/kurums22/kai-pilot/models/Qwen3-1.7B-Q4_K_M.gguf`, varsa diğer yalnız Qwen modelleri, `/home/kurums22/kai-pilot/runtime-b13368-6VBYQA`, kimliği doğrulanmış `written-…` kitleri ve bunlara özel pilot yapılandırmaları. Ayrıca `api/src`, `api/dist/src`, `api/lib`, `api/dist/lib` altındaki deneysel modüller; Web `app/lib/config` altındaki ses modülleri ve `public/voice-assets`, `public/voice-engine`, `public/voice-pcm-worklet.js`. Sunucu kaynağındaki karşılıkları da birlikte incelenir. Genel jokerli `rm`, sistem çapında uninstall veya genel `pkill` kullanılmaz.

`/home/kurums22/.ollama` varsa ortak kaynak kabul edilir; bu projeye özel olduğu doğrulanmadan temizlenmez. `/home/kurums22/kai-pilot` kökü bütünüyle silinmez: içindeki özel kaynak kopyaları, yayın öncesi yedekler ve kurtarma kanıtları ayrı tutulur.

**Korunanlar:** canlı veritabanı ve bütün migration dosyaları; `.env`, oturumlar, özel storage/yüklemeler ve üretim yedekleri; `release-backups`, Quick Publish/rollback, kaynak ve hash kapıları; mevcut öğrenci, sınav, PDF/OCR, kampüs ve diğer site özellikleri.

Salt okunur komut: `.manual-deploy/kai-retirement/cpanel-read-only-audit.sh`. Yalnız aday yol/boyut/sahiplik/hash metadatasını basar; yapılandırma içeriği ve sırları basmaz. Yeni model/servis/mimari veya maliyet oluşturulmadı. Nihai adaylar ve korumalar aşağıdadır. Hiçbir işlem henüz yayın veya kalıcı silme izni sayılmaz.

## Envanter sonucu ve kesin toplu onay kapsamı

Envanterdeki adaylar UID **1096** hesabına ait; sembolik bağlantı veya izleme uyarısı bildirilmedi. Listelenen **12 kaynak/çalışan dosyanın SHA-256 kimliği** arşivdeki karşılıklarıyla aynı. Dört ses klasörünün tamamında dosya sayısı, toplam boyut ve küçük dosya hash ağacı, **güncel Git yayınının `scripts/voice-distribution.json` manifesti** ve Git ile eşleşen `.gitignore` dosyalarıyla doğrulandı. İlk yerel arşiv farkı farklı `.gitignore` sürümünden ve canlıda bulunan dokuz ilave Vosk/Seda paket dosyasından kaynaklanıyor; bilinmeyen içerik olarak geçiştirilmedi.

**Büyük dosyaların içerik hashleri sunucuda henüz ölçülmedi.** Model çalıştırmadan, silme öncesinde tek akışta SHA-256 kimliği kontrol edilecek. Model/çıkarım/performans testi veya indirme tekrarlanmayacak. Bir dosya, sahiplik, bağlantı, kaynak commit veya beklenen içerikle uyuşmazsa bütün farklar birlikte raporlanacak ve uygulama/silme başlamayacak.

| Alan | Onay sonrası işlem |
|---|---|
| Git yayını | `f813791…` üzerine yalnız incelenmiş **30 eklenen/değişen metin kaynağı** ve **176 eski deneysel Git yolu** için ayrı commit/push. Yerel diğer commit edilmemiş çalışmalar korunur. Hazırlanmış ağaç commit değildir; henüz push yok. |
| Standart yayın | Temiz `main` ve onaylı commit ile mevcut Quick Publish. Eşleşen API/Web, kapasite/hash kapıları, `.env`, özel veriler, dosya yedeği, sağlık kontrolü ve rollback korunur. Migration/generate/install/model testi yapılmaz. |
| Ses varlıkları | `/home/kurums22/github-deploy/apps/web/public/{voice-assets,voice-engine}` ve `/home/kurums22/web/public/{voice-assets,voice-engine}`; iki `voice-pcm-worklet.js` ve listelenmiş eski ses modülleri, hash kontrolüyle kaldırılır. Kaynakta Git tarafından izlenen yollar onaylı commit üzerinden kaldırılır; kaynak ağacı elle kirletilmez. |
| Yerel model/runtime | `/home/kurums22/kai-pilot/models/Qwen3-1.7B-Q4_K_M.gguf`, `runtime-b13368-6VBYQA`, `kai-llama-b13368-glibc228-avx2.tar.gz` ve checksum dosyası. Yalnız aynı runtime'a ait doğrulanmış süreç varsa durdurulur; genel süreç kapatma yok. |
| Pilotlar | `written-0a5a536806fb`, `written-bb818755e85e`, `written-bf7cb807a50c`; `pilot-approval.json`, `qwen-controlled-pilot.sh`, `qwen-disabled.json`, `qwen-experimental.json`, `qwen-last-result.json`, `qwen-last-start.json`, `qwen-text-pilot-result.json`. Kitlerde yalnız bilinen operatör dosyaları kabul edilir. |
| Yerel kalıcı temizlik | Özel karantinadaki **8 doğrulanmış model/runtime kökü**, toplam **2683,46 MiB**. Kaynak kopyaları, kanıtlar ve geri dönüş yedekleri korunur; bilinen `.gguf`/`.onnx` model dosyaları bu listenin içindedir. |

Sunucudaki listelenmiş kapsam: **9 deneysel ağaç + 21 tekil dosya**, yaklaşık **1358,99 MiB**. Tüm mevcut ve henüz listelenmemiş eski uygulama dosyaları için yol/hash izin listesi uygulanır; bilinmeyen dosya veya ortak bağımlılık kaldırılmaz. Büyük dosya SHA kontrolü ve geri dönüş noktası doğrulanmadan kalıcı silme yok. Ollama kurulumu bu çıktı ile kanıtlanmadı; ortak/sistem kurulumu silinmez.

**Aynen korunacak altı pilot kurtarma klasörü:** `source-review-F3HKjE`, `text-source-Mcg4Kf`, `text-preflight-322a90f49cb4`, `text-preflight-3ffe680527f4`, `text-preflight-961889615daf`, `text-preflight-99fc55a0bb4c`. `kai-pilot` kökü topluca silinmez. `release-backups`, mevcut kaynak/yayın yedekleri, DB/migration, `.env`, özel dosyalar, diğer site ve öğrenci özellikleri silme kapsamı dışındadır.

Tam listeler: `.manual-deploy/kai-retirement/publication-plan.json`, `live-cleanup-plan.json`, `local-purge-plan.json`. Kimlik uzlaştırma kanıtı: `live-identity-review.json`. Standart Orb paketleme regresyonu ve eski canlı mikrofon/worker başlıklarını kaldıran **3 izin testi** ayrıca geçti. Başarılı API/Web ve önceki tarayıcı/model testleri kaynak kapsamı geçerli kaldıkça tekrarlanmadı; yalnız değişen Web başlıkları için son üretim derlemesi yenilendi.

**İstenen ayrı açık onaylar:** yalnız bu asistan düzeltmesinin commit/push edilmesi; standart canlı yayın; yukarıdaki kimliği doğrulanmış yerel ve sunucu deneysel dosyalarının yazılı yayın kabulü ve geri dönüş noktası sonrasında kalıcı temizlenmesi. Bu gereklilik kullanıcının işlem öncesi toplu gösterim talebinden ve `AGENTS.md` içindeki ayrı commit/push/deploy izni kuralından gelir.
