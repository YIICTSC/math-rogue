import assert from 'node:assert/strict';
import {StarGrid} from './star-number-grid.mjs';
export const starGridKey='lab/pocket-star-number-grid';
export const starGridSave='learning-rogue:star-number-grid:v1';
export const starGridKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
export function starGridDriver({host,hold,reach,advance}){
 const read=k=>host.getAttribute('data-star-grid-'+k);
 const n=async k=>{const v=await read(k);assert.notEqual(v,null,'actual star grid '+k);return Number(v);};
 const want=(k,value)=>reach(async()=>await read(k)===String(value),'star grid '+k+'='+value);
 async function press(k,ms=45){const release=await hold(k);try{await advance(ms);}finally{await release();}await advance(67);}
 async function aim(target){
  assert(Number.isInteger(target)&&target>=0&&target<16,'use an actual grid cell');
  let i=await n('cursor');assert(i>=0&&i<16,'real game pane must be active');
  while(i%4!==target%4){const d=i%4<target%4?1:-1;i+=d;await press(d>0?2:1);await want('cursor',i);}
  while((i>>2)!==(target>>2)){const d=i<target?4:-4;i+=d;await press(d>0?8:4);await want('cursor',i);}
 }
 async function select(ink){
  assert(Number.isInteger(ink)&&ink>=0&&ink<5,'0 erases or 1–4 write');
  let actual=await n('pencil');
  while(actual!==ink){actual=(actual+1)%5;await press(16);await want('pencil',actual);}
 }
 async function write(target,ink){
  await aim(target);await select(ink);await press(32);
 }
 async function solve(room=-1){
  const v=room<0?StarGrid.short:StarGrid.full[room];
  for(let i=0;i<16;i++)if(v.grid[i]==='0')await write(i,+v.solve[i]);
  await want('phase',1);
 }
 return {read,n,want,press,aim,select,write,solve};
}
