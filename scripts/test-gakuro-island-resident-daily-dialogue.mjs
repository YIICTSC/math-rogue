import assert from 'node:assert/strict';
import {renderIslandChibiProof,assertIslandTurns} from './fixtures/island-chibi-proof.mjs';
import {build} from 'esbuild';

const bundle=await build({stdin:{contents:[
 'export * from "./src/mini-games/gakuro-island/residentLifeContext";',
 'export * from "./src/mini-games/gakuro-island/residentLifeDialogue";',
 'export * from "./src/mini-games/gakuro-island/islandResidentVoice";',
 'export * from "./src/rpg/residentVoiceSynth";',
].join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node',
 plugins:[{name:'test-mixer',setup(b){b.onResolve({filter:/services\/audioService$/},()=>({path:'audio',namespace:'stub'}));
  b.onLoad({filter:/.*/,namespace:'stub'},()=>({contents:'export const audioService={};'}));}}]});
const api=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const roster=Object.keys(api.ISLAND_RESIDENT_VOICES);
const seed='island-daily-dialogue-qa';
const c={day:1,hour:9,season:'spring',weather:'clear'};
const snippets=new Set();
assert.equal(roster.length,60);
for(const id of roster){
 const context=api.residentLifeContext(seed,id,c);
 assert.deepEqual(context,api.residentLifeContext(seed,id,JSON.parse(JSON.stringify(c))));
 assert.equal(context.time,'morning');
 const dialogue=api.islandResidentLifeDialogue(seed,id,context);
 snippets.add(dialogue.ja);
 const variations=new Set();
 for(let day=1;day<=8;day++)for(const hour of [7,13,18,22])for(const season of ['spring','summer','autumn','winter'])for(const weather of ['clear','cloudy','rain','snow']){
  const choice=api.residentLifeContext(seed,id,{day,hour,season,weather});
  const line=api.islandResidentLifeDialogue(seed,id,choice);
  const playback=api.islandResidentVoiceLine({id,dialogue:'legacy',life:{seed,context:choice}});
  assert.deepEqual(line,{ja:playback.ja,kana:playback.kana,english:playback.english,reading:playback.reading,turns:playback.turns});assertIslandTurns(playback);
  assert.equal(playback.profile,api.ISLAND_RESIDENT_VOICES[id]);
  assert.match(line.kana,/^[ぁ-ゖー。、？！\s]+$/u);
  assert(line.reading.length<240&&api.residentVoiceMoras(line.reading)?.length>1);
  variations.add(line.ja);
 }
 assert(variations.size>=144,id+' coverage');
 for(const contextPatch of [{day:2},{time:'evening'},{season:'autumn'},{weather:'rain'},{mood:context.mood==='bright'?'quiet':'bright'}]){
  assert.notEqual(api.islandResidentLifeDialogue(seed,id,{...context,...contextPatch}).ja,dialogue.ja);
 }
 assertIslandTurns(dialogue);await renderIslandChibiProof(api.ISLAND_RESIDENT_VOICES[id],dialogue.turns.at(-1));
}
assert.equal(snippets.size,60);
assert.equal(api.islandResidentLifeDialogue(seed,'not-a-resident',api.residentLifeContext(seed,'not-a-resident',c)),undefined);
console.log('PASS 60 authored resident voices and subtitles; deterministic day, season, weather, time and mood; matrix coverage and audible PCM');
