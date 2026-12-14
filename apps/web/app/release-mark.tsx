import { SITE_VERSION } from "../config/site";
export default function ReleaseMark({academicYear}:{academicYear?:string}){return <><span className="version-badge">{SITE_VERSION}</span>{academicYear&&<> <span className="academic-year">{academicYear}</span></>}</>;}
