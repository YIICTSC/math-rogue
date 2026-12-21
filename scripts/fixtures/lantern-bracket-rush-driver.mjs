import assert from 'node:assert/strict';
export const bracketKey='lab/pocket-lantern-bracket-lab';
export const bracketSave='learning-rogue:lantern-bracket-lab:v1';
export const bracketKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
export function bracketDriver({host,hold,reach,advance}){
 const read=k=>host.getAttribute('data-lantern-'+k);
 const n=async k=>{const v=await read(k);assert.notEqual(v,null,'actual bracket '+k);return Number(v);};
 const want=(k,value)=>reach(async()=>await read(k)===String(value),'bracket '+k+'='+value);
 // Full and embedded touch UI accept an action on release; feed the same real touch/keyboard gesture as the user.
 async function press(k,ms=45){const release=await hold(k);try{await advance(ms);}finally{await release();}await advance(67);}
 async function aim(target){
  assert(Number.isInteger(target)&&target>=0&&target<42,'a real bracket cell is required');
  let at=await n('cursor');assert(at>=0&&at<42,'playfield cursor resides inside the 7×6 LCD board');
  while(at%7!==target%7){const d=at%7<target%7?1:-1;at+=d;await press(d>0?2:1);await want('cursor',at);}
  while(Math.floor(at/7)!==Math.floor(target/7)){const d=at<target?7:-7;at+=d;await press(d>0?8:4);await want('cursor',at);}
 }
 async function place(target,offset=1){await aim(target);const moves=await n('moves');await press(16);await want('moves',moves+offset);}
 return {want,n,press,aim,place};
}
