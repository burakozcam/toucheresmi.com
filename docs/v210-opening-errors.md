# 22 Aralık 2026 — ilk açılış hataları: neden ve kabul

Bu inceleme yerel üretim derlemeleri, sentetik HTTP yanıtları ve görev için açılmış izole PostgreSQL ile yapıldı. Canlı kullanıcının önceki “Application Error” veya kamusal “yetki bulunmuyor” olayının birebir sunucu stack’i elde edilmedi. Bu nedenle aşağıdaki kontrollü nedenler canlı olayların kesin kök nedeni ilan edilmez. Kullanıcıdan HAR, oturum veya gerçek öğrenci dosyası istenmedi.

## A. Application Error

**Kontrollü olarak yeniden üretildi:** `LogoutToast` effect’i sessionStorage reddedildiğinde yakalanmayan SecurityError üretiyordu. Eski üretim build’inde ana sayfa hata görünümüne geçiyordu. `storage-before.json/png` yalnız sentetik hata içerir. Çıkış bildiriminin isteğe bağlı depolama okuma/temizliği try/catch içine alındı. Kamu sayfaları oturum depolaması olmadan da çalışır.

Kontrollü örneğin hata adı `SecurityError`, enjekte edilen mesajı `Synthetic storage denied`; tarayıcıdaki gerçek hata görünümü: “Application error: a client-side exception has occurred while loading 127.0.0.1 (see the browser console for more information).” Bu metin canlı kullanıcının bilinmeyen mesajı yerine geçirilmez. Doğrudan düzeltme `apps/web/app/logout-toast.tsx`; kurtarma/teşhis `apps/web/app/error.tsx` ve `apps/web/app/client-diagnostics.tsx` içindedir.

React hata sınırına kullanıcıya uygun yeniden deneme eklendi. Bu genel sınır asıl neden düzeltmesinin yerine kullanılmadı. Otomatik credential/POST tekrarı eklenmedi. Üç kamusal rotada depolama read/write/remove reddi, iki genişlikte toplam altı son tarayıcı kontrolü geçti.

**İncelenen diğer yollar:** SSR/istemci veri sınırı ve hydration; kamusal middleware; oturum gözlemcisi; eski build/chunk dosyaları; güvenli GET süre sınırı; DB/pool hatalarının sınıflandırılması; statik dosya aktarım sırası ve rollback. Uygulama kaynaklarında service worker kayıt/önbellek katmanı bulunmadı. Bütün aday hataların gerçekten yaşandığı veya eski hosting logundaki NoFallbackError’ın giderildiği iddia edilmez. Framework 15.5.29 korundu.

## B. Kamusal sayfada yetki görünümü

**Kontrollü olarak yeniden üretildi:** global SessionObserver, başka cihazda oturum değişimi bildiren 401 `SESSION_REPLACED` yanıtından sonra kamusal katalogdan da girişe yönlendiriyordu. Bu davranış sentetik eski hesap yanıtıyla kaydedildi (`session-before.json`). Önceki canlı uyarı metninin birebir aynı kaynaktan geldiği kanıtlanmadı.

Bu kontrollü örnek “yetki bulunmuyor” metnini birebir üretmez: doğrulanan olay kamusal rotanın `/login` yönlendirmesidir. Canlıdaki kesin mesaj/HTTP/stack bilinmiyor. Değişen yollar: `apps/web/app/session-observer.tsx`, `apps/web/lib/session-public-policy.ts`, `apps/web/lib/public-read.ts`, katalog `library.tsx` ve takvim çalışma alanı; sunucu teşhisi `apps/api/src/client-diagnostics.ts` / `request-diagnostics.ts`. Tam dosya listesi [manifestte](v210-continuation-files.txt).

Gözlemci isteği gönderen bearer’ı kaydeder; eski isteğin yanıtı yeni token’a dokunmaz. Geçersiz oturum bilgisi temizlenebilir; yönlendirme yalnız `/panel` ve `/sonuclarim` hesap alanlarında yapılır. Kamusal katalog/takvim oturum kapısına dönüşmez. Mevcut özel yetkilendirme korunur.

Kamusal içerik GET’leri hesap çerezi/bearer taşımaz. 401, 403, 404, 429 ve 500 ayrı kalır; yalnız ağ/zaman aşımı/502/503/504 için en fazla iki deneme yapılır. Her deneme sekiz saniye ile sınırlıdır, tekrar arası 200 ms’dir; kullanıcı iptali korunur. Filtre hatası veya kalıcı yetki hatası otomatik yinelenmez. Sunucunun serbest hata body’si kullanıcıya taşınmaz. Takvim ve katalogda elle yeniden deneme vardır; hizmet hatası sıfır sınav gibi gösterilmez. SSR kesintisi 503, Retry-After:15 ve no-store/noindex davranışını korur.

## C. Açılış ve geçiş kabulleri

| Kabul | Sonuç / sınır |
| --- | --- |
| Üç kritik rota | `/`, `/cevap-anahtarlari`, `/sinav-takvimi`: her birinde 20, toplam 60 açılış/gezinme koşulu. Mobil/masaüstü, anonim/geçersiz kayıt, doğrudan/menu/reload/geri-ileri/iki sekme. Hata veya kamusal auth yönlendirmesi yok. |
| Gerçek hesap durumları | İzole DB oturumlarıyla 15 ek koşul: geçerli ve gerçekten süresi dolmuş JWT × üç rota × iki genişlik; üç rotada başka sekmede gerçek logout ve ardından account 401. Kamusal sayfa kalır. Yalnız sentetik kullanıcılar. |
| Ağ ve durum ayrımı | 32 içerik koşulu: iki rota × iki genişlik × geçici/kalıcı 503, 401, 403, 500, offline, yavaşlık, timeout. Her hatadan sonra elle toparlanma; deneme sınırı. Üç ek eski-bearer/yeni-token yarışı: toplam 35. |
| Depolama reddi | Üç rota × iki genişlik: altı koşul; hata sayfası veya sayfa exception’ı yok. |
| Build geçişi | İki gerçek Next üretim build’i, loopback proxy ve korunan eski statikler: eski HTML/eski script, yeni backend’e menü geçişi, reload ve rollback; iki genişlik. Eksik chunk yok. Bu bir Passenger/cPanel atomik kopyalama kabulü değildir. |
| SEO durumları | 52 sitemap URL’si; önceki 25 içeriğin bağlantıları; 13 özel rota, 10 gerçek 404, yedi 503 ve gerçek Retry-After:15; iki 308 ve yerel CGI 410. Canlı hosting CGI yanıtı ayrı doğrulanmalı. |

Başarısız sürücü/fixture denemeleri bu başarılı kabul sayısına eklenmedi. Sürücüdeki boş Next duyuru alanı, katalog SSR ilk verisinin GET sanılması, gizli masaüstü mobil menüsü ve URL temizleme effect’inin beklenmesi düzeltildi. Bir test servisinin kapanması ayrı fixture başlangıcıyla giderildi; bunu canlı uygulama çökmesi olarak sınıflandıracak kanıt yoktur. Hata çıktılarına istek başlıkları yazılmaması için test sürücüleri sınırlandı. Bütün oturumlar sentetiktir ve Git dışındadır.

## D. Tanılama ve yayın sınırı

İstemci yalnız üç sabit kamusal rota, sürüm, build/commit bilgisi, sabit kategori, HTTP durumu, otomatik request ID ve zaman gönderir. Mesaj/stack, URL sorgusu, token, TC, telefon, e-posta veya ad gönderilmez. İstemciden bildirildiği belirtilir; bir olay sunucu tarafından doğrulanmış neden sayılmaz. Dönen özel loglar ve hız sınırı kullanılır. Bu, ziyaretçi analitiğini veya GA4/GTM’yi açmaz.

Quick Publish yönetilen iki build’in statiklerini korur; doğrulanmamış/sonradan değişmiş dosyaları silmez. Statikler önce, BUILD_ID en son aktarılır; rollback statikleri önce geri getirir. Mevcut yerinde runtime kopyalama tüm hosting istekleri için atomiklik garantisi vermez. Gerçek drain/restart/cache/TLS/CGI/Node/Passenger davranışı, canlı sürüm sonrası hafif tanılamayla ayrıca kabul edilmelidir. [İşletim planı](v210-continuation-operations.md) ayrıntıları içerir.

Kanıtlar: Git dışı `test-results/v210-continuation/` içindeki `storage-before.*`, `session-before.json`, `opening-final.json`, `public-sessions.json`, `public-network.json`, `build-transition.json`, `lock-review.json` ve `seo/http.json`. [Genel devam sonucu](v210-continuation-results.md), teknik/harici/onay ayrımını verir.
