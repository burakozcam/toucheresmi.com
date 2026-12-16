# KurumsalSınav.com — Optik formatları teknik entegrasyon raporu
**16 Aralık 2026 | Sürüm 1.0 | Geliştirici ve Codex teslimi**

Bu rapor fiziksel kayıt ayrıştırması, öğrenci eşleştirmesi ve kayıpsız dönüşüm için hazırlanmıştır. Üretim sistemine değişiklik uygulanmamıştır. Kaynaklar: ekli `source_manifest.json` içindeki 9 özgün TXT ve 3 BLDM, konuşmadaki optik fotoğrafları ve önceki dönüşüm çıktıları. 7108 BLDM/FMT ve Özdebir tek oturum özgün tanımı mevcut değildir. Önceki sohbetlerdeki iddialar tek başına kanıt sayılmamıştır. Paket gerçek öğrenci satırlarını içermez.

## 1. İncelenen formatlar

| Profil | Yayın / okuyucu | Sınıf | Oturum | Bayt (CRLF hariç) | Kaynak |
|---|---|---|---|---:|---|
| MUBA 502 5–6–7–8 Sekonic | Murat/MUBA; Sekonic adı dosyada | 5–8 tanım; 6–8 örnek | Aynı form, ayrı oturum kayıtları | 206 | BLDM + 32 kayıt |
| TESTOFİS OPTİK-7108 | Testofis; cihaz modeli bilinmiyor | 8 doğrulandı | Sayısal doğrulandı | 171 | 8 kayıt + fotoğraf |
| 2022–2023 ÖZDEBİR LGS SÖZEL | Özdebir / Ertem baskı; okuyucu modeli bilinmiyor | 8 doğrulandı | Sözel | 131 | BLDM + 421 kayıt |
| 2022–2023 ÖZDEBİR LGS SAYISAL | Özdebir / Ertem baskı | 8 doğrulandı | Sayısal | 91 | BLDM + 421 kayıt |
| Özdebir tek oturum | Belirsiz | Belirsiz | Tek oturum iddiası | Bilinmiyor | Özgün örnek yok |

Tüm özgün TXT dosyalarında CRLF (0D 0A), son kayıttan sonra da CRLF vardır. Baytlar Windows-1254 ile uyumludur; ISO-8859-9 ile kesin ayrım için ayırt edici bayt gerekir. UTF-8 varsayılmamalıdır. Dosya görüntüleyicisinin bozuk karakterleri gerçek dosya kodlaması değildir. BLDM düz metin, `=` ayrımlı satırlardır; ham tanımlar pakette aynen yer alır. Özdebir 2022–2023 isimli tanımın 2026 örnekleriyle uyumu gözlenmiştir; başka yıl/cihaz varyantı doğrulanmadı.

## 2. Karakter konumları

Bütün tablolar **1 tabanlı, iki uç dahil, CRLF hariç bayt konumu** kullanır. JS Buffer için `subarray(start-1,end)`; Python için `row[start-1:end]`. Ham kayıt kabulü ile puanlamaya uygunluk farklıdır. Boş alan ASCII 0x20; `trim()` tüm satıra uygulanmaz. Aşağıdaki haritalar JSON ile aynı kaynaktan üretilmiştir. Sınav kodu, ayrı kurum/okul kodu veya oturum dışı alan haritada yoksa fiziksel TXT konumu doğrulanmamıştır; fotoğraftaki kutunun TXT'de bulunması zorunlu değildir.


### MUBA 502 5–6–7–8 Sekonic

| Alan | Başlangıç | Bitiş | Uzunluk | Zorunluluk | Boş | Örnek | Kural / kanıt |
|---|---:|---:|---:|---|---|---|---|
| header | 1 | 40 | 40 | hayır; ham kayıt kabul edilir | ASCII SPACE (0x20) | (boş) | BLDM header; tüm 32 kayıtta boş; aynen sakla, yeni export boş; FMT+TXT |
| full_name | 41 | 59 | 19 | hayır; ham kayıt kabul edilir | ASCII SPACE (0x20) | ÖRNEK KİŞİ | 19 karakter; ad soyad tek alan; sağ boşluk; otomatik bölme yok; FMT+TXT |
| grade | 60 | 60 | 1 | hayır; ham kayıt kabul edilir | ASCII SPACE (0x20) | 7 | 5678; 7 kayıtta boş; harici bağlam gerekebilir; FMT+TXT |
| section | 61 | 61 | 1 | hayır; ham kayıt kabul edilir | ASCII SPACE (0x20) | B | tek harf; FMT+TXT |
| school_code | 62 | 67 | 6 | hayır; ham kayıt kabul edilir | ASCII SPACE (0x20) | 000123 | 6 karakter; iç boşluk ve baştaki sıfırları koru; FMT+TXT |
| gender | 68 | 68 | 1 | hayır; ham kayıt kabul edilir | ASCII SPACE (0x20) | E | E erkek, K kız; FMT+TXT |
| booklet | 69 | 69 | 1 | hayır; ham kayıt kabul edilir | ASCII SPACE (0x20) | A | A/B; boş kalabilir; FMT+TXT |
| session | 70 | 70 | 1 | değerlendirme için oturum gerekli; hamda opsiyonel | ASCII SPACE (0x20) | 2 | 1 sözel / 2 sayısal; boş ise otomatik kesin karar yok; FMT+TXT |
| national_id | 71 | 81 | 11 | hayır; ham kayıt kabul edilir | ASCII SPACE (0x20) | (boş) | TC veya telefon kutusu; 11 pozisyon; kimlik doğrulama ayrıca; FMT+TXT |
| student_no | 82 | 86 | 5 | hayır; ham kayıt kabul edilir | ASCII SPACE (0x20) | 00042 | 5 karakter; sayı değil string; FMT+TXT |
| turkce | 87 | 106 | 20 | oturum ve sınav planına bağlı | SPACE | ABCD | fiziksel alan; FMT+TXT+optik |
| sosyal_inkilap | 107 | 126 | 20 | oturum ve sınav planına bağlı | SPACE | ABCD | fiziksel alan; FMT+TXT+optik |
| din | 127 | 146 | 20 | oturum ve sınav planına bağlı | SPACE | ABCD | fiziksel alan; FMT+TXT+optik |
| ingilizce | 147 | 166 | 20 | oturum ve sınav planına bağlı | SPACE | ABCD | fiziksel alan; FMT+TXT+optik |
| matematik | 167 | 186 | 20 | oturum ve sınav planına bağlı | SPACE | ABCD | fiziksel alan; FMT+TXT+optik |
| fen | 187 | 206 | 20 | oturum ve sınav planına bağlı | SPACE | ABCD | fiziksel alan; FMT+TXT+optik |

### TESTOFİS OPTİK-7108 (sayısal örnek)

| Alan | Başlangıç | Bitiş | Uzunluk | Zorunluluk | Boş | Örnek | Kural / kanıt |
|---|---:|---:|---:|---|---|---|---|
| form_prefix | 1 | 4 | 4 | evet | yok | 7108 | sabit; form numarası ile uyumlu; optik modeli, cihaz seri numarası değil; TXT+optik |
| school_code | 5 | 10 | 6 | hayır; ham kayıt kabul edilir | ASCII SPACE (0x20) | 123 | 6 karakter; okul kodu anlamı güçlü çıkarım; FMT yok; TXT+optik/çıkarım |
| student_no | 11 | 15 | 5 | hayır; ham kayıt kabul edilir | ASCII SPACE (0x20) | 00042 | 5 karakter; TXT+optik |
| given_name | 16 | 25 | 10 | hayır; ham kayıt kabul edilir | ASCII SPACE (0x20) | ÖRNEK | 10 karakter; kesilmeye dikkat; TXT+optik |
| surname | 26 | 35 | 10 | hayır; ham kayıt kabul edilir | ASCII SPACE (0x20) | KİŞİ | 10 karakter; kesilme gözlendi; TXT+optik |
| grade | 36 | 36 | 1 | hayır; ham kayıt kabul edilir | ASCII SPACE (0x20) | 8 | örneklerin tümü 8; diğer sınıflar doğrulanmadı; TXT+optik |
| section | 37 | 37 | 1 | hayır; ham kayıt kabul edilir | ASCII SPACE (0x20) | B | tek harf; TXT+optik |
| national_id | 38 | 48 | 11 | hayır; ham kayıt kabul edilir | ASCII SPACE (0x20) | (boş) | 11 karakter; TC/telefon; TXT+optik |
| gender | 49 | 49 | 1 | hayır; ham kayıt kabul edilir | ASCII SPACE (0x20) | E | E gözlendi; K optikte var, TXT örneği yok; TXT+optik |
| session | 50 | 50 | 1 | sayısal profilde evet | ASCII SPACE (0x20) | 2 | 2 doğrulandı; 1 optikte var, TXT doğrulanmadı; TXT+optik |
| booklet | 51 | 51 | 1 | hayır; ham kayıt kabul edilir | ASCII SPACE (0x20) | A | A/B; TXT+optik |
| opaque_verbal | 52 | 131 | 80 | hayır; ham kayıt kabul edilir | ASCII SPACE (0x20) | (boş) | tüm sayısal satırlarda boş; sözeli alt alanlara ayırma doğrulanmadı; TXT |
| matematik | 132 | 151 | 20 | oturum ve sınav planına bağlı | SPACE | ABCD | fiziksel alan; TXT+optik |
| fen | 152 | 171 | 20 | oturum ve sınav planına bağlı | SPACE | ABCD | fiziksel alan; TXT+optik |

### 2022–2023 ÖZDEBİR LGS (SÖZEL)

| Alan | Başlangıç | Bitiş | Uzunluk | Zorunluluk | Boş | Örnek | Kural / kanıt |
|---|---:|---:|---:|---|---|---|---|
| session | 1 | 1 | 1 | evet | yok | 1 | 1/2; BLDM etiketi SINIF olsa da ilk kayıt oturum; FMT+TXT |
| school_code | 2 | 9 | 8 | hayır; ham kayıt kabul edilir | ASCII SPACE (0x20) | (boş) | 8 karakter; 6→8 hizalama kuralı kesin değil; FMT+TXT |
| student_no | 10 | 14 | 5 | hayır; ham kayıt kabul edilir | ASCII SPACE (0x20) | 00042 | 5 karakter; FMT+TXT |
| national_id | 15 | 25 | 11 | hayır; ham kayıt kabul edilir | ASCII SPACE (0x20) | (boş) | 11 karakter; FMT+TXT |
| grade | 26 | 26 | 1 | hayır; ham kayıt kabul edilir | ASCII SPACE (0x20) | 8 | BLDM S=D=8; gerçek Özdebir kayıtları yalnız 8. sınıf; 6/7 hedefi aday; FMT+TXT |
| section | 27 | 27 | 1 | hayır; ham kayıt kabul edilir | ASCII SPACE (0x20) | B | tek karakter; alfabetik set BLDM; FMT+TXT |
| booklet | 28 | 28 | 1 | hayır; ham kayıt kabul edilir | ASCII SPACE (0x20) | A | A/B; ilk KITAPCIK etiketi; FMT+TXT |
| gender | 29 | 29 | 1 | hayır; ham kayıt kabul edilir | ASCII SPACE (0x20) | E | ikinci KITAPCIK aslında E/K; FMT+TXT |
| full_name | 30 | 51 | 22 | hayır; ham kayıt kabul edilir | ASCII SPACE (0x20) | ÖRNEK KİŞİ | 22 karakter; ADI etiketi; ad ve soyad ayrı değil; form başlığı SOYADI-ADI fakat gerçek TXT sırası farklı olabilir; FMT+TXT |
| turkce | 52 | 71 | 20 | oturum ve sınav planına bağlı | SPACE | ABCD | fiziksel alan; FMT+TXT+optik |
| din | 72 | 91 | 20 | oturum ve sınav planına bağlı | SPACE | ABCD | fiziksel alan; FMT+TXT+optik |
| sosyal_inkilap | 92 | 111 | 20 | oturum ve sınav planına bağlı | SPACE | ABCD | fiziksel alan; FMT+TXT+optik |
| ingilizce | 112 | 131 | 20 | oturum ve sınav planına bağlı | SPACE | ABCD | fiziksel alan; FMT+TXT+optik |

### 2022–2023 ÖZDEBİR LGS (SAYISAL)

| Alan | Başlangıç | Bitiş | Uzunluk | Zorunluluk | Boş | Örnek | Kural / kanıt |
|---|---:|---:|---:|---|---|---|---|
| session | 1 | 1 | 1 | evet | yok | 2 | 1/2; BLDM etiketi SINIF olsa da ilk kayıt oturum; FMT+TXT |
| school_code | 2 | 9 | 8 | hayır; ham kayıt kabul edilir | ASCII SPACE (0x20) | (boş) | 8 karakter; 6→8 hizalama kuralı kesin değil; FMT+TXT |
| student_no | 10 | 14 | 5 | hayır; ham kayıt kabul edilir | ASCII SPACE (0x20) | 00042 | 5 karakter; FMT+TXT |
| national_id | 15 | 25 | 11 | hayır; ham kayıt kabul edilir | ASCII SPACE (0x20) | (boş) | 11 karakter; FMT+TXT |
| grade | 26 | 26 | 1 | hayır; ham kayıt kabul edilir | ASCII SPACE (0x20) | 8 | BLDM S=D=8; gerçek Özdebir kayıtları yalnız 8. sınıf; 6/7 hedefi aday; FMT+TXT |
| section | 27 | 27 | 1 | hayır; ham kayıt kabul edilir | ASCII SPACE (0x20) | B | tek karakter; alfabetik set BLDM; FMT+TXT |
| booklet | 28 | 28 | 1 | hayır; ham kayıt kabul edilir | ASCII SPACE (0x20) | A | A/B; ilk KITAPCIK etiketi; FMT+TXT |
| gender | 29 | 29 | 1 | hayır; ham kayıt kabul edilir | ASCII SPACE (0x20) | E | ikinci KITAPCIK aslında E/K; FMT+TXT |
| full_name | 30 | 51 | 22 | hayır; ham kayıt kabul edilir | ASCII SPACE (0x20) | ÖRNEK KİŞİ | 22 karakter; ADI etiketi; ad ve soyad ayrı değil; form başlığı SOYADI-ADI fakat gerçek TXT sırası farklı olabilir; FMT+TXT |
| matematik | 52 | 71 | 20 | oturum ve sınav planına bağlı | SPACE | ABCD | fiziksel alan; FMT+TXT+optik |
| fen | 72 | 91 | 20 | oturum ve sınav planına bağlı | SPACE | ABCD | fiziksel alan; FMT+TXT+optik |

### ÖZDEBİR tek oturum (doğrulanmamış)

Harita bilinmiyor; ayrıştırma ve dışa aktarma kapalı.

## 3. Derslerin fiziksel yerleşimi

Sosyal/İnkılap aynı semantik alanın sınıfa bağlı adıdır; ayrı dersler gibi iki kez sayılmaz. Fiziksel 20 karakter, aktif soru sayısı anlamına gelmez. 6. sınıfta 15/10 örüntüsü gözlenmiş, 7–8 için 20/10 örüntüsü kullanılmıştır. Kesin aktif soru sayısı ilgili sınav kitapçığı/manifestinden gelmelidir; 5. sınıf için bilinmiyor. 7108 sözel 80 bayt opak bölgedir; dört 20'lik alan olası olsa da sırası doğrulanmamıştır.


**MUBA 502 5–6–7–8 Sekonic**

| Ders | Başlangıç–bitiş | Fiziksel | 5 | 6 | 7 | 8 | BLDM etiketi |
|---|---|---:|---:|---:|---:|---:|---|
| turkce | 87–106 | 20 | ? | 15 | 20 | 20 | turkce |
| sosyal_inkilap | 107–126 | 20 | ? | 10 | 10 | 10 | sosyal |
| din | 127–146 | 20 | ? | 10 | 10 | 10 | din |
| ingilizce | 147–166 | 20 | ? | 10 | 10 | 10 | ingilizce |
| matematik | 167–186 | 20 | ? | 15 | 20 | 20 | mat |
| fen | 187–206 | 20 | ? | 15 | 20 | 20 | fen |

**TESTOFİS OPTİK-7108 (sayısal örnek)**

| Ders | Başlangıç–bitiş | Fiziksel | 5 | 6 | 7 | 8 | BLDM etiketi |
|---|---|---:|---:|---:|---:|---:|---|
| matematik | 132–151 | 20 | ? | ? | ? | 20 | yok |
| fen | 152–171 | 20 | ? | ? | ? | 20 | yok |

**2022–2023 ÖZDEBİR LGS (SÖZEL)**

| Ders | Başlangıç–bitiş | Fiziksel | 5 | 6 | 7 | 8 | BLDM etiketi |
|---|---|---:|---:|---:|---:|---:|---|
| turkce | 52–71 | 20 | ? | 15 | 20 | 20 | TURKCE |
| din | 72–91 | 20 | ? | 10 | 10 | 10 | FEN |
| sosyal_inkilap | 92–111 | 20 | ? | 10 | 10 | 10 | INGILIZCE |
| ingilizce | 112–131 | 20 | ? | 10 | 10 | 10 | DIN KULT |

**2022–2023 ÖZDEBİR LGS (SAYISAL)**

| Ders | Başlangıç–bitiş | Fiziksel | 5 | 6 | 7 | 8 | BLDM etiketi |
|---|---|---:|---:|---:|---:|---:|---|
| matematik | 52–71 | 20 | ? | 15 | 20 | 20 | MATEMATIK |
| fen | 72–91 | 20 | ? | 15 | 20 | 20 | SOSYAL |

Özdebir 6/7 sayıları ve layout yalnız adaydır; 8. sınıf BLDM'nin sabit sınıfı 8'dir. Kullanılmayan konumlar SPACE ile doldurulur; aktif soru sayısını aşan gerçek işaret anomali olarak saklanır, sessizce atılmaz. İki özgün Özdebir sözel kaydında sosyal alanının 11–20 bölümünde işaret bulunmuştur.

## 4. BLDM özel komutları

Gerçek dosyaların tam metni aşağıdadır. Her normal satırda dört sayısal parametre, S/K, D/Y, karakter kümesi, X2 ve etiket bulunur. Sayı çiftlerinin fiziksel ızgara aralıklarıyla ilişkisi güçlü çıkarımdır; TXT offset'i değildir. Örneğin MUBA `34=53=41=44` fen için 20 satır ve 4 sütun aralığına karşılık gelir; TXT alanı 187–206'dır. K ile D/Y kombinasyonları optik okuma yönü/alan türüyle ilişkili görünür; üretici dokümanı olmadan kesin semantik atanmaz. S, Özdebir'de sabit 1/2/8 üreten satırlarda gözlenir; kesin komut adı bilinmiyor. D, Y, K, X2'nin tam cihaz davranışı, ilk satırdaki `03`/`04`, `*` ve boş parametre, koordinat başlangıç sistemi, çoklu işaret algoritması belirsizdir. `A B`, `E K`, `K    E`, `A    B` fiziksel seçenek boşlukları içerir; bunlar TXT alan uzunluğu değildir. `0123456789` sayısal karakter kümesi, `ABCD` cevap kümesi, Türkçe alfabe dizileri isim/şube seçenekleridir. Noktanın ve son `=` işaretinin özel davranışı bilinmiyor. Etiketler güvenilir semantik kimlik değildir. BLDM satır sırası çıktı sırasıyla uyumludur; koordinat aralığı ve çıktı genişliği aynı kavram değildir.


**2022-2023-ÖZDEBİR-LGS(SAYISAL).bldm**

```text
61=46=03=D=*= =
01=01=01=01=S=D=2=X2=SINIF=
24=33=02=09=S=D=0123456789=X2=KURUMKODU=
24=33=10=14=S=D=0123456789=X2=OGRENCINO=
37=46=02=12=S=D=0123456789=X2=TC=
01=01=01=01=S=D=8=X2=SINIF=
03=30=23=23=K=D=ABCÇDEFGHIİJKLMNOÖPRSŞTUÜVYZ=X2=SUBE=
18=18=10=12=K=Y=A B=X2=KITAPCIK=
20=20=10=12=K=Y=E K=X2=KITAPCIK=
04=33=25=46=K=D=ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ.=X2=ADI=
42=61=38=41=K=Y=ABCD=X2=MATEMATIK=
42=61=43=46=K=Y=ABCD=X2=SOSYAL=
```

**2022-2023-ÖZDEBİR-LGS(SÖZEL).bldm**

```text
61=46=03=D=*= =
01=01=01=01=S=D=1=X2=SINIF=
24=33=02=09=S=D=0123456789=X2=KURUMKODU=
24=33=10=14=S=D=0123456789=X2=OGRENCINO=
37=46=02=12=S=D=0123456789=X2=TC=
01=01=01=01=S=D=8=X2=SINIF=
03=30=23=23=K=D=ABCÇDEFGHIİJKLMNOÖPRSŞTUÜVYZ=X2=SUBE=
18=18=10=12=K=Y=A B=X2=KITAPCIK=
20=20=10=12=K=Y=E K=X2=KITAPCIK=
04=33=25=46=K=D=ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ.=X2=ADI=
42=61=17=20=K=Y=ABCD=X2=TURKCE=
42=61=27=30=K=Y=ABCD=X2=FEN=
42=61=22=25=K=Y=ABCD=X2=INGILIZCE=
42=61=32=35=K=Y=ABCD=X2=DIN KULT=
```

**muba502_5-6-7-8_sekonic.bldm**

```text
53=43=04=D=*= =
01=40=02=02=K=Y= =X2=header=
01=29=03=21=K=D=ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ=X2=ad soyad=
01=04=23=23=K=D=5678=X2=sınıf=
01=29=24=24=K=D=ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ=X2=sube=
07=16=27=32=K=D=0123456789=X2=okul kodu=
06=06=35=40=K=Y=K    E=X2=cinsiyet=
11=11=37=42=K=Y=A    B=X2=kitapcık=
15=16=35=35=K=D=12=X2=oturum=
20=29=27=37=K=D=0123456789=X2=tc kimlik=
20=29=40=44=K=D=0123456789=X2=ogrenci no=
34=53=10=13=K=Y=ABCD=X2=turkce=
34=53=16=19=K=Y=ABCD=X2=sosyal=
34=53=22=25=K=Y=ABCD=X2=din=
34=53=28=31=K=Y=ABCD=X2=ingilizce=
34=53=35=38=K=Y=ABCD=X2=mat=
34=53=41=44=K=Y=ABCD=X2=fen=
```

## 5. MUBA 502 özel bulgular

206 = 40 header + 19 ad soyad + 1 sınıf + 1 şube + 6 okul + 1 cinsiyet + 1 kitapçık + 1 oturum + 11 TC/telefon + 5 öğrenci no + 120 cevap. Son ders Fen 206'da biter; CRLF ile 208 bayt. Header 32 özgün kayıtta boş. Ders sırası Türkçe/Sosyal/Din/İngilizce/Matematik/Fen. 7 boş sınıf ve 7 boş oturum, 1 boş kitapçık gözlendi. Oturum kodu boşken yalnız cevap grubundan öneri yapılabilir, kesin karar değildir. 6. sınıf fotoğrafında sayısal kayıtta fazladan sözel işaret, önceki dönüşümde dışarıda bırakılmıştır; yeni sistem bunu kaydetmeli ve onay istemelidir. BLDM fiziksel koordinatları ile TXT uzunluğu arasında doğrudan sayısal eşitlik beklenmez. 40 karakter header unutulursa tüm alanlar kayar. Gerçek cevap alanlarında yalnız ABCD ve SPACE gözlendi. 32 kayıt, 3840 fiziksel cevap yuvası.

## 6. 7108 özel bulgular

171 = 51 metadata + 80 opak sözel + 40 sayısal. `7108` başlığı optik model numarasıyla eşleşir; cihaz seri numarası veya kurum kodu değildir. 5–10 okul kodu anlamı güçlü çıkarım, hizalaması teyitsiz. Ad ve soyad ayrı 10'ar bayt; uzun isimler kısalabilir, otomatik tamamlama yapılamaz. 8 sayısal kayıtta 50. karakter 2, 51. karakter A/B, 52–131 boş. Matematik 132–151, Fen 152–171. 8 kayıt × 40 = 320 doğrulanmış sayısal yuva; ayrıca 640 boş opak yuva. Türkçe harfler CP1254 uyumlu; boş ve eksik kimlikler hamda korunur. Satır sonundaki boş cevaplar dahil 171 bayt korunmalıdır. Sözel TXT/FMT ve başka 7108 varyantları yok; 1 oturum kodu fotoğrafta mevcut ancak TXT ile doğrulanmadı. Sözeli tahmini offsetlerle dışa aktarmak yasak.

## 7. Özdebir özel bulgular

Tek oturum: gerçek tanım ve TXT yok; 171 bayt veya başka uzunluk kabul edilemez. Ayrı oturumlarda ilk bayt 1/2, sınıf 26. bayttır. BLDM ilk SINIF etiketi oturum, ikinci SINIF gerçek sınıf; ikinci KITAPCIK etiketi cinsiyettir. Fiziksel sözel sıra Türkçe/Din/Sosyal/İngilizce, BLDM etiketleri ise TURKCE/FEN/INGILIZCE/DIN KULT. Sayısal ikinci etiket SOSYAL olmasına rağmen gerçek alan Fen'dir. Bu eşleştirme BLDM koordinatları ve fotoğraftaki fiziksel sütunlarla desteklenir; isim bazlı otomatik ders seçimi yanlış sonuç üretir. 51 bayt metadata, sözel 80, sayısal 40 cevap baytı. Birleşik ad alanı 22 bayt; optikte SOYADI-ADI yazması gerçek kayıtta sıralamanın her zaman böyle olduğunu göstermez. 8. sınıf gerçek kayıtları 421+421. 6/7 önceki çıktılarımız sentetik dönüşümdür, üreticinin özgün örneği değildir; 5 için de doğrulama yok. Farklı öğrenci numarası, TC eksik/geçersiz, ad farklılığı ve eksik oturum eşleştirme katmanında ele alınır. Fenerbahçe eşleştirmelerinde 12 kitapçık farklılığı önceki incelemede bildirildi; oturum başına kitapçık korunmalı, bu sayı kesin eşleşme algoritmasına göre yeniden hesaplanmalıdır.

## 8. Öğrenci eşleştirme kuralları

Önce sınav kimliği, tenant/kurum ve sınıf bağlamı belirlenir. Ham kimlik stringleri, normalize karşılaştırma değerleri ve kanıtlar ayrı saklanır. TC doğrulama: 11 ASCII rakam, ilk rakam sıfır değil; 10. rakam `(7*tek konumlar toplamı - çift konumlar toplamı) mod 10`, 11. rakam ilk 10 toplamı mod 10. Bu kontrol kimliğin gerçekten kişiye ait olduğunu kanıtlamaz; telefon alanı TC kabul edilmez. Öğrenci no baştaki sıfırlarıyla saklanır. Türkçe büyük/küçük harf normalizasyonu `tr-TR`, NFC, çoklu boşluk sadeleştirme; aksan kaldırma ve ad token sıralama yalnız aday üretir.

| Senaryo | Karar |
|---|---|
| Geçerli TC aynı, no farklı | Aynı sınav ve tekil TC, ad/sınıf çelişkisi yoksa otomatik bağla; iki numarayı sakla |
| No aynı, geçerli TC farklı | Otomatik engelle; manuel |
| TC boş | Aynı kurum/sınav içinde tekil öğrenci no + uyumlu ad/sınıf ile otomatik; aksi manuel |
| No boş | Tekil geçerli TC ve çelişkisiz bağlam ile otomatik; aksi manuel |
| TC geçersiz | Hamı sakla, TC eşleştirme anahtarı olarak kullanma; diğer kanıtlarla değerlendir |
| Ad kısaltılmış veya sırası farklı | Güçlü kimlik anahtarı varsa bağla, yoksa manuel |
| Türkçe karakter farkı | Normalize aday; tek başına otomatik değil |
| Şube farklı/eksik | Güçlü kimlik varsa uyarı; şube tek başına anahtar değil |
| Kurum farklı | Yetkili kurum eşleme tablosu yoksa manuel; tenant izolasyonu |
| Aynı TXT tekrar | SHA-256 dosya idempotency; satır fingerprint ve sınav bağlamı ile mükerrer tespit |
| Kitapçık farklı | Kimliği ayırma; her oturum kendi anahtarıyla değerlendir; çelişki uyarısı |
| Tek oturum var | Eksik oturum durumu; boş cevaplarla tamamlanmış gibi gösterme |

Aynı kişi ve oturum için farklı cevaplı iki kayıt otomatik overwrite edilmez. Çakışma ekranı, kaynak dosya/satır ve karar günlüğü gerekir. İsim tamamen boş olsa da ham kayıt saklanır; değerlendirme karantinaya alınır.

## 9. Formatlar arası dönüşüm

Ortak model: `examId, grade, schoolCodeRaw, studentNoRaw, nationalIdRaw, fullNameRaw, givenNameRaw, surnameRaw, sectionRaw, genderRaw, session, bookletRaw, lessons[{id,physicalRaw,activeCount,marks}], sourceHash, rowIndex, warnings`. Önce ayrıştır, sonra semantik ders kimliğine göre yaz; fiziksel substring kopyalamak yalnız aynı ders sınırı doğrulanmışsa güvenli. Oturumlar ayrı kalır. Hedefe sığmayan isim/kurum kodu, bilinmeyen işaret, dolu padding, belirsiz oturum, sınıf profili veya eksik kitapçık değerlendirme için engel/manuel inceleme nedenidir. Boşlar SPACE; numaraları sayıya çevirme; 6↔8 okul kodu hizalamasını kurum eşleme tablosu olmadan uydurma. Kaynakta bulunmayan hedef alanı boş bırak, kaynak hamını sakla. İsim bölme açık kullanıcı/veritabanı bilgisi gerektirir; 10+10 → birleşik tek boşlukla, 22 → 19 taşma kontrolüyle.

| Dönüşüm | Uygulama / sınır |
|---|---|
| MUBA → 7108 | Sayısal 167–186→132–151, 187–206→152–171; 40 header hedefte yok; isim parçaları gerekli; sözel engelli |
| 7108 → MUBA | Sayısal 132–151→167–186, 152–171→187–206; prefix saklanır, header boş; birleşik isim 19'a sığmalı |
| Özdebir tek → 7108 | Bilinmeyen kaynak haritası nedeniyle engelli |
| 7108 → Özdebir tek | Bilinmeyen hedef haritası nedeniyle engelli |
| Özdebir sözel/sayısal → 7108 | Sayısal 52–71→132–151, 72–91→152–171; sözel engelli; iki oturumu tek kayıt yapma |
| Özdebir sözel/sayısal → MUBA | Sözel 52–71→87–106, 72–91→127–146, 92–111→107–126, 112–131→147–166; sayısal 52–71→167–186, 72–91→187–206; oturum başına kayıt |
| MUBA → Özdebir | Sözel 87–106→52–71, 127–146→72–91, 107–126→92–111, 147–166→112–131; sayısal 167–186→52–71, 187–206→72–91 |
| Özdebir → MUBA | Yukarıdaki ayrı oturum ters eşlemesi; tek oturum kaynağı engelli |

7108 → Özdebir sayısal ayrıca doğrulanmış örnek dönüşümdür: 132–151→52–71, 152–171→72–91. Kitapçık 7108:51, MUBA:69, Özdebir:28; oturum sırasıyla 50,70,1. Cinsiyet 49,68,29. Tüm fiziksel cevaplar ve aktif cevaplar dönüşüm sonrası yeniden ayrıştırılarak karşılaştırılmalıdır. 6/7 Özdebir adayları yalnız test/özel onayla kullanılabilir. Bilgi kaybı onaylanırsa ham kaynak ve kayıp listesi saklanır; otomatik kayıp kabulü yok.

## 10. Boş, yanlış ve çoklu işaretlemeler

SPACE boş ham işaret; A/B/C/D seçilen şık. E cevap alanında gözlenmedi (cinsiyette E farklı anlam). Özdebir özgün dosyalarında 13 `*` (sayısal 5, sözel 8) gözlendi. Bunun çoklu, okunamayan veya başka okuyucu durumu olduğu kesinleşmedi; `RAW_SPECIAL` olarak sakla. MUBA/7108'de özel işaret eşdeğeri doğrulanmadı; `*` dönüşümünü engelle. Geçersiz karakteri silme, boş yapma veya doğru/yanlış sayma; ham değer ve konum ile karantina. Eksik ders/oturum, tüm cevapların boş olmasıyla aynı değildir. İptal edilen soru cevap anahtarı/puanlama konfigürasyonunda tutulur, optik TXT'den çıkarılmaz. Ham şık, anahtara göre doğru/yanlış/boş/iptal değerlendirmesi ve net üç ayrı katmandır.

## 11. Otomatik FMT tanıma

Dosyayı Buffer olarak al; hash ve satır sonu sayısını kaydet. CRLF ayır, son boş elemanı yalnız terminatörse çıkar; satır boşluklarını koru. Her satırın bayt uzunluğunu kontrol et. 206 + 40 boş header + geçerli alan örüntüsü MUBA adayı; 171 + 7108 prefix + 2 oturum + boş opak sözel 7108 sayısal adayı; 131/91 + ilk 1/2 + 26. sınıf + 28. kitapçık + 29. cinsiyet Özdebir adayı. Kimlik alanları rakam/boş, cevaplar izinli ham karakterler; eksikler tek başına formatı reddettirmez. Bilinmeyen sabit veya karışık satır uzunluğu uyarı/karantina. Aynı uzunluklu profillerde imza ve alan doğrulaması, tüm dosya dağılımı, kullanıcı seçimi ve kayıtlı sınav bağlamı kullanılır. Kesin tanı yalnız doğrulanmış profil ve çelişkisiz imza/bağlam; diğer durumda aday listesi, gerekçe, güven seviyesi. İlk satırla yetinme; yanlış FMT seçimini önizleme ile engelle. BOM/UTF-8/LF gibi farklı varyantları otomatik dönüştürme, ayrı profil veya açık onay iste.

## 12. Puanlama

BLDM fiziksel okuma tanımıdır; katsayı, taban puan, yanlışların doğruları götürme oranı, standart puan veya yayınevi özel hesaplama kuralı bu kaynaklarda doğrulanmadı. Önceki 500 toplam katsayı çalışması bu optik formatlarına ait kanıt değildir. Puanlama sınav sürümü/sınıf/oturum/kitapçık bazlı anahtar ve açık kural setinden yapılmalı; örneğin `net = D - Y/k` ancak k konfigürasyondan gelirse uygulanır. İptal ve özel işaret politikası ayrı sürümlenir. FMT etiketlerinden ders ağırlığı çıkarılmaz.

## 13. Makine tarafından okunabilir çıktı

`formats.json`: beş profil, alan başlangıç/bitiş/uzunluk, örnek, zorunluluk, kanıt, boş, ders ve sınıf bazlı aktif soru sayısı, imza, kodlama, oturum ve doğrulama. Bilinmeyen tek oturum `verified_layout:false` ve null uzunluk ile temsil edilir. 6/7 adaylarının üretim kullanımı engellenmelidir. `source_manifest.json`: kaynak dosya adı, boyut, SHA-256, satır sayısı, uzunluk. `bldm/`: özgün tanımlar. Bu rapor ve JSON birlikte kullanılmalıdır; JSON üretim importer'ı değildir.

## 14. Anonim test örnekleri

`fixtures/` altında 15 gerçek byte biçimli anonim TXT, `expected.json` içinde her satırın beklenen alanları, fiziksel ve aktif cevapları, görünür boşluklu gösterimi ve hash'i bulunur. Örnek isim ÖRNEK KİŞİ, öğrenci no 00042, TC boş; gerçek öğrenci bilgisi yok. CRLF ve son boşluklar korunmuştur. Örnekler 8. sınıf MUBA/7108/Özdebir, 6/7 adayları, `*` ve taşma senaryolarını kapsar. `python verify_fixtures.py` komutu 15 ayrıştırma, 12 byte-exact dönüşüm, 4 gerçek ret testi çalıştırır; ayrıca 5 politika engeli listelenmiştir (bilinmeyen layout kodlanmamıştır). Beklenen aktif cevaplar kaynak ve hedefte aynı olmalıdır. Tek oturum ve 7108 sözel için uydurma fixture yoktur.

## 15. Kanıt ve doğrulama durumu

| Kategori | Bulgular |
|---|---|
| BLDM + özgün TXT | MUBA 206, Özdebir 131/91; metadata, fiziksel alanlar, CRLF, SPACE, etiket uyuşmazlığı |
| Özgün TXT + fotoğraf | 7108 sayısal 171, prefix, kimlik ve sayısal alanlar; okul kodu anlamı çıkarım |
| Yalnız BLDM | MUBA 5. sınıf desteği, koordinat parametreleri ve karakter kümeleri; Özdebir sabit 8 |
| Sentetik test | 15 fixture, 12 byte-exact dönüşüm, 4 çalıştırılmış ret testi |
| Mantıksal çıkarım | CP1254 uyumluluğu (kesin ISO ayrımı yok), koordinat yönleri, eşleştirme ve doğrulama politikaları |
| Doğrulanmadı | Tek oturum, 7108 sözel, Özdebir 5–7 özgün layout, özel komut semantiği, `*` kesin anlamı, farklı cihaz/yıl, puanlama |
| Ek dosya gerekli | 7108 sözel TXT ve FMT, Özdebir tek oturum BLDM/TXT, 5–7 özgün sözel/sayısal BLDM/TXT, okuyucu dokümanı, kontrollü çoklu işaret taraması, sınav soru sayıları |

Özgün kayıt sayısı 882 = MUBA 32 + 7108 8 + Özdebir 842. Fiziksel cevap yuvası sayısı: 3840 + 960 (640 opak boş dahil) + 421×80 + 421×40 = 55.320. Bunların 54.680'i semantik olarak haritalanmış yuvalardır; hepsi aktif soru değildir. Bu sayılar kayıt uzunluğu ve alan taramasını ifade eder, her öğrencinin fiziksel kağıdıyla birebir görsel doğrulama değildir. Önceki 8 öğrencilik 7108 dönüşümünde 320 sayısal yuva korunmuştur; mevcut dört Özdebir özgün dosyasında numara/TC ile eşleşme bulunmadı. Önceki MUBA 30 ve sonraki 2 kayıt dönüşümlerinde 6/7 Özdebir profili varsayılmıştı; bu artık açık aday statüsündedir. Önceki 7. sınıf sayısal 20+20 ifadesi fiziksel genişliktir, gerçek soru sayısı sınav planıyla teyit edilmelidir. Önceki otomatik oturum çıkarımı ve fazladan işaret atlama üretim için güvenli değildir. Sistem yükleme testi yapılmamıştır.

## 16. KurumsalSınav uygulama önerileri

| No / öncelik | Sorun | Teknik çözüm ve gerekçe | Risk | Kabul testi |
|---|---|---|---|---|
| 1 P0 | UTF-8/trim kayması | Buffer tabanlı sabit genişlik parser, CP1254 codec; boşluk korunur | Kodlama varyantı | 206/171/131/91, Türkçe, CRLF, son boşluk |
| 2 P0 | Etiketler yanlış ders | Semantik registry, fiziksel offset override | Yeni BLDM varyantı | Din/Sosyal/Fen sentinel şıkları |
| 3 P0 | Bilinmeyen profil | Fail-closed registry, aday önizleme | Yanlış ret | 7108 sözel/tek oturum engeli |
| 4 P0 | Fiziksel/aktif sayı karışıyor | Sınav manifesti, padding anomali kontrolü | Fazladan işaret | 15/20 ve 10/20, 11. işaret |
| 5 P0 | Kimlik çakışması | Tenant+exam bağlamı, TC doğrulama, tekil no, manuel kuyruk | Yanlış öğrenci | Aynı TC farklı no, aynı no farklı TC |
| 6 P0 | Kitapçık oturumda farklı | Oturum başına anahtar ve kitapçık | Yanlış puan | A sözel/B sayısal |
| 7 P0 | Özel işaret kaybı | Raw mark enum, bilinmeyen eşdeğer engeli | Yanlış boş | `*`, E, geçersiz byte |
| 8 P0 | Tekrar yükleme | SHA-256, idempotency key, transaction | Çakışan düzeltme | Aynı dosya iki kez, farklı cevaplı tekrar |
| 9 P1 | İsim/kod genişliği | Açık eşleme, taşma engeli, ham veri saklama | Kesilme | 22→19, 10+10, 6→8 kod |
| 10 P1 | Oturum eksik/boş | Durum makinesi, manuel çözüm, eksik oturum raporu | Yanlış tamamlama | Yalnız sözel, boş oturum, iki grup dolu |
| 11 P1 | Puanlama optikle karışıyor | Ayrı sürümlü scoring engine | Yanlış katsayı | İptal, farklı anahtar, net kuralı |
| 12 P1 | Veri güvenliği | Yetki, şifreleme, maskeli log, saklama süresi | KVKK riski | Loglarda TC/ad yok, tenant izolasyonu |
| 13 P1 | Regresyon | Fixture CI, round-trip, kaynak/çıktı hash, diff | Yanlış güven | 15 fixture + 12 dönüşüm + 4 ret |
| 14 P2 | Cihaz semantiği belirsiz | Kontrollü tarama matrisi ve üretici dokümanı | Yanlış komut yorumu | Boş/çift/okunamayan şık, farklı cihaz |

### Codex uygulama sırası

1. Mevcut repository'de import/parser/scoring modüllerini tespit et; mevcut davranışı testlerle sabitle. 2. Registry'yi versiyonlu konfigürasyon olarak ekle; byte parser ve codec katmanı yaz. 3. Semantik ortak model ve doğrulama, eşleştirme, karantina ekranı ekle. 4. Exporter'ı sadece onaylı profiller için aç; dry-run ve alan bazlı diff zorunlu olsun. 5. Anonim fixture'ları CI'a ekle, gerçek dosyaları repoya koyma. 6. Yetkili test ortamında özgün dosyalarla sonuç karşılaştır, sonra kademeli dağıt. Üretim veritabanına otomatik düzeltme veya geçmiş puan yeniden hesaplama yapma; önce onay al.

