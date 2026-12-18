import assert from 'node:assert/strict';
import {atlasLayout,chamberSize} from '../src/mini-games/re-chronicle/atlasGeometry.ts';
const walk=chamberSize(2448,420),shaft=chamberSize(900,1008);assert(walk.w>shaft.w*2&&shaft.h>walk.h*1.7);
const sectors=['hall','court','basement','tree','library','rememberedClassroom','echoBelfry','resonanceWalk','resonanceShaft','resonanceCistern','resonanceGallery'];
const pairs=[['echoBelfry','resonanceWalk'],['resonanceWalk','resonanceShaft'],['resonanceWalk','resonanceCistern'],['resonanceShaft','resonanceGallery'],['resonanceCistern','resonanceGallery'],['resonanceGallery','rememberedClassroom']];
const edges=pairs.map(([from,to],i)=>({id:String(i),from,to}));
function inspect(map,links){for(const e of links){const path=map.paths.get(e.id);assert.ok(path?.length>=2);assert.deepEqual(path[0],map.places.get(e.from));assert.deepEqual(path.at(-1),map.places.get(e.to));
 for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i];assert.ok(a.x===b.x||a.y===b.y);
 const dx=Math.sign(b.x-a.x),dy=Math.sign(b.y-a.y);for(let x=a.x,y=a.y;x!==b.x||y!==b.y;x+=dx,y+=dy){
 for(const [id,q] of map.places)if(id!==e.from&&id!==e.to)assert.ok(y!==q.y||Math.abs(x-q.x)>2,'corridor crosses '+id);
 }}}}
const full=atlasLayout(sectors,sectors,edges);inspect(full,edges);
assert.ok(full.places.get('resonanceShaft').y<full.places.get('resonanceWalk').y);
const partial=atlasLayout(sectors,['hall','court'],[{id:'a',from:'hall',to:'court'}]);
assert.equal(partial.places.size,2);assert.equal(partial.paths.size,1);assert.ok(!partial.places.has('resonanceShaft'));
const ids=Array.from({length:100},(_,i)=>'futureTest'+i),links=ids.slice(1).map((to,i)=>({id:'l'+i,from:ids[i],to}));
const large=atlasLayout(ids,ids,links);assert.equal(large.places.size,100);assert.equal(new Set([...large.places.values()].map(p=>p.x+','+p.y)).size,100);inspect(large,links);
assert.deepEqual([...partial.paths], [...atlasLayout(sectors,['hall','court'],[{id:'a',from:'hall',to:'court'}]).paths]);
console.log('RE:CHRONICLE atlas: loop, vertical, fog, no overlaps/cross-room routing, 100 synthetic rooms OK');
