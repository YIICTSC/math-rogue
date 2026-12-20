import assert from 'node:assert/strict';
/** Observe the real cabinet and move only through actual D-pad and A/B controls. */
export function farkleDriver({host,reach,tap}){
 const attr=name=>host.getAttribute('data-dice-'+name),get=async name=>Number(await attr(name));
 const want=(name,value)=>reach(async()=>await attr(name)===String(value),'Farkle '+name+' '+value);
 const press=n=>tap(n,65);
 async function point(pos){
  for(let i=0;i<14;i++){
   const at=await get('cursor');if(at===pos)return;
   const ctrl=pos===7?(at===6?2:at===5||at<3?8:2):pos===6?(at===5||at===7?1:8):at>pos?(at>=6?4:1):2;
   await press(ctrl);
  }
  assert.equal(await get('cursor'),pos,'selected a real die/action');
 }
 async function mark(indices,points){
  await want('phase',1);
  for(const i of indices){await point(i);await press(16);}
  await want('preview',points);
 }
 async function commit(){
  const a=await get('score'),b=await get('preview');
  await point(7);await press(16);await want('phase',2);await want('score',a+b);
 }
 async function record(indices,amount){await mark(indices,amount);await commit();}
 return {attr,get,want,press,point,mark,commit,record};
}
