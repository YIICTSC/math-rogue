import assert from 'node:assert/strict';
export const shadowKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
export const shadowSave='learning-rogue:komorebi-shadow-press:v1';
export function shadowDriver({host,hold,reach,advance}){
 const attribute=k=>host.getAttribute('data-shadow-'+k),n=async k=>{const v=await attribute(k);assert.notEqual(v,null,'real attr '+k);return Number(v);};
 const want=(k,value)=>reach(async()=>await attribute(k)===String(value),'Shadow Press '+k+'='+value);
 async function press(key,duration=68){const lift=await hold(key);try{await advance(duration);}finally{await lift();}await advance(72);}
 async function aim(x,y,b){
  for(let i=0;i<5;i++){const at=await n('x');if(at===x)break;await press(at<x?2:1);await want('x',at+(at<x?1:-1));}
  for(let i=0;i<4;i++){const at=await n('y');if(at===y)break;await press(at<y?8:4);await want('y',at+(at<y?1:-1));}
  await want('x',x);await want('y',y);if(await n('brush')!==b)await press(32);await want('brush',b);
 }
 async function place([x,y,b],before){
  await aim(x,y,b);const mask=await n('preview'),paper=await n('ink'),moves=await n('moves');
  assert(mask>0);await before?.();assert.equal(await n('ink'),paper,'preview does not print');
  await press(16);await want('moves',moves+1);await want('ink',paper^mask);
 }
 return {n,want,press,aim,place};
}
