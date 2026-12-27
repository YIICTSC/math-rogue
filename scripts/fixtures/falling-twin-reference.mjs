import assert from 'node:assert/strict';
export const W=6,H=8,N=48,T=18,L=1,R=2,U=4,D=8,A=16,B=32;
export const fields=["phase","age","trial","stage","variant","batch","mode","prev","qual","marks","markcount","score","target","pairsused","supply","pairlive","px","py","orient","pa","pb","id0","id1","fallclock","settleclock","flash","chain","lastchain","bestchain","totalstages","chainmask","chainfalls","fallsince","cascades","clears","lastcount","lastgroups","lasttypes","clear0","clear1","cleargroups","clearcount","cleartypes","maxgroups","removed0","removed1","removed2","removed3","recent0","recent1","recent2","recent3","dupclear","nextid","initialtotal","pairtotal","retired","placements","splitframes","settlemoves","lastmove","contact","lockx0","locky0","lockx1","locky1","rejects","rotations","moves","drops","scans","reason","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","c10","c11","c12","c13","c14","c15","c16","c17","c18","c19","c20","c21","c22","c23","c24","c25","c26","c27","c28","c29","c30","c31","c32","c33","c34","c35","c36","c37","c38","c39","c40","c41","c42","c43","c44","c45","c46","c47"];
export const trays=[{"columns":["2","1","41143","421","4","23"],"queue":[[1,4],[1,2],[3,2]],"target":9,"solution":{"x":3,"o":3}},{"columns":["13","21","","22111","31",""],"queue":[[2,1],[2,3],[4,3]],"target":3,"solution":{"x":2,"o":3}},{"columns":["444","21","443","433","",""],"queue":[[3,4],[1,4],[1,2]],"target":12,"solution":{"x":1,"o":1}},{"columns":["11411","3242","33","14","","11"],"queue":[[1,3],[4,2],[3,1]],"target":5,"solution":{"x":4,"o":3}},{"columns":["42","2","4","","4433","3431"],"queue":[[4,3],[4,1],[2,1]],"target":12,"solution":{"x":3,"o":3}},{"columns":["11423","2","31","23","233","34"],"queue":[[1,3],[4,2],[3,1]],"target":5,"solution":{"x":1,"o":1}},{"columns":["","14","21","41133","2344","223"],"queue":[[1,3],[4,2],[3,1]],"target":5,"solution":{"x":2,"o":1}},{"columns":["41","241","2","32","1441","124"],"queue":[[4,1],[2,1],[2,3]],"target":9,"solution":{"x":3,"o":1}},{"columns":["441","","413","4","224","23311"],"queue":[[2,4],[1,3],[4,2]],"target":10,"solution":{"x":3,"o":1}},{"columns":["31434","22332","32","1","23","1142"],"queue":[[2,3],[4,3],[4,1]],"target":6,"solution":{"x":3,"o":1}},{"columns":["12321","341","2","22","1112","24244"],"queue":[[1,2],[3,2],[3,4]],"target":3,"solution":{"x":3,"o":1}},{"columns":["324","331","11","32422","","21142"],"queue":[[1,3],[4,2],[3,1]],"target":5,"solution":{"x":2,"o":3}},{"columns":["2224","1","34244","121","11","444"],"queue":[[4,1],[2,1],[2,3]],"target":9,"solution":{"x":4,"o":1}},{"columns":["244","42244","23112","2","433","44311"],"queue":[[3,4],[1,4],[1,2]],"target":12,"solution":{"x":3,"o":1}},{"columns":["2342","23412","","33314","41","43334"],"queue":[[3,4],[1,4],[1,2]],"target":12,"solution":{"x":4,"o":1}},{"columns":["32221","214","4132","32313","","42142"],"queue":[[2,1],[2,3],[4,3]],"target":3,"solution":{"x":1,"o":3}}];
const dirs=[[0,1],[1,0],[0,-1],[-1,0]];
export const vector=s=>fields.map(k=>s[k]);
export const at=(x,y)=>y*W+x;
export const type=c=>c&7,id=c=>c>>3;
export const board=s=>Array.from({length:N},(_,i)=>s['c'+i]);
export const tray=s=>trays[2*(s.trial?s.variant:s.stage)+s.batch];
const inside=(x,y)=>x>=0&&x<W&&y>=0&&y<H;
const vacant=(s,x,y)=>inside(x,y)&&s['c'+at(x,y)]===0;
export function legal(s,x,y,o){const [dx,dy]=dirs[o];return vacant(s,x,y)&&vacant(s,x+dx,y+dy);}
const count=s=>board(s).filter(Boolean).length;
const created=(s,t)=>8*s.nextid++ + t;
function fail(s,reason){s.phase=2;s.reason=reason;}
function spawn(s){
 if(s.pairsused>=s.supply){fail(s,1);return;}
 Object.assign(s,{px:2,py:6,orient:0,pairlive:0,mode:0});
 if(!legal(s,2,6,0)){fail(s,2);return;}
 const p=tray(s).queue[s.pairsused];s.pa=created(s,p[0]);s.pb=created(s,p[1]);s.id0=id(s.pa);s.id1=id(s.pb);s.pairtotal+=2;s.pairsused++;
 Object.assign(s,{pairlive:1,fallclock:0,settleclock:0,flash:0,chain:0,chainmask:0,chainfalls:0,fallsince:0,lastmove:0,contact:0});
}
function configure(s,batch){
 s.batch=batch;const plan=tray(s);Object.assign(s,{target:plan.target,pairsused:0,supply:3,mode:0,pairlive:0,clear0:0,clear1:0,cleargroups:0,clearcount:0,cleartypes:0});
 for(let j=0;j<N;j++)s['c'+j]=0;
 for(let x=0;x<W;x++)for(let y=0;y<plan.columns[x].length;y++){s['c'+at(x,y)]=created(s,Number(plan.columns[x][y]));s.initialtotal++;}
 spawn(s);
}
export function beginTwin(trial,stage,variant){
 const s=Object.fromEntries(fields.map(k=>[k,0]));Object.assign(s,{trial:Number(!!trial),stage:stage&7,variant:variant&7,nextid:1});configure(s,0);return s;
}
export function components(s){
 const cells=board(s),visited=new Set(),out=[];
 for(let i=0;i<N;i++){
  const t=type(cells[i]);if(!t||visited.has(i))continue;
  const group=[],stack=[i];visited.add(i);
  while(stack.length){
   const j=stack.pop(),x=j%W,y=Math.floor(j/W);group.push(j);
   for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
    const nx=x+dx,ny=y+dy,k=at(nx,ny);
    if(inside(nx,ny)&&!visited.has(k)&&type(cells[k])===t){visited.add(k);stack.push(k);}
   }
  }
  out.push({type:t,cells:group.sort((a,b)=>a-b)});
 }
 return out;
}
const bits=(i)=>1<<(i%24);
function lock(s){
 const [dx,dy]=dirs[s.orient],sx=s.px+dx,sy=s.py+dy;
 s.contact=Number(!vacant(s,s.px,s.py-1))+2*Number(!vacant(s,sx,sy-1));
 Object.assign(s,{lockx0:s.px,locky0:s.py,lockx1:sx,locky1:sy});
 s['c'+at(s.px,s.py)]=s.pa;s['c'+at(sx,sy)]=s.pb;s.placements++;
 Object.assign(s,{pairlive:0,qual:1,mode:2,settleclock:0,lastmove:0});
}
function fallCells(s){
 let n=0,mask=0;
 for(let x=0;x<W;x++)for(let y=1;y<H;y++){
  const src='c'+at(x,y),dest='c'+at(x,y-1),v=s[src];
  if(v&&!s[dest]){s[dest]=v;s[src]=0;n++;if(id(v)===s.id0)mask|=1;if(id(v)===s.id1)mask|=2;}
 }
 s.lastmove=mask;s.settlemoves+=n;if(!s.chain&&(mask===1||mask===2))s.splitframes++;
 if(s.chain){s.fallsince+=n;s.chainfalls+=n;}return n;
}
function finishPair(s){
 s.lastchain=s.chain;s.bestchain=Math.max(s.bestchain,s.chain);
 if(s.chain>=2&&s.chainfalls>0&&(s.chainmask&s.target)===s.target){
  const m=1<<s.batch;if(!(s.marks&m)){s.marks|=m;s.markcount++;}
  if(s.batch===1){s.phase=1;return;}
  s.retired+=count(s);configure(s,1);return;
 }
 spawn(s);
}
function evaluateGroups(s){
 s.scans++;Object.assign(s,{clear0:0,clear1:0,cleargroups:0,clearcount:0,cleartypes:0});
 const qualifying=components(s).filter(g=>g.cells.length>=4);
 for(const g of qualifying){s.cleargroups++;s.clearcount+=g.cells.length;s.cleartypes|=1<<(g.type-1);for(const k of g.cells)s['clear'+Math.floor(k/24)]|=bits(k);}
 if(qualifying.length){s.mode=3;s.flash=8;s.maxgroups=Math.max(s.maxgroups,s.cleargroups);}
 else finishPair(s);
}
function removeComponents(s){
 let n=0,types=0;for(let j=0;j<4;j++)s['recent'+j]=0;
 for(let k=0;k<N;k++){
  if(!(s['clear'+Math.floor(k/24)]&bits(k)))continue;
  const v=s['c'+k];if(!v)continue;
  const ident=id(v)-1,q=Math.floor(ident/30),b=1<<(ident%30);
  if(q<0||q>3||(s['removed'+q]&b)){s.dupclear++;continue;}
  s['removed'+q]|=b;s['recent'+q]|=b;s['c'+k]=0;n++;types|=1<<(type(v)-1);
 }
 if(n){
  if(s.chain&&s.fallsince)s.cascades++;
  s.chain++;s.totalstages++;s.clears+=n;s.score+=10*n*s.chain;s.chainmask|=types;
  Object.assign(s,{lastcount:n,lastgroups:s.cleargroups,lasttypes:types});
 }
 Object.assign(s,{clear0:0,clear1:0,cleargroups:0,clearcount:0,cleartypes:0,fallsince:0,flash:0,mode:2,settleclock:0});
}
export function stepTwin(s,mask,cut=0){
 if(s.phase)return s;
 if(cut){s.phase=3;s.reason=cut===1?3:4;return s;}
 const just=mask&~s.prev;s.prev=mask;s.age++;
 if(s.mode===2){s.settleclock++;if(s.settleclock===3){s.settleclock=0;if(fallCells(s)===0)evaluateGroups(s);}return s;}
 if(s.mode===3){s.flash--;if(!s.flash)removeComponents(s);return s;}
 const dx=Number(!!(just&R))-Number(!!(just&L)),rot=Number(!!(just&B))-Number(!!(just&A));
 if(dx){const x=s.px+dx;if(legal(s,x,s.py,s.orient)){s.px=x;s.moves++;s.qual=1;s.mode=1;}else s.rejects++;}
 if(rot){const o=(s.orient+rot+4)%4;if(legal(s,s.px,s.py,o)){s.orient=o;s.rotations++;s.qual=1;s.mode=1;}else s.rejects++;}
 if(just&D&&s.mode===0)s.mode=1;
 if(s.mode===0)return s;
 s.fallclock++;
 if(s.fallclock>=((mask&D)?3:18)){s.fallclock=0;if(legal(s,s.px,s.py-1,s.orient)){s.py--;s.drops++;s.qual=1;}else lock(s);}
 return s;
}
const pop=n=>{let v=n>>>0,j=0;while(v){j++;v&=v-1;}return j;};
export function verifyConservation(s){
 const cells=board(s).filter(Boolean),ids=cells.map(id);
 if(s.pairlive){ids.push(s.id0,s.id1);assert.equal(s.pa>>3,s.id0);assert.equal(s.pb>>3,s.id1);assert(legal(s,s.px,s.py,s.orient));}
 assert.equal(new Set(ids).size,ids.length,'one ID at one physical position');
 for(const i of ids){assert(i>=1&&i<s.nextid);const p=i-1;assert(!(s['removed'+Math.floor(p/30)]&(1<<(p%30))),'removed ID cannot still be physical');}
 const removed=Array.from({length:4},(_,i)=>pop(s['removed'+i])).reduce((a,b)=>a+b,0);
 assert.equal(removed,s.clears);assert.equal(s.dupclear,0);assert.equal(s.nextid-1,s.initialtotal+s.pairtotal);
 assert.equal(ids.length+s.retired+s.clears,s.nextid-1,'creation, board, active duo, retired and removed mass');
 if(s.mode===3){
  const q=components(s).filter(c=>c.cells.length>=4),union=new Set(q.flatMap(c=>c.cells));
  assert.equal(q.length,s.cleargroups);assert.equal(union.size,s.clearcount);
  for(let i=0;i<N;i++)assert.equal(Boolean(s['clear'+Math.floor(i/24)]&bits(i)),union.has(i));
 }
}
function actions(start){
 const s={...start},events=[],states=[];
 const act=(k=0,n=1)=>{for(let j=0;j<n&&!s.phase;j++){events.push(k);stepTwin(s,k);verifyConservation(s);states.push({...s});}};
 const pulse=k=>{if(s.prev&k)act();act(k);};
 const aim=(x,o)=>{
  for(let j=0;j<12&&s.px!==x&&!s.phase;j++)pulse(s.px<x?R:L);
  assert.equal(s.px,x);
  for(let j=0;j<4&&s.orient!==o&&!s.phase;j++)pulse((o-s.orient+4)%4<=2?B:A);
  assert.equal(s.orient,o);assert.equal(s.pairlive,1);
 };
 const drop=()=>{
  const n=s.placements,current=s.id0;
  pulse(D);for(let j=0;j<120&&s.pairlive&&!s.phase&&s.id0===current;j++)act(D);
  assert.equal(s.placements,n+1);
  for(let j=0;j<600&&!s.phase&&s.mode!==0;j++)act();
  assert(s.phase||s.mode===0,'actual full automatic settle and rescans');
 };
 return {s,events,states,act,pulse,aim,drop};
}
function attempt(start,x,o){
 try{const d=actions(start);d.aim(x,o);d.drop();return d;}catch{return null;}
}
function finiteSearch(start,depth=3){
 if(start.phase===2&&start.reason===1)return [];
 if(start.phase||depth===0||start.marks)return null;
 for(const [x,o] of [[0,0],[5,0],[1,0],[4,0],[2,0],[3,0],[0,1],[5,3],[1,3],[4,1],[2,1],[3,3],[2,2],[3,2]]){
  const q=attempt(start,x,o);if(!q||q.s.marks||q.s.phase===2&&q.s.reason!==1)continue;
  const next=finiteSearch(q.s,depth-1);if(next)return [[x,o],...next];
 }
 return null;
}
export function planTwin(start,kind='win'){
 const d=actions(start),{s,events,states,act,pulse,aim,drop}=d;
 function boardWin(){
  const t=tray(s),b=s.batch,split=s.splitframes,cascade=s.cascades,stages=s.totalstages,mark=s.markcount;
  aim(t.solution.x,t.solution.o);drop();assert.equal(s.markcount,mark+1);assert(s.splitframes>split&&s.cascades>cascade&&s.totalstages>=stages+2);assert(s.lastchain>=2);
  assert(s.marks&(1<<b));if(b===0)assert.equal(s.batch,1);else assert.equal(s.phase,1);
 }
 if(kind==='idle'){act(0,270);pulse(U);act(0,10);assert.equal(s.qual,0);assert.equal(s.mode,0);assert.equal(s.score,0);return d;}
 if(kind==='contrast'){
  const t=tray(s),a=s.totalstages;aim(t.solution.x,4-t.solution.o);drop();assert.equal(s.markcount,0);assert.equal(s.lastchain,1);assert.equal(s.totalstages,a+1);return d;
 }
 if(kind==='overflow'){aim(2,0);drop();assert.equal(s.phase,2);assert.equal(s.reason,2);assert.equal(s.pairlive,0);assert(!vacant(s,2,6)||!vacant(s,2,7));return d;}
 if(kind==='finite'){const path=finiteSearch(s);assert(path&&path.length===3,'actual finite pair exhaustion route');for(const [x,o] of path){aim(x,o);drop();}
  assert.equal(s.phase,2);assert.equal(s.reason,1);assert.equal(s.pairsused,s.supply);assert.equal(s.markcount,0);return d;}
 if(kind==='partial'){
  const t=tray(s);aim(t.solution.x,t.solution.o);const y=s.py;pulse(D);
  for(let j=0;j<12&&s.py===y&&s.pairlive;j++)act(D);
  assert.equal(s.py,y-1);assert.equal(s.pairlive,1);assert.equal(s.mode,1);act();assert.equal(s.pairlive,1);return d;
 }
 if(kind==='cascade'){
  const t=tray(s);aim(t.solution.x,t.solution.o);pulse(D);
  for(let j=0;j<120&&s.pairlive&&!s.phase;j++)act(D);
  for(let j=0;j<600&&!s.phase&&!(s.mode===3&&s.chain===1&&s.fallsince>0);j++)act();
  assert.equal(s.mode,3);assert.equal(s.chain,1);assert(s.fallsince>0&&s.clearcount>=4);return d;
 }
 if(kind==='resume-resolution'){
  assert(s.mode===2||s.mode===3);const b=s.batch;for(let j=0;j<600&&!s.phase&&s.mode!==0;j++)act();assert(s.marks&(1<<b));assert(s.lastchain>=2);if(b===0)boardWin();assert.equal(s.phase,1);assert.equal(s.markcount,2);return d;
 }
 if(kind==='resume'){
  assert(s.mode===1&&s.pairlive);const b=s.batch;drop();assert(s.marks&(1<<b));assert(s.lastchain>=2);
  if(b===0)boardWin();assert.equal(s.phase,1);assert.equal(s.markcount,2);return d;
 }
 if(kind==='middle'||kind==='canonical'){
  boardWin();assert.equal(s.batch,1);assert.equal(s.markcount,1);assert.equal(s.mode,0);assert.equal(s.phase,0);
  if(kind==='canonical'){const t=tray(s);aim(t.solution.x,t.solution.o);const y=s.py;pulse(D);for(let j=0;j<12&&s.py===y&&s.pairlive;j++)act(D);assert.equal(s.py,y-1);assert.equal(s.pairlive,1);act();assert.equal(s.pairlive,1);assert.equal(s.lastchain,2);}
  return d;
 }
 if(s.batch===0)boardWin();
 if(kind==='late'){const prior={...s};act(0,2700);assert.equal(s.age,prior.age+2700);for(const k of fields.filter(k=>k!=='age'&&k!=='prev'))assert.equal(s[k],prior[k]);}
 boardWin();assert.equal(s.phase,1);assert.equal(s.markcount,2);assert.equal(s.marks,3);assert(s.totalstages>=4&&s.cascades>=2);return d;
}
