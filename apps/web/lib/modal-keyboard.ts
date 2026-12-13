import type {KeyboardEvent} from 'react';
/** Keep focus on modal controls, including the browser's last-to-first Tab boundary. */
export function modalKeyboard(event:KeyboardEvent<HTMLDialogElement>){
 if(event.key!=='Tab')return;
 const dialog=event.currentTarget,controls=Array.from(dialog.querySelectorAll<HTMLElement>('button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex="0"]')).filter(el=>el.getClientRects().length);
 const first=controls[0],last=controls.at(-1);if(!first||!last)return;
 if(!dialog.contains(document.activeElement)){event.preventDefault();(event.shiftKey?last:first).focus()}
 else if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus()}
 else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus()}
}
