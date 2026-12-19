import assert from 'node:assert/strict';
import { build } from 'esbuild';
const bundle = await build({
  stdin: { resolveDir: process.cwd(), contents: [
    "export * from './src/mini-games/after-school-rush/engine'",
    "export * from './src/mini-games/after-school-rush/pocket/motion'",
  ].join(';') },
  write: false, bundle: true, platform: 'node', format: 'esm',
});
const E = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const [bell, flight] = E.POCKET_MOTION_ROUNDS.map(x => x.entry);
const { POCKET_MOTION_CAMPAIGNS: campaigns } = E;
const bellDurations = [
  Array(6).fill(1180), Array(9).fill(1120), Array(10).fill(1170), Array.from({length:12},(_,i)=>i%2?920:1320),
  [930,910,890,1480,1100,1220,950,930,890,1540,1120,990,900,1000],
  [1200,1000,960,990,940,1200,1120,990,970,1260,890,880,920,1380,1000,1580],
];
const flightDurations = [
  [2320,2320,2320], [2510,2360,2460,2520], [2510,2520,2550,2540],
  [2480,2280,2250,2370,2560], [2300,2140,2240,2150,2410], [2280,2180,2100,2260,2240,2550],
];
const view = (s,t) => s.round.entry.game.mechanic.display(s.round.state,{now:t,before:t,dt:0});
const play = (entry,seed) => {
  const ready = E.start({kind:'practice',entry},250,seed);
  return E.step(ready,250+E.readyDuration(ready));
};
const input = (s, t, i, touch) => touch ? E.step(s,s.since+t,{index:i}) : E.control(s,s.since+t,i?'b':'a');
const checkClear = (s,t) => {
  assert.equal(s.tag,'feedback');assert.equal(s.outcome,'clear');assert.equal(s.run.wins,1);
  assert.equal(view(s,t).meter,1);
  assert(view(s,t).note[1].startsWith('Rank '));
  assert(view(s,t).buttons.every(x=>x.disabled));
  assert.equal(E.step(s,s.now+E.feedbackDuration(s)+1).tag,'results');
};
for(const base of [bell,flight]){
  const { stages }=campaigns[base.key];
  assert.equal(stages.length,6);
  assert.equal(new Set(stages.map(s=>s.title[0])).size,6);
  assert.equal(stages[0].configure,undefined,'the representative stage plays the same Rush entry');
  for(const stage of stages){
    assert(stage.title.length===3 && stage.title.every(Boolean));
    assert(stage.summary.length===3 && stage.summary.every(Boolean));
    const entry=stage.configure?.(base)??base;
    assert.equal(entry.key,base.key);assert.equal(entry.game.id,base.game.id);
  }
}
assert.equal(Object.keys(campaigns).length,2);
for(let index=0;index<6;index++)for(const touch of [true,false]){
  const stage=campaigns[bell.key].stages[index], entry=stage.configure?.(bell)??bell;
  for(const perfect of [true,false]) {
    let s=play(entry,stage.seed), start=0, beats=0;
    for(const width of bellDurations[index]){
      s=E.step(s,s.since+start+1);
      assert.equal(s.tag,'play');
      const visible=view(s,start+1);
      if(visible.zone){
        const [lo,hi]=visible.zone;
        s=input(s,start+(perfect?(lo+hi)/2:lo+.005)*width,0,touch);
        assert.equal(s.tag,'play');
        beats++;
      }else assert(visible.note[1].startsWith('REST'));
      start+=width;
    }
    assert(beats>=4);
    s=E.step(s,s.since+start+1);
    checkClear(s,start+1);
    assert.equal(view(s,start+1).note[1].slice(0,6),perfect?'Rank S':'Rank B');
    assert(entry.game.seconds*1000>start+1);
  }
}
const observedWinds=new Set();
for(let index=0;index<6;index++) for(const touch of [true,false]){
  const stage=campaigns[flight.key].stages[index], entry=stage.configure?.(flight)??flight;
  let s=play(entry,stage.seed), start=0,nudges=0,reversals=0;
  for(const duration of flightDurations[index]){
    const end=start+duration;
    s=E.step(s,s.since+start+1);
    assert.equal(s.tag,'play');
    const earlyWind=view(s,start+1).props[1].text[1], lateWind=view(s,end-1).props[1].text[1];
    observedWinds.add(earlyWind);observedWinds.add(lateWind);
    if(earlyWind!==lateWind) reversals++;
    for(let t=end-1200;t<end-160;t+=180){
      const {marker,zone:[lo,hi]}=view(s,end);
      if(marker>lo+.02&&marker<hi-.02)break;
      s=input(s,t,marker<(lo+hi)/2?0:1,touch);
      assert.equal(s.tag,'play');
      nudges++;
    }
    s=E.step(s,s.since+end+1);
    start=end;
  }
  checkClear(s,start+1);
  assert(nudges>=2 && nudges<25);
  assert(index===0||entry.game.seconds*1000>start+1);
  if(index===2||index===4||index===5)assert(reversals>=2);
}
assert.equal(observedWinds.size,3,'up, down, and windless flight are observable');
console.log('PASS: both six-stage Pocket campaigns through the actual Rush engine; exact Rush first stage, 24 bell clears (tap/A and S/B), 12 flight clears (tap/A/B), wind flips, final result and game durations.');
