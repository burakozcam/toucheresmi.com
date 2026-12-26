"""Synthetic decoder corpus only. Never opens a microphone."""
import hashlib
import io
import json
import subprocess
import wave
from runtime import EVIDENCE, LocalSynthesizer

samples = json.loads((EVIDENCE / 'samples.json').read_text())
parts = []
for voice in ('fahrettin', 'ilkiz'):
    for sample in samples:
        parts.append({'voice': voice, 'text': sample['text'], 'spoken': sample['spoken'],
                      'audio': (EVIDENCE / 'samples' / (voice + '-' + str(sample['index']) + '.wav')).read_bytes()})
synth = LocalSynthesizer()
for text in ('Son sınavım kaç puan?', 'Peki matematik?', 'Öncekiyle kıyasla.', 'Sınav, net, puan, ders ve kazanım.'):
    audio, _ = synth.synthesize('fahrettin', text)
    parts.append({'voice': 'fahrettin', 'text': text, 'spoken': text, 'audio': audio})
silence = b'\0\0' * int(22050 * .8)
output = io.BytesIO()
with wave.open(output, 'wb') as wav:
    wav.setnchannels(1)
    wav.setsampwidth(2)
    wav.setframerate(22050)
    wav.writeframes(silence)
    for part in parts:
        with wave.open(io.BytesIO(part.pop('audio')), 'rb') as source:
            assert source.getframerate() == 22050 and source.getnchannels() == 1 and source.getsampwidth() == 2
            wav.writeframes(source.readframes(source.getnframes()))
        wav.writeframes(silence)
    wav.writeframes(silence * 4)
source_path = EVIDENCE / 'asr-corpus-22050.wav'
source_path.write_bytes(output.getvalue())
destination = EVIDENCE / 'asr-corpus-48000.wav'
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', str(source_path), '-ar', '48000', '-ac', '1', '-c:a', 'pcm_s16le', str(destination)], check=True)
with wave.open(str(destination), 'rb') as wav:
    duration = wav.getnframes() / wav.getframerate()
(EVIDENCE / 'asr-corpus.json').write_text(json.dumps({'source': 'locally generated synthetic speech, no microphone', 'durationSeconds': duration,
    'sentences': parts, 'sha256': hashlib.sha256(destination.read_bytes()).hexdigest()}, ensure_ascii=False, indent=2))
print('Synthetic decoder corpus:', round(duration, 2), 'seconds,', len(parts), 'sentences')
