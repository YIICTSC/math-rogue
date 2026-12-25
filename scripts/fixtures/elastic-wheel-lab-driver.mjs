// Only the public keyboard/device interface: no direct mutation of the core.
export const plans=[[1,0,0,20],[0,2,1,20],[2,1,2,20],[2,0,1,21],[0,1,2,20],[2,1,1,19],[2,2,2,20],[1,2,2,20],[1,1,1,20]];
export async function wheelDriver(page,root=page.locator('.elastic-wheel-lab')){
 const attr=async k=>Number(await root.getAttribute('data-wheel-'+k));
 const scene=()=>root.getAttribute('data-wheel-scene');
 const key={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
 const tick=async(n=1)=>page.clock.runFor(n*34);
 const hold=async(k,on)=>{await(on?page.keyboard.down(key[k]):page.keyboard.up(key[k]));};
 const push=async(k,n=1)=>{await hold(k,true);await tick(n);await hold(k,false);await tick(1);};
 async function start(){if(await scene()==='title')await push(16);if(await scene()==='levels')await push(16);}
 async function configure(m,air,slope){
  if(await attr('mode')===3&&!await attr('phase'))await push(32);
  for(const [row,k,v] of [[0,'material',m],[1,'air',air],[2,'slope',slope]]){
   for(let i=0;i<4&&await attr('row')!==row;i++)await push(8);
   if(await attr('row')!==row)throw Error('Could not select setup row '+row);
   for(let i=0;i<4&&await attr(k)!==v;i++)await push(await attr(k)<v?2:1);
   if(await attr(k)!==v)throw Error('Could not configure '+k);
  }
 }
 async function fire(charge=20){
  await hold(16,true);await tick();
  for(let i=0;i<130&&await attr('charge')!==charge;i++)await tick();
  if(await attr('charge')!==charge){await hold(16,false);throw Error('Charge not at chosen value');}
  await hold(16,false);await tick(2);
  if(await attr('mode')!==2||await attr('launch-charge')!==charge)throw Error('Real release failed');
 }
 async function finish(){for(let i=0;i<125&&await attr('mode')===2;i++)await tick(4);if(await attr('mode')!==3)throw Error('Passive run did not resolve');return await attr('phase');}
 async function win(){await start();const stage=await attr('stage'),p=plans[stage];await configure(...p.slice(0,3));await fire(p[3]);return finish();}
 async function loss(kind='short'){
  await start();for(let i=0;i<3;i++){if(await attr('mode')===3)await push(32);await configure(1,1,0);await fire(kind==='short'?1:20);await finish();}
  return await attr('phase');
 }
 return {attr,scene,tick,hold,push,start,configure,fire,finish,win,loss};
}
