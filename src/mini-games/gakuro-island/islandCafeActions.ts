import {atIslandFacility} from './islandFacilityApproach';
import {canWalk,getConditions,getIslandForState,MAX_COINS,type IslandPoint,type IslandState} from './engine';
import {CAFE_HOURS,cafeRecipe,parseIslandCafe,sameIslandCafe,type IslandCafeLedger} from './islandCafeData';
import {freePositionAllowed,movementCell} from './freeMovement';

export const CAFE_WIDTH=7,CAFE_DEPTH=6,CAFE_DOOR={x:3,z:5};
export const CAFE_COUNTER={x:3,z:1};
export const CAFE_FURNITURE=[{x:1,z:3},{x:5,z:3},CAFE_COUNTER] as const;
const distance=(a:IslandPoint,b:IslandPoint)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z);
export const cafeWalkable=(p:IslandPoint)=>Number.isInteger(p.x)&&Number.isInteger(p.z)&&p.x>=0&&p.z>=0&&p.x<CAFE_WIDTH&&p.z<CAFE_DEPTH&&
 !CAFE_FURNITURE.some(f=>distance(f,p)===0);
export const atCafeCounter=(pos:IslandPoint)=>freePositionAllowed(pos,cafeWalkable)&&distance(movementCell(pos),CAFE_COUNTER)===1;
export function islandCafeEntrance(s:IslandState){
 if(atIslandFacility(s,'facility-cafe'))return true;
 const world=getIslandForState(s),hall=world.entities.find(e=>e.id==='hall');
 return Boolean(hall&&!s.bambooExpedition.active&&canWalk(world,s.position)&&distance(hall,s.position)===1);
}
const seedIndex=(seed:string)=>[...seed].reduce((n,c)=>(n+(c.codePointAt(0)??0))%3,0);
export function cafeMenu(state:IslandState){
 const {day,hour}=getConditions(state),menu=((day-1+seedIndex(state.seed))%3) as 0|1|2;
 const open=hour>=CAFE_HOURS.open&&hour<CAFE_HOURS.close;
 const completed=state.cafe?.day===day?state.cafe.receipts.map(e=>e.order):[];
 return {day,open,menu,completed,orders:[0,1,2].map(i=>cafeRecipe(menu,i)!)};
}
interface CafeTicket{day:number;menu:number;index:number;seed:string;createdAt:number;mode:IslandState['mode'];coins:number;stock:number;ledger?:IslandCafeLedger}
export function sameCafeTicket(state:IslandState,t:CafeTicket){
 const entry=cafeRecipe(t.menu,t.index);
 return Boolean(entry&&state.seed===t.seed&&state.createdAt===t.createdAt&&state.mode===t.mode&&state.coins===t.coins&&state.inventory[entry.dish]===t.stock&&sameIslandCafe(state.cafe,t.ledger));
}
export type CafeCode='too-far'|'closed'|'wait'|'already'|'not-enough'|'wallet-full'|'stale'|'save-failed';
export function prepareCafeServing(state:IslandState,position:IslandPoint,index:number):{ticket:CafeTicket}|{code:CafeCode}{
 if(!islandCafeEntrance(state)||!atCafeCounter(position))return {code:'too-far'};
 const view=cafeMenu(state);
 if(!view.open)return {code:'closed'};
 if(view.day<1||view.day>100_000||(state.cafe&&(!parseIslandCafe(state.cafe)||state.cafe.day>view.day)))return {code:'wait'};
 const entry=cafeRecipe(view.menu,index);
 if(!entry)return {code:'wait'};
 if(view.completed.includes(entry.order))return {code:'already'};
 const stock=state.inventory[entry.dish];
 if(!Number.isSafeInteger(stock)||stock<entry.servings)return {code:'not-enough'};
 if(!Number.isSafeInteger(state.coins)||state.coins<0||state.coins+entry.coins>MAX_COINS)return {code:'wallet-full'};
 return {ticket:{day:view.day,menu:view.menu,index,seed:state.seed,createdAt:state.createdAt,mode:state.mode,coins:state.coins,stock,ledger:state.cafe}};
}
export function applyCafeServing(state:IslandState,position:IslandPoint,ticket:CafeTicket){
 const view=cafeMenu(state);
 if(view.day!==ticket.day||view.menu!==ticket.menu||!sameCafeTicket(state,ticket))return {code:'stale' as const};
 const fresh=prepareCafeServing(state,position,ticket.index);
 if('code'in fresh)return fresh;
 const receipt=cafeRecipe(ticket.menu,ticket.index)!;
 const previous=state.cafe?.day===ticket.day?state.cafe.receipts:[];
 const cafe:IslandCafeLedger={version:1,day:ticket.day,receipts:[...previous,receipt]};
 return {state:{...state,cafe,coins:state.coins+receipt.coins,inventory:{...state.inventory,[receipt.dish]:ticket.stock-receipt.servings}},receipt};
}
export type {CafeTicket};
