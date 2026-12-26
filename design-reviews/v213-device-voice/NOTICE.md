# Local Seda v03 prototype

No production voice selection or release is implied. No Supertonic download.

- Model: atasoglu/seda-tts-v0.1, revision 2c83ccb242af28cf35c4c908e6d92faedcbdb908, Apache-2.0. https://huggingface.co/atasoglu/seda-tts-v0.1
- Reference inference algorithm: atasoglu/seda, Apache-2.0. This prototype ports WordPiece alignment and the three ONNX graph stages to JavaScript with the existing KAI Turkish speech normalizer. https://github.com/atasoglu/seda
- BERT: YTU COSMOS, ytu-ce-cosmos/turkish-small-bert-uncased, MIT; converted without changes by the model publisher.
- Ahenk TTS by Özgür Güler, CC BY 4.0: https://huggingface.co/ozgurguler/ahenk-tts-tr. Preserve its Alania Turkish Synthetic Speech and Alania Turkish Domain Text attribution to PatientDesk AI (CC BY 4.0), FineWeb-2 topical context (ODC-By 1.0), and VoxCPM2 (OpenBMB, Apache-2.0).
- Training set: atasoglu/turkish-emotional-speech-100h, Apache-2.0, synthesized using VoxCPM2 and Ahenk. Model card says no pretrained TTS checkpoint and describes a voice designed from text, rather than an identifiable recorded speaker. This is documentary evidence, not independent legal certification.
- ONNX Runtime Web 1.23.2: Microsoft, MIT. https://github.com/microsoft/onnxruntime
- Output is synthetic speech. Keep that disclosure in audition/distribution. This local prototype does not clone a person's voice.

Full upstream model cards, runtime license texts and pinned file hashes are retained in test-results/v213-final/. Binary weights and runtime are ignored test artifacts and are not copied into the product public directory or production build.
