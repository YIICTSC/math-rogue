import assert from 'node:assert/strict';
import {authored,stridePlan,mask} from './split-footwork.mjs';
export const footworkSave='learning-rogue:split-footwork:v1';
export const footworkKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
export const footworkTrial=authored[8],footworkCourts=authored.slice(0,8);
export function footworkDriver({host,hold,reach,advance}){
 const read=k=>host.getAttribute('data-footwork-'+k);
 const n=async k=>{const v=await read(k);assert.notEqual(v,null,'actual footwork '+k);return +v;};
 const want=(k,v)=>reach(async()=>await read(k)===String(v),'footwork '+k+'='+v);
 async function press(pattern){const up=await hold(pattern);try{await advance(41);}finally{await up();}await advance(30);}
 async function aimedLane(which){
  for(let i=0;i<3&&await n('lane')!==which;i++)await press(await n('lane')>which?4:8);
  assert.equal(await n('lane'),which);
 }
 async function land(mat,{wrongLane=false,initialOnly=false}={}){
  const path=stridePlan(mat,await n('x'),await n('last'));
  await aimedLane(wrongLane?(mat[1]+1)%3:mat[1]);
  for(const [i,p] of path.entries()){
   await want('cool',0);await press(mask(p));
   if(initialOnly)return;
   if(!wrongLane||i!==path.length-1){await want('x',p.x);assert.equal(await n('last'),p.foot);}
  }
 }
 async function court(course,count=course.length){for(let i=0;i<count;i++){await want('mat',course[i][0]);await land(course[i]);await want('cargo',i+1);}}
 return {n,want,press,aimedLane,land,court};
}
