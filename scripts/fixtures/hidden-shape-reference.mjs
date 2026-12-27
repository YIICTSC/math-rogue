/** Independently expressed, pure JS geometry + public-information oracle. */
export const L=1,R=2,U=4,D=8,A=16,B=32;
export const fields=['phase','reason','stage','variant','w','h','count','len1','len2','len3','mode','cur','rot','placed','turn','budget','event','qualified','age','score','lastMine','lastCpu','cpuTurns','mine','theirs','fit'];
const widths=[5,5,5,6,5,6,6,6], lengths=[[2,3],[2,2],[3,3],[2,3,2],[3,2,2],[2,4,2],[3,3,2],[3,2,4]],budgets=[15,14,16,18,16,19,20,21];
function hash(x){x=(x^(x>>>16))>>>0;x=Math.imul(x,0x7feb352d)>>>0;x=(x^(x>>>15))>>>0;x=Math.imul(x,0x846ca68b)>>>0;return (x^(x>>>16))>>>0;}
const notebook=()=>({board:Array(30).fill(0),seen:Array(30).fill(0),done:new Set()});
export function cells(w,h,at,vertical,n){const x=at%w,y=Math.floor(at/w);if(at<0||at>=w*h||x+(vertical?1:n)>w||y+(vertical?n:1)>h)return [];return Array.from({length:n},(_,j)=>(y+(vertical?j:0))*w+x+(vertical?0:j));}
export const fits=(s,p,at,rot,len)=>{const c=cells(s.w,s.h,at,rot,len);return c.length===len&&c.every(i=>!p.board[i]);};
const place=(s,p,at,rot,length,id)=>{for(const i of cells(s.w,s.h,at,rot,length))p.board[i]=id;};
export function totals(w,h,board){return {rows:Array.from({length:5},(_,y)=>board.slice(y*w,(y+1)*w).filter(Boolean).length),cols:Array.from({length:6},(_,x)=>x>=w?0:Array.from({length:h},(_,y)=>board[y*w+x]).filter(Boolean).length)};}
export function begin(stage,short,seed=0,timed=false){
 stage=short?8:stage;const variant=short?seed&7:0;
 const s={stage,variant,w:short?5:widths[stage],h:5,lens:short?[2,3]:lengths[stage].slice(),budget:short?8:budgets[stage],short,timed,player:notebook(),rival:notebook(),
 mode:0,phase:0,reason:0,cur:0,rot:0,placed:0,turn:0,event:0,qualified:0,age:0,score:0,lastMine:-1,lastCpu:-1,cpuTurns:0};
 let m=hash(0x47b124a3+stage*47+variant*103);s.cpuSeed=hash(m^0x3398c42d);
 for(const [i,n] of s.lens.entries()){
  m=hash(m+(i+1)*0x127);const limit=s.w*s.h*2;
  const all=Array.from({length:limit},(_,j)=>(m%limit+j)%limit);
  const q=all.find(v=>fits(s,s.rival,Math.floor(v/2),v%2,n));if(q===undefined)throw Error('No rival placement');
  place(s,s.rival,Math.floor(q/2),q%2,n,i+1);
 }
 return s;
}
export function check(s,p,i){
 if(p.seen[i])throw Error('Duplicate check');const id=p.board[i];p.seen[i]=id?2:1;
 if(!id)return 1;
 const component=p.board.flatMap((v,j)=>v===id?[j]:[]);
 if(component.every(j=>p.seen[j])){p.done.add(id);for(const j of component)p.seen[j]=id+2;return 3;}
 return 2;
}
export function candidates(w,h,seen,rows,cols){
 const row=rows.map((total,y)=>({rest:total-seen.slice(y*w,(y+1)*w).filter(v=>v>=2).length,free:seen.slice(y*w,(y+1)*w).filter(v=>v===0).length}));
 const col=cols.slice(0,w).map((total,x)=>{const values=Array.from({length:h},(_,y)=>seen[y*w+x]);return {rest:total-values.filter(v=>v>=2).length,free:values.filter(v=>v===0).length};});
 return seen.slice(0,w*h).flatMap((v,i)=>{const y=Math.floor(i/w),x=i%w,r=row[y],c=col[x];return !v&&r.rest>0&&c.rest>0?[{i,p:Math.floor(600*(r.rest*c.rest)/(r.free*c.free))}]:[];});
}
export function cpuChoice(w,h,seen,rows,cols,seed,turn,strength){
 const eligible=candidates(w,h,seen,rows,cols).map(({i,p})=>({i,score:p*strength+hash((seed^(turn*257+i*701))>>>0)%1000}));
 eligible.sort((a,b)=>b.score-a.score||a.i-b.i);return eligible[0]?.i??seen.slice(0,w*h).indexOf(0);
}
function end(s,p,r){s.phase=p;s.reason=r;s.event=0;if(p===1)s.score=1000-s.turn*20;}
export function act(s,k){
 if(s.phase)return false;
 if(k===0){s.age++;if(s.timed&&s.age>=550)end(s,2,3);return true;}
 const x=s.cur%s.w,y=Math.floor(s.cur/s.w);const delta=k===L&&x? -1:k===R&&x+1<s.w?1:k===U&&y?-s.w:k===D&&y+1<s.h?s.w:0;
 if(delta){s.cur+=delta;s.event=0;return true;}
 if(k===B&&!s.mode){s.rot=1-s.rot;s.event=0;return true;}
 if(k!==A)return false;
 if(!s.mode){
  if(!fits(s,s.player,s.cur,s.rot,s.lens[s.placed])){s.event=1;return true;}
  place(s,s.player,s.cur,s.rot,s.lens[s.placed],s.placed+1);s.placed++;s.rot=0;s.event=2;
  if(s.placed===s.lens.length){s.mode=1;s.cur=0;s.event=0;}return true;
 }
 if(s.rival.seen[s.cur]){s.event=3;return true;}
 s.lastMine=s.cur;s.event=3+check(s,s.rival,s.cur);s.turn++;s.qualified=1;
 if(s.rival.done.size===s.lens.length){end(s,1,0);return true;}
 const {rows,cols}=totals(s.w,s.h,s.player.board);
 s.lastCpu=cpuChoice(s.w,s.h,s.player.seen,rows,cols,s.cpuSeed,s.cpuTurns,s.short?0:Math.floor(s.stage/2));
 if(s.lastCpu>=0){check(s,s.player,s.lastCpu);s.cpuTurns++;}
 if(s.player.done.size===s.lens.length)end(s,2,1);else if(s.turn>=s.budget)end(s,2,2);
 return true;
}
export function state(s){
 const {rows,cols}=totals(s.w,s.h,s.rival.board),own=totals(s.w,s.h,s.player.board);
 return {phase:s.phase,reason:s.reason,stage:s.stage,variant:s.variant,w:s.w,h:s.h,count:s.lens.length,len1:s.lens[0],len2:s.lens[1],len3:s.lens[2]??0,
 mode:s.mode,cur:s.cur,rot:s.rot,placed:s.placed,turn:s.turn,budget:s.budget,event:s.event,qualified:s.qualified,age:s.age,score:s.score,lastMine:s.lastMine,lastCpu:s.lastCpu,cpuTurns:s.cpuTurns,mine:s.rival.done.size,theirs:s.player.done.size,
 fit:+(!s.mode&&fits(s,s.player,s.cur,s.rot,s.lens[s.placed])),own:s.player.board.slice(),view:s.rival.seen.slice(),other:s.player.seen.slice(),rows:s.mode?rows:Array(5).fill(0),cols:s.mode?cols:Array(6).fill(0),ownrows:own.rows,owncols:own.cols};
}
export const flatten=s=>{const t=state(s);return [...fields.map(k=>t[k]),...t.own,...t.view,...t.other,...t.rows,...t.cols,...t.ownrows,...t.owncols];};
export function move(s,at){const p=[];while(s.cur%s.w!==at%s.w){const k=s.cur%s.w<at%s.w?R:L;p.push(k);act(s,k);}while(Math.floor(s.cur/s.w)!==Math.floor(at/s.w)){const k=s.cur<at?D:U;p.push(k);act(s,k);}return p;}
export function choosePlacement(s,at,rot){const p=move(s,at);if(s.rot!==rot){p.push(B);act(s,B);}p.push(A);act(s,A);return p;}
export function query(s,at){const p=move(s,at);p.push(A);act(s,A);return p;}
export function legalPlacements(s){return Array.from({length:s.w*s.h*2},(_,i)=>[Math.floor(i/2),i%2]).filter(([at,ro])=>fits(s,s.player,at,ro,s.lens[s.placed]));}
/* Solve only with public information (not rival.board). Row/column count
 * ranking is visible at all times. Sorting tied candidates is deterministic. */
export function bestPublicCell(s){
 const t=state(s),possible=candidates(t.w,t.h,t.view,t.rows,t.cols);
 possible.sort((a,b)=>b.p-a.p||a.i-b.i);return possible[0]?.i??-1;
}
export function playQueries(s,policy='best'){
 const p=[];
 while(!s.phase){let at=bestPublicCell(s);if(policy==='empty'){at=s.rival.seen.slice(0,s.w*s.h).findIndex((v,i)=>!v&&!s.rival.board[i]);if(at<0)at=s.rival.seen.slice(0,s.w*s.h).indexOf(0);}if(at<0)throw Error('No unchecked candidate');p.push(...query(s,at));}
 return p;
}
export function plan(stage,short,seed,desired=1,why=0){
 // Iterate independent legitimate player setups; query policy for wins never
 // reads hidden opponent cells. Empty-policy is a deliberately adverse fixture.
 for(let k=0;k<500;k++){
  const s=begin(stage,short,seed),moves=[];
  for(let j=0;j<s.lens.length;j++){
   const choices=legalPlacements(s);if(!choices.length)break;
   const [at,rot]=choices[hash((k*781+j*193+7)>>>0)%choices.length];moves.push(...choosePlacement(s,at,rot));
  }
  if(!s.mode)continue;
  const setup=moves.length;
  moves.push(...playQueries(s,desired===1?'best':'empty'));
  if(s.phase===desired&&s.reason===why)return {moves,setup,result:state(s),try:k};
 }
 throw Error('No real plan '+[stage,short,seed,desired,why]);
}
