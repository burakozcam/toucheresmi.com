import * as THREE from 'three';
import {world,roads} from './campus-world';
import {turkeyOutline} from '../lib/turkey-outline';
import {createNature} from './campus-nature';
import {createCampusAudio} from './campus-audio';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {createModel,tick,action,nearestNpc,route,stations,obstacles,dialogueLines,canBoard,type CampusModel} from './campus-model';
export type CampusState={x:number;z:number;stage:number;answers:number;driving:boolean;nearVehicle:boolean;nearNpc:number|null;nitro:number;lights:boolean;signal:number;dialogue:string|null;dialogueNpc:number|null;bubble:{x:number;y:number}|null;reportRequested:boolean;npcStages:number[];social:boolean;animalFlee:number[];quality:'standard'|'economy';speed:number;steer:number;boarding:number;vehicleHint:{x:number;y:number}|null;notice:string;leafHits:number};
const NAVY='#172b4d',MINT='#6a91bd',GOLD='#d1bb83';
/** One renderer; all low-poly geometry and sound are generated locally after /kampus opens. */
export function createCampus(host:HTMLDivElement,onChange:(s:CampusState)=>void,onFailure?:()=>void){
const scene=new THREE.Scene();scene.background=new THREE.Color('#e4eae8');scene.fog=new THREE.Fog('#e4eae8',65,155);
const mobile=innerWidth<700,reduced=matchMedia('(prefers-reduced-motion: reduce)');
const renderer=new THREE.WebGLRenderer({antialias:false,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio,mobile?1.2:1.5));renderer.shadowMap.enabled=!mobile;renderer.outputColorSpace=THREE.SRGBColorSpace;host.appendChild(renderer.domElement);
const camera=new THREE.PerspectiveCamera(47,1,.1,180);scene.add(new THREE.HemisphereLight('#f4faff','#91a4b6',2.4));const sun=new THREE.DirectionalLight('#fff4dc',2.7);sun.position.set(-8,24,12);sun.castShadow=!mobile;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-23,right:23,top:23,bottom:-23,far:80});scene.add(sun);scene.add(sun.target);
  const ownedGeometry=new Set<THREE.BufferGeometry>();
  const materials = new Map<string, THREE.MeshStandardMaterial>();
  const textures: THREE.Texture[] = [];
  const mat = (color: string, glow = false) => {
    const key = color + glow;
    if (!materials.has(key)) materials.set(key, new THREE.MeshStandardMaterial({ color, roughness: .9, metalness: .04, ...(glow ? { emissive: color, emissiveIntensity: .65 } : {}) }));
    return materials.get(key)!;
  };
  const mesh = (geo: THREE.BufferGeometry, color: string, parent: THREE.Object3D, x = 0, y = 0, z = 0, glow = false) => {
    ownedGeometry.add(geo);const obj = new THREE.Mesh(geo, mat(color, glow)); obj.position.set(x, y, z); obj.castShadow = true; obj.receiveShadow = true; parent.add(obj); return obj;
  };
  const geometryCache=new Map<string,THREE.BufferGeometry>();
  function roundGeo(w: number, h: number, d: number, radius = .12) {
    const cacheKey=[w,h,d,radius].join(",");if(geometryCache.has(cacheKey))return geometryCache.get(cacheKey)!;
    const r = Math.min(radius, w / 3, h / 3, d / 3), s = new THREE.Shape();
    const x = -w / 2 + r, y = -h / 2 + r, a = w - 2 * r, b = h - 2 * r;
    s.moveTo(x, y); s.lineTo(x + a, y); s.lineTo(x + a, y + b); s.lineTo(x, y + b); s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: d - 2 * r, bevelEnabled: true, bevelSegments: mobile?1:2, steps: 1, bevelSize: r, bevelThickness: r, curveSegments: 6 });
    geo.translate(0, 0, -d / 2 + r); geo.computeVertexNormals();geometryCache.set(cacheKey,geo); return geo;
  }
  const box = (p: THREE.Object3D, w: number, h: number, d: number, c: string, x: number, y: number, z: number, r = .12) => mesh(roundGeo(w, h, d, r), c, p, x, y, z);
  const ball = (p: THREE.Object3D, r: number, c: string, x: number, y: number, z: number) => mesh(new THREE.SphereGeometry(r, mobile?8:12, mobile?6:8), c, p, x, y, z);
  const cylinder = (p: THREE.Object3D, r: number, h: number, c: string, x: number, y: number, z: number) => mesh(new THREE.CylinderGeometry(r, r, h, mobile?8:12), c, p, x, y, z);
  function label(p: THREE.Object3D, lines: string[], w: number, h: number, x: number, y: number, z: number, bg = NAVY, fg = "#ffffff", font = 44, resolution = 768) {
    const c = document.createElement("canvas"); c.width = resolution; c.height = Math.round(resolution * h / w);
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = bg; ctx.fillRect(0, 0, c.width, c.height);
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = fg;
    ctx.font = `800 ${font}px Arial, sans-serif`;
    lines.forEach((text, i) => ctx.fillText(text, c.width / 2, c.height / 2 + (i - (lines.length - 1) / 2) * font * 1.3));
    const texture = new THREE.CanvasTexture(c); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 4; textures.push(texture);
    const obj = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: texture }));
    obj.position.set(x, y, z); p.add(obj); return { obj, ctx, texture, canvas: c };
  }

  const ground=new THREE.Group();scene.add(ground);
  box(ground,world.bounds.right-world.bounds.left,.6,world.bounds.front-world.bounds.back,'#97a48d',0,-.38,0);box(ground,world.bounds.right-world.bounds.left-.2,.08,world.bounds.front-world.bounds.back-.2,'#aab79a',0,-.03,0);
  for(const road of roads)for(let i=1;i<road.points.length;i++){const a=road.points[i-1],b=road.points[i],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz),angle=Math.atan2(dx,dz);const edge=box(ground,road.width+1.5,.06,len+.5,'#c8c5b7',(a.x+b.x)/2,.02,(a.z+b.z)/2,.025);edge.rotation.y=angle;const lane=box(ground,road.width,.045,len+.5,'#69777d',(a.x+b.x)/2,.065,(a.z+b.z)/2,.025);lane.rotation.y=angle;for(let n=2;n<len-1;n+=5){const stripe=box(ground,.1,.008,1.7,'#c9cdbf',a.x+dx*n/len,.095,a.z+dz*n/len,.002);stripe.rotation.y=angle}}
  for(const o of obstacles){if(o.id==='map')continue;const g=new THREE.Group();g.position.set(o.x,0,o.z);ground.add(g);if(o.kind==='curb'){box(g,o.w,o.height,o.d,'#adac9c',0,o.height/2,0,.025);continue}box(g,o.w,o.height,o.d,'#ecece2',0,o.height/2,0);box(g,o.w+.2,.2,o.d+.2,'#516b83',0,o.height+.05,0);box(g,o.w-.3,.1,o.d-.3,'#c4cccd',0,o.height+.2,0);for(const side of [-1,1])box(g,.1,.35,o.d,'#698095',side*(o.w/2-.15),o.height+.3,0);const face=o.facing*(o.d/2+.03);box(g,1.15,2,.1,NAVY,0,1,face);box(g,1.4,.13,.8,'#a7adac',0,.08,face+o.facing*.3,.02);for(const dx of [-2.3,-1.25,1.25,2.3]){box(g,.82,1.15,.09,'#526a7d',dx,2.1,face);box(g,.68,1.02,.11,'#a0b2bc',dx,2.1,face+o.facing*.02);box(g,.9,.08,.17,'#d3d5cb',dx,1.52,face+o.facing*.04)}label(g,[o.name],o.w-.4,.55,0,o.height-.6,o.d/2+.09,NAVY,'#fff',44);}
  for(const station of stations)box(ground,12,.08,7,'#c9c7b7',station.x,.045,station.z,.025);
  const map=new THREE.Group();map.position.set(28,.1,35);ground.add(map);box(map,10,.55,5,NAVY,0,.25,0);box(map,9.8,.08,4.8,'#d6dfdc',0,.58,0);
  for(const border of turkeyOutline){const shape=new THREE.Shape();border.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath();const land=mesh(new THREE.ExtrudeGeometry(shape,{depth:.17,bevelEnabled:true,bevelSize:.025,bevelThickness:.025,bevelSegments:1,steps:1}),"#52769a",map,0,.68,0);land.rotation.x=-Math.PI/2;land.scale.setScalar(1.3)}
  label(ground,['TÜRKİYE GENELİ','1250 ÖRNEK KATILIM'],6,1.1,28,2,38,NAVY,'#fff',54);
const rings=stations.map((s,i)=>{const ring=mesh(new THREE.TorusGeometry(1.7,.07,6,40),MINT,ground,s.x,.15,s.z,true);ring.rotation.x=-Math.PI/2;const l=label(ground,[`${i+1} · ${s.name}`],4,.5,s.x,.13,s.z+1.6,'#e2dac5',NAVY,60);l.obj.rotation.x=-Math.PI/2;return ring});
  function batch(group:THREE.Group,exclude=new Set<THREE.Object3D>()){
    // Only immobile siblings sharing a material; animated groups retain their pivots.
    const buckets=new Map<THREE.Material,THREE.Mesh[]>();
    for(const node of [...group.children]){if(node instanceof THREE.Group)batch(node,exclude);if(!(node instanceof THREE.Mesh)||node instanceof THREE.InstancedMesh||exclude.has(node)||Array.isArray(node.material)||(node.material as THREE.MeshBasicMaterial).map)continue;const list=buckets.get(node.material)??[];list.push(node);buckets.set(node.material,list)}
    for(const [material,nodes]of buckets){if(nodes.length<2)continue;const clones=nodes.map(n=>{n.updateMatrix();let g=n.geometry.clone();if(g.index){const expanded=g.toNonIndexed();g.dispose();g=expanded;}return g.applyMatrix4(n.matrix)});const geometry=mergeGeometries(clones);clones.forEach(g=>g.dispose());if(!geometry)continue;ownedGeometry.add(geometry);const combined=new THREE.Mesh(geometry,material);combined.castShadow=nodes.some(n=>n.castShadow);combined.receiveShadow=true;nodes.forEach(n=>group.remove(n));group.add(combined)}
  }
  batch(ground,new Set(rings));
  const dotGeometry=new THREE.SphereGeometry(.025,8,6);ownedGeometry.add(dotGeometry);
  function mascot(scale=1) {
    const root=new THREE.Group(), body=new THREE.Group();root.add(body);root.scale.setScalar(scale);
    box(body,1.15,1.2,.44,NAVY,0,1.04,0,.17);
    const k=new THREE.Shape();
    [[-.35,-.43],[-.16,-.43],[-.16,-.08],[-.05,.04],[.23,-.43],[.47,-.43],[.09,.2],[.42,.57],[.15,.57],[-.16,.2],[-.16,.57],[-.35,.57]].forEach(([x,y],i)=>i?k.lineTo(x,y):k.moveTo(x,y));k.closePath();
    const letter = mesh(new THREE.ExtrudeGeometry(k,{depth:.025,bevelEnabled:true,bevelThickness:.012,bevelSize:.012,bevelSegments:2,steps:1}),"#ffffff",body,-.03,.78,.23);letter.scale.set(.78,.65,1);
    for(const x of [-.23,.23]) {ball(body,.105,"#fff",x,1.40,.28);ball(body,.05,NAVY,x+.005,1.40,.368);ball(body,.016,"#fff",x+.018,1.422,.41);}
    const smile=new THREE.Mesh(new THREE.TorusGeometry(.065,.02,8,18,Math.PI),mat("#ed7b83"));smile.position.set(0,1.20,.29);smile.rotation.z=Math.PI;body.add(smile);
    const legs:THREE.Group[]=[];
    for(const dx of [-.3,.3]) {const leg=new THREE.Group();leg.position.set(dx,.49,0);body.add(leg);cylinder(leg,.075,.25,NAVY,0,-.12,0);box(leg,.3,.16,.43,"#fffdf2",0,-.28,.075,.07);legs.push(leg);}
    const arms:THREE.Group[]=[];
    for(const dx of [-.67,.67]) {const arm=new THREE.Group();arm.position.set(dx,1.04,0);body.add(arm);const limb=cylinder(arm,.065,.42,NAVY,0,-.12,.02);limb.rotation.z=dx<0?-.25:.25;ball(arm,.105,"#ffffff",dx<0?-.05:.05,-.32,.06);for(const offset of [-.07,0,.07])ball(arm,.038,"#ffffff",(dx<0?-.05:.05)+offset,-.38,.1);arms.push(arm);}
    const book=new THREE.Group();book.position.set(-.1,-.28,.17);book.rotation.set(-.12,-.12,-.12);arms[0].add(book);
    box(book,.58,.77,.05,"#fdfbf2",0,0,0,.02);
    const dots=new THREE.InstancedMesh(dotGeometry,mat('#ffffff'),10),matrix=new THREE.Matrix4();book.add(dots);for(let i=0;i<10;i++){dots.setMatrixAt(i,matrix.makeTranslation(-.17+(i%2)*.22,.27-Math.floor(i/2)*.12,.045));dots.setColorAt(i,new THREE.Color('#b2c6d3'))}
    const pencil=new THREE.Group();pencil.position.set(.1,-.22,.13);pencil.rotation.z=-.3;arms[1].add(pencil);
    const shaft=mesh(new THREE.CylinderGeometry(.065,.065,.88,6),"#ffcf4f",pencil,0,.22,0);shaft.castShadow=true;
    cylinder(pencil,.071,.12,"#bbc8d1",0,.72,0);cylinder(pencil,.072,.16,"#ef6c70",0,.85,0);
    mesh(new THREE.ConeGeometry(.065,.18,6),"#d3aa73",pencil,0,-.31,0).rotation.z=Math.PI;
    mesh(new THREE.ConeGeometry(.025,.07,6),NAVY,pencil,0,-.41,0).rotation.z=Math.PI;
    book.visible=false;pencil.visible=false;
    batch(root);return {root,body,legs,arms,book,dots,marks:-1};
  }
  function animal(kind: "cat" | "dog") {
    const root = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group();
    const color = kind === "cat" ? "#dfa36e" : "#cda27e";
    root.add(body);ground.add(root);
    const torso = ball(body,.27,color,0,.35,0);torso.scale.set(1.65,.9,.85);
    head.position.set(.34,.6,0);body.add(head);
    ball(head,.22,kind === "cat" ? "#edb47d" : "#e4c1a0",0,0,0);
    for(const side of [-1,1]) {
      if(kind === "cat") mesh(new THREE.ConeGeometry(.095,.22,3),color,head,-.04,.23,side*.14);
      else {const ear=ball(head,.12,"#8b6149",-.06,.01,side*.2);ear.scale.set(.75,1.65,.7);}
      ball(head,.028,NAVY,.16,.045,side*.10);
    }
    ball(head,.065,kind === "cat" ? "#b86e65" : "#49382e",.22,-.05,0);
    const feet:THREE.Mesh[]=[];
    for(const dx of [-.26,.23])for(const dz of [-.15,.15]) {
      const foot=cylinder(body,.06,.25,color,dx,.13,dz);feet.push(foot);
    }
    const tail = new THREE.Group();tail.position.set(-.4,.43,0);body.add(tail);
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0,0,0),new THREE.Vector3(-.2,.15,0),new THREE.Vector3(-.25,.42,0),new THREE.Vector3(-.08,.48,0)]);
    mesh(new THREE.TubeGeometry(curve,12,.045,6,false),color,tail);
    root.scale.setScalar(kind === "cat" ? .8 : .92);
    return {root,body,head,feet,tail};
  }

const model=createModel({leafLimit:mobile?80:220,reduced:reduced.matches}),nature=createNature(scene,model),player=mascot(1),friends=model.npcs.map((n,i)=>{const char=mascot(.68);ground.add(char.root);const badge=label(char.root,[String(i+1)],.25,.25,0,1.05,.29,i%2?'#368a94':'#7653a1');const happy=label(char.root,['☺'],.65,.65,0,2.1,0,'#fff7d2','#6d5524',250,256);happy.obj.visible=false;return{...char,happy}});ground.add(player.root);
friends.forEach(f=>f.root.traverse(o=>{if(o instanceof THREE.Mesh)o.castShadow=false}));
const socialLabels=friends.slice(0,2).map((f,i)=>label(f.root,[i?'Eksik konuma bakacağım.':'Hangi konuyu çalışacaksın?'],3,.5,0,2.5,0,NAVY,'#fff',42,512));
const pets=[animal('cat'),animal('dog')];
const car=new THREE.Group();ground.add(car);box(car,1.5,.45,2.4,'#267bd0',0,.65,0);box(car,1.6,.25,.65,'#368de0',0,.93,.8);box(car,1.6,.6,.2,'#267bd0',0,.9,-1.1);box(car,1.35,.12,1.2,'#25364e',0,.94,-.25);for(const x of [-.45,.45]){box(car,.45,.5,.4,'#1d3853',x,1.1,-.5);box(car,.06,.9,.06,'#a6ced8',x*1.5,1.4,.5);}box(car,1.45,.06,.06,'#a6ced8',0,1.85,.5);const wheels:THREE.Mesh[]=[];for(const x of [-.88,.88])for(const z of [-.8,.8]){const wheel=cylinder(car,.35,.23,'#23354a',x,.4,z);wheel.rotation.z=Math.PI/2;wheels.push(wheel)}
const lamps=[-.52,.52].map(x=>ball(car,.13,'#fff1a6',x,1.02,1.2));const beams=[-.52,.52].map(x=>{const light=new THREE.SpotLight('#fff2b9',0,13,.4,.5);light.position.set(x,1.1,1.15);light.target.position.set(x,.1,8);car.add(light);car.add(light.target);return light});const signals=[-1,1].map(x=>ball(car,.11,'#a97021',x*.76,.85,1.16));
const boost=mesh(new THREE.ConeGeometry(.3,1,8),MINT,car,0,.65,-1.5,true);boost.rotation.x=-Math.PI/2;boost.visible=false;
const keys=new Set<string>();let quality:'standard'|'economy'='standard',sampleFrames=0,sampleTime=0;let paused=false,sound=false,running=true,visible=true,raf=0,last=0,lastEmit=0,cameraX=model.point.x,cameraZ=model.point.z,previousMarks=0,audio:ReturnType<typeof createCampusAudio>|undefined;
function doAction(key:string){if(paused)return;const count=model.events.length,changed=action(model,key);for(const e of model.events.slice(count))audio?.effect(e);if(changed&&(key==='f'||key==='t'))keys.clear()}
const keydown=(e:KeyboardEvent)=>{if(!host.contains(document.activeElement)||document.activeElement?.matches('input,textarea,select')||paused)return;const k=e.key.toLowerCase();if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','shift',' ','f','l','q','e','t'].includes(k)){e.preventDefault();if(!e.repeat&&['f','l','q','e','t',' '].includes(k))doAction(k);else if(!e.repeat||keys.has(k))keys.add(k)}};
const keyup=(e:KeyboardEvent)=>keys.delete(e.key.toLowerCase());const clear=()=>{keys.clear();last=0};const visibility=()=>{clear();audio?.setActive(!document.hidden&&visible&&!paused);if(document.hidden){cancelAnimationFrame(raf);raf=0}else start()};
window.addEventListener('keydown',keydown);window.addEventListener('keyup',keyup);window.addEventListener('blur',clear);document.addEventListener('visibilitychange',visibility);
const contextLost=(e:Event)=>{e.preventDefault();running=false;cancelAnimationFrame(raf);audio?.setActive(false);onFailure?.()};renderer.domElement.addEventListener('webglcontextlost',contextLost);
const pointer=()=>host.focus({preventScroll:true});renderer.domElement.addEventListener('pointerdown',pointer);
const size=()=>{const r=host.getBoundingClientRect();renderer.setSize(Math.max(1,r.width),Math.max(1,r.height));camera.aspect=r.width/Math.max(1,r.height);camera.updateProjectionMatrix()};const resize=new ResizeObserver(size);resize.observe(host);size();
const intersection=new IntersectionObserver(([e])=>{visible=e.isIntersecting;audio?.setActive(visible&&!document.hidden&&!paused);if(visible)start();else{cancelAnimationFrame(raf);raf=0;clear()}});intersection.observe(host);
function animateChar(c:ReturnType<typeof mascot>,point:{x:number;z:number},j:ReturnType<typeof createModel>['journey'],id=0){const previous=c.root.position.clone();c.root.position.set(point.x,.13,point.z);const moving=previous.distanceTo(c.root.position)>.002,wave=moving?Math.sin(model.time*10+id):0;if(moving)c.root.rotation.y=Math.atan2(point.x-previous.x,point.z-previous.z);c.legs.forEach((l,i)=>l.rotation.x=wave*(i%2?.45:-.45));c.body.position.y=reduced.matches?0:Math.abs(wave)*.04;c.book.visible=j.stage>0;if(c.marks!==j.marks){c.marks=j.marks;for(let i=0;i<10;i++)c.dots.setColorAt(i,new THREE.Color(i<j.marks?NAVY:'#b2c6d3'));if(c.dots.instanceColor)c.dots.instanceColor.needsUpdate=true;}}
const hintRay=new THREE.Ray(),hintOrigin=new THREE.Vector3(),hintTarget=new THREE.Vector3(),hintHit=new THREE.Vector3(),hintBox=new THREE.Box3();
function vehicleHint(){if(!canBoard(model))return null;camera.updateMatrixWorld();hintTarget.set(model.vehicle.point.x,2+model.vehicle.height,model.vehicle.point.z);hintOrigin.copy(camera.position);hintRay.set(hintOrigin,hintTarget.clone().sub(hintOrigin).normalize());const length=hintOrigin.distanceTo(hintTarget);for(const o of obstacles){hintBox.min.set(o.x-o.w/2,0,o.z-o.d/2);hintBox.max.set(o.x+o.w/2,o.height,o.z+o.d/2);if(hintRay.intersectBox(hintBox,hintHit)&&hintHit.distanceTo(hintOrigin)<length-.25)return null}hintTarget.project(camera);if(hintTarget.z<-1||hintTarget.z>1||Math.abs(hintTarget.x)>.94||Math.abs(hintTarget.y)>.9)return null;return{x:(hintTarget.x+1)*50,y:(1-hintTarget.y)*50}}
function frame(now:number){raf=0;if(!running||!visible||document.hidden){last=0;return}const elapsed=last?now-last:0,dt=Math.min(.05,elapsed/1000);last=now;
 if(!paused&&elapsed>0&&sampleFrames<24){sampleTime+=elapsed;sampleFrames++;if(sampleFrames===24&&sampleTime/sampleFrames>33){quality='economy';model.leaves.length=Math.min(model.leaves.length,mobile?60:100);nature.leaves.count=model.leaves.length;renderer.shadowMap.enabled=false;renderer.setPixelRatio(Math.max(mobile?.75:.5,renderer.getPixelRatio()*Math.sqrt(25/(sampleTime/sampleFrames))));size();host.dataset.quality=quality;}}if(!paused)tick(model,keys,dt);if(model.journey.marks>previousMarks)previousMarks=model.journey.marks;audio?.update(model,keys.has('shift')&&!model.vehicle.exhausted&&model.vehicle.speed>7);nature.update();
 animateChar(player,model.point,model.journey);player.root.visible=!model.driving;if(model.driving){player.root.visible=true;player.root.position.set(THREE.MathUtils.lerp(model.vehicle.boardFrom.x,model.point.x,1-model.vehicle.boarding/.22),THREE.MathUtils.lerp(.13,1+model.vehicle.height,1-model.vehicle.boarding/.22),THREE.MathUtils.lerp(model.vehicle.boardFrom.z,model.point.z-.3,1-model.vehicle.boarding/.22));player.root.scale.setScalar(THREE.MathUtils.lerp(1,.65,1-model.vehicle.boarding/.22));player.root.rotation.y=model.vehicle.heading}else player.root.scale.setScalar(1);
 friends.forEach((f,i)=>{const n=model.npcs[i];animateChar(f,n.point,n.journey,i);f.happy.obj.visible=n.happy>0;f.root.position.y+=!reduced.matches&&n.happy>0?Math.abs(Math.sin(model.time*5))*.2:0});
 pets.forEach((pet,i)=>{const a=model.animals[i],dx=a.point.x-pet.root.position.x,dz=a.point.z-pet.root.position.z;pet.root.position.set(a.point.x,.13,a.point.z);if(Math.hypot(dx,dz)>.001)pet.root.rotation.y=-Math.atan2(dz,dx);pet.feet.forEach((f,j)=>f.rotation.z=reduced.matches?0:Math.sin(model.time*(a.flee?16:8)+j)*.3)});
 socialLabels.forEach((l,i)=>{const n=model.npcs[i];l.obj.visible=model.social>0&&model.conversation===null&&Math.hypot(model.point.x-n.point.x,model.point.z-n.point.z)<12;l.obj.quaternion.copy(camera.quaternion)});
 boost.visible=model.driving&&keys.has('shift')&&!model.vehicle.exhausted&&model.vehicle.speed>7;boost.scale.setScalar(reduced.matches?.6:1);
 const v=model.vehicle;car.position.set(v.point.x,v.height+.1,v.point.z);car.rotation.set(-v.suspension,v.heading,v.roll);car.position.y+=v.suspension;wheels.forEach((w,i)=>{w.rotation.set(v.travel/.35,i%2?v.steer*.35:0,Math.PI/2)});lamps.forEach(l=>l.material=mat(v.lights?'#fff9c1':'#a2b5bd',v.lights));beams.forEach(l=>l.intensity=v.lights?8:0);signals.forEach((s,i)=>s.material=mat(v.signal===(i?1:-1)&&(reduced.matches||model.time%1<.5)?'#ffb52e':'#a97021',!!v.signal));rings.forEach((r,i)=>r.material=mat(model.journey.stage===i?GOLD:MINT,true));
 cameraX=THREE.MathUtils.damp(cameraX,THREE.MathUtils.clamp(model.point.x,world.bounds.left+10,world.bounds.right-10),15,dt||.016);cameraZ=THREE.MathUtils.damp(cameraZ,THREE.MathUtils.clamp(model.point.z,world.bounds.back+10,world.bounds.front-10),15,dt||.016);camera.position.set(cameraX-11,22,cameraZ+26);sun.position.set(cameraX-12,30,cameraZ+18);camera.lookAt(cameraX,.6,cameraZ);sun.target.position.set(cameraX,0,cameraZ);sun.target.updateMatrixWorld();
 if(now-lastEmit>100){lastEmit=now;const near=nearestNpc(model),npc=model.conversation===null?null:model.npcs[model.conversation],projected=npc?new THREE.Vector3(npc.point.x,2.4,npc.point.z).project(camera):null;
 onChange({x:model.point.x,z:model.point.z,stage:model.journey.stage,answers:model.journey.marks,driving:model.driving,nearVehicle:canBoard(model),nearNpc:near?.id??null,nitro:v.nitro,lights:v.lights,signal:v.signal,dialogue:npc?dialogueLines[(npc.line+model.dialogueIndex)%dialogueLines.length]:null,dialogueNpc:npc?.id??null,bubble:projected?{x:Math.max(15,Math.min(85,(projected.x+1)*50)),y:Math.max(15,Math.min(65,(1-projected.y)*50))}:null,reportRequested:model.reportRequested,npcStages:model.npcs.map(n=>n.journey.stage),social:model.social>0&&Math.hypot(model.point.x-model.npcs[0].point.x,model.point.z-model.npcs[0].point.z)<12,animalFlee:model.animals.map(a=>a.flee),quality,speed:Math.abs(v.speed),steer:v.steer,boarding:v.boarding,vehicleHint:vehicleHint(),notice:model.notice,leafHits:model.leafHits});
 host.dataset.state=JSON.stringify({point:model.point,stage:model.journey.stage,marks:model.journey.marks,driving:model.driving,npcStages:model.npcs.map(n=>n.journey.stage),npcPoints:model.npcs.map(n=>n.point),happy:model.npcs.map(n=>n.happy),social:model.social,vehicle:{point:v.point,speed:v.speed,heading:v.heading,steer:v.steer,travel:v.travel,height:v.height},leafHits:model.leafHits,leafCount:model.leaves.length,treeShake:model.treeShake,events:model.events,animals:model.animals.map(a=>({point:a.point,flee:a.flee}))});}
 renderer.render(scene,camera);if(!paused)raf=requestAnimationFrame(frame);
}
function start(){if(!raf&&running&&visible&&!document.hidden){last=0;raf=requestAnimationFrame(frame)}}start();
return{setPaused(value:boolean){lastEmit=0;paused=value;clear();audio?.setActive(!paused&&visible&&!document.hidden);start()},setSound(value:boolean){sound=value;if(value&&!audio)audio=createCampusAudio();audio?.setActive(!paused&&visible&&!document.hidden);audio?.setEnabled(value)},setMix(music:number,effects:number){audio?.setMix(music,effects)},input(key:string,down:boolean){if(down&&!paused)keys.add(key);else keys.delete(key)},action(key:string){doAction(key);start()},target(index:number){if(!stations[index])return;model.path=route(model.point,stations[index],model.driving?.9:.5);host.focus()},resetCamera(){cameraX=model.point.x;cameraZ=model.point.z;start()},reset(){Object.assign(model,createModel({leafLimit:quality==='economy'?(mobile?60:100):(mobile?80:220),reduced:reduced.matches}));nature.leaves.count=model.leaves.length;previousMarks=0;clear();start()},dismissReport(){lastEmit=0;model.reportRequested=false;start()},closeDialogue(){lastEmit=0;model.conversation=null;start()},nextDialogue(){lastEmit=0;model.dialogueIndex++;start()},dispose(){running=false;cancelAnimationFrame(raf);resize.disconnect();intersection.disconnect();window.removeEventListener('keydown',keydown);window.removeEventListener('keyup',keyup);window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',visibility);renderer.domElement.removeEventListener('pointerdown',pointer);renderer.domElement.removeEventListener('webglcontextlost',contextLost);const geometries=new Set<THREE.BufferGeometry>(),allMaterials=new Set<THREE.Material>();scene.traverse(o=>{if(o instanceof THREE.Mesh||o instanceof THREE.Line){geometries.add(o.geometry);(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>allMaterials.add(m))}});ownedGeometry.forEach(g=>geometries.add(g));geometries.forEach(g=>g.dispose());allMaterials.forEach(m=>m.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());sun.shadow.map?.dispose();audio?.dispose();renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();}};
}
