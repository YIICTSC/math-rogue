import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {build} from 'esbuild';

const temp=await mkdtemp(join(process.cwd(),'.salon-loader-proof-'));
const outfile=join(temp,'main.mjs');
let m;
try{
 await build({stdin:{contents:`
export {ProtagonistModel} from './src/three/protagonistModel';
export {createIslandHeroStyling} from './src/mini-games/gakuro-island/islandHeroStyling';
export {createIslandIndoorAvatar} from './src/mini-games/gakuro-island/islandIndoorAvatar';
export {ISLAND_HEROES} from './src/mini-games/gakuro-island/islandHeroes';
export * from './src/mini-games/gakuro-island/engine';
export * from './src/mini-games/gakuro-island/islandFacilityConstructionActions';
export * from './src/mini-games/gakuro-island/islandClothesActions';
export * from './src/mini-games/gakuro-island/islandSalonActions';
export * from './src/mini-games/gakuro-island/islandSalonData';
export {DISH_IDS} from './src/mini-games/gakuro-island/farmCatalog';
export {CLOTHES} from './src/mini-games/gakuro-island/islandClothesData';
export {default as roles} from './src/three/wardrobeParts.json';
`,resolveDir:process.cwd()},bundle:true,packages:'external',platform:'node',format:'esm',outfile,
 define:{'import.meta.env':'{"BASE_URL":"https://asset-fixture.invalid/"}'}});
 m=await import(pathToFileURL(outfile));
}finally{await rm(temp,{recursive:true,force:true});}

const assets=process.env.ISLAND_WARDROBE_ASSETS??'public/models/sports-wardrobe';
const fetched=new Set();
globalThis.self??=globalThis;
globalThis.ProgressEvent??=class ProgressEvent{constructor(type,properties){Object.assign(this,{type,...properties});}};
const fetchBefore=globalThis.fetch;
globalThis.fetch=async request=>{
 const url=new URL(request.url??request);
 assert.equal(url.origin,'https://asset-fixture.invalid');
 const match=/^\/models\/sports-wardrobe\/([a-z0-9-]+)\.glb$/.exec(url.pathname);
 assert(match,'semantic wardrobe GLB required, no portrait/model fallback: '+url.pathname);
 fetched.add(match[1]);
 const bytes=await readFile(join(assets,match[1]+'.glb'));
 return new Response(bytes,{headers:{'Content-Type':'model/gltf-binary','Content-Length':String(bytes.length)}});
};

const looks=[
 {shape:'clip',tone:'aurora',style:'singleBraid',makeup:'blossomPetals',dye:true},
 {shape:'band',tone:'mint',style:'angledBob',makeup:'snowCrystalStamps',dye:true},
];
const garments=['relayClubTabardSplitBuckle','snowShovelParkaSnowPocketPin'];
const markNames=['blossom','snowCrystal'];
assert.equal(m.HAIR_STYLE_IDS.length,27);
assert.equal(m.HAIR_TONE_IDS.length,30);
assert.equal(m.MAKEUP_LOOK_IDS.length,21);
for(const look of looks)assert.deepEqual(m.readHairLook(look),look);

function codes(p){
 return createHash('sha256').update(Buffer.from(p.array.buffer,p.array.byteOffset,p.array.byteLength)).digest('hex');
}
const describe=(node)=>{
 const acc=[];
 node.traverseVisible(o=>{
  if(o.geometry&&o.material)acc.push([
   ...o.position.toArray(),...o.rotation.toArray(),...o.scale.toArray(),
   ...(Array.isArray(o.material)?o.material:[o.material]).map(mat=>mat.color?.getHexString())
  ]);
 });
 return JSON.stringify(acc);
};
function inspect(root,hair,mark,garment){
 let body;
 root.traverse(o=>{if(o.isSkinnedMesh&&o.geometry.getAttribute('_part'))body=o;});
 assert(body,'semantic wardrobe body loaded');
 const role=new Set(Array.from(body.geometry.index.array).map(i=>m.roles[String(Math.round(body.geometry.getAttribute('_part').getX(i)))]));
 assert(role.has('face')&&role.has('eyes')&&role.has('hands'),'protagonist identity triangles retained');
 const head=body.skeleton.bones.find(o=>o.name==='head');assert(head,'real head bone');
 const replaced=body.children.filter(o=>o.userData.islandGarment);
 assert.equal(replaced.length,garment?1:0);
 if(garment){
  assert.equal(replaced[0].name,'IslandOutfit:'+garment);
  assert.equal(replaced[0].skeleton,body.skeleton);
  assert(!role.has('shirt'),'replacement garment cannot overlay original shirt');
 }else assert(role.has('shirt'),'authored outfit is restored');
 const hairObject=hair?head.getObjectByName('IslandSalonHair:'+hair.style):undefined;
 const markObject=mark?head.getObjectByName('IslandSalonMark:'+mark):undefined;
 if(hair){
  assert(hairObject?.visible&&markObject?.visible,'hair and makeup attached beneath head, not outside the body');
  assert(!role.has('hair_cap'),'replacement hair cannot overlay authored hair');
 }else assert(role.has('hair_cap'),'authored hair is restored');
 return {
  garment:garment?codes(replaced[0].geometry.getAttribute('position')):undefined,
  hair:hairObject?describe(hairObject):undefined,
  makeup:markObject?describe(markObject):undefined,
 };
}

async function roomOf(owner){
 const room=m.createIslandIndoorAvatar(()=>{});
 room.setOwner(owner);room.set(owner.avatar);
 for(let i=0;i<400&&room.style==='loading';i++)await new Promise(resolve=>setTimeout(resolve,3));
 assert.equal(room.style,'model','room uses real protagonist, not portrait');
 return room;
}
async function mapOf(owner){
 // These are the two exact model/styling classes the 3D outdoor scene constructs.
 const hero=new m.ProtagonistModel(),styling=m.createIslandHeroStyling(hero);
 styling.show(owner.clothesWardrobe?.wear,owner.salonStyle?.look);
 await hero.set(owner.avatar);assert(hero.ready&&styling.salonApplied,'outdoor model is ready with real head decoration');
 return {root:hero.root,apply:s=>styling.show(s.clothesWardrobe?.wear,s.salonStyle?.look),dispose:()=>{styling.dispose();hero.dispose();}};
}
function buildShop(state,site){
 const hall=m.getIslandForState(state).entities.find(x=>x.id==='hall');
 const world=m.getIslandForState(state);
 const tile=world.tiles.find(p=>m.canWalk(world,p)&&Math.abs(p.x-hall.x)+Math.abs(p.z-hall.z)===1);
 const standing={...state,position:{x:tile.x,z:tile.z}};
 const built=m.listConstructionParcels(standing,site).map(({lot})=>m.prepareFacilityConstruction(standing,m.constructionChoice(standing,site,lot))).find(x=>x.code==='built');
 assert(built&&built.route.length>1,'shop is actually unlocked and built');
 return {...built.next,position:built.door};
}
const mirror={x:3,z:2};
try{
 for(const [i,{id}] of m.ISLAND_HEROES.entries()){
  const k=i%2,hair=looks[k],mark=markNames[k],first=garments[k],other=garments[1-k];
  const before=m.createIslandWithFacilityPlan({seed:'ribbon-river',mode:'real',name:'Island',playerName:'Tester',avatar:id},new Date(2026,4,5,11).valueOf());
  const world=m.getIslandForState(before);
  const ready={...before,coins:1000,gathered:Object.fromEntries(world.entities.filter(v=>v.item).slice(0,6).map(v=>[v.id,1])),
   recipeJournal:{version:1,made:m.DISH_IDS.slice(0,6)}};
  let state=buildShop(ready,m.CLOTHES);
  const bought=m.confirmClothes(state,mirror,m.clothesQuote(state,first));assert.equal(bought.code,'bought');
  state=buildShop(bought.next,m.SALON);
  const previous=await roomOf(state);
  try{inspect(previous.root,undefined,undefined,first);}finally{previous.dispose();}
  const styled=m.confirmSalon(state,mirror,m.salonRound(state).key,hair);
  assert.equal(styled.code,'styled');
  const saved=m.readIslandSave(m.writeIslandSave(styled.next));
  assert.deepEqual(saved.salonStyle.look,hair);
  assert.equal(saved.clothesWardrobe.wear,first);
  const outdoor=await mapOf(saved),indoor=await roomOf(saved),reopened=await roomOf(m.readIslandSave(m.writeIslandSave(saved)));
  try{
   const a=inspect(outdoor.root,hair,mark,first),b=inspect(indoor.root,hair,mark,first),c=inspect(reopened.root,hair,mark,first);
   assert(a.hair&&a.makeup,'color and mark signatures contain real mesh materials');
   assert.deepEqual(a,b,id+' indoor appearance matches outdoor');
   assert.deepEqual(a,c,id+' appearance matches resumed save');
   // Other purchased appearance changes only the garment; retain all head components.
   const closetState={...saved,clothesWardrobe:{...saved.clothesWardrobe,owned:[...saved.clothesWardrobe.owned,other],wear:other,
     revision:saved.clothesWardrobe.revision+1}};
   const resumedCloset=m.readIslandSave(m.writeIslandSave(closetState));assert(resumedCloset,id);
   outdoor.apply(resumedCloset);indoor.setOwner(resumedCloset);
   const d=inspect(outdoor.root,hair,mark,other);
   assert.notEqual(d.garment,a.garment);
   assert.equal(d.hair,a.hair);assert.equal(d.makeup,a.makeup);
   assert.deepEqual(inspect(indoor.root,hair,mark,other),d);
   const dye=m.confirmSalon(saved,mirror,m.salonRound(saved).key,{...hair,tone:looks[1-k].tone});
   assert.equal(dye.code,'styled');
   const dyedSave=m.readIslandSave(m.writeIslandSave(dye.next));
   assert.equal(dyedSave.salonStyle.look.tone,looks[1-k].tone);
   outdoor.apply(dyedSave);indoor.setOwner(dyedSave);
   const dyed=inspect(outdoor.root,hair,mark,first);
   assert.notEqual(dyed.hair,a.hair,'color-only switch changes actual hair materials');
   assert.equal(dyed.makeup,a.makeup,'changing color leaves the makeup untouched');
   assert.equal(dyed.garment,a.garment,'changing color leaves the outfit untouched');
   assert.deepEqual(inspect(indoor.root,hair,mark,first),dyed);
   const original=m.confirmSalon(saved,mirror,m.salonRound(saved).key,undefined);assert.equal(original.code,'removed');
   indoor.setOwner(original.next);inspect(indoor.root,undefined,undefined,first);
  }finally{reopened.dispose();indoor.dispose();outdoor.dispose();}
 }
 assert.equal(fetched.size,26,'exactly the 26 shipped rigs were loaded');
 console.log('PASS 26 real semantic GLB loaders: before/after, salon purchase preservation, map → facility → save/reopen parity, alternate clothing, color-only edit, and hairstyle restoration.');
}finally{globalThis.fetch=fetchBefore;}
