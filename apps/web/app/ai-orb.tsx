'use client';
import {useEffect,useRef} from 'react';
import './ai-orb.css';
export type OrbState='idle'|'requesting-permission'|'listening'|'processing'|'speaking'|'muted'|'reconnecting'|'ended'|'error';
/** Draws refracted light ribbons inside a glass volume. No textures or 3D runtime. */
export default function AiOrb({state='idle',size='small',level}:{state?:OrbState;size?:'small'|'large';level?:()=>number}){
 const canvas=useRef<HTMLCanvasElement>(null),invalidate=useRef<(()=>void)|null>(null),live=useRef({state,level});live.current={state,level};
 useEffect(()=>{invalidate.current?.()},[state]);
 useEffect(()=>{const el=canvas.current;if(!el)return;const ctx=el.getContext('2d',{alpha:true});if(!ctx)return;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');let frame=0,visible=false,painted=true,last=0,phase=0,disposed=false;
  const pixels=(size==='large'?280:48)*Math.min(devicePixelRatio||1,1.5);el.width=el.height=pixels;
  function draw(time:number){if(!ctx||!el||disposed)return;const animate=visible&&painted&&!document.hidden&&!motion.matches;
   if(animate)frame=requestAnimationFrame(draw);if(animate&&time-last<(size==='large'?33:66))return;
   const dt=Math.min(.06,(time-last)/1000||0);last=time;const {state,level}=live.current;
   const measured=state==='listening'?Math.max(0,Math.min(1,level?.()??0)):0;
   phase+=motion.matches?0:dt*(state==='processing'?.8:state==='speaking'?.65:.22);const t=phase;
   ctx.clearRect(0,0,pixels,pixels);ctx.save();ctx.scale(pixels/300,pixels/300);ctx.translate(150,150);
   const intensity=state==='muted'||state==='ended'?.35:1;
   const pulse=motion.matches?0:state==='speaking'?Math.sin(t*5)*1.8:measured*7;
   const r=118+pulse;ctx.globalAlpha=intensity;
   ctx.shadowColor='#5e6cb72a';ctx.shadowBlur=16;const base=ctx.createRadialGradient(-42,-55,5,10,10,155);
   base.addColorStop(0,'#f2fbff');base.addColorStop(.27,'#c2dcec');base.addColorStop(.53,'#8b9fda');base.addColorStop(.77,'#4f5e9b');base.addColorStop(1,'#162643');
   ctx.fillStyle=base;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;ctx.clip();
   // Each ribbon bends independently; the sphere itself never spins.
   const colors=[['#f5ffffdd','#88c9e6a0','#6476c633'],['#d7e7ffbd','#9990d4c0','#26395766'],['#daeaffcc','#adc0f5a0','#626cb733'],['#bfe9ff88','#dcd7ffb0','#4e6d9544']];
   for(let j=0;j<4;j++){
    ctx.save();ctx.rotate(-.55+j*.28+Math.sin(t*.45+j)*.16);
    const shift=-76+j*43+Math.sin(t*.7+j*1.8)*20,flow=Math.cos(t*.55+j)*28;
    ctx.beginPath();ctx.moveTo(-165,shift);
    ctx.bezierCurveTo(-72,shift-74+flow,-25,shift+94-flow,165,shift-43);
    ctx.bezierCurveTo(90,shift+20,15,shift+100+flow,-84,shift+24);ctx.bezierCurveTo(-118,shift+8,-142,shift+17,-165,shift);
    const ribbon=ctx.createLinearGradient(-50,-90,65,95);colors[j].forEach((c,i)=>ribbon.addColorStop(i/2,c));ctx.fillStyle=ribbon;ctx.fill();
    ctx.beginPath();ctx.moveTo(-165,shift);ctx.bezierCurveTo(-72,shift-74+flow,-25,shift+94-flow,165,shift-43);ctx.lineWidth=.8;ctx.strokeStyle=j%2?'#e8e8ff62':'#f0fbff88';ctx.stroke();ctx.restore();
   }
   const gloss=ctx.createRadialGradient(-40,-66,3,-20,-28,125);gloss.addColorStop(0,'#ffffffc9');gloss.addColorStop(.35,'#ffffff25');gloss.addColorStop(.7,'#ffffff00');gloss.addColorStop(1,'#05152d55');ctx.fillStyle=gloss;ctx.fillRect(-150,-150,300,300);
   ctx.beginPath();ctx.ellipse(-35,-67,47,19,-.4,0,Math.PI*2);ctx.fillStyle='#ffffff26';ctx.fill();
   ctx.beginPath();ctx.arc(0,0,r-1,0,Math.PI*2);ctx.strokeStyle=state==='error'?'#ca9296aa':'#f4faff75';ctx.lineWidth=2;ctx.stroke();ctx.restore();
  }
  function update(){cancelAnimationFrame(frame);painted=getComputedStyle(el!).visibility!=='hidden'&&!!el!.getClientRects().length;last=performance.now();draw(last)}invalidate.current=update;
  const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;update()});observer.observe(el);
  const visibility=new MutationObserver(update);let ancestor:Element|null=el;while(ancestor){visibility.observe(ancestor,{attributes:true,attributeFilter:['class','style','hidden']});ancestor=ancestor.parentElement}
  document.addEventListener('visibilitychange',update);motion.addEventListener('change',update);draw(performance.now());
  return()=>{disposed=true;invalidate.current=null;cancelAnimationFrame(frame);observer.disconnect();visibility.disconnect();document.removeEventListener('visibilitychange',update);motion.removeEventListener('change',update)};
 },[size]);
 return <span className="ai-orb" data-size={size} data-state={state} aria-hidden="true"><canvas ref={canvas}/></span>;
}
