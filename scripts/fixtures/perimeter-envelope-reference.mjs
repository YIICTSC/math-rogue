import assert from 'node:assert/strict';
export const fields=["phase","reason","stage","variant","cols","rows","pos","hatch","cart","nextcart","moves","budget","faults","limit","found","filed","returned","score","age","accepted","qualified","hint","hm","vm","revealed","unique","kind","edge","novel","stride","turn","x","y","cell0","cell1","cell2","cell3","cell4","cell5","cell6","cell7","cell8","cell9","cell10","cell11","label0","label1","label2","label3","label4","label5","label6","label7","label8","label9","label10","label11"];
export const L=1,R=2,U=4,D=8,A=16,B=32;
export const keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
const designs=[
 [2,2,0,0,3,2,2,24],[3,2,1,0,4,4,2,32],[2,3,2,1,4,3,2,36],[4,2,0,1,6,6,2,42],
 [3,3,3,2,6,8,2,45],[4,3,1,0,11,7,3,58],[3,3,2,1,7,1,2,45],[4,3,3,3,8,9,2,62]];
const seeds=[[1,4],[0,5],[4,0],[2,3],[5,2],[3,1],[1,5],[4,2]];
// Reference models shared corridors as graph edges, independent of the
// engine's packed bit arithmetic. Cells refer to four actual graph edges.
function graph(c,r){
 const nodes=Array.from({length:(c+1)*(r+1)},(_,id)=>[id%(c+1),Math.floor(id/(c+1))]);
 const id=(x,y)=>y*(c+1)+x,h=[],v=[],neighbors=nodes.map(()=>new Map());
 function add(a,b,ka,kb,kind,index){const e={a,b,kind,index,key:kind+':'+index};neighbors[a].set(ka,{...e,next:b});neighbors[b].set(kb,{...e,next:a});return e;}
 for(let y=0;y<=r;y++)for(let x=0;x<c;x++)h.push(add(id(x,y),id(x+1,y),R,L,0,h.length));
 for(let y=0;y<r;y++)for(let x=0;x<=c;x++)v.push(add(id(x,y),id(x,y+1),D,U,1,v.length));
 const cells=[];
 for(let y=0;y<r;y++)for(let x=0;x<c;x++)cells.push({corners:[id(x,y),id(x+1,y),id(x+1,y+1),id(x,y+1)],edges:[h[y*c+x],v[y*(c+1)+x+1],h[(y+1)*c+x],v[y*(c+1)+x]]});
 const loop=[];
 for(let x=0;x<c;x++)loop.push(id(x,0));
 for(let y=0;y<r;y++)loop.push(id(c,y));
 for(let x=c;x>0;x--)loop.push(id(x,r));
 for(let y=r;y>0;y--)loop.push(id(0,y));
 return {nodes,neighbors,cells,loop,h,v};
}
export function begin(stage=0,small=true,seed=0,timed=false){
 const variant=seed>>>0&7,which=small?8:Math.max(0,Math.min(7,stage));
 const d=small?[3,2,0,...seeds[variant],(variant*3+2)%10,2,34]:designs[which];
 const [cols,rows,corner,p,q,cartPhase,stride,budget]=d,g=graph(cols,rows);
 const hatch=[0,cols,rows*(cols+1),(rows+1)*(cols+1)-1][corner];
 let city=cartPhase%g.loop.length;if(g.loop[city]===hatch)city=(city+1)%g.loop.length;
 return {phase:0,reason:0,stage:which,variant,cols,rows,pos:hatch,hatch,city,stride,budget,limit:3,targets:[p,q],g,used:new Set(),open:new Set(),moves:0,faults:0,found:0,filed:0,returned:0,score:0,age:0,accepted:0,qualified:0,hint:0,unique:0,kind:2,edge:-1,novel:0,timed:small&&timed};
}
export function clone(s){return {...s,used:new Set(s.used),open:new Set(s.open)};}
export function finish(s,p,reason){s.phase=p;s.reason=reason;if(p===1)s.score=600+(s.budget-s.moves)*3+s.used.size*4-s.faults*60;}
export function act(s,k){
 if(s.phase)return false;
 if(k===B){s.hint=1-s.hint;s.accepted++;return true;}
 if(k===A){
  if(s.pos===s.hatch&&s.filed===3){s.returned=1;s.accepted++;finish(s,1,0);return true;}
  for(const [j,idx] of s.targets.entries())if(s.open.has(idx)&&!(s.filed&(1<<j))&&s.g.cells[idx].corners.includes(s.pos)){s.filed|=1<<j;s.accepted++;return true;}
  return false;
 }
 const e=s.g.neighbors[s.pos].get(k);if(!e)return false;
 const departed=s.pos,cartWas=s.g.loop[s.city];
 s.pos=e.next;s.novel=Number(!s.used.has(e.key));s.used.add(e.key);
 s.unique=s.used.size;s.kind=e.kind;s.edge=e.index;s.moves++;s.accepted++;s.qualified=1;
 for(const [i,c] of s.g.cells.entries())if(c.edges.every(edge=>s.used.has(edge.key)))s.open.add(i);
 s.targets.forEach((i,j)=>{if(s.open.has(i))s.found|=1<<j;});
 if(s.moves%s.stride===0)s.city=(s.city+1)%s.g.loop.length;
 const cartNow=s.g.loop[s.city];
 if(s.pos===cartNow||departed===cartNow&&s.pos===cartWas)s.faults++;
 if(s.faults>=s.limit)finish(s,2,1);else if(s.moves>=s.budget&&!(s.pos===s.hatch&&s.filed===3))finish(s,2,2);
 return true;
}
export function tick(s){if(!s.phase){s.age=Math.min(2147483647,s.age+1);if(s.timed&&s.age>=420)finish(s,2,3);}return s.phase;}
export function state(s){
 const edgeMask=a=>a.reduce((v,e,i)=>s.used.has(e.key)?v+2**i:v,0);
 const result={...s,cart:s.g.loop[s.city],nextcart:s.g.loop[(s.city+Number((s.moves+1)%s.stride===0))%s.g.loop.length],
  hm:edgeMask(s.g.h),vm:edgeMask(s.g.v),revealed:[...s.open].reduce((m,i)=>m+2**i,0),turn:s.moves,x:s.g.nodes[s.pos][0],y:s.g.nodes[s.pos][1]};
 for(let i=0;i<12;i++){
  result['cell'+i]=s.g.cells[i]?edgeMask(s.g.cells[i].edges):0;
  result['label'+i]=s.open.has(i)?i===s.targets[0]?1:i===s.targets[1]?2:3:0;
 }
 return Object.fromEntries(fields.map(k=>[k,result[k]]));
}
export const vector=s=>{const v=state(s);return fields.map(k=>v[k]);};
class Heap{
 constructor(){this.a=[];}
 push(v){const a=this.a;let i=a.length;a.push(v);while(i){let p=(i-1)>>1;if(a[p].rank<=v.rank)break;a[i]=a[p];i=p;}a[i]=v;}
 pop(){const a=this.a,first=a[0],end=a.pop();if(!a.length)return first;let i=0;while(i*2+1<a.length){let j=i*2+1;if(j+1<a.length&&a[j+1].rank<a[j].rank)j++;if(a[j].rank>=end.rank)break;a[i]=a[j];i=j;}a[i]=end;return first;}
 get length(){return this.a.length;}
}
export function winPlan(s0){
 const targetEdges=[...new Set(s0.targets.flatMap(idx=>s0.g.cells[idx].edges.map(e=>e.key)))];
 const todo=s=>targetEdges.filter(e=>!s.used.has(e)).length;
 const rank=(s,n)=>n+todo(s)*2.0+(2-Number(!!(s.filed&1))-Number(!!(s.filed&2)))*2.0+s.faults*5+(s.filed===3?Math.abs(s.g.nodes[s.pos][0]-s.g.nodes[s.hatch][0])+Math.abs(s.g.nodes[s.pos][1]-s.g.nodes[s.hatch][1]):0);
 const heap=new Heap(),seen=new Map(),start=clone(s0);
 heap.push({s:start,path:[],rank:rank(start,0)});
 let explored=0;
 while(heap.length&&explored++<250000){
  const {s,path}=heap.pop();
  if(s.phase===1)return {moves:path,state:s,explored};
  if(s.phase)continue;
  const mask=targetEdges.reduce((v,e,i)=>s.used.has(e)?v+2**i:v,0);
  const hash=[s.pos,s.city,s.moves%s.stride,mask,s.filed,s.faults].join(':');
  if((seen.get(hash)??Infinity)<=s.moves)continue;seen.set(hash,s.moves);
  for(const k of [A,L,R,U,D]){const n=clone(s);if(!act(n,k)||n.phase===2)continue;const path2=[...path,k];heap.push({s:n,path:path2,rank:rank(n,path2.length)});}
 }
 throw Error('No winning physical route '+JSON.stringify(state(s0))+' search '+explored);
}
export function failurePlan(s0,reason){
 const queue=[{s:clone(s0),path:[]}],seen=new Set();
 for(let i=0;i<queue.length;i++){
  const {s,path}=queue[i];
  if(s.phase===2&&s.reason===reason)return {moves:path,state:s};
  if(s.phase)continue;
  const k=[s.pos,s.city,s.moves,s.faults].join(':');if(seen.has(k))continue;seen.add(k);
  for(const dir of [L,R,U,D]){const n=clone(s);if(act(n,dir))queue.push({s:n,path:[...path,dir]});}
 }
 throw Error('No true loss '+reason);
}
export const canonical=[R,R,D,L,R,L,U,A,D,R,D];
export function play(s,commands){for(const k of commands)assert.ok(act(s,k),'legal '+k+' at '+JSON.stringify(state(s)));return s;}
