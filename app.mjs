import {toggleCameraView} from './room-camera.mjs?v=119';
import {bindNatureRadar,renderNatureRadar} from './nature-radar.mjs?v=119';
import {createPlayTracker} from './play-analytics.mjs?v=119';
import {arrivalCopy,createArrivalTracker,createNoticeQueue,noticeSeen,markNoticeSeen} from './arrival-notices.mjs?v=119';
import {exchangeTreasure} from './tickets.mjs?v=119';
import {redeemTicket} from './state.mjs?v=119';
import {bindTrade,renderTrade,closeTrade} from './trade-ui.mjs?v=119';
import {FRIENDS,guestStatus,guestHelper,bradleyWalkContext,bradleyFirstWalkAvailable,tryGuestVisit,tryFirstGuestVisit,GUEST_ARRIVAL_MS,GUEST_ROLL_MS} from './visitors.mjs?v=119';
import {fitRoomHeight} from './screen-fit.mjs?v=119';
import {musicboxPlayer} from './musicbox.mjs?v=119';
import {hungerCueSize,clampCueCenter,measureHungerRatio,thoughtCue,walkButtonAvailable} from './need-cue.mjs?v=119';
import {en,lang,t,natureName,dogName,treasureName,localizeDocument,changeLanguage} from './i18n.mjs?v=119';
import {CHARACTERS,meetCharacter} from './characters.mjs?v=119';
import {updateCharacterCount,renderCharacterBook,openCharacterBook,closeCharacterBook,bindCharacterBook} from './character-ui.mjs?v=119';
import {recordTreasureConversation,treasureToShow,careHeartDue,bathDue,finishBath,BATH_INTERVAL_MS,initial,normalize,advance,care,walk,nextWalkDog,refuseWalk,shouldRefuseCare,refuseCare,total,ITEMS,needStage,toiletReady,finishToilet,cleanToilet,advanceOffline,callChibi,tryFirstChibi,recordActivePlaySecond,chibiStatus,chibiUnlocked,chibiCallGate,recordChibiDeparture,CHIBI_COOLDOWN_MS,CHIBI_INTRO_MS,CHIBI_VISIT_MS} from './state.mjs?v=119';
import {CareScene,WALK_TIMING} from './scene3d.mjs?v=119';
import {LegacyCareScene} from './legacy-scene.mjs?v=119';
import {renderTreasureBook,openTreasureBook,closeTreasureBook,bindTreasureBook} from './treasure-ui.mjs?v=119';
const $=id=>document.getElementById(id), STORAGE='lighthouse-baby-care-v1';
const legacy=!$('stage3d');const QUALITY_KEY='lighthouse-baby-quality-v1';let quality='light';try{if(localStorage.getItem(QUALITY_KEY)==='high')quality='high'}catch(_){}const test=null,preview=false;
localizeDocument();
const legacyLink=document.querySelector('.gameFooter a');if(legacyLink){const q=new URLSearchParams(location.search);q.set('lang',lang);legacyLink.href='./?'+q.toString();}
const visitTutorialEnabled=true;
const playTracker=createPlayTracker({enabled:!preview,legacy});
const firstCare=()=>playTracker.firstCare();
let gameStarted=false,hasSave=false;
let state=initial(),saveAvailable=true,walking=false,careBusy=false,lastPet=0,lastRefused=0,ready=false,view='close',scene,activeCare=null,careUntil=0,lastAction=-Infinity,tick=0,shownTreasure=false,lampDozing=true,pendingHeartKind=null;
try{const raw=localStorage.getItem(STORAGE);if(raw){const p=JSON.parse(raw);if(p.version===1&&Number.isFinite(p.min)&&Array.isArray(p.history)&&p.bag){state=normalize(p);hasSave=true}}}catch(e){saveAvailable=false}
let missedOnReturn=0;
let hiddenSince=null;
function save(){if(!gameStarted)return;if(preview){$('saveNote').textContent=t('確認用・保存しません','Preview only · not saved');return}if(hiddenSince===null)state.lastTickAt=Date.now();try{localStorage.setItem(STORAGE,JSON.stringify(state));saveAvailable=true}catch(e){saveAvailable=false}$('saveNote').textContent=saveAvailable?t('自動保存','Autosaved'):t('この端末では保存できません','Cannot save on this device')}
function characterAppeared(id){
 if(!ready||document.hidden||!meetCharacter(state,id))return;
 updateCharacterCount(state);if($('characters').open)renderCharacterBook(state);save();
}
function recordVisibleCharacters(){
 if(!ready||document.hidden||legacy)return;
 for(const id of ['alf','rapunzel','chibi']){
  if(state.metCharacters.includes(id))continue;
  const actor=scene.actors[id];if(actor?.group.visible)characterAppeared(id);
 }
}
function announce(text){$('accessibleStatus').textContent=text}
const arrivalTracker=createArrivalTracker(),arrivalQueue=createNoticeQueue(id=>id==='care-nature'?7200:4800);
function queueNatureExplanation(){if(!noticeSeen(state,'care-nature'))arrivalQueue.push('care-nature',true);}
function natureExplanationAfterPet(){const expected=state;setTimeout(()=>{if(state===expected){queueNatureExplanation();updateArrivalNotices();}},1800);}
let activeArrivalNotice=null,pendingTreasureGuide=false,treasureGuideUntil=0;
const TREASURE_GUIDE='treasure-guide';
function queueTreasureGuide(){if(!noticeSeen(state,TREASURE_GUIDE))pendingTreasureGuide=true;}
function clearTreasureGuide(){pendingTreasureGuide=false;treasureGuideUntil=0;}
function updateArrivalNotices(){
 const notice=$('arrivalNotice');
 if(!notice||!ready)return;
 if(!walking&&!document.hidden){
  const guest=guestStatus(state),chibi=chibiStatus(state);
  const dogActive=needStage(state.needs.walk)>0||bradleyFirstWalkAvailable(state);
  if(!dogActive)arrivalQueue.discard('alf','rapunzel');
  const dogReady=dogActive&&scene?.walkDogPresent?.()&&!scene?.dogEntering?(nextWalkDog(state)==='アルフ'?'alf':'rapunzel'):null;
  const guestReady=guest.phase==='visiting'&&scene?.guestVisible?.()?{id:guest.id,key:guest.id+':'+guest.at}:null;
  const chibiReady=chibi.phase==='visiting'&&scene?.chibiVisitId===chibi.id&&(legacy?!!scene?.chibi2d&&!scene.chibi2d.classList.contains('hidden'):scene?.chibiPresent)?chibi.id:0;
  for(const id of arrivalTracker.sample({dogActive,dogReady,chibiReady,guestReady}))if(!noticeSeen(state,id))arrivalQueue.push(id);
 }
 const now=performance.now(),blocked=walking||document.hidden||!!document.querySelector('dialog[open]');
 const target=$('showTreasure');
 const canGuide=!blocked&&!careBusy&&target&&!target.disabled&&!target.classList.contains('hidden');
 // A walk reward book opens first. Guide the player in the room once it closes,
 // including existing saves whose next walk is not their first.
 if(treasureGuideUntil&&(!canGuide||now>=treasureGuideUntil))treasureGuideUntil=0;
 if(canGuide&&pendingTreasureGuide&&!noticeSeen(state,TREASURE_GUIDE)){
  pendingTreasureGuide=false;treasureGuideUntil=now+10000;
 }
 const guiding=treasureGuideUntil>now;
 target?.classList.toggle('treasureGuideTarget',guiding);
 const queued=arrivalQueue.tick(now,blocked||guiding);
 const id=guiding?TREASURE_GUIDE:queued;
 notice.classList.toggle('hidden',!id);
 notice.classList.toggle('treasureGuideNotice',guiding);
 if(id&&id!==activeArrivalNotice){
  const copy=arrivalCopy(id,lang);if(!copy)return;
  $('arrivalTitle').textContent=copy[0];$('arrivalDetail').textContent=copy[1];
  $('arrivalDetail').classList.toggle('hidden',!copy[1]);
  if(markNoticeSeen(state,id))save();
  notice.classList.remove('noticePop');void notice.offsetWidth;notice.classList.add('noticePop');
 }
 activeArrivalNotice=id;
}

function hearts(ev,who='baby'){const r=$('scene').getBoundingClientRect();const projected=scene?.screenPoint(who);const p=ev&&ev.target?.tagName==='CANVAS'?{x:ev.clientX-r.left,y:ev.clientY-r.top}:projected||{x:r.width*.48,y:r.height*.58};for(let i=0;i<3;i++){let h=document.createElement('span');h.className='heart';h.textContent=i===1?'♥':'♡';h.style.left=p.x+(i-1)*15+'px';h.style.top=p.y+'px';h.style.setProperty('--dx',(i-1)*24+'px');h.style.animationDelay=i*.07+'s';$('fx').append(h);setTimeout(()=>h.remove(),1600)}}
const adjective={'おはなしずき':'おはなしずきな','おでかけずき':'おでかけずきな','きれいずき':'きれいずきな','くいしんぼう':'くいしんぼうの','あまえんぼう':'あまえんぼうの','さみしがり':'さみしがりの','がんばりや':'がんばりやの','のんき':'のんきな','きまぐれ':'きまぐれな','わんぱく':'わんぱくな','せっかち':'せっかちな','うっかりや':'うっかりやの','てれや':'てれやの','むじゃき':'むじゃきな','おっとり':'おっとりした','ひかえめ':'ひかえめな','おとなしい':'おとなしい','やさしい':'やさしい','ゆうかん':'ゆうかんな'};
const cueEls=Array.from(document.querySelectorAll('[data-need]'));
const hungerSound=t('ぐー','Rumble…');const voices={food:[hungerSound,hungerSound,hungerSound]};
let hungerRatio=en?measureHungerRatio(cueEls[0],hungerSound):1;
if(en&&document.fonts?.ready)document.fonts.ready.then(()=>{hungerRatio=measureHungerRatio(cueEls[0],hungerSound);});
let lastCueFrame=0;
const thought=$('babyThought');
const thoughtIcons={play:document.querySelector('[data-action="play"] .actionIcon'),walk:$('walk')?.querySelector('.actionIcon'),book:document.querySelector('[data-action="book"] .actionIcon')};
let lastThought='';
function updateThought(room){
 if(!thought)return;
 const wish=ready&&!walking&&!careBusy?thoughtCue(state.needs,bradleyFirstWalkAvailable(state)):null;
 const pos=wish?scene?.needPoint('thought'):null;
 const visible=!!pos&&(!scene?.manualRoomActive||(pos.x>=-18&&pos.x<=room.width+18&&pos.y>=-18&&pos.y<=room.height+18));
 thought.classList.toggle('on',visible);
 if(!visible){lastThought='';thought.replaceChildren();return;}
 const key=wish.kind+':'+wish.icon;
 if(key!==lastThought){
  lastThought=key;thought.replaceChildren();
  if(wish.icon&&thoughtIcons[wish.kind])thought.append(thoughtIcons[wish.kind].cloneNode(true));
  thought.dataset.wish=wish.icon?wish.kind:'thinking';
 }
 thought.classList.toggle('urgent',wish.urgent);
 thought.classList.toggle('thinking',!wish.icon);
 const gap=thought.offsetWidth*.28;
 thought.style.left=clampCueCenter(pos.x+gap,thought.offsetWidth,room.width,7)+'px';
 thought.style.top=clampCueCenter(pos.y-thought.offsetHeight*.47,thought.offsetHeight,room.height,7)+'px';
}
function walkEnabled(){
 return walkButtonAvailable({ready,blocked:walking||careBusy||chibiStatus(state).phase==='arriving',dogPresent:scene?.walkDogPresent?.(),entering:scene?.dogEntering,demand:state.needs.walk,firstWalk:bradleyFirstWalkAvailable(state)});
}
function refreshWalkButton(){const button=$('walk');if(button)button.disabled=!walkEnabled();}

function setLampDozing(value){lampDozing=value;if(scene)scene.lampDozing=value;document.body.classList.toggle('lampDozing',value);if(!value)$('lampSleep')?.classList.remove('on');}
function wakeLamp(){if(lampDozing)setLampDozing(false)}

function updateCues(force=false){
 const now=performance.now();if(!force&&now-lastCueFrame<60)return;lastCueFrame=now;const s=$('scene').getBoundingClientRect();const sleep=$('lampSleep'),lp=lampDozing&&ready&&!walking?scene?.screenPoint('lamp'):null;if(sleep){sleep.classList.toggle('on',!!lp&&lp.x>0&&lp.x<s.width&&lp.y>0&&lp.y<s.height);if(lp){sleep.style.left=Math.min(s.width-sleep.offsetWidth-5,lp.x+18)+'px';sleep.style.top=(lp.y+5)+'px';}}
 for(const el of cueEls){const k=el.dataset.need,v=state.needs[k],stage=needStage(v),show=ready&&!walking&&stage>0&&!(activeCare===k&&now<careUntil);
 let pos=show?scene?.needPoint(k):null;if(scene?.manualRoomActive&&pos&&(pos.x<0||pos.x>s.width||pos.y<0||pos.y>s.height))pos=null;el.classList.toggle('on',!!pos);if(!pos)continue;
 let text=voices[k][stage-1];if(el.textContent!==text)el.textContent=text;
 const size=hungerCueSize(v,lang,hungerRatio);el.style.fontSize=size+'px';
 const xOffset=k==='rest'?-size*.7:k==='play'?size*.62:k==='pet'?size*.78:0;const yOffset=k==='rest'?-size*.6:k==='play'?-size*.5:k==='pet'?size*.56:0;el.style.left=clampCueCenter(pos.x+xOffset,el.offsetWidth,s.width)+'px';el.style.top=clampCueCenter(pos.y+yOffset,el.offsetHeight,s.height)+'px';
 }
 updateThought(s);
}
let barkContext=null,barkBuffer=null,barkLoading=null,babbleBuffers=[],babbleLoading=null,bgm=null,bgmEnabled=true;
const BGM_KEY='lighthouse-baby-bgm-v1';
try{bgmEnabled=localStorage.getItem(BGM_KEY)!=='off'}catch(_){}
function audioContext(){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;barkContext??=new AC();return barkContext;}
function unlockMusic(){if(!gameStarted||!bgmEnabled||document.hidden)return;try{const ctx=audioContext();if(!ctx)return;bgm??=musicboxPlayer({context:ctx});bgm.setEnabled(true);bgm.setVisible(!document.hidden);bgm.unlock();}catch(_){}}
const bgmToggles=[...document.querySelectorAll('[data-bgm-toggle]')];
for(const b of bgmToggles){b.checked=bgmEnabled;b.addEventListener('change',()=>{bgmEnabled=b.checked;for(const other of bgmToggles)other.checked=bgmEnabled;try{localStorage.setItem(BGM_KEY,bgmEnabled?'on':'off')}catch(_){}bgm?.setEnabled(bgmEnabled);if(bgmEnabled)unlockMusic();});}
document.addEventListener('visibilitychange',()=>{bgm?.setVisible(!document.hidden);if(!document.hidden&&bgmEnabled&&bgm)unlockMusic();});
window.addEventListener('pagehide',()=>bgm?.setVisible(false));
window.addEventListener('pageshow',()=>{if(bgmEnabled&&bgm&&!document.hidden)unlockMusic();});

function unlockBark(){try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;barkContext??=new AC();barkContext.resume().catch(()=>{});if(!barkLoading)barkLoading=fetch('chibi-bark.wav?v=119').then(x=>x.arrayBuffer()).then(x=>barkContext.decodeAudioData(x)).then(x=>barkBuffer=x).catch(()=>{});}catch(_){}}
function unlockBabble(){unlockBark();if(barkContext&&!babbleLoading)babbleLoading=Promise.all(['baby-babble.wav','baby-babble-2.wav','baby-babble-3.wav'].map(file=>fetch(file+'?v=119').then(r=>{if(!r.ok)throw Error('Voice loading failed');return r.arrayBuffer();}).then(b=>barkContext.decodeAudioData(b)).then(b=>{babbleBuffers.push(b);}).catch(()=>{}))).then(()=>{if(babbleBuffers.length===0)babbleLoading=null;});}
function babble(){if(!barkContext||!babbleBuffers.length||barkContext.state!=='running')return;try{const src=barkContext.createBufferSource(),gain=barkContext.createGain();src.buffer=babbleBuffers[Math.floor(Math.random()*babbleBuffers.length)];bgm?.setDucked(true);src.onended=()=>bgm?.setDucked(false);gain.gain.value=.12;src.connect(gain).connect(barkContext.destination);src.start();}catch(_){}}
function bark(){if(!barkContext||!barkBuffer||barkContext.state!=='running')return;try{const a=barkContext.createBufferSource(),gain=barkContext.createGain();a.buffer=barkBuffer;a.playbackRate.value=.94+Math.random()*.14;gain.gain.value=.20;a.connect(gain).connect(barkContext.destination);a.start();}catch(_){}}
const chibiButton=$('callChibi');let chibiRevealed=false,chibiIdleSince=null,chibiEverRevealed=!!state.chibiCalledAt;
function refreshChibi(){
 const status=chibiStatus(state);scene?.setChibiVisit?.(status);
 if(!chibiButton)return;
 const busy=!ready||document.hidden||walking||careBusy||!!scene?.chibiLeaving||!!scene?.guestLeaving||(activeCare&&performance.now()<careUntil);
 const gate=chibiCallGate(state,chibiIdleSince,Date.now(),busy||(visitTutorialEnabled&&!state.chibiCalledAt)),wasRevealed=chibiRevealed;
 chibiIdleSince=gate.idleSince;chibiRevealed=gate.revealed;
 if(!chibiUnlocked(state))chibiEverRevealed=false;
 else if(chibiRevealed||state.chibiCalledAt)chibiEverRevealed=true;
 const ongoing=status.phase!=='away'||!!scene?.chibiLeaving;
 chibiButton.closest('.chibiCall').classList.toggle('hidden',!chibiRevealed&&!ongoing);
 chibiButton.classList.toggle('hidden',!chibiRevealed);
 if(chibiRevealed&&!wasRevealed){chibiButton.classList.remove('chibiPop');void chibiButton.offsetWidth;chibiButton.classList.add('chibiPop');}
 if(!chibiRevealed)chibiButton.classList.remove('chibiPop');
 $('chibiHelp')?.classList.toggle('hidden',!chibiEverRevealed);
 chibiButton.disabled=!chibiRevealed||busy||status.cooldown>0;
 const note=$('chibiStatus');if(status.phase==='arriving')note.textContent=t('もうすぐ来るよ','On the way');
 else if(status.phase==='visiting')note.textContent=t('遊びに来てるよ','Visiting');
 else if(scene?.chibiLeaving)note.textContent=t('チビが帰るところ','Chibby is heading home');
 else note.textContent='';
 const blocked=!ready||walking||careBusy||status.phase==='arriving';$('language').disabled=walking||careBusy||status.phase==='arriving';
 for(const button of document.querySelectorAll('.actions button,#reset,.sceneTools button,#showTreasure'))button.disabled=blocked;
 if($('clean'))$('clean').disabled=blocked||!state.toilet.dirty; refreshWalkButton();
}
let lastGuestArrival=0;
function guestKnock(){
 try{const ac=audioContext();if(!ac||ac.state!=='running')return;for(let i=0;i<2;i++){const at=ac.currentTime+i*.24,o=ac.createOscillator(),g=ac.createGain();o.type='triangle';o.frequency.setValueAtTime(150,at);o.frequency.exponentialRampToValueAtTime(82,at+.09);g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(.11,at+.006);g.gain.exponentialRampToValueAtTime(.0001,at+.11);o.connect(g).connect(ac.destination);o.start(at);o.stop(at+.12);}}catch(_){}
}
function refreshGuest(){
 if(!ready)return;
 // A door knock or a friend already visiting wakes the lighthouse, even before the first care.
 const status=guestStatus(state);if(status.phase!=='away')wakeLamp();scene?.setGuestVisit?.(status);
 if(status.phase==='arriving'&&lastGuestArrival!==status.at){lastGuestArrival=status.at;announce(t('コンコン。お客さんが来たみたい。','Knock, knock. A visitor is at the door.'));guestKnock();}
 if(status.phase==='visiting'&&!walking&&scene?.guestVisible?.()){characterAppeared(status.id);}
}
function refresh({persist=true}={}){
 updateCharacterCount(state);$('title').textContent=en?natureName(state.nature)+' Lighthouse Baby':(adjective[state.nature]||state.nature+'な')+'灯台の赤ちゃん';$('treasureCount').textContent=total(state)+'/'+ITEMS.length;
 $('showTreasure')?.classList.toggle('hidden',total(state)===0);
 const nextDog=nextWalkDog(state);$('walk').setAttribute('aria-label',t('おさんぽ','Walk'));$('walk').title=t('おさんぽ','Walk');if(ready){scene.setToilet?.({due:toiletReady(state),dirty:state.toilet.dirty});scene.setBathDue?.(bathDue(state));scene.setNeeds(state.needs,nextDog,bradleyFirstWalkAvailable(state));}if($('clean'))$('clean').disabled=!ready||walking||careBusy||!state.toilet.dirty;
 refreshGuest();refreshChibi();renderTreasureBook(state);renderTrade();renderNatureRadar(state);updateCues(true);updateArrivalNotices();if(persist)save();
}
const duration={feed:3200,play:2800,rest:4300,pet:1800,lamp:1550};
function rejectCompetingCare(kind){
 if(!shouldRefuseCare(state,kind))return false;
 if(performance.now()-lastRefused>=1050||!lastRefused){lastRefused=performance.now();refuseCare(state,kind);activeCare=null;scene.act('noWalk');announce(t('赤ちゃんがイヤイヤした。','The baby wants something else.'));refresh();}
 return true;
}
function take(kind,ev){if(walking||careBusy||!ready||chibiStatus(state).phase==='arriving'||performance.now()-lastAction<420)return;lastAction=performance.now();wakeLamp();const need=kind==='feed'?'food':kind,old=state.nature,grateful=careHeartDue(state,need);if(rejectCompetingCare(need))return;firstCare();const helper=guestHelper(state,need);care(state,need,null,Date.now(),helper);activeCare=need;careBusy=['feed','play','rest','book'].includes(kind);careUntil=careBusy?Infinity:performance.now()+(duration[kind]||2000);if(careBusy){pendingHeartKind=grateful?kind:null;enableActions(false);}scene.act(kind,helper);if(kind==='pet'){scene.celebrate?.();if(grateful)hearts(null);natureExplanationAfterPet();}announce(old!==state.nature?t('赤ちゃんの性格が変わったみたい。','The baby’s personality seems to have changed.'):t('赤ちゃんがうれしそう。','The baby looks happy!'));refresh()}
function petLighthouse(ev){if(walking||careBusy||!ready||chibiStatus(state).phase==='arriving')return;wakeLamp();const old=state.nature;firstCare();care(state,'lampPet');scene.act('lamp');hearts(ev,'lamp');natureExplanationAfterPet();announce(old!==state.nature?t('赤ちゃんの性格が変わったみたい。','The baby’s personality seems to have changed.'):t('灯台さんも喜んでいるよ。','Mr. Lighthouse is happy, too!'));refresh()}
function enableActions(flag){if($('language'))$('language').disabled=!flag&&(walking||careBusy);for(let b of document.querySelectorAll('.actions button,#reset,.sceneTools button,#showTreasure'))b.disabled=!flag;if($('clean'))$('clean').disabled=!flag||!state.toilet.dirty;if(flag)refreshWalkButton();}
const hooks={
 quality,
 onToiletStart(){careBusy=true;enableActions(false);announce(t('赤ちゃんがトイレに行ったよ。','The baby is going to the toilet.'));},
 onToilet(){finishToilet(state);careBusy=false;enableActions(true);announce(t('赤ちゃんがうんちしたよ。','The baby has pooped.'));refresh();},
 onCleaned(){cleanToilet(state);refresh();},
 onCareComplete(kind){if(kind!=='showTreasure')scene.celebrate?.();if(pendingHeartKind===kind){pendingHeartKind=null;hearts(null);}if(kind==='clean')cleanToilet(state);if(kind==='bath'){finishBath(state);announce(t('おふろに入ってさっぱりしたよ。','All fresh and clean after a bath!'));}if(kind==='showTreasure'){if(shownTreasure)recordTreasureConversation(state);shownTreasure=false;announce(t('たからもののお話が終わったよ。','The baby finished telling you about the treasure.'));}careBusy=false;activeCare=null;careUntil=0;queueNatureExplanation();enableActions(true);refresh();},
 onChibiBark:bark,onTreasureTalk:babble,
 onChibiDeparted(id,at){if(recordChibiDeparture(state,id,at)){announce(t('チビが帰ったよ。5分後にまた呼べます。','Chibby went home. You can call again in five minutes.'));refresh();}},
 onReady(){ready=true;$('sceneLoading')?.classList.add('hidden');$('scenePoster')?.classList.add('hidden');enableActions(true);refresh();document.body.dataset.ready='true';scene.setTextureQuality?.(quality);if(test==='smile')scene.celebrate?.();if(missedOnReturn>0)announce(t('おかえり。赤ちゃんは留守の間もお世話を待っていたよ。','Welcome back! The baby was waiting for you while you were away.'));},
 onError(e){ready=false;careBusy=false;$('scenePoster')?.classList.remove('hidden');$('sceneLoading')?.classList.remove('hidden');document.querySelector('.sceneTools')?.classList.add('hidden');const msg=$('sceneLoading');if(msg){msg.textContent=t('このブラウザでは3Dのお部屋を表示できませんでした。','This browser could not display the 3D room.');const a=document.createElement('a');const q=new URLSearchParams(location.search);q.set('lang',lang);a.href='legacy.html?'+q.toString();a.textContent=t(' 2D互換版で遊ぶ',' Play in 2D mode');a.className='fallbackLink';msg.append(a)}enableActions(false);document.body.dataset.ready='error';},
 onPet(name,e){if(walking||careBusy||!ready||chibiStatus(state).phase==='arriving'||Date.now()-lastPet<550)return;lastPet=Date.now();if(name==='lamp')petLighthouse(e);else take('pet',e)},
 onDog(name,e){hearts(e,name);{const dog=name==='chibi'?'チビ':name==='alf'?'アルフ':'ラプンツェル';announce(en?dogName(dog)+' noticed you!':dog+'が反応したよ。')}},
 onCharacterAppeared:characterAppeared,
 onFrame(){updateCues();recordVisibleCharacters();refreshWalkButton();updateArrivalNotices();}
};
// Keep both encyclopedias above the fold while preserving the largest possible room.
let roomFitFrame=0,roomFitObserver;
function queueRoomFit(){
 if(!gameStarted||roomFitFrame)return;
 roomFitFrame=requestAnimationFrame(()=>{
  roomFitFrame=0;
  if(window.visualViewport&&Math.abs(window.visualViewport.scale-1)>.01)return;
  const book=document.querySelector('.book'), room=$('stage3d')||$('world'), row=document.querySelector('.bottomActions');
  if(!book||!room||!row)return;
  const vh=Math.min(window.innerHeight,window.visualViewport?.height||window.innerHeight);
  const padding=Math.max(8,parseFloat(getComputedStyle(book).paddingBottom)||0);
  const max=fitRoomHeight(room.getBoundingClientRect().height,row.getBoundingClientRect().bottom+window.scrollY,vh,padding);
  const value=max+'px';
  if(book.style.getPropertyValue('--room-fit-max')!==value)book.style.setProperty('--room-fit-max',value);
 });
}
function startRoomFit(){
 if(typeof ResizeObserver==='function'){
  roomFitObserver=new ResizeObserver(queueRoomFit);
  for(const el of document.querySelectorAll('.ribbon,.care'))roomFitObserver.observe(el);
 }
 window.addEventListener('resize',queueRoomFit,{passive:true});
 window.visualViewport?.addEventListener('resize',queueRoomFit,{passive:true});
 document.fonts?.ready.then(queueRoomFit);
 queueRoomFit();
}
function enterGame(withAudio=false){
 if(gameStarted)return;
 gameStarted=true;
 // The trusted Play click unlocks Web Audio before any async loading.
 if(withAudio){unlockMusic();try{audioContext()?.resume().catch(()=>{});}catch(_){}playTracker.started();}
 if(!preview){if(hasSave)missedOnReturn=advanceOffline(state);else state=initial();}
 document.body.classList.remove('titlePending');$('startScreen')?.remove();
 scene=legacy?new LegacyCareScene($('scene'),hooks):new CareScene($('stage3d'),hooks);
 setLampDozing(true);enableActions(false);refresh();startRoomFit();
 if(test?.startsWith('characters-'))openCharacterBook(state);
 if(test?.startsWith('treasures-'))openTreasureBook(state);
}
const startLanguage=$('startLanguage');
if(startLanguage){startLanguage.value=lang;startLanguage.addEventListener('change',e=>changeLanguage(e.target.value));}
$('startPlay')?.addEventListener('click',()=>enterGame(true));
chibiButton?.addEventListener('click',()=>{if(!chibiRevealed||!ready||walking||careBusy||scene?.chibiLeaving||!chibiCallGate(state,chibiIdleSince,Date.now(),document.hidden||(activeCare&&performance.now()<careUntil)).revealed||!callChibi(state))return;firstCare();wakeLamp();unlockBark();announce(t('チビを呼んだよ！','You called Chibby!'));refresh();});
window.addEventListener('pointerdown',()=>{unlockMusic();if(chibiStatus(state).phase!=='away')unlockBark();},{passive:true});window.addEventListener('keydown',()=>unlockMusic(),{passive:true});
for(let b of document.querySelectorAll('[data-action]'))b.addEventListener('click',e=>take(b.dataset.action,e));
$('showTreasure')?.addEventListener('click',async()=>{if(!ready||walking||careBusy||scene?.chibiLeaving||chibiStatus(state).phase==='arriving')return;wakeLamp();if(rejectCompetingCare('showTreasure'))return;clearTreasureGuide();firstCare();const item=treasureToShow(state);shownTreasure=!!item;careBusy=true;activeCare='showTreasure';enableActions(false);unlockBabble();announce(item?t('赤ちゃんがたからものを取りに行ったよ。','The baby is fetching a treasure.'):t('赤ちゃんがたからもの入れを探しているよ。','The baby is looking in the treasure box.'));refresh();try{if(await scene.showTreasure(item))return;}catch(e){console.error(e);}careBusy=false;activeCare=null;enableActions(true);announce(t('たからものを見せてもらえなかったよ。','The baby couldn’t show you a treasure this time.'));refresh();});
$('bath')?.addEventListener('click',()=>{if(!ready||walking||careBusy||scene?.chibiLeaving||chibiStatus(state).phase==='arriving')return;wakeLamp();if(rejectCompetingCare('bath'))return;firstCare();pendingHeartKind=careHeartDue(state,'bath')?'bath':null;careBusy=true;activeCare='bath';enableActions(false);scene.act('bath');announce(t('灯台さんがおふろを持ってくるよ。','Mr. Lighthouse is bringing the bathtub.'));refresh();});
$('clean').addEventListener('click',()=>{if(!ready||walking||careBusy||!state.toilet.dirty)return;firstCare();wakeLamp();pendingHeartKind=careHeartDue(state,'clean')?'clean':null;careBusy=true;activeCare=null;enableActions(false);scene.act('clean');announce(t('灯台さんがおそうじするよ。','Mr. Lighthouse is cleaning up.'));});
const cameraControls=[...document.querySelectorAll('[data-camera-view]')];
function renderCameraControls(){
 for(const button of cameraControls){const selected=button.dataset.cameraView===view;button.setAttribute('aria-pressed',String(selected));button.classList.toggle('selected',selected);}
}
for(const button of cameraControls)button.addEventListener('click',()=>{if(walking||careBusy||!ready)return;view=toggleCameraView(view,button.dataset.cameraView);scene.setView(view);renderCameraControls();});
if(en){const labels={baby:'Baby close-up',room:'Room zoom'};for(const b of cameraControls){b.textContent=labels[b.dataset.cameraView];b.setAttribute('aria-label',labels[b.dataset.cameraView]);}}
renderCameraControls();
$('walk').addEventListener('click',()=>{if(!walkEnabled())return;
 wakeLamp();const bradleyAtStart=bradleyWalkContext(state);if(!bradleyAtStart?.first&&needStage(state.needs.walk)===0){if(performance.now()-lastRefused<1050&&lastRefused>0)return;lastRefused=performance.now();refuseWalk(state);activeCare=null;scene.act('noWalk');announce(t('赤ちゃんがイヤイヤした。','The baby doesn’t want to go out yet.'));refresh();return;}
 if(rejectCompetingCare('walk'))return;firstCare();
 const grateful=careHeartDue(state,'walk'),demandAtStart=state.needs.walk,natureAtStart=state.nature,dog=nextWalkDog(state);walking=true;activeCare='walk';arrivalQueue.discard('alf','rapunzel');if(markNoticeSeen(state,dog==='アルフ'?'alf':'rapunzel'))save();updateArrivalNotices();enableActions(false);scene.startWalk(dog,!!bradleyAtStart);announce(en?'Off for a walk with '+dogName(dog)+'!':dog+'とおさんぽへ。');updateCues(true);
 setTimeout(()=>{const result=walk(state,Math.random,demandAtStart,natureAtStart,dog,bradleyAtStart);scene.endWalk();activeCare=null;announce(en?'Welcome home! Found: '+treasureName(result.found)+'.':'おかえり。'+result.found[2]+'を見つけたよ。');refresh();setTimeout(()=>{walking=false;enableActions(true);scene.celebrate?.();if(grateful)hearts(null);refresh();if(result.found)playTracker.treasureFound();openTreasureBook(state,{discovery:true});if(result.found)queueTreasureGuide();queueNatureExplanation();updateArrivalNotices()},1500)},WALK_TIMING.total);
});
$('language')?.addEventListener('change',e=>{if(walking||careBusy){e.target.value=lang;return}if(!preview)save();changeLanguage(e.target.value)});
bindTreasureBook(()=>state);
bindNatureRadar(()=>state);
$('treasures').addEventListener('close',updateArrivalNotices);
const ticketBusy=()=>!ready||document.hidden||walking||careBusy||!!scene?.dogEntering||!!scene?.guestLeaving||!!scene?.chibiLeaving||!!(activeCare&&performance.now()<careUntil);
bindTrade({
 getState:()=>state,busy:ticketBusy,closeBook:closeTreasureBook,
 exchange(itemId,id){if(!exchangeTreasure(state,itemId,id))return false;wakeLamp();refresh();return true;},
 redeem(id){if(ticketBusy()||!redeemTicket(state,id))return false;firstCare();wakeLamp();if(id==='chibi')unlockBark();announce(id==='dog'?t('チケットで犬をよんだよ！','You called a dog with your ticket!'):t('チケットでお友達を呼んだよ！','You called a friend with your ticket!'));refresh();return true;}
});
bindCharacterBook(()=>state,save);
const qualitySettings=$('qualitySettings'),settings=$('settingsDialog');
if(qualitySettings&&settings){
 qualitySettings.addEventListener('click',()=>{const radio=settings.querySelector('input[value="'+quality+'"]');if(radio)radio.checked=true;settings.showModal()});
 for(const radio of settings.querySelectorAll('input[name="textureQuality"]'))radio.addEventListener('change',()=>{if(!radio.checked)return;quality=radio.value==='light'?'light':'high';scene.setTextureQuality?.(quality);try{localStorage.setItem(QUALITY_KEY,quality)}catch(_){};});
}
$('help').addEventListener('click',()=>$('helpDialog').showModal());
$('reset').addEventListener('click',()=>{if(walking||careBusy||!ready)return;if(confirm(t('今までのお世話・たからもの・キャラ図鑑をリセットして、はじめから遊びますか？','Reset your care history, treasures and character collection, and start over?'))){state=initial();lastGuestArrival=0;arrivalTracker.reset();arrivalQueue.clear();clearTreasureGuide();activeArrivalNotice=null;scene?.setGuestVisit?.(guestStatus(state));activeCare=null;chibiIdleSince=null;chibiRevealed=false;chibiEverRevealed=false;scene.act('idle');setLampDozing(true);closeTrade();closeTreasureBook();closeCharacterBook();refresh()}});
function paused(){return !gameStarted||!ready||document.hidden}
setInterval(()=>{
 if(paused())return;
 recordActivePlaySecond(state);
 const now=Date.now(),modal=!!document.querySelector('dialog[open]');
 // First Chibby visit does not depend on requests, care count or cooldown.
 // Only defer the entrance while the room is not available (walk, a special
 // cutscene, another character opening the door or a modal).
 const roomAvailable=!walking&&!modal&&!scene?.dogEntering&&!scene?.guestLeaving&&!scene?.chibiLeaving&&!scene?.bath&&!scene?.treasureShow&&!scene?.toiletDoing&&!['bath','showTreasure'].includes(activeCare)&&guestStatus(state,now).phase!=='arriving';
 if(visitTutorialEnabled&&tryFirstChibi(state,now,roomAvailable)){wakeLamp();unlockBark();save();}
 const canVisit=roomAvailable&&!careBusy&&chibiStatus(state,now).phase!=='arriving'&&!(activeCare&&performance.now()<careUntil);
 if(visitTutorialEnabled){const rolled=state.guestIntroDone?tryGuestVisit(state,now,canVisit):tryFirstGuestVisit(state,now,canVisit);if(rolled)save();}
 const suppress=walking?['walk']:activeCare&&performance.now()<careUntil?[activeCare]:[];
 advance(state,1,suppress);state.lastTickAt=Date.now();tick++;
 refresh({persist:tick%5===0});
},1000);
function wentAway(){if(!gameStarted)return;chibiIdleSince=null;chibiRevealed=false;if(hiddenSince!==null)return;hiddenSince=Date.now();state.lastTickAt=hiddenSince;save();}
function cameBack(){if(!gameStarted)return;if(hiddenSince===null){return;}hiddenSince=null;if(!walking&&!careBusy)setLampDozing(true);
 if(!preview){missedOnReturn=advanceOffline(state);if(missedOnReturn>0)announce(t('おかえり。赤ちゃんは留守の間もお世話を待っていたよ。','Welcome back! The baby was waiting for you while you were away.'));}
 else state.lastTickAt=Date.now();refresh();
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)wentAway();else cameBack()});
window.addEventListener('pagehide',wentAway);window.addEventListener('pageshow',()=>{if(!document.hidden)cameBack()});
window.addEventListener('popstate',()=>{if(!preview&&gameStarted&&playTracker.stage>0){save();playTracker.returnToTitle();}});
if(preview||!$('startScreen'))enterGame(false);
else enableActions(false);
