import assert from 'node:assert/strict';
export function snapshotJump(c){
 return [...Array.from({length:30},(_,i)=>c.jb_get(i)),...Array.from({length:16},(_,i)=>c.jb_enabled(i)),
 ...Array.from({length:6},(_,i)=>c.jb_bolt(i>>1,i&1))];
}
function safe(c,target,future){
 const base=c.jb_get(5),stage=c.jb_get(27),speed=1+Math.floor(stage/2);
 const scroll=(base-future*speed+128)%128;
 for(let i=0;i<16;i++){
  if(c.jb_enabled(i)<=0)continue;
  const sx=(scroll-i*8+128)%128+4;
  if(target-4<=sx&&sx<=target+12)return true;
 }
 return false;
}
function steer(c,policy){
 let px=c.jb_get(2)/2,py=c.jb_get(3)/2,vy=c.jb_get(4)/2;
 if(c.jb_get(0)===1)return 0;
 const key=c.jb_get(12),enemy=c.jb_get(15),cx=(key?c.jb_get(13):c.jb_get(10))-3,cy=key?c.jb_get(14):c.jb_get(11);
 let aim=cx+(policy%5-2)*.7;
 // Move a few pixels away from a live sentry when the key lies behind it, then shoot forward.
 if(enemy&&policy%3!==0&&cx>=c.jb_get(16)-3&&py<c.jb_get(17)+12&&
   Math.abs(c.jb_get(16)-px)<(policy%3===1?24:30)){
   aim=Math.min(aim,c.jb_get(16)-10);
 }
 const ticksToLand=vy>0?Math.ceil((48-py)/vy):99;
 const danger=ticksToLand<=(2+policy%4)&&!safe(c,Math.max(8,Math.min(120,aim)),ticksToLand);
 if(danger){
  const safeRight=Array.from({length:15},(_,i)=>Math.min(120,px+i*1.5)).filter(x=>safe(c,x,ticksToLand));
  const safeLeft=Array.from({length:15},(_,i)=>Math.max(8,px-i*1.5)).filter(x=>safe(c,x,ticksToLand));
  const candidates=safeRight.concat(safeLeft);
  candidates.sort((a,b)=>Math.abs(a-aim)+Math.abs(a-px)*.45-(Math.abs(b-aim)+Math.abs(b-px)*.45));
  if(candidates.length)aim=candidates[0];
 }
 if(aim<8)aim=8;if(aim>120)aim=120;
 const horizontal=aim<px-1?1:aim>px+1?2:0;
 const fire=policy%2?32:16;
 return horizontal|(enemy||policy<6?fire:0);
}
export function winJump(c,stage=0,trial=false,idle=0){
 let longest=[];
 for(let i=0;i<32;i++){
  c.jb_begin(stage,trial?1:0,0);for(let n=0;n<idle;n++)c.jb_tick(0);
  const masks=[];
  for(let n=0;n<2000&&c.jb_get(0)<2;n++){
   const input=steer(c,i);masks.push(input);c.jb_tick(input);
  }
  if(masks.length>longest.length)longest=masks;
  if(c.jb_get(0)===2){
   assert.equal(c.jb_get(7),trial?3:10);
   assert(c.jb_get(18)>0);assert(c.jb_get(26)>0);
   return {masks,score:c.jb_get(23),runs:c.jb_get(7),bounces:c.jb_get(18),ticks:c.jb_get(1),shots:c.jb_get(21),hits:c.jb_get(22)};
  }
 }
 throw Error('No genuine route solved stage='+stage+' trial='+trial+' idle='+idle+' longest='+longest.length);
}
export function loseJump(c,trial=true,idle=0){
 for(const m of [2,1,16,32,2|16,1|16]){
  c.jb_begin(0,trial?1:0,0);for(let n=0;n<idle;n++)c.jb_tick(0);
  const masks=[];
  for(let n=0;n<1100&&c.jb_get(0)<2;n++){masks.push(m);c.jb_tick(m);}
  if(c.jb_get(0)===3&&c.jb_get(26))return {masks,ticks:c.jb_get(1),bounces:c.jb_get(18)};
 }
 throw Error('No active short failure found');
}
