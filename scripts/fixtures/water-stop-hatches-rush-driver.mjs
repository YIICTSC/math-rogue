import assert from 'node:assert/strict';
export const hatchId='yard/pocket-water-stop-hatches';
export const hatchKey='water-stop-hatches';
export const hatchSave='learning-rogue:water-stop-hatches:v1';
export const hatchEvidence='The parked cart pumps both independently filling water tanks at the first stop. The flashing bay and two progress bars identify the actual running gameplay.';
const steps=[[-1,0,'ArrowLeft',1],[1,0,'ArrowRight',2],[0,-1,'ArrowUp',4],[0,1,'ArrowDown',8]];
export function hatchRoute(x,y,gx,gy,walls){
 const queue=[[x,y,[]]],seen=new Set([16*y+x]);
 for(let i=0;i<queue.length;i++){
  const [px,py,p]=queue[i];if(px===gx&&py===gy)return p;
  for(const [dx,dy,key,mask] of steps){
   const a=px+dx,b=py+dy,k=b*16+a;
   if(a<1||a>15||b<0||b>4||walls[b]&(1<<a)||seen.has(k))continue;
   seen.add(k);queue.push([a,b,[...p,{key,mask,x:a,y:b}]]);
  }
 }
 throw Error('No reachable displayed pump bay');
}
export function hatchDriver({host,hold,reach,advance,tapControl}){
 const v=k=>host.getAttribute('data-hatch-'+k);
 const n=async k=>{const t=await v(k);assert.notEqual(t,null,'live water hatch '+k);return Number(t);};
 const want=(k,value)=>reach(()=>v(k).then(s=>s===String(value)),'water hatch '+k+' = '+value);
 const ctrl={ArrowLeft:1,ArrowRight:2,ArrowUp:4,ArrowDown:8,z:16,x:32};
 const press=async key=>{
  if(tapControl){await tapControl(ctrl[key]);await advance(42);return;}
  const up=await hold(key);try{await advance(40);}finally{await up();}
 };
 const park=async()=>{
  const [x,y,gx,gy,...walls]=await Promise.all(['x','y','goalX','goalY','walls0','walls1','walls2','walls3','walls4'].map(n));
  for(const node of hatchRoute(x,y,gx,gy,walls)){await press(node.key);await want('x',node.x);await want('y',node.y);}
  await press('z');await want('docked',1);
 };
 const load=async()=>{await press('x');await want('filling',1);};
 const one=async before=>{const d=await n('done');await park();await load();await before?.();await want('done',d+1);};
 const solve=async before=>{const need=await n('need');for(let i=0;i<need;i++)await one(i===0?before:undefined);await want('phase',1);assert.equal(await n('done'),need);};
 const spill=async()=>{await load();await advance(205);assert.ok(await n('north')>0||await n('south')>0);await press('z');};
 return {n,want,press,park,load,one,solve,solveShort:solve,solveFirstFull:solve,spill};
}
