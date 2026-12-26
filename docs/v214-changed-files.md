# v2.1.4 — bu görevde değişen dosyalar

Karşılaştırma Git HEAD’e değil görev başlangıcındaki hash kaydına göredir. Kullanıcının önceki commit edilmemiş çalışmaları korunur.

- `apps/api/lib/kai-dialogue.ts`
- `apps/api/lib/kai-tools.ts`
- `apps/web/app/demo-student-panel.tsx`
- `apps/web/app/home-assistant-demo.tsx`
- `apps/web/app/voice-visual-preview.tsx`
- `apps/web/lib/device-tts.ts`
- `apps/web/lib/voice-browser.ts`
- `apps/web/lib/voice-conversation.ts`
- `apps/web/lib/voice-understanding.ts`
- `apps/web/lib/vosk-client-assets.ts`
- `apps/web/lib/vosk-client.ts`
- `apps/web/public/voice-assets/.gitignore`
- `PROJECT_MEMORY.md`
- `apps/api/assets/test-center-report.json`
- `apps/api/package.json`
- `apps/api/src/student-assistant.ts`
- `apps/api/src/student-services.ts`
- `apps/web/app/assistant-composer.tsx`
- `apps/web/app/panel/help-controls.json`
- `apps/web/app/student-result-panel.tsx`
- `apps/web/app/student-workspace.tsx`
- `apps/web/app/ui-icon.tsx`
- `apps/web/next.config.ts`
- `apps/web/package.json`
- `docs/v139-help-inventory.json`
- `index.html`
- `package-lock.json`
- `package.json`
- `scripts/help-inventory.cjs`
- `tests/run.ts`

Yeni kaynaklar: `kai-internet`, `kai-activities`, `kai-voice-dock`, `kai-workspace.css`, `kai-voice-output`, tercihler/kayıt manifesti, sabit worker/atıf dosyaları, allowlist’li 26 standart konuşma kaydı, `scripts/prepare-v214-voice.cjs`, `tests/v214-kai.test.ts`, `tests/e2e/v214-*`, bu sürümün raporları ve `design-reviews/v214-kai/`.

Ham Seda/Vosk model ağırlıkları ve test sonuçları ignored yerel varlıklardır; yeni üretim ağırlık paketi oluşturulmadı. UI ikonunun önceki yolları, eski testler/importlar, migration/şema ve bağımlılıklar korunur. Kanıt: `test-results/v214/source-proof.json`.
