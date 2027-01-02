import {CHIBI_PLAY_MS} from './chibi.mjs?v=118';
import {NAP_TIMING,makeDreamEvents,NAP_WATCH_POINT,napRetreatProgress} from './nap-timing.mjs?v=118';
import * as THREE from './vendor/three.module.js';
import {needStage} from './state.mjs?v=118';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const clamp=THREE.MathUtils.clamp,lerp=THREE.MathUtils.lerp;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const turn=(a,b,f)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*f;
const BED=V(4.55,.23,3.57),TOILET=V(-4.18,.07,-4.00),TOILET_SPOT=V(-4.18,.08,-3.73),BOOK_SPOT=V(-5.0,.065,-2.48),BOOK_PICK=V(-5.5,.045,-2.83),BALL=V(-4.17,.25,3.38),WINDOW=V(.20,.065,-2.35),CHAIR=V(3.55,.045,-2.50),CHAIR_APPROACH=V(3.23,.045,-1.92),EXIT=V(8.6,.045,1.15);
const wander=[V(-.55,.065,1.30),V(1.20,.065,1.10),V(.85,.065,-.45),V(-1.45,.065,-.55),V(-1.85,.065,1.30),V(.20,.065,2.05)];
const bedWander=[V(3.14,.065,2.65),V(3.2,.065,3.87),V(4.15,.065,2.08)];
const bookWander=[V(-4.4,.065,-1.2),V(-4.75,.065,-2.0),V(-4.15,.065,-2.35)];
const toyWander=[V(-3.28,.065,2.82),V(-3.6,.065,3.62),V(-4.0,.065,2.40)];
function mesh(geo,col){return new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:col,roughness:.88}));}
export const LivingMethods={
 initLiving(){
  if(this.livingReady)return;this.livingReady=true;this.babyBase=this.baby.home.clone();this.babyYaw=this.baby.yaw;this.babyIntent='idle';this.goalIndex=0;this.goal=null;this.goalKey='';this.goalAt=0;this.walkingBaby=false;this.seated=false;this.crying=false;this.service=null;this.lastHomeFrame=null;
  this.lamp.home.copy(CHAIR);this.lamp.group.position.copy(CHAIR);this.lamp.yaw=Math.PI/2;this.lamp.group.rotation.y=this.lamp.yaw;
  this.prepareLampSit();this.lampSitPose(1);this.prepareMouth();this.initTreasureBox?.();
  // Round padded dog cushion at the front right. The former corner becomes a toilet area.
  this.bed=new THREE.Group();this.bed.name='丸い犬用クッション';this.bed.position.set(BED.x,0,BED.z);this.home.add(this.bed);
  const base=mesh(new THREE.SphereGeometry(1,40,20),0x8fa79d);base.scale.set(1.22,.16,1.22);base.position.y=.16;this.bed.add(base);
  const rim=mesh(new THREE.TorusGeometry(.93,.235,18,48),0xaabdb0);rim.rotation.x=Math.PI/2;rim.scale.set(1,1,.78);rim.position.y=.24;this.bed.add(rim);
  const pad=mesh(new THREE.SphereGeometry(1,36,20),0xded9c6);pad.scale.set(.83,.125,.83);pad.position.y=.16;this.bed.add(pad);
  const seam=mesh(new THREE.TorusGeometry(1.085,.018,8,48),0x809987);seam.rotation.x=Math.PI/2;seam.position.y=.22;this.bed.add(seam);
  // Plump rectangular pillow with rounded corners, a stitched edge and
  // crescent moons on blue fabric. Compresses gently under the sleeping head.
  this.bedPillow=new THREE.Group();this.bedPillow.name='三日月のふかふかまくら';
  this.bedPillow.position.set(.58,.39,-.16);this.bedPillow.rotation.y=.28;this.bed.add(this.bedPillow);
  const pillowGeo=new THREE.SphereGeometry(1,48,28),pp=pillowGeo.attributes.position,uv=pillowGeo.attributes.uv;
  const squish=(n,e)=>Math.sign(n)*Math.pow(Math.abs(n),e);
  const pillowX=.68,pillowY=.26,pillowZ=.48;
  for(let i=0;i<pp.count;i++){
   const x=pillowX*squish(pp.getX(i),.38),y=pillowY*squish(pp.getY(i),.78),z=pillowZ*squish(pp.getZ(i),.38);
   pp.setXYZ(i,x,y,z);uv.setXY(i,.5+x/(2*pillowX),.5+z/(2*pillowZ));
  }
  pillowGeo.computeVertexNormals();
  // The little moons are part of the fabric, not floating objects.
  const size=192,texels=new Uint8Array(size*size*4),moons=[[.29,.28,.127,-.25],[.70,.68,.15,.26],[.70,.19,.083,-.30],[.25,.77,.095,.3]];
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const u=(x+.5)/size,v=(y+.5)/size;let mask=0;
   for(const [cx,cy,r,angle] of moons){
    const a=(u-cx)*pillowX/pillowZ,b=v-cy,c=Math.cos(angle),d=Math.sin(angle),mx=a*c+b*d,my=-a*d+b*c;
    const outer=THREE.MathUtils.smoothstep(r-Math.hypot(mx,my),-.008,.008);
    const inner=THREE.MathUtils.smoothstep(Math.hypot(mx-r*.53,my+r*.13)-r*.86,-.008,.008);
    mask=Math.max(mask,outer*inner);
   }
   const o=4*(y*size+x),weave=1.5*Math.sin(x*2.4)*Math.sin(y*2.3);
   for(let c=0;c<3;c++)texels[o+c]=Math.round(lerp([161,187,204][c],[255,236,180][c],mask)+weave);texels[o+3]=255;
  }
  const moonFabric=new THREE.DataTexture(texels,size,size,THREE.RGBAFormat);moonFabric.name='三日月柄';moonFabric.colorSpace=THREE.SRGBColorSpace;moonFabric.magFilter=THREE.LinearFilter;moonFabric.minFilter=THREE.LinearMipmapLinearFilter;moonFabric.generateMipmaps=true;moonFabric.needsUpdate=true;
  const pillowMesh=mesh(pillowGeo,0xffffff);pillowMesh.material.map=moonFabric;this.bedPillow.add(pillowMesh);
  const pipingPts=Array.from({length:96},(_,i)=>{const a=i*2*Math.PI/96;return V(pillowX*squish(Math.cos(a),.38),0,pillowZ*squish(Math.sin(a),.38))});
  this.bedPillow.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pipingPts,true),96,.017,8,true),0xece3cc));

  this.toiletDirty=0;this.toiletDue=false;this.toiletDoing=false;
  this.toiletSheet=new THREE.Group();this.toiletSheet.name='トイレシーツ';this.toiletSheet.position.copy(TOILET);this.home.add(this.toiletSheet);
  this.box([1.81,.04,1.57],0xabc9d4,V(0,-.025,0),this.toiletSheet);
  this.box([1.65,.035,1.40],0xf9faf1,V(0,0,0),this.toiletSheet);
  // Pressed quilt lines, drawn on the absorbent center without texture assets.
  for(let x of [-.55,0,.55])this.box([.013,.009,1.34],0xe2e8e4,V(x,.020,0),this.toiletSheet);
  for(let z of [-.46,0,.46])this.box([1.59,.009,.013],0xe2e8e4,V(0,.020,z),this.toiletSheet);
  this.poops=[];
  for(const [x,z] of [[-.52,-.25],[.06,-.27],[.52,-.24],[.05,.39]]){
   const poop=new THREE.Group();poop.name='うんち';poop.position.set(x,.02,z);this.toiletSheet.add(poop);poop.visible=false;
   for(const [r,y,dx] of [[.205,.085,0],[.157,.20,-.025],[.105,.29,.025],[.045,.36,.06]]){
    const o=mesh(new THREE.SphereGeometry(r,18,12),0x91613b);o.position.set(dx,y,0);o.scale.set(1,.62,.87);poop.add(o);
   }this.poops.push(poop);
  }
  this.floorBall=this.makeToyBall(.25);this.floorBall.position.copy(BALL);this.home.add(this.floorBall);
  // Tears are actual small 3D droplets, only visible while crying in the cushion.
  this.tearGroup=new THREE.Group();this.tearGroup.visible=false;this.baby.group.add(this.tearGroup);this.tears=[];
  for(let i=0;i<10;i++){let o=mesh(new THREE.SphereGeometry(.07,12,8),0x9ed8e9);o.scale.set(.68,1.35,.7);o.userData.phase=i/10;this.tearGroup.add(o);this.tears.push(o);}
  this.readBook=this.makePictureBook(true);this.readBook.visible=false;this.readBook.position.set(0,.70,.28);this.readBook.rotation.x=-.25;this.lamp.group.add(this.readBook);
  this.carried={book:this.makePictureBook(false),feed:this.makeSandwich(),play:this.makeToyBall(.25),rest:this.makeBlanket(),clean:new THREE.Group()};
  this.box([.64,.09,.43],0xf8f9ee,V(0,0,0),this.carried.clean);this.box([.65,.018,.44],0xa9c8d3,V(0,-.04,0),this.carried.clean);
  for(const [k,o] of Object.entries(this.carried)){o.position.set(0,.71,.23);o.rotation.set(k==='rest'?Math.PI/2:0,0,0);o.scale.setScalar(k==='rest'?.52:.75);o.visible=false;this.lamp.group.add(o);}
 },
 prepareLampSit(){
  const lamp=this.lamp;lamp.sitNodes={};lamp.model.traverse(o=>{if(o.isBone)lamp.sitNodes[o.name]={o,q:o.quaternion.clone(),p:o.position.clone(),s:o.scale.clone()}});
  lamp.sitActive=false;lamp.sitBlend=0;
 },
 restoreLampSit(){
  const lamp=this.lamp;if(!lamp.sitActive)return;
  for(const {o,q,p,s} of Object.values(lamp.sitNodes)){o.quaternion.copy(q);o.position.copy(p);o.scale.copy(s);}
  lamp.sitActive=false;lamp.sitBlend=0;lamp.clip=null;lamp.action=null;
 },
 lampSitPose(blend){
  const lamp=this.lamp;if(!lamp.sitNodes)this.prepareLampSit();
  if(!lamp.sitActive){lamp.mixer.stopAllAction();lamp.clip=null;lamp.action=null;lamp.sitActive=true}
  const bones=lamp.sitNodes;
  for(const {o,q,p,s} of Object.values(bones)){o.quaternion.copy(q);o.position.copy(p);o.scale.copy(s);}
  lamp.group.updateWorldMatrix(true,true);
  const actorQ=lamp.group.getWorldQuaternion(new THREE.Quaternion());
  // Point each limb by its actual joint-to-joint vector, in actor coordinates.
  const aim=(name,child,dir)=>{
   const b=bones[name]?.o,c=bones[child]?.o;if(!b||!c)return;
   b.parent.updateWorldMatrix(true,false);
   const desired=dir.clone().normalize().applyQuaternion(actorQ).applyQuaternion(b.parent.getWorldQuaternion(new THREE.Quaternion()).invert());
   const current=c.position.clone().normalize().applyQuaternion(b.quaternion);
   const q=new THREE.Quaternion().setFromUnitVectors(current,desired).multiply(b.quaternion);
   b.quaternion.slerp(q,blend);b.updateWorldMatrix(true,true);
  };
  for(const side of ['L','R']){
   const sign=side==='L'?1:-1,foot=bones['Foot'+side]?.o;
   const footQ=foot?.getWorldQuaternion(new THREE.Quaternion());
   aim('Thigh'+side,'Shin'+side,V(sign*.16,-.10,1));
   aim('Shin'+side,'Foot'+side,V(sign*.05,-1,.16));
   if(foot&&footQ){const q=foot.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(footQ);foot.quaternion.slerp(q,blend);}
   aim('Arm'+side,'Forearm'+side,V(sign*.15,-1,.18));
   aim('Forearm'+side,'Hand'+side,V(-sign*.20,-.75,.66));
  }
  if(bones.Lantern)bones.Lantern.o.rotateX(.028*Math.sin(this.time*1.5)*blend);
  lamp.group.position.y=.045+.05*blend;lamp.sitBlend=blend;
 },
 faceCamera(dt){
  const cam=this.camera?.position;
  // Orthographic camera's view direction stays constant across the room.
  const target=this.target||{x:0,z:0},yaw=cam?Math.atan2(cam.x-target.x,cam.z-target.z):.40;
  this.babyYaw=turn(this.babyYaw,yaw,Math.min(1,dt*9));
 },
 setToilet({due=false,dirty=0}={}){
  this.toiletDue=due;this.toiletDirty=dirty;
  if(this.poops)for(let i=0;i<this.poops.length;i++)this.poops[i].visible=i<dirty;
 },
 updateToilet(now){
  if(this.service||this.treasureShow||this.bath||this.mode!=='home')return;
  if(this.toiletDoing){
   if(now-this.poseStart>=this.poseDuration){
    this.toiletDoing=false;this.toiletDue=false;this.pose='idle';this.poseDuration=0;this.goalKey='';
    this.onToilet?.();
   }return;
  }
  if(this.toiletDue&&this.babyIntent==='toilet'&&!this.walkingBaby&&dist(this.babyBase,TOILET_SPOT)<.14){
   this.toiletDoing=true;this.pose='toilet';this.poseStart=now;this.poseDuration=1800;this.onToiletStart?.();
  }
 },
 setGoal(key,points,now,linger=900){
  if(this.goalKey!==key){this.goalKey=key;this.goalIndex=0;this.goal=points[0].clone();this.goalAt=now;}
  if(!this.goal)this.goal=points[0].clone();
  if(points.length>1&&dist(this.babyBase,this.goal)<.09&&now-this.goalAt>linger){this.goalIndex=(this.goalIndex+1)%points.length;this.goal=points[this.goalIndex].clone();this.goalAt=now;}
 },
 moveBaby(now,dt,stage){
  if(!this.livingReady)this.initLiving();
  this.walkingBaby=false;this.crying=false;this.seated=false;this.bookReaching=false;
  if(this.baby.group.parent!==this.home)return;
  const needs=this.needs||{},rest=needStage(needs.rest||0),play=needStage(needs.play||0),walk=needStage(needs.walk||0),book=needStage(needs.book||0);
  const activePose=now-this.poseStart<this.poseDuration;
  let intent='idle',points=wander,linger=1300;
  if(this.service&&this.service.phase!=='return'&&this.service.phase!=='replaceBall'&&this.service.phase!=='replaceBook'&&this.service.phase!=='replaceBlanket'&&this.service.phase!=='blanketOutside'&&this.service.phase!=='sit'){
   if(this.service.kind==='rest'){intent='sleepSeat';points=[BED];}
   else{intent='hold';points=[this.service.babySpot];}
  }else if(this.toiletDue||this.toiletDoing){intent='toilet';points=[TOILET_SPOT];}
  else if(now<(this.happyFaceUntil||0)&&(!activePose||this.pose==='pet')){intent='happy';points=[this.babyBase.clone()];}
  else if(activePose&&['pet','noWalk','feed','play','rest','returnSleep'].includes(this.pose)){
   intent='hold';points=[this.babyBase.clone()];
  }else if(book>0&&(needs.book||0)>=Math.max(needs.rest||0,needs.play||0,needs.walk||0)){intent=book===1?'bookWander':'bookShelf';points=book===1?bookWander:[BOOK_SPOT];linger=950;}
  else if(walk===3&&rest<3){intent='window';points=[WINDOW];}
  else if(rest>0&&(rest===3||(needs.rest||0)>=(needs.play||0)&&(needs.rest||0)>=(needs.walk||0))){
   intent=rest===1?'sleepWander':'sleepSeat';points=rest===1?bedWander:[BED];linger=2500;
  }else if(walk>0&&(needs.walk||0)>=(needs.play||0)){intent='window';points=[WINDOW]}
  else if(play>0){intent='toy';points=toyWander;linger=750}
  this.babyIntent=intent;
  this.setGoal(intent,points,now,linger);if(intent==='hold'||intent==='happy')this.goal=points[0].clone();
  const delta=V(this.goal.x-this.babyBase.x,0,this.goal.z-this.babyBase.z),d=delta.length();
  if(d>.065){const speed=intent==='window'?.86:intent==='sleepWander'?.63:.85;const step=Math.min(d,speed*dt);this.babyBase.addScaledVector(delta,step/d);this.babyYaw=turn(this.babyYaw,Math.atan2(delta.x,delta.z),Math.min(1,dt*7));this.walkingBaby=true;}
  else if(intent==='happy')this.faceCamera(dt);
  else if(intent==='hold'&&this.service?.chibiPlay){this.babyYaw=turn(this.babyYaw,.75,Math.min(1,dt*8));}
  else if(intent==='hold'&&this.service&&['feed','play'].includes(this.service.kind))this.faceCamera(dt);
  else if(intent==='hold'&&this.service?.kind==='book'&&this.service.phase==='care'){const l=(this.service?.guest?this.guest:this.lamp).group.position;this.babyYaw=turn(this.babyYaw,Math.atan2(l.x-this.babyBase.x,l.z-this.babyBase.z),Math.min(1,dt*8));this.seated=true;}
  else if(intent==='toilet')this.faceCamera(dt);
  else if(intent==='bookShelf'||intent==='bookWander'){this.babyYaw=turn(this.babyYaw,-Math.PI/2,Math.min(1,dt*6));if(intent==='bookShelf'){this.bookReaching=book===2;this.crying=book===3;}}
  else if(intent==='window')this.babyYaw=turn(this.babyYaw,Math.PI,Math.min(1,dt*5));
  else if(intent==='sleepWander')this.faceCamera(dt);
  else if(intent==='sleepSeat'){this.faceCamera(dt);this.seated=true;this.crying=rest===3&&!this.service}
  else if(intent==='toy'){this.babyYaw=turn(this.babyYaw,Math.atan2(BALL.x-this.babyBase.x,BALL.z-this.babyBase.z),Math.min(1,dt*5));}
  const onCushion=dist(this.babyBase,BED)<.68;
  this.babyBase.y=lerp(this.babyBase.y,onCushion?.30:.065,Math.min(1,dt*9));
  if(intent==='sleepSeat'&&dist(this.babyBase,BED)<.14)this.seated=true;
 },
 beginService(kind,now=performance.now()){
  if(!this.livingReady)this.initLiving();if(this.service||this.mode==='walk'||this.toiletDoing)return false;
  this.detachWaitingBaby();this.pose='idle';this.poseStart=now;this.poseDuration=0;
  const wasStanding=this.interruptGuestChat?.()||false;
  const chibiPlay=kind==='play'&&this.chibiPresent&&!this.chibiLeaving;const spot=chibiPlay?V(-1.65,.065,.90):this.babyBase.clone();this.service={kind,phase:wasStanding?'fetch':'rise',at:now,babySpot:spot,route:[],chibiPlay};this.goalKey='';
  const gate=V(2.95,.045,.7);
  this.service.route=kind==='book'?[CHAIR_APPROACH.clone(),gate,V(-2.6,.045,.8),V(-4.4,.045,-1.05),BOOK_PICK.clone()]:kind==='play'?[CHAIR_APPROACH.clone(),gate,V(-2.7,.045,1.65),V(BALL.x+.45,.045,BALL.z-.35)]:[CHAIR_APPROACH.clone(),gate,V(6.8,.045,1.0),EXIT.clone()];
  if(wasStanding)this.service.route.shift();
  this.lamp.group.visible=true;return true;
 },
 moveLamp(route,dt){
  let p=this.lamp.group.position;const target=route[0];if(!target)return true;
  const dx=target.x-p.x,dz=target.z-p.z,len=Math.hypot(dx,dz);
  if(len<.07){p.x=target.x;p.z=target.z;route.shift();return route.length===0}
  this.restoreLampSit();const step=Math.min(len,4.65*dt);p.x+=dx*step/len;p.z+=dz*step/len;p.y=.045;this.lamp.group.rotation.y=turn(this.lamp.group.rotation.y,Math.atan2(dx,dz),Math.min(1,dt*12));this.setClip(this.lamp,'Run',.10);return false;
 },
 deliveryRoute(s){
  const b=s.kind==='rest'?BED:s.kind==='clean'?TOILET:s.babySpot;
  // Approach from the open aisle side, never through the cushion or toy basket.
  const delivery=V(b.x+(b.x<0?.95:-.95),.045,b.z+.4);
  if(s.kind==='rest')delivery.set(2.93,.045,3.24);
  if(s.chibiPlay)delivery.set(b.x-1.10,.045,b.z-.53);
  if(s.kind==='clean')delivery.set(-3.04,.045,-3.40);
  delivery.x=clamp(delivery.x,-4.9,5.1);delivery.z=clamp(delivery.z,-3.45,3.65);
  s.delivery=delivery;
  return s.kind==='book'?[V(-4.4,.045,-1.05),delivery]:s.kind==='play'?[V(-2.65,.045,1.55),delivery]:[V(6.8,.045,1.0),V(2.95,.045,.7),delivery];
 },
 updateService(now,dt){
  const s=this.service, lamp=this.lamp;if(s?.guest){this.updateGuestService(now,dt);return;}if(!s){
   if(this.updateIdleGuestChat?.(now,dt))return;
   const u=clamp((now-this.poseStart)/Math.max(1,this.poseDuration),0,1);
   lamp.group.position.copy(lamp.home);lamp.group.rotation.y=lamp.yaw;lamp.group.visible=true;
   this.lampSitPose(1);
   if(this.lampDozing&&lamp.sitNodes.Lantern){
    // Tilt the neck forward relative to the seated character, not an arbitrary
    // bone-local axis (the imported lantern bone has a rotated rest basis).
    const neck=lamp.sitNodes.Lantern.o;
    lamp.group.updateWorldMatrix(true,true);
    const axis=V(1,0,0).applyQuaternion(lamp.group.getWorldQuaternion(new THREE.Quaternion())).applyQuaternion(neck.parent.getWorldQuaternion(new THREE.Quaternion()).invert()).normalize();
    neck.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(axis,.52+.095*Math.sin(this.time*1.15)));
   }
   if(this.pose==='lamp'&&u<1&&lamp.sitNodes.Lantern)lamp.sitNodes.Lantern.o.rotateZ(.10*Math.sin(this.time*7)*(1-u));
   return;
  }
  if(s.phase==='rise'){
   const p=clamp((now-s.at)/520,0,1);this.lampSitPose(1-p*p*(3-2*p));
   if(p>=1){this.restoreLampSit();s.phase='fetch';}
  }else if(s.phase==='fetch'&&this.moveLamp(s.route,dt)){
   if(s.kind==='book'){this.carried.book.visible=true;s.phase='deliver';s.route=this.deliveryRoute(s);}
   else if(s.kind==='play'){this.floorBall.visible=false;this.carried.play.visible=true;s.phase='deliver';s.route=this.deliveryRoute(s);}
   else{s.phase='outside';s.at=now;lamp.group.visible=false;}
  }else if(s.phase==='outside'&&now-s.at>420){
   this.carried[s.kind].visible=true;lamp.group.visible=true;s.phase='deliver';s.route=this.deliveryRoute(s);
  }else if(s.phase==='deliver'&&this.moveLamp(s.route,dt)){
   if((s.kind==='rest'&&dist(this.babyBase,BED)>.20)||(s.chibiPlay&&dist(this.babyBase,s.babySpot)>.12)){
    const b=this.babyBase,p=lamp.group.position;lamp.group.rotation.y=turn(lamp.group.rotation.y,Math.atan2(b.x-p.x,b.z-p.z),Math.min(1,dt*12));
    this.setClip(lamp,'Idle');return;
   }
   s.phase='care';s.at=now;this.carried[s.kind].visible=false;
   this.pose=s.kind;this.poseStart=now;this.poseDuration={feed:3200,play:s.chibiPlay?CHIBI_PLAY_MS:3000,rest:NAP_TIMING.total,clean:2000,book:6200}[s.kind];
   if(s.kind==='rest'){s.napDreams=makeDreamEvents();s.napRetreatFrom=lamp.group.position.clone();}
   const look=s.kind==='clean'?TOILET:this.babyBase;lamp.group.rotation.y=Math.atan2(look.x-lamp.group.position.x,look.z-lamp.group.position.z);
   this.setClip(lamp,'Idle');
   if(s.kind==='book'){this.resetPictureBook(this.readBook);this.readBook.visible=true;}
  }else if(s.phase==='care'&&s.kind==='rest'&&now-s.at<this.poseDuration){
   const elapsed=now-s.at,f=napRetreatProgress(elapsed);
   // Wait at a respectful distance until the full 30-second sleep is over,
   // then step in to retrieve the blanket as the baby begins waking.
   const pickup=elapsed>=NAP_TIMING.end?clamp((elapsed-NAP_TIMING.end)/400,0,1):0;
   if(s.napRetreatFrom){
    lamp.group.position.copy(s.napRetreatFrom).lerp(V(NAP_WATCH_POINT.x,.045,NAP_WATCH_POINT.z),f);
    lamp.group.position.lerp(s.napRetreatFrom,pickup*pickup*(3-2*pickup));
   }
   if(pickup>=1&&!s.blanketPicked){s.blanketPicked=true;this.carried.rest.visible=true;}
   const b=this.babyBase;lamp.group.rotation.y=Math.atan2(b.x-lamp.group.position.x,b.z-lamp.group.position.z);
   this.setClip(lamp,(f>0&&f<1||pickup>0&&pickup<1)?'Walk':'Idle',.12);
  }else if(s.phase==='care'&&s.kind==='book'&&now-s.at<this.poseDuration){
   const p=(now-s.at)/this.poseDuration;this.readBook.rotation.x=-.25+.06*Math.sin(p*8*Math.PI);
   this.animatePictureBook(this.readBook,now-s.at);
  }else if(s.phase==='care'&&s.kind==='clean'&&now-s.at<this.poseDuration){
   const p=(now-s.at)/this.poseDuration;
   if(p<.52){this.toiletSheet.scale.setScalar(Math.max(.03,1-p*1.85));}
   else{if(!s.cleaned){s.cleaned=true;this.setToilet({due:this.toiletDue,dirty:0});this.onCleaned?.();}this.toiletSheet.scale.setScalar(Math.min(1,.03+(p-.52)*2.15));}
   lamp.group.rotation.x=.14*Math.sin(p*Math.PI);
  }else if(s.phase==='care'&&now-s.at>=this.poseDuration){
   this.celebrate(now);
   if(s.kind==='clean'){this.toiletSheet.scale.setScalar(1);lamp.group.rotation.x=0;if(!s.cleaned){s.cleaned=true;this.setToilet({due:this.toiletDue,dirty:0});this.onCleaned?.();}}

   if(s.kind==='book'){
    this.resetPictureBook(this.readBook);this.readBook.visible=false;this.carried.book.visible=true;s.phase='replaceBook';s.route=[V(-4.4,.045,-1.05),BOOK_PICK.clone()];
   }else if(s.kind==='play'){
    this.carried.play.visible=true;s.phase='replaceBall';s.route=[V(-2.7,.045,1.65),V(BALL.x+.45,.045,BALL.z-.35)];
   }else if(s.kind==='rest'){
    s.blanketPicked=true;this.carried.rest.visible=true;s.phase='replaceBlanket';s.route=[V(2.95,.045,.7),V(6.8,.045,1.0),EXIT.clone()];
   }else{s.phase='return';s.route=[V(2.95,.045,.7),CHAIR_APPROACH.clone(),CHAIR.clone()];}
   this.pose='idle';this.poseDuration=0;this.goalKey='';
  }else if(s.phase==='replaceBook'&&this.moveLamp(s.route,dt)){
   this.carried.book.visible=false;s.phase='return';s.route=[V(-4.4,.045,-1.05),V(-2.6,.045,.8),V(2.95,.045,.7),CHAIR_APPROACH.clone(),CHAIR.clone()];
  }else if(s.phase==='replaceBall'&&this.moveLamp(s.route,dt)){
   this.carried.play.visible=false;this.floorBall.visible=true;s.phase='return';s.route=[V(-2.7,.045,1.65),V(2.95,.045,.7),CHAIR_APPROACH.clone(),CHAIR.clone()];
  }else if(s.phase==='replaceBlanket'&&this.moveLamp(s.route,dt)){
   lamp.group.visible=false;s.phase='blanketOutside';s.at=now;this.carried.rest.visible=false;
  }else if(s.phase==='blanketOutside'&&now-s.at>420){
   lamp.group.visible=true;s.phase='return';s.route=[V(6.8,.045,1.0),V(2.95,.045,.7),CHAIR_APPROACH.clone(),CHAIR.clone()];
  }else if(s.phase==='return'&&this.moveLamp(s.route,dt)){
   lamp.group.position.copy(CHAIR);lamp.group.rotation.y=lamp.yaw;s.phase='sit';s.at=now;this.lampSitPose(0);
  }else if(s.phase==='sit'){
   const p=clamp((now-s.at)/520,0,1);this.lampSitPose(p*p*(3-2*p));
   if(p>=1){this.service=null;this.goalKey='';this.onCareComplete?.(s.kind);}
  }
  for(const [k,prop] of Object.entries(this.carried))if(prop.visible){prop.position.y=.69+.07*Math.sin(this.time*14);prop.position.z=.27;}
 },
 act(kind,helper=null){
  if(!this.active||this.mode==='walk')return;
  if(kind==='bath'){this.beginBath();return;}
  if(['feed','play','rest','clean','book'].includes(kind)){if(helper&&this.beginGuestService?.(kind,helper))return;this.beginService(kind);return;}
  if(this.service)return;
  this.pose=kind;this.poseStart=performance.now();this.poseDuration={pet:1800,lamp:1550,noWalk:1500,idle:0}[kind]||1300;
  if(kind==='idle'){this.goalKey='';this.babyBase?.copy(this.baby.home);this.lamp.group.position.copy(this.lamp.home);}
 },
 detachWaitingBaby(){
  if(this.baby?.group.parent!==this.home){
   const wp=this.baby.group.getWorldPosition(V());this.home.add(this.baby.group);this.babyBase=(this.babyBase||this.baby.home.clone());this.babyBase.set(clamp(wp.x,-4.7,4.7),.065,clamp(wp.z,-2.4,3.4));this.baby.group.position.copy(this.babyBase);this.baby.group.rotation.set(0,this.babyYaw??this.baby.yaw,0);
  }
  this.mountStart=null;this.waitingDog=null;this.goalKey='';
 },
 updateWaitingRide(now,stage,dog){
  const wants=stage===3&&dog?.group.visible&&!this.service&&!this.crying&&!this.toiletDue&&!this.toiletDoing;
  if(!wants){if(this.baby.group.parent!==this.home)this.detachWaitingBaby();this.mountStart=null;return false}
  const anchor=dog.model.getObjectByName('Baby_RideAnchor');if(!anchor)return false;
  if(this.baby.group.parent===anchor){this.waitingDog=dog;return true}
  if(this.baby.group.parent!==this.home)this.detachWaitingBaby();
  if(dog.goalPosition&&dist(dog.group.position,dog.goalPosition)>.18)return false;
  if(this.walkingBaby)return false;
  if(!this.mountStart){this.mountStart=now;this.mountFrom=this.babyBase.clone()}
  let p=clamp((now-this.mountStart)/750,0,1);dog.group.updateWorldMatrix(true,true);const target=anchor.getWorldPosition(V());this.baby.group.position.copy(this.mountFrom).lerp(target,p*p*(3-2*p));this.baby.group.position.y+=.48*Math.sin(Math.PI*p);
  if(p>=1){anchor.add(this.baby.group);this.baby.group.position.set(0,.01,0);this.baby.group.rotation.set(.28,0,0);this.waitingDog=dog;return true}return false;
 },
 updateHome(now){
  if(!this.livingReady)this.initLiving();
  const dt=clamp((now-(this.lastHomeFrame??now-33))/1000,.001,.085);this.lastHomeFrame=now;
  if(this.treasureShow){this.updateTreasureShow(now,dt);this.updateBradleyTail?.(now);for(const o of Object.values(this.actors))if(o.shadow){o.shadow.visible=o.group.visible;o.shadow.position.x=o.group.position.x;o.shadow.position.z=o.group.position.z;}return;}
  if(this.bath){this.updateBath(now,dt);this.updateBradleyTail?.(now);for(const o of Object.values(this.actors))if(o.shadow){o.shadow.visible=o.group.visible;o.shadow.position.x=o.group.position.x;o.shadow.position.z=o.group.position.z;}return;}
  if(this.toiletDue&&this.baby.group.parent!==this.home)this.detachWaitingBaby();
  this.moveBaby(now,dt);this.updateToilet(now);const {stage,dog}=this.updateRequestDog(now,dt);
  if(this.baby.group.parent!==this.home&&(stage!==3||this.service))this.detachWaitingBaby();
  this.updateService(now,dt);const riding=this.baby.group.parent!==this.home;this.updateBaby(now,riding);this.updateWaitingRide(now,stage,dog);this.updateChibiHome?.(now,dt);this.updateGuestHome?.(now,dt);this.updateBradleyTail?.(now);this.updateDogEntranceDoor?.(now);this.updateBathSmell?.(now);
  // Tear drops spring from both eyes and drift onto the cushion, not a permanent prop.
  if(this.tearGroup){this.tearGroup.visible=!!this.crying&&!riding;
   if(this.tearGroup.visible)for(let i=0;i<this.tears.length;i++){let d=this.tears[i],f=(this.time*1.9+d.userData.phase)%1,side=i%2?-1:1;d.position.set(side*(.32+.22*f),1.46-.47*f+.14*Math.sin(Math.PI*f),.48+.18*f);d.visible=f<.86;d.scale.set(.62*(1-f*.3),1.3*(1-f*.4),.7);}
  }
  for(const o of Object.values(this.actors))if(o.shadow){o.shadow.visible=o.group.visible&&(o.name!=='baby'||o.group.parent===this.home)&&!(o.name==='baby'&&this.seated)&&!(o.name==='chibi'&&o.group.position.y>1);o.shadow.position.x=o.group.position.x;o.shadow.position.z=o.group.position.z;o.shadow.rotation.z=-o.group.rotation.y;}
 }
};
