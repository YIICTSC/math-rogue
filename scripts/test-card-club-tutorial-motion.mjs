import assert from 'node:assert/strict';
import {build} from 'esbuild';
const result=await build({stdin:{contents:`
 export {tutorialVisuals} from './src/mini-games/card-club/tutorialVisuals';
 export {tutorialStories} from './src/mini-games/card-club/tutorialContent';
 export {visualItem} from './src/mini-games/card-club/tutorialVisualModel';
 export {planDiagram} from './src/mini-games/card-club/tutorialVisualMotion';
`,resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',write:false,logLevel:'error'});
const {tutorialVisuals,planDiagram,tutorialStories,visualItem}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64'));
let scenes=0,groups=0,plays=0,results=0;
const check=(scene,animated=true)=>{
 const p=planDiagram(scene,animated);assert.equal(p.rows.length,scene.rows.length);
 assert(Number.isInteger(p.last)&&p.last>=0&&p.last*p.interval<=2500,JSON.stringify(p));
 const orders=[];
 for(const [i,row] of p.rows.entries()){
  assert.equal(row.items.length,scene.rows[i].items.length);
  assert(row.ready>=row.start&&row.ready<=p.last);
  let last=-1;for(const item of row.items){assert(Number.isInteger(item.beat)&&item.beat>=row.start&&item.beat<=row.ready&&item.beat>=last);last=item.beat;if(item.order)orders.push(item.order);}
  if(row.group){groups++;assert(row.ready>last,'group must finish after the last arriving card');assert(row.items.filter(x=>x.effect==='group').length>=2);}
  if(row.result){results++;assert(row.ready>last,'result is separate from operands');}
 }
 assert.deepEqual(orders,Array.from({length:orders.length},(_,i)=>i+1));plays+=orders.length;
 if(!animated)assert.equal(p.last,0);
 scenes++;return p;
};
for(const visuals of Object.values(tutorialVisuals))for(const v of Object.values(visuals))check(v);
for(const story of Object.values(tutorialStories)){
 const s={kind:'cards',title:story.diagram.label,rows:story.diagram.rows.map(r=>({label:r.label,items:r.cards.map(visualItem)}))};
 check(s);check(s,false);
}
assert.equal(scenes,356);assert(groups>25&&plays>30&&results>100);
// Legal alternatives form one visible hand, not multiple played cards.
const trick=planDiagram(tutorialVisuals.nap['terms-1']);assert.deepEqual(trick.rows[1].items.slice(0,3).map(i=>i.order),[1,2,3]);assert(trick.rows[1].items.slice(0,3).every((i,n,a)=>!n||i.beat>a[n-1].beat));assert(trick.rows[1].result);
const nap=planDiagram(tutorialVisuals.nap['terms-2']);assert.equal(nap.rows[0].items[0].effect,'deal');assert.equal(nap.rows[0].items[0].order,1);
assert.equal(new Set(nap.rows[1].items.map(i=>i.beat)).size,1);assert(nap.rows[1].items.every(i=>!i.order));
const exchange=planDiagram(tutorialVisuals.fipsen.turn);assert(exchange.rows[0].items.every((i,n,a)=>!n||i.beat>a[n-1].beat));
const combination=planDiagram(tutorialVisuals.piquet['terms-2']);assert(combination.rows[0].group&&combination.rows[1].group);
const score=planDiagram(tutorialVisuals.bridge.goal);assert(score.rows[0].result&&score.rows[0].ready>score.rows[0].items.at(-1).beat);
const fact=planDiagram(tutorialVisuals.hombre.trivia);assert(fact.rows.every(r=>r.items.every(i=>i.effect==='fade'&&!i.order)));
console.log('PASS exact motion plan for all 317 conversations + 39 static quizzes; '+groups+' grouping endings, '+plays+' ordered cards, '+results+' calculated/action result endings; hand alternatives stay simultaneous.');
