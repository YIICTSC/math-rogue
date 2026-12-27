import assert from 'node:assert/strict';
import fs from 'node:fs';
import {spawnSync} from 'node:child_process';
import {CourtReference,graph,triples} from './fixtures/marker-court-reference.mjs';
import {openings,winRoutes} from './fixtures/marker-court-openings.mjs';
const binary=process.argv[2],wasm=process.argv[3];assert.ok(binary&&wasm);
const W=(await WebAssembly.instantiate(fs.readFileSync(wasm))).instance.exports;
assert.equal(W.court_fields(),104);
for(let i=0;i<18;i++)for(let j=0;j<18;j++)assert.equal(W.court_edge(i,j),+graph[i].includes(j));
for(let i=0;i<12;i++)for(let j=0;j<3;j++)assert.equal(W.court_line(i,j),triples[i][j]);
for(let i=0;i<9;i++){assert.equal(W.court_history_len(i),openings[i].length);for(let k=0;k<openings[i].length;k++)for(let j=0;j<3;j++)assert.equal(W.court_history(i,k,j),openings[i][k][j]);}
let r,frames=[],commands=[],coverage=new Set(),lossRoutes={};
const snapshot=()=>Array.from({length:104},(_,i)=>W.court_get(i));
function compare(res,expected,cmd){assert.equal(res,expected,cmd.join(' '));const data=r.fields(),actual=snapshot();assert.deepEqual(actual,data,cmd.join(' '));assert.equal(data[8]+data[10]+data[16],6);assert.equal(data[9]+data[11]+data[15],6);commands.push(cmd.join(' '));frames.push([res,...data].join(' '));}
function begin(stage,short=false,untimed=true){r=new CourtReference(stage,short,untimed);compare(W.court_begin(stage,+short,+untimed),0,[0,stage,+short,+untimed]);}
function tick(k=0,h=k){const prev=r.fields();const v=r.tick(h,k);compare(W.court_tick(h,k),v,[1,h,k,0]);const now=r.fields();
 if(prev[5]&&k===16){const x=prev[6];if(prev[37+x]===2){if(prev[55+x]&&!prev[73+x]){assert.equal(now[15],prev[15]);coverage.add('protected-reject');}if(prev[55+x]&&prev[73+x]){assert.ok(now[15]>prev[15]);coverage.add('all-protected');}}}
 if(prev[8]>0&&prev[10]===3&&k===16&&prev[37+prev[6]]===1){assert.equal(now[12],prev[12]);coverage.add('reserve-no-move');}
 if(now[14]>prev[14])coverage.add('fly');if(now[28]>prev[28])coverage.add('dual');
 if(k===16&&!prev[5]&&prev[7]>=0&&prev[37+prev[6]]===0&&prev[10]!==3&&!graph[prev[7]].includes(prev[6])){assert.equal(now[12],prev[12]);coverage.add('four-no-fly');}
 if(now[5]&&!prev[5])coverage.add('pending');
 if(prev[31]!==0&&now[31]===prev[31]&&now[12]>prev[12]&&!now[5])coverage.add('old-no-repeat');
 if(v===1||v===2||v===3)coverage.add('terminal-'+v+'-'+now[1]);return v;
}
function go(n){while(r.cursor%6!==n%6)tick(((n%6-r.cursor%6+6)%6)<=3?2:1);while(Math.floor(r.cursor/6)!==Math.floor(n/6))tick((Math.floor(n/6)-Math.floor(r.cursor/6)+3)%3===1?8:4);}
function click(n){go(n);tick(16);}
function act([f,d,k]){if(f>=0)click(f);click(d);if(k>=0){assert.equal(r.pending,true);const before=r.retired[0];click(k);assert.equal(r.retired[0],before+1);}assert.equal(r.pending,false);}
function win(i){begin(i,i===8);const start=r.played;for(const m of winRoutes[i])act(m);assert.equal(r.phase,1,'actual route '+i);assert.ok(r.played>start);console.log('court',i,'won age',r.age,'reason',r.reason,'retired',r.retired,'flew',r.flew,'dual',r.dual);}
for(let i=0;i<9;i++)win(i);
// Actual legal short placement creates mandatory separate retirement; a held A cannot select the next node.
begin(0,true);tick(2);assert.equal(r.played,0);go(winRoutes[8][0][1]);tick(16);assert.ok(r.pending&&r.lastLines>0);const held=r.retired[0];for(let i=0;i<16;i++)tick(0,16);assert.equal(r.retired[0],held);assert.equal(r.pending,true);tick(32);assert.equal(r.pending,true);const wrong=r.mark(1).find(x=>!r.retirable(1).includes(x));if(wrong!==undefined){click(wrong);assert.equal(r.retired[0],held);}
const log=r.log.slice(),old=r.fields(),age=r.age;
begin(0,true);for(const n of log)compare(W.court_replay(n),r.click(n),[2,n,0,0]);compare(W.court_restore_age(age),r.restoreAge(age),[3,age,0,0]);assert.deepEqual(snapshot().filter((_,i)=>i!==6),old.filter((_,i)=>i!==6));assert.equal(r.pending,true);click(winRoutes[8][0][2]);for(const a of winRoutes[8].slice(1))act(a);assert.equal(r.phase,1);coverage.add('mid-retire-resume');
// Separately restore a real movement-induced triple while its required retirement is pending.
// The obsolete source point must never be treated as a selected marker during restoration.
begin(1);const [moveFrom,moveTo,ret]=winRoutes[1][0];click(moveFrom);click(moveTo);assert.equal(r.pending,true);assert.equal(r.selected,-1);const savedMove=r.log.slice(),savedAge=r.age,mid=r.fields();begin(1);for(const n of savedMove)compare(W.court_replay(n),r.click(n),[2,n,0,0]);compare(W.court_restore_age(savedAge),r.restoreAge(savedAge),[3,savedAge,0,0]);assert.deepEqual(r.fields(),mid);click(ret);for(const a of winRoutes[1].slice(1))act(a);assert.equal(r.phase,1);coverage.add('mid-moved-retire-resume');
// Late host-owned Jikkuri does not disable game rules, only the external clock.
begin(0,true,true);for(let i=0;i<1370;i++)tick();assert.equal(r.phase,0);assert.equal(r.played,0);for(const a of winRoutes[8])act(a);assert.equal(r.phase,1);console.log('late age',r.age);
begin(0,true,false);for(let i=0;i<1100;i++)tick();assert.equal(r.reason,5);assert.equal(r.played,0);
// Three visible with a reserve cannot move: actually confirm own node as invalid; complete legal placement next.
begin(7);click(r.mark(0)[0]);assert.equal(r.played,0);for(const a of winRoutes[7])act(a);assert.equal(r.phase,1);
// Four markers: actual nonadjacent target rejected; then legal nearby move.
begin(4);assert.equal(r.mark(0).length,4);const f=r.mark(0)[0];click(f);const dest=r.b.findIndex((v,i)=>v===0&&!graph[f].includes(i));click(dest);assert.equal(r.played,0);tick(32);assert.equal(r.selected,-1);
// Selection/cancel spam is neither a real move nor a draw condition.
begin(4);const own=r.mark(0);for(let n=0;n<360;n++){click(own[n%own.length]);tick(32);}assert.equal(r.phase,0);assert.equal(r.played,0);assert.equal(r.log.length,0);coverage.add('cursor-no-draw');
begin(0,true,true);for(const a of [[-1,5,15],[9,15,-1],[5,4,-1],[4,5,14],[3,4,-1]])act(a);assert.equal(r.phase,2);assert.equal(r.reason,2);
begin(0,true,true);for(const a of [[-1,8,-1],[10,4,-1],[17,16,-1],[16,17,-1],[8,7,-1],[7,8,-1]])act(a);assert.equal(r.phase,3);assert.equal(r.reason,3);
let seed=20261227;const rnd=n=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)%n;
for(let q=0;q<400;q++){
 const stage=q%9;begin(stage,stage===8,true);const route=[];
 for(let t=0;t<70&&!r.phase;t++){
  if(r.pending){const wrong=r.mark(1).find(x=>!r.retirable(1).includes(x));if(wrong!==undefined)click(wrong);const k=r.retirable(1)[rnd(r.retirable(1).length)];click(k);route[route.length-1][2]=k;continue;}
  const opts=r.options(0);if(!opts.length)break;const [f,d]=opts[rnd(opts.length)];route.push([f,d,-1]);if(f>=0)click(f);click(d);
 }
 if(r.phase===2||r.phase===3){const key=r.phase+'-'+r.reason;if(!lossRoutes[key])lossRoutes[key]={stage,route};}
}
for(const x of ['pending','dual','fly','all-protected','protected-reject','reserve-no-move','four-no-fly','old-no-repeat','terminal-1-1','terminal-1-2','terminal-2-1','terminal-3-3','mid-retire-resume','mid-moved-retire-resume'])assert.ok(coverage.has(x),'missing '+x+' '+[...coverage]);
const out=spawnSync(binary,{input:commands.join('\n')+'\n',encoding:'utf8',maxBuffer:95*1024*1024});assert.equal(out.status,0,out.stderr);assert.deepEqual(out.stdout.trim().split('\n'),frames);console.log('native/WASM/independent graph',frames.length,'x104 fields; coverage',Array.from(coverage).sort().join(','));console.log('natural loss routes',JSON.stringify(lossRoutes));
