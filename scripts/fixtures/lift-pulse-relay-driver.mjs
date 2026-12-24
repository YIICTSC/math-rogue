// Proof-only planner: computes ordinary press/release A sequences from the
// live, displayed trajectory and rail coordinates; never mutates the game.
export const fields=['status','stage','trial','started','goal','side','x','y','vx','vy','contacts','score','age','clock','centered','jumps','event','reason','left','right','leftgoal','rightgoal','half','rate','travel','serial','pressed','xlo','xhi','ylo','yhi'];
export function planFlight(get,{miss=false}={}){
 const side=get(5),x=get(6),vx=get(8),distance=side?get(28)-x:x-get(27),ticks=Math.ceil(distance/Math.abs(vx));
 if(ticks<=0||ticks>100)return [];
 const rail=get(18+side),dest=get(20+side),rate=get(23),tgt=rail+Math.min(Math.abs(dest-rail),rate*ticks)*Math.sign(dest-rail);
 const wanted=miss?(tgt>(get(29)+get(30))/2?get(29)+512:get(30)-512):tgt;
 const lo=get(29),hi=get(30),half=get(22);
 let rows=[{y:get(7),vy:get(9),held:get(26),seq:[],jumps:0}];
 for(let i=0;i<ticks;i++){
  const next=new Map();
  for(const r of rows)for(const held of [0,1]){
   const jump=held&&!r.held,vy=Math.max(-510,Math.min(800,(jump?-510:r.vy)+27)),y=r.y+vy;
   if(y<lo||y>hi)continue;
   const k=y+':'+vy+':'+held,jumps=r.jumps+Number(jump),prev=next.get(k);
   if(!prev||prev.jumps>jumps)next.set(k,{y,vy,held,seq:[...r.seq,16*held],jumps});
  }
  if(!next.size)return [];
  rows=[...next.values()];
  if(rows.length>1800){
   const rank=r=>Math.abs(r.y-wanted)+Math.abs(r.vy)*.5+r.jumps*80+(ticks-i===1?Math.abs(r.vy)*2:0);
   rows.sort((a,b)=>rank(a)-rank(b));rows.length=1800;
  }
 }
 const safe=r=>{let y=r.y,vy=r.vy;while(vy<0){vy+=27;y+=vy;if(y<lo)return false;}return true;};
 let choices=rows.filter(r=>miss?Math.abs(r.y-tgt)>half+512:safe(r)&&Math.abs(r.y-tgt)<=half+512);
 if(!choices.length){if(miss)return [];choices=rows;}
 const rank=r=>Math.abs(r.y-wanted)+Math.abs(r.vy)*.6+r.jumps*40;
 choices.sort((a,b)=>rank(a)-rank(b));return choices[0].seq;
}
