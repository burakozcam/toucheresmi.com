# v2.1.0 — kalan geliştirmeler ve son kabul planı

22 Aralık 2026. Başlangıç HEAD `e457ebc98bbfdf0bd7d9e63da6f0e302be6313aa`, önceki kabul 712/712. Devralınan 189 dosyalık durum `test-results/v210-continuation/baseline.json` ile kayıtlıdır. Önceki rapor/kanıtlar korunur; reset/clean yapılmadı. Paketler **2.0.2** kalır. [Sonuç ve kabul kapsamı](v210-continuation-results.md).

## A. Yerel teknik işler

| İş | Durum | Son kabul |
| --- | --- | --- |
| P0 ilk açılış | Tamamlandı ve doğrulandı — kontrollü nedenler | Depolama reddi ve kamusal oturum yönlendirmesi düzeltildi; 60 açılış, 15 gerçek oturum, 35 ağ/yarış, altı depolama koşulu. Canlı olayların kesin nedeni ayrıca doğrulanmalı. |
| Genel lise | Tamamlandı ve doğrulandı | Açık FMT/net kuralı, değişken test/soru/sınıf/kitapçık; gerçek PostgreSQL değerlendirme, PDF/Excel ve tarayıcı. |
| YKS öğrenci/gelişim | Tamamlandı ve doğrulandı | Mevcut hesap/kod + süreli grant; 3/5/10, ders grafikleri, kazanım/ortalamalar, geçmiş PDF. Eski kurum bağlantısı ret kabulü de geçti. |
| Eşleştirme/geriye uyum | Tamamlandı ve doğrulandı | Kurum + tam numara + normalize ad; eski ID/kod/ilişkiler korunur. Manuel seçim tarayıcı kabulü. |
| Eski veri aracı | Tamamlandı ve doğrulandı — sentetik kapsam | Sayısal dry-run, yakın MFA, küçük transaction/idempotans. Gerçek imha kapalı; immutable kayıt/arşiv/yedek ayrı plan. |
| Gizlilik merkezi | Tamamlandı ve doğrulandı — teknik kapsam | Kendi yazışması, admin durum/sorumlu, kurum metadata audit, paylaşım iptali ve mevcut düzeltme ekranları. Temsil insan sürecidir. |
| Gerçek PostgreSQL | Tamamlandı ve doğrulandı | Atılabilir PG18,57 migration,118 HTTP; ek FMT/Excel/kurum bağı,pool503→200,dört plan. |
| Google teknik altyapısı | Tamamlandı ve doğrulandı | Açık bağlama/OIDC/PKCE/MFA;36 HTTP+dokuz claim reddi. Gerçek config eksikken kapalı. |
| YDT/özel/genel PDF | Tamamlandı ve doğrulandı | 14 gerçek PDF,sayfa sınırları/boş gövde ve seçilmiş görüntüler. |
| Çoklu kaynak raporu | Tamamlandı ve doğrulandı | Güncel kaynak/tarih/tür/sınıf/şube; ayrı kurum/sınıf/kaynak ortalamaları,PDF/sekiz sayfalı Excel. |
| ZIP kaynak kabulü | Tamamlandı ve doğrulandı — laboratuvar | 25/100/250:2,16/7,89/20,16sn;250 RSS178,1MiB. İptal/hata temizliği. |
| Sağlık ekranı | Tamamlandı ve doğrulandı — yerel kapsam | Gerçek SQL/migration checksum,yetki,eksik/boş/hata/kurtarma;polling yok. |
| UX/kilit | Tamamlandı ve doğrulandı — belirtilen kapsam | Dört genişlik/iki tema,hedefli klavye/kontrast/durum;kilit onay görselleri. Tam WCAG sertifikası değil. |
| Birleşik kabul | Tamamlandı ve doğrulandı | 723/723,API/Web build,47 yayın/rollback,iki gerçek build,52 URL SEO/koruma. |

## B. Harici doğrulama

**Harici doğrulama gerekiyor:** Gerçek Google Console/sağlayıcı; Aiven aktarımı/DPA/roller/öğrenci-çocuk/yedek/replika/destek ülkeleri; KVKK/VERBİS/temsil/saklama; SMTP/CAPTCHA/GA4/GTM; hosting Node/Passenger/LiteSpeed,CGI410,TLS/cache,gerçek kaynak/sorgu planları; Search Console/indeks/CWV ve aralıklı canlı hata olaylarının kesin nedeni. Yerel teknik sonuç gibi gösterilmez.

## C. Onay kapıları

**Kullanıcı onayı gerekiyor; yapılmadı:** Gerçek TC/telefon imhası,saklama süreleri,hukuk/sözleşme yayını,Aiven işlemleri; üç yeni migration’ın canlı uygulanması; kilidin görsel kabulü;sürüm;commit/push/deploy. Yerel teknik kabul bunlar için onay değildir.

Orijinal54 SQL aynı;55/56/57 yalnız görev DB’sinde. Bağımlılık/paket kilidi değişmedi. Google veya analitik açılmadı. [İşletim/geri dönüş](v210-continuation-operations.md),[envanter eki](v210-continuation-data-inventory.md),[iki P0 incelemesi](v210-opening-errors.md).
