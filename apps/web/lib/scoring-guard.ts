/** A preview is never silently discarded by a save button or Enter submission. */
export function scoringReady(root:ParentNode=document){
 const pending=root.querySelector<HTMLElement>('[data-scoring-pending="true"],[data-scoring-invalid="true"]');
 if(!pending)return true;
 pending.scrollIntoView({block:'center',behavior:'smooth'});pending.querySelector<HTMLElement>('button,input,select')?.focus();
 window.alert('Uygulanmamış veya geçersiz puanlama değişikliği var. Önizlemeyi uygulayın ya da bilinçli olarak iptal edin; geçersiz sayıları düzeltin.');return false;
}
