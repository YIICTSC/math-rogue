import {build} from 'esbuild';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx'],stdin:{resolveDir:process.cwd(),loader:'ts',contents:`
import assert from 'node:assert/strict';
import {startAdventure,defaultCharacter} from './src/mini-games/school-trpg/adventure/state';
import {adventureTransition as play} from './src/mini-games/school-trpg/adventure/engine';
import {saveAdventure,loadAdventures,deleteAdventure} from './src/mini-games/school-trpg/adventure/save';
import {addressKey} from './src/mini-games/school-trpg/adventure/world';
import {cityLandPrice} from './src/mini-games/school-trpg/adventure/cityProperty';
import {businessPeriod} from './src/mini-games/school-trpg/adventure/businessAccounts';
import {yardHistoryStatus} from './src/mini-games/school-trpg/adventure/yardHistory';
import {YARD_SIDES,ESTATE_EXPANSION_COST,nextEstateSide,yardSide,cellAt,cellXY,edgeId,edgeGeometry,yardNeighbor,yardEdgeCount,EDGE_DIRECTIONS,canWalk,owner,validPlot,validTerrain,validWater,validWalls,validRoomSettings,yardRooms,roomKey} from './src/mini-games/school-trpg/adventure/plot';
const store=new Map();globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k),clear:()=>store.clear()};globalThis.window={localStorage};
let checks=0;const check=(v,m)=>{assert(v,m);checks++};
const eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++};
// Independently reconstruct the immutable 9×9 table from the old code.
const oldCoords=Array.from({length:81},(_,i)=>({x:i%9,y:Math.floor(i/9)})).sort((a,b)=>tier(a)-tier(b)||a.y-b.y||a.x-b.x);
function tier(p){return p.x>=7||p.y>=7?2:p.x>=5||p.y>=5?1:0}
const oldEdges=[];for(const side of [5,7,9])for(let axis=0;axis<2;axis++)for(let i=0;i<side*(side+1);i++){
 const horizontal=axis===0,x=horizontal?i%side:Math.floor(i/side),y=horizontal?Math.floor(i/side):i%side;
 if(!oldEdges.some(e=>e.x===x&&e.y===y&&e.horizontal===horizontal))oldEdges.push({x,y,horizontal});
}
const oldVertex=(x,y)=>x<6&&y<6?y*6+x:x<8&&y<8?36+y*8+x:100+y*10+x;
for(let i=0;i<81;i++)eq(cellXY(i),oldCoords[i],'legacy cell '+i);
for(let i=0;i<180;i++){const {x,y,horizontal}=oldEdges[i],g=edgeGeometry(i,15);eq([g.x,g.y,g.horizontal,g.vertices],[x,y,horizontal,horizontal?[oldVertex(x,y),oldVertex(x+1,y)]:[oldVertex(x,y),oldVertex(x,y+1)]],'legacy edge/vertices '+i);}
for(const side of YARD_SIDES){
 const edges=new Set(),vertices=new Map();
 for(let i=0;i<side**2;i++){
 const {x,y}=cellXY(i);eq(cellAt(x,y,side),i,'inverse cell');
 for(const d of EDGE_DIRECTIONS){const e=edgeId(i,d,side),n=yardNeighbor(i,d,side),g=edgeGeometry(e,side);check(g!==null,'valid edge');edges.add(e);
 if(n>=0)eq([edgeId(n,-d,side),yardNeighbor(n,-d,side)],[e,i],'canonical shared seam');
 const ends=g.horizontal?[[g.x,g.y],[g.x+1,g.y]]:[[g.x,g.y],[g.x,g.y+1]];
 g.vertices.forEach((id,j)=>{const p=ends[j].join(',');check(!vertices.has(id)||vertices.get(id)===p,'vertex uniqueness');vertices.set(id,p)});
 }}
 eq(edges.size,yardEdgeCount(side),'all edge ids');eq(vertices.size,(side+1)**2,'all unique vertices');
 check(!validPlot(Array.from({length:side**2+1},()=>[])),'invalid plot length');
}
const home=s=>s.workshop[addressKey(s.location)], step=(s,a)=>{const n=play(s,a);check(n!==s,'accepted '+JSON.stringify(a));return n};
let s=startAdventure({...defaultCharacter(),name:'Hana',portrait:'f1'},'estate-model',false);
s.gold=1800;s.goods.timber=s.goods.ore=s.goods.relic=250;s.knownTowns[addressKey(s.location)]=s.location;
s=step(s,{type:'business-start',revision:s.revision});
const land=cityLandPrice(s);s=step(s,{type:'city-land-buy',town:addressKey(s.location),quote:land,revision:s.revision});
const initial=structuredClone(s);
s=step(s,{type:'plot',cell:0,piece:0});
s=step(s,{type:'plot',cell:0,piece:32});
s=step(s,{type:'yard-offset',anchor:0,piece:32,x:1,y:-1,revision:s.revision});
s=step(s,{type:'yard-expand'});
eq(yardSide(home(s).plot),7,'old first expansion');
s=step(s,{type:'yard-expand-large',revision:s.revision});
eq(yardSide(home(s).plot),9,'old second expansion');
eq(saveAdventure(s,null),'saved');eq(loadAdventures().find(a=>a.id===s.id),s,'legacy 9×9 save exact');deleteAdventure(s.id);
for(const target of [11,13,15]){
 const side=target-2,action={type:'yard-expand-estate',target,revision:s.revision};eq(nextEstateSide(side),target,'next contiguous estate only');
 const xy=(x,y)=>cellAt(x,y,side), oldSide=xy(side-1,1);
 // A door at the boundary turns into an internal passable seam, while a
 // separate fully roofed room, furniture/offset, water and terrain survive.
 for(const [x,y] of [[side-2,side-2],[side-1,side-2],[side-2,side-1],[side-1,side-1]])s=step(s,{type:'plot',cell:xy(x,y),piece:0});
 s=step(s,{type:'yard-wall-perimeter',from:xy(side-2,side-2),to:xy(side-1,side-1),material:0,revision:s.revision});
 const room=yardRooms(home(s)).find(r=>r.cells.includes(xy(side-2,side-2)));check(room&&room.roofHeight!==null,'roofed room');
 s=step(s,{type:'yard-room',room:roomKey(room),name:'新しい部屋'+side,purpose:'workshop',roof:1});
 s=step(s,{type:'edge-wall',cell:oldSide,direction:1,operation:'place',material:0});s=step(s,{type:'edge-wall',cell:oldSide,direction:1,operation:'door'});s=step(s,{type:'edge-wall',cell:oldSide,direction:1,operation:'toggle'});
 s=step(s,{type:'terrain',cell:xy(side-1,3),radius:0,mode:'raise'});
 s=step(s,{type:'water',cell:xy(side-1,4),radius:0,mode:'fill'});
 action.revision=s.revision;
 const old=structuredClone(s),cost=ESTATE_EXPANSION_COST[target],estateBefore=businessPeriod(s,28).categories.find(c=>c.category==='estate');
 for(const extra of [{target:target+2},{target:side},{target:10},{revision:s.revision-1}]){
  eq(play(s,{...action,...extra}),s,'skip/stale/malformed rejected');}
 for(const g of ['gold','timber','ore']){const poor=structuredClone(s);if(g==='gold')poor.gold=cost[g]-1;else poor.goods[g]=cost[g]-1;eq(play(poor,action),poor,'insufficient '+g);}
 const noHome=structuredClone(s);delete noHome.workshop[addressKey(s.location)];eq(play(noHome,action),noHome,'no dwelling');
 s=step(s,action);const h=home(s);eq(h.plot.length,target**2,'new ring cells');
 eq([s.gold,s.goods.timber,s.goods.ore],[old.gold-cost.gold,old.goods.timber-cost.timber,old.goods.ore-cost.ore],'exact cash/material debit');
 const prior=home(old);
 for(const k of ['plot','terrain','water'])eq(h[k].slice(0,side**2),prior[k],'preserve '+k);
 for(const k of ['walls','roomSettings','furnitureOffsets','cityLand'])eq(h[k],prior[k],'preserve '+k);
 check(h.plot.slice(side**2).every(a=>a.length===0)&&h.terrain.slice(side**2).every(n=>n===0)&&h.water.slice(side**2).every(n=>n===0),'new bare ground');
 eq(play(s,action),s,'stale quote');eq(play(s,{...action,revision:s.revision}),s,'repeat target denied');
 eq(yardHistoryStatus(s).undo,0,'land acquisition permanent');
 const newSide=cellAt(side,1,target);check(canWalk(h.plot,oldSide,newSide,h.terrain,h.water,h.walls),'walk through open old border door');
 const estateAfter=businessPeriod(s,28).categories.find(c=>c.category==='estate');
 eq([estateAfter.spent-estateBefore.spent,estateAfter.entries-estateBefore.entries],[cost.gold,1],'estate ledger exact debit');
 check(validPlot(h.plot)&&validTerrain(h.terrain,h.plot)&&validWater(h.water,h.plot)&&validWalls(h.walls,h)&&validRoomSettings(h.roomSettings,h),'all layers valid');
 eq(saveAdventure(s,null),'saved','save purchase');eq(loadAdventures().find(a=>a.id===s.id),s,'full save exact');deleteAdventure(s.id);
 // Build a floor on the far ring then undo/redo without refunding the land.
 const anchor=cellAt(side-1,2,target),overhang=cellAt(side,2,target);s=step(s,{type:'plot',cell:anchor,piece:10000020});eq(owner(home(s).plot,overhang),anchor,'multi-cell furniture spans the new ring');s=step(s,{type:'plot',cell:overhang,piece:null});eq(owner(home(s).plot,overhang),-1,'whole furniture reclaimed from new ring');
 const far=cellAt(target-1,target-1,target),before=structuredClone(s);s=step(s,{type:'plot',cell:far,piece:0});s=step(s,{type:'yard-undo',revision:s.revision});eq(home(s).plot[far],[],'undo only floor');eq(s.gold,before.gold,'no land refund');s=step(s,{type:'yard-redo',revision:s.revision});eq(home(s).plot[far],[0],'redo floor');s=step(s,{type:'plot',cell:far,piece:null});
}
eq(nextEstateSide(15),undefined,'finite maximum');eq(play(s,{type:'yard-expand-estate',target:17,revision:s.revision}),s,'beyond maximum rejected');
eq(play(s,{type:'yard-expand-large',revision:s.revision}),s,'legacy second expansion not repurposed');
const key=addressKey(s.location),oldPlot=structuredClone(home(s)),traveler=step(s,{type:'travel',direction:0});
check(addressKey(traveler.location)!==key,'legitimate adjacent road');eq(traveler.workshop[key],oldPlot,'travel preserves prior estate');
const quote=cityLandPrice(traveler),bought=step(traveler,{type:'city-land-buy',town:addressKey(traveler.location),quote,revision:traveler.revision});
const expanded=step(bought,{type:'yard-expand'});eq(yardSide(home(expanded).plot),7,'separate town parcel grows independently');eq(expanded.workshop[key],oldPlot,'second town expansion preserves first estate');
console.log('PASS immutable town estate models',JSON.stringify({checks,plot:home(s).plot.length,gold:s.gold,initialGold:initial.gold,ledger:businessPeriod(s,28).categories.find(c=>c.category==='estate')}));
`},bundle:true,write:false,format:'esm',platform:'node',define:{'import.meta.env':'{}','process.env.NODE_ENV':'"production"'}});
try{await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));}catch(e){console.error(e.message);process.exitCode=1;}
