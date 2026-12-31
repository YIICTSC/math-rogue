import {addressKey,atOffset,hash,pointKey,townAt,type Address,type Point} from './world';
import type {Biome,Text} from './content';

export type CityTile='road'|'plaza'|'grass'|'water'|'bridge'|'garden'|'foundation'|'tree'|'estate';
export type CitySite={id:string;point:Point;door:Point;footprint:Point[]};
export const CITY_EXTENT=12;
export const CITY_UTILITIES={
 well:{title:['町の井戸','Town well','まちの いど'] as Text,point:{x:-1,y:-2},door:{x:0,y:-2},prop:10000016},
 bench:{title:['休憩ベンチ','Rest bench','きゅうけいベンチ'] as Text,point:{x:1,y:2},door:{x:0,y:2},prop:20000224},
 garden:{title:['共同採集園','Community gathering garden','きょうどう さいしゅうえん'] as Text,point:{x:-10,y:1},door:{x:-10,y:0},prop:10000024},
 landmark:{title:['町の名所','Local landmark','まちの めいしょ'] as Text,point:{x:6,y:1},door:{x:6,y:0},prop:20000220},
 ruins:{title:['遺跡の入口','Ruins entrance','いせきの いりぐち'] as Text,point:{x:1,y:-10},door:{x:0,y:-10},prop:20000132},
 fishing:{title:['釣り場','Fishing spot','つりば'] as Text,point:{x:10,y:1},door:{x:10,y:0},prop:10000240},
} as const;
export type CityUtility=keyof typeof CITY_UTILITIES;
export const cityUtilitySites=()=>Object.entries(CITY_UTILITIES).map(([id,site])=>({id:id as CityUtility,...site,footprint:[] as Point[]}));
export function cityUtilityNear(pos:Point,id:CityUtility){return cityDistance(pos,CITY_UTILITIES[id].point)<=1;}

/** A traveller arrives at the gate opposite the direction they walked on the road. */
export function cityEntryGate(direction:number=0):Point{
 const gates=[{x:0,y:CITY_EXTENT},{x:-CITY_EXTENT,y:0},{x:0,y:-CITY_EXTENT},{x:CITY_EXTENT,y:0}];
 return {...gates[direction]??gates[0]};
}
export const cityDistance=(a:Point,b:Point)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
const same=(a:Point,b:Point)=>a.x===b.x&&a.y===b.y;
export const CITY_PALETTES:Record<Biome,{land:string;road:string;roof:string;wall:string;water:string;tree:string}>={
 academy:{land:'#84ae77',road:'#d8c59f',roof:'#905953',wall:'#e2cba4',water:'#529bb7',tree:'#47784e'},
 grove:{land:'#65936a',road:'#bb9c69',roof:'#856942',wall:'#c9a981',water:'#458d93',tree:'#326448'},
 coast:{land:'#7eb9ab',road:'#e3d0a7',roof:'#297c91',wall:'#e5d5b7',water:'#3d91a8',tree:'#487d74'},
 alpine:{land:'#bfccd0',road:'#d2d6cd',roof:'#657f9e',wall:'#dbc8b0',water:'#73b5ce',tree:'#517b76'},
 ember:{land:'#b88661',road:'#d7ae7f',roof:'#b0603c',wall:'#d7b48e',water:'#528ea0',tree:'#777d4a'},
 sky:{land:'#a6a1c5',road:'#cbc5c6',roof:'#656f9e',wall:'#e4d8c8',water:'#8485b2',tree:'#6b8b83'}
};
export function cityLayout(a:Address){
 const seed=hash(addressKey(a)),biome=townAt(a).biome,mirror=seed%2?1:-1;
 const slots=[[0,0,0,0],[-4,0,-3,0],[4,0,3,0],[0,-5,0,-4],[0,5,0,4],[-7,-7,-7,-6],[7,-7,7,-6],[7,7,7,6],[-7,7,-7,6]];
 const ids=['square','market','inn','dining','homes',...Array.from({length:4},(_,i)=>'site-'+((seed+i)%4))];
 const sites:CitySite[]=slots.map(([x,y,dx,dy],i)=>{
  const point={x:x*mirror,y},door={x:dx*mirror,y:dy};
  const footprint=i===0?[]:[point,...(i<=2?[{x:point.x,y:y-1}]:i<=4?[{x:point.x+mirror,y}]:[
   {x:point.x+mirror*Math.sign(x),y},{x:point.x,y:y+Math.sign(y)},{x:point.x+mirror*Math.sign(x),y:y+Math.sign(y)}
  ])];
  return {id:ids[i],point,door,footprint};
 });
 // A reserved city parcel is separate from the NPC residential district.
 const estate:CitySite={id:'player-home',point:{x:mirror*4,y:3},door:{x:mirror*4,y:2},
  footprint:[{x:mirror*4,y:3},{x:mirror*5,y:3}]};
 sites.push(estate);
 const utilityCells=new Set(cityUtilitySites().map(site=>pointKey(site.point)));
 const fishingCell=pointKey(CITY_UTILITIES.fishing.point);
 const estateCells=new Set(estate.footprint.map(pointKey));
 const occupied=new Set(sites.flatMap(site=>site.footprint.map(pointKey)));
 const entrances=new Set(sites.map(site=>pointKey(site.door)));
 const riverX=seed%3===0?-2:2;
 function tile(p:Point):CityTile{
  const {x,y}=p,key=pointKey(p);
  if(key===fishingCell)return 'water';
  if(utilityCells.has(key))return 'plaza';
  if(estateCells.has(key))return 'estate';
  if(occupied.has(key))return 'foundation';
  if(Math.abs(x)+Math.abs(y)<=2||entrances.has(key))return 'plaza';
  // Through-streets are always open; the canal has multiple crossings.
  const road=x===0||y===0||Math.abs(x)===6||Math.abs(y)===6||Math.abs(x)===10||Math.abs(y)===10;
  if(x===riverX&&biome!=='alpine'&&biome!=='ember'){
   return road?'bridge':'water';
  }
  if(road)return 'road';
  if(Math.abs(x)>=11||Math.abs(y)>=11)return 'garden';
  if((hash(seed+':'+key)%19===0)&&Math.abs(x)>3&&Math.abs(y)>2)return 'tree';
  return (Math.abs(x)+Math.abs(y)+seed)%7===0?'garden':'grass';
 }
 const can=(p:Point)=>Math.max(Math.abs(p.x),Math.abs(p.y))<=CITY_EXTENT&&!utilityCells.has(pointKey(p))&&!['foundation','water','tree','estate'].includes(tile(p));
 return {biome,seed,sites,tile,can};
}
export type CityLayout=ReturnType<typeof cityLayout>;
// Breadth-first guide uses exactly the same passability rules as manual walking.
export function cityRoute(map:CityLayout,from:Point,to:Point):Point[]{
 if(!map.can(from)||!map.can(to))return [];
 const visited=new Set([pointKey(from)]),queue=[{point:from,path:[from]}];
 for(let i=0;i<queue.length;i++){
  const {point,path}=queue[i];
  if(same(point,to))return path;
  for(let d=0;d<4;d++){
   const next=atOffset(point,d),key=pointKey(next);
   if(map.can(next)&&!visited.has(key)){visited.add(key);queue.push({point:next,path:[...path,next]});}
  }
 }
 return [];
}
