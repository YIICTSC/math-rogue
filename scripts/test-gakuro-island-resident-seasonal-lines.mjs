import assert from 'node:assert/strict';
import {renderIslandChibiProof,assertIslandTurns} from './fixtures/island-chibi-proof.mjs';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';

const bundle=await build({stdin:{contents:[
 'export * from "./src/mini-games/gakuro-island/residentSeasonalLines";',
 'export * from "./src/mini-games/gakuro-island/residentLifeContext";',
 'export * from "./src/mini-games/gakuro-island/residentLifeDialogue";',
 'export * from "./src/mini-games/gakuro-island/islandResidentWaveEight";',
 'export * from "./src/mini-games/gakuro-island/islandResidentVoice";',
 'export * from "./src/rpg/residentVoiceSynth";',
].join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node',
 plugins:[{name:'test-mixer',setup(b){b.onResolve({filter:/services\/audioService$/},()=>({path:'audio',namespace:'stub'}));
  b.onLoad({filter:/.*/,namespace:'stub'},()=>({contents:'export const audioService={};'}));}}]});
const a=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const expected={
 isana:[{season:'summer',time:'morning'},{weather:'rain',mood:'quiet'}],
 hiyori:[{season:'spring',time:'morning'},{weather:'cloudy',mood:'curious'}],
 nobara:[{season:'autumn',time:'afternoon'},{weather:'rain',mood:'curious'}],
 susuki:[{season:'winter',weather:'snow'},{weather:'clear',time:'evening'}],
 tsukushi:[{season:'autumn',time:'evening'},{weather:'rain',mood:'quiet'}],
 hibiki:[{weather:'clear',time:'afternoon'},{season:'spring',mood:'bright'}],
 aoba:[{weather:'rain',time:'afternoon'},{season:'winter',mood:'tired'}],
 amane:[{season:'summer',time:'morning'},{weather:'cloudy',mood:'curious'}],
};
const seasons=['spring','summer','autumn','winter'],timeBlocks=['morning','afternoon','evening','night'];
const weathers=['clear','cloudy','rain','snow'],moods=['bright','curious','quiet','tired'];
const roster=Object.keys(a.ISLAND_RESIDENT_VOICES),newcomers=a.ISLAND_RESIDENT_WAVE_EIGHT.map(npc=>npc.id);
assert.equal(roster.length,60);
assert.deepEqual(Object.keys(expected),newcomers);
const hash=createHash('sha256'), seen=new Map(), total=new Set();
const seed='island-seasonal-line-proof';
for(const id of roster)for(const day of [1,4,13,48])for(const season of seasons)
 for(const weather of weathers)for(const time of timeBlocks)for(const mood of moods){
  const context={day,season,weather,time,mood};
  const phase=expected[id]?.findIndex(rule=>Object.entries(rule).every(([k,v])=>context[k]===v))??-1;
  const actual=a.residentSeasonalLine(seed,id,context);
  if(phase<0){
   assert.equal(actual,undefined,id+' must not change old/unmatched writing');
   const {turns,...original}=a.islandResidentLifeDialogue(seed,id,context);
   assertIslandTurns({...original,turns});hash.update(JSON.stringify([id,context,original]));
   continue;
  }
  assert(actual,id+' has a scene for each intended exact condition');
  assert.deepEqual(actual,a.residentSeasonalLine(seed,id,JSON.parse(JSON.stringify(context))));
  const joined=a.islandResidentLifeDialogue(seed,id,context);
  assert(joined.ja.endsWith(actual[0])&&joined.kana.endsWith(actual[1])&&joined.english.endsWith(actual[2]));
  assert.match(actual[1],/^[ぁ-ゖー。、？！\s]+$/u);
  const override=actual[3]??actual[1].replace(/を/g,'お');
  assert(joined.reading.endsWith(override),id+' phonetic detail is preserved');
  assert(joined.reading.length<240,'no very long resident speeches');
  const playback=a.islandResidentVoiceLine({id,dialogue:'',life:{seed,context}});
  assert.deepEqual(joined,{ja:playback.ja,kana:playback.kana,english:playback.english,reading:playback.reading,turns:playback.turns});assertIslandTurns(playback);
  const k=id+':'+phase, lines=seen.get(k)??new Set();
  if(!lines.has(actual[0])){
   lines.add(actual[0]);seen.set(k,lines);total.add(actual[0]);
   const moras=a.residentVoiceMoras(joined.reading);
   assert(moras&&moras.length>=2);
   await renderIslandChibiProof(playback.profile,playback.turns.at(-1));
  }
}
assert.equal(seen.size,16);
for(const [key,lines] of seen)assert.equal(lines.size,2,key+' has two real selections');
assert.equal(total.size,32);
// Exact independently replayed latest source baseline: 61,440 contexts, all
// original ja/kana/english/reading fields equal before/after page exposure.
assert.equal(hash.digest('hex'),'34d49322c71982db5745a0bcc4fb80cfd2d957fbc3498fae219fd09166d0b150','52 older residents plus every unmatched new context stay byte-for-byte canonically unchanged');
assert.equal(a.residentSeasonalLine(seed,'__proto__',{day:1,season:'spring',weather:'clear',time:'morning',mood:'bright'}),undefined);
console.log('PASS 32 localized seasonal observations, exact date/seed/condition choices, original dialogue compatibility across 60 residents, and voiced PCM for every new alternative');
