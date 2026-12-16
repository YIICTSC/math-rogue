import assert from 'node:assert/strict';
import {build} from 'esbuild';
const {outputFiles:[module]}=await build({stdin:{contents:`
 export * from './src/mini-games/gakuro-island/islandDesignCanvasData';
 export * from './src/mini-games/gakuro-island/islandDesignFlagData';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm'});
const m=await import('data:text/javascript;base64,'+Buffer.from(module.text).toString('base64'));
const id={mode:'real',seed:'ribbon-river',createdAt:100};
const map=new Map();let quota=false,removeFail=false;
const storage={getItem:key=>map.get(key)??null,setItem:(key,value)=>{if(quota)throw Error('quota');map.set(key,value);},
 removeItem:key=>{if(removeFail)throw Error('blocked');map.delete(key);}};
const island='gakuro-island-save-v1';map.set(island,'untouched original');
const point={x:5,z:8},first=m.drawDesignLine(m.EMPTY_DESIGN,point,point,'1'),second=m.drawDesignLine(first,point,{x:5,z:10},'2');
const flagKey=m.islandDesignFlagKey(id),designKey=m.islandDesignCanvasKey(id);
assert.notEqual(flagKey,designKey);
const apply=(expected,expectedDesign)=>m.updateIslandDesignFlag(storage,id,expected,{kind:'apply',expectedDesign});
const remove=expected=>m.updateIslandDesignFlag(storage,id,expected,{kind:'remove'});
assert.equal(m.loadIslandDesignFlag(storage,id).code,'empty');assert.equal(apply(null,null).code,'no-design');
const blank=m.saveIslandDesign(storage,id,m.EMPTY_DESIGN,null);assert.equal(apply(null,blank.raw).code,'no-design');
const draft=m.saveIslandDesign(storage,id,first,blank.raw);assert.equal(draft.code,'saved');
assert.equal(m.loadIslandDesignFlag(storage,id).pixels,null,'saving never displays a flag on its own');
const posted=apply(null,draft.raw);assert.equal(posted.code,'posted');assert.equal(posted.flag.pixels,first);
assert.equal(m.loadIslandDesignFlag(storage,id).pixels,first);
const updated=m.saveIslandDesign(storage,id,second,draft.raw);assert.equal(updated.code,'saved');
assert.equal(m.loadIslandDesignFlag(storage,id).pixels,first,'flag is an independent copy');
assert.equal(apply(posted.flag.raw,draft.raw).code,'stale','saved design changed in a different tab');
assert.equal(apply(null,updated.raw).code,'stale','flag changed in a different tab');
quota=true;assert.equal(apply(posted.flag.raw,updated.raw).code,'save-failed');quota=false;
assert.equal(m.loadIslandDesignFlag(storage,id).pixels,first);
const changed=apply(posted.flag.raw,updated.raw);assert.equal(changed.flag.pixels,second);
for(const other of [{...id,mode:'play'},{...id,seed:'clover-shores'},{...id,createdAt:id.createdAt+1}]){
 assert.equal(m.loadIslandDesignFlag(storage,other).code,'empty');
}
removeFail=true;assert.equal(remove(changed.flag.raw).code,'save-failed');removeFail=false;
assert.equal(remove(posted.flag.raw).code,'stale');
assert.equal(remove(changed.flag.raw).code,'removed');
assert.equal(m.loadIslandDesignFlag(storage,id).pixels,null);
assert.equal(m.loadIslandDesign(storage,id).pixels,second);
for(const raw of ['{"version":4}',JSON.stringify({version:1,pixels:'x'.repeat(1024)}),JSON.stringify({version:1,pixels:first,other:'z'.repeat(8192)})]){
 map.set(flagKey,raw);assert.equal(m.loadIslandDesignFlag(storage,id).code,'damaged');assert.equal(apply(raw,updated.raw).code,'damaged');assert.equal(map.get(flagKey),raw);
 assert.equal(remove(raw).code,'removed','explicit repair can remove damaged raw');
}
assert.equal(map.get(island),'untouched original');
console.log('Island flag: saved copy only, explicit post/remove, bounded corrupt recovery, isolation, source/destination CAS and quota');
