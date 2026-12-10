import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {build} from 'esbuild';

const dir=await mkdtemp(join(process.cwd(),'.island-residents-'));
const entry=join(dir,'residents.mjs');
try{
 await build({stdin:{contents:`
  export * from './src/mini-games/gakuro-island/engine';
  export * from './src/mini-games/gakuro-island/islandResidentWaveTwo';
  export * from './src/mini-games/gakuro-island/islandResidentWaveThree';
  export * from './src/mini-games/gakuro-island/islandSceneModels';
  export * from './src/mini-games/gakuro-island/friendship';
  export {RESIDENT_IDS} from './src/mini-games/gakuro-island/friendshipCatalog';
  export * from './src/mini-games/gakuro-island/residentErrands';
 `,resolveDir:process.cwd()},outfile:entry,bundle:true,format:'esm',platform:'node',packages:'external'});
 const m=await import(entry);
 const expected=['komugi','yuzuha','mameta','shion','shizuku','natsume','kokage','azuki','takumi','mizuame','komore','chokora','sango','kinari','suzuna','tsumugi'];
 const newcomers=['akane','rakka','kirari','kohaku','tsubame','sumire'];
 const additions=[...m.ISLAND_RESIDENT_WAVE_TWO,...m.ISLAND_RESIDENT_WAVE_THREE];
 assert.deepEqual(m.ISLAND_RESIDENT_WAVE_THREE.map(npc=>npc.id),newcomers);
 assert.deepEqual(m.RESIDENT_IDS.slice(0,22),[...expected,...newcomers]);
 assert.equal(new Set(m.ISLAND_RESIDENT_WAVE_THREE.map(npc=>npc.hours.join())).size,newcomers.length);
 const uniquePositions=new Map(additions.map(npc=>[npc.id,new Set()]));
 for(const seed of ['ribbon-river','asahi','clover',...Array.from({length:16},(_,i)=>'wave-residents-'+i)]){
  const s=m.createIsland({seed,name:'島',playerName:'検査',mode:'play'}),world=m.getIslandForState(s);
  for(const time of [360,439,500,620,749,951,1199,1290]){
   const people=m.getResidents({...s,clockMinutes:time});
   assert.deepEqual(people.slice(0,22).map(x=>x.id),[...expected,...newcomers]);
   for(const r of people){
    assert.equal(m.canWalk(world,r),true,r.id+' standing on build/water tile');
    uniquePositions.get(r.id)?.add(r.x+','+r.z);
   }
  }
  let state={...s,clockMinutes:570,energy:90};
  for(const npc of additions){
   const r=m.getResidents(state).find(p=>p.id===npc.id);
   state={...state,position:{x:r.x,z:r.z}};
   const donation=m.RESIDENT_LIKES[npc.id][0];
   state={...state,inventory:{...state.inventory,[donation]:1}};
   const talk=m.talkToResident(state,npc.id);
   assert.equal(talk.code,'talked');assert.match(talk.message,new RegExp(npc.name));
   const gift=m.giveResidentGift(talk.state,npc.id,donation);
   assert.equal(gift.code,'gifted');assert.equal(gift.liked,true);
   const errand=m.acceptResidentErrand(gift.state,npc.id);assert.equal(errand.code,'accepted');
   state=m.readIslandSave(m.writeIslandSave(errand.state));
   assert.equal(m.residentFriendship(state,npc.id).points,4);
   assert.equal(m.residentErrand(state,npc.id).status,'accepted');
   assert.equal(m.talkToResident(state,npc.id).code,'already-talked');
   if(newcomers.includes(npc.id)){
    const {item,quantity}=m.residentErrand(state,npc.id);
    const delivered=m.deliverResidentErrand({...state,inventory:{...state.inventory,[item]:quantity}},npc.id);
    assert.equal(delivered.code,'delivered');
    state=m.readIslandSave(m.writeIslandSave(delivered.state));
    assert.equal(m.residentErrand(state,npc.id).status,'completed');
    assert.equal(m.residentFriendship(state,npc.id).points,6);
   }
  }
 }
 for(const [id,positions] of uniquePositions)assert(positions.size>3,id+' has multiple role/storm positions');
 for(const low of [false,true]){
  const models=m.createIslandModelFactory(low),shapes=[];
  for(const npc of additions){
   const mesh=models.actor(npc.kind,0);
   mesh.computeBoundingBox();
   const vertices=mesh.getAttribute('position');
   assert(vertices.count>500&&vertices.count<25000,npc.id+' mesh budget');
   assert(mesh.boundingBox.max.y>.72&&mesh.boundingBox.min.y>=-.03);
   shapes.push(Array.from(vertices.array));
   mesh.dispose();
  }
  for(let i=0;i<shapes.length;i++)for(let j=0;j<i;j++)assert.notDeepEqual(shapes[i],shapes[j],'Distinct geometry, not just recolors');
  models.dispose();
 }
 console.log('PASS original 22 residents, preserved order and 6 new permanent neighbors, 19 islands and several day/weather slots; talk/gift/errand persistence; 14 distinct normal/low meshes.');
}finally{await rm(dir,{recursive:true,force:true});}
