# v2.1.0 kalan işler — işletim ve onay kapıları

21–22 Aralık 2026. Bu belge önceki yayın planını tarihsel olarak korur ve yeni yerel değişiklikleri ekler. Komutlar canlıda çalıştırılmadı. Paketler 2.0.2; sürüm artırma, commit/push, yayın ve canlı migration için ayrı kullanıcı onayı gerekir.

## Eklemeli migration ve geri dönüş

Orijinal 54 SQL değişmez. Yeni üç migration sırasıyla:

1. `20261221010000_yks_student_grants`: mevcut portal/kurum/öğrenci/kaynak/sürüm bağlarına açık, süreli öğrenci izni. Eski öğrenci ID’leri, kodları ve grant’ları yeniden oluşturulmaz.
2. `20261221020000_yks_general_and_grant_scope`: genel lise yayın anahtarı ve açık net kuralı; kurum/portal/öğrenci/sürüm kapsamının DB kontrolü.
3. `20261221030000_google_identity_flows`: isteğe bağlı Google `sub` bağlantısı ve süreli protokol durumu. Hiçbir eski hesap kendiliğinden bağlanmaz.

Yerel kabul yalnız 127.0.0.1:55438 / `ks_v210_continuation` adlı görev DB’sindedir. Önce 54 orijinal, sonra üç eklemeli migration uygulandı. Gerçek şema veya canlı tablo okunmadı.

Onaylı yayın öncesinde ayrı yedek/geri yükleme provası, uygulanacak 57 migration’ın checksum/geçmiş incelemesi ve onaylı migration planı gerekir. Quick Publish’in salt okunur DB kapısı bekleyen migration varken yayını durdurur; migration uygulamaz. Yeni Prisma Client, aynı şema ve bağımlılık kilidinden hazırlanmalıdır. Runtime’da yeni `migrations-manifest.json`, beklenen SQL checksum’larını sağlık ekranıyla karşılaştırır. “Kontrol edilemiyor” başarılı kabul değildir.

Uygulama geri dönüşü ile şema geri dönüşü ayrıdır. Yeni grant veya Google bağı oluşmuşsa tablo düşürme/`migrate reset` geri dönüş yöntemi değildir. Önceki uygulama bu ek tabloları kullanmaz; yedek ve bütünlük incelemesi olmadan silinmez. Quick Publish dosya yedeği kullanıcı storage’ını veya DB’yi kopyalamaz.

## Eski sekmeler ve iki build

Statik dosyalar runtime dosyalarından, BUILD_ID ise en son aktarılır. Araç yalnız kendi manifestine kaydettiği varlıkları yönetir; güncel ve bir önceki build korunur. Daha eski yönetilen varlık yalnız checksum’u değişmemişse kaldırılır. Bilinmeyen/eski kullanıcı dosyaları temizlenmez. Manifest/yol/ölçü sınırı doğrulanamazsa işlem durur. Dosya yedeği ve geri dönüşte statikler önce geri gelir.

İki gerçek Next üretim build’i yerelde farklı sunucularda ve aynı origin’i temsil eden bir geçiş proxy’sinde sınanır. Bu, cPanel/Passenger’ın bütün runtime dosyalarını atomik değiştirdiğinin kanıtı değildir. Mevcut yerinde kopyalama sırasında hosting’in istek kesme/drain/yeniden başlatma davranışı ayrıca kabul edilmelidir; kesintisiz veya sınırsız eski sekme desteği sözü verilmez. Hosting güvenlik bloğu, tek canlı config ve özel cache kuralları korunur. Sürekli eski build biriktirilmez.

## Google’ın etkinleştirilmesi

Varsayılan kapalıdır. Sunucuda tümü birlikte gerekir: `GOOGLE_OAUTH_ENABLED=true`, gerçek `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_OAUTH_REDIRECT_URI`; doğru HTTPS `WEB_ORIGIN` ve mevcut sunucu şifreleme/MFA anahtarları. Secret istemciye, depoya veya loga konmaz. Bu çalışmada gerçek değer hazırlanmadı ve hizmet açılmadı.

Google Console’da Web application istemcisinin yetkili callback’i gerçek API HTTPS alan adındaki **`/api/auth/google/callback`** olmalıdır. Sonuç ekranı Web’de `/google-ile-giris`tir; Console callback’i bu ekran değildir. API/Web’in aynı site altındaki HTTPS alanlarında olması, Secure/HttpOnly/Lax protokol çerezinin callback ve tamamlama isteğinde taşınması ve CORS’un yalnız WEB_ORIGIN’e izin vermesi gerçek ortamda doğrulanır. İlgisiz iki site arasında çerez politikasını gevşeterek çalıştırılmaz.

Kapsam `openid email`; profil, Drive veya offline/refresh yetkisi istenmez. Mevcut hesap sahibi şifresiyle bağlamayı başlatır. E-posta eşitliğinden hesap birleştirme, yeni üye oluşturma veya rol verme yapılmaz. İmzalı Google `sub` bağlantısı, nonce/state/PKCE ve tarayıcı bağı doğrulanır. Sonuç URL’sindeki tek kullanımlık bilet JWT değildir; ekran URL’yi temizler. Mevcut MFA, güvenilir cihaz, şifre değiştirme ve rol kısıtları devam eder. Bağ kaldırma, bekleyen Google MFA izinlerini ve diğer oturumları geçersizleştirir.

Protokol izni 10 dakika geçerlidir. Tüketilen akışın nonce/PKCE/tarayıcı sırları temizlenir; yeni akış başlatılırken süresi dolanların sırları da temizlenir. Kullanılmayan eski satırların fiziksel DB saklama süresi ayrıca onaylanmalıdır; süre dolması “kayıt imha edildi” anlamına gelmez. Kalıcı GoogleIdentity, mevcut hesap ID’si ve `sub` içerir; sağlayıcı e-postası/profili veya erişim/refresh token’ı saklanmaz. Yeni üçüncü taraf aktarımı/KVKK ve gerçek sağlayıcı kabulü işletmeci/hukuk/Console sürecidir.

Kaynaklar: [Google OpenID Connect](https://developers.google.com/identity/openid-connect/openid-connect), [Web sunucusu OAuth akışı](https://developers.google.com/identity/protocols/oauth2/web-server). Gerçek Console/consent ekranı ve sağlayıcı bağlantısı bu belgelerin okunmasıyla tamamlanmış olmaz.

## Öğrenciye sonuç açma

Kurum, güncel sonuçtaki doğrulanmış öğrenci ID’sini seçer; tam numara/ad ve kurum/yıl ile mevcut portal veya mevcut öğrenci hesabı bağlantısını açıkça hazırlar. Yeni kişisel kod yalnız oluşturma yanıtında görünür; yalnız ilgili kişiye güvenli teslim kurum sorumluluğudur. Var olan kod sessizce değiştirilmez. Sonuç sürümü, portal sürümü ve son gün ayrıca seçilir. Yeni değerlendirme sürümü eski izni kendiliğinden genişletmez.

Öğrenci mevcut hesap veya kişisel kod oturumuyla erişir. Ad/numara bir erişim anahtarı değildir. Kaynak/anahtar/FMT/puan/bağ güncelliği ve iptal edilmiş oturumlar tekrar kontrol edilir. Kurum/sınıf ortalaması seçili kaynağın uygun katılımcılarıdır. Çoklu kaynak raporu en fazla 20 kaynak / 5000 satırdır; tekil öğrenci ve kaynak katılımı ayrı sayılır. Karşılaştırmalar tür/dil/yapı/net kuralına göre ayrılır. Kurum nüfusu ve katılım yüzdesi üretilmez.

## Eski veri ve gizlilik

`scripts/privacy-legacy-cleanup.cjs`, açıkça izole test ortamı ve tam loopback DB kapısı olmadan çalışmaz. Varsayılan salt sayım/dry-run’dır. `--apply-synthetic --approve=SYNTHETIC_ONLY`, mevcut ve son beş dakikada MFA doğrulanmış gerçek SUPER_ADMIN test oturumu ister; telefon alanları ve artık kullanılmayan portal identityHash alanı 1–100’lük transaction’larla temizlenir. Sayısal audit, yeniden çalıştırmada sıfır değişiklik, ID/FK/kod/identityKey/grant korunması sınanır. Gerçek imha yolu açılmaz.

YksStudent immutable identityHash, eski immutable JSON sürümleri, hash tabanlı eski ilişki anahtarları, şifreli arşivler, audit/log/indirilmiş PDF/Excel ve yedekler ayrı ilişki ve saklama incelemesi gerektirir. Bu araç bunları temizlediğini veya tam anonimleştirdiğini söylemez. İmha öncesi geri yüklemenin veriyi geri getirmesi de değerlendirilmelidir.

Gizlilik merkezi başvuru sahibine kendi yazışmasını, admin’e yetkili gelen kutusu/durum yönetimini; kuruma yalnız kendi izin verilen işlem metadata’sını gösterir. Portal iptali kişisel kod ve ona bağlı YKS erişimini kapatır. Bağımsız hesap, LGS ve dosya paylaşımı ayrı yetkilerdir. Kimlik/veli/temsil belgesi değerlendirmesi insan sürecidir; başvuru açmak veri teslimi veya silme onayı sayılmaz.
