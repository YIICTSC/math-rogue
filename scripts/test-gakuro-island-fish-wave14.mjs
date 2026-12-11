import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';

const dir='./src/mini-games/gakuro-island/';
const modules=['engine','fishCatalog','islandChannel','islandPondEdit','fishing','museum','museumLayout','museumHabitatLayouts','museumHabitatMotion','islandFishWave14Cards','museumHabitatModels','islandItemModel3d'];
const bundle=await build({stdin:{contents:"export * from 'three';\n"+modules.map(id=>"export * from '"+dir+id+"';").join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const e=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'));
const ids=e.WAVE14_FISH_IDS;
assert.equal(new Set(e.FISH_IDS.filter(id=>!e.isWave15Fish(id)&&!e.isWave20Fish(id))).size,86);assert.equal(ids.length,8);
const start=e.createIsland({mode:'play',seed:'ribbon-river',name:'Island',playerName:'Test'},0);
const world=e.getIslandForState(start),door=e.islandFacilityDoor(world,'facility-museum');
const compare=(a,b)=>a.x===b.x&&a.z===b.z;
const bank={x:15,z:3},mouth={x:15,z:2};
assert.equal(e.getTile(world,mouth.x,mouth.z).terrain,'sea');
assert.equal(e.surveyFishingSpot({...start,position:bank}).habitat,'survey-estuary');
assert.deepEqual(e.surveyFishingSpot({...start,position:bank}),{...mouth,water:'sea',habitat:'survey-estuary'});
const clover=e.createIsland({mode:'play',seed:'clover-hill',name:'Island',playerName:'Test'},0);
assert.deepEqual(e.surveyFishingSpot({...clover,position:{x:12,z:1}}),{x:12,z:0,water:'sea',habitat:'survey-estuary'},
 'legacy coastline reaches the mixing zone through one real neighboring sea tile');
assert.equal(e.surveyFishingSpot({...start,position:{x:34,z:10}}),null,'ordinary sheltered ocean shallows are not a river mouth');
assert.equal(e.surveyFishingSpot({...start,position:{x:17,z:14}}),null,'connected river alone is not a river mouth');
assert.equal(e.surveyFishingSpot({...start,position:mouth}),null,'cast originates from legal land, not water');
assert.equal(e.surveyFishingSpot({...start,position:bank,bambooExpedition:{...start.bambooExpedition,active:true}}),null);
let added;
for(const t of world.tiles){
 if(!e.canWalk(world,t)||t.terrain!=='grass')continue;
 for(const [dx,dz] of [[0,-1],[1,0],[0,1],[-1,0]]){
  const cells=[-1,0,1].map(n=>({x:t.x+dx+n*dz,z:t.z+dz+n*dx}));
  const from={...start,position:{x:t.x,z:t.z},inventory:{...start.inventory,rod:1},energy:20};
  if(e.fishingSpot(from)||e.surveyFishingSpot(from))continue;
  const next=e.channelPreview(from,cells,'dig');
  if(next.code==='dug'){added={from,cells,next:next.state};break;}
 }
 if(added)break;
}
assert(added,'a new legal water channel can be created using the production construction reducer');
const {from,cells,next}=added;
const built=e.readIslandSave(e.writeIslandSave(next));
assert(built.customChannel&&built.customChannel.length===3,'real construction persists through save codec');
assert.equal(built.energy,from.energy-3);
const middle=e.surveyFishingSpot(built);assert(middle&&compare(middle,cells[1])&&middle.habitat==='survey-channel');
assert.equal(e.fishingSpot(built),null,'old action remains unchanged next to a built channel');
assert.equal(e.castLine(built,1000,.99,.15),null,'must explicitly opt into survey mode');
for(const state of [
 from,
 {...from,customChannel:cells.slice(1)}, // two tiles aren't a channel midsection
 {...from,customChannel:[cells[1],cells[1],cells[1]]},
 {...from,customChannel:[cells[0],cells[2],cells[1]]},
 {...from,customPonds:cells},
 {...built,position:cells[0]},
 {...built,position:{x:from.position.x+(cells[2].x-cells[1].x),z:from.position.z+(cells[2].z-cells[1].z)}},
]){
 assert.equal(e.surveyFishingSpot(state),null,'dry, pond, short, disconnected/duplicate or channel endpoint is not a valid survey spot');
 assert.equal(e.castLine(state,1000,.99,.2,'survey'),null);
}
const filled=e.channelPreview(built,built.customChannel,'fill');assert.equal(filled.code,'filled');
const fired=e.castLine(built,1000,.99,.15,'survey');assert(fired);
assert.equal(e.reelLine(filled.state,fired,fired.biteAt).code,'canceled','existing cast cannot survive removal of real survey habitat');
assert.equal(e.castLine({...built,inventory:{...built.inventory,rod:0}},1000,.9,.5,'survey'),null);

let cumulative=built;
const signatures=new Set();
const signature=(root,id)=>{
 root.updateMatrixWorld(true);
 const parts=[];let vertices=0;
 root.traverse(m=>{
  if(!m.isMesh)return;
  const a=m.geometry.getAttribute('position').array;
  assert(a.every(Number.isFinite));vertices+=a.length/3;
  parts.push([createHash('sha256').update(Buffer.from(a.buffer,a.byteOffset,a.byteLength)).digest('hex'),m.matrixWorld.toArray()]);
 });
 assert(vertices>600&&vertices<9500,id+': '+vertices);
 return JSON.stringify(parts);
};
for(const id of ids){
 const f=e.FISH_CATALOG[id],habitat=f.water==='river'?'survey-channel':'survey-estuary',pos=f.water==='river'?built.position:bank;
 let ready,cast;
 for(let clockMinutes=0;clockMinutes<360*1440;clockMinutes+=180){
  const s={...cumulative,position:pos,clockMinutes};
  const pool=e.fishInWater(f.water,e.getConditions(s),habitat);
  const index=pool.indexOf(id);if(index<0)continue;
  ready=s;cast=e.castLine(s,1000,.97,(index+.29)/pool.length,'survey');break;
 }
 assert(ready&&cast&&cast.fish===id,id+' genuinely catchable at an eligible habitat and time');
 assert.equal(e.reelLine(ready,cast,cast.biteAt-1).code,'early');
 const caught=e.reelLine(ready,cast,cast.biteAt);assert.equal(caught.code,'caught');assert.equal(caught.state.inventory[id],1);
 const d=e.donateHabitatSpecimen({...caught.state,position:door},'fish',id);
 assert.equal(d.code,'donated');assert.equal(d.state.inventory[id],0);
 cumulative=e.readIslandSave(e.writeIslandSave(d.state));assert.equal(cumulative.fishLog[id],1);assert.equal(cumulative.fishDonations[id],true);
 assert.notEqual(e.donateHabitatSpecimen(cumulative,'fish',id).code,'donated');
 const legacy=JSON.parse(e.writeIslandSave(cumulative));delete legacy.state.inventory[id];
 assert.equal(e.readIslandSave(JSON.stringify(legacy)).inventory[id],0);
 const card=e.FISH_WAVE14_OBSERVATIONS[id];assert.equal(card.length,2);
 for(const sentence of card){assert.equal(sentence.length,3);assert(sentence.every(s=>s.length>5));}
 const model=e.buildSmallSpecimen(id,'fish',f.color,g=>g,c=>new e.MeshBasicMaterial({color:c}));
 const size=new e.Box3().setFromObject(model.root).getSize(new e.Vector3());
 assert(size.toArray().every(x=>x>=.03&&x<=.57),id+': bounded fully 3D geometry '+size.toArray());
 const sig=signature(model.root,id);assert.equal(sig,signature(e.createIslandItemModel(id),id));
 assert(!signatures.has(sig),id+' must differ in actual geometry');signatures.add(sig);
}
for(const id of ids){assert.equal(cumulative.fishLog[id],1);assert.equal(cumulative.fishDonations[id],true);}
console.log('PASS 78 → 86: eight genuine 3D shapes, localized cards, actual constructed channel and natural estuary, catch → donation → save; malformed and ordinary habitats cannot survey.');

const stations=e.MUSEUM_ROOM_STATIONS.fish.filter(s=>!e.isSideFishBasin(s)&&!e.FISH_WAVE15_STATIONS.some(n=>n.id===s.id)),newStations=e.FISH_WAVE14_STATIONS,old=stations.filter(s=>!newStations.some(n=>n.id===s.id));
assert.equal(old.length,16);assert.equal(stations.length,18);
assert.deepEqual([...new Set(newStations.flatMap(s=>s.ids))].sort(),[...ids].sort());
const nearest=(a,p)=>a.filter(s=>e.museumStationFacesPlayer(s,p)).sort((a,b)=>e.museumDistance(a,p)-e.museumDistance(b,p))[0]?.id;
for(const [x,z] of [[2,6],[2.38,6],[5.62,6],[6,6],[2,5.17],[6,5.17],[3.23,5.1],[4.77,5.1],[1.98,5.05],[6.02,5.05],[2.36,1.1],[5.64,1.1],[2.67,5.84],[5.33,5.84]]){
 assert(e.museumCanStand({x,z},stations));assert.equal(nearest(stations,{x,z}),nearest(old,{x,z}),'previous display approach '+x+','+z);
}
for(let z=1.1;z<=6;z+=.025)assert(e.museumCanStand({x:4,z},stations),'center lane stays open');
for(const [z,left,right] of [[1.1,2.36,5.64],[3.21,2.95,5.05],[5.05,2.16,5.84],[6,2,6]])for(let x=left;x<=right;x+=.025)
 assert(e.museumCanStand({x,z},stations),'old lateral lane '+x+','+z);
const scan=(all)=>{
 const queue=[[80,120]],visited=new Set(['80,120']),selected=new Map();
 for(let i=0;i<queue.length;i++){
  const [x,z]=queue[i],p={x:x/20,z:z/20};
  const id=nearest(all,p),s=all.find(s=>s.id===id);
  if(s&&e.museumDistance(s,p)<1.64)selected.set(id,(selected.get(id)??0)+1);
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const nx=x+dx,nz=z+dz,key=nx+','+nz;
   if(!visited.has(key)&&e.museumCanStand({x:nx/20,z:nz/20},all)){visited.add(key);queue.push([nx,nz]);}
  }
 }
 return {visited,selected};
};
const prior=scan(old),current=scan(stations);
assert.deepEqual(current.visited,prior.visited,'rear cabinets must not consume one old walkable cell');
for(const station of old){
 const actual=current.selected.get(station.id);
 assert(actual>=4,station.id+' has a selectable approach');
 if(station.id==='freshwater'||station.id==='saltwater')assert(actual>=480,station.id+' retains an ample 1.2 square-unit selection area');
 else assert.equal(actual,prior.selected.get(station.id),station.id+' preserves the old all-donated selection area');
}
for(const station of newStations)assert(current.selected.get(station.id)>60,station.id+' has clear inward approach');
for(const [i,a] of stations.entries())for(const b of stations.slice(i+1))assert(Math.abs(a.x-b.x)>=1.49||Math.abs(a.z-b.z)>=.72,'tank glass must physically separate '+a.id+'/'+b.id);
for(const station of newStations)for(const [i,id] of station.ids.entries()){
 const sample=e.buildSmallSpecimen(id,'fish',e.FISH_CATALOG[id].color,g=>g,c=>new e.MeshBasicMaterial({color:c}));
 sample.root.scale.setScalar(e.AQUARIUM_FISH_SCALE);
 const move=e.habitatMove('fish',id);
 const {x,y,z}=e.habitatAnchor('fish',move,station.ids.length,i,id);
 const sweep=new e.Box3(),bounds=new e.Box3();
 for(let frame=-1;frame<=360;frame++){
  const p=e.habitatPose(move,frame/30,i,frame===-1);
  sample.root.position.set(x+p.dx,y+p.dy,z+p.dz);sample.root.rotation.y=p.yaw;
  if(sample.tail)sample.tail.rotation.y=p.tail;
  sweep.union(bounds.setFromObject(sample.root,true));
 }
 const label=id+': '+[...sweep.min.toArray(),...sweep.max.toArray()].map(n=>n.toFixed(4)).join(' ');
 assert(Math.max(-sweep.min.x,sweep.max.x)<.621,'width '+label);
 assert(Math.max(-sweep.min.z,sweep.max.z)<.265,'depth '+label);
 assert(sweep.min.y>=.344&&sweep.max.y<.834,'height '+label);
}
console.log('PASS all 18 displays accessible, all prior walkable cells preserved, 14 landing areas unchanged and two main tanks keep over 480 cells apiece; 2,896 transformed aquarium frames stay inside the glass.');

const oldPool=(water,{season,hour,weather},habitat)=>e.FISH_IDS.filter(id=>{
 const f=e.FISH_CATALOG[id];
 return !e.isWave14Fish(id)&&!e.isWave15Fish(id)&&!e.isWave20Fish(id)&&f.water===water&&e.isWave11Fish(id)===(habitat==='pond')&&e.isWave12Fish(id)===(habitat==='connected')&&e.isWave13Fish(id)===(habitat==='sheltered')&&
  {always:true,warm:['spring','summer'].includes(season),cold:['autumn','winter'].includes(season),day:hour>=6&&hour<18,night:hour<6||hour>=18,wet:weather==='rain'||weather==='snow'}[f.rule];
});
for(const season of ['spring','summer','autumn','winter'])for(const hour of [0,5,6,12,17,18,22])for(const weather of ['clear','cloudy','rain','snow','storm']){
 const c={season,hour,weather};
 for(const water of ['river','sea'])for(const habitat of ['natural','pond','connected','sheltered'])assert.deepEqual(e.fishInWater(water,c,habitat),oldPool(water,c,habitat));
}
let compared=0,oldBesideSurvey=0;
function compareOld(ready,map){
 const spot=e.fishingSpot(ready),conditions=e.getConditions(ready);
 for(const w of [.001,.50,.929,.93,.999])for(const r of [.001,.25,.50,.75,.999]){
  const actual=e.castLine(ready,1000,w,r);
  if(!spot){assert.equal(actual,null);continue;}
  const ordinary=oldPool(spot.water,conditions,spot.habitat);
  const bonus=w<.93?[]:e.connectedFishingWater(map,spot)?oldPool(spot.water,conditions,'connected'):
   e.shelteredFishingWater(map,spot)?oldPool(spot.water,conditions,'sheltered'):[];
  const pool=bonus.length?bonus:ordinary;
  assert.deepEqual(actual,{spot,from:{x:ready.position.x,z:ready.position.z},seed:ready.seed,fish:pool[Math.floor(r*pool.length)],
   biteAt:2400+Math.floor(w*1500),endsAt:4200+Math.floor(w*1500)});
  compared++;
  if(e.surveyFishingSpot(ready))oldBesideSurvey++;
 }
}
for(const seed of ['ribbon-river','asahi-coast','clover-hill']){
 const state=e.createIsland({mode:'play',seed,name:'Island',playerName:'Test'},0),map=e.getIslandForState(state);
 for(const t of map.tiles){
  if(!e.canWalk(map,t)||!e.fishingSpot({...state,position:t}))continue;
  for(const clockMinutes of [5*60,12*60,70*1440+12*60,210*1440+22*60])
   compareOld({...state,position:{x:t.x,z:t.z},clockMinutes,inventory:{...state.inventory,rod:1}},map);
 }
}
const pond=e.applyIslandPondEdit(from,cells[1],'dig');assert.equal(pond.code,'dug');
assert(!e.surveyFishingSpot(pond.state));assert(e.fishingSpot(pond.state)?.habitat==='pond');
compareOld(pond.state,e.getIslandForState(pond.state));compareOld(built,e.getIslandForState(built));
assert(compared>40000&&oldBesideSurvey>0);
console.log('PASS '+compared+' exact legacy natural/constructed-pond cast results, including '+oldBesideSurvey+' beside an available survey.');
