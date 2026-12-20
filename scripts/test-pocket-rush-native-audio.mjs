import assert from 'node:assert/strict';
import {build} from 'esbuild';
const bundle=await build({stdin:{contents:[
  'export * from "./src/mini-games/after-school-rush/pocket/nativeAudio";',
  'export * from "./src/mini-games/after-school-rush/rushAudioOwnership";',
].join('\n'),resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm'});
const {PocketNativeAudio,nativeDestination,nativeOwnsRushAudio}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const levels={bgm:.7,sfx:.4};
const scope=new PocketNativeAudio(()=>levels);
const terminal={label:'speaker'}, created=[];
const context={state:'running',destination:terminal,createGain(){
  const node={gain:{value:1}, connect(target){this.output=target;}};
  created.push(node);
  return node;
}};
assert.strictEqual(nativeDestination(null,context),terminal,'standalone contexts keep their original speaker destination');
assert.equal(created.length,0);
const bgm=nativeDestination(scope,context,'bgm'),sfx=nativeDestination(scope,context);
assert.notEqual(bgm,sfx);
assert.equal(bgm.output,terminal);assert.equal(sfx.output,terminal);
assert.equal(bgm.gain.value,0);assert.equal(sfx.gain.value,0);
scope.setAudible(true);assert.equal(bgm.gain.value,.7);assert.equal(sfx.gain.value,.4);
assert.strictEqual(nativeDestination(scope,context,'bgm'),bgm,'same channel reuses one local gain');
levels.bgm=0;scope.refresh();assert.equal(bgm.gain.value,0);assert.equal(sfx.gain.value,.4,'global BGM off leaves native SFX');
levels.sfx=.18;levels.bgm=.92;scope.refresh();assert.equal(bgm.gain.value,.92);assert.equal(sfx.gain.value,.18);
scope.setAudible(false);assert.equal(bgm.gain.value,0);assert.equal(sfx.gain.value,0,'pause zeros both live note buses');
scope.setAudible(true);assert.equal(bgm.gain.value,.92);assert.equal(sfx.gain.value,.18,'resume restores current user settings');
scope.setAudible(true,false);assert.equal(bgm.gain.value,0);assert.equal(sfx.gain.value,.18,'keep final native effects, not soundtrack, on cabinet feedback');
context.state='closed';levels.sfx=.5;scope.refresh();assert.equal(sfx.gain.value,.18,'closed cabinet never reopens');
const candidate={round:{entry:{key:'owned'}},pausedAt:now()};
function now(){return 1;}
const owns=(stage,full=false)=>nativeOwnsRushAudio(stage,full,k=>k==='owned');
for(const tag of ['ready','lobby','study','results'])assert.equal(owns({...candidate,tag}),false,tag+' uses shell');
assert.equal(owns({...candidate,tag:'play'}),true,'pause is still inside an owned cabinet');
assert.equal(owns({...candidate,tag:'feedback'}),true,'native result still displays the owned cabinet');
assert.equal(owns({tag:'play',round:{entry:{key:'other'}}}),false);
assert.equal(owns({tag:'lobby'},true),true,'full cabinet opens inside the library state');
console.log('PASS isolated destinations, independently controlled native music/effects and lifecycle ownership');
