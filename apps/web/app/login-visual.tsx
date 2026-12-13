import {BrandWatermark} from './brand-mark';
type EntryType='dealer'|'institution'|'member'|'temporary'|'student'|'parent'|'admin';
const descriptions={general:'Eğitim ve öğrenme ortamı',dealer:'Eğitim yayınları ve kurumlar arası iş birliği',institution:'Modern bir eğitim kurumu',member:'Bilgisayarında eğitim araçlarını kullanan üye',temporary:'Zaman sınırlı erişim ve saat',student:'Kitaplarıyla ders çalışan öğrenci',admin:'Kod editörü ve sistem yönetimi'};
const introductions={
 general:['KurumsalSınav','Hesabınıza uygun giriş türünü seçin.'],
 dealer:['Bayi Girişi','Eğitim yayınlarınızı ve kurumlarınızı yönetin.'],
 institution:['Kurum Girişi','Sınav ve değerlendirme süreçlerinizi yönetin.'],
 member:['Üye Girişi','Eğitim ve belge araçlarına erişin.'],
 temporary:['Geçici Giriş','Geçici erişim bilgilerinizle giriş yapın.'],
 student:['Öğrenci Girişi','Sınav sonuçlarınızı ve gelişiminizi takip edin.'],
 admin:['Yönetici Girişi','Platform yönetim araçlarına erişin.'],
};
export default function LoginVisual({type,featured=false}:{type?:EntryType|null;featured?:boolean}){
 const illustration=type==='parent'?'student':type??'general';
 if(featured)return <aside className="login-visual login-visual-featured" data-illustration={illustration} aria-label={descriptions[illustration]}>
  <BrandWatermark className="login-watermark"/>
  <div className="login-visual-copy"><h2>{introductions[illustration][0]}</h2><p>{introductions[illustration][1]}</p></div>
  <div className="login-art-stack">{(['general','dealer','institution','member','temporary','student','admin'] as const).map(kind=><img key={kind} src={`/illustrations/v178/login-${kind}.svg`} width={520} height={440} alt="" aria-hidden="true" data-active={kind===illustration} loading="eager" decoding="async"/>)}</div>
 </aside>;
 return <aside className="login-visual" data-illustration={illustration} aria-label={descriptions[illustration]}><img src={`/illustrations/v178/login-${illustration}.svg`} width={520} height={440} alt="" fetchPriority="high"/></aside>;
}
