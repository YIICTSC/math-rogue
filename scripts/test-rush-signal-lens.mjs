import assert from 'node:assert/strict';
import { build } from 'esbuild';
const compiled=await build({stdin:{contents:`
 export * from './src/mini-games/after-school-rush/originals/signalLens';
 export * from './src/mini-games/after-school-rush/rushRotation';
 export * from './src/mini-games/after-school-rush/catalog';
 export * from './src/mini-games/after-school-rush/engine';
`,resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm'});
const E=await import('data:text/javascript;base64,'+Buffer.from(compiled.outputFiles[0].text).toString('base64'));
const e=E.RUSH_ORIGINAL_ENTRIES.find(e=>e.key==='lab/lens-focus');
const legacy=[
 ['gate/keyhole','observation'],['gate/lost-name','observation'],['classroom/after-class-roll','memory'],
 ['library/memory-cover','memory'],['yard/high-five','timing'],['lab/lens-focus','timing'],
 ['gate/quiet-zone','planning'],['music/bar-count','planning'],
];
const waveOne=[
 ['roof/rooftop-tray-leap','planning'],['gym/gym-mop-signal','timing'],['lab/twin-signal-patch','planning'],
 ['roof/comet-ink-relay','planning'],['music/pocket-belltide','timing'],['roof/pocket-skyparcel','planning'],
];
const expected=[...legacy,...waveOne].sort((a,b)=>a[0].localeCompare(b[0]));
const actual=E.RUSH_ORIGINAL_ENTRIES.map(e=>[e.key,E.rushCategory(e)]).sort((a,b)=>a[0].localeCompare(b[0]));
assert.deepEqual(actual,expected,'Legacy specials and released Pocket rounds must retain distinct keys and categories');
assert.deepEqual(E.POCKET_RUSH_ENTRIES.map(e=>e.key).sort(),waveOne.map(e=>e[0]).sort());
assert.equal(E.CATALOG.length,240);assert.equal(e.game.id,'lens-focus');
assert.equal(E.rushCategory(e),'timing');assert(!E.CATALOG.some(e=>e.key==='lab/lens-focus'),'Story and its discovery remain unchanged');
const m=e.game.mechanic, at=now=>({now,before:now,dt:0});
const face=(s,t)=>m.display(s,at(t)).props[0].text[0];
const finish=(s,t)=>m.tick(s,at(t))??s;
const press=(s,t)=>m.tap(s,0,at(t));
for (const seed of [0,1,4,9,22,26,87,0xffffffff]) for (let level=0;level<=4;level++){
 const init=m.initialFor(seed,level), a=E.signalLensWindow(init);
 assert.equal(a.reverse,level>=3);assert.equal(a.preview,level>=2);
 assert.match(m.display(init,at(0)).note[0],level>=3?/逆ルール.*▲ で押す.*● では待つ/:/● で押す.*▲ では待つ/);
 assert.match(face(init,a.start-1),/待つ/);assert.match(face(init,a.start),/本番/);
 assert.match(face(init,a.start-619),a.preview?/予告.*まだ押さない/:/待つ/);
 assert.equal(m.result(press(init,a.start-1)),'mistake');
 assert.match(face(press(init,a.start-1),a.start-1),/早押し/);
 assert.equal(press(init,a.end),undefined,'The exclusive deadline cannot be pressed');
 let s=init;
 for(let i=0;i<2;i++){
  const w=E.signalLensWindow(s);
  assert.equal(w.requiresPress,i===0?a.requiresPress:!a.requiresPress);
  assert.equal(w.requiresPress,w.triangle===w.reverse);
  assert.equal(m.result(finish(s,w.end-1)),undefined);
  if(w.requiresPress){
   assert.equal(m.result(finish(s,w.end)),'mistake');
   assert.match(face(finish(s,w.end),w.end),/見送った/);
   s=press(s,w.start);
   assert.equal(press(s,w.start+1),undefined,'Second edge cannot score or carry to next signal');
  }else{
   assert.equal(m.result(press(s,w.start)),'mistake');
   assert.match(face(press(s,w.start),w.start),/押さずに待つ/);
  }
  s=finish(s,w.end);
  assert.equal(m.display(s,at(w.end)).meter,(i+1)/2);
 }
 assert.equal(m.result(s),'clear');
 assert.equal(m.result(finish(init,4650)),'mistake','Never clear just by being idle');
}
const run=E.start({kind:'practice',entry:e},0,4), playing=E.step(run,E.readyDuration(run));
assert.equal(E.control(run,1,'a').round.queuedButtons,undefined,'READY edges never buffer into the lens');
let paused=E.pause(playing,playing.since+200);assert.equal(E.control(paused,paused.now+99999,'a'),paused);
paused=E.pause(paused,paused.now+10000);
assert.equal(E.control(paused,paused.now,'a').outcome,'mistake','Pause never advances or accepts a partial signal');
console.log('PASS 40 seed/tier cases: correct go and no-go, wrong wait and miss, live-only press, ignores repeats/READY, reversed rule, idle, exclusive boundaries and pause');
