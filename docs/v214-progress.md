> Güncel yayın hazırlığı: [v214-publish-preparation.md](v214-publish-preparation.md). Aşağıdaki yerel inceleme kaydı tarihsel kapsamıyla korunur.

# v2.1.4 — çalışma kaydı

Kapsam: mevcut KAI’yı geliştirme; bağımsız yeni sistem veya yeni puan/eşleştirme motoru yok. Güncel teslim: [v214-delivery.md](v214-delivery.md). Çalışma başlangıcı dosya hashleri `test-results/v214/baseline.json` içindedir. Önceki kullanıcı/SEO çalışmaları bu başlangıca göre korunur.

1. v2.1.3 kaynakları ve ses hak/kabul kayıtları okundu. Türkçe sistem sesi kapısı ve normal akışta prototip motorların bağlı olmaması ayrıştırıldı; bildirilen 748 MB indirmeye doğrulanmamış neden atanmadı.
2. Pinned Vosk için ayrı core/worker, bounded hash doğrulaması, cache ve gerçek indirme ilerlemesi eklendi. Native paket kurulumu yeni varsayılandan çıktı. Seda mevcut üç ONNX ve tek thread’li ayrı worker ile bağlandı. Yeni model indirilmedi.
3. Sabit Seda konuşma kayıtları üretildi; isim/puan birleştirmesi tam TTS gibi sunulmadı. ORT’nin blob modül taban URL’si ve doğrulanmış WASM buffer çözümü yerel testlerle düzeltildi.
4. Ortak öğrenci çalışma alanı, tercihler, bağlamsal öneriler ve mevcut sağ panel araçları bağlandı. Arama kartı açma tıklama gerektirir. Günlük diyalog/etkinlik kümeleri sınırlıdır.
5. Yeni düşük güvenli kelime koruması ve yerel netleştirmenin yazılı geçmişe aktarımı eklendi. Açık gramer sentetik derlemi yabancı ad sınırını gösterdi; kapalı grammar üretime alınmadı.
6. Karne son yetki doğrulaması, cache 404 ve geç yanıt/iptal koruması ayrıca eklendi. Başarılı pahalı değişmeyen PDF/LGS kabulü kaynak eşitliğiyle korundu; güncel Node paketi ve değişen UI/ses yolları test edildi.
7. Yazılım GPU maliyeti ölçüldü; bütünleşik KAI’da bu renderer’lar hafif görünüm kullanır. Tam WebGL form/analiz kaynakları korunur. Sağ panel opaklığı ve platform simgesi tamamlandı.

Tüm aşamalar yereldir. Paketler 2.1.4 inceleme adayı; commit/push/deploy/DB/migration/generate/install yapılmadı. Canlı model statik dağıtımı, standart tam dinamik ses, yabancı ad tanıma, fiziksel/mobil kabul ve nihai tercih açık kalır.

Önizlemeyi yeniden başlatma (mevcut `test-results/v214/stage.json` ve yerel model dosyaları gerekir):

```bash
node design-reviews/v214-kai/preview.cjs --reuse --production --detached
```

Yalnız bu önizlemeyi durdurma:

```bash
node design-reviews/v214-kai/preview.cjs --stop --production
```

Test sürücülerindeki sabit sentetik giriş yalnız `--with-fixtures` ile açılır; kullanıcıya bırakılan önizlemede kapalıdır. Stop komutu PID’nin bu proje betiğine ait olduğunu doğrular.

Bu komutlar cPanel veya canlı yayın komutu değildir. Yeni temiz kopyada doğrudan modelleri public’e taşımayın; statik dağıtım kararı açık kalır. Quick Publish/rollback güvenlik kapıları değiştirilmedi.
