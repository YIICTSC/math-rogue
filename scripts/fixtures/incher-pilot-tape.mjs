import assert from 'node:assert/strict';
export const moves=[1,2,3,4], arrows={1:'ArrowLeft',2:'ArrowRight',3:'ArrowUp',4:'ArrowDown'};
export function settle(c){for(let i=0;c.in_get(0)===1&&i<25;i++)c.in_tick();}
export function snapshot(c){
 const a=Array.from({length:18},(_,i)=>c.in_get(i));
 const tiles=Array.from({length:105},(_,i)=>c.in_tile(i%15,Math.floor(i/15)));
 return {a,tiles};
}
export function winningTape(c,floor,trial,seed=0){
 const cands=[{tape:[],h:0}],seen=new Set();
 for(let iter=0;iter<17000&&cands.length;iter++){
  cands.sort((a,b)=>b.h-a.h);const {tape}=cands.pop();
  c.in_begin(floor,trial,seed);
  for(const m of tape){c.in_step(m);settle(c);}
  const phase=c.in_get(0);
  if(phase===3)return tape;
  if(phase!==0||tape.length>=58)continue;
  const {a,tiles}=snapshot(c),[_,x,y,kx,ky,gx,gy,key]=a;
  const faces=tiles.flatMap((v,i)=>v===3?[i]:[]);
  const sig=[x,y,key,tape.length,faces.join('/')].join(':');
  if(seen.has(sig))continue;seen.add(sig);
  for(const m of moves){
   const nx=x+(m===1?-1:m===2?1:0),ny=y+(m===3?-1:m===4?1:0);
   if(nx<0||nx>14||ny<0||ny>6||tiles[ny*15+nx])continue;
   const nxk=key||nx===kx&&ny===ky;
   const heuristic=Math.abs(nx-(nxk?gx:kx))+Math.abs(ny-(nxk?gy:ky));
   const danger=faces.some(p=>Math.max(Math.abs(p%15-nx),Math.abs(Math.floor(p/15)-ny))<2);
   if(danger&&!(key&&nx===gx&&ny===gy))continue;
   cands.push({tape:[...tape,m],h:tape.length+.92*heuristic+(nxk?0:Math.abs(gx-kx)+Math.abs(gy-ky))});
  }
 }
 throw Error('Winning route not found for floor '+(floor+1)+' trial='+trial+' seed='+seed);
}
export function proveTape(c,route,floor,trial,seed=0){
 c.in_begin(floor,trial,seed);const states=[];
 for(const m of route){assert.equal(c.in_get(0),0);c.in_step(m);settle(c);states.push(snapshot(c).a);}
 assert.equal(c.in_get(0),3);assert.equal(c.in_get(7),1);assert(c.in_get(17)>0);return states;
}
