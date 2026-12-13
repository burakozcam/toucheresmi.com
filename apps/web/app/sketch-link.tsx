'use client';
import Link from 'next/link';
import {useEffect,useRef} from 'react';
/** One visible entrance; finite redraw on pointer/focus, static reduced-motion and no rAF. */
export default function SketchLink({href,children,className=''}:{href:string;children:React.ReactNode;className?:string}){const root=useRef<HTMLAnchorElement>(null);
 useEffect(()=>{const node=root.current!,motion=matchMedia('(prefers-reduced-motion: reduce)');let seen=false,visible=false,disposed=false,animations:Animation[]=[];node.dataset.sketchReady='true';
  const cancel=()=>{animations.forEach(a=>a.cancel());animations=[]};
  const draw=()=>{cancel();if(motion.matches){node.dataset.sketchReduced='true';return}delete node.dataset.sketchReduced;seen=true;delete node.dataset.sketchDrawn;node.querySelectorAll<SVGPathElement>('path').forEach((p,i)=>{const a=p.animate([{strokeDashoffset:1},{strokeDashoffset:0}],{duration:i?180:620,delay:i?490:0,easing:'ease-out',fill:'both'});animations.push(a)});void animations.at(-1)?.finished.then(()=>{if(!disposed)node.dataset.sketchDrawn='true'}).catch(()=>{})};
  const sync=()=>{const play=visible&&!document.hidden;if(play&&!seen)draw();animations.forEach(a=>{if(a.playState!=='finished')play?a.play():a.pause()})};
  const replay=()=>{if(!document.hidden)draw()};const preference=()=>{cancel();node.dataset.sketchDrawn='true';node.dataset.sketchReduced=String(motion.matches);if(!motion.matches&&visible&&!seen)draw()};
  const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()},{threshold:.25});observer.observe(node);if(motion.matches)node.dataset.sketchReduced='true';motion.addEventListener('change',preference);document.addEventListener('visibilitychange',sync);node.addEventListener('pointerenter',replay);node.addEventListener('focus',replay);
  return()=>{disposed=true;cancel();observer.disconnect();motion.removeEventListener('change',preference);document.removeEventListener('visibilitychange',sync);node.removeEventListener('pointerenter',replay);node.removeEventListener('focus',replay)};
 },[]);
 return <Link prefetch={false} ref={root} href={href} className={`sketch-link ${className}`}><span>{children}</span><svg className="sketch-link-arrow" viewBox="0 0 118 62" fill="none" aria-hidden="true"><path pathLength="1" d="M8 49 C29 53 65 44 62 24 C59 5 33 9 35 27 C38 46 78 38 104 17"/><path pathLength="1" d="M84 16 Q95 21 108 12 Q107 25 102 34"/></svg></Link>;
}
