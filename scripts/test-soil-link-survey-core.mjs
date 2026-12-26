import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {W,N,MAX,BOARDS,PLANS,beginSoil,oracleSoil,settleSoil,assertSoil,vector,readSoilCore,analyzeSoil,preDetachReach} from './fixtures/soil-link-survey-driver.mjs';
const [native,wasm]=process.argv.slice(2);assert(native&&wasm);
const {instance:{exports:c}}=await WebAssembly.instantiate(await readFile(wasm));
let expected,actions=[],vectors=[],restores=[],steps=0;
function check(){const v=vector(expected);assert.equal(v.length,MAX);assert.deepEqual(vector(readSoilCore(c)),v,'WASM exact at '+steps);assertSoil(expected,assert);vectors.push(v.join(' '));steps++;}
function begin(level,trial=1,untimed=1){expected=beginSoil(level,trial,untimed);c.soil_begin(level,trial,untimed);actions.push('B '+[level,trial,untimed].join(' '));check();}
function tick(mask){expected=oracleSoil(expected,mask);assert.equal(c.soil_tick(mask),expected.phase);actions.push('T '+mask);check();return expected;}
function settle(mask){tick(mask);for(let i=0;expected.motion&&!expected.phase;i++){assert(i<16,'converges');tick(0);}return expected;}
const occupied=s=>s.earth.flatMap((v,i)=>v?[i]:[]);
const levels=[], noDetach=[];
for(let i=0;i<8;i++){
 const pre=preDetachReach(i);noDetach.push({level:i,reachable:pre.count,bits:pre.readBits});assert.notEqual(pre.readBits,3,'both survey readings require real soil separation');if(i===0)assert.equal(pre.readBits,0,'neither short reading reachable before detachment');
 begin(i,0,1);assert.equal(expected.level,i);assert.equal(expected.looseCount,0);assert.equal(expected.committed,0);
 for(const k of PLANS[i]){assert.equal(expected.phase,0);settle(k);}
 assert.equal(expected.phase,1);assert.equal(expected.moves,PLANS[i].length);assert.equal(expected.got,3);assert(expected.detach>0&&expected.fallRounds>0&&expected.crawlerFalls>0);levels.push({level:i,moves:expected.moves,detach:expected.detach,fallen:expected.fallCells,crawler:expected.crawlerFalls,score:expected.score});
}
begin(0);const initial=occupied(expected);tick(32);tick(16);assert.deepEqual(occupied(expected),initial);assert.equal(expected.moves,0);assert.equal(expected.started,0);
settle(2);assert.deepEqual(occupied(expected),initial);assert.equal(expected.detach,0);assert.equal(expected.looseCount,0);assert.equal(expected.groups,1);
settle(2);settle(2);assert.equal(expected.detach,0);assert.equal(expected.predict[20],2);assert.equal(expected.predict[6],1);assert.equal(expected.previewCount,1);
tick(2);assert.equal(expected.looseCount,1);assert.equal(expected.head,20);assert.equal(expected.motion,1);assert.equal(expected.reason,0);tick(0);assert.equal(expected.phase,2);assert.equal(expected.reason,1);assert.equal(expected.fallRounds,1);assert.equal(expected.crawlerFalls,0);assert.equal(expected.earth[expected.head],1);
begin(0);settle(1);settle(1);const m=expected.moves;tick(1);assert.equal(expected.blocked,1);assert.equal(expected.moves,m);tick(8);assert.equal(expected.blocked,2);assert.equal(expected.moves,m);assert.equal(expected.earth[29],1);
begin(0);tick(8);const afterCut=expected;assert.equal(afterCut.lastCut,30);assert.equal(afterCut.looseCount,7);assert.equal(afterCut.looseGroups,1);assert.equal(afterCut.head,30);assert.equal(afterCut.tail,16);assert.equal(afterCut.got,0);
const keep=afterCut.earth.map((v,i)=>v&&afterCut.support[i]?i:-1).filter(i=>i>=0);
const drop=afterCut.earth.map((v,i)=>v&&!afterCut.support[i]?i:-1).filter(i=>i>=0);
tick(0);assert.deepEqual(occupied(expected),[...keep,...drop.map(x=>x+W)].sort((a,b)=>a-b));assert.equal(expected.head,afterCut.head);assert.equal(expected.tail,afterCut.tail);assert.equal(expected.crawlerFalls,0);assert.equal(expected.looseCount,7);
tick(0);assert.deepEqual(occupied(expected),[...keep,...drop.map(x=>x+2*W)].sort((a,b)=>a-b));assert.equal(expected.looseCount,0);assert.equal(expected.motion,1);assert.equal(expected.crawlerFalls,0);tick(0);assert.equal(expected.motion,2);assert.equal(expected.head,30);tick(0);assert.equal(expected.head,44);tick(0);assert.equal(expected.head,58);tick(0);assert.equal(expected.got,0);assert.equal(expected.phase,0);assert.equal(expected.head,expected.exit,'arrival alone is not clear');
for(const d of PLANS[0].slice(1))settle(d);assert.equal(expected.phase,1);assert.equal(expected.got,3);
// A true articulation separates two components; both translated in same tick.
begin(1);settle(2);tick(8);assert.equal(expected.looseGroups,2);assert.equal(expected.looseCount,4);assert.equal(expected.lastDetachGroups,2);const oldHead=expected.head,oldTail=expected.tail;
const two=analyzeSoil(expected.rock,expected.earth).loose.map(g=>g.cells);assert.deepEqual(two,[[33,34,35],[46]]);
tick(0);assert.equal(expected.lastFallGroups,2);assert.equal(expected.lastFallCells,4);assert.equal(expected.earth[60],1);assert.equal(expected.earth[47],1);assert.equal(expected.earth[48],1);assert.equal(expected.earth[49],1);assert.equal(expected.head,oldHead);assert.equal(expected.tail,oldTail);assert.equal(expected.looseGroups,1);assert.equal(expected.crawlerFalls,0);tick(0);assert.equal(expected.earth[61],1);assert.equal(expected.earth[62],1);assert.equal(expected.earth[63],1);assert.equal(expected.looseCount,0);while(expected.motion)tick(0);
for(const k of PLANS[1].slice(2))settle(k);assert.equal(expected.phase,1);
// Diagonally adjacent fixed substrate is not an anchor.
begin(2);settle(1);settle(1);tick(8);assert.equal(expected.rock[22],1);assert.equal(expected.earth[35],1);assert.equal(expected.support[35],0);assert.equal(expected.looseCount,7);tick(0);assert.equal(expected.earth[49],1);assert.equal(expected.earth[35],0);assert.equal(expected.rock[22],1);while(expected.motion)tick(0);
// A separate second fixed-rock path preserves the supported component.
begin(4);settle(2);settle(2);tick(8);assert.equal(expected.dug,1);assert.equal(expected.detach,0);assert.equal(expected.looseCount,0);assert.equal(expected.support[37],1);assert.equal(expected.support[39],0);while(expected.motion)tick(0);
// Budget loss is genuine, in untimed as well as normal.
for(const untimed of [0,1]){begin(0,1,untimed);for(let i=0;i<BOARDS[0].limit;i++)settle(i%2?1:2);assert.equal(expected.phase,2);assert.equal(expected.reason,2);assert.equal(expected.got,0);assert.equal(expected.moves,BOARDS[0].limit);}
begin(0,1,0);for(let i=0;i<300;i++)tick(0);assert.equal(expected.phase,3);assert.equal(expected.reason,3);assert.equal(expected.started,0);
begin(0,1,1);for(let i=0;i<480;i++)tick(0);assert.equal(expected.phase,0);for(const k of PLANS[0])settle(k);assert.equal(expected.phase,1);assert(expected.ticks>480);
// Actual committed-board restoration and invalid forged duplicate earth/rock rejection.
begin(0,0,1);settle(8);let saved=expected;const args=s=>[s.head,s.tail,s.moves,s.got,s.detach,s.dug,s.fallRounds,s.fallCells,s.crawlerFalls,s.face,s.detachGroups];
function restore(s,ok,earth=s.earth){
 const p=args(s);c.soil_restore_begin(...p);earth.forEach((v,i)=>c.soil_restore_cell(i,v));assert.equal(c.soil_restore_finish(),ok);actions.push('R '+[...p,...earth].join(' '));restores.push(ok);
 if(ok){expected={...expected,...Object.fromEntries('head tail moves committed got detach dug fallRounds fallCells crawlerFalls face detachGroups groups looseGroups looseCount legal sampleCount'.split(' ').map(k=>[k,s[k]])),earth:s.earth.slice(),support:s.support.slice(),started:1,resumed:1};}check();
}
begin(0,0,1);let wrong=saved.earth.slice();wrong[70]=1;restore(saved,0,wrong);restore(saved,1);assert.equal(expected.resumed,1);assert.equal(expected.committed,1);for(const k of PLANS[0].slice(1))settle(k);assert.equal(expected.phase,1);
// High coverage of independent array oracle, collision/blocked, preview and timing,
// through deterministic seeded real button sequences.
let rng=0x29b764c1;const rand=n=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng%n;};
const masks=[0,0,0,1,2,4,8,16,32,3,12,24,48];
for(let i=0;i<320;i++){begin(i%8,1,1);for(let j=0;j<85&&!expected.phase;j++)tick(masks[rand(masks.length)]);}
const r=spawnSync(native,{input:actions.join('\n')+'\n',encoding:'utf8',maxBuffer:96*1024*1024});
assert.equal(r.status,0,r.stderr);const actual=r.stdout.trim().split('\n'),states=[],rs=[];for(const line of actual)if(line.startsWith('restore '))rs.push(Number(line.slice(8)));else states.push(line);
assert.deepEqual(rs,restores);assert.equal(states.length,vectors.length);for(let i=0;i<states.length;i++)assert.equal(states[i],vectors[i],'native exact '+i);
console.log(JSON.stringify({states:steps,fields:MAX,comparisons:steps*MAX,levels,noDetach,detachedTwoGroups:true,diagonalUnsupported:true,crush:true,budgetTrueLoss:true,lateUntimed:true,stableRestore:true,byteComparable:true}));
