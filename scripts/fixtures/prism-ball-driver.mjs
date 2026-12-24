import assert from 'node:assert/strict';
export const prismKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
export const prismSave='learning-rogue:prism-ball-lab:v1';
export const prismNames=['phase','age','x','y','vx','vy','mode','lives','remaining','initial','cleared','switches','blocked','sealHits','damage','score','left','untimed','course','event','serial','seal','trial','startLives','modes'];
export function aimPrism(s,cell){
 const target=(cell%12)*128+64;
 let stop=0;for(let v=Math.abs(s.vx)-5;v>0;v-=5)stop+=v;
 stop*=s.vx<0?-1:1;
 const err=target-s.x-stop;
 return err>5?2:err<-5?1:0;
}
export function prismGoal(s){
 const targets=s.tiles.filter(t=>t>=10&&t<15);
 if(!targets.length)return s.tiles.indexOf(30);
 const mode=Math.min(...targets)-10;
 return s.tiles.indexOf(mode===s.mode?10+mode:20+mode);
}
export function prismDriver({host,advance,hold,reach,tapControl}){
 const read=k=>host.getAttribute('data-prism-'+k),n=async k=>Number(await read(k));
 const want=(k,v)=>reach(async()=>String(await read(k))===String(v),'prism '+k+'='+v);
 async function snap(){
  const d=await host.evaluate(el=>Object.fromEntries(Array.from(el.attributes).filter(a=>a.name.startsWith('data-prism-')).map(a=>[a.name.slice(11),a.value])));
  return {...Object.fromEntries(prismNames.map(k=>[k,Number(d[k.toLowerCase()])])),tiles:d.tiles.split(',').map(Number)};
 }
 async function step(before){
  for(let i=0;i<7;i++){await advance(16);const age=await n('age');if(age===before+1)return;assert.equal(age,before,'fixed cadence overshoot');}
  throw Error('Prism ball did not advance');
 }
 let held=0,release;
 async function steer(mask){
  if(mask!==held){if(release)await release();release=undefined;held=0;if(mask){release=await hold(prismKeys[mask]);held=mask;}}
 }
 async function stop(){await steer(0);}
 async function press(mask){
  await stop();if(tapControl)await tapControl(mask);else {const up=await hold(prismKeys[mask]);await up();}await advance(17);
 }
 async function drive(policy,done,limit=1300){
  try{
   for(let i=0;i<limit;i++){const s=await snap();if(done(s))return s;if(s.phase)throw Error('Unexpected prism outcome '+s.phase);
    await steer(policy(s));await step(s.age);}
   throw Error('Prism control route did not finish');
  }finally{await stop();}
 }
 async function win(){const s=await drive(s=>aimPrism(s,prismGoal(s)),s=>s.phase===1);
  assert.equal(s.remaining,0);assert.ok(s.sealHits>0&&s.switches>0);await want('phase',1);return s;}
 async function partial(){const initial=await n('remaining');return drive(s=>aimPrism(s,prismGoal(s)),s=>s.remaining<initial);}
 async function lose(){const s=await drive(()=>1,s=>s.phase===2,1000);assert.equal(s.lives,0);assert.ok(s.damage>0);return s;}
 async function waitTicks(count){await stop();const target=await n('age')+count;
  while(await n('age')<target){const age=await n('age');assert.equal(await n('phase'),0);if(target-age>4)await advance((target-age-2)*40);else await step(age);}
  await want('age',target);
 }
 return {read,n,want,snap,press,steer,stop,step,drive,partial,win,lose,waitTicks,advance};
}
