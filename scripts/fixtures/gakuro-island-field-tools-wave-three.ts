import {canStepIslandSurface,canWalk,createIsland,getIslandForState,ISLAND_SAVE_KEY,writeIslandSave,type IslandPoint} from '../../src/mini-games/gakuro-island/engine';
import {fossilSites} from '../../src/mini-games/gakuro-island/fossils';

const key=(p:IslandPoint)=>p.x+','+p.z;
const taxi=(a:IslandPoint,b:IslandPoint)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z);
const cardinal=[[1,0],[-1,0],[0,1],[0,-1]] as const;
/** One purpose-built save, with no tools pregranted. All later changes go through gameplay. */
export function seedFieldToolsWaveThreeBrowser(now:number,storage:Storage){
 const state=createIsland({seed:'ribbon-river',name:'六つの道具島',playerName:'旅人',avatar:'magic-minato',mode:'real'},now);
 const world=getIslandForState(state),hall=world.entities.find(e=>e.id==='hall');
 if(!hall)throw Error('No guide hall in fixture');
 const start=world.tiles.find(t=>canWalk(world,t)&&taxi(t,hall)===1);
 if(!start)throw Error('No workshop approach');
 state.position={x:start.x,z:start.z};
 state.energy=20;
 Object.assign(state.inventory,{wood:19,stone:11,shell:12});
 const fossils=fossilSites(state).filter(f=>f.available);
 const queue:IslandPoint[]=[state.position],visited=new Set([key(state.position)]);
 let target:typeof fossils[number]|undefined,approach:IslandPoint|undefined;
 for(let i=0;i<queue.length;i++){
  const point=queue[i],choices=fossils.filter(f=>taxi(f,point)===1);
  if(choices.length===1&&fossils.every(f=>f.id===choices[0].id||taxi(f,point)>1)){
   target=choices[0];approach=point;break;
  }
  for(const [dx,dz] of cardinal){
   const next={x:point.x+dx,z:point.z+dz},id=key(next);
   if(visited.has(id)||!canStepIslandSurface(state,point,next))continue;
   visited.add(id);queue.push(next);
  }
 }
 if(!target||!approach)throw Error('No unambiguous reachable fossil');
 storage.setItem(ISLAND_SAVE_KEY,writeIslandSave(state));
 storage.setItem('learning-rogue:gakuro-island:quality:v2','normal');
 return {
  target:{x:target.x,z:target.z},approach,id:target.id,
  bearing:target.z>approach.z?'南 1':target.z<approach.z?'北 1':target.x>approach.x?'東 1':'西 1',
  materials:{wood:state.inventory.wood,stone:state.inventory.stone,shell:state.inventory.shell},
 };
}
