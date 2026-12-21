import {saltwindHarbors} from './saltwind-barter-ports.mjs';
export {saltwindHarbors};
export const saltwindKey='yard/pocket-saltwind-barter-ports';
export const saltwindKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
export const saltwindSave='learning-rogue:saltwind-barter-ports:v1';
export function saltwindDriver({host,hold,reach,advance}){
 const read=k=>host.getAttribute('data-salt-'+k),n=async k=>Number(await read(k));
 const want=(k,v)=>reach(async()=>await read(k)===String(v),k+'='+v);
 const held=async(k,ms=55)=>{const release=await hold(k);try{await advance(ms);}finally{await release();}await advance(43);};
 const press=k=>held(k);
 async function play(seq){for(const k of seq)await press(k);}
 async function route(stage=8){await play(saltwindHarbors[stage].route);await want('phase',1);await want('posts',1);await want('pair',1);}
 async function proveChangedStock(){
  await press(2);await want('dock',0);await want('ask',0);await want('give',1);
  await press(16);await want('cargo0',1);await want('trades',1);await want('ask',1);await want('give',2);await want('stock',1);
  await play([32,16]);await want('event',4);await want('cargo1',0);await want('stock',1);await want('denied',1);
  await play([32,16]);await want('cargo0',2);await want('trades',2);await want('ask',-1);await want('stock',2);
  await press(16);await want('event',5);await want('trades',2);await want('denied',2);await want('posts',0);
 }
 async function arriveWithBoth(){
  await play([2,2,2,2,2,32,16,4]);await want('pair',1);await want('light',1);await want('phase',0);await want('posts',0);
 }
 return {read,n,want,press,held,play,route,proveChangedStock,arriveWithBoth};
}
