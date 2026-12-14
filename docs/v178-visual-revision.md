# v1.7.8 görsel revizyon sonucu

14 Aralık 2026. Ana/API/Web paketleri, lockfile sürümleri ve eski HTML prototipinin sürüm etiketi 1.7.8.

- Giriş: dengeli iki sütun; seçime göre tek yerel SVG; mobilde form öncelikli. Öğrenci için mevcut StudentPortal aynı ekranda yeniden kullanıldı; numara/kod/hesap yöntemleri korundu. Giriş, kayıt ve MFA gönderim kodları HEAD ile aynı.
- Görseller: ortak lacivert/mavi/pastel palet ve çizgi diliyle elle yazılmış yedi SVG kompozisyonu; aynı aileden mevcut on bir blog yazısına konuya göre kapak eşlemesi. Harici görsel servisi, bağımlılık veya yeni animasyon yok.
- Ana sayfa: arama yanındaki ikinci K kaldırıldı; istenmeyen ilk karne notu, kutusu ve oku kaldırıldı. Gerçek karne resmi, 13 saniyelik yapı ve kalan sıralama notunun zaman/konum değerleri korundu. Tanıtım aralıkları ve tipografi sıkılaştırıldı.
- Blog: konulu kapaklar, tutarlı kartlar, alt çizgisiz kart bağlantıları, korunan klavye odağı ve düzenlenen sayfalama. Metinler, URL, SEO ve tarih görünürlüğü değişmedi.
- Footer: marka/bilgi solda, bağlantılar üç grupta; iletişim, çerezler, sürüm ve koşullu derleme ayrıntıları korundu.

Açılış ekranı tamamlanamadı: Git'teki `f3ba1ef` sürümünden başlayan `splash-screen.tsx` ve ilgili stil geçmişinde bulunan tasarım ortalanmış K kullanıyor; istenen sol üst/çapraz özgün tasarımla eşleşmiyor. Yerine tasarım uydurulmadı, eski bileşen etkinleştirilmedi. Bu nedenle açılış görüntüsü alınmadı.

Doğrulama: Web TypeScript, ilgili TSX/CSS sözdizimi ve görsel alt metin kontrolleri geçti. ESLint kurulu değil; paket eklenmedi. **Tek Web production build başarılı.** Yalnız Chromium kullanıldı; yedi illüstrasyon durumu, mevcut öğrenci yöntemleri, 375/768 px taşma, blog sayfalama ve odak göstergesi kontrol edildi. Kurum girişi 1366×768'e sığıyor. Tarayıcıda JavaScript hatası yok.

**Toplam dört ekran görüntüsü:** `test-results/v178/02-home-hero.png`, `03-home-stories-footer.png` (tek tam sayfa), `04-blog.png`, `05-login-institution.png`. Galeri/video oluşturulmadı. Kontroller DB yerine yerel HTTP içerik fixture'ı ve repodaki özgün blog metinlerini kullandı; giriş gönderimi veya canlı hizmet kontrolü yapılmadı. Görüntüler reduced-motion ile alındı.

Değişen kaynaklar: `apps/web/app/{login/page.tsx,login-visual.tsx,sonuclar/page.tsx,page.tsx,hero-report.tsx,blog/page.tsx,site-footer.tsx,layout.tsx,v178.css}`, `apps/web/lib/blog-cover.ts`, `apps/web/public/illustrations/v178/*.svg` (18 dosya). Sürüm dosyaları: `package.json`, `apps/{api,web}/package.json`, `package-lock.json`, `index.html`. Bu kısa not dışında sürüm belgesi değiştirilmedi.

Prisma dizininin SHA-256 karşılaştırması ve Git diff kontrolü temiz; **şema ve 49 migration değişmedi**, Client üretilmedi. Veritabanına bağlanılmadı; Aiven, kurum logosu, değerlendirme/PDF/asistan iş mantığı ve oturum güvenliği değiştirilmedi. Lockfile'da yalnız sürüm alanları değişti. Google OAuth kapalı kaldı. İlgisiz `docs/v149-page-stage.patch` korundu. `git diff --check` temiz. Commit, push veya yayın yapılmadı.
