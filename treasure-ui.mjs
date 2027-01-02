import {exchangeable,ticketCount} from './tickets.mjs?v=116';
import {en,t,natureName,rarityName,treasureName} from './i18n.mjs?v=116';
import {ITEMS,NATURES,RARITIES,total} from './state.mjs?v=116';
const $=id=>document.getElementById(id);
const el=(tag,cls,text)=>{let e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
let lastSignature='';
export function renderTreasureBook(state){
 const found=total(state);$('treasureCount').textContent=found+'/'+ITEMS.length;
 $('exchangeButton').disabled=!exchangeable(state).length; $('ticketsButton').disabled=!ticketCount(state);$('ticketCount').textContent=ticketCount(state);
 const dlg=$('treasures');if(dlg.classList.contains('hidden'))return;
 const sig=JSON.stringify([state.nature,state.lastTreasure,ITEMS.map(i=>state.bag[i[0]]||0)]);if(sig===lastSignature)return;lastSignature=sig;
 $('bookFound').textContent=found+' / '+ITEMS.length;$('bookBar').value=found;$('bookBar').max=ITEMS.length;$('bookNature').textContent=t('今の性格：','Personality: ')+natureName(state.nature);
 const last=ITEMS.find(i=>i[0]===state.lastTreasure&&state.bag[i[0]]);
 const recent=$('lastFind');recent.replaceChildren();recent.classList.toggle('hidden',!last);
 if(last){let im=el('img','lastFindImage');im.src=last[1];im.alt=treasureName(last);let words=el('div','lastFindWords');words.append(el('small','',t('さいごに見つけたたからもの','Latest treasure')),el('b','',treasureName(last)),el('span','',en?natureName(last[3])+' treasure':'「'+last[3]+'」のたからもの'),el('span','rarityTag rarity'+last[4],rarityName(last[4],RARITIES)));recent.append(im,words)}
 const fragment=document.createDocumentFragment();
 for(const [n,nature] of NATURES.entries()){
  const list=ITEMS.filter(i=>i[3]===nature),cnt=list.filter(i=>state.bag[i[0]]>0).length;
  const group=el('section','natureGroup');group.id='nature-'+n;group.classList.toggle('current',state.nature===nature);group.classList.toggle('complete',cnt===list.length);
  const title=el('div','natureGroupHeader');let h=el('h3','',natureName(nature));if(state.nature===nature)h.append(el('span','hereBadge',t('いま','Current')));title.append(h,el('span','groupCounter',cnt===list.length?'✓ '+cnt+' / '+list.length:cnt+' / '+list.length));group.append(title);
  const row=el('div','treasureGrid');
  for(const [j,item] of list.entries()){
   const qty=state.bag[item[0]]||0;let card=el('div','treasureSlot'+(qty?' discovered':' unknown'));card.setAttribute('aria-label',qty?treasureName(item)+(qty>1?t('、',', ')+qty+t('こ',' items'):''):natureName(nature)+' '+(j+1)+t('番、',', ')+rarityName(item[4],RARITIES)+t('、まだ見つかっていない',', not yet found'));
   if(qty){const img=el('img','treasureImage');img.src=item[1];img.alt='';img.loading='lazy';card.append(img,el('b','treasureName',treasureName(item)));if(qty>1)card.append(el('span','treasureQty','×'+qty));if(state.lastTreasure===item[0])card.classList.add('recentSlot')}
   else{card.append(el('div','unknownIcon','？'),el('span','unknownName',t('まだ見つからない','Not yet found')),el('small','slotId',String(n*10+j+1).padStart(3,'0')))}
   card.append(el('span','rarityTag rarity'+item[4],rarityName(item[4],RARITIES)));row.append(card);
  }group.append(row);fragment.append(group);
 }$('collection').replaceChildren(fragment);

}
export function openTreasureBook(state,{discovery=false}={}){const d=$('treasures');const banner=$('treasureDiscovery');if(banner){banner.textContent=t('たからものをみつけたよ！','Found a treasure!');banner.classList.toggle('hidden',!discovery);}d.classList.remove('hidden');renderTreasureBook(state);if(!d.open){if(typeof d.showModal==='function')d.showModal();else d.setAttribute('open','')}
 // Reset after native dialog focus and rendering, never animate from a previous scroll position.
 $('closeTreasures')?.focus?.({preventScroll:true});
 d.scrollTop=0;
}
export function closeTreasureBook(){const d=$('treasures');if(d.open&&typeof d.close==='function')d.close();else d.removeAttribute('open');d.classList.add('hidden')}
export function bindTreasureBook(getState){
 $('treasureButton').addEventListener('click',()=>openTreasureBook(getState()));
 $('closeTreasures').addEventListener('click',closeTreasureBook);
 $('treasures').addEventListener('close',()=>$('treasures').classList.add('hidden'));
 $('treasures').addEventListener('cancel',e=>{e.preventDefault();closeTreasureBook()});
}
