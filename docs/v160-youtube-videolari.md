# Kazanım videoları ve yayın ayarı

Üretim kataloğu `apps/api/src/learning-videos.ts` içindeki `verifiedLearningVideos` listesidir. İlk teslimde liste boştur. Arama sonucu, otomatik eşleştirme veya örnek video üretim kataloğuna yazılmaz. Yönetim yolu sürüm kontrollü kaynak değişikliğidir: eğitim içeriğini inceleyen kişi sınıf, kayıttaki tam ders adı, kazanım kodu, 11 karakterli YouTube video kimliği, doğrulama tarihi ve kaynak URL’si ekler. Kazanım doğruluğu, erişilebilirlik ve gömülebilirlik insan tarafından doğrulanıp değişiklik incelendikten sonra normal yayın yapılır. Bu sürümde ayrı katalog yönetim ekranı yoktur.

`YOUTUBE_EMBED_ENABLED=false` varsayılandır; ayar yoksa da kapalıdır. Çocuklara yönelik site/uygulama bildirimi, gizlilik ve gerekli dış işlemler tamamlanıp doğrulanana kadar kapalı kalmalıdır. Yalnız doğrulanmış katalog eşleşmesi **ve** `YOUTUBE_EMBED_ENABLED=true` birlikte olduğunda API “İzle” için video kimliği gönderir. Ayar veya eşleşme yokken sınıf/ders/kazanım araması çalışır. Açık oturumdan sonraki asistan isteği güncel ayarı kullanır.

1 Aralık 2026’da resmî kaynaklar kontrol edildi:

- [YouTube gömme ve gizliliği artırılmış mod](https://support.google.com/youtube/answer/171780?hl=en): çocuklara yönelik site/uygulamanın kendini bildirmesi, youtube-nocookie oynatıcısında da gereklidir. Bu hesap/alan adı bildirimi yerelden tamamlanmadı.
- [Oynatıcı parametreleri](https://developers.google.com/youtube/player_parameters): minimum 200×200 alan, görünür kontroller ve autoplay davranışı. Pencere en az 200 piksel yüksekliği korur; autoplay=0 kullanır. Dışarıda açma ve arama bağlantıları her zaman vardır.
- [Geliştirici politikaları](https://developers.google.com/youtube/terms/developer-policies), özellikle III.J: çocuklara yönelik istemci bildirimi ve ilgili sınırlamalar.
- [Referer gereksinimi](https://support.google.com/youtube/answer/171780?hl=en): iframe `strict-origin-when-cross-origin` kullanır. Yalnız site kökeni iletilir; yol veya sorgu iletilmez. Dış bağlantılar `noreferrer` kullanır.

Oynatıcı resmî `https://www.youtube-nocookie.com/embed/VIDEO_ID` iframe’idir. Yalnız “İzle” tıklanınca DOM’a eklenir, kapatılınca kaldırılır. Kontroller veya marka örtülmez. CSP yalnız bu oynatıcı kaynağına genişletildi. Arama sorgusu yalnız mevcut sınıf, ders ve kazanım adı ile “konu anlatımı” içerir. Öğrenci kimliği, sınav bilgileri, cevaplar, rapor kimliği ve token dış URL’ye eklenmez. Eşleşme geçerliliğini kaybeder veya oynatılamazsa dış bağlantılar kullanılabilir; katalog kaydı sonraki kaynak güncellemesinde kaldırılır/düzeltilir.

Tarayıcı kabulündeki örnek video kimliği yalnız testin yakaladığı sentetik API yanıtına eklendi. Üretim dosyasına eklenmedi. Dış ağ kapalı olduğundan YouTube akışı/reklam davranışı doğrulanmadı; tıklamayla yükleme, iframe parametreleri, mobil boyut, kapanma ve odak dönüşü doğrulandı.
