/* Independent immutable geometry / movement model. Uses sets of cells to
   derive the native row bitmaps and never calls the native core itself. */
export const L=1,R=2,U=4,D=8,A=16,B=32,W=13,H=7,LIMIT=650;
export const fields=['phase','ticks','level','trial','untimed','x','y','safex','safey','timer','duration','used','found','lastmark','seals','spent','moves','budget','started','blocked','forced','reason','event','hint','activated','left','score','sampley1','sampley2','sx0','sy0','sx1','sy1','sx2','sy2','count','switches',...Array.from({length:7},(_,i)=>'fixed'+i),...Array.from({length:7},(_,i)=>'fold'+i),...Array.from({length:7},(_,i)=>'pass'+i)];
const profiles=[
 {marks:[3,3],panels:[[2,3,4],[2,3,4]],switches:[5,3],baffles:[[6,2],[6,4]],time:90,budget:74},
 {marks:[2,4],panels:[[1,2,4],[2,4,5]],switches:[1,4],baffles:[[6,3],[10,2]],time:94,budget:79},
 {marks:[5,1],panels:[[1,3,5],[1,2,3]],switches:[5,1],baffles:[[7,3],[5,2]],time:94,budget:80},
 {marks:[1,5],panels:[[1,2,5],[1,4,5]],switches:[1,5],baffles:[[5,3],[7,2]],time:98,budget:82},
 {marks:[4,2],panels:[[2,4,5],[1,2,4]],switches:[5,2],baffles:[[7,4],[10,4]],time:96,budget:84},
 {marks:[2,5],panels:[[1,2,3],[1,3,5]],switches:[1,3],baffles:[[6,4],[7,3]],time:98,budget:86},
 {marks:[5,2],panels:[[1,4,5],[1,2,5]],switches:[5,4],baffles:[[5,4],[6,3]],time:100,budget:88},
 {marks:[4,1],panels:[[1,3,4],[1,2,4]],switches:[1,2],baffles:[[6,2],[7,4]],time:102,budget:90}
];
const pop=n=>n.toString(2).split('1').length-1;
function derive(s){const a={...s,count:pop(s.found),switches:3-pop(s.used),left:s.trial&&!s.untimed?Math.max(0,LIMIT-s.ticks):0,score:200*pop(s.found)+100*s.seals+Math.max(0,s.budget-s.spent)};for(let y=0;y<H;y++)a['pass'+y]=8191&~(s['fixed'+y]|(s.timer?0:s['fold'+y]));return a;}
export function beginFold(stage,trial,untimed){
 const level=Math.max(0,Math.min(7,stage)),p=profiles[level],fixed=new Set(),folded=new Set(),code=(x,y)=>x+y*W;
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  if(x===0||x===W-1||y===0||y===H-1)fixed.add(code(x,y));
  else if(x===4||x===8)(p.panels[x===4?0:1].includes(y)?folded:fixed).add(code(x,y));
 }
 for(const [x,y] of p.baffles.slice(0,trial?1:2))fixed.add(code(x,y));
 const switches=[[3,3],[2,p.switches[0]],[10,p.switches[1]]];for(const [x,y] of switches)fixed.delete(code(x,y));
 const s={phase:0,ticks:0,level,trial:+!!trial,untimed:+!!untimed,x:1,y:3,safex:1,safey:3,timer:0,duration:p.time-(trial?0:5),used:0,found:0,lastmark:0,seals:trial?2:3,spent:0,moves:0,budget:p.budget+(trial?0:12),started:0,blocked:0,forced:0,reason:0,event:0,hint:0,activated:0,sampley1:p.marks[0],sampley2:p.marks[1],sx0:3,sy0:3,sx1:2,sy1:p.switches[0],sx2:10,sy2:p.switches[1]};
 for(let y=0;y<H;y++){s['fixed'+y]=Array.from({length:W},(_,x)=>fixed.has(code(x,y))?2**x:0).reduce((a,b)=>a+b,0);s['fold'+y]=Array.from({length:W},(_,x)=>folded.has(code(x,y))?2**x:0).reduce((a,b)=>a+b,0);}
 return derive(s);
}
export const passable=(s,x,y)=>x>=0&&x<W&&y>=0&&y<H&&!!(s['pass'+y]&(1<<x));
const dirs={1:[-1,0],2:[1,0],4:[0,-1],8:[0,1]};
function loss(s,reason){s.phase=2;s.reason=reason;s.event=9;}
export function oracleFold(previous,mask){
 if(previous.phase)return previous;const s={...previous,ticks:previous.ticks+1,event:0,activated:0};
 if(s.trial&&!s.untimed&&s.ticks>=LIMIT)return derive({...s,phase:3,reason:4,event:11});
 mask&=63;
 if(dirs[mask]){
  const [dx,dy]=dirs[mask],x=s.x+dx,y=s.y+dy;s.spent++;
  if(!passable(previous,x,y)){s.blocked++;s.event=5;}
  else{
   s.x=x;s.y=y;s.moves++;s.started=1;s.event=1;if(x<4){s.safex=x;s.safey=y;}
   const used=Array.from({length:3},(_,i)=>({i,x:s['sx'+i],y:s['sy'+i]})).find(v=>v.x===x&&v.y===y&&!(s.used&(1<<v.i)));
   if(used){s.used|=1<<used.i;s.timer=s.duration;s.activated=1;s.event=2;}
   if(x===1&&y===3&&s.found===3){s.phase=1;s.event=8;}
  }
  if(!s.phase&&s.spent>=s.budget)loss(s,3);
 }else if(mask===A&&s.timer){
  const bit=s.x===4&&s.y===s.sampley1?1:s.x===8&&s.y===s.sampley2?2:0;
  if(bit){if(!(s.found&bit)){s.found+=bit;s.lastmark=bit;s.event=3;}else s.event=7;}
 }else if(mask===B){s.hint=1-s.hint;s.event=10;}
 if(!s.phase&&s.timer&&!s.activated){
  s.timer--;
  if(!s.timer){
   if(s.x>=4){s.x=s.safex;s.y=s.safey;s.forced++;s.seals--;if(s.lastmark){s.found&=~s.lastmark;s.lastmark=s.found&1?1:s.found&2?2:0;}s.event=4;if(!s.seals)loss(s,1);}
   else s.event=6;
   if(!s.phase&&s.found!==3&&(s.used&3)===3)loss(s,2);
  }
 }
 return derive(s);
}
export const vector=s=>fields.map(k=>s[k]);
export const readFoldCore=c=>Object.fromEntries(fields.map((k,i)=>[k,c.fold_get(i)]));
export const unpackFoldAttrs=a=>Object.fromEntries(fields.map(k=>[k,Number(a[k])]));
export function assertFold(s,assert){
 assert(s.seals>=0&&s.seals<=(s.trial?2:3));assert(s.timer>=0&&s.timer<=s.duration);assert(s.spent===s.moves+s.blocked);assert(s.spent<=s.budget);assert(s.found>=0&&s.found<=3&&s.used>=0&&s.used<=7);assert(s.count===pop(s.found));assert(passable(s,s.x,s.y));assert(s.safex>=1&&s.safex<4&&passable(s,s.safex,s.safey));
 for(let y=0;y<H;y++){assert.equal(s['fixed'+y]&s['fold'+y],0);assert.equal(s['pass'+y],8191&~(s['fixed'+y]|(s.timer?0:s['fold'+y])));}
 assert(s['fold'+s.sampley1]&(1<<4));assert(s['fold'+s.sampley2]&(1<<8));
 if(s.phase===1){assert.equal(s.found,3);assert.equal(s.x,1);assert.equal(s.y,3);assert.equal(s.event,8);}
 if(!s.timer&&!s.phase)assert(s.x<4,'no trapped or illegal solid state after restoration');
}
export function pathFold(state,tx,ty,{avoid=[]}={}){
 if(state.x===tx&&state.y===ty)return [];
 const start=state.y*W+state.x,goal=ty*W+tx,seen=new Set([start]),queue=[{x:state.x,y:state.y,path:[]}],excluded=new Set(avoid.map(([a,b])=>a+b*W));
 for(let i=0;i<queue.length;i++){const t=queue[i];for(const k of [R,L,U,D]){const [dx,dy]=dirs[k],x=t.x+dx,y=t.y+dy,n=y*W+x;if(seen.has(n)||excluded.has(n)||!passable(state,x,y))continue;const path=[...t.path,k];if(n===goal)return path;seen.add(n);queue.push({x,y,path});}}
 throw Error('No path to '+tx+','+ty+' from '+state.x+','+state.y+' timer '+state.timer);
}
export function routePlan(stage,trial,delay=0){
 let s=beginFold(stage,trial,true);const actions=[];
 const tick=k=>{actions.push(k);s=oracleFold(s,k);};
 function walk(x,y){for(const k of pathFold(s,x,y)){tick(k);if(delay&&!s.phase)for(let d=0;d<delay;d++)tick(0);}}
 walk(3,3);walk(4,s.sampley1);tick(A);if(delay)tick(0);walk(8,s.sampley2);tick(A);if(delay)tick(0);walk(1,3);return {actions,state:s};
}
export function restored(stage,history){let s=beginFold(stage,false,true);for(const k of history){s=oracleFold(s,k);if(s.phase)return null;}return s;}
