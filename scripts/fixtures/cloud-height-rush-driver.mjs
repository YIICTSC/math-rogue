import assert from 'node:assert/strict';
export const heightId='lab/pocket-cloud-height-control';
export const heightSave='learning-rogue:cloud-height-control:v1';
export const heightMute=heightSave+':mute';
export const heightKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'p'};
export const heightThumbRecipe={
 id:heightId,evidence:'First gate, high clearance A, glider actually inside the gate at x77/y18; no gate or points awarded yet.',
 shell:'.cloud-height-control',initialMs:85,
 ready:{attr:'data-height-scene',equals:'field'},phase:{attr:'data-height-phase',values:['0']},
 witness:{attr:'data-height-inside',values:['1']},
 // 30 Hz fixed core. Tap rather than hold when reconstructing a still.
 input:[...[...Array(8)].map(()=>({keys:['ArrowUp'],ms:5,after:62})),{keys:['z'],ms:5,after:62},...[...Array(21)].map(()=>({keys:['ArrowRight'],ms:5,after:62}))],
};
export function heightDriver({host,hold,reach,advance}){
 const read=k=>host.getAttribute('data-height-'+k),n=async k=>Number(await read(k)??-99);
 const want=(k,v)=>reach(async()=>await read(k)===String(v),k+'='+v);
 async function press(mask,ms=10){const release=await hold(mask);try{await advance(ms);}finally{await release();}await advance(60);}
 async function rest(){await advance(280);}
 async function aim(){await rest();const goal=await n('gate');
  for(let loop=0;loop<20&&await n('y')!==goal;++loop)await press(await n('y')>goal?4:8);
  assert.equal(await n('y'),goal,'actual glider altitude');await press(goal<=await n('cloud')?16:32);
 }
 async function flyUntil(test,max=52){for(let i=0;i<max&&!await test();++i)await press(2);assert(await test(),'actual glider reached its physical boundary');}
 async function one(){await aim();const done=await n('passed');await flyUntil(async()=>await n('passed')>done);await want('passed',done+1);}
 async function win(){const required=await n('needed');for(let i=0;i<required;++i)await one();await want('phase',1);}
 async function lose(){for(let i=1;i<=3;++i){await rest();await flyUntil(async()=>await n('miss')===i);}await want('phase',3);}
 return {read,n,want,press,rest,aim,flyUntil,one,win,lose};
}
