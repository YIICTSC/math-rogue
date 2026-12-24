import assert from 'node:assert/strict';
export const sprintId='yard/pocket-skybridge-sort-sprint',sprintSave='learning-rogue:skybridge-sort-sprint:v1';
export const sprintControls={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
export const sprintPlans=[
 [[1,2,4],[2,0,4],[1,1,3]],[[2,2,4],[0,0,3],[2,1,4]],[[0,2,4],[2,1,4],[1,0,3]],[[2,0,4],[1,2,3],[2,1,4]],
 [[1,0,4],[2,2,4],[0,1,3]],[[2,1,4],[0,2,3],[2,0,4]],[[0,0,3],[2,2,4],[1,1,4]],[[2,2,4],[1,0,3],[2,1,4]],
 [[1,0,3],[2,2,4]],
];
export const sprintThumbRecipe={id:sprintId,mode:'normal',language:'HIRAGANA',palette:'pocket',ready:'[data-sprint-scene="field"]',shell:'.skybridge-sort-sprint',phase:'data-sprint-phase',witness:{'data-sprint-stamps':'1','data-sprint-deck':'1','data-sprint-lane':'0','data-sprint-speed':'3','data-sprint-shields':'3'},evidence:'First parcel scanner truly accepted the right locomotive pace and route; moving bridge and live score are visible.'};
export function sprintDriver({host,hold,reach,advance}){
 const read=k=>host.getAttribute('data-sprint-'+k);
 const n=async k=>{const v=await read(k);assert.notEqual(v,null,k);return Number(v);};
 const want=(k,v)=>reach(async()=>await read(k)===String(v),'live skybridge '+k+'='+v);
 async function press(k){const up=await hold(k);try{await advance(42);}finally{await up();}await advance(36);}
 async function set(name,target,a,b){
  for(let i=0;i<8;i++){const cur=await n(name);if(cur===target)return;await press(cur<target?a:b);}
  throw Error('Could not set '+name+' to '+target+' from '+await n(name));
 }
 async function align(deck,lane,speed){
  if(!await n('speed'))await press(16);
  await set('deck',deck,4,8);await set('lane',lane,2,1);await set('speed',speed,16,32);
 }
 async function scan(stage,idx){const [d,l,v]=sprintPlans[stage][idx];await align(d,l,v);
   await reach(async()=>await n('stamps')===idx+1||await n('gcursor')>idx,'cross and pass parcel scanner '+idx);
   await want('stamps',idx+1);
 }
 async function finish(){await align(2,1,5);await reach(async()=>await n('phase')>0,'cross finish line');}
 async function solve(stage=8){for(let i=0;i<sprintPlans[stage].length;i++)await scan(stage,i);await finish();await want('phase',1);assert(await n('points')>=await n('quota'));}
 async function miss(){await align(2,1,5);await reach(async()=>await n('phase')>0,'missed tags route finishes');await want('phase',2);await want('stamps',0);}
 async function lowPace(){await align(0,0,1);const before=await n('points');await advance(870);assert(await n('points')<before);}
 return {read,n,want,press,align,scan,finish,solve,miss,lowPace};
}
