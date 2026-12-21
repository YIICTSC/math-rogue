import assert from 'node:assert/strict';
export const acornKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
export const acornSave='learning-rogue:acorn-loop-catcher:v1';
export function acornDriver({host,hold,reach,advance}){
 const att=k=>host.getAttribute('data-acorn-'+k),n=async k=>{const v=await att(k);assert.notEqual(v,null,'real attr '+k);return Number(v);};
 const want=(k,value)=>reach(async()=>await att(k)===String(value),'Acorn '+k+'='+value);
 async function press(key,duration=68){const lift=await hold(key);try{await advance(duration);}finally{await lift();}await advance(72);}
 async function align(target){
  for(let i=0;i<4;i++){const lane=await n('lane');if(lane===target)return;const step=(target-lane+8)%8>4?-1:1;
   await press(step<0?1:2);await want('lane',(lane+step+8)%8);}
  await want('lane',target);
 }
 async function take(which='correct',pre){
  const old=await n('caught'),wrong=await n('wrong'),miss=await n('missed'),target=await n('drop-lane');
  if(which!=='away')await align(target);else assert.notEqual(await n('lane'),target);
  const required=await n('drop-kind'),chosen=which==='wrong'?1-required:required;
  if(await n('kind')!==chosen)await press(32);
  await want('kind',chosen);
  const left=await n('left');if(left>9)await advance(Math.max(0,Math.floor((left-10)*1000/30)));await want('left',9);
  assert.equal(await n('caught'),old,'no catch before reaching the actual contact frame');
  if(which==='closed'){await advance(380);await want('caught',old);await want('missed',miss+1);return;}
  const lift=await hold(16);try{await want('open',1);await want('caught',old);await pre?.();await advance(370);}finally{await lift();}
  await advance(82);
  if(which==='wrong'){await want('wrong',wrong+1);await want('caught',old);}else if(which==='away'){await want('missed',miss+1);await want('caught',old);}
  else await want('caught',old+1);
 }
 return {n,want,press,take};
}
