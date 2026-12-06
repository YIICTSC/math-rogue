import assert from 'node:assert/strict';
import {build} from 'esbuild';
const {outputFiles:[js]}=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-island/islandCivicRoomMeshes';
export * from './src/mini-games/gakuro-island/islandDiningDisplay';
export * from './src/mini-games/gakuro-island/islandCafeActions';
export * from './src/mini-games/gakuro-island/islandLunchActions';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(js.text).toString('base64'));
for(const mood of [true,false])for(let served=0;served<=3;served++)for(let menu=0;menu<=7;menu++)
 assert.deepEqual(m.decodeDiningDisplay(m.diningDisplay(mood,served,menu)),{open:mood,served,menu});
for(const kind of ['cafe','lunch']){
 const made=[],tracked=[];
 const make=kind=>(color,x,y,z,w,h,d)=>{
  const object={kind,color,x,y,z,w,h,d,visible:true,rotation:{}};made.push(object);return object;
 };
 const update=m.buildCivicRoom(kind,{box:make('box'),orb:make('orb'),roll:make('roll'),tip:make('tip'),retain:o=>tracked.push(o),paint:(o,c)=>o.color=c});
 const walk=kind==='cafe'?m.cafeWalkable:m.lunchWalkable;
 assert(walk({x:3,z:5})&&walk({x:3,z:2})&&!walk({x:3,z:1}));
 assert(!walk({x:1,z:3})&&!walk({x:5,z:3}));
 update(-1,m.diningDisplay(false,0,0));assert(tracked.every(o=>!o.visible));
 update(0,m.diningDisplay(true,0,0));assert(tracked.filter(o=>o.visible).length>=7);
 const unserved=tracked.filter(o=>o.visible).length;
 update(0,m.diningDisplay(true,1,kind==='lunch'?4:1));assert(tracked.filter(o=>o.visible).length>unserved);
 assert(made.every(o=>o.x-o.w/2>=-.5&&o.x+o.w/2<=6.5&&o.z-o.d/2>=-.55&&o.z+o.d/2<=5.5));
}
console.log('PASS dining view: 64 display values, legacy layout collision, counter activation, closed staff, visible served dishes and bounded furnishings.');
