import assert from 'node:assert/strict';
export const W=34,H=24,SEED=62531;
const adj=[[1,-1,0],[2,1,0],[4,0,-1],[8,0,1]];
export function walkRoute(tiles,x,y,goalX,goalY){
 const q=[[x,y]],parent=new Map([[x+y*W,null]]),end=goalX+goalY*W;
 for(let i=0;i<q.length;i++){
  const [ax,ay]=q[i],id=ax+ay*W;
  if(id===end)break;
  for(const [key,dx,dy] of adj){
   const bx=ax+dx,by=ay+dy,k=bx+by*W;
   if(bx<0||by<0||bx>=W||by>=H||!tiles[k]||parent.has(k))continue;
   q.push([bx,by]);parent.set(k,[id,key]);
  }
 }
 if(!parent.has(end))return null;
 const keys=[];let p=end;
 while(parent.get(p)){const [last,d]=parent.get(p);keys.push(d);p=last;}
 return keys.reverse();
}
export const vaultMap=c=>Array.from({length:W*H},(_,i)=>c.ac_tile(i%W,Math.floor(i/W)));
export function vaultTarget(c){
 const map=vaultMap(c),x=c.ac_get(2),y=c.ac_get(3);const runes=map.flatMap((t,i)=>t===2?[i]:[]);
 if(!runes.length)return [c.ac_get(15),c.ac_get(16)];
 return runes.map(i=>[i%W,Math.floor(i/W)]).sort(([a,b],[q,r])=>walkRoute(map,x,y,a,b).length-walkRoute(map,x,y,q,r).length)[0];
}
export function fingerprint(c){
 return Array.from({length:27},(_,i)=>c.ac_get(i)).join(' ')+' '+vaultMap(c).join('')+' '+Array.from({length:30},(_,i)=>c.ac_enemy(Math.floor(i/5),i%5)).join(' ');
}
export function winVault(c,n,trial,seed=SEED){
 const tape=[];
 c.ac_begin(n,Number(trial),seed);
 for(let i=0;i<750&&c.ac_get(0)===0;++i){
  const x=c.ac_get(2),y=c.ac_get(3),target=vaultTarget(c);
  const routes=walkRoute(vaultMap(c),x,y,...target);
  assert(routes&&routes.length,'Remaining dungeon target reachable');
  const key=routes[0]|16;c.ac_tick(key);tape.push(key);
 }
 assert.equal(c.ac_get(0),1,'a real route/combat must clear room '+n+' trial '+trial);
 return {tape,ticks:c.ac_get(1),moves:c.ac_get(9),hits:c.ac_get(11),runes:c.ac_get(6),score:c.ac_get(8)};
}
export function loseVault(c){
 c.ac_begin(0,1,SEED);
 const hx=c.ac_enemy(0,0),hy=c.ac_enemy(0,1),tape=[];
 for(let n=0;n<500&&c.ac_get(0)===0;n++){
  const x=c.ac_get(2),y=c.ac_get(3),route=walkRoute(vaultMap(c),x,y,hx,hy);
  const m=Math.abs(x-hx)+Math.abs(y-hy)===1?0:route[0];
  c.ac_tick(m);tape.push(m);
 }
 assert.equal(c.ac_get(0),2,'actual enemy attack must cause native loss');assert.equal(c.ac_get(5),0);
 return tape;
}
