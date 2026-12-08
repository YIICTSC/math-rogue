import {constructionScenario} from './island-terrain-plan-scenario.mjs';

const directions=[[0,-1],[1,0],[0,1],[-1,0]];
const dist=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z);
export function landmarkScenario(e,t,seed,time,kind,accessMode='stairs'){
 const h=t.createTerrainPlanHistory();
 if(kind==='water'){
  const {s,ops}=constructionScenario(e,t,seed,time,'channel');
  const channel=ops.find(op=>op.kind==='channel');
  const point=channel.cells.find(p=>dist(s.position,p)===1);
  const work=[...ops,{kind:'waterfall',point,mode:'fall-build'}];
  const r=t.stageTerrainPlan(s,h,work);
  if(r.code!=='ready')throw Error('Waterfall fixture failed: '+r.code);
  return {start:s,work,expected:r.state,point,channel:channel.cells};
 }
 const base=e.createIsland({seed,mode:'real',name:'こもれび島',playerName:'ひなた',avatar:'magic-minato'},time);
 const world=e.getIslandForState(base);
 const funded={...base,energy:25,inventory:{...base.inventory,wood:8,stone:8}};
 for(const top of world.tiles){
  if(top.terrain!=='grass')continue;
  for(const [dx,dz] of directions){
   const point={x:top.x-dx,z:top.z-dz},foot={x:point.x-dx,z:point.z-dz};
   if(e.getTile(world,point.x,point.z)?.terrain!=='grass'||e.getTile(world,foot.x,foot.z)?.terrain!=='grass')continue;
   const raised=t.stageTerrainPlan({...funded,position:point},h,[{kind:'highland',point:{x:top.x,z:top.z},mode:'raise'}]);
   if(raised.code!=='ready')continue;
   const start={...raised.state,position:foot};
   const access={kind:'access',point,mode:accessMode,uphill:{dx,dz}};
   if(t.stageTerrainPlan(start,h,[access]).code!=='ready')continue;
   for(const [sx,sz] of directions){
    const side={x:foot.x+sx,z:foot.z+sz};
    if(!dist(side,point))continue;
    const work=[{kind:'path',point:side,style:'wood'},access];
    const prep=t.stageTerrainPlan(start,h,work);
    if(prep.code==='ready')return {start,work,expected:prep.state,point,top:{x:top.x,z:top.z},uphill:{dx,dz}};
   }
  }
 }
 throw Error('No approach fixture for '+seed);
}
