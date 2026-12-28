import type { OneBlock,Stock } from './oneBlockState';
import { CORE,neighbors,bounded,near,hasFixture,stockLimit,canAfford } from './oneBlockState';
export type EdgeKind='fence'|'stone'|'door';
export type IslandEdge={kind:EdgeKind;open?:boolean};
export type Architecture={edges:Record<string,IslandEdge>;homes:string[]};
export type EdgeDirection=0|1|2|3;
export type ArchitectureAction={type:'build-edge';cell:string;direction:EdgeDirection;kind:EdgeKind}|{type:'remove-edge'|'upgrade-edge'|'toggle-door';cell:string;direction:EdgeDirection}|{type:'designate-home'|'clear-home';bed:string};
export const EDGE_KINDS=['fence','stone','door'] as const;
export const EDGE_COST:Record<EdgeKind,Partial<Stock>>={fence:{plank:2},stone:{stone:2},door:{plank:1,wood:2}};
export const freshArchitecture=():Architecture=>({edges:{},homes:[]});
export const edgeKey=(a:string,b:string)=>a<b?a+'|'+b:b+'|'+a;
export const edgeAt=(s:OneBlock,a:string,b:string)=>s.architecture?.edges?.[edgeKey(a,b)];
export const isPassableEdge=(s:OneBlock,a:string,b:string)=>!edgeAt(s,a,b)||edgeAt(s,a,b)?.kind==='door';
export const islandNear=(s:OneBlock,a:string,b:string)=>a===b||near(a,b)&&isPassableEdge(s,a,b);
export const accessibleNeighbors=(s:OneBlock,cell:string)=>neighbors(cell).filter(n=>isPassableEdge(s,cell,n));
export function connectedArchitecture(s:OneBlock){
 const walkable=Object.keys(s.tiles).filter(c=>!s.tiles[c].fixture);
 const reached=new Set([CORE]);
 for(const c of reached)for(const n of accessibleNeighbors(s,c))if(s.tiles[n]&&!s.tiles[n].fixture)reached.add(n);
 return reached.size===walkable.length&&Object.entries(s.tiles).every(([cell,tile])=>!tile.fixture||accessibleNeighbors(s,cell).some(n=>reached.has(n)));
}
export function openCrossedDoors(s:OneBlock,from:string,route:readonly string[]){
 let prev=from;
 for(const next of route){const edge=edgeAt(s,prev,next);if(edge?.kind==='door')edge.open=true;prev=next;}
}
export function roomForBed(s:OneBlock,bed:string):{cells:string[];doors:number}|null{
 if(s.tiles[bed]?.fixture!=='bed')return null;
 const cells=new Set([bed]),queue=[bed];let doors=0;
 for(const c of queue){
  if(cells.size>9)return null;
  for(const n of neighbors(c)){
   const edge=edgeAt(s,c,n);
   if(edge){
    if(edge.kind==='door'&&s.tiles[n]&&!s.tiles[n].fixture&&!s.tiles[c].fixture)doors++;
    continue;
   }
   if(!s.tiles[n])return null; // an open boundary to the sky is not a room
   if(!cells.has(n)){cells.add(n);queue.push(n);}
  }
 }
 if(cells.has(CORE)||[...cells].some(c=>['dock','skyshop','lookout'].includes(s.tiles[c].fixture??'')))return null;
 if(cells.size<2||cells.size>9||[...cells].filter(c=>s.tiles[c].fixture==='bed').length!==1||![...cells].some(c=>!s.tiles[c].fixture))return null;
 // A partitioning door must connect a walkable interior to a walkable exterior.
 doors=0;
 for(const c of cells)if(!s.tiles[c].fixture)for(const n of neighbors(c))if(!cells.has(n)&&s.tiles[n]&&!s.tiles[n].fixture&&edgeAt(s,c,n)?.kind==='door')doors++;
 return doors?{cells:[...cells],doors}:null;
}
export const hasHome=(s:OneBlock,bed:string)=>s.architecture.homes.includes(bed)&&!!roomForBed(s,bed);
export const normalizeHomes=(s:OneBlock)=>{s.architecture.homes=s.architecture.homes.filter(bed=>!!roomForBed(s,bed));};
function canWork(s:OneBlock,cell:string,other:string){
 return s.player===cell||s.player===other||islandNear(s,s.player,cell)||!!s.tiles[other]&&islandNear(s,s.player,other);
}
export function buildArchitecture(s:OneBlock,a:ArchitectureAction):OneBlock{
 if(s.activeTrip||s.activeDefense||!hasFixture(s,'workbench'))return s;
 const n=structuredClone(s);n.revision++;
 if('bed' in a){
  if(!islandNear(s,s.player,a.bed)||s.tiles[a.bed]?.fixture!=='bed')return s;
  if(a.type==='designate-home'){if(s.architecture.homes.includes(a.bed)||!roomForBed(s,a.bed))return s;n.architecture.homes.push(a.bed);n.log=['囲いと扉のある住まいに指定した。住人の仕事がはかどる。','Designated a furnished home with a doorway. Resident work improves.','かこいと とびらの すまいが できた。じゅうにんの しごとが はかどる。'];}
  else{if(!s.architecture.homes.includes(a.bed))return s;n.architecture.homes=n.architecture.homes.filter(c=>c!==a.bed);n.log=['住まいの指定を外した。寝床と住人はそのまま。','Home designation removed. The resident and bed remain.','すまいの していを はずした。ねどこと じゅうにんは そのまま。'];}
  return n;
 }
 if(!s.tiles[a.cell]||!Number.isInteger(a.direction)||a.direction<0||a.direction>3)return s;
 const other=neighbors(a.cell)[a.direction],key=edgeKey(a.cell,other),old=s.architecture.edges[key];
 if(!canWork(s,a.cell,other))return s;
 if(a.type==='build-edge'){
  if(old||!EDGE_KINDS.includes(a.kind)||!canAfford(s,EDGE_COST[a.kind])||a.kind==='door'&&(!s.tiles[other]||s.tiles[a.cell].fixture||s.tiles[other].fixture))return s;
  n.architecture.edges[key]=a.kind==='door'?{kind:'door',open:false}:{kind:a.kind};
  for(const [k,v] of Object.entries(EDGE_COST[a.kind]))n.stock[k as keyof Stock]-=v;
  n.time++;n.log=['囲いを設置した。扉は通ると自動で開く。','Built an enclosure edge. Unlocked doors open when crossed.','かこいを おいた。とびらは とおると ひらく。'];
 }else if(a.type==='upgrade-edge'){
  if(old?.kind!=='fence'||s.stock.stone<2)return s;
  n.architecture.edges[key]={kind:'stone'};n.stock.stone-=2;n.time++;
  n.log=['木の囲いを石壁に改築した。','Upgraded the wooden fence to a stone wall.','きの かこいを いしの かべに した。'];
 }else if(a.type==='remove-edge'){
  if(!old)return s;delete n.architecture.edges[key];
  const refund=old.kind==='stone'?'stone':'plank';
  n.stock[refund]=Math.min(stockLimit(n),n.stock[refund]+1);n.time++;
  n.log=['囲いを撤去した。資材を1つ回収した。','Removed the enclosure edge and recovered one material.','かこいを はずして ざいりょうを1つ もどした。'];
 }else if(a.type==='toggle-door'){
  if(old?.kind!=='door')return s;n.architecture.edges[key].open=!old.open;
  n.log=old.open?['扉を閉じた。通行時には自動で開く。','Closed the door. It opens automatically when crossed.','とびらを しめた。とおると ひらく。']:['扉を開いた。','Opened the door.','とびらを ひらいた。'];
 }else return s;
 if(!connectedArchitecture(n))return s;
 const previous=n.architecture.homes.length;
 normalizeHomes(n);
 if(n.architecture.homes.length<previous)n.log=['囲いの変更で住まい指定が解除された。寝床と住人は無事。','The changed enclosure removed its home designation. The bed and resident are safe.','かこいが かわり すまいしていが はずれた。ねどこも じゅうにんも ぶじ。'];
 return n;
}
export function validArchitecture(s:OneBlock):boolean{
 const a=s.architecture;
 if(!a||typeof a!=='object'||!a.edges||typeof a.edges!=='object'||Array.isArray(a.edges)||!Array.isArray(a.homes)||a.homes.length>289||new Set(a.homes).size!==a.homes.length)return false;
 const entries=Object.entries(a.edges);
 if(entries.length>1156||entries.length>0&&!hasFixture(s,'workbench'))return false;
 for(const [key,e] of entries){
  const [c,b,...rest]=key.split('|');
  if(rest.length||!c||!b||edgeKey(c,b)!==key||!((s.tiles[c]&&bounded(c)&&neighbors(c).includes(b))||(s.tiles[b]&&bounded(b)&&neighbors(b).includes(c)))||!e||!EDGE_KINDS.includes(e.kind))return false;
  if(e.kind==='door'){if(typeof e.open!=='boolean'||!s.tiles[c]||!s.tiles[b]||s.tiles[c].fixture||s.tiles[b].fixture)return false;}
  else if(e.open!==undefined)return false;
 }
 return connectedArchitecture(s)&&a.homes.every(bed=>typeof bed==='string'&&!!roomForBed(s,bed));
}
