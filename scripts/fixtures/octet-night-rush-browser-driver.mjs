import assert from 'node:assert/strict';

/** Actual controls only; DOM observations never write game state. */
export function octetDriver({host,reach,tap}){
 const attr=key=>host.getAttribute('data-oc-'+key);
 const expect=(key,value,label=key)=>reach(async()=>await attr(key)===String(value),'Octet Night '+label);
 const move=async (direction,steps)=>{for(let n=0;n<steps;n++)await tap(direction);};
 async function firstSeed(){
  await tap(2);await expect('x',2,'reach the sun bed');
  await tap(32);await expect('seeds',3,'sow the actual seed');
  assert.notEqual((await attr('beds'))[10],'0');
 }
 async function solve({first=false}={}){
  if(!first)await firstSeed();
  await move(2,3);await expect('x',5,'reach the moon bed');
  await tap(32);await expect('seeds',2,'sow by the moon bed');
  await move(1,3);await expect('x',2);
  await reach(async()=>(await attr('beds'))[10]==='5','Octet Night daylight crop grows');
  await tap(32);await expect('sun',1,'harvest in daylight');
  await move(2,3);await expect('x',5);
  await reach(async()=>(await attr('beds'))[13]==='5','Octet Night moonlight crop grows');
  await tap(32);await expect('moon',1,'harvest in moonlight');
  await tap(2);await expect('x',6,'reach the crate');
  await tap(32);await expect('phase',4,'deliver both crops');
  assert.equal(await attr('delivered'),'2');assert.equal(await attr('species'),'3');
 }
 return {attr,expect,firstSeed,solve};
}
