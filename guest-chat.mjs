import * as THREE from './vendor/three.module.js';
import {GUEST_ARRIVAL_MS} from './visitors.mjs?v=104';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),clamp=THREE.MathUtils.clamp;
const flat=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),turn=(a,b,f)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*clamp(f,0,1);
const smooth=p=>{p=clamp(p,0,1);return p*p*(3-2*p)};
const CHAT_SPOT=V(3.59,.045,-.99);
const GESTURES=['oneLeft','oneRight','both','spread','nod'];
export function nextChatTurn(previous,now,rng=Math.random){
 let options=GESTURES.filter(x=>x!==previous?.gesture);
 return {speaker:previous?.speaker==='lamp'?'guest':'lamp',gesture:options[Math.floor(rng()*options.length)],start:now,duration:1350+rng()*1350};
}
export function chatEnvelope(beat,now){
 if(!beat)return 0;let p=clamp((now-beat.start)/beat.duration,0,1);return smooth(p/.20)*smooth((1-p)/.24);
}
export const GuestChatMethods={
 resetLampChatPose(){
  const l=this.lamp;if(!l?.chatPoseActive)return;
  for(const {o,q,p,s} of Object.values(l.sitNodes||{})){o.position.copy(p);o.quaternion.copy(q);o.scale.copy(s);}
  l.chatPoseActive=false;l.clip=null;l.action=null;
 },
 interruptGuestChat(){
  const l=this.lamp,standing=!!this.guestChat&&flat(l.group.position,l.home)>.13;
  this.resetLampChatPose();this.guestChat=null;
  if(standing)this.restoreLampSit();return standing;
 },
 moveChatLamp(goal,now,dt){
  const l=this.lamp,p=l.group.position,dx=goal.x-p.x,dz=goal.z-p.z,d=Math.hypot(dx,dz);
  if(d<.055){p.copy(goal);return true;}
  this.resetLampChatPose();this.restoreLampSit();const step=Math.min(d,dt*2.05);p.x+=dx/d*step;p.z+=dz/d*step;p.y=.045;
  l.group.rotation.y=turn(l.group.rotation.y,Math.atan2(dx,dz),dt*10);this.setClip(l,'Walk',.12);return false;
 },
 applyLampChatPose(beat,now){
  const l=this.lamp;if(!l.sitNodes)this.prepareLampSit();
  if(!l.chatPoseActive){this.restoreLampSit();l.mixer.stopAllAction();l.clip=null;l.action=null;l.chatPoseActive=true;}
  const bones=l.sitNodes;for(const {o,q,p,s} of Object.values(bones)){o.position.copy(p);o.quaternion.copy(q);o.scale.copy(s);}
  l.group.updateWorldMatrix(true,true);const actorQ=l.group.getWorldQuaternion(new THREE.Quaternion()),env=chatEnvelope(beat,now),speaks=beat?.speaker==='lamp',t=now/1000;
  const aim=(name,child,dir,strength)=>{
   const b=bones[name]?.o,c=bones[child]?.o;if(!b||!c||strength<=0)return;
   b.parent.updateWorldMatrix(true,false);
   const desired=dir.clone().normalize().applyQuaternion(actorQ).applyQuaternion(b.parent.getWorldQuaternion(new THREE.Quaternion()).invert()).normalize();
   const curr=c.position.clone().normalize().applyQuaternion(b.quaternion);
   const q=new THREE.Quaternion().setFromUnitVectors(curr,desired).multiply(b.quaternion);
   b.quaternion.slerp(q,strength);b.updateWorldMatrix(true,true);
  };
  if(speaks&&beat.gesture!=='nod'){
   for(const side of ['L','R']){
    const sign=side==='L'?1:-1,active=beat.gesture==='both'||beat.gesture==='spread'||(beat.gesture==='oneLeft'&&side==='L')||(beat.gesture==='oneRight'&&side==='R');
    if(!active)continue;
    const spread=beat.gesture==='spread',wave=.10*Math.sin(t*8+sign);
    aim('Arm'+side,'Forearm'+side,V(sign*(spread?.85:.42),spread?-.09:-.24,.63),env);
    aim('Forearm'+side,'Hand'+side,V(sign*(spread?.75:.22),.52+wave,.65),env);
   }
  }
  const neck=bones.Lantern?.o;
  if(neck){const nod=(speaks&&beat.gesture==='nod'?.19:!speaks?.08:.045)*env*Math.sin(t*5);
   const axis=V(1,0,0).applyQuaternion(actorQ).applyQuaternion(neck.parent.getWorldQuaternion(new THREE.Quaternion()).invert()).normalize();
   neck.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(axis,nod));}
 },
 updateIdleGuestChat(now,dt){
  const l=this.lamp,a=this.guest;
  const present=!!a&&a.group.visible&&!this.guestLeaving&&now>=this.guestStart+GUEST_ARRIVAL_MS;
  let chat=this.guestChat;
  if(present&&!chat){chat=this.guestChat={phase:l.sitActive?'rise':'walk',at:now,beat:null};}
  if(!present&&!chat)return false;
  if(!present&&chat.phase!=='return'&&chat.phase!=='sit'){this.resetLampChatPose();chat.phase='return';chat.at=now;}
  if(present&&(chat.phase==='return'||chat.phase==='sit')){chat.phase='walk';chat.at=now;}
  l.group.visible=true;
  if(chat.phase==='rise'){
   const p=smooth((now-chat.at)/520);this.lampSitPose(1-p);
   if(p>=1){this.restoreLampSit();chat.phase='walk';chat.at=now;}
  }else if(chat.phase==='walk'){
   if(this.moveChatLamp(CHAT_SPOT,now,dt)){chat.phase='talk';chat.at=now;chat.beat=null;}
  }else if(chat.phase==='talk'&&present){
   l.group.rotation.y=turn(l.group.rotation.y,Math.atan2(a.group.position.x-l.group.position.x,a.group.position.z-l.group.position.z),dt*10);
   if(!chat.beat||now-chat.beat.start>=chat.beat.duration)chat.beat=nextChatTurn(chat.beat,now);
   this.applyLampChatPose(chat.beat,now);
  }else if(chat.phase==='return'){
   if(this.moveChatLamp(l.home,now,dt)){l.group.rotation.y=l.yaw;this.lampSitPose(0);chat.phase='sit';chat.at=now;}
  }else if(chat.phase==='sit'){
   this.lampSitPose(smooth((now-chat.at)/520));if(now-chat.at>=520){this.guestChat=null;}
  }
  return true;
 },
 applyGuestChatGesture(a,now){
  const c=this.guestChat;if(c?.phase!=='talk'||this.service||this.bath||this.treasureShow)return;
  const beat=c.beat,env=chatEnvelope(beat,now),t=now/1000;
  if(beat?.speaker==='guest'){
   if(beat.gesture==='nod'){a.body.rotation.x=.13*env*Math.sin(t*5);return;}
   for(let i=0;i<2;i++){
    if(beat.gesture==='both'||beat.gesture==='spread'||beat.gesture==='oneLeft'&&i===0||beat.gesture==='oneRight'&&i===1){
     const sign=i===0?-1:1;a.arms[i].rotation.x=-.70*env+.16*env*Math.sin(t*7+i);
     a.arms[i].rotation.z=sign*(beat.gesture==='spread'?.65:.20)*env;
    }
   }
   a.body.rotation.x=.035*env*Math.sin(t*4);
  }else{a.body.rotation.x=.075*env*Math.sin(t*5);}
 }
};
