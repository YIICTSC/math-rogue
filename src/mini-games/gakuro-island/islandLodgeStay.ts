import {getConditions,type IslandState} from './engine';
import {isLodgeConstructionEntrance,type LodgeConstructionPreview} from './islandLodgeConstruction';
import {sameIslandLodgeBookmark,type IslandLodgeBookmark} from './islandLodgeBookmarkData';
import type {LodgeBookmarkOwner} from './islandLodgeBookmark';
import {dailyLodgeGuest,type LodgeGuestId} from './islandLodgeGuests';
import {LODGE_POSTCARD} from './islandLodgeSouvenirData';
import {islandLodgeStayHistory,parseIslandLodgeStay,sameIslandLodgeStay,type IslandLodgeStay} from './islandLodgeStayData';

export type LodgeStayClaim=Readonly<LodgeBookmarkOwner&IslandLodgeStay&{origin:IslandLodgeBookmark;guestId:LodgeGuestId}>;
export function islandLodgeStayReceipt(state:IslandState,view:LodgeConstructionPreview|undefined){
 const day=getConditions(state).day,record=state.lodgeStay;
 if(state.bambooExpedition.active||!state.lodgeConstruction||!view||view.code!=='active'||
    !sameIslandLodgeBookmark(state.lodgeConstruction.origin,view.record.origin)||
    !isLodgeConstructionEntrance(view,state.position))return {code:'unavailable'} as const;
 // The live calendar retains the latest recorded day, including during rollback.
 if(day<1||(state.mode==='real'&&state.clockMinutes<state.createdAt)||record&&record.day>day)return {code:'rollback'} as const;
 if(record?.day===day)return {code:'stayed',record} as const;
 return {code:'available',base:{seed:state.seed,mode:state.mode,createdAt:state.createdAt,day,guestId:dailyLodgeGuest(state.seed,day),origin:view.record.origin}} as const;
}
export function prepareIslandLodgeStay(state:IslandState,view:LodgeConstructionPreview|undefined,claim:LodgeStayClaim){
 const receipt=islandLodgeStayReceipt(state,view);
 if(receipt.code!=='available')return {code:receipt.code,state};
 const {base}=receipt;
 const record=parseIslandLodgeStay(claim);
 if(!record||claim.seed!==base.seed||claim.mode!==base.mode||claim.createdAt!==base.createdAt||
    record.day!==base.day||claim.guestId!==base.guestId||!sameIslandLodgeBookmark(claim.origin,base.origin))return {code:'stale' as const,state};
 const history=islandLodgeStayHistory(record,islandLodgeStayHistory(state.lodgeStay,state.lodgeStayHistory));
 return {code:'ready' as const,state:{...state,lodgeStay:record,lodgeStayHistory:history},record};
}

export type LodgePostcardClaim=Readonly<LodgeBookmarkOwner&{origin:IslandLodgeBookmark;stay:IslandLodgeStay}>;
export function lodgePostcardOffer(state:IslandState,view:LodgeConstructionPreview|undefined){
 const receipt=islandLodgeStayReceipt(state,view);
 if(receipt.code==='unavailable'||!state.lodgeConstruction)return {code:'unavailable'} as const;
 if(state.lodgeSouvenir===LODGE_POSTCARD)return {code:'owned'} as const;
 if(receipt.code!=='stayed')return {code:'unavailable'} as const;
 const {seed,mode,createdAt}=state;
 return {code:'available',claim:{seed,mode,createdAt,origin:state.lodgeConstruction.origin,stay:receipt.record}} as const;
}
export function prepareLodgePostcard(state:IslandState,view:LodgeConstructionPreview|undefined,claim:LodgePostcardClaim){
 const offer=lodgePostcardOffer(state,view);
 if(offer.code!=='available')return {code:offer.code,state};
 const current=offer.claim;
 if(claim.seed!==current.seed||claim.mode!==current.mode||claim.createdAt!==current.createdAt||
    !sameIslandLodgeBookmark(claim.origin,current.origin)||!sameIslandLodgeStay(claim.stay,current.stay))return {code:'stale' as const,state};
 return {code:'ready' as const,state:{...state,lodgeSouvenir:LODGE_POSTCARD}};
}
