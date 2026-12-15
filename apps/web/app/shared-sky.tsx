'use client';
import {createContext,useContext,useEffect,useLayoutEffect,useRef,useState,type ReactNode} from 'react';
import {usePathname,useRouter} from 'next/navigation';
import LoginSky from './login-sky';
const SkyStageContext=createContext<((id:string,active:boolean)=>void)|null>(null);
export const useSkyStage=()=>useContext(SkyStageContext);
/** One permanent copy of the original sky. Route content never owns its animation clock. */
export default function SharedSky({children}:{children:ReactNode}){
 const path=usePathname(),router=useRouter(),root=useRef<HTMLDivElement>(null),[stages,setStages]=useState<Set<string>>(new Set());
 const [stage]=useState(()=>(id:string,active:boolean)=>setStages(previous=>{const next=new Set(previous);active?next.add(id):next.delete(id);return next}));
 const full=path==='/login'||stages.size>0,home=path==='/';
 useLayoutEffect(()=>{const el=root.current;if(!el)return;document.documentElement.removeAttribute('data-sky-ready');let frame=0;
 const sync=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{const hero=document.querySelector('.ks-home-hero'),rect=hero?.getBoundingClientRect();const isFull=full||el.dataset.transition==='true';el.dataset.visible=String(isFull||home&&!!rect&&rect.bottom>0);el.dataset.active=String(!document.hidden&&(isFull||home&&!!rect&&rect.bottom>0));el.style.clipPath=isFull?'inset(0px 0px 0px 0px)':home&&rect?`inset(${Math.max(0,rect.top)}px ${Math.max(0,innerWidth-rect.right)}px ${Math.max(0,innerHeight-rect.bottom)}px ${Math.max(0,rect.left)}px round 0px)`:'inset(0px 0px 100% 0px)';if(document.documentElement.dataset.skyReady!=='true')document.documentElement.dataset.skyReady='true';})};
 el.dataset.transition='false';document.documentElement.removeAttribute('data-sky-transition');sync();const observer=new ResizeObserver(sync);observer.observe(document.body);window.addEventListener('scroll',sync,{passive:true});window.addEventListener('resize',sync);document.addEventListener('visibilitychange',sync);
 return()=>{cancelAnimationFrame(frame);observer.disconnect();window.removeEventListener('scroll',sync);window.removeEventListener('resize',sync);document.removeEventListener('visibilitychange',sync)};
 },[full,home,path]);
 useEffect(()=>{let timer:ReturnType<typeof setTimeout>|undefined;const intercept=(event:MouseEvent)=>{if(!home||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;const anchor=(event.target as Element)?.closest<HTMLAnchorElement>('a[href]');if(!anchor||anchor.target&&anchor.target!=='_self')return;const url=new URL(anchor.href,location.href);if(url.origin!==location.origin||url.pathname!=='/login')return;event.preventDefault();if(timer)return;const el=root.current!;document.documentElement.dataset.skyTransition='true';el.dataset.transition='true';el.dataset.visible='true';el.style.clipPath='inset(0px 0px 0px 0px)';router.prefetch(url.pathname+url.search);timer=setTimeout(()=>router.push(url.pathname+url.search),matchMedia('(prefers-reduced-motion: reduce)').matches?0:220)};
 document.addEventListener('click',intercept,true);return()=>{clearTimeout(timer);document.removeEventListener('click',intercept,true)};
 },[home,router]);
 return <SkyStageContext.Provider value={stage}><div ref={root} className="shared-sky" data-visible={full||home} data-full={full}><LoginSky/></div>{children}</SkyStageContext.Provider>;
}
