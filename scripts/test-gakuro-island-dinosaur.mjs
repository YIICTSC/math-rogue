import assert from 'node:assert/strict';
import {build} from 'esbuild';
import * as T from 'three';
const out=await build({stdin:{contents:['engine','museumDinosaurData','museumDinosaurActions','museumDinosaur3d','islandDistrictActions'].map(f=>`export * from './src/mini-games/gakuro-island/${f}';`).join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
const modes=['real','play'],seeds=['sunrise-mile','ribbon-river','clover-shores',...Array.from({length:13},(_,i)=>'dino-'+i)];
for(const id of m.DINO_IDS){
 const model=m.createDinoModel(id);const x=new T.Box3().setFromObject(model.root);
 assert.ok(x.max.x-x.min.x>2.5&&x.max.y-x.min.y>1&&x.max.y<3.1);
 let meshes=0;model.root.traverse(o=>{if(o.isMesh)meshes++;});assert.ok(meshes>50&&meshes<210);
 assert.equal(m.DINOSAURS[id].clue.length,3);assert.equal(m.DINOSAURS[id].note.length,3);
 model.dispose();
}
let records=0;
for(const seed of seeds)for(const mode of modes){
 const s=m.createIsland({seed,mode,name:'Museum Island',playerName:'Visitor'},new Date(2026,11,5,11).valueOf());
 const w=m.getIslandForState(s),base=m.islandFacilityDoor(w,'facility-museum');s.position=base;
 s.coins=54;s.energy=21;s.inventory['fossil-fern-imprint']=1;
 let state=m.readIslandSave(m.writeIslandSave(s));assert.equal(state.dinoLedger,undefined);
 const station={x:4,z:4};
 for(const id of m.DINO_IDS){
  const podium=m.DINO_PODIUMS.find(p=>p.id===id),front={x:podium.x,z:podium.z+1};
  assert.equal(m.actOnDino(state,m.DINO_ENTRY,{kind:'restore',id,answer:id}).code,'far');
  assert.equal(m.actOnDino(state,front,{kind:'observe',id}).code,'empty');
  assert.equal(m.actOnDino(state,station,{kind:'restore',id,answer:m.DINO_IDS.find(a=>a!==id)}).code,'mismatch');
  assert.equal(m.actOnDino({...state,position:w.spawn},station,{kind:'restore',id,answer:id}).code,'unavailable');
  const restored=m.actOnDino(state,station,{kind:'restore',id,answer:id});assert.equal(restored.code,'restored');
  assert.equal(m.actOnDino(restored.next,station,{kind:'restore',id,answer:id}).code,'already');
  assert.equal(m.actOnDino(restored.next,station,{kind:'observe',id}).code,'far');
  const observed=m.actOnDino(restored.next,front,{kind:'observe',id});assert.equal(observed.code,'observed');
  assert.equal(m.actOnDino(observed.next,front,{kind:'observe',id}).code,'already');
  state=m.readIslandSave(m.writeIslandSave(observed.next));assert.ok(state);records++;
 }
 assert.deepEqual(state.dinoLedger,{version:1,restored:m.DINO_IDS,observed:m.DINO_IDS});
 assert.deepEqual(state.position,s.position);assert.equal(state.coins,s.coins);assert.equal(state.energy,s.energy);
 for(const k of ['inventory','fossilDonations','fossilLog','museumArt','library','skyLedger'])assert.deepEqual(state[k],s[k]);
 const raw=JSON.parse(m.writeIslandSave(state));raw.state.dinoLedger.restored.pop();
 assert.equal(m.readIslandSave(JSON.stringify(raw)),null);assert.deepEqual(m.readIslandSaveWithBackup(JSON.stringify(raw),m.writeIslandSave(state)),state);
}
// Relocated museum remains the only valid door for each restoration action.
const moved=m.createIsland({seed:'ribbon-river',mode:'play',name:'Museum Island',playerName:'Visitor'});
const w=m.getIslandForState(moved),hall=w.entities.find(e=>e.id==='hall'),old=m.islandFacilityDoor(w,'facility-museum');
moved.position=[{x:hall.x+1,z:hall.z},{x:hall.x-1,z:hall.z}].find(p=>m.canWalk(w,p));
const move=m.prepareDistrictMove(moved,m.newDistrictHistory(),m.districtChoice(moved,'move',{id:'facility-museum',from:'original',to:'garden'}));
assert.equal(move.code,'moved');const target={x:4,z:4},a={kind:'restore',id:'trike',answer:'trike'};
assert.equal(m.actOnDino({...move.next,position:old},target,a).code,'unavailable');
assert.equal(m.actOnDino({...move.next,position:move.newDoor},target,a).code,'restored');
console.log('PASS',records,'restored and observed exhibits with round-trip; four original model bounds/caps, wrong door, wrong answer, old saves, balances and relocated museum.');
