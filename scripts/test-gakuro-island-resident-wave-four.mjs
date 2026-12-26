import assert from 'node:assert/strict';
import {renderIslandChibiProof,assertIslandTurns} from './fixtures/island-chibi-proof.mjs';
import {mkdtemp,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {build} from 'esbuild';

const dir=await mkdtemp(join(process.cwd(),'.island-resident-wave-four-')),entry=join(dir,'test.mjs');
try{
 const modules=['engine','islandResidentWaveFour','islandSceneModels','islandResidentProgression','friendship','friendshipCatalog',
  'residentErrands','residentErrandRecords','islandPondTopology','residentLifeDialogue','residentLifeContext','islandResidentVoice'];
 await build({stdin:{contents:modules.map(id=>`export * from './src/mini-games/gakuro-island/${id}';`).join('\n')+
  "\nexport * from './src/rpg/residentVoiceSynth';",resolveDir:process.cwd()},outfile:entry,bundle:true,format:'esm',platform:'node',packages:'external',
  plugins:[{name:'test-mixer',setup(b){b.onResolve({filter:/services\/audioService$/},()=>({path:'audio',namespace:'stub'}));
    b.onLoad({filter:/.*/,namespace:'stub'},()=>({contents:'export const audioService={};'}));}}]});
 const m=await import(entry),reopen=s=>m.readIslandSave(m.writeIslandSave(s));
 const ids=m.ISLAND_RESIDENT_WAVE_FOUR.map(n=>n.id);
 const olds=['komugi','yuzuha','mameta','shion','shizuku','natsume','kokage','azuki','takumi','mizuame','komore','chokora','sango','kinari','suzuna','tsumugi','akane','rakka','kirari','kohaku','tsubame','sumire'];
 assert.deepEqual(m.RESIDENT_IDS.slice(0,28),[...olds,...ids]);
 assert.equal(new Set(m.ISLAND_RESIDENT_WAVE_FOUR.map(n=>n.hours.join())).size,6);
 assert.equal(new Set(m.ISLAND_RESIDENT_WAVE_FOUR.map(n=>n.likes.join())).size,6);
 const make=seed=>m.createIslandWithFacilityPlan({seed,name:'島',playerName:'検査員',mode:'play'},0);
 const people=state=>m.getResidents(state).map(n=>n.id);
 const stages=[[0,6],[2,8],[4,10],[7,12],[11,14],[16,16],[22,18],[29,20],[37,22],[48,24],[60,26],[75,28]];
 let progress=make('ribbon-river');
 for(let plays=1;plays<=75;plays++){
  const previous=progress;
  progress=reopen(m.playIslandResidentDay(progress,plays*3));
  assert.equal(progress.residentProgression.playedDays,plays);
  assert.equal(m.playIslandResidentDay(progress,plays*3),progress);
  assert.equal(m.playIslandResidentDay(progress,plays*3-1),progress);
  assert.deepEqual(people(progress).slice(0,people(previous).length),people(previous));
  assert.deepEqual(people(progress),[...olds,...ids].slice(0,stages.filter(([day])=>day<=plays).at(-1)[1]));
  if(plays===47)for(const id of ids)assert.equal(m.residentErrand(progress,id),null);
 }
 const compatible=make('ribbon-river');
 const old=JSON.parse(m.writeIslandSave(compatible));delete old.state.residentProgression;
 old.state.friendships.sumire={points:4,lastTalkDay:1,lastGiftDay:0};
 let legacy=m.readIslandSave(JSON.stringify(old));
 assert.equal(m.residentFriendship(legacy,'sumire').points,4);
 assert(people(legacy).includes('sumire'));
 const moveLegacy=[[7,22],[12,24],[18,26],[25,28]];
 for(let n=1;n<=25;n++){
  legacy=reopen(m.playIslandResidentDay(legacy,300+n));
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
   assert.deepEqual(m.getResidents(resumed).filter(n=>olds.includes(n.id)),m.getResidents(before).filter(n=>olds.includes(n.id)));
   provedTerrain=true;break;
  }
 }
 assert(provedTerrain,'new route detours around a legally placed and reloaded pond; old routes unchanged');
 const spots=new Map(ids.map(id=>[id,new Set()]));
 for(const seed of ['ribbon-river','asahi','clover','wave-four-one','wave-four-two','wave-four-three']){
  let state=m.createIsland({seed,name:'島',playerName:'検査',mode:'play'},0),wv=m.getIslandForState(state);
  assert.deepEqual(m.getResidents(state,'all-routes').map(n=>n.id),olds,'old terrain footprint stays unchanged');
  for(const minute of [335,434,497,632,801,909,1118,1313])for(const over of [0,1440*50,1440*90]){
   for(const resident of m.getResidents({...state,clockMinutes:minute+over}).filter(r=>ids.includes(r.id))){
    assert(m.canWalk(wv,resident),resident.id+' stands on dry accessible ground');
    spots.get(resident.id).add(resident.x+','+resident.z);
   }
  }
  for(const npc of m.ISLAND_RESIDENT_WAVE_FOUR){
   assert.equal(m.islandWaveFourResidentName(npc.id,npc.name,1),npc.english);
   assert.equal(m.islandWaveFourSchedule(npc.morning,2),npc.schedule[2]);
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
  const factory=m.createIslandModelFactory(low),shapes=[];
  for(const npc of m.ISLAND_RESIDENT_WAVE_FOUR){
   const mesh=factory.actor(npc.kind,0);mesh.computeBoundingBox();
   const pos=mesh.getAttribute('position');
   assert(pos.count>500&&pos.count<25000,npc.id+' geometry budget');
   assert(mesh.boundingBox.max.y>.72&&mesh.boundingBox.min.y>=-.05);
   shapes.push(Array.from(pos.array));mesh.dispose();
  }
  for(let i=0;i<shapes.length;i++)for(let j=0;j<i;j++)assert.notDeepEqual(shapes[i],shapes[j]);
  factory.dispose();
 }
 for(const npc of m.ISLAND_RESIDENT_WAVE_FOUR){
  const state=m.createIsland({seed:'resident-context-regressions',name:'島',playerName:'検査',mode:'play'},0);
  const seen=new Set();let voice;
  for(let day=0;day<36;day++)for(const minute of [440,800,1100,1330]){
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
 console.log('PASS 6 original residents / 28 permanent roster: progression, old saves, location/schedules, six unique 3D shapes, gifts, voiced contextual errands and duplicate safety.');
}finally{await rm(dir,{recursive:true,force:true});}
