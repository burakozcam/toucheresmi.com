# v2.1.4 — statik ses dağıtım hak kaydı

27 Aralık 2026. Bu kayıt yayımlanmış lisans belgeleri ve yerel dosya bütünlüğü incelemesidir; eğitim verisinin bağımsız denetimi/hukuki sertifika değildir.

| Varlık | Sabit kaynak ve bildirim |
| --- | --- |
| Vosk Türkçe 0.3 | Apache-2.0; [resmî model tablosu](https://alphacephei.com/vosk/models). Arşiv SHA-256 d166cca42b55eaa088b3745804bf11b6a5ae6cd6a7c50cc56c0d08079b392d54. |
| vosk-browser 0.0.8 / ks3 | Apache-2.0. Alpha Cephei, Ciaran O'Reilly, Denis Treskunov/Kaldi ve alt bileşenlerin tam telif/lisans metinleri `voice-engine/licenses/LICENSE.vosk-api`, `LICENSE.vosk-browser`, `NOTICE.vosk-browser`. Değişiklikler worker ayırma, CSP-safe binding, bounded SHA cache ve progress; model değişmedi. |
| Seda v03 | [Model kartı](https://huggingface.co/atasoglu/seda-tts-v0.1/blob/2c83ccb242af28cf35c4c908e6d92faedcbdb908/README.md) aynı sabit revizyondan tekrar okunup önceki yerel belgeyle byte eşit doğrulandı. Encoder/decoder Apache-2.0; `Seda-LICENSE.txt`, `licenses/Seda-MODEL-CARD.md`. |
| BERT / tokenizer | YTU COSMOS, [turkish-small-bert-uncased](https://huggingface.co/ytu-ce-cosmos/turkish-small-bert-uncased/blob/9cda797cd90b51f16e305238eec70e38126bd992/README.md), kartta MIT. Kart, yazar atfı ve MIT metni `licenses/BERT-MODEL-CARD.md`, `BERT-MIT.txt`. Yayımlayanın değişmeden ONNX dönüşümü beyanı korunur. |
| ORT 1.23.2 | Microsoft MIT, `ORT-LICENSE.txt`; sabit npm paketi önceki SHA512 doğrulaması ve dağıtım manifestindeki dosya hashleri korunur. |
| Veri/öğretmen zinciri | atasoglu/turkish-emotional-speech-100h Apache-2.0; OpenBMB VoxCPM2 Apache-2.0; Özgür Güler Ahenk ve PatientDesk AI Alania Turkish Synthetic Speech / Turkish Domain Text CC BY 4.0; FineWeb-2 bağlamı ODC-By 1.0. Linkler ve atıflar NOTICE içinde, CC metni `licenses/CC-BY-4.0.txt`. Öğretmen/veri ağırlıkları dağıtılmıyor. |
| 26 KAI MP3 | Kendi sabit metinlerimizden aynı Seda modeliyle üretilmiş yapay konuşma; gerçek kişi kaydı, öğrenci verisi veya müzik yok. Yapay ses bildirimi ve dönüşüm/MP3 sıkıştırma bilgisi korunur. |

Bütün dosyaların lisans/atıf ve hash manifesti Git kaynağına ve ayrı statik arşive birlikte eklendi. Fahrettin/İlkiz prototipleri dağıtım allowlist'ine alınmadı. Fiziksel ses ve cihaz kabulü açık. Önceki [hak zinciri](v213-final-voice-rights.md) tarihsel kapsamıyla korunur.
