import assert from 'node:assert/strict';
import {build} from 'esbuild';
const b=await build({stdin:{contents:`
 export * from './src/mini-games/gakuro-island/engine';
 export * from './src/mini-games/gakuro-island/islandFieldStations';
 export * from './src/mini-games/gakuro-island/residentMail';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const at=(p)=>p.x+','+p.z;
for(const seed of ['ribbon-river','asahi-bay','clover-shores',...Array.from({length:35},(_,i)=>'stations-'+i)]){
 for(const mode of ['real','play']){
  const old=m.createIsland({seed,name:'島',playerName:'QA',mode});
  const w0=m.getIslandForState(old);
  const candidate=m.islandInitialHomeSites(w0)[0];
  const updated=candidate?m.createIslandWithFacilityPlan({seed,name:'島',playerName:'QA',mode,homeSite:candidate}):old;
  for(const state of [old,updated,m.readIslandSave(m.writeIslandSave(updated))]){
   const world=m.getIslandForState(state), props=m.islandFieldStations(world);
   assert.equal(props.length,2,seed);
   const [board,mail]=props, reserved=m.islandHomeReservedCells(world).map(at);
   assert.notEqual(at(board),at(mail));
   for(const prop of props){
    assert(m.canWalk(world,prop));
    assert(!world.entities.some(t=>at(t)===at(prop)));
    assert(!reserved.includes(at(prop)));
    assert(m.canUseIslandFieldStation(world,prop.id,prop));
    assert(!m.canUseIslandFieldStation(world,prop.id,{x:0,z:0}));
   }
   assert.equal(m.mailboxAvailable({...state,position:mail}),true);
   const sent=m.sendResidentMail({...state,position:mail,energy:20},'komugi','greeting');
   assert.equal(sent.code,'sent');
   assert.equal(sent.state.energy,19);
  }
 }
}
console.log('PASS Field notice board and mailbox: distinct and usable, new and legacy save, 38 seeds × both modes.');
