import {useId} from 'react';
import styles from './privacy-lock.module.css';
/** Home illustration only. Titanium body and a long captive leg: the short leg leaves its socket before closure. */
export default function HomePrivacyLock(){
 const id=useId().replace(/:/g,'');const url=(name:string)=>`url(#${id}-${name})`;
 return <svg className={"privacy-metal-lock "+styles.lock} viewBox="0 0 270 280" aria-hidden="true"><defs>
 <linearGradient id={`${id}-steel`} x1="0" x2="1"><stop stopColor="#333a43"/><stop offset=".15" stopColor="#aeb8c2"/><stop offset=".3" stopColor="#586675"/><stop offset=".5" stopColor="#c7d0d5"/><stop offset=".72" stopColor="#46515c"/><stop offset=".87" stopColor="#939fa8"/><stop offset="1" stopColor="#303842"/></linearGradient>
 <linearGradient id={`${id}-face`} x1="0" y1="0" x2="1" y2=".6"><stop stopColor="#606972"/><stop offset=".2" stopColor="#343c45"/><stop offset=".6" stopColor="#212730"/><stop offset=".88" stopColor="#3c444d"/><stop offset="1" stopColor="#737d85"/></linearGradient>
 <linearGradient id={`${id}-side`}><stop stopColor="#444d57"/><stop offset=".25" stopColor="#272e36"/><stop offset="1" stopColor="#171c23"/></linearGradient>
 <linearGradient id={`${id}-top`} x2=".3" y2="1"><stop stopColor="#a2acb4"/><stop offset=".35" stopColor="#5a646e"/><stop offset="1" stopColor="#323b44"/></linearGradient>
 <pattern id={`${id}-brush`} width="4" height="3" patternUnits="userSpaceOnUse"><path d="M0 .5H4" stroke="#e0e5e9" strokeOpacity=".065" strokeWidth=".5"/></pattern>
 <radialGradient id={`${id}-shadow`}><stop stopColor="#02132e" stopOpacity=".5"/><stop offset="1" stopColor="#02132e" stopOpacity="0"/></radialGradient>
 </defs><ellipse cx="145" cy="256" rx="108" ry="17" fill={url('shadow')}/>
 <path d="M64 126L84 110H216L204 126Z" fill={url('top')} stroke="#89939b" strokeWidth="1"/>
 <ellipse cx="91" cy="120" rx="15" ry="5" fill="#06192c"/><ellipse cx="178" cy="120" rx="15" ry="5" fill="#06192c"/>
 <g className={"privacy-steel-shackle "+styles.shackle}><path d="M91 156V80C91 19 178 19 178 80V132" fill="none" stroke="#152e46" strokeWidth="26"/><path d="M91 156V80C91 19 178 19 178 80V132" fill="none" stroke={url('steel')} strokeWidth="22"/><path d="M85 112V79C85 47 106 34 126 34" fill="none" stroke="#f6fbff" strokeOpacity=".35" strokeWidth="1.2" strokeLinecap="round"/></g>
 <path d="M204 126L224 110V231Q224 241 211 246L197 252Z" fill={url('side')} stroke="#555f68" strokeWidth="1"/>
 <rect x="58" y="123" width="148" height="128" rx="8" fill={url('face')} stroke="#828c95" strokeWidth="1.5"/>
 <rect x="60" y="125" width="144" height="124" rx="7" fill={url('brush')}/>
 <path d="M64 143Q64 129 78 129H187" fill="none" stroke="#c5cdd3" strokeOpacity=".5"/>
 <path d="M66 236Q66 245 79 245H189" fill="none" stroke="#10151b" strokeOpacity=".7" strokeWidth="3"/>
 <ellipse cx="132" cy="184" rx="18" ry="20" fill="#161b21" stroke="#78838c" strokeWidth="1.5"/>
 <path d="M132 172a7 7 0 0 0-4 13l-3 12h14l-3-12a7 7 0 0 0-4-13" fill="#080b10" stroke="#333d47" strokeWidth="1"/>
 <path d="M129 175a4 4 0 0 0-2 7" stroke="#000" strokeWidth="2" fill="none"/>
 </svg>;
}
