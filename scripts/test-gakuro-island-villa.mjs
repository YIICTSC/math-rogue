import assert from 'node:assert/strict';
import {build} from 'esbuild';
const b=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-island/islandVillaLayout';
export * from './src/mini-games/gakuro-island/islandVillaStorage';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const id={mode:'real',seed:'komugi-01',createdAt:20000};
const zero=m.emptyVilla();
const place=(plan,item,x,z)=>m.editVilla(plan,{kind:'place',item,point:{x,z}});
assert.strictEqual(place(zero,'bench',1,4),zero,'secondary tile cannot cover door');
assert.strictEqual(place(zero,'bench',4,1),zero,'bench cannot extend past wall');
assert.strictEqual(m.editVilla(zero,{kind:'finish'}),zero);
let plan=place(zero,'bench',1,1);
assert.equal(m.villaPieceAt(plan,{x:2,z:1}).item,'bench');
assert.strictEqual(place(plan,'bench',2,3),plan,'one loan per kind');
assert.strictEqual(place(plan,'lantern',2,1),plan,'furniture cannot overlap either cell');
plan=place(plan,'lantern',3,2);assert.equal(plan.pieces.length,2);
const draft=m.editVilla(plan,{kind:'rotate',item:'bench'});
assert.equal(m.villaPieceAt(draft,{x:1,z:2}).rotation,1);
assert.equal(m.villaPieceAt(draft,{x:2,z:1}),undefined);
assert.strictEqual(m.editVilla(draft,{kind:'move',item:'bench',point:{x:3,z:1}}),draft);
const moved=m.editVilla(draft,{kind:'move',item:'bench',point:{x:1,z:2}});
assert.equal(m.villaPieceAt(moved,{x:1,z:3}).rotation,1);
const done=m.editVilla(moved,{kind:'finish'});assert.equal(done.phase,'finished');
assert.strictEqual(m.editVilla(done,{kind:'rotate',item:'bench'}),done);
const remodel=m.editVilla(done,{kind:'remodel'});assert.deepEqual(remodel,{...done,phase:'design'});
const returned=m.editVilla(remodel,{kind:'remove',item:'bench'});
assert.equal(returned.pieces.length,1);assert(place(returned,'bench',0,1)!==returned);
const walls=[{item:'bench',x:0,z:1,rotation:0},{item:'lantern',x:1,z:0,rotation:0}];
assert.equal(m.canUseVillaLayout(walls),false,'cannot isolate a corner');
const values=new Map();
let blocked=false;
const storage={getItem:k=>values.get(k)??null,setItem(k,v){if(blocked)throw Error('quota');values.set(k,v);}};
assert.deepEqual(m.loadIslandVilla(storage,id),{raw:null,plan:null,damaged:false});
const first=m.writeIslandVilla(storage,id,draft,null);assert(first);
assert.equal(m.writeIslandVilla(storage,id,done,null),null,'stale tab cannot overwrite');
for(const other of [{...id,mode:'play'},{...id,seed:'komugi-02'},{...id,createdAt:20001}]){
 assert.notEqual(m.islandVillaKey(id),m.islandVillaKey(other));
 assert.equal(m.loadIslandVilla(storage,other).plan,null);
 assert.equal(m.parseIslandVilla(first,other),null);
}
blocked=true;assert.equal(m.writeIslandVilla(storage,id,done,first),null);blocked=false;
assert.deepEqual(m.loadIslandVilla(storage,id).plan,draft);
const next=m.writeIslandVilla(storage,id,done,first);assert(next);
assert.deepEqual(m.loadIslandVilla(storage,id).plan,done);
for(const damaged of ['{',JSON.stringify({...JSON.parse(next),pieces:[null]}),JSON.stringify({...JSON.parse(next),phase:'finished',pieces:[]}),JSON.stringify({...JSON.parse(next),pieces:walls})]){
 storage.setItem(m.islandVillaKey(id),damaged);
 assert.deepEqual(m.loadIslandVilla(storage,id),{raw:damaged,plan:null,damaged:true});
}
const corrupt=storage.getItem(m.islandVillaKey(id));
assert(m.writeIslandVilla(storage,id,zero,corrupt),'explicit new request can replace damaged data');
console.log('PASS villa footprint, 2 loans, reachable tiles, finish/remodel, separate identity, corruption and write failure');
