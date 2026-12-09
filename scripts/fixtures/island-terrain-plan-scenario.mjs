export function constructionScenario(e,t,seed,time,water='pond',zone,facility){
 const fresh=e.createIsland({seed,mode:'real',name:'こもれび島',playerName:'ひなた',avatar:'magic-minato'},time),world=e.getIslandForState(fresh);
 const points=[[-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1]],dist=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z);
 const door=facility?e.islandFacilityDoor(world,facility):null;
 if(facility&&!door)throw Error('Unknown fixture facility: '+facility);
 const candidates=door?[...world.tiles].sort((a,b)=>dist(a,door)-dist(b,door)):world.tiles;
 for(const {x,z} of candidates){
  if(zone==='west'&&x>=world.width/2||zone==='cape'&&z<=world.height/2)continue;
  const position={x,z};
  if(world.tiles[z*world.width+x]?.terrain!=='grass'||!e.canWalk(world,position))continue;
  const s={...fresh,position,energy:24,inventory:{...fresh.inventory,stone:6,wood:8}},near=points.map(([a,b])=>({x:x+a,z:z+b}));
  for(const a of near.filter(p=>dist(p,position)===1)){
   const sets=water==='pond'?[[a]]:near.filter(p=>dist(p,a)===1).map(b=>[a,b]);
   for(const selected of sets){
    const op=selected.length===1?{kind:'pond',mode:'dig',point:a}:{kind:'channel',mode:'dig',cells:selected};
    if(t.stageTerrainPlan(s,t.createTerrainPlanHistory(),[op]).code!=='ready')continue;
    for(const b of near.filter(p=>selected.every(q=>Math.max(Math.abs(p.x-q.x),Math.abs(p.z-q.z))>1))){
     const ridge={kind:'highland',mode:'raise',point:b};
     if(t.stageTerrainPlan(s,t.createTerrainPlanHistory(),[op,ridge]).code!=='ready')continue;
     for(const c of near.filter(p=>dist(p,b)>0&&selected.every(q=>dist(q,p)>0))){
      const ops=[op,ridge,{kind:'path',point:c,style:'stone'}];
      const r=t.stageTerrainPlan(s,t.createTerrainPlanHistory(),ops);
      if(r.code==='ready'&&!zone)return {s,ops,expected:r.state};
      if(r.code!=='ready')continue;
      for(const f of near.filter(p=>dist(p,position)===1&&dist(p,c)===1&&dist(p,b)>0&&selected.every(q=>dist(q,p)>0))){
       const fixture={kind:'outdoor',mode:'place',point:f,fixture:'outdoor-bench'};
       const combined=t.stageTerrainPlan(s,t.createTerrainPlanHistory(),[...ops,fixture]);
       if(combined.code==='ready')return {s,ops:[...ops,fixture],expected:combined.state};
      }
     }
    }
   }
  }
 }
 throw Error('Could not find a safe mixed terrain fixture: '+seed+' '+water);
}

export function fixtureMoveScenario(e,t,seed,time){
 const fresh=e.createIsland({seed,mode:'real',name:'こもれび島',playerName:'ひなた',avatar:'magic-minato'},time),world=e.getIslandForState(fresh);
 const sides=[[-1,0],[0,-1],[1,0],[0,1]],history=t.createTerrainPlanHistory();
 for(const {x,z,terrain} of world.tiles){
  if(terrain!=='grass'||!e.canWalk(world,{x,z}))continue;
  const base={...fresh,position:{x,z},energy:24,inventory:{...fresh.inventory,wood:8,stone:8}};
  const near=sides.map(([dx,dz])=>({x:x+dx,z:z+dz}));
  for(const point of near){
   const placed=t.stageTerrainPlan(base,history,[{kind:'outdoor',mode:'place',point,fixture:'outdoor-lantern'}]);
   if(placed.code!=='ready')continue;
   const s={...placed.state,outdoorFixtures:[{...placed.state.outdoorFixtures[0],rotation:3,lit:true}]};
   for(const destination of near){
    if(point===destination)continue;
    const move={kind:'outdoor',mode:'move-fixture',point,destination};
    for(const at of near.filter(p=>p!==point&&p!==destination)){
     const path={kind:'path',style:'dirt',point:at},ops=[path,move];
     const preview=t.stageTerrainPlan(s,history,ops);
     if(preview.code==='ready')return {s,move,path,ops,expected:preview.state};
    }
   }
  }
 }
 throw Error('Could not find a safe outdoor fixture move: '+seed);
}
