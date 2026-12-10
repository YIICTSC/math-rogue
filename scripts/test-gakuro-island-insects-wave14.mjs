import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const dir='./src/mini-games/gakuro-island/';
const modules=['engine','insectCatalog','insects','museum','museumLayout','museumSpecimenCards','museumHabitatLayouts','museumHabitatModels','museumHabitatMotion','islandOriginalInsectModels','islandItemModel3d'];
const result=await build({stdin:{contents:"export * from 'three';\n"+modules.map(id=>"export * from '"+dir+id+"';").join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const e=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'));
const ids=e.INSECT_WAVE_FOURTEEN_IDS;
assert.equal(ids.length,8);assert.equal(e.INSECT_IDS.filter(id=>!e.isWave15Insect(id)&&!e.isWave16Insect(id)&&!e.isWave17Insect(id)&&!e.isWave18Insect(id)).length,72);assert.equal(new Set(e.INSECT_IDS).size,e.INSECT_IDS.length);
const start=e.createIsland({mode:'play',seed:'ribbon-river',name:'Nature',playerName:'Test'},0);
const world=e.getIslandForState(start),door=e.islandFacilityDoor(world,'facility-museum');
assert(door,'real island museum doorway');
const meshSigs=new Set(),availability=new Map(),legacySigs=new Set();
const boundaries=[["islandWaterStrider","summer",8,12,"clear"],["islandWhirligig","autumn",13,17,"cloudy"],["islandCaddisLarva","spring",12,16,"rain"],["islandOrchidMantis","summer",13,17,"cloudy"],["islandDamselfly","spring",13,17,"clear"],["islandMantidfly","autumn",9,12,"clear"],["islandCottonyScale","autumn",11,15,"cloudy"],["islandDobsonfly","summer",20,24,"cloudy"]];
for(const [id,season,from,to,weather] of boundaries){
 const {habitat}=e.INSECTS[id],c={day:1,minute:0,season,hour:from,weather};
 assert(e.insectsFor(habitat,c).includes(id));
 for(const variant of [{...c,hour:from-1},{...c,hour:to%24},{...c,season:'winter'},{...c,weather:weather==='rain'?'clear':'rain'}])assert(!e.insectsFor(habitat,variant).includes(id));
 for(const wrong of ['rock','flower','tree'].filter(h=>h!==habitat))assert(!e.insectsFor(wrong,c).includes(id));
 assert([0,1,2].every(l=>e.insectSeasonHint(id,l)));
}
function signature(root){
 root.updateMatrixWorld(true);
 const box=new e.Box3().setFromObject(root),dims=box.getSize(new e.Vector3()).toArray();
 assert(!box.isEmpty()&&dims.every(x=>x>.028&&x<.6));
 let vertexes=0;const parts=[];
 root.traverse(m=>{
  if(!m.isMesh)return;
  const a=m.geometry.getAttribute('position').array;
  assert(a.every(Number.isFinite));vertexes+=a.length/3;
  parts.push([createHash('sha256').update(Buffer.from(a.buffer,a.byteOffset,a.byteLength)).digest('hex'),m.matrixWorld.toArray()]);
 });
 assert(vertexes>20&&vertexes<8000,'bounded real meshes');
 return JSON.stringify(parts);
}

for(const id of e.INSECT_IDS.filter(k=>!e.isWave14Insect(k)&&!e.isWave15Insect(k)&&!e.isWave16Insect(k)&&!e.isWave17Insect(k)&&!e.isWave18Insect(k))){
 const old=e.buildSmallSpecimen(id,'insect',e.INSECTS[id].color,g=>g,c=>new e.MeshBasicMaterial({color:c}));
 // Pure legacy geometry fingerprint; legacy test owns design-specific budgets.
 old.root.updateMatrixWorld(true);const parts=[];
 old.root.traverse(m=>{if(!m.isMesh)return;const a=m.geometry.getAttribute('position').array;parts.push([createHash('sha256').update(Buffer.from(a.buffer,a.byteOffset,a.byteLength)).digest('hex'),m.matrixWorld.toArray()]);});
 legacySigs.add(JSON.stringify(parts));
}
// Independently evaluate the previous exact picker with the four historical pools.
// Compare accessibility, winning site, residue and rank against the product path.
const sites=world.entities.filter(s=>['rock','flower','tree'].includes(s.kind));
function expected(state){
 const c=e.getConditions(state),p=state.position;let nearest;
 for(const site of sites){
  const distance=Math.abs(p.x-site.x)+Math.abs(p.z-site.z);
  if(distance>1||(nearest&&distance>=nearest.distance)||state.insectDays[site.id]===c.day)continue;
  const all=e.insectsFor(site.kind,c),old=all.filter(k=>!e.isWave9Insect(k)&&!e.isWave10Insect(k)&&!e.isWave11Insect(k)&&!e.isWave14Insect(k)&&!e.isWave15Insect(k)&&!e.isWave16Insect(k)&&!e.isWave17Insect(k)&&!e.isWave18Insect(k)),nine=all.filter(e.isWave9Insect),ten=all.filter(e.isWave10Insect),eleven=all.filter(e.isWave11Insect),fresh=all.filter(e.isWave14Insect);
  const beat=site.x*17+site.z*29+c.day,raw=site.x*31+site.z*53+c.day;
  const p9=nine.length>0&&(!old.length||(beat&3)===0);
  const p10=ten.length>0&&(!old.length&&!nine.length||!p9&&(beat&7)===2);
  const p11=eleven.length>0&&(!old.length&&!nine.length&&!ten.length||!p9&&!p10&&(beat&15)===6);
  const p14=fresh.length>0&&!p9&&!p10&&!p11&&(beat&15)===14;
  const pool=p14?fresh:p11?eleven:p10?ten:p9?nine:old;
  if(pool.length>0){const rank=p14?Math.floor(raw/16):p11?Math.floor(raw/16):p10?Math.floor(raw/8):p9?Math.floor(raw/4):raw;
   nearest={x:site.x,z:site.z,spotId:site.id,insect:pool[rank%pool.length],distance};
  }
 }
 return nearest??null;
}
let comparisons=0;
for(const site of sites){
 const point=[[-1,0],[1,0],[0,-1],[0,1],[0,0]].map(([dx,dz])=>({x:site.x+dx,z:site.z+dz})).find(p=>e.canWalk(world,p));
 if(!point)continue;
 for(let clockMinutes=0;clockMinutes<392*1440;clockMinutes+=60){
  const ready={...start,position:point,clockMinutes,inventory:{...start.inventory,net:1}};
  const spot=e.nearbyInsect(ready);
  if(spot&&(e.isWave15Insect(spot.insect)||e.isWave16Insect(spot.insect)||e.isWave17Insect(spot.insect)||e.isWave18Insect(spot.insect)))continue;
  assert.deepEqual(spot,expected(ready));comparisons++;
  if(spot&&!availability.has(spot.insect))availability.set(spot.insect,{ready,spot});
 }
}
assert(comparisons>10000);for(const id of e.INSECT_IDS.filter(id=>!e.isWave15Insect(id)&&!e.isWave16Insect(id)&&!e.isWave17Insect(id)&&!e.isWave18Insect(id)))assert(availability.has(id),id+' natural capture');
for(const id of ids){
 const entry=availability.get(id);assert(entry,id+' is reachable by normal nearby insect look-up at accessible terrain');
 const {ready,spot}=entry,def=e.INSECTS[id];
 assert.equal(start.inventory[id],0);
 assert.equal(e.catchInsect({...ready,inventory:{...ready.inventory,net:0}}).code,'need-net');
 assert.equal(e.catchInsect({...ready,inventory:{...ready.inventory,[id]:999}}).code,'full');
 const caught=e.catchInsect(ready);assert.equal(caught.code,'caught');assert.equal(caught.insect,id);
 assert.equal(caught.state.inventory[id],1);assert.equal(caught.state.insectLog[id],1);
 assert.equal(caught.state.insectDays[spot.spotId],e.getConditions(ready).day);
 assert.notEqual(e.nearbyInsect(caught.state)?.spotId,spot.spotId);
 const donated=e.donateHabitatSpecimen({...caught.state,position:door},'insect',id);
 assert.equal(donated.code,'donated');assert.equal(donated.state.inventory[id],0);assert.equal(donated.state.insectDonations[id],true);
 assert.equal(e.donateHabitatSpecimen(donated.state,'insect',id).code,'already-donated');
 const reopened=e.readIslandSave(e.writeIslandSave(donated.state));assert.equal(reopened.insectLog[id],1);assert.equal(reopened.insectDonations[id],true);
 assert(e.museumHabitatExhibits(reopened,'insect').some(exhibit=>exhibit.id===id&&exhibit.donated));
 const legacy=JSON.parse(e.writeIslandSave(donated.state));delete legacy.state.inventory[id];delete legacy.state.insectLog[id];delete legacy.state.insectDonations[id];
 const imported=e.readIslandSave(JSON.stringify(legacy));assert.equal(imported.inventory[id],0);assert.equal(imported.insectLog[id],undefined);assert.equal(imported.insectDonations[id],undefined);
 const card=e.specimenObservation(id);assert(card.detail.every(s=>s.length>10));assert(card.choices[card.correct].every(s=>s.length>5));
 const exhibition=e.buildSmallSpecimen(id,'insect',def.color,g=>g,c=>new e.MeshBasicMaterial({color:c}));
 assert.equal(exhibition.wings.length>0,def.winged);
 assert.equal(exhibition.wings.length,id==='islandDamselfly'||id==='islandDobsonfly'?4:def.winged?2:0);
 const preview=e.createIslandItemModel(id);
 const sig=signature(exhibition.root);
 assert.equal(signature(preview),sig,'Guide and museum share real model geometry');
 assert(!legacySigs.has(sig),id+' differs from all 64 previous meshes');
 assert(!meshSigs.has(sig),id+' differs in geometry, not just color');meshSigs.add(sig);
}

const stations=e.MUSEUM_ROOM_STATIONS.insect.filter(s=>!s.id.endsWith('-wave15')&&!s.id.endsWith('-wave16')&&!s.id.endsWith('-wave17')&&!s.id.endsWith('-wave18'));
const newCases=stations.filter(s=>s.id.endsWith('-wave14'));
assert.deepEqual(newCases.map(s=>[s.id,s.ids.length]),[['wetland-wave14',4],['adaptations-wave14',4]]);
assert.deepEqual(new Set(newCases.flatMap(s=>s.ids)),new Set(ids));
const oldCases=stations.filter(s=>!s.id.endsWith('-wave14'));assert.equal(oldCases.length,15);
assert.deepEqual(new Set(oldCases.flatMap(s=>s.ids)),new Set(e.INSECT_IDS.filter(k=>!e.isWave14Insect(k)&&!e.isWave15Insect(k)&&!e.isWave16Insect(k)&&!e.isWave17Insect(k)&&!e.isWave18Insect(k))));
assert(e.museumCanStand(e.MUSEUM_ENTRY,stations));
for(const step of [.1,.12,.14,.16]){
 const queue=[e.MUSEUM_ENTRY],seen=new Set(['4,6']),selected=new Map();
 for(const p of queue){
  const order=stations.map(s=>[s.id,e.museumDistance(s,p)]).sort((a,b)=>a[1]-b[1]);
  if(order[0][1]<=1.64)selected.set(order[0][0],Math.max(selected.get(order[0][0])??0,order[1][1]-order[0][1]));
  for(const [dx,dz] of [[step,0],[-step,0],[0,step],[0,-step]]){
   const n=e.museumStep(p,dx,dz,stations),k=Number(n.x.toFixed(2))+','+Number(n.z.toFixed(2));
   if(!seen.has(k)){seen.add(k);queue.push(n);}
  }
 }
 assert.equal(selected.size,17,'nearest-selectable at real movement two-axis step '+step);
 for(const s of newCases)assert(selected.get(s.id)>=1.1);
}
const paint=new e.MeshBasicMaterial();
// Real GLB bounds (X .827, Z .621); use the tighter old glass physical margin.
for(const s of newCases){
 for(const other of stations.filter(x=>x!==s))assert(Math.abs(s.x-other.x)>.827+.25||Math.abs(s.z-other.z)>.621+.25,s.id+' physical cabinet clearance from '+other.id);
 const boxes=s.ids.map((id,i)=>{
  const view=e.buildSmallSpecimen(id,'insect',e.INSECTS[id].color,g=>g,()=>paint);
  const move=e.habitatMove('insect',id),a=e.habitatAnchor('insect',move,s.ids.length,i,id);
  assert.equal(move,'still');view.root.position.set(a.x,a.y,a.z);view.root.scale.setScalar(e.insectCaseScale(s.ids.length,false));
  const b=new e.Box3().setFromObject(view.root,true);
  assert(b.min.x>-.333&&b.max.x<.333&&b.min.z>-.219&&b.max.z<.219&&b.min.y>=.421&&b.max.y<=.72,id+' contained by actual glass '+JSON.stringify(b));
  return b;
 });
 for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++)assert(!boxes[i].intersectsBox(boxes[j]),s.id+' physically keeps apart '+s.ids[i]+' and '+s.ids[j]);
}
console.log('PASS 72 naturally obtainable insects; 8 capture/donation/save/Three guide and museum parity; '+comparisons+' independent rarity/picker comparisons; 17 actual nearest-selectable stations incl. all old cases and valid physical clearances.');
