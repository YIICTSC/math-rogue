import assert from 'node:assert/strict';
import {build} from 'esbuild';
const out=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-island/engine';
export * from './src/mini-games/gakuro-island/islandConsultationActions';
export * from './src/mini-games/gakuro-island/islandConsultationData';
export * from './src/mini-games/gakuro-island/islandPaths';
export * from './src/mini-games/gakuro-island/islandPathHistory';
export * from './src/mini-games/gakuro-island/friendshipCatalog';
export * from './src/mini-games/gakuro-island/islandCafeData';`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
for(const mode of ['real','play'])for(let i=0;i<8;i++){
 const s=m.createIsland({mode,seed:'consult-'+i,name:'相談島',playerName:'旅人'},0),world=m.getIslandForState(s),hall=world.entities.find(e=>e.id==='hall');
 const p=world.tiles.find(p=>m.canWalk(world,p)&&Math.abs(p.x-hall.x)+Math.abs(p.z-hall.z)===1);
 s.position={x:p.x,z:p.z};s.energy=30;s.coins=52;s.inventory.stone=10;
 assert.equal(m.recordConsultation(s,'growing').code,'incomplete');assert.deepEqual(s.consultation,undefined);
 assert.equal(m.recordConsultation(s,'all').code,'unavailable');
 assert.equal(m.previewIslandPath(s,s.position,'seaglass').code,'locked-style');
 const tree={fruit:'apple',planted:1,watered:0,lastWater:0,harvested:0};
 const flower={species:'cosmos',color:'red',planted:1,firstWater:0,watered:0,parent:false};
 const stock={...s,orchard:{version:1,maxDay:1,trees:{0:tree,1:tree}},
  flowerGarden:{version:1,maxDay:1,plants:{0:flower},discovered:[]},friendships:Object.fromEntries(m.RESIDENT_IDS.slice(0,2).map(id=>[id,{points:1,lastTalkDay:1,lastGiftDay:0}])),
  cafe:{version:1,day:1,receipts:[m.cafeRecipe(0,1)]}};
 const r=m.recordConsultation(stock,'growing');assert.equal(r.code,'stamped');
 assert(m.hasConsultationPath(r.next.consultation,'seaglass'));assert(!m.hasConsultationPath(r.next.consultation,'sproutMosaic'));
 assert.equal(m.recordConsultation(r.next,'growing').code,'already');
 const completed=m.recordConsultation(r.next,'welcome').next;
 assert.deepEqual(completed.consultation.stamps,['growing','welcome']);
 assert.equal(completed.coins,s.coins);assert.equal(completed.energy,s.energy);assert.deepEqual(s.inventory,completed.inventory);
 const reload=m.readIslandSave(m.writeIslandSave(completed));assert.deepEqual(reload.consultation,completed.consultation);
 const target=world.tiles.find(p=>m.previewIslandPath({...reload,position:p},p,'sproutMosaic').code==='placeable');
 const position={x:target.x,z:target.z},unlocked={...reload,position};
 assert.equal(m.recordConsultation(unlocked,'connections').code,'unavailable');
 const laid=m.editIslandPath(unlocked,m.createIslandPathHistory(),position,'sproutMosaic');
 assert.equal(laid.code,'placed');assert.equal(laid.state.energy,s.energy-1);assert.equal(laid.state.inventory.stone,9);
 const undone=m.undoIslandPath(laid.state,laid.history);assert.equal(undone.code,'undone');
 assert.equal(m.redoIslandPath(undone.state,undone.history).code,'redone');
 assert.equal(m.redoIslandPath({...undone.state,consultation:undefined},undone.history).code,'locked-style');
 assert.equal(m.readIslandSave(m.writeIslandSave(laid.state)).customPaths[position.x+','+position.z],'sproutMosaic');
 const corrupt=JSON.parse(m.writeIslandSave(laid.state));corrupt.state.consultation.stamps.push('growing');
 assert.equal(m.readIslandSave(JSON.stringify(corrupt)),null);
}
console.log('PASS consultation 16 slots: optional themes, no debit, diminishing payout prevention, both unlock stages, path save and Undo/Redo, old v1 save and replay rejection.');
