// Independently calculated quarter-pixel oracle. No WASM/native code imports.
const configs=[[19,96,12,12,36,36,0],[21,98,13,12,42,40,-8],[24,100,12,13,30,32,4],[23,99,14,14,45,40,-4],[25,102,13,13,28,36,8],[21,103,11,14,32,32,0],[27,104,14,15,24,40,4],[26,105,14,14,23,36,-8],[19,96,12,12,38,36,0]];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),H=40;
export const fields=['phase','stage','age','gate','passed','gateX','gateHeight','gateSpeed','delay','alive','lost','launches','supportedJumps','maxAltitude','supportCount','landings','offset','preview','score','reason','host','hint','quota','isolatedMax','lastJump','highestOrigin','ready',...Array.from({length:4},(_,i)=>['X','Feet','V','Support','Alive','Origin','Clears','Kind'].map(k=>'r'+i+k)).flat()];
export class Reference {
 constructor(noSupport=false){this.noSupport=noSupport;this.begin(0,0,1);}
 begin(lev,short,host){
  const stage=short?8:clamp(lev,0,7),[low,high,s0,s1,rest,gap,shift]=configs[stage];
  this.cfg={low,high,s0,s1,rest};this.short=!!short;
  this.s={phase:0,stage,age:0,gate:0,passed:0,gateX:476,gateHeight:low,gateSpeed:s0,delay:0,alive:4,lost:0,launches:0,supportedJumps:0,maxAltitude:0,supportCount:0,landings:0,offset:0,preview:0,score:0,reason:0,host:+!!host,hint:0,quota:2,isolatedMax:90,lastJump:0,highestOrigin:0,ready:44};
  this.bots=[0,1,2,3].map(i=>({X:192+shift+Math.floor(i/2)*gap+i%2*16,Feet:0,V:0,Support:-1,Alive:1,Origin:0,Clears:0,Kind:i%2}));
  this.indicate();
 }
 rightmost(){return Math.max(0,...this.bots.filter(b=>b.Alive).map(b=>b.X));}
 indicate(){
  const s=this.s;
  const safe=this.bots.filter(b=>{
   if(!b.Alive||b.Support===-2)return false;
   const sweep=Array.from({length:40},(_,j)=>j+1).filter(t=>Math.abs(s.gateX-s.gateSpeed*t-b.X)<=14);
   return sweep.length>0&&sweep.every(t=>Math.max(0,b.Feet+(b.Kind?18:14)*t-t*(t-1))>=s.gateHeight);
  }).length;
  s.hint=+(!s.phase&&!s.ready&&!s.delay&&s.alive>0&&safe>=(s.gate?2:s.alive));
  s.supportCount=this.bots.filter(b=>b.Alive&&b.Support>=0).length;
 }
 tick(held=0,edge=0){
  const s=this.s,list=this.bots;if(s.phase||edge===64)return;
  s.age+=1;s.preview=+Boolean((held&32)&&(s.ready||s.delay||s.gateX-this.rightmost()>=128));
  const drift=2*(Number(Boolean(held&2))-Number(Boolean(held&1))),target=clamp(s.offset+drift,-24,24);
  list.forEach(b=>{b.X+=target-s.offset;});s.offset=target;
  const before=list.map(b=>({...b}));const leap=new Set();
  if(edge&16)for(const [i,b] of list.entries()){
   const j=before[i].Support;if(!b.Alive||j===-2||(j>=0&&(!before[j].Alive||Math.abs(b.X-before[j].X)>18)))continue;
   s.supportedJumps+=Number(j>=0);s.launches++;s.lastJump=s.age;
   b.Origin=b.Feet;s.highestOrigin=Math.max(s.highestOrigin,b.Origin);b.V=b.Kind?18:14;b.Support=-2;leap.add(i);
  }
  for(const i of [0,1,2,3].sort((a,b)=>before[a].Feet-before[b].Feet)){
   const b=list[i],old=before[i];if(!b.Alive)continue;
   if(!leap.has(i)&&old.Support===-1){Object.assign(b,{Feet:0,V:0,Support:-1});continue;}
   const under=old.Support>=0?list[old.Support]:null;
   if(!leap.has(i)&&!this.noSupport&&under?.Alive&&Math.abs(under.X-b.X)<=18){
    Object.assign(b,{Feet:under.Feet+H,V:0,Support:old.Support});
   }else{
    const predicted=b.Feet+b.V,descending=b.V<=0;b.V-=2;b.Support=-2;
    let landing=null;
    if(descending&&!this.noSupport){
     const contacts=list.map((n,j)=>({j,n,top:n.Feet+H})).filter(({j,n,top})=>j!==i&&n.Alive&&n.Support!==-2&&Math.abs(b.X-n.X)<=18&&old.Feet>=before[j].Feet+H&&predicted<=top);
     contacts.sort((a,b)=>b.top-a.top||a.j-b.j);landing=contacts[0]??null;
    }
    if(landing){Object.assign(b,{Feet:landing.top,V:0,Support:landing.j});s.landings++;}
    else if(predicted<=0)Object.assign(b,{Feet:0,V:0,Support:-1});else b.Feet=predicted;
   }
   s.maxAltitude=Math.max(s.maxAltitude,b.Feet);
  }
  if(!s.preview){
   if(s.ready)s.ready--;
   else if(s.delay){if(--s.delay===0)Object.assign(s,{gate:1,gateX:476,gateHeight:this.cfg.high,gateSpeed:this.cfg.s1});}
   else{
    s.gateX-=s.gateSpeed;
    for(const b of list)if(b.Alive&&Math.abs(b.X-s.gateX)<=14&&b.Feet<s.gateHeight){b.Alive=0;b.Support=-2;}
    s.alive=list.filter(b=>b.Alive).length;s.lost=4-s.alive;
    for(const b of list)if(b.Alive&&b.Support>=0&&!list[b.Support].Alive)b.Support=-2;
    if(!s.alive){s.phase=2;s.reason=1;}
    else if(s.gateX<Math.min(...list.map(b=>b.X))-18){
     if(s.alive<s.quota){s.phase=2;s.reason=2;}
     else{s.passed++;list.filter(b=>b.Alive).forEach(b=>b.Clears++);if(s.passed===2){s.phase=1;s.score=100*s.alive+10*Math.min(2,s.supportedJumps)+10*s.passed;}else s.delay=this.cfg.rest;}
    }
   }
  }
  if(!s.phase&&this.short&&!s.host&&s.age>=1200){s.phase=2;s.reason=3;}
  this.indicate();
 }
 values(){return [...fields.slice(0,27).map(k=>this.s[k]),...this.bots.flatMap(b=>['X','Feet','V','Support','Alive','Origin','Clears','Kind'].map(k=>b[k]))];}
}
