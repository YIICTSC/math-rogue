import assert from 'node:assert/strict';
import {renderIslandChibiProof,assertIslandTurns} from './fixtures/island-chibi-proof.mjs';
import {build} from 'esbuild';
const directory='./src/mini-games/gakuro-island/';
const mods=['engine','friendship','residentLifeContext','residentDailyScenes','residentLifeDialogue','islandResidentVoice','residentDailyErrandCatalog','residentErrandRecords','residentErrands'];
const b=await build({stdin:{contents:mods.map(m=>"export * from '"+directory+m+"';").join('\n')+"\nexport * from './src/rpg/residentVoiceSynth';",resolveDir:process.cwd()},
 bundle:true,write:false,format:'esm',platform:'node',plugins:[{name:'disable-hardware-mixer',setup(spec){
  spec.onResolve({filter:/services\/audioService$/},()=>({path:'audio',namespace:'stub'}));
  spec.onLoad({filter:/.*/,namespace:'stub'},()=>({contents:'export const audioService={};'}));
 }}]});
const e=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const phonetics=/^[ぁ-ゖァ-ヺー。、？！\s]+$/u;
const seed='daily-scenes-voices-and-errands';
const roundtrip=s=>e.readIslandSave(e.writeIslandSave(s));
async function checkPcm(voice){
 assert(voice.ja&&voice.english&&voice.kana);
 assert.match(voice.kana,phonetics);
 assert.match(voice.reading,phonetics);
 const moras=e.residentVoiceMoras(voice.reading);assert(moras?.length>15);
 assertIslandTurns(voice);const {audio}=await renderIslandChibiProof(voice.profile,voice.turns.at(-1));
 return audio.length;
}
const distinct=new Set();
let sceneCount=0;
for(const [id,scenes] of Object.entries(e.RESIDENT_DAILY_SCENES))for(const {when,line} of scenes){
 const allowed={day:10,season:'summer',weather:'clear',time:'afternoon',mood:'curious',...when};
 let found;
 for(let day=8;day<20&&!found;day++){
  const context={...allowed,day};
  const pick=e.residentDailyScene(seed,id,context);
  if(pick===line)found=context;
 }
 assert(found,id+' every authored scene is selected when matching');
 const lineInfo=e.islandResidentLifeDialogue(seed,id,found);
 assert(lineInfo.ja.endsWith(line[0])&&lineInfo.kana.endsWith(line[1])&&lineInfo.english.endsWith(line[2]));
 assert.deepEqual(lineInfo,e.islandResidentLifeDialogue(seed,id,JSON.parse(JSON.stringify(found))));
 for(const [key,value] of Object.entries(when)){
  const alternatives={season:['spring','summer','autumn','winter'],weather:['clear','cloudy','rain','snow'],time:['morning','afternoon','evening','night'],mood:['bright','curious','quiet','tired']};
  assert.notEqual(e.residentDailyScene(seed,id,{...found,[key]:alternatives[key].find(x=>x!==value)}),line);
 }
 if(line[3])assert(lineInfo.reading.endsWith(line[3])&&lineInfo.kana.endsWith(line[1]));
 const voice=e.islandResidentVoiceLine({id,dialogue:'legacy caption',life:{seed,context:found}});
 assert.equal(voice.ja,lineInfo.ja);assert.equal(voice.profile,e.ISLAND_RESIDENT_VOICES[id]);
 await checkPcm(voice);distinct.add(line[0]);sceneCount++;
}
assert.equal(sceneCount,16);assert.equal(distinct.size,sceneCount);
assert.equal(e.islandResidentLifeDialogue(seed,'__proto__',{day:1,season:'spring',weather:'rain',time:'morning',mood:'bright'}),undefined);

const offers=new Map(),allowedIds=new Set(Object.keys(e.RESIDENT_DAILY_ERRANDS));
const subjects=['komugi','yuzuha','mameta','shion','shizuku','natsume'];
const near=(s,id)=>{
 const npc=e.getResidents(s).find(r=>r.id===id);
 return npc?{...s,position:{x:npc.x,z:npc.z}}:undefined;
};
for(let i=0;i<20&&offers.size<allowedIds.size;i++){
 const base=e.createIsland({seed:seed+'-'+i,mode:'play',name:'音の島',playerName:'旅人'},0);
 for(let day=0;day<28;day++)for(const hour of [7,10,13,15,18,20,22]){
  const s={...base,clockMinutes:day*1440+hour*60};
  const conditions=e.getConditions(s);
  for(const id of subjects){
   const offer=e.residentErrand(s,id);
   if(!allowedIds.has(offer?.activity)||offers.has(offer.activity))continue;
   const close=near(s,id);
   if(!close)continue;
   const context=e.residentLifeContext(s.seed,id,conditions);
   const def=e.RESIDENT_DAILY_ERRANDS[offer.activity];
   for(const [key,value] of Object.entries(def.when))assert.equal(context[key],value);
   const accept=e.acceptResidentErrand(close,id);
   if(accept.code!=='accepted')continue;
   offers.set(offer.activity,{close,context,offer,accept});
  }
 }
}
assert.equal(offers.size,12);
let deliveries=0;
for(const [activity,{close,context,offer,accept}] of offers){
 const id=offer.residentId,def=e.getResidentActivity(activity);
 assert.equal(offer.item,def.item);assert.equal(offer.quantity,def.quantity);assert.equal(offer.coins,def.coins);
 assert.equal(accept.state.energy,close.energy);
 assert.deepEqual(e.residentErrand(roundtrip(close),id),offer,'unaccepted snapshot stable across save');
 const before=e.islandResidentVoiceLine({id,dialogue:'legacy',life:{seed:close.seed,context}});
 const after=e.islandResidentVoiceLine({id,dialogue:'legacy',activity,life:{seed:close.seed,context}});
 assert(after.ja===before.ja+def.description[0]&&after.english.endsWith(def.description[1])&&after.kana.endsWith(def.description[2]));
 assert(after.reading.startsWith(before.reading)&&after.reading!==before.reading);
 assert.equal(after.turns.length,before.turns.length+1);assert.equal(after.turns.at(-1).ja,def.description[0]);
 await checkPcm(after);await checkPcm(before);
 assert.equal(e.residentActivityVoiceLine('unknown-resident',activity),undefined);
 const hour=e.getConditions(close).hour, sameDay=Math.floor(close.clockMinutes/1440)*1440;
 const changed=near(roundtrip({...accept.state,clockMinutes:sameDay+((hour+11)%24)*60}),id)??roundtrip(accept.state);
 assert.deepEqual(e.residentErrand(changed,id),{...offer,status:'accepted'},'offer frozen across clock, weather and save changes');
 const state={...changed,inventory:{...changed.inventory,[offer.item]:offer.quantity+1},energy:12};
 const result=e.deliverResidentErrand(state,id);
 assert.equal(result.code,'delivered');assert.equal(result.state.coins,state.coins+offer.coins);
 assert.equal(result.state.energy,11);assert.equal(result.state.inventory[offer.item],1);
 assert.equal(e.residentFriendship(result.state,id).points,2);
 const resumed=roundtrip(result.state);
 assert.deepEqual(e.residentErrand(resumed,id),{...offer,status:'completed'});
 assert.equal(e.deliverResidentErrand(resumed,id).code,'already-completed');
 deliveries++;
}
assert.equal(deliveries,12);
console.log('PASS 16 new context-specific resident lines and 12 normal voiced errand offers delivered/reloaded; real Chibi PCM/profile, fixed accepted offers, item/energy/coins and no duplicates');
