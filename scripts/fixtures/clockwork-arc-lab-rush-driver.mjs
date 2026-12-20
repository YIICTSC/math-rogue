import assert from 'node:assert/strict';
export const arcLabSave='learning-rogue:clockwork-arc-lab:v1';
export function arcLabDriver({page,host,hold,reach}){
 const attr=k=>host.getAttribute('data-arc-'+k);
 const num=async k=>{
  const r=await attr(k);assert(r!==null&&/^-?\d+$/.test(r),'actual physical lab field '+k+': '+r);return Number(r);
 };
 const want=(k,v,n)=>reach(async()=>await attr(k)===String(v),'arc '+k+'='+v,n);
 async function poke(mask){
  const release=await hold(mask);
  try{await page.clock.runFor(67);}finally{await release();}
  await page.clock.runFor(75);
 }
 async function walk(x){
  await want('air',0,130);
  const at=(await num('x'))/256;
  if(Math.abs(at-x)>2){
   const release=await hold(x>at?2:1);
   try{await reach(async()=>Math.abs((await num('x'))/256-x)<2.15,'real track move under sample '+x,140);}
   finally{await release();}
  }
  await page.clock.runFor(50);
  assert(Math.abs((await num('x'))/256-x)<3.8);
 }
 async function jump(){
  const before=await num('jumps'),release=await hold(16);
  try{await want('jumps',before+1,75);}finally{await release();}
  assert(await num('air')>=2,'actually left the ground');
 }
 async function cut(){
  const before=await num('braces'),release=await hold(32);
  try{await want('braces',before+1,75);}finally{await release();}
 }
 async function sample(index){
  const x=await num('gx');assert(x>=0);
  await walk(x);await want('got',index-1);
  await jump();await want('got',index,135);
  assert(await num('air')>=3,'real in-air sample collected');
 }
 return {attr,num,want,poke,walk,jump,cut,sample};
}
