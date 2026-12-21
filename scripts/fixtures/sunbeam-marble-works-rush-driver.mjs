import assert from 'node:assert/strict';
import {Marble} from './sunbeam-marble-works.mjs';
export const marbleKey='lab/pocket-sunbeam-marble-works';
export const marbleSave='learning-rogue:sunbeam-marble-works:v1';
export const marbleKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
export function marbleDriver({host,hold,reach,advance}){
 const read=k=>host.getAttribute('data-marble-'+k);
 const n=async k=>{const v=await read(k);assert.notEqual(v,null,'actual marble '+k);return Number(v);};
 const want=(k,value)=>reach(async()=>await read(k)===String(value),'marble '+k+'='+value);
 async function press(k,ms=40){const release=await hold(k);try{await advance(ms);}finally{await release();}await advance(67);}
 async function settle(){
   await want('flying',1);await advance(1333);await want('flying',0);
 }
 async function solve(room=-1){
  const course=room<0?Marble.short:Marble.full[room];
  for(const [i,rec] of course.events.entries()){
   for(const k of rec.route)await press(k);
   await settle();await want('placed',i+1);
  }
  await want('phase',1);
 }
 return {read,n,want,press,settle,solve};
}
