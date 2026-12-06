import {getConditions,type IslandPoint,type IslandState} from './engine';
import {atIslandFacility} from './islandFacilityApproach';
import {atRetailStand} from './islandRetailActions';
import {CLOTHES,CLOTHES_HOURS,LOOKS,LOOK_IDS,SEASON_LOOKS,readClothesWardrobe,type Look} from './islandClothesData';
export type ClothesResult='bought'|'equipped'|'removed'|'unchanged'|'too-far'|'closed'|'stale'|'unavailable'|'money'|'save-failed';
export type ClothesChoice=Readonly<{key:string;look:Look|'none';price:number}>;
export function clothesRound(s:IslandState){
 const {season,day,hour}=getConditions(s);
 return {season,open:hour>=CLOTHES_HOURS[0]&&hour<CLOTHES_HOURS[1],
  key:JSON.stringify([s.seed,s.mode,s.createdAt,s.avatar,day,season,s.clothesWardrobe?.revision??0])};
}
export function clothesQuote(s:IslandState,look:Look|'none'):ClothesChoice{
 const r=clothesRound(s),price=look==='none'||s.clothesWardrobe?.owned.includes(look)?0:LOOKS[look].price-(SEASON_LOOKS[r.season].id===look?4:0);
 return {key:r.key,look,price};
}
export function confirmClothes(s:IslandState,p:IslandPoint,c:ClothesChoice):{code:ClothesResult;next?:IslandState}{
 if(!atIslandFacility(s,CLOTHES)||!c||(c.look!=='none'&&!LOOK_IDS.includes(c.look)))return {code:'unavailable'};
 const r=clothesRound(s);if(!r.open)return {code:'closed'};
 if(!atRetailStand(p,1))return {code:'too-far'};
 if(c.key!==r.key||clothesQuote(s,c.look).price!==c.price)return {code:'stale'};
 const old=s.clothesWardrobe,wear=c.look==='none'?undefined:c.look;
 if(wear===old?.wear)return {code:'unchanged'};
 if(s.coins<c.price)return {code:'money'};
 const owned=old?.owned??[];
 const clothesWardrobe=readClothesWardrobe({version:1,revision:(old?.revision??0)+1,owned:wear&&!owned.includes(wear)?[...owned,wear]:owned,wear});
 if(!clothesWardrobe)return {code:'unavailable'};
 return {code:c.price?'bought':wear?'equipped':'removed',next:{...s,coins:s.coins-c.price,clothesWardrobe}};
}
