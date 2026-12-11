# v1.7.4 Neon — yerel karşılaştırma ölçümleri

11 Aralık 2026. Aynı sentetik PostgreSQL 18 verisinin iki ayrı kopyası; optimizasyon öncesi korunmuş v1.7.4 kaynak kopyasıdır. HEAD/v1.7.3 karşılaştırması değildir. 20 senaryo × 3 örnek × 2 sürüm = 120 ölçüm. Tabloda üç örneğin medyanı; public satırlarda iki sıcak örnek medyana baskındır.

**DB B**, Prisma sonuçlarının JSON serileştirme boyutu tahminidir. PostgreSQL protokol/TLS/bağlantı/istek baytlarını ölçmez ve Neon faturası değildir. **DB kayıt** toplam Prisma dönüş satır sayısıdır; nested ilişkilerin her fiziksel SQL satırını ayrı saymaz. **API kayıt** üst düzey öğe sayısıdır (PDF/XLSX birer dosya). SQL transaction/kilit komutlarını içerir. Süre aynı localhost donanımında toplam akıştır; her örnekte audit tamamlanması için 20 ms bekleme de vardır, hosting gecikme garantisi değildir. Başlangıç soğukluğu aşağıda ayrıca gösterilir.

| Senaryo | SQL önce → sonra | DB B önce → sonra | DB kayıt önce → sonra | API istek önce → sonra | API B önce → sonra | API kayıt önce → sonra | ms önce → sonra | DB tahmini azalma |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Ana sayfa API bileşenleri | 11 → 0 | 539.883 → 0 | 11 → 0 | 6 → 6 | 20.093 → 20.093 | 22 → 22 | 49,5 → 33,3 | %100 |
| Cevap listesi (50) | 5 → 0 | 2.699.283 → 0 | 51 → 0 | 1 → 1 | 37.826 → 37.826 | 50 → 50 | 92,7 → 22,8 | %100 |
| Cevap detayı | 4 → 0 | 53.983 → 0 | 1 → 0 | 1 → 1 | 753 → 753 | 1 → 1 | 24,7 → 23,1 | %100 |
| Admin paneli | 10 → 6 | 478.687 → 120.471 | 4 → 2 | 2 → 2 | 119.147 → 119.147 | 1 → 1 | 36,5 → 31,3 | %74,8 |
| Rutin admin yetkisi | 9 → 5 | 359.472 → 1.256 | 9 → 7 | 1 → 1 | 826 → 826 | 5 → 5 | 30,6 → 26,4 | %99,7 |
| Bayi paneli + 129 anahtar | 10 → 11 | 6.970.931 → 1.791.035 | 132 → 262 | 2 → 2 | 47.410 → 47.410 | 131 → 131 | 244,4 → 261,7 | %74,3 |
| Sonuç kayıt listesi | 7 → 8 | 4.276.172 → 15.190 | 30 → 59 | 1 → 1 | 13.329 → 13.329 | 29 → 29 | 219,8 → 88 | %99,6 |
| Sonuç sınav listesi | 9 → 9 | 7.168.735 → 13.095 | 60 → 60 | 1 → 1 | 359 → 359 | 2 → 2 | 148,8 → 104,4 | %99,8 |
| Öğrenci raporları | 15 → 15 | 5.195 → 4.121 | 8 → 9 | 1 → 1 | 2.070 → 2.070 | 1 → 1 | 34,2 → 34,2 | %20,7 |
| Öğrenci karşılama | 16 → 15 | 5.514 → 4.017 | 9 → 9 | 1 → 1 | 540 → 540 | 1 → 1 | 35 → 34 | %27,1 |
| Karne PDF | 37 → 34 | 38.828 → 37.849 | 36 → 35 | 1 → 1 | 35.258 → 35.258 | 1 → 1 | 118,1 → 115,3 | %2,5 |
| Excel | 30 → 27 | 38.643 → 37.664 | 34 → 33 | 1 → 1 | 20.627 → 20.627 | 1 → 1 | 42,6 → 40,9 | %2,5 |
| 400 kişilik sonuçta öğrenci raporu | 13 → 13 | 1.041.331 → 612.308 | 7 → 8 | 1 → 1 | 104.138 → 104.138 | 1 → 1 | 105,9 → 80,7 | %41,2 |
| 400 kişilik sonuçta karşılama | 14 → 13 | 1.041.650 → 612.200 | 8 → 8 | 1 → 1 | 540 → 540 | 1 → 1 | 102,3 → 59,5 | %41,2 |
| Gerçek DB sağlık kontrolü | 4 → 4 | 17 → 17 | 1 → 1 | 1 → 1 | 61 → 61 | 1 → 1 | 23,4 → 23,4 | %0 |
| Admin parola/MFA + profil | 20 → 20 | 601.756 → 601.756 | 17 → 17 | 3 → 3 | 120.194 → 120.194 | 3 → 3 | 48,5 → 45,5 | %0 |
| Bayi parola/MFA + profil | 24 → 24 | 8.871 → 8.871 | 18 → 18 | 3 → 3 | 1.644 → 1.644 | 3 → 3 | 43,3 → 42,9 | %0 |
| Kurum parola + profil | 18 → 18 | 4.887 → 4.887 | 14 → 14 | 2 → 2 | 981 → 981 | 2 → 2 | 114,4 → 112,8 | %0 |
| Gerçek TXT değerlendirme önizleme | 22 → 22 | 7.007 → 6.940 | 14 → 14 | 1 → 1 | 39.096 → 39.096 | 1 → 1 | 52,2 → 53 | %1 |
| Yeni kurumda sonuç kaydı | 86 → 86 | 43.285 → 43.151 | 53 → 53 | 2 → 2 | 78.087 → 78.087 | 2 → 2 | 103,9 → 101,4 | %0,3 |

## Public soğuk ve sıcak okuma

| Senaryo | Soğuk SQL önce → sonra | Soğuk DB B önce → sonra | Soğuk ms önce → sonra | Sonraki iki örnek cache |
|---|---:|---:|---:|---|
| Ana sayfa API bileşenleri | 11 → 13 | 539.883 → 8.706 | 62,8 → 68,9 | HIT; 0 SQL, 0 Prisma sonuç B |
| Cevap listesi (50) | 5 → 7 | 2.699.283 → 43.386 | 101,7 → 54,1 | HIT; 0 SQL, 0 Prisma sonuç B |
| Cevap detayı | 4 → 5 | 53.983 → 884 | 24,5 → 35,5 | HIT; 0 SQL, 0 Prisma sonuç B |

Diğer 17 akış kişiseldir veya canlı sağlık kontrolüdür; genel cache kullanılmadı (`none`). Soğuk public ek SQL küçük toplu metadata/kapak sorgularıdır. Sorgu adedi artarken taşınan veri azalabilir. Eşit ağırlıklı bu yapay 120 örnekte toplam Prisma sonuç baytı azalması **%84,5**; gerçek ziyaretçi karması veya aylık Neon azalması değildir.

## Gerçek üretim Web/SSR ve Chromium

Aynı localhost API, iki ayrı üretim Web build; masaüstü her sürümde üç yeni tarayıcı bağlamı. Dış servisler masaüstü ölçümünde engellendi, analytics izni kapalıydı. Sayfa hazır süresi `networkidle` ve ilk gerçek sınav kartına kadardır. API sayısı tarayıcı + Web SSR birlikte sayılır. Prefetch, request header ile ölçülür.

| Sürüm / örnek | SQL | DB tahmini B | API istek | API B | Tarayıcı istek | Prefetch | Hazır ms |
|---|---:|---:|---:|---:|---:|---:|---:|
| before / 0 | 11 | 539.886 | 8 | 27.455 | 58 | 13 | 987,4 |
| before / 1 | 1 | 4 | 1 | 14 | 58 | 13 | 779,3 |
| before / 2 | 1 | 4 | 1 | 14 | 58 | 13 | 779,7 |
| after / 0 | 13 | 8.709 | 8 | 27.455 | 46 | 8 | 961,6 |
| after / 1 | 0 | 0 | 8 | 27.455 | 46 | 8 | 907,1 |
| after / 2 | 0 | 0 | 8 | 27.455 | 46 | 8 | 896,3 |

Önceki Web kısa süreli process cache / Next cache nedeniyle sıcak SSR çağrılarını atlayabiliyordu. Yeni Web yayın kaldırmanın bütün süreçlerde görünmesi için yanıtı saklamaz; sadece aynı anda yapılan çağrıları birleştirir. Sıcak API istek sayısı artabilse de ortak API cache DB okumasını sıfırlar. Kampüs görünürlük kontrolü devam eder. 390 px taşma ve DB kapalıyken sıcak ana sayfa/araç kataloğu kabulü `browser.json` içindedir. Tarayıcı API ölçümleri bütün rol girişleri için yapılmış sayılmaz; rol girişleri yukarıda gerçek HTTP/MFA ile ayrıca ölçülmüştür.

Ham yerel kanıt: `test-results/neon/{before,after,summary,browser}.json`. Kimlik/oturum içerebilen fixture ve ham çıktılar Git manifestine alınmaz.
