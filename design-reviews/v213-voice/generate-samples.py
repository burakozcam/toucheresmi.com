import hashlib
import json
from runtime import EVIDENCE, VOICES, LocalSynthesizer

if __name__ == '__main__':
    synth = LocalSynthesizer()
    destination = EVIDENCE / 'samples'
    destination.mkdir(exist_ok=True)
    results = []
    for voice in VOICES:
        for sample in json.loads((EVIDENCE / 'samples.json').read_text()):
            audio, measurement = synth.synthesize(voice['id'], sample['spoken'])
            filename = voice['id'] + '-' + str(sample['index']) + '.wav'
            (destination / filename).write_bytes(audio)
            results.append({**measurement, 'file': filename, 'sample': sample['index'], 'sha256': hashlib.sha256(audio).hexdigest()})
            print(filename, measurement['synthesisMs'], measurement['audioSeconds'], flush=True)
    (EVIDENCE / 'synthesis-benchmark.json').write_text(json.dumps({'source': 'real local Piper inference, fixed synthetic text', 'physicalSpeakerAccepted': False, 'records': results}, indent=2))
