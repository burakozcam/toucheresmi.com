# v1.7.4 Neon optimizasyon çalışma planı

11 Aralık 2026. Mevcut v1.7.4 ve kurum kimliği eki korunur. Üretim rakamları kullanıcının ölçümüdür; sayaçların zaman penceresi bilinmez. Canlı DB sorgusu/yedek/migration, servis açma/taşıma, commit/push veya deploy yapılmaz.

1. Mevcut kaynağın bağımsız yerel başlangıç kopyası; SQL/JSON/auth/SSR/polling kaynak envanteri ve aynı sentetik veriyle ölçüm.
2. Public metadata/JSON projeksiyonları; avatarın rutin auth'tan ayrılması, istek içi güvenlik tekrarlarının azaltılması.
3. Public veri için çok süreçli, kilitli/atomik dosya cache'i; yazılarda ortak invalidation ve kesintide güvenli davranış. Kişisel veri cache dışında.
4. Snapshot liste/öğrenci okumalarını kapsamlı SQL projeksiyonlarıyla azaltma; mevcut hesaplama/ortalama/revizyon doğruluğu testleri.
5. Frontend yinelenen/prefetch/polling ve sağlık sorguları; sınırlı timeout ve kesinti/geri geliş kabulü.
6. PostgreSQL 18'de izole dump/restore; güncel ücretsiz alternatifler ve kapasite hesabı; kanıtlı önce/sonra raporu.

Yerel uygulama ve kabul tamamlandı: [sonuç raporu](v174-neon-report.md), [karşılaştırmalar](v174-neon-measurements.md), [sorgu envanteri](v174-neon-query-inventory.tsv). Üretim transfer ölçümü/cPanel kabulü/gerçek dump ve sağlayıcı geçişi açık onaylı dış işler olarak kalır.
