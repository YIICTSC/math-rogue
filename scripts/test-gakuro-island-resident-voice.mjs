import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
import {renderIslandChibiProof,assertIslandTurns} from './fixtures/island-chibi-proof.mjs';
const mods=['islandResidentVoice','islandResidentChibi','friendshipCatalog','residentLifeDialogue','residentLifeContext','residentErrandRecords','islandResidentWaveOne','islandResidentWaveTwo','islandResidentWaveThree','islandResidentWaveFour','islandResidentWaveFive','islandResidentWaveSix','islandResidentWaveSeven','islandResidentWaveEight'];
const result=await build({stdin:{contents:mods.map(m=>'export * from "./src/mini-games/gakuro-island/'+m+'";').join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node',
 plugins:[{name:'test-mixer',setup(b){b.onResolve({filter:/services\/audioService$/},()=>({path:'audio',namespace:'stub'}));b.onLoad({filter:/.*/,namespace:'stub'},()=>({contents:'export const audioService={};'}));}}]});
const a=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64'));
const profiles=a.ISLAND_RESIDENT_CHIBI_PROFILES;
assert.equal(a.ISLAND_RESIDENT_VOICES,profiles);
assert.deepEqual(Object.keys(profiles).sort(),[...a.RESIDENT_IDS].sort());
const roster=[{id:'komugi',kind:'rabbit'},{id:'yuzuha',kind:'fox'},{id:'mameta',kind:'bear'},{id:'shion',kind:'bird'},...a.ISLAND_RESIDENT_WAVE_ONE,...a.ISLAND_RESIDENT_WAVE_TWO,...a.ISLAND_RESIDENT_WAVE_THREE,...a.ISLAND_RESIDENT_WAVE_FOUR,...a.ISLAND_RESIDENT_WAVE_FIVE,...a.ISLAND_RESIDENT_WAVE_SIX,...a.ISLAND_RESIDENT_WAVE_SEVEN,...a.ISLAND_RESIDENT_WAVE_EIGHT];
assert.equal(roster.length,60);
for(const npc of roster){assert.equal(profiles[npc.id].kind,npc.kind);assert(['mio','yamato'].includes(profiles[npc.id].model));}
assert.deepEqual(new Set(Object.values(profiles).map(p=>p.model)),new Set(['mio','yamato']));
assert.equal(new Set(Object.values(profiles).map(p=>[p.model,p.tempo,p.rate].join('/'))).size,60);
assert(profiles.mameta.rate<profiles.komugi.rate&&profiles.kokage.tempo<profiles.shion.tempo&&profiles.tsunogi.rate<profiles.kasane.rate,'broad/quiet vs light/expressive character direction');
const context={day:2,time:'afternoon',season:'spring',weather:'clear',mood:'bright'};
const pcmKeys=new Set();
for(const npc of roster){
 const line=a.islandResidentVoiceLine({id:npc.id,dialogue:'unused',life:{seed:'Chibi-resident-proof',context}});
 assert.equal(line.profile,profiles[npc.id]);assert.equal(line.lifeTurnCount,5);assert.equal(line.turns.length,5);assertIslandTurns(line);
 assert.equal(line.turns[0].ja,'こんにちは。');assert(line.reading.length>line.turns[0].reading.length);
 const p=await renderIslandChibiProof(line.profile,line.turns[0]);
 pcmKeys.add(createHash('sha256').update(new Uint8Array(p.audio.buffer,p.audio.byteOffset,p.audio.byteLength)).update(String(p.rate)).digest('hex'));
 for(const spoken of [npc.greet,npc.chat].filter(Boolean)){const q=a.islandResidentVoiceLine({id:npc.id,dialogue:spoken});assertIslandTurns(q);assert.equal(q.turns.length,1);}
}
assert.equal(pcmKeys.size,60,'all 60 real model/pace/register combinations are distinct');
const sample=a.islandResidentVoiceLine({id:'komugi',dialogue:'unused',life:{seed:'Chibi-resident-proof',context}});
const x=await renderIslandChibiProof(sample.profile,sample.turns[0]),y=await renderIslandChibiProof(sample.profile,sample.turns[0]);
assert.deepEqual(x.audio,y.audio);assert.equal(x.rate,y.rate);
const opener=a.islandResidentVoiceLine({id:'komugi',dialogue:'おはよう！朝の花は香りがちがうんだ。'});
assertIslandTurns(opener);assert.match(opener.kana,/はなは/);assert.match(opener.reading,/はなわ/);
assert.equal(a.islandResidentVoiceLine({id:'unknown',dialogue:opener.ja}),undefined);
assert.equal(a.islandResidentVoiceLine({id:'komugi',dialogue:'未収録の台詞。'}),undefined);
let cases=0;
for(const npc of roster)for(const season of ['spring','summer','autumn','winter'])for(const weather of ['clear','cloudy','rain','snow'])for(const time of ['morning','afternoon','evening','night'])for(const mood of ['bright','curious','quiet','tired']){
 const line=a.islandResidentVoiceLine({id:npc.id,dialogue:'unused',life:{seed:'Chibi-resident-proof',context:{day:3,season,weather,time,mood}}});assertIslandTurns(line);assert.equal(line.lifeTurnCount,5);assert(line.turns[0].reading.length<line.reading.length);cases++;
}
console.log('PASS all 60 exact resident species, 2 existing Chibi models, 60 distinct real 24 kHz PCM/profile combinations, stable repeats, '+cases+' authored dialogue page contexts, no aggregate voice or missing/confused profile');
