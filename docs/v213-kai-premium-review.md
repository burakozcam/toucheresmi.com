# v2.1.3 — KAI premium görüşme incelemesi

Yeni sesli görünüm öğrenci alanını tam ekran devralır. Nihai animasyon ve ses seçimi yapılmadı; canlıya yayın yok. Önceki karakter, akademik bağlam, araç kullanımı ve gerçek ses analizi korunur.

[Yalıtılmış yerel önizleme](http://127.0.0.1:3231/demo/ogrenci): **KAI ile konuş**. Sağ üstte **Ses ayarları → Yerel tasarım incelemesi** altında Gelgit, İpek, Nefes ve görsel durumlar bulunur. Yerel kontroller development + loopback sınırındadır; üretimde görünmez. İlk açılıştaki Gelgit yalnız geçici inceleme adayıdır. Seçim kaydedilmez ve marka onayı oluşturmaz.

Görüşme üst katmandaki native modal ile tüm ekranı kaplar; arka çalışma alanı odak/etkileşim dışında kalır. Duyuru ve karşılama kartları ayrıca görüşme sırasında kaldırılır. Tek büyük organik form, KAI/by Kurumsal Sınav kimliği, okunabilir durum ve alt merkez kontrolleri bulunur. Kırmızı bitir düğmesi görüşmeyi kapatıp yazılı sohbete döndürür; mikrofon açık/kapalı/bekleme ikon ve renkleri ayrıdır. Söz al, KAI konuşurken veya netleştirirken görünür. Altyazı kapalı başlar ve yalnız KAI yanıtını gösterir. Öğrenci transkripti ancak ayarlardaki Konuşma ayrıntıları açılırsa DOM'a yazılır.

Ses, hız ve konuşma ayrıntıları ayar panelindedir. Tanıma motoru ve animasyon incelemesi yalnız yerel geliştirme bölümündedir. Öğrenci ekranında ölçüm veya render profili paneli yoktur. Ayarlarda Tab/Shift+Tab odak sınırı, Escape ile yalnız ayarları kapatma ve tetikleyiciye odak dönüşü doğrulanır. Asıl görüşmede Escape/bitir, mikrofon ve ses kaynaklarını bırakır.

İlk görüşmede kısa karşılama: “Merhaba Ezgi, ben KAI. Bugün sana nasıl yardımcı olabilirim?” Yazıda KAI, sentezde Kayı kullanılır. Ses gerçekten başladığında çalışma alanı belleğinde karşılandı işareti konur; her açılışta tanıtım tekrarlanmaz. İşaret cihazlar arasında takip veya kalıcı öğrenci profili oluşturmaz. Başarısız/eski callback işareti koyamaz.

GLSL ses enerjisi, bantlar, envelope ve onset ile konturu ve iç akışı etkilemeyi sürdürür. Native TTS ses verisi vermiyorsa gerçek ölçüm varmış gibi genlik üretilmez. Geçici durum seçicisi gerçek mikrofon durumunu değiştirmez. WebGL 2 kullanılamadığında hafif organik CSS görünümü vardır; bağlam kaybında canvas korunur ve restore sonrası gerçek çizim geri gelir. Reduced-motion statiktir.

Çözünürlük/FPS/shader ayrıntısı cihaz kapasitesi ve ölçülen gecikmeye göre azalır. Güçlü GPU 640 px/30 FPS/üç katman, dengeli profil 440 px/24 FPS, hafif profil 300 px/18 FPS, en hafif profil 192 px/12 FPS/iki katmandır. Yazılımsal renderer en hafif GLSL profilden başlar. İki çekirdek veya en çok 2 GB cihaz belleği bildiren en küçük cihazlarda WebGL oluşturulmaz; hafif, sekme/durum/reduced-motion kontrollü CSS formu kullanılır. Bu form gerçek ses deformasyonu iddiası taşımaz. Sürekli aşırı yükte kalite tek yönde düşer; aynı görüşmede dalgalanarak yükselmez. Arka sekme ve görünmeyen çizim durur; bitişte RAF, WebGL program/buffer/query, ses bağları ve worker bırakılır.

## Son kabul sonuçları

**805/805 Node testi geçti.** Önceki 798 testin bulunduğu 123 test dosyası byte olarak korunur; 7 yeni render bütçesi/karşılama testi eklenmiştir. Test Merkezi 808 katalog / 805 passed / 3 önceki not_run. Son yalıtılmış Web build'i, tip kapısı ve laboratuvar tip kontrolü geçti. API iş kaynakları, schema ve migration SQL'leri önceki başarılı API kabulüyle aynıdır; değişmeyen API build'i gereksiz tekrarlanmadı.

Yeni ekranın 16 açık/koyu × masaüstü/mobil × gerçek ürün durumu; 320/360 px ve yatay dar ekran, uzun altyazı, klavye/odak, ilk karşılama, gizlilik, mikrofon/söz al/bitir, reduced-motion, gerçek WebGL bağlam kaybı/restore ve en küçük cihazda WebGL'siz görünüm kontrolleri geçti. Üretim build'inde yerel inceleme, motor seçimi ve geliştirici ölçümleri yok; CSP'de yerel Piper veya genel unsafe-eval izni yok. İlk açılışta model indirilmez.

Önceki KAI bağlam/araç UI regresyonları yeniden geçti. Sabit GLSL zamanında gerçek AnalyserNode sinyali üç formun alanını yaklaşık **%22–27** büyüttü; sessizlikte sönüm ve iki gerçek Piper WAV analizi geçti. Yeni ürün ekranında **iki sesle gerçek Vosk/AudioWorklet → mevcut demo motoru → gerçek Piper → gerçek HTMLAudio → yeniden dinleme/mute/end** tamamlandı; worker ve mikrofonlar bırakıldı, yazılı geçmiş değişmedi. Giriş sentetik MediaStream, çıkış muted idi; insan mikrofonu/hoparlörü kabulü değildir.

| Çizim denemesi | FPS | Süre | Chrome toplam CPU-s | Profil |
| --- | ---: | ---: | ---: | --- |
| AMD GPU, eski shader bütçesi | 30,0 | 15 sn | 1,11 | 640 px / 3 katman |
| AMD GPU, yeni bütçe | 29,9 | 15 sn | 2,11 | 640 px / 30 FPS / 3 katman |
| SwiftShader, eski bütçe | 9,4 | 15 sn | 110,87 | 640 px / 3 katman |
| SwiftShader, yeni bütçe | 12,0 | 15 sn | 37,06 | 192 px / 12 FPS / 2 katman |
| CPU 4× yavaşlatma profili + AMD GPU | 18,0 | 15 sn | 12,75 | 300 px / 18 FPS |
| Mobil viewport + DPR 3 emülasyonu + AMD GPU | 24,0 | 15 sn | 0,87 | 440 px / 24 FPS |

Önceki 23,8 sn / 182,3 CPU-s ölçümü SwiftShader yazılım çizimine aitti. Eski shader'ın yeni yazılım karşılaştırmasında da benzer çok çekirdekli yük görüldü. Son yazılım bütçesi bu 15 saniyelik karşılaştırmada CPU-s'yi yaklaşık **%67 azalttı**. Farklı süre ve ses kapsamları doğrudan aynı test sayılmaz; yeni GPU çiziminde CPU iyileşmesi iddia edilmiyor. Güçlü GPU'da kalite korunur, yazılım yolunda yük kısılır. İki çekirdek/2 GB sınıfı ürün yolu ayrıca WebGL oluşturmaz.

AMD shader GPU sorguları son kısa testte yaklaşık **2,3–2,6 ms/draw** idi. GPU sürecinin CPU zamanı ayrıca ham JSON'dadır; GPU zamanı ile CPU zamanı birbirinin yerine kullanılmaz. Sistem GPU busy sayaçları card1 için %96–99, card2 için %31–32 örneklendi; bunlar başka iş yüklerini de içeren **cihaz geneli** değerlerdir, KAI'nın GPU kullanım yüzdesi değildir. İzole süreç GPU kullanım yüzdesi bu ortamda elde edilmedi.

**Beş dakika:** gerçek Vosk/Piper ile kesintisiz 300 sn / 37 yanıt / yaklaşık 30,1 FPS. Toplu Chrome RSS **1230,0 → 1247,8 MiB** (yaklaşık +17,9 MiB); tepe yaklaşık 1421 MiB. JS heap **8,1 → 3,5 MiB**. Bitişten iki saniye sonra RSS yaklaşık 1065,5 MiB; model hazır değil, worker/recognizer/track/context/oynatıcı/ObjectURL ve WebGL RAF/query/buffer/program sayaçları sıfır. Tüm Chrome süreçlerinde 107,72 CPU-s, yaklaşık bir çekirdeğin %35,9'u ortalama; **Piper Python CPU/RSS hariç**. Bu beş dakika sonsuz süreli bellek sızıntısı yokluğu garantisi değildir. İlk sürücünün kapalı giriş context'lerini tuttuğu ölçüm ayrı tanısal dosyada korunmuş, kabul için referansları bırakan sürücü kullanılmıştır.

Gizli sekme **olayı** testinde beş saniyede çizim farkı 0, gözlenen Chrome CPU 0,01 s ve ses kaynak sayaçları 0 oldu. Ancak bu ortamda hem headless hem ayrı pencereli Chrome sekme değişiminde `document.hidden` üretmedi; gerçek arka sekme güç/CPU kabulü **açıktır**. Olayı zorlayan test gerçek sekme ölçümü olarak sunulmuyor.

Lazy ses parçası **38.745 byte / gzip 12.473**, shader/görsel parçası **17.091 / gzip 6.798**; ana/demoya ait başlangıç rota manifestlerinde yok. Yeni npm bağımlılığı veya yeni DB sorgusu yok. Gerçek HTTP/DB uçtan uca süresi yeniden ölçülmedi; önceki saf yanıt motoru ölçümü kendi kapsamıyla geçerlidir.

İlk tam paket yalnız yeni kontrol yardım envanterinde hata verdi; resmî üreticiyle yeni sabit kimlikler kaydedildi. Sonraki bir rapor süreci SIGTERM ile kesildi; build tamamlandıktan sonra seri tam çalıştırma 805/805 geçti. Assertion silinmedi. Eski CSS autoprefixer uyarıları ayrı kaldı. `git diff --check` içindeki `pdf-tools.html:181` boşluk uyarısı başlangıçla byte eşit olan korunan PDF dosyasına aittir; bu görevde değiştirilmedi. Tam testin yeniden ürettiği v160 sentetik PDF, kaynak değişikliği değildir.

## Görsel teslim

[Görsel galeri](../design-reviews/v213-kai-premium/index.html) · [12 saniyelik üç aday videosu](../test-results/v213-kai-premium/kai-premium-candidates.mp4) · [Masaüstü açık](../test-results/v213-kai-premium/live-1440-light-dinleme.png) · [Masaüstü koyu](../test-results/v213-kai-premium/live-1440-dark-konusma.png) · [Mobil açık](../test-results/v213-kai-premium/live-390-light-dusunme.png) · [Mobil koyu](../test-results/v213-kai-premium/live-390-dark-mikrofon-kapali.png).

Görüntüler ve sessiz kısa video `test-results/v213-kai-premium/` içindedir. `live-*` dosyaları ürünün gerçek durum geçişlerini gösterir; tanıma/native sentez mock, çizim gerçek WebGL'dir. Düşünme görüntüsünde test yalnız gerçek demo modülünün indirilmesini bekletir; ürün koduna gecikme veya durum taklidi eklenmez. Diğer durum önizlemeleri, adayları yerel incelemek içindir.

## Doğrulama ve açık sınırlar

Sayısal performans, test, build ve kaynak koruma sonuçları kabul JSON'unda kaynak kapsamıyla kayıtlıdır. GPU/SwiftShader ölçümleri aynı çalışma sayfasına ait yerel laboratuvar karşılaştırmalarıdır. Mobil emülasyon fiziksel telefon; CPU throttling gerçek düşük cihaz kabulü değildir. Toplu Chrome RSS ortak sayfaları iki kez sayabilir. Bu çalışma saha CWV, hosting kapasitesi, insan mikrofonu doğruluğu veya görsel beğeni onayı değildir.

[Cihaz üzerinde Türkçe TTS araştırması](v213-device-turkish-tts.md) ayrı boyut/kalite/mobil/lisans karşılaştırması içerir. Yerel Piper'ın her öğrencide bulunmaması ve ticari ses hak zinciri açık kalır. Büyük yeni model indirilmedi, üretime ses eklenmedi; yeni indirme için ayrıca onay gerekir.

PDF, sınav yükleme/hesaplama, analiz motoru, kurum izolasyonu/auth, SEO, ana marka ve korunan animasyonlar kapsam dışında korunur. Commit, push, deploy, migration, generate ve canlı DB işlemi yapılmaz.

Kabul JSON: `docs/v213-kai-premium-acceptance.json`; koruma ve build kaynak eşitliği `test-results/v213-kai-premium/source-proof.json`. Yalıtılmış önizlemenin mevcut yerel ses laboratuvarına erişimi yalnız açık `127.0.0.1:3231` origin eklenerek sağlandı; üretim CSP ve helper Host/gövde/origin kontrolleri korunur. Var olan onaylı Vosk statik dosyaları yalnız yerel dev kopyasına alındı, yeni model indirilmedi veya üretim build'ine kopyalanmadı.
