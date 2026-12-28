import {GOODS,type Biome,type Recipe,type ResidentRole} from './content';
import {canStand,canWalk,cellXY,edgeGeometry,footprint,propFor,roomKey,yardRooms,yardSide} from './plot';
import {addressKey,hash,residentsAt,townAt,type Address} from './world';
import type {Garden} from './state';

export const ORDER_WINDOW=72;
export const WORKSTATIONS:Record<Recipe,number>={seed:10000024,tonic:10000028,ration:10000192,lantern:10000020};
const DEMAND:Record<Biome,readonly [Recipe,Recipe]>={
 academy:['ration','seed'],grove:['tonic','seed'],coast:['ration','lantern'],
 alpine:['lantern','tonic'],ember:['tonic','ration'],sky:['seed','lantern'],
};
const CLIENT:Record<Recipe,ResidentRole>={seed:'grower',tonic:'keeper',ration:'host',lantern:'reader'};
export type ArtisanProgress={round:number;delivered:number};
export function artisanOffer(address:Address,time:number){
 const biome=townAt(address).biome,round=Math.floor(time/ORDER_WINDOW);
 const n=hash(addressKey(address)+'/artisan');
 const good=DEMAND[biome][(round+n)%2],quantity=2+(Math.floor((round+n)/2)%2);
 const price=Math.floor(GOODS[good].price*.7)+3;
 const customer=residentsAt(address).find(resident=>resident.role===CLIENT[good])!;
 return {round,good,quantity,price,customer,until:(round+1)*ORDER_WINDOW,completion:3};
}
export function artisanStation(home:Garden|undefined,good:Recipe){
 return !!home?.plot?.some(stack=>propFor(stack.at(-1)??-1)?.id===WORKSTATIONS[good]);
}
/** A denomination alone gives no bonus. Require real boundary, usable roof, door and relevant station inside. */
export function artisanRoom(home:Garden|undefined,good:Recipe){
 if(!home)return null;
 const side=yardSide(home.plot);
 return yardRooms(home).find(r=>{
  const setting=home.roomSettings?.[roomKey(r)];
  if(setting?.purpose!=='workshop'||!setting.name.trim()||r.roofHeight===null)return false;
  const entrances=r.boundary.flatMap(edge=>{
   if(home.walls?.[edge]?.kind!=='door')return [];
   const g=edgeGeometry(edge,side)!;
   const sides=[g.back,g.front],inside=sides.find(c=>c!==null&&r.cells.includes(c)),outside=sides.find(c=>c===null||!r.cells.includes(c));
   return inside!==null&&inside!==undefined&&canStand(home.plot,inside,home.water)&&
    (outside===null||outside!==undefined&&canStand(home.plot,outside,home.water))?[inside]:[];
  });
  const reach=new Set(entrances),queue=[...entrances];
  for(let i=0;i<queue.length;i++)for(const next of r.cells){
   if(!reach.has(next)&&canWalk(home.plot,queue[i],next,home.terrain,home.water,home.walls)){reach.add(next);queue.push(next);}
  }
  return r.cells.some(cell=>{
   const piece=home.plot?.[cell]?.at(-1)??-1;
   if(propFor(piece)?.id!==WORKSTATIONS[good])return false;
   const cells=footprint(cell,piece,side);
   return cells.length>0&&cells.every(c=>r.cells.includes(c))&&cells.some(c=>[...reach].some(n=>{const a=cellXY(n),b=cellXY(c);return Math.abs(a.x-b.x)+Math.abs(a.y-b.y)===1;}));
  });
 })??null;
}
export function validArtisanProgress(value:unknown,address:Address,time:number){
 if(value===undefined)return true;
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 const p=value as ArtisanProgress;
 if(!Number.isSafeInteger(p.round)||p.round<0||p.round>Math.floor(time/ORDER_WINDOW)||!Number.isSafeInteger(p.delivered)||p.delivered<0)return false;
 return p.delivered<=artisanOffer(address,p.round*ORDER_WINDOW).quantity;
}
