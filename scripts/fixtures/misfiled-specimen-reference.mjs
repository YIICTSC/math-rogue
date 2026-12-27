import assert from 'node:assert/strict';
export const L=1,R=2,U=4,D=8,A=16,B=32,keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
const W=9,H=5;
const data=[
 [[2,6,1,3],18,[12,34],0,1,58,[256,0,48,0,1]],
 [[1,5,0,3],26,[2,33],3,-1,64,[0,12,192,0,16]],
 [[3,7,1,4],18,[15,37],7,1,64,[64,2,48,16,0]],
 [[1,7,1,2],36,[25,39],2,-1,70,[4,0,0,56,0]],
 [[2,5,0,4],17,[20,6],5,1,68,[1,8,8,64,0]],
 [[1,6,2,4],8,[42,11],6,-1,72,[32,32,0,28,0]],
 [[3,7,0,3],0,[3,42],11,1,70,[0,32,34,4,0]],
 [[1,7,0,4],18,[19,44],9,-1,76,[0,28,40,112,0]],
];
function board(n){
 const [[l,r,t,b],desk,source,initial,dir,budget,wall]=data[n],path=[];
 // Independently enumerate every boundary cell by its clockwise offset.
 const dX=r-l,dY=b-t;
 for(let i=0;i<2*(dX+dY);i++){
  let x,y;if(i<=dX){x=l+i;y=t;}
  else if(i<=dX+dY){x=r;y=t+i-dX;}
  else if(i<=2*dX+dY){x=r-(i-dX-dY);y=b;}
  else{x=l;y=b-(i-2*dX-dY);}
  path.push(y*W+x);
 }
 const walkable=new Set(Array.from({length:W*H},(_,i)=>i).filter(p=>!(wall[Math.floor(p/W)]&(1<<(p%W)))));
 const neighbors=new Map([...walkable].map(p=>[p,new Map([[L,p%W>0?p-1:-1],[R,p%W<W-1?p+1:-1],[U,p-W],[D,p+W]].filter(([,q])=>walkable.has(q)))]));
 assert.equal(new Set(path).size,path.length);
 assert.ok(walkable.has(desk)&&source.every(p=>walkable.has(p))&&path.every(p=>walkable.has(p)&&p!==desk));
 for(let i=0;i<path.length;i++)assert.ok([...neighbors.get(path[i]).values()].includes(path[(i+1)%path.length]));
 const q=[desk],seen=new Set(q);for(let i=0;i<q.length;i++)for(const p of neighbors.get(q[i]).values())if(!seen.has(p)){q.push(p);seen.add(p);}
 assert.ok(source.every(p=>seen.has(p))&&path.every(p=>seen.has(p)));
 return {desk,source,initial,dir,budget,wall,path,neighbors};
}
const boards=data.map((_,i)=>board(i));
export const fields=["phase","reason","stage","variant","pos","desk","cart","nextcart","turn","budget","faults","limit","loc0","loc1","held","cartheld","filed","thefts","relocations","recoveries","recoveredmask","relocatedmask","takenmask","cartsteps","lastdeposit","lastpickup","laststolen","pickupfrom","old0","old1","emptycontacts","event","accepted","qualified","age","score","hint","wall0","wall1","wall2","wall3","wall4","path0","path1","path2","path3","path4","start0","start1","trackindex","tracklen"];
export function begin(stage=0,short=false,seed=0,timed=false){
 const level=short?seed&7:Math.max(0,Math.min(7,stage)),g=boards[level];
 return {g,stage:short?8:level,variant:level,short,clock:short&&timed,phase:0,reason:0,turn:0,budget:g.budget+(short?0:12),player:g.desk,cartIndex:g.initial%g.path.length,pieces:g.source.map(cell=>({where:'shelf',cell,taken:false,relocated:false,recovered:false,pickup:-1})),faults:0,relocations:0,recoveries:0,cartsteps:0,lastdeposit:-1,lastpickup:-1,laststolen:0,emptycontacts:0,event:0,accepted:0,qualified:0,age:0,score:0,hint:0};
}
export function clone(s){return {...s,pieces:s.pieces.map(p=>({...p}))};}
const owner=(s,where)=>s.pieces.findIndex(p=>p.where===where),flag=(s,key)=>s.pieces.reduce((a,p,i)=>a|(p[key]?1<<i:0),0);
const next=s=>(s.cartIndex+s.g.dir+s.g.path.length)%s.g.path.length;
function encounter(s){
 if(s.player===s.g.desk||s.g.path[s.cartIndex]!==s.player)return;
 const i=owner(s,'player');
 if(i<0){s.emptycontacts++;return;}
 if(owner(s,'cart')!==-1)return;
 s.pieces[i].where='cart';s.pieces[i].taken=true;s.faults++;s.cartsteps=0;s.laststolen=i+1;s.event=3;
}
function progressCart(s){
 const carried=owner(s,'cart');s.cartIndex=next(s);const cell=s.g.path[s.cartIndex];
 if(carried!==-1){
  const p=s.pieces[carried];s.cartsteps++;
  const occupied=s.pieces.some((a,i)=>i!==carried&&a.where==='shelf'&&a.cell===cell);
  if(s.cartsteps>=3&&s.cartIndex%2===0&&cell!==s.g.source[carried]&&cell!==p.pickup&&!occupied&&cell!==s.g.desk){p.where='shelf';p.cell=cell;p.relocated=true;s.relocations++;s.lastdeposit=cell;s.event=4;s.cartsteps=0;}
 }
 encounter(s);
}
export function act(s,k){
 if(s.phase)return false;
 const held=owner(s,'player'),destination=s.g.neighbors.get(s.player).get(k);
 let pickup=-1,deposit=false;
 if([L,R,U,D].includes(k)){if(destination===undefined)return false;}
 else if(k===A){if(held>=0&&s.player===s.g.desk)deposit=true;else if(held<0)pickup=s.pieces.findIndex(p=>p.where==='shelf'&&p.cell===s.player);if(!deposit&&pickup<0)return false;}
 else if(k!==B)return false;
 s.event=0;s.hint=+(k===B);s.turn++;s.accepted++;if(k!==B)s.qualified=1;
 if(destination!==undefined)s.player=destination;
 if(deposit){s.pieces[held].where='filed';s.event=5;}
 if(pickup!==-1){
  const p=s.pieces[pickup];p.pickup=p.cell;s.lastpickup=p.cell;p.where='player';s.event=1;
  if(p.relocated){p.recovered=true;s.recoveries++;s.event=2;}
 }
 encounter(s);progressCart(s);
 if(s.pieces.every(p=>p.where==='filed')){s.phase=1;s.score=Math.max(100,920-5*s.turn-30*s.faults+8*s.recoveries);}
 else if(s.faults>=3||s.turn>=s.budget){s.phase=2;s.reason=s.faults>=3?1:2;}
 return true;
}
export function tick(s){if(!s.phase){s.age++;if(s.clock&&s.age>=550){s.phase=2;s.reason=3;}}return s.phase;}
export function state(s){
 const p=s.pieces,c=owner(s,'cart'),loc=t=>t.where==='shelf'?t.cell:t.where==='player'?-1:t.where==='cart'?-2:-3;
 const o={phase:s.phase,reason:s.reason,stage:s.stage,variant:s.variant,pos:s.player,desk:s.g.desk,cart:s.g.path[s.cartIndex],nextcart:s.g.path[next(s)],turn:s.turn,budget:s.budget,faults:s.faults,limit:3,loc0:loc(p[0]),loc1:loc(p[1]),held:owner(s,'player')+1,cartheld:c+1,filed:p.reduce((a,t,i)=>a|(t.where==='filed'?1<<i:0),0),thefts:s.faults,relocations:s.relocations,recoveries:s.recoveries,recoveredmask:flag(s,'recovered'),relocatedmask:flag(s,'relocated'),takenmask:flag(s,'taken'),cartsteps:s.cartsteps,lastdeposit:s.lastdeposit,lastpickup:s.lastpickup,laststolen:s.laststolen,pickupfrom:c<0?-1:p[c].pickup,old0:s.g.source[0],old1:s.g.source[1],emptycontacts:s.emptycontacts,event:s.event,accepted:s.accepted,qualified:s.qualified,age:s.age,score:s.score,hint:s.hint,start0:s.g.source[0],start1:s.g.source[1],trackindex:s.cartIndex,tracklen:s.g.path.length};
 for(let y=0;y<5;y++){o['wall'+y]=s.g.wall[y];o['path'+y]=s.g.path.filter(c=>Math.floor(c/W)===y).reduce((m,c)=>m|(1<<(c%W)),0);}
 return o;
}
export const vector=s=>fields.map(f=>state(s)[f]);
function hash(s){return [s.player,s.cartIndex,s.pieces.map(p=>p.where==='shelf'?p.cell:p.where).join('/'),s.pieces.map(p=>p.pickup).join('/'),s.faults,s.cartsteps,flag(s,'relocated'),flag(s,'recovered'),s.recoveries].join(':');}
export function seek(s,predicate,allowed=()=>true,choices=[L,R,U,D,A,B]){
 const start=clone(s),q=[{s:start,moves:[]}],seen=new Set([hash(start)]);
 for(let i=0;i<q.length;i++){
  const cur=q[i];if(predicate(cur.s))return cur;
  if(cur.s.phase)continue;
  for(const k of choices){let n=clone(cur.s);if(!act(n,k)||!allowed(n,cur.s,k))continue;const h=hash(n);if(seen.has(h))continue;seen.add(h);q.push({s:n,moves:[...cur.moves,k]});}
  assert.ok(q.length<150000,'bounded search');
 }
 throw Error('route not found from '+JSON.stringify(state(s)));
}
export function play(s,commands){for(const k of commands)assert.ok(act(s,k));return s;}
export function winPlan(s){return seek(s,x=>x.phase===1,x=>x.faults===s.faults&&x.phase!==2);}
export function takePlan(s,id=0){
 const base=s.faults;
 let x=seek(s,n=>n.pieces[id].where==='player',n=>n.faults===base&&n.phase===0&&n.pieces.every(p=>p.where!=='filed'));
 const y=seek(x.s,n=>n.pieces[id].where==='cart'&&n.faults===base+1,n=>n.faults<=base+1&&n.pieces.every(p=>p.where!=='filed'),[L,R,U,D,B]);
 return {s:y.s,moves:[...x.moves,...y.moves],pickup:x.moves.length,contact:y.moves.length};
}
export function refilePlan(s,id=0){
 assert.equal(s.pieces[id].where,'cart');let x=clone(s),moves=[];
 while(x.pieces[id].where==='cart'&&!x.phase){assert.ok(act(x,B));moves.push(B);assert.ok(moves.length<x.g.path.length+1);}
 assert.equal(x.pieces[id].where,'shelf');const drop=x.pieces[id].cell;
 const y=seek(x,n=>n.pieces[id].where==='player',n=>n.faults===s.faults&&n.phase===0&&n.pieces.every(p=>p.where!=='filed'));
 return {s:y.s,moves:[...moves,...y.moves],drop,transport:moves.length};
}
export function recoveryPlan(s){const a=takePlan(s),b=refilePlan(a.s),c=winPlan(b.s);return {s:c.s,moves:[...a.moves,...b.moves,...c.moves],taken:a.moves.length,dropped:a.moves.length+b.transport,recovered:a.moves.length+b.moves.length};}
export function faultPlan(s){
 let x=clone(s),moves=[];
 for(let i=0;i<3;i++){
  const a=takePlan(x);moves.push(...a.moves);x=a.s;
  if(i<2){const b=refilePlan(x);moves.push(...b.moves);x=b.s;}
 }
 assert.equal(x.phase,2);assert.equal(x.reason,1);return {s:x,moves};
}
export function budgetPlan(s){const x=clone(s),moves=[];if(!x.qualified){const a=seek(x,n=>n.qualified&&n.phase===0,n=>n.faults===s.faults,[L,R,U,D]);Object.assign(x,a.s);moves.push(...a.moves);}while(!x.phase){assert.ok(act(x,B));moves.push(B);}assert.equal(x.reason,2);return {s:x,moves};}
export const canonical=()=>{const p=recoveryPlan(begin(0,true,0));return p.moves.slice(0,p.taken+1);};
