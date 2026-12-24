const U32=n=>n>>>0;
export function rand(n){n=U32(n^(n<<13));n=U32(n^(n>>>17));return U32(n^(n<<5))||1;}
export function bag(seed){let q=[1,1,1,1,2,2,2,2,3,3,3,3],r=seed||1;for(let i=q.length-1;i>0;i--){r=rand(r);let j=r%(i+1);[q[i],q[j]]=[q[j],q[i]];}return q;}
export function merge(a,b){return (!a||!b)?0:(a+b===3&&a!==b)?3:(a>=3&&a===b&&a<15)?a+1:0;}
const order=(d,l,i)=>d===1?l*4+i:d===2?l*4+3-i:d===4?i*4+l:(3-i)*4+l;
export function slide(board,d){const out=[...board],changed=[],merged=[];for(let l=0;l<4;l++){let moved=false;for(let i=0;i<3;i++){let a=order(d,l,i),b=order(d,l,i+1),v=merge(out[a],out[b]);if(v>0){out[a]=v;out[b]=0;moved=true;merged.push(a);}else if(!out[a]&&out[b]){out[a]=out[b];out[b]=0;moved=true;}}
 if(moved){const tail=order(d,l,3);if(out[tail]!==0)throw Error('changed lane must free trailing edge');changed.push(tail);}}
 return {out,changed,merged};}
export const directions=[1,2,4,8];
export function preview(seed,index){return bag(rand((seed+Math.imul(Math.floor(index/12)+1,2654435761))>>>0))[index%12];}
export function value(r){return r<3?r:3*Math.pow(2,r-3);}
export function score(b){return b.reduce((s,r)=>s+(r<3?0:Math.pow(3,r-2)),0);}
export function move(s,d){if(s.phase)return s;const {out,changed,merged}=slide(s.board,d);if(!changed.length)return {...s,event:2,merged:[],last:0,spawn:-1,lastSpawn:0};const rng=rand(s.rng),spawn=changed[rng%changed.length];out[spawn]=preview(s.seed,s.index);const max=Math.max(...out),done=s.target>0&&max>=s.target,blocked=!directions.some(k=>slide(out,k).changed.length>0);return {...s,board:out,rng,index:s.index+1,moves:s.moves+1,event:1,merged,last:d,spawn,lastSpawn:preview(s.seed,s.index),phase:done?1:blocked?2:0};}
export function start(b){return {board:[...b.board],seed:b.seed,rng:rand(b.seed),target:b.target,index:0,moves:0,event:0,merged:[],last:0,spawn:-1,lastSpawn:0,phase:0,help:0,age:0,left:-1};}
export function searchWin(b,depth=8){let queue=[{s:start(b),p:[]}],seen=new Set;for(let i=0;i<depth;i++){const next=[];for(const o of queue)for(const d of directions){const t=move(o.s,d);if(t.moves===o.s.moves)continue;const p=[...o.p,d];if(t.phase===1)return p;if(t.phase)continue;const k=t.board.join(',')+'|'+t.index+'|'+t.rng;if(!seen.has(k)){seen.add(k);next.push({s:t,p});}}queue=next;}return null;}
export function searchLoss(b,seed=1,cap=30){let s0=start(b);for(let t=0;t<2000;t++){let s=s0,p=[];for(let i=0;i<cap;i++){let choices=directions.map(d=>[d,move(s,d)]).filter(([d,o])=>o.moves!==s.moves&&o.phase!==1);if(!choices.length)break;seed=rand(seed);const [d,o]=choices[seed%choices.length];s=o;p.push(d);if(s.phase===2)return p;}}return null;}
