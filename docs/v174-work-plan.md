# v1.7.4 çalışma planı

10 Aralık 2026. Başlangıç: ddaa8bb (v1.7.3). Kullanıcı v1.7.3 canlı yayınını doğruladı. `docs/v149-page-stage.patch` bağımsız kullanıcı dosyasıdır.

1. Mevcut mimari ve başlangıç regresyonu; yerel giriş ölçümü.
2. DB üzerinde tek aktif oturum, global yönetici kapsamı, yarış güvenliği ve Türkçe iptal bildirimi.
3. Kurum hesabı hazırlama, ilk parola, 8 karakter politikası, kurum yetkileri; ortak değerlendirme/sonuç motorunda kurum izolasyonu ve kimlik gizliliği.
4. Gerçek veriden yapılacak işler, toplu sonuç kaldırma, dosya tabanlı kalıcı ana sayfa istatistikleri.
5. Ortak özgün logo, giriş, rehberler, demo, asistan, seçim kutuları ve PDF işlem/navigasyon deneyimi.
6. Karne ortalaması/formülü ve grafikler; sorgu ve giriş optimizasyonu.
7. Regresyon, gerçek sentetik DB/HTTP, production build, tarayıcı/PDF görünüm kontrolleri; madde bazlı dürüst kabul raporu ve cPanel işletim belgesi.

Üretim DB'si, GitHub push ve canlı yayın yetkili değildir. Şema değişiklikleri yalnız yeni yerel sentetik DB'de denenir. Hosting süreleri yerel ölçümlerden ayrı tutulur. Ekte metinde anılan beş ekran görüntüsü bu çalışma girdilerinde bulunmadığından mevcut uygulama görselleri esas alınır.

11 Aralık 2026: Yerel uygulama, 458 regresyon, 54 Quick Deploy/kapı + 39 manuel yayın regresyonu, gerçek sentetik HTTP, 13 Chromium grubu ve PDF kabulü tamamlandı. Son durumlar, performans sınırları ve üretim ön koşulları [v1.7.4 teslim raporundadır](v174-release-report.md).

11 Aralık ek talep: yalnız kurum giriş kimliği/iletişim alanı ve hazırlama/şifre yönetimi değiştirildi. Ayrı nullable contactEmail migration’ı, 461 güncel regresyon, 5 yeni HTTP ve 4 hedefli tarayıcı grubu rapora eklendi; üretim/commit/push işlemi yoktur.

11 Aralık Neon ek talep: public ortak dosya cache/invalidation, metadata projeksiyonları, rutin auth/avatar ve görünür polling optimizasyonu; 20 akışta 120 yerel öncesi/sonrası ölçümü, PG18 sentetik dump/restore ve güvenlik regresyonları tamamlandı. Yeni optimizasyon migration/bağımlılık içermez. [Neon sonuç raporu](v174-neon-report.md) · [ölçüm tabloları](v174-neon-measurements.md). Canlı kota/dump/geçiş/yayın ayrıca onaylı dış işlerdir.
