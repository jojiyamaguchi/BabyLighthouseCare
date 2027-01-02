import * as THREE from './vendor/three.module.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const clamp=THREE.MathUtils.clamp;
const roomTarget=V(0,2.62,.35), roomPosition=V(6,9.42,14);
const toward=roomPosition.clone().sub(roomTarget).normalize();
const right=V(toward.z,0,-toward.x).normalize(),up=toward.clone().cross(right).normalize();
export const toggleCameraView=(current,requested)=>current===requested?'close':requested;
export const freshRoomView=()=>({x:0,y:0,zoom:1.85});
export function roomSize(aspect,zoom){
 const h=Math.max(12.35/aspect,10.8)/zoom;
 return {width:h*aspect,height:h};
}
export function manualShot(scene){
 if(scene.view==='baby'&&scene.babyBase){
  // The base is only the walking goal. During mounting and on a dog's
  // RideAnchor the actual three-dimensional world position changes independently.
  // Follow the rendered body, with the camera smoothing its tiny idle bobs.
  const b=scene.baby?.group?.getWorldPosition(V())||scene.babyBase,target=V(b.x,b.y+1.10,b.z+.06);
  return {target,pos:target.clone().add(V(2.4,4.3,13)),span:3.95,minHeight:3.7};
 }
 if(scene.view==='room'){
  const p=scene.roomView||freshRoomView(),target=roomTarget.clone().addScaledVector(right,p.x).addScaledVector(up,p.y);
  return {target,pos:target.clone().add(roomPosition.clone().sub(roomTarget)),span:12.35/p.zoom,minHeight:10.8/p.zoom};
 }
 return null;
}
// Move the viewport so the same point remains under the current pinch midpoint.
// Dragging is the same operation with a zoom multiplier of one.
export function changeRoomView(state,aspect,rect,from,to,factor=1){
 const old=roomSize(aspect,state.zoom),zoom=clamp(state.zoom*factor,1.08,3.6),next=roomSize(aspect,zoom);
 const x=(p)=>(p.x-rect.left)/rect.width-.5,y=(p)=>.5-(p.y-rect.top)/rect.height;
 return {zoom,x:clamp(state.x+x(from)*old.width-x(to)*next.width,-7.8,7.8),
 y:clamp(state.y+y(from)*old.height-y(to)*next.height,-5.1,5.1)};
}
const midpoint=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
// Tap-to-pet remains possible. A pan or two-finger gesture never pets.
export function bindRoomGesture(el,{active,change,tap}){
 const pointers=new Map();let started=false,moved=false,origin=null,consumed=new Set();
 const point=e=>({x:e.clientX,y:e.clientY});
 const clear=()=>{for(const id of pointers.keys())consumed.add(id);pointers.clear();started=false;moved=false;origin=null;};
 const owns=e=>consumed.has(e.pointerId);
 const down=e=>{
  if(!active()){consumed.delete(e.pointerId);return false;}
  const id=e.pointerId,p=point(e);consumed.add(id);pointers.set(id,p);
  if(pointers.size===1){started=true;moved=false;origin=p;}
  else moved=true;
  try{el.setPointerCapture(id)}catch(_){}
  return true;
 };
 const move=e=>{
  if(!owns(e))return false;
  if(!active()){clear();return true;}
  if(!pointers.has(e.pointerId))return true;
  const before=[...pointers.values()],p=point(e);pointers.set(e.pointerId,p);const after=[...pointers.values()];
  if(after.length>=2){const d=distance(before[0],before[1]);if(d>2)change(midpoint(before[0],before[1]),midpoint(after[0],after[1]),distance(after[0],after[1])/d);moved=true;}
  else if(moved||distance(origin,p)>7){change(moved?before[0]:origin,p,1);moved=true;}
  return true;
 };
 const up=(e,cancel=false)=>{
  if(!owns(e))return false;
  const wasTracked=pointers.delete(e.pointerId);consumed.delete(e.pointerId);
  if(wasTracked&&started&&!moved&&!pointers.size&&!cancel&&active())tap(e);
  if(!pointers.size){started=false;moved=false;origin=null;}
  return true;
 };
 el.addEventListener('wheel',e=>{if(!active())return;e.preventDefault();const p=point(e);change(p,p,Math.exp(-e.deltaY*.0018));},{passive:false});
 return {down,move,up,clear};
}
