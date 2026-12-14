import ToolsDashboard from '../tools-dashboard';
import SiteFooter from '../site-footer';
import {publicPageMetadata} from '../../lib/seo';
export const metadata=publicPageMetadata({path:'/pdf-optik-donusturucu',title:"PDF'den Optik TXT Oluşturucu",description:'Okulizyon, Fernus ve AKBİM öğrenci karnelerindeki cevapları cihazınızda inceleyerek 7108 – Ortaokul TXT oluşturun.'});
export default function Page(){return <div className="public-answer-page"><ToolsDashboard initialTool="optical-txt"/><SiteFooter/></div>;}
