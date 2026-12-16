import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const dir=await mkdtemp(join(tmpdir(),'gakuro-space-'));
try{
 const out=await build({stdin:{contents:['engine','museumSpaceData'].map(f=>`export * from './src/mini-games/gakuro-island/${f}';`).join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
 const file=join(dir,'test.mjs');await writeFile(file,out.outputFiles[0].contents);const m=await import(pathToFileURL(file).href);
 for(const mode of ['real','play'])for(let seed=0;seed<24;seed++){
  const s=m.createIsland({seed:'starlight-'+seed,mode,name:'Starlight',playerName:'Guide'},new Date(2026,11,5,11).valueOf());
  const legacy=m.writeIslandSave(s);assert.equal(m.readIslandSave(legacy).spaceLog,undefined);
  const stand=m.SPACE_STANDS[0],next={x:stand.x,z:stand.z+1};
  assert.equal(m.recordSpace(s,next,stand.id,1).code,'unavailable');
  let base={...s,position:m.islandFacilityDoor(m.getIslandForState(s),'facility-museum')};
  assert(base.position);
  const old={...base,skyLedger:{version:1,recorded:['full']}};
  base=old;
  for(const q of m.SPACE_STANDS){
   const p={x:q.x,z:q.z+1},a=m.SPACE_EXHIBITS[q.id].correct;
   assert.equal(m.recordSpace(base,q,q.id,a).code,'far');
   assert.equal(m.recordSpace(base,{x:NaN,z:2},q.id,a).code,'far');
   assert.equal(m.recordSpace(base,p,q.id,(a+1)%3).code,'wrong');
   const r=m.recordSpace(base,p,q.id,a);assert.equal(r.code,'saved');
   assert.deepEqual({...r.next,spaceLog:undefined},{...base,spaceLog:undefined});
   base=m.readIslandSave(m.writeIslandSave(r.next));assert.deepEqual(base.skyLedger,old.skyLedger);
   assert.equal(m.recordSpace(base,p,q.id,a).code,'already');
  }
  assert.deepEqual(base.spaceLog.seen,m.SPACE_IDS);
  for(const raw of [{version:2,seen:['orbit']},{version:1,seen:[]},{version:1,seen:['orbit','orbit']},{version:1,seen:['missing']}]){
   assert.equal(m.parseSpaceLog(raw),undefined);
   assert.throws(()=>m.writeIslandSave({...s,spaceLog:raw}));
   assert.equal(m.readIslandSave(JSON.stringify({...JSON.parse(legacy),state:{...JSON.parse(legacy).state,spaceLog:raw}})),null);
  }
 }
 console.log('PASS 48 real/play seeds: 144 space cards, older saves, museum door/proximity, duplicate/wrong rejection, exact inventory, preserved observatory and malformed save rejection.');
}finally{await rm(dir,{recursive:true,force:true});}
