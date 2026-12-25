import assert from 'node:assert/strict';
export const reaperSave='learning-rogue:banana-reaper-orchard-bell:v1';
export const reaperKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
export function reaperDriver({host,hold,advance,reach}){
 const value=k=>host.getAttribute('data-reaper-'+k),n=async k=>Number(await value(k)),wait=(k,v)=>reach(async()=>await value(k)===String(v),k+'='+v);
 const press=async(bit,ms=34)=>{const release=await hold(bit);try{await advance(ms)}finally{await release()}await advance(34);if(bit<=32&&await value('scene')==='field'&&await n('status')===0)await wait('prev',0)};
 const plots=async()=>(await value('plots')).split(';').map(a=>a.split(',').map(Number));
 async function aim(target){
  for(let k=0;k<5;k++){const i=await n('cursor');if(i===target)return;const bit=Math.floor(i/3)!==Math.floor(target/3)?8:(target%3-i%3+3)%3===1?2:1;await press(bit);}
  await wait('cursor',target);
 }
 async function harvest(phase){
  for(let k=0;k<120;k++){
   const p=await plots(),q=p.map((v,i)=>({v,i})).filter(x=>x.v[0]===phase&&x.v[1]>30).sort((a,b)=>b.v[1]-a.v[1])[0];
   if(!q){await advance(170);continue;}
   await aim(q.i);const actual=(await plots())[q.i];if(actual[0]!==phase||actual[1]<4)continue;
   const old=[await n('score'),await n('ripe'),await n('early')];await press(16);await wait('lastplot',q.i);
   if(phase===2){assert.equal(await n('score'),old[0]+3);assert.equal(await n('ripe'),old[1]+1);assert.equal(await n('early'),old[2]);}
   if(phase===1){assert.equal(await n('score'),old[0]-2);assert.equal(await n('ripe'),old[1]);assert.equal(await n('early'),old[2]+1);}
   return;
  }
  assert.fail('cannot reach actual growth phase '+phase);
 }
 async function win(){for(let i=0;i<32&&await n('status')===0;i++)await harvest(2);await wait('status',1);assert(await n('score')>=await n('target'));assert(await n('ripe')>=await n('goal'));}
 async function lose(){for(let i=await n('early');i<3;i++)await harvest(1);await wait('status',2);}
 return {value,n,wait,press,plots,aim,harvest,win,lose,advance};
}
