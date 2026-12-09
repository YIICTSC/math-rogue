import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {build} from 'esbuild';

const work=await mkdtemp(join(process.cwd(),'.island-classroom-bank-'));
try{
 await build({entryPoints:['server/islandClassroomMainBank.ts','src/mini-games/gakuro-island/islandClassroomCatalog.ts'],
  outdir:work,outExtension:{'.js':'.mjs'},bundle:true,format:'esm',platform:'node'});
 const modules=await findModules(work);
 const {createClassDeck,availableClassroomCards,readClassDeck,mainBankQuestion}=await import(modules.islandClassroomMainBank);
 const {CLASSROOM_MAIN_UNITS}=await import(modules.islandClassroomCatalog);
 assert.equal(CLASSROOM_MAIN_UNITS.length,12);
 for(const [i,unit] of CLASSROOM_MAIN_UNITS.entries()){
  const source=availableClassroomCards(unit.id);
  const assignment={id:200+i,unit:unit.id,subject:unit.subject,team:0,target:unit.max};
  assert(source.length>=unit.max,unit.id);
  const deck=createClassDeck(assignment);assert.equal(deck.cards.length,unit.max);
  assert.deepEqual(readClassDeck(JSON.parse(JSON.stringify(deck)),assignment),deck);
  assert.equal(new Set(deck.cards.map(x=>x.text)).size,unit.max);
  assert.equal(createClassDeck({...assignment,target:unit.max+1}),null);
  for(const [turn,c] of deck.cards.entries()){
   const official=source.find(row=>row.text===c.text);assert(official);
   const view=mainBankQuestion(assignment,deck,turn);
   assert.equal(view.view.choices[view.correct][0],official.choices[official.answer]);
   assert(!('answer' in view.view)&&!('correct' in view.view)&&!('deck' in view.view));
  }
 }
 assert.equal(createClassDeck({id:1,unit:'MATH_G1_U05',subject:'science',target:1}),null);
 assert.equal(createClassDeck({id:2,unit:'unrecognized-catalog-id',subject:'math',target:1}),null);
 console.log('PASS twelve main-game units: bounded unique text-based decks, official options and scoring, immutable snapshots and no key in learner view.');
}finally{await rm(work,{recursive:true,force:true});}

async function findModules(dir){
 // esbuild preserves the distinction between the browser catalog and the server-only bank.
 return Object.fromEntries(['islandClassroomMainBank','islandClassroomCatalog'].map((name,i)=>[name,pathToFileURL(join(dir,i===0?'server':'src/mini-games/gakuro-island',name+'.mjs')).href]));
}
