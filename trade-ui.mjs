import {t,en,CHARACTER_EN,rarityName,treasureName} from './i18n.mjs?v=118';
import {CHARACTERS} from './characters.mjs?v=118';
import {ITEMS,RARITIES,canRedeemTicket} from './state.mjs?v=118';
import {TICKET_IDS,TICKET_GROUPS,exchangeable,ticketChoices,ticketCount} from './tickets.mjs?v=118';
const $=id=>document.getElementById(id);
const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e};
const name=id=>en?CHARACTER_EN[id]?.name:CHARACTERS.find(c=>c.id===id)?.name;
const ticketName=id=>id==='dog'?t('おさんぽチケット','Walk ticket'):en?name(id)+' invitation':name(id)+'チケット';
const img=(src,cls)=>{const e=el('img',cls);e.src=src;e.alt='';return e};
const button=(txt,cls,fn)=>{const b=el('button',cls,txt);b.type='button';b.onclick=fn;return b};
let mode='exchange',itemId=null,choice=null,lastSignature='',hooks;
const dialog=()=>$('tradeDialog');
export function closeTrade(){
 const d=dialog();if(d.open)d.close();d.classList.add('hidden');lastSignature='';$('tradeNotice').textContent='';
}
function open(modeWanted){
 mode=modeWanted;itemId=null;choice=null;lastSignature='';$('tradeNotice').textContent='';
 const d=dialog();d.classList.remove('hidden');renderTrade();if(!d.open)d.showModal();d.scrollTop=0;
}
function switchMode(next){mode=next;lastSignature='';$('tradeNotice').textContent='';renderTrade();}
function ticketCard(id,cls=''){
 const c=el('div','ticketVisual '+cls);
 const picture=id==='dog'?el('span','ticketPortrait ticketDogIcon','🐾'):img(CHARACTERS.find(c=>c.id===id).portrait,'ticketPortrait');
 c.append(picture,el('span','ticketLabel',ticketName(id)));
 return c;
}
export function renderTrade(){
 if(!hooks||dialog().classList.contains('hidden'))return;
 const state=hooks.getState(),available=exchangeable(state),busy=hooks.busy();
 const tier=TICKET_GROUPS.findIndex(ids=>ids.includes(choice));
 const options=available.filter(i=>i[4]===tier);
 const valid=options.find(i=>i[0]===itemId);
 if(!valid)itemId=null;
 const sig=JSON.stringify([mode,itemId,choice,available.map(i=>[i[0],state.bag[i[0]]]),TICKET_IDS.map(i=>state.tickets?.[i]||0),busy,TICKET_IDS.map(i=>canRedeemTicket(state,i))]);
 if(sig===lastSignature)return;lastSignature=sig;
 $('tradeTitle').textContent=mode==='exchange'?t('こうかん','Exchange'):t('チケット','Tickets');
 $('tradeSpeech').textContent=mode==='exchange'?t('同じたからものが2こ以上あったら、1こをチケットにこうかんできるよ！','Have two or more of the same treasure? Trade one for an invitation!'):t('チケットを使うと、待たずにお友達をよべるよ。','Use an invitation to call a friend without waiting.');
 $('tradeExchange').setAttribute('aria-pressed',String(mode==='exchange'));
 $('tradeTickets').setAttribute('aria-pressed',String(mode==='tickets'));
 $('tradeTickets').textContent=t('チケット','Tickets')+' ('+ticketCount(state)+')';
 const root=$('tradeContent');root.replaceChildren();
 if(mode==='exchange'){
  root.append(el('h3','tradeHeading',t('ほしいチケットをえらぶ','Choose an invitation')));
  const grid=el('div','ticketGrid');
  for(const id of TICKET_IDS){
   const rarity=TICKET_GROUPS.findIndex(ids=>ids.includes(id));
   const b=button('','ticketOption',()=>{choice=id;itemId=null;renderTrade();});b.setAttribute('aria-pressed',String(choice===id));
   b.append(ticketCard(id,'tier'+rarity),el('span','rarityTag rarity'+rarity,rarityName(rarity,RARITIES)));grid.append(b);
  }
  root.append(grid);
  if(choice){
   root.append(el('h3','tradeHeading',t('こうかんするたからもの','Choose a treasure')));
   const label=rarityName(tier,RARITIES);
   root.append(el('p','tradeSummary',en?'Required rarity: '+label:'必要なレア度：'+label));
   if(!options.length)root.append(el('p','tradeEmpty',en?'You don’t have two or more of a treasure of this rarity yet.':'このレア度で2こ以上あるたからものは、まだないよ。'));
   const list=el('div','tradeItems');
   for(const item of options){
    const b=button('','tradeItem',()=>{itemId=item[0];renderTrade();});b.setAttribute('aria-pressed',String(itemId===item[0]));
    b.append(img(item[1],'tradeItemImage'),el('b','',treasureName(item)),el('span','rarityTag rarity'+item[4],rarityName(item[4],RARITIES)),el('span','tradeAmount',t('もっている数：','Owned: ')+state.bag[item[0]]));list.append(b);
   }
   if(options.length)root.append(list);
   const summary=el('p','tradeSummary',t('こうかんしても、図鑑には1こ以上残るよ。','At least one treasure will always stay in your book.'));
   if(options.length)root.append(summary);
   const exchange=button(t('1こをこうかんする','Exchange one treasure'),'tradePrimary',()=>{
    if(!itemId||!choice||!hooks.exchange(itemId,choice))return;
    $('tradeNotice').textContent=t('チケットをもらったよ！','You received an invitation!');mode='tickets';lastSignature='';renderTrade();dialog().scrollTop=0;
   });exchange.disabled=!valid;root.append(exchange);
  }
 }else{
  root.append(el('h3','tradeHeading',t('もっているチケット','Your invitations')));
  if(!ticketCount(state))root.append(el('p','tradeEmpty',t('まだチケットはないよ。','You don’t have any invitations yet.')));
  for(const id of TICKET_IDS){
   const count=Number(state.tickets?.[id])||0;if(!count)continue;
   const row=el('div','ticketHeld'),left=ticketCard(id,'tier'+TICKET_GROUPS.findIndex(ids=>ids.includes(id)));row.append(left,el('b','heldCount','×'+count));
   const use=button(t('よぶ（1枚）','Call (1 ticket)'),'tradePrimary',()=>{if(hooks.busy()||!canRedeemTicket(hooks.getState(),id))return;if(hooks.redeem(id)){closeTrade();hooks.closeBook();}});
   use.disabled=busy||!canRedeemTicket(state,id);row.append(use);if(id==='dog'&&!canRedeemTicket(state,id))row.append(el('small','tradeEmpty',t('犬がいないときに使えるよ。','Use this when no dog is visiting.')));root.append(row);
  }
  if(ticketCount(state)&&(busy||!TICKET_IDS.some(id=>canRedeemTicket(state,id))))root.append(el('p','tradeEmpty',t('お世話やお友達の訪問が終わったら使えるよ。','Use your ticket after the current care activity or visit ends.')));
 }
}
export function bindTrade(config){
 hooks=config;
 $('exchangeButton').onclick=()=>{if(exchangeable(hooks.getState()).length)open('exchange');};
 $('ticketsButton').onclick=()=>{if(ticketCount(hooks.getState()))open('tickets');};
 $('closeTrade').onclick=closeTrade;
 $('tradeExchange').onclick=()=>switchMode('exchange');$('tradeTickets').onclick=()=>switchMode('tickets');
 dialog().addEventListener('cancel',e=>{e.preventDefault();closeTrade();});dialog().addEventListener('close',()=>dialog().classList.add('hidden'));
}
