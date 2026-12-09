import {GARDEN_OP} from './islandSharedGarden';
import {createIsland,paint,type Island,type Tile} from './islandCreativeStudioData';
import {visitRecord} from './islandVisitWire';

export const BUILD_EDGE=6;
const OFFSET=5,COUNT=BUILD_EDGE**2,MAX=180;
export const BUILD_KIT=['grass','path','hill','pond','clear','bench','lamp','museum','shop','flowers'] as const;
export type BuildKit=typeof BUILD_KIT[number];
type Patch=Readonly<{i:number;tile:Readonly<Tile>}>;
export type BuildView=Readonly<{rev:number;patches:readonly Patch[];opened:boolean}>;
export type BuildState=BuildView&Readonly<{ops:readonly string[]}>;
export type BuildResult='accepted'|'invalid'|'duplicate'|'stale'|'forbidden'|'not-ready'|'limit';
const int=(x:unknown,max:number):x is number=>typeof x==='number'&&Number.isSafeInteger(x)&&x>=0&&x<=max;
const ground=new Set<unknown>(['grass','path','hill','water']);
const props=new Set<unknown>(['none','bench','lamp','museum','shop','flowers']);
const blank:Readonly<Tile>=Object.freeze({ground:'grass',prop:'none'});

export const emptyBuild=():BuildState=>Object.freeze({rev:0,patches:Object.freeze([]),opened:false,ops:Object.freeze([])});
export const groundAt=(s:BuildView,i:number):Readonly<Tile>=>s.patches.find(p=>p.i===i)?.tile??blank;
export const buildTasks=(s:BuildView)=>{
 const path=(i:number)=>groundAt(s,i).ground==='path';
 // A 4-neighbor paved route from the entry at bottom-left to the event marker at top-right.
 const seen=new Set<number>(),q:number[]=[];
 if(path(COUNT-BUILD_EDGE)){q.push(COUNT-BUILD_EDGE);seen.add(COUNT-BUILD_EDGE);}
 for(let n=0;n<q.length;n++){
  const i=q[n],x=i%BUILD_EDGE,z=Math.floor(i/BUILD_EDGE);
  for(const [dx,dz] of [[-1,0],[1,0],[0,-1],[0,1]]){
   const px=x+dx,pz=z+dz,j=pz*BUILD_EDGE+px;
   if(px>=0&&px<BUILD_EDGE&&pz>=0&&pz<BUILD_EDGE&&!seen.has(j)&&path(j)){seen.add(j);q.push(j);}
  }
 }
 const nearPath=(i:number)=>[...seen].some(j=>Math.abs(i%BUILD_EDGE-j%BUILD_EDGE)+Math.abs(Math.floor(i/BUILD_EDGE)-Math.floor(j/BUILD_EDGE))===1);
 const facility=s.patches.some(p=>(p.tile.prop==='museum'||p.tile.prop==='shop')&&nearPath(p.i));
 const lamp=s.patches.some(p=>p.tile.prop==='lamp'&&nearPath(p.i));
 const bench=s.patches.some(p=>p.tile.prop==='bench'&&nearPath(p.i));
 return {path:seen.has(BUILD_EDGE-1),facility,lamp,bench};
};
export const canOpenBuild=(s:BuildView)=>Object.values(buildTasks(s)).every(Boolean);
export function readBuildView(value:unknown):BuildView|null{
 const d=visitRecord(value);
 if(!d||!int(d.rev,MAX)||typeof d.opened!=='boolean'||!Array.isArray(d.patches)||d.patches.length>Math.min(d.rev,COUNT))return null;
 const patches:Patch[]=[];let last=-1;
 for(const raw of d.patches){
  const p=visitRecord(raw),t=visitRecord(p?.tile);
  if(!p||!t||!int(p.i,COUNT-1)||p.i<=last||!ground.has(t.ground)||!props.has(t.prop)
   ||(t.ground==='water'||t.ground==='path')&&t.prop!=='none'||t.ground==='grass'&&t.prop==='none')return null;
  last=p.i;patches.push(Object.freeze({i:p.i,tile:Object.freeze({ground:t.ground,prop:t.prop} as Tile)}));
 }
 const out=Object.freeze({rev:d.rev,opened:d.opened,patches:Object.freeze(patches)});
 return !d.opened||canOpenBuild(out)?out:null;
}
export function readBuildState(value:unknown):BuildState|null{
 const d=visitRecord(value),view=readBuildView(value);
 if(!d||!view||!Array.isArray(d.ops)||d.ops.length!==view.rev)return null;
 const ops:string[]=[];
 for(const op of d.ops){if(typeof op!=='string'||!GARDEN_OP.test(op)||ops.includes(op))return null;ops.push(op);}
 return Object.freeze({...view,ops:Object.freeze(ops)});
}
export function applyBuild(s:BuildState,value:unknown,host:boolean,editor:boolean):{state:BuildState;result:BuildResult}{
 if(!host&&!editor)return {state:s,result:'forbidden'};
 const d=visitRecord(value);
 if(!d||typeof d.id!=='string'||!GARDEN_OP.test(d.id)||!int(d.rev,MAX))return {state:s,result:'invalid'};
 if(s.ops.includes(d.id))return {state:s,result:'duplicate'};
 if(d.rev!==s.rev)return {state:s,result:'stale'};
 if(s.rev===MAX)return {state:s,result:'limit'};
 const patches=[...s.patches];
 let opened=s.opened;
 if(d.action==='open'||d.action==='reopen'){
  if(!host)return {state:s,result:'forbidden'};
  if(d.action==='open'){
   if(opened||!canOpenBuild(s))return {state:s,result:'not-ready'};
   opened=true;
  }else{
   if(!opened)return {state:s,result:'invalid'};
   opened=false;
  }
 }else if(d.action==='place'&&int(d.i,COUNT-1)&&BUILD_KIT.includes(d.kit as BuildKit)&&!opened){
  const old=groundAt(s,d.i);const kit=d.kit as BuildKit;
  const groundEdit=kit==='pond'?'water':kit==='grass'||kit==='path'||kit==='hill'?kit:null;
  if(!groundEdit&&kit!=='clear'&&(old.ground==='water'||old.ground==='path'))return {state:s,result:'invalid'};
  const tile:Tile=groundEdit?{ground:groundEdit,prop:groundEdit==='water'||groundEdit==='path'?'none':old.prop}
   :{ground:old.ground,prop:kit==='clear'?'none':kit as Tile['prop']};
  if(tile.prop===old.prop&&tile.ground===old.ground)return {state:s,result:'invalid'};
  const i=d.i;
  const at=patches.findIndex(p=>p.i===i);
  if(at>=0)patches.splice(at,1);
  if(tile.ground!=='grass'||tile.prop!=='none')patches.push({i,tile});
 }else return {state:s,result:'invalid'};
 patches.sort((a,b)=>a.i-b.i);
 const state=readBuildState({rev:s.rev+1,patches,opened,ops:[...s.ops,d.id]});
 return state?{state,result:'accepted'}:{state:s,result:'invalid'};
}
export function buildPreview(s:BuildView):Island{
 let island=createIsland('Shared plaza',16,'shared-plaza');
 // Both 3D preview and collaborative plan use the same tile encodings.
 for(const p of s.patches)island=paint(island,{x:OFFSET+p.i%BUILD_EDGE,z:OFFSET+Math.floor(p.i/BUILD_EDGE)},p.tile);
 return island;
}
