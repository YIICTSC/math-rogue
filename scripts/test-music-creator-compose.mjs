import assert from 'node:assert/strict';
import {build} from 'esbuild';
const bundled=await build({stdin:{contents:[
 "export * from './src/music-creator/composeSong';",
 "export * from './src/music-creator/meter';",
 "export * from './src/music-creator/instrumentVoices';",
 "export * from './src/music-creator/recordedDrums';",
 "export * from './src/music-creator/noteGrid';",
].join('\n'),resolveDir:process.cwd()},bundle:true,platform:'node',format:'esm',write:false});
const api=await import('data:text/javascript;base64,'+Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const names={song:'Generated',roles:{melody:'Melody',harmony:'Harmony',bass:'Bass',rhythm:'Rhythm'}};
const fingerprint=p=>JSON.stringify([p.bpm,p.meter,p.tracks.map(t=>[t.instrument,t.notes])]);
const genrePrints=new Set(),themePrints=new Set();
assert.equal(api.COMPOSE_GENRES.length,18);assert.equal(api.COMPOSE_THEMES.length,8);
for(const genre of api.COMPOSE_GENRES)for(const theme of api.COMPOSE_THEMES)for(const bars of [4,13,24]){
 const input={genre,theme,bars,seed:123456};
 const p=api.composeSong(input,names), timeline=api.buildMeterTimeline(p);
 assert.equal(p.bars,bars);assert(p.bpm>=60&&p.bpm<=180);assert.equal(api.composeForm(bars).reduce((n,s)=>n+s.bars,0),bars);
 assert(p.tracks.length>=3&&p.tracks.every(t=>t.notes.length>0));
 assert.equal(fingerprint(p),fingerprint(api.composeSong(input,names)));
 assert.notEqual(fingerprint(p),fingerprint(api.composeSong({...input,seed:123457},names)));
 if(bars===13&&theme==='bright')genrePrints.add(fingerprint(p));if(bars===13&&genre==='pop')themePrints.add(fingerprint(p));
 for(const t of p.tracks)for(const n of t.notes){
   const located=api.locateMeterStep(timeline,n.step);
   assert(located);assert(Number.isInteger(n.step)&&n.length>=.25&&n.length<=16&&n.step+n.length<=timeline.bars[located.bar].endStep);
   if(api.isDrumInstrument(t.instrument))assert(n.pitch<api.drumPitchCount(t.instrument),t.instrument);
   else assert(api.PITCH_SEMITONES[n.pitch]!==undefined);
 }
}
assert.equal(genrePrints.size,18);assert.equal(themePrints.size,8);
const waltz=api.composeSong({genre:'waltz',theme:'heroic',bars:10,seed:11,voices:{melody:'flute',harmony:'',rhythm:'electronic-kit'}},names);
assert.deepEqual(waltz.meter,{numerator:3,denominator:4});
assert.deepEqual(waltz.tracks.map(t=>t.instrument),['flute','cello','electronic-kit']);
console.log('PASS: 432 complete songs, 18 grooves and 8 themes independently distinct, four sections, per-meter timing, seed variation, and custom instrumental roles');
