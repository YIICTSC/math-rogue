import assert from 'node:assert/strict';

export const lotId='lab/pocket-art-supply-lot';
export const lotSave='learning-rogue:art-supply-lot:v1';
export const lotMute=lotSave+':mute';
export const lotKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'p'};
export const lotMasks={L:1,R:2,U:4,D:8,A:16,B:32,M:64};
export const lotThumbInput='LARADLARADRA';
export const lotShortWin=lotThumbInput+'LADA';
export const lotFullFirstWin='RADADADA';
export const lotShortLose='UAAA';
export const lotThumbRecipe={
 id:lotId,
 evidence:'Live WASM order: paper 4/4, twine 6/6, clips 3/4, attention on selected clips pack; seal not attempted.',
 shell:'.art-supply-lot',initialMs:60,
 ready:{attr:'data-lot-scene',equals:'board'},phase:{attr:'data-lot-phase',values:['0']},
 witness:{attr:'data-lot-units',values:['4,6,3']},
 input:[...lotThumbInput].map(k=>({keys:[lotKeys[lotMasks[k]]],ms:55,after:28})),
};
export function lotDriver({host,hold,reach,advance}){
 const read=k=>host.getAttribute('data-lot-'+k),n=async k=>Number(await read(k)??-99);
 const want=(k,v)=>reach(async()=>await read(k)===String(v),k+'='+v);
 async function press(mask){const done=await hold(mask);try{await advance(53);}finally{await done();}await advance(55);}
 async function run(sequence){for(const k of sequence){assert(lotMasks[k]>0,'actual Art Supply Lot button');await press(lotMasks[k]);}}
 async function solveShort(){await run(lotShortWin);await want('units','4,6,4');await want('phase',1);}
 async function solveFirstFull(){await run(lotFullFirstWin);await want('units','3,4,3');await want('phase',1);}
 async function lose(){await run(lotShortLose);await want('mistakes',3);await want('phase',3);}
 return {read,n,want,press,run,solveShort,solveFirstFull,lose};
}
