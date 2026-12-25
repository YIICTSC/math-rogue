import assert from 'node:assert/strict';
import {solveCounts} from './dot-mosaic-puzzles.mjs';
export const mosaicSave='learning-rogue:dot-count-mosaic:v1';
export const mosaicKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
export function mosaicDriver({host,advance,hold,reach,tapControl}){
 const read=k=>host.getAttribute('data-mosaic-'+k),n=async k=>Number(await read(k));
 const want=async(k,v)=>reach(async()=>(typeof v==='string'?await read(k):await n(k))===v,'mosaic '+k+'='+v);
 async function press(bit){
  if(tapControl&&bit!==64)await tapControl(bit);
  else{const release=await hold(mosaicKeys[bit]);await advance(17);await release();}
  await advance(34);
 }
 async function moveTo(target){
  const width=await n('width');let cursor=await n('cursor');
  while(cursor%width!==target%width){await press(cursor%width<target%width?2:1);cursor=await n('cursor');}
  while(Math.floor(cursor/width)!==Math.floor(target/width)){await press(cursor<target?8:4);cursor=await n('cursor');}
 }
 async function solution(){
  const w=await n('width'),h=await n('height'),clues=(await read('clues')).split(',').map(Number);
  const sol=solveCounts(w,h,clues);assert.equal(sol.length,1,'all actual count systems have one solution');return sol[0];
 }
 async function setTo(mask,limit=Infinity){
  const size=(await n('width'))*(await n('height'));let board=await n('board'),changed=0;
  for(let i=0;i<size&&changed<limit;i++)if((board^mask)&(1<<i)){await moveTo(i);await press(16);board=await n('board');changed++;}
  return board;
 }
 async function partial(count=1){
  assert.equal(await n('phase'),0);const sol=await solution();await setTo(sol,count);assert.equal(await n('phase'),0);return await n('board');
 }
 async function win(){const sol=await solution();assert.equal(await setTo(sol),sol);await press(32);await want('phase',1);return n('score');}
 async function lose(){
  const sol=await solution(),size=(await n('width'))*(await n('height'));
  let errors=await n('errors');let cursor=0;
  while(errors<3){
   let mask=1<<(cursor++%size);if(mask===sol||mask===await n('lastchecked'))continue;
   await setTo(mask);await press(32);await want('errors',errors+1);errors++;
  }
  await want('phase',2);
 }
 return {read,n,want,press,moveTo,solution,setTo,partial,win,lose,advance};
}
export const mosaicThumbRecipe={stage:8,partial:3,phase:0,palette:'pocket',language:'HIRAGANA',board:25,toggles:3};
