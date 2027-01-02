import {CHIBI_PLAY_MS,chibiPlayFrame} from './chibi.mjs?v=118';
import {GUEST_ARRIVAL_MS} from './visitors.mjs?v=118';
import {NAP_TIMING} from './nap-timing.mjs?v=118';
import {makeTreasureGestures,GESTURE_MS,SHOW_TIMING} from './treasure-gestures.mjs?v=118';
import {installRigs,setDog,actionRig,petLamp} from './rigs.mjs?v=118';
import {needStage} from './state.mjs?v=118';
const $=id=>document.getElementById(id);
export class LegacyCareScene{
 constructor(el,hooks){this.el=el;this.hooks=hooks;this.mode='home';this.active=true;this.view='close';this.pose='idle';this.until=0;this.needs={};this.dog='アルフ';installRigs();
  $('guest')?.classList.add('hidden');this.sitting=$('homeDog').innerHTML;this.standing=$('walkDog').innerHTML;
  this.rider=$('riderRig').cloneNode(true);this.rider.id='homeRider';this.rider.classList.add('hidden','touchTarget');$('dogHome').append(this.rider);
  this.bind($('babyHit'),'baby');this.bind($('lampHit'),'lamp');this.bind(this.rider,'baby');$('lampHit').setAttribute('transform','translate(690 369)');
  const ns='http://www.w3.org/2000/svg';
  this.chibi2d=document.createElementNS(ns,'g');this.chibi2d.id='legacyChibi';this.chibi2d.setAttribute('class','hidden');this.chibi2d.innerHTML='<ellipse cx="0" cy="7" rx="38" ry="9" fill="#8f6e53" opacity=".18"/><image href="characters/chibi.png" x="-57" y="-110" width="114" height="114"/>';$('inside').append(this.chibi2d);
  this.smell=document.createElementNS(ns,'g');this.smell.setAttribute('class','legacySmell hidden');this.smell.innerHTML='<g stroke="#899360" stroke-width="5" stroke-linecap="round" fill="none"><path d="M80 40Q55 21 80 1T80 -39"/><path d="M122 32Q97 11 122 -9T122 -49"/><path d="M165 40Q140 21 165 1T165 -39"/></g>';$('babyHit').append(this.smell);
  this.bathBack=document.createElementNS(ns,'g');this.bathBack.setAttribute('class','hidden');this.bathBack.setAttribute('transform','translate(440 500)');this.bathBack.innerHTML='<ellipse rx="114" ry="43" fill="#acc9bf" stroke="#789e90" stroke-width="5"/><ellipse rx="95" ry="32" fill="#a5d7df"/>';$('inside').insertBefore(this.bathBack,$('babyHit'));
  this.bathFront=document.createElementNS(ns,'g');this.bathFront.setAttribute('class','hidden');this.bathFront.setAttribute('transform','translate(440 500)');this.bathFront.innerHTML='<path d="M-113 0 Q-104 62 -70 66 H70 Q104 62 113 0 Q0 75 -113 0Z" fill="#a7c4bb" stroke="#789e90" stroke-width="4"/><g class="legacyFoam hidden" fill="#fffbef" opacity=".9"><circle cx="-64" cy="-17" r="14"/><circle cx="-37" cy="-9" r="11"/><circle cx="-14" cy="-20" r="14"/><circle cx="15" cy="-4" r="12"/><circle cx="47" cy="-17" r="16"/><circle cx="73" cy="-10" r="10"/></g>';$('inside').append(this.bathFront);
  this.treasureBox=document.createElementNS(ns,'g');this.treasureBox.setAttribute('transform','translate(125 392)');this.treasureBox.innerHTML='<rect x="-24" y="-22" width="73" height="43" rx="5" fill="#b98e61" stroke="#96704e" stroke-width="3"/><rect x="-28" y="-30" width="82" height="13" rx="3" fill="#d4b18a"/><rect x="8" y="-20" width="12" height="14" rx="2" fill="#c7a76a"/>';$('inside').insertBefore(this.treasureBox,$('babyHit'));
  queueMicrotask(()=>hooks.onReady?.());}
 bind(el,name){if(!el)return;let down=false,x=0,y=0,reacted=false;el.addEventListener('pointerdown',e=>{if(this.mode==='walk')return;down=true;reacted=false;x=e.clientX;y=e.clientY;try{el.setPointerCapture(e.pointerId)}catch{}});el.addEventListener('pointermove',e=>{if(down&&!reacted&&Math.hypot(e.clientX-x,e.clientY-y)>8){reacted=true;this.hooks.onPet?.(name,e)}});el.addEventListener('pointerup',e=>{if(down&&!reacted)this.hooks.onPet?.(name,e);down=false});el.addEventListener('pointercancel',()=>down=false);el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();this.hooks.onPet?.(name,e)}})}
 setToilet({due=false,dirty=0}={}){
  this.toiletDue=due;this.toiletDirty=dirty;$('legacyPoop')?.classList.toggle('hidden',!dirty);
  if(due&&!this.toiletDoing&&this.mode==='home'&&performance.now()>=this.until){
   this.toiletDoing=true;this.hooks.onToiletStart?.();
   const baby=$('babyHit');baby.setAttribute('transform','translate(42 260) scale(.79)');baby.classList.add('toiletSquat');
   setTimeout(()=>{baby.classList.remove('toiletSquat');this.toiletDoing=false;this.toiletDue=false;this.hooks.onToilet?.()},1800);
  }
 }
 setBathDue(due){this.smell?.classList.toggle('hidden',!due||this.pose==='bath'&&this.bathWashed);}
 setNeeds(needs,dog,bradley=this.bradleyRapunzel||false){this.needs=needs;this.dog=dog;this.bradleyRapunzel=bradley;if(this.mode==='walk')return;if(this.toiletDoing||['bath','showTreasure'].includes(this.pose)&&performance.now()<this.until)return;const need=needStage(needs.walk||0),stage=bradley?Math.max(2,need):need,active=performance.now()<this.until&&['feed','play','rest','book','noWalk'].includes(this.pose),ride=need===3&&!active;const dh=$('dogHome');
  const arriving=stage>0&&(this.lastStage===0||this.lastStage===undefined||this.lastRequestDog!==dog);
  this.lastRequestDog=dog;
  if(!stage){this.dogEntering=false;this.dogEntryUntil=0;dh.classList.remove('legacyAlfEnter','legacyRapunzelEnter');$('legacyDoor')?.classList.remove('legacyDoorOpen');}
  if(arriving){this.dogEntering=true;this.dogEntryUntil=performance.now()+2100;dh.classList.remove('legacyAlfEnter','legacyRapunzelEnter');void dh.getBoundingClientRect();dh.classList.add(dog==='アルフ'?'legacyAlfEnter':'legacyRapunzelEnter');if(dog==='アルフ')$('legacyDoor')?.classList.add('legacyDoorOpen');}
  if(this.dogEntering&&performance.now()>=this.dogEntryUntil){this.dogEntering=false;dh.classList.remove('legacyAlfEnter','legacyRapunzelEnter');$('legacyDoor')?.classList.remove('legacyDoorOpen');this.lastStage=-1;}
  const visualStage=this.dogEntering?2:stage;dh.classList.toggle('hidden',stage===0);for(let [i,c] of ['needSleep','needStand','needCarry'].entries())dh.classList.toggle(c,visualStage===i+1);
  dh.setAttribute('transform',stage===1?(dog==='アルフ'?'translate(60 420) scale(.72)':'translate(555 420) scale(.72)'):'translate(505 390) scale(.76)');
  if(this.lastStage!==visualStage){$('homeDog').innerHTML=visualStage===1?this.sitting:this.standing;this.lastStage=visualStage}
  setDog('homeDog',dog);$('homeDog').classList.toggle('bradleyWag',dog==='ラプンツェル'&&this.guestId==='bradley'&&!this.guestLeaving);if(stage>0)this.hooks.onCharacterAppeared?.(dog==='アルフ'?'alf':'rapunzel');this.rider.classList.toggle('hidden',!ride||this.dogEntering);$('babyHit').classList.toggle('hidden',ride&&!this.dogEntering);
 const baby=$('babyHit'),sleep=needStage(needs.rest||0),play=needStage(needs.play||0),book=needStage(needs.book||0),wantsBook=book>0&&(needs.book||0)>=Math.max(needs.rest||0,needs.play||0,needs.walk||0);
 let pos='translate(294 284)';if(this.pose==='rest'&&active)pos='translate(640 330) scale(.79)';else if(!active&&sleep&&needs.rest>=Math.max(needs.play||0,needs.walk||0))pos=sleep===1?'translate(585 315) scale(.84)':'translate(640 330) scale(.79)';else if(!active&&wantsBook)pos=book===1?'translate(110 320) scale(.79)':'translate(36 272) scale(.79)';else if(!active&&need>0)pos='translate(330 160) scale(.79)';else if(!active&&play)pos='translate(122 380) scale(.79)';
 baby.setAttribute('transform',pos);const wantsSleep=!active&&!wantsBook&&sleep>0&&sleep<3&&needs.rest>=Math.max(needs.play||0,needs.walk||0);baby.dataset.drowsy=wantsSleep?String(sleep):'0';baby.classList.toggle('crying',(sleep===3||wantsBook&&book===3)&&!active);baby.classList.toggle('bookReach',wantsBook&&book===2&&!active);this.hooks.onFrame?.()}
 celebrate(){const baby=$('babyHit');baby.classList.add('happyMouth');clearTimeout(this.smileTimer);this.smileTimer=setTimeout(()=>baby.classList.remove('happyMouth'),15000);}
 async showTreasure(item){
  $('babyHit').dataset.drowsy='0';
  if(this.mode!=='home'||this.toiletDoing)return false;
  this.pose='showTreasure';this.until=performance.now()+(item?19000:6000);
  const baby=$('babyHit');this.rider.classList.add('hidden');baby.classList.remove('hidden','crying','bookReach');
  const show=document.createElementNS('http://www.w3.org/2000/svg','image');show.setAttribute('width','84');show.setAttribute('height','84');show.setAttribute('x','155');show.setAttribute('y','150');show.setAttribute('class','legacyShowItem hidden');if(item)show.setAttribute('href',item[1]);baby.append(show);
  const mouth=document.createElementNS('http://www.w3.org/2000/svg','g');mouth.setAttribute('class','legacyTalkMouth hidden');mouth.innerHTML='<path class="talkTriangle" d="M130 132L143 153H117Z" fill="#62402e"/><path class="talkCaret" d="M116 151L130 135L144 151" fill="none" stroke="#62402e" stroke-width="3.5" stroke-linecap="round"/>';const rig=baby.querySelector('.rigBaby');if(rig)rig.append(mouth);else baby.append(mouth);
  baby.setAttribute('transform','translate(92 290)');
  setTimeout(()=>{if(item){show.classList.remove('hidden');baby.classList.add('legacyPresenting');baby.setAttribute('transform','translate(310 284)');}else{baby.setAttribute('transform','translate(270 284)');baby.classList.add('bathEscape');}},1800);
  setTimeout(()=>{if(item){baby.classList.remove('legacyPresenting');baby.classList.add('legacyShowing');mouth.classList.remove('hidden');this.hooks.onTreasureTalk?.(item);const sequence=makeTreasureGestures();sequence.forEach((gesture,i)=>setTimeout(()=>{baby.dataset.treasureGesture=gesture;},i*GESTURE_MS));}},3400);
  setTimeout(()=>{baby.classList.remove('legacyShowing','bathEscape');delete baby.dataset.treasureGesture;mouth.remove();if(item){baby.classList.add('legacyProud');}else baby.setAttribute('transform','translate(92 290)');},item?3400+SHOW_TIMING.talk:4300);
  if(item)setTimeout(()=>{baby.classList.remove('legacyProud');baby.setAttribute('transform','translate(92 290)');},3400+SHOW_TIMING.talk+SHOW_TIMING.proud);
  setTimeout(()=>{show.remove();baby.setAttribute('transform','translate(294 284)');this.pose='idle';this.hooks.onCareComplete?.('showTreasure');},item?3400+SHOW_TIMING.talk+SHOW_TIMING.proud+3300:5800);
  return true;
 }
 setChibiVisit(status){
  const g=this.chibi2d;if(!g)return;
  if(this.legacyChibiRally)return;
  if(status.phase==='away'){
   if(this.chibiVisitId&&!this.chibiLeaving){
    const id=this.chibiVisitId;this.chibiLeaving=true;g.classList.add('chibiLegacyExit');g.classList.remove('chibiLegacyBounce');
    setTimeout(()=>{g.classList.add('hidden');g.classList.remove('chibiLegacyExit');this.chibiLeaving=false;this.chibiVisitId=0;this.hooks.onChibiDeparted?.(id,Date.now());},1600);
   }return;
  }
  if(this.chibiVisitId!==status.id){this.chibiVisitId=status.id;g.classList.remove('chibiLegacyExit');}
  const e=status.elapsed;
  if(status.phase==='arriving'){
   g.classList.toggle('hidden',e>=1800&&e<3200);
   g.setAttribute('transform',e<1800?'translate(520 220) scale(.65)':'translate('+Math.max(560,950-(e-3200)*.2)+' 540)');
  }else{
   g.classList.remove('hidden');this.hooks.onCharacterAppeared?.('chibi');
   const a=e*.003;g.setAttribute('transform','translate('+(420+166*Math.cos(a))+' '+(528+34*Math.sin(a))+')');g.classList.add('chibiLegacyBounce');
  }
 }
 setGuestVisit(status){
  const g=$('guest');if(!g)return;
  $('homeDog')?.classList.toggle('bradleyWag',status.id==='bradley'&&status.phase!=='away'&&this.dog==='ラプンツェル');
  if(status.phase==='away'){if(this.guestId&&!this.guestLeaving&&performance.now()>=this.until){this.guestLeaving=performance.now();g.classList.add('guestExit');g.classList.remove('guestChatFriend');$('lampHit').classList.remove('guestChatLamp');$('lampHit').setAttribute('transform','translate(690 369)');setTimeout(()=>{if(this.guestLeaving){g.classList.add('hidden');g.classList.remove('guestExit');this.guestId=null;this.guestLeaving=0;}},1800);}return;}
  if(this.guestId!==status.id){this.guestId=status.id;this.guestLeaving=0;g.classList.remove('guestExit');const h=status.id==='amedee'?112:status.id==='ishikari'?99:96,w=h*.85;g.innerHTML='<image x="'+(-w/2)+'" y="'+(103-h)+'" width="'+w+'" height="'+h+'" preserveAspectRatio="xMidYMid meet" href="characters/'+status.id+'.png?v=118"/>';g.setAttribute('transform','translate(675 335)');}
  if(status.elapsed>=1300)g.classList.remove('hidden');
  if(status.phase==='visiting'&&this.mode==='home'&&performance.now()>=this.until){$('lampHit').setAttribute('transform','translate(740 345)');$('lampHit').classList.add('guestChatLamp');g.classList.add('guestChatFriend');}

 }
 beginLegacyChibiRally(){
  const baby=$('babyHit'),floor=$('legacyFloorBall'),ns='http://www.w3.org/2000/svg';
  const ball=document.createElementNS(ns,'image');ball.setAttribute('href',document.querySelector('[data-action="play"] img').src);
  ball.setAttribute('width','38');ball.setAttribute('height','36');ball.setAttribute('class','hidden');
  $('inside').append(ball);floor?.classList.add('hidden');baby.classList.add('chibiRally');
  const rally=this.legacyChibiRally={ball,start:performance.now()+1000};
  const update=now=>{
   if(this.legacyChibiRally!==rally)return;
   if(now<rally.start){requestAnimationFrame(update);return;}
   const elapsed=now-rally.start;if(elapsed>=CHIBI_PLAY_MS){ball.remove();floor?.classList.remove('hidden');baby.classList.remove('chibiRally','rallyPush');this.legacyChibiRally=null;return;}
   const f=chibiPlayFrame(elapsed),x=530+205*f.travel,y=548+8*f.travel;
   ball.classList.remove('hidden');ball.setAttribute('x',x-19);ball.setAttribute('y',y-18);ball.setAttribute('transform','rotate('+(-f.travel*205/18*180/Math.PI)+' '+x+' '+y+')');
   let dx,dy;if(f.phase==='orbit'){const angle=-Math.PI*.32+Math.PI*2.32*Math.min(1,Math.max(0,(f.t-1.80)/1.25));dx=65*Math.cos(angle);dy=24*Math.sin(angle);}
   else if(f.phase==='nudge'){dx=55;dy=10;}
   else if(f.phase==='back'||f.phase==='receive'){dx=Math.max(95,56+530-x);dy=-38;}
   else{dx=47+10*Math.sin(f.t*15);dy=-39+8*Math.sin(f.t*18);}
   this.chibi2d.classList.remove('hidden');this.chibi2d.setAttribute('transform','translate('+(x+dx)+' '+(y+dy+10)+')');
   baby.classList.toggle('rallyPush',f.push>.2);requestAnimationFrame(update);
  };
  requestAnimationFrame(update);
 }
 guestVisible(){return !!this.guestId&&!$('guest')?.classList.contains('hidden')}
 setView(){} 
 act(kind,helper=null){$('babyHit').dataset.drowsy='0';$('lampHit')?.classList.remove('guestChatLamp');$('guest')?.classList.remove('guestChatFriend');if(kind==='bath'){
  this.pose='bath';this.until=performance.now()+11500;this.bathWashed=false;
  const baby=$('babyHit'),lamp=$('lampHit'),foam=this.bathFront.querySelector('.legacyFoam');
  this.rider.classList.add('hidden');baby.classList.remove('hidden','crying','bookReach');$('dogHome').classList.add('hidden');
  const go=(o,pos)=>o.setAttribute('transform','translate('+pos+')');
  go(lamp,'920 380');
  setTimeout(()=>{this.bathBack.classList.remove('hidden');this.bathFront.classList.remove('hidden');go(lamp,'525 405');go(baby,'110 285');baby.classList.add('bathEscape')},1100);
  setTimeout(()=>{go(lamp,'240 390');go(baby,'175 300')},2100);
  setTimeout(()=>{go(lamp,'330 400');go(baby,'310 290');},3200);
  setTimeout(()=>{baby.classList.remove('bathEscape');go(baby,'330 272');go(lamp,'530 405');foam.classList.remove('hidden');lamp.classList.add('legacyScrub')},4400);
  setTimeout(()=>{this.bathWashed=true;this.setBathDue(false);foam.classList.add('hidden');lamp.classList.remove('legacyScrub');go(baby,'215 285');this.celebrate();},8200);
  setTimeout(()=>{this.bathBack.classList.add('hidden');this.bathFront.classList.add('hidden');go(lamp,'920 380');},9600);
  setTimeout(()=>{go(lamp,'690 369');this.pose='idle';this.hooks.onCareComplete?.('bath')},11500);return;
 }if(kind==='clean'){
  this.pose='clean';this.until=performance.now()+2500;const lamp=$('lampHit');lamp.setAttribute('transform','translate(90 405)');
  setTimeout(()=>{this.hooks.onCleaned?.();$('legacyPoop')?.classList.add('hidden');},1400);
  setTimeout(()=>{lamp.setAttribute('transform','translate(690 369)');this.hooks.onCareComplete?.('clean');},2500);return;
 }this.pose=kind;const chibiPlay=kind==='play'&&this.chibiVisitId&&!this.chibiLeaving&&this.chibi2d?.classList.contains('chibiLegacyBounce');this.until=performance.now()+({feed:4500,play:chibiPlay?CHIBI_PLAY_MS+1000:4200,rest:NAP_TIMING.total+1700,book:6500,pet:1800,lamp:1550,noWalk:1500}[kind]||1300);if(chibiPlay)this.beginLegacyChibiRally();
 if(kind==='lamp')petLamp();else if(['feed','play','rest','book'].includes(kind)){
  const lamp=helper&&this.guestId===helper?$('guest'):$('lampHit'),isGuest=lamp.id==='guest';lamp.setAttribute('transform',['play','book'].includes(kind)?'translate(100 385)':isGuest?'translate(1020 375)':'translate(920 375)');
  setTimeout(()=>{lamp.setAttribute('transform',isGuest?'translate(515 352)':'translate(535 401)');actionRig(kind);if(kind==='book')$('legacyReadBook')?.classList.remove('hidden');this.setNeeds(this.needs,this.dog)},1000);
  if(kind==='rest')setTimeout(()=>{if(this.pose==='rest'){lamp.setAttribute('transform',isGuest?'translate(455 344)':'translate(475 393)');}},2850);
  setTimeout(()=>{
   $('legacyReadBook')?.classList.add('hidden');
   if(isGuest&&kind==='book'){
    this.until=performance.now()+3000;const book=document.createElementNS('http://www.w3.org/2000/svg','g');
    book.setAttribute('transform','translate(-18 67)');book.innerHTML='<rect width="37" height="25" rx="3" fill="#89a18b" stroke="#6d765f" stroke-width="2"/><path d="M18 2V23" stroke="#f1e8c9" stroke-width="3"/>';lamp.append(book);
    lamp.setAttribute('transform','translate(100 335)');
    setTimeout(()=>{book.remove();lamp.setAttribute('transform','translate(675 335)');},1500);
    setTimeout(()=>{this.hooks.onCareComplete?.(kind)},3000);
   }else if(kind==='rest'){
    this.pose='idle';this.until=performance.now()+3700;
    const quilt=document.createElementNS('http://www.w3.org/2000/svg','g');quilt.setAttribute('transform',isGuest?'translate(-26 66)':'translate(35 94)');quilt.innerHTML='<rect width="54" height="28" rx="5" fill="#c4d6cf" stroke="#8cac9f" stroke-width="2"/><path d="M3 6H51M3 20H51" stroke="#e8e7d5" stroke-width="3"/>';
    lamp.setAttribute('transform',isGuest?'translate(515 352)':'translate(535 401)');lamp.append(quilt);
    setTimeout(()=>lamp.setAttribute('transform','translate(1020 375)'),450);
    setTimeout(()=>{quilt.remove();lamp.setAttribute('transform',isGuest?'translate(675 335)':'translate(690 369)');},2450);
    setTimeout(()=>this.hooks.onCareComplete?.(kind),3700);
   }else{lamp.setAttribute('transform',isGuest?'translate(675 335)':'translate(690 369)');this.hooks.onCareComplete?.(kind);}
  },this.until-performance.now());
 }else actionRig(kind);if(kind==='book')$('legacyReadBook')?.classList.remove('hidden');this.setNeeds(this.needs,this.dog)
 }
 startWalk(dog,withBradley=false){this.dogEntering=false;this.dogEntryUntil=0;$('dogHome').classList.remove('legacyAlfEnter','legacyRapunzelEnter');$('legacyDoor')?.classList.remove('legacyDoorOpen');this.mode='walk';$('inside').classList.add('hidden');$('outside').classList.remove('hidden');setDog('walkDog',dog);$('walkDog').classList.toggle('bradleyWag',withBradley&&dog==='ラプンツェル');this.hooks.onCharacterAppeared?.(dog==='アルフ'?'alf':'rapunzel');const wd=$('walkingDog');if(withBradley){const img=document.createElementNS('http://www.w3.org/2000/svg','image');img.setAttribute('href','characters/bradley.png');img.setAttribute('id','bradleyWalker');img.setAttribute('x','-60');img.setAttribute('y','122');img.setAttribute('width','106');img.setAttribute('height','106');img.setAttribute('class','bradleyWalker');wd.append(img);}wd.classList.remove('walking');void wd.getBoundingClientRect();wd.classList.add('walking','roundTrip');$('riderRig').classList.add('outbound');clearTimeout(this.walkTimer);this.walkTimer=setTimeout(()=>$('riderRig').classList.remove('outbound'),8800);}
 endWalk(){$('walkDog')?.classList.remove('bradleyWag');$('bradleyWalker')?.remove();this.mode='home';clearTimeout(this.walkTimer);$('riderRig').classList.remove('outbound');$('walkingDog').classList.remove('roundTrip');$('inside').classList.remove('hidden');$('outside').classList.add('hidden');this.act('pet');}
 screenPoint(name){const q=name==='baby'?($('babyHit').classList.contains('hidden')?this.rider:$('babyHit')):name==='lamp'?$('lampHit'):$('dogHome');if(!q)return null;let r=q.getBoundingClientRect(),s=$('scene').getBoundingClientRect();return{x:r.left-s.left+r.width*.5,y:r.top-s.top+r.height*.36};}
 walkDogPresent(){return this.mode==='home'&&!$('dogHome').classList.contains('hidden')&&this.lastStage>0;}
 needPoint(k){const p=this.screenPoint('baby');if(!p)return null;let d=({thought:[0,-24],food:[0,67],rest:[-24,-12],play:[30,-4],pet:[22,24]})[k]||[0,0];return{x:p.x+d[0],y:p.y+d[1]}}
}
