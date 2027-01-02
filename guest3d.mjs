import * as THREE from './vendor/three.module.js';
import {cloneBradley} from './bradley.mjs?v=114';
import {GUEST_ARRIVAL_MS} from './visitors.mjs?v=114';
import {NAP_TIMING,makeDreamEvents,NAP_WATCH_POINT,napRetreatProgress} from './nap-timing.mjs?v=114';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),clamp=THREE.MathUtils.clamp,lerp=THREE.MathUtils.lerp;
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
const flat=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const turn=(a,b,f)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*f;
const C={cream:0xe7ddc4,white:0xf1e7d4,yellow:0xe9bd46,orange:0xd88b52,red:0xc94642,blue:0x579fb3};
const mat=(c)=>new THREE.MeshStandardMaterial({color:c,roughness:.85});
function mesh(g,color,p,xyz){const o=new THREE.Mesh(g,mat(color));o.position.set(...xyz);p.add(o);return o}
function oval(p,col,xyz,scale){let o=mesh(new THREE.SphereGeometry(1,24,16),col,p,xyz);o.scale.set(...scale);return o}
function lathe(p,col,profile){return mesh(new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),40),col,p,[0,0,0])}
function ring(p,col,r,y,thick=.065){let o=mesh(new THREE.TorusGeometry(r,thick,12,40),col,p,[0,y,0]);o.rotation.x=Math.PI/2;return o}
function tube(p,col,points,rad){return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(q=>V(...q))),24,rad,10,false),col,p,[0,0,0])}
function limb(p,color,x,y,z,points,rad=.07){const g=new THREE.Group();g.position.set(x,y,z);p.add(g);tube(g,color,points,rad);return g}
export function makeGuestModel(id,bradleyTemplate=null){
 if(id==='bradley'){if(!bradleyTemplate)throw Error('Bradley template is missing');return cloneBradley(bradleyTemplate);}
 const group=new THREE.Group();group.name='Guest_'+id;const body=new THREE.Group();group.add(body);
 const legs=[],arms=[];let floatingRing=null,footColor=C.orange,armColor=C.orange,legX=.20,armX=.35,armY=.95,base=.38;
 if(id==='arahisa'){
  footColor=C.red;armColor=C.red;legX=.27;armX=.34;armY=.68;
  oval(body,C.red,[0,.89,0],[.55,.64,.48]);
  // Independent floating annulus, with a genuine gap all around the body.
  floatingRing=ring(group,C.red,.68,1.07,.046);floatingRing.rotation.x=Math.PI/2-.13;
  const lensY=1.28,lensZ=.391;
  oval(body,0x923b3d,[0,lensY,lensZ-.005],[.145,.145,.045]);
  for(const [col,theta] of [[C.yellow,0],[C.blue,Math.PI/2]]){
   const o=mesh(new THREE.SphereGeometry(.132,24,14,0,2*Math.PI,theta,Math.PI/2),col,body,[0,lensY,lensZ+.012]);o.scale.z=.38;
  }

 }else if(id==='amedee'){
  footColor=C.yellow;armColor=C.yellow;legX=.19;armX=.21;armY=.94;base=.34;body.scale.set(.82,1,.82);
  // Dress-shaped white lighthouse with a scalloped, softly folded ruff collar.
  lathe(body,C.white,[[0,.31],[.32,.32],[.43,.36],[.44,.40],[.37,.53],[.30,.69],[.235,.93],[.20,1.20],[.205,1.44],[0,1.47]]);
  const frill=new THREE.Group();frill.name='アメデさんのフリル襟';body.add(frill);
  const vertices=[],faces=[],n=112,m=9,lobes=10;
  for(let i=0;i<=m;i++)for(let j=0;j<=n;j++){
   const u=i/m,a=j/n*2*Math.PI,ruff=.44+.046*Math.cos(lobes*a),r=lerp(.18,ruff,u);
   const y=1.46+.033*Math.sin(2*Math.PI*u)+.066*u*u*Math.sin(lobes*a+.35)-.045*u;
   vertices.push(r*Math.cos(a),y,r*Math.sin(a));
  }
  for(let i=0;i<m;i++)for(let j=0;j<n;j++){const a=i*(n+1)+j,b=a+n+1;faces.push(a,b,a+1,a+1,b,b+1);}
  const ruffGeo=new THREE.BufferGeometry();ruffGeo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));ruffGeo.setIndex(faces);ruffGeo.computeVertexNormals();
  frill.add(new THREE.Mesh(ruffGeo,new THREE.MeshStandardMaterial({color:C.cream,roughness:.86,side:THREE.DoubleSide})));
  const edge=[];for(let j=0;j<n;j++){const a=j/n*2*Math.PI,r=.44+.046*Math.cos(lobes*a);edge.push(V(r*Math.cos(a),1.415+.066*Math.sin(lobes*a+.35),r*Math.sin(a)))}
  frill.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edge,true),112,.020,8,true),mat(C.cream)));
  const lantern=new THREE.Group();lantern.name='アメデさんの灯室';lantern.scale.set(.88,1,.88);body.add(lantern);
  lathe(lantern,0x7ab9be,[[0,1.48],[.21,1.48],[.225,1.52],[.215,1.77],[.20,1.79],[0,1.79]]);
  // The gold lantern face is a continuous hourglass panel, not a protruding oval.
  // It meets the frill below and roof above, broad at both ends and narrow in the middle.
  const faceRows=28,faceCols=24,faceVerts=[],faceIndices=[];
  const faceY=t=>lerp(1.48,1.777,t);
  const lanternRadius=y=>y<1.52?lerp(.21,.225,(y-1.48)/.04):y<1.77?lerp(.225,.215,(y-1.52)/.25):lerp(.215,.20,(y-1.77)/.02);
  const faceHalfAngle=t=>.22+.22*Math.pow(Math.abs(2*t-1),1.4);
  const facePoint=(t,u,offset=.0025)=>{const y=faceY(t),r=(lanternRadius(y)+offset)/Math.cos(Math.PI/40),a=u*faceHalfAngle(t);return V(r*Math.sin(a),y,r*Math.cos(a));};
  for(let i=0;i<=faceRows;i++)for(let j=0;j<=faceCols;j++)faceVerts.push(...facePoint(i/faceRows,2*j/faceCols-1).toArray());
  for(let i=0;i<faceRows;i++)for(let j=0;j<faceCols;j++){const a=i*(faceCols+1)+j,b=a+faceCols+1;faceIndices.push(a,b,a+1,a+1,b,b+1);}
  const faceGeometry=new THREE.BufferGeometry();faceGeometry.setAttribute('position',new THREE.Float32BufferAttribute(faceVerts,3));faceGeometry.setIndex(faceIndices);faceGeometry.computeVertexNormals();
  const faceMesh=new THREE.Mesh(faceGeometry,new THREE.MeshStandardMaterial({color:C.yellow,roughness:.85,side:THREE.DoubleSide}));faceMesh.name='アメデさんの砂時計型の顔';lantern.add(faceMesh);
  for(const t of [.37,.68]){const points=[];for(let j=0;j<=16;j++)points.push(facePoint(t,2*j/16-1,.007).toArray());const rung=tube(lantern,0xb38a44,points,.008);rung.name='アメデさんの顔の横線';}
  lathe(body,C.cream,[[0,1.75],[.22,1.75],[.29,1.80],[.285,1.88],[.21,1.98],[.08,2.04],[0,2.05]]);
  oval(body,C.cream,[0,2.08,0],[.065,.082,.065]);
 }else{
  // Updated front/back drawing: a much plumper, rounded silhouette,
  // a broad white collar, a blue bulb-shaped lantern and a gold front ladder.
  footColor=0xb88a5e;armColor=0xb88a5e;legX=.28;armX=.43;armY=.89;
  const bands=[
   [C.cream,[[0,.31],[.28,.32],[.37,.36],[.43,.43],[.475,.48]]],
   [C.red,[[.475,.48],[.51,.55],[.525,.64],[.526,.71]]],
   [C.cream,[[.526,.71],[.52,.78],[.50,.85],[.475,.91]]],
   [C.red,[[.475,.91],[.44,1.00],[.39,1.08],[.35,1.13],[0,1.13]]]
  ];
  for(const [col,profile] of bands)lathe(body,col,profile);
  oval(body,C.cream,[0,1.15,0],[.53,.16,.48]);
  oval(body,0x6da6b8,[0,1.53,0],[.46,.34,.42]);
  // Wrap the narrowing yellow panel around the curved front of the blue bulb.
  const verts=[],idx=[],rows=30,cols=16,rx=.463,ry=.343,rz=.423;
  const point=(v,a)=>{const r=Math.sqrt(Math.max(0,1-v*v));return V(rx*r*Math.sin(a),1.53+ry*v,rz*r*Math.cos(a)+.004)};
  const width=v=>.32+.43*Math.abs(v);
  for(let iy=0;iy<=rows;iy++){const v=lerp(-.85,.87,iy/rows);for(let j=0;j<=cols;j++){const q=point(v,lerp(-width(v),width(v),j/cols));verts.push(q.x,q.y,q.z);}}
  for(let y=0;y<rows;y++)for(let j=0;j<cols;j++){let a=y*(cols+1)+j,b=a+cols+1;idx.push(a,b,a+1,a+1,b,b+1)}
  const panel=new THREE.BufferGeometry();panel.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));panel.setIndex(idx);panel.computeVertexNormals();
  const pm=new THREE.Mesh(panel,new THREE.MeshStandardMaterial({color:C.yellow,roughness:.85,side:THREE.DoubleSide}));body.add(pm);
  for(const v of [-.21,.20]){const pts=[];for(let i=0;i<=12;i++){const q=point(v,lerp(-width(v),width(v),i/12));q.z+=.012;pts.push(q.toArray())}tube(body,0x987148,pts,.014);}
  lathe(body,C.cream,[[0,1.79],[.38,1.79],[.39,1.82],[.32,1.87],[.22,1.94],[.09,1.99],[0,2.015]]);
  oval(body,C.cream,[0,2.035,0],[.055,.063,.055]);

 }
 for(const sign of [-1,1]){
  const l=limb(body,footColor,sign*legX,.36,0,[[0,0,0],[sign*.02,-.16,.015],[sign*.045,-.26,.035]],id==='ishikari'?.049:id==='amedee'?.031:.065);
  oval(l,footColor,[sign*.05,-.27,.10],id==='ishikari'?[.095,.062,.17]:id==='amedee'?[.065,.034,.135]:[.12,.085,.19]);legs.push(l);
  let a=limb(body,armColor,sign*armX,armY,.05,id==='arahisa'?[[0,0,0],[sign*.035,-.17,.15],[-sign*.11,-.21,.31]]:id==='amedee'?[[0,0,0],[sign*.055,-.20,.23],[-sign*.16,-.42,.40]]:[[0,0,0],[sign*.12,-.15,.025],[sign*.095,-.32,.105]],id==='arahisa'?.065:id==='ishikari'?.052:id==='amedee'?.034:.075);
  const end=id==='arahisa'?[-sign*.11,-.21,.31]:id==='amedee'?[-sign*.16,-.42,.40]:[sign*.095,-.32,.105];
  oval(a,armColor,end,id==='ishikari'?[.063,.072,.052]:id==='amedee'?[.044,.058,.034]:[.088,.10,.071]);arms.push(a);
 }
 // Guest fairies stand at Mr. Lighthouse's scale (1.47m scene units), not the baby's.
 group.scale.setScalar(id==='ishikari'?.64:id==='amedee'?.72:.81);
 return{group,body,legs,arms,id,floatingRing};
}
const HOME=V(2.28,.045,-1.12),DOOR=V(-7.65,.045,2.65),ENTRY=V(-2.6,.045,2.65),FETCH=V(6.8,.045,1.0),FETCH_EXIT=V(8.6,.045,1.15),FETCH_GATE=V(2.95,.045,.7),PICK=V(-5.25,.045,-2.4),BED=V(4.55,.23,3.57);
export const GuestMethods={
 setGuestVisit(status,now=performance.now()){
  if(!this.home)return;let a=this.guest;
  if(status.phase==='away'){
   // A visit may expire while its helper is briefly offscreen fetching a prop.
   // Finish the accepted care before playing the guest's departure.
   if(this.service?.guest)return;
   if(a&&!a.group.visible&&!this.guestLeaving){this.home.remove(a.group);this.guest=null;return;}
   if(a&&a.group.visible&&!this.guestLeaving&&!this.service&&!this.bath&&!this.treasureShow&&this.mode==='home'&&!this.chibiLeaving&&!(this.chibiVisitId&&!this.chibiPresent)){this.guestLeaving=now;this.guestExitFrom=a.group.position.clone();}
   return;
  }
  if(!a||a.id!==status.id||a.at!==status.at){
   if(a)this.home.remove(a.group);
   a=makeGuestModel(status.id,this.bradleyTemplate);a.at=status.at;a.group.position.copy(status.phase==='visiting'?HOME:DOOR);a.group.visible=status.phase==='visiting';this.home.add(a.group);this.guest=a;
   a.prop=status.friend.care==='book'?this.makePictureBook(true):status.friend.care==='food'?this.makeSandwich():this.makeBlanket();
   a.prop.position.set(0,.82,.45);a.prop.rotation.x=status.friend.care==='rest'?Math.PI/2:-.25;a.prop.scale.setScalar(.74);a.prop.visible=false;a.group.add(a.prop);
   this.guestLeaving=0;this.guestStart=now-status.elapsed;
  }
  this.guestStatus=status;
 },
 startBradleyWalk(){
  if(this.guest?.id!=='bradley')return false;const a=this.guest;this.bradleyWalking=true;this.outside.add(a.group);a.group.visible=true;this.updateBradleyWalk(performance.now());return true;
 },
 updateBradleyWalk(now){
  if(!this.bradleyWalking||!this.guest||!this.walkActor)return;const a=this.guest,dog=this.walkActor.group,t=(now-this.walkStart)/1000,sign=this.walkReturning?-1:1;
  a.group.visible=dog.visible;a.group.position.set(dog.position.x-sign*.80+.06*Math.sin(t*8),.045,dog.position.z+2.32);a.group.rotation.y=sign*Math.PI/2;
  this.guestPose(a,now,true,false);
  for(let i=0;i<2;i++){a.legs[i].rotation.x=(i===0?-1:1)*.55*Math.sin(t*19);a.arms[i].rotation.x=(i===0?1:-1)*.28*Math.sin(t*19);}
  a.body.position.y=.034*Math.abs(Math.sin(t*19));
 },
 endBradleyWalk(){
  if(!this.bradleyWalking||!this.guest)return;this.home.add(this.guest.group);this.guest.group.position.copy(HOME);this.guest.group.visible=true;this.bradleyWalking=false;
 },
 guestVisible(){return !!this.guest?.group.visible},
 guestPose(a,now,moving=false,working=false){
  const t=now/1000;a.body.position.y=moving?.035*Math.abs(Math.sin(t*14)):.008*Math.sin(t*2.4);
  a.body.rotation.x=0;a.body.rotation.z=moving?.035*Math.sin(t*7):.012*Math.sin(t*2);
  if(a.floatingRing){a.floatingRing.position.y=1.07+.075*Math.sin(t*1.9);a.floatingRing.rotation.x=Math.PI/2-.13+.12*Math.sin(t*1.35);a.floatingRing.rotation.z=.12*Math.sin(t*1.6+.6);}
  for(let i=0;i<2;i++){const sign=i===0?-1:1;a.legs[i].rotation.x=moving?sign*.35*Math.sin(t*14):0;
   a.arms[i].rotation.z=0;a.arms[i].rotation.x=working?-.70+.11*Math.sin(t*5+i):moving?sign*.18*Math.sin(t*14):.04*Math.sin(t*3+i);}
 },
 guestMove(a,goal,now,dt,speed=2.9){
  const p=a.group.position,dx=goal.x-p.x,dz=goal.z-p.z,d=Math.hypot(dx,dz);
  if(d<.07){p.copy(goal);this.guestPose(a,now);return true}
  const step=Math.min(d,dt*speed);p.x+=dx/d*step;p.z+=dz/d*step;p.y=.045;
  a.group.rotation.y=turn(a.group.rotation.y,Math.atan2(dx,dz),Math.min(1,dt*10));this.guestPose(a,now,true);return false;
 },
 updateGuestHome(now,dt){
  const a=this.guest;if(!a)return;
  if(this.guestLeaving){
   const e=now-this.guestLeaving,f=smooth(e/4300),p=a.group.position;p.copy(this.guestExitFrom).lerp(ENTRY,Math.min(1,f*1.75));if(f>.57)p.copy(ENTRY).lerp(DOOR,(f-.57)/.43);
   a.group.rotation.y=-Math.PI/2;a.group.visible=e<4300;this.guestPose(a,now,true);
   if(this.chibiDoor)this.chibiDoor.rotation.y=-1.2*smooth((e-2300)/500)*smooth((4300-e)/450);
   if(e>=4300){this.home.remove(a.group);this.guest=null;this.guestLeaving=0;if(this.chibiDoor)this.chibiDoor.rotation.y=0;}return;
  }
  if(this.service?.guest)return;
  const e=now-this.guestStart;
  if(e<GUEST_ARRIVAL_MS){
   if(this.chibiDoor)this.chibiDoor.rotation.y=-1.2*smooth((e-950)/500)*smooth((GUEST_ARRIVAL_MS-e)/700);
   a.group.visible=e>1400;
   const f=smooth((e-1400)/4100),p=a.group.position;if(f<.53)p.copy(DOOR).lerp(ENTRY,f/.53);else p.copy(ENTRY).lerp(HOME,(f-.53)/.47);
   a.group.rotation.y=f<.53?Math.PI/2:2.2;this.guestPose(a,now,true);return;
  }
  if(this.chibiDoor&&!this.chibiLeaving&&!(this.chibiVisitId&&!this.chibiPresent))this.chibiDoor.rotation.y=0;
  a.group.visible=true;a.group.position.copy(HOME);a.group.rotation.y=turn(a.group.rotation.y,Math.atan2(this.lamp.group.position.x-HOME.x,this.lamp.group.position.z-HOME.z),Math.min(1,dt*5));
  this.guestPose(a,now,false,false);
  this.applyGuestChatGesture?.(a,now);
 },
 beginGuestService(kind,helper,now=performance.now()){
  const a=this.guest;if(!a||a.id!==helper||!a.group.visible||this.guestLeaving||this.service)return false;
  this.detachWaitingBaby();this.pose='idle';this.poseStart=now;this.poseDuration=0;this.goalKey='';
  const lamp=this.lamp,standing=!!this.guestChat&&flat(lamp.group.position,lamp.home)>.13,lampWatch=lamp.group.position.clone();this.resetLampChatPose?.();
  this.service={kind,guest:true,phase:'fetch',at:now,babySpot:this.babyBase.clone(),route:kind==='book'?[V(-2.6,.045,.8),V(-4.4,.045,-1.05),PICK.clone()]:[FETCH_GATE.clone(),FETCH.clone(),FETCH_EXIT.clone()],lampStanding:standing,lampWatch};a.prop.visible=false;
  return true;
 },
 updateGuestService(now,dt){
  const a=this.guest,s=this.service;if(!a||!s)return;
  const lamp=this.lamp;lamp.group.visible=true;
  if(s.lampStanding){this.restoreLampSit();lamp.group.position.copy(s.lampWatch);lamp.group.rotation.y=turn(lamp.group.rotation.y,Math.atan2(this.babyBase.x-lamp.group.position.x,this.babyBase.z-lamp.group.position.z),dt*5);this.setClip(lamp,'Idle',.1);}
  else{lamp.group.position.copy(lamp.home);lamp.group.rotation.y=lamp.yaw;this.lampSitPose(1);}
  if(s.phase==='fetch'){
   const goal=s.route[0];
   if(goal&&this.guestMove(a,goal,now,dt,s.kind==='book'?2.9:4.65))s.route.shift();
   if(s.route.length===0){
    if(s.kind==='book'){a.prop.visible=true;s.phase='deliver';s.at=now;s.route=[V(-4.4,.045,-1.05),V(-2.6,.045,.8)];}
    else{a.group.visible=false;s.phase='outside';s.at=now;}
   }
  }else if(s.phase==='outside'){
   if(now-s.at>420){
    a.prop.visible=true;a.group.visible=true;s.phase='deliver';s.at=now;s.route=[FETCH.clone(),FETCH_GATE.clone()];
   }
  }else if(s.phase==='deliver'){
   const b=s.kind==='rest'?BED:s.babySpot;
   const near=s.kind==='rest'?V(2.93,.045,3.24):V(clamp(b.x+(b.x<0?.95:-.95),-4.9,5.1),.045,clamp(b.z+.40,-3.45,3.65));
   if(s.route.length){if(this.guestMove(a,s.route[0],now,dt,4.65))s.route.shift();return;}
   if(this.guestMove(a,near,now,dt,s.kind==='book'?2.9:4.65)){
    if(s.kind==='rest'&&flat(this.babyBase,BED)>.20){
     const baby=this.babyBase,p=a.group.position;a.group.rotation.y=turn(a.group.rotation.y,Math.atan2(baby.x-p.x,baby.z-p.z),Math.min(1,dt*12));return;
    }
    s.phase='care';s.at=now;this.pose=s.kind;this.poseStart=now;this.poseDuration={book:6200,feed:3200,rest:NAP_TIMING.total}[s.kind];if(s.kind==='rest'){s.napDreams=makeDreamEvents();s.napRetreatFrom=a.group.position.clone();}
    a.prop.visible=s.kind==='book';if(s.kind==='book')this.resetPictureBook(a.prop);a.group.rotation.y=Math.atan2(b.x-near.x,b.z-near.z);
   }
  }else if(s.phase==='care'){
   const elapsed=now-s.at;
   const f=s.kind==='rest'?napRetreatProgress(elapsed):0;
   const pickup=s.kind==='rest'&&elapsed>=NAP_TIMING.end?clamp((elapsed-NAP_TIMING.end)/400,0,1):0;
   if(s.kind==='rest'&&s.napRetreatFrom){
    a.group.position.copy(s.napRetreatFrom).lerp(V(NAP_WATCH_POINT.x,.045,NAP_WATCH_POINT.z),f).lerp(s.napRetreatFrom,pickup*pickup*(3-2*pickup));
    const b=this.babyBase;a.group.rotation.y=Math.atan2(b.x-a.group.position.x,b.z-a.group.position.z);
    if(pickup>=1&&!s.blanketPicked){s.blanketPicked=true;a.prop.visible=true;}
   }
   this.guestPose(a,now,f>0&&f<1||pickup>0&&pickup<1,s.kind!=='rest'||elapsed<1850||pickup>=1);
   if(s.kind==='book')this.animatePictureBook(a.prop,elapsed);
   if(s.kind==='rest'&&elapsed>4200)a.body.rotation.x=.08*Math.sin(now/2500);
   if(elapsed>=this.poseDuration){
    a.body.rotation.x=0;this.celebrate(now);this.pose='idle';this.poseDuration=0;this.goalKey='';
    if(s.kind==='book'){
     this.resetPictureBook(a.prop);
     a.prop.visible=true;s.phase='replaceBook';s.route=[V(-2.6,.045,.8),V(-4.4,.045,-1.05),PICK.clone()];
    }else if(s.kind==='rest'){s.blanketPicked=true;a.prop.visible=true;s.phase='replaceBlanket';s.route=[FETCH_GATE.clone(),FETCH.clone(),FETCH_EXIT.clone()];}else{a.prop.visible=false;s.phase='return';}
   }
  }else if(s.phase==='replaceBook'){
   if(this.guestMove(a,s.route[0],now,dt))s.route.shift();
   if(!s.route.length){a.prop.visible=false;s.phase='return';s.route=[V(-4.4,.045,-1.05),V(-2.6,.045,.8),HOME.clone()];}
  }else if(s.phase==='replaceBlanket'){
   if(this.guestMove(a,s.route[0],now,dt,4.65))s.route.shift();
   if(!s.route.length){a.group.visible=false;a.prop.visible=false;s.phase='blanketOutside';s.at=now;}
  }else if(s.phase==='blanketOutside'){
   if(now-s.at>420){a.group.visible=true;s.phase='return';s.route=[FETCH.clone(),FETCH_GATE.clone(),HOME.clone()];}
  }else if(s.phase==='return'){
   if(s.route.length){if(this.guestMove(a,s.route[0],now,dt))s.route.shift();if(s.route.length)return;}
   if(this.guestMove(a,HOME,now,dt)){this.service=null;this.goalKey='';this.onCareComplete?.(s.kind);}
  }
 }
};
