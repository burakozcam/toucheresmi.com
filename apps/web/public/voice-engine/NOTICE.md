# KAI synthetic Turkish speech / v2.1.4 static distribution

All KAI recordings here are AI-generated speech of our own fixed text. They are
not recordings of a real speaker, and contain no music or student data.

Seda v03: atasoglu/seda-tts-v0.1, pinned revision
2c83ccb242af28cf35c4c908e6d92faedcbdb908. Model/reference algorithm Apache-2.0.
https://huggingface.co/atasoglu/seda-tts-v0.1
https://github.com/atasoglu/seda

Frozen Turkish BERT: YTU COSMOS, turkish-small-bert-uncased, MIT.
Training set: atasoglu/turkish-emotional-speech-100h, Apache-2.0.
Teachers: VoxCPM2 / OpenBMB, Apache-2.0; Ahenk TTS / Özgür Güler, CC BY 4.0.
Preserve Ahenk's Alania Turkish Synthetic Speech and Alania Turkish Domain Text
attribution to PatientDesk AI, CC BY 4.0, FineWeb-2 context ODC-By 1.0,
and OpenBMB / VoxCPM2, Apache-2.0.
https://huggingface.co/ozgurguler/ahenk-tts-tr

ONNX Runtime Web 1.23.2: Microsoft, MIT. Full notices in ORT-LICENSE.txt.
Seda Apache-2.0 license in Seda-LICENSE.txt.

Changes: browser-only worker port, bounded verified cache and progress,
prepared synthetic clips compressed to MP3. Voice/model not quantized or replaced.
No independent legal or training-data audit is claimed. Physical device acceptance remains open.
The optional ~207 MB Seda assets and Vosk archive are distributed in a separate,
checksum-pinned kai-v214 static pack. Quick Publish verifies the complete pack
before any application transfer. Models run on the user device after explicit
consent; homepage loading does not fetch models. No hosted inference service.

Vosk API / Alpha Cephei Inc., vosk-browser / Ciaran O'Reilly, tiny-kaldi /
Denis Treskunov, Kaldi and included third parties: preserve full notices in
licenses/LICENSE.vosk-api, licenses/LICENSE.vosk-browser and
licenses/NOTICE.vosk-browser. Turkish 0.3 model: Apache-2.0 per
https://alphacephei.com/vosk/models (reviewed 2026-12-27).
The local ks3 fork changes only worker packaging, static CSP-safe bindings,
bounded SHA256 cache and progress. Reproduction: scripts/prepare-v214-voice.cjs.

BERT MIT text and upstream model card: licenses/BERT-MIT.txt and
licenses/BERT-MODEL-CARD.md. Seda pinned model card: licenses/Seda-MODEL-CARD.md.
Ahenk TTS: Özgür Güler; Alania Turkish Synthetic Speech and Alania Turkish
Domain Text: PatientDesk AI, CC BY 4.0, https://creativecommons.org/licenses/by/4.0/.
Full CC BY 4.0 text: licenses/CC-BY-4.0.txt. No endorsement implied.
FineWeb-2 topical context: ODC-By 1.0, https://opendatacommons.org/licenses/by/1-0/.
Teacher/dataset weights are not included. All upstream attribution is retained;
no independent legal certification or audit of training data is claimed.
