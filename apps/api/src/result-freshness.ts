import {keyFingerprint} from './optical-review';
import {snapshotFingerprint,type ResultSnapshot} from './result-data';
import {SecurityError} from './security-errors';
/** Reuses the stored calculation fingerprint; does not recompute students. */
export function assertCurrentResult(snapshot:ResultSnapshot,key:{questions:unknown;penalty:number}|null){
 let current=false;try{current=!!key&&snapshotFingerprint(snapshot)===keyFingerprint(key.questions,key.penalty)}catch{}
 if(!current)throw new SecurityError(409,'Bu sınavın cevap anahtarı veya puanlama ayarları değiştirilmiştir. Güncel karne oluşturmak için sonuçları yeniden değerlendirin.');
}
