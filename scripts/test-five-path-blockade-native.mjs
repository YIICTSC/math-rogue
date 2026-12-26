import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {pathTo} from './fixtures/five-path-blockade-rush-driver.mjs';
const [native,wasm]=process.argv.slice(2);assert(native&&wasm,'native executable and WASM required');
const bytes=await readFile(wasm),module=await WebAssembly.compile(bytes);assert.deepEqual(WebAssembly.Module.imports(module),[]);
const edges=[[0,1],[0,3],[1,4],[3,4],[0,2],[1,2],[2,3],[2,4]],allGraphs=new Map();
const short=[[254,178],[63,226],[246,68],[187,220],[247,204],[95,204],[221,116],[249,44]];
const full=[[254,178],[63,226],[55,68],[246,68],[91,150],[187,220],[122,52],[221,116]];
const dcode=n=>Array.from({length:5},()=>{const x=n%3;n=Math.floor(n/3);return x;});
const boardKey=(b,t)=>b.join('')+':'+t;
function legal(graph,b,t){const vacant=b.indexOf(0);return b.flatMap((n,i)=>n===t&&edges.some(([a,c],e)=>(graph&(1<<e))&&((a===i&&c===vacant)||(c===i&&a===vacant)))?[i]:[]);}
function after(b,t,from){const x=[...b];x[x.indexOf(0)]=t;x[from]=0;return x;}
function oracle(graph){
 if(allGraphs.has(graph))return allGraphs.get(graph);
 // Independent reverse-edge retrograde queue. It visits only actual positions
 // with two stones of each kind and a vacancy; remaining nodes are draws.
 const nodes=new Map();for(let code=0;code<243;code++){const b=dcode(code);if(b.filter(x=>x===1).length!==2||b.filter(x=>x===2).length!==2||b.filter(x=>x===0).length!==1)continue;
  for(let t=1;t<=2;t++){const k=boardKey(b,t),actions=legal(graph,b,t);nodes.set(k,{b,t,actions,remaining:actions.length,parents:[],out:0,dist:0,longest:0});}}
 assert.equal(nodes.size,60);
 for(const [k,node]of nodes)for(const from of node.actions){const child=nodes.get(boardKey(after(node.b,node.t,from),3-node.t));assert(child);child.parents.push(k);}
 const q=[];for(const [k,n] of nodes)if(!n.actions.length){n.out=-1;q.push(k);}
 while(q.length){q.sort((a,b)=>nodes.get(a).dist-nodes.get(b).dist);const k=q.shift(),n=nodes.get(k);
  for(const p of n.parents){const parent=nodes.get(p);if(parent.out)continue;
   if(n.out===-1){parent.out=1;parent.dist=n.dist+1;q.push(p);}
   else{parent.remaining--;parent.longest=Math.max(parent.longest,n.dist);if(!parent.remaining){parent.out=-1;parent.dist=parent.longest+1;q.push(p);}}
  }}
 // Validate all 60 solved/unresolved positions against mathematical conditions.
 for(const n of nodes.values()){const children=n.actions.map(from=>nodes.get(boardKey(after(n.b,n.t,from),3-n.t)));
  if(n.out===1)assert.equal(n.dist,Math.min(...children.filter(x=>x.out===-1).map(x=>x.dist))+1);
  else if(n.out===-1&&children.length){assert(children.every(x=>x.out===1));assert.equal(n.dist,Math.max(...children.map(x=>x.dist))+1);}
  else if(n.out===0){assert(children.some(x=>x.out===0));assert(!children.some(x=>x.out===-1));}
 }
 allGraphs.set(graph,nodes);return nodes;
}
function optimal(graph,b,t,chosen){
 const nodes=oracle(graph),acts=legal(graph,b,t);if(!acts.length){assert.equal(chosen,-1);return;}
 assert(acts.includes(chosen));const children=acts.map(from=>({from,...nodes.get(boardKey(after(b,t,from),3-t))}));
 const best=Math.min(...children.map(x=>x.out)),choices=children.filter(x=>x.out===best),pick=choices.find(x=>x.from===chosen);assert(pick,'CPU must select optimal win/draw/loss');
 if(best===-1)assert.equal(pick.dist,Math.min(...choices.map(x=>x.dist)));
 if(best===1)assert.equal(pick.dist,Math.max(...choices.map(x=>x.dist)));
}
let transitions=0,activeSteps=0,moves=0,comparisons=0,traceCount=0,win=0,loss=0,draw=0;const observed=new Set();
function newTrace(mode,stage,seed){
 const instance=new WebAssembly.Instance(module),e=instance.exports,vals=()=>Array.from({length:89},(_,i)=>e.five_get(i));
 e.five_begin(mode,stage,seed);let v=vals(),prev=v,inputs=[],expected=[v],seen=new Map([[boardKey(v.slice(20,25),v[3]),1]]);
 const start=mode===0?short[seed>>>0&7]:mode===1?full[stage]:[254,220];
 assert.deepEqual([v[10],v.slice(20,25)], [start[0],dcode(start[1])]);assert.equal(v[3],1);assert.equal(v[0],0);
 function verify(n,before,edge){
  const b=n.slice(20,25),t=n[3],g=n[10],old=before.slice(20,25),oldTurn=before[3];assert.equal(b.filter(x=>x===1).length,2);assert.equal(b.filter(x=>x===2).length,2);assert.equal(b.filter(x=>!x).length,1);assert.equal(n[8],b.indexOf(0));
  assert.equal(n[9],legal(g,b,t).reduce((m,i)=>m|1<<i,0));observed.add(g+' '+boardKey(b,t));optimal(g,b,t,n[19]);comparisons+=89;
  if(before[0]){assert.deepEqual(n,before);return;}
  activeSteps++;
  if(n[4]!==before[4]){
   moves++;assert.equal(n[4],before[4]+1);assert.equal(t,3-oldTurn);const from=n[11],dest=n[12];assert(legal(g,old,oldTurn).includes(from));assert.equal(dest,old.indexOf(0));assert.deepEqual(b,after(old,oldTurn,from));assert.equal(n[25+n[4]-1],from);assert.equal(n[7],-1);
   if(mode!==3&&oldTurn===2){optimal(g,old,oldTurn,from);assert.equal(from,before[19]);}
   const k=boardKey(b,t),vis=(seen.get(k)??0)+1;seen.set(k,vis);assert.equal(n[17],vis);
   if(!legal(g,b,t).length){assert.equal(n[0],oldTurn);assert.equal(n[13],1);}
   else if(vis>=3){assert.equal(n[0],3);assert.equal(n[13],2);}
   else if(n[4]>=64){assert.equal(n[0],3);assert.equal(n[13],3);}
   else assert.equal(n[0],0);
  }else{
   assert.deepEqual(b,old);assert.equal(t,oldTurn);
   if(edge===-1){assert.equal(n[0],4);assert.equal(n[13],4);}else{assert.equal(n[0],0);assert.equal(n[13],0);}
  }
  assert.equal(n[5],n[0]===1?Math.max(100,1000-n[4]*25):0);
 }
 function step(k){inputs.push(k);prev=v;if(k===-1)e.five_end();else if(k>=100&&k<=104)e.five_restore(k-100);else e.five_step(k);v=vals();verify(v,prev,k);expected.push(v);transitions++;return v;}
 function cursor(i){for(const k of pathTo(v[6],i))step(k);assert.equal(v[6],i);}
 function slide(from){assert(legal(v[10],v.slice(20,25),v[3]).includes(from));const h=v[8];cursor(from);step(16);assert.equal(v[7],from);cursor(h);step(16);}
 function cpu(){for(let k=0;k<12&&v[0]===0&&v[3]===2;k++)step(0);assert(v[0]||v[3]===1);}
 function best(){const acts=legal(v[10],v.slice(20,25),v[3]);return acts.sort((a,b)=>{const o=oracle(v[10]),ba=v.slice(20,25),t=v[3],u=o.get(boardKey(after(ba,t,a),3-t)),w=o.get(boardKey(after(ba,t,b),3-t));return u.out-w.out||(u.out===-1?u.dist-w.dist:w.dist-u.dist)||a-b;})[0];}
 function done(){const r=spawnSync(native,[String(mode),String(stage),String(seed)],{encoding:'utf8',input:inputs.join('\n')+'\n',maxBuffer:20*1024*1024});assert.equal(r.status,0,r.stderr);const actual=r.stdout.trim().split('\n').map(l=>l.split(',').map(Number));assert.deepEqual(actual,expected,'native/WASM exact trace mismatch '+[mode,stage,seed]);traceCount++;if(v[0]===1)win++;if(v[0]===2)loss++;if(v[0]===3)draw++;return v;}
 return {step,cursor,slide,cpu,best,done,get v(){return v;}};
}
const good=[0,2,1,1,3,2,3,3],bad=[2,0,2,0,2,3,4,2],shortResults=[];
for(let seed=0;seed<8;seed++){
 const game=newTrace(0,0,seed);const g=game.v;game.step(16);assert.equal(game.v[7],-1);assert.equal(game.v[4],0);
 // A selects and B cancels without changing board. At idle a Jikkuri trial
 // can take arbitrarily long without losing; there is no model clock defeat.
 game.cursor(good[seed]);game.step(16);assert.equal(game.v[7],good[seed]);game.step(32);assert.equal(game.v[7],-1);
 for(let i=0;i<1350;i++)game.step(0);assert.equal(game.v[0],0);
 game.slide(good[seed]);assert.equal(game.v[0],1);assert.equal(game.v[13],1);assert.equal(game.v[4],1);const w=game.done();
 const fail=newTrace(0,0,seed);fail.slide(bad[seed]);fail.cpu();assert.equal(fail.v[0],2);assert.equal(fail.v[4],2);const f=fail.done();shortResults.push([seed,w[4],f[4]]);
}
const fullResults=[];
for(let s=0;s<8;s++){
 const game=newTrace(1,s,s*97+191);
 for(let guard=0;guard<64&&!game.v[0];guard++){if(game.v[3]===2)game.cpu();else game.slide(game.best());}
 assert.equal(game.v[0],1,'each full training board has a real forced winning path');assert.equal(game.v[13],1);const v=game.done();fullResults.push([s,v[4]]);
 if(v[4]>1){
  const restored=newTrace(1,s,s*97+191),prefix=v.slice(25,25+v[4]-1);
  restored.step(100+restored.v[8]);assert.equal(restored.v[4],0,'invalid vacancy restore rejected');
  for(const from of prefix)restored.step(100+from);
  assert.equal(restored.v[4],prefix.length);assert.equal(restored.v[0],0);
  restored.slide(restored.best());assert.equal(restored.v[0],1);assert.equal(restored.v[4],v[4]);restored.done();
 }
}
const local=newTrace(3,0,0);assert.equal(oracle(254).get(boardKey(local.v.slice(20,25),1)).out,0);
for(let guard=0;guard<64&&!local.v[0];guard++)local.slide(local.best());assert.equal(local.v[0],3);const localEnd=local.done();
const cutoff=newTrace(0,0,0);cutoff.step(-1);assert.equal(cutoff.v[0],4);cutoff.done();
let rng=191;function random(n){rng^=rng<<13;rng^=rng>>>17;rng^=rng<<5;return(rng>>>0)%n;}
for(let i=0;i<160;i++){
 const mode=i%4,game=newTrace(mode,i%8,mode===0?i%8:(i%8)*97+191);
 for(let j=0;j<130;j++){
  if(!game.v[0]&&game.v[3]===2&&mode!==3){game.step(random(2)?0:16);}
  else if(!game.v[0]&&random(6)===0)game.slide(legal(game.v[10],game.v.slice(20,25),game.v[3])[random(legal(game.v[10],game.v.slice(20,25),game.v[3]).length)]);
  else game.step([0,1,2,4,8,16,32][random(7)]);
 }game.done();
}
console.log(JSON.stringify({nativeWasmExact:true,oracleIndependentReverseGraph:true,ruleGraphs:allGraphs.size,oraclePositions:allGraphs.size*60,observedPositions:observed.size,transitions,activeSteps,legalMoves:moves,comparedFields:comparisons,traceCount,win,loss,draw,shortResults,fullResults,localDrawReason:localEnd[13],localDrawMoves:localEnd[4]},null,2));
