// Headless scene simulation uses real Three geometry and raycasting, a fake GPU,
// and an explicit clock. This is not a browser/WebGL visual acceptance test.
const assert=require('node:assert/strict');
const {test}=require('node:test');
const THREE=require('three');

test('Actual scene: keyboard, touch rays, stops, counters, pets, pause and disposal',()=>{
  const windowTarget=new EventTarget(),documentTarget=new EventTarget();
  let frames=new Map(),nextId=0,now=performance.now(),renderer;
  class Element extends EventTarget {
    dataset={};clientWidth=390;clientHeight=650;children=[];
    setAttribute(){} closest(){return null;} contains(el){return el===this;}
    focus(){documentTarget.activeElement=this;}
    appendChild(el){this.children.push(el);el.parent=this;}
    remove(){if(this.parent)this.parent.children=this.parent.children.filter(el=>el!==this);}
    getBoundingClientRect(){return {left:0,top:0,width:390,height:650};}
    getContext(){return {fillRect(){},clearRect(){},fillText(){}};}
  }
  class FakeRenderer {
    domElement=new Element();shadowMap={};renderLists={dispose(){}};
    constructor(){renderer=this;}
    setPixelRatio(){}setSize(){}dispose(){this.disposed=true;}forceContextLoss(){this.lost=true;}
    render(scene,camera){camera.updateMatrixWorld();this.scene=scene;this.camera=camera;}
  }
  Object.assign(globalThis,{window:windowTarget,document:documentTarget,HTMLElement:Element,
    matchMedia:()=>({matches:false}),
    requestAnimationFrame:fn=>{frames.set(++nextId,fn);return nextId;},
    cancelAnimationFrame:id=>frames.delete(id),
    ResizeObserver:class{observe(){}disconnect(){}},
    IntersectionObserver:class{observe(){}disconnect(){}}
  });
  windowTarget.devicePixelRatio=1;
  documentTarget.hidden=false;documentTarget.createElement=()=>new Element();
  const host=new Element();host.focus();
  const {createCampus}=require('../apps/web/app/k-campus-scene.ts');
  let state;
  const campus=createCampus(host,value=>state=value,()=>new FakeRenderer());
  now=performance.now();
  const tick=(count=1)=>{for(let i=0;i<count;i++){now+=50;const pending=[...frames.values()];frames.clear();pending.forEach(fn=>fn(now));}};
  const key=(type,key)=>{const event=new Event(type,{cancelable:true});event.key=key;windowTarget.dispatchEvent(event);};
  const walk=(keyName,count)=>{key('keydown',keyName);tick(count);key('keyup',keyName);tick(3);};
  tick(3);
  const initialZ=state.z,cat=host.dataset.cat,dog=host.dataset.dog;
  walk('w',4);assert.ok(state.z<initialZ);assert.equal(state.x,1.7);
  walk('s',4);assert.ok(Math.abs(state.z-initialZ)<.001);
  const initialX=state.x;
  walk('d',4);assert.ok(state.x>initialX);
  walk('a',4);assert.ok(Math.abs(state.x-initialX)<.001);
  assert.notEqual(host.dataset.cat,cat);assert.notEqual(host.dataset.dog,dog);
  // Tap a world point projected through the actual camera, first above and then below K.
  const tap=(x,z)=>{
    const projected=new THREE.Vector3(x,.1,z).project(renderer.camera);
    const event=new Event('pointerdown');event.button=0;event.clientX=(projected.x+1)*195;event.clientY=(1-projected.y)*325;
    renderer.domElement.dispatchEvent(event);tick(12);
  };
  tap(1.7,1.45);assert.ok(state.z<initialZ-.6);assert.ok(Math.abs(state.x-1.7)<.01);
  tap(1.7,2.25);assert.ok(Math.abs(state.z-initialZ)<.01);
  // All fifteen pads on the left-to-right route; returning never recounts them.
  walk('ArrowRight',159);assert.equal(state.stage,3);assert.equal(state.nearStop,3);
  assert.equal(state.answers,15);assert.equal(state.correct,11);assert.equal(state.wrong,4);
  tick(210);assert.equal(state.participants,1250);
  const cameraX=renderer.camera.position.x,cameraZ=renderer.camera.position.z;
  walk('ArrowLeft',25);assert.equal(state.answers,15);assert.equal(state.participants,1250);
  assert.ok(renderer.camera.position.x<cameraX);
  walk('ArrowDown',7);assert.ok(renderer.camera.position.z>cameraZ);
  const paused={...state},pets=[host.dataset.cat,host.dataset.dog];
  campus.setPaused(true);tick(30);assert.deepEqual(state,paused);assert.deepEqual([host.dataset.cat,host.dataset.dog],pets);
  campus.setPaused(false);tick(3);
  documentTarget.hidden=true;const hidden={...state},hiddenPets=[host.dataset.cat,host.dataset.dog];tick(20);
  assert.deepEqual(state,hidden);assert.deepEqual([host.dataset.cat,host.dataset.dog],hiddenPets);documentTarget.hidden=false;
  let disposals=0;renderer.scene.traverse(obj=>{if(obj.geometry)obj.geometry.addEventListener('dispose',()=>disposals++);});
  campus.dispose();assert.equal(frames.size,0);assert.equal(host.children.length,0);assert.equal(renderer.disposed,true);assert.equal(renderer.lost,true);assert.ok(disposals>100);
  const disposed={...state};key('keydown','d');tick(4);assert.deepEqual(state,disposed);
});
