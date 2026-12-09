import type {Island,Point,Tile} from './islandCreativeStudioData';

const HOURS=[
 {at:0,phase:'night',sky:'#263a5e',sun:'#abbbea',hemi:'#b3c9fb',sunPower:.52,hemiPower:1.1},
 {at:5,phase:'dawn',sky:'#edb795',sun:'#ffb36d',hemi:'#f4d1b4',sunPower:1.25,hemiPower:1.7},
 {at:9,phase:'day',sky:'#b2dce1',sun:'#fff0c8',hemi:'#f4ffff',sunPower:1.7,hemiPower:2.07},
 {at:15,phase:'day',sky:'#cce7de',sun:'#ffe8b6',hemi:'#fff2d8',sunPower:1.66,hemiPower:2.03},
 {at:19,phase:'dusk',sky:'#bf8491',sun:'#ffad71',hemi:'#ffe1d1',sunPower:1.32,hemiPower:1.46},
 {at:22,phase:'night',sky:'#263a5e',sun:'#aabbea',hemi:'#b3c9fb',sunPower:.52,hemiPower:1.1},
 {at:24,phase:'night',sky:'#263a5e',sun:'#abbbea',hemi:'#b3c9fb',sunPower:.52,hemiPower:1.1},
] as const;
export type StudioPhase='night'|'dawn'|'day'|'dusk';
export const STUDIO_PHASE_TEXT:Record<StudioPhase,readonly [string,string,string]>={
 night:['夜','Night','よる'],dawn:['朝焼け','Dawn','あさやけ'],day:['昼','Day','ひる'],dusk:['夕焼け','Dusk','ゆうやけ'],
};
export const STUDIO_RESIDENTS=['komugi','yuzuha','mameta','shion'] as const;
export type StudioResident=typeof STUDIO_RESIDENTS[number];
export const STUDIO_RESIDENT_LABELS:Record<StudioResident,readonly [string,string,string]>={
 komugi:['こむぎ','Komugi','こむぎ'],yuzuha:['ゆずは','Yuzuha','ゆずは'],mameta:['まめた','Mameta','まめた'],shion:['しおん','Shion','しおん'],
};
export const isStudioResident=(v:Tile['prop']):v is StudioResident=>STUDIO_RESIDENTS.includes(v as StudioResident);
export function studioAtmosphere(hour:number,weather:Island['weather']){
 const clock=Number.isFinite(hour)?Math.max(0,Math.min(23,hour)):12;
 const to=HOURS.findIndex(k=>k.at>clock),a=HOURS[to-1],b=HOURS[to];
 const mix=(clock-a.at)/(b.at-a.at);
 const phase:StudioPhase=clock<5||clock>=21?'night':clock<8?'dawn':clock<17?'day':'dusk';
 return {
  from:a,to:b,mix,phase,lamps:clock<6||clock>=18,
  nightTint:clock<5||clock>=21?.22:clock<7||clock>=19?.1:0,
  rain:weather==='rain',snow:weather==='snow',moisture:weather==='rain'?.32:weather==='snow'?.18:0,
  fog:weather==='rain'?.025:weather==='snow'?.019:.009,
  sunHeight:Math.max(.4,14*Math.sin((clock-5)/24*Math.PI*2)),
  sunX:14*Math.cos((clock-5)/24*Math.PI*2),
 };
}
export function nearestStudioResident(island:Island,position:Point|undefined){
 if(!position)return;
 let near:{type:StudioResident;index:number;distance:number}|undefined;
 for(const [index,tile] of island.tiles.entries()){
  if(!isStudioResident(tile.prop))continue;
  const distance=Math.abs(index%island.size-position.x)+Math.abs(Math.floor(index/island.size)-position.z);
  if(distance<=1&&(!near||distance<near.distance))near={type:tile.prop,index,distance};
 }
 return near;
}
