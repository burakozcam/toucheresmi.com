import Link from 'next/link';
import BrandMark from '../brand-mark';
import ThemeToggle from '../theme-toggle';
import SiteFooter from '../site-footer';
import RequestWorkspace from './workspace';
export const metadata={title:'Gizlilik Başvurusu | Kurumsal Sınav',description:'Hesabınıza ilişkin gizlilik başvurusu oluşturun ve durumunu takip edin.',robots:{index:false,follow:false}};
export default function Page(){return <main className="public-answer-page"><header className="landing-header"><Link className="brand" href="/"><BrandMark/><span>Kurumsal Sınav</span></Link><ThemeToggle/></header><article className="answer-detail"><h1>Gizlilik başvurusu</h1><p>Girişli hesabınız üzerinden bilgi alma, düzeltme, uygun durumda silme/anonimleştirme veya aktarım bilgisi talebinizi iletebilirsiniz. Hesap erişimi ve temsil yetkisi gerektiği ölçüde ayrıca doğrulanır. T.C., telefon veya kimlik belgesi eklemeyin.</p><RequestWorkspace/><p>Hesabınıza erişemiyorsanız <Link href="/contact">iletişim kanalından</Link> güvenli başvuru yolunu sorun. Kurum adına tutulan öğrenci verilerinde veri sorumlusu kurumun başvuru kanalı ayrıca kullanılabilir.</p></article><SiteFooter/></main>;}
