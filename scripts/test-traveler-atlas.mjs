import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const bundle=await build({stdin:{contents:"export * from './src/mini-games/pixel-rpg/world'; export * from './src/mini-games/pixel-rpg/campaign'; export * from './src/mini-games/pixel-rpg/atlasDesign'; export * from './src/mini-games/pixel-rpg/atlasNavigation'; export * from './src/mini-games/pixel-rpg/adventure'; export * from './src/mini-games/pixel-rpg/save'; export {TOWN_SHOPS} from './src/mini-games/pixel-rpg/towns'; export {resolveBattleVoice} from './src/mini-games/pixel-rpg/battleVoice';",resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm',define:{'import.meta.env':'{}'},logLevel:'silent'});
const m=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const {REGIONS,Tile,WORLD_ID}=m,w=m.area(WORLD_ID),ids=[WORLD_ID];
for(let r=0;r<REGIONS.length;r++)for(let s=0;s<REGIONS[r].sites.length;s++){
 for(let z=0;z<m.floors(r,s);z++)ids.push(m.mapId(r,s,z));
 if(REGIONS[r].sites[s].type==='town')for(const x of m.TOWN_SHOPS)ids.push(m.mapId(r,s)+'/'+x);
}
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const record=id=>{let a=m.area(id);return {id:a.id,region:a.region,name:a.name,place:a.place,climate:a.climate,width:a.width,height:a.height,start:a.start,tiles:Array.from(a.tiles),points:a.points.filter(p=>p.kind!=='vista'),furniture:a.furniture,houseGame:a.houseGame};};
assert.equal(ids.length,124);
assert.equal(digest(record(WORLD_ID)),'5b7737be1ab1347eedb904425ebe5fbd1f496f9d2f27700da534e4aee07f03b2');
assert.equal(digest(ids.map(id=>[id,digest(record(id))])),'1c03aa0247a0b40b81768b8de4e7e19b4a1be3edffc952089e526eae992a5fc2','all pre-change tiles/entrance IDs/positions/start/furniture are unchanged');
// The expected hashes were independently computed from the actual pre-change main 153b32a72ea6e1a99de03cf1aa459d51e128c7d9.
let sites=m.atlasSites();assert.equal(sites.length,35);assert.equal(new Set(sites.map(p=>p.shape)).size,35);
assert.equal(w.points.filter(l=>l.kind==='site').length,35);
const base=m.newAdventure('elementary-warrior',31,{encounters:'symbol',rate:'low',reduceFx:true});
assert(m.validAdventure(base));assert.deepEqual(m.nextWorldGoal(base),{region:0,site:0});
assert.deepEqual(m.nextWorldGoal({...base,flags:['met-0']}),{region:0,site:1});
for(let r=0;r<7;r++){
 assert.deepEqual(m.nextWorldGoal({...base,stage:r,flags:['met-0']}),{region:r,site:m.BOOK_SITES[r]});
 assert.deepEqual(m.nextWorldGoal({...base,stage:r,flags:['book-'+r]}),{region:r,site:4});
 assert.equal(m.atlasVisits(base,r).total,5);
 const b=m.chartBounds(r);
 for(const p of sites.filter(s=>s.region===r))assert(p.point.x>=b.left&&p.point.x<b.left+b.width&&p.point.y>=b.top&&p.point.y<b.top+b.height);
}
assert.equal(m.nextWorldGoal({...base,stage:7}),undefined);
const licenses=['foot','canoe','ship','submarine','airship','skyship'];
const stateAt=(region,at,vehicle='foot')=>({...base,stage:region,map:WORLD_ID,at,trail:[at],parent:[],licenses,vehicle,repellent:64,flags:['met-0','book-'+region]});
function walk(s,target,limit=20000){
 const queue=[s],seen=new Set([m.coordinate(s.at)+':'+s.vehicle]);
 for(let i=0;i<queue.length&&i<limit;i++){
  const a=queue[i];if(m.same(a.at,target))return a;
  for(const dir of Object.keys(m.OFFSETS)){
   const result=m.step(a,dir),b=result.state;
   if(result.effect||b.map!==a.map||m.same(a.at,b.at)&&b.vehicle===a.vehicle)continue;
   const key=m.coordinate(b.at)+':'+b.vehicle;
   if(seen.has(key))continue;seen.add(key);queue.push(b);
  }
 }
}
let routeCount=0,exits=0;
for(const {region,site,point,id,location} of sites){
 assert.deepEqual({x:point.x,y:point.y},m.sitePoint(region,site));assert.equal(m.area(id).id,id);
 assert.equal(m.area(id).place,location.type==='town'?'town':location.type==='wild'?'wild':'dungeon');
 const land=region===3&&site===4?false:true;
 assert.equal(m.canTravel(m.tileAt(w,point),'foot',true),land);
 if(region>0){const locked=stateAt(region-1,{x:point.x,y:point.y},region===3&&site===4?'submarine':'foot');assert.equal(m.interact(locked,m.currentLandmark(locked)).state.map,WORLD_ID);}
 if(site===4){const need={...stateAt(region,{x:point.x,y:point.y},region===3?'submarine':region>=4?REGIONS[region].required:'foot'),flags:['met-0']};assert.equal(m.interact(need,m.currentLandmark(need)).state.map,WORLD_ID);}
 if(region===3&&site===4){const wrong=stateAt(region,{x:point.x,y:point.y},'ship');assert.equal(m.interact(wrong,m.currentLandmark(wrong)).state.map,WORLD_ID);}
 const center={x:REGIONS[region].place[0],y:REGIONS[region].place[1]};
 let start=stateAt(region,center);
 if(region>=4){const boarded=m.mount(start,REGIONS[region].required);assert(m.isAir(boarded.state.vehicle));start=boarded.state;}
 if(region===3&&site===4){
  // Use an actual shore, board a licensed submarine and traverse the water.
  const shore=[];
  for(let y=0;y<w.height;y++)for(let x=0;x<w.width;x++){const p={x,y};if(m.regionAt(p)===region&&m.isShore(w,p)&&m.canTravel(m.tileAt(w,p),'foot',true))shore.push(p);}
  shore.sort((a,b)=>m.distance(a,point)-m.distance(b,point));
  let found;
  for(const p of shore.slice(0,25)){
   const reached=walk(start,p);if(!reached)continue;
   const boarded=m.mount(reached,'submarine').state;if(boarded.vehicle!=='submarine')continue;
   const candidate=walk(boarded,point);if(candidate?.vehicle==='submarine'){found=candidate;break;}
  }
  assert(found,'real shore/submarine route to the shrine');start=found;
 }
 const arrived=walk(start,point);assert(arrived,'actual legal route '+id);
 const l=m.currentLandmark(arrived);assert.equal(l?.id,point.id,'actual entrance tile '+id);
 const entered=m.interact(arrived,l);assert.equal(entered.state.map,id);assert.deepEqual(entered.state.at,m.area(id).start);
 assert.deepEqual(m.atlasPosition(entered.state),{x:point.x,y:point.y});routeCount++;
 const entrance=m.area(id).points.find(l=>l.kind==='exit');assert(entrance);
 const atExit=walk({...entered.state,repellent:64},{x:entrance.x,y:entrance.y});assert(atExit,'real return path '+id);
 assert.equal(m.currentLandmark(atExit)?.kind,'exit');
 const left=m.interact(atExit).state;
 assert.equal(left.map,WORLD_ID);assert.deepEqual(left.at,{x:point.x,y:point.y});assert.equal(left.vehicle,arrived.vehicle);exits++;
}
assert.equal(routeCount,35);assert.equal(exits,35);
const vistas=w.points.filter(p=>p.kind==='vista');
assert.deepEqual(vistas.map(p=>[p.variant,p.x,p.y]),[[0,14,15],[1,45,19],[2,74,17],[3,106,24],[4,75,57],[5,41,56],[6,106,70]]);
for(const l of vistas){
 const region=l.variant;
 assert.equal(m.atlasVista(base,region).seen,false);assert(m.canTravel(m.tileAt(w,l),'foot',true));
 assert(sites.every(p=>m.distance(p.point,l)>=3),'vista does not compete with entrances');
 const center={x:REGIONS[region].place[0],y:REGIONS[region].place[1]},arrive=walk(stateAt(region,center),l);assert(arrive);assert.equal(m.currentLandmark(arrive)?.id,l.id);
 const found=m.interact(arrive);assert.equal(found.message[0],m.VISTAS[region].line[0]);assert.equal(m.atlasVista(found.state,region).seen,true);
 assert.equal(found.state.gold,arrive.gold);assert.equal(found.state.stage,arrive.stage);assert.deepEqual(found.state.visits,arrive.visits);
 assert(m.validAdventure(found.state));assert.deepEqual(m.interact(found.state).state,found.state);
 assert.deepEqual(m.restoreAdventure(found.state),found.state);
}
const symbolState={...base,map:WORLD_ID,stage:7,steps:8,repellent:0};
for(let y=0;y<w.height;y++)for(let x=0;x<w.width;x++){
 const p={x,y},tile=m.tileAt(w,p),expected=![Tile.Path,Tile.Sand,Tile.Bridge].includes(tile)&&m.canTravel(tile,'foot',true)&&m.noise(x,y,m.regionAt(p))>.89&&!w.points.some(l=>l.kind==='site'&&m.distance(l,p)<2);
 assert.equal(m.worldSymbol(symbolState,p),expected,'unchanged encounter position '+x+','+y);
}
for(const id of ['elementary-warrior','elementary-librarian','elementary-dodgeball'])for(const action of ['attack','skill','ultimate','damage','heal','win','defeat'])assert.equal(m.resolveBattleVoice(id,action,()=>0),undefined);
const store=new Map(),storage={setItem:(k,v)=>store.set(k,v),getItem:k=>store.get(k)??null};
assert(m.writeSave(1,base,'manual',storage));assert.deepEqual(m.readSave(1,storage)[0].state,base);
console.log('PASS 124 baseline-identical layouts, all 35 real site routes and returns plus chapter/record/submarine gating, all 7 discoverable vistas, 10250 unchanged encounter locations, original save and elementary silence.');
