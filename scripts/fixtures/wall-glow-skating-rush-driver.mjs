import assert from 'node:assert/strict';
export const skateId='gym/pocket-wall-glow-skating';
export const skateSave='learning-rogue:wall-glow-skating:v1';
export const skateMute=skateSave+':mute';
export const skateKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'p'};
export const skateThumbRecipe={id:skateId,shell:'.wall-glow-skating',initialMs:85,
 ready:{attr:'data-skate-scene',equals:'field'},phase:{attr:'data-skate-phase',values:['0']},
 witness:{attr:'data-skate-flash',values:['12']},
 evidence:'First wall impact at right, actual body x121/y33 with leftward rebound velocity, first pad lit; center-stop victory not awarded.',
 input:[{keys:['ArrowRight','z'],ms:460,after:0}]
};
export function skateDriver({host,hold,reach,advance}){
 const read=k=>host.getAttribute('data-skate-'+k),n=async k=>Number(await read(k)??-99);
 const want=(k,v)=>reach(async()=>await read(k)===String(v),k+'='+v);
 const phase=()=>n('phase');
 async function press(mask,frames=1){
  const until=await n('age')+frames,release=await hold(mask);
  try{await reach(async()=>await n('age')>=until||await phase()>0,'input finished '+mask+' after '+frames);}finally{await release();}
 }
 async function brake(frames=5){await press(32,frames);}
 async function approach(axis,target){
  const field=axis===0?'x':'y',neg=axis===0?1:4,pos=axis===0?2:8;
  for(let k=0;k<50&&await phase()===0;++k){
   const dist=target*16-await n(field);
   if(Math.abs(dist)<=30)return;
   const a=Math.abs(dist);await press(dist>0?pos:neg,a>310?6:a>170?4:a>75?3:2);await brake();
  }
  assert.fail('physical alignment '+field+' needs '+target+' got '+await n(field)/16);
 }
 async function line(x=64,y=33){await brake();await approach(0,x);await approach(1,y);}
 async function firstContact(side){
  const before=await n('bounces'),release=await hold([2,4,1,8][side]|16);
  try{await reach(async()=>await n('bounces')>before,'physical wall contact '+side);}finally{await release();}
  await want('flashside',side);
  const vel=await n(side%2===0?'vx':'vy');
  assert(side===0||side===3?vel<0:vel>0,'velocity reflects and points away from contacted wall');
 }
 async function lap(){
  const side=await n('side'),at=await n('at'),before=await n('lit');
  if(side%2===0)await line(64,at);else await line(at,33);
  await firstContact(side);await want('lit',before+1);
 }
 async function park(){
  await want('side',-1);await want('phase',0);await brake(10);await want('phase',0);
  await line();await brake(13);await want('phase',1);await want('center',1);
 }
 async function win(){
  const need=await n('need');for(let k=await n('lit');k<need;++k)await lap();await park();
 }
 async function lose(){
  for(let k=1;k<=3;++k){await line();await firstContact(2);await want('fault',k);if(k<3)await brake();}
  await want('phase',3);await want('lit',0);await want('score',0);
 }
 return {read,n,want,press,brake,approach,line,firstContact,lap,park,win,lose};
}
