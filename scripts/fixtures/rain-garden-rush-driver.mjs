import assert from 'node:assert/strict';
export const rainGardenSave='learning-rogue:rain-garden-relay:v1';
export function rainGardenDriver({host,hold,reach}){
 const attr=k=>host.getAttribute('data-rain-'+k);
 const value=async k=>{
  const a=await attr(k);assert(a!==null&&/^-?\d+$/.test(a),'real native rain field '+k+': '+a);return Number(a);
 };
 const want=(k,v)=>reach(async()=>await attr(k)===String(v),'rain garden '+k+'='+v);
 const live=async()=>await attr('scene')==='bed'&&await attr('phase')==='0';
 const press=async button=>{
  const before=await attr('tick'),scene=await attr('scene'),phase=await attr('phase');
  const release=await hold(button);
  try{
   let elapsed=0;
   await reach(async()=>await attr('scene')!==scene||await attr('phase')!==phase||
    (before!==null&&await attr('tick')!==before)||++elapsed>=4,'actual sampled rain input '+button);
  }finally{await release();}
  if(await live()){
   const at=await value('tick');await reach(async()=>await value('tick')>=at+2||!await live(),'two real native neutral frames');
  }else{
   // Let the core observe a release after cover/select; state is otherwise static.
   let elapsed=0;await reach(async()=>++elapsed>=4,'rain title button released');
  }
 };
 const go=async target=>{
  let lane=await value('lane');
  while(lane!==target){await press(target>lane?2:1);const next=await value('lane');assert.notEqual(lane,next);lane=next;}
 };
 const collect=async(lane,count)=>{
  await go(lane);await want('caught',count);assert(await value('water')>0,'a real drop entered the bounded water can');
 };
 const water=async(side,delivered)=>{
  await go(side===0?0:5);const gate=side===0?'gate-west':'gate-east';
  await reach(async()=>await value(gate)>8,'live visible rain receiving triangle');await want('edge','ready');
  await press(16);await want('delivered',delivered);
 };
 const closedWest=async()=>{
  await go(0);await reach(async()=>await value('gate-west')< -9,'west gated off');
  const before=await value('water'),accepted=await value('delivered');
  if(before>0)await want('edge',accepted>0?'done':'wait');
  await press(16);await want('note',3);await want('delivered',accepted);await want('water',before);
 };
 const full=async()=>{await collect(2,1);await collect(3,2);await water(0,2);await collect(2,3);await collect(4,4);await water(1,4);};
 const short=async()=>{await collect(2,1);await water(0,1);await collect(3,2);await water(1,2);};
 return {attr,value,want,press,go,collect,water,closedWest,full,short};
}
