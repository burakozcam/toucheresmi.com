export const PRIVACY_CATEGORY='Kişisel Veriler ve Gizlilik';
export const privacyRequestKinds=['Bilgi alma','Veri düzeltme','Silme veya anonimleştirme talebi','Aktarım bilgisi','Diğer ilgili kişi hakları'] as const;
export function privacyDeadline(createdAt:Date|string){return new Date(+new Date(createdAt)+30*86400_000);}
export function privacyDeadlineState(createdAt:Date|string,status:string,now=new Date()){
 const deadline=privacyDeadline(createdAt),remaining=Math.ceil((+deadline-+now)/86400_000);
 return {deadlineAt:deadline.toISOString(),remainingDays:remaining,warning:status!=='RESOLVED'&&remaining<=3,overdue:status!=='RESOLVED'&&+deadline<+now};
}
export const retentionKinds=['optical-source','excel-upload','temporary-pdf','temporary-zip','session','error-log','share','exam-result','student-account','closed-school','backup'] as const;
export function retentionDraft(){return {status:'LEGAL_REVIEW_REQUIRED',automaticDestruction:false,policies:retentionKinds.map(kind=>({kind,retentionDays:null,approved:false})),temporaryFiles:'İşlem için oluşturulan geçici dosyalar finally/stream close ile temizlenmeli. Kalıcı kaynak arşivleri ayrı saklama kararı gerektirir.',restores:'Geri yüklemeden önce onaylı imha kaydıyla karşılaştırma gerekir; eski yedekler silinen erişimleri yeniden açmamalıdır.'};}
