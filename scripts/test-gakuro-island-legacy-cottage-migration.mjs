import assert from 'node:assert/strict';
import {build} from 'esbuild';
const {outputFiles}=await build({stdin:{contents:`
 export {createIsland,writeIslandSave,readIslandSave,ISLAND_SAVE_KEY,ISLAND_BACKUP_KEY} from './src/mini-games/gakuro-island/engine';
 export {upgradeIslandCottageSave} from './src/mini-games/gakuro-island/islandVisitCottageMigration';
`,loader:'ts',resolveDir:process.cwd()},bundle:true,platform:'node',format:'esm',write:false});
const {createIsland,writeIslandSave,readIslandSave,ISLAND_SAVE_KEY,ISLAND_BACKUP_KEY,upgradeIslandCottageSave}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
const primary=ISLAND_SAVE_KEY,backup=ISLAND_BACKUP_KEY;
const state=createIsland({seed:'ribbon-river',name:'Synthetic island',playerName:'Synthetic owner',mode:'real'},100);
const raw=writeIslandSave(state),saved=readIslandSave(raw),id='a'.repeat(32);
const buildStore=(main=raw,copy=raw)=>{
 const entries=new Map([[primary,main],[backup,copy]]);
 return {getItem:k=>entries.get(k)??null,setItem:(k,v)=>entries.set(k,v)};
};
const call=(storage,active=saved)=>upgradeIslandCottageSave(storage,()=>active,()=>id);
const clean=buildStore(), result=call(clean);
assert.equal(result.code,'ready');
assert.equal(readIslandSave(clean.getItem(primary)).cottageSaveGeneration,id);
const decoded=JSON.parse(clean.getItem(primary));delete decoded.state.cottageSaveGeneration;
assert.deepEqual(decoded,JSON.parse(raw));
assert.equal(clean.getItem(backup),raw);
assert.equal(call(clean).code,'stale');
for(const store of [buildStore(null),buildStore('broken'),buildStore(raw,'broken'),buildStore(raw,writeIslandSave({...saved,seed:'clover-shores'})),buildStore(raw,writeIslandSave({...saved,cottageSaveGeneration:id}))]){
 const original=[store.getItem(primary),store.getItem(backup)];
 assert.equal(call(store).code,'stale');assert.deepEqual([store.getItem(primary),store.getItem(backup)],original);
}
assert.equal(call(buildStore(),{...saved,coins:saved.coins+1}).code,'stale');
assert.equal(call({...buildStore(),setItem(){throw Error('synthetic quota');}}).code,'unavailable');
console.log('Legacy cottage upgrade: unchanged gameplay and backup, round-trip, repeats, wrong slot, dirty, corrupt, quota PASS.');
