import assert from 'node:assert/strict';
export const tailwindSave='learning-rogue:tailwind-handoff-lab:v1';
export const tailwindKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
export function tailwindDriver({host,hold,reach,advance}){
 const attr=k=>host.getAttribute('data-tailwind-'+k);
 const want=(k,v)=>reach(async()=>await attr(k)===String(v),'Tailwind '+k+'='+v);
 const n=async k=>{const raw=await attr(k);assert.match(raw??'',/^-?\d+$/,'Tailwind observed '+k);return +raw;};
 const press=async(bit,time=57)=>{const release=await hold(bit);try{await advance(time);}finally{await release();}await advance(48);};
 const select=async value=>{for(let i=0;i<3&&await n('choice')!==value;i++)await press(2);await want('choice',value);};
 const send=async value=>{await select(value);await press(16);};
 const steps=async (...chunks)=>{for(const c of chunks.join(''))if(c==='B')await press(32);else await send(Number(c));};
 return {attr,n,want,press,select,send,steps};
}
