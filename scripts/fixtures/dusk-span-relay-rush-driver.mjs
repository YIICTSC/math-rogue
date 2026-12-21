import assert from 'node:assert/strict';
export const spanSave='learning-rogue:dusk-span-relay:v1';
export const spanKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
export function spanDriver({host,hold,advance,reach}){
 const read=k=>host.getAttribute('data-span-'+k);
 const n=async k=>{const v=await read(k);assert.notEqual(v,null,'Dusk Span '+k);return Number(v);};
 const want=(k,value)=>reach(async()=>await read(k)===String(value),'Dusk Span '+k+'='+value);
 async function press(mask,ms=43){const release=await hold(mask);await advance(ms);await release();await advance(45);}
 async function extend(length){
  const release=await hold(32);
  for(let j=0;j<300;j++){
   if(await n('length')===length)return release;
   const actual=await n('length');
   if(actual>length){await release();throw new Error('Skipped intended length '+length+' at '+actual);}
   await advance(15);
  }
  await release();throw new Error('Span never reached length '+length);
 }
 async function cross(aim='center',options={}){
  await want('phase',0);
  const gap=await n('gap'),width=await n('width'),span=await n('span');
  const target=aim==='center'?gap+Math.floor(width/2):aim==='edge'?gap:aim==='under'?gap-1:gap+width;
  const release=await extend(target);
  try{await options.beforeRelease?.();}finally{await release();}
  if(aim==='under'||aim==='over'){await want('phase',6);await want('outcome',aim==='under'?-1:1);}
  else if(options.final)await want('phase',5);
  else await want('span',span+1);
 }
 return {read,n,want,press,extend,cross};
}
