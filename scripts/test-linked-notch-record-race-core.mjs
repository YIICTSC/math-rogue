import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {spawnSync} from 'node:child_process';
import {fields,beginNotch,oracleNotch,readNotchCore,vector,assertNotch,sideOf,passable,pathNotch,station,targets,tagOf,humanDecision,restoreNotch,L,R,U,D,A,B} from './fixtures/linked-notch-record-race-driver.mjs';
const [native,wasm]=process.argv.slice(2);assert(native&&wasm);const {instance}=await WebAssembly.instantiate(await readFile(wasm));const c=instance.exports;let m,obs=0;const commands=[],rows=[];
function chk(){assert.deepEqual(readNotchCore(c),m,'actual state '+m.level+'/'+m.ticks);assertNotch(m,assert);rows.push(vector(m).join(' '));obs++;return m;}
function begin(st,trial,untimed){commands.push('B '+st+' '+Number(trial)+' '+Number(untimed));c.notch_begin(st,+trial,+untimed);m=beginNotch(st,trial,untimed);return chk();}
function tick(k=0){commands.push('T '+k);c.notch_tick(k);m=oracleNotch(m,k);return chk();}
function idle(n){for(let i=0;i<n;i++)tick();return m;}
function walk(x,y){const path=pathNotch(m,'h',x,y);assert(path);for(const k of path)tick(k);assert.equal(m.hx,x);assert.equal(m.hy,y);}
function select(id){let guard=0;while(m.hselected!==id){assert(++guard<=4);tick(A);}return m;}
function use(id){const t=targets[id];walk(...station(m,t));while(!sideOf(m,'h').hand.includes(id)){assert(!m.phase&&m.hlen<4&&m.ticks<2000);tick();}select(id);tick(B);assert(m.hconsumed&(1<<id));return m;}
function solve(delay=0){for(let k=0;!m.phase;k++){assert(k<2000);const key=humanDecision(m);tick(key);if(key&&delay)idle(delay);}assert.equal(m.phase,1);return m;}
for(let st=0;st<8;st++)for(const tr of [true,false]){
 begin(st,tr,true);const a=solve(1);assert.equal(a.hrecords,3);assert.equal(a.hprepared,7);assert.equal(a.hplacements,3);assert.equal(a.hremoved,0);assert.equal(a.hoccupancy,6);assert(a.haccepted===5&&a.hbonuses>0);
 begin(st,tr,true);while(!m.phase){assert(m.ticks<1500);tick();}assert.equal(m.phase,2);assert.equal(m.reason,1);assert.equal(m.crecords,3);assert.equal(m.cprepared,7);assert.equal(m.cplacements,3);assert(m.cpuactions>m.caccepted);assert(m.cmoves>10);assert.equal(m.hstarted,0);
}
// Timed finite source: same elapsed time causes independent *different ids*.
begin(0,true,true);idle(11);assert.equal(m.hlen,0);tick();assert.equal(m.hhand0,0);assert.equal(m.chand0,1);idle(36);assert.equal(m.hlen,4);assert.equal(m.hhead,4);idle(40);assert.equal(m.hgauge,12);assert.equal(m.hhead,4);assert.equal(m.hdraws,4);assert.equal(m.hstock,9);
const preview=m;tick(A);assert.equal(m.hhead,preview.hhead);assert.equal(m.hconsumed,0);assert.equal(m.hbonuses,0);assert.equal(m.hprev,-1);assert.equal(m.hstarted,0);
// Same-tick pair: valid first stand triangle vs circle, second station same triangle.
// Both branches use an exact identity and equal ticks; only the previous tag differs.
function matchBranch(matched){
 begin(0,true,true);idle(60);walk(2,2);tick(matched?0:A);const id=matched?0:1;assert.equal(m.hselected,id);tick(B);assert.equal(m.hfifo0,id);assert.equal(m.hhead,5);assert.equal(m.hlen,4);assert.equal(m.hgauge,0);
 // At actual human gate station, right is blocked by the stand.
 walk(1,1);tick(matched?A:0);assert.equal(m.hselected,2);const pre=m;tick(B);assert.equal(m.hfifo1,2);assert.equal(m.hprev,tagOf(m,2));assert.equal(m.haccepted,2);assert.equal(m.hbonuses,matched?1:0);assert.equal(m.hgauge,pre.hgauge+1+(matched?6:0));const post=m;idle(2);return {post,now:m};
}
const eq=matchBranch(true),ne=matchBranch(false);assert.equal(eq.post.ticks,ne.post.ticks);assert.equal(eq.post.hgauge-ne.post.hgauge,6);assert.equal(eq.now.ticks,ne.now.ticks);assert.equal(eq.now.hhead,ne.now.hhead+1);assert.equal(eq.now.hhand3,5);assert.deepEqual(fields.filter(k=>k.startsWith('c')&&sideFieldsLike(k)).map(k=>eq.now[k]),fields.filter(k=>k.startsWith('c')&&sideFieldsLike(k)).map(k=>ne.now[k]));
function sideFieldsLike(k){return !['cpunext','cpuperiod','cpuactions','cpulast'].includes(k);}
begin(0,true,true);idle(60);use(0);assert.equal(m.hoccupancy,1);assert(!passable(m,'h',3,2));const gate=m;tick(R);assert.equal(m.hx,2);assert.equal(m.hevent,3);assert.equal(m.hblocked,1);
select(1);const old=m;tick(B);assert.equal(m.hevent,7);assert.equal(m.hconsumed,old.hconsumed);assert.equal(m.hbonuses,old.hbonuses);assert.equal(m.hprev,old.hprev);assert.equal(m.hfifo0,0);
select(3);const wrong=m;tick(B);assert.equal(m.hevent,7);assert.equal(m.hbonuses,wrong.hbonuses);assert.equal(m.hprev,wrong.hprev);assert.equal(m.hconsumed,wrong.hconsumed); // same-tag invalid station
use(2);assert.deepEqual([m.hfifo0,m.hfifo1],[0,2]);assert(!passable(m,'h',3,2));use(3);assert.equal(m.hremoved,0);assert.deepEqual([m.hfifo0,m.hfifo1],[2,3]);assert(passable(m,'h',3,2));assert(m.hconsumed&1);assert(!sideOf(m,'h').hand.includes(0));
walk(3,2);assert.equal(m.hx,3);assert.equal(m.hy,2);assert.equal(m.hrecords,0);use(4);assert.equal(m.hrecords,1);use(5);assert.equal(m.phase,1);
// Finite stock exhaustion by actual filing actions; no phantom previous-tag bonus.
begin(0,true,true);while(!m.phase){assert(m.ticks<500);if(m.hlen){const before=m;tick(B);assert.equal(m.hprev,before.hprev);assert.equal(m.hbonuses,before.hbonuses);}else tick();}
assert.equal(m.reason,2);assert(m.hfiled>0);assert.equal(m.hstarted,0);assert.equal(m.haccepted,0);assert.equal(m.hrecords,0);
// Finite actual attempted walking budget; no discovery from blocked attempts.
begin(0,true,true);while(!m.phase)tick(L);assert.equal(m.reason,2);assert.equal(m.hspent,m.budget);assert.equal(m.hstarted,0);assert.equal(m.hmoves,0);
// Independent opponent normal timed win on faster profile and slow late Jikkuri.
begin(1,true,false);while(!m.phase)tick();assert.equal(m.reason,1);assert(m.ticks<650);
begin(0,true,true);idle(700);assert.equal(m.phase,0);assert.equal(m.hstarted,0);assert(m.caccepted>0&&m.cpuactions>0&&m.cmoves>0);assert.equal(solve().phase,1);assert(m.ticks>700);
begin(0,true,false);idle(650);assert.equal(m.phase,3);assert.equal(m.reason,4);assert.equal(m.hstarted,0);
// Exact simultaneous last legal report yields a deterministic draw.
begin(0,true,true);idle(60);for(const id of [0,2,3,4])use(id);walk(...station(m,4));while(!sideOf(m,'h').hand.includes(5))tick();select(5);assert.equal(m.hrecords,1);while(m.ticks<1055)tick();assert.equal(m.crecords,1);tick(B);assert.equal(m.phase,2);assert.equal(m.reason,3);assert.equal(m.hrecords,3);assert.equal(m.crecords,3);
// Exact active replay preserves both queues, timers, cards, FIFO and positions.
begin(0,false,true);const history=[];function savedTick(k){history.push(k);return tick(k);}for(let i=0;i<60;i++)savedTick(0);for(const k of [R,R,B,0,0,L,U,A,B,0,0])savedTick(k);const checkpoint=m;assert.deepEqual(restoreNotch(0,history),checkpoint);begin(0,false,true);for(const k of history)tick(k);assert.deepEqual(m,checkpoint);
let rng=0x216734;for(let i=0;i<45;i++){begin(i%8,i%3!==0,i%2===0);for(let t=0;t<800&&!m.phase;t++){rng=(Math.imul(rng,1664525)+1013904223)>>>0;tick([0,0,L,R,U,D,A,B,A|B,63][rng%10]);}if(m.phase){const frozen=m;tick(B);assert.deepEqual(m,frozen);}}
const run=spawnSync(native,[],{input:commands.join('\n')+'\n',encoding:'utf8',maxBuffer:128*1024*1024});assert.equal(run.status,0,run.stderr);const actual=run.stdout.trim().split('\n');assert.equal(actual.length,rows.length);for(let i=0;i<rows.length;i++)assert.equal(actual[i],rows[i],'native oracle row '+i);
console.log('Linked notch actual native/WASM/independent',obs,'x',fields.length,'all 8 short/full wins and real CPU wins, finite identities, exact same-tick tag draw divergence, FIFO and released passage, legal rejects, natural resources, simultaneous draw, late and exact active replay');
