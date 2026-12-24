import assert from 'node:assert/strict';
export const crownId='lab/pocket-microcheckers-crown-path';
export const crownSave='learning-rogue:microcheckers-crown-path:v1';
export const crownKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'p'};
export const crownThumbRecipe={id:crownId,shell:'.microcheckers-crown-path',initialMs:85,
 ready:{attr:'data-crown-scene',equals:'field'},phase:{attr:'data-crown-phase',values:['0']},
 witness:{attr:'data-crown-chain',values:['1']},
 evidence:'Actual fifth-turn first forced jump: black crown on cell 21 has captured the adjacent white, chain must continue to 35; terminal not awarded.',
 input:[{"keys":["x"],"ms":50,"after":50},{"keys":["ArrowLeft"],"ms":50,"after":50},{"keys":["ArrowDown"],"ms":50,"after":50},{"keys":["x"],"ms":50,"after":600},{"keys":["ArrowLeft"],"ms":50,"after":50},{"keys":["ArrowDown"],"ms":50,"after":50},{"keys":["ArrowDown"],"ms":50,"after":50},{"keys":["ArrowDown"],"ms":50,"after":50},{"keys":["x"],"ms":50,"after":50},{"keys":["ArrowLeft"],"ms":50,"after":50},{"keys":["ArrowUp"],"ms":50,"after":50},{"keys":["x"],"ms":50,"after":600},{"keys":["ArrowRight"],"ms":50,"after":50},{"keys":["ArrowRight"],"ms":50,"after":50},{"keys":["ArrowRight"],"ms":50,"after":50},{"keys":["ArrowDown"],"ms":50,"after":50},{"keys":["x"],"ms":50,"after":50},{"keys":["ArrowLeft"],"ms":50,"after":50},{"keys":["ArrowLeft"],"ms":50,"after":50},{"keys":["ArrowUp"],"ms":50,"after":50},{"keys":["ArrowUp"],"ms":50,"after":50},{"keys":["x"],"ms":50,"after":50}],
};
export function crownDriver({host,hold,reach,advance,tap}){
 const read=k=>host.getAttribute('data-crown-'+k),n=async k=>Number(await read(k)??-99),want=(k,v)=>reach(async()=>await read(k)===String(v),k+'='+v);
 async function press(k){
  if(tap){await tap(k);return;}
  const release=await hold(k);try{await advance(76);}finally{await release();}
 }
 async function cursor(to){
  for(let guard=0;guard<20;guard++){
   const at=await n('cursor');if(at===to)return;
   const k=at%8>to%8?1:at%8<to%8?2:at>>3>to>>3?4:8;
   const expect=at+(k===1?-1:k===2?1:k===4?-8:8);
   await press(k);await want('cursor',expect);
  }
  assert.fail('cursor did not reach '+to);
 }
 async function hop(from,to){
  if(await n('selected')===-1){await cursor(from);await press(32);await want('selected',from);}
  else await want('selected',from);
  await cursor(to);await press(32);await want('to',to);
 }
 async function cpu(){
  await reach(async()=>await n('turn')===1||await n('phase')>0,'CPU completes actual legal turn');
 }
 async function firstChain(){
  await hop(46,53);await cpu();await want('to',30);
  await hop(53,44);await cpu();await want('to',28);
  await hop(39,21);await want('chain',1);await want('phase',0);
 }
 async function finishChain(){await hop(21,35);await want('phase',1);await want('white',0);await want('turns',5);}
 async function win(){await firstChain();await finishChain();}
 async function lose(){await hop(39,30);await cpu();await want('phase',2);await want('black',0);}
 return {read,n,want,press,cursor,hop,cpu,firstChain,finishChain,win,lose};
}
