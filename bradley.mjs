import * as THREE from './vendor/three.module.js';
// Build the smaller white sibling from the existing lighthouse's untouched
// rest-pose meshes. Only the coat is compressed; head, hands, legs, and their
// material colors remain the same size and design.
export const BRADLEY_COAT_BASE=.431,BRADLEY_COAT_TOP=.999,BRADLEY_COAT_RATIO=2/3;
const DROP=(BRADLEY_COAT_TOP-BRADLEY_COAT_BASE)*(1-BRADLEY_COAT_RATIO);
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
function makeJoint(body,name,p){const a=new THREE.Group();a.name=name;a.position.copy(p);body.add(a);return a;}
export function makeBradleyTemplate(source){
 source.updateMatrixWorld(true);
 const group=new THREE.Group();group.name='Guest_bradley';
 const body=new THREE.Group();body.name='BradleyBody';group.add(body);
 const armR=source.getObjectByName('ArmR').getWorldPosition(V()),armL=source.getObjectByName('ArmL').getWorldPosition(V());
 armR.y-=DROP;armL.y-=DROP;
 const arms=[makeJoint(body,'BradleyArmR',armR),makeJoint(body,'BradleyArmL',armL)];
 const legs=[makeJoint(body,'BradleyLegR',source.getObjectByName('ThighR').getWorldPosition(V())),makeJoint(body,'BradleyLegL',source.getObjectByName('ThighL').getWorldPosition(V()))];
 source.traverse(o=>{
  if(!o.isMesh)return;
  const name=o.name,side=/L\d*$/.test(name)?1:0,isLeg=name.startsWith('脚と足'),isArm=/^(墨の腕|掌|短い指|親指)/.test(name),isCoat=/^(胴｜|縦の継ぎ目|裾の丸い小口)/.test(name);
  const parent=isLeg?legs[side]:isArm?arms[side]:body,pivot=parent===body?V():parent.position;
  const geo=o.geometry.clone(),pos=geo.attributes.position,v=V();
  for(let i=0;i<pos.count;i++){
   o.getVertexPosition(i,v);v.applyMatrix4(o.matrixWorld);
   if(isCoat)v.y=BRADLEY_COAT_BASE+(v.y-BRADLEY_COAT_BASE)*BRADLEY_COAT_RATIO;
   else if(!isLeg)v.y-=DROP;
   v.sub(pivot);pos.setXYZ(i,v.x,v.y,v.z);
  }
  pos.needsUpdate=true;geo.deleteAttribute('skinIndex');geo.deleteAttribute('skinWeight');geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere();
  const material=o.material.clone(),n=material.name||'';
  if(n.startsWith('01 '))material.color.setHex(0xf1eee4);
  else if(n.startsWith('03 '))material.color.setHex(0xcac8be);
  else if(n.startsWith('05 '))material.color.setHex(0xc2bfb6);
  const m=new THREE.Mesh(geo,material);m.name=name;parent.add(m);
 });
 return group;
}
export function cloneBradley(template){
 const group=template.clone(true),body=group.getObjectByName('BradleyBody');
 return{group,body,id:'bradley',arms:['BradleyArmR','BradleyArmL'].map(n=>group.getObjectByName(n)),legs:['BradleyLegR','BradleyLegL'].map(n=>group.getObjectByName(n)),floatingRing:null};
}
