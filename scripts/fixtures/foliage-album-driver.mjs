import assert from 'node:assert/strict';
export const sub=(s,i,n)=>s['s'+i+n];
export const shot=(s,i,n)=>s['a'+i+n];
export const controls={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
export function makeAlbumDriver(probe,tick){
 const read=()=>probe();
 async function wait(pred,max=180,held=0){for(let i=0;i<=max;i++){const s=await read();if(pred(s))return s;if(s.phase)throw Error('Album ended before requested state '+JSON.stringify(s));await tick(held,0);}throw Error('Album state timeout '+JSON.stringify(await read()));}
 async function move(x,y){for(let i=0;i<120;i++){const s=await read();if(Math.abs(s.camX-x)<=1&&Math.abs(s.camY-y)<=1)return s;
  if(s.phase)throw Error('Album ended while moving');let held=0;if(s.camX<x-1)held|=2;else if(s.camX>x+1)held|=1;else if(s.camY<y-1)held|=8;else if(s.camY>y+1)held|=4;await tick(held,0);
 }throw Error('Could not move actual viewfinder');}
 async function aim(i){let s=await read();return move(sub(s,i,'HomeX')+14*sub(s,i,'Dir'),sub(s,i,'HomeY'));}
 async function observe(i){await aim(i);return wait(s=>sub(s,i,'State')===2&&sub(s,i,'Qual')>=s.threshold,130);}
 const shutter=()=>tick(0,32);
 async function collect(i){const before=await observe(i);if(before.markBits&(1<<i))return before;await shutter();let s=await read();assert(s.markBits&(1<<i),'exposure qualified a distinct subject');return s;}
 async function finish(){let s=await read();for(let i=0;i<s.count;i++){s=await read();if(s.phase)break;if(!(s.markBits&(1<<i)))s=await collect(i);}return read();}
 async function missAll(){while(!(await read()).phase)await shutter();return read();}
 return {read,wait,move,aim,observe,shutter,collect,finish,missAll};
}
