import {buildWindowCoast} from './window-coast.mjs?v=109';
import * as THREE from './vendor/three.module.js';
import {CHIBI_EXIT_MS} from './state.mjs?v=109';
import {GUEST_ARRIVAL_MS} from './visitors.mjs?v=109';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const clamp=THREE.MathUtils.clamp,lerp=THREE.MathUtils.lerp;
const smooth=x=>{let p=clamp(x,0,1);return p*p*(3-2*p)};
const angle=(a,b,f)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*f;
const ENTRY=6000;
export const CHIBI_PLAY_MS=10000;
export function chibiPlayFrame(elapsed){
 const cycle=Math.min(1,Math.floor(Math.max(0,elapsed)/5000)),t=clamp((elapsed-cycle*5000)/1000,0,5);
 if(t<.50)return {phase:'push',cycle,t,travel:0,push:smooth(t/.5)};
 if(t<1.80){const u=smooth((t-.50)/1.30);return {phase:'out',cycle,t,travel:u,push:1-smooth((t-.50)/.38)};}
 if(t<3.05)return {phase:'orbit',cycle,t,travel:1,push:0};
 if(t<3.40)return {phase:'nudge',cycle,t,travel:1,push:0};
 if(t<4.65)return {phase:'back',cycle,t,travel:1-smooth((t-3.40)/1.25),push:smooth((t-4.25)/.40)*.75};
 return {phase:'receive',cycle,t,travel:0,push:.75*(1-smooth((t-4.65)/.35))};
}

const flat=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
function node(model,name){return model.getObjectByName(name)}
export const ChibiMethods={
 prepareChibi(gltf){
  const a=this.createActor('chibi',gltf,V(-5,.022,2.65),Math.PI/2,this.home);
  this.actors.chibi=a;this.chibi=a;a.group.visible=false;if(a.shadow){a.shadow.scale.set(.55,.48,1);a.shadow.visible=false;}
  a.body=node(a.model,'Chibi_Body_CTRL');a.legs=Array.from({length:9},(_,i)=>node(a.model,'Chibi_Leg_'+String(i+1).padStart(2,'0')+'_CTRL'));
  a.ears=['L','R'].map(s=>node(a.model,'Chibi_Ear_'+s+'_CTRL'));a.tail=node(a.model,'Chibi_Tail_CTRL');a.tongue=node(a.model,'Chibi_Tongue_CTRL');
  if(!a.body||a.legs.some(x=>!x)||a.ears.some(x=>!x)||!a.tail||!a.tongue)throw Error('Chibi rig incomplete');
  a.rest=new Map([a.body,...a.legs,...a.ears,a.tail,a.tongue].map(o=>[o,{p:o.position.clone(),q:o.quaternion.clone(),s:o.scale.clone()}]));
  a.lights=[];a.model.traverse(o=>{if(o.isMesh&&(/golden_light|golden_window_surround/.test(o.name)))a.lights.push(o)});
  const eyelid=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-.087,.927,.394),V(-.045,.897,.407),V(0,.885,.411),V(.045,.897,.407),V(.087,.927,.394)]),24,.013,8,false),new THREE.MeshStandardMaterial({color:0x78442d,roughness:.91}));
  eyelid.name='Chibi sleepy single eye';a.body.add(eyelid);eyelid.visible=false;a.closedEye=eyelid;
  // Real hinged door leaf, knob and raised panel. The surrounding trim remains fixed.
  this.room.updateWorldMatrix(true,true);const hinge=new THREE.Group();hinge.name='Chibi door hinge';hinge.position.set(-6.90,0,4.06);this.home.add(hinge);this.home.updateMatrixWorld(true);
  const door=[];this.room.traverse(o=>{if(o.isMesh&&o.name.startsWith('Door_')&&!o.name.includes('Ivory'))door.push(o)});
  for(const o of door)hinge.attach(o);this.chibiDoor=hinge;this.chibiDoorParts=door.length;
  const coast=buildWindowCoast(this.room);this.home.add(coast);this.windowScenery=[{o:coast,z:coast.position.z}];
  const bowl=new THREE.Group();bowl.name='チビの犬用ごはん';this.home.add(bowl);
  const profile=[V(0,0,0),V(.25,0,0),V(.32,.035,0),V(.36,.16,0),V(.37,.19,0),V(.34,.20,0),V(.30,.16,0),V(.24,.06,0),V(0,.06,0)].map(p=>new THREE.Vector2(p.x,p.y));
  bowl.add(new THREE.Mesh(new THREE.LatheGeometry(profile,32),this.mat(0x9cab99,.78)));
  bowl.userData.kibble=[];for(let i=0;i<18;i++){let m=this.ball(.060, [0xa27347,0xba8b59,0x865c3b][i%3]);let r=.20*Math.sqrt((i+.5)/18),t=i*2.39996;m.position.set(r*Math.cos(t),.11+.018*(i%3),r*Math.sin(t));m.scale.set(1,.65,1);bowl.add(m);bowl.userData.kibble.push(m);}bowl.visible=false;this.chibiBowl=bowl;
  this.chibiBall=this.makeToyBall(.25);this.home.add(this.chibiBall);this.chibiBall.visible=false;
  this.chibiPresent=false;this.chibiVisitId=0;this.chibiEnd=0;this.chibiCamera=null;this.chibiLastFrame=null;this.chibiLeaving=0;
 },
 setChibiVisit(status,now=performance.now()){
  if(!this.chibi||this.bath?.withChibi)return;
  if(status.phase!=='away'){
   const different=this.chibiVisitId!==status.id;
   this.chibiVisitId=status.id;this.chibiStart=now-status.elapsed;this.chibiEnd=this.chibiStart+ENTRY+180000;
   if(different){this.chibiLeaving=0;this.chibiPresent=status.elapsed>=ENTRY;this.chibi.group.position.set(-5.6,.022,2.6);this.chibi.group.rotation.y=Math.PI/2;this.chibiNextBark=now+5000;this.chibiBarkUntil=0;this.chibiMotion='';this.chibiEnteredBark=false;}
  }else if(this.chibiPlayInProgress()||this.guestLeaving||(this.guest&&now-this.guestStart<GUEST_ARRIVAL_MS))return;
  else if(this.chibiVisitId&&this.chibiPresent&&!this.chibiLeaving&&this.mode==='home'){
   this.chibiLeaving=now;this.chibiPresent=false;this.chibiExitFrom=this.chibi.group.position.clone();
  }else if(this.chibiVisitId&&!this.chibiPresent&&!this.chibiLeaving&&this.mode==='home'){
   this.chibiVisitId=0;this.chibi.group.visible=false;this.chibiCamera=null;this.chibiDoor.rotation.y=0;
  }
 },
 chibiPose(now,mode='idle',power=1){
  const a=this.chibi;if(!a)return;
  const t=now/1000,run=mode==='run'||mode==='spin'||mode==='orbit'||mode==='ball',sleep=mode==='sleep',food=mode==='food',bark=mode==='bark';
  for(const [o,r] of a.rest){o.position.copy(r.p);o.quaternion.copy(r.q);o.scale.copy(r.s);}
  // Nine independent, deliberately unsynchronised feet. The wobble alternates from side to side.
  if(run){
   a.body.position.y=.07+.09*Math.abs(Math.sin(t*24));a.body.rotateZ(.21*Math.sin(t*11)+.06*Math.sin(t*23));a.body.rotateX(.07+.11*Math.sin(t*17));
   for(let i=0;i<9;i++){let f=a.legs[i],phase=t*(24+(i%3)*3.7)+i*2.39996;f.rotateX(.79*Math.sin(phase)+.16*Math.sin(phase*1.67));f.rotateZ(.22*Math.sin(phase*.71+i));f.position.y+=.042*Math.max(0,Math.sin(phase));}
  }else if(sleep){
   a.body.position.y=-.245+.009*Math.sin(t*2.1);a.body.rotateX(.05);for(let i=0;i<9;i++){a.legs[i].rotateX((i<3?-1.30:i>5?1.18:.80));a.legs[i].rotateZ((i%3-1)*.30);}
  }else if(food){a.body.rotateX(.53+.04*Math.sin(t*13));a.body.position.y=-.075;for(let i=0;i<3;i++)a.legs[i].rotateX(-.25);}
  else{a.body.position.y=.018*Math.sin(t*9);a.body.rotateX(bark?-.17-.13*Math.abs(Math.sin(t*17)):.021*Math.sin(t*8));if(bark)a.body.position.y+=.10*Math.abs(Math.sin(t*17));}
  a.tail.rotateY((sleep?.26:.85)*Math.sin(t*(sleep?5:18)));a.tail.rotateX(.14*Math.sin(t*13));
  for(let i=0;i<2;i++){let sign=i===0?-1:1;a.ears[i].rotateZ(sign*(run?.20*Math.sin(t*19+i):.04*Math.sin(t*9+i)));a.ears[i].rotateX(run?.27*Math.sin(t*20+i):.035*Math.sin(t*7));}
  a.tongue.scale.set(1,sleep?.001:food?.58:1+.22*Math.sin(t*13),sleep?.001:1+.12*Math.sin(t*13));a.tongue.rotateX(.16*Math.sin(t*14));a.tongue.visible=!sleep;
  for(const o of a.lights)o.visible=!sleep;a.closedEye.visible=sleep;
  a.motion=mode;
 },
 chibiMove(goal,dt,speed=4.6,maxZ=4.0){
  const a=this.chibi,p=a.group.position,dx=goal.x-p.x,dz=goal.z-p.z,len=Math.hypot(dx,dz);
  if(len<.045){p.x=goal.x;p.z=goal.z;return true}
  const step=Math.min(len,speed*dt);p.x+=dx*step/len;p.z+=dz*step/len;p.y=.022;p.x=clamp(p.x,-7.85,6.2);p.z=clamp(p.z,-3.5,maxZ);
  a.group.rotation.y=angle(a.group.rotation.y,Math.atan2(dx,dz),Math.min(1,dt*18));return len<=step+.05;
 },
 chibiLook(target,dt){let a=this.chibi,p=a.group.position;a.group.rotation.y=angle(a.group.rotation.y,Math.atan2(target.x-p.x,target.z-p.z),Math.min(1,dt*13));},
 chibiBark(now){
  if(now<(this.chibiNextBark||0))return;
  this.chibiNextBark=now+8500+Math.random()*4500;this.chibiBarkUntil=now+650;this.onChibiBark?.();
 },
 startChibiWalk(now){if(!this.chibi||!this.chibiPresent)return false;this.chibiWalking=true;this.outside.add(this.chibi.group);this.chibi.group.visible=true;this.chibiCamera=null;this.chibiDoor.rotation.y=0;return true},
 updateChibiWalk(now){
  if(!this.chibiWalking||!this.chibi)return;const a=this.chibi,dog=this.walkActor.group,t=(now-this.walkStart)/1000;
  a.group.visible=dog.visible;const sign=this.walkReturning?-1:1;
  a.group.position.set(dog.position.x-sign*(1.22+.33*Math.sin(t*7)),.022,dog.position.z+1.83+.30*Math.sin(t*9));
  a.group.rotation.y=sign*Math.PI/2+.37*Math.sin(t*9+1);this.chibiPose(now,'run');
 },
 endChibiWalk(now){if(!this.chibiWalking||!this.chibi)return;const a=this.chibi;this.home.add(a.group);a.group.position.set(-1.65,.022,1.35);this.chibiWalking=false;
  if(now>=this.chibiEnd){this.chibiLeaving=now;this.chibiExitFrom=a.group.position.clone();this.chibiPresent=false;}else{this.chibiPresent=true;a.group.visible=true;}
 },
 chibiPlayInProgress(){const s=this.service;return !!s?.chibiPlay&&['rise','fetch','deliver','care'].includes(s.phase);},
 updateChibiBallPlay(now,dt,s){
  const b=this.babyBase,ball=this.chibiBall,a=this.chibi;
  // The whole game is played on one open patch of rug. Start and finish
  // just in front of the baby; the ball remains the same visible object.
  const start=V(b.x+.79,.25,b.z+.57),finish=V(b.x+3.25,.25,b.z+.68);
  const f=chibiPlayFrame(now-s.at),next=start.clone().lerp(finish,f.travel);
  if(s.ballPrevious){const d=next.clone().sub(s.ballPrevious),distance=Math.hypot(d.x,d.z);
   if(distance>.00001)ball.rotateOnWorldAxis(V(d.z,0,-d.x).normalize(),distance/.25);
  }else ball.rotation.set(0,0,0);
  s.ballPrevious=next.clone();ball.position.copy(next);ball.visible=true;this.toy.visible=false;
  let goal;
  if(f.phase==='orbit'){
   // Scurry around the stalled ball, ending on its far side ready to nudge.
   const angle=-Math.PI*.32+Math.PI*2.32*smooth((f.t-1.80)/1.25);
   goal=V(next.x+.82*Math.cos(angle),.022,next.z+.82*Math.sin(angle));
  }else if(f.phase==='nudge'){
   goal=V(next.x+.66,.022,next.z);
  }else if(f.phase==='back'||f.phase==='receive'){
   goal=V(Math.max(b.x+1.83,next.x+.72),.022,next.z-.72);
  }else{
   goal=V(next.x+.50+.16*Math.sin(f.t*15),.022,next.z-.90+.13*Math.sin(f.t*18));
  }
  this.chibiMove(goal,dt,6.4);this.chibiLook(next,dt);this.chibiPose(now,'ball');
  if(f.phase==='nudge'){a.body.rotateX(.46*Math.sin(Math.PI*clamp((f.t-3.05)/.35,0,1)));a.body.position.y-=.035;}
  // Face the playing area from the front, with both actors and the floor
  // continuously visible. Keep the camera stationary throughout the rally.
  const target=V(b.x+1.65,1.15,b.z+.43);
  this.chibiCamera={target,pos:target.clone().add(V(.6,5.7,11)),span:7.8};
  s.ballFrame=f;
 },
 updateChibiHome(now,dt){
  const a=this.chibi;if(!a)return;const p=a.group.position,elapsed=now-(this.chibiStart||0),s=this.service;
  this.chibiCamera=null;this.chibiBowl.visible=this.chibiBall.visible=false;for(const {o,z} of this.windowScenery||[])o.position.z=z;
  if(this.chibiLeaving){
   const e=now-this.chibiLeaving;this.chibiDoor.rotation.y=-1.25*smooth(e/450)*smooth((3100-e)/650);a.group.visible=e<2700;
   const path=this.chibiExitFrom.clone().lerp(V(-7.75,.022,2.65),smooth(e/2600));p.copy(path);this.chibiLook(V(-8,.02,2.65),dt);this.chibiPose(now,'run');
   if(e>=CHIBI_EXIT_MS){a.group.visible=false;const id=this.chibiVisitId;this.chibiLeaving=0;this.chibiVisitId=0;this.chibiDoor.rotation.y=0;this.onChibiDeparted?.(id,Date.now()-Math.max(0,e-CHIBI_EXIT_MS));}return;
  }
  if(!this.chibiVisitId){a.group.visible=false;return}
  if(elapsed<ENTRY){
   this.chibiPresent=false;const e=elapsed;
   if(e<2800){
    a.group.visible=e>150&&e<2650;
    for(const {o,z} of this.windowScenery||[])o.position.z=z-1.20;
    p.set(.1+.32*Math.sin(e/360),1.62+1.12*smooth(e/650)*smooth((2650-e)/470),-5.67);
    a.group.rotation.set(0,.13,0);this.chibiPose(now,'idle');
    this.chibiCamera={target:V(.10,3.80,-5),pos:V(3.2,6.8,8.5),span:7.5};
   }else{
    this.chibiCamera={target:V(-4.9,2.25,2.5),pos:V(4.5,8.5,15),span:8.15};
    const open=smooth((e-3200)/380)*smooth((5900-e)/650);
    this.chibiDoor.rotation.y=-1.35*open;
    a.group.visible=e>3550;
    const f=smooth((e-3550)/2250);p.set(lerp(-7.65,-2.4,f),.022+.26*Math.sin(f*Math.PI),2.65+.27*Math.sin(f*11));a.group.rotation.y=Math.PI/2+.26*Math.sin(f*13);
    this.chibiPose(now,'run');
    if(e>3500&&e<4600&&!this.chibiEnteredBark){this.chibiEnteredBark=true;this.onChibiBark?.();}
   }return;
  }
  this.chibiPresent=true;this.chibiDoor.rotation.y=0;a.group.visible=true;
  if(now>this.chibiEnd&&!this.chibiLeaving&&!this.chibiPlayInProgress()&&!this.guestLeaving&&!(this.guest&&now-this.guestStart<GUEST_ARRIVAL_MS)){this.chibiPresent=false;this.chibiLeaving=now;this.chibiExitFrom=p.clone();return}
  const b=this.babyBase||this.baby.home,t=now/1000,care=s?.phase==='care'?s.kind:null;
  if(care==='rest'){
   const goal=V(2.95,.022,4.30);
   if(this.chibiMove(goal,dt,3.9,4.30)){this.chibiLook(V(4.55,.02,3.57),dt);this.chibiPose(now,'sleep');}else this.chibiPose(now,'run');return;
  }
  if(care==='book'||care==='feed'){
   // Sit/stand next to the baby, not on its feet. Face the book or the individual's bowl.
   const side=b.x>2?-1:1,goal=V(clamp(b.x+side*1.55,-4.5,5.5),.022,clamp(b.z-.05,-3.0,3.6));
   if(this.chibiMove(goal,dt,4.7)){let look=care==='book'?(s.guest&&this.guest?this.guest.group.position:this.lamp.group.position):V(goal.x,.02,goal.z+.64);this.chibiLook(look,dt);this.chibiPose(now,care==='feed'?'food':'idle');
    if(care==='feed'){this.chibiBowl.visible=true;this.chibiBowl.position.set(p.x+.63*Math.sin(a.group.rotation.y),.045,p.z+.63*Math.cos(a.group.rotation.y));const progress=clamp((now-s.at)/Math.max(1,this.poseDuration),0,1);for(const [i,k] of this.chibiBowl.userData.kibble.entries())k.visible=i>progress*18;}
   }else this.chibiPose(now,'run');return;
  }
  if(care==='play'&&s.chibiPlay){this.updateChibiBallPlay(now,dt,s);return;}
  if(s?.chibiPlay&&['rise','fetch','deliver'].includes(s.phase)){
   const goal=V(s.babySpot.x+1.24,.022,s.babySpot.z-.33);
   const waiting=this.chibiMove(goal,dt,5.2);this.chibiLook(s.babySpot,dt);this.chibiPose(now,waiting?'idle':'run');return;
  }
  if(this.chibiBarkUntil>now&&!(s&&s.kind==='rest')){this.chibiLook(b,dt);this.chibiPose(now,'bark');return}
  // Interleave uncoordinated zigzag laps, circular running around the baby,
  // tail-chasing spins and panting pauses. Stay inside open room aisles.
  const cycle=(elapsed-ENTRY)/1000%15;
  if(cycle<6){let a2=t*2.35+.22*Math.sin(t*5),r=1.65+.34*Math.sin(t*7),goal=V(clamp(b.x+r*Math.cos(a2),-4.65,5.25),.022,clamp(b.z+r*Math.sin(a2),-3.05,3.75));this.chibiMove(goal,dt,6.1);this.chibiPose(now,'orbit');}
  else if(cycle<9){const goal=V(clamp(b.x+2.3*Math.sin(t*1.8)+.43*Math.sin(t*9),-4.7,5.3),.022,clamp(b.z+1.5*Math.cos(t*2.1)+.38*Math.sin(t*11),-3,3.7));this.chibiMove(goal,dt,6.8);this.chibiPose(now,'run');}
  else if(cycle<11.5){a.group.rotation.y+=dt*9.6;p.x=clamp(p.x+.025*Math.sin(t*12),-4.7,5.3);p.z=clamp(p.z+.025*Math.cos(t*12),-3,3.7);this.chibiPose(now,'spin');}
  else{this.chibiLook(b,dt);this.chibiPose(now,'idle');this.chibiBark(now);}
 }
};
