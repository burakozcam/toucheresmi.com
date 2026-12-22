# v2.1.0 bütünleşik hedef — son durum

21 Aralık 2026. [Ayrıntılı sonuç ve kabul raporu](v210-release-results.md), [veri envanteri](v210-data-inventory.md), [hukuki taslaklar](kvkk-drafts/README.md), [yayın/rollback planı](v210-release-cpanel.md).

Paket sürümü **2.0.2**. Hedef kapsamın açık teknik ve harici kabulleri var; v2.1.0 yayına hazır ilan edilmedi. Commit/push/deploy/canlı DB/migration/veri silme/BurakWeb işlemi yapılmadı. Son tam paket 712/712; API/Web üretim derlemeleri geçti.

| Aşama | Durum | Sonuç ve kalan sınır |
| --- | --- | --- |
| 1 Teknik envanter | Tamamlandı ve doğrulandı | Kaynak, şema, işletim ve test envanteri ayrıntılı raporda; canlı durum ayrıca doğrulanmadı. |
| 2 Gizlilik/KVKK | Kısmen tamamlandı | Minimizasyon, kesin eşleştirme, başvuru merkezi ve taslaklar var. Eski verinin imhası yapılmadı; hukuk, aktarım, gerçek saklama ve temsil süreçleri açık. |
| 3 Toplu Excel | Tamamlandı ve doğrulandı | Önceki iki işlik kuyruk/tekilleştirme korundu; yönetim listesi ve yükleme listesi 25'lik sayfalar, sorular ihtiyaç halinde geliyor. Önceki 58/102/250 DB kabulü yeniden yapılmadı. |
| 4 Yayınlama | Tamamlandı ve doğrulandı | Mevcut taslak/yayın/cache ayrımı korundu; gerçek sınav tarihine göre aralık filtresi eklendi, arama ve yenilemede korunuyor. Canlı yayın yapılmadı. |
| 5 Gösterim adları | Önceden tamamlanmış, korundu | Orijinal isim, mevcut gösterim yardımcısı ve slug'lar korunuyor. |
| 6 TYT/AYT/YDT/lise | Kısmen tamamlandı | Mevcut TYT/AYT/YDT net/puan profili motorları korundu, TC'den ayrıldı. LISE_GENEL anahtar yönetimi var; bu tür için bağımsız genel değerlendirme akışı tamamlanmadı. |
| 7 Öğrenci karneleri | Kısmen tamamlandı | TYT ve AYT gerçek motor çıktılarıyla PDF/cevap/kazanım/grafik kabulü var. YDT ve farklı özel profiller için ayrı uçtan uca PDF örnek kabulü yapılmadı. |
| 8 Açık TYT bağı | Tamamlandı ve doğrulandı | Aynı kurum, doğrulanmış öğrenci ID'si ve güncel açık kaynak bağı korunur; rapor ayrıca tam numara/adı doğrular. Arama/tarih/25'lik sayfalama, 126 kaynak ve 6. sayfa kabul edildi. Yeni resmî puan formülü eklenmedi. |
| 9 Kurum/sınıf raporları | Kısmen tamamlandı | Kaynak bazlı PDF, sınıf/şube ortalamaları, net dağılımı, öğrenci listesi, mevcut Excel ve 250 sınırında ZIP var. Kurumun farklı kaynaklarındaki tüm kayıtlarını birleştiren genel rapor/katılım nüfusu ve toplu tarihsel kazanım karşılaştırması tamamlanmadı. |
| 10 Gelişim merkezi | Kısmen tamamlandı | Mevcut LGS öğrenci erişiminde 3/5/10 karşılaştırılabilir sonuç; YKS yönetici PDF'sinde son 5 kayıt ve sentetik demoda 3/5/10. YKS geçmişini mevcut öğrenci hesabına bağlayan yeni self servis yetki modeli kurulmadı. |
| 11 FMT | Tamamlandı ve doğrulandı | Orijinal FMT'ler değişmedi; bilinen hassas hücreler boşlukla temizlenir, konum/kodlama/cevaplar korunur. Bilinmeyen veya çakışan düzen kabul edilmez. |
| 12 Auth/oturum | Kısmen tamamlandı | Mevcut parola/e-posta/MFA/CSRF/iptal/logout kontrolleri korundu; uzun rapor sonunda oturum yeniden doğrulanır. Google giriş kaynakta zaten kapalı hazırlık durumundaydı; çalışan OAuth kabulü yok. |
| 13 Akıllı arama | Önceden tamamlanmış, korundu | Mevcut sıralı SQL arama, alias ve gösterim davranışları korundu; yeni tarih sınırları parametreli SQL'e taşındı. Ham terim geçmişi kaydı kapatıldı. |
| 14 Üyeliksiz demo | Tamamlandı ve doğrulandı | `/demo`: sentetik LGS/TYT/AYT, kurum/sınıf ve gelişim görünümleri, indirilebilir sentetik TYT PDF. Hesap, DB ve öğrenci dosyası gerektirmez. |
| 15 SEO | Harici doğrulama gerekiyor | Önceki 25 URL ve teknik kazanımlar korundu; yeni demo sitemap'te. Yerelde 52 URL kabulü var; Google indeks/organik büyüme ve CGI hosting düzeltmesi açık. |
| 16 Ana sayfa kilidi | Tamamlandı ve doğrulandı | Yalnız ana sayfaya özel metal/mekanik kilit; reduced motion ve mevcut duraklatma davranışı. Giriş kilidi/yıldızlar/kampüs korunur. |
| 17 Sistem sağlığı | Kısmen tamamlandı | Mevcut admin ekranında yayımlanmış anahtar, sınırlı eski yükleme hata/bekleme ve geciken gizlilik başvurusu sayımları eklendi. Otomatik 60 sn yenileme kaldırıldı. Gerçek DB/hosting metrikleri ve bu ekranın tüm yeni durumları için tarayıcı kabulü yapılmadı. |
| 18 Gizlilik analitiği | Harici doğrulama gerekiyor | Kalıcı aylık ziyaretçi UUID'si ve ham arama toplama kaldırıldı; isteğe bağlı sayaçlar yapılandırma onayı ve kullanıcı izni ister. GA4/GTM hesap/container ve gerçek ağ yapılandırması ayrıca doğrulanmalı. |
| 19 Performans | Kısmen tamamlandı | 18 önce/sonra laboratuvar koşumu, sınırlı liste yanıtı ve 24 karne ZIP ölçüldü. Gerçek DB planı/yükü, hosting RAM/CPU ve saha CWV ölçülmedi. |
| 20 UX | Kısmen tamamlandı | Altı temel rota için 48; katalog/yönetim için 16 ek genişlik/tema koşulu geçti. Her değişmiş yönetim/hesap ekranı için tam UX/WCAG denetimi yapılmadı. |
| 21 Test/AGENTS | Tamamlandı ve doğrulandı | Risk bazlı AGENTS, 712/712 test, derlemeler ve aşağıdaki kabul kanıtları. Çelişen eski eşleştirme testleri yeni kesin kurala göre güncellendi. |
| 22 Yayın hazırlığı | Tamamlandı ve doğrulandı | Quick Publish/DB kapısı/rollback için 45 yerel test, 54 migration ve korunan dosya kontrolü; uygulanmamış yayın planı hazır. |
| 23 Son kabul | Kısmen tamamlandı | Rapor ve manifest hazır. Açık teknik/harici maddeler var; v2.1.0 sürüm yükseltmesi ve yayın yapılmadı. |
