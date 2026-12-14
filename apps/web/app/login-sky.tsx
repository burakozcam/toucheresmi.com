import type {CSSProperties} from 'react';
// A small decorative layer; stars never trigger React updates or handle pointers.
const stars=[[7,18,4.8,-2],[18,65,6.2,-5],[29,9,7.4,-1],[43,78,5.7,-4],[58,13,8.2,-6],[72,55,6.9,-3],[87,24,5.4,-1],[95,83,7.8,-7],[38,42,9.1,-4],[65,89,6.6,-2],[82,7,8.4,-5],[12,92,7.2,-6]];
export default function LoginSky(){return <div className="login-sky" aria-hidden="true"><div className="login-fixed-stars"/><div className="login-twinkle-stars">{stars.map(([x,y,d,delay],i)=><i key={i} style={{'--x':`${x}%`,'--y':`${y}%`,'--duration':`${d}s`,'--delay':`${delay}s`,'--size':i%3===0?'3px':'2px'} as CSSProperties}/>)}</div><div className="login-shooting-stars"><i/><i/><i/><i/></div></div>;}
