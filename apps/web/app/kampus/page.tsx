import type {Metadata} from 'next';
import CampusGate from './campus-gate';
import '../k-campus.css';
import './campus.css';
export const metadata:Metadata={title:'K ile Sınav Kampüsü',description:'K ile örnek sınav formunu al, işle, Türkiye sonucunu gör ve karneni aç. Oynanabilir 3B kampüs.',alternates:{canonical:'/kampus'}};
export default function CampusPage(){return <CampusGate/>}
