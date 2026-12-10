import assert from 'node:assert/strict';
import {createServer} from 'vite';
const loader=await createServer({configFile:false,appType:'custom',publicDir:false,logLevel:'error',
 optimizeDeps:{noDiscovery:true,entries:[]},server:{middlewareMode:true,hmr:false,watch:null}});
try{
 const base='/src/mini-games/gakuro-island/';
 const [e,h,f,m,r,v,harbor,nature,daily]=await Promise.all(['engine.ts','home.ts','islandFestivalEvents.ts','islandFestivalFurniture.ts','islandFestivalMusic.ts','islandFestivalField.ts','islandFestivalHarborRules.ts','islandFestivalNatureRules.ts','islandFestivalDailyRules.ts']
   .map(path=>loader.ssrLoadModule(base+path)));
 const now=new Date(2026,7,5,10,0).getTime();
 const world=e.createIsland({seed:'ribbon-river',name:'季節の島',playerName:'旅人',mode:'real'},now);
 assert.equal(f.FESTIVALS.length,43);
 assert.equal(new Set(f.FESTIVALS.map(e=>e.id)).size,43);
 for(let month=1;month<=12;month++)assert.equal(f.FESTIVALS.filter(x=>x.month===month).length,2);
 assert.equal(f.festivalDate(world).month,8);
 assert.equal(e.readIslandSave(e.writeIslandSave(world)).festivalJournal,undefined);
 const resident=await loader.ssrLoadModule(base+'islandResidentFestivals.ts');
 assert.equal(resident.RESIDENT_FESTIVALS.length,8);
 for(const event of resident.RESIDENT_FESTIVALS){
   const c={seed:world.seed,day:22,hour:event.hours[0],season:event.season,weather:'clear',weekday:event.week==='even'?2:3,canMeet:id=>id===event.host};
   const session=resident.residentFestivalSession(event,c);assert(session,event.id);
   assert.deepEqual(resident.residentFestivalSession(event,c),session);
   assert.equal(resident.residentFestivalSession(event,{...c,canMeet:()=>false}),undefined);
   assert.equal(resident.residentFestivalSession(event,{...c,season:event.season==='spring'?'summer':'spring'}),undefined);
   assert.equal(resident.residentFestivalSession(event,{...c,hour:event.hours[1]}),undefined);
   assert.equal(resident.residentFestivalSession(event,{...c,weekday:c.weekday-1}),undefined);
   assert.notEqual(resident.residentFestivalSession(event,{...c,day:c.day+7}).variant,session.variant);
   assert.equal(f.festivalIsLive(event,f.festivalDate(world)),false);
   const moves=f.festivalPattern(event,session.variant);
   assert.equal(f.scoreFestival(undefined,event.id,session.variant,[9]).code,'retry');
   const award=f.scoreFestival(undefined,event.id,session.variant,moves);
   assert.equal(award.code,'recorded');
   assert.deepEqual(e.readIslandSave(e.writeIslandSave({...world,festivalJournal:award.ledger})).festivalJournal,award.ledger);
   assert.equal(f.scoreFestival(award.ledger,event.id,session.variant,moves).code,'replayed');
   if(event.kind!=='order'){
     const patterns=Array.from({length:4},(_,mood)=>f.festivalPattern(event,22*4+mood).join(','));
     assert(new Set(patterns).size>=3,event.id);
   }
 }
 const selected=f.FESTIVALS.find(x=>x.id==='fireworks'),day=f.festivalDate(world).day;
 const correct=f.festivalPattern(selected,day);
 assert.equal(correct.length,5);
 assert.equal(f.scoreFestival(undefined,selected.id,day,[0]).code,'retry');
 const award=f.scoreFestival(undefined,selected.id,day,correct);
 assert.equal(award.code,'recorded');
 assert.equal(f.scoreFestival(award.ledger,selected.id,day,correct).code,'replayed');
 assert.deepEqual(f.parseFestivalLedger({version:1,stamps:['fireworks','unknown','fireworks'],wear:'sakura'}),award.ledger);
 const ribbon=f.parseFestivalLedger({...award.ledger,wear:'fireworks'});
 assert(!f.sameFestivalLedger(ribbon,award.ledger));
 assert.deepEqual(e.readIslandSave(e.writeIslandSave({...world,festivalJournal:ribbon})).festivalJournal,ribbon);
 const placed={...world,position:h.homeEntrance(world),inventory:{...world.inventory}};
 for(const id of m.FESTIVAL_FURNITURE_IDS)placed.inventory[id]=1;
 const session=h.enterHome(placed);assert(session);
 for(const [i,id] of m.FESTIVAL_FURNITURE_IDS.entries()){
   const x=i%4+1,z=Math.floor(i/4)+1;
   assert.equal(h.placeHomeFurniture(placed,session,id,session.position.x,session.position.z).code,'blocked-door');
   const put=h.placeHomeFurniture(placed,session,id,x,z);assert.equal(put.code,'placed');
   const turn=h.rotateHomeFurniture(put.state,session,x,z);assert.equal(turn.code,'rotated');
   const restored=e.readIslandSave(e.writeIslandSave(turn.state));
   assert.equal(h.homeFurnitureAt(restored,x,z)?.item,id);
   assert.equal(h.homeFurnitureAt(restored,x,z)?.rotation,1);
   assert.equal(restored.inventory[id],0);
   const removed=h.removeHomeFurniture(restored,session,x,z);assert.equal(removed.code,'removed');
   assert.equal(removed.state.inventory[id],1);
   let shapes=0;m.buildFestivalFurniture(id,()=>shapes++,()=>shapes++);assert(shapes>6);
 }
 for(const id of Object.keys(r.FESTIVAL_MUSIC)){
  const score=r.arrangeFestivalMusic(id);assert(score.duration>=17&&score.notes.length>=32);
  assert(score.notes.every(note=>Number.isFinite(note.at)&&note.length>0));
 }
 const visitBase={...world,clockMinutes:new Date(2026,7,4,10,0).getTime()/60000};
 const visit=v.festivalVisitor(visitBase,0);assert.equal(visit?.event,'traveling-merchant');
 assert.equal(v.nearbyFestivalVisitor({...visitBase,position:visit.actor},0)?.actor.name,'旅商人ハル');
 assert.equal(v.festivalVisitor({...visitBase,clockMinutes:visitBase.clockMinutes+8*60},0),undefined);
 for(const day of [0,1,2,3,4,99,20965]){
  const melon=harbor.melonChallenge(day),serve=[melon.answer,...Array(melon.visitors).fill(melon.perGuest)];
  assert.equal(melon.choices.includes(melon.answer),true);
  assert.equal(harbor.matchesHarborChallenge('watermelon',day,serve),true);
  assert.equal(harbor.matchesHarborChallenge('watermelon',day,[melon.answer,...serve.slice(1).map((n,i)=>i===0?n-1:n)]),false);
  assert.equal(harbor.matchesHarborChallenge('watermelon',day,[melon.answer,...serve.slice(1).map((n,i)=>i===0?n+1:n)]),false);
  const shells=harbor.shellChallenge(day);
  assert.equal(shells.cards.length,6);assert.equal(shells.matches.length,1);
  const decoy=shells.cards.find(c=>c.pattern===shells.targetPattern&&c.silhouette!==shells.targetSilhouette);
  assert.equal(harbor.matchesHarborChallenge('sea-opening',day,[decoy.slot]),false);
  assert.equal(harbor.matchesHarborChallenge('sea-opening',day,shells.matches),true);
  assert.equal(harbor.matchesHarborChallenge('sea-opening',day,[...shells.matches,...shells.matches]),false);
  const bite=harbor.fishingBite(day);
  assert.equal(harbor.matchesHarborChallenge('fishing',day,[bite-1]),false);
  const variants=[['watermelon',serve],['sea-opening',shells.matches],['fishing',[bite]]];
  for(const [id,answer] of variants){
   const first=f.scoreFestival(undefined,id,day,answer);
   assert.equal(first.code,'recorded');assert.equal(f.scoreFestival(first.ledger,id,day,answer).code,'replayed');
  }
 }
 assert.equal(m.festivalFurnitureFor('watermelon'),'festivalMelonStand');
 assert.equal(m.festivalFurnitureFor('sea-opening'),'festivalTideFrame');
 for(const day of [0,1,2,3,4,9,72,20965]){
  const beds=nature.springBeds(day);assert.equal(new Set(beds).size,3);
  assert.equal(nature.matchesNatureFestival('spring-flowers',day,[beds[0],beds[0],beds[2]]),false);
  const leaves=nature.autumnLeaves(day), order=nature.autumnOrder(day);
  assert.equal(leaves.length,4);assert.equal(new Set(order).size,4);
  assert.equal(nature.matchesNatureFestival('autumn',day,[order[0],order[2],order[1],order[3]]),false,'equal-size leaves still need color sorting');
  const snow=nature.snowTargets(day);assert.equal(snow.body,snow.head+2);
  assert.equal(nature.matchesNatureFestival('snow',day,[snow.head,snow.body]),false);
  for(const [id,moves] of [['spring-flowers',beds],['autumn',order],['snow',[snow.body,snow.head]]]){
   const first=f.scoreFestival(undefined,id,day,moves);
   assert.equal(first.code,'recorded');assert.equal(f.scoreFestival(first.ledger,id,day,moves).code,'replayed');
  }
 }
 assert.equal(m.festivalFurnitureFor('spring-flowers'),'festivalSpringPlanter');
 assert.equal(m.festivalFurnitureFor('snow'),'festivalSnowFriend');
 for(const day of [0,1,2,3,4,16,74,20965]){
  const way=daily.harborWay(day),proven=day%2?[12,13,14,10,6,5,1,2,3]:[12,13,14,15,11,7,6,2,3];
  const cases=[
   ['birthday',daily.birthdayGift(day)],['anniversary',daily.anniversaryAlbum(day)],
   ['traveling-merchant',daily.merchantShelf(day).solution],['wayfarer',proven],['clean-up',daily.cleanupKinds(day)],
   ['exercise',daily.exerciseMoves(day)],['ensemble',daily.ensembleScore(day)],
  ];
  assert(!daily.canStepWay(3,4,way.blocked),'rows must not wrap');
  assert(!daily.matchesDailyFestival('wayfarer',day,[12,3]),'no warp');
  assert(!daily.matchesDailyFestival('wayfarer',day,[...proven.slice(0,-1),proven.at(-2),3]),'no duplicating visits');
  for(const [id,moves] of cases){
   assert(daily.matchesDailyFestival(id,day,moves),id);
   assert(!daily.matchesDailyFestival(id,day,moves.slice(1)));
   const once=f.scoreFestival(undefined,id,day,moves);assert.equal(once.code,'recorded');
   assert.equal(f.scoreFestival(once.ledger,id,day,moves).code,'replayed');
  }
 }
 const birthday={...world,clockMinutes:new Date(2026,5,18,12).getTime()/60000};
 assert.equal(f.festivalDate(birthday).birthdayIndex,1);
 assert(f.festivalIsLive(f.FESTIVALS.find(e=>e.id==='birthday'),f.festivalDate(birthday)));
 assert.equal(f.festivalDate({...birthday,clockMinutes:birthday.clockMinutes+1440}).birthday,false);
 const anniversary={...world,clockMinutes:new Date(2027,7,5,12).getTime()/60000};
 assert(f.festivalDate(anniversary).anniversary);
 assert(!f.festivalDate(world).anniversary);
 assert.equal(m.festivalFurnitureFor('birthday'),'festivalBirthdayGift');
 assert.equal(m.festivalFurnitureFor('anniversary'),'festivalMemoryAlbum');
 console.log('PASS 43 events (35 original + 8 resident), one stamp, replay, four 8-bar scores, ten home furnishings and activity-specific summer and daily games, wear persistence, visitor schedule');
}finally{await loader.close();}
