# SEO başlangıç incelemesi — 20 Aralık 2026

Temel commit `e457ebc`, paket sürümü 2.0.2. Başlangıçta `git status --short` boştu. Proje ve üst dizininde AGENTS.md bulunmadı. Önceki `v210-*` SEO raporları ve uygulaması incelendi; tarihsel raporlar bu çalışmanın yeni sonuçları olarak sayılmayacak.

## Korunacak mevcut işler

HTTPS/www canonical kuralları, Organization/WebSite, ayrı marka yazımı, beş hizmet rehberi, etkin yayınevi dizini, sunucu tarafında cevap anahtarı metadata/özetleri, filtre noindex, özel sayfa noindex ve detaylarda 404/503 ön kontrolü zaten var. Yıldızlar, mevcut global stiller, giriş/kampüs, çıkış bildirimi, PDF yetkilendirmesi, değerlendirme motorları ve migration dosyaları kapsam dışında tutulacak. Canlı veritabanına bağlanılmayacak; yerel kabul sentetik HTTP servisiyle yapılacak.

## Kaynak kodunda doğrulanan eksikler

1. `/index.html` ve `/login.html` için açık kalıcı yönlendirme yok.
2. Ön kontrol katalog/blog ilk sayfasındaki veya yayınevi dizinindeki API kesintisini kontrol etmiyor; gövdede hata metniyle 200 oluşabiliyor. Sınav takvimi detayı da ön kontrol kapsamında değil.
3. Sitemap bağımlılık hatalarını boş diziye dönüştürüyor. Geçici kesintide eksik sitemap 200 dönebiliyor. Statik sayfalara tarih uydurulmuyor; bu iyi davranış korunmalı.
4. Cevap anahtarı Open Graph görseli mevcut olmayan detay alt yoluna yöneliyor. Açıklama, kazanım dosyası bulunmayan kayıtta da kazanım dosyası vaat ediyor. Gerçek sınav tarihi başlığa dahil edilmiyor.
5. Sözlükte 42 mevcut açıklama var; ayrı terim detay rotası yok. OBP, ağırlıklı puan ve kurumsal/Türkiye geneli deneme kavramları ayrıca ele alınmalı.
6. Excel değerlendirme aracı mevcut; dosyasız net hesabı ve iki denemenin tarayıcıda karşılaştırılması yok.
7. Yayınevi sayfalarında yayımlanmış anahtarlar var; sınıf/tür filtreleri, mevcut takvim ve ilgili rehber bağlantıları eksik.
8. PDF kataloğu gerçek işlemleri tanıtıyor; birleştirme, bölme, sayfa ve metin düzenleme için kapsamlı ayrı tanıtım sayfaları yok. Araç yetkileri değiştirilmeyecek.
9. Mevcut rehberler genel iş akışlarını açıklıyor; kazanım analizi, öğrenci gelişim takibi ve sınıf başarı raporu için uygulamalı eğitim içerikleri tamamlanabilir.

## Aşamalar

1. Aynı sentetik servis ve üretim derlemesiyle başlangıç testleri ve laboratuvar ölçümü; salt okunur canlı/rakip kontrolü.
2. Yönlendirme, kesinti durumları, sitemap, cevap anahtarı ve yayınevi düzeltmeleri.
3. Sözlük detayları, eğitim merkezi, dosyasız net/karşılaştırma ve doğrulanmış PDF tanıtımları.
4. API/Web regresyonları, TypeScript, production build; HTTP/canonical/sitemap/404/503, iki tema ve iki ekran; aynı koşullarda son ölçüm ve final raporu.

Search Console'daki 1.375 keşif / 7 indeks / 1.322 keşfedilmiş ve indekslenmemiş değerleri kullanıcı beyanıdır. Hesaba erişilmediği için güncel indeks sayısı veya indekslenmemenin kesin nedeni doğrulanmış sayılmayacak. Yayın, migration, commit ve push yapılmayacak; BurakWeb projesine erişilmeyecek.
