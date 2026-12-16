/** Shared 2D/3D destination ecology. A world clock determines appearance; session
 * time only interpolates movement and never determines a saved entitlement. */
type Words=readonly [string,string,string];
type Point=Readonly<{x:number;z:number}>;
type Creature='hare'|'bird'|'crab'|'insect'|'lizard'|'owl'|'moth'|'firefly';
type Band='day'|'dusk'|'night'|'dawn'|'all';
type Style='forager'|'ranger'|'host'|'keeper';
type Wildlife=Readonly<{id:string;kind:Creature;names:Words;band:Band;radius:number;path:number;colors:readonly [string,string]}>;
const animal=(id:string,kind:Creature,names:Words,band:Band,path:number,colors:readonly [string,string],radius=1.45):Wildlife=>({id,kind,names,band,path,colors,radius});
export const HABITATS={
 snow:{resident:'keeper',wild:[animal('snow-hare','hare',['ユキウサギ','Mountain hare','ゆきうさぎ'],'dawn',0,['#f1f3f3','#99b7c8']),animal('snow-owl','owl',['シロフクロウ','Snowy owl','しろふくろう'],'night',1,['#e8eff4','#9aacc3'])]},
 tropical:{resident:'host',wild:[animal('coral-crab','crab',['アカイソガニ','Red shore crab','あかいそがに'],'dusk',2,['#e17864','#934555']),animal('tropic-bird','bird',['浜辺のキバシ鳥','Yellowbill shorebird','きばしどり'],'day',1,['#f9e8ad','#a68052'])]},
 orchard:{resident:'forager',wild:[animal('orchard-bird','bird',['リンゴの木のメジロ','Orchard white-eye','めじろ'],'dawn',1,['#93ad67','#e4edd1']),animal('orchard-hare','hare',['果樹の野ウサギ','Orchard hare','のうさぎ'],'dusk',0,['#aa8465','#e6bd93'])]},
 insects:{resident:'ranger',wild:[animal('meadow-ladybird','insect',['赤いテントウムシ','Meadow ladybird','あかい てんとうむし'],'day',2,['#d45054','#502e39']),animal('meadow-cricket','insect',['スズムシ','Bell cricket','すずむし'],'night',0,['#8375ad','#403762'])]},
 flowers:{resident:'forager',wild:[animal('petal-butterfly','moth',['モンシロチョウ','Cabbage-white butterfly','もんしろちょう'],'day',1,['#fff6c4','#bc9e56']),animal('petal-hawkmoth','moth',['花のスズメガ','Petal hawkmoth','すずめが'],'dusk',2,['#c975af','#683d73'])]},
 fossils:{resident:'ranger',wild:[animal('valley-lizard','lizard',['地層のトカゲ','Valley lizard','ちそうの とかげ'],'day',0,['#b09060','#87704a']),animal('valley-owl','owl',['崖のフクロウ','Cliff owl','がけの ふくろう'],'night',1,['#c9ae91','#736151'])]},
 minerals:{resident:'ranger',wild:[animal('mineral-lizard','lizard',['鉱石浜のトカゲ','Mineral-shore skink','いわはまの とかげ'],'day',2,['#ad9ac6','#63506f']),animal('mineral-crab','crab',['岩陰のカニ','Rock crab','いわかげの かに'],'dusk',2,['#8f7d9e','#585568'])]},
 stars:{resident:'keeper',wild:[animal('astral-firefly','firefly',['高原のホタル','Plateau firefly','こうげんの ほたる'],'night',1,['#f6ea9e','#8ecdc9']),animal('astral-owl','owl',['星空のフクロウ','Starfield owl','ほしぞらの ふくろう'],'dusk',0,['#96a9e2','#57648e'])]},
 dinosaurs:{resident:'ranger',wild:[animal('ancient-lizard','lizard',['シダの谷のトカゲ','Fern valley lizard','しだの たにの とかげ'],'day',0,['#93a973','#596840']),animal('ancient-bird','bird',['古い谷の青い鳥','Blue valley bird','たにの あおい とり'],'dawn',1,['#70afbf','#425a82'])]},
 mushrooms:{resident:'forager',wild:[animal('fungal-hare','hare',['きのこ林の野ウサギ','Mushroom wood hare','きのこばやしの うさぎ'],'dawn',2,['#b5a993','#886c64']),animal('fungal-moth','moth',['きのこのシロガ','Mushroom woodland moth','きのこばやしの が'],'night',1,['#decfc1','#a38e7f'])]},
 highschool:{resident:'host',wild:[animal('school-bird','bird',['放課後のスズメ','After-school sparrow','ほうかごの すずめ'],'day',1,['#937763','#cfad81']),animal('school-insect','insect',['花壇のコオロギ','Garden cricket','かだんの こおろぎ'],'dusk',0,['#8a7255','#443533'])]},
 dungeon:{resident:'keeper',wild:[animal('dungeon-moth','moth',['角灯に集うガ','Lantern moth','かくとうに あつまる が'],'night',1,['#dfb989','#a56f61']),animal('dungeon-lizard','lizard',['洞窟トカゲ','Cave skink','どうくつ とかげ'],'dusk',0,['#9b7899','#6c4972'])]},
 startide:{resident:'host',wild:[animal('startide-crab','crab',['星潮のイソガニ','Star Tide shore crab','ほししおの いそがに'],'dusk',2,['#acabd8','#6f82a6']),animal('startide-firefly','firefly',['潮風のホタル','Tidewind firefly','しおかぜの ほたる'],'night',1,['#fff0b8','#92c8ea'])]},
 boundaries:{resident:'ranger',wild:[animal('border-bird','bird',['風紋原の白い鳥','White windfield bird','ふうもんはらの しろい とり'],'day',1,['#f7eedf','#9ca5ab']),animal('border-hare','hare',['風待ちウサギ','Windwaiting hare','かぜまち うさぎ'],'dawn',0,['#b1a6a0','#dfd4c3'])]},
 magic:{resident:'keeper',wild:[animal('magic-moth','moth',['光紋のガ','Lightmark moth','ひかりもんの が'],'dusk',1,['#ce9def','#7970bf']),animal('magic-firefly','firefly',['秘林のホタル','Enchanted grove firefly','ひりんの ほたる'],'night',0,['#a9f2dc','#78a0e1'])]},
} as const satisfies Record<string,Readonly<{resident:Style;wild:readonly Wildlife[]}>>;

export type HabitatDestination=keyof typeof HABITATS;
export const VOYAGE_WILDLIFE_IDS=Object.freeze(Object.values(HABITATS).flatMap(h=>h.wild.map(w=>w.id)));
const STYLES:Record<Style,Readonly<{path:number;seconds:number;behavior:Words;palette:readonly [string,string]}>>={
 forager:{path:1,seconds:9,behavior:['地面を見ながら手入れ中','Tending the plants','しょくぶつの せわを している'],palette:['#637950','#b8cf91']},
 ranger:{path:0,seconds:5,behavior:['島の様子を見回り中','Patrolling the island','しまを みまわっている'],palette:['#9a6447','#e1ad75']},
 host:{path:2,seconds:11,behavior:['乗り場の様子を案内中','Checking the landing','のりばを あんないしている'],palette:['#69668f','#acb5d5']},
 keeper:{path:3,seconds:8,behavior:['天気と足跡を観察中','Watching weather and tracks','てんきと あしあとを みている'],palette:['#525b83','#cfbcda']},
};
const PATHS:readonly (readonly Point[])[]=[
 [{x:4,z:4},{x:4,z:6},{x:6,z:6},{x:6,z:4}],
 [{x:8,z:3},{x:10,z:3},{x:10,z:5},{x:8,z:5}],
 [{x:5,z:7},{x:7,z:7},{x:9,z:7},{x:7,z:7}],
 [{x:6,z:5},{x:6,z:7},{x:7,z:7},{x:7,z:5}],
];
export function voyageBand(hour:number):Exclude<Band,'all'> {
 if(hour>=5&&hour<9)return 'dawn';
 if(hour>=9&&hour<17)return 'day';
 if(hour>=17&&hour<21)return 'dusk';
 return 'night';
}
export function voyageWildlifeNames(destination:HabitatDestination,id:string):Words|undefined{
 return HABITATS[destination]?.wild.find(w=>w.id===id)?.names;
}
export function matchesVoyageObservation(destination:HabitatDestination,hour:number,id:string){
 return Boolean(HABITATS[destination]?.wild.some(w=>w.id===id&&(w.band==='all'||w.band===voyageBand(hour))));
}
export function readVoyageObservations(raw:unknown):readonly string[]{
 if(!Array.isArray(raw))return [];
 const requested=new Set(raw.slice(0,64).filter((v):v is string=>typeof v==='string'));
 return VOYAGE_WILDLIFE_IDS.filter(id=>requested.has(id));
}
export type VoyageActor=Readonly<{id:string;kind:Creature|'resident';names:Words;position:Point;moving:boolean;heading:number;style:readonly [string,string];radius:number}>;

function hash(input:string){let value=2166136261;for(const c of input)value=Math.imul(value^c.charCodeAt(0),16777619);return value>>>0;}
function sample(cells:readonly Point[],time:number,seconds:number,wait:number){
 const f=Math.max(0,time)/seconds;
 const i=Math.floor(f)%cells.length,a=cells[i],b=cells[(i+1)%cells.length];
 const part=f%1;const t=part<wait?0:(part-wait)/(1-wait);
 return {position:{x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t},moving:t>0&&(a.x!==b.x||a.z!==b.z),heading:Math.atan2(b.x-a.x,b.z-a.z)};
}
/** Pick reachable cells only; between cells each segment follows real terrain, even on handmade island layouts. */
function circuit(path:readonly Point[],walkable:(p:Point)=>boolean,fallback:Point):Point[]{
 const corners=path.map(p=>{
  if(walkable(p))return p;
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const target={x:p.x+dx,z:p.z+dz};if(walkable(target))return target;
  }
  return fallback;
 });
 const output:Point[]=[];
 const id=(p:Point)=>p.x+','+p.z;
 for(const [i,start] of corners.entries()){
  const goal=corners[(i+1)%corners.length],q=[start];
  const predecessor=new Map<string,Point|null>([[id(start),null]]);
  let found=false;
  for(let j=0;j<q.length&&j<200;j++){
   const p=q[j];if(id(p)===id(goal)){found=true;break;}
   for(const [dx,dz] of [[1,0],[0,1],[-1,0],[0,-1]]){
    const next={x:p.x+dx,z:p.z+dz};
    if(walkable(next)&&!predecessor.has(id(next))){predecessor.set(id(next),p);q.push(next);}
   }
  }
  if(found){
   const cells:Point[]=[];for(let p:Point|null=goal;p&&id(p)!==id(start);p=predecessor.get(id(p))??null)cells.push(p);
   output.push(start,...cells.reverse().slice(0,-1));
  }else if(output.length===0)output.push(fallback);
 }
 return output.length?output:[fallback];
}
export function prepareVoyageHabitat(destination:HabitatDestination,seed:string,walkable:(p:Point)=>boolean,fallback:Point){
 const theme=HABITATS[destination],resident=STYLES[theme.resident];
 const paths=PATHS.map(path=>circuit(path,walkable,fallback));
 const seedOffset=(id:string)=>hash(seed+id)%77;
 return (hour:number,t:number,reduced=false):readonly VoyageActor[]=>{
  const time=Number.isFinite(t)?Math.max(0,t):0;
  const band=voyageBand(hour);
  const guide=sample(paths[resident.path],(reduced?0:time)+seedOffset('guide')+(band==='night'?11:0),resident.seconds,.62);
  const result:VoyageActor[]=[{id:'guide',kind:'resident',names:resident.behavior,style:resident.palette,radius:1.65,...guide,moving:!reduced&&guide.moving}];
  for(const animal of theme.wild){
   if(animal.band!=='all'&&animal.band!==band)continue;
   const travel=sample(paths[animal.path],(reduced?0:time)+seedOffset(animal.id),animal.kind==='crab'?4:animal.kind==='firefly'?2.8:3.5,animal.kind==='hare'?.47:.18);
   result.push({id:animal.id,kind:animal.kind,names:animal.names,style:animal.colors,radius:animal.radius,...travel,moving:!reduced&&travel.moving});
  }
  return result;
 };
}
export const nearbyVoyageActor=(position:Point,actors:readonly VoyageActor[],kind:'resident'|'wild')=>actors.filter(a=>
 (kind==='resident')===(a.kind==='resident')&&Math.hypot(a.position.x-position.x,a.position.z-position.z)<=a.radius
).sort((a,b)=>Math.hypot(a.position.x-position.x,a.position.z-position.z)-Math.hypot(b.position.x-position.x,b.position.z-position.z))[0];
