import assert from 'node:assert/strict';
export const duetKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
export const duetSave='learning-rogue:ribbon-duet:v1';
export function duetDriver({host,hold,reach,advance}){
 const attr=k=>host.getAttribute('data-duet-'+k);
 const n=async k=>{const x=await attr(k);assert.match(x??'',/^-?\d+$/,'Ribbon live data '+k);return +x;};
 const want=(k,v)=>reach(async()=>await attr(k)===String(v),'Ribbon '+k+'='+v);
 const atLeast=v=>reach(async()=>await n('at')>=v,'Ribbon cue clock reaches '+v);
 async function press(key,ms=57){const lift=await hold(key);try{await advance(ms);}finally{await lift();}await advance(48);}
 async function act(cue,kind='sync',before){
  await want('cue',cue);const prev=await n('stamps'),form=await n('form');
  if(kind==='early'){await atLeast(10);await press(form,1250);await want('event',3);assert.equal(await n('stamps'),prev);return;}
  await want('window',1);
  if(kind==='look'){assert.equal(await n('stamps'),prev);await before?.();return;}
  if(kind==='wrong'){await press(form===16?32:16);await want('event',3);assert.equal(await n('stamps'),prev);return;}
  const release=await hold(form);
  try{
   if(before){assert.equal(await n('stamps'),prev);await want('pending',form);await before();}
   await want('stamps',prev+1);
  }finally{await release();}
  await advance(70);
 }
 return {n,want,press,act};
}
