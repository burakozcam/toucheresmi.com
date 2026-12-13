# v1.7.7 Google kimlik doğrulama hazırlığı

13 Aralık 2026. **Google ile giriş, kayıt ve hesap bağlama kapalıdır.** Bu belge uygulanmış OAuth hizmeti veya güvenlik sertifikasyonu değildir. Gerçek Google girişi test edilmedi. Kullanıcıya çalışmayan Google düğmesi gösterilmez. reCAPTCHA mevcut haliyle korunur; OAuth ayrı Google Cloud projesi/istemcisi/yapılandırması gerektirir.

## Bu sürümde uygulanan

- Mevcut parola, reCAPTCHA, MFA, rate limit, oturum ve rol denetimleri korunur.
- Sunucuda dondurulmuş kapalı hazırlık politikası ve bunu doğrulayan testler bulunur. Bu politika etkinleştirme arayüzü sunmaz.
- OAuth yönlendirme/callback, token kabul etme, kimlik bağlama veya yeni hesap oluşturma uç noktası eklenmedi. Client ID/Secret üretilmedi; secret/env değişmedi.
- Google için Prisma modeli/migration eklenmedi; OAuth için kalıcı kimlik ilişkisi yoktur. Ayrı kullanıcı onayıyla yalnız kurum logosu için SchoolLogo ve 49. migration eklendi; eski 48 migration korunur. Aşağıdaki öneri onay bekler.

## Planlanan yetki modeli

Üyelik `User.role` ve mevcut kurum/bayi/öğrenci ilişkileriyle, giriş yöntemi ise ayrı sağlayıcı kimliğiyle temsil edilir. Google'a bağlanma rolü değiştirmez. OAuth isteklerinin rol/profileType/institutionId/dealerId alanları kabul edilmez. Yeni kayıt yalnız sunucunun seçtiği `MEMBER` rolüyle ve mevcut standart üyelik/araç sınırlarıyla yapılır. Ücretsiz araçlara yeni oturum engeli eklenmez. Sonraki üyelik dönüşümü mevcut yetkili yönetim işlemiyle yapılır; eski Google izni yeni role taşınmaz.

| Mevcut üyelik | Yeni Google kaydı: gelecek politika | Bağlama: gelecek ilk politika | Bu sürüm |
|---|---|---|---|
| Standart üye (`MEMBER`) | Açılabilir | Açılabilir | Kapalı |
| Öğrenci (`STUDENT`) | Kapalı | Kapalı | Kapalı |
| Veli (`PARENT`) | Kapalı | Kapalı | Kapalı |
| Öğretmen | Ayrı Prisma rolü yok; mevcut üyelik/ilişki incelenir | Kapalı | Kapalı |
| Kurum (`SCHOOL_ADMIN`) | Kapalı | Kapalı | Kapalı |
| Bayi (`DEALER`) | Kapalı | Kapalı | Kapalı |
| Admin (`SUPER_ADMIN`) | Kapalı | Kapalı | Kapalı |
| Geçici erişim (`TEMPORARY`) | Kapalı | Kapalı | Kapalı |

Kalıcı yönetim politikasında `enabled`, `newMemberRegistration`, `linkExisting`, `signIn` ayrı olacak; her biri ayrıca rol bazında kontrol edilecek. Her başlatma ve callback'te güncel sunucu politikası okunacak; frontend toggle yetki kaynağı olmayacak. Sınırlı ömürlü cache ve mevcut invalidation kullanılacak; polling yok. Politika değişimi MFA step-up ve audit gerektirecek. Acil kapatma tüm Google işlemlerini durduracak, mevcut parola girişini koruyacak.

## Google Cloud hazırlığı — henüz yapılmadı

Google, test ve üretim için ayrı proje/istemci kullanılmasını; yalnız sahip olunan alanların, gerekli scope'ların ve güvenli yönlendirmelerin tanımlanmasını ister. Üretim uygulamasının marka ve gizlilik bilgilerinin erişilebilir olması, kullanılan scope ve yayın durumuna göre doğrulama adımlarının tamamlanması gerekir. [Google üretim politikaları](https://developers.google.com/identity/protocols/oauth2/production-readiness/policy-compliance).

1. Yetkili proje sahibi ayrı test ve canlı projeleri açar; IAM yetkileri en az ayrıcalıkla verilir, destek ve güvenlik irtibatları belirlenir.
2. Google Auth Platform içindeki Branding / Audience / Data Access ve OAuth consent screen ayarlanır. Uygulama adı KurumsalSınav, gerçek ana sayfa, destek, gizlilik ve kullanım koşulları bağlantıları kullanılır. Sahiplik doğrulaması gereken `kurumsalsinav.com` alanı doğrulanır. Test projesinde yalnız belirlenen test kullanıcıları eklenir.
3. Her proje için “Web application” OAuth istemcisi oluşturulur. Önerilen ve **henüz mevcut olmayan** callback'ler:
   - Yerel test: `http://localhost:4000/api/auth/google/callback`
   - Canlı: `https://api.kurumsalsinav.com/api/auth/google/callback`
   - Web dönüşleri yalnız sunucuda sabit `/araclar` ve yetkili hesap güvenliği ekranı gibi iç hedeflerdir; istemciden callback URL alınmaz. Canlı istemciye localhost veya joker URI eklenmez. cPanel/Cloudflare proxy başlıkları, origin ve TLS önceden doğrulanır.
4. Gelecekte sunucuya özel `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET`, `GOOGLE_OAUTH_REDIRECT_URI` tanımlanır. Bunlar `NEXT_PUBLIC_*` olmaz; secret repoda, argv'de, logda veya istemcide bulunmaz. Bu sürümde boş örnek env değişikliği bile yapılmadı.
5. Kimlik doğrulama için minimum `openid email` scope tasarlanır; `profile` ancak ayrıca gerekirse değerlendirilir. Drive/Gmail/Calendar izni ve offline erişim istenmez. Access/refresh token kalıcı saklanmaz. Consent ve Google doğrulaması, gerçek scope/marka/yayın gereksinimleriyle tekrar kontrol edilmeden canlı açılmaz.
6. Veri aktarımı, aydınlatma, hesap silme/bağlantı iptali ve öğrencilerde yaş/veli onayı için yetkili kişisel veri değerlendirmesi tamamlanır. Mevcut güvenlik/gizlilik metninin yeterli olduğu varsayılmaz.

Google OIDC sunucu akışı, kayıtlı redirect URI ve doğrulanan ID token kullanır. Kalıcı sağlayıcı kimliği `sub` olmalıdır; e-posta kimlik anahtarı değildir. [Google OpenID Connect](https://developers.google.com/identity/openid-connect/openid-connect). Sunucuda kod değişimi için bakımı yapılan, incelenmiş bir OIDC kütüphanesi seçimi ayrıca dependency onayına sunulacaktır; elde JWT/OIDC doğrulayıcı yazılmayacaktır. [Google sunucu uygulaması rehberi](https://developers.google.com/identity/protocols/oauth2/web-server).

## Planlanan işlem ve token güvenliği

- OAuth 2.0 / OIDC Authorization Code + PKCE `S256`. İstek başına kriptografik rastgele `state`, `nonce`, verifier; yalnız state digest ve gerekli kısa ömürlü işlem bilgisi sunucuda. İşlem niyeti (`register`, `login`, `link`) başlangıçta sabitlenir, callback'te değiştirilemez.
- State, tarayıcıdaki Secure/HttpOnly/SameSite=Lax işlem cookie'sine ve bağlamına bağlanır. Hesap bağlamada ayrıca mevcut oturum kimliği/sürümü bağlanır. Oturum kapanır/değişirse callback reddedilir. Başlatma, bağlama/değiştirme/kaldırmada Origin/CSRF kontrolü; login CSRF için de aynı tarayıcı/işlem bağı.
- İşlem 5 dakika ömürlü ve atomik tek kullanımlık tüketilir; iki Passenger worker'ında aynı callback yalnız bir kez başarılı olabilir. Eski state/verifier/kod veya token tekrarında yeni oturum açılmaz. Sunucu saati ve sınırlı clock skew kontrol edilir.
- Kod yalnız sabit Google token endpoint'inde, aynı redirect URI/istemci/verifier ile değiştirilir. `state` yoksa/yanlışsa kod değişimi yapılmaz. Metadata/JWKS yalnız güvenilen sabit issuer'dan alınır; token `jku`/`x5u` hedefleri izlenmez. JWKS cache, zaman aşımı, boyut ve yenileme sınırı bulunur; bilinmeyen kid ile sınırsız ağ isteği tetiklenmez.
- ID token: izinli algoritma/imza, issuer (`accounts.google.com` veya `https://accounts.google.com`), tam client audience, gerekiyorsa `azp`, `exp`, `iat`, nonce, boş olmayan `sub`, `email_verified=true`. Başka uygulamaya ait, süresi geçmiş veya imzasız token reddedilir. Access token kimlik kanıtı olarak kullanılmaz. PKCE, nonce veya issuer kontrolü başarısızlığında geri dönüş akışı gevşetilmez.
- Sağlayıcı eşlemesi yalnız `(provider='google', subject=sub)`. E-posta aynıysa mevcut kullanıcıya otomatik bağlama/birleştirme yok; kayıt çakışmasında mevcut yöntemle oturum açıp bağlama istenir. Mevcut hesabın varlığını açıklayan yanıt verilmez. E-posta değişimi sahiplik devretmez.
- Callback, `User` aktifliğini, rolü, bağlı kurum/bayi ve mevcut erişim kapsamını yeniden okur. Pasif/engelli hesabın bütün giriş yöntemleri reddedilir. Yeni bağlantı rol değiştirmez. Rol değiştiyse yeni rolün politikası tekrar uygulanır.
- Mevcut MFA gereksinimi `completePasswordLogin` ile paylaşılan, giriş yöntemi adından bağımsız bir tamamlayıcıya ayrılacak; bu ayrıştırma henüz yapılmadı. Google doğrulaması MFA işareti sayılmaz. Mevcut session sürümü/credential bağları, güvenli cookie/device ve iptal kontrolleri korunur; oturum yalnız tüm kapılardan sonra döndürülür.
- Dönüş hedefi sunucunun sabit izin listesindeki iç yol olur. `//`, mutlak URL, kodlanmış protokol, ters eğik çizgi ve kullanıcı kontrollü host reddedilir. URL'ye token/parola koyulmaz; callback loglarında code/state/token redakte edilir.
- Başlatma/callback için ayrı IP + işlem/hesap limitleri, bağlantı işlemlerinde hesap başına limit. Var olan `RequestLimiter` ve audit altyapısıyla bütünleşir; başarısızlıklar sır veya token kaydetmez.

PKCE önerisi, işlem/tarayıcı bağı ve kod enjeksiyonuna karşı önlemler güncel OAuth güvenlik uygulamasıyla uyumludur; sağlayıcı desteği ve seçilen kütüphane davranışı entegrasyonda doğrulanmalıdır. [RFC 9700 §2.1.1](https://www.rfc-editor.org/rfc/rfc9700.html#section-2.1.1).

## Bağlama, değiştirme, kaldırma ve kurtarma

Gelecekte Hesap Ayarları → Giriş ve Güvenlik altında, sadece aktif oturumda gösterilir. Yakın parola doğrulaması (ör. 5 dakika) ve hesaba gerekli MFA aranır; Google callback'i yeniden kimlik doğrulamanın yerine geçmez. Başkasına bağlı subject reddedilir; DB unique constraint ve transaction yarışmayı da önler. Google değişimi yeni hesabın doğrulaması bitmeden eski bağlantıyı kaldırmaz. Kaldırmada çalışan parola/kurtarma yöntemi bulunması şarttır; güvenlik oturumları gözden geçirilip gerekli olanlar iptal edilir. Başarılı bağlama, değiştirme, kaldırma, çakışma ve politika değişiklikleri mevcut güvenli audit ile kaydedilir; hesap sahibine bildirim kanalı mevcut üyelik/iletişim kurallarına göre ayrıca kararlaştırılır.

Mevcut `SCHOOL_ADMIN` kullanıcıları doğrudan `schoolId` ile kuruma bağlıdır; aynı kurum için tek giriş hesabı oluşturma akışı vardır. `DEALER` hesabı da bayi kapsamındaki bütün işlemlere ulaşabilir. Bir çalışanın kişisel Google kimliğini bu paylaşımlı hesaba bağlamak kurum hesabını kalıcı devralma riski taşır. İlk politika kapalıdır. İsimli bireysel yetkili kullanıcı + kurum/bayi üyeliği/delegasyon modeli ayrı şema, yetki tasarımı ve onay gerektirir. Admin için ayrı güvenlik incelemesi, öğrenci/veli için yaş, veli onayı ve veri minimizasyonu incelemesi tamamlanmadan izin açılmaz.

## Şema ve dependency için ayrı onay bekleyen öneri

**Google için henüz Prisma modeli veya migration oluşturulmadı.** E-posta eşlemesi, avatar, capabilityOverrides veya mevcut session tablosu bu ilişkiyi saklamak için kullanılmaz.

- `AuthIdentity`: id, `userId → User`, provider, subject, gerektiği kanıtlanan doğrulanmış e-posta, createdAt/updatedAt. `@@unique([provider, subject])` zorunlu; ilk tasarımda `@@unique([userId, provider])` ile kullanıcı başına tek Google hesabı. İndeks userId. Token, Google profil fotoğrafı, doğum tarihi, refresh/access token yok. Silme/iptal politikası veri minimizasyonuna göre kararlaştırılacak.
- `OAuthTransaction`: id/stateDigest unique, cookie/oturum bağı digest, intent, nullable initiatorUserId, nonce digest, verifier'ın kısa süreli şifreli hali, sabit dönüş anahtarı, expiresAt, consumedAt. Süre dolumu indeksi, kısıtlı ömür ve mevcut bakım işiyle temizlik. Process memory yeterli değildir: Passenger worker'ları ve yeniden başlama paylaşmalıdır. Kalıcı KV seçeneği varsa ayrıca değerlendirilir; yeni servis bağımlılığı da onay gerektirir.
- `AuthMethodPolicy`: tek sürümlü yönetim politikası veya uygun ayrı güvenlik ayarı, optimistic concurrency, audit bağı. Genel mağaza ayarları bu amaçla kullanılmaz.
- Parola ile giriş alanları zorunludur: `User.passwordHash` boş geçilemez. Google-only MEMBER için mevcut `!PASSWORD_NOT_SET` benzeri parola girişini reddeden sentinelin güvenlik incelemesi ve parola oluşturma/kurtarma akışı gerekir. Rastgele ortak parola konulmaz; Google-only hesaplara parola varmış gibi davranılmaz. Bunun şemasız güvenle uygulanabilirliği ayrı geliştirmede kanıtlanır.
- OIDC kütüphanesi ve gerekiyorsa yeni şema için kullanıcı onayı alınır. Prisma 6.19.3/Node22/Next mevcut sürümüyle, cPanel platformuyla uyumluluğu ayrıca test edilir. Onaylanmadan dependency/lock değişmez.

## Gelecek entegrasyon kabul matrisi — bu sürümde OAuth olarak çalıştırılmadı

| Saldırı / durum | Beklenen sunucu sonucu |
|---|---|
| Client rol=admin/kurum, profileType veya institutionId | Yeni kayıt yalnız MEMBER; parametrelerden ayrıcalık çıkmaz |
| Kurum e-postasıyla aynı Google e-postası | Otomatik birleştirme yok |
| Başka kullanıcıya bağlı sub; eşzamanlı iki bağlama | Conflict; bir tek sahip, eski bağlantı korunur |
| Yanlış issuer/audience/azp/imza/nonce, expired/unverified email | Token reddi, oturum yok |
| Eksik/yanlış state, başka tarayıcı, eski cookie, PKCE yok/yanlış | Callback reddi, kod değişimi veya oturum yok |
| İki worker'da kod/state/token replay | Bir tek tüketim; yeniden kullanım reddi |
| Pasif hesap; rol değişimi; kurum/bayi kapsamı | Güncel izinle ret veya dar kapsam |
| MFA gerekli hesap | Mevcut challenge/setup/step-up zorunlu |
| Open redirect; callback parametre enjeksiyonu | Sabit izinli iç hedef veya ret |
| Oturumsuz/eski step-up ile bağlama/kaldırma | Ret; geçerli parola girişi korunur |
| Google/network/JWKS kesintisi veya limiter | Kontrollü hata; alternatif parola girişi çalışır |
| Acil kapatma, policy race, deploy restart | Başlatma ve callback kapalı; bekleyen işlem geçemez |
| Hesap kurtarma/son yöntem kaldırma | Hesap kilitlenmez; doğrulanmış kurtarma şart |

## Aktivasyon ve geri dönüş kapısı

Önce şema/dependency, bireysel hesap modeli gereken roller ve güvenlik tasarımı onaylanır. Ardından test projesiyle izole DB/gerçek Google test kullanıcıları, migration/backfill/unique çakışmaları, MFA ve iki Passenger worker yarışı sınanır. Gizlilik/Google Cloud hazırlığı ve ayrı yayın onayı tamamlanır. İlk aktivasyon yalnız standart üyeyle sınırlı tutulur. Sunucu kill switch tüm başlangıç/callback yollarında etkili olmadan yayın yapılmaz. Geri dönüşte policy kapatılır, bekleyen transaction'lar iptal edilir; Google'a bağlı olarak açılan oturumların iptali ayrıca uygulanır. User/kurum verileri ve parola yöntemi korunur; kimlik tablosu aceleyle silinmez. Bu sürümde aktivasyon yoktur.
