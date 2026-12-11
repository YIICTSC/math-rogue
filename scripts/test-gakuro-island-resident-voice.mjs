import assert from 'node:assert/strict';
import {build} from 'esbuild';

const traces=[];
let enabled=true;
globalThis.__islandAudio={canPlayConversationVoice:()=>enabled,getVoiceVolume:()=>.62};
class Context {
 state='running';currentTime=0;destination={};
 resume(){return Promise.resolve();}
 createBuffer(_channels,length,rate){const data=new Float32Array(length);return {duration:length/rate,data,getChannelData:()=>data};}
 createBufferSource(){const source={
  connect(){},disconnect(){this.disconnected=true;},start(){this.started=true;},
  stop(){this.stopped=true;},
 };traces.push(source);return source;}
 createGain(){return {gain:{value:0,setTargetAtTime(){}},connect(){},disconnect(){}};}
}
globalThis.window={AudioContext:Context};
const compiled=await build({stdin:{contents:[
 'export * from "./src/mini-games/gakuro-island/islandResidentVoice";',
 'export * from "./src/mini-games/gakuro-island/residentDailyScenes";',
 'export * from "./src/mini-games/gakuro-island/residentSeasonalLines";',
 'export * from "./src/mini-games/gakuro-island/islandResidentWaveOne";',
 'export * from "./src/mini-games/gakuro-island/islandResidentWaveTwo";',
 'export * from "./src/mini-games/gakuro-island/islandResidentWaveThree";',
 'export * from "./src/mini-games/gakuro-island/islandResidentWaveFour";',
 'export * from "./src/mini-games/gakuro-island/islandResidentWaveFive";',
 'export * from "./src/mini-games/gakuro-island/islandResidentWaveSix";',
 'export * from "./src/mini-games/gakuro-island/islandResidentWaveSeven";',
 'export * from "./src/mini-games/gakuro-island/islandResidentWaveEight";',
 'export * from "./src/rpg/residentVoiceSynth";',
 'export * from "./src/rpg/conversationSpeech";',
 'export * from "./src/rpg/conversationVoice";',
 'export {VOICES as KOTOBA_PROFILES} from "./src/mini-games/kotoba-life/voice";',
].join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node',
 plugins:[{name:'test-mixer',setup(b){b.onResolve({filter:/services\/audioService$/},()=>({path:'audio',namespace:'stub'}));
  b.onLoad({filter:/.*/,namespace:'stub'},()=>({contents:'export const audioService=globalThis.__islandAudio;'}));}}]});
const api=await import('data:text/javascript;base64,'+Buffer.from(compiled.outputFiles[0].text).toString('base64'));
const phrases=[
 'おはよう！朝の花は香りがちがうんだ。',
 'こんど花を集めて、島の入り口に花束を飾りたいな。',
 '川の向こうにも道が続いてるよ。橋を渡ってみた？',
 'こもれび商店では、拾った材料を買い取ってくれるよ。',
 '木材と石は、島の案内所の工作に使えるんだ。',
 'おなかがすいたなあ。ひと休みしてから、また橋を見回るよ。',
 '貝がらは浜辺で見つかるよ。どれも少しずつ色がちがうんだ。',
 '海の風って、季節が変わるたび違うにおいがするね。',
 '今日もおつかれさま。明日も島で会おうね。',
 '雪のあとは島がふんわり静かになるね。',
 '雨音を聞くのも好き。今日はここでひと休み。',
 'そろそろ家に帰るところだよ。また明日、お話ししようね。',
 '秋の島には、あたたかい色がいっぱいだね。',
];
for(const dialogue of phrases){
 const result=api.islandResidentVoiceLine({id:'komugi',dialogue});
 assert(result?.english&&api.residentVoiceMoras(result.reading)?.length>1,dialogue);
}
const opener=api.islandResidentVoiceLine({id:'komugi',dialogue:phrases[0]});
assert.match(opener.kana,/はなは/);assert.match(opener.reading,/はなわ/);
assert.equal(api.islandResidentVoiceLine({id:'unknown',dialogue:phrases[0]}),undefined);
assert.equal(api.islandResidentVoiceLine({id:'komugi',dialogue:'未収録の台詞。'}),undefined);
const profiles=Object.entries(api.ISLAND_RESIDENT_VOICES);
assert.equal(profiles.length,4+api.ISLAND_RESIDENT_WAVE_ONE.length+api.ISLAND_RESIDENT_WAVE_TWO.length+api.ISLAND_RESIDENT_WAVE_THREE.length+api.ISLAND_RESIDENT_WAVE_FOUR.length+api.ISLAND_RESIDENT_WAVE_FIVE.length+api.ISLAND_RESIDENT_WAVE_SIX.length+api.ISLAND_RESIDENT_WAVE_SEVEN.length+api.ISLAND_RESIDENT_WAVE_EIGHT.length);
for(const npc of [...api.ISLAND_RESIDENT_WAVE_ONE,...api.ISLAND_RESIDENT_WAVE_TWO,...api.ISLAND_RESIDENT_WAVE_THREE,...api.ISLAND_RESIDENT_WAVE_FOUR,...api.ISLAND_RESIDENT_WAVE_FIVE,...api.ISLAND_RESIDENT_WAVE_SIX,...api.ISLAND_RESIDENT_WAVE_SEVEN,...api.ISLAND_RESIDENT_WAVE_EIGHT])for(const dialogue of [npc.greet,npc.chat]){
 const line=api.islandResidentVoiceLine({id:npc.id,dialogue});
 assert(line?.english&&api.residentVoiceMoras(line.reading)?.length>1,dialogue);
}
assert.equal(new Set(profiles.map(([,v])=>v.pitch)).size,profiles.length);
assert.equal(new Set(profiles.map(([,v])=>v.timbre)).size,4);
assert.equal(new Set(profiles.map(([,v])=>v.rate)).size,profiles.length);
const moras=api.residentVoiceMoras('こんにちは、げんき？');
const samples=profiles.map(([,v])=>api.renderResidentVoice(moras,v));
for(let i=0;i<samples.length;i++){
 assert(samples[i].every(v=>Number.isFinite(v)&&Math.abs(v)<=.85));
 assert(samples[i].some(v=>Math.abs(v)>.1));
 assert.deepEqual(samples[i],api.renderResidentVoice(moras,profiles[i][1]));
 for(let j=0;j<i;j++)assert.notDeepEqual(samples[i].slice(1000,2200),samples[j].slice(1000,2200));
}
const a=new AbortController(),b=new AbortController();
const first=api.speakIslandResident({id:'komugi',dialogue:phrases[0]},a.signal);
assert(traces[0].started&&traces[0].buffer.duration>.5);
const second=api.speakIslandResident({id:'yuzuha',dialogue:phrases[2]},b.signal);
assert.equal(await first,false);assert(traces[0].stopped&&traces[1].started);
a.abort();
assert(!traces[1].stopped,'abort of a previous caller must not stop the new speaker');
b.abort();
assert.equal(await second,false);assert(traces[1].stopped&&traces[1].disconnected);
assert.equal(await api.speakIslandResident({id:'yuzuha',dialogue:phrases[2]},b.signal),false);
enabled=false;
assert.equal(await api.speakIslandResident({id:'komugi',dialogue:phrases[0]},new AbortController().signal),false);
enabled=true;
assert.equal(await api.speakAuthoredConversation('unknown',profiles[0][1],new AbortController().signal),false);
const kotoba=api.speakConversation('こんにちは',api.KOTOBA_PROFILES.mugi,'JAPANESE');
assert(traces[2].started);traces[2].onended();assert.equal(await kotoba,true);
console.log('PASS: 125 authored kana lines, deterministic distinct profiles and PCM for sixty residents, overlap replacement, owner Abort, mute, no fallback, Kotoba original playback preserved');

const contextual=Object.entries(api.RESIDENT_EARLY_NEIGHBOR_SCENES);
assert.equal(contextual.length,8);
assert.equal(Object.keys(api.RESIDENT_DAILY_SCENES).length,8);
assert.equal(profiles.length,60);
const baselineContext={day:8,season:'spring',weather:'clear',time:'morning',mood:'curious'};
const allNewPhrases=new Set();
for(const [id,scenes] of contextual){
 assert.equal(scenes.length,2);
 for(const {when,line} of scenes){
  const context={...baselineContext,...when};
  const life={seed:'ribbon-river',context};
  const speaker={id,dialogue:'',life};
  assert.deepEqual(api.residentDailyScene(life.seed,id,context),line);
  const voiced=api.islandResidentVoiceLine(speaker);
  assert(voiced.ja.endsWith(line[0]));
  assert(voiced.kana.endsWith(line[1]));
  assert(voiced.english.endsWith(line[2]));
  assert(voiced.reading.endsWith(line[3]));
  assert.equal(voiced.profile,api.ISLAND_RESIDENT_VOICES[id]);
  assert.deepEqual(api.islandResidentVoiceLine(speaker),voiced);
  const samples=api.renderResidentVoice(api.residentVoiceMoras(voiced.reading),voiced.profile);
  assert(samples.some(v=>Math.abs(v)>.05)&&samples.every(Number.isFinite));
  const alternate={season:'summer',weather:'snow',time:'afternoon',mood:'tired'};
  for(const field of Object.keys(when)){
   const fallback={...context,[field]:context[field]===alternate[field]?baselineContext[field]:alternate[field]};
   assert.notDeepEqual(api.residentDailyScene(life.seed,id,fallback),line,'one unmatched condition must remove the special line');
  }
  assert(!allNewPhrases.has(line[0]));allNewPhrases.add(line[0]);
 }
}
assert.equal(allNewPhrases.size,16);
assert.equal(api.residentDailyScene('ribbon-river','unknown',baselineContext),undefined);
assert.match(api.residentDailyScene('ribbon-river','komugi',baselineContext)[0],/朝露/);
console.log('PASS: 16 distinct scenes for eight early neighbors, condition-level fallback, unchanged old morning scene/60 profiles, deterministic three captions and matching finite PCM');

const established=Object.entries(api.RESIDENT_ESTABLISHED_NEIGHBOR_SCENES), authored=new Set();
const ranges={season:['spring','summer','autumn','winter'],weather:['clear','cloudy','rain','snow'],
 time:['morning','afternoon','evening','night'],mood:['bright','curious','quiet','tired']};
assert.equal(established.length,8);
for(const [id,scenes] of established){
 assert(!Object.hasOwn(api.RESIDENT_DAILY_SCENES,id)&&!Object.hasOwn(api.RESIDENT_EARLY_NEIGHBOR_SCENES,id));
 assert.equal(scenes.length,2);
 for(const {when,line} of scenes){
  const context={...baselineContext,...when},life={seed:'ribbon-river',context},speaker={id,dialogue:'',life};
  assert.deepEqual(api.residentDailyScene(life.seed,id,context),line);
  const voiced=api.islandResidentVoiceLine(speaker);
  assert(voiced.ja.endsWith(line[0])&&voiced.kana.endsWith(line[1])&&voiced.english.endsWith(line[2])&&voiced.reading.endsWith(line[3]));
  assert.equal(voiced.profile,api.ISLAND_RESIDENT_VOICES[id]);
  assert.deepEqual(api.islandResidentVoiceLine(speaker),voiced);
  const pcm=api.renderResidentVoice(api.residentVoiceMoras(voiced.reading),voiced.profile);
  assert(pcm.some(v=>Math.abs(v)>.05)&&pcm.every(Number.isFinite));
  for(const key of Object.keys(when)){
   const mismatch={...context,[key]:ranges[key].find(value=>value!==when[key])};
   assert.notDeepEqual(api.residentDailyScene(life.seed,id,mismatch),line);
  }
  assert(!authored.has(line[0])&&!allNewPhrases.has(line[0]));authored.add(line[0]);
 }
}
assert.equal(authored.size,16);
console.log('PASS: 16 new scenes for eight neighbors from days 22–48, preserving profiles, early lines and fallback');

{
const routine=Object.entries(api.RESIDENT_ROUTINE_NEIGHBOR_SCENES), authored=new Set();
const ranges={season:['spring','summer','autumn','winter'],weather:['clear','cloudy','rain','snow'],
 time:['morning','afternoon','evening','night'],mood:['bright','curious','quiet','tired']};
assert.equal(routine.length,8);
for(const [id,scenes] of routine){
 assert(!Object.hasOwn(api.RESIDENT_DAILY_SCENES,id)&&!Object.hasOwn(api.RESIDENT_EARLY_NEIGHBOR_SCENES,id)&&!Object.hasOwn(api.RESIDENT_ESTABLISHED_NEIGHBOR_SCENES,id));
 assert.equal(scenes.length,2);
 for(const {when,line} of scenes){
  const context={...baselineContext,...when},life={seed:'ribbon-river',context},speaker={id,dialogue:'',life};
  assert.deepEqual(api.residentDailyScene(life.seed,id,context),line);
  const voiced=api.islandResidentVoiceLine(speaker);
  assert(voiced.ja.endsWith(line[0])&&voiced.kana.endsWith(line[1])&&voiced.english.endsWith(line[2])&&voiced.reading.endsWith(line[3]));
  assert.equal(voiced.profile,api.ISLAND_RESIDENT_VOICES[id]);
  assert.deepEqual(api.islandResidentVoiceLine(speaker),voiced);
  const pcm=api.renderResidentVoice(api.residentVoiceMoras(voiced.reading),voiced.profile);
  assert(pcm.some(v=>Math.abs(v)>.05)&&pcm.every(Number.isFinite));
  for(const key of Object.keys(when)){
   const mismatch={...context,[key]:ranges[key].find(value=>value!==when[key])};
   assert.notDeepEqual(api.residentDailyScene(life.seed,id,mismatch),line);
  }
  assert(!authored.has(line[0])&&!allNewPhrases.has(line[0]));authored.add(line[0]);
 }
}
assert.equal(authored.size,16);
console.log('PASS: 16 new scenes for eight neighbors from days 60–105, preserving profiles, early lines and fallback');
}

{
const shore=Object.entries(api.RESIDENT_SHORE_NEIGHBOR_SCENES), authored=new Set();
const ranges={season:['spring','summer','autumn','winter'],weather:['clear','cloudy','rain','snow'],
 time:['morning','afternoon','evening','night'],mood:['bright','curious','quiet','tired']};
assert.equal(shore.length,8);
for(const [id,scenes] of shore){
 assert(!Object.hasOwn(api.RESIDENT_DAILY_SCENES,id)&&!Object.hasOwn(api.RESIDENT_EARLY_NEIGHBOR_SCENES,id)&&!Object.hasOwn(api.RESIDENT_ESTABLISHED_NEIGHBOR_SCENES,id)&&!Object.hasOwn(api.RESIDENT_ROUTINE_NEIGHBOR_SCENES,id));
 assert.equal(scenes.length,2);
 for(const {when,line} of scenes){
  const context={...baselineContext,...when},life={seed:'ribbon-river',context},speaker={id,dialogue:'',life};
  assert.deepEqual(api.residentDailyScene(life.seed,id,context),line);
  const voiced=api.islandResidentVoiceLine(speaker);
  assert(voiced.ja.endsWith(line[0])&&voiced.kana.endsWith(line[1])&&voiced.english.endsWith(line[2])&&voiced.reading.endsWith(line[3]));
  assert.equal(voiced.profile,api.ISLAND_RESIDENT_VOICES[id]);
  assert.deepEqual(api.islandResidentVoiceLine(speaker),voiced);
  const pcm=api.renderResidentVoice(api.residentVoiceMoras(voiced.reading),voiced.profile);
  assert(pcm.some(v=>Math.abs(v)>.05)&&pcm.every(Number.isFinite));
  for(const key of Object.keys(when)){
   const mismatch={...context,[key]:ranges[key].find(value=>value!==when[key])};
   assert.notDeepEqual(api.residentDailyScene(life.seed,id,mismatch),line);
  }
  assert(!authored.has(line[0])&&!allNewPhrases.has(line[0]));authored.add(line[0]);
 }
}
assert.equal(authored.size,16);
console.log('PASS: 16 new scenes for eight neighbors from days 123–196, preserving profiles, early lines and fallback');
}

{
const late=Object.entries(api.RESIDENT_LATE_NEIGHBOR_SCENES), authored=new Set();
const ranges={season:['spring','summer','autumn','winter'],weather:['clear','cloudy','rain','snow'],
 time:['morning','afternoon','evening','night'],mood:['bright','curious','quiet','tired']};
assert.equal(late.length,12);
for(const [id,scenes] of late){
 assert(!Object.hasOwn(api.RESIDENT_DAILY_SCENES,id)&&!Object.hasOwn(api.RESIDENT_EARLY_NEIGHBOR_SCENES,id)&&!Object.hasOwn(api.RESIDENT_ESTABLISHED_NEIGHBOR_SCENES,id)&&!Object.hasOwn(api.RESIDENT_ROUTINE_NEIGHBOR_SCENES,id)&&!Object.hasOwn(api.RESIDENT_SHORE_NEIGHBOR_SCENES,id));
 assert.equal(scenes.length,2);
 for(const {when,line} of scenes){
  const context={...baselineContext,...when},life={seed:'ribbon-river',context},speaker={id,dialogue:'',life};
  assert.deepEqual(api.residentDailyScene(life.seed,id,context),line);
  const voiced=api.islandResidentVoiceLine(speaker);
  assert(voiced.ja.endsWith(line[0])&&voiced.kana.endsWith(line[1])&&voiced.english.endsWith(line[2])&&voiced.reading.endsWith(line[3]));
  assert.equal(voiced.profile,api.ISLAND_RESIDENT_VOICES[id]);
  assert.deepEqual(api.islandResidentVoiceLine(speaker),voiced);
  const pcm=api.renderResidentVoice(api.residentVoiceMoras(voiced.reading),voiced.profile);
  assert(pcm.some(v=>Math.abs(v)>.05)&&pcm.every(Number.isFinite));
  for(const key of Object.keys(when)){
   const mismatch={...context,[key]:ranges[key].find(value=>value!==when[key])};
   assert.notDeepEqual(api.residentDailyScene(life.seed,id,mismatch),line);
  }
  assert(!authored.has(line[0])&&!allNewPhrases.has(line[0]));authored.add(line[0]);
 }
}
assert.equal(authored.size,24);
console.log('PASS: 24 new scenes for twelve neighbors from days 224–386, preserving profiles, early lines and fallback');
}

{
 const states=[];
 for(const season of ['spring','summer','autumn','winter'])
  for(const weather of (season==='winter'?['clear','cloudy','snow']:['clear','cloudy','rain']))
   for(const time of ['morning','afternoon','evening','night'])
    for(const mood of ['bright','curious','quiet','tired'])states.push({day:470,season,weather,time,mood});
 const covered=profiles.filter(([id])=>states.some(c=>api.residentDailyScene('ribbon-river',id,c)??api.residentSeasonalLine('ribbon-river',id,c)));
 assert.equal(covered.length,60,'every current resident has at least one individualized contextual observation');
 console.log('PASS: individualized contextual dialogue is available for all 60 current residents');
}
