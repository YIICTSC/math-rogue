import assert from 'node:assert/strict';
export const lensSave='learning-rogue:observatory-lens-match:v1';
export const lensKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
export function lensDriver({host,hold,reach,advance}){
 const attr=k=>host.getAttribute('data-lens-'+k);
 const n=async k=>{const v=await attr(k);assert.notEqual(v,null,'actual optical field '+k);return +v;};
 const want=(k,v)=>reach(async()=>await attr(k)===String(v),'Observatory '+k+'='+v);
 const press=async(k,ms=68)=>{const lift=await hold(k);try{await advance(ms);}finally{await lift();}await advance(76);};
 const setHeight=async wanted=>{
  for(let step=0;step<5;step++){
   const old=await n('height');if(old===wanted)return;
   const bit=old<wanted?4:8;await press(bit);await want('height',old+(bit===4?1:-1));
  }
  assert.equal(await n('height'),wanted);
 };
 const heldAt=async length=>{
  const done=await n('done'),lift=await hold(16);
  try{
   for(let i=0;i<150;i++){
    if(await n('reach')===length){await want('armed',1);await want('done',done);return lift;}
    await advance(17);
   }
   assert.equal(await n('reach'),length);
  }catch(e){await lift();throw e;}
 };
 const releaseAt=async length=>{const lift=await heldAt(length);await lift();await advance(260);await want('latched',length);};
 const observe=async (coarse=false,proof)=>{
  const done=await n('done'),ideal=await n('mark-reach'),margin=await n('margin');
  await setHeight(await n('mark-height'));await press(coarse?2:1);await want('gear',coarse?1:0);
  const desired=!coarse||ideal%2===0?ideal:ideal+1;assert(Math.abs(ideal-desired)<=margin);
  const lift=await heldAt(desired);
  try{if(proof)await proof();}finally{await lift();}
  await advance(265);await want('latched',desired);await want('done',done+1);
 };
 return {attr,n,want,press,setHeight,heldAt,releaseAt,observe};
}
