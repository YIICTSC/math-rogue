import assert from 'node:assert/strict';
import {build} from 'esbuild';
const compiled=await build({stdin:{resolveDir:process.cwd(),contents:`
  export * from './src/components/school-dungeon/adventure';
  export * from './src/components/school-dungeon/terrain';
`},bundle:true,write:false,platform:'node',format:'esm'});
const {newAdventure,decorateFloor,slideAcrossIce,placeTerrain}=await import('data:text/javascript;base64,'+Buffer.from(compiled.outputFiles[0].contents).toString('base64'));
const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
let seed=321;
const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
for(const size of [26,40])for(let floor=1;floor<=100;floor++){
  const map=Array.from({length:size},(_,y)=>Array.from({length:size},(_,x)=>
    x&&y&&x<size-1&&y<size-1?(x===12?(y===6?'HALLWAY':'WALL'):'FLOOR'):'WALL'));
  map[size-3][size-3]='STAIRS';
  const s=newAdventure(), occupied=new Set(['8,8','15,6']);
  decorateFloor(s,map,2,2,floor,occupied,random);
  const queue=[[2,2]],seen=new Set(['2,2']);
  for(const [x,y] of queue)for(const [dx,dy] of dirs){
    const a=x+dx,b=y+dy,k=a+','+b;
    if(map[b][a]==='WALL'||seen.has(k)||s.terrain[k])continue;
    seen.add(k);queue.push([a,b]);
  }
  map.forEach((row,y)=>row.forEach((tile,x)=>{
    if(tile!=='WALL'&&!s.terrain[x+','+y])assert(seen.has(x+','+y));
  }));
  for(const [k,type] of Object.entries(s.terrain)){
    if(type==='SECRET')continue;
    const [x,y]=k.split(',').map(Number);
    assert(!occupied.has(k));
    assert(dirs.some(([dx,dy])=>s.terrain[(x+dx)+','+(y+dy)]===type));
  }
  assert(Object.values(s.terrain).includes('ICE')&&Object.values(s.terrain).includes('WATER'));
}
const map=[Array(8).fill('FLOOR')],ice={'1,0':'ICE','2,0':'ICE','3,0':'ICE'};
const slide=(t,block=()=>false)=>slideAcrossIce(map,t,1,0,1,0,block).x;
assert.equal(slide(ice),4);
assert.equal(slide(ice,x=>x===3),2);
assert.equal(slide({...ice,'4,0':'HOLE'}),3);
assert.equal(slide({...ice,'4,0':'WATER'}),3);
const terrain={};
placeTerrain(map,{x:0,y:0},terrain,[1,2,3,4,5].map(x=>({x,y:0})),['WATER','ICE','HOLE'],random);
assert.deepEqual(terrain,{});
console.log('PASS: 200 floors, connected dry paths, contiguous terrain, narrow corridors and slide stops');
