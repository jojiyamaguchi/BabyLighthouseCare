// Preserve the existing lie-down and drowsy-blink pacing while stretching
// the fully asleep section to 30 real seconds.
export const NAP_TIMING=Object.freeze({old:6600,start:4224,hold:30000,end:34224,total:35148});
export function napProgress(elapsed){
 const {old,start,hold,end,total}=NAP_TIMING;
 if(elapsed<=start)return Math.max(0,elapsed/old);
 if(elapsed<end)return .64+.22*(elapsed-start)/hold;
 return Math.min(1,.86+(elapsed-end)/old);
}
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
export function makeDreamEvents(rng=Math.random){
 return [4,13,22].map((s,i)=>({at:NAP_TIMING.start+(s+rng()*3)*1000,
   duration:1100+rng()*750,type:i===1&&rng()<.65?'roll':'murmur',sign:rng()<.5?-1:1}));
}
export function dreamMotion(events,elapsed){
 const e=events?.find(e=>elapsed>=e.at&&elapsed<e.at+e.duration);
 if(!e)return {x:0,y:0,z:0,roll:0};
 const u=(elapsed-e.at)/e.duration,p=Math.sin(Math.PI*u)**2;
 if(e.type==='roll')return{x:.035*p,y:.025*e.sign*p,z:.06*e.sign*p,roll:e.sign*.235*p};
 return{x:.095*p*Math.sin(u*Math.PI*4),y:.13*e.sign*p,z:.075*p*Math.sin(u*Math.PI*3),roll:0};
}

// After tucking the blanket around the baby, retreat one little step to
// leave clear space around the sleeping body and the cushion.
export const NAP_WATCH_POINT=Object.freeze({x:2.35,z:2.83});
export function napRetreatProgress(elapsed){return smooth((elapsed-1850)/850);}
