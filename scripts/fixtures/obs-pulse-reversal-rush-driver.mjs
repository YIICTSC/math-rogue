import assert from 'node:assert/strict';
export const pulseId='yard/pocket-obs-pulse-reversal';
export const pulseSave='learning-rogue:obs-pulse-reversal:v1';
export const pulseKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'p'};
export const pulseShortPath=[15,25,57,109,121,133];
export const pulseShortFinish=143;
export const pulseFullPaths=[
 [10,30,55,59,85,129,133],
 [0,22,49,53,77,92,105,117,119,146],
 [25,51,86,139,161,169,189,196,202,215,231,232,239,245,251,252,259,263,267],
 [2,42,101,130,135,161,187,201],
 [1,11,59,87,95,141,148],
 [13,40,89,107,115,152,157,165],
 [13,39,42,54,61,86,105,126,141,152,172,174,209,211,222,229],
 [7,37,80,126,135,138,141,153,176,179,193,203,207],
];
export const pulseFullAges=[147,159,275,220,160,176,243,214];
export const pulseFullScores=[405,405,520,495,520,490,600,605];
// True live-state capture: first receiver accepted, both optical slots busy,
// still-active moving sensor and two other receivers; no fabricated score.
export const pulseThumbRecipe={id:pulseId,shell:'.obs-pulse-reversal',initialMs:85,
 ready:{attr:'data-pulse-scene',equals:'field'},phase:{attr:'data-pulse-phase',values:['0']},
 witness:{attr:'data-pulse-slots',values:['2']},age:135,
 evidence:'At true tick 135: 1/2 signals delivered, two in transit, moving mist panels and two visible receiver rings. Not terminal.',
 ticks:pulseShortPath,};
export function pulseDriver({host,hold,advance,tap,reach}){
 const read=k=>host.getAttribute('data-pulse-'+k),n=async k=>Number(await read(k)??-99);
 async function seek(age){
  for(let guard=0;guard<500;guard++){
   const current=await n('age');if(current===age)return;
   assert(current<age,'timed action advanced past required tick '+age+' at '+current);
   const diff=age-current;await advance(diff>3?(diff-2)*32:8);
  }
  assert.fail('could not reach optical tick '+age);
 }
 // tap must queue the real key or pointer event without advancing the test
 // clock; when hold is supplied, release it after the next native tick.
 async function edgeAt(t){
  await seek(t);
  if(hold){const release=await hold(16);try{await seek(t+1);}finally{await release();}}
  else{assert(tap,'real input');await tap(16);await seek(t+1);}
 }
 async function path(edges,until){for(const t of edges){if(t>=until)break;await edgeAt(t);}await seek(until);}
 async function win(){await path(pulseShortPath,pulseShortFinish);if(reach)await reach(async()=>await n('phase')===1,'legitimate clear');assert.equal(await n('phase'),1);assert.equal(await n('delivered'),2);}
 async function thumb(){await path(pulseShortPath,135);assert.equal(await n('phase'),0);assert.equal(await n('delivered'),1);assert.equal(await n('slots'),2);}
 async function lose(){await seek(275);if(reach)await reach(async()=>await n('phase')===2,'integrity loss');assert.equal(await n('phase'),2);assert.equal(await n('reason'),1);}
 return {read,n,seek,edgeAt,path,win,thumb,lose};
}
