import type {Metadata} from 'next';
import DemoStudentPanel from '../../demo-student-panel';
export const metadata:Metadata={title:'Öğrenci Paneli Demo | Kurumsal Sınav',description:'Kurgusal sınavlar, öğrenci asistanı ve çalışma araçlarını üyelik olmadan keşfedin.',alternates:{canonical:'/demo/ogrenci'}};
export default function DemoPage(){return <DemoStudentPanel/>}
