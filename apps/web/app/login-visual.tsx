type EntryType='dealer'|'institution'|'member'|'temporary'|'student'|'parent'|'admin';
const descriptions={general:'Eğitim ve öğrenme ortamı',dealer:'Eğitim yayınları ve kurumlar arası iş birliği',institution:'Modern bir eğitim kurumu',member:'Bilgisayarında eğitim araçlarını kullanan üye',temporary:'Zaman sınırlı erişim ve saat',student:'Kitaplarıyla ders çalışan öğrenci',admin:'Kod editörü ve sistem yönetimi'};
export default function LoginVisual({type}:{type?:EntryType|null}){
 const illustration=type==='parent'?'student':type??'general';
 return <aside className="login-visual" data-illustration={illustration} aria-label={descriptions[illustration]}><img src={`/illustrations/v178/login-${illustration}.svg`} width={520} height={440} alt="" fetchPriority="high"/></aside>;
}
