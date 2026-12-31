// Cloudflare Web Analytics tracks genuine SPA page transitions.
// This intentionally sends no identifiers and no custom network events.
// Track one Play click, one accepted care and one treasure discovery per page.
export function createPlayTracker({enabled=true,legacy=false,location=globalThis.location,history=globalThis.history}={}){
 let stage=0;
 function advance(next,path){
  if(!enabled||stage>=next||!history?.pushState||!location?.href)return false;
  if(next>1&&stage!==next-1)return false;
  try{
   const url=new URL(location.href);url.pathname=path;
   if(legacy)url.searchParams.set('room','2d');
   history.pushState({babyLighthouseStage:next},'',url.href);
   stage=next;
   return true;
  }catch(_){return false;}
 }
 return {
  get stage(){return stage;},
  started:()=>advance(1,'/game-started.html'),
  firstCare:()=>advance(2,'/first-care.html'),
  treasureFound:()=>advance(3,'/treasure-found.html'),
  returnToTitle(){
   try{
    const url=new URL(location.href);url.pathname=legacy?'/legacy.html':'/';
    url.searchParams.delete('room');
    location.replace(url.href);
   }catch(_){}
  }
 };
}
