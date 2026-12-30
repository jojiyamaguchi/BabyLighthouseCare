import * as THREE from './vendor/three.module.js';
import {GLTFLoader} from './vendor/addons/loaders/GLTFLoader.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const BOX=V(-6.27,.33,-2.83),SHELF=V(-5.08,.065,-2.83),DISPLAY=V(-.10,.065,1.30);
const smooth=x=>{x=THREE.MathUtils.clamp(x,0,1);return x*x*(3-2*x)};
const turn=(a,b,f)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*f;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
import {makeTreasureGestures,GESTURE_MS,SHOW_TIMING} from './treasure-gestures.mjs?v=40';
export {SHOW_TIMING};
export const ShowTreasureMethods={
 initTreasureBox(){
  if(this.treasureBox)return;
  const box=new THREE.Group();box.name='たからもの入れ';box.position.copy(BOX);this.home.add(box);this.treasureBox=box;
  // Real open box on the now-clear bottom shelf; the lid is hinged at its back.
  const wood=0xb98e61,inside=0xd8b48a,trim=0x96704e;
  this.box([.90,.075,1.72],inside,V(0,.037,0),box);
  for(const x of [-.42,.42])this.box([.07,.48,1.72],wood,V(x,.25,0),box);
  for(const z of [-.82,.82])this.box([.84,.48,.075],wood,V(0,.25,z),box);
  for(const z of [-.79,.79])this.box([.018,.15,.07],trim,V(.46,.18,z),box);
  const lid=new THREE.Group();lid.name='たからもの入れの蓋';lid.position.set(-.46,.50,0);box.add(lid);
  this.box([.94,.085,1.77],0xd4b18a,V(.46,.045,0),lid);this.box([.065,.09,1.77],trim,V(.90,.02,0),lid);
  const clasp=this.box([.075,.14,.19],0xc7a76a,V(.95,-.005,0),lid);clasp.name='真鍮の留め具';this.treasureBoxLid=lid;
  this.treasureModels=new Map();
 },
 async showTreasure(item){
  if(!this.active||this.mode!=='home'||this.service||this.bath||this.treasureShow||this.toiletDoing)return false;
  this.initTreasureBox();this.detachWaitingBaby();
  let model=null;
  if(item){const id=item[0].replace(/^t_/,'');
   try{if(!this.treasureModels.has(id)){const loader=new GLTFLoader();const result=await Promise.race([loader.loadAsync('./treasure-models/'+id+'.glb?v=40'),new Promise((_,reject)=>setTimeout(()=>reject(new Error('Treasure model timeout')),9000))]);this.treasureModels.set(id,result.scene);}model=this.treasureModels.get(id).clone(true);}catch(e){console.warn('Treasure model could not open',e);return false;}
  }
  if(!this.active||this.mode!=='home'||this.service||this.bath||this.toiletDoing)return false;
  this.beginTreasureShow(item,model);return true;
 },
 beginTreasureShow(item,model,now=performance.now()){
  this.initTreasureBox();this.detachWaitingBaby();this.treasureShow={item,model,gestures:makeTreasureGestures(),phase:'go',at:now,route:[V(-3.65,.065,-.75),SHELF.clone()]};
  this.pose='idle';this.poseDuration=0;this.goalKey='';this.crying=false;this.happyUntil=0;this.happyFaceUntil=0;
  if(model){const bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(V());this.treasureShow.gripHalf=Math.min(.22,Math.max(.045,size.x*.32));this.home.add(model);model.position.copy(BOX).add(V(.04,.35,0));model.visible=false;}
 },
 treasurePhase(phase,now){this.treasureShow.phase=phase;this.treasureShow.at=now;},
 moveShowBaby(target,dt,speed=2.10){
  const p=this.babyBase,d=distance(p,target);if(d>.065){
   const yaw=Math.atan2(target.x-p.x,target.z-p.z),f=Math.min(1,speed*dt/d);
   p.x+=(target.x-p.x)*f;p.z+=(target.z-p.z)*f;this.babyYaw=turn(this.babyYaw,yaw,Math.min(1,dt*11));this.walkingBaby=true;
  }p.y=THREE.MathUtils.lerp(p.y,.065,Math.min(1,dt*10));return d<.08;
 },
 treasureRoute(route,dt){if(!route.length)return true;if(this.moveShowBaby(route[0],dt)){this.babyBase.copy(route.shift());return !route.length;}return false;},
 showArms(holding,t,animated=false){
  const left=this.arms[0],right=this.arms[1];
  if(right){right.scale.setScalar(1);right.quaternion.copy(this.armRest[1]);right.rotateY(-.95);right.rotateZ(.12+.12*Math.sin(t*5));}
  if(left){left.scale.setScalar(1);left.quaternion.copy(this.armRest[0]);if(holding&&!animated){left.rotateY(.85);left.rotateZ(-.12);}else{left.rotateZ(.55+1.05*Math.sin(t*5.7));left.rotateY(.22+.66*Math.sin(t*3.8));left.rotateX(.30*Math.sin(t*7.0));}}
 },
 // Aim the short magical arms at their real grip positions. Only the
 // treasure being held moves with the hand, never independently in midair.
 aimTreasureHand(index,target){
  const arm=this.arms[index],root=this.baby.group;if(!arm)return;
  root.updateWorldMatrix(true,true);
  const local=arm.parent.worldToLocal(root.localToWorld(target.clone()));
  const dir=local.sub(arm.position),base=V(index===0?-.216:.216,.09,.15),length=base.length();
  arm.quaternion.copy(this.armRest[index]);
  const rest=base.clone().normalize().applyQuaternion(arm.quaternion);
  if(dir.lengthSq()>.0001)arm.quaternion.premultiply(new THREE.Quaternion().setFromUnitVectors(rest,dir.clone().normalize()));
  // Stretch only along the limb's own axis; the round little hand and
  // forearm retain their normal thickness even when reaching high.
  const axis=base.clone().normalize(),k=THREE.MathUtils.clamp(dir.length()/length,.72,3.15)-1;
  const x=axis.x,y=axis.y,z=axis.z;
  const stretch=new THREE.Matrix4().set(1+k*x*x,k*x*y,k*x*z,0,k*y*x,1+k*y*y,k*y*z,0,k*z*x,k*z*y,1+k*z*z,0,0,0,0,1);
  arm.scale.setScalar(1);arm.matrix.compose(arm.position,arm.quaternion,arm.scale).multiply(stretch);arm.matrixAutoUpdate=false;arm.matrixWorldNeedsUpdate=true;
 },
 applyTreasureGesture(s,seconds){
  const n=Math.min(s.gestures.length-1,Math.floor(seconds*1000/GESTURE_MS));
  const name=s.gestures[Math.max(0,n)],u=THREE.MathUtils.clamp((seconds*1000-n*GESTURE_MS)/GESTURE_MS,0,1),e=smooth(u/.17)*smooth((1-u)/.17),p=u*Math.PI*2;
  s.gesture=name;
  const root=this.baby.group,model=s.model,center=V(.20,1.02,.48),rot=V(0,.12,.02);
  let left=V(-.17,1.00,.43),right=V(.37,1.00,.43),both=false,lift=0,headX=0,headZ=0,headY=0,bodyZ=0,bodyX=0,bodyY=0;
  const grip=(s.gripHalf||.14);
  if(name==='wave'){
   // Free hand flutters very rapidly, almost faster than the baby can speak.
   left.lerp(V(-.75+.12*Math.sin(p*6),1.14+.22*Math.sin(p*6),.36+.11*Math.cos(p*6)),e);
   center.y+=.035*e*Math.sin(p*3);bodyZ=.05*e*Math.sin(p*3);
  }else if(name==='raise'){
   // Both hands lift the treasure as high as the short arms can reach.
   const up=e*(.80+.20*Math.sin(Math.PI*u));
   center.lerp(V(.13,1.45,.65),up);both=true;lift=.17*up;headX=-.15*up;headZ=-.07*up;bodyX=-.045*up;
  }else if(name==='vehicle'){
   // Sweep it through the air as a little plane or toy car, with a bank.
   center.x+=e*(.30+.27*Math.sin(p*2));center.y+=e*.20*Math.sin(p*2+.9);center.z+=e*(.10+.11*Math.cos(p*2));
   rot.y+=e*.75*Math.sin(p*2);rot.z=e*.47*Math.cos(p*2);rot.x=e*.24*Math.sin(p*2);
   left.lerp(V(-.52,.96+.17*Math.sin(p*2),.49),e);bodyZ=-.105*e*Math.sin(p*2);headY=.30*e*Math.sin(p*2);
  }else if(name==='circle'){
   // Outward/upward/inward circles with both arms. One hand still holds
   // the treasure, so it follows the right arm's enormous imaginary shape.
   const theta=p-Math.PI/2,up=(Math.sin(theta)+1)/2;
   left.lerp(V(-.50-.37*(1+Math.cos(theta))/2,.96+.42*Math.sin(theta),.40),e);
   const hand=V(.50+.37*(1+Math.cos(theta))/2,.96+.42*Math.sin(theta),.40);
   center.lerp(hand.clone().add(V(-grip,.055,.075)),e);rot.z=e*.30*Math.cos(theta);lift=.155*up*e;headX=-.105*up*e;bodyZ=.05*Math.cos(theta)*e;
  }else if(name==='tilt'){
   // Tip the treasure side to side in two hands; its head follows in sync.
   const sw=Math.sin(p*2);both=true;center.x+=.13*sw*e;center.y+=.065*e*Math.cos(p*2);rot.z=.48*sw*e;headZ=.24*sw*e;bodyZ=.11*sw*e;
  }else{
   // Proud little expert: peer down, bring it close, nod rapidly and
   // look up again while still chattering.
   const nod=Math.sin(p*3);both=true;center.lerp(V(.08,1.08,.40),e);rot.x=.18*e;
   headX=e*(.23+.12*nod);headZ=.09*e*Math.sin(p);bodyX=.07*e;
  }
  model.position.copy(center);model.rotation.set(rot.x,rot.y,rot.z);
  // Contact points rotate along with the object. Narrow treasures keep the
  // hands close together instead of pretending to grip a wide invisible box.
  const quaternion=model.quaternion;
  right.copy(V(grip,-.045,-.055).applyQuaternion(quaternion).add(center));
  if(both)left.lerp(V(-grip,-.045,-.055).applyQuaternion(quaternion).add(center),e);
  this.aimTreasureHand(0,left);this.aimTreasureHand(1,right);
  root.rotation.z+=bodyZ;root.rotation.x+=bodyX;root.rotation.y+=bodyY;
  root.position.y+=lift+.022*e*Math.abs(Math.sin(p*3));
  if(lift>.005)for(let i=0;i<this.feet.length;i++)this.feet[i].rotateX((i===2?-.43:.48)*(lift/.17));
  this.head?.rotateX(headX+.044*Math.sin(seconds*8));this.head?.rotateY(headY);this.head?.rotateZ(headZ+.035*Math.sin(seconds*4.7));
 },
 updateTreasureShow(now,dt){
  const s=this.treasureShow,t=now-s.at,seconds=t/1000,p=this.babyBase,b=this.baby.group,model=s.model;
  this.walkingBaby=false;this.crying=false;this.seated=false;this.bookReaching=false;this.babyIntent='hold';this.tearGroup.visible=false;this.treasureCamera=null;
  let holding=false,reaching=false,talking=false,presenting=false,proud=false,empty=false;
  if(s.phase==='go'){
   if(this.treasureRoute(s.route,dt)){this.treasurePhase('open',now);}
  }else if(s.phase==='open'){
   this.babyYaw=turn(this.babyYaw,-Math.PI/2,Math.min(1,dt*11));this.treasureBoxLid.rotation.z=1.45*smooth(t/700);reaching=true;
   if(t>=850){this.treasurePhase(model?'pick':'empty',now);if(model){model.visible=true;s.pickFrom=BOX.clone().add(V(.08,.37,0));}}
  }else if(s.phase==='pick'){
   reaching=true;const f=smooth(t/850);model.position.copy(s.pickFrom).lerp(V(p.x-.55,.98,p.z),f);model.position.y+=.46*Math.sin(Math.PI*f);
   if(t>=850){b.add(model);model.position.set(.20,1.02,.48);model.rotation.set(0,.2,.04);holding=true;this.treasurePhase('close',now);}
  }else if(s.phase==='close'){
   holding=true;this.treasureBoxLid.rotation.z=1.45*(1-smooth(t/600));if(t>=600){s.route=[V(-3.5,.065,-.75),DISPLAY.clone()];this.treasurePhase('bring',now);}
  }else if(s.phase==='empty'){
   empty=true;this.babyYaw=turn(this.babyYaw,-Math.PI/2,Math.min(1,dt*9));this.treasureBoxLid.rotation.z=1.45*(1-smooth((t-1200)/650));
   if(t>=2050){s.route=[V(-3.5,.065,-.75),DISPLAY.clone()];this.treasurePhase('empty-back',now);}
  }else if(s.phase==='bring'){
   holding=true;if(this.treasureRoute(s.route,dt)){this.treasurePhase('present',now);}
  }else if(s.phase==='empty-back'){
   if(this.treasureRoute(s.route,dt)){this.treasurePhase('empty-end',now);}
  }else if(s.phase==='empty-end'){
   this.faceCamera(dt);empty=true;if(t>=1400){this.finishTreasureShow(now);return;}
  }else if(s.phase==='present'){
   this.treasureCamera={pos:V(3,4.7,12),target:V(DISPLAY.x,1.08,DISPLAY.z),span:5.65};
   this.faceCamera(dt);holding=presenting=true;
   if(t>=SHOW_TIMING.present){this.treasurePhase('talk',now);this.onTreasureTalk?.(s.item);}
  }else if(s.phase==='talk'){
   this.treasureCamera={pos:V(3,4.7,12),target:V(DISPLAY.x,1.08,DISPLAY.z),span:5.65};
   this.faceCamera(dt);holding=talking=true;
   if(t>=SHOW_TIMING.talk){this.treasurePhase('proud',now);}
  }else if(s.phase==='proud'){
   this.treasureCamera={pos:V(3,4.7,12),target:V(DISPLAY.x,1.08,DISPLAY.z),span:5.65};
   this.faceCamera(dt);holding=proud=true;
   if(t>=SHOW_TIMING.proud){model.position.set(.20,1.02,.48);model.rotation.set(0,.2,.04);s.route=[V(-3.5,.065,-.75),SHELF.clone()];this.treasurePhase('return',now);}
  }else if(s.phase==='return'){
   holding=true;if(this.treasureRoute(s.route,dt)){this.treasurePhase('replace-open',now);}
  }else if(s.phase==='replace-open'){
   holding=true;this.babyYaw=turn(this.babyYaw,-Math.PI/2,Math.min(1,dt*11));this.treasureBoxLid.rotation.z=1.45*smooth(t/650);
   if(t>=650){model.updateWorldMatrix(true,true);const start=model.getWorldPosition(V());this.home.attach(model);s.replaceFrom=start;this.treasurePhase('replace',now);}
  }else if(s.phase==='replace'){
   reaching=true;const f=smooth(t/750);model.position.copy(s.replaceFrom).lerp(BOX.clone().add(V(.08,.35,0)),f);model.position.y+=.32*Math.sin(Math.PI*f);
   if(t>=750){model.visible=false;this.treasurePhase('finish',now);}
  }else if(s.phase==='finish'){
   this.treasureBoxLid.rotation.z=1.45*(1-smooth(t/550));if(t>=550){this.finishTreasureShow(now);return;}
  }
  this.pose='idle';this.poseDuration=0;
  this.updateBaby(now,false);
  if(holding||reaching){this.showArms(holding,seconds,talking);if(reaching){b.rotation.x=.19;this.arms.forEach((arm,i)=>{arm.rotateY(i?-.78:.78);arm.rotateX(.28);});}}
  if(presenting){
   // "Look!" A quick lift followed by a steady beat, facing the player.
   const lift=smooth(t/430);model.position.set(.20,1.02+.12*lift,.48+.12*lift);model.rotation.set(0,.12,.02);
   b.rotation.x=.064*lift;this.head?.rotateX(-.105*lift);this.head?.rotateZ(.045*lift);
   for(const arm of this.arms)arm.scale.setScalar(1+.14*lift);
   this.mouthNeutral.visible=true;this.mouthSmile.visible=this.mouthTalkOpen.visible=this.mouthTalkClosed.visible=false;
  }else if(proud){
   // "Right?" The chatter stops; a little emphatic nod, then a proud,
   // self-assured head tilt and the original unmistakable W-shaped mouth.
   const ease=smooth(t/380),nod=t<720?Math.sin(Math.PI*smooth((t-140)/580)):0;
   model.position.set(.20,1.02+.045*ease,.50);model.rotation.set(0,.16,.035);
   b.rotation.x=-.085*ease;b.rotation.z=.037*ease;this.head?.rotateX(.115*nod-.085*ease);this.head?.rotateZ(-.12*ease);
   this.mouthNeutral.visible=true;this.mouthSmile.visible=this.mouthTalkOpen.visible=this.mouthTalkClosed.visible=false;
  }else if(talking){
   // Match the user's triangle / closed caret mouth, never the normal smile.
   this.applyTreasureGesture(s,seconds);
   const open=Math.sin(seconds*17+.35*Math.sin(seconds*4.8))>-.13;
   this.mouthNeutral.visible=false;this.mouthSmile.visible=false;this.mouthTalkOpen.visible=open;this.mouthTalkClosed.visible=!open;
  }else if(empty){this.head?.rotateY(.47*Math.sin(seconds*9));this.head?.rotateZ(.09*Math.sin(seconds*5));}
  this.updateRequestDog(now);this.updateChibiHome?.(now,dt);this.updateBathSmell?.(now);
 },
 finishTreasureShow(now){
  const s=this.treasureShow;s.model?.removeFromParent();this.treasureBoxLid.rotation.z=0;this.treasureShow=null;this.treasureCamera=null;this.goalKey='';this.mouthTalkOpen.visible=false;this.mouthTalkClosed.visible=false;
  if(s.item)this.celebrate(now);this.onCareComplete?.('showTreasure');
 }
};
