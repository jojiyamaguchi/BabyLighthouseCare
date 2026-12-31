export const FRIENDS=Object.freeze([
 {id:'amedee',name:'アメデさん',en:'Amédée',care:'book',nature:'おはなしずき'},
 {id:'ishikari',name:'イシカリさん',en:'Ishikari',care:'food',nature:'くいしんぼう'},
 {id:'arahisa',name:'アラヒサさん',en:'Arahisa',care:'rest',nature:'おっとり'},
 {id:'bradley',name:'ブラッドリーさん',en:'Bradley',care:null,nature:null}
]);
export const GUEST_ROLL_MS=90*1000,GUEST_CHANCE=.70,GUEST_ARRIVAL_MS=5500,GUEST_VISIT_MS=300000,GUEST_CARE_WEIGHT=4;
export const FIRST_GUEST_SECONDS=60;
export const friendById=id=>FRIENDS.find(f=>f.id===id)||null;
export function guestStatus(s,now=Date.now()){
 const visit=s.guestVisit,friend=friendById(visit?.id),elapsed=now-(visit?.at||0);
 if(!friend||elapsed<0||elapsed>=GUEST_ARRIVAL_MS+GUEST_VISIT_MS)return {phase:'away',id:null,elapsed:0,friend:null};
 return{phase:elapsed<GUEST_ARRIVAL_MS?'arriving':'visiting',id:friend.id,at:visit.at,elapsed,friend,remaining:GUEST_ARRIVAL_MS+GUEST_VISIT_MS-elapsed};
}
export function normalizeGuest(raw,now=Date.now()){
 const v=raw?.guestVisit;
 return {guestIntroDone:raw?.guestIntroDone===true||!!friendById(v?.id)||(Array.isArray(raw?.metCharacters)&&raw.metCharacters.some(id=>!!friendById(id))),lastGuestRollAt:Number.isFinite(raw?.lastGuestRollAt)?raw.lastGuestRollAt:(Number.isFinite(raw?.startedAt)?raw.startedAt:now),guestVisit:friendById(v?.id)&&Number.isFinite(v.at)?{id:v.id,at:v.at,firstWalkDone:!!v.firstWalkDone}:null};
}
function chooseGuest(s,now,rng){const f=FRIENDS[Math.min(FRIENDS.length-1,Math.floor(rng()*FRIENDS.length))];s.guestVisit={id:f.id,at:now,firstWalkDone:false};s.lastGuestRollAt=now;s.guestIntroDone=true;return {rolled:true,visit:s.guestVisit};}
export function tryFirstGuestVisit(s,now=Date.now(),canVisit=true,rng=Math.random){
 if(s.guestIntroDone||!canVisit||(s.activePlaySeconds||0)<FIRST_GUEST_SECONDS||guestStatus(s,now).phase!=='away')return null;
 return chooseGuest(s,now,rng);
}
export function tryGuestVisit(s,now=Date.now(),canVisit=true,rng=Math.random){
 const previousEnd=s.guestVisit?.at?s.guestVisit.at+GUEST_ARRIVAL_MS+GUEST_VISIT_MS:0;
 if(!canVisit||guestStatus(s,now).phase!=='away'||now-Math.max(previousEnd,s.lastGuestRollAt||s.startedAt||0)<GUEST_ROLL_MS)return null;
 s.lastGuestRollAt=now;s.guestVisit=null;
 return rng()<GUEST_CHANCE?chooseGuest(s,now,rng):{rolled:true,visit:null};
}
export function guestHelper(s,action,now=Date.now()){
 const g=guestStatus(s,now);return g.phase==='visiting'&&g.friend.care===action?g.id:null;
}

export const bradleyVisiting=(s,now=Date.now())=>{const st=guestStatus(s,now);return st.phase==='visiting'&&st.id==='bradley'};

// The first outing is an immediate invitation, not unlimited free walks.
export function bradleyWalkContext(s,now=Date.now()){
 const g=guestStatus(s,now);
 return g.phase==='visiting'&&g.id==='bradley'?{at:g.at,first:!s.guestVisit.firstWalkDone}:null;
}
export const bradleyFirstWalkAvailable=(s,now=Date.now())=>!!bradleyWalkContext(s,now)?.first;
export const BRADLEY_WALK_GROWTH=1.6;
