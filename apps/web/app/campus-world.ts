/** One world definition for simulation, rendering, navigation and minimap. */
export type Point={x:number;z:number};
export const bounds={left:-50,right:50,back:-50,front:50};
export const stations=[{x:-28,z:-26,name:'Sınav Teslim Noktası'},{x:28,z:-26,name:'kurumsalsinav.com'},{x:28,z:26,name:'Türkiye Geneli Sonuç'},{x:-28,z:26,name:'Karne Binası'}];
export const roads=[{width:7,points:[{x:-28,z:-30},{x:28,z:-30},{x:34,z:-24},{x:34,z:24},{x:28,z:30},{x:-28,z:30},{x:-34,z:24},{x:-34,z:-24},{x:-28,z:-30}]},{width:5,points:[{x:-34,z:8},{x:-12,z:8},{x:0,z:10},{x:12,z:8},{x:34,z:8}]}];
export const obstacles=[{id:'delivery',x:-28,z:-35,w:7,d:6,height:4,kind:'stone' as const,facing:1,name:stations[0].name},{id:'evaluation',x:28,z:-35,w:9,d:7,height:4.6,kind:'stone' as const,facing:1,name:stations[1].name},{id:'map',x:28,z:35,w:10,d:5,height:.8,kind:'stone' as const,facing:-1,name:stations[2].name},{id:'report',x:-28,z:35,w:8,d:6,height:4,kind:'stone' as const,facing:-1,name:stations[3].name},{id:'library',x:0,z:0,w:9,d:7,height:4.5,kind:'stone' as const,facing:1,name:'KÜTÜPHANE'},{id:'plaza-curb',x:8,z:0,w:.45,d:9,height:.24,kind:'curb' as const,facing:1,name:''}];
export const start={x:-33,z:-24},parking={x:-30,z:-23};
export const seed=(n:number)=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)};
export function segmentDistance(p:Point,a:Point,b:Point){const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(p.x-a.x-t*dx,p.z-a.z-t*dz)}
export function roadDistance(p:Point){let best=Infinity;for(const road of roads)for(let i=1;i<road.points.length;i++)best=Math.min(best,segmentDistance(p,road.points[i-1],road.points[i]));return best}
const clusters=[[-20,-21],[-4,-22],[15,-21],[24,-12],[24,2],[24,19],[-23,-12],[-24,3],[-22,20],[-13,22],[7,22],[16,21],[-42,-34],[42,35]];
export const trees=clusters.flatMap(([x,z],c)=>Array.from({length:4},(_,j)=>{const n=c*4+j;return{id:'tree-'+n,x:x+(seed(n+1)-.5)*7,z:z+(seed(n+44)-.5)*7,scale:.85+seed(n+90)*.45,rotation:seed(n+300)*Math.PI*2,radius:.3+seed(n+90)*.1}})).filter(t=>roadDistance(t)>4.3&&!obstacles.some(o=>Math.abs(t.x-o.x)<o.w/2+2&&Math.abs(t.z-o.z)<o.d/2+2));
export function hit(p:Point,r=.5):{id:string;kind:'wood'|'stone'|'curb';tree?:number}|null{
 if(p.x<bounds.left+r||p.x>bounds.right-r||p.z<bounds.back+r||p.z>bounds.front-r)return{id:'boundary',kind:'stone'};
 for(const o of obstacles)if(Math.abs(p.x-o.x)<o.w/2+r&&Math.abs(p.z-o.z)<o.d/2+r)return{id:o.id,kind:o.kind};
 for(let i=0;i<trees.length;i++)if(Math.hypot(p.x-trees[i].x,p.z-trees[i].z)<r+trees[i].radius)return{id:trees[i].id,kind:'wood',tree:i};return null;
}
export function walkable(p:Point,r=.5){return !hit(p,r)}
export function clearLine(a:Point,b:Point,r=.5){const d=Math.hypot(a.x-b.x,a.z-b.z),steps=Math.ceil(d/.25);for(let i=1;i<=steps;i++)if(!walkable({x:a.x+(b.x-a.x)*i/steps,z:a.z+(b.z-a.z)*i/steps},r))return false;return true}
export const world={bounds,stations,roads,obstacles,trees,start,parking};
