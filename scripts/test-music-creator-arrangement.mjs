import assert from 'node:assert/strict';
import {build} from 'esbuild';
const result=await build({stdin:{contents:`
 export * from './src/music-creator/arrangement';
 export * from './src/music-creator/noteGrid';
 export * from './src/music-creator/project';
 export * from './src/music-creator/meter';
`,resolveDir:process.cwd()},bundle:true,platform:'node',format:'esm',write:false});
const api=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64'));
const labels={song:'Starlight arrangement',melody:'Melody',roles:{harmony:'Harmony',bass:'Bass',rhythm:'Rhythm',counter:'Countermelody'}};
const source=api.makeProject('Original song','My melody');
source.bars=24;source.bpm=123;
const notes=[{step:80,pitch:1,length:3.25,velocity:.75,octave:-1},{step:84,pitch:10,length:2,velocity:.65,octave:0},
 {step:88,pitch:6,length:.75,velocity:.67,octave:1},{step:80+9*16+14,pitch:1,length:3,velocity:.85,octave:0},
 {step:80+10*16,pitch:8,length:1,velocity:.7,octave:0}];
source.tracks[0].notes=notes;
const clip=api.makeTrack('recording','My take');clip.clips=[{id:'voice',audio:new Blob(['keep original bytes']),start:0,duration:1,trimStart:0,trimEnd:1}];
source.tracks.push(clip);
const before=structuredClone(source);
const chosen={harmony:'electric-piano',bass:'upright-bass',rhythm:'acoustic-kit',counter:'flute'};
const settings={melodyTrackId:source.tracks[0].id,startBar:5,sourceBars:10,instruments:chosen,scale:{tonic:2,mode:'major'}};
const arranged=api.arrangeSong(source,settings,labels);
assert(arranged);assert.equal(arranged.project.bars,24);assert.equal(arranged.project.bpm,123);assert.notEqual(arranged.project.id,source.id);
assert.deepEqual(arranged.scale,{tonic:2,mode:'major'});
assert.deepEqual(arranged.form.map(p=>[p.section,p.bars]),[['intro',2],['theme',10],['development',10],['ending',2]]);
const song=arranged.project, melody=song.tracks[0], theme=melody.notes.filter(n=>n.step>=32&&n.step<192);
assert.deepEqual(theme,notes.slice(0,4).map(n=>({...n,step:n.step-48,length:Math.min(n.length,240-n.step)})));
assert.deepEqual(song.tracks.slice(1).map(t=>t.instrument),Object.values(chosen));
assert.deepEqual(arranged.chords.at(-1),[2,6,9]);
const scale=[2,4,6,7,9,11,1];
for(const track of song.tracks){
 assert(track.notes.length>0);
 assert(!track.clips.length);
 for(const n of track.notes){
  assert(Number.isInteger(n.step)&&n.step>=0&&n.step<song.bars*16);
  assert(n.length>=.25&&n.length<=16&&n.step+n.length<=song.bars*16);
  if(track!==melody&&track.instrument!=='acoustic-kit')assert(scale.includes(api.PITCH_SEMITONES[n.pitch]%12));
 }
}
assert.deepEqual(source,before,'original project including clip remains untouched');
assert.equal(await source.tracks[1].clips[0].audio.text(),'keep original bytes');
assert.equal(api.arrangeSong(source,{...settings,sourceBars:11},labels),null);
assert.equal(api.arrangeSong(source,{...settings,melodyTrackId:clip.id},labels),null);
assert.equal(api.arrangeSong(source,{...settings,instruments:{rhythm:'flute'}},labels),null);
const demo=api.arrangeSong(source,{melodyTrackId:api.DEMO_SOURCE,startBar:0,sourceBars:4,instruments:chosen},labels);
assert(demo);assert.equal(demo.project.bars,12);assert.equal(demo.project.tracks.length,5);
assert.deepEqual(api.inferArrangementScale([{step:0,pitch:5,length:6},{step:8,pitch:7,length:6},{step:16,pitch:2,length:3},{step:20,pitch:5,length:9}]),{tonic:9,mode:'minor'});
const minor=api.arrangeSong(source,{...settings,scale:{tonic:9,mode:'minor'}},labels);
assert.deepEqual(minor.chords.at(-1),[9,0,4]);
console.log('PASS: selectable 4-part form, full 24-bar limit, exact source theme, immutable original/recordings, proper instruments and key/cadence, clear input rejection, original demo and mode inference');

const mixed=api.makeProject('Mixed meter','lead');
mixed.bars=5;mixed.meter={numerator:3,denominator:4};
const m7={numerator:7,denominator:8},m5={numerator:5,denominator:4},m1={numerator:1,denominator:16},m32={numerator:32,denominator:2};
mixed.barMeters={1:m7,2:m5,3:m1,4:m32};
mixed.tracks[0].notes=[
 {step:11,pitch:1,length:5,velocity:.65,octave:0}, // starts outside the selection
 {step:12,pitch:0,length:2.5,velocity:.8,octave:0},
 {step:25,pitch:10,length:3.5,velocity:.6,octave:0}, // tie across internal 7/8 to 5/4 boundary
 {step:26,pitch:4,length:1,velocity:.8,octave:0},
 {step:46,pitch:6,length:5,velocity:.8,octave:-1}, // tail clipped only to selection end
 {step:250,pitch:2,length:2,velocity:.75,octave:0}, // beyond legacy bars*16, inside fifth 32/2 bar
];
const mixedBefore=structuredClone(mixed);
const select={...settings,melodyTrackId:mixed.tracks[0].id,startBar:1,sourceBars:3};
const resultMixed=api.arrangeSong(mixed,select,labels);
assert(resultMixed);
const timeline=api.buildMeterTimeline(resultMixed.project);
assert.deepEqual(timeline.bars.map(b=>b.meter),[m7,m7,m7,m5,m1,m7,m5,m1,m1,m1]);
assert.deepEqual(timeline.bars.map(b=>b.startStep),[0,14,28,42,62,63,77,97,98,99]);
assert.equal(timeline.totalSteps,100);
const slice=api.melodyForArrangement(mixed,mixed.tracks[0].id,1,3);
assert.deepEqual(slice,mixed.tracks[0].notes.slice(1,5).map(n=>({...n,step:n.step-12,length:Math.min(n.length,47-n.step)})));
assert.deepEqual(resultMixed.project.tracks[0].notes.filter(n=>n.step>=28&&n.step<63),slice.map(n=>({...n,step:n.step+28})));
assert.deepEqual(resultMixed.project.tracks[0].notes.filter(n=>n.step>=63&&n.step<98).map(n=>n.step-63),slice.map(n=>n.step));
for(const t of resultMixed.project.tracks.slice(1)){
 const seen=new Set();
 for(const n of t.notes){
  const l=api.locateMeterStep(timeline,n.step);
  assert(l&&Number.isInteger(n.step)&&n.length>=.25&&n.length<=16&&n.step+n.length<=timeline.bars[l.bar].endStep);
  const key=n.step+':'+n.pitch+':'+(n.octave??0);assert(!seen.has(key));seen.add(key);
 }
}
assert.deepEqual(mixed,mixedBefore);
const late=api.arrangeSong(mixed,{...select,startBar:4,sourceBars:1},labels);
assert(late);assert.equal(api.buildMeterTimeline(late.project).bars[2].meter.numerator,32);
const legacyWithout=api.arrangeSong(source,settings,labels),legacyExplicit=api.arrangeSong({...source,meter:{numerator:4,denominator:4}},settings,labels);
const noteData=p=>p.project.tracks.map(({id,...fields})=>fields);
assert.deepEqual(noteData(legacyWithout),noteData(legacyExplicit));
assert.equal(legacyExplicit.project.meter,undefined);
const mixedDemo=api.arrangeSong(mixed,{...select,melodyTrackId:api.DEMO_SOURCE},labels);
assert.equal(api.buildMeterTimeline(mixedDemo.project).totalSteps,192);
console.log('PASS: mixed 7/8→5/4→1/16 phrase repeats at actual boundaries; 32/2 long source, narrow-bar dedupe, preserved internal ties, unchanged source, independent 4/4 demo');
