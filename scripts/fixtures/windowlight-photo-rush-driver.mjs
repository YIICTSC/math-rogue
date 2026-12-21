import assert from 'node:assert/strict';
import {rooms} from './windowlight-photo-run.mjs';
export const photoSave='learning-rogue:windowlight-photo-run:v1';
export const photoKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
export function photoDriver({host,hold,reach,advance}){
 const read=k=>host.getAttribute('data-photo-'+k);
 const n=async k=>{const a=await read(k);assert.notEqual(a,null,'real rail '+k);return +a;};
 const want=(k,v)=>reach(async()=>await read(k)===String(v),'photo '+k+'='+v);
 async function held(mask,ms){const drop=await hold(mask);try{await advance(ms);}finally{await drop();}await advance(17);}
 async function press(mask){await held(mask,51);}
 async function position(key,target){
  for(let i=0;i<5;i++){
   const at=await n(key),distance=target-at;if(Math.abs(distance)<=1)return;
   await held(key==='y'?(distance<0?4:8):(distance<0?1:2),Math.max(35,(Math.abs(distance)-.5)*1000/30));
  }
  assert(Math.abs(await n(key)-target)<=1,'aim '+key);
 }
 async function seek(code,max=165){
  for(let i=0;i<max/3;i++){if(await n('aim')===code)return;await advance(100);}
  assert.equal(await n('aim'),code,'focal depth and actual position could not align');
 }
 async function prepare(r,i,correctPlane=true){
  const [species,p,y]=rooms[r][i];await want('target',species);await want('target-plane',p);
  if(await n('plane')!==(correctPlane?p:1-p))await press(32);
  await position('y',y);
 }
 async function snap(r,i){await prepare(r,i);await position('x',64);await seek(4);await press(16);await want('progress',i+1);await want('last',4);}
 async function wrongFocus(r,i){
  const before=await n('stock');await prepare(r,i,false);await seek(2);await press(16);await want('last',2);await want('stock',before-1);await want('progress',i);
 }
 async function behindForeground(){
  await prepare(8,0);await position('x',84);await want('occluded',1);await seek(3);await press(16);await want('last',3);await want('stock',1);await want('progress',0);
 }
 async function drive(r){for(let i=0;i<rooms[r].length;i++)await snap(r,i);await want('phase',1);}
 return {read,n,want,held,press,position,prepare,seek,snap,wrongFocus,behindForeground,drive};
}