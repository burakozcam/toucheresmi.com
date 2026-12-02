import * as THREE from "three";
import { distance, moveOnCampus, nearbyStop, type GroundPoint } from "./k-campus-navigation";

export type CampusState = { x: number; z: number; nearStop: number | null; stage: number; answers: number; participants: number; moving: boolean; correct: number; wrong: number; total: number };
const NAVY = "#172b4d", MINT = "#70d9a7", GOLD = "#ffd15d";
const clamp = THREE.MathUtils.clamp;

/** Procedural toy campus: no remote assets, models or runtime requests. */
export function createCampus(host: HTMLDivElement, onChange: (state: CampusState) => void, rendererFactory = () => new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "low-power" })) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#edf5fc");
  scene.fog = new THREE.Fog("#edf5fc", 34, 66);
  const renderer = rendererFactory();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.domElement.setAttribute("aria-label", "K ile oyuncak kampüs: optik okuyucu, Türkiye haritası ve karne binası");
  host.appendChild(renderer.domElement);
  const camera = new THREE.OrthographicCamera(-8, 8, 6, -6, .1, 100);
  scene.add(new THREE.HemisphereLight("#f4faff", "#91a4b6", 2.1));
  const sun = new THREE.DirectionalLight("#fff4dc", 3.4);
  sun.position.set(-3, 15, 9); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 1024);
  Object.assign(sun.shadow.camera, { left: -25, right: 25, top: 12, bottom: -12, far: 55 });
  sun.shadow.normalBias = .035; sun.shadow.bias = -.0002; sun.shadow.radius = 4;
  scene.add(sun); scene.add(sun.target);
  const materials = new Map<string, THREE.MeshStandardMaterial>();
  const textures: THREE.Texture[] = [];
  const mat = (color: string, glow = false) => {
    const key = color + glow;
    if (!materials.has(key)) materials.set(key, new THREE.MeshStandardMaterial({ color, roughness: .64, metalness: .02, ...(glow ? { emissive: color, emissiveIntensity: .65 } : {}) }));
    return materials.get(key)!;
  };
  const mesh = (geo: THREE.BufferGeometry, color: string, parent: THREE.Object3D, x = 0, y = 0, z = 0, glow = false) => {
    const obj = new THREE.Mesh(geo, mat(color, glow)); obj.position.set(x, y, z); obj.castShadow = true; obj.receiveShadow = true; parent.add(obj); return obj;
  };
  function roundGeo(w: number, h: number, d: number, radius = .12) {
    const r = Math.min(radius, w / 3, h / 3, d / 3), s = new THREE.Shape();
    const x = -w / 2 + r, y = -h / 2 + r, a = w - 2 * r, b = h - 2 * r;
    s.moveTo(x, y); s.lineTo(x + a, y); s.lineTo(x + a, y + b); s.lineTo(x, y + b); s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: d - 2 * r, bevelEnabled: true, bevelSegments: 3, steps: 1, bevelSize: r, bevelThickness: r, curveSegments: 6 });
    geo.translate(0, 0, -d / 2 + r); geo.computeVertexNormals(); return geo;
  }
  const box = (p: THREE.Object3D, w: number, h: number, d: number, c: string, x: number, y: number, z: number, r = .12) => mesh(roundGeo(w, h, d, r), c, p, x, y, z);
  const ball = (p: THREE.Object3D, r: number, c: string, x: number, y: number, z: number) => mesh(new THREE.SphereGeometry(r, 16, 12), c, p, x, y, z);
  const cylinder = (p: THREE.Object3D, r: number, h: number, c: string, x: number, y: number, z: number) => mesh(new THREE.CylinderGeometry(r, r, h, 24), c, p, x, y, z);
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
  const world = new THREE.Group(); scene.add(world);
  box(world, 40, .65, 10.8, "#b5cbbd", 15, -.56, 0, .22);
  box(world, 40.2, .22, 11, "#b4d69d", 15, -.13, 0, .1);
  box(world, 39.5, .08, 2.25, "#f3e5c8", 15, .03, 2.25, .03);
  for (let i = -3; i < 35; i += .75) {
    box(world, .018, .012, 2.18, "#e4dcc4", i, .078, 2.25, .003);
    if (i % 1.5 === 0) box(world, .32, .02, .06, "#d2c3a1", i, .09, 3.12, .01);
  }
  box(world, 39.6, .15, .15, "#f5fcf1", 15, .03, 3.48, .04);
  box(world, 39.6, .15, .15, "#f5fcf1", 15, .03, 1.02, .04);
  // Small garden islands, flowers and soft toy trees.
  function tree(x: number, z: number, scale = 1) {
    const g = new THREE.Group(); g.position.set(x, .05, z); g.scale.setScalar(scale); world.add(g);
    cylinder(g, .13, 1.4, "#b58a62", 0, .7, 0);
    ball(g, .65, "#5aaf86", -.25, 1.65, 0); ball(g, .7, "#84c89a", .24, 2.05, 0); ball(g, .52, "#a7d8a4", .52, 1.6, .16);
    for (let i = 0; i < 3; i++) ball(g, .08, GOLD, -.3 + i * .32, 1.7 + (i % 2) * .3, .55);
  }
  [[-1,-2,1],[6,-3,1.1],[10,0,.65],[12,-3,.8],[24,-3,1],[32,-2,1.1],[8,5,.6],[27,5,.65]].forEach(([x,z,s]) => tree(x,z,s));
  for (let i = 0; i < 35; i++) {
    const x = -2 + i * 1.02, z = i % 2 ? -4 : 4.4;
    ball(world, .16, i % 3 ? "#9dc495" : "#efb7b0", x, .15, z);
    if (i % 3 === 0) ball(world, .08, "#fff2bf", x, .32, z);
  }
  function bench(x: number, z: number) {
    for (let i = 0; i < 3; i++) box(world, 1.6, .09, .15, "#d3a36e", x, .52, z + i * .17, .03);
    for (const dx of [-.6,.6]) { box(world,.09,.53,.5,NAVY,x+dx,.26,z+.15,.03); box(world,.09,.9,.08,NAVY,x+dx,.74,z-.12,.03); }
    box(world,1.6,.21,.09,"#d3a36e",x,.91,z-.12,.03);
  }
  bench(8.6, -.15); bench(25.3, .1);
  function building(x: number, report = false) {
    const g = new THREE.Group(); g.position.set(x, 0, -1.2); world.add(g);
    box(g, 3.4, .24, 3, "#f7f9ef", 0, .15, 0);
    box(g, 2.8, 2.25, 2.15, report ? "#ffe5c0" : "#f4f7ff", 0, 1.34, 0, .16);
    box(g, 3.12, .34, 2.42, report ? "#df986a" : "#5c87c1", 0, 2.6, 0);
    box(g, 2.4, .62, .16, NAVY, 0, 2.03, 1.12);
    label(g, [report ? "KARNE BİNASI" : "OPTİK OKUMA"], 2.25, .47, 0, 2.03, 1.215, NAVY, "#fff", 68);
    if (report) {
      box(g, 1.02, 1.46, .12, "#264269", 0, .95, 1.12, .1);
      box(g, .81, 1.24, .09, "#83bbc3", 0, .97, 1.2, .06);
      box(g, .06, .25, .06, GOLD, .27, .89, 1.27, .015);
      box(g, 1.5, .16, .62, "#fff6e6", 0, .18, 1.35, .04);
      for (const dx of [-.92,.92]) box(g, .4, .58, .08, "#a9d9e2", dx, 1.07, 1.14, .05);
    } else {
      box(g, 1.62, 1.13, .35, "#9eb8cf", 0, 1.12, 1.21, .12);
      box(g, 1.34, .24, .16, "#172b4d", 0, 1.3, 1.42, .06);
      box(g, 1.08, .055, .03, MINT, 0, 1.31, 1.51, .01);
      const sheet = box(g, .82, .6, .035, "#fffdf3", 0, 1.02, 1.64, .01); sheet.rotation.x = -.45;
      for (let i = 0; i < 4; i++) for(let j = 0; j < 3; j++) ball(g, .025, i === j ? NAVY : "#bac4d0", -.23 + j * .22, 1.16 - i * .1, 1.7 + i * .045);
      cylinder(g, .055, .12, MINT, .99, 1.12, 1.2).rotation.x = Math.PI / 2;
    }
    return g;
  }
  const opticalBuilding=building(2.7); building(29.2, true);
  const readerGlow=new THREE.PointLight("#7dffc7",0,4);readerGlow.position.set(0,1.5,1.7);opticalBuilding.add(readerGlow);
  // A recognizable extruded Turkey silhouette, oriented north-up on its own plinth.
  const map = new THREE.Group(); map.position.set(16.5,.17,-.9); world.add(map);
  box(map,7.2,.28,3.9,NAVY,0,.12,0,.12);
  box(map,7,.13,3.7,"#d6e9ef",0,.3,0,.06);
  // Natural Earth 1:110m, public domain; mainland and Eastern Thrace.
  // https://github.com/nvkelso/natural-earth-vector
  const borders: number[][][] = [[[3.1527,-0.6221],[2.9898,-0.6795],[2.8704,-0.5929],[2.4749,-0.549],[2.3289,-0.6018],[1.9421,-0.6547],[1.7589,-0.649],[1.3677,-0.7765],[1.088,-0.7776],[0.907,-0.7136],[0.5327,-0.8082],[0.4214,-0.742],[0.403,-0.9317],[0.312,-1.0062],[0.2209,-1.0807],[0.0959,-0.9265],[0.2247,-0.7988],[0.0173,-0.8277],[-0.2671,-0.7495],[-0.5009,-0.9452],[-1.0169,-0.9834],[-1.2921,-0.8009],[-1.6586,-0.7895],[-1.737,-0.9306],[-1.972,-0.9709],[-2.3008,-0.7899],[-2.672,-0.796],[-2.8734,-0.4579],[-3.1218,-0.2692],[-2.9564,-0.0048],[-3.1719,0.1576],[-2.7948,0.4828],[-2.2712,0.4964],[-2.1284,0.7548],[-1.4804,0.7098],[-1.0717,0.9303],[-0.6755,1.0264],[-0.113,1.0337],[0.4805,0.794],[0.9682,0.6625],[1.3643,0.7149],[1.657,0.6846],[2.0584,0.8621],[2.4206,0.8783],[2.7481,0.7113],[2.8059,0.5917],[2.7732,0.4262],[3.026,0.3417],[3.16,0.2424],[2.9271,0.1456],[3.0333,-0.2444],[2.9668,-0.3497],[3.1527,-0.622],[3.1527,-0.6221]],[[-3.1902,0.9611],[-2.8438,1.0681],[-2.5511,1.0225],[-2.5107,0.8918],[-2.2139,0.782],[-2.2758,0.6987],[-2.6795,0.6799],[-2.8246,0.5748],[-3.1083,0.3917],[-3.2153,0.55],[-3.2106,0.6202],[-3.1298,0.6583],[-3.0246,0.8711],[-3.1902,0.9611]]];
  for(const border of borders) {
    const shape = new THREE.Shape();
    border.forEach(([x,y],i)=>{if(i===0)shape.moveTo(x,y);else shape.lineTo(x,y);});shape.closePath();
    const land=mesh(new THREE.ExtrudeGeometry(shape,{depth:.17,bevelEnabled:true,bevelSize:.025,bevelThickness:.025,bevelSegments:2,steps:1}),"#53b7a1",map,0,.42,0);
    land.rotation.x=-Math.PI/2;
  }
  const cityCoords = [[-0.8976,-0.3162],[-2.2168,-0.6834],[-2.8424,0.1972],[-1.6286,0.714],[-0.0612,0.68],[1.6082,0.3706],[1.9618,-0.306],[0.2822,-0.7786],[-0.0034,0.0952],[-2.1896,-0.4046]];
  const cities: THREE.Mesh[] = [];
  cityCoords.forEach(([x,z])=>{ cylinder(map,.15,.07,"#d0f8ce",x,.64,z);const light=ball(map,.075,GOLD,x,.75,z);light.material=mat("#7896a8");cities.push(light); });
  const mapSign = label(map,["TÜRKİYE GENELİ"],3.7,.44,0,1,-1.65,NAVY,"#fff",76); mapSign.obj.rotation.x=-.12;
  // Destination scoreboard. Its count is updated only by arriving light packets.
  const screen = new THREE.Group(); screen.position.set(22,.1,-1.45);world.add(screen);
  box(screen,3.9,2.6,.3,NAVY,0,1.8,0,.16);
  const display = label(screen,["SONUÇLAR TOPLANIYOR","0","ÖRNEK KATILIM"],3.55,2.22,0,1.8,.17,"#203b60","#bff7db",64);
  for(const dx of [-1.25,1.25]) box(screen,.17,.64,.26,NAVY,dx,.36,0,.04);
  box(screen,3.8,.18,1,"#f3f5ee",0,.14,0,.05);
  let lastCount=-1;
  function updateScreen(count:number) {
    if(lastCount===count)return;lastCount=count;const {ctx,texture,canvas}=display;
    ctx.fillStyle="#203b60";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.textAlign="center";
    ctx.fillStyle="#a3c4db";ctx.font="700 32px Arial";ctx.fillText("TÜRKİYE GENELİ SONUÇ",384,88);
    ctx.fillStyle="#bff7db";ctx.font="800 132px Arial";ctx.fillText(count.toLocaleString("tr-TR"),384,245);
    ctx.fillStyle="#dce7ef";ctx.font="600 30px Arial";ctx.fillText("ÖRNEK KATILIM",384,340);texture.needsUpdate=true;
  }
  const paths: {curve:THREE.QuadraticBezierCurve3; spark:THREE.Mesh; line:THREE.Line; phase:number}[]=[];
  cityCoords.forEach(([x,z],i)=>{
    const from=new THREE.Vector3(16.5+x,.95,-.9+z), to=new THREE.Vector3(21.6,1.9,-1.2);
    const curve=new THREE.QuadraticBezierCurve3(from,new THREE.Vector3(19.5,3.1+i*.06,-.8),to);
    const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(40)),new THREE.LineBasicMaterial({color:"#63dbcd",transparent:true,opacity:.38}));world.add(line);line.visible=false;
    const spark=ball(world,.075,"#ffe8a3",0,0,0);spark.material=mat("#ffe8a3",true);spark.visible=false;
    paths.push({curve,spark,line,phase:i/10});
  });
  // Answer pads are individually activated by the character's actual feet position.
  const pads: {x:number; ring:THREE.Mesh; face:THREE.Mesh; active:boolean; correct:boolean; sign:ReturnType<typeof label>; letter:string}[]=[];
  // Three ABCDE groups along the walking route. Outcomes are deliberately fixed.
  const positions = [3.5,4.7,5.9,7.1,8.3,10.5,12.2,13.9,15.6,17.3,19.5,21.4,23.3,25.2,27.1];
  const results = [true,false,true,true,true,true,true,false,true,true,false,true,true,false,true];
  function paintOptic(sign:ReturnType<typeof label>, letter:string, active:boolean, correct:boolean) {
    const {ctx,canvas,texture}=sign;
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle=NAVY;ctx.textAlign="center";ctx.textBaseline="middle";
    ctx.font="900 210px Arial, sans-serif";
    ctx.fillText(letter,canvas.width/2,canvas.height*.55);
    if(active){ctx.font="800 52px Arial, sans-serif";ctx.fillText(correct?"✓":"×",canvas.width*.87,canvas.height*.13);}
    texture.needsUpdate=true;
  }
  positions.forEach((x,i)=>{
    const letter="ABCDE"[i%5];
    const ring=cylinder(world,.53,.09,"#9cafbd",x,.13,2.25);
    const face=cylinder(world,.46,.1,"#f5f9f8",x,.17,2.25);
    const sign=label(world,[letter],.84,.84,x,.232,2.25,"#f5f9f8",NAVY,210,256);
    sign.obj.rotation.x=-Math.PI/2;sign.obj.material.transparent=true;sign.obj.material.needsUpdate=true;
    paintOptic(sign,letter,false,results[i]);
    pads.push({x,ring,face,active:false,correct:results[i],sign,letter});
  });
  host.dataset.letters=pads.map(p=>p.letter).join("");
  host.dataset.total=String(pads.length);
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
    box(book,.58,.77,.16,"#fdfbf2",0,0,0,.035);box(book,.61,.8,.055,"#3b83b6",0,0,.10,.025);
    const cover=label(book,["Deneme","Sınavı"],.51,.32,0,.1,.132,"#3b83b6","#fff",116);
    box(book,.36,.045,.01,"#f4d079",0,-.16,.14,.006);
    const pencil=new THREE.Group();pencil.position.set(.1,-.22,.13);pencil.rotation.z=-.3;arms[1].add(pencil);
    const shaft=mesh(new THREE.CylinderGeometry(.065,.065,.88,6),"#ffcf4f",pencil,0,.22,0);shaft.castShadow=true;
    cylinder(pencil,.071,.12,"#bbc8d1",0,.72,0);cylinder(pencil,.072,.16,"#ef6c70",0,.85,0);
    mesh(new THREE.ConeGeometry(.065,.18,6),"#d3aa73",pencil,0,-.31,0).rotation.z=Math.PI;
    mesh(new THREE.ConeGeometry(.025,.07,6),NAVY,pencil,0,-.41,0).rotation.z=Math.PI;
    if(scale<1){book.visible=false;pencil.visible=false;}
    return {root,body,legs,arms,cover};
  }
  const player=mascot(1.16);world.add(player.root);player.root.position.set(1.7,.13,2.25);
  const friend=mascot(.55);world.add(friend.root);friend.root.position.set(19.9,.13,.75);
  // Small reusable toy animals. Their motion never participates in player collision or stops.
  function animal(kind: "cat" | "dog") {
    const root = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group();
    const color = kind === "cat" ? "#dfa36e" : "#cda27e";
    root.add(body);world.add(root);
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
  const cat=animal("cat"), dog=animal("dog");
  const animalPaths = {
    cat: [new THREE.Vector3(25,.13,1.35),new THREE.Vector3(27,.13,1.5),new THREE.Vector3(27,.13,3.7),new THREE.Vector3(24.7,.13,3.7),new THREE.Vector3(25,.13,1.35)],
    dog: [new THREE.Vector3(9.4,.13,3.55),new THREE.Vector3(11.3,.13,3.6),new THREE.Vector3(11.8,.13,4),new THREE.Vector3(9,.13,4),new THREE.Vector3(9.4,.13,3.55)]
  };
  const catRoute=new THREE.CatmullRomCurve3(animalPaths.cat), dogRoute=new THREE.CatmullRomCurve3(animalPaths.dog);
  let catProgress=0,dogProgress=0;
  function animateAnimal(pet:ReturnType<typeof animal>, route:THREE.CatmullRomCurve3, progress:number, moving:boolean, time:number, player:GroundPoint) {
    const pos=route.getPoint(progress%1);pet.root.position.copy(pos);
    const tangent=route.getTangent(progress%1);
    pet.root.rotation.y=-Math.atan2(tangent.z,tangent.x);
    const stride=moving?Math.sin(time*10):0;
    pet.body.position.y=moving?Math.abs(stride)*.025:-.04;
    pet.body.scale.y=moving?1:.78;
    pet.feet.forEach((foot,i)=>{foot.rotation.z=stride*(i%2?-.3:.3);});
    pet.tail.rotation.x=Math.sin(time*(moving?4:9))*.4;
    const near=distance({x:pos.x,z:pos.z},player)<2.6;
    const look=near?-Math.atan2(player.z-pos.z,player.x-pos.x)-pet.root.rotation.y:0;
    pet.head.rotation.y=THREE.MathUtils.damp(pet.head.rotation.y,clamp(Math.atan2(Math.sin(look),Math.cos(look)),-1.2,1.2),.12,1);
  }
  // Directional floor labels keep the campus readable without floating UI clutter.
  for(const [x,text] of [[1.1,"01 · OKUT"],[15.8,"02 · TÜRKİYE"],[22.3,"03 · SONUÇ"],[29,"04 · KARNEN"]] as const) {
    const l=label(world,[text],2.5,.42,x,.09,3.98,"#b4d69d","#42694f",76);l.obj.rotation.x=-Math.PI/2;
  }
  let x=1.7, z=2.25, target:GroundPoint={x,z}, stage=0, participants=0, arrival=0, flowTime=0, cameraX=4.9, cameraZ=.3, elapsed=0, running=true, visible=true, paused=false, raf=0;
  const keys=new Set<string>(), reduced=matchMedia("(prefers-reduced-motion: reduce)");
  let previous=performance.now(), lastEmit=0;
  const keydown=(event:KeyboardEvent)=>{
    if(!host.contains(document.activeElement))return;
    if(event.target instanceof HTMLElement && (event.target.closest("button,input,textarea,select,[contenteditable=true]")))return;
    const key=event.key.toLowerCase();if(["arrowright","arrowleft","arrowup","arrowdown","a","d","w","s"].includes(key)){event.preventDefault();keys.add(key);}
  };
  const keyup=(event:KeyboardEvent)=>{const key=event.key.toLowerCase();if(keys.has(key)){keys.delete(key);target={x,z};}};
  const blur=()=>{keys.clear();target={x,z};};
  window.addEventListener("keydown",keydown);window.addEventListener("keyup",keyup);window.addEventListener("blur",blur);
  const visibility=()=>{if(document.hidden)blur();previous=performance.now();};document.addEventListener("visibilitychange",visibility);
  const raycaster=new THREE.Raycaster(), pointer=new THREE.Vector2(), floor=new THREE.Plane(new THREE.Vector3(0,1,0),-.1);
  const pointerdown=(event:PointerEvent)=>{
    if(event.button!==0)return;const rect=renderer.domElement.getBoundingClientRect();pointer.set((event.clientX-rect.left)/rect.width*2-1,-(event.clientY-rect.top)/rect.height*2+1);
    raycaster.setFromCamera(pointer,camera);const hit=new THREE.Vector3();if(raycaster.ray.intersectPlane(floor,hit))target={x:clamp(hit.x,-.8,32),z:clamp(hit.z,-4.3,4.2)};
    host.focus({preventScroll:true});
  };
  renderer.domElement.addEventListener("pointerdown",pointerdown);
  const resize=()=>{const w=host.clientWidth,h=host.clientHeight;const span=w<440?11.4:10.5;camera.left=-span*w/h/2;camera.right=span*w/h/2;camera.top=span/2;camera.bottom=-span/2;camera.updateProjectionMatrix();renderer.setSize(w,h);};
  const resizeObserver=new ResizeObserver(resize);resizeObserver.observe(host);resize();
  const intersection=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(!visible)blur();});intersection.observe(host);
  function frame(now:number) {
    if(!running)return;raf=requestAnimationFrame(frame);const dt=Math.min((now-previous)/1000,.05);previous=now;
    if(!visible||document.hidden||paused)return;
    elapsed+=dt;const time=elapsed;
    const dx=Number(keys.has("arrowright")||keys.has("d"))-Number(keys.has("arrowleft")||keys.has("a"));
    const dz=Number(keys.has("arrowdown")||keys.has("s"))-Number(keys.has("arrowup")||keys.has("w"));
    if(keys.size)target={x:clamp(x+dx,-.8,32),z:clamp(z+dz,-4.3,4.2)};
    const next=moveOnCampus({x,z},{x:target.x-x,z:target.z-z},dt);
    const deltaX=next.x-x,deltaZ=next.z-z,moving=Math.hypot(deltaX,deltaZ)>.0001;
    x=next.x;z=next.z;
    player.root.position.set(x,.13,z);
    if(moving) {
      const facing=Math.atan2(deltaX,deltaZ);
      player.root.rotation.y+=Math.atan2(Math.sin(facing-player.root.rotation.y),Math.cos(facing-player.root.rotation.y))*(1-Math.exp(-9*dt));
    }
    const walk=moving?Math.sin(time*13):0;player.body.position.y=moving?Math.abs(walk)*.07:reduced.matches?0:Math.sin(time*2)*.013;
    player.legs[0].rotation.x=walk*.55;player.legs[1].rotation.x=-walk*.55;player.arms[0].rotation.x=-walk*.16;player.arms[1].rotation.x=walk*.16;
    friend.arms[1].rotation.z=reduced.matches?2.1:2.1+Math.sin(time*3)*.4;
    const catMoving=!reduced.matches&&time%17<11, dogMoving=!reduced.matches&&time%14<9;
    if(catMoving)catProgress+=dt*.035;if(dogMoving)dogProgress+=dt*.05;
    animateAnimal(cat,catRoute,catProgress,catMoving,time,{x,z});
    animateAnimal(dog,dogRoute,dogProgress,dogMoving,time,{x,z});
    host.dataset.cat=`${cat.root.position.x.toFixed(2)},${cat.root.position.z.toFixed(2)}`;
    host.dataset.dog=`${dog.root.position.x.toFixed(2)},${dog.root.position.z.toFixed(2)}`;
    for(const pad of pads) if(!pad.active&&distance({x,z},{x:pad.x,z:2.25})<.53){
      pad.active=true;
      const color=pad.correct?"#55d99a":"#f27379";
      pad.ring.material=mat(color,true);pad.face.material=mat(color,true);
      paintOptic(pad.sign,pad.letter,true,pad.correct);
    }
    readerGlow.intensity=pads.some(p=>p.active)?1.6:0;
    const answers=pads.filter(p=>p.active).length,correct=pads.filter(p=>p.active&&p.correct).length,wrong=answers-correct;
    if(answers===pads.length && player.cover.canvas.dataset.scanned!==String(answers)){
      const {ctx,canvas,texture}=player.cover;canvas.dataset.scanned=String(answers);ctx.fillStyle="#3b83b6";ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.fillStyle="white";ctx.textAlign="center";ctx.font="800 110px Arial";ctx.fillText("SONUÇ",384,canvas.height*.3);ctx.fillText("FÖYÜ",384,canvas.height*.58);
      ctx.font="600 55px Arial";ctx.fillText(`${correct} doğru · ${wrong} yanlış`,384,canvas.height*.85);texture.needsUpdate=true;
    }
    host.dataset.results=pads.map(p=>p.active?(p.correct?"green":"red"):"pending").join(",");

    const nearStop=nearbyStop({x,z});
    if(nearStop!==null)stage=nearStop;
    if(nearStop===1)arrival=1;
    if(arrival&&participants<1250){
      flowTime+=dt;
      for(const path of paths){
        const delay=path.phase*1.4, duration=1.4;
        const before=Math.floor(Math.max(0,flowTime-dt-delay)/duration),after=Math.floor(Math.max(0,flowTime-delay)/duration);
        const progress=(Math.max(0,flowTime-delay)/duration)%1;
        path.line.visible=flowTime>=delay;path.spark.visible=path.line.visible&&!reduced.matches;path.spark.position.copy(path.curve.getPoint(progress));
        if(after>before)participants=Math.min(1250,participants+25);
      }
    }else if(participants>=1250){for(const path of paths){path.line.visible=true;path.spark.visible=false;}}
    cities.forEach((city,i)=>{const active=arrival&&flowTime>=i*.14;city.material=mat(active?GOLD:"#7896a8",!!active);city.scale.setScalar(active&&!reduced.matches?1+Math.sin(time*4+i)*.22:1);});
    cameraX=THREE.MathUtils.damp(cameraX,clamp(x+2.2,4.9,28),3.6,dt);
    cameraZ=THREE.MathUtils.damp(cameraZ,z-1.5,3.6,dt);
    camera.position.set(cameraX-3.5,9.5,cameraZ+12.7);camera.lookAt(cameraX,.65,cameraZ);
    sun.position.x=cameraX-5;sun.target.position.x=cameraX;sun.target.updateMatrixWorld();
    if(now-lastEmit>90){lastEmit=now;updateScreen(participants);const state={x,z,nearStop,stage,answers,participants,moving,correct,wrong,total:pads.length};onChange(state);host.dataset.x=x.toFixed(2);host.dataset.z=z.toFixed(2);host.dataset.nearStop=String(nearStop);host.dataset.stage=String(stage);host.dataset.answers=String(answers);host.dataset.participants=String(participants);}
    renderer.render(scene,camera);
  }
  raf=requestAnimationFrame(frame);
  return {
    setPaused(value:boolean){paused=value;blur();},
    dispose(){
      running=false;cancelAnimationFrame(raf);resizeObserver.disconnect();intersection.disconnect();
      window.removeEventListener("keydown",keydown);window.removeEventListener("keyup",keyup);window.removeEventListener("blur",blur);document.removeEventListener("visibilitychange",visibility);renderer.domElement.removeEventListener("pointerdown",pointerdown);
      const geometries=new Set<THREE.BufferGeometry>(),allMaterials=new Set<THREE.Material>();
      scene.traverse(object=>{if(object instanceof THREE.Mesh||object instanceof THREE.Line){geometries.add(object.geometry);const m=object.material;(Array.isArray(m)?m:[m]).forEach(v=>allMaterials.add(v));}});
      geometries.forEach(g=>g.dispose());allMaterials.forEach(m=>m.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());sun.shadow.map?.dispose();renderer.renderLists.dispose();renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();
    }
  };
}
