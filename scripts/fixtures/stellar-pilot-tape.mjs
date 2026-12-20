// Interpret only visible/inspectable flight state, then emit real controller masks for QA.
export function playerMask(c,trial,i){
 const r=c.st_get,x=r(5),y=r(6);
 const all=Array.from({length:12},(_,j)=>({kind:c.st_mob(j,0),x:c.st_mob(j,1),y:c.st_mob(j,2)})).filter(a=>a.kind>=0);
 const ahead=all.filter(a=>a.x>x+10);
 const target=ahead.find(m=>m.kind===3)??ahead.find(m=>m.kind===0)??ahead[0];
 let mask=32,wantY=target?target.y-1:trial?y:32;
 if(x<(trial?54:25))mask|=2;
 if(!trial){
  const threats=Array.from({length:18},(_,j)=>({x:c.st_pulse(1,j,0),y:c.st_pulse(1,j,1)})).filter(o=>o.x>=x+1&&o.x<x+36&&Math.abs(o.y-y-3)<=12);
  const obstacle=all.find(o=>o.kind>0&&o.kind!==3&&o.x>=x-4&&o.x<x+30&&Math.abs(o.y-y-4)<=13);
  const danger=threats[0]??obstacle;
  if(danger&&!r(10))wantY=y<33?Math.max(8,danger.y-13):Math.min(56,danger.y+11);
  if(!r(10)&&r(8)>0&&(target?.kind===3&&i%6===0||danger&&r(8)>1))mask|=16;
 }else if(i===28)mask|=16;
 if(y<wantY)mask|=8;if(y>wantY)mask|=4;
 return mask;
}
export function victoryTape(bytes,trial,sector=0,idleFrames=0){
 const c=new WebAssembly.Instance(new WebAssembly.Module(bytes)).exports;
 c.st_start(sector,trial?1:0);
 for(let i=0;i<idleFrames;i++)c.st_tick(0);
 const masks=[];
 for(let i=0;i<1500&&c.st_get(2)===0;i++){
  const mask=playerMask(c,trial,i);c.st_tick(mask);masks.push(mask);
 }
 if(c.st_get(2)!==2)throw Error('Control tape did not reach a real victory');
 return {masks,shots:c.st_get(13),score:c.st_get(19),hits:c.st_get(15)};
}
