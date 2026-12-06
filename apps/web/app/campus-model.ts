/** Deterministic, frame-independent campus simulation; no DOM, network or student data. */
export type Point={x:number;z:number};
export const bounds={left:-5,right:35,back:-19,front:22};
export const stations=[{x:3,z:2.25,name:'Sınav Teslim Noktası'},{x:26,z:-10,name:'kurumsalsinav.com'},{x:26,z:14,name:'Türkiye Geneli Sonuç'},{x:3,z:14,name:'Karne Binası'}];
export const obstacles=[{x:3,z:-1,w:3.8,d:3.2},{x:26,z:-13.2,w:3.8,d:3.2},{x:26,z:10,w:7.4,d:4},{x:3,z:10.8,w:3.8,d:3.2},{x:15,z:0,w:6,d:5}];
export const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z);
export function walkable(p:Point,r=.5){return p.x>=bounds.left+r&&p.x<=bounds.right-r&&p.z>=bounds.back+r&&p.z<=bounds.front-r&&!obstacles.some(o=>Math.abs(p.x-o.x)<o.w/2+r&&Math.abs(p.z-o.z)<o.d/2+r)}
export function move(from:Point,to:Point,travel:number,r=.5){const d=distance(from,to);if(!d)return {...from};const amount=Math.min(d,travel),n=Math.max(1,Math.ceil(amount/.12)),dx=(to.x-from.x)/d*amount/n,dz=(to.z-from.z)/d*amount/n,p={...from};for(let i=0;i<n;i++){if(walkable({x:p.x+dx,z:p.z},r))p.x+=dx;if(walkable({x:p.x,z:p.z+dz},r))p.z+=dz;}return p}
/** Grid routes are computed on destination changes, never for every rendered frame. */
export function route(from:Point,to:Point,r=.5):Point[]{
 if(!walkable(to,r))return[];const key=(p:Point)=>`${p.x},${p.z}`,start={x:Math.round(from.x),z:Math.round(from.z)},goal={x:Math.round(to.x),z:Math.round(to.z)};
 const open=[start],parents=new Map<string,Point>(),cost=new Map([[key(start),0]]),closed=new Set<string>();
 for(let limit=0;open.length&&limit<2000;limit++){open.sort((a,b)=>(cost.get(key(a))!+distance(a,goal))-(cost.get(key(b))!+distance(b,goal)));const p=open.shift()!,k=key(p);if(closed.has(k))continue;closed.add(k);if(distance(p,goal)<.1){const result=[to];let v=p;while(key(v)!==key(start)){result.unshift(v);v=parents.get(key(v))!}return result;}
 for(const d of [{x:1,z:0},{x:-1,z:0},{x:0,z:1},{x:0,z:-1}]){const q={x:p.x+d.x,z:p.z+d.z},qk=key(q),g=cost.get(k)!+1;if(walkable(q,r)&&g<(cost.get(qk)??Infinity)){cost.set(qk,g);parents.set(qk,p);open.push(q)}}}return[];
}
export type Journey={stage:number;marks:number;elapsed:number;reportShown:boolean};
export const freshJourney=():Journey=>({stage:0,marks:0,elapsed:0,reportShown:false});
export function advance(j:Journey,p:Point,dt:number){const next={...j};if(j.stage>=4||distance(p,stations[j.stage])>1.9)return next;if(j.stage===1){next.elapsed+=Math.min(.05,Math.max(0,dt));next.marks=Math.min(10,Math.floor(next.elapsed/.18));if(next.marks<10)return next;}next.stage++;return next}
export const dialogueLines=[
 'Türkiye geneli örnek sonucumu tek yerde görmek hoşuma gidiyor.','Bu kez hangi konuyu tekrar edeceğimi daha iyi anladım.','Karneme bakıp çalışma planımı düzenledim.','Net ile puanın aynı şey olmadığını öğrendim.','Kitapçık türünü kontrol etmek iyi bir başlangıç.','Boş bıraktığım sorulara yeniden bakacağım.','Konu videosunu bulunca örnek çözümü kendim deniyorum.','Sonuçları aynı soru sayısıyla karşılaştırmak daha anlaşılır.','Kurum ortalaması gruba bağlı; tek başına hedef değil.','Hata defterime sadece cevabı değil nedenini de yazdım.','Bugün kısa bir tekrar ve mola planladım.','Optik formda satır kaydırmamak için numarayı kontrol ediyorum.','Sınav bittikten sonra yanlışımı açıklamak iyi geliyor.','Bir sınav bütün öğrenme yolculuğunu anlatmaz.','Eksik konuyu küçük parçalara ayırarak çalışacağım.','Karneye ulaşmak için kişisel erişim gerekiyor.','Çalışma planında dinlenmeye de yer açtım.','Önceki denememdeki hatamı bu kez fark ettim.','İlgili videodan sonra benzer bir soruyu çözeceğim.','Sıralamayı okurken katılım sayısına da bakıyorum.','Bu kampüsteki bütün sonuçlar kurgusal örnekler.','Formu aldım; şimdi işleme noktasına gidiyorum.'
];
export type Npc={id:number;point:Point;journey:Journey;path:Point[];wait:number;happy:number;line:number;stuck:number};
export type Animal={point:Point;target:Point;flee:number;cooldown:number;kind:'cat'|'dog'};
export type CampusModel=ReturnType<typeof createModel>;
export function createModel(){return{point:{x:0,z:4.5},journey:freshJourney(),vehicle:{point:{x:4,z:5},heading:0,speed:0,height:0,vy:0,nitro:100,exhausted:false,lights:false,signal:0 as -1|0|1},driving:false,path:[] as Point[],npcs:Array.from({length:10},(_,id)=>({id,point:{x:-2+id*.65,z:5+id%3},journey:freshJourney(),path:[] as Point[],wait:id*.65,happy:0,line:id,stuck:0})),animals:([{kind:'cat',point:{x:7,z:4},target:{x:9,z:6}},{kind:'dog',point:{x:19,z:14},target:{x:21,z:16}}] as const).map(a=>({...a,point:{...a.point},target:{...a.target},flee:0,cooldown:0})) as Animal[],time:0,social:0,conversation:null as null|number,dialogueIndex:0,reportRequested:false}}
export function nearestNpc(m:CampusModel){if(m.driving)return null;return m.npcs.filter(n=>distance(n.point,m.point)<2.8).sort((a,b)=>distance(a.point,m.point)-distance(b.point,m.point))[0]??null}
export function toggleVehicle(m:CampusModel){if(!m.driving){if(distance(m.point,m.vehicle.point)>2.8)return false;m.driving=true;m.point={...m.vehicle.point};m.path=[];return true}for(const delta of [{x:2,z:0},{x:-2,z:0},{x:0,z:2},{x:0,z:-2}]){const p={x:m.vehicle.point.x+delta.x,z:m.vehicle.point.z+delta.z};if(walkable(p)&&route(m.vehicle.point,p).length){m.point=p;m.driving=false;m.vehicle.speed=0;m.path=[];return true}}return false}
export function action(m:CampusModel,key:string){if(key==='f')return toggleVehicle(m);if(key==='t'&&!m.driving){const n=nearestNpc(m);if(n){m.conversation=n.id;m.dialogueIndex=(m.dialogueIndex+1)%dialogueLines.length;return true}}if(!m.driving||!['l','q','e',' '].includes(key))return false;if(key==='l')m.vehicle.lights=!m.vehicle.lights;if(key==='q')m.vehicle.signal=m.vehicle.signal===-1?0:-1;if(key==='e')m.vehicle.signal=m.vehicle.signal===1?0:1;if(key===' '&&m.vehicle.height===0)m.vehicle.vy=5;return true}
function randomTarget(seed:number):Point{const p={x:-2+(Math.sin(seed*12.9898)*.5+.5)*34,z:-15+(Math.cos(seed*4.1414)*.5+.5)*33};return walkable(p)?p:{x:12,z:8}}
function follow(point:Point,path:Point[],travel:number,r=.5){if(!path.length)return point;const p=move(point,path[0],travel,r);if(distance(p,path[0])<.15)path.shift();return p}
export function tick(m:CampusModel,input:Set<string>,seconds:number){const dt=Math.max(0,Math.min(.05,seconds));m.time+=dt;if(m.conversation!==null)return;
 let dx=Number(input.has('d')||input.has('arrowright'))-Number(input.has('a')||input.has('arrowleft')),dz=Number(input.has('s')||input.has('arrowdown'))-Number(input.has('w')||input.has('arrowup'));
 const v=m.vehicle,manual=!!(dx||dz);if(manual)m.path=[];const nitro=m.driving&&manual&&input.has('shift')&&v.nitro>0&&!v.exhausted,speed=m.driving?(nitro?12:7):3.5;
 if(!input.has('shift')&&v.nitro>=20)v.exhausted=false;
 if(m.driving){v.nitro=Math.max(0,Math.min(100,v.nitro+(nitro?-26:12)*dt));if(v.nitro===0)v.exhausted=true;v.speed=manual?speed:0;}
 if(v.vy||v.height){v.vy-=12*dt;v.height=Math.max(0,v.height+v.vy*dt);if(v.height===0)v.vy=0}
 if(manual){const p=move(m.point,{x:m.point.x+dx*100,z:m.point.z+dz*100},speed*dt,m.driving?.85:.5);m.point=p;if(m.driving)v.heading=Math.atan2(dx,dz)}else if(m.path.length)m.point=follow(m.point,m.path,speed*dt,m.driving?.85:.5);
 if(m.driving)v.point={...m.point};const old=m.journey;m.journey=advance(old,m.point,dt);if(m.journey.stage===4&&!m.journey.reportShown){m.journey.reportShown=true;m.reportRequested=true}
 for(const n of m.npcs){n.happy=Math.max(0,n.happy-dt);if(n.wait>0){n.wait-=dt;continue}if(m.social>0&&(n.id===0||n.id===1))continue;const previous=n.point;
 if(!n.path.length){const target=n.journey.stage<4?stations[n.journey.stage]:randomTarget(n.id*31+Math.floor(m.time/4));n.path=route(n.point,target);}
 n.point=follow(n.point,n.path,(1.5+n.id*.055)*dt);n.stuck=distance(previous,n.point)<.001?n.stuck+dt:0;
 if(n.stuck>2){n.path=route(n.point,n.journey.stage<4?stations[n.journey.stage]:randomTarget(m.time+n.id));n.stuck=0}
 const stage=n.journey.stage;n.journey=advance(n.journey,n.point,dt);if(n.journey.stage!==stage){n.path=[];n.wait=.3+n.id*.03;if(n.journey.stage===4){n.happy=3;n.wait=3}}
 }
 // At most one short pair conversation; player dialogue takes priority.
 m.social=Math.max(0,m.social-dt);if(m.social===0&&Math.floor(m.time)%24===18&&distance(m.npcs[0].point,m.npcs[1].point)<5)m.social=3;
 for(let i=0;i<m.animals.length;i++){const a=m.animals[i];a.cooldown=Math.max(0,a.cooldown-dt);const d=distance(a.point,m.point);if(d<3&&a.cooldown===0){const away={x:a.point.x+(a.point.x-m.point.x)/Math.max(.1,d)*5,z:a.point.z+(a.point.z-m.point.z)/Math.max(.1,d)*5};const options=[away,{x:a.point.x+4,z:a.point.z},{x:a.point.x-4,z:a.point.z},{x:a.point.x,z:a.point.z+4},{x:a.point.x,z:a.point.z-4}].filter(p=>walkable(p,.4)&&route(a.point,p,.4).length&&distance(p,m.animals[1-i].point)>1).sort((p,q)=>distance(q,m.point)-distance(p,m.point));if(options[0]){a.target=options[0];a.flee=2;a.cooldown=4}}
 a.flee=Math.max(0,a.flee-dt);if(distance(a.point,a.target)<.3||a.flee===0&&a.cooldown===0){a.target=randomTarget(Math.floor(m.time/5)+i*44);a.cooldown=5}a.point=move(a.point,a.target,(a.flee?3:1)*dt,.4);
 }
}
