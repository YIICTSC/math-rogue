import assert from 'node:assert/strict';
import {build} from 'esbuild';
const {outputFiles:[js]}=await build({stdin:{contents:
 "export * from './src/mini-games/gakuro-island/islandDesignStudio.ts';export * from './src/mini-games/gakuro-island/islandStudioPhoto';",
 resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(js.text).toString('base64'));
const id={mode:'real',seed:'ribbon-river',createdAt:1},slots=new Map();
const store={getItem:k=>slots.get(k)??null,setItem:(k,v)=>slots.set(k,v)};
const plan=m.studioPlace(m.newStudio(),'flower',16);
assert(m.saveStudioPhoto(id,'yuzuha',true,plan,store));
const photo=m.readStudioPhoto(id,'yuzuha',true,store);
assert.deepEqual(photo,{inside:true,plan});
assert.equal(m.readStudioPhoto(id,'yuzuha',false,store),null);
assert.equal(m.readStudioPhoto(id,'shion',true,store),null);
assert.equal(m.readStudioPhoto({...id,createdAt:2},'yuzuha',true,store),null);
assert.equal(m.saveStudioPhoto(id,'yuzuha',false,{...plan,finished:true},store),false);
assert.equal(m.saveStudioPhoto(id,'yuzuha',true,plan,{...store,setItem(){throw Error('quota');}}),false);
assert.deepEqual(m.readStudioPhoto(id,'yuzuha',true,store),photo);
const changed={...plan,options:{...plan.options,garden:2,season:3}};
assert(m.saveStudioPhoto(id,'yuzuha',false,changed,store));
assert.deepEqual(m.readStudioPhoto(id,'yuzuha',false,store),{inside:false,plan:changed});
assert.deepEqual(m.readStudioPhoto(id,'yuzuha',true,store),photo);
console.log('PASS isolated indoor/yard snapshots, validated plan, and failed-write rollback.');
