import assert from 'node:assert/strict';
import {build} from 'esbuild';
const {outputFiles:[file]}=await build({stdin:{contents:`
 export * from './src/mini-games/gakuro-island/engine';
 export * from './src/mini-games/gakuro-island/farm';
 export * from './src/mini-games/gakuro-island/islandFarmRobot';
`,resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm'});
const m=await import('data:text/javascript;base64,'+Buffer.from(file.text).toString('base64'));
for(const mode of ['real','play']){
 let s=m.createIsland({seed:'ribbon-river',name:'Island',playerName:'Player',mode});
 const plots=m.farmPlots(s),plot=plots[0];
 s={...s,position:{x:plot.x,z:plot.z},energy:3,inventory:{...s.inventory,tomatoSeed:1,wateringCan:1}};
 s=m.sowCrop(s,plot.id,'tomato').state;
 const program=['ifDry','water'],original=m.writeIslandSave(s);
 assert.equal(m.previewFarmRobot(s,plot.id,['water','ifDry']).code,'not-programmed');
 assert.equal(m.previewFarmRobot(s,plot.id,[...program,'water']).code,'not-programmed');
 assert.equal(m.previewFarmRobot({...s,energy:0},plot.id,program).code,'no-energy');
 assert.equal(m.previewFarmRobot({...s,inventory:{...s.inventory,wateringCan:0}},plot.id,program).code,'unavailable');
 assert.equal(m.previewFarmRobot({...s,position:{x:0,z:0}},plot.id,program).code,'unavailable');
 assert.equal(m.previewFarmRobot(s,plots[1].id,program).code,'unavailable');
 const p=m.previewFarmRobot(s,plot.id,program);
 assert.equal(p.code,'ready');assert.equal(m.writeIslandSave(s),original);
 assert.equal(m.confirmFarmRobot({...s,energy:4},plot.id,program,p.token).code,'stale');
 assert.equal(m.confirmFarmRobot({...s,clockMinutes:s.clockMinutes+1440},plot.id,program,p.token).code,'stale');
 assert.equal(m.confirmFarmRobot({...s,mode:mode==='real'?'play':'real'},plot.id,program,p.token).code,'stale');
 assert.equal(m.confirmFarmRobot(s,plot.id,['water','ifDry'],p.token).code,'stale');
 const actual=m.confirmFarmRobot(s,plot.id,program,p.token);
 assert.equal(actual.code,'ready');assert.equal(actual.state.energy,2);
 assert.equal(actual.state.farmPlants[plot.id].waterings,1);
 assert.equal(m.confirmFarmRobot(actual.state,plot.id,program,p.token).code,'stale');
 assert.equal(m.readIslandSave(m.writeIslandSave(actual.state)).farmPlants[plot.id].waterings,1);
 assert.equal(actual.state.inventory,s.inventory);
}
console.log('PASS farming robot isolated preview, stale greenlight, costs and save roundtrip');
