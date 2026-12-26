import {publicKaiQuestion} from '../../api/lib/kai-dialogue';
export type VoiceAnswer=string|{text:string;spokenText?:string;clarification?:boolean;afterSpeech?:()=>boolean|void};
export type VoiceTranscript={text:string;final:boolean;confidence?:number};
export const repeatVoiceQuestion='Seni tam anlayamadım. Hangi ders veya sınavı sorduğunu bir daha söyler misin?';
/** Engine confidence is an uncalibrated signal, not a promised accuracy rate. */
export function voiceClarification(text:string,confidence?:number):string|null{
 const words=text.toLocaleLowerCase('tr-TR').replace(/[^\p{L}\p{N}\s]/gu,' ').replace(/\s+/g,' ').trim();
 if(confidence!==undefined&&Number.isFinite(confidence)&&confidence>=0&&confidence<.72&&!publicKaiQuestion(text))return repeatVoiceQuestion;
 if(!/\p{L}/u.test(words)||/^(peki|ne|kaç|nasıl|bu|bunu|şu|şunu|o|onu|evet|hayır|hı hı|hmm)$/.test(words))return repeatVoiceQuestion;
 return null;
}
/** Voice presentation of the existing assistant response, never a new intent engine. */
export function assistantVoiceAnswer(reply:{text:string;spokenText?:string;clarification?:boolean;table?:{label:string;value:string}[];context?:{intent?:string}}):{text:string;spokenText?:string;clarification:boolean}{
 const clarification=!!reply.clarification||['Şunu mu demek istedin?','Hangi sınavı kastediyorsun?'].includes(reply.text)||reply.context?.intent==='follow';
 return {text:clarification?(reply.clarification||reply.text==='Hangi sınavı kastediyorsun?'?reply.text:'Sorunu tam anlayamadım. Son sınavını mı, bir dersin netini mi öğrenmek istiyorsun?'):[reply.text,...(reply.table??[]).map(row=>row.label+': '+row.value)].join('\n'),...(!clarification&&reply.spokenText?{spokenText:reply.spokenText}:{}),clarification};
}
