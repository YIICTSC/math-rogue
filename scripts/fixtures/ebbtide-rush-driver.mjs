import assert from 'node:assert/strict';
import {tides,inputs} from './ebbtide-lock-survey.mjs';
export const ebbtideKey='yard/pocket-ebbtide-lock-survey';
export const ebbtideSave='learning-rogue:ebbtide-lock-survey:v1';
export const ebbtideKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
export function ebbtideDriver({host,hold,reach,advance}){
 const read=k=>host.getAttribute('data-ebbtide-'+k);
 const n=async k=>{const v=await read(k);assert.notEqual(v,null,'real Ebbtide '+k);return +v;};
 const want=(k,v)=>reach(async()=>await read(k)===String(v),'Ebbtide '+k+'='+v);
 async function press(k){const drop=await hold(k);try{await advance(48);}finally{await drop();}await advance(38);}
 async function walk(seq){for(const ch of seq)await press(inputs[ch]);}
 async function route(stage=8,kind='survey'){
  const course=tides[stage];await want('pos',course.start);
  await walk(kind==='survey'?course.route:course.bare);
  await want('pos',course.end);
  await want('phase',kind==='survey'?1:2);
 }
 async function closed(){await walk('RRR');await want('pos',26);await want('closed',0);
  await walk('L');await want('pos',25);await want('closed',0);
  await walk('RRL');await want('closed',1);await want('pos',27);await want('attempts',1);
 }
 return {read,n,want,press,walk,route,closed};
}
