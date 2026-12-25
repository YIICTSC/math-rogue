import assert from 'node:assert/strict';
import {boards,solveKnight} from './knight-caravan-boards.mjs';
export const caravanSave='learning-rogue:knight-caravan-crossing:v1';
export const caravanKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
export function caravanDriver({host,advance,hold,reach,tapControl}){
 const read=k=>host.getAttribute('data-caravan-'+k),n=async k=>Number(await read(k));
 const want=async(k,v)=>reach(async()=>(typeof v==='string'?await read(k):await n(k))===v,'caravan '+k+'='+v);
 const cells=(bits,size)=>Array.from({length:size},(_,i)=>i).filter(i=>bits&(1<<i));
 async function press(bit){if(tapControl&&bit!==64)await tapControl(bit);else{const release=await hold(caravanKeys[bit]);await advance(17);await release();}await advance(34);}
 async function moveTo(target){
  const w=await n('width');let i=await n('cursor');
  while(i%w!==target%w){const next=i+(i%w<target%w?1:-1);await press(next>i?2:1);await want('cursor',next);i=next;}
  while(Math.floor(i/w)!==Math.floor(target/w)){const next=i+(i<target?w:-w);await press(next>i?8:4);await want('cursor',next);i=next;}
 }
 async function act(from,to){
  if(await n('selected')>=0)await press(32);
  const before=await n('moves');await moveTo(from);await press(16);await want('selected',from);
  assert.ok((await n('legal'))&(1<<to),'real legal vacancy '+from+' -> '+to);
  await moveTo(to);await press(16);await want('moves',before+1);await want('lastfrom',from);await want('lastto',to);
 }
 async function stateBoard(){const w=await n('width'),h=await n('height'),size=w*h;
  return {w,h,knights:cells(await n('couriers'),size),blocks:cells(await n('blocks'),size),hills:cells(await n('hills'),size),target:cells(await n('target'),size),remaining:await n('remaining')};
 }
 async function solution(){const q=await stateBoard(),r=solveKnight(q,{limit:q.remaining});assert.ok(r.path,'actual board remains solvable');return r.path;}
 async function partial(count=1){assert.equal(await n('phase'),0);const sol=await solution();assert.ok(count<sol.length);for(const [a,b] of sol.slice(0,count))await act(a,b);await want('phase',0);}
 async function win(){const sol=await solution();for(const [a,b] of sol)await act(a,b);await want('phase',1);return n('score');}
 async function lose(){
  let q=await stateBoard(),pair,occupied=new Set([...q.knights,...q.blocks,...q.hills]);
  for(const a of [...q.blocks,...q.knights]){for(let b=0;b<q.w*q.h;b++){
    const dx=Math.abs(a%q.w-b%q.w),dy=Math.abs(Math.floor(a/q.w)-Math.floor(b/q.w));
    if(!occupied.has(b)&&(q.blocks.includes(a)?dx+dy===1:dx*dy===2&&dx+dy===3)){pair=[a,b];break;}
   }if(pair)break;}
  assert.ok(pair,'actual open move for budget exhaustion');
  while(await n('phase')===0){await act(...pair);pair.reverse();}
  await want('phase',2);await want('reason',1);
 }
 return {read,n,want,press,moveTo,act,stateBoard,solution,partial,win,lose,advance};
}
export const caravanThumbRecipe={stage:8,partial:3,selected:12,arrived:1,blockmoves:1,moves:3,phase:0,palette:'pocket',language:'HIRAGANA'};
