# v1.7.7 yayın öncesi yedek hazırlığı

14 Aralık 2026. Yerel sonuç ve manifest dosyalarının commit/push işlemi onaylandı. **Bu aşamada canlı DB bağlantısı, dump, migration, storage yedeği veya cPanel yayını başlatılmadı.** Buradaki uygulama komutları bir sonraki açık onaydan sonra kullanılacaktır. [Migration/yayın/geri dönüş sırası](v177-cpanel-release.md) geçerlidir.

## Mevcut Aiven altyapısının yeniden kullanımı

v1.7.6 yedeğini doğrulayan özel PG18 motoru aynen korunur. Git dışındaki yerel `.manual-deploy/v177-prepublish/aiven-backup.py` bu motoru mevcut application-credentials profiliyle kullanmaya hazırdır. Profil, pgpass ve CA yeniden üretilmez/değiştirilmez; sırlar repoya kopyalanmaz. Hazırlık denetimi yalnız dosya/izin/CA ve kaynak migration kontrolü yapar. PG18 `pg_dump`, `pg_restore`, `pg_amcheck` araçları sabitlenmiş mevcut Docker image üzerinden **network=none / --version** ile doğrulandı; DB’ye bağlanılmadı.

Yerel bilgisayarda bilgi/ön kontrol (DB bağlantısı açmaz):

```sh
cd '/home/burak/Masaüstü/kurumsal sinav'
python3 .manual-deploy/v177-prepublish/aiven-backup.py plan
```

**Sonraki ayrı onaydan sonra**, API/Web ve diğer yazıcılar durdurulmuşken, migration öncesi 48 migration’lı canlı kaynağın yeni yedeği ve ağsız yerel restore doğrulaması:

```sh
python3 .manual-deploy/v177-prepublish/aiven-backup.py backup-verify --expect-migrations 48 --apply
```

Bu komut mevcut Aiven CA/TLS `verify-full`, salt okunur exported snapshot, custom dump, bütün tablo sayım/içerik özetleri, katalog/kısıt/indeks/sequence karşılaştırması ve yerel `pg_amcheck` akışını paylaşır. Yedek ve gerçek veri Git/HTTP dışındaki mevcut özel işletim alanında kalır. Canlıya restore yolu yoktur; restore hedefi ağsız yerel PG18’dir. Yalnız 49 dosyalı kaynakta yeni SchoolLogo dosyasını **premigration beklentisinden** ayırır; eski 48 dosyanın gerçek checksum’larını ve canlı zincirin tam eşitliğini arar. Bilinmeyen/yarım migration kabul edilmez. Gelecekte migration sonrası yedek ayrıca onaylanırsa `--expect-migrations 49` kullanılır; mevcut 48’li kaynak için yanlışlıkla 49 seçilirse işlem durur.

Şu an yeni doğrulanmış Aiven yedeği yoktur. v1.7.6 yedeği tarihsel kanıttır; yeni bakım noktasının yedeği yerine kullanılmış gösterilmez. Ön kontrol dump/restore başarısı sayılmaz.

## Hosting storage için kısa yedek + ayrı dizinde restore kontrolü

**Bu blok şimdi çalıştırılmadı.** Bir sonraki onaydan sonra cPanel API/Web ve storage’a yazan diğer işler durdurulur. Aiven yedeğiyle aynı yazma dondurma penceresi kullanılır. cPanel terminalinde, API Unix kullanıcısı ile aşağıdaki tek blok çalıştırılır. Gerçek storage yolu mevcut API ayarından okunur; bağlantı/parola/CA ekrana basılmaz. Terminal ve API storage ayarı çelişirse veya ikisinde de STORAGE_DIR yoksa durur. Ayar yoksa cPanel’deki mevcut tam yol terminal ortamına aynen alınır; canlı ayar dosyası değiştirilmez ve varsayılan yol tahmin edilmez. GNU tar’ın ACL/xattr seçenekleri ve sha256sum gerekir.

```sh
(
set -eu
umask 077
cd /home/kurums22/github-deploy
ks_storage_root="$(/home/kurums22/nodevenv/api/22/bin/node -e 'const fs=require("fs"),p=require("path"),{SERVER,liveSettings}=require("./scripts/quick-deploy.cjs"),e=liveSettings(SERVER.api).env,a=e.STORAGE_DIR,b=process.env.STORAGE_DIR;if(!a&&!b)throw Error("Mevcut STORAGE_DIR ayarını doğrulayın");if(a&&b&&p.resolve(SERVER.api.root,a)!==p.resolve(SERVER.api.root,b))throw Error("Storage ayarları farklı");const r=fs.realpathSync(p.resolve(SERVER.api.root,a||b));if(!fs.statSync(r).isDirectory()||["/","/home/kurums22","/home/kurums22/public_html",p.join(SERVER.web.root,"public")].some(x=>r===x||x!=="/"&&r.startsWith(x+"/")&&x!=="/home/kurums22"))throw Error("Özel storage kökünü doğrulayın");process.stdout.write(r)')"
ks_storage_backup="$(mktemp -d /home/kurums22/release-backups/v177-storage-XXXXXXXX)"
case "$ks_storage_backup/" in "$ks_storage_root/"*) exit 1;; esac
ks_special="$(find "$ks_storage_root" ! -type d ! -type f -print -quit)"
[ -z "$ks_special" ] || { printf '%s\n' 'Storage özel dosya/symlink içeriyor; otomatik işlem durdu.'; exit 1; }
tar --acls --xattrs --numeric-owner -cpf "$ks_storage_backup/storage.tar" -C "$ks_storage_root" .
(cd "$ks_storage_backup" && sha256sum storage.tar > storage.tar.sha256 && sha256sum -c storage.tar.sha256)
ks_restore_check="$(mktemp -d "$ks_storage_backup/restore-check-XXXXXXXX")"
tar --acls --xattrs --same-permissions -xpf "$ks_storage_backup/storage.tar" -C "$ks_restore_check"
tar --acls --xattrs --compare -f "$ks_storage_backup/storage.tar" -C "$ks_restore_check"
printf 'Doğrulanan storage yedeği: %s\n' "$ks_storage_backup"
)
```

`release-backups` mevcut özel işletim dizini olmalıdır; yoksa önce işletim sorumlusu web kökü dışında 0700 izinle hazırlar. Yeni archive ve checksum 0600, yeni doğrulama dizini 0700 olur. Var olan storage dosyalarının izinleri değiştirilmez. Symlink/özel dosya görülürse otomatik devam edilmez; bilinen gereksinim ayrıca incelenir. Canlı storage’a restore yapılmaz; tar yalnız yeni boş dizine açılır. `tar --compare` dosya içeriği ve kaydedilmiş metadata farkında başarısız olur. Sadece SHA eşleşmesi restore kabulü değildir. Roundtrip komutları sentetik yerel dizinde sınandı; hosting üzerinde henüz uygulanmadı.

Başarılı bloğun yazdırdığı özel dizin adı storage yedek referansıdır. DB yedek referansı ve aynı bakım penceresiyle birlikte özel işletim kaydına yazılır. Yedek ve restore dizini public_html/repo/Git’e taşınmaz; dış saklama gerekiyorsa mevcut şifreli aktarım/saklama prosedürü kullanılır. Doğrulama dizini/arşiv, onaylı saklama kararı olmadan silinmez. Bu işlem Quick Publish uygulama dosyası yedeğinden ayrıdır.

Sonraki adım yalnız iki yeni yedek/restore kabulü ve ayrıca canlı migration/yayın onayı sonrasında `prepare-v177-database.cjs` olacaktır. Google OAuth kapalı kalır; Neon’a dokunulmaz.
