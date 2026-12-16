import assert from 'node:assert/strict';
import {build} from 'esbuild';
const bundle=await build({stdin:{contents:`
  export * from './src/mini-games/gakuro-island/engine';
  export * from './src/mini-games/gakuro-island/museum';
  export {FISH_IDS} from './src/mini-games/gakuro-island/fishCatalog';
  export {INSECT_IDS} from './src/mini-games/gakuro-island/insectCatalog';
  export {SEA_IDS} from './src/mini-games/gakuro-island/seaCatalog';
  export {FOSSIL_IDS} from './src/mini-games/gakuro-island/fossilCatalog';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const catalogs={fish:m.FISH_IDS,insect:m.INSECT_IDS,sea:m.SEA_IDS};
const donationKeys={fish:'fishDonations',insect:'insectDonations',sea:'seaDonations'};
for(let i=0;i<12;i++){
 const fresh=m.createIsland({seed:'habitat-'+i,name:'生きもの島',playerName:'みずき',mode:'play'});
 const world=m.getIsland(fresh.seed),hall=world.entities.find(e=>e.id==='hall');
 const position=[[0,1],[1,0],[0,-1],[-1,0]].map(([dx,dz])=>({x:hall.x+dx,z:hall.z+dz})).find(p=>m.canWalk(world,p));
 assert(position);
 const reject=(state,habitat,id,code)=>{
   const result=m.donateHabitatSpecimen(state,habitat,id);
   assert.equal(result.code,code);assert.equal(result.state,state);
 };
 let state={...fresh,position,fossilDonations:{[m.FOSSIL_IDS[0]]:true},
  fishLog:{[m.FISH_IDS[0]]:3},insectLog:{[m.INSECT_IDS[0]]:4},seaLog:{[m.SEA_IDS[0]]:5}};
 const initial={...state};
 for(const [habitat,ids] of Object.entries(catalogs)){
   const key=donationKeys[habitat];
   assert.deepEqual(m.museumHabitatExhibits(state,habitat),ids.map(id=>({id,donated:false})));
   reject(state,habitat,'__proto__','unknown-specimen');
   reject(state,habitat,m.FOSSIL_IDS[0],'unknown-specimen');
   reject(state,habitat,catalogs[habitat==='fish'?'sea':'fish'][0],'unknown-specimen');
   reject(state,habitat,ids[0],'no-item');
   reject({...state,position:{x:0,z:0}},habitat,ids[0],'need-hall');
   reject({...state,position:{x:hall.x,z:hall.z}},habitat,ids[0],'need-hall');
   reject(state,'__proto__',ids[0],'unknown-specimen');
   for(const id of ids){
     const before={...state,inventory:{...state.inventory,[id]:2}};
     const transfer=m.donateHabitatSpecimen(before,habitat,id);
     assert.equal(transfer.code,'donated');
     assert.equal(transfer.specimen,id);
     state=transfer.state;
     assert.equal(state.inventory[id],1);
     assert.equal(before.inventory[id],2);
     assert.equal(state[key][id],true);
     reject(state,habitat,id,'already-donated');
   }
   assert.deepEqual(m.museumHabitatExhibits(state,habitat),ids.map(id=>({id,donated:true})));
 }
 for(const key of ['fossilDonations','fishLog','insectLog','seaLog','seaDays','insectDays','energy','coins'])assert.equal(state[key],initial[key]);
 assert.deepEqual(m.museumHabitatExhibits(state,'__proto__'),[]);
 const raw=m.writeIslandSave(state),legacy=JSON.parse(raw),corrupt=JSON.parse(raw);
 assert.deepEqual(m.readIslandSave(raw),state);
 for(const [habitat,key] of Object.entries(donationKeys)){
   delete legacy.state[key];
   const [a,b]=catalogs[habitat];
   corrupt.state[key]={[a]:true,[b]:1,[m.FOSSIL_IDS[0]]:true,['__proto__']:true};
 }
 const old=m.readIslandSave(JSON.stringify(legacy)),clean=m.readIslandSave(JSON.stringify(corrupt));
 for(const [habitat,key] of Object.entries(donationKeys)){
   assert.deepEqual(old[key],{});
   assert.deepEqual(clean[key],{[catalogs[habitat][0]]:true});
 }
 assert.deepEqual(old.inventory,state.inventory);
 assert.deepEqual(clean.inventory,state.inventory);
 assert.deepEqual(old.fossilDonations,state.fossilDonations);
 assert.deepEqual(m.readIslandSaveWithBackup('broken',raw),state);
}
console.log('PASS all fish/insect/sea donations, exact quantity, rejection integrity, legacy migration, and backup persistence');
