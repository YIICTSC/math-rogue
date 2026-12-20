import assert from 'node:assert/strict';

export function tideDriver({page,host,tap,hold,reach,cdp}){
 const field=key=>host.getAttribute('data-tide-'+key);
 const get=async key=>{const v=await field(key);assert.notEqual(v,null,'live tide field '+key);return Number(v);};
 const expect=(key,value)=>reach(async()=>await field(key)===String(value),key+'='+value);
 const gates=async()=>(await field('gates')).split(';').map(row=>row.split(':').map(Number));
 async function swim(axis,to){
  const mask=axis==='x'?[1,2]:[4,8];
  for(let n=0;n<20;n++){
   if(await field('phase')==='1')return;
   const delta=to-await get(axis);
   if(Math.abs(delta)<=1)return;
   await tap(16|mask[Number(delta>0)],Math.ceil(1000/30*Math.max(2,Math.min(18,Math.ceil(Math.abs(delta)*16/13)))));
  }
  throw Error('Could not swim '+axis+' to '+to+' at '+await get(axis));
 }
 async function lineup(idx){
  const [x,y,tier]=(await gates())[idx];assert(tier>0);
  await swim('y',y);await swim('x',x-11);
  return tier;
 }
 async function release(tier,abort=false){
  const shots=await get('launches');
  if(tier===0)await reach(async()=>{const step=(await get('tick'))%15;return step>2&&step<8;},'undercharge sampling gap');
  const up=await hold(32);
  await reach(async()=>await field('charging')==='1'&&await field('charge')===String(tier),'charge '+tier);
  assert.equal(await get('launches'),shots,'held charge does not discharge');
  if(abort){
   const canceled=await get('cancelled');
   if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});
   else {await page.evaluate(()=>window.dispatchEvent(new Event('blur')));await up();}
   await expect('cancelled',canceled+1);assert.equal(await get('launches'),shots);
  } else {await up();await expect('launches',shots+1);await expect('tier',tier);}
  await expect('charge',0);
 }
 async function lamp(idx){
  const before=await get('hits');
  await release(await lineup(idx));
  await expect('hits',before+1);
  assert((await get('open'))&(1<<idx));
 }
 async function win(first=0){
  const layout=await gates();for(let i=first;i<layout.length;i++)if(layout[i][2])await lamp(i);
  await swim('y',await get('finish'));await swim('x',115);
  await expect('phase',1);
 }
 async function oxygen(){
  await swim('y',55);await swim('x',26);
  const up=await hold(16);await expect('phase',2);await up();await expect('hp',0);
 }
 return {get,expect,gates,swim,lineup,release,lamp,win,oxygen};
}
