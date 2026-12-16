export const CREATIVE_KEY='gakuro-island:creative-studio:v1';
export const ISLAND_LIMIT=6;
export const SIZES=[16,24,32] as const;
export const GROUNDS=['water','grass','sand','path','hill','bridge'] as const;
export const OBJECTS=['none','house','shop','museum','bench','lamp','flowers','tree','komugi','yuzuha','mameta','shion'] as const;
export const SEASONS=['spring','summer','autumn','winter'] as const;
export const WEATHER=['clear','rain','snow'] as const;
export const PLAN_FORMAT='gakuro-island-workshop';
export const MAX_PLAN_SIZE=64*1024;
export const PLAN_EXTENSION='.gakuro-island';
export type Point={x:number;z:number};
export type Tile={ground:typeof GROUNDS[number];prop:typeof OBJECTS[number]};
export type Island={id:string;name:string;size:typeof SIZES[number];tiles:Tile[];season:typeof SEASONS[number];weather:typeof WEATHER[number];hour:number};
export type Workshop={version:1;selected:string;islands:Island[]};
export type Area={width:number;height:number;tiles:Tile[]};
type StoragePort=Pick<Storage,'getItem'|'setItem'>;
const row=(value:unknown):Record<string,unknown>|null=>value!==null&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:null;
const contains=<T>(items:readonly T[],v:unknown):v is T=>items.includes(v as T);
const idValid=(id:unknown):id is string=>typeof id==='string'&&/^[a-z0-9-]{1,58}$/.test(id);
const tileAt=(island:Island,p:Point)=>island.tiles[p.z*island.size+p.x];
const inside=(s:Island,p:Point)=>Number.isInteger(p.x)&&Number.isInteger(p.z)&&p.x>=0&&p.z>=0&&p.x<s.size&&p.z<s.size;
const tile=(v:unknown):Tile|null=>{
 const t=row(v);return t&&contains(GROUNDS,t.ground)&&contains(OBJECTS,t.prop)&&(t.ground!=='water'||t.prop==='none')?{ground:t.ground,prop:t.prop}:null;
};
export function decodeIsland(v:unknown):Island|null{
 const w=row(v);
 if(!w||!idValid(w.id)||typeof w.name!=='string'||!w.name.trim()||w.name.length>28||!contains(SIZES,w.size)||
  !contains(SEASONS,w.season)||!contains(WEATHER,w.weather)||typeof w.hour!=='number'||!Number.isInteger(w.hour)||w.hour<0||w.hour>23||
  !Array.isArray(w.tiles)||w.tiles.length!==w.size*w.size)return null;
 const tiles=w.tiles.map(tile);
 if(tiles.some(t=>!t))return null;
 return {id:w.id,name:w.name,size:w.size,season:w.season,weather:w.weather,hour:w.hour,tiles:tiles as Tile[]};
}
export const blankWorkshop=():Workshop=>({version:1,selected:'',islands:[]});
export function parseWorkshop(raw:string):Workshop|null{
 if(raw.length>420000)return null;
 try{
  const w=row(JSON.parse(raw));if(!w||w.version!==1||typeof w.selected!=='string'||!Array.isArray(w.islands)||w.islands.length>ISLAND_LIMIT)return null;
  const islands=w.islands.map(decodeIsland);
  if(islands.some(i=>!i))return null;
  const valid=islands as Island[];
  if(new Set(valid.map(i=>i.id)).size!==valid.length)return null;
  if(valid.length?!valid.some(i=>i.id===w.selected):w.selected!=='')return null;
  return {version:1,selected:w.selected,islands:valid};
 }catch{return null;}
}
export function loadWorkshop(storage:StoragePort){
 try{
  const raw=storage.getItem(CREATIVE_KEY),save=raw===null?blankWorkshop():parseWorkshop(raw);
  return {code:save?'ready':'damaged',raw,save} as const;
 }catch{return {code:'unavailable',raw:null,save:null} as const;}
}
export function saveWorkshop(storage:StoragePort,source:Workshop,expected:string|null){
 try{
  const save=parseWorkshop(JSON.stringify(source));if(!save)return {code:'invalid'} as const;
  const raw=JSON.stringify(save);
  if(storage.getItem(CREATIVE_KEY)!==expected)return {code:'stale'} as const;
  if(raw!==expected)storage.setItem(CREATIVE_KEY,raw);
  return {code:'saved',raw,save} as const;
 }catch{return {code:'failed'} as const;}
}
export function createIsland(name:string,size:Island['size'],id=crypto.randomUUID() as string):Island{
 return {id,name:name.trim().slice(0,28),size,season:'spring',weather:'clear',hour:12,tiles:Array.from({length:size**2},(_,i)=>{
  const x=i%size,z=Math.floor(i/size),edge=Math.min(x,z,size-x-1,size-z-1);
  return {ground:edge<2?'water':edge===2?'sand':'grass',prop:'none'};
 })};
}
export function addIsland(save:Workshop,island:Island):Workshop{
 const normalized=decodeIsland(island);
 return !normalized||save.islands.length>=ISLAND_LIMIT||save.islands.some(i=>i.id===island.id)?save:{...save,selected:island.id,islands:[...save.islands,normalized]};
}
export function removeIsland(save:Workshop,id:string):Workshop{
 const islands=save.islands.filter(i=>i.id!==id);
 return islands.length===save.islands.length?save:{...save,selected:save.selected===id?(islands[0]?.id??''):save.selected,islands};
}
export function forkIsland(save:Workshop,island:Island,name:string,id=crypto.randomUUID() as string){
 return addIsland(save,{...island,name:name.trim().slice(0,28),id});
}
export function paint(island:Island,p:Point,part:Partial<Tile>):Island{
 if(!inside(island,p))return island;
 const old=tileAt(island,p),next={...old,...part};
 if(next.ground==='water'){if(part.prop&&part.prop!=='none')return island;next.prop='none';}
 const safe=tile(next);if(!safe||safe.ground===old.ground&&safe.prop===old.prop)return island;
 const tiles=island.tiles.slice();tiles[p.z*island.size+p.x]=safe;return {...island,tiles};
}
export function brush(island:Island,a:Point,b:Point,part:Partial<Tile>){
 const dx=b.x-a.x,dz=b.z-a.z,steps=Math.max(Math.abs(dx),Math.abs(dz),1);
 let out=island;
 for(let i=0;i<=steps;i++)out=paint(out,{x:Math.round(a.x+dx*i/steps),z:Math.round(a.z+dz*i/steps)},part);
 return out;
}
export function rect(a:Point,b:Point){
 return {x:Math.min(a.x,b.x),z:Math.min(a.z,b.z),width:Math.abs(a.x-b.x)+1,height:Math.abs(a.z-b.z)+1};
}
export function copyArea(island:Island,a:Point,b:Point):Area|undefined{
 if(!inside(island,a)||!inside(island,b))return;
 const r=rect(a,b);
 return {width:r.width,height:r.height,tiles:Array.from({length:r.width*r.height},(_,i)=>({...tileAt(island,{x:r.x+i%r.width,z:r.z+Math.floor(i/r.width)})}))};
}
export function pasteArea(island:Island,at:Point,area:Area):Island{
 if(!inside(island,at)||!Number.isInteger(area.width)||!Number.isInteger(area.height)||area.width<1||area.height<1||
  at.x+area.width>island.size||at.z+area.height>island.size||area.tiles.length!==area.width*area.height)return island;
 const safe=area.tiles.map(tile);if(safe.some(t=>!t))return island;
 const tiles=island.tiles.slice();safe.forEach((t,i)=>{tiles[(at.z+Math.floor(i/area.width))*island.size+at.x+i%area.width]=t!;});
 return {...island,tiles};
}
export function reclaim(island:Island,a:Point,b:Point):Island{
 if(!inside(island,a)||!inside(island,b))return island;
 const r=rect(a,b),tiles=island.tiles.slice();let changed=false;
 for(let z=r.z;z<r.z+r.height;z++)for(let x=r.x;x<r.x+r.width;x++){
  const i=z*island.size+x;if(tiles[i].prop!=='none'){tiles[i]={...tiles[i],prop:'none'};changed=true;}
 }
 return changed?{...island,tiles}:island;
}
export function exportPlan(source:Island):string|null{
 const island=decodeIsland(source);if(!island)return null;
 return JSON.stringify({format:PLAN_FORMAT,version:1,island:{...island,id:'handoff'}});
}
export function importPlan(raw:string){
 if(raw.length>MAX_PLAN_SIZE||new TextEncoder().encode(raw).byteLength>MAX_PLAN_SIZE)return {code:'size'} as const;
 try{
  const r=row(JSON.parse(raw));if(!r||r.format!==PLAN_FORMAT)return {code:'invalid'} as const;
  if(r.version!==1)return {code:'version'} as const;
  if(Object.keys(r).some(k=>!['format','version','island'].includes(k)))return {code:'invalid'} as const;
  const island=decodeIsland(r.island);return island?{code:'ready',island} as const:{code:'invalid'} as const;
 }catch{return {code:'invalid'} as const;}
}
export function canWalk(island:Island,p:Point){
 return inside(island,p)&&tileAt(island,p).ground!=='water'&&!['tree','house','shop','museum','bench','lamp'].includes(tileAt(island,p).prop);
}
export function startWalk(island:Island){
 const c=Math.floor(island.size/2);let result:Point|undefined,best=Infinity;
 for(let z=0;z<island.size;z++)for(let x=0;x<island.size;x++){
  const d=Math.abs(c-x)+Math.abs(c-z);if(d<best&&canWalk(island,{x,z})){best=d;result={x,z};}
 }
 return result;
}
