import assert from 'node:assert/strict';
import {build} from 'esbuild';

const {outputFiles}=await build({
  stdin:{contents:`
    export * from './src/music-creator/meter.ts';
    export {hasMaterial,stepSeconds} from './src/music-creator/project.ts';
  `,resolveDir:process.cwd(),loader:'ts'},
  bundle:true,platform:'node',format:'esm',write:false,
});
const {
  DEFAULT_METER,METER_DENOMINATORS,MAX_METER_NUMERATOR,normalizeMeter,normalizeBarMeters,
  buildMeterTimeline,meterSteps,meterBeatSteps,locateMeterStep,hasMaterial,stepSeconds,
}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));
const sig=(numerator,denominator)=>({numerator,denominator});
const legacy={
  id:'legacy', name:'Old song', bars:4, bpm:120, updatedAt:1,
  tracks:[{id:'t',name:'Legacy',instrument:'keys',gain:1,pan:0,muted:false,solo:false,
    notes:[{step:5,pitch:0,length:2.25},{step:63,pitch:4,length:1}],
    clips:[{id:'c',audio:new Blob(['test audio']),start:13,duration:8,trimStart:1,trimEnd:7}],
  }],
};
const oldStorageClone=structuredClone(legacy);
const oldTimeline=buildMeterTimeline(oldStorageClone);
assert.equal(oldTimeline.totalSteps,64);
assert(!('meter' in oldStorageClone));
assert.equal(hasMaterial(oldStorageClone),true);
assert.deepEqual(oldTimeline.bars.map(bar=>[bar.startStep,bar.endStep]),[[0,16],[16,32],[32,48],[48,64]]);

const mixed={...legacy,meter:sig(7,8),barMeters:{0:sig(1,4),1:sig(11,8),2:sig(2,2)}};
const read=structuredClone(mixed),t=buildMeterTimeline(read);
assert.deepEqual(t.bars.map(bar=>[bar.index,bar.startStep,bar.endStep,bar.beatSteps]),
  [[0,0,4,4],[1,4,26,2],[2,26,42,8],[3,42,56,2]]);
assert.equal(t.totalSteps,56);
assert.deepEqual(locateMeterStep(t,3.5),{bar:0,beat:0,stepInBar:3.5,stepInBeat:3.5});
assert.deepEqual(locateMeterStep(t,24),{bar:1,beat:10,stepInBar:20,stepInBeat:0});
assert.deepEqual(locateMeterStep(t,26),{bar:2,beat:0,stepInBar:0,stepInBeat:0});
assert.deepEqual(locateMeterStep(t,55),{bar:3,beat:6,stepInBar:13,stepInBeat:1});
for(const step of [-1,56,NaN,Infinity])assert.equal(locateMeterStep(t,step),null);
assert.deepEqual(read.tracks[0].notes,legacy.tracks[0].notes);
assert.deepEqual(read.tracks[0].clips.map(({audio,...clip})=>clip),legacy.tracks[0].clips.map(({audio,...clip})=>clip));
assert.equal(await read.tracks[0].clips[0].audio.text(),'test audio');
assert.equal(stepSeconds(read.bpm)*read.tracks[0].notes[1].step,7.875);
assert.equal(read.tracks[0].notes[1].step,63);
assert.equal(locateMeterStep(t,63),null);
assert.equal(locateMeterStep(buildMeterTimeline({...read, bars:5}),63).bar,4);

const onlyTail={...read,tracks:[{...read.tracks[0],notes:[{step:63,pitch:4}],clips:[]}]};
assert.equal(hasMaterial(onlyTail),false);
assert.equal(hasMaterial({...onlyTail,bars:5}),true);
const onlyTrim={...read,tracks:[{...read.tracks[0],notes:[]}]};
assert.equal(hasMaterial(onlyTrim),true);
assert.equal(hasMaterial({...onlyTrim,bars:3}),false);
assert.deepEqual(normalizeMeter(sig(0,4)),DEFAULT_METER);
for(const invalid of [undefined,null,{},sig(33,4),sig(3,3),sig(1.5,4),sig('3',4),sig(4,'4')]) {
  assert.deepEqual(normalizeMeter(invalid),DEFAULT_METER);
}
assert.deepEqual(normalizeBarMeters(JSON.parse('{"0":{"numerator":3,"denominator":4},"00":{"numerator":2,"denominator":2},"3":{"numerator":-7,"denominator":8},"23":{"numerator":7,"denominator":8},"24":{"numerator":3,"denominator":4},"__proto__":{"numerator":12,"denominator":4}}')),
  {0:sig(3,4),23:sig(7,8)});
const savedOverride={...legacy,bars:1,barMeters:{3:sig(5,4)}};
assert.equal(buildMeterTimeline(savedOverride).totalSteps,16);
assert.equal(buildMeterTimeline({...structuredClone(savedOverride),bars:4}).totalSteps,68);
assert.equal(meterSteps(sig(6,8)),12);
assert.equal(meterSteps(sig(3,4)),12);
assert.equal(meterSteps(sig(5,4)),20);
assert.equal(MAX_METER_NUMERATOR,32);
for(const denominator of METER_DENOMINATORS)for(let numerator=1;numerator<=MAX_METER_NUMERATOR;numerator++){
  const meter=sig(numerator,denominator);
  assert.deepEqual(normalizeMeter(meter),meter);
  const timeline=buildMeterTimeline({bars:1,meter});
  assert.equal(timeline.totalSteps,16*numerator/denominator);
  assert.equal(locateMeterStep(timeline,timeline.totalSteps-meterBeatSteps(meter)).beat,numerator-1);
}
console.log('PASS: legacy 4/4, 128 signatures, mixed boundaries, invalid metadata fallback, structured-clone save compatibility, lossless absolute note/clip grid.');
