import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const result=await build({stdin:{contents:`
 export {CLUB_GAMES,REFERENCE_GAMES,isPlayable} from './src/mini-games/card-club/catalog';
 export {RECOMMENDED_CURRICULUM_IDS} from './src/mini-games/card-club/recommendedModel';
 export {tutorialStories} from './src/mini-games/card-club/tutorialContent';
 export {tutorialVisuals} from './src/mini-games/card-club/tutorialVisuals';
 export {tutorialCurriculum} from './src/mini-games/card-club/tutorialCurriculum';
 export {tutorialHosts,tutorialPairs,withPersonality} from './src/mini-games/card-club/tutorialHosts';
 export {extraTutorialStories,extraTutorialVisuals,allTutorialStories,allTutorialVisuals,allTutorialPairs,hasCardClubGuide} from './src/mini-games/card-club/tutorialAll';
 export {planDiagram} from './src/mini-games/card-club/tutorialVisualMotion';
 export {createClubGame,legalActions,applyAction,viewFor,cpuAction} from './src/mini-games/card-club/engine';
 export {marriagePlayable,marriageValue} from './src/mini-games/card-club/marriageGames';
 export {ecarteStrength} from './src/mini-games/card-club/ecarte';
 export {callBridgePlayable,worldWinner} from './src/mini-games/card-club/worldTricks';
 export {worldPenalty} from './src/mini-games/card-club/worldPenalties';
 export {empatScore} from './src/mini-games/card-club/empatSatu';
 export {suitBalanced,canReturn} from './src/mini-games/card-club/suitmatch';
 export {petrangolaScore} from './src/mini-games/card-club/petrangola';
 export {dogProof} from './src/mini-games/card-club/deductionAndTotals';
`,resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',write:false,logLevel:'error'});
const m=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64'));
const ids=m.CLUB_GAMES.map(x=>x.id),recommended=[...m.RECOMMENDED_CURRICULUM_IDS],newIds=ids.filter(id=>!recommended.includes(id)),sort=x=>[...x].sort();
assert.equal(ids.length,104);assert.equal(new Set(ids).size,104);assert.equal(recommended.length,39);assert.equal(newIds.length,65);
for(const map of [m.allTutorialStories,m.allTutorialVisuals,m.allTutorialPairs])assert.deepEqual(sort(Object.keys(map)),sort(ids));
for(const map of [m.extraTutorialStories,m.extraTutorialVisuals])assert.deepEqual(sort(Object.keys(map)),sort(newIds));
assert(m.REFERENCE_GAMES.filter(g=>!m.isPlayable(g.id)).every(g=>!m.hasCardClubGuide(g.id)));
for(const id of recommended){assert.strictEqual(m.allTutorialStories[id],m.tutorialStories[id]);assert.strictEqual(m.allTutorialVisuals[id],m.tutorialVisuals[id]);assert.strictEqual(m.allTutorialPairs[id],m.tutorialPairs[id]);assert(m.tutorialCurriculum[id]);}
const kana=/^[ぁ-ゖァ-ヺー・。、！？!? 　（）「」…、，．：:＆〜～／]+$/u;
const check=(row,where)=>{assert(Array.isArray(row)&&row.length===3&&row.every(s=>typeof s==='string'&&s.trim()),where);assert(kana.test(row[2]),where+' '+row[2]);};
const cardToken=/^(?:[CDHS](?:A|[2-9]|10|J|Q|K)|BACK|JK)$/;
let scenes=0,rows=0,items=0,groups=0,plays=0,results=0,animated=0,legalActions=0;const hostSet=new Set(),bodySet=new Set();
const keys=['intro','goal','turn','example','tip','trivia'];
const players=n=>Array.from({length:n},(_,i)=>({id:'guide-'+i,name:'Seat '+i,hero:'high-school-warrior',cpu:false}));
for(const id of newIds){
 const story=m.extraTutorialStories[id],visuals=m.extraTutorialVisuals[id],pair=m.allTutorialPairs[id];
 assert(m.hasCardClubGuide(id));assert(!m.tutorialCurriculum[id]);assert.equal(m.tutorialHosts[pair[0]].side,'left');assert.equal(m.tutorialHosts[pair[1]].side,'right');pair.forEach(x=>hostSet.add(x));
 for(const [k,side] of [['intro',0],['goal',1],['turn',0],['example',1],['tip',1],['trivia',0]]){check(story[k],id+'/'+k);check(m.withPersonality(pair[side],k,story[k]),id+'/'+k+' full');assert(story[k][0].length>=18&&story[k][0].length<=140,id+'/'+k+' length='+story[k][0].length);}
 assert(story.sources.length>0&&story.sources.every(s=>s.label&&new URL(s.url).protocol==='https:'));
 check(story.diagram.label,id+' quiz title');assert(story.diagram.rows.length>=1&&story.diagram.rows.length<=3);
 for(const row of story.diagram.rows){check(row.label,id+' quiz row');assert(row.cards.length>=1&&row.cards.length<=8&&row.cards.every(x=>cardToken.test(x)),id+' quiz card capacity');}
 const quiz=story.quiz;assert(quiz.options.length===3&&quiz.correct>=0&&quiz.correct<3);assert(new Set(quiz.options.map(x=>x[0])).size===3);
 for(const q of [quiz.prompt,quiz.success,quiz.retry,...quiz.options])check(q,id+' quiz');
 assert.deepEqual(sort(Object.keys(visuals)),sort(keys));
 const bodies=new Set();
 for(const [k,scene] of Object.entries(visuals)){
  scenes++;assert(['cards','flow','compare','score','fact','seats'].includes(scene.kind));check(scene.title,id+'/'+k+' title');
  const body=JSON.stringify([scene.kind,scene.rows.map(r=>r.items.map(x=>x.raw))]);assert(!bodies.has(body),id+' repeated visual body');bodies.add(body);bodySet.add(body);
  assert(scene.rows.length>=1&&scene.rows.length<=3);
  const p=m.planDiagram(scene),still=m.planDiagram(scene,false);
  assert.equal(still.last,0);assert(p.last>0,id+'/'+k+' static scene');animated++;assert(p.last*p.interval<=2500);assert(p.rows.length===scene.rows.length);
  for(const [i,row] of scene.rows.entries()){rows++;check(row.label,id+'/'+k+' row');assert(row.items.length>=1&&row.items.length<=6);const plan=p.rows[i];assert(plan.ready<=p.last);assert(plan.items.every(x=>x.beat<=plan.ready));
   if(plan.group){groups++;assert(plan.ready>plan.items.at(-1).beat);}
   if(plan.result){results++;assert(plan.ready>plan.items.at(-1).beat);}
   for(const x of plan.items)if(x.order)plays++;
   for(const x of row.items){items++;assert(['normal','good','focus','blocked'].includes(x.tone));if(x.type==='card')assert(cardToken.test(x.card));else if(x.type==='chip')check(x.text,id+'/'+k+' chip');else assert(['>','=','+','-'].includes(x.glyph));}
  }
 }
 const def=m.CLUB_GAMES.find(x=>x.id===id),state=m.createClubGame(id,players(def.defaultPlayers),12345);
 // Real production host model: take a short sequence of legal commands with the
 // existing CPU decision maker. This never modifies a player save or room.
 for(let n=0;n<18&&state.phase!=='result';n++){
  const actions=m.legalActions(state);assert(actions.length,id+' dead opening');const v=m.viewFor(state,state.turn);
  const action=m.cpuAction(v)||actions[0];assert(m.applyAction(state,state.turn,action),id+' failed legal action');legalActions++;
 }
}
assert.equal(scenes,390);assert.equal(hostSet.size,10);assert(bodySet.size>=370,'meaningful game-specific visual body diversity');
assert.equal(animated,390);assert(groups>=16&&plays>=140&&results>=315,'dynamic educational arrivals and calculated outcomes');
// Exact live-rule witnesses for examples in the independent D group.
const code=x=>'CDHS'.indexOf(x[0])*13+['A','2','3','4','5','6','7','8','9','10','J','Q','K'].indexOf(x.slice(1));
const cs=(id,step,row,tone)=>m.extraTutorialVisuals[id][step].rows[row].items.filter(x=>x.type==='card'&&(!tone||x.tone===tone)).map(x=>code(x.card));
assert.deepEqual(m.marriagePlayable('66',cs('66','turn',1).slice(1),[{card:code('D10')}],2,true),[code('DA')]);
assert(m.ecarteStrength(code('SK'))>m.ecarteStrength(code('SQ'))&&m.ecarteStrength(code('SA'))<m.ecarteStrength(code('SQ')));
assert.equal(m.worldWinner(cs('hokm','example',0).map((card,player)=>({card,player})),2),2);
assert.deepEqual(m.callBridgePlayable(cs('callbridge','turn',1),cs('callbridge','turn',0).map(card=>({card}))),[code('S10')]);
assert.equal(['SQ','SK','SA'].reduce((n,x)=>n+m.worldPenalty('blackmaria',code(x)),0),30);
assert.equal(m.worldPenalty('blacklady',code('SQ')),13);
assert.equal(m.worldPenalty('blacklady',code('SA')),0);
assert.equal(m.empatScore(['HA','HK','H6','C3'].map(code)).points,24);
assert(m.suitBalanced(cs('suitmatch','goal',0)));assert(m.canReturn([code('C2'),code('D3')],5));
assert(m.petrangolaScore(cs('petrangola','example',0))>m.petrangolaScore(cs('petrangola','example',1))&&m.petrangolaScore(cs('petrangola','example',1))>m.petrangolaScore(cs('petrangola','example',2)));
assert.equal(m.dogProof(cs('reddog','example',1),code('D7')),code('D9'));
// Known published data and media are not replaced. Source hash checks on the
// declared runtime tables do not fetch sound files.
const gitBlob=p=>{const b=readFileSync(p);return createHash('sha1').update(Buffer.from('blob '+b.length)).update(Buffer.from([0])).update(b).digest('hex')};
for(const [path,expected] of Object.entries({'public/kotoba-chibi/accent-data.mjs':'e8738fa0e90f4f1ca6a0ffd1fd2dbc2f2c11bc43','public/kotoba-chibi/curriculum-accent-data.mjs':'b570bb71cfd0b115fbd94e0b37c2e1e6d57d92dd','public/kotoba-chibi/island-resident-accent-data.mjs':'ef697aefb0f9badd042cd6d14c111d750c109486','public/kotoba-chibi/rpg-resident-accent-data.mjs':'2101d7f14bf97c77970aa63d1f60832d77fbef0d','public/kotoba-chibi/worker.js':'7e584fc310a5df5b8287a17afba675cb2039a58b'}))assert.equal(gitBlob(path),expected,path);
console.log('PASS 104 unique playable guides, original 39 exact objects, 65 new / 390 conversations + 65 quizzes, '+bodySet.size+' distinct animated bodies, '+rows+' rows / '+items+' items / '+groups+' role groups / '+plays+' sequence cards / '+results+' results; '+legalActions+' real legal host actions, all ten hosts, 634+775 prior standard accents intact.');

