import {manualShot,freshRoomView,changeRoomView,bindRoomGesture} from './room-camera.mjs?v=119';
import {careShot} from './care-camera.mjs?v=119';
import {drowsyExpression} from './need-cue.mjs?v=119';
import {napProgress,dreamMotion} from './nap-timing.mjs?v=119';
import {t} from './i18n.mjs?v=119';
import {ShowTreasureMethods} from './show-treasure.mjs?v=119';
import {BathMethods} from './bath.mjs?v=119';
import * as THREE from './vendor/three.module.js';
import {GLTFLoader} from './vendor/addons/loaders/GLTFLoader.js';
import {GUEST_ARRIVAL_MS} from './visitors.mjs?v=119';
import {needStage} from './state.mjs?v=119';
import {applyPlush} from './plush.mjs?v=119';
import {ChibiMethods,chibiPlayFrame} from './chibi.mjs?v=119';
import {makeBradleyTemplate} from './bradley.mjs?v=119';
import {GuestChatMethods} from './guest-chat.mjs?v=119';
import {GuestMethods} from './guest3d.mjs?v=119';
import {LivingMethods} from './life3d.mjs?v=119';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const clamp=THREE.MathUtils.clamp, lerp=THREE.MathUtils.lerp;
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
// Blanket on at 28% of the nap. Two slow blinks while the eyelids droop,
// then stay asleep until the blanket comes off.
export function napEyeOpen(p){
 const base=lerp(1,.09,smooth((p-.28)/.36));
 const blink1=Math.max(0,1-Math.abs(p-.37)/.042),blink2=Math.max(0,1-Math.abs(p-.51)/.055);
 const blink=smooth(Math.max(blink1,blink2));
 const closed=lerp(base,.09,blink);
 return lerp(closed,1,smooth((p-.88)/.12));
}
export const WALK_TIMING=Object.freeze({outward:7200,away:1600,returning:7200,total:16000});
const assets={room:'room',baby:'baby',lamp:'lighthouse',alf:'alf',rapunzel:'rapunzel',chibi:'chibi'};
const guestColors={'アラヒサ':0x879b86,'イシカリ':0xbd7364,'アメデ':0xe9dfc5,'ブラッドリー':0xb7946a};
export class CareScene {
 constructor(el,{onPet,onDog,onReady,onError,onFrame,onCareComplete,onToiletStart,onToilet,onCleaned,onChibiBark,onChibiDeparted,onTreasureTalk,quality='light'}={}){
 this.quality=quality;this.el=el;this.onPet=onPet;this.onDog=onDog;this.onReady=onReady;this.onError=onError;this.onFrame=onFrame;this.onCareComplete=onCareComplete;this.onToiletStart=onToiletStart;this.onToilet=onToilet;this.onCleaned=onCleaned;this.onChibiBark=onChibiBark;this.onChibiDeparted=onChibiDeparted;this.onTreasureTalk=onTreasureTalk;this.needs={food:0,play:0,rest:0,pet:0,walk:0};this.nextDog='アルフ';
 this.active=false;this.mode='home';this.view='close';this.pose='idle';this.poseStart=0;this.poseDuration=0;this.walkStart=0;this.time=0;this.guestName=null;this.guestColor=null;this.actors={};this.mixers=[];this.last=performance.now();this.pointer=null;this.frame=0;
 this.init().catch(e=>{console.error('3D scene failed',e);this.onError?.(e)});
 }
 async init(){
 const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'default'});
 this.renderer=renderer;renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();this.active=false;this.onError?.(new Error('WebGL context lost'))});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.65));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.13;
 renderer.shadowMap.enabled=false;renderer.domElement.setAttribute('aria-label',t('3Dお部屋','3D room'));renderer.domElement.style.touchAction='none';this.el.append(renderer.domElement);
 this.scene=new THREE.Scene();this.scene.background=new THREE.Color(0xdce3dd);
 this.camera=new THREE.OrthographicCamera(-10,10,8,-8,.05,100);this.camera.position.set(11,15.5,17);
 this.camera.lookAt(0,2.3,0);
 const hemi=new THREE.HemisphereLight(0xf5f8ff,0xb0a097,1.55);this.scene.add(hemi);
 const light=new THREE.DirectionalLight(0xffe5c8,2.25);light.position.set(2,10,-7);this.scene.add(light);
 const fill=new THREE.DirectionalLight(0xfff5df,1.05);fill.position.set(8,6,10);this.scene.add(fill);
 this.home=new THREE.Group();this.outside=new THREE.Group();this.scene.add(this.home,this.outside);this.outside.visible=false;
 const loader=new GLTFLoader();
 const files=await Promise.all(Object.values(assets).map(id=>loader.loadAsync('./models/'+id+'.glb')));
 let [room,baby,lamp,alf,rapunzel,chibi]=files;
 this.bradleyTemplate=makeBradleyTemplate(lamp.scene);
 this.room=room.scene;this.home.add(room.scene);
 this.actors.baby=this.createActor('baby',baby,V(-.55,.065,1.30),.18,this.home);
 this.actors.lamp=this.createActor('lamp',lamp,V(1.10,.045,1.48),-.10,this.home,'Idle');
 this.actors.alf=this.createActor('alf',alf,V(-3.84,.022,.48),.20,this.home,'Idle');
 this.actors.rapunzel=this.createActor('rapunzel',rapunzel,V(3.92,.022,1.48),-.22,this.home,'Idle');
 for(const dog of [this.actors.alf,this.actors.rapunzel]){dog.group.visible=false;if(dog.shadow)dog.shadow.visible=false;this.prepareDog(dog)}
 this.baby=this.actors.baby;this.lamp=this.actors.lamp;
 const bm=this.baby.model;
 this.head=bm.getObjectByName('Head_CTRL');this.torso=bm.getObjectByName('Torso_CTRL');
 this.arms=[bm.getObjectByName('ArmL_CTRL')||bm.getObjectByName('Arm.L_CTRL'),bm.getObjectByName('ArmR_CTRL')||bm.getObjectByName('Arm.R_CTRL')].filter(Boolean);
 this.feet=['Foot.L_CTRL','Foot.R_CTRL','Foot.Back_CTRL'].map(n=>bm.getObjectByName(n)||bm.getObjectByName(n.replaceAll('.',''))).filter(Boolean);
 this.eyes=[];bm.traverse(o=>{if(o.isMesh){if(/^Eye[._]?([LR])$/.test(o.name)||o.material?.name==='Glossy dark bead')this.eyes.push(o);if(o.material?.name?.includes('plush')||o.material?.name?.includes('Soft')){o.material.roughness=.96; if('sheen' in o.material){o.material.sheen=.28;o.material.sheenColor.set(0xf5e5cb);o.material.sheenRoughness=.92;}}}});
 this.setTextureQuality(this.quality);
 this.armRest=this.arms.map(o=>o.quaternion.clone());this.footRest=this.feet.map(o=>o.quaternion.clone());this.headRest=this.head?.quaternion.clone();
 this.sandwich=this.makeSandwich();this.sandwich.visible=false;this.baby.group.add(this.sandwich);
 this.toy=this.makeToyBall(.26);this.toy.position.set(.05,.3,.9);this.toy.visible=false;this.baby.group.add(this.toy);
 this.blanket=this.makeBedCover();this.blanket.visible=false;this.baby.group.add(this.blanket);
 this.initLiving();this.prepareChibi(chibi);this.buildOutdoor();
 this.active=true;this.resize();
 this.resizeObserver=new ResizeObserver(()=>this.resize());this.resizeObserver.observe(this.el);
 this.bind();this.renderer.render(this.scene,this.camera);this.onReady?.();this.loop();
 }
 createActor(name,g,pos,yaw,parent,clip){
 const group=new THREE.Group();group.name=name;group.position.copy(pos);group.rotation.y=yaw;parent.add(group);group.add(g.scene);const mixer=new THREE.AnimationMixer(g.scene);const o={name,group,model:g.scene,mixer,clips:g.animations,action:null,clip:null,home:pos.clone(),yaw,reactionUntil:0};
 if(name!=='baby')this.mixers.push(mixer);if(clip)this.setClip(o,clip,0);
 // low-cost contact shadow for mobile
 if(name!=='guest'){
 const shadow=this.shadow(name==='baby'?.72:name==='lamp'?.34:.82,name==='baby'?.56:name==='lamp'?.32:1.52);this.home.add(shadow);o.shadow=shadow;
 }
 return o;
 }
 shadow(rx,rz){let c=document.createElement('canvas');c.width=c.height=64;let ctx=c.getContext('2d');let g=ctx.createRadialGradient(32,32,4,32,32,31);g.addColorStop(0,'rgba(54,45,32,.27)');g.addColorStop(.64,'rgba(72,58,42,.16)');g.addColorStop(1,'rgba(72,58,42,0)');ctx.fillStyle=g;ctx.fillRect(0,0,64,64);
 let t=new THREE.CanvasTexture(c),m=new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false});let mesh=new THREE.Mesh(new THREE.PlaneGeometry(rx*2.9,rz*2.9),m);mesh.rotation.x=-Math.PI/2;mesh.position.y=.057;return mesh;}
 setClip(o,name,fade=.18){if(!o||o.clip===name)return;const c=o.clips.find(a=>a.name===name);if(!c)return;const next=o.mixer.clipAction(c);next.reset().play();if(o.action){if(fade)next.crossFadeFrom(o.action,fade,false);else o.action.stop()}o.action=next;o.clip=name;}
 mat(color,rough=.8){return new THREE.MeshStandardMaterial({color,roughness:rough});}
 ball(r,color){return new THREE.Mesh(new THREE.SphereGeometry(r,20,14),this.mat(color));}
 // The same warm tan, dusty blue, and coral bands as the play-button toy.
 makeToyBall(r){
  const g=new THREE.Group();g.name='Striped toy ball';
  const bands=[[0,.34,0xd0b894],[.34,.42,0x9fb4be],[.42,.51,0xd0b894],[.51,.60,0xc88f87],[.60,.70,0xd0b894],[.70,.78,0x9fb4be],[.78,1,0xd0b894]];
  for(const [start,end,color] of bands){
   const geo=new THREE.SphereGeometry(r,32,Math.max(3,Math.round(28*(end-start))),0,Math.PI*2,Math.PI*start,Math.PI*(end-start));
   const part=new THREE.Mesh(geo,this.mat(color,.74));g.add(part);
  }
  return g;
 }

 box(d,color,pos,group){let o=new THREE.Mesh(new THREE.BoxGeometry(...d),this.mat(color));o.position.copy(pos);group?.add(o);return o;}
 makeSandwich(){
 const g=new THREE.Group(),shape=new THREE.Shape();shape.moveTo(-.27,-.15);shape.lineTo(.27,-.15);shape.quadraticCurveTo(.31,-.15,.29,-.10);shape.lineTo(.02,.23);shape.quadraticCurveTo(0,.26,-.02,.23);shape.lineTo(-.29,-.10);shape.quadraticCurveTo(-.31,-.15,-.27,-.15);
 const layers=[[.055,0xd2a66e],[.023,0xe9d8a5],[.045,0xb85967],[.022,0x8aab72],[.06,0xe7c79a]];
 let z=-.1;for(const [depth,col] of layers){const mesh=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelThickness:.013,bevelSize:.013,bevelSegments:2,steps:1,curveSegments:5}),this.mat(col));mesh.position.z=z;g.add(mesh);z+=depth;}
 g.position.set(0,1.04,.62);g.rotation.set(-.12,.1,.06);return g;
 }
 makeBlanket(){let g=new THREE.Group();const o=this.box([1.32,.065,.82],0xc4d6cf,V(0,.19,.15),g);o.rotation.x=.025;for(let x of [-.59,.59])this.box([.038,.073,.81],0xe8e7d5,V(x,.19,.15),g);return g;}
 prepareMouth(){
 // Preserve the original two-lobed W stitch, but move it slightly up the
 // curved face and make the embroidery readable at the actual game scale.
 if(!this.head||this.mouthNeutral)return;
 const original=this.head.getObjectByName('Small_soft_smile'),face=this.head.children.find(o=>o.isMesh&&o.name.startsWith('Head_'));
 if(!face)return;if(original)original.visible=false;
 this.head.updateWorldMatrix(true,true);
 const build=(name,coords,radius)=>{
  const guide=new THREE.CatmullRomCurve3(coords.map(([x,y])=>V(x,y,0)));
  const ray=new THREE.Raycaster();const points=[];
  const direction=V(0,0,-1).applyQuaternion(this.head.getWorldQuaternion(new THREE.Quaternion()));
  for(let i=0;i<=48;i++){const p=guide.getPoint(i/48);ray.set(this.head.localToWorld(V(p.x,p.y,1.4)),direction);
   const hit=ray.intersectObject(face,false)[0];
   points.push(hit?this.head.worldToLocal(hit.point.clone()).add(V(0,0,.015)):V(p.x,p.y,.52));
  }
  const tube=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),48,radius,8,false);
  const m=new THREE.MeshBasicMaterial({color:0x75543e,toneMapped:false});
  const mesh=new THREE.Mesh(tube,m);mesh.name=name;this.head.add(mesh);return mesh;
 };
 this.mouthNeutral=build('口元・通常',[[-.112,.163],[-.064,.143],[0,.165],[.063,.143],[.112,.163]],.012);
 // The joyful expression is an open, curved smile; the regular W stays closed.
 const smile=new THREE.Group();smile.name='口元・にこにこ（開いた口）';this.head.add(smile);
 const ray=new THREE.Raycaster(),direction=V(0,0,-1).applyQuaternion(this.head.getWorldQuaternion(new THREE.Quaternion()));
 const project=(x,y,offset)=>{
  // Lift the entire open smile on the curved head. Reproject each vertex so
  // the mouth and tongue follow the new face surface rather than floating.
  y+=.060;
  ray.set(this.head.localToWorld(V(x,y,1.4)),direction);const hit=ray.intersectObject(face,false)[0];
  return hit?this.head.worldToLocal(hit.point.clone()).add(V(0,0,offset)):V(x,y,.52+offset);
 };
 const patch=(name,coords,center,color,offset,parent=smile,linear=false)=>{
  const guide=linear?{getPoint(t){const a=t*coords.length,i=Math.floor(a)%coords.length;return V(...coords[i],0).lerp(V(...coords[(i+1)%coords.length],0),a-Math.floor(a));}}:new THREE.CatmullRomCurve3(coords.map(([x,y])=>V(x,y,0)),true),segments=64,rings=8,verts=[],idx=[];
  // Tessellate the full surface against the head rather than putting a flat
  // sticker through the round head. This remains visible from the game camera.
  const c=project(center[0],center[1],offset);verts.push(c.x,c.y,c.z);
  for(let j=1;j<=rings;j++)for(let i=0;i<segments;i++){
   const p=guide.getPoint(i/segments),f=j/rings,q=project(lerp(center[0],p.x,f),lerp(center[1],p.y,f),offset);verts.push(q.x,q.y,q.z);
  }
  for(let i=0;i<segments;i++)idx.push(0,1+i,1+(i+1)%segments);
  for(let j=1;j<rings;j++)for(let i=0;i<segments;i++){const a=1+(j-1)*segments+i,b=1+(j-1)*segments+(i+1)%segments,c=a+segments,d=b+segments;idx.push(a,c,b,b,c,d);}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));geo.setIndex(idx);geo.computeVertexNormals();
  const mesh=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color,toneMapped:false,side:THREE.DoubleSide}));mesh.name=name;parent.add(mesh);return mesh;
 };
 patch('Open smile',[[-.162,.203],[-.10,.168],[0,.175],[.10,.168],[.162,.203],[.136,.133],[.080,.087],[0,.074],[-.080,.087],[-.136,.133]],[0,.134],0x62402e,.016);
 patch('Little tongue',[[-.068,.105],[-.039,.121],[0,.116],[.039,.121],[.068,.105],[.04,.090],[0,.084],[-.04,.090]],[0,.104],0xc7847b,.025);
 const yawn=new THREE.Group();yawn.name='口元・あくび';this.head.add(yawn);
 patch('Sleepy open mouth',[[0,.278],[.105,.233],[.132,.153],[.10,.072],[0,.045],[-.10,.072],[-.132,.153],[-.105,.233]],[0,.155],0x62402e,.024,yawn);
 patch('Sleepy tongue',[[0,.102],[.055,.093],[.068,.073],[0,.056],[-.068,.073],[-.055,.093]],[0,.080],0xc7847b,.031,yawn);
 this.mouthYawn=yawn;yawn.visible=false;
 this.mouthTalkOpen=new THREE.Group();this.head.add(this.mouthTalkOpen);
 patch('△',[[0,.254],[.139,.090],[-.139,.090]],[0,.144],0x62402e,.020,this.mouthTalkOpen,true);
 this.mouthTalkClosed=new THREE.Group();this.head.add(this.mouthTalkClosed);
 const caret=[[-.122,.136],[0,.245],[.122,.136]].map(([x,y])=>project(x,y,.021));
 const caretCurve=new THREE.CurvePath();caretCurve.add(new THREE.LineCurve3(caret[0],caret[1]));caretCurve.add(new THREE.LineCurve3(caret[1],caret[2]));
 this.mouthTalkClosed.add(new THREE.Mesh(new THREE.TubeGeometry(caretCurve,24,.014,8,false),new THREE.MeshBasicMaterial({color:0x62402e,toneMapped:false})));
 this.mouthTalkOpen.visible=this.mouthTalkClosed.visible=false;
 this.mouthSmile=smile;
 this.mouthSmile.visible=false;this.happyUntil=0;this.happyFaceUntil=0;
 }
 celebrate(now=performance.now()){
  this.happyUntil=Math.max(this.happyUntil||0,now+15000);
  this.happyFaceUntil=Math.max(this.happyFaceUntil||0,now+2200);
 }
 updateMouth(now,pose,yawning=false){
  if(!this.mouthNeutral)return;
  this.mouthTalkOpen.visible=this.mouthTalkClosed.visible=false;
  const smiling=(now<(this.happyUntil||0)||this.chibiPresent)&&!this.crying&&!['rest','toilet','returnSleep','noWalk'].includes(pose)&&!(pose==='ride'&&this.walkReturning);
  if(this.mouthYawn)this.mouthYawn.visible=yawning;
  this.mouthSmile.visible=smiling&&!yawning;this.mouthNeutral.visible=!smiling&&!yawning;
 }
 makePictureBook(open=false){
 const g=new THREE.Group(),cover=0xbb794d,pages=0xf8e8c5;
 if(!open){this.box([.40,.49,.085],cover,V(0,0,0),g);this.box([.35,.44,.065],pages,V(.02,0,.025),g);this.box([.40,.49,.025],cover,V(0,0,.063),g);this.box([.16,.15,.012],0xd9c17a,V(0,.08,.079),g);return g;}
 for(const side of [-1,1]){
  const b=new THREE.Group();b.position.x=side*.185;b.rotation.y=side*.18;g.add(b);
  this.box([.37,.46,.038],cover,V(0,0,0),b);
  this.box([.34,.42,.036],pages,V(0,0,.035),b);
  const art=this.ball(.09,side<0?0x9ab6a2:0xe1b76a);art.scale.set(1,.8,.055);art.position.set(-.035,.07,.059);b.add(art);
  for(let y of [-.08,-.13])this.box([.19,.012,.008],0xbca87d,V(0,y,.059),b);
 }
 const flip=new THREE.Group();flip.name='Turning picture-book page';flip.position.set(0,0,.093);
 this.box([.32,.40,.009],pages,V(.16,0,0),flip);
 // A little picture on both sides of the turning leaf.
 for(const side of [-1,1]){
  const art=this.ball(.071,side>0?0x9ab6a2:0xe1b76a);art.scale.set(1,.78,.036);art.position.set(.145,.064,side*.008);flip.add(art);
  this.box([.16,.012,.006],0xbca87d,V(.16,-.09,side*.009),flip);
 }
 flip.visible=false;g.add(flip);g.userData.page=flip;return g;
 }
 animatePictureBook(book,elapsed){
 // Both open leaves have the paper side at +Z. A negative Y rotation
 // sends the free edge from +X toward +Z, then lands on the left page.
 const page=book?.userData.page;if(!page)return;
 const phase=((Math.max(0,elapsed)+100)%2050);
 const p=clamp((phase-530)/900,0,1);
 page.visible=p>0&&p<1;
 page.rotation.y=-Math.PI*smooth(p);
 }
 resetPictureBook(book){const page=book?.userData.page;if(page){page.rotation.y=0;page.visible=false;}
 }
 makeBedCover(){
 // A curved quilt over the body, with a raised hem and soft stitched channels.
 // Local -X is up when the baby lies on its side; leave the whole head uncovered.
 const group=new THREE.Group(),verts=[],indices=[],nx=36,ny=34;
 const point=(u,v)=>{
 // The baby lies on its right side: local -X is upwards. The quilt
 // extends beyond all three feet, bows over the uppermost foot and
 // folds down along the edges. Its neckline stops before the head.
 const z=(u-.5)*1.60,c=Math.max(0,Math.cos(Math.PI*(u-.5)));
 const top=.34-1.08*Math.pow(c,.25)-.012*Math.sin(v*Math.PI*9)*Math.sin(u*Math.PI);
 let x=top,y=-.06+(v-.12)/.88*1.12;
 if(v<.12){const f=v/.12;x=.12+(top-.12)*Math.sin(f*Math.PI/2);y=-.19+.13*(1-Math.cos(f*Math.PI/2));}
 return V(x,y,z)};

 for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){const p=point(i/nx,j/ny);verts.push(p.x,p.y,p.z);}
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+nx+1;indices.push(a,b,a+1,b,b+1,a+1);}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));geo.setIndex(indices);geo.computeVertexNormals();
 const material=this.mat(0xc4d6cf,.95);material.side=THREE.DoubleSide;const quilt=new THREE.Mesh(geo,material);quilt.name='Draped quilt surface';group.add(quilt);
 const edgeMat=this.mat(0xf2e9d6,.95),seamMat=this.mat(0xa7bdb4,.96);
 const stitch=(pts,r,mat)=>group.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),24,r,6,false),mat));
 for(let v of [0,1])stitch(Array.from({length:25},(_,i)=>point(i/24,v)),.018,edgeMat);
 for(let u of [0,1])stitch(Array.from({length:25},(_,i)=>point(u,i/24)),.015,edgeMat);
 for(let v of [.25,.5,.75])stitch(Array.from({length:25},(_,i)=>{const p=point(i/24,v);p.x-=.009;return p}),.008,seamMat);
 return group;
 }
 buildOutdoor(){
 this.box([26,.25,13],0xa6b98b,V(0,-.17,0),this.outside);
 this.box([26,.05,3.6],0xd7c4a3,V(0,-.018,.45),this.outside);
 this.box([31,.17,14],0x9bc6cf,V(0,-.23,-11),this.outside);
 // gentle, simple landscape, no distracting simulated waves.
 for(let i=0;i<7;i++){let h=this.ball(1, i%2===0?0xabc6aa:0x94b5ab);h.scale.set(3.8,1.6+i%3*.3,1.5);h.position.set(-11+i*3.5,.25,-7.9);this.outside.add(h);}
 for(let i=0;i<7;i++){let x=-10+i*3.3,z=-3.5+(i%2)*.4,h=1.7+(i%3)*.32;let tree=new THREE.Group();tree.position.set(x,0,z);let trunk=new THREE.Mesh(new THREE.CylinderGeometry(.13,.19,h,12),this.mat(0xb6926c));trunk.position.y=h/2;tree.add(trunk);
  for(let j=0;j<3;j++){const leaves=this.ball(.7, [0x79916e,0x94ab78,0xa8b985][(i+j)%3]);leaves.scale.set(.95,1.35,.85);leaves.position.set((j-1)*.32,h+.12+j*.20,0);tree.add(leaves)}this.outside.add(tree);}
 for(let i=0;i<24;i++){let x=-11+i*.94,z=2.9+(i%3)*.14;const leaf=this.ball(.11,i%3===0?0xe9ba6f:0x98ab79);leaf.scale.set(.8,1.4,.8);leaf.position.set(x,.1,z);this.outside.add(leaf);}
 }
 setNeeds(needs,nextDog,bradley=false){this.needs={...this.needs,...needs};this.bradleyRapunzel=bradley;this.nextDog=bradley?'ラプンツェル':nextDog||this.nextDog||'アルフ';}
 prepareDog(dog){
  dog.poseNodes={};dog.model.traverse(o=>{let n=o.name.replaceAll('.','');if(['FrontL_CTRL','FrontR_CTRL','BackL_CTRL','BackR_CTRL','Head_CTRL','Tail_CTRL','Torso_CTRL','EarL_CTRL','EarR_CTRL'].includes(n))dog.poseNodes[n]={o,q:o.quaternion.clone(),p:o.position.clone(),s:o.scale.clone()};});
  dog.dogEyes=[];dog.model.traverse(o=>{if(o.isMesh&&o.material?.name==='Eyes')dog.dogEyes.push({o,s:o.scale.clone()})});
  dog.sleepBlend=0;dog.sleepActive=false;dog.needStage=0;
 }
 restoreDog(dog){if(!dog?.sleepActive)return;for(let {o,q,p,s} of Object.values(dog.poseNodes||{})){o.quaternion.copy(q);o.position.copy(p);o.scale.copy(s)}for(let {o,s} of dog.dogEyes||[])o.scale.copy(s);dog.sleepActive=false;dog.sleepBlend=0;dog.clip=null;}
 sleepingPose(dog,blend){
  if(!dog.poseNodes)this.prepareDog(dog);
  if(!dog.sleepActive){dog.mixer.stopAllAction();dog.action=null;dog.clip=null;dog.sleepActive=true;}
  for(let {o,q,p,s} of Object.values(dog.poseNodes)){o.quaternion.copy(q);o.position.copy(p);o.scale.copy(s)}
  // Belly rests at floor level. Front paws stretch forward; hind paws tuck back.
  for(let name of ['FrontL_CTRL','FrontR_CTRL'])dog.poseNodes[name]?.o.rotateX(-1.33*blend);
  for(let name of ['BackL_CTRL','BackR_CTRL'])dog.poseNodes[name]?.o.rotateX(1.27*blend);
  if(dog.poseNodes.Head_CTRL){dog.poseNodes.Head_CTRL.o.rotateX(.48*blend);dog.poseNodes.Head_CTRL.o.position.y-=.30*blend};dog.poseNodes.Tail_CTRL?.o.rotateX(-.48*blend);
  for(let {o,s} of dog.dogEyes||[]){o.scale.copy(s);o.scale.y*=1-.93*blend;}
  dog.group.position.y=.022-.50*blend+.012*Math.sin(this.time*2.1)*blend;
 }
 dogEntranceDoorBusy(now){
  return !!(this.chibiLeaving||(this.chibiVisitId&&!this.chibiPresent)||this.guestLeaving||(this.guest&&now-this.guestStart<GUEST_ARRIVAL_MS));
 }
 updateDogEntranceDoor(now){
  if(!this.chibiDoor||this.dogEntranceDoorBusy(now))return;
  const alf=this.actors.alf;
  if(alf?.entry&&alf.entry.at!==null){
   this.chibiDoor.rotation.y=-1.35*smooth((now-alf.entry.at)/550);
  }else if(this.dogDoorCloseAt!==undefined){
   const f=smooth((now-this.dogDoorCloseAt)/530);this.chibiDoor.rotation.y=-1.35*(1-f);if(f>=1)delete this.dogDoorCloseAt;
  }
 }
 updateDogEntrance(dog,left,corner,right,tar,now,dt){
  if(!dog.entry){
   const x=left?-10.1:Math.max(10.1,((this.camW||12.35)/2+2.8-right.z*(1.45-tar.z))/Math.max(.55,right.x)+tar.x);
   dog.entry={at:null,route:left?[V(-4.05,.022,2.65),corner.clone()]:[corner.clone()],start:V(x,.022,left?2.65:1.45)};
   dog.group.position.copy(dog.entry.start);dog.group.rotation.y=left?Math.PI/2:-Math.PI/2;dog.sleepBlend=0;dog.group.visible=false;this.restoreDog(dog);
  }
  const e=dog.entry;
  if(e.at===null){
   if(left&&this.dogEntranceDoorBusy(now))return;
   e.at=now;
  }
  if(left&&this.view!=='wide')this.dogEntryCamera={target:V(-2.35,2.65,1.0),pos:V(3.8,9.42,15),span:14.4};
  if(left&&now-e.at<550){dog.group.visible=false;return;}
  dog.group.visible=true;this.restoreDog(dog);dog.group.position.y=.022;
  const goal=e.route[0],p=dog.group.position,dx=goal.x-p.x,dz=goal.z-p.z,d=Math.hypot(dx,dz);
  const step=Math.min(d,dt*4.8);
  if(d>0){p.x+=dx/d*step;p.z+=dz/d*step;const yaw=Math.atan2(dx,dz);p.y=.022;dog.group.rotation.y+=Math.atan2(Math.sin(yaw-dog.group.rotation.y),Math.cos(yaw-dog.group.rotation.y))*Math.min(1,dt*12);}
  this.setClip(dog,'Walk',.12);
  if(d<=step+.035){p.copy(goal);e.route.shift();}
  if(!e.route.length){dog.entry=null;if(left)this.dogDoorCloseAt=now;this.dogEntryCamera=null;}
 }
 updateRequestDog(now,dt=.033){
  const actualStage=needStage(this.needs?.walk||0),demandStage=this.bradleyRapunzel?Math.max(2,actualStage):actualStage,stage=(this.treasureShow||this.service||this.crying||this.toiletDoing||this.toiletDue)?Math.min(demandStage,2):demandStage,selected=this.actors[this.nextDog==='ラプンツェル'?'rapunzel':'alf'];
  this.dogEntryCamera=null;
  for(let dog of [this.actors.alf,this.actors.rapunzel]){
   if(!dog)continue;if(!dog.poseNodes)this.prepareDog(dog);
   const visible=stage>0&&dog===selected;
   if(!visible){if(dog.entry&&dog.name==='alf'&&dog.entry.at!==null)this.dogDoorCloseAt=now;dog.entry=null;dog.group.visible=false;if(dog.shadow)dog.shadow.visible=false;this.restoreDog(dog);dog.needStage=0;continue}
   const left=dog.name==='alf',b=this.babyBase||this.baby.home,cam=this.camera?.position||V(6,8.6,14),tar=this.target||V(0,1.8,.35),right=V(cam.z-tar.z,0,-(cam.x-tar.x)).normalize();
   // A sleeping dog has its own fixed resting spot. Baby/camera motion
   // must never swap the sleeping dog's side or slide it across the floor.
   const corner=V(left?-4.45:4.45,.022,1.45);
   let best=null,score=-Infinity;
   for(let i=0;i<24;i++){const a=i*Math.PI/12,candidate=V(clamp(b.x+4.55*Math.cos(a),-4.55,4.55),.022,clamp(b.z+4.55*Math.sin(a),-1.1,2.45));
    const d=Math.hypot(candidate.x-b.x,candidate.z-b.z),side=(candidate.x-b.x)*right.x+(candidate.z-b.z)*right.z;
    const friend=this.bradleyRapunzel&&this.guest?.id==='bradley'&&actualStage<3?this.guest.group.position:null;const rank=Math.min(Math.abs(side),4.35)*5-Math.abs(d-4.30)*1.1+(left?-side:side)*.14-Math.max(0,candidate.z-b.z)*.5+(friend?-1.7*Math.abs(Math.hypot(candidate.x-friend.x,candidate.z-friend.z)-2.8):0);
    if(d>=3.05&&rank>score){best=candidate;score=rank;}
   }
   const near=stage===3?V(clamp(b.x+(left?-2.10:2.10),-4.65,4.65),.022,clamp(b.z+.35,-1.25,2.1)):best||corner;
   let goal=stage===1?corner:near;dog.goalPosition=goal.clone();
   if(dog.entry||!dog.needStage){
    dog.needStage=stage;this.updateDogEntrance(dog,left,corner,right,tar,now,dt);if(dog.shadow)dog.shadow.visible=dog.group.visible;
    if(dog.entry)continue;
   }
   dog.group.visible=true;if(dog.shadow)dog.shadow.visible=true;dog.needStage=stage;
   const dx=goal.x-dog.group.position.x,dz=goal.z-dog.group.position.z,dist=Math.hypot(dx,dz);
   // When the demand changes, rise before moving; only lie down once
   // the resting spot has been reached. The pose never travels in X/Z.
   const shouldSleep=stage===1&&dist<=.035;
   dog.sleepBlend=lerp(dog.sleepBlend||0,shouldSleep?1:0,.12);
   if(dog.sleepBlend>.022||shouldSleep){this.sleepingPose(dog,dog.sleepBlend);dog.group.rotation.y=lerp(dog.group.rotation.y,left?.20:-.25,.11)}
   else{
    this.restoreDog(dog);dog.group.position.y=.022;
    const speed=.061;if(dist>.035){let f=Math.min(speed/dist,1);dog.group.position.x+=dx*f;dog.group.position.z+=dz*f;}
    const target=this.bradleyRapunzel&&this.guest?.id==='bradley'&&actualStage<3?this.guest.group.position:b;const desired=dist>.10?Math.atan2(dx,dz):Math.atan2(target.x-dog.group.position.x,target.z-dog.group.position.z);
    let delta=Math.atan2(Math.sin(desired-dog.group.rotation.y),Math.cos(desired-dog.group.rotation.y));dog.group.rotation.y+=delta*.10;
    this.setClip(dog,dist>.10?'Walk':dog.reactionUntil>now?'Happy':'Idle');
   }
  }
  this.dogEntering=!!selected?.entry;return {stage:this.dogEntering?Math.min(stage,2):stage,dog:selected};
 }
 setTextureQuality(mode){applyPlush(this,mode);}
 setView(view){if(!['close','wide','baby','room'].includes(view))return;this.roomGesture?.clear();if(view==='room'&&this.view!=='room')this.roomView=freshRoomView();this.view=view;this.pointer=null;}
 changeRoom(from,to,factor){if(!this.manualRoomActive)return;const r=this.renderer.domElement.getBoundingClientRect();if(r.width>0&&r.height>0)this.roomView=changeRoomView(this.roomView||freshRoomView(),this.camera.aspect||1,r,from,to,factor);}
 resize(){
 if(!this.renderer)return;const w=Math.max(1,this.el.clientWidth),h=Math.max(1,this.el.clientHeight);this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.updateCamera(true);
 }
 updateCamera(immediate=false){
 const aspect=this.camera.aspect||1;let pos,target,span,minHeight;const care=careShot(this);const manual=!this.service&&!this.bath&&!this.treasureShow&&!this.toiletDoing?manualShot(this):null;let roomActive=false;
 if(this.mode==='walk'){pos=V(4,7.7,15);target=V(0,1.65,.35);span=12.6;}
 else if(this.treasureCamera){({pos,target,span}=this.treasureCamera);}
 else if(this.chibiCamera&&this.chibiVisitId&&!this.chibiPresent){({pos,target,span}=this.chibiCamera);}
 else if(care){({pos,target,span,minHeight}=care);}
 else if(this.bathCamera){({pos,target,span}=this.bathCamera);}
 else if(this.chibiCamera){({pos,target,span}=this.chibiCamera);}
 else if(this.dogEntryCamera){({pos,target,span}=this.dogEntryCamera);}
 else if(manual){({pos,target,span,minHeight}=manual);roomActive=this.view==='room';}
 else if(this.view==='wide'){pos=V(11,15.5,17);target=V(0,2.65,-.10);span=20.0;}
 else{pos=V(6,9.42,14);target=V(0,2.62,.35);span=12.35;}
 if(this.manualRoomActive&&!roomActive)this.roomGesture?.clear();this.manualRoomActive=roomActive;
 const height=Math.max(span/aspect,minHeight??(this.mode==='walk'?6.7:this.view==='wide'?14.8:(this.treasureCamera||this.bathCamera||this.chibiCamera?7.0:10.8))),width=height*aspect;
 // portrait: keep actors large, but wide mode still shows the room.
 const v=immediate?1:.13;this.camera.position.lerp(pos,v);if(!this.target)this.target=target.clone();this.target.lerp(target,v);this.camera.lookAt(this.target);
 this.camW=lerp(this.camW||width,width,v);this.camH=lerp(this.camH||height,height,v);this.camera.left=-this.camW/2;this.camera.right=this.camW/2;this.camera.top=this.camH/2;this.camera.bottom=-this.camH/2;this.camera.updateProjectionMatrix();
 }
 // The real Labrador tail rig has its Y axis upright. Use its neutral
 // quaternion each frame, so the special wag never accumulates rotation.
 updateBradleyTail(now){
  const dog=this.actors.rapunzel;if(!dog)return;
  if(!dog.poseNodes)this.prepareDog(dog);
  const tail=dog.poseNodes.Tail_CTRL;if(!tail)return;
  const paired=this.guest?.id==='bradley'&&!!this.guest.group.visible&&!this.guestLeaving;
  const together=dog.group.visible&&(this.mode==='walk'?this.bradleyWalking&&this.walkActor===dog:paired);
  if(together){
   const phase=now/1000*2*Math.PI*3.1;
   tail.o.quaternion.copy(tail.q);if(dog.sleepActive)tail.o.rotateX(-.48*dog.sleepBlend);
   tail.o.rotateY(.88*Math.sin(phase));tail.o.rotateX(.085*Math.sin(phase*2+.4));
   dog.bradleyTailActive=true;
  }else if(dog.bradleyTailActive){
   tail.o.quaternion.copy(tail.q);if(dog.sleepActive)tail.o.rotateX(-.48*dog.sleepBlend);
   dog.bradleyTailActive=false;
  }
 }
 dogReact(name){const o=this.actors[name];if(o&&o.group.visible&&o.needStage!==1){o.reactionUntil=performance.now()+2300;this.setClip(o,'Happy');}}
 startWalk(dog,withBradley=false){
 if(!this.active)return;this.mode='walk';this.pose='idle';if(this.tearGroup)this.tearGroup.visible=false;this.walkStart=performance.now();this.walkReturning=false;this.walkActor=this.actors[dog==='アルフ'?'alf':'rapunzel'];this.walkActor.entry=null;this.dogEntering=false;this.dogEntryCamera=null;delete this.dogDoorCloseAt;if(this.chibiDoor)this.chibiDoor.rotation.y=0;this.restoreDog(this.walkActor);this.walkActor.group.visible=true;this.waitingDog=null;this.mountStart=null;this.home.visible=false;this.outside.visible=true;this.outside.add(this.walkActor.group);
 this.walkEdge=Math.max(10.5,Math.max(12.6,6.7*(this.camera.aspect||1))/.95/2+3.1);this.walkActor.group.position.set(-this.walkEdge,.02,.45);this.walkActor.group.rotation.y=Math.PI/2;this.setClip(this.walkActor,'Walk',0);
 let a=this.walkActor.model.getObjectByName('Baby_RideAnchor');if(a)a.add(this.baby.group);else this.walkActor.group.add(this.baby.group);
 this.baby.group.position.set(0,0,0);this.baby.group.rotation.set(.29,0,0);this.baby.group.position.y=.01;this.baby.group.scale.setScalar(1);this.sandwich.visible=this.toy.visible=this.blanket.visible=false;
 this.startChibiWalk?.(performance.now());if(withBradley)this.startBradleyWalk?.();this.updateBaby(performance.now(),true);this.updateCamera(true);
 }
 endWalk(){if(!this.active||this.mode!=='walk')return;const a=this.walkActor;this.home.add(this.baby.group,a.group);for(const o of [a,this.baby]){o.group.position.copy(o.home);o.group.rotation.set(0,o.yaw,0);o.group.scale.setScalar(1)}
 this.setClip(a,'Idle',0);a.group.visible=false;a.entry=null;a.needStage=0;if(a.shadow)a.shadow.visible=false;this.outside.visible=false;this.home.visible=true;this.mode='home';this.endChibiWalk?.(performance.now());this.endBradleyWalk?.();this.walkActor=null;this.waitingDog=null;this.mountStart=null;if(this.babyBase)this.babyBase.copy(this.baby.home);this.goalKey='';this.pose='returnSleep';this.poseStart=performance.now();this.poseDuration=1600;this.updateBaby(this.poseStart);this.updateCamera(true);
 }
 updateBaby(now,riding=false){
 if(!this.baby)return;let elapsed=now-this.poseStart,pose=riding?'ride':elapsed<this.poseDuration?this.pose:'idle',t=this.time,progress=pose==='rest'?napProgress(elapsed):clamp(elapsed/Math.max(1,this.poseDuration),0,1),ease=smooth(progress*5)*smooth((1-progress)*5);
 let root=this.baby.group,torso=this.torso,head=this.head;
 if(torso){torso.scale.set(1+.008*Math.sin(t*2.3),1-.012*Math.sin(t*2.3),1+.008*Math.sin(t*2.3));torso.rotation.z=0;torso.rotation.x=0;}
 let headX=0,headY=0,headZ=.035*Math.sin(t*1.1),reach=0,shut=false;
 if(!riding){root.position.copy(this.babyBase||this.baby.home);root.rotation.set(0,this.babyYaw??this.baby.yaw,0);}
 this.sandwich.visible=pose==='feed'&&progress>.08&&progress<.84;this.toy.visible=pose==='play'&&!this.service?.chibiPlay;this.blanket.visible=pose==='rest'&&progress>.28&&progress<.96&&!this.service?.blanketPicked;
 if(this.bedPillow){this.bedPillow.scale.y=1;this.bedPillow.position.y=.39;}
 if(pose==='noWalk'){
 const wave=Math.sin(progress*Math.PI*6);headY=.62*wave*ease;headZ=.10*wave*ease;headX=-.10*ease;
 root.rotation.y=(this.babyYaw??this.baby.yaw)+.12*wave*ease;root.rotation.z=.075*Math.sin(progress*Math.PI*6)*ease;root.position.z-=.11*ease;
 shut=Math.abs(wave)>.78;
 }
 if(pose==='pet'){headZ=.17*Math.sin(t*8)*ease;headX=.10*ease;shut=true;root.position.y+=.12*Math.abs(Math.sin(t*6))*ease}
 if(pose==='feed'){reach=ease;headX=.14+.06*Math.sin(t*12)*ease;shut=Math.sin(t*9)>.65;this.sandwich.scale.setScalar(1-.55*smooth((progress-.18)/.66));this.sandwich.position.set(0,1.03+.16*Math.sin(t*6),.67)}
 if(pose==='play'){
  if(this.service?.chibiPlay){const f=chibiPlayFrame(elapsed);reach=f.push;headX=.10+.23*f.push;headY=.20+.10*f.travel;root.rotation.x=.16*f.push;root.position.y+=.015*Math.sin(t*6);headZ=.045*Math.sin(t*4);}
  else{reach=ease*.95;root.position.y+=.43*Math.abs(Math.sin(t*7))*ease;root.rotation.z=.09*Math.sin(t*7)*ease;headZ=.10*Math.sin(t*7);this.toy.position.y=.25+.55*Math.abs(Math.sin(t*7+1));}
 }
 if(pose==='toilet'){
  const effort=smooth(progress*5)*smooth((1-progress)*5);
  headX=.20*effort;headZ=.055*Math.sin(t*15)*effort;shut=effort>.25;
  root.position.y-=.11*effort;root.rotation.x=.12*effort;
  if(torso)torso.scale.y=.94-.035*effort;
 }
 if(pose==='rest'){
  const lie=smooth(progress/.24)*smooth((1-progress)/.14),yaw=this.babyYaw??this.baby.yaw;
  if(this.bedPillow){this.bedPillow.scale.y=lerp(1,.42,lie);this.bedPillow.position.y=lerp(.39,.30,lie);}
  const dream=dreamMotion(this.service?.napDreams,elapsed);headX=.035+.065*smooth((progress-.28)/.35)+dream.x;headY=dream.y;headZ=.025*Math.sin(t*1.7)*lie+dream.z;
  root.rotation.set(0,yaw,0);root.rotateZ(-Math.PI/2*lie);root.rotateY(dream.roll);
  root.position.x-=Math.cos(yaw)*1.02*lie;root.position.z+=Math.sin(yaw)*1.02*lie;
  root.position.y=lerp(root.position.y,.92,lie)+.015*Math.sin(t*2.1)*lie;
  if(torso)torso.scale.y=1;
 }
 if(pose==='returnSleep'){shut=true;headX=.24;headZ=.14;root.rotation.x=.13;}

 if(pose==='book'){headX=.20+.05*Math.sin(t*2.7);headZ=.06*Math.sin(t*2);reach=.12*Math.max(0,Math.sin(t*2.5));}
 if(pose==='chat'){headZ=.13*Math.sin(t*4)*ease;headX=.06*Math.sin(t*4)*ease;}
 if(pose==='idle'){
  const n=this.needs||{},pet=needStage(n.pet||0);
  if(this.babyIntent==='window'&&!this.walkingBaby){headX=-.20;headZ=.025*Math.sin(t*1.2)}
  if(this.babyIntent==='sleepWander'){headX=.17+.05*Math.sin(t*3)}
  if(this.seated){headX=.16;root.rotation.x=-.09;if(torso)torso.scale.y=.91;
   if(this.crying){headY=.16*Math.sin(t*12);headZ=.12*Math.sin(t*13);headX=.21+.09*Math.sin(t*10);shut=true;root.position.y+=.045*Math.abs(Math.sin(t*12))}
  }
  if(this.bookReaching){reach=.84+.15*Math.sin(t*5.8);headX=-.28;headZ=.07*Math.sin(t*3);}
  if(this.crying&&!this.seated){headY=.13*Math.sin(t*12);headZ=.10*Math.sin(t*11);headX=.15;shut=true;root.position.y+=.03*Math.abs(Math.sin(t*11));}
  if(pet&&!this.seated&&!this.walkingBaby&&!this.bookReaching&&!this.crying){const f=Math.max(0,Math.sin(t*1.75)-.05);reach=(.24+clamp((n.pet-20)/80,0,1)*.7)*f;headZ+=.06*Math.sin(t*2.5)}
  if(this.walkingBaby){root.position.y+=.055*Math.abs(Math.sin(t*10));root.rotation.z=.045*Math.sin(t*9);}
 }
 if(pose==='ride'){
  const asleep=this.mode==='walk'&&this.walkReturning;
  shut=asleep;
  if(asleep){
   // On the way home the baby sits sideways against the dog's back,
   // with its closed eyes visible from the actual camera direction.
   const toward=this.camera.getWorldDirection(V()).negate();
   const parentQ=root.parent.getWorldQuaternion(new THREE.Quaternion());
   const local=toward.applyQuaternion(parentQ.invert());
   const yaw=Math.atan2(local.x,local.z);
   // Lie almost horizontally along the dog's spine. Move the pivot around
   // the baby's middle, not its feet, so its body rests on the back.
   // The small sideways overhang and sway convey total relaxation.
   root.rotation.set(.04,yaw,-1.43+.055*Math.sin(t*2.1),'YXZ');
   const up=V(0,1,0).applyQuaternion(root.quaternion);
   const nearSide=V(local.x,0,local.z).normalize();
   root.position.set(0,.56,0).addScaledVector(nearSide,.26+.035*Math.sin(t*2.3)).addScaledVector(up,-.94);
   headX=.08+.015*Math.sin(t*2.0);headY=.015;headZ=.07;
  }else{
   headX=-.06+.075*Math.sin(t*2.8);
   headY=.47*Math.sin(t*2.35)+.12*Math.sin(t*5.1);
   headZ=.075*Math.sin(t*3.4);
   root.rotation.set(.18,0,0,'YXZ');root.position.set(0,.01,0);
  }
  if(torso)torso.scale.y=.96;
 }
 const sleepyStage=pose==='idle'&&!riding&&!this.service&&!this.treasureShow&&!this.crying&&['sleepWander','sleepSeat'].includes(this.babyIntent)?needStage(this.needs?.rest||0):0;
 if(sleepyStage>=1&&sleepyStage<=2){if(this.drowsyStage!==sleepyStage)this.drowsySince=now;this.drowsyStage=sleepyStage;}else{this.drowsyStage=0;this.drowsySince=now;}
 const sleepy=drowsyExpression(this.drowsyStage,now-(this.drowsySince??now));
 headX+=sleepy.tilt;
 if(sleepy.yawn>.16){headZ*=1-sleepy.yawn*.8;if(torso)torso.scale.y*=1+.04*sleepy.yawn;}
 this.updateMouth(now,pose,sleepy.yawn>.30);
 if(head){head.quaternion.copy(this.headRest);head.rotateX(headX);head.rotateY(headY);head.rotateZ(headZ)}
 for(let i=0;i<this.arms.length;i++){let a=this.arms[i];a.matrixAutoUpdate=true;a.quaternion.copy(this.armRest[i]);const s=reach>.001?Math.max(.0001,reach):.0001;a.scale.setScalar(s);if(this.bookReaching){const sign=i===0?1:-1;a.rotateY(sign*.55);a.rotateZ(-sign*(1.03+.12*Math.sin(t*5.8)));a.rotateX(-.25);}
 if(pose==='feed')a.rotateY((i===0?1:-1)*.90);if(pose==='play'){if(this.service?.chibiPlay){a.rotateX(-.54);a.rotateY((i===0?1:-1)*.42);}else a.rotateZ((i===0?-1:1)*.45*Math.sin(t*8));}}
 const blink=shut||(this.seated&&!riding?(t%1.05)>.87:(t%5.2)>5.06);for(let e of this.eyes)e.scale.y=pose==='rest'?napEyeOpen(progress):blink?.09:sleepy.eyes;
 for(let i=0;i<this.feet.length;i++){let f=this.feet[i];f.quaternion.copy(this.footRest[i]);if(!riding&&this.walkingBaby)f.rotateX(.28*Math.sin(t*10+i*2*Math.PI/3));if(!riding&&this.seated&&pose!=='rest')f.rotateX(i===2?.35:-.39);}
 }
 updateWalk(now){
 const elapsed=Math.max(0,now-this.walkStart),dog=this.walkActor.group,edge=this.walkEdge||10.5;
 const {outward,away,returning}=WALK_TIMING;
 // Walk completely out of sight before turning. Let the landscape sit empty,
 // then re-enter from the same edge, carrying the soundly sleeping baby.
 if(elapsed<outward){
  dog.visible=true;dog.position.set(lerp(-edge,edge,elapsed/outward),.02,.45);dog.rotation.y=Math.PI/2;this.walkReturning=false;
 }else if(elapsed<outward+away){
  dog.visible=false;dog.position.set(edge,.02,.45);this.walkReturning=true;dog.rotation.y=-Math.PI/2;
 }else{
  dog.visible=true;dog.position.set(lerp(edge,-edge,clamp((elapsed-outward-away)/returning,0,1)),.02,.45);dog.rotation.y=-Math.PI/2;this.walkReturning=true;
 }
 this.updateBaby(now,true);this.updateChibiWalk?.(now);this.updateBradleyWalk?.(now);this.updateBradleyTail(now);this.updateBathSmell?.(now);
 }
 loop(){if(!this.active)return;this.raf=requestAnimationFrame(()=>this.loop());const now=performance.now();const dt=Math.min(.06,Math.max(0,(now-this.last)/1000));this.last=now;this.time+=dt;
 // 30fps cap reduces heat on phones; animation time remains consistent.
 if(now-this.frame<30)return;const elapsed=Math.min(.08,Math.max(.001,(now-(this.frame||now))/1000));this.frame=now;
 for(let m of this.mixers)m.update(elapsed);
 if(this.mode==='home')this.updateHome(now);
 else if(this.walkActor)this.updateWalk(now);
 this.updateCamera();try{this.renderer.render(this.scene,this.camera);this.onFrame?.()}catch(e){this.active=false;this.onError?.(e)}
 }
 screenPoint(actor){if(!this.active||!actor)return null;const o=this.actors[actor]||this.guest;if(!o||!o.group.visible)return null;let p=o.group.getWorldPosition(V());p.y+=actor==='baby'?1.45:actor==='lamp'||actor==='guest'||actor==='chibi'?1.15:2.1;p.project(this.camera);const r=this.el.getBoundingClientRect();return{x:(p.x*.5+.5)*r.width,y:(-.5*p.y+.5)*r.height};}
 walkDogPresent(){return this.mode==='home'&&['alf','rapunzel'].some(id=>this.actors[id]?.group.visible&&this.actors[id]?.needStage>0);}
 needPoint(kind){if(!this.active||!this.baby||this.mode!=='home')return null;const local={thought:V(0,2.08,0),food:V(0,.70,.52),rest:V(-.58,1.82,.12),play:V(.67,1.38,.18),pet:V(.50,.97,.55)}[kind];if(!local)return null;const p=this.baby.group.localToWorld(local).project(this.camera);const r=this.el.getBoundingClientRect();return{x:(p.x*.5+.5)*r.width,y:(-.5*p.y+.5)*r.height};}
 projectTarget(x,y){let r=this.renderer.domElement.getBoundingClientRect(),mouse=new THREE.Vector2((x-r.left)/r.width*2-1,-(y-r.top)/r.height*2+1);let ray=new THREE.Raycaster();ray.setFromCamera(mouse,this.camera);let objects=Object.values(this.actors).filter(o=>o.group.visible);
 let hits=ray.intersectObjects(objects.map(o=>o.group),true);if(hits.length){let node=hits[0].object;while(node){let o=objects.find(a=>a.group===node);if(o)return o.name;node=node.parent}}
 // Small targets are forgiving on mobile.
 let best=null,dist=Infinity;for(let name of ['baby','lamp','alf','rapunzel','chibi']){let p=this.screenPoint(name);if(!p)continue;let d=Math.hypot(p.x-(x-r.left),p.y-(y-r.top));if(d<Math.max(27,r.width*.07)&&d<dist){best=name;dist=d;}}return best;
 }
 bind(){
 const el=this.renderer.domElement;
 const trigger=(name,e)=>{if(name==='baby'||name==='lamp')this.onPet?.(name,e);else if(name==='alf'||name==='rapunzel'||name==='chibi'){if(name==='chibi'){this.onChibiBark?.();this.chibiBarkUntil=performance.now()+650;}else this.dogReact(name);this.onDog?.(name,e)}};
 this.roomGesture=bindRoomGesture(el,{active:()=>this.manualRoomActive&&this.view==='room'&&this.mode==='home',change:(a,b,f)=>this.changeRoom(a,b,f),tap:e=>{const name=this.projectTarget(e.clientX,e.clientY);if(name)trigger(name,e);}});
 el.addEventListener('pointerdown',e=>{if(this.roomGesture.down(e))return;if(this.mode!=='home')return;let name=this.projectTarget(e.clientX,e.clientY);if(!name)return;this.pointer={name,x:e.clientX,y:e.clientY,travel:0,reacted:false};try{el.setPointerCapture(e.pointerId)}catch(_){}});
 el.addEventListener('pointermove',e=>{if(this.roomGesture.move(e))return;if(!this.pointer)return;let p=this.pointer;p.travel+=Math.hypot(e.clientX-p.x,e.clientY-p.y);p.x=e.clientX;p.y=e.clientY;if(p.travel>8&&!p.reacted){p.reacted=true;trigger(p.name,e)}});
 el.addEventListener('pointerup',e=>{if(this.roomGesture.up(e))return;if(this.pointer&&!this.pointer.reacted)trigger(this.pointer.name,e);this.pointer=null;});
 el.addEventListener('pointercancel',e=>{this.roomGesture.up(e,true);this.pointer=null;});
 document.addEventListener('visibilitychange',()=>{this.last=performance.now();this.frame=this.last});
 }
}

Object.assign(CareScene.prototype,LivingMethods,ChibiMethods,BathMethods,ShowTreasureMethods,GuestMethods,GuestChatMethods);
