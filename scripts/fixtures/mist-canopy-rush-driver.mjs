import assert from 'node:assert/strict';
import {rooms} from './mist-canopy-lab.mjs';
export const mistSave='learning-rogue:mist-canopy-lab:v1';
export const mistKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
export function mistDriver({host,hold,reach,advance}){
 const read=k=>host.getAttribute('data-mist-'+k);
 const n=async k=>{const v=await read(k);assert.notEqual(v,null,'real mist '+k);return +v;};
 const want=(k,v)=>reach(async()=>await read(k)===String(v),'mist '+k+'='+v);
 async function press(mask){const drop=await hold(mask);try{await advance(52);}finally{await drop();}await advance(17);}
 async function held(mask,ms){const drop=await hold(mask);try{await advance(ms);}finally{await drop();}await advance(17);}
 async function toward(lane){for(let j=0;j<3&&(await n('slot'))!==lane;j++)await press(lane<await n('slot')?1:2);await want('slot',lane);}
 async function until(t){const left=t-await n('ticks');if(left>2)await advance((left-1)*1000/30);for(let i=0;i<7&&await n('ticks')<t&&await n('phase')===0;i++)await advance(16);assert(await n('ticks')>=t,'reached real workshop wave '+t);}
 async function scan(room,index,shade=false){
  const r=rooms[room];await toward(r.slots[index]);await until((2*index+1)*r.interval-25);
  await held(shade?48:16,385);
  const b=1<<index;assert.equal((await n('marks'))&b,shade?0:b,'scans only register while exposed');
 }
 async function guard(room){
  const r=rooms[room];await until(2*r.interval-22);await held(32,400);await want('guard',1);
 }
 async function drive(room){
  await scan(room,0);await guard(room);await scan(room,1);
  if(room!==8)await scan(room,2);
  await want('phase',1);
 }
 return {read,n,want,press,held,toward,until,scan,guard,drive};
}
