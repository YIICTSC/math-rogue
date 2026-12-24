import assert from 'node:assert/strict';
export const blocksSave='learning-rogue:newblocks-atelier-rows:v1';
export const blocksKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
export function blocksDriver({host,hold,advance,reach}){
 const value=k=>host.getAttribute('data-blocks-'+k),n=async k=>Number(await value(k)),wait=(k,v)=>reach(async()=>await value(k)===String(v),k+'='+v);
 const press=async bit=>{const release=await hold(bit);try{await advance(34)}finally{await release()}await advance(34)};
 async function moveTo(col){for(let i=0;i<8&&await n('x')!==col;i++){const x=await n('x');await press(x<col?2:1);}
  assert.equal(await n('x'),col,'falling tile placed at intended column');
 }
 async function drop(col,button=16){await moveTo(col);const before=await n('placed');await press(button);await wait('placed',before+1);}
 async function win(){await drop(await n('gap'));await wait('status',1);}
 async function lose(){await drop(await n('danger'));await wait('status',2);}
 // Real late survival by steering each new falling piece to a safe adjacent column, without pausing.
 async function late(ms=43500){
  const gap=await n('gap'),safe=gap>0?gap-1:gap+1;assert.notEqual(safe,await n('danger'));
  let old=-1;for(let elapsed=0;elapsed<ms;elapsed+=250){const p=await n('placed');assert.equal(await n('status'),0);if(p!==old){await moveTo(safe);old=p;}await advance(Math.min(250,ms-elapsed));}
  assert.equal(await n('status'),0);
 }
 return {value,n,wait,press,moveTo,drop,win,lose,late,advance};
}
