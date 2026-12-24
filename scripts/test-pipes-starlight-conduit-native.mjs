import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {boards,shortRoutes,direction} from './fixtures/pipes-starlight-conduit-driver.mjs';
const [native,wasm]=process.argv.slice(2),c=(await WebAssembly.instantiate(await readFile(wasm),{})).instance.exports,g=i=>c.pipe_get(i);
const commands=[],rows=[],N=287,board=(offset)=>Array.from({length:g(1)**2},(_,i)=>g(offset+i));
const opposite=k=>k===1?2:k===2?1:k===4?8:4;
function adjacent(i,k,n){if(k===1)return i%n?i-1:-1;if(k===2)return i%n<n-1?i+1:-1;if(k===4)return i>=n?i-n:-1;return i+n<n*n?i+n:-1;}
function invariants(){
 const n=g(1),p=g(2),own=board(20),link=board(101),end=board(182),active=g(4);let closed=0;
 const degree=m=>[1,2,4,8].filter(k=>m&k).length;
 for(let i=0;i<n*n;i++){const m=link[i],id=own[i];
  if(end[i])assert.equal(id,end[i]);if(m)assert(id>0&&id<=p);
  assert(degree(m)<=2);if(end[i])assert(degree(m)<=1);
  for(const k of [1,2,4,8])if(m&k){const z=adjacent(i,k,n);assert(z>=0);assert.equal(own[z],id);assert(link[z]&opposite(k));}
 }
 for(let j=0;j<p;j++){
  const a=g(275+j),z=g(281+j),len=g(263+j),done=g(269+j);
  assert(a!==z&&end[a]===j+1&&end[z]===j+1);
  assert.equal(end.filter(v=>v===j+1).length,2);if(done){closed++;assert.equal(active===j+1,false);assert(len>=2);assert.equal(degree(link[a]),1);assert.equal(degree(link[z]),1);
   let cur=a,prev=-1,visited=new Set([a]);while(cur!==z){const opts=[1,2,4,8].filter(k=>link[cur]&k).map(k=>adjacent(cur,k,n)).filter(x=>x!==prev);assert.equal(opts.length,1);const next=opts[0];assert(!visited.has(next));visited.add(next);prev=cur;cur=next;}assert.equal(visited.size,len);
  }else if(active!==j+1)assert.equal(len,0);
  const ownCells=own.filter(v=>v===j+1).length;if(done)assert.equal(ownCells,len);else if(active===j+1)assert.equal(ownCells,len+1);else assert.equal(ownCells,2);
 }
 assert.equal(closed,g(5));if(g(0)===1)assert.equal(closed,p);if(g(0)===2)assert.equal(g(6),g(7));
}
function call(op,a=0,b=0,d=0){commands.push(`${op} ${a} ${b} ${d}`);const r=op==='B'?c.pipe_begin(a,b,d):op==='K'?c.pipe_key(a):c.pipe_tick(a);invariants();rows.push(Array.from({length:N},(_,i)=>g(i)).join(','));return r;}
const begin=(short,stage,variant)=>call('B',short,stage,variant),key=k=>call('K',k),tick=(x=0)=>call('T',x);
function moveTo(to){assert.equal(g(4),0);let n=g(1);while(g(3)%n<to%n)assert.equal(key(2),1);while(g(3)%n>to%n)assert.equal(key(1),1);while(Math.floor(g(3)/n)<Math.floor(to/n))assert.equal(key(8),1);while(Math.floor(g(3)/n)>Math.floor(to/n))assert.equal(key(4),1);}
function route(r,prefix=r.length){moveTo(r[0]);assert.equal(key(16),2);const id=g(4),previous=g(8);assert(id);for(let i=1;i<prefix;i++){assert.equal(key(direction(r[i-1],r[i],g(1))),2);assert.equal(g(3),r[i]);assert.equal(g(20+r[i]),id);}
 assert.equal(g(8),previous+prefix-1);if(prefix===r.length)assert.equal(g(4),0);}
for(let s=0;s<8;s++){
 const routes=shortRoutes(s);begin(1,0,s);assert.equal(g(2),2);assert.equal(g(12),s);assert.equal(g(7),3);
 route(routes[0]);assert.equal(g(5),1);route(routes[1]);assert.equal(g(0),1);assert.equal(g(10),350);
 begin(1,0,s);route([...routes[1]].reverse());route([...routes[0]].reverse());assert.equal(g(0),1);
}
for(let level=0;level<boards.length;level++){
 const b=boards[level];begin(0,level,0);assert.equal(g(1),b.n);assert.equal(g(2),b.routes.length);assert.equal(g(7),5);
 for(let p=0;p<b.routes.length;p++){const r=b.routes[p];assert.equal(g(275+p),r[0]);assert.equal(g(281+p),r.at(-1));route(r);}
 assert.equal(g(0),1);assert.equal(g(10),100*b.routes.length+250);assert.equal(board(20).filter(Boolean).length,b.n*b.n);assert.equal(key(32),0);
 begin(0,level,0);for(const r of [...b.routes].reverse())route([...r].reverse());assert.equal(g(0),1);
}
begin(1,0,0);assert.equal(key(16),2);assert.equal(key(2),2);assert.equal(key(2),2);assert.equal(g(8),2);assert.equal(key(1),2);assert.equal(g(20+2),0);assert.equal(key(1),2);assert.equal(g(4),0);assert.equal(g(20+1),0);assert.equal(g(101),0);assert.equal(g(6),0);
begin(1,0,0);route(shortRoutes(0)[0],3);assert.equal(key(32),2);assert.equal(g(4),0);assert.equal(g(20+1),0);assert.equal(g(101),0);route(shortRoutes(0)[0]);assert.equal(key(32),2);assert.equal(g(5),0);assert.equal(g(101+12),0);route(shortRoutes(0)[0]);moveTo(0);assert.equal(key(16),2);assert.equal(g(5),0);assert.equal(g(4),1);assert.equal(key(32),2);
begin(1,0,0);route(shortRoutes(0)[0]);moveTo(4);assert.equal(key(16),2);assert.equal(key(1),2);const owners=board(20),links=board(101);assert.equal(key(1),3);assert.equal(g(6),1);assert.equal(g(3),3);assert.deepEqual(board(20),owners);assert.deepEqual(board(101),links);assert.equal(key(32),2);route(shortRoutes(0)[1]);assert.equal(g(0),1);assert.equal(g(10),300);
// True loss is repeated illegal overlap or wrong-pair contact, not failed selection or boundary.
begin(1,0,0);assert.equal(key(16),2);assert.equal(key(1),0);for(let i=0;i<3;i++)assert.equal(key(2),2);for(let i=0;i<3;i++)assert.equal(key(2),3);assert.equal(g(0),2);assert.equal(g(3),3);assert.equal(g(6),3);assert.equal(g(5),0);
begin(0,0,0);assert.equal(key(16),2);assert.equal(key(8),2);for(let i=0;i<5;i++)assert.equal(key(2),3);assert.equal(g(0),2);assert.equal(g(6),5);
begin(1,0,0);tick(1);assert.equal(g(0),3);assert.equal(g(8),0);assert.equal(key(16),0);
const p=spawnSync(native,[],{input:commands.join('\n')+'\n',encoding:'utf8',maxBuffer:128*1024*1024});assert.equal(p.status,0,p.stderr);const actual=p.stdout.trim().split('\n');assert.equal(actual.length,rows.length);
for(let i=0;i<actual.length;i++)assert.equal(actual[i],rows[i],'native/WASM transition '+i);
console.log('PASS '+rows.length+' exact native/WASM transitions across 287 fields; reciprocal pipe graph and single-owner constraints after each input, all 8 short variants and 8 full layouts (5×5 through 9×9), reverse routes, B erase/redraw, one-step backtracking, crossing and wrong-endpoint faults without board mutation, full and short real loss/win, host timeout.');
