import assert from 'node:assert/strict';
export const towerSave='learning-rogue:jumping-jack-windgate:v1';
export const towerKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
export function towerDriver({host,hold,advance,reach}){
 const value=k=>host.getAttribute('data-tower-'+k),n=async k=>Number(await value(k)),wait=(k,v)=>reach(async()=>await value(k)===String(v),k+'='+v);
 const press=async(bit,ms=34)=>{const release=await hold(bit);try{await advance(ms)}finally{await release()}await advance(17)};
 const holes=async floor=>(await value('holes')).split(';').map(a=>a.split(',').map(Number)).filter(a=>a[0]===floor);
 const delta=(a,b)=>(b-a+180)%120-60;
 async function ground(){await reach(async()=>await n('mode')===0||await n('status')!==0,'runner on floor');assert.equal(await n('status'),0);}
 async function aim(floor){
  const direction=async()=>{const x=await n('x'),p=(await holes(floor)).sort((a,b)=>Math.abs(delta(x,a[1]))-Math.abs(delta(x,b[1])))[0];assert(p,'real floor opening');return delta(x,p[1]);};
  for(let i=0;i<12;i++){if(await n('status')!==0)return false;if(await n('mode')!==0){await advance(17);continue;}const d=await direction();if(Math.abs(d)<=3)return true;const bit=d>0?2:1,release=await hold(bit);
   try{for(let k=0;k<45;k++){await advance(17);if(await n('status')!==0||await n('mode')!==0)break;const next=await direction();if(Math.abs(next)<=3)return true;if((next>0)!==(d>0))break;}}finally{await release();}
  }return false;
 }
 async function rise(){for(let attempt=0;attempt<5;attempt++){
   await ground();const from=await n('layer');if(!await aim(from+1))continue;
   await press(16);await reach(async()=>await n('status')!==0||await n('mode')===0,'jump finishes');
   if(await n('layer')===from+1){assert.equal(await n('status'),await n('layer')===await n('target')?1:0);return;}
   assert.equal(await n('status'),0,'physical route still playable');
  }assert.fail('could not traverse an actual moving opening');
 }
 async function win(){for(let i=0;i<12&&await n('status')===0;i++)await rise();await wait('status',1);}
 async function drop(){const lives=await n('lives');await rise();await advance(700);for(let i=0;i<100&&await n('status')===0&&await n('layer')>0&&await n('mode')!==2;i++){if(await n('mode')===3){await advance(34);continue;}if(await n('mode')===0){if(!await aim(1))break;await advance(34);}else await advance(17);}
  await reach(async()=>await n('layer')===0,'fall reaches ground');await wait('lives',lives-1);}
 async function lose(){await drop();await wait('status',2);}
 return{value,n,wait,holes,press,ground,aim,rise,win,drop,lose,advance};
}
