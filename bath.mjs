import * as THREE from './vendor/three.module.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const smooth=x=>{x=THREE.MathUtils.clamp(x,0,1);return x*x*(3-2*x)};
const turn=(a,b,f)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*f;
const CENTER=V(0,.025,1.05),CHAIR=V(3.55,.045,-2.50),APPROACH=V(3.23,.045,-1.92),GATE=V(2.95,.045,.7),EXIT=V(8.6,.045,1.05);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const front=(group,point)=>Math.atan2(point.x-group.position.x,point.z-group.position.z);
export const BathMethods={
 initBath(){
  if(this.bathTub)return;
  const tub=new THREE.Group();tub.name='赤ちゃん用のたらい';this.home.add(tub);tub.visible=false;this.bathTub=tub;
  // A continuous hollow rounded tub with a rolled edge, not a solid block.
  const profile=[[0,.07],[.72,.07],[.85,.12],[1.04,.44],[1.07,.59],[1.04,.63],[.97,.63],[.94,.58],[.90,.42],[.77,.19],[.69,.16],[0,.16]].map(([x,y])=>new THREE.Vector2(x,y));
  const bowl=new THREE.Mesh(new THREE.LatheGeometry(profile,56),this.mat(0xa7c4bb,.60));bowl.scale.z=.83;tub.add(bowl);
  const rim=new THREE.Mesh(new THREE.TorusGeometry(1.012,.062,12,56),this.mat(0xf4e8cc,.67));rim.rotation.x=-Math.PI/2;rim.position.y=.61;rim.scale.y=.83;tub.add(rim);
  const water=new THREE.Mesh(new THREE.CircleGeometry(.91,56),new THREE.MeshStandardMaterial({color:0x9ed1d9,roughness:.32,transparent:true,opacity:.86,side:THREE.DoubleSide,depthWrite:false}));water.rotation.x=-Math.PI/2;water.position.y=.43;water.scale.y=.83;tub.add(water);this.bathWater=water;
  this.bathBubbles=new THREE.Group();this.bathBubbles.name='せっけんの泡';tub.add(this.bathBubbles);this.bathBubbles.visible=false;this.bubbleParts=[];
  for(let i=0;i<24;i++){const r=.075+.045*((i*7)%5)/4,mat=new THREE.MeshStandardMaterial({color:i%3===0?0xe3f5f6:0xfffbf2,roughness:.42,transparent:true,opacity:.87});const b=new THREE.Mesh(new THREE.SphereGeometry(r,12,9),mat);this.bathBubbles.add(b);this.bubbleParts.push(b)}
  this.bathSponge=new THREE.Mesh(new THREE.SphereGeometry(.145,16,12),this.mat(0xe7c675,.92));this.bathSponge.scale.set(1,.55,.76);this.home.add(this.bathSponge);this.bathSponge.visible=false;
  // Green-grey, translucent rising curls follow the baby wherever they go.
  this.bathSmell=new THREE.Group();this.bathSmell.name='もわもわ';this.baby.group.add(this.bathSmell);this.bathSmell.visible=false;this.smellLines=[];
  for(let i=0;i<3;i++){const points=Array.from({length:17},(_,j)=>V(Math.sin(j/16*Math.PI*2)*.14,j/16*.77,0));const line=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),24,.038,7,false),new THREE.MeshBasicMaterial({color:0x899360,transparent:true,opacity:.53,depthWrite:false}));this.bathSmell.add(line);this.smellLines.push(line);}
 },
 setBathDue(due){this.bathDue=!!due;},
 updateBathSmell(now){this.initBath();this.bathSmell.visible=!!this.bathDue&&!this.bath?.washed;
  if(this.bathSmell.visible)for(let i=0;i<3;i++){let line=this.smellLines[i],f=(now/1900+i*.28)%1;line.position.set((i-1)*.42+.055*Math.sin(f*6.28),1.30+f*.66,.40);line.rotation.y=.22*Math.sin(now/600+i);line.material.opacity=.62*Math.sin(Math.PI*f);line.scale.setScalar(.78+.35*f);}
 },
 beginBath(now=performance.now()){
  if(!this.active||this.mode!=='home'||this.service||this.bath||this.toiletDoing||this.chibiLeaving)return false;
  this.initBath();this.detachWaitingBaby();const standing=this.interruptGuestChat?.()||false;this.bath={phase:standing?'fetch':'rise',at:now,route:[...(standing?[]:[APPROACH.clone()]),GATE.clone(),V(6.8,.045,1.05),EXIT.clone()],withChibi:!!this.chibiPresent,washed:false};
  this.pose='idle';this.poseDuration=0;this.happyUntil=0;this.happyFaceUntil=0;this.goalKey='';this.bathTub.visible=false;this.bathBubbles.visible=false;this.bathSponge.visible=false;return true;
 },
 bathPhase(name,now){this.bath.phase=name;this.bath.at=now;},
 bathBabyMove(goal,dt,speed=2.1){
  const p=this.babyBase,d=dist(p,goal);if(d>.035){const k=Math.min(1,speed*dt/d);p.x+=(goal.x-p.x)*k;p.z+=(goal.z-p.z)*k;this.babyYaw=turn(this.babyYaw,Math.atan2(goal.x-p.x,goal.z-p.z),Math.min(1,dt*12));this.walkingBaby=true;}
  p.y=THREE.MathUtils.lerp(p.y,goal.y,Math.min(1,dt*10));return d<.10;
 },
 bathLampMove(goal,dt,speed=4.1){const p=this.lamp.group.position,d=dist(p,goal);if(d>.035){const k=Math.min(1,speed*dt/d);this.restoreLampSit();p.x+=(goal.x-p.x)*k;p.z+=(goal.z-p.z)*k;p.y=.045;this.lamp.group.rotation.y=turn(this.lamp.group.rotation.y,front(this.lamp.group,goal),Math.min(1,dt*15));this.setClip(this.lamp,'Run',.10);return false;}this.setClip(this.lamp,'Idle');return true;},
 // Pose using the actual lamp's arm bones towards the sponge/hand contact point.
 bathReach(target,both=false){
  const bones=this.lamp.sitNodes;
  const aim=(name,child,point)=>{let b=bones[name]?.o,c=bones[child]?.o;if(!b||!c)return;b.parent.updateWorldMatrix(true,false);const delta=point.clone().sub(b.getWorldPosition(V()));if(delta.lengthSq()<1e-6)return;const desired=delta.normalize().applyQuaternion(b.parent.getWorldQuaternion(new THREE.Quaternion()).invert());const current=c.position.clone().normalize().applyQuaternion(b.quaternion);b.quaternion.premultiply(new THREE.Quaternion().setFromUnitVectors(current,desired));b.updateWorldMatrix(true,true);};
  for(let s of both?['L','R']:['R']){aim('Arm'+s,'Forearm'+s,target);aim('Forearm'+s,'Hand'+s,target);}
 },
 bathFoam(now,who,elapsed){
  const t=elapsed/1000;this.bathBubbles.visible=true;this.bathSponge.visible=true;
  const p=who.group.position;const baby=who===this.baby;
  const y=(baby?1.0:.74)+.12*Math.sin(t*5.5),z=p.z+.33+.09*Math.cos(t*5.5),x=p.x+.48+.09*Math.sin(t*7);
  this.bathSponge.position.set(x,y,z);this.bathReach(this.bathSponge.position);
  this.bathSponge.rotation.z=.5*Math.sin(t*9);
  for(let i=0;i<this.bubbleParts.length;i++){const o=this.bubbleParts[i],a=i*2.39996,f=(t*.65+i*.137)%1,r=.34+.26*((i%4)/3);o.position.set(Math.cos(a)*r+.13*Math.sin(t*3+i),.48+f*(baby?1.40:.91),Math.sin(a)*r*.7);o.scale.setScalar(.65+.58*Math.sin(Math.PI*f));o.visible=f<.92;}
 },
 updateBath(now,dt){
  const s=this.bath;if(!s)return;const lamp=this.lamp.group,b=this.baby.group,a=this.chibi,t=now-s.at;
  this.walkingBaby=false;this.seated=false;this.crying=false;this.bookReaching=false;
  this.tearGroup.visible=false;this.babyIntent='hold';
  for(const dog of [this.actors.alf,this.actors.rapunzel])if(dog){dog.group.visible=false;if(dog.shadow)dog.shadow.visible=false;}
  if(s.withChibi&&a){a.group.visible=true;this.chibiPresent=true;this.chibiCamera=null;}
  // Before the chase Chibi waits excitedly beside the scene, then joins the bath.
  if(s.withChibi&&a&&!['chibi-in','chibi-wash','chibi-out','pack','return','sit'].includes(s.phase)){this.chibiMove(V(-1.90,.022,1.7),dt,3.8);this.chibiPose(now,'idle');this.chibiLook(CENTER,dt);}
  this.bathCamera=null;let pose='idle',resist=false,reachBaby=false;
  if(s.phase==='rise'){
   this.lampSitPose(1-smooth(t/520));if(t>=520){this.restoreLampSit();this.bathPhase('fetch',now);}
  }else if(s.phase==='fetch'){
   if(this.moveLamp(s.route,dt)){lamp.visible=false;this.bathPhase('outside',now);}
  }else if(s.phase==='outside'){
   if(t>=380){lamp.visible=true;this.bathTub.visible=true;this.bathTub.position.set(lamp.position.x-1.12,.025,CENTER.z);this.bathPhase('deliver',now);}
  }else if(s.phase==='deliver'){
   this.bathLampMove(V(CENTER.x+1.12,.045,CENTER.z),dt,3.9);this.bathTub.position.set(lamp.position.x-1.12,.025,CENTER.z);lamp.rotation.y=-Math.PI/2;this.bathReach(V(lamp.position.x-.5,.67,CENTER.z),true);
   if(dist(lamp.position,V(CENTER.x+1.12,0,CENTER.z))<.10){this.bathTub.position.copy(CENTER);s.escapeSide=this.babyBase.x<0?-1:1;s.escape=[V(3.15*s.escapeSide,.065,-.8),V(3.4*s.escapeSide,.065,2.35),V(1.75*s.escapeSide,.065,2.7)];s.index=0;this.bathPhase('escape',now);}
  }else if(s.phase==='escape'){
   resist=true;const goal=s.escape[Math.min(2,s.index)];if(this.bathBabyMove(goal,dt,2.9))s.index++;
   const p=this.babyBase;this.bathLampMove(V(p.x-s.escapeSide*.38,.045,p.z+.55),dt,3.45);
   if(t>=2800||s.index>2){this.bathPhase('catch',now);}
  }else if(s.phase==='catch'){
   resist=true;reachBaby=true;const p=this.babyBase,side=s.escapeSide;
   if(this.bathLampMove(V(p.x+side*.55,.045,p.z+.28),dt,4.8)||t>1800){this.bathPhase('escort',now);}
  }else if(s.phase==='escort'){
   resist=true;reachBaby=true;const reached=this.bathBabyMove(V(.0,.065,2.18),dt,1.8),p=this.babyBase;
   this.bathLampMove(V(p.x+.58,.045,p.z+.10),dt,2.7);lamp.rotation.y=front(lamp,p);this.bathReach(V(p.x+.25,.84,p.z),true);
   if(reached){s.liftFrom=p.clone();this.bathPhase('in',now);}
  }else if(s.phase==='in'){
   const f=smooth(t/650);this.babyBase.copy(s.liftFrom).lerp(V(CENTER.x,.17,CENTER.z),f);this.babyBase.y+=.63*Math.sin(Math.PI*f);this.babyYaw=turn(this.babyYaw,.30,Math.min(1,dt*8));reachBaby=true;this.bathLampMove(V(CENTER.x+.98,.045,CENTER.z+.20),dt,3.5);lamp.rotation.y=front(lamp,CENTER);this.bathReach(V(.35,.89,CENTER.z),true);
   if(t>=650)this.bathPhase('wash',now);
  }else if(s.phase==='wash'){
   this.bathCamera={pos:V(4,6.8,13),target:V(0,1.15,1.10),span:7.2};this.babyBase.set(CENTER.x,.17,CENTER.z);this.babyYaw=turn(this.babyYaw,.23,Math.min(1,dt*10));this.bathLampMove(V(.98,.045,CENTER.z+.20),dt,3);lamp.rotation.y=front(lamp,CENTER);resist=t<1000;reachBaby=t<900;this.bathFoam(now,this.baby,t);
   if(t>=3400){s.washed=true;this.bathSponge.visible=false;this.bathBubbles.visible=false;this.bathPhase('out',now);}
  }else if(s.phase==='out'){
   const f=smooth(t/750);this.babyBase.set(-1.47*f,.17-.105*f+.59*Math.sin(Math.PI*f),CENTER.z+.25*f);
   this.babyYaw=turn(this.babyYaw,.25,Math.min(1,dt*8));this.celebrate(now);
   if(t>=750){if(s.withChibi&&a){s.chibiFrom=a.group.position.clone();this.bathPhase('chibi-in',now);}else this.bathPhase('pack',now);}
  }else if(s.phase==='chibi-in'){
   const f=smooth(t/750);a.group.position.copy(s.chibiFrom).lerp(V(CENTER.x,.18,CENTER.z),f);a.group.position.y+=.72*Math.sin(Math.PI*f);a.group.rotation.y=.25;this.chibiPose(now,'run');if(t>=750)this.bathPhase('chibi-wash',now);
  }else if(s.phase==='chibi-wash'){
   this.bathCamera={pos:V(4,6.8,13),target:V(0,1.15,1.10),span:7.2};a.group.position.set(CENTER.x,.18,CENTER.z);a.group.rotation.y=.25+.14*Math.sin(t/95);this.chibiPose(now,'idle');this.bathFoam(now,a,t);
   if(t>=3000){this.bathSponge.visible=false;this.bathPhase('chibi-out',now);}
  }else if(s.phase==='chibi-out'){
   const f=smooth(t/950);a.group.position.set(1.62*f,.18-.158*f+.56*Math.sin(Math.PI*f),CENTER.z+.34*f);this.chibiPose(now,'run');a.group.rotation.y=.25+.6*Math.sin(t/60);for(const o of this.bubbleParts){o.position.x*=1.02;o.position.z*=1.02;o.position.y+=.012;o.visible=t<740;}
   if(t>=950){this.bathBubbles.visible=false;this.bathPhase('pack',now);}
  }else if(s.phase==='pack'){
   if(s.withChibi&&a){this.chibiPose(now,'idle');}
   const p=V(CENTER.x+1.1,.045,CENTER.z);if(this.bathLampMove(p,dt,3.8)||t>1000){this.bathPhase('return',now);s.removing=true;}
  }else if(s.phase==='return'){
   if(s.removing){
    this.bathLampMove(EXIT,dt,4.65);lamp.rotation.y=Math.PI/2;this.bathTub.position.set(lamp.position.x-1.1,.025,CENTER.z);this.bathReach(V(lamp.position.x-.5,.67,CENTER.z),true);
    if(dist(lamp.position,EXIT)<.10){this.bathTub.visible=false;lamp.visible=false;s.removing=false;s.route=[V(6.8,.045,1.0),GATE.clone(),APPROACH.clone(),CHAIR.clone()];}
   }else{lamp.visible=true;if(this.moveLamp(s.route,dt)){lamp.position.copy(CHAIR);lamp.rotation.y=this.lamp.yaw;this.bathPhase('sit',now);}}
  }else if(s.phase==='sit'){
   this.lampSitPose(smooth(t/520));if(t>=520){
    this.bath=null;this.bathCamera=null;this.bathDue=false;this.bathSmell.visible=false;this.bathSponge.visible=false;this.bathBubbles.visible=false;this.bathTub.visible=false;this.goalKey='';this.onCareComplete?.('bath');return;
   }
  }
  // Existing three-legged rig, with visible short fast steps and resistance.
  this.pose=pose;this.poseDuration=0;this.crying=resist;this.updateBaby(now,false);
  if(resist){b.rotation.z+=.095*Math.sin(now/54);this.head?.rotateY(.38*Math.sin(now/83));if(this.walkingBaby)for(let i=0;i<this.feet.length;i++)this.feet[i].rotateX(.42*Math.sin(now/51+i*2.1));}
  if(reachBaby)for(let i=0;i<this.arms.length;i++){let o=this.arms[i];o.scale.setScalar(.86);o.rotateY(i?.6:-.6);}
  this.updateBathSmell(now);
 }
};
