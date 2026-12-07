import CampusGate from './campus-gate';
import '../k-campus.css';
import './campus.css';
import { publicPageMetadata } from '../../lib/seo';
export const metadata = publicPageMetadata({ path: '/kampus', title: 'K ile Sınav Kampüsü', description: 'Örnek sınav formunu çöz, sonuçlarını ve karneni görüntüle. Kurumsal Sınav’ın oynanabilir 3B sınav kampüsünü keşfet.' });
export default function CampusPage(){return <CampusGate/>}
