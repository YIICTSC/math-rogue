import assert from 'node:assert/strict';
export const trioKey='lab/pocket-market-trio-conveyor';
export const trioSave='learning-rogue:market-trio-conveyor:v1';
export const trioKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
export function trioDriver({host,hold,reach,advance}){
 const read=k=>host.getAttribute('data-trio-'+k);
 const n=async k=>{const v=await read(k);assert.notEqual(v,null,'actual trio '+k);return Number(v);};
 const want=(k,value)=>reach(async()=>await read(k)===String(value),'trio '+k+'='+value);
 async function press(k,ms=45){const release=await hold(k);try{await advance(ms);}finally{await release();}await advance(67);}
 async function aim(fixLane=true,fixOrder=true){
  if(fixLane){const goal=await n('goal');let v=await n('track');while(v!==goal){const d=goal>v?1:-1;v+=d;await press(d>0?8:4);await want('track',v);}}
  if(fixOrder){let spin=await n('spin');while(spin){spin=(spin+2)%3;await press(16);await want('spin',spin);}}
 }
 async function launchDock(){const remaining=await n('pos');await press(1,(Math.ceil(remaining/4)+3)*34);}
 async function arrive({fixLane=true,fixOrder=true,speed=true}={}){
  await aim(fixLane,fixOrder);
  if(speed)await launchDock();else await advance((await n('pos')+2)*34);
 }
 async function solve(){
  const total=await n('count');
  for(let i=0;i<total;i++){await want('index',i);await arrive();await want('sent',i+1);}
  await want('phase',1);
 }
 return {read,n,want,press,aim,launchDock,arrive,solve};
}
