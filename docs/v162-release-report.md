# KurumsalSınav v1.6.2 yerel teslimi

1 Aralık 2026. Sürüm doğrudan v1.6.0’dan **v1.6.2**’ye yükseltildi. Kök, Web, API ve lockfile’ın dört proje sürüm alanı eşleşir. Web sürüm rozeti, favicon sürüm parametresi ve API sürümü mevcut paket kaynaklarını kullanır; eski statik `index.html` gösterimi de güncellendi. Bağımlılıkların kendi sürümleri korundu.

## Ana sayfadaki Noel Baba

Yalnız `/` sayfasında küçük Noel Baba ve hediye arabası birlikte sağa yürür, ayrılan sağ yardım köşesine ulaştığında birlikte dönüp sola devam eder. El periyodik olarak sallanır. Masaüstünde karakterin üzerine gelince en fazla 2,2 saniye durur ve yüzünü ziyaretçiye çevirir; fare ayrılınca yürür. Mobil boyut 146 × 92 px, masaüstü boyut 186 × 116 px’tir. Çerez kontrolleri ve yardım düğmesi üst katmanda kalır; dekoratif katman tıklamayı yakalamaz.

Yaklaşık 10,5 saniyede bir 6 veya 7 kutu arabanın arkasına farklı yükseklik, menzil ve sürelerle atılır. Kısa saydam izler uçuş yönünü izler. Kutular, izleri ve animasyon nesneleri bitince kaldırılır. Noel Baba tıklaması en fazla tek havai fişek gösterisi başlatır: masaüstünde 48 kıvılcım ve 3 yükselen roket; mobilde 18 kıvılcım ve 2 roket. Müzik kutusu havai fişek başlatmaz.

Yürüyüş ve geçici efektler tarayıcının animasyon API’sini, el/ayak/notalar CSS transform ve opacity kullanır. Kare başına React state güncellemesi yoktur. Sekme gizlenince yürüyüş ve CSS hareketleri durur, geçici efektler temizlenir ve müzik kapanır. Geri dönünce yürüyüş sürer; ses yeniden başlamaz. Azaltılmış harekette karakter sabittir, uçuş/havai fişek/notalar kapalıdır ve müzik düğmesi kullanılabilir.

## Ses ve kapatma

Verilen MP3’ün **00:01–00:39** aralığı ayrı `jingle-bells-01-39.m4a` dosyasına dönüştürüldü: **38,000 saniye**, **472.999 bayt**, AAC 96 kbit/s. Kaynak aralığı ve klip, 22.050 Hz’de aynı 837.900 örnek uzunluğundadır; kayıplı dönüştürme sonrası örnek korelasyonu 0,9827’dir. Sonlu dosyanın kendisi orijinal 39. saniyede bittiğinden bitiş zamanlayıcıya bağlı değildir.

İlk tıklamadan önce Audio nesnesi veya ses isteği yoktur. Noel Baba ve müzik kutusu aynı oynatıcıyı açıp kapatır. Yeniden başlatma klibin başındandır; otomatik oynatma veya tekrar yoktur. Notalar ve oynatma göstergesi yalnız gerçek `playing` olayında açılır; bekleme, durdurma, bitiş veya hata halinde kapanır. Hızlı tıklamalarda bekleyen oynatma girişimleri geçersizleştirilir.

Klavye ile erişilen kapatma düğmesi sesi ve efektleri durdurur, ana sayfada kalır. Süresi tarayıcı oturumuna bağlı, birinci taraf tercih çerezi yeni sekmede de yeniden açılmayı engeller; `sessionStorage` ve sayfa içi bellek yedekleri bulunur. Yeni tarayıcı oturumu tekrar gösterebilir.

**Yayın lisansı doğrulanamadı.** Dosya metadata’sındaki ad/sanatçı bilgisine uygun Musicphrase atfı ana sayfa alt menüsüne ve `public/seasonal/music-credit.txt` dosyasına eklendi. [Sanatçının Bandcamp profili](https://musicphrase.bandcamp.com/) mevcut; Chosic’te parçanın koşulları doğrulanamadı ve Noel müziği sayfasına erişim 403 verdi. [Üçüncü taraf kullanım atıflarında](https://vimeo.com/897145680) CC BY-SA 3.0 yazması hak sahibinin yayın izninin doğrulandığı anlamına gelmez. Yayın öncesinde parça için geçerli izin, kesitin yayımlanması ve varsa ShareAlike koşulları hak sahibi/Chosic üzerinden kesinleştirilmelidir. İzin doğrulanamazsa müzik yayımlanmamalıdır.

## Değişen dosyalar

- `package.json`, `apps/web/package.json`, `apps/api/package.json`, `package-lock.json`, `index.html`: v1.6.2 eşleştirmesi.
- `apps/web/app/page.tsx`, `site-footer.tsx`: ana sayfa bileşeni ve müzik atfı.
- `apps/web/app/christmas-visitor.tsx`, `christmas-visitor.css`: animasyon, ses, erişilebilir kontroller ve temizleme.
- `apps/web/public/seasonal/`: özgün `santa-parts.svg`, `gift-cart.svg`, ses kesiti ve atıf kaydı. İki SVG toplam yaklaşık 4 KB; doğrudan statik sunulur. Next Image, bulanık önizleme, yeni görsel işleme adımı veya animasyon paketi eklenmedi.
- `tests/e2e/v162-christmas.cjs`: yerel tarayıcı kabulü. `CHANGELOG.md`, bu rapor ve `docs/v162-gorseller/`: teslim kaydı.

Başlangıçtaki `.env.example`, `docs/mobile-menu-fix.md`, `docs/v142-release-report.md` değişiklikleri ve mevcut izlenmeyen dosyalar korundu. Migration, Git add/commit/push/pull/reset, dal değişimi veya canlı yayın yapılmadı.

## Yerel kontroller

- `KS_LOW_RESOURCE_BUILD=1 NEXT_PUBLIC_API_URL=http://localhost:4062 npm run build -w @optik/web`: üretim derlemesi ve TypeScript başarılı. Yerel API adresli bu build canlıya taşınmamalıdır.
- `npm test`: **370/370** başarılı.
- `node --test tests/verify-release.test.cjs tests/quick-deploy.test.cjs tests/v143-deployment.test.cjs`: **77/77** başarılı; yalnız `/tmp` sahte uygulama ağaçları ve localhost HTTP kullanıldı. İlk sandbox koşumundaki port açma kısıtı sonrası yerel port izniyle tamamlandı.
- `npm run check:static -- --with-build`: public ve derlenmiş statik ağaçlarda izin hatası yok. `git diff --check`: başarılı.
- Gerçek Chrome/Linux, 1440/390/320 px: **19 kabul grubu** başarılı. Yürüyüş, iki uçta birlikte dönme, el sallama, fareyle selamlama, 6–7 farklı kutu/iz ve temizliği, tıklamaya bağlı tek havai fişek, mobil parçacık sınırı, başlangıçta ses isteği olmaması, baştan oynatma/ikinci tıklamada durma, doğal 38 saniyelik bitiş, nota/gösterge temizliği, hata ve kapatma kabulü. Tam kaydın gerçek duvar saati oynatma süresi yaklaşık 38,07 saniye; yerel medya bitiş zamanı 38,00 saniyedir.
- Çerez tercihleri, yardım ve ana sayfa bağlantıları erişilebilir; yatay taşma ve yakalanan tarayıcı JavaScript hatası yok. Klavye ile müzik/kapatma, azaltılmış hareket, oturumda yenileme/yeni sekme ve ana sayfa dışındaki yokluk denetlenir. Sekme görünürlüğü kontrollü `visibilitychange` taklidiyle sınanır; gerçek işletim sistemi sekme geçişi ölçümü değildir.

Koşum: 3162 portunda üretim Web’i başlatıp `node tests/e2e/v162-christmas.cjs` çalıştırın. Chrome/Playwright yolları mevcut kabul betikleriyle aynı varsayılanları kullanır; `CHROMIUM_PATH` ve `PLAYWRIGHT_MODULE` ile değiştirilebilir. Kanıtlar `test-results/v162/` altındadır; gerçek veritabanı, hesap veya dış tarayıcı ağı kullanılmaz.

## Yayına kalan adımlar

Sesin yayın iznini kesinleştirin. Gerçek üretim API adresiyle düşük kaynaklı Web derlemesini hazırlayın ve `public/seasonal/` dosyalarını yayın paketine dahil edin; `.m4a` için `audio/mp4`, SVG için `image/svg+xml` yanıtını kontrol edin. Yeni migration yoktur. Gerçek iOS/Safari dokunma ve ses davranışı ile cPanel/Passenger üzerinde statik dosya, kaynak sınırı ve sekme geçişi kontrolü yerel kabulün dışında kalır. Mevcut v1.6.0 yayın öncesi güvenlik/YouTube adımları bu dekoratif özellik tarafından değiştirilmedi.

## Görseller

[Masaüstü kutu uçuşları](v162-gorseller/masaustu-hediyeler.png), [telefon havai fişekleri](v162-gorseller/telefon-havai-fisek.png), [telefon koyu tema](v162-gorseller/telefon-koyu.png).
