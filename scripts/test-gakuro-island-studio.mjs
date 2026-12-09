import assert from 'node:assert/strict';
import {createServer} from 'vite';
const vite=await createServer({configFile:false,publicDir:false,optimizeDeps:{noDiscovery:true},appType:'custom',server:{middlewareMode:true,hmr:false},logLevel:'error'});
try{
 const S=await vite.ssrLoadModule('/src/mini-games/gakuro-island/islandDesignStudio.ts');
 const id={mode:'real',seed:'ribbon-river',createdAt:1800},foreign={...id,createdAt:1801},map=new Map();
 const storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
 assert.equal(Object.keys(S.STUDIO_JOBS).length,8);
 const ensureFinish=job=>{
  let p=S.newStudio();const [a,b]=S.STUDIO_JOBS[job].items;
  assert.equal(S.studioReady(job,p),false);assert.equal(S.studioPlace(p,a,S.STUDIO_DOOR),p);
  p=S.studioPlace(p,a,16);assert.equal(S.studioPlace(p,b,16),p);
  p=S.studioPlace(p,b,7);assert(S.studioReady(job,p));return p;
 };
 for(const [facility,job] of Object.entries(S.STUDIO_FACILITIES)){
  const plan=ensureFinish(job),draft=S.saveStudio(id,job,null,plan,storage);
  assert(draft);assert.equal(S.finishedStudioAtFacility(id,facility,storage),undefined);
  const saved=S.saveStudio(id,job,draft,{...plan,finished:true},storage);assert(saved);
  assert.equal(S.finishedStudioAtFacility(id,facility,storage),job);assert.equal(S.finishedStudioAtFacility(foreign,facility,storage),undefined);
  assert.equal(S.saveStudio(id,job,draft,plan,storage),null);
  assert.equal(S.saveStudio(id,job,saved,plan,{...storage,setItem(){throw Error('quota');}}),null);
  assert.equal(S.readStudio(id,job,storage).plan.finished,true);
 }
 for(const job of ['yuzuha','mameta','shion'])assert(ensureFinish(job));
 let p=S.studioPlace(S.newStudio(),'bench',1);
 assert.equal(S.studioPlace(p,'lamp',5),p,'never seal off floor tiles');
 p={...ensureFinish('clinic'),finished:true,options:{...p.options,garden:1,site:1}};
 let v=S.studioArrival(p);
 assert.equal(v.tile,23);assert.equal(S.studioWalk(p,v,-1,0),v);assert.equal(S.studioWalk(p,v,1,0),v);
 v=S.studioWalk(p,v,0,-1);v=S.studioWalk(p,v,-1,0);v=S.studioWalk(p,v,0,-1);assert(v.inside);
 v=S.studioWalk(p,v,0,-1);assert.equal(S.studioWalk(p,v,-1,0),v);
 v=S.studioWalk(p,v,0,1);assert.equal(S.studioWalk(p,v,0,1).inside,false);
 console.log('PASS eight designs, complete/legacy/island isolation, failed persistence, blocks, doors, and five mapped facility identities.');
}finally{await vite.close();}
