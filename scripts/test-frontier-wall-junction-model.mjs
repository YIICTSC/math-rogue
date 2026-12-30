import assert from 'node:assert/strict';
import {build} from 'esbuild';
const contents=`import {wallEdges} from './quarter'; import {dungeonWallJunctions,dungeonWallHeight} from './QuarterDungeonWall'; export {wallEdges,dungeonWallJunctions,dungeonWallHeight};`;
const r=await build({stdin:{resolveDir:process.cwd()+'/src/mini-games/school-trpg/adventure',contents,loader:'ts'},bundle:true,platform:'node',format:'esm',write:false,define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const {wallEdges,dungeonWallJunctions,dungeonWallHeight}=await import('data:text/javascript;base64,'+Buffer.from(r.outputFiles[0].text).toString('base64'));
let cases=0,ends=0,straight=0,corner=0,step=0;
const physical=([x,y])=>x+':'+y;
const vertices=e=>[-1,1].map(s=>physical([e.x+s*24*(e.mirror?-1:1),e.y+s*12]));
const blocks=[30,31,39,40,48,49],phase=x=>((Math.round(x/48)%2)+2)%2;
for(let mask=1;mask<64;mask++){
 const open=new Set(blocks.filter((_,i)=>mask>>i&1));
 for(let k=0;k<64;k++){
  const known=new Set(blocks.filter((_,i)=>k>>i&1));const edges=wallEdges(known,open);
  const covers=e=>Number(e.key.split(':')[0])%3===k%3;
  const joins=dungeonWallJunctions(edges,covers);
  for(const e of edges){
   const found=joins.get(e.key),h=dungeonWallHeight(e,covers(e));
   vertices(e).forEach((v,i)=>{
    const others=edges.filter(o=>o.key!==e.key&&vertices(o).includes(v));
    assert.equal(i?found.end:found.start,Math.max(0,...others.map(o=>dungeonWallHeight(o,covers(o)))));
    if(!others.length)ends++;
    for(const o of others){
     if(o.mirror===e.mirror){straight++;assert.notEqual(phase(o.x),phase(e.x));}
     else corner++;
     if(h!==dungeonWallHeight(o,covers(o)))step++;
    }
   });
  }
  cases++;
 }
}
assert.deepEqual({cases,ends,straight,corner,step},{cases:4032,ends:5120,straight:5120,corner:26624,step:10528});
console.log('PASS 4032 known/open-shape models: 5120 outer ends, 5120 straight joins, 26624 corner joins, 10528 height steps');
