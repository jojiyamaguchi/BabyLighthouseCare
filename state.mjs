import {normalizeExplainedNotices} from './arrival-notices.mjs?v=119';
import {normalizeTickets,TICKET_IDS} from './tickets.mjs?v=119';
import {guestStatus,guestHelper,bradleyVisiting,bradleyWalkContext,normalizeGuest,GUEST_CARE_WEIGHT,BRADLEY_WALK_GROWTH,GUEST_ARRIVAL_MS,GUEST_VISIT_MS} from './visitors.mjs?v=119';
import {initialCharacters,normalizeCharacters,meetCharacter} from './characters.mjs?v=119';
export const GUESTS=['アラヒサ','イシカリ','アメデ','ブラッドリー'];
export const NATURES=['すなお','まじめ','せっかち','くいしんぼう','わんぱく','おっとり','あまえんぼう','おでかけずき','おはなしずき','きれいずき','ようき','やさしい'];
const OLD_NATURES={'がんばりや':'まじめ','さみしがり':'あまえんぼう','おだやか':'おっとり','のんき':'おっとり','きまぐれ':'すなお','ひかえめ':'おっとり','しんちょう':'おでかけずき','ゆうかん':'おでかけずき','うっかりや':'すなお','なまいき':'ようき','てれや':'あまえんぼう','おとなしい':'おっとり','むじゃき':'わんぱく'};
import {ITEMS,RARITIES} from './treasures.mjs?v=119';
export {ITEMS,RARITIES};
export const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
export const NEED_KEYS=['food','play','rest','pet','walk','book'];
// Base growth rates retained for the Chibi visit; scale by the current phase.
export const NEED_RATES={food:.078,play:.058,rest:.043,pet:.060,walk:.070,book:.048};
export const CHIBI_INTRO_MS=6000,CHIBI_VISIT_MS=180000,CHIBI_EXIT_MS=3100,CHIBI_COOLDOWN_MS=300000;
export const CHIBI_UNLOCK_CARES=3,ONBOARDING_RATE=3,QUIET_RATE=.35,VISIT_RATE=2.5;
export function chibiUnlocked(s){return (s.careCount||0)>=CHIBI_UNLOCK_CARES||!!s.chibiCalledAt;}
export const FIRST_CHIBI_SECONDS=30;
export function recordActivePlaySecond(s){s.activePlaySeconds=Math.min(86400000,Math.max(0,Math.floor(s.activePlaySeconds||0))+1);return s.activePlaySeconds;}
export function tryFirstChibi(s,now=Date.now(),canEnter=true){
 if(!canEnter||s.chibiCalledAt||(s.activePlaySeconds||0)<FIRST_CHIBI_SECONDS)return false;
 s.chibiCalledAt=now;s.chibiDepartedAt=0;s.chibiBeat=-1;return true;
}
export const CHIBI_IDLE_MS=15000;
// The call button is an invitation to play after a continuous quiet moment.
// Start a fresh wait whenever the baby has a clear (stage 2+) care request or care is in progress. Small, still-empty thought clouds are eligible.
// Petting is always optional affection, with no consistent on-screen request cue.
// A hidden pet score must not silently prevent the invitation.
export function chibiCallGate(s,idleSince,now=Date.now(),busy=false){
 const status=chibiStatus(s,now);
 const eligible=chibiUnlocked(s)&&status.phase==='away'&&guestStatus(s,now).phase==='away'&&!busy&&
  NEED_KEYS.filter(k=>k!=='pet').every(k=>needStage(s.needs[k])<2)&&!s.toilet?.dirty&&!toiletReady(s)&&!bathDue(s,now);
 const since=eligible?(idleSince??now):null;
 return{idleSince:since,revealed:since!==null&&now-since>=CHIBI_IDLE_MS&&status.cooldown===0};
}
function countCare(s){s.careCount=Math.min(CHIBI_UNLOCK_CARES,Math.max(0,Number(s.careCount)||0)+1);}
function careProgress(raw){const prior=Array.isArray(raw?.history)?raw.history.filter(e=>!e?.refused&&NEED_KEYS.includes(e?.kind)).length:0;return raw?.chibiCalledAt>0?CHIBI_UNLOCK_CARES:clamp(Number.isFinite(raw?.careCount)?Math.floor(raw.careCount):Math.max(prior,Number(raw?.walks)||0),0,CHIBI_UNLOCK_CARES);}
export function needGrowthSegments(s,from,to){
 if(to<=from)return [];
 const base=chibiUnlocked(s)?QUIET_RATE:ONBOARDING_RATE,id=Number(s.chibiCalledAt)||0,start=id+CHIBI_INTRO_MS,end=start+CHIBI_VISIT_MS;
 const bradleyFrom=s.guestVisit?.id==='bradley'?s.guestVisit.at+GUEST_ARRIVAL_MS:0,bradleyTo=bradleyFrom?bradleyFrom+GUEST_VISIT_MS:0;
 const points=[from,to];if(bradleyFrom>from&&bradleyFrom<to)points.push(bradleyFrom);if(bradleyTo>from&&bradleyTo<to)points.push(bradleyTo);if(id&&start>from&&start<to)points.push(start);if(id&&end>from&&end<to)points.push(end);points.sort((a,b)=>a-b);
 return points.slice(1).map((b,i)=>{const a=points[i],mid=(a+b)/2;return{seconds:(b-a)/1000,rate:id&&mid>=start&&mid<end?VISIT_RATE:base,walkFactor:bradleyFrom&&mid>=bradleyFrom&&mid<bradleyTo?BRADLEY_WALK_GROWTH:1};});
}
// The re-call timer starts when the visitor has actually departed. If the
// page was closed, infer the ordinary departure from the saved schedule.
export function chibiStatus(s,now=Date.now()){
 const id=Number(s.chibiCalledAt)||0,elapsed=id?Math.max(0,now-id):Infinity;
 const visitEnd=id+CHIBI_INTRO_MS+CHIBI_VISIT_MS;
 const departure=id?(Number(s.chibiDepartedAt)>=visitEnd?Number(s.chibiDepartedAt):visitEnd+CHIBI_EXIT_MS):0;
 return{id,elapsed,departure,cooldown:id?Math.max(0,departure+CHIBI_COOLDOWN_MS-now):0,phase:elapsed<CHIBI_INTRO_MS?'arriving':elapsed<CHIBI_INTRO_MS+CHIBI_VISIT_MS?'visiting':'away',remaining:Math.max(0,CHIBI_INTRO_MS+CHIBI_VISIT_MS-elapsed)};
}
export function recordChibiDeparture(s,id,now=Date.now()){
 if(!id||id!==s.chibiCalledAt||s.chibiDepartedAt)return false;
 s.chibiDepartedAt=Math.max(id+CHIBI_INTRO_MS+CHIBI_VISIT_MS,now);return true;
}
export function callChibi(s,now=Date.now()){if(!chibiUnlocked(s)||chibiStatus(s,now).cooldown>0)return false;s.chibiCalledAt=now;s.chibiDepartedAt=0;s.chibiBeat=-1;return true;}
// Invitations bypass the usual time and request gates, but never overlap a visit.
export function canRedeemTicket(s,id,now=Date.now()){
 if(!TICKET_IDS.includes(id)||!(Number(s.tickets?.[id])>0))return false;
 // A dog ticket calls a fresh dog only if no dog is already expected.
 // Other playmates may join the walk; Bradley already guarantees Rapunzel.
 if(id==='dog')return needStage(s.needs.walk)===0&&guestStatus(s,now).id!=='bradley';
 return chibiStatus(s,now).phase==='away'&&guestStatus(s,now).phase==='away';
}
export function redeemTicket(s,id,now=Date.now(),rng=Math.random){
 if(!canRedeemTicket(s,id,now))return false;
 if(id==='dog'){s.nextWalkDog=rollWalkDog(rng);s.needs.walk=Math.max(42,s.needs.walk);s.onboardingFirstWalk=false;}
 else if(id==='chibi'){s.chibiCalledAt=now;s.chibiDepartedAt=0;s.chibiBeat=-1;}
 else{s.guestVisit={id,at:now,firstWalkDone:false};s.lastGuestRollAt=now;s.guestIntroDone=true;}
 s.tickets[id]--;return true;
}
const CHIBI_REQUESTS=['play','food','book','rest','walk','pet','play','book','food'];
export function chibiRequests(s,now=Date.now(),paused=[]){const status=chibiStatus(s,now);if(status.phase!=='visiting')return;let beat=Math.min(CHIBI_REQUESTS.length-1,Math.floor((status.elapsed-CHIBI_INTRO_MS)/20000));if(beat>(s.chibiBeat??-1)){const k=CHIBI_REQUESTS[beat];if(!paused.includes(k))s.needs[k]=Math.max(42,s.needs[k]);s.chibiBeat=beat;}}
export function freshNeeds(){return{food:17,play:9,rest:3,pet:12,walk:15,book:6};}
export function initial(now=Date.now()){return{version:1,startedAt:now,lastTickAt:now,missedRequests:{},missedHistory:[],offlineWait:{},min:480,onboardingFirstWalk:true,activePlaySeconds:0,guestIntroDone:false,history:[],timingHistory:[],natureCandidate:null,natureCandidateCount:0,natureLast:{},treasureStreak:{},needs:freshNeeds(),nature:'すなお',bag:{},tickets:normalizeTickets(),walks:0,nextWalkDog:'アルフ',careSlots:{},guest:null,guestUntil:0,nextGuest:530,guestIndex:0,lastGuestRollAt:now,guestVisit:null,lastBathAt:now,metCharacters:initialCharacters(),characterNotice:false,explainedNotices:[],careCount:0,chibiCalledAt:0,chibiDepartedAt:0,chibiBeat:-1,lastTreasure:null,mood:'normal',toilet:{due:[],dirty:0}};}
export function normalize(raw){let s={...initial(),...raw};s.activePlaySeconds=Number.isFinite(raw?.activePlaySeconds)?clamp(Math.floor(raw.activePlaySeconds),0,86400000):0;s.tickets=normalizeTickets(raw?.tickets);s.nextWalkDog=raw?.nextWalkDog==='ラプンツェル'?'ラプンツェル':'アルフ';s.needs={...freshNeeds(),...s.needs};for(let k of NEED_KEYS)s.needs[k]=clamp(Number.isFinite(s.needs[k])?s.needs[k]:freshNeeds()[k],0,100);s.nature=NATURES.includes(s.nature)?s.nature:(OLD_NATURES[s.nature]||'すなお');s.timingHistory=Array.isArray(s.timingHistory)?s.timingHistory.filter(e=>!e.refused&&THEMES[e.kind]).slice(-20):[];s.nature=natureFor(s.timingHistory,s.nature);s.natureCandidate=null;s.natureCandidateCount=0;s.natureLast={...raw?.natureLast};s.treasureStreak={...raw?.treasureStreak};s.guest=null;Object.assign(s,normalizeGuest(raw));s.careCount=careProgress(raw);s.onboardingFirstWalk=raw?.onboardingFirstWalk===true&&!s.walks&&s.careCount<3;s.metCharacters=normalizeCharacters(raw);s.characterNotice=raw?.characterNotice===true;s.explainedNotices=normalizeExplainedNotices(raw?.explainedNotices);s.chibiCalledAt=Number.isFinite(raw?.chibiCalledAt)?Math.max(0,raw.chibiCalledAt):0;s.chibiDepartedAt=s.chibiCalledAt&&Number.isFinite(raw?.chibiDepartedAt)&&raw.chibiDepartedAt>=s.chibiCalledAt+CHIBI_INTRO_MS+CHIBI_VISIT_MS?raw.chibiDepartedAt:0;s.chibiBeat=Number.isInteger(raw?.chibiBeat)?raw.chibiBeat:-1;s.lastTickAt=Number.isFinite(raw?.lastTickAt)?raw.lastTickAt:Date.now();s.missedRequests={...raw?.missedRequests};s.offlineWait={...raw?.offlineWait};s.missedHistory=Array.isArray(raw?.missedHistory)?raw.missedHistory.slice(-32):[];s.toilet={due:Array.isArray(raw?.toilet?.due)?raw.toilet.due.filter(Number.isFinite).sort((a,b)=>a-b).slice(0,24):[],dirty:clamp(Math.floor(Number(raw?.toilet?.dirty)||0),0,24)};if(!Number.isFinite(s.startedAt)||s.startedAt<=0)s.startedAt=Date.now();s.lastBathAt=Number.isFinite(raw?.lastBathAt)&&raw.lastBathAt>0?raw.lastBathAt:s.startedAt;return s}
// Display the device's actual local clock; legacy min remains the active-play counter.
export function time(s,now=Date.now()){const d=new Date(now);return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')}
const localCalendarDay=t=>{const d=new Date(t);return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000};
export function day(s,now=Date.now()){return Math.max(1,localCalendarDay(now)-localCalendarDay(s.startedAt||now)+1)}
export function needStage(value){return value<20?0:value<40?1:value<70?2:3}
export const TIMINGS=['early','slight','optimal','late'];
export function timingFor(value){return TIMINGS[needStage(value)]}
// Visual gratitude is based on the request when care begins, never on a
// preference for a particular action or on the reset need after completion.
export function careHeartDue(s,kind,now=Date.now()){
 if(kind==='feed')kind='food';
 if(kind==='bath')return bathDue(s,now);
 if(kind==='clean')return !!s.toilet?.dirty;
 return NEED_KEYS.includes(kind)&&needStage(s.needs[kind])===2;
}
// Personality is a rolling record of up to twenty meaningful interactions.
const THEMES={food:'くいしんぼう',play:'わんぱく',rest:'おっとり',pet:'あまえんぼう',walk:'おでかけずき',book:'おはなしずき',showTreasure:'おはなしずき',clean:'きれいずき',bath:'きれいずき',lampPet:'やさしい'};
function natureEvidence(history){
 const h=(history||[]).filter(e=>!e.refused&&THEMES[e.kind]).slice(-20);
 const scores={},counts={};let sum=0,themeSum=0,early=0,optimal=0,timed=0,visitor=0;
 const timedKinds=new Set(),visitorKinds=new Set(),kinds=new Set();
 for(let i=0;i<h.length;i++){const e=h[i],w=1+i/Math.max(1,h.length-1)*.6,n=THEMES[e.kind];sum+=w;const themed=w*(e.guestHelper?GUEST_CARE_WEIGHT:1);themeSum+=themed;scores[n]=(scores[n]||0)+themed;counts[n]=(counts[n]||0)+(e.guestHelper?2:1);kinds.add(n);
  if(NEED_KEYS.includes(e.kind)){timed+=w;timedKinds.add(e.kind);if(e.timing==='early'||e.timing==='slight')early+=w;if(e.timing==='optimal')optimal+=w;}
  if(e.chibi&&e.kind!=='lampPet'&&e.kind!=='clean'){visitor+=w;visitorKinds.add(e.kind);}
 }
 return {h,scores,counts,sum,themeSum,early,optimal,timed,visitor,timedKinds,visitorKinds,kinds};
}
// Both the chart and the actual personality use this one set of tendencies.
export function natureTendencies(state){
 const {h,scores,counts,sum,themeSum,early,optimal,timed,visitor,timedKinds,visitorKinds,kinds}=natureEvidence(state?.timingHistory);
 const out=Object.fromEntries(NATURES.map(n=>[n,0]));
 if(!h.length)return out;
 const ratio=(a,b)=>b>0?a/b:0, clamp01=x=>Math.max(0,Math.min(1,x));
 const share=n=>ratio(scores[n]||0,themeSum);
 for(const n of new Set(Object.values(THEMES))){
  const threshold=n==='やさしい'?.30:n==='きれいずき'?.29:.36;
  out[n]=Math.min((counts[n]||0)/3,share(n)/threshold);
 }
 // Walks have limited opportunities; keep their established 2.5x weight.
 const outing=scores['おでかけずき']||0;
 out['おでかけずき']=Math.max(out['おでかけずき'],Math.min((counts['おでかけずき']||0)/1.9,ratio(outing*2.5,themeSum+outing*1.5)/.36));
 // Timing is one kind of evidence, not a veto against repeated preferred care.
 const timing=Math.min(1,timedKinds.size/3,ratio(timed,sum)/.65);
 out['せっかち']=Math.min(timing,ratio(early,timed)/.70);
 out['まじめ']=Math.min(timing,ratio(optimal,timed)/.70);
 out['ようき']=Math.min(visitorKinds.size/3,ratio(visitor,sum)/.48);
 // Sweet-natured means varied, balanced care, rather than a catch-all fallback.
 const bestShare=Math.max(...Object.values(scores).map(x=>ratio(x,themeSum)));
 const uniformity=clamp01(1-1.5*Math.max(0,bestShare-1/Math.max(1,kinds.size)));
 const timingMix=clamp01(1-1.4*Math.max(0,Math.max(ratio(early,timed),ratio(optimal,timed),ratio(visitor,sum))-.5));
 out['すなお']=Math.max(clamp01(1-h.length/6),Math.min(1,kinds.size/6)*uniformity*timingMix);
 // A shared scale, not independent clipping: a strong specialization can
 // extend beyond its former threshold without tying every saturated axis.
 const scale=Math.max(1,...Object.values(out));
 return Object.fromEntries(NATURES.map(n=>[n,clamp01(out[n]/scale)]));
}
export function natureFor(history,previous='すなお'){
 const values=natureTendencies({timingHistory:history});
 const max=Math.max(...Object.values(values));
 if(NATURES.includes(previous)&&values[previous]===max)return previous;
 return NATURES.find(n=>values[n]===max)||'すなお';
}
function recordNature(s,e,now=Date.now()){
 if(!THEMES[e.kind]||e.refused)return false;
 // Any accepted care can shape personality, even before a request appears.
 e.chibi=chibiStatus(s,now).phase==='visiting';s.lastAcceptedActivity=e.kind;
 s.timingHistory=(s.timingHistory||[]).filter(x=>!x.refused).concat(e).slice(-20);
 s.nature=natureFor(s.timingHistory,s.nature);
 s.natureCandidate=null;s.natureCandidateCount=0;
 return true;
}
export function recordTreasureConversation(s,now=Date.now()){
 return recordNature(s,{kind:'showTreasure',min:s.min,timing:'conversation',demand:null},now);
}
export function advance(s,seconds,pausedNeeds=[],now=Date.now()){
 const m=Math.max(0,Math.floor(seconds));if(!m)return s;s.min+=m;
 const status=chibiStatus(s,now),visiting=status.phase==='visiting',segments=needGrowthSegments(s,now-m*1000,now);for(const k of NEED_KEYS)if(!pausedNeeds.includes(k)){const effective=segments.reduce((sum,x)=>sum+x.seconds*x.rate*(k==='walk'?x.walkFactor:1),0);s.needs[k]=clamp(s.needs[k]+NEED_RATES[k]*effective,0,100);}if(visiting)chibiRequests(s,now,pausedNeeds);
 // First visible need is hunger (~13s), then the dog (~24s).
 // Make the first walk unmistakable after the first care, or by 35s
 // if a new player hasn't acted. Never alter the ongoing walk rate.
 if(s.onboardingFirstWalk){
  if(s.walks>0||s.careCount>=3)s.onboardingFirstWalk=false;
  else if(!pausedNeeds.length&&s.min>=493&&(s.careCount>=1||s.min>=515)){
   s.needs.walk=Math.max(40,s.needs.walk);s.onboardingFirstWalk=false;
  }
 }
 return s;
}
export function care(s,kind,snapshot=null,now=Date.now(),helper=null){
 if(!NEED_KEYS.includes(kind)&&kind!=='lampPet')return null;
 const demand=kind==='lampPet'?null:clamp(Number.isFinite(snapshot)?snapshot:s.needs[kind],0,100);
 const e={kind,min:s.min,timing:kind==='lampPet'?'kindness':timingFor(demand),demand};if(helper&&guestHelper(s,kind,now)===helper)e.guestHelper=helper;
 s.history.push(e);s.history=s.history.slice(-24);if(kind!=='lampPet')countCare(s);
 if(s.offlineWait&&kind!=='lampPet')delete s.offlineWait[kind];
 recordNature(s,e,now);
 if(kind!=='lampPet')s.needs[kind]=0;
 if(kind==='food'){s.toilet??={due:[],dirty:0};if(s.toilet.due.length<24)s.toilet.due.push(s.min+120);}
 if(kind==='play')s.needs.rest=clamp(s.needs.rest+7,0,100);
 if(kind==='walk'){s.needs.play=clamp(s.needs.play-12,0,100);s.needs.rest=clamp(s.needs.rest+8,0,100);}
 return e;
}
// Optional affection toward Mr. Lighthouse and cleaning are never blocked.
 // The baby objects to an unnecessary repeat when another visible need is clear,
 // or immediately to unrelated low-priority activities when a need is urgent.
 export function shouldRefuseCare(s,kind,now=Date.now()){
  if(kind==='feed')kind='food';
  if(kind==='lampPet'||kind==='clean')return false;
  const demand=kind==='bath'?(bathDue(s,now)?70:0):NEED_KEYS.includes(kind)?s.needs[kind]:0;
  if(demand>=40)return false;
  const other=Math.max(0,...NEED_KEYS.filter(k=>k!==kind&&k!=='pet').map(k=>s.needs[k]||0),kind!=='bath'&&bathDue(s,now)?70:0,s.toilet?.dirty?40:0);
  const last=s.history?.filter(e=>!e.refused).at(-1);
  const previousKind=s.lastAcceptedActivity||last?.kind;
  return (other>=70&&other-demand>=30)||(other>=40&&demand<20&&previousKind===kind);
 }
 export function refuseCare(s,kind){
  const e={kind,min:s.min,timing:'early',demand:s.needs[kind]??0,refused:true};
  s.history.push(e);s.history=s.history.slice(-24);return e;
 }
 export function refuseWalk(s){
 const d=s.needs.walk;if(needStage(d)!==0)return null;
 const last=s.history.at(-1);if(last?.refused&&s.min-last.min<3)return null;
 const e={kind:'walk',min:s.min,timing:'early',demand:d,refused:true};s.history.push(e);s.history=s.history.slice(-24);return e;
}
export const RAPUNZEL_CHANCE=.10;
export function nextWalkDog(s,now=Date.now()){return bradleyVisiting(s,now)||s.nextWalkDog==='ラプンツェル'?'ラプンツェル':'アルフ';}
export function rollWalkDog(rng=Math.random){return rng()<RAPUNZEL_CHANCE?'ラプンツェル':'アルフ';}
export function chooseTreasure(nature,rng=Math.random,bag={},forceNew=false,minRarity=0){
 let group=ITEMS.filter(x=>x[3]===nature&&x[4]>=minRarity);if(!group.length)group=ITEMS.filter(x=>x[3]==='すなお'&&x[4]>=minRarity);
 const unseen=group.filter(i=>!bag[i[0]]),pool=forceNew&&unseen.length?unseen:group;
 // Base rarity probabilities 70/24/6 with a 3x discovery bonus for unseen items.
 const weights=pool.map(i=>[14,8,3][i[4]]*(bag[i[0]]?1:3));
 let r=clamp(rng(),0,.999999999)*weights.reduce((a,b)=>a+b,0);
 for(let i=0;i<pool.length;i++){r-=weights[i];if(r<0)return pool[i];}
 return pool.at(-1);
}
export function walk(s,rng=Math.random,snapshot=null,natureAtStart=null,dogAtStart=null,bradleyAtStart=undefined){
 const visit=bradleyAtStart===undefined?bradleyWalkContext(s):bradleyAtStart,bradley=!!visit;
 if(!visit?.first&&needStage(Number.isFinite(snapshot)?snapshot:s.needs.walk)===0){refuseWalk(s);return{refused:true}}
 const dog=bradley?'ラプンツェル':dogAtStart==='ラプンツェル'||dogAtStart==='アルフ'?dogAtStart:nextWalkDog(s),nature=natureAtStart||s.nature,found=chooseTreasure(nature,rng,s.bag,(s.treasureStreak?.[nature]||0)>=2,dog==='ラプンツェル'?1:0),isNew=!s.bag[found[0]];s.treasureStreak??={};s.treasureStreak[nature]=isNew?0:Math.min(2,(s.treasureStreak[nature]||0)+1);
 meetCharacter(s,dog==='アルフ'?'alf':'rapunzel');s.bag[found[0]]=(s.bag[found[0]]||0)+1;s.lastTreasure=found[0];s.walks++;if(!bradley)s.nextWalkDog=rollWalkDog(rng);care(s,'walk',snapshot);if(visit?.first&&s.guestVisit?.id==='bradley'&&s.guestVisit.at===visit.at){s.guestVisit.firstWalkDone=true;if(bradleyVisiting(s))s.needs.walk=12;}return{dog,found,isNew,nature};
}
export function total(s){return ITEMS.filter(i=>Number(s.bag[i[0]])>0).length;}

// Digestion follows active play time; a meal schedules a separate bathroom visit.
// The toilet state is only committed when the baby finishes the actual animation.
export function toiletReady(s){return !!s.toilet?.due?.length&&s.toilet.due[0]<=s.min}
export function finishToilet(s){if(!toiletReady(s))return false;s.toilet.due.shift();s.toilet.dirty=Math.min(24,s.toilet.dirty+1);if(s.toilet.due.length)s.toilet.due[0]=Math.max(s.toilet.due[0],s.min+15);return true}
export function cleanToilet(s){if(!s.toilet?.dirty)return false;s.toilet.dirty=0;countCare(s);recordNature(s,{kind:'clean',min:s.min,timing:'hygiene',demand:null});return true}

// A closed page has no running simulation. Reconstruct real elapsed seconds on
// return, and record requests that remained unanswered past a grace period.
// Offline missed requests are recorded but cannot reward deliberate neglect with a special personality.
export function advanceOffline(s,now=Date.now()){
 const before=s.lastTickAt;const seconds=Math.max(0,Math.floor((now-before)/1000));
 if(!Number.isFinite(seconds)||seconds===0){s.lastTickAt=now;return 0}
 s.missedRequests??={};s.missedHistory??=[];s.offlineWait??={};
 const numberOfMisses=t=>t<300?0:1+Math.floor((t-300)/1800);
 let missed=0;
 for(const k of NEED_KEYS){
  let level=s.needs[k],overdue=0;for(const seg of needGrowthSegments(s,now-seconds*1000,now)){const rate=NEED_RATES[k]*seg.rate*(k==='walk'?seg.walkFactor:1);overdue+=Math.max(0,seg.seconds-Math.max(0,(70-level)/rate));level=Math.min(100,level+rate*seg.seconds);}
  const old=Math.max(0,Number(s.offlineWait[k])||0),next=old+overdue;
  s.offlineWait[k]=next;
  const n=numberOfMisses(next)-numberOfMisses(old);
  if(n>0){s.missedRequests[k]=Math.min(1e9,(Number(s.missedRequests[k])||0)+n);s.missedHistory.push({kind:k,count:n,at:now,reason:'offline'});missed+=n;}
 }
 advance(s,seconds,[],now);
 // A baby that already ate can visit the toilet without the player watching.
 if(s.toilet?.due?.length){const overdue=s.toilet.due.filter(t=>t<=s.min);s.toilet.due=s.toilet.due.filter(t=>t>s.min);s.toilet.dirty=Math.min(24,s.toilet.dirty+overdue.length);}
 s.missedHistory=s.missedHistory.slice(-32);s.lastTickAt=now;return missed;
}

export const BATH_INTERVAL_MS=24*60*60*1000;
export function bathDue(s,now=Date.now()){return now-(s.lastBathAt||s.startedAt||now)>=BATH_INTERVAL_MS;}
export function finishBath(s,now=Date.now()){s.lastBathAt=now;countCare(s);recordNature(s,{kind:'bath',min:s.min,timing:'hygiene',demand:null},now);}

export function treasureToShow(s,rng=Math.random){const list=ITEMS.filter(i=>Number(s.bag[i[0]])>0);return list.length?list[Math.min(list.length-1,Math.max(0,Math.floor(rng()*list.length)))]:null;}
