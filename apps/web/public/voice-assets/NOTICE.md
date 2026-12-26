# Local Vosk client asset pack

Vosk API, vosk-browser 0.0.8 and vosk-model-small-tr-0.3: Apache-2.0. Preserve the corresponding LICENSE/NOTICE files when distributing. Model license source: https://alphacephei.com/vosk/models .

The local vosk-browser bundle creates/revokes a Blob URL per worker. Its three generated Emscripten binding wrappers (function name, C++ invoker, JS method caller) use static closures/argument conversion loops instead of runtime Function construction, keeping CSP free of unsafe-eval. WASM acoustic/decoder code and model weights are unchanged. Reproducible transformations and upstream SHA256 are in design-reviews/v213-voice/prepare-vosk-assets.py. This is a modified local trial build, not an upstream release.

Binary assets are ignored by Git and are not included in the isolated product build. No publish/deploy is authorized. The review server serves these same-origin files only for this local trial; a live rollout requires an approved versioned asset pack and device acceptance.
