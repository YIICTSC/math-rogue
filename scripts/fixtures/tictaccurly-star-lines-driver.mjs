import assert from 'node:assert/strict';
export const curlySave='learning-rogue:tictaccurly-star-lines:v1';
export const curlyKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
export const curlyLines=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
export function winningCells(board,side){return board.flatMap((v,i)=>{if(v)return[];const b=[...board];b[i]=side;return curlyLines.some(l=>l.every(j=>b[j]===side))?[i]:[];});}
export function curlyDriver({host,hold,advance,reach}){
 const value=k=>host.getAttribute('data-curly-'+k),n=async k=>Number(await value(k));
 const wait=(k,v)=>reach(async()=>await value(k)===String(v),k+'='+v);
 const board=async()=>[...String(await value('board'))].map(Number);
 const press=async bit=>{const release=await hold(bit);try{await advance(34)}finally{await release()}await advance(34);};
 async function moveTo(cell){
  for(let i=0;i<8&&await n('cursor')!==cell;i++){
   const x=await n('cursor');let bit=x%3<cell%3?2:x%3>cell%3?1:Math.floor(x/3)<Math.floor(cell/3)?8:4;
   await press(bit);
  }
  assert.equal(await n('cursor'),cell,'D-pad moves to designated cell');
 }
 async function place(cell,settle=true){
  const before=await n('moves');await moveTo(cell);await press(16);
  await reach(async()=>await n('moves')>before,'placed a genuine mark');
  if(settle&&await n('mode')!==3)await reach(async()=>await n('turn')===1||await n('status')!==0,'actual AI reply');
 }
 async function defend(){const cell=winningCells(await board(),2)[0];assert.notEqual(cell,undefined);await place(cell);}
 async function win(){await defend();const cell=winningCells(await board(),1)[0];assert.notEqual(cell,undefined);await place(cell);await wait('status',1);}
 async function lose(){const b=await board(),danger=winningCells(b,2)[0];const cell=b.findIndex((z,i)=>!z&&i!==danger);assert(cell>=0);await place(cell);await wait('status',2);}
 return {value,n,wait,board,press,moveTo,place,defend,win,lose,advance};
}
