import assert from 'node:assert/strict';
export const stairId='yard/pocket-white-stair-model-room',stairSave='learning-rogue:white-stair-model-room:v1';
export const stairControls={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
export const stairShort=[16,2,32,2,2,2,32];
export const stairFull=[
 [4,16,16,2,32,2,2,2,32,2,32], [8,16,16,1,32,1,1,32,1,1,32],
 [4,4,16,2,32,2,2,2,32,2,2,32], [8,16,2,32,2,2,2,32,2,32],
 [8,8,16,16,2,32,2,2,32,2,2,32], [4,16,8,8,16,2,32,2,2,32,2,2,2,32],
 [4,16,2,32,2,2,32,2,2,32], [8,16,8,8,16,1,32,1,1,32,1,1,1,32]
];
export const stairEvidence='The crate-only shelf has settled and a real first survey badge has been stamped at the newly reachable height. A second flag remains unrecorded.';
export const stairThumbRecipe={id:stairId,mode:'normal',initialMs:0,ready:'[data-stair-scene="field"]',shell:'.white-stair-model-room',input:stairShort.slice(0,4),phase:'data-stair-phase',witness:{'data-stair-marked':'1','data-stair-rows':'1','data-stair-body':'3','data-stair-boxes':'2'},evidence:stairEvidence};
export function stairDriver({host,hold,reach,advance}){
 const read=k=>host.getAttribute('data-stair-'+k);
 const n=async k=>{const v=await read(k);assert.notEqual(v,null,'visible model state '+k);return Number(v);};
 const want=(k,v)=>reach(async()=>await read(k)===String(v),'actual model '+k+'='+v);
 async function press(key){const up=await hold(key);try{await advance(54);}finally{await up();}await advance(42);}
 async function route(keys){for(const k of keys)await press(k);}
 async function solve(index=-1){
  await route(index<0?stairShort:stairFull[index]);await want('phase',1);
  assert.equal(await n('marked'),index<0?2:3);assert((await n('rows'))>0);
 }
 async function rejectUphill(){await press(2);await want('body',1);await want('event',2);await want('marked',0);}
 async function first(){await route(stairShort.slice(0,3));await want('marked',1);await want('rows',1);await want('phase',0);}
 async function fail(){for(let i=2;i>=0;i--){await press(32);await want('ink',i);}await want('phase',2);await want('marked',0);}
 return {read,n,want,press,route,solve,rejectUphill,first,fail};
}
