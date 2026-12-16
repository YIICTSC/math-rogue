import assert from 'node:assert/strict';
import {build} from 'esbuild';

const bundle=await build({stdin:{contents:`
 export * from './src/mini-games/gakuro-island/engine';
 export {DISH_IDS} from './src/mini-games/gakuro-island/farmCatalog';
 export {FISH_IDS} from "./src/mini-games/gakuro-island/fishCatalog";
 export * from './src/mini-games/gakuro-island/islandFacilityConstructionActions';
 export * from './src/mini-games/gakuro-island/islandFacilityConstructionData';
 export * from './src/mini-games/gakuro-island/islandConstructionTutorialData';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const value=new Date(2026,11,5,11).valueOf(),names=['mameta','yuzuha','komugi','shion'];
const ids=['facility-park','facility-bank','facility-bakery','facility-cinema'];
const tools=[['paths'],['bridges','outdoor'],['ponds','channel'],['highlands','terrainPlan']];
const round=s=>m.readIslandSave(m.writeIslandSave(s));
for(const seed of ['ribbon-river','sunrise-mile','clover-shores','facility-east'])for(const mode of ['real','play']){
 const setup={seed,mode,name:'Test Island',playerName:'Tester'};
 const fresh=m.createIslandWithFacilityPlan({...setup,guidedConstruction:true},value);
 const legacy=m.createIslandWithFacilityPlan(setup,value);
 assert.equal(legacy.constructionTutorial,undefined);assert.equal(round(legacy).constructionTutorial,undefined);
 assert(Object.keys(m.CONSTRUCTION_TOOL_LEVEL).every(tool=>m.islandConstructionToolUnlocked(legacy.constructionTutorial,tool)));
 assert.deepEqual(round(fresh).constructionTutorial,{version:1,completed:0});
 const world=m.getIslandForState(fresh),hall=world.entities.find(e=>e.id==='hall');
 const plot=world.tiles.find(p=>m.canWalk(world,p)&&Math.abs(p.x-hall.x)+Math.abs(p.z-hall.z)===1);
 const atHall={...fresh,position:{x:plot.x,z:plot.z}};
 for(const tool of Object.keys(m.CONSTRUCTION_TOOL_LEVEL))assert(!m.islandConstructionToolUnlocked(fresh.constructionTutorial,tool));
 assert.equal(m.constructionTutorialStatus(fresh).status,'locked');
 assert.equal(m.acceptConstructionTutorial(fresh,'mameta',1),null);
 assert.equal(m.prepareFacilityConstruction(atHall,m.constructionChoice(atHall,ids[0],0)).code,'locked');
 const sources=world.entities.filter(e=>e.item).slice(0,6);
 let saved={...atHall,gathered:Object.fromEntries(sources.map(e=>[e.id,1])),
  fishLog:Object.fromEntries(m.FISH_IDS.slice(0,6).map(id=>[id,1])),
  recipeJournal:{version:1,made:m.DISH_IDS.slice(0,6)},consultation:{version:1,stamps:['connections','growing','welcome','museum']}};
 assert.equal(m.facilityAchievement(saved).stage,4);
 for(let i=0;i<4;i++){
  const step=i+1,id=ids[i],mentor=names[i],status=m.constructionTutorialStatus(saved);
  assert.equal(status.step,step);assert.equal(status.resident,mentor);assert.equal(status.status,'offered');
  assert.equal(m.facilityConstructionLock(saved,id),'tutorial');
  assert.equal(m.prepareFacilityConstruction(saved,m.constructionChoice(saved,id,0)).code,'tutorial');
  assert.equal(m.acceptConstructionTutorial(saved,mentor,step+1),null);
  const person=m.getResidents(saved).find(r=>r.id===mentor);
  const nearby={...saved,position:{x:person.x,z:person.z}};
  assert.equal(m.acceptConstructionTutorial(nearby,names[(i+1)%4],step),null);
  const accepted=m.acceptConstructionTutorial(nearby,mentor,step);
  assert(accepted);assert.deepEqual(round(accepted).constructionTutorial,{version:1,completed:i,accepted:true});
  assert.equal(m.acceptConstructionTutorial(accepted,mentor,step),null);
  const stage={...accepted,position:saved.position};
  assert.equal(m.facilityConstructionLock(stage,id),null);
  if(i<3)assert.equal(m.facilityConstructionLock(stage,ids[i+1]),'tutorial');
  assert(tools[i].every(tool=>!m.islandConstructionToolUnlocked(stage.constructionTutorial,tool)));
  const free=m.listConstructionParcels(stage,id).map(({lot})=>m.constructionChoice(stage,id,lot)).map(choice=>m.prepareFacilityConstruction(stage,choice)).find(x=>x.code==='built');
  assert(free&&'next' in free);assert.equal(stage.constructionTutorial.completed,i,'preview cannot mutate live state');
  assert.deepEqual(free.next.constructionTutorial,{version:1,completed:step});
  assert.deepEqual(free.next.inventory,stage.inventory);assert.equal(free.next.coins,stage.coins);assert.equal(free.next.energy,stage.energy);
  assert(tools[i].every(tool=>m.islandConstructionToolUnlocked(free.next.constructionTutorial,tool)));
  saved=round(free.next);assert(saved);assert.deepEqual(saved.constructionTutorial,{version:1,completed:step});
 }
 assert.equal(m.constructionTutorialStatus(saved),undefined);
 assert.deepEqual(Object.keys(saved.facilityConstruction.lots).sort(),[...ids].sort());
 const oldFinished={...saved};delete oldFinished.constructionTutorial;
 assert.deepEqual(m.getIslandForState(round(oldFinished)).entities,m.getIslandForState(saved).entities);
 const bad=JSON.parse(m.writeIslandSave(saved));bad.state.constructionTutorial.accepted=true;
 assert.equal(m.readIslandSave(JSON.stringify(bad)),null);
}
console.log('PASS all four residents and unlock stages on four layouts, real/play, save/reload, stale/wrong resident, and legacy preservation');
