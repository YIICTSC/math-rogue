import assert from 'node:assert/strict';
export const sparkSave='learning-rogue:spark-chime-school:v1';
export function sparkRushDriver({page,host,tap,reach}){
 const attr=k=>host.getAttribute('data-spark-'+k);
 const num=async k=>Number(await attr(k));
 const want=(k,value,budget=300)=>reach(async()=>await attr(k)===String(value),'Spark Chime '+k+'='+value,budget);
 const pulse=mask=>tap(mask,65);
 const nextQuestion=(index)=>want('q',index);
 async function claim(seat){
  await want('phase',1);
  await pulse(seat===1?1:32);
  await want('owner',seat);await want('phase',3);
 }
 async function answer(seat,index){
  const before=await num('submits');
  await claim(seat);
  await pulse((seat===1?[4,1,8]:[16,2,32])[index]);
  await want('phase',4);
  assert.equal(await num('submits'),before+1,'an actual seat-specific key commits only when the buzzer is owned');
 }
 const record=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),sparkSave);
 return {attr,num,want,pulse,nextQuestion,claim,answer,record};
}
