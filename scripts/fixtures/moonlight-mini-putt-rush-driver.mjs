import assert from 'node:assert/strict';
export const moonlightPuttSave='learning-rogue:moonlight-mini-putt:v1';
export function moonlightPuttDriver({host,hold,reach,advance}){
 const attr=k=>host.getAttribute('data-putt-'+k);
 const n=async k=>Number(await attr(k));
 const want=(k,v)=>reach(async()=>await attr(k)===String(v),'Moonlight Mini-Putt '+k+'='+v);
 async function measured(mask,fn){
  const release=await hold(mask);
  try{await fn();}finally{await release();}
  await advance(96);
 }
 async function press(mask){
  const release=await hold(mask);
  await advance(52);await release();await advance(96);
 }
 async function putt(dir,power,{before}={}){
  let angle=await n('angle');
  for(let j=0;j<16&&angle!==dir;j++){
   const cw=(dir-angle+16)%16,delta=cw<=8?1:-1;
   await measured(delta===1?2:1,()=>want('angle',(angle+delta+16)%16));
   angle=await n('angle');
  }
  await want('angle',dir);
  let level=await n('power');
  for(let j=0;j<5&&level!==power;j++){
   const delta=level<power?1:-1;
   await measured(delta>0?4:8,()=>want('power',level+delta));level=await n('power');
  }
  await want('power',power);
  const count=await n('strokes');
  await before?.();
  const release=await hold(16);
  try{
   await reach(async()=>await n('charge')===power,'Moonlight native charge meter set for the real shot');
  }finally{await release();}
  await reach(async()=>await n('strokes')>count,'Moonlight initial real launch');
  await want('rolling',0);
  assert(await n('strokes')>=count+1);
 }
 async function retee(){
  const count=await n('retees');
  await measured(32,()=>want('retees',count+1));
 }
 return {attr,n,want,press,putt,retee};
}
