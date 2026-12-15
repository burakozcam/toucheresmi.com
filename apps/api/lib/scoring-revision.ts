import {canonicalJson} from '../src/canonical-json';
import {opticalQuestionsSchema} from '../src/optical-core';
import {validateScoringScope} from './scoring-selection';
/** A scoring review may never edit answer keys, question identity, booklets or outcomes. */
export function scoringRevision(current:unknown,proposed:unknown,grade:number){
 const old=opticalQuestionsSchema.parse(current),next=opticalQuestionsSchema.parse(proposed);
 const structure=(rows:typeof old)=>rows.map(({weight,scoreBase,scoreProfile,multipleMark,...q})=>q);
 if(canonicalJson(structure(old))!==canonicalJson(structure(next)))throw Error('Yeniden puanlama yalnız katsayı, taban ve değerlendirme kuralını değiştirebilir. Sorular, cevaplar ve kitapçıklar korunmalıdır.');
 validateScoringScope(next,grade);return next;
}
