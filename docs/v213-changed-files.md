> Güncel son teknik aşama: [v2.1.3 yayın hazırlığı](v213-final-release-review.md), [hak zinciri](v213-final-voice-rights.md), [kabul JSON](v213-final-acceptance.json). Önceki aşağıdaki kayıtlar tarihsel kapsamlarıyla korunur.

> 26 Aralık 2026 güncel devam: [KAI premium tasarım/perf teslimi](v213-kai-premium-review.md), [kabul JSON](v213-kai-premium-acceptance.json), [Türkçe cihaz TTS araştırması](v213-device-turkish-tts.md). Önceki kayıtlar kapsamlarıyla korunur.

# v2.1.3 — bu çalışmanın kaynak farkı

> AI Orb görsel kabulü kullanıcı tarafından reddedildi. Bu liste önceki v2.1.3 kapsamını kaydeder; sonraki ayrı tasarım çalışması ve ürün avatar temizliği [AI tasarım incelemesinde](v213-ai-design-review.md) açıklanır. Nihai aday seçilmedi.

Fark, eski kirli Git HEAD'ine göre değil, `test-results/v213/baseline.json` başlangıcına göredir. Önceki v2.1.1/v2.1.2 ve SEO işleri yeni geliştirme olarak sayılmaz. Hiçbir başlangıç dosyası silinmedi. Commit/push/deploy yapılmadı.

## Değiştirilen mevcut dosyalar

- `PROJECT_MEMORY.md`
- `apps/api/lib/optical-import/parsers/ozdebir.js`
- `apps/api/package.json`
- `apps/web/app/assistant-avatar.tsx`
- `apps/web/app/assistant-surface.tsx`
- `apps/web/app/floating-toolbar.tsx`
- `apps/web/app/panel/bulk-answer-keys.tsx`
- `apps/web/app/panel/help-controls.json`
- `apps/web/app/panel/optical-key-editor.tsx`
- `apps/web/app/pdf-duzenleyici/editor.tsx`
- `apps/web/app/student-workspace.tsx`
- `apps/web/app/ui-icon.tsx`
- `apps/web/next.config.ts`
- `apps/web/package.json`
- `apps/web/public/araclar/tool-floating.css`
- `apps/web/public/araclar/tool-theme.css`
- `apps/web/public/araclar/tool-theme.js`
- `apps/web/public/araclar/tool-toolbar-bridge.js`
- `apps/web/server-assets/pdf-tools/pdf-page-editor.js`
- `apps/web/server-assets/pdf-tools/pdf-text-editor.js`
- `apps/web/server-assets/pdf-tools/pdf-tools.html`
- `docs/v139-help-inventory.json`
- `index.html`
- `package-lock.json`
- `package.json`
- `scripts/help-inventory.cjs`
- `tests/run.ts`

## v2.1.2 main'den geri alınan yayın kaynakları

Bunlar ürün özelliği değildir; main'deki bağımsız heap ve işletim kapılarını korur. Proje belleğine uzak iki kayıt eklendi, yerel kayıtlar silinmedi.

- `scripts/quick-deploy.cjs`
- `tests/quick-deploy.test.cjs`
- `docs/v211-operations.md`
- `docs/v212-cpanel-release.md`
- `docs/v212-migration-checksums.sha256`
- `docs/v212-release-preparation.md`

## Yeni v2.1.3 kaynak ve raporları

- `apps/web/app/ai-orb.css`
- `apps/web/app/ai-orb.tsx`
- `apps/web/app/assistant-workspace.css`
- `apps/web/app/panel/bulk-answer-workspace.css`
- `apps/web/app/voice-conversation.css`
- `apps/web/app/voice-conversation.tsx`
- `apps/web/lib/bulk-preview-metadata.ts`
- `apps/web/lib/voice-conversation.ts`
- `docs/v213-acceptance.json`
- `docs/v213-changed-files.md`
- `docs/v213-delivery.md`
- `docs/v213-progress.md`
- `tests/e2e/v213-assistant-browser.cjs`
- `tests/e2e/v213-build.cjs`
- `tests/e2e/v213-bulk-browser.cjs`
- `tests/e2e/v213-ocr-browser.cjs`
- `tests/e2e/v213-other-tools-browser.cjs`
- `tests/e2e/v213-pdf-browser.cjs`
- `tests/e2e/v213-pdf-probe.cjs`
- `tests/e2e/v213-performance.cjs`
- `tests/e2e/v213-video.cjs`
- `tests/v213-import.test.ts`
- `tests/v213-permissions.test.ts`
- `tests/v213-voice.test.ts`

## Koruma ve kanıt

- 64 migration SQL'i ve Prisma şeması değişmedi; migration/generate çalışmadı.
- 44 YKS/lise adlı başlangıç yolu hash eşit. Marka logosu ve korunan giriş/gökyüzü/kampüs animasyonları değiştirilmedi.
- `.env`, storage, DB yedeği, gerçek öğrenci/oturum/token, node_modules, .next, dist veya ekran görüntüsü Git'e alınmadı.
- `test-results/v213/` ignore edilen kanıt dizinidir; kaynak listesine çıktı olarak eklenmez.
- `source-final.json` bütün başlangıç/son kaynak hashlerini taşır. Kendi hashine döngü oluşturmaması için `docs/v213-acceptance.json` bu manifestin dışında bırakılır.
- `build-source-proof.json`, güncel ürün kaynaklarının son üretim build kopyasıyla aynı olduğunu doğrular.
