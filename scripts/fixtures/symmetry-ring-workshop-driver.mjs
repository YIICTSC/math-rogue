import assert from 'node:assert/strict';
import {plans} from './symmetry-ring-workshop-reference.mjs';
export const ringSave='learning-rogue:symmetry-ring-workshop:v1',ringId='lab/pocket-symmetry-ring-workshop';
export const ringKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
export function ringDriver({host,hold,advance,reach,tapControl}){
 const read=k=>host.getAttribute('data-ring-'+k),n=async k=>Number(await read(k)),want=(k,v)=>reach(async()=>String(await read(k))===String(v),'ring '+k+'='+v);
 async function press(k){const field=await read('scene')==='field'&&await n('phase')===0&&await n('pause')===0&&k!==64,before=field?await n('age'):0;if(tapControl&&k!==64)await tapControl(k);else{const release=await hold(ringKeys[k]);try{await advance(35);}finally{await release();}}await advance(35);if(field)await want('age',before+1);}
 async function moveTo(i){const size=await n('count');assert(i>=0&&i<Math.max(1,size));for(let j=0;j<18&&await n('cursor')!==i;j++){const p=await n('cursor'),right=(i-p+size)%size,left=(p-i+size)%size;await press(right<=left?2:1);}await want('cursor',i);}
 async function command(i,k){await moveTo(i);await press(k);}
 async function play(stage=8,until=Infinity){for(const [i,k] of plans[stage].slice(0,until)){await want('phase',0);await command(i,k);}}
 async function win(stage=8){await play(stage);await want('phase',1);assert(await n('crafted')>=await n('target'));assert(await n('maxchain')>=await n('goalchain'));assert(await n('folds')>=await n('goalfolds'));assert(await n('count')<=await n('finish'));assert(await n('heldplaced')>=await n('goalheld'));}
 async function partial(){await play(8,2);await want('phase',0);await want('moves',2);await want('park',5);await want('preview',3);await want('ring','3,2,1,1,2,3,6');}
 async function overflow(){await moveTo(0);await press(16);await press(16);await want('phase',2);await want('reason',1);assert(await n('count')>await n('capacity'));}
 async function budget(){for(let j=0;j<80&&await n('phase')===0;j++){const held=await n('park'),r=(await read('ring')).split(',').map(Number);const i=r.findIndex(x=>x!==held);assert(i>=0);await command(i,32);}await want('phase',2);await want('reason',2);await want('remaining',0);}
 return {read,n,want,press,moveTo,command,play,win,partial,overflow,budget,advance};
}
