import assert from 'node:assert/strict';
import {build} from 'esbuild';
const src=['engine','islandDistrictLayout','islandDistrictActions','islandObservatoryActions','islandBridgeTopology'];
const result=await build({stdin:{contents:src.map(f=>`export * from './src/mini-games/gakuro-island/${f}';`).join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64'));
const seeds=['ribbon-river','sunrise-mile','clover-shores',...Array.from({length:80},(_,i)=>'district-'+i)];
const pkey=p=>p.x+','+p.z;
const time=new Date(2026,11,5,11).valueOf();
const choose=(state,id,to,kind='move',from=m.districtDestination(state,id))=>m.districtChoice(state,kind,{id,from,to});
const round=s=>m.readIslandSave(m.writeIslandSave(s));
const initial=(seed,mode)=>{
 const s=m.createIsland({name:'Test Island',playerName:'Visitor',seed,mode},time);
 if(mode==='play')s.clockMinutes=11*60;
 const w=m.getIslandForState(s),hall=w.entities.find(e=>e.id==='hall');
 const reachable=m.bridgeReachable(w,w.spawn);
 s.position=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dz])=>({x:hall.x+dx,z:hall.z+dz})).find(p=>reachable.has(pkey(p)));
 s.coins=27;s.energy=11;
 return s;
};
function withoutLayout(s){const {districtLayout,...stay}=s;return stay;}
function verifyNatural(before,after,id,oldDoor,newDoor){
 const orig=m.getIslandForState(before),proposed=m.getIslandForState(after);
 assert.equal(orig.tiles,proposed.tiles);
 assert.equal(orig.width,proposed.width);
 assert.equal(orig.civicCauseway,proposed.civicCauseway);
 assert.notDeepEqual(oldDoor,newDoor);
 assert.equal(m.islandFacilityAt(orig,oldDoor),id);
 assert.equal(m.islandFacilityAt(proposed,oldDoor),undefined);
 assert.equal(m.islandFacilityAt(proposed,newDoor),id);
 assert.equal(m.canWalk(proposed,{x:newDoor.x,z:newDoor.z-1}),false);
 assert.equal(m.canWalk(proposed,{x:oldDoor.x,z:oldDoor.z-1}),true);
 for(const e of orig.entities.filter(e=>e.id!==id))assert.deepEqual(proposed.entities.find(f=>f.id===e.id),e);
 assert.deepEqual(m.islandHomeEntrance(proposed),m.islandHomeEntrance(orig));
 assert.deepEqual(m.islandFarmSoil(proposed),m.islandFarmSoil(orig));
 assert.deepEqual(withoutLayout(before),withoutLayout(after));
}
let total=0,combos=0;
const history=m.newDistrictHistory();
for(const seed of seeds){
 const s=initial(seed,seed==='sunrise-mile'?'real':'play');
 assert.equal(m.canOpenDistrict(s),true);
 assert.equal(round(s).districtLayout,undefined);
 for(const id of m.ISLAND_LEGACY_FACILITY_IDS)for(const to of m.ISLAND_DISTRICT_LOTS){
  const change=choose(s,id,to),a=m.prepareDistrictMove(s,history,change);
  assert.equal(a.code,'moved',seed+' '+id+' '+to);
  verifyNatural(s,a.next,id,a.oldDoor,a.newDoor);
  assert.deepEqual(a.route[0],m.getIslandForState(a.next).spawn);assert.deepEqual(a.route.at(-1),a.newDoor);
  assert(a.route.slice(1).every((point,i)=>m.canStepIslandSurface(a.next,a.route[i],point)));
  // Read back while standing at the *new* entrance, not only in the west.
  const read=round({...a.next,position:a.newDoor});
  assert.ok(read);assert.deepEqual(read.position,a.newDoor);assert.deepEqual(read.districtLayout,a.next.districtLayout);
  const oldBuilding={x:a.oldDoor.x,z:a.oldDoor.z-1};
  assert.deepEqual(round({...a.next,position:oldBuilding}).position,oldBuilding);
  assert.equal(m.prepareDistrictMove(a.next,a.history,change).code,'stale');
  const undone=m.prepareDistrictMove(a.next,a.history,m.districtChoice(a.next,'undo',change.step));
  assert.equal(undone.code,'undone');assert.deepEqual(undone.next.districtLayout,{version:1,revision:2,sites:{}});
  assert.deepEqual(round(undone.next).districtLayout,undone.next.districtLayout);
  const redone=m.prepareDistrictMove(undone.next,undone.history,m.districtChoice(undone.next,'redo',change.step));
  assert.equal(redone.code,'redone');assert.equal(redone.next.districtLayout.revision,3);
  assert.deepEqual(redone.newDoor,a.newDoor);
  total++;
 }
 let combined=s,h=history;
 for(let i=0;i<3;i++){
  const a=m.prepareDistrictMove(combined,h,choose(combined,m.ISLAND_FACILITY_IDS[i+4],m.ISLAND_DISTRICT_LOTS[i]));
  assert.equal(a.code,'moved');
  combined=a.next;h=a.history;
 }
 assert.equal(m.districtLayoutIssue(combined),null);
 assert.deepEqual(round(combined).districtLayout,combined.districtLayout);combos++;
 assert.equal(m.prepareDistrictMove(combined,h,choose(combined,'facility-library','harbor')).code,'occupied');
 assert.equal(m.prepareDistrictMove({...combined,position:{x:0,z:0}},h,choose(combined,'facility-library','harbor')).code,'unavailable');
}
const s=initial('ribbon-river','real'),world=m.getIslandForState(s),axis=world.civicCauseway.at(-1).z;
const body=m.districtLotOrigin('garden',world.width,axis),choice=choose(s,'facility-sky','garden');
assert.equal(m.prepareDistrictMove({...s,customPaths:{[pkey(body)]:'stone'}},history,choice).code,'occupied');
assert.equal(m.prepareDistrictMove({...s,customPonds:[body]},history,choice).code,'occupied');
assert.equal(m.prepareDistrictMove({...s,raisedTerrain:[body]},history,choice).code,'occupied');
const row=m.prepareDistrictMove(s,history,choice);
const sample=m.recordSkyPhase({...row.next,position:row.newDoor},{x:3,z:2},'new');
assert.equal(sample.code,'recorded');assert.deepEqual(round(sample.next).skyLedger.recorded,['new']);
assert.equal(m.recordSkyPhase({...row.next,position:row.oldDoor},{x:3,z:2},'new').code,'unavailable');
const bogus=JSON.parse(m.writeIslandSave(row.next));bogus.state.position=body;
assert.equal(m.readIslandSave(JSON.stringify(bogus)),null);
const legacy=JSON.parse(m.writeIslandSave(row.next));legacy.state.districtLayout.sites['facility-bank']='garden';
assert.equal(m.readIslandSave(JSON.stringify(legacy)),null);
assert.deepEqual(m.readIslandSaveWithBackup(JSON.stringify(legacy),m.writeIslandSave(s)),round(s));
// Save a paved path on the former cinema footprint; a safe reload should keep
// both the move and the edit, and undo must then refuse to overwrite the path.
const moveCinema=choose(s,'facility-cinema','garden');
const cinema=m.prepareDistrictMove(s,history,moveCinema);assert.equal(cinema.code,'moved');
const oldCinema={x:cinema.oldDoor.x,z:cinema.oldDoor.z-1},editedCinema={...cinema.next,customPaths:{[pkey(oldCinema)]:'brick'}};
const checked=round(editedCinema);assert.deepEqual(checked?.customPaths,editedCinema.customPaths);assert.deepEqual(checked?.districtLayout,editedCinema.districtLayout);
assert.equal(m.prepareDistrictMove(checked,cinema.history,m.districtChoice(checked,'undo',moveCinema.step)).code,'occupied');
assert(m.canOpenDistrict({...s,cinemaSite:'deferred'}),'An uninstalled venue does not disable the old planner');
assert.equal(m.prepareDistrictMove({...s,cinemaSite:'deferred'},history,choose(s,'facility-cinema','garden')).code,'unavailable');
console.log('PASS',total,'single moves and undo/redo +',combos,'three-lot combinations; save/reload, old/new real doors, edited tiles, stale revision, corrupt save recovery, room action.');
