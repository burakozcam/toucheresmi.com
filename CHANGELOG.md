# KurumsalSınav — Değişiklik kaydı

## v2.1.0 — 22 Aralık 2026 (onaylı teknik kabul; yayın hazırlığı)

- Genel lise: açık FMT ve net kuralıyla değişken sınıf/test/soru/kitapçık değerlendirmesi, PDF ve Excel.
- YKS öğrencisi: mevcut hesap/kod, açık süreli grant, 3/5/10 gelişim, ders grafikleri, kazanımlar ve yetkili geçmiş karneleri. Çoklu kaynak kurum PDF/Excel raporlarında ayrı kurum/sınıf/kaynak kapsamları.
- Kesin öğrenci eşleştirme, TC/telefon minimizasyonu, gizlilik yazışmaları/kurum audit/paylaşım yönetimi. Gerçek veri imhası ve onaysız hukuk metni yayını yok.
- Google OIDC/PKCE ve güvenli açık hesap bağlama mevcut MFA ile hazır; gerçek sağlayıcı yapılandırması/kabulü tamamlanana kadar kapalı.
- Kontrollü ilk açılış depolama/oturum hataları, sınırlı public GET kurtarma ve iki build statik koruması. Canlı aralıklı hata nedeni ayrıca doğrulanmalı. Önceki SEO ve animasyonlar korunur.
- Üç eklemeli migration; eski54 aynı. Yeni npm/runtime bağımlılığı yok. Yerel723/723 kabul korunur; sürüm/yayın için yalnız etkilenen kontroller tekrarlanır.
- [Yayın hazırlığı ve kontroller](docs/v210-publish-preparation.md) · [cPanel sıralı komutları/rollback](docs/v210-cpanel-release.md).

## v2.0.2 — PDF araçları güvenlik düzeltmesi (yerel aday)

- Çıkış sonrası bildirim sağ üstte fixed, tema uyumlu yeşil onay toast'ına dönüştürüldü; 3,66 saniyede kaybolur ve navbar/sayfa yerleşimini değiştirmez. Oturum ve animasyon kodları korunur.
- Altı korumalı HTML/JS dosyası public ağacından sunucu dizinine taşındı; mevcut adreslerde her istekte gerçek API oturum/yetki kontrolü zorunlu.
- API erişimsizliği/bozuk yanıtında erişim reddi; öğrenci portalı ve kurum/bayi araç izinleri korunur.
- Quick Publish eski statik kopyaları aynı release yedeğine alıp kaldırır; rollback uyumludur. Hosting kaynak/yedek koruması ve mevcut HTTPS/Passenger ayarlarını koruma kapısı eklendi.
- Yeni migration veya bağımlılık yok; 54 migration, motorlar, animasyonlar ve SEO korunur. Canlı sitemap mevcut v201 betiğiyle 1343 URL doğrulandı; sıfır sayımı yeniden üretilemedi.
- Commit/push/deploy/canlı DB bağlantısı yapılmadı. [Sonuç raporu](docs/v202-release-report.md), [cPanel talimatı](docs/v202-cpanel-release.md).


## v2.0.1 — 18 Aralık 2026 (yayın adayı; henüz yayımlanmadı)

- Lise/YKS Excel yüklemesinde kontrollü kuyruk, zaman aşımı, güvenli tekrar, yayınevi eşleştirme ve sınırlı anonim tanılama.
- Kaydedilmiş lise taslaklarını yeniden dosya yüklemeden onaylı toplu yayın/kaldırma; halka açık katalog kabulü.
- Kurumsal Sınav marka metadatası, özgün rehberler, canonical/sitemap/noindex/gerçek 404-503 ve iç bağlantılar.
- Yeni migration veya bağımlılık yok; mevcut 54 migration, yıldız/SharedSky ve motorlar korunur. v2.1.0'ın karne ve diğer kalan aşamaları kapsam dışındadır; iptal edilmemiştir.
- Commit/push/canlı yayın yapılmadı. [Ara sürüm raporu](docs/v201-release-report.md).


## v1.7.5 — 12 Aralık 2026

- Merkezi açık/koyu tema tokenları, semantik işlem butonları, ayar switchleri, renkli bölüm/durum/boş ekran bileşenleri; mevcut sayfa, panel ve iframe yüzeylerine ortak uygulama.
- Kurum yönetimi kompakt liste ve bağımsız iletişim, giriş adresi, şifre, aktiflik ve 11 izin bölümü. Şifre düğmesi alanın yanında; alan içi Türkçe hata ve sıfırlama onayı. PATCH yalnız ilgili alanları gönderir; değişen izinleri mevcut transaction kilidinde birleştirir. Eski PUT ve MFA/oturum kuralları korunur.
- Kompakt iş kategorileri, veri temelli öğrenci koç yüzeyi, gerçek PDF motorundan yedi karne önizlemesi ve sınırlandırılmış seçim düzeni. İşlevsiz üst panel işlem düğmesi kaldırıldı; mevcut kurum bilgi düzenleyicisine hedefli geçiş.
- Öğrenci girişinde açık kullanıcı isteğiyle Konumumu Kullan; paylaşım bilgilendirmesi, BigDataCloud tarayıcı eşlemesi ve Türkiye idari alanlarına güvenilir eşleştirme. Belirsiz ilçede elle seçim; admin kurum formlarında gösterilmez.
- Public cache: atomik sahiplik, süreçler arasında sıralı ölü kilit kurtarma, PID yeniden kullanım kontrolü ve kapanmış HTTP yanıtının bekleme sonrası kilidi bırakması. Canlı sahip ve writer bariyeri korunur. Yayın ön kontrolü Linux/Python3 fcntl erişimi ister. Yeni npm bağımlılığı/migration yok; Aiven/48 zinciri korunur. [Kabul ve sınırlar](docs/v175-release-report.md) · [cPanel komutları](docs/v175-cpanel-release.md).

## v1.7.4 — 10–11 Aralık 2026 (yerel)

- Neon eki: ortak dosya cache/invalidation, büyük JSON liste projeksiyonları, avatarsız rutin auth/istek içi tekrar birleştirme ve görünür polling; aynı veriyle 120 yerel ölçümde tahmini Prisma sonuç baytı %84,51 azaldı. Gerçek Neon egress sonucu değildir. PG18 sentetik restore ve güvenlik regresyonları; yeni migration/bağımlılık yok. [Ayrıntılı rapor](docs/v174-neon-report.md).
- 11 Aralık ek düzenleme: sabit `@kurumsalsinav.com` giriş kimliği, benzersiz kurum adı önerisi, yöneticiyle şifresiz/pasif hazırlama; ayrı iletişim e-postası ve açık Şifre Oluştur/Sıfırla. Mevcut aktif girişler korunur.
- Kurum hesabı hazırlama, ilk şifre, 11 işlem izni, kurum ID'siyle sonuç/öğrenci/çıktı izolasyonu ve özel sınav/FMT; mevcut değerlendirme motoru korunur.
- Kalıcı hesap başına, SUPER_ADMIN için global tek oturum; DB kilidi, gerçek token iptali ve eski tarayıcı bildirimi.
- Gerçek durumlardan Yapılacak İşler, atomik sonuç serisi kaldırma, dosyada kalıcı yönetilebilir ana sayfa istatistikleri.
- Özgün logo, canlı rehber SVG'leri, sekiz aşamalı demo, role özel giriş, sıralı asistan yanıtı, ortak seçim düzeltmeleri ve PDF üst/alt işlemleri.
- Tam kurum kohortundan ders yüzdeleri; eksik ortalama, iptal sorular ve lacivert/kehribar taralı karne grafikleri.
- Dört eklemeli migration (44→48), yeni bağımlılık yok. Mevcut Quick Publish korunur; ayrı açık şema/Client hazırlama komutu ve başarılı cPanel işletim sırası belgelenir.
- Commit/push/canlı DB/yayın yapılmadı. Ayrıntılı kanıt, performans sınırları ve üretim backup/restore kapısı: [v1.7.4 raporu](docs/v174-release-report.md).

## v1.7.3 — 10 Aralık 2026 (yerel; canlıya gönderilmedi)

- Öğrenci numara/kod oturumuyla PDF araçlarına erişimdeki giriş döngüsü giderildi; mevcut rol/kurum/portal ve iframe kontrolleri korundu.
- Quick Deploy temiz main/commit, disk/Node/sürüm kapıları, eşzamanlı kilit, checksum kontrollü API/Web yedeği/geri dönüş ve otomatik JS/CSS/API/DB/Web doğrulamasıyla kısa komuta bağlandı. Gizli DB girişi desteklenir; otomatik migration/install yok.
- Normal hesap şifre alt sınırı 6, yönetici hesaplarında 15; ortak güçlü şifre göstergesi. Mevcut şifreler değişmez.
- Asistan/demoda noktasız sade zemin, ortak K simgesi, 820 px hizalama, tek kaydırma alanı, görünür composer, “Düşünüyor…” ve ağ zaman aşımı.
- Ortak 580 px HTML/text mail; isteğe bağlı yetişkin üye ileti tercihi, imzalı oturumsuz çıkış. Marketing gönderimi hukuki/İYS hazırlığına kadar kapalıdır.
- Önceki yarım görsel/ses araçları korundu; kaybolan PDF kartları, araç izin eşlemesi, ses blob CSP ve eski çıktı temizliği düzeltildi.
- Yeni migration/bağımlılık yok. Testler ve doğrulanmamış canlı/posta/hukuki maddeler: [v1.7.3 raporu](docs/v173-release-report.md).


- v1.7.1 stabilizasyonu `56b65a1` commit'iyle korundu; kaynak/API/Web/lockfile v1.7.2 olarak eşitlendi.
- Gerçek kullanıcı ve İstanbul saatine göre karşılama; ortak lacivert/mavi yüzey, büyüyen textarea, Enter/Shift+Enter, beklemeyi iptal, güvenli Markdown ve yanıt kopyalama. Mevcut API, yetkiler, sohbet geçmişi ve yeni sohbet davranışı korunur. Desteklenmeyen ek/model seçimi eklenmedi.
- Mevcut tek Öğrenci Asistanı tanıtımı ortak arayüzle yenilendi. İşaretli sentetik örnek; asistan API isteği yok, sonlu oynatma, görünürlükte duraklama, tekrar ve azaltılmış hareket desteği.
- Yeni bağımlılık/migration yok. Canlı CAPTCHA takip kodu açık; yayın, yedek, log erişimi ve geri dönüş kapıları [hazırlık planında](docs/v172-live-readiness.md). Canlı yayın yapılmadı. [Testler ve görseller](docs/v172-release-report.md).

# v1.7.0 — yön değişikliği: mevcut kampüs (yerel)

- Kullanıcı kararıyla yayımlanmamış `/biz-kimiz` ve özel kaynakları kaldırıldı; normal 404. Önceki kayıt tarihsel olarak korunur. Ana sayfa 1.6.9 görselleri/asistan/giriş korunur.
- Ortak 100×100 dünya; geniş yol döngüsü, meydanlar, duraklar/engeller/mini harita; kısıtlı heap A* ile rota, dağıtılmış NPC ve hayvanlar.
- Yumuşak 4×4 sürüş/teker/koltuk geçişi, güvenli bin/in, projekte F ipucu, kompakt dock ve kontrol/miks paneli. Gövde çarpışmaları, ağaç tepkisi ve mevcut yaprakların lastik/izle fiziksel etkileşimi.
- Kullanıcı MP3’ü kampüse kopyalandı; yalnız ses açma eyleminde yüklenir. Bağımsız müzik/efekt kanalları, sentetik harmonik motor ve malzeme foley’i, master/pause/gizli sekme/cleanup.
- Sürüm 1.7.0; yayın kapısı/önizleme yetkisi korunur. Yeni görüntü0/2; commit/push/merge/deploy/üretim DB yok. [Güncel teslim ve yerel önizleme](docs/v170-campus-update.md).

# v1.7.0 — Biz Kimiz sinematik deneyimi (yerel)

- Ayrı `/biz-kimiz`: tek mimari atölyede altı bölümlü doğal kaydırma/kamera; anonim optik, değerlendirme, Türkiye uçuşları, gerçek örnek karne/asistan, güven ve final.
- Gerçek hazırlığa bağlı K, yeniden deneme/context-loss, mobil ve altı bölümlü sade/reduced-motion/no-JS alternatif. Varsayılan sessiz, kullanıcı eylemiyle başlayan özgün filtrelenmiş-noise foley; seek/cooldown/visibility/cleanup.
- Ana sayfada küçük CSS/SVG çekim alanı bağlantısı; girişlerde prefetch kapalı. Final kampüs bağlantısı yalnız doğrulanan açık durumda. Mevcut kampüs ve 1.6.9 giriş/asistan/hero kodları korunur.
- Kök/API/Web/lockfile 1.7.0; yeni paket, migration veya sır yok. Hedefli Web/timeline/rota/ses kontrolleri, 4/5 çekim; ölçüm sınırları ve dinleme yapılmaması [kısa teslimde](docs/v170-release-report.md). Commit/push/deploy yok.

# v1.6.9 — Karne anlatımı ve ortak öğrenci asistanı (yerel)

- Sıra: hero → optikten karneye → asistan → veri güvenliği → kurum → yeni sınavlar. Lacivert/mavi ortak yüzey, ince mürekkep hover etkisi, daha geçirgen kaydırılmış menü; mevcut küçük Noel Baba ve kampüs yönetimi korunur.
- Gerçek karne layout içinde büyür; kaynak görseldeki kazanım/sıralama alanlarından sırayla çizilen oklar ve yazılan açıklamalar. Son sınav kapağı dahil eşit 3:4 kapaklar ve okunaklı kurum sahnesi.
- Gerçek asistan ve tanıtım ortak tasarım kullanır. Sabit mesaj kimlikleri, sıralı giriş/devam blokları, temizleme/oturum değişiminde iptal; son beş uygun sonuç ve 12 mesaj sınırı korunur.
- Erken başarı selamlaması kaldırıldı; canlı yetki kontrolü sırasında panel hazırlanır, selamlama kullanılabilir panelde kalır. Yönetici ve öğrencide İstanbul saatine/gününe göre karşılama.
- Ticari paylaşım yasağı teknik hizmetlerden ayrılarak açıklanır. YouTube metin bağlantısı korunur; güncel marka ölçü sınırı nedeniyle küçük logo eklenmedi.
- API/Web tip ve üretim build, 4 birim ve 9 hedefli tarayıcı grubu geçti. Yeni ekran görüntüsü 0; tek önce/sonra ölçümünde hız iyileşmesi kanıtlanmadı. Migration/yeni sır/paket, commit/push/canlı dağıtım yok. [Teslim ve ölçüm sınırları](docs/v169-release-report.md).

# v1.6.8 — Otomatik ana sayfa, kampüs yayını ve oturum açılışı (yerel)

- Aynı sürüm performans takibi: dış font CSS kritik yolu aynı fontların yerelleştirilmesiyle kaldırıldı. Kritik bayi erişimi account yanıtında, günlük kota arka planda; CAPTCHA/parola gönderimi ortak15sn bütçesinde. Canlı kök neden doğrulanmış sayılmaz. [Dar kabul](docs/v168-performance-followup.json).

- Beğenilen ilk hero korunur; alt bölümde üç kısa, otomatik, görünürlükte duran ürün anlatımı, cam yüzeyler, üç gerçek rehber, kompakt sözlük/footer ve küçük viewport Noel Baba bulunur.
- Bağımsız Kampüs Yayını süper yönetici ayarı: varsayılan kapalı, DB kalıcılığı/audit, oturumla önizleme, kapalı URL ve sitemap koruması. Additive migration: `20261207020000_v168_campus_publication`.
- Geri dönüş girişindeki yinelenen account isteği kaldırıldı; canlı doğrulama, gerekli bayi politikası, 4 saniye açıklaması, 15 saniye zaman aşımı ve gerçek tekrar deneme. Parola/MFA ve tek kullanımlık geçici giriş sınırları korunur.
- Belge/görsel araçları ortak SVG ikonları, yayınevinin kayıtlı açıklaması ve bağlama uygun alt metinler. Gerçek araç motorları korunur.
- Doğrulama, ölçümler ve iki görüntü: [yerel teslim](docs/v168-release-report.md). Commit/push/canlı dağıtım yok.

# v1.6.7 — Bayi şifre kurtarma ve markalı e-postalar (yerel)

- Süreli/tek kullanımlık kodla bayi kurtarma; MFA korunur, şifre değişiminde oturum ve cihazlar iptal edilir.
- Süper admin için kurtarma kodu ve tek kullanımlık geçici şifre gönderimi; filtreli işlem takibi.
- Ortak SMTP servisi, HTML/düz metin şablonları ve CID marka logosu.
- Ana sayfada çapraz şeffaf K ve boyuta uygun örnek karne görseli.
- Additive migration: `20261207010000_v167_password_operations`. Üretime uygulanmadı.

# v1.6.6 · 2026-12-06 · yerel uygulama

- Giriş/MFA geçişinin temel stilleri ortak yüklemeye taşındı; SVG varsayılan ölçüleri, mobil sarma ve doğrulanmış selam panel CSS’sinden bağımsız hale geldi.
- Ana sayfada seçilebilir TXT→FMT→sınav→karne, örnek asistan/konu/haftalık plan, modül akışları, güvenlik, PDF ve isteğe bağlı açık uçlu tarama demoları. Kullanıcı seçimi otomatik tanıtımı durdurur; görünüm altındaki modüller ihtiyaçla yüklenir.
- `/kampus`: geniş kare harita, sıralı dört görev, mavi üstü açık 4×4, nitro/zıplama/far/sinyal, 10 bağımsız NPC, yakın konuşma, hayvan kaçınması, mini harita ve erişilebilir metin alternatifi. Ana sayfa gerçek yeni sekme bağlantısı kullanır.
- FMT/BLDM dosya bırakma, aynı ekranda isteğe bağlı ve kodlamaya duyarlı TXT önizlemesi; kaynak baytları ve yerleşime bağlı test kanıtı korunur.
- 42 kavramlık Türkçe sınav sözlüğü; mevcut blog akışında 10 tam, özgün ve kaynaklı rehber, gerçek kelime sayısıyla okuma süresi, içindekiler ve makale gövdesine bağlı ilerleme. İsteğe bağlı içerik aktarımı tekrar çalıştırılabilir; mevcut kayıtları ezmez.
- Kök/API/Web/lockfile/statik etiket 1.6.6. Bağımlılık ve şema değişikliği yok. Commit/push, üretim veritabanı işlemi ve canlı dağıtım yapılmadı. Kabul ve sınırlar: [v1.6.6 raporu](docs/v166-release-report.md).

# v1.6.5 · 2026-12-06 · yerel uygulama

- Sıralı yayınevi/sınav/belge kataloğu, ilk HTML araması, bağımsız ana sayfa bölümleri ve kısa anonim önbellek; oturuma bağlı TXT listesi ve görünür sekmede birleştirilmiş yetki yenilemesi.
- Özgün TXT adı ve baytlarıyla yetkili indirme; FMT Merkezi, alan seçmeli TXT testi ve ayrı doğrulama durumları.
- Kurum/dönem/metin numarasıyla e-Sınav öğrenci eşleştirmesi; korunmuş portal ve hesap erişimleri, çelişki incelemesi, yinelenmeyen aktarım ve tarihli atama/PDF paylaşımı.
- Kompakt öğrenci asistanı ve karne seçimi, ortak kişisel veri içermeyen konu videosu araması, mevcut üç oyun; lacivert öğrenci/taralı turkuaz kurum karşılaştırması.
- Gerçek Gelen Kutusu, açık dönem/toplam etiketleri, kaynaklı 20 söz, İstanbul tarihli duyurular ve canlı önizleme; doğrulanmış adla giriş geçişi.
- Kısaltılmış ana sayfa, tek Dosyadan Karneye gösterimi, veri akışı açıklaması, güvenlik sayfası ve sabit Noel Baba müzik vagonu.
- İki yeni migration yalnız atılabilir yerel DB'de uygulandı. Canlı dağıtım yapılmadı. Kabul kanıtları ve sınırlamalar: [v1.6.5 raporu](docs/v165-release-report.md).

# v1.6.3 · 2026-12-01 · yerel teslim

- Öğrenci panelinde güvenilir sınav sınıfı, taşmayan öğrenci başlığı ve sade Ana Sayfa / Sınavlarım / Oyunlar menüsü. Karne, PDF ve sınav bazlı eksik kazanım/video eylemleri tek sınav akışında; geçerli oturum korunur.
- Asistan kartı sınırlı yükseklikte; yalnız sohbet geçmişi kayar, yeni yanıt okuma konumunu zorla değiştirmez. Beş renkli örnek, 100 soruluk erişilebilir seçici ve soru girişine odak dönüşü.
- 100 örnek için tek tablo eşleştirmesi, tek sınavla çalışma/kazanım önerisi, bağlamlı ders/sınav takibi ve kişisel veriye göre bugün/yarın hava tahmini. Tahmin yalnız kullanıcı istediğinde Open-Meteo üzerinden sunucu tarafında alınır; konum olmayan oturum il/ilçe sorar.
- Doğrulanmış kazanım videosu yoksa rastgele arama/oynatıcı gösterilmez. Ortak giriş geçişi doğrulanmış kullanıcı adı ve yerel saate göre selam verir. Noel Baba masaüstünde mevcut yürüyüş döngüsü sırasında fareyi küçük açıyla izler; mobil, arka plan ve azaltılmış harekette durur.
- Kök/Web/API/lockfile ve statik sürüm etiketi v1.6.3. Yeni şema/migration veya bağımlılık yok. Yerel kontroller ve yayın öncesi koşullar: [v1.6.3 teslim raporu](docs/v163-release-report.md).

# v1.6.2 · 2026-12-01 · yerel teslim

- Herkese açık ana sayfada SVG Noel Baba ve hediye arabası; birlikte sağa/sola yürüyüş, ara sıra el sallama ve masaüstünde kısa selamlama. Mobilde kompakt boyut, açık çerez/yardım kontrolleri ve yalnız düğmelerde tıklama alanı.
- Her seferinde 6–7 farklı uçuş ve rüzgâr izi; yalnız Noel Baba tıklamasıyla tek, sınırlı havai fişek gösterisi. Azaltılmış harekette sabit karakter, arka planda durdurma ve efekt temizliği.
- Kullanıcı tıklamasıyla başlayan, ikinci tıklamada duran, tekrarsız 38 saniyelik müzik; gerçek oynatıma bağlı notalar ve oturum boyunca kapatma. Ses ilk yüklemede indirilmez.
- Kök/Web/API/lockfile ve mevcut sürüm gösterimleri doğrudan v1.6.2’ye eşlendi. Yeni bağımlılık, Sharp işlemi veya migration yok. Kontroller ve ses lisansının doğrulanmasına ilişkin yayın adımı: [v1.6.2 teslim raporu](docs/v162-release-report.md).

# v1.6.0 · 2026-12-01 · yerel teslim

- Ortak öğrenci asistanında kişisel, oturumda tekrarlanmayan yazı animasyonu; hareket tercihine duyarlı mor/mavi/turkuaz kart ve hızlı sorular. Son yayımlanmış sınavın yalnız yanlış soruları, gerçek kitapçık numarası ve kazanımla listelenir. Özel veri içermeyen YouTube araması; tıklamayla açılan resmî oynatıcı altyapısı. Üretim video kataloğu boş, gömme dış bildirim tamamlanana kadar varsayılan kapalıdır.
- PDF Metnini Düzenle: desteklenen metin/fontlarda yalnız seçili sayfa ve tekil metin gösterimi içerik akışından değiştirilir; eski metni örtme yok. Türkçe, anlık önizleme, 20 işleme kadar geri alma ve ayrı çıktı; desteklenmeyen seçimler açıkça reddedilir.
- Metne Göre Böl’de dosya satırında turuncu Metin Seç / PDF’yi Böl ve gömülü önizlemede sabit ana eylem. Mevcut OCR, sonuç kontrolü ve ZIP indirme korunur.
- Mevcut hesaplarda isteğe bağlı TOTP 2FA, kurtarma kodu yenileme ve güvenli kapatma; mevcut Süper Admin zorunluluğu korunur. Numara/kod öğrenci portalı ayrı kalır.
- Bayi yönetiminde üç sekme, ayrı menü/araç izinleri, gruplar, arama ve menü önizlemesi. Güncel izinler korumalı API ve gömülü araç girişinde uygulanır. PDF araçları hesapla yetkilendirilir; yeni middleware yayın paketine dahildir.
- Açık seçimle Tablolu Karne · Siyah-Beyaz; varsayılan Kazanımlı Karne korunur. Önizleme, PDF ve öğrenci bazlı ZIP aynı seçimi kullanır. Mevcut toplu ölçme görünürlüğü doğrulandı.
- Yeni additive migration: `20261201030000_v160_dealer_capabilities`. Yeni npm/Python bağımlılığı yok. Kabul ve yayın öncesi dış adımlar: [v1.6.0 teslim raporu](docs/v160-release-report.md).

# v1.5.9 · 2026-12-01 · yerel teslim

- Kurumlar listesinde öğrenci numarası (varsayılan) / erişim koduyla giriş seçeneği ve doğrudan kod yönetimi; sonraki TXT okumalarında admin tercihi korunur.
- Numarayla paylaşımı açık kurumlarda tekil öğrenci eşleşmesine bağlı süreli panel erişimi; karne, PDF, analiz ve asistan aynı oturumda kod istemeden çalışır. Mevcut kodla doğrudan giriş korunur. Kurum/yıl ve yayın koşulları her istekte yeniden denetlenir.
- Oyun izinleri kişisel karne yetkisinden ayrıldı; kurumun izinli oyunları ve kapatılmış yıl kısıtları korunur.
- İl/ilçe/kurum listeleri veri güncellenirken açık durumu ve odağı koruyan denetimli seçicilere taşındı. Bağımlı seçimler olay anında temizlenir; eski yanıtlar elenir, yükleme durumunun alanı sabittir.
- Mevcut izinli kayıttan öğrenci adı, yukarı alınan asistan ve en yeni üç kısa duyuru. Sonuç/cevap anahtarı/sınav türleri renk ve ikonla ayrılır; karne düğmesi ilgili sınavı yeniden yetkilendirip doğrudan açar.
- Gerçek kişi kimliğinin yalnız numarayla kanıtlanamaması ve eski canlı seçici sorununun yerelde tekrarlanamaması dahil doğrulama sınırları [v1.5.9 teslim raporunda](docs/v159-release-report.md). Yeni migration veya canlı yayın işlemi yoktur.

# v1.5.8 · 2026-12-01 · yerel teslim

- Sınav listesinde bağımsız toplu “Ölçme Değerlendirme’de Göster” işlemi; güncel sınav bilgilerini koruyan dar kapsamlı kayıt, satır bazında hata ve destek kodu, güncellenen/zaten görünür/başarısız sayıları.
- Renkli öğrenci girişi, iki ayrı numara/kod formu ve veriye bağlı Matrix geçişi. Numarayla sorgu kişisel oturum üretmeden ortak panelin Ana Sayfa’sına açılır.
- Aynı panelde kurum/öğrenci/yıl doğrulamalı kişisel kodla devam, bekleyen soruya ve karne bölümüne dönüş; öğrenci hesabı ve veli girişi korunur.
- Renkli karne özetleri, ders kartları, net grafikleri, açılabilir kazanımlar ve mevcut PDF indirme. Puanı hesaplanmayan sınavlar açıkça belirtilir.
- Görünür Öğrenci Asistanı, yazılan karşılama, hızlı sorular, Türkçe ifade çeşitleri ve bağlamlı takip; yanıtlar mevcut yetkili sonuçlardan üretilir. Ana sayfa tanıtım demosu ayrıdır.
- Testler, görseller ve doğrulama sınırları [v1.5.8 teslim raporunda](docs/v158-release-report.md). Yeni migration ve canlı yayın işlemi yoktur.

# v1.5.7 · 2026-11-30 · yerel teslim

- Toplu dosyalarda yükleme sırasını koruyan # sütunu, gerçek eksik katsayı sayısı ve iki ayrı işlem: uygun dosyalara LGS referans katsayıları; kalan eksiklere dosya başına 500 puan tamamlama.
- Mevcut katsayılar korunur. Profil seçimi, otomatik 500, manuel hesap ve katsayısız devam Gelişmiş Ayarlar altında; katsayı tamamlandı / kayda hazır ayrımı ve satır numaralı kayıt engelleri görünür.
- Ana sayfadaki 12 demoda ortak çerçeve, renkli üst çubuk ve yalnız kartı saran hafif fon; açık/koyu tema ve mobil düzen korundu.
- Yerel kabul kanıtları ve değişen dosyalar [v1.5.7 teslim raporunda](docs/v157-release-report.md).

# v1.5.6 · 2026-11-30 · yerel teslim

- Ana sayfada Türkçe sıralı yayınevi logoları: masaüstünde 6×2, tablette 4×3, telefonda 2×4; aynı yerde tümünü/daha az göster ve doğrudan yayınevi bağlantıları.
- Logo kartlarında gerçek dosya kontrolü ve görsel yükleme hatasında otomatik dışlama; her yayınevi sayfasında yayınevi adına özel başlıklı iletişim formu ve sayfa içi konu seçimi.
- Kalıcı yayınevi URL’leri, yayınevine özel SEO ve sitemap, gerçek yayımlanmış cevap anahtarları, iki hazır iletişim konusu ve temsili Türkiye geneli değerlendirme demosu eklendi.
- Ad veya logo değişiminde URL korunur. Yeni slug migration’ı eski kayıtlarla yalnız yerel şemada doğrulandı. Yayımlanmamış v1.5.5 çalışmaları korundu.
- Kabul, değişen dosyalar ve yayın öncesi adımlar [v1.5.6 teslim raporunda](docs/v156-release-report.md).

# v1.5.5 · 2026-11-30 · yerel teslim

- Yeni kurumda yıl ayarı gerektirmeden TXT kaydından otomatik portal ve yayımlanmış numara özeti; kodlu kurum ve kapatılmış yıl tercihlerinin korunması.
- Karışık toplu yüklemede tek eksik katsayı işlemiyle uygun LGS profili ve isteğe bağlı 500 puan tamamlama; mevcut katsayı ve başlangıç puanlarının korunması.
- Sekiz dashboard kartında İstanbul dönem/toplam gösterimi ve gerçek bekleme geçişleri; üç sütunlu Sonuç Alma, şube kapsamlı PDF/Excel.
- Beş alt demoda ortak renkli, dönüşümlü düzen ve panel oturum ekranında azaltılmış harekete duyarlı Matrix satırı.
- Yerel kabul, migration ve sınırlar [v1.5.5 teslim raporunda](docs/v155-release-report.md).

# v1.5.4 · 2026-11-30 · yerel teslim

- Gerçek sonuç kaydında kurum ve akademik yıl kapsamında öğrenci portalı ve sonuç bağlantıları otomatik hazırlanır. Kodlar yalnız eksikler için üretilir. Yenileme, erişim kapatma ve yılı kapatma ayrı işlemlerdir.
- Öğrenci portalına sol menü, mobil menü, ana ekranda asistan, sonuçlar, karneler ve izinli oyunların sonradan yüklenmesi eklendi.
- Görünür LGS referans profili, 500 puana göre katsayı hesabı, üzerine yazma önizlemesi ve toplu eksik katsayı düğmesi eklendi.
- Alt iki demo renkli çerçeve ve tema uyumlu vurgularla tamamlandı.
- Yerel kabul, migration ve yayın adımları [v1.5.4 teslim raporunda](docs/v154-release-report.md).

# v1.5.3 · 2026-11-29 · yerel teslim

- Toplu dosyada otomatik uygun katsayı profili, seçili dosyalara katsayısız devam onayı ve açıklayıcı durum sayaçları eklendi. 63 gerçek Excel kaydı, bozuk dosya, yanıt kesilmesi ve yeniden deneme doğrulandı.
- Sınavlar’dan değerlendirmeye geçiş panel içinde doğru sınavı seçiyor.
- Süper Admin’e kalıcı özel Notlar ve mevcut verileri kullanan açılış dashboard’u eklendi.
- Demo renkleri, kaynak el yazısı PNG’si, PDF araç yazıları ve kaynaklı özlü sözler tamamlandı.
- AdminNote migration’ı iki yerel şemada uygulandı. API/Web üretim derlemeleri ve 339 test geçti. Ayrıntılar [v1.5.3 teslim raporunda](docs/v153-release-report.md).

# v1.5.0 · 2026-11-28 · yerel doğrulama

- Ana sayfa açılış katmanı ve girişteki sabit bekleme kaldırıldı; numarayla sonuç sorgusunda önce eşleşen sınavlar seçilir.
- 63 dosyalık toplu ekleme, iki yayını birlikte açma, satır istisnaları, tek profil isteği, ilerleme ve tahmini süre doğrulandı.
- Sınıf/sınav türüne uygun genel katsayı profili desteği ve tekrarsız uyarılar eklendi.
- E-Sınavda aynı ekrandan kurum oluşturma, kısa giriş e-postası ve 9 karakterli rastgele geçici şifre; mevcut hesapların korunması.
- Dijital sonuç kodu otomatik indekslenir. SEO URL’leri korunur; sınava özel HTML/kitapçıklar ve tek sorguyla güncel site haritası sağlanır.
- Tema uyumlu kart/bölüm hareketleri, mobil kaydırma ve azaltılmış hareket kabulü tamamlandı.
- 335 test geçti. Önce/sonra süreleri, gerçek tarayıcı kabulü, canlı salt okunur SEO ve Search Console erişim sınırı: [v1.5.0 raporu](docs/v150-release-report.md). Canlı dağıtım yapılmadı.

# v1.4.9 · 2026-11-27 · yerel geliştirme

- Öğrenci numarası paylaşımı kurum adıyla açık/kapalı gösterilir; kapalı kurumdan kod/hesap girişine geçilir. 16 ve 24 karakterli kodların ayrı yetkileri korunur. Canlı giriş arızası bu yerel çalışmayla çözülmüş sayılmadı.
- Eski toplu elle hazırlama / daha sonra anahtar ekleme sekmeleri kaldırıldı. Toplu dosyada varsayılan yeni sınav, sıra kontrollü önizleme, dosyadan yayınevi/sınıf önerisi, aynı Excel’den kazanım, satır bazlı bağımsız yayın ve yalnız eksik katsayıları tamamlama eklendi. Kaydı kesilen yanıtlar işlem makbuzuyla doğrulanır.
- E-Sınav: Excel öğrenci listesi, mevcut hesapları koruma, yalnız bir kez gösterilen ilk giriş şifreleri, özel gruplar, süreli/süresiz atama, otomatik cevap kaydı, sunucu süresi ve tekrara dayanıklı teslim. Mevcut puanlama/karne/analiz kullanılır; sonuç ayrıca yönetici tarafından yayımlanır.
- Özel PDF’ler mevcut ManagedFile depolamasında saklanır; öğrenci bazlı izin, indirme ve erişim iptali sunucuda doğrulanır. İletilen URL oturum yerine geçmez.
- Öğrenci paneline Sınavlarım, Sonuçlarım, Analizim ve Dosyalarım eklendi. Kişisel kodun E-Sınav hesabına bağlanması kurum yöneticisinin açık seçimini gerektirir.
- Asistanda son/önceki sınav önceliği, yazım önerileri, çoklu ölçü, karşılaştırma farkı, veriyle desteklenen konu önerileri ve salt okunur sınav/dosya durumları geliştirildi.
- Kullanıcının HTML kaynağındaki K maskotu bileşene uyarlandı; ana sayfa asistanı Duyurular altına taşındı, yalnız ana sayfaya iletişim kısayolu eklendi. Özgün statik marka logoları korundu; panel alt bilgisinin kontrastı/bayrak boyutu düzeltildi.
- Ek kabul: gerçek Chromium ile 320/390/1440 px’de 24/24 arayüz kontrolü geçti. 320 px kurum seçici taşması ve kısa sayfa alt bilgi yüksekliği düzeltildi. Kanıt ve stage listesi: `docs/v149-browser-acceptance.md`.
- Yeni additive migration: `20261127010000_v149_digital_exams`. Yeni bağımlılık yok. Commit/push/canlı dağıtım/Neon işlemi yapılmadı. Testler, tarayıcı aracı erişim sınırı ve manuel yayın: `docs/v149-release-report.md`.

# v1.4.8 · 2026-11-26 · yerel geliştirme ve kabul

- Öğrenci numarası sorgusu, kurumun açık paylaşım izniyle yalnız yayımlanmış sonuç özetini aynı ekranda gösterir; kişisel oturum oluşturmaz. Yeni kurum paylaşım alanı varsayılan kapalıdır.
- Tek öğrenci kod alanı 16 karakterli sınav kodunu mevcut doğrulama/kapsamıyla, 24 karakterli kişisel kodu kişisel oturumuyla açar. Kodun harfleri korunur, uç boşlukları temizlenir.
- Öğrenci Erişim Kodları: numarayla sonuç arama, açık seçim/onay adımı, kodlu öğrenci sayısı açıklaması, istek durumları, tek öğrenci yenileme ve kurum/yıl bilgili Excel/PDF yenileme onayı.
- Değerlendirme tamamlanma penceresi yalnız gerçek uyarıları ve pozitif tanılama sayaçlarını gösterir; sıfır sayaçlar uyarı oluşturmaz.
- Açık uçlu demo: yerel el yazısı çözüm görseli, soru/cevap ayrımı, eşzamanlı tarama/metin ve 3+3+4 puan; kısa akış ve okunabilir hata yedeği. Asistan: sabit alanda tek sahne, hızlı yazma ve küçük veri kartları.
- Panel alt bilgisi: marka + oranı korunan Türk bayrağı, otomatik sürüm rozeti ve yalnız panelde “2026 - 2027”. Ana sayfada blog altı ve footer geçişi yaklaşık yarıya indirildi.
- Mevcut sitemap’e kanonik `/calisma-plani` eklendi. Dinamik API kesintisinde temel sayfalar korunur.
- Yeni migration: `20261126120000_public_number_lookup`; yeni bağımlılık yok. GitHub → cPanel akışı korundu; canlı işlem/dağıtım yapılmadı. Kabul ve yayın notları: `docs/v148-release-report.md`.

# v1.4.7 · 2026-11-26 · yerel geliştirme

- Öğrenci giriş kartı; yalnız kişisel kodla giriş, düzeltilmiş il/ilçe kurum listesi ve numara sorgusunda güvenli kod/hesapla devam etme.
- Sonuç, karne ve Öğrenci Asistanı erişimi; iki öğrenci ve veli hesabı arasında yetki izolasyonu.
- Aynı sınava yeni öğrenci ekleme, son geçerli cevapları uygulama, aynı cevap tekrarında sonuç sürümünü kullanma; eklenen/güncellenen/değişmeyen sayıları ve güvenli hata tanılaması.
- Mobil SVG kontrol simgeleri; açık uçlu değerlendirme ve Öğrenci Asistanı tanıtımları; gerçek el yazısı fotoğrafının taramayla basılı denklemlere dönüşmesi.

Yeni migration veya bağımlılık yok. Bildirilen canlı değerlendirme HTTP 500'ünün kök nedeni yerelde doğrulanmadı. [Doğrulama ve açık noktalar](docs/mobile-menu-fix.md). Commit/push/canlı dağıtım yapılmadı.

# v1.4.6 · 2026-11-24 · yerel geliştirme

1. Koyu panel kenar çubuğunda iki temada özgün renkli, kesilmeyen logo.
2. Araçlar ana/alt menülerinde benzersiz ve yetki kapsamındaki okunmamış bildirim sayıları.
3. Sunucuda doğrulanmış kullanıcı türü rozeti.
4. Özel görselli destek talepleri, durum/yanıt geçmişi, okunmamış rozetleri ve Süper Admin gelen kutusu.
5. Tek zeminli kilit/örnek Şifreniz oturum kontrolü; hızlı giriş geciktirilmez.
6. Yalnız ana sayfada lacivert marka kapanışı.
7. Süreli/sınırlı Geçici Üyeler; hash'li kod, ayrı tek kullanımlık link anahtarı, kapsam duvarı, iptal/süre kontrolü ve kullanıcı tarafından gönderilen WhatsApp mesajı.

**Migration gerekir:** `20261124180000_v146_support_temporary`. Operatör migration ve canlı Prisma Client üretimini quick-deploy'dan **önce** yapmalıdır. [Manuel yayın](docs/v146-manual-deployment.md), [testler ve sınırlar](docs/v146-release-report.md). Commit/push/canlı işlem yapılmadı; bağımlılık güncellemesi yok.

# v1.4.5 · 2026-11-24 · yerel geliştirme

### 1. Ana sayfadan çalışma planına geçiş

Ana sayfanın ortasına renkli takvim animasyonu ve giriş gerektirmeyen `/calisma-plani` bağlantısı eklendi.

### 2. Seviyeye uygun etkinlikler

İlkokul, Ortaokul, Lise ve Özel seçimi; renkli/simgeli ders ve yaşam kartları, özel ad/renk/simge seçimi eklendi.

### 3. Haftalık planlama ve tarayıcı kaydı

30 dakikalık Pazartesi–Pazar takvimi, değiştirilebilir görünür saatler, sürükleme/taşıma/süre/düzenleme/silme, çakışma koruması, mobil gün sekmeleri ve yerel otomatik kayıt eklendi.

### 4. İndirilebilir plan

Tarayıcıda yatay A4 PDF, JPG ve gerçek düzenlenebilir `.xlsx` üretimi; Türkçe, uzun ad ve dolu hafta kontrolleri eklendi. Mevcut yerel kütüphaneler kullanılır.

### 5. Manuel yayın ve sürüm doğrulaması

Başarılı build sonrasında eski Next route cache geri alınabilir özel dizine ayrılır. `verify:release` canlı API sürümünü, `/panel` HTML'sindeki manifest JS adını ve gerçek JS içeriğini HTTP üzerinden doğrular. [Manuel yayın sırası ve dört aşamalı NPROC kaydı](docs/v145-manual-deployment.md) eklendi. Sürümler 1.4.5; bağımlılık yükseltmesi ve canlı işlem yok.

### 6. Sol menüyü sadeleştirme

Tek parça koyu kenar çubuğu, hizalı ikonlar, kompakt ve tam genişlikte tıklanabilir satırlar. Bulunulan ana bölüm yeşil, aktif alt ekran mavi kalır; başka bir menüyü açmak aktif bölümü değiştirmez. Hareket ettirmeyen hover/odak, hızlı kademeli açılış/kapanış ve azaltılmış hareket desteği korunur. Panel içerik alanı ve mevcut yetkiler korunur.

# v1.4.2 · 2026-11-23 · yerel geliştirme, READY FOR STAGING

- Ana sayfa açıklaması/sırası, daha geniş mevcut animasyonlar; yapay başlık ve üst renk seçici kaldırıldı. İşaretli renk bölgesinin referansı yok; bu madde kısmen açık.
- Açılır kategori menüsü, URL/geçmiş ve kaydedilmemiş değişiklik uyarıları; yayınevi sınav kartları ve sınav → kurum → rapor alanı.
- Tek FMT yönetim/paylaşım alanı, eski bağlantı uyumu, belirgin dönüştürücü/paylaşım/PDF kartları ve ortak soldan işlem hizası.
- Mevcut Son Giriş alanının atomik kaydı ve Türkiye saatiyle kullanıcı listesinde gösterimi.
- URL'ye token koymadan aynı sekmede bayi portalına tam yetkili geçiş; gerçek aktör/bayi denetimi, imzalı bayi kapsamı ve asıl oturuma dönüş.
- 312 birim/regresyon, 21 yeni HTTP, 22 güvenlik, 19 öğrenci/analiz ve 25 Chromium kontrolü geçti. Yeni migration/bağımlılık veya canlı işlem yok. Ayrıntılar ve açıklar: [v142 raporu](docs/v142-release-report.md).

# v1.4.1 · 2026-11-22 · yerel geliştirme, BLOCKED

- Öğrenciye özel deterministik Türkçe asistan; ortak Analizim, kanıta dayalı kazanım haritası, hafif rekor/gelişim karşılaması ve ihtiyatlı uyarılar. Hesap ve kişisel kodla giriş; harici LLM yok.
- Yetkili anonim genel analiz, soru kalite ölçüleri/PDF, gerekçeli inceleme ve okul çalışma önerileri. Küçük grup ve kurum kapsamı korumaları.
- İki sayfalık cevap/kazanım yerleşimi, kompakt cevap kayıtları, yayınevi arama/modal, FMT önerileri, sade paylaşım ve Mola Alanı.
- Mevcut ana sayfa sahneleri ve yardım oynatma geliştirildi. Salt okunur tarama, gerçek localhost yetki testleri ve güvenli 403 inceleme belgesi eklendi.
- Yeni bağımlılık/migration veya canlı işlem yok. Sürüm tam READY değildir: güvenlik uyarıları ve açık kabul maddeleri [v141 raporunda](docs/v141-release-report.md).

# v1.4.0 · 2026-11-20 · yerel geliştirme, üretim kabulü açık

- Duyuru kayıt geri bildirimi ve tekrar kilidi, 30 belgeli geçmiş sürüm/RC için sayımlı idempotent arşiv aktarımı.
- Kaynak metadata'sından benzersiz rehber işlevleri, varsayılan lazy animasyon, güvenli tur, birleşik 11 PDF kartı ve mobil Yardım/çerez hizası.
- Ortak kompakt FMT listesi/gerçek filtreler, cevap anahtarı filtreleri, hizalama/login/çıkış düzeni, on çift renkli palet.
- Gerçek SQL yayınevi sayfalaması, bölüm/çalışma alanı code splitting, kararlı açıklama şeritleri.
- Mevcut optik editörde cevap baloncukları, seçenek/kitapçık görünümü, değişmez soru yapısı şablonları, semantik Excel aktarımı ve açık FMT kapasite kontrolü.
- Korunan anahtar revizyonları, gerçek değişiklik özeti/ONAYLA, eski sonuç durumu ve mevcut motorla kapsamı atomik yeniden değerlendirme.
- Merkezi dışa aktarım, SHA manifestli özgün arşivler; arşiv/hash/saklama doğrulamalı ayrı audit temizliği. Normal gezinme kalıcı denetim üretmez.
- Yedekleme ve Sürüm Kurtarma Merkezi yalnız menü/hazırlık sayfasıdır; otomatik yedekleme/geri yükleme eklenmedi.
- Yeni eklemeli migration yalnız izole test DB'sinde doğrulandı. Canlı migration/yayın/deploy/commit/push yapılmadı. Kabul kapsamı, eksikler ve test PDF yan etkisi: [v1.4.0 raporu](docs/v140-release-report.md).

# v1.3.9 · 2026-11-19 · yerel çalışma, kabul açık

- Ana sayfanın bütün tanıtımları denetlendi: gerçek tek sınav kazanım analizi, kapasite sayacı olmadan toplu raporlama, 12 işlevsel alan; duyuru/paylaşım yaşam döngüsü ve kompakt birleşik PDF merkezi önizlemesi. Kilit/bayrak korunur; bütün yardımın eksiksizliği veya canlı hız garantisi iddia edilmez.

- Duyuru merkezi, hedefleme/yayın yaşam döngüsü, cevap anahtarı otomasyonu ve yönetici onaylı geçmiş sürüm içe aktarımı.
- Zamanlanmış FMT/cevap anahtarı PDF paylaşımları ve kategori bazlı sayfalı bağlantı yönetimi.
- Öğrenci başına ayrı PDF ZIP için tek istek/ortak hazırlık, özel geçici dosya ve doğrulanan ilerleme akışı.
- Birleşik PDF ve Belge Araçları merkezi, yalnız panel ana sayfasında karşılama, ayarlanabilir menü ve üç yeni tanıtım sahnesi.
- Ortak yardım/animasyon/tur altyapısı ve 709 kontrol şablonu envanteri. **Bütün kontrollerin ayrıntılı yardım kabulü tamamlanmadı.**
- Kesinti sonrası 278/278 regresyon, 20 yerel HTTP grubu, 8 Chromium grubu, Prisma validate ve API/Web build başarılı. Açık ölçüm/kapsam maddeleri: `docs/v139-release-report.md`.
- Yeni eklemeli migration hazır; canlı DB/deploy/commit/push işlemi yapılmadı. Sürüm canlıya hazır olarak işaretlenmez.

# KurumsalSınav değişiklik günlüğü

## v1.3.8 — 18 Kasım 2026 (yerel geliştirme ve kabul)

- İlk ziyarette aydınlık tema; kaydedilmiş koyu tercihi boyama öncesinde koruyan tema açılışı. Daha okunaklı yardımcı metin/TXT listesi, kompakt karşılama/rapor ayarları ve aynı hizada PDF araç çubuğu.
- İşlem anlamına göre menü ikon/aktif çizgi renkleri; Sınav Verilerini Düzenle ve FMT Dönüştürücü yeni gruplarında, ayrı Paylaşım Yönetimi.
- FMT Paylaş ve İndir ortak ekranı; eski bölüm/link/API uyumluluğu. İçerik/yerleşim/durum/kapsam doğrulamalı sunum tekilleştirmesi; referans veya kayıt silme yok. Tekli/toplu kayıt yollarında ortak kilit ve tekrar kontrolü.
- Temaya bağlı PDF araçları/tarama, yerel PDF.js/jsPDF ve statik Tailwind CSS; CSP gevşetilmedi. Özetle açılan, 50 satırlık sayfalı ve erişilebilir ZIP kontrol penceresi, şüpheli kayıtlar için açık inceleme/onay.
- Veri Silme'de DB sayımlı, yetkili yayınevi → sınav → kurum → kayıt ağacı; sunucu araması/sayfalama. Paylaşım bağlantılarında açılır detaylar ve sunucu tarafı 25 kayıtlık sayfalama.
- TXT okuyucu+parse tek worker çağrısı; ortak depolu süreçler arasında iki atomik iş yuvası ve bellek kabul kontrolü. Sabit yavaşlatma, satır örnekleme veya kalıcı kuyruk iddiası yok. Değerlendirme motoru ve mevcut 5.000 kayıt/TXT sınırı korunur.
- Ana sayfada örnek karneye geçiş, 8 px süzülme ve kaynakla doğrulanmış 9 işlevsel modül animasyonu; görünürlük ve reduced-motion kuralları. 150 özgün eğitim sözü, eski kaynaklı söz arşivinin korunması.
- Sistem Merkezi yalnız açık/görünürken yenilenir; hazır Test Merkezi raporu ve güncel kaynak digest'i. Yeni DB migration/rol/daemon/npm bağımlılığı yok.
- Gerçek ölçümler, test sayıları, hosting önkoşulları ve sınırlar: [v1.3.8 sürüm raporu](docs/v138-release-report.md). Commit/push/production işlemi yapılmadı.


## v1.3.7 — 18 Kasım 2026 (yerel kabul)

- Ek talep: kurum/sınava özel kalıcı karne logosu; oranlı üst başlık, sağ altta K + Kurumsal Sınav platform imzası, ortada sayfa numarası. Yeni eklemeli logo migration’ı yalnız yerelde doğrulandı.

- Ek talep: karne ayarlarında alttaki kurumsalsinav.com adresini kapatma seçeneği; varsayılan açık, tekli/toplu PDF ve ZIP akışlarında geçerli.

- Sonuç editöründeki düz metin audit açıklamasını JSON sayan render hatası giderildi; eski JSON/metin geçmişi açılır. Okunamayan sonuç boş veriyle yazılmaz; büyük revizyonlar transaction içinde metin snapshot aktarımı kullanır.
- Altın SVG asma kilit, ortak sahne saatiyle kapanma/ışık; yalnız admin/bayi panellerine anlamlı altı buton tonu ve SVG ikonlar; kompakt yayınevi ekleme, Türk bayrağı ve favicon.ico.
- İki worker ile sınırlı TXT/FMT/merge/özet hesapları; 5.000 kayıt ve 100–1.000 sentetik oturum yerel ölçümleri.
- SUPER_ADMIN arama geçmişi (30 gün), üyeye göre sunucu/istemci ayrımlı işlem kayıtları; owner e-postasına özel oyunlar; kapalı soru arşivi altyapısı.
- İki yeni eklemeli migration; production'a uygulanmadı. Özgün canlı merge vakası/cPanel kapasitesi/otomatik audit temizliği açık kabul sınırlarıdır.
- Ayrıntı, gerçek testler, ölçümler ve geri dönüş: [v137 raporu](docs/v137-release-report.md).


- Yayınevi ekleme/iletişim/durum; sınav yayınevi taşıma önizlemesi ve atomik kaydı; mevcut katsayı önizlemesine belirgin bağlantı.
- TXT 5.000 kayıt/öğrenci; tüm satırlarla aynı FMT algoritması; ortalanmış oran, renkli dolum ve açık ayrıntı düğmeleri.
- Dosya uzantı/içerik/yapı ve kaynak sınırları; makro/aktif PDF/görsel decode denetimleri.
- Akademik yıl, doğrulanmış öğrenci sonuç bağlantısı, rastgele ve yalnız özetli kişisel kod; kurum yetkisi, yenileme/iptal, tek seferlik kurum XLSX/PDF çıktısı ve maskeli öğrenci karneleri.
- Üç özgün erişilebilir tanıtım sahnesi ve istenen metadata başlıkları; dekoratif hero yıldızı kaldırıldı.
- Varsayılan kapalı mağaza; ürün/kategori/marka yönetimi, public ürün/marka sayfaları ve sayfalama. XLSX doğrulama/önizleme/onay; tek hatada sıfır değişiklik; tek transaction ve eşzamanlılık koruması; toplu yüzde fiyat işlemi.
- 251 otomatik regresyon; 14 gerçek HTTP/PostgreSQL kabul grubu, API/Web build, Prisma ve yeni boş yerel DB migration zinciri. Ayrıntılı kanıt/sınırlar: `docs/v135-release-report.md`.
- Yeni migration hazırlandı; üretime uygulanmadı. Ödeme/sipariş/kargo ve canlı hosting kabulü sonraki aşama. Deployment/commit/push yapılmadı.

# v1.3.4 · 2026-11-17 · yerel geliştirme

- Kurumsal kimliği koruyan ana sayfa: gerçek karne üreticisinden anonim görsel, kazanım/geçmiş sonuç tanıtımı, örnek gelişim grafiği ve kaydırma hızından bağımsız viewport animasyonları.
- Kompakt rapor oluşturucu; bütün şablonlar korunarak bağımsız genel/kurum katılımı, yeniden yerleşen PDF/Excel alanları; önizleme/tekli/toplu/ZIP ve öğrenci/veli/misafir akışları.
- Sınav, cevap anahtarı, toplu dosya ve sınav hazırlama mevcut bileşenlerle ortak yönetim ekranında; Excel şablonları, PDF-only, manuel/çapraz/kazanım ve sonradan anahtar ekleme korunur. Varsayılan Katsayılar görüntüleme/taslağa uygulama.
- TXT önerisinde önce güvenli arşive yükleme, ardından otomatik seçim; kalıcı başarı bildirimi ve eşzamanlı checksum tekrar koruması. Gerçek eşleşme yüzdesini değiştirmeyen reduced-motion uyumlu shimmer.
- Kaynaklı 81 il/973 ilçe listesi, bağımlı dropdown ve API ilişki doğrulaması; eski yazımlarla uyumlu filtre/yetki/sıralama; salt okunur konum/çakışma raporu. Mevcut veriler otomatik birleştirilmez.
- Temiz release değişimi, ortam/reCAPTCHA ön kontrolü, yedek/saklama/geri dönüş için DEPLOYMENT.md ve ön kontrol betiği.
- 245/245 otomatik regresyon; API/Web production build ve Prisma doğrulaması başarılı. Gerçek HTTP 22+7+5, tarayıcı 9+6 grup; üretim Google/hosting/backup kabulü ayrıca gerekir.
- Yeni migration veya npm bağımlılığı yok. Canlı deploy/veri değişimi/commit/push yapılmadı. Testler ve üretim kabul sınırları: `docs/v134-release-report.md`.

# v1.3.3 · 2026-11-16 · yerel geliştirme

- Temsil oturumunda ana yöneticinin güvenilir cihaz iptali/süre sonu ve MFA kanıtı da denetlenir; güncel yönetici doğrulamasında oturum sahibi/rolü kontrol edilir. Bayi 2FA kanıtı ve kurulumda hesap bazlı deneme sınırı güçlendirildi.
- Aktif kurumu olmayan kurum yöneticisinin mevcut oturumu reddedilir. Başka kurum kimliğiyle sınav oluşturma isteğinin sessizce kendi kurumunda kayıt açması düzeltildi.
- Genel/il/ilçe/kurum/sınıf sıralamalarında indeks ve ikili arama; Excel/PDF/ortalama hesaplarında Map erişimi. Mevcut puanlama, null katılım ve eşit puan toleransı korunur.
- Toplu PDF'de tamamlanan öğrencinin sayfaları flush edilir; 150 öğrenci/300 sayfa testinde en çok 2 sayfa nesnesi tamponda kaldı. Çıktı Buffer olarak üretilmeye devam eder.
- Excel/CSV satırlarının sessizce kırpılması ve aşırı geniş seyrek tablo alanlarının büyük dizilere çevrilmesi engellendi. Türkçe/sıfırlı numara/boş hücre ve eski XLS/XLSX şablon uyumluluğu sınandı.
- Analitik sunucuda da sabit public yol listesine sınırlandı. Güvenlik sayfası 2FA, cihaz/oturum iptali ve panel TXT arşivi ayrımıyla güncellendi; hesap güvenliğinde yüklenme/işlem durumu ve tekrarlı tıklama koruması eklendi.
- Görünür Release Candidate etiketleri kaldırıldı; mevcut adres çalışmaya devam eder. Paket, footer, OG/favicon, statik önizleme, Sistem/Test Merkezi sürümleri v1.3.3'e getirildi; migration durumunun eski sabite bağlı yanlış raporlanması düzeltildi.
- Node 24.22.1: 238/238 regresyon, API/Web build, Prisma validate/generate, temiz sentetik PostgreSQL migration zinciri; gerçek HTTP/DB 22+7 grup, tarayıcı 9+6 grup, Passenger sözleşme smoke testi başarılı.
- Yeni bağımlılık/migration, canlı deploy, reset/seed veya kullanıcı verisi silme yok. Güncel npm audit ağ/onay sınırı nedeniyle tamamlanamadı; önceki sürümün temiz sonucu bu sürüme taşınmadı.
- Kalıcı hafıza: `PROJECT_MEMORY.md`. Bulgular, değişen dosyalar, test kanıtları ve açık kapasite/hosting sınırları: `docs/v133-release-report.md`.

# v1.3.2 · 2026-11-16 · yerel geliştirme

- Tek bayi sahipliği kapsamı; kurum sahibini API ve DB trigger ile sabitleme; öğrenci/veli sonuçlarında yayın, aktiflik, silinme ve son sürüm koşullarını birleştirme; kimliğe göre güvenli erişim taşıma.
- Bayi/çalışan yönetimi, yedi işlem yetkisi, çoklu yayınevi/il/ilçe kuralları ve konum değişikliği onayı. Varsayılan bütün yetkiler açık, bölge serbest ve kota sınırsız.
- Türkiye gününe göre atomik benzersiz öğrenci kotası; önizleme/başarısız/tekrar işlemlerinde tüketim yok; ayrı oturumlarda tek sayım. Sonraki sürümlerde aynı TXT'nin mükerrer kaydedilmesi düzeltildi.
- Filtrelenebilir bayi faaliyetleri, gerçek yöneticiyle ilişkilendirilmiş 15 dakikalık temsil sekmesi, soft delete/geri yükleme geçmişi; yeni/geri yüklenen sürüm otomatik yayımlanmaz.
- Yöneticiye zorunlu, bayiye isteğe bağlı TOTP; yerel QR, ayrı anahtarla şifreli sır, on hash'li tek kullanımlık kurtarma kodu, iptal edilebilir güvenilir cihaz ve DB oturumları. Eski JWT'ler yeniden giriş gerektirir.
- Genel kurum/sınıf dizini kaldırıldı; kişisel kod hash indeksli misafir çözümleme. Aynı sınavdan anonim genel/il/ilçe sıralaması, küçük çapraz kurum ortalamalarını gizleme.
- Özel depolama containment, bounded XLSX/ZIP açma, ortak PostgreSQL rate limiter, ağır iş concurrency sınırı, CORS/Origin/header/CSP düzenlemeleri; audit özetlerinde ham öğrenci değişikliklerini azaltma.
- Bütün karne başlıklarında orijinal web K SVG logosu; v1.3.1 kurumsal lacivert/mavi ziyaretçi tasarımı ve mevcut A4 düzenleri korundu.
- Uyumlu Nodemailer/Zod/PostCSS/deepmerge güncellemeleri; tam ve production npm audit 0. Node 22 API/Web derlemesi, 232/232 regresyon, gerçek PostgreSQL/HTTP 22 grup, gerçek tarayıcı 9 grup ve eski şemadan migration testi geçti.
- Yeni migration ve `.env.example` MFA/rate/proxy alanları; canlıda uygulanmadı. Geçiş, eski sonuç kodlarının MANUEL indekslenmesi, yedek ve geri dönüş: `docs/v132-release-report.md`. Bulgular/kalan riskler: `docs/v132-security-audit.md`.

# v1.3.1 · 2026-11-16 · yerel geliştirme

- Lacivert/mavi kurumsal kimlik korunarak öğrenci odaklı ana sayfa: büyük sınav araması, sunucu tarafında gerçek yayımlanmış sınavlar, kapak vitrini, yayınevleri ve kurumsal hizmet bölümü.
- Fareye tepki veren SVG kitapçık/optik/kalem kompozisyonu, durdurulabilir yayınevi şeridi, kaydırmayla gelişen temsili karne grafikleri ve yedi aşamalı optikten karneye hikâyesi. Yeni animasyon bağımlılığı eklenmedi.
- Cevap anahtarı kütüphanesinde kurumsal kapaklar, bozuk görsel alternatifi ve yayınevi kataloğu; ana sayfada “8. sınıf” gibi sınıf aramaları mevcut sınıf filtresine aktarılır.
- Sınav detaylarında yayınevinin aynı sınıftaki diğer denemeleri ve sınava özel Türkçe Open Graph görseli; mevcut canonical, yapılandırılmış veri, robots/sitemap ve özel sonuçların noindex kuralları korunur.
- Herkese açık sayfalarda ortak mavi vurgu, mobil düzen, açık/koyu tema ve azaltılmış hareket görünümü. Giriş, CAPTCHA, çerez tercihleri ve dosya erişim koşulları değişmez.
- Node.js 22 API/Web derlemeleri ve yerel tarayıcı doğrulaması: `docs/v131-release-report.md`. Migration ve canlı dağıtım yoktur.

# v1.3.0 · 2026-11-15 · yerel geliştirme

- Referans görsele uygun dinamik A4 öğrenci karneleri: kurumsal başlık, bilgi/puan kartları, ders tablosu, karşılaştırma grafiği, sıralama/katılım tablosu, bütün derslerin öğrenci ve anahtar cevapları, gerçek performanstan öncelikli kazanımlar.
- İki sayfalık ve kazanımlı karnelerde ders renkleri, kazanım D/Y/B ve başarı göstergeleri; yoğun listelerde iki sütun, uzun satırlarda ölçülmüş satır ve devam sayfası. Aynı ders/açıklamadaki kazanımlar, bütün kodları korunup gruplama açıkça belirtilerek birlikte hesaplanır.
- Genel katılımı göster/gizle ayarı yönetici, öğrenci/veli ve erişim koduyla sonuç PDF akışlarına eklendi; toplu PDF ve ZIP aynı ayarı kullanır.
- Sayfa sınırında PDF’yi reddeden kontrol kaldırıldı; öğrenci başına gerçek 1/1, 1/2, 2/2 veya devam sayfası numaraları.
- Yayınevi seçimindeki label tıklama aktarımı düzeltildi; ortak aramalı bileşen seçim, ESC, dışarı tıklama ve klavye desteğini korur. Önceden sınav oluşturma zorunluluğu getirilmedi.
- Ayrıntılar: `docs/v130-release-report.md`. Yeni migration veya canlı veritabanı işlemi yoktur.

# v1.2.9 · 2026-11-15 · yerel geliştirme

- Cevap anahtarı yüklemede zorunlu mevcut sınav seçimi ve API'nin koşulsuz 409 cevabı kaldırıldı. Excel ve elle giriş aynı onaylı kayıt akışını kullanır; yeni sınav aynı transaction'da oluşturulur, aynı adlı boş sınav korunur. Mevcut anahtarın otomatik üzerine yazılması ve eşzamanlı mükerrer kayıt engellenir.
- Excel/Calc HTML ve TSV panosu hücrelere dağıtılır; tırnaklı satır sonları, sekmeler, Türkçe ve boş sütunlar korunur. 300 soruya kadar satır büyütme, Ctrl/Cmd geri alma/yineleme ve sınır aşımında bütünüyle ret eklendi. Çok satırlı metinler textarea ile düzenlenir.
- Ana sayfa için bağımlılık eklemeyen SVG kitapçık/tarama/değerlendirme/karne döngüsü, hafif parallax, durdurma/oynatma, ekran dışındayken durma ve azaltılmış hareket görünümü eklendi. Yerel index önizlemesi de güncellendi.
- Optik değerlendirme düğmesinin eksik seçimleri açıkça gösterilir. 7108 ve Özdebir için gerçek admin→bayi→TXT→değerlendirme→Excel/PDF kabulü eklendi; mevcut optik hesaplama motoru değiştirilmedi.
- Testler, gerçek hata nedenleri ve dağıtım sınırları: `docs/v129-release-report.md`. Yeni migration yoktur; canlı DB işlemi veya dağıtım yapılmadı.

# v1.2.8 · 2026-11-15 · yerel geliştirme

- 7108 kapasitesi sınav soru sayısından ayrıldı; yayınevi/sınıf bağı kaldırıldı. Boş kitapçık A, boş cevap boş kalır. Kimliği eksik fakat adı bulunan satırlar numara uydurulmadan korunur; tekli/çift oturum birleştirmesi mevcut boş alanları silmez.
- Gerçek Ankara 198 satır ve 40 referans karne karşılaştırıldı; anonim regresyonlar eklendi. Resmî katsayısı bulunmayan Ankara profili otomatik tanımlanmaz.
- Bayi/admin veri tablosunda kimlik, ortak/oturum/ders kitapçığı ve cevap düzenleme; önizleme, geri alma, yeniden hesaplama, değişmez revizyon, denetim kaydı ve öğrenci/veli bağlantılarının taşınması eklendi.
- İki rebuilder kopyasında derslik düğmesi gerçek form gönderir; normalize kampüsler, aynı adın farklı kampüste kullanılması ve mevcut yerleşimler korunur.
- Ortak göz düğmesi, gerçek v2/v3 sağlayıcı seçimi, tüm şifre işlemlerinde CAPTCHA, eksik öğrenci/veli giriş formu ve kalıcı çerez tercihleri düzeltildi. GA4/GTM ortak izne bağlıdır.
- Admin toplu sınav tablosu çoklu hücre yapıştırma, IndexedDB taslakları, bağımsız kayıt sonuçları ve standart cevap/kazanım XLSX dosyaları üretir. Kapak kırpma/önizleme, sunucuda WebP optimizasyonu ve kaldırma eklendi.
- Ziyaretçi cevap anahtarları raf/katalog düzenine geçirildi; dosyalar, detay ve paylaşım yolları korundu. Kapak ve sınav tarihi için additive migration hazırlandı.
- Node 22 API/Web derlemesi ve yerel kabul kanıtları/sınırları: `docs/v128-release-report.md`. Canlı deploy veya canlı DB migration yapılmadı.

# v1.2.7 · 2026-11-15 · yerel geliştirme

- Orijinal 2022 Özdebir tek oturum BLDM içerik imzası eklendi. Eski genel analizde sınıfın 1. konuma ve derslerin yanlış etiketlere bağlanması, eşit okunabilirlikte de yalnız bu kesin eski düzen için düzeltilir. Eski DB satırı ve sonuç revizyonları değişmez.
- Tekli/toplu FMT yüklemesi BLDM kabul eder; tekli yükleme de sunucu analizini kullanır. Özdebir boş kitapçığı önizlemede A kabul edilir; sınav önerilerinde de aynı kural uygulanır.
- O8126 özgün cevap/kazanım/çapraz Excel'i ortak API/tarayıcı parser'ına eklendi. 90 soru ve iki bağımsız cevap sütunuyla A/B çapraz kontrolü yapılır; çelişkiler reddedilir. Kaynak X iptal değeri korunur; PDF'deki T/H kararları otomatik uydurulmaz.
- reCAPTCHA v3 gönderim anında token üretir; backend hostname/action/skor/tarih/tekrar/kota hatasını denetler. Varsayılan eşik 0.5; mevcut hız limitleri korunur. Üretimde anahtarsız/kapalı koruma reddedilir. Public mevcut işlemler ve sonuç PDF'si kapsanır.
- Analitik izin paneli, sabit yol allowlist'i, Search Console metadata alanı ve denetim sonrası etkinleşen GA4 hazırlığı eklendi. GTM container yüklemesi denetim bekler. Öğrenci sonuçları/özel tokenlı yollar analitiğe alınmaz.
- Kök .env yüklemesi, açık API URL önkontrolü ve localhost HTTP build desteği Windows/Linux kurulumunu düzeltir. Yerel uzak DB engeli ve geliştirmede tek Prisma istemcisi eklendi. API/özel Web sayfalarında cache sınırları güçlendirildi.
- Sürüm 1.2.7; yeni migration/deploy yok. Gerçek kaynak, anonim karne, test ve kabul sınırları `docs/v127-release-report.md`; altyapı yol haritası `docs/infrastructure-roadmap.md` içinde.

## v1.2.6 — 2026-11-15

- Özdebir sözel ve tek optik ders sıraları/İNG takma adları düzeltildi; boş kitapçık uyarıyla A, yapısal alternatif kayıt düzeni ve bütün oturum birleştirme geliştirildi.
- Sonuç toplamada ayrı yüklemelerin birbirinin oturumlarını silmesi düzeltildi. Eksik oturumlar null kalır; mevcut snapshot ve TXT arşivi korunur.
- Başlangıç puanı + ham net × katsayı modeli, sınava özel profil ve admin tarafından yönetilen yeni sınav varsayılanları eklendi. Gerçek 427 O8126 karnesi anonim regresyonlara dönüştürüldü; T/herkese doğru ve profile özel * kuralı doğrulandı. Altı hedef puan eşleşir; beş karnede 0,001 fark açıkça raporlandı.
- FMT/PDF/üyelik için ortak bağlantı yönetimi; korumalı süreli/süresiz PDF erişimi, iptal, sayaç ve şifreli yönetici kopyalama eklendi. Eski hash-only token'lar geri üretilemez.
- Yeni parola oluşturma scrypt/yaygın parola kontrolü/15 karakter; eski bcrypt girişleri korunur. Tek kullanımlık davet sonrası güvenli otomatik oturum, onay akışını atlamadan eklendi.
- Kampüsün aynı Excel içinde harf/boşluk farklılığıyla ayrılması ve mobil derslik formu taşması düzeltildi. Hatalı satırlar atlanır; mevcut liste silinmez.
- Ortak PDF metin normalizasyonu ve cihazda bölgesel WASM OCR, güvenli önizleme/düzeltme eklendi. Gerçek Limit PDF bulunamadığından o belgeye özel kabul açık tutuldu.
- Node 22 test raporlayıcısı ve Webpack build-worker uyumluluğu düzeltildi. Additive migration ve dağıtım gereksinimleri `docs/v126-release-report.md` içindedir; canlı işlem yapılmadı.

# v1.2.5 · 2026-11-14 · yerel geliştirme

- Özdebir Sözel, Özdebir Sayısal ve Özdebir Tek Oturum ayrı sistem seçimleri olarak sunulur. Sözel/sayısal özgün FMT dosyaları indirme ve paylaşım kütüphanesine eklendi; mevcut tek oturum BLDM dosyası korundu.

- Gerçek iki TXT ve üç SEKONIC FMT ile Özdebir 1/2/9 düzenleri doğrulandı: 131/91/171 karakter. Eskişehir dosyasında 209 kayıt → 105 öğrenci; 104 çift oturum, 1 eksik sayısal.
- Kimlik/kurum çelişkileri ayrı tutulur; aynı oturumun en çok geçerli işaretlemeli kaydı kendi kitapçığı ve boşlarıyla bütünüyle seçilir. Bozuk satırlar güvenilir öğrencileri durdurmaz.
- Eksik ders neti/katsayılı neti `null`; mevcut dersler değerlendirilir, eksik oturumda tam sınav puanı üretilmez. Ekran, PDF ve Excel aynı eksiklik bilgisini kullanır.
- Yanlış FMT'de yapısal olarak tekil ve daha güvenilir alternatif denenir; konum kaydırma/doldurma yok. Sonuçlar tamamlandı, uyarılarla tamamlandı ve değerlendirilemedi olarak ayrılır.
- SEKONIC `S` alanları ve sabit değerler desteklendi; sağlanan FMT'lerin tam içerik imzasına özel doğru alan/oturum eşleştirmesi eklendi.
- Boş kitapçık otomatik A yapılmaz; kullanıcı boş kitapçıklar için açık seçim yapabilir. Tek optik gerçek örneğinde bu seçim gereklidir.
- Karne öğrenci cevabı hücresinde renk ve sembol kullanılır; tekrarlayan Durum satırı kaldırıldı. Renkler korunarak vektör desenler, belirgin sınırlar ve grafik değerleri eklendi; 1 sayfalık özet de ders grafiği içerir.
- Menü 14 px/600, grup başlıkları 12 px, belirgin aktif seçim; mobil taşma kontrolü. Sonuç penceresi gerçek sayıları gösterir, sonuç ekranına kurum/sınav seçili geçer.
- Migration ve yeni bağımlılık yok. Veritabanı/kayıt/ham TXT değiştirilmedi. Test kapsamı ve sınırlar: [v1.2.5 raporu](docs/v125-release-report.md).

# v1.2.4 · 2026-11-13 · yerel geliştirme

- FMT ve sınav önerilerine yüzdeye göre kırmızı–sarı–yeşil renklenen animasyonlu dolum eklendi.
- Aynı öğrencinin tekrar eden TXT satırları yüklemeyi durdurmadan birleştirilir. Derslerde daha çok işaretlemeli kayıt kendi kitapçığıyla kullanılır; kimlik alanlarında daha dolu kayıt tercih edilir, boş alanlar mevcut bilgiyi silmez.

# v1.2.3 · 2026-11-13 · yerel geliştirme

- TXT uzunluk, kimlik ve tekrar sorunları uyarıyla değerlendirilir. Birleşen derslerde daha çok işaretlemeli kayıt kullanılır; eşitlikte ilk kayıt korunur.
- FMT ve sınav önerileri yüzdeleriyle birlikte gösterilir; ayrı ayrı veya turuncu “İkisini de uygula” düğmesiyle seçim alanlarına uygulanır.
- TXT arşivinde yükleyen bayi/Admin ve silme düğmesi gösterilir. Silme arşivden kaldırır, kaydedilen sonuçları korur.
- Değerlendirme bitince uyarıları ve olası etkilerini açıklayan pencere açılır; sonuç ekranına kurum ve sınav seçilmiş olarak geçilir.

# v1.2.2 RC.2 · 2026-11-12 · yerel geliştirme

- TXT değerlendirmesinde FMT/sınav sınıfı ve soru dağılımı farkları yüklemeyi engellemez; eşleştirilemeyen cevaplar boş değerlendirilir, fazla işaretlemeler atlanır ve uyarılar kaydedilir.
- Sınav önerisi öğrenci kimliği, yinelenen satır ve oturum birleştirme kontrollerinden bağımsız olarak cevap alanlarından hesaplanır; kısa anahtar sonrası işaretlemeler öneriyi engellemez.
- Din K.ve A.B. ders adı eşleştirmesi eklendi. Web, API, paketler ve önizleme sürümü RC.2 olarak eşitlendi.
- Canlıya dağıtım veya push yapılmadı.

# v1.2.2 RC · 2026-11-12 · yerel geliştirme

- Cevap anahtarı ekleme için yöneticiye özel, yayınevi ve sınıfa göre gruplanan Sınav Ekle ekranı; kayıtlı sınavdan doğrudan anahtar ekleme.
- XLS/Excel içe aktarmada `İ`, `X` ve `İPTAL` iptal cevapları olarak eşlenir; soru düzenleyicide seçenek adı İPTAL olarak görünür.
- TXT ve FMT seçildiğinde uygun cevap anahtarları, işaretli öğrenci cevap dizilerine göre yüzde benzerlikle önerilir; seçim kullanıcıda kalır.
- Öğrenci/okul karne türleri ve PDF/Excel işlemleri net adlarla gruplandı; yinelenen karne şablonu seçicileri kaldırıldı.
- Sürüm numarası v1.2.2 RC.1 olarak güncellendi. Canlıya dağıtım veya push yapılmadı.

## v1.2.0 · 2026-11-12 · yerel kabul adayı

- Sistem 7108 tanımı eski veritabanı yerleşimi tarafından gölgelenmez; geçmiş kayıtlar korunur.
- Tüm TXT satırları, sabit kod, genişlik ve alan türleriyle FMT tahmini; geçersiz kitapçık değerlendirmeyi durdurur.
- Gerçek PostgreSQL ve bağımsız beklenen değerlerle yükleme → kayıt → PDF kabul testi.
- Profesyonel özet/ayrıntılı karne, okul tablosu, gerçek ortalamalar, cevap/kazanım analizi ve önizleme.
- Öğrenci hesabından yetkili profesyonel PDF; hesapsız sorguda okul/sınav/öğrenci erişim kodu.
- Belirgin cevap anahtarı araması ve salt okunur listede sunucu araması.
- Google reCAPTCHA v2 seçeneği, süre/hostname/tekrar kontrolü; anahtarsız varsayılan kapalı.
- Yeni migration/bağımlılık yok; canlıya dağıtım ve Git push yapılmadı.
- [Kabul raporu, açık sınırlar ve CAPTCHA kurulum adımları](docs/v1.2.0-kritik-kabul-raporu.md).

## v1.1.9 · 2026-11-11

- Karne ve liste çıktı aileleri ayrıldı; mevcut tasarımlar ve örneklere dayanan ek PDF seçenekleri.
- Sonuçlarda kademe filtresi, yayımlanmış sonuç kapsamı ve belirsiz öğrenci numarası koruması.
- Öğrenci/veli girişi Sonuçlar'a, yönetici alanı login sayfasının altına taşındı.
- Açıklanabilir FMT tahmini ve sistem 7108/8050 ile FMT DÖNÜŞTÜRÜCÜ.
- İsteğe bağlı Turnstile, sunucuda Siteverify/action/hostname kontrolü.
- 7108 alan bazlı hata açıklamaları ve kodlama/satır sonu regresyonları; gerçek TXT doğrulandı; hata veren kayıtlı yerleşim henüz doğrulanmadı.
- Yeni migration yok; [v1.1.9 raporu](docs/v1.1.9-release.md).

## v1.1.8 RC — 11 Kasım 2026 · yerel doğrulama

- Uygulama, Web, API, sağlık bilgisi, footer ve favicon sürümleri 1.1.8 olarak güncellendi.
- FMT alan sırası karşılaştırması düzeltildi; kalıcı TXT arşivi, tikle toplu değerlendirme ve il/ilçe/kurum seçimi eklendi.
- 133 test, gerçek PostgreSQL tarayıcı testi ve üretim derlemesi geçti. Yeni arşiv migration’ı dağıtımda uygulanmalıdır.
- Ayrıntılar: [v1.1.8 RC raporu](docs/v1.1.8-rc-release.md). Canlı dağıtım yapılmadı.

## v1.1.6 RC — Kasım 2026 · yerel geliştirme

- FMT kütüphane ve arama akışı, TXT/FMT/sınav seçimi, panel metinleri, karşılama alanı ve profil görünümü sadeleştirildi.
- Sınav değerlendirme motoru, cevap anahtarları, FMT/TXT içeriği ve kurum erişim kapsamı korunmuştur.
- Test: 124/125 geçti; Sharp native görüntüleme hatası. Build: derleme/lint/type geçti; sayfa verisi toplamada `/cevap-anahtarlari/[slug]` başarısız.
- Ayrıntılar: [güncel RC raporu](docs/v1.1.8-rc-release.md).

## v1.1.5 RC — 10 Kasım 2026 · yerel doğrulama

- Panel karşılama ve RC kutlama sayfası; ölçülü, reduced-motion uyumlu RC işareti.
- Cevap anahtarı görünürlüğü için satır ve toplu kontroller; kurum oluşturma ve FMT filtreleri sınav yüklemede.
- Okul/sınıf listesi ve karne sıralama kontrolleri; footer tarihi 10 Kasım 2026.
- Doğrulama sonuçları ve tamamlanmayan kapsam için [RC teslim raporu](docs/v1.1.5-rc-release.md).

# Kurumsal Sınav

## v1.1.1 — 9 Kasım 2026 · dağıtım bekliyor

- Kritik ek: ayrı F/O parser modülleri, bütün soruların düzenlenebilir önizlemesi, dosyaya bağlı açık onay, ham kaynak satırlarının korunması ve onaylanan tablodan cevap Excel’i. Mevcut sınava bağlanarak güncelleme.
- Yeni bütün FMT kayıtlarında koordinat/kapasite/TXT testi, kodlama ve okuyucu beyanı; doğrulama kanıtının şablonda saklanması. `20261109010000_fmt_validation` migration'ı hazır, canlıda çalıştırılmadı.
- 97 otomatik test; kapsamlı liste `1.1.1.txt`.

- F / Fernus XLS ve O / Okulizyon XLSX kazanım dosyalarını tek dosyayla içe aktarma; cevaplar, A/B çaprazları, kazanımlar ve sınav adı önizlemesi. Fernus kitapçık sekmeleri arasında cevap tutarlılığı kontrolü.
- Tek F/O kazanımı için ayrı cevap/kazanım arşiv kayıtları; ana sayfa ve değerlendirme görünürlükleri bağımsız. Resmî kodu olmayan metinler açıkça belirtilen METİN- iç kodlarıyla korunur.
- En fazla 30 FMT için çoklu seçim kuyruğu, dosya bazında ad/alan düzenleme, bilinmeyen formatta TXT testi, onaylı kayıtları tek işlemde toplu ekleme.
- Ana sayfa, uygulama ve favicon sürümü v1.1.1. Cevap anahtarı formunda yeni kayıt tarihi İstanbul takvim gününe göre başlar.
- Son kritik eklerle `20261109010000_fmt_validation` migration'ı gerekir; önceki özelliklerin migration gereksinimleri geçerlidir.

## v1.0.6 — 8 Kasım 2026 · dağıtım bekliyor

- FMT alan çakışma/sınır kontrolleri, örnek TXT ile alan önizlemesi ve kimlik alanı maskeleme.
- Elle veya Excel ile soru ekleme, A/B/C/D ve kazanım düzenleme; kayıtlı anahtarda eşzamanlı değişiklik kontrolü. Arşivde kazanım Excel önizlemesi ve geçerli örnekli şablon.

- Sınav Yükle ve Sınav Değerlendir / Sonuç Al ayrı ekranlar; toplu/sınıf listeleri, liste + karne ve soru/kazanım analizi, Excel/PDF çıktıları.
- Yükleme/yayımlama öncesi kontrol özeti, anahtar değişiminde net/puan önizlemeli yeni sonuç sürümü; eski kayıtların korunması ve öğrenci/veli yayınının kontrollü sürüm geçişi.
- Yeni migration: `20261108210000_result_revisions`; canlıya uygulanmadı.

- Kullanıcının gerçek FMT/TXT örnekleriyle doğrulanan Palme Ortaokul 8050 hazır yerleşimi, tam içerikten FMT tanıma ve 7108 → 8050 dönüşümü eklendi; sınav numarası alanı desteklendi. [8050 kullanım notları](docs/8050-layout.md).

- Kaynak/hedef FMT arasında satır bazında TXT dönüşümü; alan/ders eşleme, sabit kodlar ve hizalama, UTF-8/Windows-1254 ve CRLF/LF.
- Sığmayan veriyi kesmeyen kontrol, açık kayıp onayı, önizleme ve CSV kontrol raporu.
- Şifre girilen `/login` ekranında ayrı, görünür ve sakin hareketli kurumsal gradient; açık/koyu tema ve hareket azaltma desteği.
- Ana sayfa ve statik önizleme sürümü `v1.0.6`.

- Öğrenci ve veli girişleri, kişisel sonuç/PDF karne ekranı, veli için çocuk filtresi; diğer öğrencilerin kayıtlarını göndermeyen özel sonuç yanıtları.
- Bayi kapsamlı hesap/davet yönetimi, açık sonuç bağlantısı, yayımlama ve erişim kaldırma; eski oturumları geçersiz kılan hesap kapatma/yeniden davet akışı.
- Bayilere FMT indirme menüsü ve seçili FMT indirme; yeni dosyalarda özgün baytlar, eski 7108 şablonlarında Windows-1254 korunur.
- Yeni migration: `20261108200000_student_parent_portal`; canlıya uygulanmadı.

- Cevap anahtarı arşivi ve değerlendirme aynı sınav kaydına bağlandı; ana sayfa ve değerlendirme görünürlükleri bağımsız seçilebiliyor. Bayi yayınevi → sınıf → sınav seçiyor; eksik cevap/kazanım verisiyle değerlendirmeye açma engelleniyor.
- PDF metnine göre ayırmada gerçek karakter kutuları kullanılarak dosya adlarına komşu etiketlerin karışması düzeltildi; değişken uzunluklu numara ve isimler doğrulandı.
- Birleşik katalog migration'ı: `20261108190000_unified_exam_catalog`; canlıya uygulanmadı.

- Admin için FMT yükleme, TXT alan eşleme ve şablon sürümleme/pasife alma.
- Nartest kazanım Excel’i ve genel Excel şablonundan A/B eşleştirmeli değerlendirme anahtarı ekleme.
- Üye bayi için kurum kapsamlı TXT önizleme, sözel/sayısal oturum birleştirme, değerlendirme ve sonuç arşivi.
- Detaylı Excel listesi, soru detayları, tek/toplu PDF karne ve kurum/şube karşılaştırmaları.
- H/X soru kuralları, çoklu işaret ve Türkçe dosya kodlaması; kimlik numarası ve ham TXT saklamayan sonuç kopyaları.
- Yeni migration: `20261108180000_optical_evaluation`; canlıya uygulanmadı.

Kullanım, puan sınırları ve kurulum: [7108 optik değerlendirme](docs/7108-optical-evaluation.md).

## v1.0.5 — 8 Kasım 2026

- Sınav takviminde 2.500 satır, 50 satırlık düzenlenebilir önizleme, filtreleme, satır ekleme/silme, toplu yayınevi atama, hariç tutma ve Excel dışa aktarma.
- Mevcut yayınevlerinden tam eşleşme ve onaylı öneriler; kalıcı eşleştirmeleri görüntüleme/düzenleme/silme; ayrı seri ve kaynak isim alanları.
- Türkçe tarihler ve Excel 1900/1904 tarih hücreleri; UTC tarih standardı ve geçersiz gün kontrolü.
- API'de 100 kayıtlık gruplar, kısmi başarı, mükerrer atlama, gerçek kayıt sayıları ve ilerleme; yükleme geçmişi ve düzenlenmiş/ilişkili kayıtları koruyan geri alma.
- Takvimde toplu düzenleme ve kayıt listesinde sayfalama.
- Derslik ekleme düğmesinde uygulama içi modal; eklemede yerleşimlerin korunması; güvenli düzenleme/silme.
- Yılan için kaydırma, üç oyunda ortak ve hatırlanan ses tercihi; yeni Blok Zamanı oyunu.
- Yönetici oluşturduğu kullanıcıya 30 dakikalık tek kullanımlık şifre belirleme bağlantısı ve düzenlenebilir WhatsApp paylaşımı.
- Mevcut logolu, Türkçe karakter destekli OG PNG; ana sayfa ve giriş metadata alanları.
- Tarama öncesinde renk seçimi, tutarlı görsel dönüştürme araç adları ve mobil iyileştirmeler.

Testler, sınırlamalar ve dağıtım: [v1.0.5 sürüm raporu](docs/v1.0.5-release.md).
