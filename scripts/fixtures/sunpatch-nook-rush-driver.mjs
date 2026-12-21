import assert from 'node:assert/strict';
import {authored,travel} from './sunpatch-nap-nook.mjs';
export const nookSave='learning-rogue:sunpatch-nap-nook:v1';
export const nookKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
export const nookTrial=authored[8],nookRooms=authored.slice(0,8);
export function nookDriver({host,hold,reach,advance}){
 const read=k=>host.getAttribute('data-nook-'+k);
 const n=async k=>{const v=await read(k);assert.notEqual(v,null,'actual nook '+k);return +v;};
 const want=(k,v)=>reach(async()=>await read(k)===String(v),'nook '+k+'='+v);
 async function press(mask){const up=await hold(mask);try{await advance(41);}finally{await up();}await advance(30);}
 async function move(to){
  for(const p of travel(await n('slot'),to,await n('walls'))){await press(p.mask);await want('slot',p.at);}
 }
 async function listen(need){
  await move(await n('seat'));await press(32);await want('need',need);
 }
 async function station(which){await move(await n('p'+which));await press(16);}
 async function room(r,count=r.needs.length){
  for(let i=0;i<count;i++){assert.equal(await n('need'),-1);await listen(r.needs[i]);await station(r.needs[i]);await want('cargo',i+1);}
 }
 return {n,want,press,move,listen,station,room};
}
