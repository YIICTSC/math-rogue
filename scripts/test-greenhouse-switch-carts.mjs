import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
const where=process.argv[2]??'public/arcade/greenhouse-switch-carts/core.wasm';
const blob=readFileSync(where),m=new WebAssembly.Module(blob),e=new WebAssembly.Instance(m).exports;
const source=readFileSync('native-arcade/greenhouse-switch-carts/core.cpp','utf8');
const boards=source.split('maps[]={')[1].split('};')[0].split('\n').filter(l=>l.includes('"')).map(line=>line.match(/"([^"]+)"/g).map(t=>JSON.parse(t)).join(''));
const keys=[1,2,4,8,16,32];
const toKey=s=>[s.p,s.q,s.active,s.mark,s.fuse,s.status].join();
const initial=b=>({p:b.indexOf('A'),q:b.indexOf('B'),active:0,mark:0,fuse:3,status:0});
function move(b,s,key){if(s.status)return s;const a={...s},limit=new Set([...b].filter(x=>'abc'.includes(x))).size,[p,q]=s.active?[s.q,s.p]:[s.p,s.q];
 if(key===16)a.active^=1;
 else if(key===32){const wanted='abc'[s.mark];if(wanted&&b[p]===wanted&&b[q]===wanted){[a.p,a.q]=[s.q,s.p];a.mark++;}else{a.fuse--;if(!a.fuse)a.status=2;}}
 else{const [x,y]=[p%7,Math.floor(p/7)];const next=[[x-1,y],[x+1,y],[x,y-1],[x,y+1]][keys.indexOf(key)];const [xx,yy]=next,at=yy*7+xx;
  if(xx>=0&&xx<7&&yy>=0&&yy<5&&b[at]!=='#'&&at!==q){if(a.active)a.q=at;else a.p=at;}
 }
 if(a.mark===limit&&a.p===b.indexOf('u')&&a.q===b.indexOf('v'))a.status=1;
 return a;
}
function inspect(s){assert.deepEqual(Array.from({length:6},(_,k)=>e.cart_get(k)),[s.status,s.p,s.q,s.active,s.mark,s.fuse]);}
let proofSteps=0,proofStates=0;
for(const [i,b] of boards.entries()){
 assert.equal(b.length,35);e.cart_begin(i,+(i===8),1);
 for(let k=0;k<35;k++)assert.equal(e.cart_get(20+k),b[k]==='#'?0:'abc'.includes(b[k])?2+'abc'.indexOf(b[k]):1);
 const first=initial(b), todo=[{s:first,route:[]}],seen=new Set([toKey(first)]);let best=null,wins=0,negative=0;
 for(let j=0;j<todo.length;j++){
  const {s,route}=todo[j];
  e.cart_begin(i,+(i===8),1);let live=first;inspect(live);for(const k of route){live=move(b,live,k);e.cart_tick(k);e.cart_tick(0);inspect(live);proofSteps++;}inspect(s);proofStates++;
  if(s.status===1){wins++;best??=route;continue;}if(s.status){negative++;continue;}
  for(const key of keys){const t=move(b,s,key),k=toKey(t);if(!seen.has(k)){todo.push({s:t,route:[...route,key]});seen.add(k);}}
 }
 assert(best?.length>8,'solvable genuine routes: '+i);assert(negative>0);
 console.log(JSON.stringify({stage:i,success:best,states:seen.size,wins,losses:negative}));
 e.cart_begin(i,+(i===8),1); let s=first;
 for(const k of best){const old=s;s=move(b,s,k);e.cart_tick(k);e.cart_tick(0);inspect(s);
 if(s.mark>old.mark){assert.equal(s.p,old.q);assert.equal(s.q,old.p);}
 }
}
assert.deepEqual(WebAssembly.Module.imports(m),[]);
e.cart_begin(0,1,1);for(let i=0;i<1500;i++)e.cart_tick(0);assert.equal(e.cart_get(0),0);assert.equal(e.cart_get(9),-1);
e.cart_begin(0,1,0);for(let i=0;i<360;i++)e.cart_tick(0);assert.equal(e.cart_get(0),3);
console.log('Verified '+proofSteps+' independent model/WASM actions across all '+proofStates+' reachable states.');
console.log('WASM '+blob.length+' / '+createHash('sha256').update(blob).digest('hex'));
