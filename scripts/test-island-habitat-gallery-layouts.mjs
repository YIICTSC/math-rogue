import assert from 'node:assert/strict';
import {createServer} from 'vite';

const vite=await createServer({configFile:false,server:{middlewareMode:true,watch:null},appType:'custom'});
try{
 const root='/src/mini-games/gakuro-island/';
 const {HABITAT_EXPANDED_FLOORS}=await vite.ssrLoadModule(root+'museumHabitatFloorPlans.ts');
 const {MUSEUM_ROOM_STATIONS,museumStationFacesPlayer,museumObservationDistance,museumSideFishGuide,museumSideFishBasinReach,isSideFishBasin}=await vite.ssrLoadModule(root+'museumHabitatLayouts.ts');
 const catalogs={fish:(await vite.ssrLoadModule(root+'fishCatalog.ts')).FISH_IDS,insect:(await vite.ssrLoadModule(root+'insectCatalog.ts')).INSECT_IDS,sea:(await vite.ssrLoadModule(root+'seaCatalog.ts')).SEA_IDS};
 const expected={fish:22,insect:23,sea:12};
 const step=.05;
 for(const key of Object.keys(catalogs)){
  const floor=HABITAT_EXPANDED_FLOORS[key],cases=MUSEUM_ROOM_STATIONS[key];
  const allIds=cases.flatMap(s=>s.ids).sort();
  assert.equal(cases.length,expected[key],key+' retains the expected case count');
  assert.deepEqual(allIds,[...catalogs[key]].sort(),key+' retains every original specimen exactly once');
  assert(cases.every(s=>s.label.every(x=>x.length>0)));
  assert.deepEqual(floor.zones.flatMap(zone=>zone.stationIds).sort(),cases.map(s=>s.id).sort(),key+' has one and only one zone for each case');
  assert.equal(floor.zones.length,4);
  assert.deepEqual(floor.entry,{x:4,z:6});
  const bounds={minX:floor.left+.35,maxX:floor.left+floor.width-.35,minZ:floor.top+floor.northWalkInset,maxZ:6.65};
  const stand=p=>p.x>=bounds.minX&&p.x<=bounds.maxX&&p.z>=bounds.minZ&&p.z<=bounds.maxZ
   &&cases.every(s=>Math.abs(s.z-p.z)>=.64||Math.abs(s.x-p.x)>=s.span+.22);
  for(let z=bounds.minZ;z<=6;z+=step){
   for(let x=3.35;x<=4.65;x+=step)assert(stand({x,z}),key+' has unobstructed 1.30-wide main aisle at '+x+','+z);
  }
  for(let dz=-.20;dz<=.20;dz+=step){
   for(let x=bounds.minX;x<=bounds.maxX;x+=step)assert(stand({x,z:floor.crossAisle+dz}),key+' has continuous .40-wide cross aisle around z'+floor.crossAisle);
  }
  const keyFor=(x,z)=>x+','+z;
  const seen=new Set([keyFor(0,0)]),points=[{x:0,z:0}];
  for(let i=0;i<points.length;i++){
   const p=points[i];
   for(const [dx,dz] of [[1,0],[-1,0],[0,-1],[0,1]]){
    const x=p.x+dx,z=p.z+dz,key=keyFor(x,z);
    if(seen.has(key)||!stand({x:floor.entry.x+x*step,z:floor.entry.z+z*step}))continue;
    seen.add(key);points.push({x,z});
   }
  }
  const observed=new Set();
  for(const p of points){
   const point={x:floor.entry.x+p.x*step,z:floor.entry.z+p.z*step};
   let chosen,dist=1.64;
   for(const c of cases){
    if(!museumStationFacesPlayer(c,point))continue;
    const distance=museumObservationDistance(c,point);
    if(distance<=dist){dist=distance;chosen=c;}
   }
   if(chosen)observed.add(chosen.id);
   for(const c of cases)if(isSideFishBasin(c)&&museumSideFishBasinReach(c,point))observed.add(c.id);
  }
  for(const c of cases){
   assert(observed.has(c.id),key+' case '+c.id+' must be the actual accessible inspection target');
   assert(c.x-c.span>=floor.left&&c.x+c.span<=floor.left+floor.width
     &&c.z-.45>=floor.top&&c.z+.45<=floor.top+floor.depth,c.id+' remains entirely on the room floor');
   if(isSideFishBasin(c))assert(stand(museumSideFishGuide(c)),'Basin viewing marker is not inside an obstacle');
  }
  console.log('Habitat gallery geometry',key,JSON.stringify({cases:cases.length,specimens:allIds.length,reachable:observed.size,reachableGrid:points.length,mainAisle:1.30,crossWidth:.4,floor:[floor.width,floor.depth],bounds}));
 }
}finally{await vite.close();}
