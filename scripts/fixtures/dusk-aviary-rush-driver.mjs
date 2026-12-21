import assert from 'node:assert/strict';
import {authored,sequence} from './dusk-aviary-guide.mjs';
export const aviarySave='learning-rogue:dusk-aviary-guide:v1';
export const aviaryKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
export const aviaryTrial=authored[8],aviaryRoutes=authored.slice(0,8);
export function aviaryDriver({host,hold,reach,advance}){
 const read=k=>host.getAttribute('data-aviary-'+k);
 const n=async k=>{const v=await read(k);assert.notEqual(v,null,'actual aviary '+k);return +v;};
 const want=(k,v)=>reach(async()=>await read(k)===String(v),'aviary '+k+'='+v);
 async function press(mask){const lift=await hold(mask);try{await advance(40);}finally{await lift();}await advance(24);}
 async function waitAge(t){
  let dt=t-await n('age');
  if(dt>1)await advance((dt-1)*1000/30);
  for(let i=0;i<7;i++){if(await n('age')>=t)return;await advance(17);}
  assert(await n('age')>=t,'real scheduled arrival '+t);
 }
 async function aim(side,floor){
  const field=side===0?'left':'right';
  if(await n('side')!==side){await press(side===0?1:2);await want('side',side);}
  for(let i=0;i<3&&await n(field)!==floor;i++)await press(await n(field)>floor?4:8);
  assert.equal(await n(field),floor);
 }
 async function guide(side,floor){
  await aim(side,floor);await waitAge(await n(side===0?'ld':'rd'));await press(16);
 }
 async function fly(wave,half=false){
  const arr=sequence(wave);
  await guide(arr[0],wave[arr[0]]);
  assert.equal(await n('cargo'),1<<arr[0],'first accepted keeper; side='+await n('side')+' age='+await n('age')+' rejected='+await n('rejected'));
  if(!half)await guide(arr[1],wave[arr[1]]);
 }
 async function route(course){for(let i=0;i<course.length;i++){await want('wave',i);await fly(course[i]);}}
 return {n,want,press,waitAge,aim,guide,fly,route};
}
