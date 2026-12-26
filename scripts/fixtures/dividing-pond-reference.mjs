// Independent array/component reference for the new original pond.
export const W=22,H=11,N=W*H,LEFT=1,RIGHT=2,UP=4,DOWN=8,A=16,B=32;
const configs=[[2,13,7,88,9,3,0],[2,11,7,96,11,2,2],[3,13,8,99,7,4,3],[3,11,8,105,15,2,3],[3,10,8,109,5,7,3],[3,9,9,112,12,4,4],[4,11,9,114,8,2,4],[4,9,10,118,15,6,3]];
const inBounds=(x,y)=>x>=0&&x<W&&y>=0&&y<H;
const pos=(x,y)=>y*W+x;
const bounded=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
export class PondReference{
 constructor(trial,stage,variant){
  this.trial=+!!trial;this.stage=bounded(stage,0,7);this.variant=variant&7;
  const p=this.trial?this.variant:this.stage,[n,period,markers,goal,rx,ry,rn]=configs[p];
  this.grid=Array(N).fill(0);
  if(!this.trial)for(let k=0;k<rn;k++)this.grid[pos(rx+k%2,ry+Math.floor(k/2))]=1;
  this.count=this.trial?2:n;this.period=this.trial?11+this.variant%3:period;
  const startXs=[3+p%2,15+p%3,6+p%2,18-p%2],startYs=[2+p%2,7-p%2,8-p%3,3+p%3];
  this.beads=Array.from({length:this.count},(_,i)=>{
   const b=[startXs[i],startYs[i],i===1||(p&2)?-1:1,i%2?-1:1];this.grid[pos(b[0],b[1])]=0;return b;
  });
  Object.assign(this,{phase:0,age:0,cx:11,cy:5,orient:0,markers:this.trial?6:markers,miss:0,closed:0,filled:0,goal:this.trial?85+3*(this.variant%2):goal,active:0,starts:0,reason:0,trail:0,ax:-1,ay:-1,bx:-1,by:-1,ends:0,growth:0,prev:0,repeat:0});
  this.calc();
 }
 clone(){
  const c=Object.create(PondReference.prototype);Object.assign(c,this,{grid:[...this.grid],beads:this.beads.map(b=>[...b])});return c;
 }
 tile(x,y){return inBounds(x,y)?this.grid[pos(x,y)]:1}
 occupied(x,y){return this.beads.some(b=>b[0]===x&&b[1]===y)}
 calc(){this.score=bounded(this.filled*4+this.closed*45+this.markers*12-this.miss*30,0,20000)}
 outcome(){this.calc();if(this.closed>=2&&this.filled>=this.goal){this.phase=1;this.reason=0}
  else if(this.miss>=3){this.phase=2;this.reason=1}
  else if(!this.markers&&!this.active){this.phase=2;this.reason=2}}
 clear(){this.grid=this.grid.map(v=>v===3?0:v);this.active=this.trail=this.ends=this.growth=0}
 hit(){if(!this.active)return;this.clear();this.miss++;this.outcome()}
 begin(){
  if(this.active||!this.markers||this.tile(this.cx,this.cy)!==0)return;
  this.markers--;this.starts++;this.active=1;this.trail=1;this.ends=this.growth=0;
  this.ax=this.bx=this.cx;this.ay=this.by=this.cy;
  if(this.occupied(this.cx,this.cy))this.hit();else{this.grid[pos(this.cx,this.cy)]=3;this.calc()}
 }
 complete(){
  this.grid=this.grid.map(v=>v===3?1:v);
  // Independent component enumeration (DFS); mark only components with no bead.
  const visited=new Set(),beads=new Set(this.beads.map(b=>pos(b[0],b[1])));
  for(let i=0;i<N;i++)if(this.grid[i]===0&&!visited.has(i)){
   const stack=[i],component=[];visited.add(i);let occupied=false;
   while(stack.length){
    const j=stack.pop(),x=j%W,y=Math.floor(j/W);component.push(j);if(beads.has(j))occupied=true;
    for(const [nx,ny] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]])if(inBounds(nx,ny)){
     const q=pos(nx,ny);if(this.grid[q]===0&&!visited.has(q)){visited.add(q);stack.push(q)}
    }
   }
   if(!occupied){for(const j of component)this.grid[j]=2;this.filled+=component.length;}
  }
  this.active=this.trail=this.ends=this.growth=0;this.closed++;this.outcome();
 }
 grow(){
  if(!this.active)return;if(++this.growth<6)return;this.growth=0;
  for(const [xname,yname,sign,bit] of [['ax','ay',-1,1],['bx','by',1,2]]){
   if(this.ends&bit)continue;
   const nx=this[xname]+(this.orient?sign:0),ny=this[yname]+(this.orient?0:sign);
   if(this.tile(nx,ny)!==0){this.ends|=bit;continue}
   if(this.occupied(nx,ny)){this.hit();return}
   this[xname]=nx;this[yname]=ny;this.grid[pos(nx,ny)]=3;this.trail++;
  }
  if(this.ends===3)this.complete();
 }
 move(){
  for(const b of this.beads){
   for(let axis=0;axis<2&&!this.phase;axis++){
    const dir=axis+2;let nx=b[0]+(axis===0?b[dir]:0),ny=b[1]+(axis===1?b[dir]:0);
    if(this.tile(nx,ny)===3){this.hit();if(this.phase)break}
    if(this.tile(nx,ny)!==0){b[dir]*=-1;nx=b[0]+(axis===0?b[dir]:0);ny=b[1]+(axis===1?b[dir]:0)}
    if(this.tile(nx,ny)===3){this.hit();if(this.phase)break}
    if(this.tile(nx,ny)===0)b[axis]=axis===0?nx:ny;
   }
   if(this.phase)break;
  }
 }
 tick(key,cut=0){
  if(this.phase)return;
  if(cut){this.clear();this.phase=cut===1?3:2;this.reason=cut===1?3:4;this.calc();return}
  key&=63;const edge=key&~this.prev,dirs=key&15;this.age++;
  if(!this.active){
   if(dirs&&(dirs!==(this.prev&15)||++this.repeat>=6)){
    this.repeat=0;this.cx=bounded(this.cx+(+(!!(dirs&RIGHT)))-+(!!(dirs&LEFT)),0,W-1);
    this.cy=bounded(this.cy+(+(!!(dirs&DOWN)))-+(!!(dirs&UP)),0,H-1);
   }else if(!dirs)this.repeat=0;
   if(edge&B)this.orient^=1;if(edge&A)this.begin();
  }
  this.prev=key;if(this.phase)return;
  if(this.age%this.period===0)this.move();if(!this.phase)this.grow();
 }
 snapshot(){
  return [this.phase,this.age,this.cx,this.cy,this.orient,this.markers,this.miss,this.closed,this.filled,this.goal,this.active,this.starts,this.score,this.count,this.period,this.reason,this.trail,this.ax,this.ay,this.bx,this.by,this.ends,this.variant,W,H,this.stage,this.trial,this.growth,this.prev,this.repeat,...this.grid,...Array.from({length:4},(_,i)=>this.beads[i]??[-1,-1,-1,-1]).flat()];
 }
}
export function rlePush(list,mask,n=1){if(n<=0)return;const last=list.at(-1);if(last&&last[0]===mask)last[1]+=n;else list.push([mask,n]);}
export function drive(ref,commands){for(const [m,n] of commands)for(let k=0;k<n;k++)ref.tick(m);return ref;}
function simulate(ref,x,y,orientation,wait=0){
 const s=ref.clone(),commands=[];
 const add=(m,n=1)=>{rlePush(commands,m,n);for(let i=0;i<n;i++)s.tick(m)};
 if(s.prev)add(0);
 while(s.cx!==x&&!s.phase){add(s.cx<x?RIGHT:LEFT);add(0)}
 while(s.cy!==y&&!s.phase){add(s.cy<y?DOWN:UP);add(0)}
 if(s.orient!==orientation){add(B);add(0)}
 if(wait)add(0,wait);
 const pre=s.starts,old=s.miss,closed=s.closed;
 if(!s.phase){add(A);add(0)}
 let guard=0;while(s.active&&!s.phase&&guard++<120)add(0);
 return {s,commands,valid:s.starts>pre,hit:s.miss>old,closure:s.closed>closed};
}
export function chooseLine(ref,want,delay=0){
 let best=null;
 // Real coordinate selection + live bead motion before each attempted boundary.
 for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(ref.tile(x,y)===0)for(let o=0;o<2;o++){
  const v=simulate(ref,x,y,o,delay);
  if(!v.valid)continue;
  if(want==='hit'){
   if(!v.hit)continue;
   const score=-v.s.age;if(!best||score>best.quality)best={...v,quality:score};
  }else if(want==='exhaust'){
   if(!v.closure||v.hit||v.s.phase===1)continue;
   const quality=-(v.s.filled-ref.filled)*200-v.s.age*.02;if(!best||quality>best.quality)best={...v,quality};
  }else if(v.closure&&!v.hit&&v.s.phase!==2){
   const quality=(v.s.phase===1?100000:0)+(v.s.filled-ref.filled)*200+(v.s.closed-ref.closed)*10-v.s.age*.02;
   if(!best||quality>best.quality)best={...v,quality};
  }
 }
 return best;
}
export function planPond(trial,stage,variant,{lose=false,late=0,exhaust=false}={}){
 let r=new PondReference(trial,stage,variant),commands=[];
 if(late){rlePush(commands,0,late);drive(r,[[0,late]])}
 for(let i=0;i<12&&!r.phase;i++){
  const chosen=chooseLine(r,exhaust?'exhaust':lose?'hit':'seal');
  if(!chosen){
   // A delay is real elapsed pond simulation, not a state injection.
   rlePush(commands,0,r.period);drive(r,[[0,r.period]]);continue;
  }
  for(const [m,n] of chosen.commands)rlePush(commands,m,n);r=chosen.s;
 }
 if(r.phase!==((lose||exhaust)?2:1))throw Error('No genuine '+(lose?'loss':'clear')+' found '+JSON.stringify({trial,stage,variant,late,status:r.phase,filled:r.filled,closures:r.closed,miss:r.miss,markers:r.markers}));
 return {commands,state:r.snapshot(),age:r.age,filled:r.filled,closed:r.closed,miss:r.miss,score:r.score};
}
