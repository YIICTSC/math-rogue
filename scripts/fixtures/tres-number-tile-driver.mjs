import {readFileSync} from 'node:fs';
export {value,preview,slide,move,start,score,searchWin,searchLoss,directions,rand,bag} from './tres-number-tile-oracle.mjs';
export const boards=JSON.parse(readFileSync(new URL('./tres-number-tile-boards.json',import.meta.url),'utf8'));
export const tresId='lab/pocket-tres-number-tile-merge',tresSave='learning-rogue:tres-number-tile-merge:v1';
export const tresKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
export const shortWin=boards[8].win,shortLoss=boards[8].loss,fullWin=boards[0].win;
export const tresThumbRecipe={id:tresId,mode:'short',shell:'.tres-number-tile-merge',initialMs:70,
 ready:{attr:'data-tres-scene',equals:'field'},phase:{attr:'data-tres-phase',values:['0']},
 witness:{attr:'data-tres-moves',values:['2']},
 evidence:'After two real one-cell slides, the freshly entered edge tile and next number are visible while 12 is not yet made.',
 input:shortWin.slice(0,2).map(k=>({keys:[tresKeys[k]],ms:34,after:36}))};
export function tresDriver({host,hold,advance,reach}){
 const read=k=>host.getAttribute('data-tres-'+k),n=async k=>Number(await read(k));
 const want=(k,v)=>reach(async()=>String(await read(k))===String(v),'tres '+k+'='+v);
 async function press(k){const release=await hold(k);try{await advance(34);}finally{await release();}await advance(36);}
 async function route(path){for(const bit of path){if(await n('phase'))break;const old=await n('moves');await press(bit);await want('moves',old+1);}}
 return {read,n,want,press,route,advance};
}
