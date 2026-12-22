/** Bounded SVG coordinates for actual comparable net values, including zero and negatives. */
export function netTrend(values:number[]){
 if(!values.length||values.length>10||values.some(v=>!Number.isFinite(v)))return null;
 const min=Math.min(0,...values),max=Math.max(1,...values),y=(v:number)=>25+(max-v)/(max-min)*85;
 const points=values.map((value,index)=>({value,x:values.length===1?140:26+index*228/(values.length-1),y:y(value)}));
 return {min,max,zeroY:y(0),points,polyline:points.map(p=>p.x+','+p.y).join(' ')};
}
