import assert from 'node:assert/strict';
export const washiKey='lab/pocket-washi-crease-courier';
export const washiSave='learning-rogue:washi-crease-courier:v1';
export const washiKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
export const washiFields='phase level pos fold stamp used reason score event serial steps guide untimed cap first second finish low mid high'.split(' ');
export function stepCell(p,d){return d===1?p%8?p-1:-1:d===2?p%8<7?p+1:-1:d===4?p>=8?p-8:-1:p<40?p+8:-1;}
export function seam(a,b){const p=Math.min(a,b);return Math.abs(a-b)===1?Math.floor(p/8)*7+p%8:42+p;}
export function edgeEnds(e){const p=e<42?Math.floor(e/7)*8+e%7:e-42;return [p,p+(e<42?1:8)];}
export function hasSeam(arr,e){return (arr[Math.floor(e/32)]>>>(e%32))&1;}
export function washiPlan(state,floor){
 const locked=[state.low,state.mid,state.high],seals=[state.first,state.second];
 const q=[{p:state.pos,n:state.stamp,route:[]}],seen=new Set();
 for(let i=0;i<q.length;i++){
  const {p,n,route}=q[i],key=p+':'+n;
  if(seen.has(key))continue;
  seen.add(key);if(p===state.finish&&n===2)return route;
  for(const d of [2,8,1,4]){
   const next=stepCell(p,d);
   if(!floor[next])continue;
   const e=seam(p,next);
   if(hasSeam(locked,e)||seals.slice(state.stamp,n).includes(e))continue;
   q.push({p:next,n,route:[...route,{d,fold:false}]});
   if(e===seals[n])q.push({p:next,n:n+1,route:[...route,{d,fold:true}]});
  }
 }
 throw Error('No physical path to complete both ordered stamps and exit: '+JSON.stringify(state));
}
export function washiDriver({host,hold,reach,advance}){
 const value=k=>host.getAttribute('data-washi-'+k);
 const n=async k=>Number(await value(k));
 const wait=(k,v)=>reach(async()=>await value(k)===String(v),'washi '+k+'='+v);
 const state=async()=>host.evaluate((el,keys)=>Object.fromEntries(keys.map(k=>[k,Number(el.getAttribute('data-washi-'+k))])),washiFields);
 const floor=async()=>String(await value('floor')).split('').map(Number);
 async function press(bit){
  const release=await hold(bit);await advance(50);await release();await advance(40);
 }
 async function play(){
  await wait('scene','field');const route=washiPlan(await state(),await floor());
  for(const {d,fold} of route){
   if(Boolean(await n('fold'))!==fold)await press(16);
   await press(d);
  }
  await wait('phase',1);assert.equal(await n('stamp'),2);return state();
 }
 async function exploitWrongSeal(){
  // Bypass seal 1 without creasing and show seal 2 fails if deliberately creased early.
  const occupied=await floor(),start=await state(),ends=edgeEnds(start.second),q=[{p:start.pos,ds:[]}],seen=new Set();
  for(let i=0;i<q.length;i++){
   const {p,ds}=q[i];if(seen.has(p))continue;seen.add(p);
   if(ends.includes(p)){
    for(const d of ds)await press(d);
    const into=[1,2,4,8].find(d=>ends.includes(stepCell(p,d)));
    await press(16);await press(into);await wait('phase',2);await wait('stamp',0);await wait('reason',1);return;
   }
   for(const d of [1,2,4,8])if(occupied[stepCell(p,d)])q.push({p:stepCell(p,d),ds:[...ds,d]});
  }
  throw Error('The wrong-order witness did not reach the second stamp');
 }
 return {value,n,wait,state,floor,press,play,wrongOrder:exploitWrongSeal};
}
// Starting at (0, 0), walk two reusable boundaries, arm the press, then
// cross stamp 1. Stay live; the second stamp and postbox are still visible.
export const washiThumbRecipe={id:washiKey,mode:'short',initialMs:90,shell:'.washi-crease-courier',
 ready:{attr:'data-washi-level',equals:'8'},
 input:[{keys:['ArrowRight'],ms:50,after:40},{keys:['ArrowRight'],ms:50,after:40},{keys:['z'],ms:50,after:40},{keys:['ArrowRight'],ms:50,after:50}],
 phase:{attr:'data-washi-phase',values:['0']},witness:{attr:'data-washi-stamp',values:['1']},
 evidence:'Actual first press creates wall between sheet cells; seal 2 remains and envelope is on other side.'};
