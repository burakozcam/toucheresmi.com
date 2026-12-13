/** Original repository brand asset; shared by every portal and assistant. */
export default function BrandMark({className=''}:{className?:string}){
 return <span className={`brand-mark brand-original ${className}`} aria-hidden="true"><img src="/branding/kurumsal-sinav.svg" width="40" height="40" alt=""/></span>;
}

/** Exact K path from /branding/kurumsal-sinav.svg, without the navigation tile. */
export function BrandWatermark({className=''}:{className?:string}){
 return <svg className={`brand-watermark ${className}`} viewBox="0 0 64 64" fill="currentColor" aria-hidden="true" focusable="false"><path d="M17 13h9v17l16-17h12L35 31l19 20H42L29 37l-3 3v11h-9z"/></svg>;
}
