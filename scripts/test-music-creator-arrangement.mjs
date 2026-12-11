import assert from 'node:assert/strict';
import {build} from 'esbuild';
const result=await build({stdin:{contents:`
 export * from './src/music-creator/arrangement';
 export * from './src/music-creator/noteGrid';
 export * from './src/music-creator/project';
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
