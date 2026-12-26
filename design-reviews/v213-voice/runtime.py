"""Local CPU audition runtime. No microphone input, telemetry or remote inference."""
import io
import json
import resource
import socket
import time
import wave
from pathlib import Path

import onnxruntime as ort
ort.disable_telemetry_events()
from piper_tts import PiperVoice, SynthesisConfig
from piper_tts.config import PiperConfig

ROOT = Path(__file__).resolve().parents[2]
EVIDENCE = ROOT / 'test-results/v213-voice-real'
MODELS = EVIDENCE / 'models'
VOICES = [
    {'id': 'fahrettin', 'name': 'Fahrettin', 'gender': 'Erkek aday',
     'license': 'Kart: CC0 veri; Lessac tabanından türetilmiş eski sürüm. Ticari kullanım onaylı değil.',
     'productionCleared': False},
    {'id': 'ilkiz', 'name': 'İlkiz', 'gender': 'Kadın (yayıncı beyanı)',
     'license': 'Yayıncı: MIT; eğitim verisi ve taban model zinciri belgelenmemiş. Ticari kullanım ayrıca doğrulanmalı.',
     'productionCleared': False},
]

# Extra Python-level egress guard; native ONNX telemetry is explicitly disabled above.
_connect = socket.socket.connect
def local_connect(sock, address):
    if isinstance(address, tuple) and address[0] not in ('127.0.0.1', '::1'):
        raise PermissionError('External connections are disabled in the voice lab')
    return _connect(sock, address)
socket.socket.connect = local_connect

def memory():
    values = {}
    for line in Path('/proc/self/status').read_text().splitlines():
        if line.startswith(('VmRSS:', 'Threads:')):
            key, value = line.split(':', 1)
            values[key] = int(value.strip().split()[0])
    return {'rssBytes': values.get('VmRSS', 0) * 1024, 'threads': values.get('Threads', 0)}

class LocalSynthesizer:
    def __init__(self):
        self.voice = None
        self.voice_id = None

    def synthesize(self, voice_id, text, rate=1.0):
        if voice_id not in {v['id'] for v in VOICES} or not isinstance(text, str) or not 0 < len(text) <= 3000:
            raise ValueError('Invalid voice or text')
        if not isinstance(rate, (int, float)) or not .8 <= rate <= 1.2:
            raise ValueError('Invalid speech rate')
        started = time.perf_counter()
        usage = resource.getrusage(resource.RUSAGE_SELF)
        cpu_before = usage.ru_utime + usage.ru_stime
        cold = self.voice_id != voice_id
        if cold:
            # One cached model, two CPU threads; no default all-core ONNX session.
            self.voice = None
            self.voice_id = None
            options = ort.SessionOptions()
            options.intra_op_num_threads = 2
            options.inter_op_num_threads = 1
            options.execution_mode = ort.ExecutionMode.ORT_SEQUENTIAL
            options.log_severity_level = 3
            config = json.loads((MODELS / (voice_id + '.onnx.json')).read_text())
            session = ort.InferenceSession(str(MODELS / (voice_id + '.onnx')), sess_options=options, providers=['CPUExecutionProvider'])
            self.voice = PiperVoice(session=session, config=PiperConfig.from_dict(config), download_dir=MODELS)
            self.voice_id = voice_id
        output = io.BytesIO()
        with wave.open(output, 'wb') as wav:
            self.voice.synthesize_wav(text, wav, syn_config=SynthesisConfig(length_scale=1 / rate, noise_scale=.55, noise_w_scale=.65, volume=.85, sentence_silence=.18))
        data = output.getvalue()
        with wave.open(io.BytesIO(data), 'rb') as wav:
            duration = wav.getnframes() / wav.getframerate()
            sample_rate = wav.getframerate()
        usage = resource.getrusage(resource.RUSAGE_SELF)
        wall = time.perf_counter() - started
        return data, {'voice': voice_id, 'coldModel': cold, 'synthesisMs': round(wall * 1000, 2),
                      'cpuMs': round((usage.ru_utime + usage.ru_stime - cpu_before) * 1000, 2),
                      'audioSeconds': round(duration, 3), 'realTimeFactor': round(wall / duration, 4),
                      'sampleRate': sample_rate, 'bytes': len(data), **memory()}
