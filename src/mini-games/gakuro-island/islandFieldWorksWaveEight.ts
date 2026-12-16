import {canStepIslandSurface,canWalk,getTile,islandFacilityDoor,ISLAND_ITEMS,sellItem,type IslandPoint,type IslandState,type IslandWorld,type Item} from './engine';
import {farmPlots,harvestCrop,waterCrop} from './farm';
import {CROP_IDS,DISH_IDS,type CropId} from './farmCatalog';
import {FISH_IDS} from './fishCatalog';
import {SEA_IDS} from './seaCatalog';
import {isIslandDish,MEAL_ENERGY} from './islandPreparedMeals';
import {islandConstructionToolUnlocked} from './islandConstructionTutorialData';
import {applyIslandOutdoorEdit} from './islandOutdoorEdit';
import {OUTDOOR_FIXTURE_COSTS} from './islandOutdoorTopology';
import {SEED_SHOP,type SeedPackSize} from './islandSeedShopData';
import {seedQuote,seedShopOpen} from './islandSeedShopActions';
import {isIslandChannelTile} from './islandChannel';
import {isIslandPondTile} from './islandPondTopology';
import {getIslandTraversal} from './islandBridgeTopology';
export type FieldWork={kind:'garden';plot:string;work:'water'|'harvest'}|{kind:'lamp';point:IslandPoint}|{kind:'sell';quote:FieldSaleQuote}|{kind:'meal';id:string}|{kind:'paving';style:string};
export const FIELD_WORK_TOOLS={garden:'fieldGardenBasket',lamp:'fieldLampKey',sell:'fieldSalePurse',meal:'fieldMealBand',paving:'fieldPavingRoller'} as const;
const dirs=[['N',0,-1],['E',1,0],['S',0,1],['W',-1,0]] as const;
const key=(p:IslandPoint)=>p.x+','+p.z;
const distance=(a:IslandPoint,b:IslandPoint)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z);
const near=(p:IslandPoint)=>dirs.map(([dir,dx,dz])=>({dir,x:p.x+dx,z:p.z+dz}));
const away=(s:IslandState)=>Boolean(s.bambooExpedition.active||s.voyages?.active);
export const fieldWorkOwned=(s:IslandState,w:FieldWork)=>!away(s)&&s.inventory[FIELD_WORK_TOOLS[w.kind]]>0;
export const fieldGardenBeds=(s:IslandState)=>farmPlots(s).filter(p=>p.crop&&distance(s.position,p)<=1);
export function fieldGardenWork(s:IslandState,plot:string,work:'water'|'harvest'){
 if(!fieldWorkOwned(s,{kind:'garden',plot,work}))return {state:s,code:'too-far' as const};
 return work==='water'?waterCrop(s,plot):harvestCrop(s,plot);
}
export const fieldLampChoices=(s:IslandState)=>s.outdoorFixtures?.filter(p=>p.fixture==='outdoor-lantern'&&distance(s.position,p)===1)??[];
export const FIELD_SALE_ITEMS=['wood','stone','shell','flower',...CROP_IDS,...FISH_IDS,...SEA_IDS] as const satisfies readonly Item[];
export const FIELD_SALE_QUANTITIES=[1,2,3,4,5] as const;
export type FieldSaleQuote=Readonly<{item:Item;amount:number;coins:number;count:number;earned:number}>;
export function fieldSale(s:IslandState,world:IslandWorld,item:unknown,amount:unknown){
 const target=FIELD_SALE_ITEMS.find(k=>k===item),size=FIELD_SALE_QUANTITIES.find(k=>k===amount);
 const atShop=!away(s)&&world.entities.some(e=>e.id==='shop'&&distance(e,s.position)<=1);
 if(!target||!size)return {code:'invalid' as const,atShop};
 const quote={item:target,amount:size,coins:s.coins,count:s.inventory[target],earned:ISLAND_ITEMS[target].price*size};
 return {code:atShop?sellItem(s,target,size).code:'need-shop',quote,atShop};
}
export function acceptFieldSale(s:IslandState,q:FieldSaleQuote){
 if(!fieldWorkOwned(s,{kind:'sell',quote:q})||!FIELD_SALE_ITEMS.some(k=>k===q.item)||!FIELD_SALE_QUANTITIES.some(n=>n===q.amount)||
    s.coins!==q.coins||s.inventory[q.item]!==q.count||ISLAND_ITEMS[q.item].price*q.amount!==q.earned)return;
 return sellItem(s,q.item,q.amount);
}
export const portableMeals=(s:IslandState)=>DISH_IDS.filter(k=>s.inventory[k]>0);
export const fieldMealCheck=(s:IslandState,id:string)=>isIslandDish(id)&&s.inventory[id]>0?{id,energy:Math.min(MEAL_ENERGY,Number.MAX_SAFE_INTEGER-s.energy)}:null;
export const FIELD_SITE_FIXTURES=['low-fence','outdoor-bench','outdoor-lantern'] as const;
export type FieldSiteFixture=typeof FIELD_SITE_FIXTURES[number];
export function fieldBuildPreview(s:IslandState,fixture:FieldSiteFixture,direction:string){
 const costs=OUTDOOR_FIXTURE_COSTS[fixture],match=near(s.position).find(p=>p.dir===direction);
 const point=match?{x:match.x,z:match.z}:undefined;
 const code=!islandConstructionToolUnlocked(s.constructionTutorial,'outdoor')?'locked':
   !point?'invalid-tile':applyIslandOutdoorEdit(s,{kind:'place',point,fixture}).code;
 return {code,point,costs};
}
export function fieldSeedWallet(s:IslandState,w:IslandWorld,crop:CropId,quantity:SeedPackSize){
 const quote=seedQuote(s,{crop,quantity});
 return {quote,door:islandFacilityDoor(w,SEED_SHOP),open:seedShopOpen(s),affordable:!!quote&&quote.total<=s.coins,room:!!quote&&quote.stock+quote.quantity<=999};
}
export const FIELD_SHORE_KINDS=['sea','river','pond','channel'] as const;
export type FieldShoreKind=typeof FIELD_SHORE_KINDS[number];
export function fieldFootRoute(s:IslandState,target:IslandPoint|FieldShoreKind,blocks?:Parameters<typeof canStepIslandSurface>[3]){
 if(away(s))return null;
 const world=getIslandTraversal(s),start=s.position;
 if(!canWalk(world,start)||blocks?.(start))return null;
 type D=typeof dirs[number][0];type Visit={p:IslandPoint;back:number;dir?:D};
 const queue:Visit[]=[{p:start,back:-1}],seen=new Set([key(start)]);
 for(let i=0;i<queue.length;i++){
  const current=queue[i],p=current.p;
  const water=typeof target==='string'&&getTile(world,p.x,p.z)?.terrain!=='bridge'?near(p).find(q=>
   (isIslandPondTile(s,q)?'pond':isIslandChannelTile(s,q)?'channel':getTile(world,q.x,q.z)?.terrain)===target):undefined;
  if(water||typeof target!=='string'&&key(p)===key(target)){
   const path:IslandPoint[]=[],moves:D[]=[];
   for(let j=i;j>=0;j=queue[j].back){const v=queue[j];path.push(v.p);if(v.dir)moves.push(v.dir);}
   const route:{dir:D;count:number}[]=[];
   for(const dir of moves.reverse()){const last=route.at(-1);if(last?.dir===dir)last.count++;else route.push({dir,count:1});}
   return {p,water:water?{x:water.x,z:water.z}:undefined,path:path.reverse(),route,steps:moves.length};
  }
  for(const q of near(p))if(!seen.has(key(q))&&canStepIslandSurface(s,p,q,blocks)){
   seen.add(key(q));queue.push({p:{x:q.x,z:q.z},back:i,dir:q.dir});
  }
 }
 return null;
}
