import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
const [native,wasm] = process.argv.slice(2);
if(!native) throw Error('Provide native executable and optional WASM');
const key={up:1,down:2,turbo:4,demo:8,a:16,b:32};
const cases=[
  {name:'five-ball idle misses',input:[key.a,0,...Array(1100).fill(0)]},
  {name:'manual edges and turbo',input:[key.turbo|key.a,key.turbo,...Array(15).fill(key.up),...Array(15).fill(0),...Array(25).fill(key.down),...Array(300).fill(0)]},
  {name:'demo, native full arcade',input:[key.demo|key.a,key.demo,...Array(24000).fill(0)]},
  {name:'mute, demo abort, and restarts',input:[key.b|key.demo,key.demo,...Array(40).fill(0),key.a,...Array(1200).fill(0),key.a|key.turbo,key.turbo,...Array(20).fill(0)]},
];
let module;
if(wasm){
  module = await WebAssembly.compile(await readFile(wasm));
  assert.deepEqual(WebAssembly.Module.imports(module),[],'independent kernel must not load external code');
  assert.deepEqual(WebAssembly.Module.exports(module).filter(x=>x.kind==='function').map(x=>x.name).sort(),['bv_boot','bv_read','bv_tick']);
}
let compared=0;
for(const c of cases){
  const process=spawnSync(native,[],{input:c.input.join('\n'),encoding:'utf8',maxBuffer:16*1024*1024});
  assert.equal(process.status,0,process.stderr);
  const frames=process.stdout.trim().split('\n').map(line=>line.split(' ').map(Number));
  assert.equal(frames.length,c.input.length+1);
  assert.deepEqual(frames[0].slice(0,14),[3,29,14,-1,1,11,0,0,30,0,1,0,0,0]);
  assert.deepEqual(frames[2].slice(1,5),[28,15,-1,1]);
  assert(frames.some(f=>f[7]===5 && f[13]===50),'new round starts with 50 bricks and 5 balls');
  const stats=frames.reduce((a,f)=>({top:Math.max(a.top,f[6]),boards:Math.max(a.boards,f[11]),least:Math.min(a.least,f[13])}),{top:0,boards:0,least:50});
  if(c.name.startsWith('five')){
    assert.deepEqual([...new Set(frames.slice(2).map(f=>f[7]))],[5,4,3,2,1,0]);
    const lost=frames.findIndex(f=>f[0]===0);
    assert.equal(frames.findIndex((f,i)=>i>lost&&f[7]===4)-lost,31,'original loss delay');
    assert.equal(frames.at(-1)[0],3);
  }
  if(c.name.startsWith('manual')){
    assert.equal(frames[2][8],60);
    assert.equal(frames[17][5],0);
    assert.equal(frames[32][5],0,'release stops movement');
    assert.equal(frames[57][5],22);
  }
  if(c.name.startsWith('demo')){
    assert.equal(frames[2][9],1);
    assert(stats.top>=20&&stats.least<40,'demo can sustain brick and racket collisions');
    assert(stats.boards>0&&frames.some(f=>f[11]>0&&f[13]===50),'last block is followed by an original safe board refill');
    assert(frames.some(f=>f[12]&2),'racket hit');
    assert(frames.some(f=>f[12]&8),'brick hit');
    for(let i=1;i<frames.length;i++){
      const f=frames[i], prev=frames[i-1];
      const score=prev.slice(14).reduce((n,v,index)=>n+(v&&!f[14+index]?5-Math.floor(index/10):0),0);
      if(f[13]<prev[13]&&f[6]>=prev[6]&&f[0]!==3)assert.equal(f[6]-prev[6],score);
    }
  }
  if(c.name.startsWith('mute')){
    assert.equal(frames[2][10],0);
    assert.equal(frames[2][9],1);
    assert.equal(frames[43][9],0,'normal A leaves demo');
    assert(frames.slice(2,44).every(f=>f[12]===0),'original silent mode dispatches no effects');
  }
  if(module){
    const {exports:e}=await WebAssembly.instantiate(module);
    e.bv_boot();
    for(let i=0;i<frames.length;i++){
      if(i)e.bv_tick(c.input[i-1]);
      assert.deepEqual(Array.from({length:64},(_,j)=>e.bv_read(j)),frames[i],c.name+' frame '+i);
    }
  }
  compared+=frames.length;
  console.log(c.name,JSON.stringify(stats));
}
console.log('PASS '+compared+' frames '+(module?'for identical compiled original C++ native/browser kernels':'in compiled original native C++'));
