import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const dir=await mkdtemp(join(tmpdir(),'gakuro-hometown-'));
try{
 const out=await build({stdin:{contents:['engine','museumHometownData','museumHometown3d','islandCareData'].map(f=>`export * from './src/mini-games/gakuro-island/${f}';`).join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
 const file=join(dir,'test.mjs');await writeFile(file,out.outputFiles[0].contents);const m=await import(pathToFileURL(file).href);
 const faces=[];
 for(const id of m.HOMETOWN_IDS){
  const model=m.makeHometownDiorama(id);let count=0;
  model.root.traverse(o=>{if(o.isMesh){count++;assert(o.position.toArray().every(Number.isFinite));}});
  model.dispose();assert(count>=10);faces.push(count);
  assert(m.HOMETOWN[id].url.startsWith('https://www.city.tomisato.lg.jp/'));
 }
 assert.equal(new Set(faces).size,3);
 const {width,depth,aisleZ}=m.HOMETOWN_ROOM;
 assert.deepEqual([width,depth,aisleZ],[11,8,3]);
 const open=p=>m.hometownWalkable(p);
 for(let z=aisleZ;z<depth;z++)assert(open({x:m.HOMETOWN_DOOR.x,z}));
 for(let x=0;x<width;x++)assert(open({x,z:aisleZ})&&open({x,z:aisleZ-1}));
 for(const stand of m.HOMETOWN_STANDS)assert(!open(stand)&&m.nearHometown({x:stand.x,z:aisleZ-1},stand));
 assert.deepEqual(m.HOMETOWN_STANDS.map(s=>[s.id,s.x,s.number]),[['watermelon',1,1],['bank',5,2],['suehiro',9,3]]);
 for(const mode of ['real','play'])for(let i=0;i<15;i++){
  const base=m.createIsland({seed:'tomisato-exhibit-'+i,mode,name:'Hometown',playerName:'Care'},new Date(2026,11,5,11).valueOf());
  base.coins=38;base.energy=11;
  const door=m.islandFacilityDoor(m.getIslandForState(base),'facility-museum'),d=m.HOMETOWN_STANDS[0],nextTo=p=>({x:p.x,z:p.z+1});
  assert(door);base.position=door;
  const expected=m.writeIslandSave(base);
  assert.equal(m.readIslandSave(expected).hometown,undefined);
  assert.equal(m.hometownWalkable(d),false);
  const donate={kind:'donate',id:'watermelon'},observe=id=>({kind:'observe',id,answer:m.HOMETOWN[id].answer});
  assert.equal(m.actOnHometown(base,nextTo(d),donate).code,'no-produce');
  assert.equal(m.actOnHometown(base,m.HOMETOWN_DOOR,donate).code,'far');
  assert.equal(m.actOnHometown(base,nextTo(d),observe('watermelon')).code,'locked');
  assert.equal(m.actOnHometown({...base,position:{x:0,z:0}},nextTo(d),donate).code,'unavailable');
  base.inventory.tomisatoWatermelon=2;
  const submitted=m.actOnHometown(base,nextTo(d),donate);assert.equal(submitted.code,'donated');
  assert.equal(submitted.next.inventory.tomisatoWatermelon,1);assert.equal(base.inventory.tomisatoWatermelon,2);
  assert.equal(m.actOnHometown(submitted.next,nextTo(d),donate).code,'already');
  const malformed=JSON.parse(m.writeIslandSave(submitted.next));malformed.state.hometown.observed=['fake'];
  assert.equal(m.readIslandSave(JSON.stringify(malformed)),null);
  let working=submitted.next;
  for(const p of m.HOMETOWN_STANDS){
   const wrong=(m.HOMETOWN[p.id].answer+1)%3,actions=[{kind:'observe',id:p.id,answer:wrong},observe(p.id)];
   assert.equal(m.actOnHometown(working,nextTo(p),actions[0]).code,'retry');
   const outcome=m.actOnHometown(working,nextTo(p),actions[1]);assert.equal(outcome.code,'observed');
   assert.equal(m.actOnHometown(outcome.next,nextTo(p),actions[1]).code,'already');
   working=m.readIslandSave(m.writeIslandSave(outcome.next));
  }
  assert.deepEqual(working.hometown,{version:1,donated:true,observed:m.HOMETOWN_IDS});
  assert.equal(working.inventory.tomisatoWatermelon,1);assert.equal(working.energy,11);assert.equal(working.coins,38);
  assert.equal(m.careEvidence(working).museum,true);
  assert.deepEqual(working.position,base.position);
 }
 console.log('PASS 30 island slots, three distinct models, physical-door and stand proximity, optional donation, reply retry, v1 reload and unchanged balance.');
}finally{await rm(dir,{recursive:true,force:true});}
