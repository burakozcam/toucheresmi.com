import {useId} from 'react';
/** Home illustration only. Separate socket, top, side and rounded steel surfaces. */
export default function PrivacyLock(){
 const id=useId().replace(/:/g,'');const url=(name:string)=>`url(#${id}-${name})`;
 return <svg className="privacy-metal-lock" viewBox="0 0 270 280" aria-hidden="true"><defs>
 <linearGradient id={`${id}-steel`} x1="0" x2="1"><stop stopColor="#293f56"/><stop offset=".15" stopColor="#f4faff"/><stop offset=".3" stopColor="#9eb4c6"/><stop offset=".5" stopColor="#eef7ff"/><stop offset=".72" stopColor="#526b80"/><stop offset=".87" stopColor="#cfdee8"/><stop offset="1" stopColor="#344c65"/></linearGradient>
 <linearGradient id={`${id}-face`} x1="0" y1="0" x2="1" y2=".6"><stop stopColor="#66819a"/><stop offset=".2" stopColor="#244766"/><stop offset=".6" stopColor="#102d4b"/><stop offset=".88" stopColor="#284b69"/><stop offset="1" stopColor="#6e899d"/></linearGradient>
 <linearGradient id={`${id}-side`}><stop stopColor="#45647c"/><stop offset=".25" stopColor="#1b3954"/><stop offset="1" stopColor="#071c33"/></linearGradient>
 <linearGradient id={`${id}-top`} x2=".3" y2="1"><stop stopColor="#b0c3d0"/><stop offset=".35" stopColor="#55738c"/><stop offset="1" stopColor="#203e5a"/></linearGradient>
 <pattern id={`${id}-brush`} width="4" height="3" patternUnits="userSpaceOnUse"><path d="M0 .5H4" stroke="#dceeff" strokeOpacity=".065" strokeWidth=".5"/></pattern>
 <radialGradient id={`${id}-shadow`}><stop stopColor="#02132e" stopOpacity=".5"/><stop offset="1" stopColor="#02132e" stopOpacity="0"/></radialGradient>
 </defs><ellipse cx="145" cy="256" rx="108" ry="17" fill={url('shadow')}/>
 <path d="M64 126L84 110H216L204 126Z" fill={url('top')} stroke="#8ea7ba" strokeWidth="1"/>
 <ellipse cx="91" cy="120" rx="15" ry="5" fill="#06192c"/><ellipse cx="178" cy="120" rx="15" ry="5" fill="#06192c"/>
 <g className="privacy-steel-shackle"><path d="M91 132V80C91 19 178 19 178 80V132" fill="none" stroke="#152e46" strokeWidth="26"/><path d="M91 132V80C91 19 178 19 178 80V132" fill="none" stroke={url('steel')} strokeWidth="22"/><path d="M85 112V79C85 47 106 34 126 34" fill="none" stroke="#f6fbff" strokeOpacity=".7" strokeWidth="2" strokeLinecap="round"/></g>
 <path d="M204 126L224 110V231Q224 241 211 246L197 252Z" fill={url('side')} stroke="#516e86" strokeWidth="1"/>
 <rect x="58" y="123" width="148" height="128" rx="16" fill={url('face')} stroke="#738da5" strokeWidth="1.5"/>
 <rect x="60" y="125" width="144" height="124" rx="15" fill={url('brush')}/>
 <path d="M64 143Q64 129 78 129H187" fill="none" stroke="#d0e4f0" strokeOpacity=".5"/>
 <path d="M66 236Q66 245 79 245H189" fill="none" stroke="#06192f" strokeOpacity=".7" strokeWidth="3"/>
 <ellipse cx="132" cy="184" rx="18" ry="20" fill="#09233b" stroke="#7490a5" strokeWidth="1.5"/>
 <path d="M132 172a7 7 0 0 0-4 13l-3 12h14l-3-12a7 7 0 0 0-4-13" fill="#020c19" stroke="#34536c" strokeWidth="1"/>
 <path d="M129 175a4 4 0 0 0-2 7" stroke="#000" strokeWidth="2" fill="none"/>
 </svg>;
}
