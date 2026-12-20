import assert from 'node:assert/strict';
const saveKey='learning-rogue:bangi-star-seeds:v1';
export function bangiRushDriver({page,host,tap,reach}){
 const attr=k=>host.getAttribute('data-bg-'+k), num=async k=>Number(await attr(k));
 const want=(k,v)=>reach(async()=>await attr(k)===String(v),'Bangi '+k+'='+v);
 const pulse=async bit=>tap(bit,58);
 const read=async()=> (await attr('lanes')).split(';').map(r=>r.split(',').map(Number));
 const record=()=>page.evaluate(k=>localStorage.getItem(k),saveKey);
 async function seek(k){
  assert(k>=0&&k<=2,'valid visible socket');
  for(let j=0;j<3;j++){const i=await num('socket');if(i===k)return;await pulse(2);await want('socket',(i+1)%3);}
  assert.equal(await num('socket'),k);
 }
 async function configure(match=true,options={}){
  await want('remaining',0);
  const row=await num('row'),[l,r,...rest]=(await read())[row],slots=rest.slice(0,3),target=rest[3];
  const ok=slots.map((x,j)=>[x,j]).filter(([x])=>x>l&&x<r&&Math.abs((x-l)-(r-x))<=1);
  assert.equal(ok.length,1,'independent visible bench geometry has one aligned launch');
  const natural=ok[0][1];
  const slot=options.distance?slots.findIndex((x,j)=>j!==natural&&x>l&&x<r):natural;
  assert(slot>=0,'mismatch path still touches both receivers');
  await seek(slot);
  const flip=match||options.distance?target:1-target;
  if(await num('flip')!==flip){await pulse(32);await want('flip',flip);}
  return {row,x:slots[slot]*4};
 }
 async function one(match=true,options={}){
  const {row,x}=await configure(match,options);
  const before=await num('lit'),misses=await num('misses'),n=await num('shots');
  await pulse(16);await want('running',1);await want('shots',n+1);
  assert.equal(await num('lit'),before,'just splitting is not a completed match');
  await reach(async()=>await num('left')<x&&await num('right')>x,'both real seeds have travelled in opposite directions');
  await options.inFlight?.();
  await want('running',0);
  await want('lit',match?(before|(1<<row)):before);
  await want('misses',misses+Number(!match));
  return {row,before};
 }
 async function fullStage(){
  const seq=await read();
  for(let i=0;i<seq.length;i++)await one(true);
  await want('phase',4);assert.equal(await num('lit'),(1<<seq.length)-1);
 }
 return {attr,num,want,read,record,pulse,seek,configure,one,fullStage};
}
