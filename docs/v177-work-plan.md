# KurumsalSınav v1.7.7 çalışma planı

13 Aralık 2026. Başlangıç: `e6253279d8e618d0d89321a3b2f61d6f52191ac2` (v1.7.6). İlk geliştirme aşamasında commit/push/yayın yetkisi yoktu. Yerel sonuç ve commit/main push 14 Aralık 2026 tarihinde onaylandı; canlı migration/yayın halen ayrı onay bekler. Canlı DB, bağlantı ve CA ayarları kullanılmaz. İlgisiz `docs/v149-page-stage.patch` korunur.

1. Değişen ekranların önce kanıtını mevcut üretim Web paketiyle localhost üzerinde al.
2. Git geçmişindeki özgün animasyonlu `HeroReport` bileşenini geri getir; önemli tanıtımları kapalı ayrıntıdan çıkar, metin ve blog tarihlerini düzenle.
3. Asistanın DOM yapısını tek gövde, sabit başlık, tek mesaj kaydırma alanı ve ortak genişlikte yazma alanıyla yeniden kur. Veri/yetki/yanıt üretimi korunur.
4. Yayınevi ilişkisi üzerinden dar logo metadata'sını mevcut toplu sorgulara ekle; ortak logo bileşenini sınav görünümlerinde kullan.
5. Değerlendirme notunu kaldır; toplu içe aktarmada mevcut iş mantığına bağlı görsel dosya alanı, durumlar ve toggle'lar ekle.
6. Ortak giriş görselini mevcut karne/optik/başarı bileşenleriyle kur. Kurum yerel adres parçasını paylaşılan istemci/sunucu normalizasyonuyla tek aşamalı formda kullan.
7. Google için yalnız kapalı sunucu politikası ve mimari/hazırlık belgesi. OAuth uç noktası, canlı düğme, secret veya şema ekleme.
8. Genel test, API/Web production build, migration checksum ve deployment/cache testleri. Asistan: yedi genişlik, iki tema, boş/kısa/uzun/uzun yanıt/hata/yeni sohbet/yazma; gerçek tarayıcı ve görsel inceleme.
9. Odaklı önce/sonra galeri, kabul raporu, dosya manifesti ve onay sonrasına ait cPanel talimatları.

## İlk aşamadaki şema sınırı (onay öncesi)

`School` genel logo alanı içermez. `ExamReportLogo` zorunlu `schoolId + keyId` ilişkisiyle sınava bağlıdır ve görseli Text olarak tutar; genel kurum logosu için uygun değildir. `PublisherLogo` yalnız yayınevi içindir. `User.avatar` bireysel profil içindir. `capabilityOverrides` yetki alanıdır ve dosya metadata'sıyla kirletilmez. Logo yönetimi yeni güvenli dosya ilişkisi/alanı için ayrı onay bekler. Migration, tablo, dependency eklenmeyecek; bu iş tamamlanmış gösterilmeyecek. Öneri ve güvenlik/rapor entegrasyonu sürüm raporunda verilecek.

## Teslim durumu

Ana geliştirme tamamlandı. Kullanıcının sonraki açık onayıyla SchoolLogo ve yalnız ona ait 49. migration eklendi; kurum logosu tamamlandı. Google yalnız kapalı hazırlık ve mimari plan düzeyindedir. Kabul ve görsel inceleme sonuçları `v177-acceptance-tests.md`, nihai sayılar ve sınırlamalar `v177-release-report.md` içindedir. Commit/push/yayın yapılmadı.

## Onaylanan kurum logosu eki

13 Aralık 2026: Kullanıcı yalnız SchoolLogo modelini ve bir yeni migration’ı onayladı. Eski 48 migration değişmedi. Özel disk dosyası + DB metadata, bağımsız admin yönetimi, kurum/öğrenci kartları ve mevcut renkli karne başlığı entegrasyonu tamamlandı. Migration yalnız izole QA DB’de uygulandı. Eski tablo sayımları/checksum ve drift, dosya/rol güvenliği, gerçek CRUD/tarayıcı/PDF, gerekli regresyon/build kontrolleri sürüm raporuna işlendi. İlk şema sınırı bölümü onay öncesi kararı kaydeder; Google kapsamı halen kapalı ve onaysızdır.

## 14 Aralık yayın hazırlığı, ilk aşama

Onaylı test kaynakları ve Test Merkezi raporu manifestte korunur; üretilmiş test verileri ve çıktıları dahil edilmez. Nihai diff/migration/sürüm/gizli veri kontrolleri, yalnız manifest dosyalarıyla commit/main push ve Aiven/storage yedek altyapısının bağlantı açmadan hazırlığı yetkilidir. Canlı DB/migration/dump ve cPanel yayını bu aşamada yoktur. Ayrıntılar `v177-backup-preparation.md` içindedir.
