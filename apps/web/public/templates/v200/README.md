# KurumsalSınav v2.0.0 lise ve YKS Excel şablonu

9, 10, 11, 12, TYT, AYT ve YDT için `*-bos.xlsx` ve `*-sentetik.xlsx` dosyaları vardır. Sentetik dosyalardaki cevap ve kazanımlar gerçek bir yayınevine ait değildir. Boş dosyalar dağılım satırlarını içerir; yayınevi, sınav adı ve cevaplar doldurulmadan kaydedilemez. Genel lise örneklerinin dağılımı zorunlu değildir; ders ve soru sayıları değiştirilebilir.

Dosya `.xlsx`, en fazla 5 MiB olmalıdır. `Sorular` sayfasının ilk satırı aşağıdaki 17 başlığı tam sırayla içermelidir. Başlık önüne açıklama veya boş satır eklemeyin. Açıklamalar `Kılavuz` sayfasındadır. Hücrelere formül yerine değer yazın. Her dosyada tek sınav bulunur; birden çok dosya birlikte seçilebilir. Eski ortaokul şablonu eski LGS / Ortaokul ekranında çalışmaya devam eder.

| Sütun | Başlık | Kural |
| --- | --- | --- |
| A | Yayınevi | Etkin yayınevinin tam adı; her satırda aynı. Belirsiz veya farklı ad kullanıcı seçimi ve açık eşleştirme onayı gerektirir. Yeni yayınevi otomatik oluşturulmaz. |
| B | Sınav Adı | 2–180 karakter; her satırda aynı. Benzer adlar birleştirilmez. |
| C | Sınav Türü | LISE_GENEL, TYT, AYT veya YDT; her satırda aynı. |
| D | Sınıf Seviyeleri | 9, 10, 11, 12 veya Mezun; birden çok sınıf virgülle ayrılır. Örnek: `11,12,Mezun`. Her satırda aynı. Genel lise için 9–12. |
| E | Sınav Tarihi | İsteğe bağlı. Biliniyorsa metin olarak `YYYY-MM-DD`; örnek `2026-12-17`. Bilinmiyorsa tüm satırlarda boş bırakın; otomatik tarih atanmaz. Tüm satırlarda aynı veya tümünde boş olmalıdır. |
| F | Dil | YDT için İngilizce, Almanca, Fransızca, Arapça veya Rusça. Diğer türlerde boş. Her satırda aynı. |
| G | Test | Aşağıdaki standart test adı; genel lise için serbest, en fazla 80 karakter. |
| H | Ders | Aşağıdaki ana ders adı; genel lise için serbest, en fazla 80 karakter. |
| I | Alt Ders | İsteğe bağlı, serbest, en fazla 80 karakter. Matematik/geometri veya felsefe grubu ayrımı buraya yazılır. |
| J | Kitapçık | A–Z tek büyük harf. Her kitapçıktaki bütün sorular ayrı satırlarda yazılır. |
| K | Ders Soru No | Her kitapçık/test/ana ders için 1'den başlayan kesintisiz sıra. Alt ders değişince sıfırlanmaz. |
| L | Test Soru No | Her kitapçık/test için 1'den başlayan kesintisiz genel sıra. Dersler boyunca devam eder. |
| M | Doğru Cevap | A, B, C, D, E; X: iptal; H veya T: herkese doğru. T kayıtta H olarak saklanır. Boş cevap kabul edilmez. |
| N | Konu | İsteğe bağlı, en fazla 300 karakter. |
| O | Kazanım Kodu | İsteğe bağlı, en fazla 80 karakter. |
| P | Kazanım Metni | İsteğe bağlı, en fazla 1.000 karakter. |
| Q | Alternatif Felsefe | EVET veya HAYIR; boş HAYIR anlamındadır. Yalnız ilgili sosyal testte alternatif felsefe satırları EVET olur. |

Bir sınav en fazla 6.000 soru satırı içerir. Her testte en fazla 300 numara bulunabilir. A/B ve diğer kitapçıkların test/ana ders kapasiteleri aynı olmalıdır; cevap, konu, kazanım, alt ders ve test içindeki sıra bağımsızdır. Kaynakta olmayan cevap veya kitapçık eşleştirmesi üretilmez. Alternatif satırlar kendi `Alternatif Felsefe` ders numaralarıyla yazılır; test numaraları diğer satırlarla çakışamaz. Kitapçıklar arasında kaynak sorunun kimliği eşleştirilmez.

## Standart test ve ana ders adları

TYT:

- Türkçe → Türkçe: 40.
- Sosyal Bilimler → Tarih: 5, Coğrafya: 5, Felsefe: 5, Din Kültürü: 5. İsteğe bağlı Alternatif Felsefe: 5 (EVET).
- Temel Matematik → Matematik: 40. Alt Ders alanında gerçek matematik/geometri dağılımını yazın; 30/10 varsayımı yapılmaz.
- Fen Bilimleri → Fizik: 7, Kimya: 7, Biyoloji: 6.

AYT:

- Edebiyat-Sosyal Bilimler 1 → Türk Dili ve Edebiyatı: 24, Tarih-1: 10, Coğrafya-1: 6.
- Sosyal Bilimler 2 → Tarih-2: 11, Coğrafya-2: 11, Felsefe Grubu: 12, Din Kültürü: 6. İsteğe bağlı Alternatif Felsefe: 6 (EVET).
- Matematik → Matematik: 40. Alt Ders dağılımı serbesttir.
- Fen Bilimleri → Fizik: 14, Kimya: 13, Biyoloji: 13.

YDT: Yabancı Dil → Yabancı Dil: 80. Dil alanı zorunludur.

TYT aktif kapasitesi 120, AYT 160, YDT 80'dir. İptal soruları kapasitede kalır. Alternatif felsefe satırları din kültürü yerine kullanılmak üzere saklanır; aktif kapasiteye eklenmez. Şablonlardaki alternatiflerle TYT kitapçık başına 125, AYT 166 satır taşır. Alternatif satırlar hiç eklenmeyebilir; eklenirse TYT'de tam 5, AYT'de tam 6 olmalıdır. Bu aşama öğrenci değerlendirmesi veya YKS puanı hesaplamaz.

## Önizleme ve kayıt

Tekli ve toplu dosya seçimi aynı doğrulamayı kullanır. Dosyalar sırayla okunur; ilerleme sunucudan dönen gerçek dosya sayısıdır. Hatalı dosyanın nedeni kendi satırında görünür. Doğrulama hiçbir kayıt oluşturmaz. Hazır dosyalar son kullanıcı onayıyla kaydedilir; varsayılan taslaktır. Başarılı, hatalı, bekleyen ve aynı içerik nedeniyle atlanan sayıları ayrıdır.

Aynı yayınevi, tam sınav adı, tür, hedef sınıf listesi, sınav tarihi ve dil aynı kayıt kimliğini oluşturur. Tarihsiz kayıtlar tarih alanı boş (`null`) olan aynı kimlik grubunda kontrol edilir; eksik tarih bugünün tarihiyle doldurulmaz. Tarihli ve tarihsiz kayıtlar otomatik birleştirilmez. Aynı içerik yeniden yüklenirse atlanır. Aynı kimlikte farklı içerik yeni kayıt oluşturmaz; mevcut kayıt açılıp üzerine yazma açıkça onaylanır. Güncellik denetimi başka bir oturumun değişikliğini ezmeyi engeller. Birleştirme veya yayınevi tahmini yapılmaz. Kimliği farklı olan benzer adlar ayrı kalır.
