# Kurumsal Sınav çalışma kuralları

- Arayüz veya performans değişikliklerinde [tasarım ve performans kurallarını](docs/design-and-performance.md) uygulayın.

## Kapsam ve veri güvenliği

- Önce `git status`, `PROJECT_MEMORY.md` ve ilgili güncel teslim/ilerleme raporlarını okuyun. Commit edilmemiş kullanıcı ve SEO çalışmalarını koruyun.
- Commit, push, deploy, canlı sunucu/DB değişikliği ayrı açık kullanıcı yetkisi ister. BurakWeb projesine dokunmayın.
- Geliştirme/testte canlı DB ve gerçek öğrenci verisi kullanmayın. `.env`, özel storage, oturumlar, token'lar ve üretim yedeklerini çıktıya/Git'e taşımayın.
- Mevcut 54 migration SQL dosyasını değiştirmeyin. Gerekli yeni migration'ı eklemeli tasarlayın; canlıya uygulamayın. Migration yoksa gereksiz migrate/generate çalıştırmayın.
- Kurum kimliği, tam öğrenci numarası ve normalize ad soyad birlikte doğrulanmadan otomatik öğrenci eşleştirmeyin. Baştaki sıfırları koruyun; T.C. ve telefon alanlarını eşleştirme kriteri yapmayın.
- Mevcut yıldız/gökyüzü/giriş/kampüs/K watermark animasyonlarını koruyun. Kullanıcı yalnız ana sayfa kilidinin değişmesine izin verdiğinde giriş kilidini değiştirmeyin.
- PDF araçları yetkilendirmesi, CSRF/origin, oturum iptali ve Quick Publish/rollback güvenlik kapılarını koruyun.

## Risk bazlı doğrulama

- Küçük değişiklik: hedefli testler, gerekli tip kontrolü ve ilgili regresyonlar.
- Orta değişiklik: etkilenen modül ve entegrasyon testleri; uygun olduğunda hızlı tam paket.
- Büyük sürüm: tam mevcut paket, yeni özellik testleri, API/Web build, kritik tarayıcı kabulü, veri bütünlüğü, güvenlik, migration ve dağıtım/rollback doğrulaması.
- Aynı kod/ortam için başarılı pahalı testleri sebepsiz tekrarlamayın; kabul kanıtını ve kaynak kapsamını kaydedin.
- Hesaplama, öğrenci eşleştirme, kurum izolasyonu, kişisel veri, auth/yetki, silme, migration ve yayın/rollback alanlarında kapsamı daraltmayın.
- Testi geçirmek için assertion silmeyin, güvenlik kontrollerini gevşetmeyin. Eski ilgisiz hataları kaynağını belirterek ayrı raporlayın.
- Sentetik test DB'si kullanılıyorsa yalnız açıkça izin verilen loopback adresini kabul eden ortam kapısı kullanın.
- Laboratuvar sonuçlarını saha CWV veya hukuki uyumluluk kanıtı gibi sunmayın. Harici/hukuki onayları ve tamamlanmamış aşamaları açıkça belirtin.
