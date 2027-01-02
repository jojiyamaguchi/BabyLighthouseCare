// A neutral, short notification for events, rather than dialogue attributed
// to any character. The tracker observes each visit; the saved history
// decides whether the introductory explanation has already been displayed.
const COPY={
 'treasure-guide':[['「たからもの」ボタンをおして、たからものを見せてもらいましょう',''],['Tap the “Treasure” button to let the baby show you a treasure.','']],
 'care-nature':[['お世話で性格が変わるよ！','性格によって、おさんぽで見つけるたからものも変わるよ。'],['Care shapes the baby’s personality!','Different personalities find different treasures on walks.']],
 alf:[['アルフが来たよ！','おさんぽにいけるよ！'],['Alf is here!','You can go for a walk!']],
 rapunzel:[['ラプンツェルが来たよ！','おさんぽにいけるよ！'],['Rapunzel is here!','You can go for a walk!']],
 chibi:[['チビがきたよ！','いろんなこと一緒に楽しもう！'],['Chibby is here!','Let’s enjoy all sorts of things together!']],
 amedee:[['アメデさんが来たよ！','アメデさんは絵本を読むのが上手！'],['Amedee is here!','Amedee is great at reading picture books!']],
 ishikari:[['イシカリさんが来たよ！','一緒に食べると、ごはんがもっとおいしいよ！'],['Ishikari is here!','Meals are even tastier together!']],
 arahisa:[['アラヒサさんが来たよ！','そばにいると、よくねむれそう！'],['Arahisa is here!','It’s easier to sleep soundly with Arahisa nearby!']],
 bradley:[['ブラッドリーさんが来たよ！','ラプンツェルととっても仲良し！'],['Bradley is here!','Bradley and Rapunzel are great friends!']]
};
const INTRO_IDS=Object.keys(COPY);
export function normalizeExplainedNotices(raw){return Array.isArray(raw)?[...new Set(raw.filter(id=>INTRO_IDS.includes(id)))]:[];}
export function noticeSeen(state,id){return !!state.explainedNotices?.includes(id);}
export function markNoticeSeen(state,id){if(!INTRO_IDS.includes(id)||noticeSeen(state,id))return false;state.explainedNotices??=[];state.explainedNotices.push(id);return true;}
export function arrivalCopy(id,language='ja'){return COPY[id]?.[language==='en'?1:0]||null;}
export function createArrivalTracker(){
 let dog=null,chibiVisit=0,guestVisit=null;
 return {
  sample({dogActive=false,dogReady=null,chibiReady=0,guestReady=null}={}){
   const notices=[];
   if(guestReady&&guestReady.key!==guestVisit){guestVisit=guestReady.key;notices.push(guestReady.id);}
   if(chibiReady&&chibiReady!==chibiVisit){chibiVisit=chibiReady;notices.push('chibi');}
   if(!dogActive)dog=null;
   if(dogReady&&dogReady!==dog){dog=dogReady;notices.push(dogReady);}
   return notices;
  },
  reset(){dog=null;chibiVisit=0;guestVisit=null;}
 };
}
export function createNoticeQueue(duration=4500){
 const queue=[];let current=null,remaining=0,last=null,wasBlocked=true;
 return {
  push(id,priority=false){if(current!==id&&!queue.includes(id)){if(priority)queue.unshift(id);else queue.push(id);}},
  tick(now,blocked=false){
   if(last!==null&&!blocked&&!wasBlocked&&current)remaining-=Math.max(0,now-last);
   last=now;wasBlocked=blocked;
   if(blocked)return null;
   if(!current||remaining<=0){current=queue.shift()||null;remaining=typeof duration==='function'?duration(current):duration;}
   return current;
  },
  // A completed interaction invalidates its earlier invitation. It must not
  // pause behind the outing or the treasure book and reappear afterward.
  discard(...ids){
   for(let i=queue.length-1;i>=0;i--)if(ids.includes(queue[i]))queue.splice(i,1);
   if(ids.includes(current)){current=null;remaining=0;}
  },
  clear(){queue.length=0;current=null;remaining=0;last=null;wasBlocked=true;}
 };
}
