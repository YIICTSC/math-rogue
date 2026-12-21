import assert from 'node:assert/strict';
export const wordKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
export const wordSave='learning-rogue:word-window-archive:v1';
export function wordDriver({host,hold,reach,advance}){
 const read=k=>host.getAttribute('data-word-'+k),n=async k=>{const v=await read(k);assert.notEqual(v,null,'real Word Window '+k);return Number(v);};
 const want=(k,value)=>reach(async()=>await read(k)===String(value),'Word Window '+k+'='+value);
 async function press(key,duration=68){const lift=await hold(key);try{await advance(duration);}finally{await lift();}await advance(72);}
 async function aim(index){
  const x=index%4,y=index/4|0;
  for(let i=0;i<4;i++){const at=await n('x');if(at===x)break;await press(at<x?2:1);await want('x',at+(at<x?1:-1));}
  for(let i=0;i<3;i++){const at=await n('y');if(at===y)break;await press(at<y?8:4);await want('y',at+(at<y?1:-1));}
  await want('focus',index);
 }
 async function guess(index,before,duration=68){
  const open=await n('revealed');await aim(index);assert.equal(await n('revealed'),open,'kana preview never reveals');
  await before?.();await press(16,duration);
 }
 return {n,want,press,aim,guess};
}
