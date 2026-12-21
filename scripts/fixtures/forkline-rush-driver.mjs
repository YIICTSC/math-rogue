import assert from 'node:assert/strict';
export const forkSave='learning-rogue:forkline-rally:v1';
export const forkKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
export const forkCourses=[[8,8,8],[4,4,8],[8,8,4],[4,4,8],[8,8,4],[8,4,4],[4,8,8],[8,8,8],[8,4]];
export function forkDriver({host,hold,reach,advance}){
 const read=k=>host.getAttribute('data-forkline-'+k);
 const n=async k=>{const v=await read(k);assert.notEqual(v,null,'real forkline '+k);return +v;};
 const want=(k,v)=>reach(async()=>await read(k)===String(v),'forkline '+k+'='+v);
 async function press(mask){const drop=await hold(mask);try{await advance(55);}finally{await drop();}await advance(18);}
 async function leg(direction){
  const old=await n('segment');
  await press(direction);const eta=await n('eta');assert(eta>0);
  const drop=await hold(16);
  try{await advance(eta*1000/30+86);await reach(async()=>await n('segment')>old||await n('phase')!==0,'real travel through one complete route');}
  finally{await drop();}
  await advance(35);
 }
 async function finish(route){for(const d of forkCourses[route])await leg(d);await want('phase',1);}
 async function holdWithoutSecondChoice(){
  await press(8);const eta=await n('eta');const drop=await hold(16);
  try{await advance(eta*1000/30+400);await want('segment',1);await want('distance',0);await want('road',0);}finally{await drop();}
 }
 return {read,n,want,press,leg,finish,holdWithoutSecondChoice};
}
