import {getConditions,getIslandForState,INVENTORY_LIMIT,MAX_COINS,type IslandState} from './engine';
import {CROP_CATALOG,type CropId} from './farmCatalog';
import {isProduceShippingDay,isShippableCrop,MAX_PRODUCE_PARCEL_REVISION,type ProduceParcel} from './islandProduceShippingData';

export type ProduceShippingTicket=Readonly<Pick<IslandState,'mode'|'seed'|'createdAt'>&{day:number;revision:number}>;
export type ProduceShippingAction={kind:'ship';crop:CropId}|{kind:'recall'|'collect'};
export type ProduceShippingCode='shipped'|'recalled'|'collected'|'unavailable'|'stale'|'not-enough'|'not-ready'|'bag-full'|'coin-cap';
export function inspectProduceShipping(state:IslandState){
 const shop=getIslandForState(state).entities.find(e=>e.id==='shop');
 const day=getConditions(state).day,parcel=state.produceParcel;
 if((state.mode!=='real'&&state.mode!=='play')||!shop||state.bambooExpedition.active||
    !Number.isInteger(state.position.x)||!Number.isInteger(state.position.z)||
    Math.abs(state.position.x-shop.x)+Math.abs(state.position.z-shop.z)>1)return {code:'unavailable'} as const;
 if(!isProduceShippingDay(day)||state.mode==='real'&&state.clockMinutes<state.createdAt||
    parcel&&day<(parcel.status==='pending'?parcel.day:parcel.closedDay))return {code:'rollback',parcel} as const;
 const ticket={mode:state.mode,seed:state.seed,createdAt:state.createdAt,day,revision:parcel?.revision??0};
 if(parcel?.status==='pending')return {code:day>parcel.day?'ready':'pending',parcel,ticket} as const;
 return {code:'available',parcel,ticket} as const;
}
export function prepareProduceShipping(state:IslandState,ticket:ProduceShippingTicket,action:ProduceShippingAction):{state:IslandState;code:ProduceShippingCode}{
 const view=inspectProduceShipping(state),fail=(code:ProduceShippingCode)=>({state,code});
 if(!('ticket' in view))return fail('unavailable');
 const {parcel,ticket:now}=view;
 if(ticket.mode!==now.mode||ticket.seed!==now.seed||ticket.createdAt!==now.createdAt||ticket.day!==now.day||ticket.revision!==now.revision||
    now.revision>=MAX_PRODUCE_PARCEL_REVISION)return fail('stale');
 const revision=now.revision+1;
 if(action.kind==='ship'){
  if(view.code!=='available')return fail('not-ready');
  const {crop}=action;
  if(!isShippableCrop(crop)||state.inventory[crop]<1)return fail('not-enough');
  const produceParcel:ProduceParcel={revision,crop,day:now.day,status:'pending'};
  return {state:{...state,produceParcel,inventory:{...state.inventory,[crop]:state.inventory[crop]-1}},code:'shipped'};
 }
 if(!parcel||parcel.status!=='pending')return fail('not-ready');
 if(action.kind==='recall'){
  if(view.code!=='pending')return fail('not-ready');
  const {crop}=parcel;
  if(state.inventory[crop]>=INVENTORY_LIMIT)return fail('bag-full');
  return {state:{...state,produceParcel:{...parcel,status:'recalled',revision,closedDay:now.day},
   inventory:{...state.inventory,[crop]:state.inventory[crop]+1}},code:'recalled'};
 }
 if(action.kind!=='collect'||view.code!=='ready')return fail('not-ready');
 const amount=CROP_CATALOG[parcel.crop].price;
 if(state.coins+amount>MAX_COINS)return fail('coin-cap');
 return {state:{...state,produceParcel:{...parcel,status:'paid',revision,closedDay:now.day},coins:state.coins+amount},code:'collected'};
}
