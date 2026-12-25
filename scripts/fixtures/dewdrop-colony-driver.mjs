import assert from 'node:assert/strict';
export const dewKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
export const dewSave='learning-rogue:dewdrop-colony:v1';
export const dewNames=['phase','age','x','y','mass','radius','mode','grace','aimX','aimY','pulseX','pulseY','pulseLife','pulseWait','splits','absorbed','merged','damage','remaining','score','left','untimed','course','event','serial','initialTotal','total','emitted','rejected','trial','initialMass','speed'];
export function dewState(row){
 assert.equal(row.length,128);
 return {...Object.fromEntries(dewNames.map((k,i)=>[k,row[i]])),
 drops:Array.from({length:16},(_,i)=>({mass:row[32+i*6],x:row[33+i*6],y:row[34+i*6],dx:row[35+i*6],dy:row[36+i*6],settle:row[37+i*6]}))};
}
const dist=(s,o)=>(s.x-o.x)**2+(s.y-o.y)**2;
export function directionTo(s,o){
 const x=o.x-s.x,y=o.y-s.y;let dx=Math.sign(x),dy=Math.sign(y);
 if(Math.abs(x)*2<Math.abs(y))dx=0;if(Math.abs(y)*2<Math.abs(x))dy=0;
 return (dx<0?1:dx>0?2:0)|(dy<0?4:dy>0?8:0);
}
export function winDew(s){
 const small=s.drops.filter(o=>o.mass>0&&o.mass<s.mass).sort((a,b)=>dist(s,a)-dist(s,b));
 const big=s.drops.filter(o=>o.mass>=s.mass&&o.mass>0).sort((a,b)=>dist(s,a)-dist(s,b));
 if(s.mode){if(small.length||!big.length)return [0,32];return [directionTo(s,big[0]),0];}
 if(!small.length)return [0,32];return [directionTo(s,small[0]),0];
}
export function loseDew(s){
 if(s.mode)return[0,32];
 const large=s.drops.filter(o=>o.mass>0).sort((a,b)=>b.mass-a.mass)[0];return [large?directionTo(s,large):0,0];
}
export function dewDriver({host,advance,hold,reach,tapControl}){
 const read=k=>host.getAttribute('data-dew-'+k),n=async k=>Number(await read(k));
 const want=(k,v)=>reach(async()=>String(await read(k))===String(v),'dew '+k+'='+v);
 async function snap(){
  const d=await host.evaluate(el=>Object.fromEntries(Array.from(el.attributes).filter(a=>a.name.startsWith('data-dew-')).map(a=>[a.name.slice(9),a.value])));
  return dewState([...dewNames.map(k=>Number(d[k.toLowerCase()])),...d.drops.split(',').map(Number)]);
 }
 async function step(before){
  for(let i=0;i<7;i++){await advance(16);const a=await n('age');if(a===before+1)return;assert.equal(a,before,'fixed cadence overshoot');}
  throw Error('Dewdrop did not advance');
 }
 const active=new Map();
 async function steer(mask){
  for(const [k,release] of active)if(!(mask&k)){await release();active.delete(k);}
  for(const k of [1,2,4,8])if(mask&k&&!active.has(k))active.set(k,await hold(dewKeys[k]));
 }
 async function stop(){await steer(0);}
 async function tap(mask){
  if(tapControl)await tapControl(mask);
  else{const release=await hold(dewKeys[mask]);await release();}
 }
 async function press(mask){
  await stop();const field=await read('scene')==='field'&&await n('phase')===0&&await n('pause')===0;
  const before=field?await n('age'):0;
  await tap(mask);
  if(field&&mask<64)await step(before);else await advance(17);
 }
 async function drive(policy,done,limit=1500){
  try{for(let i=0;i<limit;i++){const s=await snap();if(done(s))return s;if(s.phase)throw Error('Unexpected colony outcome '+s.phase);
   const [mask,edge]=policy(s);await steer(mask);if(edge&16){const release=await hold('z');await release();}if(edge&32){const release=await hold('x');await release();}
   await step(s.age);
  }throw Error('Dewdrop route did not finish');}finally{await stop();}
 }
 async function win(){const s=await drive(winDew,s=>s.phase===1);assert.equal(s.remaining,0);assert.equal(s.mass,s.initialTotal);assert.ok(s.splits>0&&s.absorbed>0);return s;}
 async function lose(){const s=await drive(loseDew,s=>s.phase===2);assert.equal(s.mass,0);assert.ok(s.damage>0);return s;}
 async function partial(){const before=await n('absorbed');return drive(winDew,s=>s.absorbed>before);}
 async function waitTicks(count){await stop();const target=await n('age')+count;
  while(await n('age')<target){const before=await n('age');assert.equal(await n('phase'),0);if(target-before>4)await advance((target-before-2)*40);else await step(before);}
  await want('age',target);}
 async function shield(){if(await n('mode')===0)await press(32);await want('mode',1);}
 return {read,n,want,snap,press,steer,stop,step,drive,win,lose,partial,waitTicks,shield,advance};
}
