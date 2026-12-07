import type {Metadata} from "next";
import ToolsDashboard from "../tools-dashboard";

export const metadata:Metadata={title:"PDF ve Görsel Araçları",description:"PDF, Excel ve görsel dosyalarını düzenleme ve dönüştürme araçları.",robots:{index:false,follow:false}};
export default function ToolsPage(){return <ToolsDashboard/>;}
