import {advance,maxFocus,maxHp,note,recover,type Adventure,type Garden} from './state';
import {addressKey,dayAt} from './world';
import {GOOD_IDS,type Good} from './content';
import {PANTRY_PROPS} from './pantry';
import {dailySurface} from './outdoor';
import {enterSurface} from './delve.ts';
import {CROP_TYPES,CROP_SPEC,cropHours,cropStage,cropYield,validCrops,type Crop,type CropKind} from './crops';
import {NEST_PROP,FEED_PROP,HEN_PRICE,henFacilities,henComfort,henPlan,validHens,type Hens} from './livestock';
import {yardHens} from './yardHens';
import {MEALS,MEAL_IDS,mealRecipe,type MealId} from './provisions';
import {canEat,cookDish,eatDish,eatHomesteadRation,homesteadMealPortions,knowsMeal,packHomesteadMeal} from './life';
import {cellAt,cellXY,footprint,propFor,shapeOf,structurePiece,resourceOf,costOf,fits,owner,furnitureMovePreview,moveFurniture,canStand,canWalk,wallAt,editPlot,editEdgeWall,buildWallPerimeter,yardRooms,expandYard,yardSide,yardNeighbor,edgeGeometry,validPlot,validWalls,validTerrain,validWater,validRoomSettings,type YardSide,type EdgeDirection} from './plot';

/** The starting meadow is a real walkable field independent from town plots. */
export const HOMESTEAD_SIDE=15;
export const HOMESTEAD_STAGES=['walk','gather','camp','cook','bedroll','rest','combat','floor','walls','door','furnish','deed','tax','exit','complete'] as const;
export type HomesteadStage=typeof HOMESTEAD_STAGES[number];
export type Homestead={stage:HomesteadStage;active:boolean;cell:number;direction:number;yard:Garden;regrowth:Record<string,number>;mushrooms:number;woodGathered:number;fruitGathered:number;mushroomGathered:number;campfire:boolean;bedroll:boolean;deedDay?:number;taxNextDay?:number;taxPaid:number;storage?:HomesteadStorage;garden?:HomesteadGarden;gardenWater?:number;hens?:Hens};
export const fieldCell=(x:number,y:number)=>y*HOMESTEAD_SIDE+x;
export const fieldXY=(cell:number)=>({x:cell%HOMESTEAD_SIDE,y:Math.floor(cell/HOMESTEAD_SIDE)});
export const HOMESTEAD_SITES={camp:fieldCell(3,3),bedroll:fieldCell(3,4),foe:fieldCell(6,6),build:fieldCell(2,3),post:fieldCell(4,1),road:fieldCell(11,3),spring:fieldCell(4,4)};
export const HOMESTEAD_RESOURCES=[
 {id:'oak-west',cell:fieldCell(5,1),kind:'wood'},{id:'oak-middle',cell:fieldCell(6,3),kind:'wood'},
 {id:'pine-east',cell:fieldCell(7,2),kind:'wood'},{id:'pine-south',cell:fieldCell(5,6),kind:'wood'},
 {id:'oak-ridge',cell:fieldCell(10,1),kind:'wood'},{id:'pine-ridge',cell:fieldCell(12,7),kind:'wood'},
 {id:'oak-grove',cell:fieldCell(9,10),kind:'wood'},{id:'pine-grove',cell:fieldCell(3,11),kind:'wood'},
 {id:'berry-bank',cell:fieldCell(5,2),kind:'fruit'},{id:'berry-path',cell:fieldCell(8,4),kind:'fruit'},
 {id:'berry-meadow',cell:fieldCell(12,11),kind:'fruit'},
 {id:'mushroom-edge',cell:fieldCell(4,5),kind:'mushroom'},{id:'mushroom-grove',cell:fieldCell(8,8),kind:'mushroom'},
 {id:'mushroom-ridge',cell:fieldCell(13,10),kind:'mushroom'},
] as const;
export type HomesteadResource=typeof HOMESTEAD_RESOURCES[number];
export type HomesteadOp='enter'|'step'|'harvest'|'camp'|'cook'|'bedroll'|'rest'|'combat'|'floor'|'walls'|'door'|'furnish'|'deed'|'tax'|'exit'|'water'|'sell-timber'|'expand'|'lay-floor'|'lay-bed'|'wall-place'|'wall-door'|'wall-toggle'|'wall-remove'|'remove-piece'|'place-piece'|'rotate-piece'|'storage-deposit'|'storage-withdraw'|'prepare-meal'|'table-meal'|'garden-build'|'garden-remove'|'garden-fill'|'garden-sow'|'garden-water'|'garden-harvest'|'hen-adopt'|'hen-feed'|'hen-collect';
export type HomesteadAction={type:'homestead';revision:number;operation:HomesteadOp;direction?:number;resource?:string;cell?:number;edge?:EdgeDirection;target?:YardSide;quote?:number;piece?:number;material?:number;expected?:number;good?:HomesteadStorageGood;amount?:number;meal?:HomesteadMealId;crop?:CropKind;plantedAt?:number;henCycle?:number};
const point=(n:unknown):n is number=>Number.isSafeInteger(n)&&Number(n)>=0&&Number(n)<HOMESTEAD_SIDE**2;
const whole=(n:unknown,max=Number.MAX_SAFE_INTEGER):n is number=>Number.isSafeInteger(n)&&Number(n)>=0&&Number(n)<=max;
const distance=(a:number,b:number)=>{const p=fieldXY(a),q=fieldXY(b);return Math.abs(p.x-q.x)+Math.abs(p.y-q.y)};
const close=(a:number,b:number)=>distance(a,b)<=1;
const edges:EdgeDirection[]=[-5,1,5,-1];
const BED=10000184;
export const HOMESTEAD_FURNITURE=[32,10000004,10000036,10000032,10000128,10000184,10000196,10000216,10000188,10000112,10000192,NEST_PROP,FEED_PROP] as const;
export const HOMESTEAD_MATERIALS=[0,1,2] as const;
const homesteadPiece=(piece:number)=>HOMESTEAD_MATERIALS.some(m=>structurePiece(m,0)===piece)||HOMESTEAD_FURNITURE.some(id=>piece>=id&&piece<id+4&&Number.isInteger(piece));
const isRoad=(c:number)=>{const p=fieldXY(c);return p.y===3&&p.x>=5};
const protectedCell=(c:number)=>reservedCells.has(c)||isRoad(c);
const toField=(local:number)=>{const p=cellXY(local);return fieldCell(p.x,p.y)};
/**
 * Furniture art is anchored to the saved placement, but painted in the
 * frontmost occupied tile's depth layer. Rear walls of every occupied tile
 * must be painted first, and near walls/actors must still cover furniture.
 * Neither the saved position nor any collision/footprint data is changed.
 */
export function homesteadFurnitureLayers(h:Homestead){
 const side=yardSide(h.yard.plot);
 return (h.yard.plot??[]).flatMap((stack,anchor)=>{
  const piece=stack.at(-1);if(piece===undefined||!propFor(piece))return [];
  const occupied=footprint(anchor,piece,side);if(!occupied.length)return [];
  // Rectangular footprints are row-major: the final cell is also the
  // unique maximum x+y in the orthographic isometric projection.
  return [{cell:toField(anchor),depthCell:toField(occupied[occupied.length-1]),piece}];
 });
}
export function homesteadPlacement(s:Adventure,cell:number,piece:number){
 const h=s.homestead;if(!h||h.stage!=='complete'||!point(cell)||!close(h.cell,cell)||!homesteadPiece(piece)||protectedCell(cell))return false;
 const side=yardSide(h.yard.plot),c=homeCell(h,cell),cells=footprint(c,piece,side);
 if(!cells.length||cells.some(i=>protectedCell(toField(i))||homesteadGardenAt(h,toField(i)))||!!propFor(piece)&&cells.some(i=>toField(i)===h.cell))return false;
 if(propFor(piece)&&cells.some(i=>h.yard.plot?.[i]?.length!==1||shapeOf(h.yard.plot[i][0])!==0))return false;
 if(!propFor(piece)&&h.yard.plot?.[c]?.length)return false;
 return s.goods[resourceOf(piece)]>=costOf(piece)&&fits(h.yard.plot,c,piece,h.yard.terrain,h.yard.water,h.yard.walls);
}
export function homesteadRotation(s:Adventure,cell:number,direction:number,expected:number){
 const h=s.homestead;if(!h||h.stage!=='complete'||!point(cell)||!close(h.cell,cell)||!whole(direction,3))return null;
 const side=yardSide(h.yard.plot),c=homeCell(h,cell),anchor=owner(h.yard.plot,c),prop=propFor(expected);
 if(anchor<0||!prop||!HOMESTEAD_FURNITURE.some(id=>id===prop.id))return null;
 const target=prop.id+direction,cells=footprint(anchor,target,side);
 if(!cells.length||cells.some(i=>protectedCell(toField(i))||homesteadGardenAt(h,toField(i))||toField(i)===h.cell||!h.yard.plot?.[i]?.length||shapeOf(h.yard.plot[i][0])!==0))return null;
 return furnitureMovePreview(h.yard,c,anchor,direction,expected);
}
const homeCell=(h:Homestead,c:number)=>{const p=fieldXY(c);return cellAt(p.x,p.y,yardSide(h.yard.plot))};
// Keep stored stock with each physical furnishing, not in the town's shared
// pantry. Field coordinates are stable through estate expansion and rotation.
export type HomesteadStorageGood=Good|'mushroom';
export type HomesteadStock=Partial<Record<HomesteadStorageGood,number>>;
export type HomesteadStorage=Record<number,HomesteadStock>;
export const HOMESTEAD_STORAGE_GOODS:readonly HomesteadStorageGood[]=[...GOOD_IDS,'mushroom'];
const foodGoods:readonly HomesteadStorageGood[]=['fish','grain','meat','ration','honey','egg','vegetable','berry','mushroom'];
const STORAGE_CABINET=10000032,STORAGE_CHEST=10000128;
const storedCount=(stock:HomesteadStock|undefined)=>HOMESTEAD_STORAGE_GOODS.reduce((n,k)=>n+(stock?.[k]??0),0);
function storageFixture(h:Homestead,cell:number){
 if(!point(cell))return null;
 const local=homeCell(h,cell),piece=h.yard.plot?.[local]?.at(-1),prop=piece===undefined?undefined:propFor(piece);
 if(!prop||piece===undefined||prop.id!==STORAGE_CABINET&&prop.id!==STORAGE_CHEST)return null;
 const capacity=PANTRY_PROPS.get(prop.id)!;
 return {cell,local,piece,prop,capacity,allowed:prop.id===STORAGE_CABINET?foodGoods:HOMESTEAD_STORAGE_GOODS};
}
export const homesteadCarried=(s:Adventure,g:HomesteadStorageGood)=>g==='mushroom'?s.homestead?.mushrooms??0:s.goods[g];
const carriedLimit=(g:HomesteadStorageGood)=>g==='mushroom'?40:Number.MAX_SAFE_INTEGER;
export function homesteadStorageView(s:Adventure,cell:number){
 const h=s.homestead;
 if(!h?.active||h.stage!=='complete'||!homesteadHere(s)||distance(h.cell,cell)!==1)return null;
 const f=storageFixture(h,cell);if(!f)return null;
 const from=fieldXY(cell),to=fieldXY(h.cell),dx=to.x-from.x,dy=to.y-from.y;
 const direction=(dx===1?1:dx===-1?-1:dy===1?5:-5) as EdgeDirection;
 // Includes an outer property edge: a closed door or wall still blocks
 // reaching into a cupboard from outside the owned footprint.
 const wall=wallAt(h.yard.walls,f.local,direction,yardSide(h.yard.plot));
 if(wall&&(wall.kind!=='door'||!wall.open))return null;
 const stock=h.storage?.[cell]??{},count=storedCount(stock);
 return {...f,stock,count,free:f.capacity-count};
}
export function homesteadNearbyStorage(s:Adventure){
 const h=s.homestead;if(!h)return [];
 const p=fieldXY(h.cell);
 return [[0,-1],[1,0],[0,1],[-1,0]].flatMap(([dx,dy])=>{
  const x=p.x+dx,y=p.y+dy;
  if(x<0||x>=HOMESTEAD_SIDE||y<0||y>=HOMESTEAD_SIDE)return [];
  const v=homesteadStorageView(s,fieldCell(x,y));return v?[v]:[];
 });
}
export function homesteadStorageCanTransfer(s:Adventure,cell:number,piece:number,g:HomesteadStorageGood,amount:number,deposit:boolean){
 const v=homesteadStorageView(s,cell);
 if(!v||v.piece!==piece||!v.allowed.includes(g)||!whole(amount,v.capacity)||amount===0)return false;
 const carry=homesteadCarried(s,g),stored=v.stock[g]??0;
 return deposit?carry>=amount&&v.free>=amount:stored>=amount&&carry<=carriedLimit(g)-amount;
}
function transferStorage(s:Adventure,h:Homestead,a:HomesteadAction){
 const deposit=a.operation==='storage-deposit',cell=a.cell,g=a.good,amount=a.amount,piece=a.expected;
 if(cell===undefined||g===undefined||amount===undefined||piece===undefined||!homesteadStorageCanTransfer(s,cell,piece,g,amount,deposit))return false;
 const stock=(h.storage??={})[cell]??={},carry=homesteadCarried(s,g),remaining=(stock[g]??0)+(deposit?amount:-amount);
 if(g==='mushroom')h.mushrooms=carry+(deposit?-amount:amount);
 else s.goods[g]=carry+(deposit?-amount:amount);
 if(remaining)stock[g]=remaining;else delete stock[g];
 if(Object.keys(stock).length)h.storage[cell]=stock;else delete h.storage[cell];
 if(!Object.keys(h.storage).length)delete h.storage;
 // A local inventory transfer does not consume food, time or tax.
 return true;
}
function validHomesteadStorage(h:Homestead){
 if(h.storage===undefined)return true;
 if(h.stage!=='complete'||!h.storage||typeof h.storage!=='object'||Array.isArray(h.storage)||!Object.keys(h.storage).length)return false;
 return Object.entries(h.storage).every(([key,stock])=>{
  const cell=Number(key);if(!point(cell)||String(cell)!==key||!stock||typeof stock!=='object'||Array.isArray(stock))return false;
  const f=storageFixture(h,cell);return !!f&&Object.keys(stock).length>0&&Object.entries(stock).every(([good,n])=>f.allowed.includes(good as HomesteadStorageGood)&&whole(n,f.capacity)&&n>0)&&storedCount(stock)<=f.capacity;
 });
}
export function homesteadStoredAt(h:Homestead,cell:number){
 const local=homeCell(h,cell),anchor=owner(h.yard.plot,local);
 return anchor<0?0:storedCount(h.storage?.[toField(anchor)]);
}

// Use the same regional food ledger and effects as town recipes. Pot and oven
// have distinct recipe families; the dining table consumes actual carried food.
export type HomesteadMealId=MealId|'meadow-ration'|'ration';
const OVEN=10000112,POT=10000192,TABLE=10000188;
const OVEN_MEALS:readonly MealId[]=['bell-bento','herb-pie','tide-rice','ridge-bread','cinder-skewer','moon-cakes'];
const POT_MEALS=MEAL_IDS.filter(id=>!OVEN_MEALS.includes(id));
export function homesteadKitchenView(s:Adventure,cell:number){
 const h=s.homestead;if(!h?.active||h.stage!=='complete'||!homesteadHere(s)||s.hp<=0||!point(cell)||distance(h.cell,cell)!==1)return null;
 const local=homeCell(h,cell),anchor=owner(h.yard.plot,local);if(anchor<0)return null;
 const piece=h.yard.plot?.[anchor]?.at(-1),prop=piece===undefined?undefined:propFor(piece);if(piece===undefined||!prop)return null;
 const kind=prop.id===POT?'pot':prop.id===OVEN?'oven':prop.id===TABLE?'table':null;if(!kind)return null;
 const from=fieldXY(cell),to=fieldXY(h.cell);
 const direction=(to.x>from.x?1:to.x<from.x?-1:to.y>from.y?5:-5) as EdgeDirection;
 const wall=wallAt(h.yard.walls,local,direction,yardSide(h.yard.plot));
 if(wall&&(wall.kind!=='door'||!wall.open))return null;
 const meals:readonly HomesteadMealId[]=kind==='pot'?['meadow-ration',...POT_MEALS]:kind==='oven'?OVEN_MEALS:['ration',...MEAL_IDS];
 return {cell,anchor:toField(anchor),piece,prop,kind,meals};
}
export function homesteadNearbyKitchen(s:Adventure){
 const h=s.homestead;if(!h)return [];
 const p=fieldXY(h.cell),seen=new Set<number>();
 return [[0,-1],[1,0],[0,1],[-1,0]].flatMap(([dx,dy])=>{
  const x=p.x+dx,y=p.y+dy;if(x<0||x>=HOMESTEAD_SIDE||y<0||y>=HOMESTEAD_SIDE)return [];
  const v=homesteadKitchenView(s,fieldCell(x,y));if(!v||seen.has(v.anchor))return [];seen.add(v.anchor);return [v];
 });
}
export function homesteadMealCount(s:Adventure,id:HomesteadMealId){
 return id==='ration'||id==='meadow-ration'?s.goods.ration:s.journey.meals[id]??0;
}
export function homesteadMealCost(id:HomesteadMealId):HomesteadStock{
 return id==='ration'?{}:id==='meadow-ration'?{berry:1,mushroom:1,timber:1}:Object.hasOwn(MEALS,id)?{...mealRecipe(id).cost,timber:1}:{};
}
export function homesteadMealKnown(s:Adventure,id:HomesteadMealId){
 return id==='ration'||id==='meadow-ration'||Object.hasOwn(MEALS,id)&&knowsMeal(s,id);
}
export function homesteadMealYield(s:Adventure,id:HomesteadMealId){
 return id==='ration'?0:id==='meadow-ration'?1:Object.hasOwn(MEALS,id)?homesteadMealPortions(s,id):0;
}
export function homesteadCanMeal(s:Adventure,cell:number,piece:number,id:HomesteadMealId,eat:boolean){
 const v=homesteadKitchenView(s,cell);if(!v||v.piece!==piece||!v.meals.includes(id)||eat!==(v.kind==='table'))return false;
 if(eat)return homesteadMealCount(s,id)>0&&canEat(s);
 return homesteadMealKnown(s,id)&&homesteadMealYield(s,id)>0&&(id!=='meadow-ration'||Number.isSafeInteger(s.goods.ration+1))&&
  Object.entries(homesteadMealCost(id)).every(([g,n])=>homesteadCarried(s,g as HomesteadStorageGood)>=n!);
}
function doHomesteadMeal(s:Adventure,a:HomesteadAction){
 const id=a.meal,cell=a.cell,piece=a.expected,eat=a.operation==='table-meal';
 if(id===undefined||cell===undefined||piece===undefined||!homesteadCanMeal(s,cell,piece,id,eat))return false;
 if(eat)return id==='ration'?eatHomesteadRation(s):id!=='meadow-ration'&&eatDish(s,id,true);
 return id==='meadow-ration'?packHomesteadMeal(s):id!=='ration'&&cookDish(s,id,true);
}

// Each prepared growing bed owns its physical field cell. Its contents are not
// tied to a mutable yard array index or shared with a town/OneBlock garden.
export type HomesteadGarden=Record<number,{crop?:Crop}>;
export const HOMESTEAD_GARDEN_COST=1,HOMESTEAD_WATER_CAPACITY=6;
export const homesteadGardenAt=(h:Homestead,cell:number)=>h.garden?.[cell];
function gardenGround(h:Homestead,cell:number){
 if(!point(cell)||protectedCell(cell))return false;
 const local=homeCell(h,cell);
 return local>=0&&!h.yard.plot?.[local]?.length&&owner(h.yard.plot,local)<0&&!h.yard.water?.[local]&&!h.yard.terrain?.[local];
}
function gardenReach(h:Homestead,cell:number){
 if(!point(cell)||distance(h.cell,cell)!==1)return false;
 const local=homeCell(h,cell);if(local<0)return false;
 const from=fieldXY(cell),to=fieldXY(h.cell);
 const direction=(to.x>from.x?1:to.x<from.x?-1:to.y>from.y?5:-5) as EdgeDirection;
 const wall=wallAt(h.yard.walls,local,direction,yardSide(h.yard.plot));
 return !wall||wall.kind==='door'&&wall.open;
}
function gardenAvailable(s:Adventure){const h=s.homestead;return !!h?.active&&h.stage==='complete'&&homesteadHere(s)&&s.hp>0;}
export function homesteadGardenCanBuild(s:Adventure,cell:number){
 const h=s.homestead;return !!h&&gardenAvailable(s)&&gardenGround(h,cell)&&gardenReach(h,cell)&&!homesteadGardenAt(h,cell)&&s.goods.timber>=HOMESTEAD_GARDEN_COST;
}
export function homesteadGardenView(s:Adventure,cell:number){
 const h=s.homestead;if(!h||!gardenAvailable(s)||!gardenReach(h,cell)||!gardenGround(h,cell))return null;
 const bed=homesteadGardenAt(h,cell);if(!bed)return null;
 const crop=bed.crop;
 return {cell,crop,stage:crop?cropStage(crop,s.time):null,remaining:crop?Math.max(0,crop.ready-s.time):0,yield:crop?cropYield(crop):0};
}
export function homesteadNearbyGarden(s:Adventure){
 const h=s.homestead;if(!h)return [];
 const p=fieldXY(h.cell);
 return [[0,-1],[1,0],[0,1],[-1,0]].flatMap(([dx,dy])=>{
  const x=p.x+dx,y=p.y+dy;if(x<0||y<0||x>=HOMESTEAD_SIDE||y>=HOMESTEAD_SIDE)return [];
  const view=homesteadGardenView(s,fieldCell(x,y));return view?[view]:[];
 });
}
export function homesteadGardenCanFill(s:Adventure){return gardenAvailable(s)&&!!s.homestead&&close(s.homestead.cell,HOMESTEAD_SITES.spring)&&(s.homestead.gardenWater??0)<HOMESTEAD_WATER_CAPACITY;}
export function homesteadGardenCanSow(s:Adventure,cell:number,kind:CropKind){
 const v=homesteadGardenView(s,cell);return !!v&&!v.crop&&CROP_TYPES.includes(kind)&&s.goods.seed>=1;
}
export function homesteadGardenCanWater(s:Adventure,cell:number,started:number){
 const v=homesteadGardenView(s,cell);return !!v?.crop&&v.crop.started===started&&!v.crop.watered&&v.remaining>0&&(s.homestead?.gardenWater??0)>0;
}
export function homesteadGardenCanHarvest(s:Adventure,cell:number,started:number){
 const v=homesteadGardenView(s,cell);return !!v?.crop&&v.crop.started===started&&v.remaining===0&&Number.isSafeInteger(s.goods[CROP_SPEC[v.crop.kind].good]+v.yield)&&Number.isSafeInteger(s.counters.harvests+1);
}
export function homesteadGardenCanRemove(s:Adventure,cell:number){
 const v=homesteadGardenView(s,cell);return !!v&&!v.crop&&Number.isSafeInteger(s.goods.timber+HOMESTEAD_GARDEN_COST);
}
function applyHomesteadGarden(s:Adventure,h:Homestead,a:HomesteadAction){
 if(a.operation==='garden-fill'){
  if(!homesteadGardenCanFill(s))return false;
  h.gardenWater=HOMESTEAD_WATER_CAPACITY;
  prompt(s,'泉で畑用の水を汲んだ（6回分）。','Filled the garden watering supply (6 uses).','いずみで はたけの みずを くんだ（6かいぶん）。');return true;
 }
 const cell=a.cell;if(!point(cell))return false;
 if(a.operation==='garden-build'){
  if(!homesteadGardenCanBuild(s,cell))return false;
  s.goods.timber-=HOMESTEAD_GARDEN_COST;(h.garden??={})[cell]={};
  prompt(s,'畑を整えた。種をまこう。','Prepared a garden bed. Ready to sow.','はたけを ととのえた。たねを まこう。');return true;
 }
 const bed=homesteadGardenAt(h,cell);if(!bed)return false;
 if(a.operation==='garden-remove'){
  if(!homesteadGardenCanRemove(s,cell))return false;
  delete h.garden![cell];if(!Object.keys(h.garden!).length)delete h.garden;
  s.goods.timber+=HOMESTEAD_GARDEN_COST;return true;
 }
 if(a.operation==='garden-sow'){
  if(a.crop===undefined||!homesteadGardenCanSow(s,cell,a.crop))return false;
  s.goods.seed--;bed.crop={kind:a.crop,started:s.time,ready:s.time+cropHours(a.crop,s.time),watered:false,bonus:0};advance(s,1);
  const name=CROP_SPEC[a.crop].name;prompt(s,name[0]+'の種をまいた。旅の間にも育つ。','Sowed '+name[1]+'. It grows while you travel.',(name[2]??name[0])+'の たねを まいた。たびの あいだも そだつよ。');return true;
 }
 const crop=bed.crop;if(!crop||a.plantedAt===undefined)return false;
 if(a.operation==='garden-water'){
  if(!homesteadGardenCanWater(s,cell,a.plantedAt))return false;
  const water=h.gardenWater!-1;if(water)h.gardenWater=water;else delete h.gardenWater;
  crop.watered=true;advance(s,1);prompt(s,'畑に水をやった。収穫量＋1。','Watered the crop. Harvest yield +1.','はたけに みずを あげた。とれる かず＋1。');return true;
 }
 if(a.operation==='garden-harvest'){
  if(!homesteadGardenCanHarvest(s,cell,a.plantedAt))return false;
  const quantity=cropYield(crop),spec=CROP_SPEC[crop.kind];s.goods[spec.good]+=quantity;s.counters.harvests++;
  delete bed.crop;advance(s,1);prompt(s,spec.name[0]+'を'+quantity+'個収穫した。','Harvested '+quantity+' '+spec.name[1]+'.',(spec.name[2]??spec.name[0])+'を '+quantity+'こ とった。');return true;
 }
 return false;
}
// The meadow has its own flock; never put it in the town's Garden save.
export function homesteadHenFacilities(h:Homestead){
 return henFacilities({...h.yard,level:yardSide(h.yard.plot)>=7?2:1});
}
export function homesteadHenActors(h:Homestead){
 const side=yardSide(h.yard.plot),blocked=Array.from({length:side**2},(_,i)=>i).filter(i=>protectedCell(toField(i))||!!homesteadGardenAt(h,toField(i))||toField(i)===h.cell);
 return yardHens({...h.yard,level:side>=7?2:1,hens:h.hens},blocked).map(v=>({...v,cell:toField(v.cell)}));
}
export function homesteadHenFixtureLocked(h:Homestead,cell:number){
 if(!h.hens)return false;
 const local=homeCell(h,cell),anchor=owner(h.yard.plot,local);
 const id=propFor(h.yard.plot?.[anchor]?.at(-1)??-1)?.id;
 // Keep all poultry fixtures until a future explicit flock relocation system.
 return id===NEST_PROP||id===FEED_PROP;
}
export function homesteadHenView(s:Adventure,cell:number){
 const h=s.homestead;if(!h||!gardenAvailable(s)||!gardenReach(h,cell))return null;
 const local=homeCell(h,cell),anchor=owner(h.yard.plot,local),piece=h.yard.plot?.[anchor]?.at(-1);
 const id=piece===undefined?undefined:propFor(piece)?.id;
 if(piece===undefined||id!==NEST_PROP&&id!==FEED_PROP)return null;
 const facilities=homesteadHenFacilities(h),hens=h.hens,plan=hens?henPlan(hens,s.time):null;
 return {cell,anchor:toField(anchor),piece,kind:id===FEED_PROP?'feed':'nest',facilities,hens,plan,comfort:hens?henComfort(hens,s.time):0,remaining:hens?.cycle?Math.max(0,hens.cycle.ready-s.time):0};
}
export function homesteadNearbyHens(s:Adventure){
 const h=s.homestead;if(!h)return [];
 const p=fieldXY(h.cell),seen=new Set<number>();
 return [[0,-1],[1,0],[0,1],[-1,0]].flatMap(([dx,dy])=>{
  const x=p.x+dx,y=p.y+dy;if(x<0||x>=HOMESTEAD_SIDE||y<0||y>=HOMESTEAD_SIDE)return [];
  const v=homesteadHenView(s,fieldCell(x,y));if(!v||seen.has(v.anchor))return [];seen.add(v.anchor);return [v];
 });
}
export function homesteadCanHen(s:Adventure,cell:number,piece:number,operation:HomesteadOp,cycle?:number){
 const v=homesteadHenView(s,cell);if(!v||v.piece!==piece||!v.facilities.capacity)return false;
 const h=v.hens;
 if(operation==='hen-adopt')return v.kind==='feed'&&!h?.cycle&&(h?.count??0)<v.facilities.capacity&&s.gold>=HEN_PRICE;
 if(operation==='hen-feed')return v.kind==='feed'&&!!h&&!h.cycle&&s.goods.grain>=h.count;
 return operation==='hen-collect'&&v.kind==='nest'&&!!h?.cycle&&h.cared===cycle&&v.remaining===0&&Number.isSafeInteger(s.goods.egg+h.cycle.eggs);
}
function applyHomesteadHen(s:Adventure,h:Homestead,a:HomesteadAction){
 if(!point(a.cell)||a.expected===undefined||!homesteadCanHen(s,a.cell,a.expected,a.operation,a.henCycle))return false;
 if(a.operation==='hen-adopt'){
  s.gold-=HEN_PRICE;h.hens={count:(h.hens?.count??0)+1,comfort:h.hens?henComfort(h.hens,s.time):2,cared:s.time};advance(s,1);
  prompt(s,'拠点に鶏を迎えた。−'+HEN_PRICE+' G','A hen joins your homestead. −'+HEN_PRICE+' G','きょてんに にわとりを むかえた。');return true;
 }
 const hens=h.hens!;
 if(a.operation==='hen-feed'){
  const plan=henPlan(hens,s.time);s.goods.grain-=hens.count;hens.cared=s.time;hens.comfort=plan.comfort;hens.cycle={ready:s.time+plan.hours,eggs:plan.eggs};advance(s,1);
  prompt(s,'穀物を与え、巣を整えた。','Fed the hens and tidied their nests.','こくもつを あげて すを ととのえた。');return true;
 }
 const eggs=hens.cycle!.eggs;delete hens.cycle;s.goods.egg+=eggs;advance(s,1);
 prompt(s,'卵を'+eggs+'個集めた。','Collected '+eggs+' eggs.','たまごを '+eggs+'こ あつめた。');return true;
}
function validHomesteadHens(s:Adventure,h:Homestead){
 if(h.hens===undefined)return true;
 return h.stage==='complete'&&validHens(h.hens,s.time)&&h.hens.count<=homesteadHenFacilities(h).capacity&&
  Object.keys(h.hens).every(k=>['count','comfort','cared','cycle'].includes(k))&&(!h.hens.cycle||Object.keys(h.hens.cycle).length===2);
}

function validHomesteadGarden(s:Adventure,h:Homestead){
 if(h.gardenWater!==undefined&&(h.stage!=='complete'||!whole(h.gardenWater,HOMESTEAD_WATER_CAPACITY)||h.gardenWater===0))return false;
 if(h.garden===undefined)return true;
 if(h.stage!=='complete'||!h.garden||typeof h.garden!=='object'||Array.isArray(h.garden)||!Object.keys(h.garden).length)return false;
 const starts=new Set<number>();
 return Object.entries(h.garden).every(([key,bed])=>{
  const cell=Number(key);if(!point(cell)||String(cell)!==key||cell===h.cell||!gardenGround(h,cell)||!bed||typeof bed!=='object'||Array.isArray(bed)||Object.keys(bed).some(k=>k!=='crop'))return false;
  const crop=bed.crop;if(crop===undefined)return true;
  if(!validCrops([crop],s.time)||crop.bonus!==0||crop.protected!==undefined||crop.selection!==undefined||Object.keys(crop).length!==5||starts.has(crop.started))return false;
  starts.add(crop.started);return true;
 });
}

const reservedCells=new Set<number>([HOMESTEAD_SITES.camp,HOMESTEAD_SITES.bedroll,HOMESTEAD_SITES.post,HOMESTEAD_SITES.road,HOMESTEAD_SITES.spring,...HOMESTEAD_RESOURCES.map(r=>r.cell)]);
export function homesteadBuildAllowed(h:Homestead,cell:number,operation:HomesteadOp,edge?:EdgeDirection){
 if(!point(cell)||protectedCell(cell))return false;
 const side=yardSide(h.yard.plot),c=homeCell(h,cell);if(c<0)return false;
 const reserved=(local:number)=>{const p=cellXY(local);return protectedCell(fieldCell(p.x,p.y));};
 if(operation==='lay-floor'&&homesteadGardenAt(h,cell))return false;
 if(operation==='lay-bed'&&footprint(c,BED,side).some(i=>reserved(i)||homesteadGardenAt(h,toField(i))))return false;
 if(operation==='wall-place'&&edge!==undefined){const n=yardNeighbor(c,edge,side);if(n>=0&&reserved(n))return false;}
 return true;
}
const starterCells=(h:Homestead)=>[[1,1],[2,1],[1,2],[2,2]].map(([x,y])=>cellAt(x,y,yardSide(h.yard.plot)));
const starterDoor=(h:Homestead)=>cellAt(2,2,yardSide(h.yard.plot));
const starterBed=(h:Homestead)=>cellAt(1,1,yardSide(h.yard.plot));
export const homesteadActive=(s:Pick<Adventure,'homestead'>)=>s.homestead?.active===true;
export const homesteadTraining=(s:Pick<Adventure,'homestead'>)=>!!s.homestead&&s.homestead.stage!=='complete';
export function newHomestead():Homestead{return {stage:'walk',active:true,cell:fieldCell(3,3),direction:2,yard:{level:1,planted:[],plot:Array.from({length:25},()=>[])},regrowth:{},mushrooms:0,woodGathered:0,fruitGathered:0,mushroomGathered:0,campfire:false,bedroll:false,taxPaid:0};}
export function homesteadHere(s:Adventure){return !!s.homestead?.deedDay&&addressKey(s.location)===addressKey(s.homeGate)&&!s.delve&&!s.regionExpedition&&!s.outpostVisit&&s.fallenAt===null;}
export function homesteadReady(s:Adventure,r:HomesteadResource){const h=s.homestead;return !!h&&dayAt(s.time)>=(h.regrowth[r.id]??0);}
export function homesteadStep(h:Homestead,d:number){
 if(!whole(d,3))return -1;
 const p=fieldXY(h.cell),x=p.x+[0,1,0,-1][d],y=p.y+[-1,0,1,0][d];
 if(x<0||y<0||x>=HOMESTEAD_SIDE||y>=HOMESTEAD_SIDE)return -1;
 const target=fieldCell(x,y);
 if(HOMESTEAD_RESOURCES.some(r=>r.kind==='wood'&&r.cell===target)||homesteadGardenAt(h,target))return -1;
 const a=homeCell(h,h.cell),b=homeCell(h,target);
 // The tree or stump is a solid meadow landmark; food is low-growing.
 // Every resource is accessible from an adjacent walkable tile.
 if(a>=0&&b>=0&&!canWalk(h.yard.plot,a,b,h.yard.terrain,h.yard.water,h.yard.walls))return -1;
 if(a<0&&b>=0){if(!canStand(h.yard.plot,b,h.yard.water))return -1;const wall=wallAt(h.yard.walls,b,edges[(d+2)%4],yardSide(h.yard.plot));if(wall&&(wall.kind!=='door'||!wall.open))return -1;}
 if(a>=0&&b<0){const wall=wallAt(h.yard.walls,a,edges[d],yardSide(h.yard.plot));if(wall&&(wall.kind!=='door'||!wall.open))return -1;}
 return target;
}
export function homesteadBedNearby(h:Homestead){
 if(h.bedroll&&close(h.cell,HOMESTEAD_SITES.bedroll))return true;
 const current=homeCell(h,h.cell),side=yardSide(h.yard.plot);
 if(current<0)return false;
 return !!h.yard.plot?.some((stack,anchor)=>stack.some(p=>propFor(p)?.id===BED)&&footprint(anchor,stack.at(-1)!,side).some(c=>{
  const from=fieldXY(h.cell),to=cellXY(c),dx=to.x-from.x,dy=to.y-from.y;if(Math.abs(dx)+Math.abs(dy)!==1)return false;
  const d=(dx===1?1:dx===-1?-1:dy===1?5:-5) as EdgeDirection;
  const wall=wallAt(h.yard.walls,current,d,side);return !wall||wall.kind==='door'&&wall.open;
 }));
}
export function homesteadNearby(s:Adventure){return HOMESTEAD_RESOURCES.filter(r=>s.homestead&&close(s.homestead.cell,r.cell)&&homesteadReady(s,r))}
export const homesteadTaxDue=(s:Adventure)=>{
 const h=s.homestead;if(!h?.taxNextDay)return 0;
 const periods=dayAt(s.time)<h.taxNextDay?0:Math.floor((dayAt(s.time)-h.taxNextDay)/7)+1;
 return periods*homesteadTaxRate(h);
};
export const homesteadTaxRate=(h:Homestead)=>2+(yardSide(h.yard.plot)-5)/2;
export function homesteadExpansion(h:Homestead){const side=yardSide(h.yard.plot);return side<15?{side:(side+2) as YardSide,gold:(side-3)*4,timber:side-1}:null;}
export function validHomestead(s:Adventure){
 const h=s.homestead;if(h===undefined)return true;
 if(!h||typeof h!=='object'||s.tutorial!==undefined||!HOMESTEAD_STAGES.includes(h.stage)||typeof h.active!=='boolean'||!point(h.cell)||!whole(h.direction,3)||!h.yard||
    h.yard.level!==1||!Array.isArray(h.yard.planted)||h.yard.planted.length!==0||!h.yard.plot||!validPlot(h.yard.plot)||!validWalls(h.yard.walls,h.yard)||!validTerrain(h.yard.terrain,h.yard.plot)||!validWater(h.yard.water,h.yard.plot)||!validRoomSettings(h.yard.roomSettings,h.yard)||
    Object.keys(h.yard).some(k=>!['level','planted','plot','walls','terrain','water','roomSettings'].includes(k))||h.yard.plot.some(stack=>stack.some(p=>h.stage==='complete'?!homesteadPiece(p):p!==0&&p!==BED))||
    !whole(h.mushrooms,40)||!whole(h.woodGathered)||!whole(h.fruitGathered)||!whole(h.mushroomGathered)||typeof h.campfire!=='boolean'||typeof h.bedroll!=='boolean'||!whole(h.taxPaid)||
    !h.regrowth||typeof h.regrowth!=='object'||Array.isArray(h.regrowth)||Object.entries(h.regrowth).some(([id,day])=>!HOMESTEAD_RESOURCES.some(r=>r.id===id)||!whole(day,dayAt(s.time)+1)||day<1))return false;
 const i=HOMESTEAD_STAGES.indexOf(h.stage),deed=HOMESTEAD_STAGES.indexOf('tax');
 if(i>=deed){if(!whole(h.deedDay,dayAt(s.time))||!h.deedDay||!whole(h.taxNextDay,dayAt(s.time)+7)||h.taxNextDay!<h.deedDay)return false;}
 else if(h.deedDay!==undefined||h.taxNextDay!==undefined||h.taxPaid!==0)return false;
 if(i<deed&&!h.active||h.stage!=='complete'&&!h.active||h.active&&(addressKey(s.location)!==addressKey(s.homeGate)||!!s.regionExpedition||!!s.outpostVisit||!!s.delve&&(h.stage!=='combat'||s.delve.surface!==true)))return false;
 if((i>HOMESTEAD_STAGES.indexOf('camp'))!==h.campfire||(i>HOMESTEAD_STAGES.indexOf('bedroll'))!==h.bedroll)return false;
 if(i>HOMESTEAD_STAGES.indexOf('gather')&&(h.woodGathered<20||h.fruitGathered<2||h.mushroomGathered<2))return false;
 if((h.stage==='exit'||h.stage==='complete')&&h.taxPaid<2)return false;
 if(h.stage!=='complete'&&yardSide(h.yard.plot)!==5)return false;
 // Legacy wood floors and the legacy bed are retained wherever W133 accepted them.
 // New furnishings and finishes may never occupy meadow resources or the road.
 for(const [anchor,stack] of h.yard.plot.entries()){
  if(stack.some(p=>p!==0&&p!==BED&&footprint(anchor,p,yardSide(h.yard.plot)).some(i=>protectedCell(toField(i)))))return false;
  const top=stack.at(-1);if(top!==undefined&&top!==BED&&propFor(top)&&footprint(anchor,top,yardSide(h.yard.plot)).some(i=>!h.yard.plot?.[i]?.length||shapeOf(h.yard.plot[i][0])!==0))return false;
 }

 for(const [id,wall] of Object.entries(h.yard.walls??{})){
  if(!HOMESTEAD_MATERIALS.some(m=>m===wall.material)||h.stage!=='complete'&&wall.material!==0)return false;
  const g=edgeGeometry(Number(id),yardSide(h.yard.plot));
  if(wall.material!==0&&g&&[g.front,g.back].some(i=>i!==null&&protectedCell(toField(i))))return false;
 }
 if(!validHomesteadStorage(h)||!validHomesteadGarden(s,h)||!validHomesteadHens(s,h))return false;
 const c=homeCell(h,h.cell);if(c>=0&&!canStand(h.yard.plot,c,h.yard.water))return false;
 return true;
}
const prompt=(s:Adventure,ja:string,en:string,kana:string)=>note(s,[ja,en,kana],'good');
function drink(s:Adventure){s.frontier.hydration=s.time;prompt(s,'泉の水を飲んだ。','You drink fresh spring water.','いずみの みずを のんだ。');return true;}
function cook(s:Adventure,h:Homestead){
 if(!h.campfire||!close(h.cell,HOMESTEAD_SITES.camp)||!s.goods.berry||!h.mushrooms||!s.goods.timber)return false;
 s.goods.berry--;h.mushrooms--;s.goods.timber--;
 advance(s,1);s.lastMealAt=s.time;s.fatigue=Math.max(0,s.fatigue-3);recover(s,8,5);
 prompt(s,'木苺とキノコを焚き火で調理して食べた。','You cook and eat berries and mushrooms over the campfire.','きいちごと きのこを たきびで りょうりした。');return true;
}
const next=(h:Homestead,stage:HomesteadStage)=>{h.stage=stage;return true;};
const readySite=(h:Homestead,site:keyof typeof HOMESTEAD_SITES)=>close(h.cell,HOMESTEAD_SITES[site]);
function starter(s:Adventure,h:Homestead,operation:HomesteadOp){
 if(!readySite(h,'build'))return false;
 const tiles=starterCells(h),yard=h.yard;
 if(operation==='floor'){
  if(tiles.some(c=>yard.plot?.[c]?.length)||s.goods.timber<4)return false;
  for(const c of tiles)if(!editPlot(yard,s.goods,c,0))return false;
  prompt(s,'木材4個で家の床4マスを張った。','You lay four wooden floor tiles using four timber.','もくざい4こで ゆかを はった。');return next(h,'walls');
 }
 if(operation==='walls'){
  if(!buildWallPerimeter(yard,s.goods,tiles[0],tiles[3],0))return false;
  prompt(s,'木の壁で部屋を囲んだ。屋根ができた。','You enclose a room with wooden walls and a roof.','きの かべで へやを かこんだ。');return next(h,'door');
 }
 if(operation==='door'){
  if(!editEdgeWall(yard,s.goods,starterDoor(h),5,'door')||!editEdgeWall(yard,s.goods,starterDoor(h),5,'toggle'))return false;
  prompt(s,'南側に開く玄関を取り付けた。','You install an open south-facing entrance.','みなみがわに とびらを つけた。');return next(h,'furnish');
 }
 if(operation==='furnish'){
  if(!editPlot(yard,s.goods,starterBed(h),BED)||!yardRooms(yard).some(r=>r.roofHeight!==null&&r.boundary.some(id=>yard.walls?.[id]?.kind==='door')))return false;
  prompt(s,'寝台を置いて、簡素な自宅が完成した。','You place a bed and finish your first home.','ベッドを おいて、じぶんの いえが できた。');return next(h,'deed');
 }
 return false;
}
export function applyHomestead(s:Adventure,a:HomesteadAction){
 const h=s.homestead;if(!h||a.revision!==s.revision||s.delve||s.regionExpedition||s.outpostVisit||s.fallenAt!==null)return false;
 if(a.operation==='enter'){
  if(h.active||h.stage!=='complete'||!homesteadHere(s))return false;
  h.active=true;h.cell=HOMESTEAD_SITES.road;
  prompt(s,'街道を通って自分の拠点へ戻った。','You follow the road back to your homestead.','かいどうを とおって きょてんへ もどった。');return true;
 }
 if(!h.active||addressKey(s.location)!==addressKey(s.homeGate))return false;
 const phase=h.stage,free=phase==='complete';
 if(a.operation==='step'){
  const target=homesteadStep(h,a.direction!);if(target<0)return false;
  h.cell=target;h.direction=a.direction!;
  return phase==='walk'?next(h,'gather'):true;
 }
 if(a.operation==='water')return readySite(h,'spring')?drink(s):false;
 if(a.operation==='harvest'){
  if(phase==='walk'||phase==='combat')return false;
  const r=HOMESTEAD_RESOURCES.find(r=>r.id===a.resource);if(!r||!close(h.cell,r.cell)||!homesteadReady(s,r))return false;
  if(r.kind==='mushroom'&&h.mushrooms>38)return false;
  h.regrowth[r.id]=dayAt(s.time)+1;
  if(r.kind==='wood'){s.goods.timber+=5;h.woodGathered+=5;prompt(s,'木材を5個集めた。','Gathered 5 timber.','もくざいを5こ あつめた。')}
  else if(r.kind==='fruit'){s.goods.berry+=2;h.fruitGathered+=2;prompt(s,'木苺を2個採った。','Picked 2 wild berries.','きいちごを2こ とった。')}
  else{h.mushrooms+=2;h.mushroomGathered+=2;prompt(s,'食べられるキノコを2個採った。','Picked 2 edible mushrooms.','たべられる きのこを2こ とった。')}
  advance(s,1);s.fatigue=Math.min(9,s.fatigue+1);
  if(phase==='gather'&&h.woodGathered>=20&&h.fruitGathered>=2&&h.mushroomGathered>=2)h.stage='camp';
  return true;
 }
 if(a.operation==='camp'&&phase==='camp'&&readySite(h,'camp')&&!h.campfire&&s.goods.timber>=1){s.goods.timber--;h.campfire=true;prompt(s,'薪で焚き火を作った。','You make a campfire with timber.','まきで たきびを つくった。');return next(h,'cook');}
 if(a.operation==='cook'&&(phase==='cook'||free)){if(!cook(s,h))return false;return free||next(h,'bedroll');}
 if(a.operation==='bedroll'&&phase==='bedroll'&&readySite(h,'bedroll')&&!h.bedroll&&s.goods.timber>=1){s.goods.timber--;h.bedroll=true;prompt(s,'枝で簡易の寝床を作った。','You make a simple bedroll from branches.','えだで ねどこを つくった。');return next(h,'rest');}
 if(a.operation==='rest'&&(phase==='rest'||free)){
  if(!homesteadBedNearby(h))return false;
  advance(s,6);recover(s,14,12);s.fatigue=Math.max(0,s.fatigue-5);prompt(s,'寝床で休んだ。','Rested for six hours.','ねどこで 6じかん やすんだ。');return free||next(h,'combat');
 }
 if(a.operation==='combat'&&phase==='combat'&&readySite(h,'foe')){
  const trip=dailySurface(s);if(!trip||!enterSurface(s,trip.cell,false))return false;
  for(const enemy of (s as Adventure).delve?.encounter?.enemies??[]){enemy.max=Math.min(enemy.max,10);enemy.hp=enemy.max;enemy.power=Math.min(enemy.power,2);}
  return true;
 }
 if(a.operation===phase&&['floor','walls','door','furnish'].includes(phase))return starter(s,h,a.operation);
 if(a.operation==='deed'&&phase==='deed'&&readySite(h,'post')){
  h.deedDay=dayAt(s.time);h.taxNextDay=dayAt(s.time);
  prompt(s,'開拓の利権証を受け取った。最初の土地税は2 G、以後7日ごとに納めよう。','You receive a settlement deed. First land tax: 2 G; then every seven days.','とちの けんりを えて、7にちごとに ぜいを おさめる。');return next(h,'tax');
 }
 if(a.operation==='sell-timber'&&(phase==='tax'||free)&&readySite(h,'post')&&s.goods.timber>=3){s.goods.timber-=3;s.gold+=3;prompt(s,'測量杭の窓口で余った木材3個を3 Gで売った。','Sold three spare timber for 3 G at the survey post.','もくざい3こを 3 Gで うった。');return true;}
 if(a.operation==='tax'&&(phase==='tax'||free)&&readySite(h,'post')){
  const due=homesteadTaxDue(s);if(due<=0||a.quote!==due||s.gold<due||h.taxNextDay===undefined)return false;
  s.gold-=due;h.taxPaid+=due;h.taxNextDay+=7*(due/homesteadTaxRate(h));
  prompt(s,'土地税 '+due+' G を納めた。','Paid '+due+' G in land tax.','とちぜいを '+due+' G おさめた。');return free||next(h,'exit');
 }
 if(a.operation==='exit'&&(phase==='exit'||free)&&h.cell===HOMESTEAD_SITES.road){h.active=false;h.stage='complete';prompt(s,'自宅を残し、街道を通って町へ向かった。','Your home remains as you follow the road to town.','いえを のこし、まちへ むかった。');return true;}
 if(!free)return false;
 if(a.operation==='storage-deposit'||a.operation==='storage-withdraw')return transferStorage(s,h,a);
 if(a.operation==='prepare-meal'||a.operation==='table-meal')return doHomesteadMeal(s,a);
 if(['hen-adopt','hen-feed','hen-collect'].includes(a.operation))return applyHomesteadHen(s,h,a);
 if(['garden-build','garden-remove','garden-fill','garden-sow','garden-water','garden-harvest'].includes(a.operation))return applyHomesteadGarden(s,h,a);
 if(a.operation==='expand'&&readySite(h,'post')){
  const q=homesteadExpansion(h);
  if(!q||homesteadTaxDue(s)>0||a.target!==q.side||a.quote!==q.gold||s.gold<q.gold||s.goods.timber<q.timber||!expandYard(h.yard,q.side as Exclude<YardSide,5>))return false;
  s.gold-=q.gold;s.goods.timber-=q.timber;prompt(s,'建築用地を '+q.side+'×'+q.side+' に拡張した。','The deed now covers '+q.side+'×'+q.side+' tiles.','とちを '+q.side+'×'+q.side+' に ひろげた。');return true;
 }
 if(!point(a.cell)||!close(h.cell,a.cell))return false;
 const c=homeCell(h,a.cell);if(c<0)return false;
 const yard=h.yard,stack=yard.plot?.[c]??[],own=a.cell===h.cell;
 if(['lay-floor','lay-bed','wall-place'].includes(a.operation)&&!homesteadBuildAllowed(h,a.cell,a.operation,a.edge))return false;
 if(a.operation==='place-piece'&&a.piece!==undefined&&homesteadPlacement(s,a.cell,a.piece))return editPlot(yard,s.goods,c,a.piece);
 if(a.operation==='rotate-piece'){
  if(a.expected===undefined||a.direction===undefined)return false;
  const move=homesteadRotation(s,a.cell,a.direction,a.expected);
  return !!move&&moveFurniture(yard,c,move.target,a.direction,a.expected);
 }
 if(a.operation==='lay-floor'&&!stack.length)return editPlot(yard,s.goods,c,0);
 if(a.operation==='lay-bed'&&!own&&stack.length===1&&stack[0]===0&&!footprint(c,BED,yardSide(yard.plot)).some(i=>toField(i)===h.cell))return editPlot(yard,s.goods,c,BED);
 if(a.operation==='remove-piece')return !homesteadHenFixtureLocked(h,a.cell)&&!homesteadStoredAt(h,a.cell)&&editPlot(yard,s.goods,c,null);
 if(a.edge===undefined||!edges.includes(a.edge))return false;
 if(a.operation==='wall-place'&&(a.material===undefined||HOMESTEAD_MATERIALS.some(m=>m===a.material)))return editEdgeWall(yard,s.goods,c,a.edge,'place',a.material??0);
 if(a.operation==='wall-door')return editEdgeWall(yard,s.goods,c,a.edge,'door');
 if(a.operation==='wall-toggle')return editEdgeWall(yard,s.goods,c,a.edge,'toggle');
 if(a.operation==='wall-remove')return editEdgeWall(yard,s.goods,c,a.edge,'remove');
 return false;
}
export function observeHomestead(prior:Adventure,s:Adventure){
 if(prior.homestead?.stage!=='combat'||!prior.delve?.encounter||s.delve||s.homestead?.stage!=='combat')return;
 if(s.counters.combats>prior.counters.combats||s.counters.pacified>prior.counters.pacified){s.homestead.stage='floor';delete s.surfaceTrip;prompt(s,'戦闘の練習が終わった。自宅を建てよう。','Combat practice is complete. Build your home.','せんとうの れんしゅうが おわった。いえを つくろう。');}
 if(s.surfaceClears)delete s.surfaceClears[addressKey(s.location)];
}
