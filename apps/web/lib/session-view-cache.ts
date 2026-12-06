// Page-memory only. Never persist personal lists or reuse them across sessions.
let owner='',scope='',values=new Map<string,unknown>();
export function activateViewSession(token:string){if(owner!==token){owner=token;scope='';values.clear();}}
export function clearSessionViews(token?:string){if(token&&token!==owner)return;values.clear();if(typeof window!=='undefined')window.dispatchEvent(new Event('ks-session-views-cleared'));}
export function updateViewScope(token:string,next:string){activateViewSession(token);if(scope&&scope!==next)clearSessionViews(token);scope=next;}
export function readSessionView<T>(token:string,key:string):T|undefined{return token===owner?values.get(key) as T|undefined:undefined;}
export function writeSessionView<T>(token:string,key:string,value:T){if(token===owner)values.set(key,value);}
