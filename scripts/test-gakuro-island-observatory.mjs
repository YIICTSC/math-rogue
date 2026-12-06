import assert from 'node:assert/strict';
import {build} from 'esbuild';
const out=await build({stdin:{contents:['engine','islandObservatoryData','islandObservatoryActions'].map(f=>`export * from './src/mini-games/gakuro-island/${f}';`).join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
const phases=m.SKY_PHASES.map(m.phaseModel);
assert.deepEqual(phases.map(p=>p.lit),[0,15,50,85,100,85,50,15]);
assert.deepEqual(phases.map(p=>p.mirror),[false,false,false,false,false,true,true,true]);
assert.equal(phases[2].terminatorScale,0);assert.equal(phases[6].terminatorScale,0);
for(const mode of ['real','play'])for(const seed of ['sunrise-mile','ribbon-river','clover-shores',...Array.from({length:12},(_,i)=>'observatory-'+i)]){
 const s=m.createIsland({seed,mode,name:'月の島',playerName:'旅人'},new Date(2026,11,5,11).valueOf());
 if(mode==='play')s.clockMinutes=11*60;
 const w=m.getIslandForState(s),door=m.islandFacilityDoor(w,'facility-sky');
 assert.equal(m.islandFacilityAt(w,door),'facility-sky');s.position=door;
 assert.equal(m.readIslandSave(m.writeIslandSave(s)).skyLedger,undefined);
 assert.equal(m.recordSkyPhase(s,m.SKY_ENTRY,'new').code,'far');
 const desk={x:3,z:2};
 assert.equal(m.recordSkyPhase(s,desk,'waxingCrescent').code,'wrong-sample');
 assert.equal(m.recordSkyPhase(s,desk,'bad').code,'unavailable');
 assert.equal(m.recordSkyPhase({...s,position:m.islandFacilityDoor(w,'facility-library')},desk,'new').code,'unavailable');
 assert.equal(m.recordSkyPhase({...s,clockMinutes:s.clockMinutes+12*60},desk,'new').code,'closed');
 let next=s;
 for(const p of m.SKY_CARD_PHASES){const r=m.recordSkyPhase(next,desk,p);assert.equal(r.code,'recorded');next=r.next;}
 assert.equal(m.recordSkyPhase(next,desk,'new').code,'already');
 const state=m.readIslandSave(m.writeIslandSave(next));assert.deepEqual(state.skyLedger.recorded,m.SKY_CARD_PHASES);
 assert.deepEqual(state.position,door);assert.equal(state.coins,s.coins);assert.equal(state.energy,s.energy);
 assert.deepEqual(state.inventory,s.inventory);assert.deepEqual(state.museumArt,s.museumArt);assert.deepEqual(state.library,s.library);
 const invalid=JSON.parse(m.writeIslandSave(next));invalid.state.skyLedger.recorded.push('new');
 assert.equal(m.readIslandSave(JSON.stringify(invalid)),null);
}
console.log('PASS eight modeled moon phases, dual lighting directions, 30 save slots, real observatory door, proximity, closure, card deduplication and zero debit.');
