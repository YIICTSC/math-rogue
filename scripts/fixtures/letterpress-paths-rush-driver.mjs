import assert from 'node:assert/strict';
export const letterpressSave='learning-rogue:letterpress-paths:v1';

// All movement comes from a real held/released control. Read the displayed tray
// states to time a walk; do not patch a seed, board layout, tick, score, or input.
export function letterpressDriver({page,host,hold,reach}){
 const attr=k=>host.getAttribute('data-post-'+k);
 const want=(k,v)=>reach(async()=>await attr(k)===String(v),'letterpress '+k+'='+v);
 async function n(k){
  const s=await attr(k);assert(s!==null&&/^\d+$/.test(s),'non-negative native '+k+': '+s);return Number(s);
 }
 async function press(mask){
  const up=await hold(mask);try{await page.clock.runFor(67);}finally{await up();}
  await page.clock.runFor(67);
 }
 async function bars(lane,col,kind='targets'){
  const s=await attr(kind);assert(s!==null&&/^[0-3]{8};[0-3]{8}$/.test(s),'native deck outlines');
  return Number(s.split(';')[lane][col]);
 }
 async function step(lane,col,mask,{unsafe=false,vault=null}={}){
  const [steps,falls,gloves,vaults]=await Promise.all(['steps','falls','gloves','vaults'].map(n));
  if(unsafe)await reach(async()=>await bars(lane,col,'walks')===0&&await bars(lane,col)===0,'native retracted tray');
  else await reach(async()=>await bars(lane,col)>=2,'stable forecast tray');
  await press(mask);
  if(vault){assert((await n('flight'))>0,'real B vault in flight');await vault();}
  await want('flight',0);
  if(unsafe){
   await want('falls',falls+1);await want('gloves',gloves-1);await want('steps',steps);await want('vaults',vaults);
   if(gloves>1)await want('recover',0);
  }else{
   await want('falls',falls);await want('steps',steps+1);await want('lane',lane);await want('col',col);
   await want('vaults',vaults+Number(!!(mask&32)));
  }
 }
 async function ladder(){
  const m=await n('cross'),col=[2,3,4,5,6].find(i=>!!(m&(1<<i)));
  assert(col!==undefined,'configured real ladder');return col;
 }
 async function pickup(){
  await want('lane',0);await want('col',0);await want('loaded',0);
  const collected=await n('collects');await press(16);await want('collects',collected+1);await want('loaded',1);
 }
 async function heavyRefusal(){
  await want('loaded',1);const [avoids,col,steps,vaults]=await Promise.all(['avoid','col','steps','vaults'].map(n));
  await press(34);await want('avoid',avoids+1);await want('col',col);await want('steps',steps);await want('vaults',vaults);
 }
 async function travel(){
  const i=await ladder();
  for(let c=1;c<=i;c++)await step(0,c,2);
  await step(1,i,8);
  for(let c=i+1;c<=7;c++)await step(1,c,2);
 }
 async function print(){
  await want('lane',1);await want('col',7);await want('loaded',1);
  const old=await n('letters');
  await reach(async()=>await n('press-age')<43,'truly open print intake');
  await press(16);await want('letters',old+1);await want('loaded',0);
 }
 async function closed(){
  const old=await n('letters'),tries=await n('tries');
  await want('lane',1);await want('col',7);await want('loaded',1);
  await reach(async()=>{const age=await n('press-age');return age>=51&&age<66;},'actually closed print intake');
  await press(16);await want('letters',old);await want('loaded',1);await want('tries',tries+1);
 }
 async function back(vault=null){
  const i=await ladder();let recorded=false;
  for(let c=7;c>i;){
   const leap=c-i>=2;c-=leap?2:1;
   await step(1,c,leap?33:1,{vault:leap&&!recorded?vault:null});recorded||=leap;
  }
  await step(0,i,4);
  for(let c=i;c>0;){const leap=c>=2;c-=leap?2:1;await step(0,c,leap?33:1);}
  await want('col',0);await want('lane',0);assert((await n('vaults'))>0,'at least one verified actual empty vault');
 }
 async function fall({loaded}){
  const from=loaded?0:7,lane=loaded?0:1,target=loaded?1:6,move=loaded?2:1;
  await want('loaded',Number(loaded));
  for(let i=0;i<3;i++){
   await step(lane,target,move,{unsafe:true});await want('lane',lane);await want('col',from);await want('loaded',Number(loaded));
  }
  await want('phase',2);await want('gloves',0);
 }
 return {attr,n,want,press,pickup,heavyRefusal,travel,print,closed,back,fall,ladder};
}
