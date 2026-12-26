/* Independent JS board model. Rules-only reference, no original port code. */
export const W=16,H=10,N=W*H,M=5;
export const FIELDS=['phase','age','x','y','bx','by','bot','engaged','digs','invalid','restored','fall','botfall','released','collected','carry','goal','score','stage','trial','variant','reason','prev','held','repeat','moves','exitvisits','count','startx','trapx','dropx','mirror','life','opena','openb','lastdig','caught'];
export const AIR=0,WALL=1,HOLLOW=2,LADDER=3,EXIT=4;
const directions={1:[-1,0],2:[1,0],4:[0,-1],8:[0,1]};
export class FloorReference{
 constructor(t,s,v){
  for(const f of FIELDS)this[f]=0;
  this.trial=+!!t;this.stage=s&7;this.variant=v&7;let z=t?this.variant:this.stage;
  this.mirror=z%2;this.bot=1;this.lastdig=-1;
  const p=4+Math.floor(z/2)%2,initial=11+Math.floor(z/4)%2;
  this.startx=this.x=this.tx(p);this.y=2;this.bx=this.tx(initial);this.by=2;this.trapx=this.tx(p-1);this.dropx=this.tx(p+1);this.life=150+Math.floor(z/2)*6;
  this.count=t?3:4+(z>=4?1:0);this.goal=this.count;
  this.grid=Array(N).fill(AIR);this.holes=Array(N).fill(0);
  const set=(x,y,k)=>{this.grid[y*W+this.tx(x)]=k;};
  for(let x=0;x<W;x++){set(x,0,WALL);set(x,H-1,WALL);}
  for(let y=1;y<H-1;y++){set(0,y,WALL);set(W-1,y,WALL);}
  for(let x=1;x<W-1;x++){set(x,3,WALL);set(x,6,WALL);}
  for(let y=1;y<H-1;y++){set(2,y,LADDER);set(13,y,LADDER);}
  set(2,1,EXIT);set(p-1,3,HOLLOW);set(p+1,3,HOLLOW);set(p-1,4,WALL);
  set(7+z%3,6,HOLLOW);set(4+Math.floor(z/2)%3,6,HOLLOW);
  this.markers=Array.from({length:M},()=>[0,0,3]);
  const put=(id,x,y,k)=>{this.markers[id]=[this.tx(x),y,k]};
  put(0,7+z%3,5,0);put(1,10+z%3,8,0);put(2,initial,2,1);
  if(!t)put(3,10+z%3,2,0);if(this.count===5)put(4,3+z%2,5,0);
 }
 tx(a){return this.mirror?W-1-a:a}
 clone(){const r=Object.assign(Object.create(FloorReference.prototype),this);r.grid=[...this.grid];r.holes=[...this.holes];r.markers=this.markers.map(m=>[...m]);return r;}
 snapshot(){return FIELDS.map(key=>this[key]).concat(this.grid.flatMap((v,i)=>[v,this.holes[i]]),this.markers.flat());}
 tile(x,y){return x>=0&&x<W&&y>=0&&y<H?this.grid[y*W+x]:WALL;}
 timer(x,y){return x>=0&&x<W&&y>=0&&y<H?this.holes[y*W+x]:0;}
 open(x,y){const k=this.tile(x,y);return [AIR,LADDER,EXIT].includes(k)||k===HOLLOW&&this.timer(x,y)>0;}
 ladder(x,y){return [LADDER,EXIT].includes(this.tile(x,y));}
 fail(reason){this.phase=2;this.reason=reason;}
 expire(){
  for(const [i,n] of this.holes.entries())if(n>0){
   this.holes[i]--;if(this.holes[i])continue;
   this.restored++;
   const x=i%W,y=Math.floor(i/W);
   if(this.x===x&&this.y===y){this.fail(2);return}
   if(this.markers.some(p=>p[2]===0&&p[0]===x&&p[1]===y)){this.fail(5);return}
  }
 }
 dig(dx){
  const x=this.x+dx,y=this.y+1;
  if((!this.ladder(this.x,this.y)&&this.open(this.x,this.y+1))||this.tile(x,y)!==HOLLOW||this.timer(x,y)){this.invalid++;return;}
  this.holes[y*W+x]=this.life;this.lastdig=y*W+x;this.digs++;this.engaged=1;
  if(dx<0)this.opena++;else this.openb++;
 }
 step(d){
  const [dx,dy]=directions[d];
  if(d===4&&!this.ladder(this.x,this.y)||d===8&&!this.ladder(this.x,this.y)&&!this.ladder(this.x,this.y+1))return;
  const x=this.x+dx,y=this.y+dy;if(!this.open(x,y))return;
  this.x=x;this.y=y;this.moves++;this.engaged=1;if(this.tile(x,y)===EXIT)this.exitvisits++;
 }
 gravity(){
  const canDrop=(x,y)=>!this.ladder(x,y)&&this.open(x,y+1);
  if(canDrop(this.x,this.y)){this.y++;this.fall++;if(this.tile(this.x,this.y)===EXIT)this.exitvisits++;}
  let release=false;
  if(this.bot===1&&canDrop(this.bx,this.by)){
   this.by++;this.botfall++;
   if(this.tile(this.bx,this.by)===HOLLOW&&this.timer(this.bx,this.by)>0&&this.markers[2][2]===1){
    this.markers[2]=[this.bx,this.by,0];this.released++;this.bot=2;release=true;this.bx=this.tx(14);this.by=1;
   }
  }
  this.markers.forEach((p,i)=>{if(p[2]===0&&!(release&&i===2)&&canDrop(p[0],p[1]))p[1]++;});
 }
 robot(){
  if(this.bot!==1||!this.engaged||!this.ladder(this.bx,this.by)&&this.open(this.bx,this.by+1))return;
  const aim=this.y===this.by?this.x:this.startx,dx=Math.sign(aim-this.bx);
  if(dx&&this.open(this.bx+dx,this.by))this.bx+=dx;
  if(this.markers[2][2]===1)this.markers[2]=[this.bx,this.by,1];
 }
 collect(){
  if(this.bot===1&&this.x===this.bx&&this.y===this.by){this.caught++;this.fail(1);return;}
  for(const [i,p] of this.markers.entries())if(p[2]===0&&p[0]===this.x&&p[1]===this.y){
   p[2]=2;this.collected++;if(i===2)this.carry=1;
  }
  if(this.collected===this.count&&this.carry&&this.released===1&&this.tile(this.x,this.y)===EXIT){
   this.phase=1;this.score=this.collected*150+this.released*200+(this.restored>0?12:0)+Math.max(0,250-this.moves);
  }
 }
 tick(mask=0,stop=0){
  if(this.phase)return;if(stop){this.phase=stop===1?3:2;this.reason=stop===1?3:4;return;}
  this.age++;this.expire();if(this.phase)return;
  const edge=mask&~this.prev;this.prev=mask;
  if(edge&16)this.dig(-1);if(edge&32)this.dig(1);
  const d=[1,2,4,8].find(v=>mask&v)??0;
  if(!d){this.held=this.repeat=0;}
  else if(d!==this.held){this.held=d;this.repeat=0;this.step(d);}
  else if(++this.repeat>=7){this.repeat=0;this.step(d);}
  if(this.age%6===0)this.gravity();if(this.age%8===0)this.robot();this.collect();
 }
}
export function drive(s,commands){for(const [mask,n] of commands)for(let i=0;i<n;i++)s.tick(mask);return s;}
export function push(commands,mask,n=1){if(!n)return;const q=commands.at(-1);if(q?.[0]===mask)q[1]+=n;else commands.push([mask,n]);}
export function planFloor(trial,stage,variant,{late=0,lose=false,trap=false,stopAfterAll=false}={}){
 const s=new FloorReference(trial,stage,variant),commands=[];const tick=(m=0,n=1)=>{for(let i=0;i<n;i++){s.tick(m);push(commands,m);}};
 const press=m=>{if(s.phase)return;if(s.prev&m)tick(0);tick(m);tick(0);};
 const wait=(predicate,max=300)=>{for(let i=0;!predicate()&&!s.phase&&i<max;i++)tick(0);if(!predicate()&&!s.phase)throw Error('wait failed '+JSON.stringify(s.snapshot().slice(0,37)));};
 const goX=(x,y)=>{for(let i=0;s.x!==x&&!s.phase&&i<50;i++){if(s.y!==y)throw Error('wrong shelf '+s.y+' wanted '+y);let before=s.x;press(s.x<x?2:1);if(s.x===before)throw Error('horizontal blocked');}if(s.x!==x&&!s.phase)throw Error('horizontal unreachable');};
 const goY=(y)=>{for(let i=0;s.y!==y&&!s.phase&&i<20;i++){let before=s.y;press(s.y<y?8:4);if(s.y===before)throw Error('ladder blocked');}if(s.y!==y&&!s.phase)throw Error('ladder unreachable');};
 if(late)tick(0,late);
 const good=s.dropx<s.startx?16:32,bad=good===16?32:16,moveGood=good===16?1:2;
 if(lose){
  for(let i=0;i<20&&!s.phase;i++)press(moveGood);
  wait(()=>s.phase!==0,180);if(s.reason!==1)throw Error('expected collision '+s.reason);
 }else if(trap){
  press(bad);press(moveGood===1?2:1);wait(()=>s.y===3);wait(()=>s.phase!==0,s.life+20);if(s.reason!==2)throw Error('expected closure trap '+s.reason);
 }else{
  press(good);wait(()=>s.released===1);
  press(moveGood);wait(()=>s.y===5);
  wait(()=>s.markers[2][2]===2,30);
  goX(s.markers[0][0],5);
  if(s.count===5)goX(s.markers[4][0],5);
  const far=s.tx(13);goX(far,5);goY(8);goX(s.markers[1][0],8);
  goX(far,8);goY(2);
  if(!trial)goX(s.markers[3][0],2);
  if(s.collected!==s.count||!s.carry||s.phase)throw Error('all markers should be collected before exit '+JSON.stringify(s.snapshot().slice(0,37)));
  if(stopAfterAll)return {commands,state:s.snapshot(),age:s.age,collected:s.collected,carry:s.carry,restored:s.restored,score:s.score,phase:s.phase,reason:s.reason};
  wait(()=>!s.holes[3*W+s.dropx],s.life+10);goX(s.tx(2),2);goY(1);
  if(s.phase!==1)throw Error('true exit not reached '+JSON.stringify(s.snapshot().slice(0,37)));
 }
 return {commands,state:s.snapshot(),age:s.age,collected:s.collected,carry:s.carry,restored:s.restored,score:s.score,phase:s.phase,reason:s.reason};
}
