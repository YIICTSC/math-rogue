import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {courses} from './fixtures/chalk-drift-relay.mjs';
const module=await WebAssembly.compile(await readFile(process.argv[3]));
assert.deepEqual(WebAssembly.Module.imports(module),[]);
const {chalk_begin:b,chalk_tick:t,chalk_get:g}=new WebAssembly.Instance(module,{}).exports;
const input=[],rows=[];
function tr(result){rows.push([result,...Array.from({length:36},(_,i)=>g(i))].join(' '));return result;}
function begin(r,host=0){b(r,r===8?1:0,host);input.push('b '+[r,r===8?1:0,host].join(' '));tr(0);}
function tick(mask=0,edge=0){input.push('t '+mask+' '+edge);return tr(t(mask,edge));}
function to(pred,cap=90,mask=0){for(let i=0;i<cap&&!pred();i++)tick(mask);assert(pred());}
function chalkLine(r,i,lift=false){
 const [,direction,target]=courses[r][i],turn=direction>0?8:4,back=direction>0?4:8;
 assert.equal(g(20),i);assert.equal(g(14),direction);assert.equal(g(18),target);
 for(let j=0;j<26;j++)tick(16,j===0?16:0);assert(g(13)>20);
 to(()=>g(19)===17,70);to(()=>g(19)===9,12,turn);
 to(()=>g(19)===1,13,32|back);
 assert(g(12)*direction>=10);assert(g(4)*direction<=-2);assert(g(15)>=4);assert(g(28)>0);
 tick((lift?0:32)|back);
 assert.equal(g(26),1);assert.equal(g(21),lift?2:3);assert.equal(g(5),i+(lift?0:1));
 if(!lift)assert(g(25)>=4);
 return [g(22),g(23),g(24),g(26)];
}
for(let r=0;r<9;r++){
 begin(r);assert.equal(g(17),courses[r].length);
 for(let i=0;i<courses[r].length;i++){chalkLine(r,i);if(!g(0))to(()=>!g(16),14);}
 assert.equal(g(0),1);assert(g(8)>600);
}
begin(8);const success=chalkLine(8,0);begin(8);const dry=chalkLine(8,0,true);
assert.deepEqual(dry,success,'exactly same landing position, heading, physical side speed and flag band; no chalk through the line does not count');
assert.equal(g(25),0);assert.equal(g(7),1);to(()=>!g(16),15);chalkLine(8,0,true);assert.equal(g(0),2);assert.equal(g(5),0);
begin(8);chalkLine(8,0);to(()=>g(0)===3,365);assert.equal(g(5),1);
begin(8,1);for(let k=0;k<420;k++)tick();assert.equal(g(0),0);assert.equal(g(11),-1);assert.equal(g(7),2);assert.equal(g(5),0);
let seed=0xb16b;
for(let ri=0;ri<9;ri++)for(let j=0;j<20;j++){
 begin(ri,j%2);let prev=0;for(let k=0;k<166;k++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const now=[0,1,2,4,8,16,32,17][seed>>>29];tick(now,now&~prev);prev=now;}
 assert(g(3)>=13*16&&g(3)<=51*16);assert(g(4)>=-8&&g(4)<=8);assert(g(7)>=0&&g(7)<=2);assert(g(5)<g(17)||g(0)===1);
}
const result=spawnSync(process.argv[2],{input:input.join('\n')+'\n',encoding:'utf8',maxBuffer:32*1024*1024});
assert.equal(result.status,0,result.stderr);assert.equal(result.stdout.trim(),rows.join('\n'),'native and WASM at every physical step');
console.log('PASS eight full chalk tracks, genuine short, same-position/same-velocity chalkless refusal, held drift and independent dual clocks;',rows.length,'native/WASM states');