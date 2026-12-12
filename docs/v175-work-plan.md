# v1.7.5 uygulama planı ve yüzey envanteri

12 Aralık ek not: Kullanıcı v1.7.5 commit/push ve yayın hazırlığını onayladı; [güncel yayın kabulü](v175-release-report.md) ve [cPanel komutları](v175-cpanel-release.md) geçerlidir. Aşağıdaki başlangıç kapsamı tarihseldir.

11 Aralık 2026 · Başlangıç v1.7.4. Canlı DB/altyapı, commit, push ve yayın kapsam dışıdır. Kullanıcının `docs/v149-page-stage.patch` dosyası korunur.

1. Ortak renk/tema, yüzey, buton, form, tablo, switch, durum ve odak sistemi; mevcut bileşenler ve yerel ikonlarla.
2. Kurum yönetimi: gerçek tek-form sorununun giderilmesi; iletişim, adres, şifre, aktiflik ve izinler için bağımsız kayıt. PATCH yalnız gönderilen alanları ve değişen izinleri işler; mevcut PUT korunur.
3. Kompakt iş listesi; asistan koç yüzeyi ve gerçek veriye bağlı özetler; yedi karne seçimi ve örnekler; iframe araç teması.
4. Açık kullanıcı eylemi ve üçüncü taraf bilgilendirmesiyle konum; mevcut Türkiye eşlemesi, belirsiz ilçede manuel seçim.
5. Hedefli HTTP/birim/tarayıcı; sonunda tek tam regresyon, 54 yayın testi ve production build. Görsel kanıtlar ignored `test-results/v175` içinde.

Ortak kök stil bütün Next rotalarına; araç teması bağımsız HTML/iframe yüzeylerine uygulanır. PDF çıktı motoru CSS kapsamı dışındadır. Aşağıdaki liste kaynak envanteridir, tek tek görsel kabul iddiası değildir.

## Rotalar (33)

- `/`
- `/araclar`
- `/blog`
- `/blog/[id]`
- `/calisma-plani`
- `/cevap-anahtarlari`
- `/cevap-anahtarlari/[slug]`
- `/contact`
- `/dosya-paylasim/[id]`
- `/eposta-tercihleri`
- `/fmt-paylasim/[id]`
- `/gecici-giris`
- `/hesap-kur`
- `/kampus`
- `/kullanim-kosullari`
- `/login`
- `/magaza`
- `/magaza/marka/[slug]`
- `/magaza/urun/[id]`
- `/panel`
- `/pdf-duzenleyici`
- `/pdf-paylasim/[id]`
- `/release-candidate`
- `/sifremi-unuttum`
- `/sinav-degerlendir`
- `/sinav-sozlugu`
- `/sinav-takvimi`
- `/sinav-takvimi/[id]`
- `/sonuclar`
- `/sonuclarim`
- `/uye-ol`
- `/verilerinizin-guvenligi`
- `/yayinevleri/[slug]`

## Panel bileşenleri (112)

`account-security.tsx`, `action-button.tsx`, `action-items.tsx`, `admin-dashboard.tsx`, `admin-notes.tsx`, `announcements.tsx`, `answer-archive-file-input.tsx`, `answer-key-file-input.tsx`, `answer-key-management.tsx`, `audit-log-management.tsx`, `backup-center.tsx`, `block-game.tsx`, `blog-management.tsx`, `break-game.tsx`, `bulk-answer-keys.tsx`, `bulk-exams.tsx`, `calendar.tsx`, `campus-settings.tsx`, `catalog-browser.tsx`, `coefficient-choice.tsx`, `coefficient-help.tsx`, `coefficient-profiles.tsx`, `contact-inbox.tsx`, `cover-editor.tsx`, `create-user.tsx`, `critical-confirmation.tsx`, `data-grid.tsx`, `dealer-activities.tsx`, `dealer-capabilities.tsx`, `dealer-management.tsx`, `dealer-status.tsx`, `e-exam-management.tsx`, `exam-analytics.tsx`, `exam-management.tsx`, `exam-picker.tsx`, `exam-report-logo.tsx`, `exam-results.tsx`, `exam-template-picker.tsx`, `exam-workspace.tsx`, `export-center.tsx`, `file-drop.tsx`, `file-management.tsx`, `floating-panel.tsx`, `fmt-authoring.tsx`, `fmt-bulk-upload.tsx`, `fmt-downloads.tsx`, `fmt-guess.tsx`, `fmt-manager.tsx`, `fmt-mapping-table.tsx`, `fmt-sample-preview.tsx`, `fmt-share-controls.tsx`, `fmt-sharing.tsx`, `fmt-suggestions.tsx`, `fmt-txt-inspector.tsx`, `fmt-workspace.tsx`, `help-center.tsx`, `help-launcher.tsx`, `home-statistics-management.tsx`, `institution-accounts.tsx`, `institution-exams.tsx`, `institution-formats.tsx`, `institution-home.tsx`, `institution-roster.tsx`, `layout.tsx`, `legacy-key-link.tsx`, `manual-key-entry.tsx`, `match-meter.tsx`, `motivation-banner.tsx`, `optical-admin.tsx`, `optical-analysis.tsx`, `optical-checks.tsx`, `optical-evaluation.tsx`, `optical-key-editor.tsx`, `optical-layout-editor.tsx`, `optical-question-row.tsx`, `optical-revisions.tsx`, `page.tsx`, `password-operations.tsx`, `password-setup.tsx`, `pdf-share-controls.tsx`, `publication-definition.tsx`, `publisher-logos.tsx`, `publisher-management.tsx`, `publisher-select.tsx`, `publisher-transfer.tsx`, `reader-accounts.tsx`, `reevaluation-center.tsx`, `registration-requests.tsx`, `report-preview.tsx`, `result-deletion.tsx`, `result-editor.tsx`, `schedule-import.tsx`, `schedule-management.tsx`, `school-location-select.tsx`, `school-management.tsx`, `scoring-settings.tsx`, `search-history.tsx`, `searchable-select.tsx`, `session-gate.tsx`, `share-links.tsx`, `share-schedule.tsx`, `sidebar-resize.tsx`, `store-management.tsx`, `stored-key-editor.tsx`, `student-code-management.tsx`, `support-workspace.tsx`, `system-center.tsx`, `temporary-fmt.tsx`, `temporary-members.tsx`, `test-center.tsx`, `training-scene.tsx`, `txt-converter.tsx`

## Bağımsız HTML araçları

- `araclar/pdf-page-editor.html`
- `araclar/pdf-text-editor.html`
- `araclar/pdf-tools.html`
- `rebuilder.html`

## Diğer yüzeyler

`error.tsx`, `global-error.tsx`, `not-found.tsx`, native dialog/modaller, portal seçim listeleri, hesap/MFA/cihaz alt akışları; bunlar ilgili rota/panel ve ortak stil üzerinden kapsanır. Kampüs/oyun canvas sahnelerinin mevcut çizim motorları korunur.
