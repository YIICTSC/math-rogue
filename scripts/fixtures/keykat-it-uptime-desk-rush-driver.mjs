import assert from 'node:assert/strict';
export const uptimeId='yard/pocket-keykat-it-uptime-desk';
export const uptimeSave='learning-rogue:keykat-it-uptime-desk:v1';
export const uptimeKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'p'};
export const uptimeThumbRecipe={id:uptimeId,shell:'.keykat-it-uptime-desk',initialMs:100,
 ready:{attr:'data-uptime-scene',equals:'field'},phase:{attr:'data-uptime-phase',values:['0']},
 witness:{attr:'data-uptime-off',values:['1']},
 evidence:'One faulty classroom terminal switched OFF with genuine D-pad/A inputs, another fault remains. Both online percentage and selected state visible before switching ON.',
 input:[{keys:['ArrowRight'],ms:50,after:50},{keys:['z'],ms:50,after:50}]};
export function uptimeDriver({host,hold,reach,advance,tap}){
 const read=k=>host.getAttribute('data-uptime-'+k),n=async k=>Number(await read(k)??-99),want=(k,v)=>reach(async()=>await read(k)===String(v),k+'='+v);
 async function press(k){if(tap){await tap(k);return;}const release=await hold(k);try{await advance(75);}finally{await release();}}
 async function cursor(to){
  for(let i=0;i<20;i++){
   const at=await n('cursor');if(at===to)return;
   const k=at%4>to%4?1:at%4<to%4?2:at>>2>to>>2?4:8;
   await press(k);await want('cursor',at+(k===1?-1:k===2?1:k===4?-4:4));
  }
  assert.fail('could not select terminal '+to);
 }
 async function off(to){await cursor(to);assert.equal((await read('state'))[to],'1');await press(16);await reach(async()=>(await read('state'))[to]==='2','OFF terminal');}
 async function on(to){await cursor(to);assert.equal((await read('state'))[to],'2');const before=await n('restored');await press(32);await reach(async()=>['3','0'].includes((await read('state'))[to]),'warming');await reach(async()=>await n('restored')===before+1||await n('phase')===1,'boot completes or prior objective finishes full shift');if(await n('restored')===before+1)await reach(async()=>(await read('state'))[to]==='0','working terminal');}
 async function repair(to){await off(to);await on(to);}
 async function win(){await repair(1);await repair(5);await want('phase',1);await want('unique',2);}
 async function lose(){await advance(46000);await want('phase',2);await want('active',1);}
 return {read,n,want,press,cursor,off,on,repair,win,lose};
}
