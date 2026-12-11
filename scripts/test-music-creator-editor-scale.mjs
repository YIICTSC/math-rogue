import assert from 'node:assert/strict';
import {build} from 'esbuild';

const {outputFiles:[out]}=await build({bundle:true,format:'esm',platform:'node',write:false,
 stdin:{resolveDir:process.cwd(),contents:`
 export * from './src/music-creator/editorScale.ts';
 export {PITCH_SEMITONES,CHROMATIC_PITCH_ORDER} from './src/music-creator/noteGrid.ts';
 `}});
const api=await import('data:text/javascript;base64,'+Buffer.from(out.contents).toString('base64'));
assert.deepEqual(api.editorScalePitches('all'),api.CHROMATIC_PITCH_ORDER);
assert.equal(api.parseEditorScale('all'),null);
assert.equal(api.parseEditorScale('04-major'),null);
assert.equal(api.parseEditorScale('12-major'),null);
assert.equal(api.parseEditorScale('2-lydian'),null);
for(const tonic of api.EDITOR_TONICS)for(const mode of api.EDITOR_SCALE_MODES){
 const id=api.editorScaleId(tonic,mode), pitches=api.editorScalePitches(id);
 assert.deepEqual(api.parseEditorScale(id),{tonic,mode});
 const steps=mode==='major'?[0,2,4,5,7,9,11]:[0,2,3,5,7,8,10];
 const allowed=steps.map(i=>(tonic+i)%12);
 assert.deepEqual(pitches,api.CHROMATIC_PITCH_ORDER.filter(pitch=>allowed.includes(api.PITCH_SEMITONES[pitch]%12)));
 assert.equal(new Set(pitches.map(p=>api.PITCH_SEMITONES[p]%12)).size,7);
 assert.equal(pitches.includes(0),pitches.includes(7),'Both Cs keep separate IDs');
}
assert.deepEqual(api.editorScalePitches('2-major'),[8,1,2,10,4,5,6]);
console.log('PASS all chromatic rows, 24 major and natural minor editor filters, unchanged note IDs');
