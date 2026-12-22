# v2.1.0 — son migration ve geriye uyum incelemesi

22 Aralık 2026. Kullanıcı yerel teknik kabulü, 2.1.0 sürümünü ve main commit/push işlemini onayladı. Bu inceleme kaynak SQL ve önceki izole PostgreSQL kanıtları üzerindedir; canlı DB okunmadı veya değiştirilmedi. [57 SQL checksum manifesti](v210-migration-checksums.sha256), [önceki kabul](v210-continuation-results.md), [uygulama sırası](v210-cpanel-release.md).

| Migration | Son inceleme | Geriye uyum / sınır |
| --- | --- | --- |
| `20261221010000_yks_student_grants` | Yeni grant tablosu, PK, portal/kaynak tekilliği, iki arama indeksi; mevcut portal/kurum/öğrenci/kaynak/değerlendirme FK’leri. | Backfill, UPDATE/DELETE veya eski ID değişimi yok. Eski uygulama tabloyu kullanmaz. Yeni grant bağlandıktan sonra parent silme `RESTRICT` olur; bu beklenen bütünlük korumasıdır, eski silme ekranlarının aynı davranacağı söylenemez. |
| `20261221020000_yks_general_and_grant_scope` | Mevcut HIGH yayın sınırını TYT/AYT/YDT yanında LISE_GENEL’e genişletir. Genel lise INSERT’ünde açık tam sayı 0–10 net böleni, puan/TYT bağı yasağı; grant INSERT/UPDATE’ünde aynı kurum ve kaynak-değerlendirme bağı. | Mevcut desteklenen türler korunur. Eski snapshot’lar yeniden hesaplanmaz veya taranarak değiştirilmez. Yeni INSERT’ler yeni kuralı sağlamalıdır. `CREATE OR REPLACE` edilen tek fonksiyon, önceki YKS scope fonksiyonudur; eski migration düzenlenmez. |
| `20261221030000_google_identity_flows` | Yeni GoogleIdentity ve GoogleAuthFlow; kullanıcı/sub/state tekilliği, protokol aşama CHECK’leri, süre/aşama indeksi. | Mevcut hesap kendiliğinden bağlanmaz; kullanıcı/MFA/parola/rol alanı değişmez. CASCADE yalnız yeni bağlantı/akış satırlarına uygulanır. Google kapalıyken bu tabloların varlığı giriş özelliğini açmaz. |

Üç SQL’de mevcut veriye yönelik DELETE, TRUNCATE, DROP TABLE, toplu UPDATE, öğrenci yeniden numaralama veya eşleştirme yoktur. Yeni boş tablolardaki indeksler için mevcut büyük öğrenci tablosu yeniden indekslenmez. DDL ve FK/trigger oluşturma yine DB kilidi alabilir; canlı kilit/süre ölçümü yapılmadığından kontrollü bakım penceresi gerekir. Önceki 54 SQL başlangıç checksum’uyla aynı; toplam 57. Yeni üç dosyanın SHA-256 değerleri:

```text
0fee7c7942030133502b7bc152cf0d49d0c1d25413356f83a689b147749c7f79  20261221010000_yks_student_grants
4238a8caa62d3f18629f610edbdc40d16fd95c15990f98281fffafab2630bbff  20261221020000_yks_general_and_grant_scope
25b96c4b2b9de8bcc7bcdd83712726a50a69846bac54549dae3d70391a051cc7  20261221030000_google_identity_flows
```

SQL değişmediği için daha önceki gerçek PG18/57 migration, FK/transaction, genel lise/grant/Google kabulleri tekrar çalıştırılmadı. Sürüm hazırlığında checksum ve SQL yeniden incelendi; mevcut Prisma Client/DB kapısının hedefli testleri tekrar geçti. Kaynak şema ile üretilmiş Client karşılaştırması bu sürümde gereklidir; önceki “generate gerekmiyor” raporları tarihsel 2.0.2 kapsamındadır.

`migrate deploy` sıralı ve açık operatör adımıdır; Quick Publish migration veya generate yapmaz. Prisma’nın SQL’i kısmen uygulayıp hata bırakabileceği unutulmamalı: hata halinde durulur, `_prisma_migrations`/özel loglar incelenir. Otomatik `resolve --applied`, reset, db push veya geçmiş SQL’i değiştirme çözüm değildir.

Dosya rollback’i schema rollback’i değildir. Yeni veriler oluşmuşsa üç tabloyu/tetikleyiciyi düşürmek veya DB’yi eski yedeğe körlemesine döndürmek veri kaybettirir. Eski uygulama ve eklemeli Client/şema ile kontrollü geri dönüş yapılabilir; yeni genel lise/grant özellikleri eski arayüzde yönetilemez, RESTRICT bağları devam eder. Privacy düzeltmelerini geri alan eski API’ye dönüşte etkilenen yükleme/sonuç akışları kapalı tutulabilir. Yedeklenmiş eski Client ancak ayrıca gerekirse, API durmuşken geri alınır; DB/storage bu işlemle silinmez.
