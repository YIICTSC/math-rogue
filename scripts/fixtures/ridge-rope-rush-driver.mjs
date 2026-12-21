import assert from 'node:assert/strict';
import {ridgeMaps} from './ridge-rope-partners.mjs';
export const ridgeRopeKey='yard/pocket-ridge-rope-partners';
export const ridgeRopeSave='learning-rogue:ridge-rope-partners:v1';
export const ridgeRopeKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
export const ridgeRopeRoutes=ridgeMaps;
export function ridgeRopeDriver({host,hold,reach,advance}){
 const read=k=>host.getAttribute('data-rope-'+k);
 const n=async k=>{const value=await read(k);assert.notEqual(value,null,'real Ridge Rope '+k);return Number(value);};
 const want=(k,value)=>reach(async()=>await read(k)===String(value),'rope '+k+'='+value);
 async function held(k,ms){const lift=await hold(k);try{await advance(ms);}finally{await lift();}await advance(47);}
 async function press(k){await held(k,53);}
 async function step(k){
  const before=await n('steps');await press(k);await want('reason',0);
  assert(await n('preview')>=0&&await n('cost')>0,'physical step needs a real preview');
  await press(16);await want('steps',before+1);
 }
 async function walk(plan){
  for(let i=0;i<plan.length;i++){
   const k=plan[i];
   if(k===32){const lead=await n('lead');await press(32);await want('lead',1-lead);}
   else{assert.equal(plan[i+1],16,'preview before commitment');await step(k);i++;}
  }
 }
 async function route(stage=8){await walk(ridgeMaps[stage].plan);await want('phase',1);}
 async function blockedOnlyByRope(){
  await step(2);await want('p0',7);await press(2);await want('preview',8);await want('reason',2);
  assert(await n('nextspan')>await n('max')&&await n('cost')<=await n('fuel0'));
  const left=await n('fuel0');await press(16);await want('p0',7);await want('p1',12);
  await want('fuel0',left);await want('steps',1);await want('event',3);
 }
 async function recoverTether(){await walk(ridgeMaps[8].plan.slice(2));await want('phase',1);}
 return {read,n,want,press,held,step,walk,route,blockedOnlyByRope,recoverTether};
}
