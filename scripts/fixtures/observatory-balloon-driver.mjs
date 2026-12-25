import assert from 'node:assert/strict';
export const balloonSave='learning-rogue:observatory-balloon:v1';
export const balloonId='roof/pocket-observatory-balloon';
export const balloonKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
export function balloonDriver({host,advance,hold,reach,tapControl}){
 const read=k=>host.getAttribute('data-balloon-'+k.toLowerCase()),n=async k=>Number(await read(k)),want=(k,v)=>reach(async()=>String(await read(k))===String(v),'balloon '+k+'='+v);
 async function press(k){if(tapControl&&k!==64)await tapControl(k);else{const release=await hold(balloonKeys[k]);await release();}await advance(16);}
 async function jump(k){
  await want('phase',0);const before=await n('strokes');await press(k);await want('strokes',before+1);assert.equal(await n('lastkey'),k);
 }
 async function partial(strokes=1){
  for(let j=0;j<strokes;j++){
   await jump(32);
   await reach(async()=>await n('phase')===2||await n('phase')===0||await n('phase')===3||await n('phase')>=4,'real landing');
   await reach(async()=>await n('air')>0,'actual air');
   if(j+1<strokes)await want('phase',0);
  }
 }
 async function run(k,terminal){
  const limit=await n('limit');
  while(await n('strokes')<limit){await jump(k);}
  await reach(async()=>await n('phase')>=4,'true flight apex');
  await want('phase',terminal);await want('remaining',0);
  const peak=await n('peak'),goal=await n('goal');assert.equal(peak>=goal,terminal===4);assert.ok(await n('launchframe')>0);
 }
 const win=()=>run(32,4),lose=()=>run(16,5);
 return {read,n,want,press,jump,partial,win,lose,advance};
}
