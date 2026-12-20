import assert from 'node:assert/strict';
export const snowlineSave='learning-rogue:snowline-repair-cart:v1';
export function snowlineDriver({host,hold,advance,reach}){
 const attr=k=>host.getAttribute('data-snow-'+k),want=(k,value)=>reach(async()=>await attr(k)===String(value),'snowline '+k+'='+value);
 async function n(k){const s=await attr(k);assert(s!==null&&/^\d+$/.test(s),'actual native '+k+': '+s);return Number(s);}
 async function pressure(mask,ms=67){
  const release=await hold(mask);try{await advance(ms);}finally{await release();}
 }
 const press=async mask=>{await pressure(mask);await advance(64);};
 async function tileString(){const value=await attr('tiles');assert(value!==null&&/^[.#~wgrfGRF]{84}$/.test(value),'actual yard');return value;}
 async function seat(){return await n('x')+14*await n('y');}
 async function walk(target){
  const tiles=await tileString(),goal=typeof target==='number'?target:tiles.indexOf(target);
  assert(goal>=0,'visible route destination');
  const home=await seat();
  const q=[[home,[]]],seen=new Set([home]);let commands=null;
  for(let i=0;i<q.length;i++){
   const [j,route]=q[i];
   if(j===goal){commands=route;break;}
   for(const [d,key] of [[-1,1],[1,2],[-14,4],[14,8]]){
    const io=j+d;
    if(!tiles[io]||tiles[io]==='#'||seen.has(io)||(io!==goal&&/[grf]/.test(tiles[io])))continue;
    q.push([io,[...route,[key,io]]]);seen.add(io);
   }
  }
  assert(commands!==null,'there is a valid braked board route');
  for(const [key,io] of commands){
   await want('cool',0);await press(32|key);
   await want('x',io%14);await want('y',Math.floor(io/14));
  }
  assert.equal(await seat(),goal);
 }
 async function collect(sym,part){
  const a=await n('pickups');await walk(sym);await want('pickups',a+1);
  assert((await n('tools'))&(1<<part),'part visibly in live inventory');
 }
 async function open(sym){
  const panels=await n('panels');await walk(sym);await press(16);await want('bench',1);await want('panels',panels+1);
 }
 async function select(part){
  for(let i=0;i<3&&await n('choice')!==part;i++)await press(2);
  await want('choice',part);
 }
 async function fix(sym,k){
  const repaired=await n('repairs');await open(sym);assert.equal(await n('need'),1<<k);
  await select(k);await press(16);await want('repairs',repaired+1);await want('bench',0);
  assert((await n('fixed'))&(1<<k),'bench is permanently fixed');
 }
 async function refuse(part){
  const old=await n('refused'),inventory=await n('tools'),repaired=await n('repairs'),yard=await n('yard'),where=await seat();
  await select(part);await press(16);await want('refused',old+1);await want('bench',1);
  await want('yard',yard);assert.equal(await seat(),where);await want('tools',inventory);await want('repairs',repaired);
 }
 async function warmAndSlip(){
  await walk(1+4*14);await walk(3+4*14);await want('heaters',0);
  await reach(async()=>await n('cool')===0&&await n('frost')<26,'active icy cell before unbraked warming contact');
  await pressure(4,46);await pressure(32,96);await advance(34);
  await want('heaters',1);await want('contacts',1);await want('protected',1);await want('gloves',3);
  await walk(3+4*14);
  for(let i=0;i<3;i++){
   await reach(async()=>await n('cool')===0&&await n('frost')<26,'active cold cell after spent heater');
   await press(4);await want('slips',i+1);await want('gloves',2-i);await want('x',3);await want('y',4);
  }
  await want('phase',2);
 }
 return {attr,want,n,press,walk,collect,fix,open,select,refuse,warmAndSlip,tileString};
}
