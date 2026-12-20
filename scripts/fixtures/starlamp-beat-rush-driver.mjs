import assert from 'node:assert/strict';
export const beatSave='learning-rogue:starlamp-beat:v1';
export const beatCabinet=({page,host,tap,reach})=>{
 const attr=key=>host.getAttribute('data-beat-'+key);
 const number=async key=>Number(await attr(key));
 const expect=(key,value)=>reach(async()=>await attr(key)===String(value),'Starlamp Beat '+key+'='+value);
 const tick=ms=>page.clock.runFor(ms);
 const visible=async()=>((await attr('visible'))??'').split(';').filter(Boolean).map(note=>note.split(',').map(Number));
 async function at(target){
  for(let i=0;i<26;i++){
   const age=await number('tick'),remaining=target-age;
   if(remaining<=0)return;
   await tick(remaining>3?Math.floor((remaining-2)*1000/60):11);
  }
  throw Error('Starlamp Beat was not still running at tick '+target);
 }
 async function one(){
  const active=await visible();
  assert(active.length,'the played rhythm is visible on the native timeline');
  const [beat]=active[0],group=active.filter(([time])=>time===beat),mask=group.reduce((total,[,lane])=>total|lane,0);
  const before=await number('hit');
  await at(beat-1);
  assert(Math.abs(await number('tick')-beat)<=2,'native visible rhythm and input time are in agreement');
  await tap(mask,45);
  assert.equal(await number('hit'),before+group.length,'actual in-window press recognizes every matching lane');
 }
 async function fullChart(){
  for(let i=0;i<85&&(await visible()).length;i++)await one();
  assert.deepEqual(await visible(),[]);
 }
 const record=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),beatSave);
 return {attr,number,expect,tick,visible,at,one,fullChart,record};
};
