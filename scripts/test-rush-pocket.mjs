import {build} from 'esbuild';
import assert from 'node:assert/strict';
const result=await build({stdin:{contents:"export * from './engine';export * from './rushRotation';",resolveDir:process.cwd()+'/src/mini-games/after-school-rush'},bundle:true,write:false,platform:'node',format:'esm'});
const eng=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64'));
const [hop,timing]=eng.POCKET_RUSH_ENTRIES;
assert.equal(eng.rushCategory(hop),'planning');assert.equal(eng.rushCategory(timing),'timing');
for(const entry of [hop,timing]){
 let s=eng.start({kind:'practice',entry},0,42);s=eng.step(s,1500);
 assert.equal(s.tag,'play');
 const num=entry===hop?3:4;
 for(let i=0;i<num;i++){
  const at=entry===hop?1500+(i+1)*250:1500+(i+1)*1720;
  const display=entry.game.mechanic.display(s.round.state,{now:at-1500,before:0,dt:0});
  s=eng.step(s,at,{index:entry===hop?display.buttons.findIndex(x=>x.mark==='good'):display.props[1].text[1]==='TOWEL'?1:0});
 }
 assert.equal(s.tag,'feedback');assert.equal(s.outcome,'clear');
 s=eng.step(s,s.now+3000);assert.equal(s.tag,'results');
}
const seen=new Set();for(let seed=1;seed<=200;seed++)for(let i=0;i<4;i++)for(const slot of [1,3,5])seen.add(eng.rushSpecial(seed,i,slot).key);
assert(seen.has(hop.key)&&seen.has(timing.key));
let missed=eng.start({kind:'practice',entry:timing},0,42);missed=eng.step(missed,1500);missed=eng.step(missed,3500);assert.equal(missed.outcome,'mistake');assert.equal(eng.RUSH_BLOCK,8);
console.log('PASS two practice wins from ready to results; both originals in normal Rush schedule, eight-round blocks');
