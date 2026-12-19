import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {join} from 'node:path';
const [native,portable,upstreamDir]=process.argv.slice(2);
assert(native && portable,'provide native harness and WASM');
const m=new WebAssembly.Module(readFileSync(portable));
assert.deepEqual(WebAssembly.Module.imports(m),[]);
const h=new WebAssembly.Instance(m).exports;
const actions={U:1,L:2,D:4,R:8,A:16,B:32};
const solutions=JSON.parse(readFileSync('scripts/fixtures/pocket-laser-maze-solutions.json','utf8'));
const draws=[],rows=[];
const meta=i=>h.lm_meta(i);
const all=(n,f)=>Array.from({length:n},(_,i)=>f(i));
function act(c,v){
 draws.push(c+v);
 if(c==='r')h.lm_reset(v);if(c==='l')h.lm_lock(v);if(c==='p')h.lm_press(v);
 rows.push([...all(11,h.lm_meta),...all(30,h.lm_cell),...all(25,h.lm_hit),...all(2,j=>{
  let n=0;for(let i=0;i<4096;i++)n=(Math.imul(n,31)+h.lm_ray(j,i))>>>0;return n;
 })].join(',')+',');
}
const play=s=>{for(const c of s)act('p',actions[c]);};
act('r',0);
assert.equal(meta(9),8);
assert.equal(meta(6),1);
play('RRUU');
assert.equal(meta(1),5,'right/top walls hold the cursor in the stock slot');
play('B');
assert.equal(meta(6),1,'unarranged light misses its target');
assert.equal(meta(3),1);
play('RAB');
assert.equal(meta(8),1,'controls do not move pieces with the lamp on');
assert.equal(meta(3),0);
assert.equal(all(4096,i=>h.lm_ray(0,i)).some(Boolean),false,'switching off clears beam ink');
act('l',1);
play(solutions[0].inputs);
assert.equal(meta(4),1);
assert.equal(meta(6),0);
play('BBBB');
assert.equal(meta(0),0,'embedded trial cannot progress to standalone stages');
for(const [index,fixture] of solutions.entries()){
 act('r',index);
 play(fixture.inputs);
 assert.equal(meta(4),1,fixture.en+' exact solution: '+fixture.inputs);
 assert.equal(meta(6),0);
 assert.equal(all(25,h.lm_hit).reduce((a,b)=>a+b),fixture.targets);
 assert.equal(all(4096,i=>h.lm_ray(0,i)).some(Boolean),true);
 assert.equal(all(4096,i=>h.lm_ray(1,i)).some(Boolean),[3,6,7].includes(index),fixture.en+' source wavelength');
 play('B');
 if(index<7)assert.equal(meta(0),index+1,fixture.en+' advances after B to hide a solved beam');
 else assert.equal(meta(5),1,'last genuine puzzle completes full run');
}
// Mapping proof: normals turn only on their valid faces, splitters retain and reflect, prisms color that branch.
for(let tile=0;tile<22;tile++)for(let d=0;d<4;d++){
 const expected=tile<=4?['0123','4410','1442','3244','4034'][tile][d]:undefined;
 if(expected!==undefined)assert.equal(h.lm_logic(tile,d,0),Number(expected),tile+':'+d);
 if(tile>=5&&tile<=8){
  assert.equal(h.lm_logic(tile,d,0),d);
  assert.equal(h.lm_logic(tile,d,1),tile%2?[3,2,1,0][d]:[1,0,3,2][d]);
 }
 if(tile>=9)assert.equal(h.lm_logic(tile,d,0),4);
 if(tile>=9&&tile<17)assert.equal(h.lm_logic(tile,d,1),d===((tile-7)&3)?(tile<13?5:6):4);
}
if(upstreamDir){
 const provenance=JSON.parse(readFileSync('vendor/laser-maze/UPSTREAM.json','utf8'));
 const src=readFileSync(join(upstreamDir,provenance.source.path),'utf8');
 const snippet=src.split('\n').slice(provenance.source.firstLine-1,provenance.source.lastLine).join('\n')+'\n';
 assert.equal(snippet,readFileSync('vendor/laser-maze/trace.inc','utf8'));
 const rule=readFileSync(join(upstreamDir,'GameData.h'),'utf8').match(/tabel\[88\]\[6\]\s*=\s*\{([\s\S]*?)\n\};/)[1].split('\n').filter(l=>l.trimStart().startsWith('{'));
 assert.equal(rule.length,88);
 for(let row=0;row<88;row++){
  const a=rule[row].match(/\{([^}]+)\}/)[1].split(',').map(Number);
  assert.equal(h.lm_logic(row>>2,row&3,0),a[4],row+' original primary dispatch');
  assert.equal(h.lm_logic(row>>2,row&3,1),a[5],row+' original secondary dispatch');
 }
 console.log('PASS verbatim author trace + all 88 directional/wavelength rules against local pinned original (no asset read into output)');
}
let rng=12345;
for(let seed=0;seed<40;seed++){
 act('r',seed%8);
 for(let i=0;i<41;i++){
  rng=(Math.imul(rng,1664525)+1013904223)>>>0;
  act('p',1<<((rng>>>24)%6));
  assert(meta(1)>=0&&meta(1)<30,'all navigation stays on board/stock');
  assert(meta(6)>=0&&meta(6)<=3);
 }
}
const proc=spawnSync(native,{encoding:'utf8',input:draws.join('\n')+'\n',maxBuffer:16_000_000,timeout:20_000});
assert.equal(proc.status,0,proc.stderr);
const nativeRows=proc.stdout.trim().split('\n');
assert.equal(nativeRows.length,rows.length);
for(let i=0;i<rows.length;i++)assert.equal(rows[i],nativeRows[i],draws[i]+' at '+i);
console.log('PASS all 8 real layouts; reflection, split & prism semantics; wrong/check/advance; '+rows.length+' native/WASM states');
