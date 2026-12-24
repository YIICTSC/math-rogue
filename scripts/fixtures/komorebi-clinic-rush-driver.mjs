import assert from 'node:assert/strict';
export const clinicId='yard/pocket-komorebi-clinic';
export const clinicSave='learning-rogue:komorebi-clinic:v1';
export const clinicMute=clinicSave+':mute';
export const clinicKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'p'};
export const clinicThumbRecipe={id:clinicId,shell:'.komorebi-clinic',initialMs:85,
 ready:{attr:'data-clinic-scene',equals:'field'},phase:{attr:'data-clinic-phase',values:['0']},
 witness:{attr:'data-clinic-progress',values:['6']},
 evidence:'First guest at x39, water selected, player beside the water symbol with a partially filled care bar before any answer or reward.',
 input:[...Array.from({length:16},()=>({keys:['ArrowRight'],ms:1,after:60})),{keys:['z'],ms:206,after:0}]
};
export function clinicDriver({host,hold,reach,advance}){
 const read=k=>host.getAttribute('data-clinic-'+k),n=async k=>Number(await read(k)??-99);
 const guest=async i=>(await read('guests')).split(';')[i].split(',').map(Number);
 const want=(k,v)=>reach(async()=>await read(k)===String(v),k+'='+v);
 async function press(mask,ms=7){const release=await hold(mask);try{await advance(ms);}finally{await release();}await advance(61);}
 async function move(x){for(let i=0;i<64;++i){
  const here=await n('x');
  if(Math.abs(here-x)<=1)return;
  await press(here>x?1:2);
 }assert.fail('walk to exact station '+x);}
 async function select(k){for(let i=0;i<3&&await n('kit')!==k;++i)await press(8);await want('kit',k);}
 async function stock(k){return Number((await read('stock')).split(',')[k]);}
 async function refill(){
  await move(7);const count=await n('refills');assert(count>0);
  await press(32);await want('refills',count-1);
 }
 async function care(k,ms=458){await select(k);await press(16,ms);}
 async function win(){
  for(let i=0;i<await n('total');++i){
   const [x,,k]=await guest(i);
   if(!await stock(k))await refill();
   await move(x);await want('near',i);await care(k);await want('served',i+1);
  }
  await want('phase',1);
 }
 async function lose(){
  const [x,,need]=await guest(0),other=(need+1)%3;
  await move(x);await care(other);await want('mistakes',1);
  await care(other);await want('mistakes',1);await want('cue',6);
  await care((need+2)%3);await want('mistakes',2);
  await refill();await move(x);await care(other);await want('phase',3);await want('mistakes',3);
 }
 return {read,n,guest,want,press,move,select,stock,refill,care,win,lose};
}
