const directions=[[0,-1],[1,0],[0,1],[-1,0]];
const key=({x,z})=>x+','+z;
export function terrainBridgeScenario(e,t,b,seed,time){
 const initial=e.createIsland({seed,name:'こもれび島',playerName:'ひなた',mode:'real',avatar:'magic-minato'},time);
 const world=e.getIslandForState(initial),h=t.createTerrainPlanHistory();
 for(const tile of world.tiles){
  if(tile.terrain!=='grass'&&tile.terrain!=='path')continue;
  const start={...initial,position:{x:tile.x,z:tile.z},energy:28,inventory:{...initial.inventory,wood:15,stone:12}};
  for(const option of b.getTerrainPlanBridges(start)){
   if(option.mode!=='bridge-place')continue;
   const footprint=new Set([option.start,...option.water,option.end].map(key));
   for(const [dx,dz] of directions){
    const point={x:tile.x+dx,z:tile.z+dz};
    if(footprint.has(key(point)))continue;
    const ops=[{kind:'path',point,style:'stone'},{kind:'bridge',mode:'bridge-place',start:option.start,end:option.end}];
    const result=t.stageTerrainPlan(start,h,ops);
    if(result.code==='ready')return {start,choice:option,ops,expected:result.state};
   }
  }
 }
 throw Error('No mixed bridge site for '+seed);
}
