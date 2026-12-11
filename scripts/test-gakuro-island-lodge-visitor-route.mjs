import assert from 'node:assert/strict';
import {build} from 'esbuild';
const {outputFiles}=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-island/engine';
export * from './src/mini-games/gakuro-island/islandLodgePlacement';
export * from './src/mini-games/gakuro-island/islandLodgeConstruction';
export * from './src/mini-games/gakuro-island/islandLodgeVisitorRoute';
export * from './src/mini-games/gakuro-island/islandPondTopology';
export * from './src/mini-games/gakuro-island/islandOutdoorTopology';
export * from './src/mini-games/gakuro-island/islandHighlandRamp';
export * from './src/mini-games/gakuro-island/islandHighlandTopology';
export * from './src/mini-games/gakuro-island/islandLodgeGuests';
export * from './src/mini-games/gakuro-island/fossils';
export * from './src/mini-games/gakuro-island/islandSeasonalPickups';
`,resolveDir:process.cwd(),loader:'ts'},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
const key=p=>p.x+','+p.z,dist=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z);
const plan=m.planIslandLodgeVisitorRoute,sample=m.sampleIslandLodgeVisitorRoute,inspect=m.inspectIslandLodgeConstruction;
const seenGuests=new Set();
let active=0,unavailable=0,routes=0,hidden=0,edited=0,rotation=0;
for(const [i,seed] of ['clover-shores','ribbon-river','sunrise-mile',...Array.from({length:30},(_,i)=>'runtime-safety-'+i)].entries()){
 const mode=i%2?'real':'play',now=new Date(2026,11,3,12).getTime();
 const old=m.createIsland({mode,seed,name:'Test',playerName:'Traveler'},now);
 const offer=m.planIslandLodgePlacement(old);
 assert.equal(plan(old,inspect(old)),null);
 if(offer.code!=='placeable'){unavailable++;continue}
 const origin=offer.plan.origin,bookmarked={...old,lodgeBookmark:origin};
 assert.equal(plan(bookmarked,inspect(bookmarked)),null);
 const built=m.prepareIslandLodgeConstruction(bookmarked,{owner:old,expectedOrigin:origin}).state;
 const live=inspect(built);
 assert.equal(live.code,'active');active++;
 const {front,footprint,hallRoute}=live.plan;
 const entry={...built,position:front};
 assert.equal(inspect(entry).code,'active');
 assert(m.canStepIslandSurface(entry,hallRoute.at(-2),front,p=>m.lodgeConstructionZone(live,p)==='footprint'));
 assert.equal(plan({...built,position:footprint[0]},inspect({...built,position:footprint[0]})),null);
 assert.equal(plan({...built,bambooExpedition:{active:{}}},live),null);
 const malformed={...built,lodgeConstruction:{version:1,origin:{x:1,z:1}}};
 assert.equal(plan(malformed,live),null);
 const blocked={...built,customPaths:{...built.customPaths,[key(footprint[0])]:'dirt'}};
 assert.equal(plan(blocked,inspect(blocked)),null);
 const terrain=m.islandTerrainReservations(built);
 const hall=m.getIsland(seed).entities.find(e=>e.id==='hall');
 const byDay=new Map();
 for(let d=0;d<3;d++)for(const hour of [0,8,20]){
  const nowAt={...built,clockMinutes:built.clockMinutes+d*1440+hour*60};
  const before=JSON.stringify(nowAt);
  const result=plan(nowAt,live);
  assert.equal(JSON.stringify(nowAt),before);
  if(!result){hidden++;continue}
  routes++;seenGuests.add(result.guestId);
  assert.equal(result.guestId,m.dailyLodgeGuest(seed,m.getConditions(nowAt).day));
  const oldRoute=byDay.get(result.day);
  if(oldRoute)assert.deepEqual(result,oldRoute,'same-day measurements never reroute around changing resources');
  else byDay.set(result.day,result);
  assert.deepEqual(plan(m.readIslandSave(m.writeIslandSave(nowAt)),live),result);
  assert(result.points.length>=2&&result.points.length<=5);
  assert.equal(dist(result.points[0],front),1);
  assert(dist(result.points.at(-1),hall)<dist(result.points[0],hall));
  const excluded=new Set([...m.getResidents(nowAt),...m.fossilSites(nowAt),...m.getIslandSeasonalPickups(nowAt)].map(key));
  for(const [j,point] of result.points.entries()){
   assert.equal(m.lodgeConstructionZone(live,point),null);
   assert(!terrain.occupied.has(key(point))&&!excluded.has(key(point)));
   assert(!m.isIslandPondTile(nowAt,point)&&!m.isIslandOutdoorOccupied(nowAt,point)&&!m.isIslandHighlandTile(nowAt,point)&&!m.isIslandHighlandRampAccess(nowAt,point));
   assert(['grass','sand','plaza','path'].includes(m.getTile(terrain.walk,point.x,point.z).terrain));
   if(j)assert(m.canStepIslandSurface(nowAt,result.points[j-1],point));
  }
  const beginning=sample(result,0);
  assert.deepEqual(beginning.position,result.points[0]);
  assert.equal(beginning.moving,true);
  assert.equal(beginning.id,result.guestId);
  assert.equal(sample(result,0,result.points[0]),null,'hide near the player without moving them');
  const middle=sample(result,.2);
  assert.equal(Math.hypot(middle.position.x-beginning.position.x,middle.position.z-beginning.position.z).toFixed(2),'0.21');
  const end=(result.points.length-1)/1.05;
  assert.equal(sample(result,end+.2).moving,false);
  assert.deepEqual(sample(result,end+.2).position,result.points.at(-1));
  assert.equal(sample(result,end+.8).moving,true);
  assert.equal(sample(result,NaN),null);
  const other=result.points.at(-1);
  if(d===0&&hour===0){
   for(const overlay of [{customPonds:[other]},{raisedTerrain:[other]},{outdoorFixtures:[other]},{customPaths:{[key(other)]:'dirt'}}]){
    const mutated={...nowAt,...overlay},next=plan(mutated,inspect(mutated));
    assert(next===null||!next.points.some(p=>key(p)===key(other)));
    edited++;
   }
  }
 }
 if(new Set([...byDay.values()].map(r=>r.guestId)).size>=2)rotation++;
}
assert(active>=15&&unavailable>=1&&routes>=9&&seenGuests.size===3&&rotation>=1&&edited>=4);
console.log(`Lodge visitor routes: ${active} active sites, ${unavailable} unavailable, ${routes} routes, ${hidden} hidden snapshots, ${rotation} multi-guest seeds, ${edited} overlay exclusions`);
