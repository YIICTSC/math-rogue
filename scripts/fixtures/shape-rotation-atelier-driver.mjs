import assert from 'node:assert/strict';
export const shapeSave='learning-rogue:shape-rotation-atelier:v1';
export const shapeId='lab/pocket-shape-rotation-atelier';
export const shapeKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
export function shapeDriver({host,advance,hold,reach,tapControl}){
 const read=k=>host.getAttribute('data-shape-'+k),n=async k=>Number(await read(k));
 const list=async k=>String(await read(k)).split(',').map(Number);
 const want=(k,v)=>reach(async()=>String(await read(k))===String(v),'shape '+k+'='+v);
 async function press(k){
  if(tapControl&&k!==64)await tapControl(k);
  else{const release=await hold(shapeKeys[k]);await release();}
  await advance(34);
 }
 async function moveTo(cell){
  const cols=await n('cols');
  let p=await n('cursor');
  while(Math.floor(p/cols)!==Math.floor(cell/cols)){const k=p<cell?8:4;await press(k);const q=await n('cursor');assert.notEqual(p,q);p=q;}
  while(p!==cell){await press(p<cell?2:1);const q=await n('cursor');assert.notEqual(p,q);p=q;}
  await want('cursor',cell);
 }
 async function rotate(k){const before=await n('moves');await press(k);await want('moves',before+1);}
 async function partial(count=1){
  let rotations=0;
  for(let i=0;i<await n('count')&&await n('phase')===0;i++){
   let o=(await list('orient'))[i],t=(await list('target'))[i],d=(t-o+4)%4;
   if(!d)continue;await moveTo(i);
   for(let j=0;j<(d===3?1:d);j++){
    await rotate(d===3?16:32);if(++rotations===count)return;
   }
  }
 }
 async function win(){await partial(99);await want('phase',1);assert.equal(await n('matched'),await n('count'));assert.ok(await n('stars')>=1);}
 async function lose(){
  // Rotate a part while other parts remain mismatched, alternating direction
  // until the real move budget is exhausted. No state injection.
  const o=await list('orient'),t=await list('target');
  const i=o.findIndex((x,j)=>x===t[j]);assert.ok(i>=0);
  await moveTo(i);let k=32;
  while(await n('phase')===0){await rotate(k);k=k===32?16:32;}
  await want('phase',2);await want('remaining',0);await want('reason',1);
 }
 return {read,n,list,want,press,moveTo,rotate,partial,win,lose,advance};
}
