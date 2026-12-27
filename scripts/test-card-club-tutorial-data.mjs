import assert from 'node:assert/strict';
import {build} from 'esbuild';
import fs from 'node:fs/promises';
import crypto from 'node:crypto';
const result=await build({stdin:{contents:`export {tutorialStories} from './src/mini-games/card-club/tutorialContent';export {tutorialCurriculum} from './src/mini-games/card-club/tutorialCurriculum';export {tutorialVisuals} from './src/mini-games/card-club/tutorialVisuals';export {tutorialHosts,tutorialPairs,withPersonality} from './src/mini-games/card-club/tutorialHosts';export {RECOMMENDED_CURRICULUM_IDS} from './src/mini-games/card-club/recommendedModel';export {cast} from './src/mini-games/kotoba-life/chibi';`,resolveDir:process.cwd(),sourcefile:'tutorial-data.ts'},bundle:true,format:'esm',platform:'node',write:false,logLevel:'error'});
const {tutorialStories:stories,tutorialCurriculum:curriculum,tutorialVisuals:visuals,tutorialHosts:hosts,tutorialPairs:pairs,RECOMMENDED_CURRICULUM_IDS:ids,cast,withPersonality}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64'));
assert.equal(ids.length,39);assert.deepEqual([...Object.keys(stories)].sort(),[...ids].sort());assert.deepEqual([...Object.keys(pairs)].sort(),[...ids].sort());
assert.deepEqual([...Object.keys(curriculum)].sort(),[...ids].sort());assert.deepEqual([...Object.keys(visuals)].sort(),[...ids].sort());
let visualCount=0,visualRows=0,visualTokens=0,visualLabels=0;const visualKinds=new Set();
const first=new Map(),reviews=new Map();let termLines=0;
const a=new Set(),b=new Set(),voices=new Set();const checks=[];const kana=/^[ぁ-ゖァ-ヺー・。、！？!? 　（）「」…、，．：:]+$/u;
const checkText=(row,where)=>{assert(Array.isArray(row)&&row.length===3&&row.every(s=>typeof s==='string'&&s.trim()),where);assert(kana.test(row[2]),where+': '+row[2]);};
for(const id of ids){const story=stories[id],pair=pairs[id];a.add(pair[0]);b.add(pair[1]);assert.equal(hosts[pair[0]].side,'left');assert.equal(hosts[pair[1]].side,'right');
 for(const [i,key] of ['intro','goal','turn','example','tip','trivia'].entries()){checkText(story[key],id+' '+key);checkText(withPersonality(pair[i%2],key,story[key]),id+' personality '+key);}
 checkText(story.diagram.label,id+' board label');assert(story.diagram.rows.length>=1&&story.diagram.rows.length<=6);
 for(const row of story.diagram.rows){checkText(row.label,id+' row');assert(row.cards.length>=1&&row.cards.length<=12);for(const card of row.cards)assert(/^(?:[CDHS](?:A|[2-9]|10|J|Q|K)|BACK|JK)$/.test(card),id+' '+card);}
 const q=story.quiz;assert(q.options.length===2||q.options.length===3,id+' quiz choice count');assert(Number.isInteger(q.correct)&&q.correct>=0&&q.correct<3);for(const row of [q.prompt,q.success,q.retry,...q.options])checkText(row,id+' quiz');
 assert(story.sources.length>=1);for(const source of story.sources)assert(typeof source.label==='string'&&source.label&&new URL(source.url).protocol==='https:');
 const lesson=curriculum[id];assert(lesson.lines.length>=2&&lesson.lines.length<=4,id);
 const dialogue=lesson.lines.map(x=>x[0]).join(' ');termLines+=lesson.lines.length;
 for(const [i,row] of lesson.lines.entries()){checkText(row,id+' terms '+i);assert(row[0].length<=104,id+' text is too long');}
 for(const word of lesson.introduced){assert(!first.has(word),id+' duplicate first: '+word);assert(dialogue.includes(word),id+' missing first: '+word);first.set(word,id);}
 for(const word of lesson.review){assert(first.has(word)&&first.get(word)!==id,id+' review before first '+word);assert(dialogue.includes(word),id+' missing review: '+word);reviews.set(word,(reviews.get(word)||0)+1);}
 const scenes=visuals[id];assert.deepEqual(Object.keys(scenes).sort(),['intro','goal','turn','tip','trivia',...lesson.lines.map((_,i)=>'terms-'+(i+1))].sort(),id+' exactly one visual for each non-example/quiz step');
 const bodies=new Set();
 const visualText=(t,where)=>{assert(Array.isArray(t)&&t.length===3&&t.every(x=>typeof x==='string'&&x.trim()),where);assert(!/[一-龯A-Za-z]/.test(t[2]),where+' kana '+t[2]);visualLabels++;};
 for(const [name,scene] of Object.entries(scenes)){visualCount++;visualKinds.add(scene.kind);assert(scene.rows.length>=1&&scene.rows.length<=3,id+' '+name);visualText(scene.title,id+' '+name+' title');
  // Different headings alone cannot satisfy the request: compare the structured
  // item lists, including cards, order and meaningful action/status/point chips.
  const body=JSON.stringify([scene.kind,scene.rows.map(row=>row.items.map(item=>item.raw))]);assert(!bodies.has(body),id+' repeats same illustration '+name);bodies.add(body);
  for(const row of scene.rows){visualRows++;visualText(row.label,id+' '+name+' row');assert(row.items.length>=1&&row.items.length<=6);for(const item of row.items){visualTokens++;assert(['normal','good','focus','blocked'].includes(item.tone));if(item.type==='card')assert(/^(?:[CDHS](?:A|[2-9]|10|J|Q|K)|BACK|JK)$/.test(item.card));else if(item.type==='glyph')assert(['>','=','+','-'].includes(item.glyph));else {assert.equal(item.type,'chip');visualText(item.text,id+' '+name+' chip');}}}
 }
 checks.push(id);
}
for(const [term,id] of Object.entries({'トリックテイキング':'nap','マストフォロー':'nap','スカート':'fipsen','キティ':'500','公開ミゼール':'500','ダミー':'bridge','タロン':'hombre','マリッジ':'schnapsen'}))assert.equal(first.get(term),id,term);
assert(curriculum.skat2.review.includes('スカート'));assert(curriculum.schnapsen.review.includes('タロン'));assert(!curriculum.schnapsen.introduced.includes('スカート'));
assert(first.size>=150&&termLines>=81);console.log('PASS cumulative lexicon: '+first.size+' first terms, '+termLines+' new dialogue lines, '+reviews.size+' recalled terms');
assert.equal(visualCount,278);assert.equal(visualCount+ids.length,317);assert.equal(visualKinds.size,6);
const raw=(id,step)=>visuals[id][step].rows.flatMap(r=>r.items.map(i=>i.raw));
for(const tok of ['*H7','+H9','-CA','-S5'])assert(raw('nap','terms-2').includes(tok),'Nap legal follow witness '+tok);
for(const tok of ['BACK','*C7','*BACK','>'])assert(raw('fipsen','terms-1').includes(tok),'Fipsen hidden/public skat witness '+tok);
for(const tok of ['*C10','+CA','-CQ','-HJ','*D10','+H9','-SA','HK','HQ'])assert(raw('schnapsen','terms-2').includes(tok),'Schnapsen closed-stock legal witness '+tok);
for(const tok of ['*HJ','*DJ','+HJ','+DJ'])assert(raw('500','terms-2').includes(tok),'500 effective trump witness '+tok);
for(const tok of ['CQ','SQ','HQ'])assert(raw('piquet','terms-2').includes(tok),'Piquet high-rank set witness '+tok);
assert(visualRows>=700&&visualTokens>=2200);console.log('PASS 317 exact individual conversation visuals (278 new + 39 original examples), 39 preserved quizzes, '+visualRows+' rows / '+visualTokens+' semantic items / '+visualLabels+' trilingual labels');
assert.equal(a.size,5);assert.equal(b.size,5);assert.equal(Object.keys(hosts).length,10);
for(const [id,host] of Object.entries(hosts)){assert(cast[host.actor],id);const [voice,tempo,rate]=cast[host.actor];voices.add(JSON.stringify([voice,tempo,rate*(host.rate??1)]));for(const text of [host.name,host.role,host.intro,host.lead,host.example,host.trivia])checkText(text,id);
 const bytes=await fs.readFile('public/sprites/card-club/tutorial/host-'+id+'.webp');assert.equal(bytes.toString('ascii',0,4),'RIFF');assert.equal(bytes.toString('ascii',8,12),'WEBP');console.log(id,bytes.length,crypto.createHash('sha256').update(bytes).digest('hex'));}
assert.equal(voices.size,10);
console.log('PASS exact 39 stories / 234 conversations / 39 card diagrams and quizzes / 10 portrait portraits / 10 distinct playback profiles from 2 base voices', checks.join(','));
