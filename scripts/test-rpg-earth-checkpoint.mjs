import assert from 'node:assert/strict';import {mkdtemp,rm,readFile,readdir} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';import {createServer} from 'vite';
const dir=await mkdtemp(join(tmpdir(),'earth-checkpoint-'));const loader=await createServer({publicDir:false,server:{middlewareMode:true,hmr:false,ws:false,watch:null},appType:'custom',logLevel:'error'});
try{
 const C=await loader.ssrLoadModule('/server/earthCheckpoint.ts'),A=await loader.ssrLoadModule('/src/rpg/earthWorld/atlas.ts'),W=await loader.ssrLoadModule('/src/rpg/earthWorld/atlasWorld.ts');
 const p=A.makeEarthProject('Test town',{lat:35.7,lon:140.3}),w=W.createEarthWorld(p);w.started=true;w.voxels.edits={'1000,40,0':'brick','1001,40,0':null};w.voxels.rotations={'1000,40,0':2};w.voxels.revision++;
 const first=C.createEarthCheckpoint(w,dir);await first.flush();
 const row=await C.readEarthConstruction(dir,first.id);assert.equal(row.project.id,p.id);assert.deepEqual(row.edits,w.voxels.edits);assert.equal(row.rotations['1000,40,0'],2);assert(!Object.hasOwn(row,'players'));assert(!Object.hasOwn(row,'resumeToken'));
 w.voxels.edits['1002,40,0']='stone';w.voxels.revision++;await Promise.all([first.flush(),first.flush()]);assert.equal((await C.readEarthConstruction(dir,first.id)).edits['1002,40,0'],'stone');
 const second=C.createEarthCheckpoint(w,dir);await second.flush();assert.notEqual(first.id,second.id);assert.equal((await readdir(dir)).length,2);
 await assert.rejects(()=>C.readEarthConstruction(dir,'../bad'));assert.throws(()=>C.validateEarthConstruction({...row,edits:{'4000,40,0':'brick'}}));assert.throws(()=>C.validateEarthConstruction({...row,edits:{'1000,40,0':'not-a-block'}}));
 assert.deepEqual(await readdir(join(dir,first.id)),['construction.json']);console.log('PASS: private atomic construction checkpoints, readback, independent archive identity and validation');
}finally{await loader.close();await rm(dir,{recursive:true,force:true});}
