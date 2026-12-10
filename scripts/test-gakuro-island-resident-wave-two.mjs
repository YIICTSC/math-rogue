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
  export * from './src/mini-games/gakuro-island/islandSceneModels';
  export * from './src/mini-games/gakuro-island/friendship';
  export * from './src/mini-games/gakuro-island/residentErrands';
 `,resolveDir:process.cwd()},outfile:entry,bundle:true,format:'esm',platform:'node',packages:'external'});
 const m=await import(entry);
 const expected=['komugi','yuzuha','mameta','shion','shizuku','natsume','kokage','azuki','takumi','mizuame','komore','chokora','sango','kinari','suzuna','tsumugi'];
 const uniquePositions=new Map(m.ISLAND_RESIDENT_WAVE_TWO.map(npc=>[npc.id,new Set()]));
 for(const seed of ['ribbon-river','asahi','clover',...Array.from({length:16},(_,i)=>'wave-residents-'+i)]){
  const s=m.createIsland({seed,name:'島',playerName:'検査',mode:'play'}),world=m.getIslandForState(s);
  for(const time of [360,439,500,620,749,951,1199,1290]){
   const people=m.getResidents({...s,clockMinutes:time});
   assert.deepEqual(people.slice(0,expected.length).map(x=>x.id),expected);
   for(const r of people){
    assert.equal(m.canWalk(world,r),true,r.id+' standing on build/water tile');
    uniquePositions.get(r.id)?.add(r.x+','+r.z);
   }
  }
  let state={...s,clockMinutes:570,energy:90};
  for(const npc of m.ISLAND_RESIDENT_WAVE_TWO){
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
  }
 }
 for(const [id,positions] of uniquePositions)assert(positions.size>3,id+' has multiple role/storm positions');
 for(const low of [false,true]){
  const models=m.createIslandModelFactory(low),shapes=[];
  for(const npc of m.ISLAND_RESIDENT_WAVE_TWO){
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
 console.log('PASS 16 active residents, 8 original Wave Two neighbors, 19 islands and several day/weather slots; talk/gift/errand persistence; 8 distinct normal/low meshes.');
}finally{await rm(dir,{recursive:true,force:true});}
