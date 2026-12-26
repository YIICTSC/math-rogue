import assert from 'node:assert/strict';
export const fivePathId='yard/pocket-five-path-blockade';
export const fivePathSave='learning-rogue:five-path-blockade:v1';
export const fivePathKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'p'};
export const nav=[[0,1,0,2],[0,1,1,2],[0,4,1,3],[3,4,2,3],[3,4,2,4]];
export const pathTo=(from,to)=>{
 const queue=[[from,[]]],seen=new Set([from]);while(queue.length){const [at,path]=queue.shift();if(at===to)return path;
  nav[at].forEach((next,i)=>{if(!seen.has(next)){seen.add(next);queue.push([next,[...path,1<<i]]);}});}
 throw Error('unreachable LCD cursor '+from+' -> '+to);
};
const winBySeed=[0,2,1,1,3,2,3,3],loseBySeed=[2,0,2,0,2,3,4,2];
export const fiveThumbRecipe={id:fivePathId,shell:'.five-path-blockade',initialMs:90,
 ready:{attr:'data-five-scene',equals:'field'},phase:{attr:'data-five-phase',values:['0']},witness:{attr:'data-five-selected',values:['0']},
 evidence:'Actual stage-one screenshot: the upper-left diamond stone is selected along the live edge to vacant lower-left node. Two legal choices and both owners are visible; the blockade is not yet scored.',
 input:[{keys:['ArrowUp'],ms:55,after:55},{keys:['ArrowLeft'],ms:55,after:55},{keys:['z'],ms:55,after:55}]};
export function fivePathDriver({host,hold,reach,advance,tap}){
 const read=k=>host.getAttribute('data-five-'+k),n=async k=>Number(await read(k)??-99),want=(k,v)=>reach(async()=>await read(k)===String(v),k+'='+v);
 async function press(k){if(tap){await tap(k);return;}const release=await hold(k);try{await advance(76);}finally{await release();}}
 async function cursor(to){let at=await n('cursor');for(const k of pathTo(at,to)){at=nav[at][Math.log2(k)];await press(k);await want('cursor',at);}assert.equal(await n('cursor'),to);}
 async function choose(from){await cursor(from);await press(16);await want('selected',from);}
 async function doSlide(from){const hole=await n('hole'),before=await n('moves');if(await n('selected')!==from)await choose(from);await cursor(hole);await press(16);await reach(async()=>await n('moves')>before,'one legal piece slide');}
 async function cpu(){await reach(async()=>await n('turn')===1||await n('phase')>0,'CPU completes its legal turn');}
 async function win(){const stage=await n('stage');await doSlide(winBySeed[stage]);await want('phase',1);await want('reason',1);await want('legal',0);}
 async function lose(){const stage=await n('stage');await doSlide(loseBySeed[stage]);await cpu();await want('phase',2);await want('reason',1);await want('legal',0);}
 return {read,n,want,press,cursor,choose,slide:doSlide,cpu,win,lose};
}
