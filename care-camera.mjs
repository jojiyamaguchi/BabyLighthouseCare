import * as THREE from './vendor/three.module.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const clamp=THREE.MathUtils.clamp;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const addBox=(boxes,center,w,h,d,base=0)=>boxes.push({center,w,h,d,base});

// Orthographic compositions are fitted in camera space, not world X/Y.
// Framing a whole gesture (including its props and the nearby helper) keeps
// feet, faces and the baby-sized furnishings in the shot on phones and PCs.
function compose(boxes,focus,{yaw=.18,pitch=.34,minW=4.65,minH=3.95,pad=.75}={}){
 const right=V(Math.cos(yaw),0,-Math.sin(yaw));
 const toward=V(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
 const up=toward.clone().cross(right).normalize();
 let left=Infinity,rightEdge=-Infinity,bottom=Infinity,top=-Infinity;
 for(const {center,w,h,d,base} of boxes){
  // center is the horizontal anchor; base and h give the visible vertical extent.
  const c=V(center.x,base+h*.5,center.z);
  const halfX=Math.abs(right.x)*w*.5+Math.abs(right.y)*h*.5+Math.abs(right.z)*d*.5;
  const halfY=Math.abs(up.x)*w*.5+Math.abs(up.y)*h*.5+Math.abs(up.z)*d*.5;
  const x=c.dot(right),y=c.dot(up);
  left=Math.min(left,x-halfX);rightEdge=Math.max(rightEdge,x+halfX);
  bottom=Math.min(bottom,y-halfY);top=Math.max(top,y+halfY);
 }
 const target=right.clone().multiplyScalar((left+rightEdge)*.5).addScaledVector(up,(bottom+top)*.5).addScaledVector(toward,focus.dot(toward));
 return {target,pos:target.clone().addScaledVector(toward,13.0),span:Math.max(minW,rightEdge-left+pad),minHeight:Math.max(minH,top-bottom+pad)};
}
function helperBox(boxes,group,guest=false){
 if(group?.visible!==false&&group?.position)addBox(boxes,group.position,guest?1.35:.95,1.70,guest?1.2:.85,group.position.y);
}
function chibiBox(boxes,p){addBox(boxes,p,1.55,1.67,1.45,p.y||.025);}
export function careShot(scene){
 if(scene.mode!=='home'||!scene.babyBase)return null;
 const b=scene.babyBase,s=scene.service,bath=scene.bath,boxes=[];
 const lamp=scene.lamp?.group,chibi=scene.chibi?.group;
 if(bath){
  const phase=bath.phase;
  if(!['escape','catch','escort','in','wash','out','chibi-in','chibi-wash','chibi-out'].includes(phase))return null;
  const tub=V(0,.025,1.05),moving=['escape','catch','escort'].includes(phase),chibiWashing=phase.startsWith('chibi-');
  // Chase is allowed a wider follow shot; the actual wash gets a close view.
  addBox(boxes,b,1.65,2.6,1.50,Math.max(0,b.y-.1));
  if(lamp&&distance(b,lamp.position)<4)helperBox(boxes,lamp);
  if(!moving||distance(b,tub)<2.4)addBox(boxes,tub,2.30,1.0,2.05,0);
  if(bath.withChibi&&chibi&&(chibiWashing||distance(b,chibi.position)<2.85))chibiBox(boxes,chibi.position);
  return compose(boxes,V(b.x,1.05,b.z),{yaw:.18,pitch:.32,minW:moving?7.0:5.0,minH:moving?4.8:4.1,pad:moving?1.25:.9});
 }
 if(!s||s.phase!=='care'||!['feed','play','book','rest'].includes(s.kind)||s.chibiPlay)return null;
 const caregiver=s.guest?scene.guest?.group:lamp;
 if(s.kind==='rest'){
  // Use the bed, not the animated root pivot, as a steady sleeping composition.
  // Before the blanket is on and while the baby dreams, the pillow stays in frame.
  const bed=scene.bed?.position||V(4.55,0,3.57);
  addBox(boxes,bed,2.85,2.36,2.65,.02);
  if(s.napRetreatFrom)helperBox(boxes,{position:s.napRetreatFrom},!!s.guest);
  if(scene.chibiPresent&&!scene.chibiLeaving)chibiBox(boxes,V(2.95,.022,4.30));
  return compose(boxes,V(bed.x,1,bed.z),{yaw:.06,pitch:.46,minW:4.65,minH:3.8,pad:.8});
 }
 // The baby sits or stands in one place during these actions. Keep the helper
 // beside it without letting a distant visitor pull the camera back.
 addBox(boxes,b,1.6,s.kind==='play'?2.65:2.25,1.65,Math.max(0,b.y-.03));
 if(caregiver&&distance(b,caregiver.position)<2.6)helperBox(boxes,caregiver,!!s.guest);
 if(scene.chibiPresent&&!scene.chibiLeaving&&['feed','book'].includes(s.kind)){
  // Frame Chibby's destination, avoiding zoom changes while it trots into place.
  const side=b.x>2?-1:1;
  chibiBox(boxes,V(clamp(b.x+side*1.55,-4.5,5.5),.022,clamp(b.z-.05,-3,3.6)));
 }
 // A little toward the reader so the baby's face is visible in profile,
 // but stay on the open front side of the cutaway room.
 const bookYaw=s.kind==='book'&&caregiver?clamp(Math.atan2(caregiver.position.x-b.x,caregiver.position.z-b.z)*.42,-.50,.50):.18;
 return compose(boxes,V(b.x,1.08,b.z),{yaw:bookYaw,pitch:.32,minW:s.kind==='book'?4.9:4.65,minH:3.8,pad:.8});
}
