import assert from 'node:assert/strict';
export const citySave='learning-rogue:microcity-campus-grid:v1';
export const cityKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
export function transform(i,v){let x=i%8,y=(i/8)|0;if(v&1)x=7-x;if(v&2)y=5-y;return y*8+x;}
export const basicPlan=[[18,0],[19,0],[10,2]];
export function fullPlan(stage){return [...basicPlan,...(stage>=3?[[25,1]]:[]),...(stage>=6?[[26,0],[34,0],[33,1],[42,2]]:[])];}
export function cityDriver({host,hold,advance,reach}){
 const value=k=>host.getAttribute('data-city-'+k),n=async k=>Number(await value(k)),wait=(k,v)=>reach(async()=>await value(k)===String(v),k+'='+v);
 const press=async bit=>{const release=await hold(bit);try{await advance(34)}finally{await release()}await advance(34)};
 async function moveTo(cell){for(let i=0;i<20&&await n('cursor')!==cell;i++){const a=await n('cursor'),bit=a%8<cell%8?2:a%8>cell%8?1:Math.floor(a/8)<Math.floor(cell/8)?8:4;await press(bit);}
  assert.equal(await n('cursor'),cell);}
 async function choose(tool){for(let i=0;i<9&&await n('tool')!==tool;i++)await press(32);assert.equal(await n('tool'),tool);}
 async function build(cell,tool,variant=0){await choose(tool);await moveTo(transform(cell,variant));const a=await n('actions');await press(16);await wait('actions',a+1);}
 async function plan(routes=basicPlan,variant=0){for(const [cell,tool] of routes)await build(cell,tool,variant);}
 async function year(){await choose(7);const y=await n('year');await press(16);await wait('year',y+1);}
 async function win(variant=0){await plan(basicPlan,variant);await year();await wait('status',1);}
 async function lose(){await year();await year();await wait('status',2);}
 return{value,n,wait,press,moveTo,choose,build,plan,year,win,lose,advance};
}
