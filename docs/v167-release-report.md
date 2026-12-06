# KurumsalSınav v1.6.7 — yerel teslim

**Tamamlandı — 7 Aralık 2026.** Başlangıç/bitiş HEAD’i `910e9cb`; önceki v1.6.6 ve kullanıcının belge/PDF değişiklikleri korundu. Commit, push, canlı dağıtım, üretim DB işlemi, paket yükseltmesi veya yeni servis yoktur.

- Bayi girişine **Şifremi unuttum** eklendi: kriptografik 6 haneli kod, 10 dakika, 5 yanlış deneme, sunucuda 60 saniye yeniden gönderme ve ortak IP/hesap sınırı. Hesap varlığı/pasifliği/rolü dış yanıttan öğrenilmez. Kodlar mevcut MFA anahtarıyla amaca/işleme bağlı HMAC olarak saklanır; doğrulanmış şifre belirleme izni kısa süreli ve tek kullanımlıktır. E-posta veya bayi ilişkisi değişirse eski izin kullanılamaz.
- Mevcut üyelik yönetiminde iki ayrı gönderim ve filtreli **Şifre işlemleri takibi** vardır. Yalnız etkin bayi, doğrudan süper admin ve son 5 dakikada MFA doğrulaması kabul edilir. Kayıtlı adres kullanılır; yönetici kod/parola görmez. İstanbul saatleri, gerçek SMTP kabulü/hatası, kullanım, iptal ve süre dolumu gösterilir.
- Güçlü geçici parola **üretimden itibaren 30 dakika ve bir başarılı giriş** içindir. MFA korunur; tüketim ve sınırlı oturum aynı kullanıcı kilidi/transaction içinde oluşur. Kalıcı parola belirlenene kadar sunucu yalnız hesap durumu/şifre/çıkışa izin verir. Gönderim hatası mevcut parolayı veya açık oturumu bozmaz.
- Başarılı şifre değişimi eski oturumları, güvenilir cihazları ve diğer kurtarma izinlerini atomik iptal eder; MFA sırrı/kurtarma kodları ve hesap ilişkileri korunur. Eski elle yönetici şifre değiştirme yolu da güncel MFA, audit, oturum iptali ve zorunlu ilk değişim kurallarına bağlandı.
- Nodemailer mevcut ayarlarla ortak servise alındı; iletişim formunun alıcı/reply-to/kayıt davranışı korundu. Dört güvenlik mesajı ortak HTML/düz metin ve gerçek markadan türetilmiş PNG/CID kullanır. Linkler `WEB_ORIGIN` kaynaklıdır; sırlar log/audit/görsele yazılmaz. SMTP kabulü **alıcı teslimi** olarak sunulmaz.
- Ana sayfadaki şeffaf gerçek K, **−18° / %6 opaklık** ve görünür katmanla uygulanır. Karne için 720 px / 91.422 bayt önizleme eklendi; 1980 px / 139.258 bayt özgün görselin büyütme bağlantısı korunur. Kampüs motoru ilk yüke eklenmedi.

## Hedefli doğrulama

- **419 farklı birim kontrolü doğrulandı:** genel paket bir kez 417/418; yeni satır kilidini tanımayan eski test taklidi düzeltildikten sonra ilgili v142 dosyası 4/4 ve son v167 dosyası 5/5 geçti. Tam paket tekrar çalıştırılmadı. Test Merkezi bu koşumları ayrı kaydederek son sonuçları birleştirir.
- **20 gerçek HTTP/PostgreSQL güvenlik grubu:** OTP/izin tekrarı ve yarışları, süre/deneme/yeniden gönderme sınırları, rol/adres kapsamı, SMTP hatası, eski oturum/cihaz iptali, geçici parola/MFA/sınırlı API, eşzamanlı gönderim ve eski elle şifre yolu geçti.
- **3 migration koruma kontrolü**, **7 hedefli Chromium grubu**, e-postaların mobil DOM/kapalı görsel kontrolü ve son ana sayfanın **2 genişlikte görüntüsüz geometri kontrolü** geçti. Önceki kampüs/FMT/blog görsel matrisleri çalıştırılmadı.
- API/Web üretim derlemeleri ve tip kontrolü, Prisma validate, statik dosya izinleri ve `git diff --check` temiz. Yardım envanteri 1.025 kontrol, etiket incelemesi bekleyen 0.
- **Toplam tam 4 yeni ekran görüntüsü / 4 çekim girişimi.** Ara kare, tekrar çekim, video, kolaj veya yeni galeri yok. Görsel inceleme sonrası tam genişlik lacivert arka planın kırpılması kaldırıldı; son hal DOM ile kontrol edildi, bütçe nedeniyle tekrar çekilmedi. Ana sayfa karesi bu son küçük CSS düzeltmesinden öncedir.

[Dört görüntü: masaüstü kurtarma](v167-gorseller/recovery-desktop.png) · [mobil başarı](v167-gorseller/recovery-mobile.png) · [yönetici işlemleri](v167-gorseller/admin-password-actions.png) · [çapraz K](v167-gorseller/home-diagonal-k.png). [Makine özeti](v167-acceptance.json).

## Üç yeni hız koşumu

Önceki `test-results/v166/performance-after.json` yeniden ölçülmeden kullanıldı. Aynı Chromium 158, 1366×768, yeni context/devre dışı cache, reduced-motion, localhost/40 ms kamusal API; CPU/ağ kısıtlaması yok. İlk soğuk koşum ayrıca görülebilir.

| Ölçüt | Önce: v1.6.6 | Sonra: v1.6.7 |
|---|---:|---:|
| LCP/FCP üç koşum · ms | 604 / 280 / 300 | 452 / 216 / 212 |
| LCP ortanca · ms | 300 | 216 |
| Başlangıç transferi ortanca · bayt | 557.609 | 510.348 |
| İlk JS / CSS · bayt | 190.278 / 92.920 | 190.315 / 93.325 |
| Ağ isteği / canvas | 35 / 0 | 35 / 0 |

LCP öğesi karne önizlemesidir. Aktarım yaklaşık 47 KB (%8,5) azaldı; yerel örneklemde iyileşme gözlendi. Üç koşum üretim gerilemesi/iyileşmesi veya saha INP garantisi değildir. 212 ms bu tabloda **yeni ölçülen LCP**’dir; kullanıcının önceki metrik türü bilinmeyen 212 ms değeriyle eş tutulmaz. Ham kayıtlar Git dışında `test-results/v167` altındadır.

## Yayın sırasında kullanıcıya kalanlar

1. Normal kontrollü yayın sürecinde additive `20261207010000_v167_password_operations` migration’ını uygulayın. Burada yalnız yeni atılabilir `localhost:55487/ks_v167` üzerinde önceki şemadan yükseltildi; eski parola/MFA/oturum/cihaz kayıtları korundu. Mevcut SMTP, `WEB_ORIGIN`, `JWT_SECRET` ve `MFA_ENCRYPTION_KEY` kullanılır; yeni sır gerekmiyor, mevcut anahtarları değiştirmeyin.
2. Kullanıcıya ait kontrollü bir bayi hesabında gerçek gelen kutusuyla kurtarma → yeni parola → normal/MFA girişini; ardından yönetici kod/geçici parola gönderimini kontrol edin. Spam/gelen kutusu teslimini de kullanıcı doğrulamalıdır.

Yerelde yalnız sahte posta taşıyıcısı kullanıldı; gerçek bayiye test mesajı gönderilmedi. Gmail/Outlook istemci görünümü, gerçek teslim/bounce, fiziksel cihaz ve üretim hosting kabulü yapılmadı. Bu görevin test sunucuları ve atılabilir konteyneri durduruldu.
