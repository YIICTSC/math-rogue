import assert from 'node:assert/strict';
export const relayId='gym/pocket-reflection-club-relay';
export const relaySave='learning-rogue:reflection-club-relay:v1';
export const relayKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
export const relayFields='phase ready x y vx vy left right selected chain contacts passed life score event serial gate nextgate goal half window age untimed speed course'.split(' ');
const Q=256;
const reflect=(y,lo=13*Q,hi=56*Q)=>lo+Math.abs((((y-lo+hi-lo)%(2*(hi-lo)))+2*(hi-lo))%(2*(hi-lo))-(hi-lo));
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const lt=(a,b)=>a.some((x,i)=>x<b[i]&&a.slice(0,i).every((p,n)=>p===b[n]));
/** Determine a physically reachable centering input from real current output. */
export function relayPlan(s,arm=true){
 if(s.ready)return 16;
 const side=+(s.vx>0),plane=(side?114:13)*Q,frames=Math.ceil(Math.abs(plane-s.x)/Math.abs(s.vx));
 const contact=reflect(s.y+Math.trunc(s.vy*(plane-s.x)/s.vx)),pad=side?s.right:s.left;
 const desired=s.contacts?s.nextgate:s.gate,final=s.contacts>0&&s.chain+1===s.goal;
 let best;
 for(let k=16;k<54;k++){
  if(Math.abs(k-pad)>frames)continue;
  const offset=contact-k*Q;if(Math.abs(offset)>s.half*Q-8)continue;
  const rise=clamp(Math.trunc(offset*s.speed/(20*Q)),-256,256);
  const gate=reflect(contact+Math.trunc(rise*Math.abs(64*Q-plane)/s.speed));
  const cost=[final?Math.abs(offset):Math.abs(gate-desired*Q),Math.abs(offset),Math.abs(k-pad),k];
  if(!best||lt(cost,best))best=cost;
 }
 const choose=best?.[3]??clamp(Math.floor((contact+128)/256),16,53);
 return (side?2:1)|(choose>pad?8:choose<pad?4:0)|(arm?(side?32:16):0);
}
export function relayDriver({host,hold,reach,advance}){
 const read=async k=>host.getAttribute('data-relay-'+k);
 const n=async k=>Number(await read(k));
 const want=(k,v)=>reach(async()=>await read(k)===String(v),'relay '+k+'='+v);
 const snapshot=async()=>host.evaluate((node,keys)=>Object.fromEntries(keys.map(k=>[k,Number(node.getAttribute('data-relay-'+k))])),relayFields);
 async function press(bit){
  const release=await hold(bit);await advance(50);await release();await advance(35);
 }
 async function tick(bit){
  const t=await n('age'),release=await hold(bit);
  try{for(let j=0;j<8;j++){await advance(8);if((await n('age'))>t||await n('phase'))return;}throw Error('native relay frame did not advance');}
  finally{await release();}
 }
 async function play(_course=8){
  await want('scene','field');await want('ready',1);
  for(let i=0;i<640;i++){
   const f=await snapshot();
   if(f.phase){assert.equal(f.phase,1,JSON.stringify(f));assert.equal(f.chain,f.goal);assert.equal(f.contacts,f.goal+1);return f;}
   await tick(relayPlan(f));
  }
  throw Error('relay did not finish despite genuine held inputs');
 }
 async function missingReceiver(){
  await want('ready',1);
  for(let i=0;i<640;i++){
   const f=await snapshot();
   if(f.ready&&f.life===1&&f.event===5){assert.equal(f.score,0);assert.equal(f.chain,0);return;}
   const arm=!(f.passed&&f.chain+1===f.goal);
   await tick(relayPlan(f,arm));
  }
  throw Error('no real final-plate miss');
 }
 async function fail(){
  for(let i=0;i<2;i++){
   await want('ready',1);await press(16);await want('ready',0);
   for(let ms=0;ms<950;ms+=60)await advance(60);
  }
  await want('phase',2);await want('life',0);
 }
 return {want,read,n,snapshot,press,tick,play,missingReceiver,fail};
}
export const relayThumbRecipe={id:relayId,mode:'short',initialMs:110,shell:'.reflection-club-relay',
 ready:{attr:'data-relay-ready',equals:'1'},
 input:[
  {keys:['ArrowLeft','z'],ms:710,after:20},
  {keys:['ArrowRight','x'],ms:680,after:0},
 ],
 phase:{attr:'data-relay-phase',values:['0']},
 witness:{attr:'data-relay-passed',values:['1']},
 evidence:'Actual first reflection followed by real central aperture crossing on a live course; before receiving plate and no cover art.'};
