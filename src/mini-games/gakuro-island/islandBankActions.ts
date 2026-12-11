import {atIslandFacility} from './islandFacilityApproach';
import {canWalk,getConditions,getIslandForState,MAX_COINS,type IslandState} from './engine';
import {ISLAND_BANK_HOURS,ISLAND_BANK_RECEIPTS,MAX_ISLAND_BANK_COINS,parseIslandBank,sameIslandBank,type BankAction,type BankReceipt,type IslandBankLedger} from './islandBankData';
export function isAtIslandBank(state:IslandState){
 if(atIslandFacility(state,'facility-bank'))return true;
 const world=getIslandForState(state);
 return !state.bambooExpedition.active&&canWalk(world,state.position)&&world.entities.some(e=>e.id==='hall'&&
   Math.abs(e.x-state.position.x)+Math.abs(e.z-state.position.z)===1);
}
export function islandBankWindow(state:IslandState){
 const {day,hour,minute}=getConditions(state);
 return {day,minute:hour*60+minute,open:hour>=ISLAND_BANK_HOURS.open&&hour<ISLAND_BANK_HOURS.close};
}
export function islandBankLimit(state:IslandState,action:BankAction){
 const balance=state.bank?.balance??0;
 return action==='deposit'?Math.min(state.coins,MAX_ISLAND_BANK_COINS-balance):Math.min(balance,MAX_COINS-state.coins);
}
interface BankTicket{mode:IslandState['mode'];seed:string;createdAt:number;wallet:number;ledger?:IslandBankLedger;action:BankAction;amount:number}
export function sameIslandBankBasis(s:IslandState,t:BankTicket){
 return t.mode===s.mode&&t.seed===s.seed&&t.createdAt===s.createdAt&&t.wallet===s.coins&&sameIslandBank(s.bank,t.ledger);
}
export type BankFailure='unavailable'|'closed'|'amount'|'stale'|'save-failed';
export function prepareIslandBankTransfer(state:IslandState,action:BankAction,amount:number):{ticket:BankTicket}|{code:BankFailure}{
 if(!isAtIslandBank(state))return {code:'unavailable'};
 const now=islandBankWindow(state),last=state.bank?.receipts.at(-1);
 if(!now.open)return {code:'closed'};
 if(now.day<1||now.day>100_000||(last&&now.day*1440+now.minute<last.day*1440+last.minute)||
    (state.bank&&(!parseIslandBank(state.bank)||state.bank.revision>=Number.MAX_SAFE_INTEGER)))return {code:'unavailable'};
 if((action!=='deposit'&&action!=='withdraw')||!Number.isSafeInteger(amount)||amount<1||amount>islandBankLimit(state,action))return {code:'amount'};
 return {ticket:{mode:state.mode,seed:state.seed,createdAt:state.createdAt,wallet:state.coins,ledger:state.bank,action,amount}};
}
export function applyIslandBankTransfer(state:IslandState,t:BankTicket){
 if(!sameIslandBankBasis(state,t))return {code:'stale' as const};
 const check=prepareIslandBankTransfer(state,t.action,t.amount);
 if('code' in check)return check;
 const now=islandBankWindow(state),delta=t.action==='deposit'?t.amount:-t.amount,balance=(state.bank?.balance??0)+delta;
 const receipt:BankReceipt={action:t.action,amount:t.amount,day:now.day,minute:now.minute,balance};
 const bank:IslandBankLedger={version:1,balance,revision:(state.bank?.revision??0)+1,
   receipts:[...(state.bank?.receipts??[]),receipt].slice(-ISLAND_BANK_RECEIPTS)};
 return {state:{...state,bank,coins:state.coins-delta}};
}
export type {BankTicket};
