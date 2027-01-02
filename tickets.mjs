import {ITEMS} from './treasures.mjs?v=114';
export const TICKET_GROUPS=Object.freeze([Object.freeze(['chibi','dog']),Object.freeze(['amedee','arahisa','ishikari']),Object.freeze(['bradley'])]);
export const TICKET_IDS=TICKET_GROUPS.flat();
const qty=x=>Number.isFinite(x)?Math.max(0,Math.floor(x)):0;
export function normalizeTickets(raw){return Object.fromEntries(TICKET_IDS.map(id=>[id,qty(raw?.[id])]));}
export function exchangeable(s){return ITEMS.filter(i=>qty(s.bag?.[i[0]])>=2);}
export function ticketCount(s){return TICKET_IDS.reduce((sum,id)=>sum+qty(s.tickets?.[id]),0);}
export function ticketChoices(itemId){return TICKET_GROUPS[ITEMS.find(i=>i[0]===itemId)?.[4]]??[];}
export function exchangeTreasure(s,itemId,ticketId){
 if(!ticketChoices(itemId).includes(ticketId)||qty(s.bag?.[itemId])<2)return false;
 s.tickets=normalizeTickets(s.tickets);s.bag[itemId]=qty(s.bag[itemId])-1;s.tickets[ticketId]++;return true;
}
