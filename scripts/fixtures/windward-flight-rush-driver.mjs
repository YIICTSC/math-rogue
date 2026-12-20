import assert from 'node:assert/strict';
export const windwardSave='learning-rogue:windward-ring-flight:v1';
export function windwardDriver({host,hold,advance,reach}){
 const attr=n=>host.getAttribute('data-wind-'+n),want=(k,v)=>reach(async()=>await attr(k)===String(v),'windward '+k+'='+v);
 async function n(k){const value=await attr(k);assert(value!==null&&/^-?\d+$/.test(value),'live flight '+k);return Number(value);}
 async function pressure(mask,ms=70,off=45){
  const release=await hold(mask);try{await advance(ms);}finally{await release();}if(off)await advance(off);
 }
 async function aim(){let angle=await n('angle'),goal=await n('ga');for(let i=0;i<17&&angle!==goal;i++){
  const diff=(goal-angle+16)&15;await pressure(diff<=8?2:1,54,42);angle=await n('angle');
 }assert.equal(angle,goal,'aircraft nose matches the actual gate');}
 async function ring(){
  await aim();const previous=await n('passed'),err=await n('errors');let done=previous;
  for(let i=0;i<90&&done===previous;i++){
   const y=await n('y'),target=await n('gy'),trim=y>target+2?4:y<target-2?8:0;
   await pressure(32|trim,73,35);done=await n('passed');if(await n('phase')>1)break;
  }
  assert.equal(done,previous+1,'a real matching orientation crossing has to pass');await want('errors',err);
 }
 return {attr,want,n,pressure,press:pressure,aim,ring};
}
