# v2.1.3 — Vosk / Chrome SODA yerel karşılaştırması

**Sonraki arayüz aşaması:** [KAI ve konuşma odaklı sesli görünüm](v213-kai-voice-review.md). Buradaki model doğruluğu/performansı önceki ölçüm kapsamıdır; yeni gizlilik/altyazı akışı için güncel KAI kanıtını kullanın.

26 Aralık 2026, Europe/Istanbul. **Vosk indirme/kurulum onayı uygulandı. Gerçek Vosk motoru ve iki Piper sesiyle yerel uçtan uca akış çalıştı; fiziksel mikrofon/hoparlör kabulü henüz verilmedi. Nihai ses veya AI tasarımı seçilmedi.** Commit, push, deploy, canlı DB, migration ve generate yapılmadı.

[Yerel ses laboratuvarı](http://127.0.0.1:3223/) aynı metinleri dinleme, Vosk/SODA seçimi, mikrofon doğruluğu, kesintisiz görüşme, söz al, mikrofon kapatma ve bitirme kontrollerini içerir. `http://127.0.0.1:3221/demo/ogrenci` ses ayarlarında da development + loopback koşuluyla gerçek Vosk adayı seçilebilir. Üretimde bu deneme seçeneği açılmadı.

## Ölçülen doğruluk

Sabit 36 sentetik cümle (18 × Fahrettin/İlkiz), 260 referans kelime, 111,02 saniye ses kullanıldı. Beş kullanıcı örneği, kısa bağlam soruları, sınav/net/puan/ders/kazanım, altı ders adı, ondalık/yüzde ve temel matematik dahildir. Kaynaklar yerel Piper WAV dosyalarıdır; gerçek öğrenci veya mikrofon kaydı değildir. Gerçek Vosk WASM çözümleyicisine beklenen metin, kısıtlayıcı gramer veya hazır transkript verilmedi.

| Motor / giriş | Sonuç | Sınır |
| --- | --- | --- |
| Vosk WASM, tüm küme | **46 hata / 260 kelime; normalize WER %17,69** | Sentetik konuşma; insan Türkçesi doğruluk oranı değildir |
| Vosk WASM, Fahrettin girişleri | 12 / 130; WER %9,23 | Bu sesin TTS kalitesi veya nihai ses tercihi değildir |
| Vosk WASM, İlkiz girişleri | 34 / 130; WER %26,15 | Aynı metinlerin başka sentetik sesle okunmasıdır |
| Vosk, yalnız ilk beş örnek × iki ses | 10 / 82; WER %12,20 | WASM ve ayrı Python motoru aynı hata sayısını verdi |
| Chrome 159 / SODA tr-TR | Paket `available`; iki güncel aynı-kaynak denemesinde final metin yok | **WER ölçülemedi; %0 doğruluk diye gösterilmez.** |
| Fiziksel mikrofon | Kullanıcı denemesi bekleniyor | İnsan konuşması için WER veya gecikme iddiası yok |

WER; Türkçe küçük harf, NFC, ayrışmış `i + birleşen nokta`, noktalama/boşluk ve mevcut sayı okuma normalizasyonunu kullanır. İlk ham değerlendirme 50/260 (%19,23) idi; iki `i̇ngilizce` çıktısının yanlış iki kelimeye bölünmesi giderilince 46/260 oldu. **Tanıma çıktıları değiştirilmedi.** Referansa bakarak sayı veya sözcük düzeltmesi yapılmaz. İlk sonuç da JSON içinde korunur. WER, doğrudan “%82,31 bütün Türkçe doğruluğu” diye genellenemez.

Gözlenen örnekler:

| Referans / konu | Fahrettin girdisinden çıktı | İlkiz girdisinden çıktı |
| --- | --- | --- |
| Sınav, net, puan, ders ve kazanım. | sınav net puan ders ve kazanım | net bulan ders ve kazanım |
| Türkçe, matematik, fen bilimleri, sosyal bilgiler, İngilizce ve din kültürü. | Derslerin tamamı tanındı | Derslerin tamamı tanındı |
| Son sınavında 475,32 puan aldın. | Sayı “dört yüz yetmiş beş virgül otuz iki” doğru; aldın → aldım | Son sözcüğü yok; virgül → yüz |
| On sekiz virgül beş net, yüzde on iki virgül beş başarı. | Doğru | sekiz ve beş net yüzde on beş başarı |
| Peki matematik? | matematik | matematik |

Sayı hataları puan/net hesabına veya öğrenci verisine yazılmaz. Mevcut yetkili asistan ve hesaplama motoru korunur. Kısa sorular ve ondalıklar bu model için açık kalite sorunudur.

Chrome karşılaştırmasında kurulu orijinal ayrı profil kullanıldı; `processLocally=true`, 48 kHz canlı AudioContext izi, gerçek recognizer başlangıcından sonra ses, sessiz çıkışa bağlı aktif grafik kullanıldı. Vosk ile aynı WAV hashleri esas alındı. SODA `audio-start`, ikinci örnekte `speech-start/speech-end` olaylarını verdi; final veya interim metin gelmedi. İki sonuçsuz denemeden sonra bütün 36 dosyayı başarılı çözmüş gibi sürdürülmedi. İlk yalnız bileşen kopyalı profil `downloadable` bildirdi; bu kurulum denemesi de doğruluk ölçümü sayılmadı. Ayrı dosyadan beslenen mikrofon profili de bileşen başlangıcından sonra `available` oldu. Eski denemedeki `--disable-audio-input` bayrağı olmadan yeniden denendi: 3.647 ms’de start/audio/speech olayları geldi, final metin yine yoktu (`soda-fake-mic-without-disable.json`). Böylece yalnız eski bayraklı denemeye dayanılmadı. Önceki sentetik mikrofon denemeleri ayrı tarihsel kanıttır. Kök neden kesinleşmedi; SODA’nın bütün fiziksel cihazlarda başarısız olduğu sonucuna varılmaz. [Ses izi API’si](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition/start), [cihazda işleme zorunluluğu](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition/processLocally).

## Gecikme, CPU ve RAM

| Ölçüm | Yerel sonuç | Kapsam |
| --- | --- | --- |
| Vosk ilk hazırlık | 1.501 ms | Yerel disk/loopback; internet indirme süresi değildir |
| Vosk önbellekten yeni worker | 646 ms; model HTTP isteği **0** | IndexedDB model önbelleği doğrulandı |
| 36 dosyanın WASM çözümü | Ortalama 759 ms; toplam 27,34 sn / 111,02 sn ses | Toplu PCM çözme; gerçek zamanlı sohbet beklemesi değildir |
| Aynı işler, Chrome CPU | Ortalama 783 CPU-ms / dosya | Bu Chrome süreç grubunun CPU farkı; sunucu ASR işi değil |
| Chrome toplam RSS | Başlangıç 805 MiB; model hazırken 1.100 MiB; görülen tepe 1.165 MiB | Süreçlerin RSS toplamı; ortak sayfaları tekrar sayabilir. Modelin tek başına RAM’i değildir |
| Ayrı Python Vosk, 10 örnek | Ortalama 370 ms çözme; ilk model açılışı 217 ms; tepe RSS 173 MiB | Yalnız araştırma motoru; üründe Python ASR servisi yok |
| SODA, iki sonuçsuz iş | 5.545 / 5.880 ms sonlanma; 1.050 / 1.070 CPU-ms | Final metin olmadığı için kullanılabilir yanıt gecikmesi sayılmaz |

İlkiz/Fahrettin ile üçer tur, gerçek Web Worker → gerçek AudioWorklet → mevcut demo asistan/context → gerçek Piper HTTP sentezi → gerçek HTMLAudio → otomatik dinleme geçti. Test girdisi **sentetik MediaStream**, çıkış **muted headless** idi; ASR, asistan veya TTS mock değildi. İki sesle gerçek ürün ekranındaki hazırlık/onay/yanıt/oynatma/mute/end yolu da ayrıca geçti. Ses hazırlığı mikrofon açmadı; bitişte uygulama track/context/oynatıcı/URL ve Vosk worker/tanıyıcı sayıları sıfırlandı. Tarayıcı RSS’sinin anında başlangıca dönmesi garanti edilmez.

Üçer turluk denemede tanıyıcının bitiş bildirimi → ilk oynatma ortalamaları Fahrettin **589 ms**, İlkiz **791 ms**; sentez isteği → oynatma **246 / 448 ms**; bitiş bildirimi → final yaklaşık **337 / 338 ms** idi. Bunlar tarayıcı olaylarından ölçülür; öğrencinin son fonemi veya fiziksel hoparlör gecikmesi değildir. Konuşma sonu algılama sessizliği bu tanımın öncesinde kalabilir. İnsan testinde hissedilen bekleme ayrıca değerlendirilmelidir.

Piper’ın önceki 10 kısa metin CPU/RSS ölçümü korunur; ortak HTTP motorunda uzun yanıt/iki ses değişimi farklı RAM/thread değerleri oluşturur. Ekrandaki son TTS işi ortak yerel motora aittir. Fiziksel pencerenin yalnız süreç CPU/RSS ve **metinsiz** görüşme ölçümleri `physical-browser-resources.json` dosyasında ayrı tutulur; boşta ölçüm, gerçek görüşme tüketimi sayılmaz. JS heap, WASM veya toplam cihaz RAM’i yerine kullanılmaz.

## Yerel bilgisayar ve bütün öğrenciler için canlı web

| Konu | Şu an yerelde | Canlı ürün için gereken |
| --- | --- | --- |
| ASR çalıştırma | Vosk, öğrencinin tarayıcısındaki tek worker’da; sunucuya ham ses gitmez | Aynı mimari mümkündür; HTTPS, mikrofon izni, WebAssembly/AudioWorklet/Worker ve gerçek cihaz kabulü gerekir |
| İlk kullanım | Açık onayla yaklaşık **42,65 MB / 40,67 MiB** model + çalışma dosyası; önbellekten tekrar kullanım | Sürümü sabitlenmiş dosyaları aynı origin’den onaylı dağıtmak; cache/quota/ağ kesintisi ve düşük bellekli cihaz akışını doğrulamak |
| Öğrencinin kurulumu | Vosk için Python, pip, masaüstü uygulaması veya terminal yok | Sesli modda bir hazırlık onayı ve standart mikrofon izni hedeflenir; ana sayfa model indirmez |
| Sunucu kapasitesi | ASR sunucu işi **0**; yalnız sabit dosyalar ve mevcut asistan isteği | cPanel üzerinde ASR/GPU/model süreci gerekmez. İlk 1.000 tam hazırlık sıkıştırmasız yaklaşık 42,65 GB aktarım demektir; statik trafik ve cache planı gerekir |
| Kaynak tüketimi | Masaüstünde gerçek motor çalıştı | İşlem öğrencinin CPU/RAM/piline taşınır; telefon/iOS/Safari/Android/Firefox kabulü yapılmadı. Özellik tespiti performans garantisi değildir; aşırı yükte tanıma durur ve yazılı sohbet sunulur |
| Sesli yanıt | İlkiz/Fahrettin bu bilgisayardaki izole Piper servisinden üretilir | Öğrencinin `127.0.0.1` adresi Burak’ın bilgisayarı değildir. Bu yerel servis canlı çözüm olarak kullanılamaz. Cihazın yerel Türkçe sesi veya ayrıca hakları/doğallığı onaylanan cihaz içi TTS gerekir |
| Ürün dağıtımı | Model/WASM dosyaları ignored yerel varlıklardır; dev/loopback seçeneği | Bu dosyalar izole üretim build’ine girmedi; canlıda bütün öğrenciler için Vosk açıldığı iddia edilmez. Dağıtım ayrıca yetki gerektirir |

Bu nedenle **öncelikli mimari adayı cihazda Vosk ASR’dir**, fakat mevcut sayı/terim hata oranı, fiziksel kabul, mobil performans ve Türkçe TTS dağıtımı çözülmeden nihai ürün kabulü verilmez. Ağ üzerinden ücretli/harici işleme eklenmedi. Ortak cPanel’e Piper, Vosk Python veya ağır modeller kurulmadı. Üretimde bulut tanımaya otomatik düşme yok.

## Lisans ve paket kaydı

- `vosk-model-small-tr-0.3.zip`: 36.855.784 byte; SHA256 `8c8d07cec1bce31add14967c16891c84152cdf76d391e33c08278119b9ea96e5`. Resmî [Türkçe model tablosu](https://alphacephei.com/vosk/models) **Apache-2.0** bildiriyor; WER hücresi TBD. Modelin iç README’si ayrıntılı eğitim verisi dökümü vermiyor. Lisans beyanı ile bilinmeyen eğitim ayrıntıları ayrı kaydedilir.
- [Vosk API](https://github.com/alphacep/vosk-api/blob/master/COPYING) ve [vosk-browser](https://github.com/ccoreilly/vosk-browser) Apache-2.0. Bu lisans ticari kullanıma izin verir; dağıtımda lisans/telif/NOTICE ve değişiklik bildirimleri korunmalıdır. Yerel pakette lisans/NOTICE kopyaları var; çekirdek/model lisansları ayrı doğrulandı. Bu bir tüm ürün/KVKK hukuki uygunluk onayı değildir.
- vosk-browser 0.0.8’in eski Emscripten üç binding sarmalayıcısı statik fonksiyonlara çevrildi; worker Blob URL’si bırakılıyor. Akustik WASM ve model ağırlıkları değişmedi. `prepare-vosk-assets.py` upstream SHA ile yeniden üretir; model/JS manifesti ve SRI vardır. Genel CSP’ye `unsafe-eval` eklenmedi. Üretim güvenlik kapıları korunur. [Emscripten dinamik çalıştırma açıklaması](https://emscripten.org/docs/tools_reference/settings_reference.html#dynamic-execution).
- SODA, Chrome’un yönettiği bileşendir; açık model gibi yeniden dağıtım lisansı doğrulanmadı. Ürün varlıklarına kopyalanmadı, yalnız ayrı yerel denemede kullanıldı. Chrome/Chromium kaynak lisansı, indirilen bütün ikili bileşenlere otomatik uygulanmış sayılmaz. [Chrome koşulları](https://www.google.com/chrome/terms/).
- Piper 1.9.2 motoru GPL-3.0-or-later. Bu lisans, ses modellerinin haklarını kendiliğinden çözmez. İndirili eski Fahrettin CC0 veri kartına rağmen Lessac kökenli; İlkiz MIT beyanlı ama taban/eğitim zinciri belgelenmemiştir. **İkisi için ticari hak zinciri onaylanmadı.** Güncel isim aynı olsa bile eski kopya yeni eğitimle eşitlenmez. [Piper ticari zincir açıklaması](https://github.com/OHF-Voice/piper1-gpl/blob/main/docs/COMMERCIAL_USE.md), [İlkiz kartı](https://huggingface.co/ilkeraktuna/piper-tts-tr-ilkiz-medium).

## Yeniden açma ve fiziksel kabul

İndirili Vosk/Piper dosyaları ve `/tmp/ks-v213-voice-venv` bu yerel makinede hazır. npm bağımlılığı veya sistem çapında paket kurulmadı. `/tmp` temizlenirse sanal ortam ayrıca yeniden hazırlanmalıdır; modeller normal öğrenci ana sayfasından sessizce kurulmaz.

```sh
node design-reviews/v213-voice/prepare.cjs
node design-reviews/v213-voice/start.cjs
node design-reviews/v213-voice/open-browser.cjs --background --vosk-profile --diagnostics
```

`--diagnostics` yalnız ayrı test Chrome’unda loopback CDP açar; normal başlatmada gerekmez. CPU/RSS izleme için `node design-reviews/v213-voice/physical-monitor.cjs` kullanılabilir. SODA için hazır eski profil `node design-reviews/v213-voice/open-browser.cjs --background --diagnostics` ile açılır. İki pencerenin başlığı motoru belirtir; kişisel Chrome profiline dokunulmaz. Mikrofon kullanıcı düğmesiyle açılır. Vosk için dosya hazırlığı dışında kurulum sihirbazı yoktur.

1. Aynı fiziksel mikrofon ve ortamda Vosk ile 03 bölümündeki tüm cümleleri söyle; sonra hazır SODA penceresinde aynılarını dene. Susunca doğal bitişi bekle. Metin yoksa doğruluk yüzdesi üretme.
2. 04 bölümünde bir kez başlatıp üç bağlam sorusunu sırayla söyle. Fahrettin ve İlkiz ile ayrı görüşmelerde ses/doğallık/telaffuz değerlendirmesi yap. Tekrarlanan mikrofon tıklaması gerekmez.
3. Sesli yanıt sırasında mikrofon kapalı olmalı. “Söz al” ile kes, mute/aç, sekme gizleme ve bitirmeyi dene. Sesle otomatik çift yönlü söz kesme onayı yoktur. Bitir düğmesi worker dahil kaynakları bırakır.
4. Gerçek cihazı kullandıysan fiziksel onay kutusunu işaretle, kaliteyi puanla ve metinsiz JSON’u indir. Bu kutu kullanıcı beyanıdır; otomatik sertifika değildir. Ham ses kaydedilmez; metin yalnız sekmede görünür. Gerçek öğrenci bilgisi kullanma.

**Teknik kanıt:** 781 mevcut/yeni test geçti; Test Merkezi 784 katalog / 781 passed / 3 eski not_run. Önceden import edilmeyen üç v180 testi başarılı sayılmadı. Web build ve ürün/laboratuvar tip kontrolü geçti. Vosk iptal, eski callback, AudioWorklet açılışında bitirme, kuyruk sonunu boşaltma ve CPU aşırı yük kontrolleri ayrı mock sözleşme testleridir. 10 gerçek WAV oynatma / 12 tema-genişlik denetimi ve gerçek Vosk/Piper ürün akışları bunlardan ayrıdır. Yeni lazy ses chunk’ı 29.088 byte, gzip 9.659 byte; başlangıç rota referansı yok, ana sayfada model indirmesi yok.

Kanıtlar `test-results/v213-vosk/`; önceki SODA başarısızlıkları `test-results/v213-voice-real/` içinde korunur. Koruma manifesti PDF, sınav yükleme, analiz, AI shader/inceleme, SEO/marka, migration/schema ve paketleri bu isteğin başlangıcına göre denetler. Üretilen Test Merkezi JSON’u dışında API iş kaynakları değiştirilmedi. Fiziksel WER/görüşme/yankı/insan ses kalitesi, diğer cihazlar, ses hak zinciri ve nihai seçim hâlâ açık.

`git diff --check`, başlangıçtan beri değişmeden korunan `apps/web/server-assets/pdf-tools/pdf-tools.html:181` satırında eski boşluk uyarısı verdi. Bu ses çalışmasının değişikliği değildir; PDF kaynağı değiştirilmedi.

Ek ürün Vosk onay ekranının dört mobil/masaüstü tema görüntüsünü alma girişimi otomatik onay incelemesinin kullanım limiti nedeniyle çalıştırılamadı. Bu ek kontrol başarılı sayılmaz; tamamlanan 12 laboratuvar düzeni, 28 asistan regresyonu ve iki sesle gerçek ürün akışı ayrı kanıttır. Ret, güvenlik sakıncası tespiti değil, onay incelemesinin tamamlanamamasıdır.
