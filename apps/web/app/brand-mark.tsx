/** Original repository brand asset; shared by every portal and assistant. */
export default function BrandMark({className=''}:{className?:string}){
 return <span className={`brand-mark brand-original ${className}`} aria-hidden="true"><img src="/branding/kurumsal-sinav.svg" width="40" height="40" alt=""/></span>;
}
