import {planFrom,fields,vector} from './trolley-brake-trial-reference.mjs';
export const trolleySave='learning-rogue:trolley-brake-trial:v1',trolleyKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
export function trolleyDriver({host,advance,hold,reach,tapControl}){
 const attr=k=>host.getAttribute('data-trolley-'+k),n=async k=>Number(await attr(k));
 const want=async(k,v)=>{await reach(async()=>typeof v==='number'?await n(k)===v:await attr(k)===v,k+'='+v,8);};
 const read=()=>host.evaluate((el,keys)=>({...Object.fromEntries(keys.map(k=>[k,Number(el.getAttribute('data-trolley-'+k))])),rails:(el.getAttribute('data-trolley-rails')??'').split(',').filter(Boolean).map(Number)}),fields);
 // After a simulated animation frame, yield real browser tasks without advancing its clock.
 // This lets WebKit commit the React render before the next fixed tick.
 const flush=()=>host.evaluate(()=>new Promise(resolve=>{const ch=new MessageChannel();ch.port1.onmessage=()=>{ch.port1.close();ch.port2.close();resolve(null);};ch.port2.postMessage(1);}));

 const current=new Map();
 async function release(){for(const up of current.values())await up();current.clear();}
 async function set(mask){for(const [k,up] of current)if(!(mask&k)){await up();current.delete(k);}for(const k of [16,32])if(mask&k&&!current.has(k))current.set(k,await hold(trolleyKeys[k]));}
 async function press(k){await release();if(tapControl&&k!==64){await tapControl(k);}else{const up=await hold(trolleyKeys[k]);await up();}await advance(16);}
 async function act(mask){
  const before=await n('age');await set(mask);
  // One human-paced fixed (12 Hz) physics tick per actual button sample. Each clock advance remains smaller than one tick.
  for(let i=0;i<10;i++){await advance(i===0?64:16);await flush();await flush();if(await n('age')!==before)break;}
  const after=await n('age');if(after!==before+1)throw Error('Unexpected actual tick '+before+' -> '+after+' mask='+mask);
 }
 async function execute(events,limit=events.length){for(const mask of events.slice(0,limit))await act(mask);return read();}
 async function plan(options){return planFrom(await read(),options);}
 async function partial(){
  const goal=await plan();let count=0;
  for(const mask of goal.events){await act(mask);++count;let s=await read();if(s.phase===1&&s.y>=80&&s.jumps>0){await release();return {count,state:s};}}
  throw Error('Missing actual mid-jump state');
 }
 async function win(){const goal=await plan();await execute(goal.events);await release();const got=await read();if(got.phase!==3)throw Error('Expected real stop clear '+JSON.stringify(got));return got;}
 async function lose(options={noBrake:true}){const goal=await plan(options);await execute(goal.events);await release();const got=await read();if(got.phase!==4)throw Error('Expected genuine loss '+JSON.stringify(got));return got;}
 return {n,want,read,release,set,act,press,execute,plan,partial,win,lose,vector};
}
