# Kurumsal Sınav v2.1.2 — güncel ilerleme

24–25 Aralık 2026. Ayrıntılı sonuç ve kapsam sınırları [teslim raporunda](v212-delivery.md). Başlangıç 134 kirli dosya korundu; commit/push/deploy/canlı DB yok. Son kabul dosyaları `test-results/v212/` altında; başarısız eski koşular güncel kabul diye kullanılmaz.

| Aşama | Durum | Uygulanan kapsam ve açık sınır |
| --- | --- | --- |
| 0 Envanter | Tamamlandı | Git/hafıza/önceki raporlar, başlangıç 134 kirli dosya, 2.282 kaynak ve mevcut JS boyutları kaydedildi. Başlangıç çalışma zamanı performansı ölçülmedi. |
| 1 P0 erişim | Tamamlandı | İki mevcut yüzey geliştirildi; üçüncü erişim sistemi oluşturulmadı. Paketleme, seçim/filtre, gerçek ilerleme, yetkili tekrar indirme, kısmi hata ve retry kabulü var. |
| 2 Öğrenci hesabı | Tamamlandı — yerel kabul | Oturum kapsamı/ilk ad/remount düzeltmesi ve gerçek kodla asistan doğrulandı. Canlı olayın özgün izi mevcut değil. |
| 3 Tasarım | Tamamlandı — değiştirilen ekranlar | Ortak bileşenler, asistan çalışma alanı, kompakt operasyon ekranları, mobil düzeltmeler ve tasarım anayasası. Önceki çıkış toast’ı yeniden kullanılup gerçek tarayıcıda doğrulandı. Bütün eski site ekranları yeniden yazılmadı. |
| 4 PDF/belge | Tamamlandı — uygun mevcut araçlar | Ortak body portalı/klavye/tooltip/ölçülen alt boşluk; ana PDF işlemleri, sayfa ve metin editörü, görsel araçları ve tarama. Desteklenmeyen geri al/ileri al veya zoom işlemi uydurulmadı. |
| 5 LGS rapor | Tamamlandı | Seçim iki alan ve açılır özet; tam genişlikte rapor ayarları; yinelenen başlık eylemleri ve iç scroll kaldırıldı. Gerçek öğrenci/ZIP paket sayıları; mevcut tekil/toplu rapor ve güvenlik kapıları korundu. |
| 6 Yönetim/kurum ana ekranı | Tamamlandı | Mevcut gerçek özet ve kayıtlar, kompakt kısayollar, büyük dekoratif alanların azaltılması. Eksik veri sahte sıfır olarak gösterilmez. |
| 7 Asistan | Kısmen tamamlandı | 46 kök niyet ve bileşimli motor; 1.152 ifade, 500 yazım varyantı, 108 sohbet. En az 20 anlamlı kategori hedefi karşılandı. Yaklaşık 100 bağımsız kök niyet hedefine ulaşıldığı iddia edilmez. |
| 8 Çalışma alanı | Kısmen tamamlandı | Sayfalı yanlış defteri, kişisel not/durum, manuel metin, ders/yayınevi/tarih/kazanım filtreleri; ortak admin/öğrenci not defteri; görevler/renk/arşiv/çöp/geri getirme; 75/45/80 dk sayaç. Fotoğraf eki ve zamanlayıcı sesi açık sınırdır. |
| 9 Ana sayfa demo | Tamamlandı | Yakın görünürlükte yüklenen ortak sohbet/niyet motoru; Ezgi ve altı tutarlı kurgusal sınav; doğru örnek karne/çalışma aracına bağlantılar. Otomatik sohbet kullanıcı girdisine müdahale etmez; zorunlu otomatik sohbet eklenmedi. |
| 10 Öğrenci paneli demo | Tamamlandı — desteklenen işlevler | `/demo/ogrenci`; ortak sohbet/rapor/çalışma bileşenleri, geçici notlar, sonuç grafiği, oyun/araç menüsü, araç akışı önizlemesi ve üyelik diyaloğu. Gerçek hesap, kurum, kod, JWT veya DB demo kaydı yok. |
| 11 Gerçek istatistik | Tamamlandı | Mevcut yayın/görünürlük sistemi ve tek seferlik sayaç; gerçek DB toplamlara geçiş; 5 dk single-flight önbellek. Elle girilmiş büyük değerler gerçek sayıların yerine geçmez. |
| 12 Arama | Tamamlandı — yetkili kapsam | Ctrl/Cmd K, gruplar/klavye/debounce/Türkçe/kısaltma/yazım toleransı. Menü kısayolları, kurum/öğrenci/sonuç kayıtları; kişisel çalışma alt araçları. Açık kod ve başka kurum bilgisi dönmez. |
| 13 İşlem merkezi | Kısmen tamamlandı | Gerçek optik istekler, erişim paketleri, PDF aşamaları ve çoklu rapor indirmeleri; token kapsamlı geçici geçmiş. Kalıcı sunucu kuyruğu, daemon ve teslim sonrası download arşivi değildir. Bütün eski ham fetch işlemleri bu merkeze dönüştürülmedi. |
| 14 Sağlık | Tamamlandı — gerçek tanılar | Mevcut sağlık/60 sn önbellek; gerçek migration/DB, temel asistan motoru ve mevcut servis durumları. Dosya/giriş/PDF/Excel iş akışı otomatik denenmediyse “kontrol edilmedi”; yapılandırılmış olmak “sağlıklı” sayılmaz. |
| 15 Performans | Kısmen tamamlandı | Üretim build, paket boyutları, yerel Chrome LCP/CLS/JS heap, kod üretimi ve PDF süreleri kaydedildi. Önce/sonra saha veya hosting kapasitesi karşılaştırması yapılamaz. |
| 16 Güvenlik/veri | Tamamlandı — yerel kabul | Yetki/izolasyon/iptal/idempotency/ham kod/audit/64 migration/client doğrulaması. Üretim ve gerçek öğrenci verisi kullanılmadı. |
| 17 QA | Tamamlandı — kayıtlı senaryolar | 753 regresyon, 66 yayın/rollback, gerçek PostgreSQL/HTTP, altı çözünürlük ve iki temada Chrome. Fiziksel kamera, farklı tarayıcı motorları ve üretim ortamı denenmedi. |
| 18 Teslim | Tamamlandı | Bu rapor, dosya envanteri, kabul JSON’u ve proje hafızası. Yayın yapılmadı. |

Son kapanış: tek indirme eylemiyle 490 sayfalık gerçek ZIP ve sayfa/metin düzenleme geçti. Ayrı gerçek OCR/247 sayfa koşusunda 225 eşleşen +22 eşleşmeyen sayfa kayıpsız ZIP içinde; son kabul:753/753 regresyon,66/66 yayın/rollback,624 doğrudan HTTP ve170 tarayıcı görünümü. Kabul `docs/v212-acceptance.json` içinde; yalnız kendi sentetik DB/API/Web servisleri kapatıldı.
