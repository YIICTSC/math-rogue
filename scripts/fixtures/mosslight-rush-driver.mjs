import assert from 'node:assert/strict';
import {mossMaps,mossKeys,mossReader} from './mosslight-breath-survey.mjs';
export const mosslightKey='yard/pocket-mosslight-breath-survey';
export const mosslightSave=mossReader;
export const mosslightKeys=mossKeys;
export const mosslightRoutes=mossMaps;
export function mosslightDriver({host,hold,reach,advance}){
 const read=k=>host.getAttribute('data-moss-'+k);
 const n=async k=>{const v=await read(k);assert.notEqual(v,null,'real Mosslight '+k);return +v;};
 const want=(k,v)=>reach(async()=>await read(k)===String(v),'Mosslight '+k+'='+v);
 async function held(k,ms){const lift=await hold(k);try{await advance(ms);}finally{await lift();}await advance(43);}
 async function press(k){await held(k,67);}
 async function walk(list){for(const k of list)await press(k);}
 async function route(stage=8,limit=Infinity,confirm=true){
  const plan=mossMaps[stage].plan;let collected=0;
  await want('room',mossMaps[stage].start);
  for(let i=0;i<Math.min(plan.length,limit);i++){
   const p=plan[i],exit=i===plan.length-1;
   await walk(p.steps);await want('room',p.at);
   if(exit&&!confirm)break;
   if(p.button===16&&!exit){
    for(let x=0;x<30&&await n('air')<9&&await n('pending')>0&&await n('phase')===0;x++)await advance(33);
    assert(await n('air')>=8,'charged trail must keep the real station breathable');
    await press(16);await want('stamp',++collected);
   }else if(exit){await press(16);await want('phase',1);}
   else{await press(32);assert((await n('vents'))&(1<<p.at));}
  }
 }
 return {read,n,want,press,held,walk,route};
}
