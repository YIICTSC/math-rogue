import assert from 'node:assert/strict';
import {build} from 'esbuild';
const bundle=await build({stdin:{contents:"export * from './engine';export * from './rushRotation';export * from './pocket/campaigns';export * from './pocket/campaignModel';",resolveDir:process.cwd()+'/src/mini-games/after-school-rush'},write:false,bundle:true,platform:'node',format:'esm'});
const E=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const keys=E.POCKET_CAMPAIGN_KEYS,store=new Map(), io={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
let p=E.readPocketProgress(keys,io);
for(const k of keys){
 assert.equal(E.advancePocketProgress(p,keys,k,{kind:'encounter',mode:'practice'},io),p);
 assert.equal(E.advancePocketProgress(p,keys,k,{kind:'encounter',mode:'story'},io),p);
 assert.equal(E.advancePocketProgress(p,keys,k,{kind:'result',stage:1,score:123},io),p);
 p=E.advancePocketProgress(p,keys,k,{kind:'encounter',mode:'rush'},io);
 assert.deepEqual(p[k],{bestStage:0,bestScore:0});
 assert.equal(E.advancePocketProgress(p,keys,k,{kind:'encounter',mode:'rush'},io),p);
 p=E.advancePocketProgress(p,keys,k,{kind:'result',stage:5,score:123},io);
 assert.equal(E.advancePocketProgress(p,keys,k,{kind:'result',stage:2,score:50},io),p);
 assert(E.POCKET_CAMPAIGNS[k].stages.length>=6);
 assert(E.RUSH_ENTRIES.some(e=>e.key===k),'Must be a real Rush round');
}
assert.deepEqual(E.readPocketProgress(keys,io),p);
const hopper=E.POCKET_RUSH_ENTRIES.find(e=>e.game.id==='rooftop-tray-leap');
const buckets=E.POCKET_RUSH_ENTRIES.find(e=>e.game.id==='gym-mop-signal');
for(const base of [hopper,buckets])for(const [i,mission] of E.POCKET_CAMPAIGNS[base.key].stages.entries()){
 const entry=mission.configure?.(base)??base;
 let scene=E.step(E.start({kind:'practice',entry},0,mission.seed),1500);
 assert.equal(scene.tag,'play');
 const m=entry.game.mechanic;
 if(base===hopper){
   let logical=0;
   while(scene.tag==='play'){
    logical+=205; assert(logical<3000);
    const sc=m.display(scene.round.state,{now:logical,before:logical,dt:0});
    scene=E.step(scene,1500+logical,{index:sc.buttons.findIndex(p=>p.mark==='good')});
   }
 }else{
   const gap=i>=4?1320:1720;
   for(let j=1;j<=12&&scene.tag==='play';j++){
    const t=j*gap;
    const sc=m.display(scene.round.state,{now:t,before:t,dt:0});
    const action=sc.props[1].text[1];
    scene=E.step(scene,1500+t+(action==='OPEN FLOOR'?231:0),action==='OPEN FLOOR'?undefined:{index:action==='BUCKET'?0:1});
   }
 }
 assert.equal(scene.outcome,'clear',base.key+' STAGE '+(i+1));
}
io.setItem(E.POCKET_PROGRESS_KEY,'{broken');
assert.deepEqual(E.readPocketProgress(keys,io),{});
console.log('PASS discovery mode guards, save/reload and monotonic record, all 12 starter progression stages through actual Rush engine');
