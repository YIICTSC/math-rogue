import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {halls,atStart,oracle,fields,makeTape} from './fixtures/prism-imprint-hall.mjs';
const [bin,path]=process.argv.slice(2);assert(bin&&path);
const module=await WebAssembly.compile(await readFile(path));assert.deepEqual(WebAssembly.Module.imports(module),[]);
const e=(await WebAssembly.instantiate(module)).exports;
let lines=[],states=[],mode;
function capture(s){const a=fields.map((k,i)=>{assert.equal(e.prism_get(i),s[k],'WASM vs independent oracle field '+k+' at '+s.t);return s[k];});states.push(a.join(','));return s;}
function init(i,trial,host){
 lines.push('0 '+i+' '+Number(trial)+' '+Number(host));e.prism_begin(i,+trial,+host);
 mode={r:halls[trial?8:i],trial,host};mode.current=capture(atStart(mode.r,trial,host));
}
function move(mask,edge=0){lines.push('1 '+mask+' '+edge+' 0');e.prism_tick(mask,edge);mode.current=capture(oracle(mode.r,mode.current,mask,edge,mode.trial,mode.host));}
assert.equal(new Set(halls.map(r=>r.g.map(g=>Object.values(g).join(':')).join(';'))).size,9);
for(let i=0;i<halls.length;i++){
 const solution=makeTape(i);assert(solution.tape.length<230);assert.equal(solution.state.phase,1);assert.equal(solution.state.faults,0);
 init(i,i===8,true);for(const [m,k] of solution.tape)move(m,k);assert.equal(mode.current.phase,1);assert.equal(mode.current.points,i===0||i===8?400:500);
 for(const [kind,marks] of [['gap',0],['partial',1],['charge',0]]){
  const no=makeTape(i,kind);assert.equal(no.state.x,117);assert.equal(no.state.phase,0);assert.equal(no.state.marks,marks);
  if(kind==='charge')assert.equal(no.state.charge,2**halls[i].g.length-1);
  init(i,i===8,true);for(const [m,k] of no.tape)move(m,k);assert.equal(mode.current.marks,marks);
 }
 const mismatch=makeTape(i,'fault');assert.equal(mismatch.state.phase,2);assert.equal(mismatch.state.marks,0);assert.equal(mismatch.state.faults,3);
 init(i,i===8,true);for(const [m,k] of mismatch.tape)move(m,k);assert.equal(mode.current.phase,2);
}
init(0,true,true);for(let j=0;j<390;j++)move(0);assert.equal(mode.current.phase,0);assert.equal(mode.current.t,390);assert.equal(mode.current.left,-1);
init(0,true,false);for(let j=0;j<390;j++)move(0);assert.equal(mode.current.phase,3);assert.equal(mode.current.t,360);
let random=0x804ec021;const rand=()=>{random^=random<<13;random^=random>>>17;random^=random<<5;return random>>>0;};
for(let i=0;i<170;i++){init(i%9===8?0:i%9,i%9===8,!!(i&1));let prev=0;for(let t=0;t<145;t++){const m=rand()&63;move(m,m&~prev);prev=m;}}
const actual=spawnSync(bin,{input:lines.join('\n')+'\n',encoding:'utf8',maxBuffer:30*1024*1024});assert.equal(actual.status,0,actual.stderr);
assert.deepEqual(actual.stdout.trim().split('\n'),states);
console.log('PASS Prism Imprint Hall '+states.length+' exact native/WASM frames; nine unique rooms, charge/print/exit witnesses, split clocks and real losses');
