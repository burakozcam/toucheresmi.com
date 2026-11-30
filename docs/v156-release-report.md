# KurumsalSınav v1.5.6 yerel teslimi

30 Kasım 2026. Temel Git yayını `3d7501c` (v1.5.4). Bu özellik, henüz yayımlanmamış v1.5.5 çalışma ağacının üzerine eklendi. Öğrenci erişimi, toplu katsayı, Dashboard ve Sonuç Alma çalışmaları korundu.

## Ana sayfa logo bölümü

Yeni “Yayınevleri” bölümü Yeni sınavlar’ın hemen üstündedir. Önceki hareketli yayınevi şeridi ana sayfadan kaldırıldı; yeni kartlar aynı Publisher / PublisherLogo kayıtlarını kullanır. Yalnız etkin ve okunabilir logo görseli bulunan yayınevleri, görüntülenen adlarına göre Türkçe alfabetik sıradadır. Dosyası eksik, okunamayan veya geçersiz görselli kayıtlar dışlanır. Tarayıcıda görsel yüklenemezse ilgili kart kaldırılır; “Logo yok” kartı gösterilmez. Elle yayınevi seçmek gerekmez. Panelde yapılan logo değişikliği yeniden açılan sayfaya güncel logo sürümüyle gelir; ikinci bir logo listesi veya dosya kopyası tutulmaz.

| Ekran | İlk görünüm | Sütun |
| --- | --- | --- |
| Masaüstü, 1100 px üzeri | 12 logo / 2 sıra | 6 |
| Tablet, 641–1100 px | 12 logo / 3 sıra | 4 |
| Telefon, 640 px ve altı | 8 logo / 4 sıra | 2 |

Fazla kayıt varsa “Tüm yayınevlerini göster” düğmesi aynı bölümde kalan kartları açar; “Daha az göster” ilk görünüme döner. Ekrana sığacak sayıdan fazla kayıt yoksa gereksiz düğme gösterilmez. İlk kart sınırı CSS ile uygulanır; mobilde JavaScript yüklenene kadar 12 kart gösterilip sonradan 8’e düşülmez.

Kartların boyutu eşittir. Logo alanı önceden ayrılmıştır; kare ve yatay logolar object-fit: contain ile kırpılmadan görünür. Koyu temada da logonun altında beyaz bir okuma zemini bulunur. Kartın tamamı normal HTML bağlantısıdır. Hover ve klavye odağında mavi çerçeve/ok, hareket açıkken hafif yükselme vardır. Mobilde yatay kaydırma gerekmez.

## Yayınevi sayfaları ve iletişim

`/yayinevleri/[publicSlug]` sayfasında güncel logo ve tam ad, iki bilgi kartı, değerlendirme demosu ve varsa gerçek yayımlanmış cevap anahtarları bulunur. “Türkiye Geneli Değerlendirme” ile “Ürün ve Fiyat Bilgisi” kartlarının metinleri yayınevi adından üretilir.

Her etkin yayınevi sayfasında doğrudan iletişim formu bulunur. Başlığı “{Yayınevi adı} ile alakalı bilgi için bizimle iletişime geçin.” biçiminde güncel kayıttan gelir. Genel bilgi taslağı hazırdır. Değerlendirme ve fiyat düğmeleri aynı yayınevi sayfasındaki forma gidip ilgili konuyu ve mesaj taslağını doldurur. Kullanıcı mesajı düzenleyebilir; gönderim yalnız Mesajı gönder düğmesine basılınca yapılır. Mevcut `/contact` ekranı ve eski iletişim bağlantıları çalışmaya devam eder.

Yayınevi bağlamı mesajın başına eklenir; toplam sunucu sınırını aşmamak için bu taslakta gövde sınırı 1500 karakterdir. Kabul testlerinde hiçbir iletişim mesajı gönderilmedi.

Cevap anahtarları bu yayınevinin yayımlanmış, dosyası veya optik anahtarı bulunan kayıtlarından gelir. Gerçek sınav adı, sınıf, mevcut kapak ve kitapçık bilgileri gösterilir. Sayfa başına 12 kayıt ve sayfalama vardır. Kapalı kayıtlar listelenmez; anahtarı olmayan yayınevine örnek sınav eklenmez. Mevcut cevap anahtarı detay adresleri ve Mağaza yolları değiştirilmedi.

## Demo ve SEO

Tekrar kullanılabilir demo yayınevinin adı/logo sürümüyle açılır. Şematik Türkiye haritasındaki kurum noktaları ve bağlantılar sırayla belirir. Dört adım şunlardır: optik sonuçların alınması, kurum/şube karşılaştırması, Türkiye geneli sıralama, öğrenci karnesi. Görünür “Temsili değerlendirme” etiketi ve açıklaması vardır; katılım veya sıralama sayısı uydurulmaz. Masaüstünde açıklama solda, demo sağda; mobilde metin önce gelir. Azaltılmış harekette dört adım sabit ve okunaklıdır. Sayfa animasyonun bitmesini beklemez.

Her etkin yayınevinin kendi H1’i, SEO başlığı, açıklaması, canonical adresi, Open Graph bilgisi ve CollectionPage / ItemList verisi vardır. Ana sayfa bağlantıları sunucunun HTML çıktısında bulunur. Site haritasına etkin yayınevi sayfaları eklendi; logo kaldırılmış olsa bile etkin yayınevinin kalıcı sayfası çalışır. Etkin olmayan yayınevleri sayfa API’si ve Web’de 404 verir, site haritasına alınmaz.

## Migration

Yeni migration: `20261130050000_publisher_page_slugs`.

`Publisher.publicSlug` alanı, Türkçe karakterleri okunabilir ASCII adrese dönüştürerek mevcut kayıtlara bir kez atanır. Çakışan adlarda yayınevi kaydının kimliği eklenir. Veritabanı tetikleyicisi yeni kayıt yollarının tamamında adres üretir; ad/logo güncellemesi mevcut adresi değiştirmez. Bu yüzden URL her istekte addan yeniden hesaplanmaz ve ad değişince eski bağlantı bozulmaz. Örnek ilk kayıt adresi `/yayinevleri/okyanus-yayinlari` olarak doğrulandı.

Migration yalnız ayrılmış yerel PostgreSQL 16 `ks155 / v156` şemasında uygulandı. Önce v1.5.5 migration zinciri ve iki eski, aynı ASCII ada dönüşen yayınevi hazırlandı; ardından yeni migration uygulanarak benzersiz geriye dönük adresler doğrulandı. Eşzamanlı yeni kayıt çakışması da gerçek PostgreSQL ile kontrol edildi. Canlı veritabanına uygulanmadı.

## Kabul sonuçları

- Mevcut regresyon paketi: **346/346 başarılı**.
- API üretim derlemesi: başarılı, sürüm 1.5.6.
- Web üretim derlemesi: başarılı, sürüm 1.5.6; yeni dinamik yayınevi rotası derlendi.
- Statik dosya denetimi ve `git diff --check`: başarılı.
- Gerçek API: yalnız etkin/logolu kayıtlar, Türkçe sıralama, yayımlanan/kapalı anahtar ayrımı, boş yayınevi, gerçek kitapçık/kapak, ad ve panel logo değişiminden sonra sabit URL, benzersiz slug üretimi doğrulandı.
- Chromium üretim Web kabulü: 1440, 900 ve 390 px’te, açık/koyu temada ilk görünüm, eşit kart boyutu, kare/yatay logolar, tümünü aç/kapat, klavye odağı ve karttan doğru sayfaya geçiş doğrulandı.
- Genel bilgi formu; cevap anahtarlı, anahtarsız ve logosuz yayınevi sayfalarında doğrulandı. İki bilgi düğmesi sayfadan ayrılmadan ilgili konuyu dolduruyor; mesaj düzenlenebiliyor ve otomatik POST oluşmuyor. Eksik/bozuk dosya ve tarayıcıda görsel hatası ayrıca doğrulandı.
- Yayınevi sayfası/demosu 1440 ve 390 px’te açık/koyu temada, azaltılmış hareket ve normal animasyonla kontrol edildi; yatay taşma görülmedi.
- Üretim HTML’sinde yayınevine özel başlık, açıklama, canonical ve normal logo bağlantıları; sitemap.xml içinde etkin sayfalar ve mevcut cevap anahtarı bağlantıları doğrulandı.
- Yalnız sekiz logo kaldığında hiçbir genişletme düğmesi gösterilmedi.

Yerel çalışma alanında kullanılabilir yayınevi logo dosyası bulunmadığından, kabulde 18 temsili yayınevi için kare/yatay QA logo görselleri üretildi ve mevcut panel logo yükleme API’sinden kaydedildi. Gerçek yayınevlerine ait logo tasarlanmadı veya canlı veri kopyalanmadı. Kapak ve sınav kayıtları da yerel kabul verisidir. Canlı SEO indekslenmesi ve canlı veriyle kabul bu teslimin kapsamında yapılmadı.

Kanıtlar `test-results/v156/` dizinindedir: `http.json`, `browser.json`, altı ekran/tema için kapalı/açık logo bölümü PNG’leri ve dört yayınevi sayfası PNG’si. Testlerde dış alan adı istekleri engellenir. Geçici yönetici oturumu yalnız 0600 izinli `/tmp/ks156-fixture.json` dosyasındadır.

Kabul dosyaları: `tests/e2e/v156-env.cjs`, `v156-migration.cjs`, `v156-http.cjs --serve`, `v156-browser.cjs`. Ortam dosyası yalnız ayrılmış yerel v156 bağlantısını kabul eder. Web kabulü `NEXT_PUBLIC_API_URL=http://127.0.0.1:4157` ile derlenip 3157 portunda çalıştırıldı. Bu adresler yayın yapılandırması değildir.

Son logo filtreleme ve sayfa içi form düzeltmesi yeni migration gerektirmez.

## Yayın öncesi

HEAD’den itibaren çalışma ağacında v1.5.5’in iki migration’ı ve v1.5.6’nın yeni URL migration’ı bulunur; mevcut yayın sürecinde hepsi sırayla uygulanmalıdır. Ardından Prisma generate ve aynı v1.5.6 kaynak ağacından API/Web üretim derlemeleri gerekir. Yeni yayınevi API’si migration’daki alanı kullanır. Yayın derlemesinde yerel kabul URL’si yerine mevcut yayın ortamı ayarları kullanılmalıdır.

Git add/commit/push/pull/reset/rebase, dal değiştirme, PR, Quick deploy, Veridyen ve cPanel işlemleri yapılmadı. Canlı dosya veya veritabanı değiştirilmedi. Başlangıçtaki v1.5.5 ve kullanıcı değişiklikleri korundu.

## Bu özellikte değişen dosyalar

- `CHANGELOG.md`
- `apps/api/package.json`
- `apps/api/prisma/schema.prisma`
- `apps/api/prisma/migrations/20261130050000_publisher_page_slugs/migration.sql`
- `apps/api/src/answer-key-summary.ts`
- `apps/api/src/publisher-logos.ts`
- `apps/api/src/publisher-pages.ts`
- `apps/api/src/server.ts`
- `apps/web/package.json`
- `apps/web/app/contact-form.tsx`
- `apps/web/app/layout.tsx`
- `apps/web/app/page.tsx`
- `apps/web/app/panel/publisher-logos.tsx`
- `apps/web/app/publisher-evaluation-demo.tsx`
- `apps/web/app/publisher-grid.tsx`
- `apps/web/app/publisher-logo.tsx`
- `apps/web/app/sitemap.ts`
- `apps/web/app/v156.css`
- `apps/web/app/yayinevleri/[slug]/page.tsx`
- `apps/web/lib/publisher-pages.ts`
- `docs/v156-release-report.md`
- `index.html`
- `package-lock.json`
- `package.json`
- `tests/e2e/v156-browser.cjs`
- `tests/e2e/v156-env.cjs`
- `tests/e2e/v156-http.cjs`
- `tests/e2e/v156-migration.cjs`
