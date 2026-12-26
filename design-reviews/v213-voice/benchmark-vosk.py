"""Real local Vosk decoder measurement on fixed synthesized speech; no microphone."""
import json
import resource
import subprocess
import time
from pathlib import Path
from vosk import Model, KaldiRecognizer, SetLogLevel

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'test-results/v213-vosk'
OLD = ROOT / 'test-results/v213-voice-real'
SetLogLevel(-1)
started = time.perf_counter()
model = Model(str(OUT / 'models/vosk-model-small-tr-0.3'))
load_ms = (time.perf_counter() - started) * 1000
records = []
for voice in ['fahrettin', 'ilkiz']:
    for sample in json.loads((OLD / 'samples.json').read_text()):
        source = OLD / 'samples' / (voice + '-' + str(sample['index']) + '.wav')
        pcm = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', str(source), '-f', 's16le', '-ac', '1', '-ar', '16000', 'pipe:1'])
        usage = resource.getrusage(resource.RUSAGE_SELF)
        cpu = usage.ru_utime + usage.ru_stime
        before = time.perf_counter()
        decoder = KaldiRecognizer(model, 16000)
        parts = []
        for offset in range(0, len(pcm), 8000):
            if decoder.AcceptWaveform(pcm[offset:offset + 8000]):
                parts.append(json.loads(decoder.Result()).get('text', ''))
        parts.append(json.loads(decoder.FinalResult()).get('text', ''))
        duration = time.perf_counter() - before
        usage = resource.getrusage(resource.RUSAGE_SELF)
        record = {'voice': voice, 'index': sample['index'], 'reference': sample['text'],
                  'transcript': ' '.join(parts).strip(), 'decodeMs': round(duration * 1000, 2),
                  'cpuMs': round((usage.ru_utime + usage.ru_stime - cpu) * 1000, 2),
                  'audioSeconds': len(pcm) / 32000, 'peakRssBytes': usage.ru_maxrss * 1024}
        records.append(record)
        print(json.dumps(record, ensure_ascii=False), flush=True)
(OUT / 'native-vosk-benchmark.json').write_text(json.dumps({'source': 'real Vosk 0.3.45 native CPU, unconstrained decoding; synthetic speech only',
    'modelLoadMs': load_ms, 'physicalMicrophone': False, 'records': records}, ensure_ascii=False, indent=2))
