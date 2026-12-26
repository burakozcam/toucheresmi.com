"""Fixed synthetic, non-student corpus; both candidate voices. No microphone."""
import hashlib
import json
from pathlib import Path
from runtime import EVIDENCE, LocalSynthesizer

OUT = EVIDENCE.parent / 'v213-vosk'
(OUT / 'corpus').mkdir(exist_ok=True)
trials = json.loads((EVIDENCE / 'recognition-trials.json').read_text()) + [
 'Türkçe, matematik, fen bilimleri, sosyal bilgiler, İngilizce ve din kültürü.',
 'Sınav, net, puan, ders ve kazanım.',
 'On sekiz virgül beş net, yüzde on iki virgül beş başarı.',
 'Üç çarpı dört eşittir on iki. Dokuz bölü üç eşittir üç.'
]
records = []
synth = LocalSynthesizer()
for voice in ['fahrettin', 'ilkiz']:
    for sample in json.loads((EVIDENCE / 'samples.json').read_text()):
        path = EVIDENCE / 'samples' / (voice+'-'+str(sample['index'])+'.wav')
        records.append({'id':voice+'-sample-'+str(sample['index']), 'voice':voice, 'category':'sample',
                        'reference':sample['text'], 'path':str(path.relative_to(OUT.parents[1])), 'sha256':hashlib.sha256(path.read_bytes()).hexdigest()})
    for index, text in enumerate(trials):
        path = OUT / 'corpus' / (voice+'-trial-'+str(index)+'.wav')
        audio, metrics = synth.synthesize(voice, text)
        path.write_bytes(audio)
        records.append({'id':voice+'-trial-'+str(index),'voice':voice,'trial':index,'category':'education-numbers-subjects',
                        'reference':text,'path':str(path.relative_to(OUT.parents[1])),'sha256':hashlib.sha256(audio).hexdigest(),'tts':metrics})
    print('Synthetic corpus completed:',voice,flush=True)
(OUT / 'corpus.json').write_text(json.dumps({'source':'local Piper synthetic WAV; no physical speech; no constrained decoding grammar','records':records},ensure_ascii=False,indent=2))
