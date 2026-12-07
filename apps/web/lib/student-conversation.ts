export type ConversationMessage<R>={id:string;question:string;reply:R};
export function messageId(){return globalThis.crypto.randomUUID()}
export function appendReply<R>(history:ConversationMessage<R>[],message:ConversationMessage<R>){return [...history,message].slice(-12)}
export function graphemes(text:string){return Array.from(new Intl.Segmenter('tr',{granularity:'grapheme'}).segment(text),p=>p.segment)}
export function replyIntro(text:string){const intro=text.match(/^[\s\S]*?[.!?](?:\s|$)/)?.[0]??text;return{intro,rest:text.slice(intro.length)}}
