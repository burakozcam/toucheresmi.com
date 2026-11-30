/** A shared zero line and equal scale for positive/negative net observations. */
export function signedNetBar(net:number,questions:number){
 const ratio=questions>0?Math.max(-1,Math.min(1,net/questions)):0;
 return {height:`${Math.abs(ratio)*50}%`,...(ratio<0?{top:'50%',bottom:undefined,transformOrigin:'top'}:{top:undefined,bottom:'50%',transformOrigin:'bottom'})};
}
