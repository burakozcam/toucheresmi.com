import * as T from 'three';
import {trees,seed} from './campus-world';
import type {CampusModel} from './campus-model';
/** Shared geometry/instances; impacts bend above the rooted base, never topple trees. */
export function createNature(scene:T.Scene,model:CampusModel){
 const bark=new T.MeshStandardMaterial({color:'#80664a',roughness:1}),foliage=new T.MeshStandardMaterial({color:'#738456',roughness:1}),leafMat=new T.MeshStandardMaterial({color:'#a69a60',roughness:1,side:T.DoubleSide});
 const trunks=new T.InstancedMesh(new T.CylinderGeometry(.25,.4,2.3,8),bark,trees.length),branches=new T.InstancedMesh(new T.CylinderGeometry(.09,.14,1.3,6),bark,trees.length*2),crowns=new T.InstancedMesh(new T.SphereGeometry(1,10,8),foliage,trees.length*3);
 trunks.castShadow=crowns.castShadow=true;trunks.receiveShadow=crowns.receiveShadow=true;scene.add(trunks,branches,crowns);
 const shape=new T.Shape();shape.moveTo(0,-.12);shape.bezierCurveTo(-.14,-.04,-.12,.1,0,.19);shape.bezierCurveTo(.13,.07,.12,-.04,0,-.12);const geo=new T.ShapeGeometry(shape,4),leaves=new T.InstancedMesh(geo,leafMat,model.leaves.length);leaves.frustumCulled=false;scene.add(leaves);const dummy=new T.Object3D(),colors=['#9c9253','#96774d','#b5a16c','#707a45'];
 for(let i=0;i<model.leaves.length;i++)leaves.setColorAt(i,new T.Color(colors[i%4]));for(let i=0;i<trees.length*3;i++)crowns.setColorAt(i,new T.Color(i%3===0?'#75865b':i%3===1?'#60764b':'#81915c'));
 function update(){for(let i=0;i<trees.length;i++){const t=trees[i],near=Math.hypot(t.x-model.point.x,t.z-model.point.z)<35,shake=model.treeShake[i],bend=near&&!model.reduced?Math.sin(model.time*22+i)*shake*.1:0,wind=near&&!model.reduced?Math.sin(model.time*.7+i)*.012:0;
  dummy.position.set(t.x+bend*1.15*t.scale,1.15*t.scale,t.z);dummy.rotation.set(0,t.rotation,bend);dummy.scale.setScalar(t.scale);dummy.updateMatrix();trunks.setMatrixAt(i,dummy.matrix);
  for(let b=0;b<2;b++){const side=b?1:-1;dummy.position.set(t.x+side*.5*t.scale+bend*2,1.9*t.scale,t.z);dummy.rotation.set(0,t.rotation,side*.7+bend);dummy.scale.setScalar(t.scale);dummy.updateMatrix();branches.setMatrixAt(i*2+b,dummy.matrix)}
  for(let c=0;c<3;c++){dummy.position.set(t.x+(c-1)*.65*t.scale+bend*2.8, (2.8+(c%2)*.5)*t.scale,t.z+(c%2)*.4);dummy.rotation.set(wind,bend+wind,t.rotation+wind);dummy.scale.set((1.05+(c%2)*.15)*t.scale,(.9+c*.08)*t.scale,1.1*t.scale);dummy.updateMatrix();crowns.setMatrixAt(i*3+c,dummy.matrix)}
 }
 for(let i=0;i<model.leaves.length;i++){const l=model.leaves[i],near=Math.hypot(l.x-model.point.x,l.z-model.point.z)<30;dummy.position.set(l.x,l.y,l.z);dummy.rotation.set(-Math.PI/2+(l.y>.1?Math.sin(model.time*5+i)*.55:0),l.angle,l.y>.1?Math.cos(model.time*4+i)*.25:0);dummy.scale.setScalar(near?.75+seed(i)*.55:0);dummy.updateMatrix();leaves.setMatrixAt(i,dummy.matrix)}trunks.instanceMatrix.needsUpdate=branches.instanceMatrix.needsUpdate=crowns.instanceMatrix.needsUpdate=leaves.instanceMatrix.needsUpdate=true;
 }
 update();return{update,leaves};
}
