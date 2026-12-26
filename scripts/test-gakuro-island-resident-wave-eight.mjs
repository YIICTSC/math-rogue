import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {renderIslandChibiProof,assertIslandTurns} from './fixtures/island-chibi-proof.mjs';
import {mkdtemp,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {build} from 'esbuild';

const dir=await mkdtemp(join(process.cwd(),'.island-resident-wave-eight-')),entry=join(dir,'test.mjs');
try{
 const modules=['engine','islandResidentWaveEight','islandSceneModels','islandResidentProgression','friendship','friendshipCatalog',
  'residentErrands','residentErrandRecords','islandPondTopology','islandBridgeTopology','residentLifeDialogue','residentLifeContext','islandResidentVoice'];
 await build({stdin:{contents:modules.map(id=>`export * from './src/mini-games/gakuro-island/${id}';`).join('\n')+
  "\nexport * from './src/rpg/residentVoiceSynth';",resolveDir:process.cwd()},outfile:entry,bundle:true,format:'esm',platform:'node',packages:'external',
  plugins:[{name:'test-mixer',setup(b){b.onResolve({filter:/services\/audioService$/},()=>({path:'audio',namespace:'stub'}));
    b.onLoad({filter:/.*/,namespace:'stub'},()=>({contents:'export const audioService={};'}));}}]});
 const m=await import(entry),reopen=s=>m.readIslandSave(m.writeIslandSave(s));
 const ids=m.ISLAND_RESIDENT_WAVE_EIGHT.map(n=>n.id);
 const olds=['komugi','yuzuha','mameta','shion','shizuku','natsume','kokage','azuki','takumi','mizuame','komore','chokora','sango','kinari','suzuna','tsumugi','akane','rakka','kirari','kohaku','tsubame','sumire','hotaru','ito','kanata','wakaba','koyomi','tsugumi','iroha','uzune','minamo','ibuki','kasane','tsuzura','tsunogi','mashiro','ayame','kaede','oribe','miharu','nagiha','hirune','asabo','tomoru','chisato','fuuta','itsuha','kureha','naoru','makina','shigure','chidori'];
 assert.deepEqual(m.RESIDENT_IDS.slice(0,olds.length+ids.length),[...olds,...ids]);
 assert.equal(new Set(m.ISLAND_RESIDENT_WAVE_EIGHT.map(n=>n.hours.join())).size,8);
 assert.equal(new Set(m.ISLAND_RESIDENT_WAVE_EIGHT.map(n=>n.likes.join())).size,8);
 const make=seed=>m.createIslandWithFacilityPlan({seed,name:'島',playerName:'検査員',mode:'play'},0);
 const people=state=>m.getResidents(state).map(n=>n.id);
 const stages=[[0,6],[2,8],[4,10],[7,12],[11,14],[16,16],[22,18],[29,20],[37,22],[48,24],[60,26],[75,28],[90,30],[105,32],[123,34],[145,36],[170,38],[196,40],[224,42],[255,44],[283,46],[315,48],[350,50],[386,52],[405,54],[425,56],[445,58],[470,60]];
 let progress=make('ribbon-river');
 for(let plays=1;plays<=470;plays++){
  const previous=progress;
  progress=m.playIslandResidentDay(progress,plays*3);
  if(stages.some(([day])=>day===plays||day===plays+1))progress=reopen(progress);
  assert.equal(progress.residentProgression.playedDays,plays);
  assert.equal(m.playIslandResidentDay(progress,plays*3),progress);
  assert.equal(m.playIslandResidentDay(progress,plays*3-1),progress);
  assert.deepEqual(people(progress).slice(0,people(previous).length),people(previous));
  assert.deepEqual(people(progress),[...olds,...ids].slice(0,stages.filter(([day])=>day<=plays).at(-1)[1]));
  if(plays===404)for(const id of ids)assert.equal(m.residentErrand(progress,id),null);
 }
 const compatible=make('ribbon-river');
 const old=JSON.parse(m.writeIslandSave(compatible));delete old.state.residentProgression;
 old.state.friendships.chidori={points:4,lastTalkDay:1,lastGiftDay:0};
 let legacy=m.readIslandSave(JSON.stringify(old));
 assert.equal(m.residentFriendship(legacy,'chidori').points,4);
 assert(people(legacy).includes('chidori'));
 const moveLegacy=[[7,23],[12,25],[18,27],[25,29],[34,31],[44,33],[56,35],[70,37],[85,39],[102,41],[120,43],[142,45],[164,47],[187,49],[212,51],[240,52],[260,54],[280,56],[300,58],[325,60]];
 for(let n=1;n<=325;n++){
  legacy=m.playIslandResidentDay(legacy,300+n);
  if(moveLegacy.some(([at])=>at===n||at===n+1))legacy=reopen(legacy);
  if(moveLegacy.some(([at])=>at===n))assert.equal(people(legacy).length,moveLegacy.find(([at])=>at===n)[1]);
 }
 const testState=m.createIsland({seed:'ribbon-river',name:'池の島',playerName:'検査',mode:'play'},0);
 const testWorld=m.getIslandForState(testState);
 // Reuse the real pond editor to create a save that existed before the new
 // route acquired an occupant. The pond must survive and the NPC must detour.
 let provedTerrain=false;
 for(const time of [1050,420,570,730,850,1000,1130,1300,300]){
  if(provedTerrain)break;
  const before={...testState,clockMinutes:time};
  for(const actor of m.getResidents(before).filter(n=>ids.includes(n.id))){
   const player=[[1,0],[-1,0],[0,1],[0,-1]].map(([x,z])=>({x:actor.x+x,z:actor.z+z})).find(p=>m.canWalk(testWorld,p));
   if(!player)continue;
   const dug=m.editIslandPond({...before,position:player},[],{x:actor.x,z:actor.z},'dig');
   if(dug.code!=='dug')continue;
   const resumed=reopen({...before,position:player,customPonds:dug.ponds});
   assert.deepEqual(resumed.customPonds,dug.ponds);
   assert(!m.getResidents(resumed).some(n=>ids.includes(n.id)&&n.x===actor.x&&n.z===actor.z));
   assert.deepEqual(m.getResidents(resumed).slice(0,22),m.getResidents(before).slice(0,22),'reserved original routes untouched even when new paths replan');
   provedTerrain=true;break;
  }
 }
 assert(provedTerrain,'new route detours around a legally placed and reloaded pond; old routes unchanged');
 const spots=new Map(ids.map(id=>[id,new Set()]));
 for(const seed of ['ribbon-river','asahi','clover','wave-eight-one','wave-eight-two','wave-eight-three']){
  let state=m.createIsland({seed,name:'島',playerName:'検査',mode:'play'},0),wv=m.getIslandForState(state);
  assert.deepEqual(m.getResidents(state,'all-routes').map(n=>n.id),olds.slice(0,22),'old terrain footprint stays unchanged');
  for(const minute of [335,434,497,632,801,909,1118,1313])for(const over of [0,1440*50,1440*90]){
   for(const resident of m.getResidents({...state,clockMinutes:minute+over}).filter(r=>ids.includes(r.id))){
    assert(m.canWalk(wv,resident),resident.id+' stands on dry accessible ground');
    spots.get(resident.id).add(resident.x+','+resident.z);
   }
  }
  for(const npc of m.ISLAND_RESIDENT_WAVE_EIGHT){
   assert.equal(m.islandWaveEightResidentName(npc.id,npc.name,1),npc.english);
   assert.equal(m.islandWaveEightSchedule(npc.morning,2),npc.schedule[2]);
   let prepared={...state,clockMinutes:680,energy:50,inventory:{...state.inventory,[npc.likes[0]]:1}};
   const at=m.getResidents(prepared).find(r=>r.id===npc.id);
   prepared={...prepared,position:{x:at.x,z:at.z}};
   const talk=m.talkToResident(prepared,npc.id), gift=m.giveResidentGift(talk.state,npc.id,npc.likes[0]);
   assert.equal(talk.code,'talked');assert.equal(gift.code,'gifted');assert(gift.liked);
   const accepted=m.acceptResidentErrand(gift.state,npc.id);
   assert.equal(accepted.code,'accepted');
   const resumed=reopen(accepted.state);
   const claim=m.residentErrand(resumed,npc.id);
   assert.equal(claim.status,'accepted');
   assert.equal(claim.item,accepted.errand.item);assert.equal(claim.quantity,accepted.errand.quantity);
   assert.equal(m.acceptResidentErrand(resumed,npc.id).code,'already-accepted');
   const delivery=m.deliverResidentErrand({...resumed,inventory:{...resumed.inventory,[claim.item]:claim.quantity}},npc.id);
   assert.equal(delivery.code,'delivered');assert.equal(delivery.state.coins,resumed.coins+claim.coins);
   const saved=reopen(delivery.state);
   assert.equal(saved.inventory[claim.item],0);
   assert.equal(m.deliverResidentErrand(saved,npc.id).code,'already-completed');
   assert.equal(m.deliverResidentErrand(saved,npc.id).state,saved);
   assert.equal(m.residentFriendship(saved,npc.id).points,6);
  }
 }
 for(const [id,seen] of spots)assert(seen.size>8,id+' has multiple time/weather/terrain positions');
 for(const low of [false,true]){
  const factory=m.createIslandModelFactory(low),shapes=new Set();
  const signature=geometry=>{
   const hash=createHash('sha256');
   for(const key of ['position','color','normal']){
    const array=geometry.getAttribute(key).array;
    hash.update(Buffer.from(array.buffer,array.byteOffset,array.byteLength));
   }
   return hash.digest('hex');
  };
  for(const kind of new Set(m.getResidents(testState).slice(0,52).map(actor=>actor.kind))){
   const old=factory.actor(kind,0);shapes.add(signature(old));old.dispose();
  }
  for(const npc of m.ISLAND_RESIDENT_WAVE_EIGHT){
   const mesh=factory.actor(npc.kind,0);mesh.computeBoundingBox();
   const pos=mesh.getAttribute('position');
   assert(pos.count>500&&pos.count<25000,npc.id+' geometry budget');
   assert(mesh.boundingBox.max.y>.64&&mesh.boundingBox.min.y>=-.05);
   const modelSignature=signature(mesh);
   assert(!shapes.has(modelSignature),npc.id+' is neither an old resident model nor a reused new one');
   shapes.add(modelSignature);mesh.dispose();
  }
  factory.dispose();
 }
 for(const npc of m.ISLAND_RESIDENT_WAVE_EIGHT){
  const state=m.createIsland({seed:'resident-context-regressions',name:'島',playerName:'検査',mode:'play'},0);
  const seen=new Set();let voice;
  for(let day=0;day<90;day++)for(const minute of [440,800,1100,1330]){
   const snapshot={...state,clockMinutes:day*1440+minute};
   const context=m.residentLifeContext(snapshot.seed,npc.id,m.getConditions(snapshot));
   const offer=m.residentErrand(snapshot,npc.id);
   seen.add(offer.activity);
   if(offer.activity===npc.activity&&!voice){
    const base=m.islandResidentVoiceLine({id:npc.id,dialogue:npc.greet,life:{seed:snapshot.seed,context}});
    voice=m.islandResidentVoiceLine({id:npc.id,dialogue:npc.greet,life:{seed:snapshot.seed,context},activity:offer.activity});
    assert(voice.ja.length>base.ja.length);
    assert(voice.ja.endsWith(m.getResidentActivity(offer.activity).description[0]));
    assert.notEqual(base.reading,voice.reading);
    assert(!m.residentActivityVoiceLine('komugi',offer.activity),'old character never speaks the new personal errand');
    assert(m.residentVoiceMoras(voice.reading)?.length>1);assertIslandTurns(voice);
    assert.equal(voice.turns.length,base.turns.length+1);await renderIslandChibiProof(voice.profile,voice.turns.at(-1));
   }
  }
  assert(seen.size>3&&voice,npc.id+' personal and ordinary rotating activities');
 }
// Hashes captured from b1cd74b6 + the untouched Wave 6 and Wave 7 patches.
// Exact latest pre-change source and new source were independently compared
// for all resident route/text/gift/errand/friendship fields on six seeds. Voice
// profiles intentionally change, so real Chibi PCM is verified separately.
const expect={
 'ribbon-river':'0ddb00bf0997e72afe6dad6a918ae1673587b56e8cecde0cb2c61b3dda54e93a',
 'asahi':'c3e8c5ce4511cd2afe40ec877efbec9eb4a4b6b37e5e50546bd122645d07eb78',
 'clover':'f2f7083551998040de2a9bb68fe1fd02b5dd5ae1bdaf8c0eafd26b1e45bcb768',
 'neighbors-wave8':'e89f506db16250c7503b4e7f3959f8e0131d18d30692b97929b0b5316ccd1670',
};
const seeds=['ribbon-river','asahi','clover','neighbors-wave8'];
const sampledTimes=[90,349,387,428,503,583,650,693,726,774,853,1003,1078,1162,1206,1267,1320,1389];
for(const seed of seeds){
 const s=m.createIsland({seed,name:'島',playerName:'経路検査',mode:'play'},0);
 const map=m.getIslandForState(s),from=m.bridgeReachable(map,s.position);
 let ponds=[];
 for(const tile of map.tiles){
  if(tile.terrain!=='grass'||!from.has(tile.x+','+tile.z))continue;
  const bank=[[1,0],[-1,0],[0,1],[0,-1]].map(([x,z])=>({x:tile.x+x,z:tile.z+z})).find(p=>m.canWalk(map,p)&&from.has(p.x+','+p.z));
  if(!bank)continue;
  const res=m.editIslandPond({...s,position:bank},ponds,tile,'dig');
  if(res.code==='dug')ponds=res.ponds;
  if(ponds.length===2)break;
 }
 assert.equal(ponds.length,2);
 const data=[];
 for(const customPonds of [[],ponds])for(const day of [0,6,14,26,35])for(const minute of sampledTimes){
  const state={...s,customPonds,clockMinutes:day*1440+minute};
  const residents=m.getResidents(state).slice(0,52);
  for(const n of residents)assert.equal(m.ISLAND_RESIDENT_VOICES[n.id].kind,n.kind);
  data.push(residents.map(n=>[n.id,n.x,n.z,n.schedule,n.dialogue,
    m.RESIDENT_LIKES[n.id],m.residentErrand(state,n.id),m.residentFriendship(state,n.id)]));
 }
 const hash=createHash('sha256').update(JSON.stringify(data)).digest('hex');
 assert.equal(hash,expect[seed],seed+' preserves the 52 prior routes, text, gifts and errands (voice profiles tested separately) across existing pond terrain');
}

 console.log('PASS 8 original residents / 60 permanent roster: progression, old saves, location/schedules, eight unique 3D shapes, gifts, voiced contextual errands and duplicate safety.');
}finally{await rm(dir,{recursive:true,force:true});}
