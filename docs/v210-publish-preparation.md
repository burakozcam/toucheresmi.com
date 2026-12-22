# v2.1.0 — onaylı yayın hazırlığı

22 Aralık 2026. Kullanıcı önceki yerel teknik kabulü, sürümü 2.1.0 yapmayı, bütün geliştirmeleri commit edip main’e push etmeyi açıkça onayladı. **Canlı sunucu/DB işlemlerini operatör yapacaktır; asistan deploy veya migration çalıştırmadı.** Önceki raporlardaki 2.0.2/onay bekleniyor ifadeleri kendi tarihsel kapsamını korur. Bu belge yeni yayın hazırlığının kaydıdır.

## Sürüm ve kapsam

- Kök/API/Web package sürümleri **2.1.0**; lock dosyasında yalnız kök sürüm ve üç proje/workspace kaydı güncellendi, bağımlılık çözümlemeleri aynı. Statik HTML fallback sürümü de 2.1.0.
- Mevcut bütün uygulama geliştirmeleri ve önceki SEO değişiklikleri kapsamdadır: genel lise, YKS öğrenci gelişimi, gizlilik/minimizasyon, çoklu kurum raporları, PDF/ZIP, ilk açılış ve sınırlı eski statik koruması. [Onaylı teknik kabul](v210-continuation-results.md), [commit dosya listesi](v210-commit-files.txt).
- Google varsayılan kapalı kalır; `.env.example` açıkça `GOOGLE_OAUTH_ENABLED=false` içerir. Gerçek Console/secret/sağlayıcı kabulü yoktur. Canlıdaki kalıcı false ayarı ve `/api/auth/providers` doğrulaması operatör komut planındadır.
- Eski kişisel veri silinmedi; imha aracı çalıştırılmadı. On KVKK taslağı yerelde `docs/kvkk-drafts` altında korunur ve Git ignore kapsamındadır; herkese açık depoya, build/deploy girdisine veya yayımlanmış politikalara alınmaz. Mevcut nihai politikalar değiştirilmedi. Test kabulü ve hukuk/hosting/aktarım kabulleri ayrıdır.

## Migration ve uyum

Orijinal **54/54 SQL** başlangıç hash’iyle aynı. Yeni üç SQL değişmedi; toplam 57 checksum [manifestte](v210-migration-checksums.sha256). [Son SQL ve geriye uyum incelemesi](v210-migration-review.md) tamamlandı. Yeni grant/Google tabloları, genel lise INSERT ve kurum/kaynak kapsam tetikleyicileri eklemelidir; mevcut öğrenci/sonuç/ID’leri yeniden yazmaz. Yeni grant bağlandıktan sonraki RESTRICT silme sınırı ve uygulama rollback’inin schema rollback’i olmadığı açıklandı.

Bu aşamada DB kurulmadı, migrate/generate veya canlı SQL çalıştırılmadı. Aynı SQL için önceki gerçek izole PG18/57 migration ve 118 HTTP/36 Google kabulleri tekrar edilmedi. Gerçek API Client güncellemesi yeni schema nedeniyle operatör adımıdır; Quick Publish bunu yapmaz ve eşleşmeyen Client/migration durumunda durur.

## Sürümden etkilenen kontroller

Başarılı **723/723** kabulü korunur, tam paket yeniden çalıştırılmadı. Aşağıdaki sonuçlar önceki test sayısına eklenen yeni benzersiz testler gibi sayılmaz:

| Kontrol | Sonuç / kapsam |
| --- | --- |
| API üretim build + varlıklar | Başarılı; derlenmiş API version modülü 2.1.0, migration manifesti 57. |
| Web üretim build | Başarılı; kaynak `.env` okunmayan özel staging, tek worker, workerThreads/webpack worker kapalı, heap768MiB, UV/Rayon1. |
| Sürüm HTTP | On hedefli yerel public/release yolu geçti; yanıt v2.1.0, sitemap52; başvuru/Google callback private no-store/noindex. Gerçek Google/DB ağı kullanılmadı. |
| Quick Publish/DB kapısı/verify-release/rollback/statik koruma | **60/60** hedefli kontrol geçti; önceki 47 koşum ayrı tarihsel kanıttır. Source next.config/.htaccess koruması, çift dosya yedeği, eski format rollback, BUILD_ID sırası, iki build sınırı korunur. |
| Fixture paketleme | **56/56**, yalnız etkilenen yedi test dosyası geçti. İki yeni ham TXT artık commit kapsamında değildir; mevcut anonim fixture’dan bellek içinde byte eşit pozitif veri üretilir. Eski eksik numara fixture’ları değişmedi, negatif kabuller korunur. |
| Google kapalı | Hem ayarsız hem explicit false halinde yapılandırma null; prod hizmeti açılmadı. |
| Bağımlılık/sürüm | Üç package ve lock workspace sürümleri eşit; dependency/lock çözümlemeleri değişmedi. |
| Migration/koruma | 54 eski ve üç yeni SQL checksum eşit; orijinal FMT/global CSS/yıldız/giriş kilidi/kampüs korundu. |
| Statik/diff/komutlar | Public136 dosya/18 dizin/hata0; `git diff --check` temiz; yedi Bash blok ve iç Node programlarının sözdizimi kontrol edildi. Canlıda çalıştırılmadı. |

Build yalnız yerel derleme/sürüm kabulüdür; commit öncesi metadata içerir. Quick Publish onaylı SHA’dan canlı origin ile yeniden build ederek gerçek commit bilgisini yerleştirir. Yeni SHA’ya ait canlı build veya yayın başarısı iddia edilmez. EAGAIN durumunda otomatik build tekrarı veya genel süreç öldürme eklenmedi.

## Git ve özel dosya kontrolü

Commit kapsamı açık dosya listesiyle seçilir. `.env`/gerçek secret, oturum/JWT, DB dump, upload/storage, test-results, PNG ekran çıktısı, build/cache, geçici test dosyası veya üretilmiş test verisi eklenmez. Kaynak/test kodu ve sentetik fixture **üreticileri** yeniden üretilebilirlik için korunur. İki türetilmiş TXT özel test-results alanına taşındı; gerekli içerik mevcut anonim fixture’dan bellekte üretilir. Bunlar önceki çalışma ağacında untracked idi; geçmiş Git verisi silinmedi. Kaynak ve stage taramaları yalnız dosya/rule/sayı bilgisi raporlar, değerleri yazdırmaz.

`apps/web/public/downloads/kurumsal-sinav-sentetik-demo.pdf`, `/demo` özelliğinin kasıtlı ürün varlığıdır; test çıktısı değildir ve tamamen sentetiktir. Bunun dışındaki yeni ikili veri/rapor/test dosyası kapsama alınmaz. Mevcut tarihsel test fixture’ları gerçek öğrenciye dönüştürülmez. Hukuki taslaklar yerelde tutulur; GitHub deposu herkese açık olduğu için Git commit’ine de alınmaz. Quick Publish kaynak girdileri `docs` ve `tests` içermez.

Son stage **275 dosya**dır (bir devralınan silme dahil). Mevcut kaynak tarama aracıyla izlenen **2.211 dosyada secret adayı 0**; yeni scope ve stage taramaları da temizdir. Bu desen taraması mutlak bir sır yokluğu ispatı değildir. Ek kimlik checksum kontrolündeki iki eşleşme, HEAD’de zaten bulunan sentetik olumsuz/çıktıdan dışlama assertion sabitleridir; yeni gerçek kimlik veya yeni ham fixture değildir. Eşleşen değerler kanıta yazılmadı. Örnek env’de yalnız placeholder ve false bayrağı vardır.

Yerel kanıtlar Git dışındaki `test-results/v210-publish-preparation/` içinde: `fixtures-target.log`, `deploy-target.log`, `api-build.log`, `api-assets.log`, `web-build.log`, `web-assets.log`, `build-scope.json`, `artifact-version.json`, `http-version.json`, `migration-checksums.log`, `source-scan.json`, `staged-scan.json`, `tracked-secret-scan.json`, `new-identity-literals.json`, `commands-syntax.json`, `static-preflight.log`. Önceki kabul raporları/kanıtları yeniden yazılmadı. Test sürücüsünün ilk geçici modül yolu ve yanlış varsayılan artefakt yolu düzeltildi; bunlar ürün arızası veya başarılı kabul sayılmadı.

## Operatör teslimi

[cPanel sıralı terminal komutları](v210-cpanel-release.md): onaylı SHA’yı sabitleme → gizli/aynı hedefli DB yedeği ve gerçek geri yükleme kanıtı → eski54 salt okunur kontrol → üç migration → API nodevenv’de Client → 57 checksum/Client kapısı → Quick Publish → sürüm/SHA/JS-CSS/Google kapalı/güvenlik kontrolleri → gerekirse eşlenik dosya rollback’i.

Canlı backup/restore, TLS/cache/CGI/Passenger ve istek kesme davranışı; Aiven/KVKK/VERBİS/temsil/saklama; Google Console ve diğer harici kabuller önceki rapordaki kapsamıyla açık kalır. Sürüm ve Git onayı bunları kendiliğinden tamamlamaz. Gerçek veri imhası ve taslak hukuki metin yayınına onay verilmedi. BurakWeb’e dokunulmadı. Commit’in tam SHA’sı teslim yanıtında ve Git geçmişindedir; dosyanın kendi commit SHA’sını içerme döngüsü oluşturulmaz.

Standart Git HTTPS/SSH kimliği bu terminalde yoktur. Yetkili bağlı GitHub uygulaması aynı kaynak ağacını Git veri API’siyle aktarabilir; son teslimde bildirilen uzak SHA esas alınır. Yerel ve uzak tree eşitliği doğrulanır, main yalnız beklenen önceki SHA üzerinden ilerletilir; force push yapılmaz.
