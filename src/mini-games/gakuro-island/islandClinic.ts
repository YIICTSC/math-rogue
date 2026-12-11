import {newStudio,publishedStudio,type StudioPlan} from './islandDesignStudio.ts';
import type {VillaIdentity} from './islandVillaLayout';
export const CLINIC='facility-clinic';
export const CLINIC_NAME=['木もれび診療所','Sunbeam clinic','こもれび しんりょうじょ'] as const;
export const CLINIC_DESK=7;
export const clinicRoom:StudioPlan={...newStudio(),finished:true,pieces:{bed:11,lamp:4,counter:CLINIC_DESK},options:{...newStudio().options,wall:1,floor:1,light:1}};
export function clinicVisitPlan(identity:VillaIdentity,storage?:Pick<Storage,'getItem'>):StudioPlan {
 const published=publishedStudio(identity,'clinic',storage);
 if(!published)return clinicRoom;
 const {site,wall,floor,light,season,time,weather}=published.options;
 // Reception gameplay keeps its own fixtures and walkable positions.
 return {...clinicRoom,options:{...clinicRoom.options,site,wall,floor,light,season,time,weather}};
}
export const CLINIC_ROUNDS=[
 {prompt:['葉っぱのラベルを見つけよう。','Find the leaf label.','はっぱの ラベルを みつけよう。'],answer:'leaf'},
 {prompt:['三角のラベルはどれ？','Which label is a triangle?','さんかくの ラベルは どれ？'],answer:'triangle'},
 {prompt:['最後は、星のラベル。','Find the star label to finish.','さいごは ほしの ラベルだよ。'],answer:'star'},
] as const;
const clinicKey=(id:VillaIdentity)=>'gakuro-island:clinic-sticker:v1:'+encodeURIComponent(JSON.stringify([id.mode,id.seed,id.createdAt]));
type DB=Pick<Storage,'getItem'|'setItem'>;
export function clinicHasSticker(id:VillaIdentity,db?:Pick<Storage,'getItem'>){try{return (db??localStorage).getItem(clinicKey(id))==='complete';}catch{return false;}}
export function saveClinicSticker(id:VillaIdentity,db?:DB){
 try{const s=db??localStorage,k=clinicKey(id);if(s.getItem(k)!=='complete')s.setItem(k,'complete');return true;}catch{return false;}
}
export function nextClinicRound(round:number,choice:unknown){
 return CLINIC_ROUNDS[round]?.answer===choice?round+1:round;
}
export function nearClinicDesk(tile:number){
 return Number.isInteger(tile)&&tile>=0&&tile<25&&Math.abs(tile%5-(CLINIC_DESK%5))+Math.abs(Math.floor(tile/5)-Math.floor(CLINIC_DESK/5))===1;
}
