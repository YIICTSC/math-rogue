import assert from 'node:assert/strict';
export const fields='phase age trial stage variant mode x y vx vy fuel maxfuel readmask readings score wall latches departs drops flights reject dup crawl block landings safe qual prev reason lw rw ltop lbottom rtop rbottom padl padr bafflex baffley cooldown chain first notice'.split(' ');
export const L=1,R=2,U=4,D=8,A=16,B=32;
export const vector=w=>fields.map(k=>w[k]);
const geom=[[12,112,29,33,55,62],[16,110,30,27,51,71],[10,116,27,32,58,54],[18,108,31,26,53,65],[14,114,25,31,57,57],[20,106,28,30,50,68],[11,115,26,28,54,60],[17,111,32,27,56,73]];
export function beginWall(trial,stage,variant){
 const w=Object.fromEntries(fields.map(k=>[k,0]));w.trial=+!!trial;w.stage=stage&7;w.variant=variant&7;
 const g=w.trial?w.variant:w.stage,[lw,rw,ltop,rtop,padl,bafflex]=geom[g];
 Object.assign(w,{lw,rw,ltop,lbottom:ltop+12,rtop,rbottom:rtop+12,padl,padr:padl+19,bafflex,baffley:17+(g%4)*2,x:8*(padl+9),y:424,maxfuel:trial?330+g*6:410-g*7});
 w.fuel=w.maxfuel;return w;
}
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b)),dec=(n,s)=>(Math.sign(n)*Math.max(0,Math.abs(n)-s)||0);
function fail(w,why){Object.assign(w,{phase:2,reason:why,mode:0,vx:0,vy:0});}
export function stepWall(w,mask,cut=0){
 if(w.phase)return w;
 if(cut){Object.assign(w,{phase:3,reason:cut===1?3:4});return w;}
 const just=mask&~w.prev,dx=Number(!!(mask&R))-Number(!!(mask&L)),dy=Number(!!(mask&D))-Number(!!(mask&U));
 w.prev=mask;w.age++;w.cooldown=Math.max(0,w.cooldown-1);
 if(w.mode===3){
  if(mask&(U|D))w.crawl++;
  if(just&A){
   const token=w.wall===-1?1:2;
   if(w.readmask&token){w.dup++;w.notice=3;}
   else if(!w.readmask||w.chain>=3&&w.wall!==w.first){
    if(!w.readmask){w.first=w.wall;w.chain=1;}
    w.readmask|=token;w.readings++;w.notice=1;
   }else{w.reject++;w.notice=2;}
  }
  if(just&B){
   const side=w.wall,away=-side,fall=!!(mask&D);Object.assign(w,{mode:1,wall:0,cooldown:14,vx:away*(fall?6:20),vy:fall?12:-15});w.x+=away*(fall?24:16);
   if(fall)w.drops++;else{w.departs++;if(w.chain===1&&w.first===side)w.chain=2;}
  }
  return w;
 }
 if(just&A){w.reject++;w.notice=2;}
 const lo=(w.lw+3)*8,hi=(w.rw-3)*8;
 if(w.mode===0){
  w.vx=dx*13;w.x=clamp(w.x+w.vx,lo,hi);w.vy=0;
  if(just&B)Object.assign(w,{mode:1,vx:dx*14,vy:-25,qual:1});
  return w;
 }
 if(just&B){
  if(w.mode===2)w.mode=1;
  else if(w.fuel){w.mode=2;w.flights++;w.vy=0;if(w.chain===2)w.chain=3;}
 }
 if(w.mode===2){
  w.fuel--;if(!w.fuel){fail(w,1);return w;}
  w.vx=dx?dx*14:dec(w.vx,1);w.vy=dy?dy*9:dec(w.vy,2);
 }else{
  w.vx=dx?dx*14:dec(w.vx,1);w.vy=clamp(w.vy+1,-25,24);
 }
 let end=w.x+w.vx,newY=w.y+w.vy;
 if(newY<96){newY=96;w.vy=Math.max(0,w.vy);}
 const fin=w.bafflex*8,left=fin-24,right=fin+24;
 const under=(w.baffley+3)*8;
 if(w.y>=under&&newY<under&&end>left&&end<right){newY=under;w.vy=0;w.block++;}
 if(newY<under){
  if(w.x<=left&&end>left){end=left;w.vx=0;w.block++;}
  else if(w.x>=right&&end<right){end=right;w.vx=0;w.block++;}
 }
 const side=end<=lo?-1:end>=hi?1:0;w.x=clamp(end,lo,hi);w.y=newY;
 if(w.y>=424){
  Object.assign(w,{y:424,mode:0,vx:0,vy:0,wall:0});w.landings++;
  if(w.x<w.padl*8||w.x>w.padr*8){fail(w,2);return w;}
  w.safe++;
  if(w.readmask===3&&w.departs>0&&w.flights>0&&w.chain>=3){w.phase=1;w.score=200+2*w.fuel+10*w.stage;}
  return w;
 }
 if(side){
  const [top,bot]=side<0?[w.ltop,w.lbottom]:[w.rtop,w.rbottom];
  if(!w.cooldown&&w.y>=8*top&&w.y<=8*bot){Object.assign(w,{mode:3,wall:side,vx:0,vy:0,notice:0});w.latches++;return w;}
  w.vx=0;
 }
 return w;
}
/* The planning oracle uses only the actual visible board geometry and public movement
   state. No force verdict, no pre-set record, no direct mutation. */
export function planWall(start,kind='win'){
 const s={...start},events=[],states=[];
 const act=(k,n=1)=>{for(let i=0;i<n&&!s.phase;i++){events.push(k);stepWall(s,k);states.push({...s});}};
 const need=(f,label,k)=>{for(let j=0;j<700&&!f(s)&&!s.phase;j++)act(typeof k==='function'?k(s):k);assert(f(s),label+' '+JSON.stringify(s));};
 const pulse=k=>{if(s.prev&k)act(0);act(k);};
 const flight=()=>{assert.equal(s.mode,1);pulse(B);assert.equal(s.mode,2);};
 const lift=()=>{assert.equal(s.mode,0);pulse(B);act(0,5);flight();};
 const yTo=p=>{
  const target=p*8;need(w=>Math.abs(target-w.y)<=9,'reach target row',w=>w.y>target?U:D);
  act(0,5);assert(Math.abs(s.y-target)<=35);
 };
 const wallTo=(side,near=false,read=true)=>{
  const target=side<0?(s.lw+3)*8:(s.rw-3)*8,top=side<0?s.ltop:s.rtop;
  yTo(top+6);
  if(near){
   need(w=>Math.abs(target-w.x)<=28&&w.x!==target&&w.mode===2,'near actual wall without contact',side<0?L:R);
   const accepted=s.readings,rej=s.reject;act(A);assert.equal(s.reject,rej+1);assert.equal(s.readings,accepted);assert.equal(s.mode,2);
  }
  need(w=>w.mode===3&&w.wall===side,'actual marked sidewall contact',side<0?L:R);
  assert.equal(s.x,target);assert.equal(s.vx,0);assert.equal(s.vy,0);
  const old=[s.x,s.y],crawl=s.crawl;act(U,5);act(D,5);assert.deepEqual([s.x,s.y],old);assert.equal(s.crawl,crawl+10);
  if(read){const n=s.readings;pulse(A);assert.equal(s.readings,n+1);act(0);const d=s.dup;pulse(A);assert.equal(s.dup,d+1);assert.equal(s.readings,n+1);act(0);}
 };
 const away=()=>{const old=s.x,side=s.wall,d=s.departs;pulse(B);assert.equal(s.mode,1);assert.equal(s.wall,0);assert.equal(s.departs,d+1);assert.equal(Math.sign(s.x-old),-side);assert.equal(Math.sign(s.vx),-side);act(0,2);flight();};
 if(kind==='idle'){act(A);act(0,180);return {events,states,s};}
 if(kind==='fuel'){lift();yTo(47);need(w=>w.x===(w.lw+3)*8,'actual unmarked contact',L);assert.equal(s.mode,2);pulse(A);assert.equal(s.readings,0);while(!s.phase)act(0);assert.equal(s.reason,1);return {events,states,s};}
 const first=kind==='right'?1:kind==='resume'?s.wall:-1;
 if(kind==='resume'){assert.equal(s.mode,3);assert.equal(s.readings,1);assert(first===-1||first===1);}
 else {lift();wallTo(first,kind==='near');}
 if(kind==='drop'){const old=s.y,x=s.x,d=s.drops;act(0);act(D|B);assert.equal(s.drops,d+1);assert.equal(s.mode,1);assert(s.x>x&&s.vy>0);need(w=>w.phase===2,'unsafe landing',0);assert(s.y>old);assert.equal(s.reason,2);return {events,states,s};}
 if(kind==='partial')return {events,states,s};
 away();wallTo(-first);
 if(kind==='unsafe'){assert.equal(s.readmask,3);act(D|B);need(w=>w.phase===2,'unsafe return landing',0);assert.equal(s.reason,2);return {events,states,s};}
 away();
 const middle=8*(s.padl+9);
 need(w=>first===-1?w.x<=middle+88:w.x>=middle-88,'actual return above landing mat',first===-1?L:R);act(0,18);
 assert(s.x>=s.padl*8&&s.x<=s.padr*8,'glide stops over mat '+s.x);
 need(w=>w.phase===1,'safe return after both walls',D);
 assert.equal(s.readmask,3);assert.equal(s.safe,1);assert.equal(s.chain,3);assert(s.score>0);return {events,states,s};
}
