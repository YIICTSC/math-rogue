import assert from 'node:assert/strict';
import {build} from 'esbuild';
import fs from 'node:fs/promises';
import crypto from 'node:crypto';
const result=await build({stdin:{contents:`export {tutorialStories} from './src/mini-games/card-club/tutorialContent';export {tutorialHosts,tutorialPairs,withPersonality} from './src/mini-games/card-club/tutorialHosts';export {RECOMMENDED_CLUB_IDS} from './src/mini-games/card-club/recommendedModel';export {cast} from './src/mini-games/kotoba-life/chibi';`,resolveDir:process.cwd(),sourcefile:'tutorial-data.ts'},bundle:true,format:'esm',platform:'node',write:false,logLevel:'error'});
const {tutorialStories:stories,tutorialHosts:hosts,tutorialPairs:pairs,RECOMMENDED_CLUB_IDS:ids,cast,withPersonality}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64'));
assert.equal(ids.length,39);assert.deepEqual([...Object.keys(stories)].sort(),[...ids].sort());assert.deepEqual([...Object.keys(pairs)].sort(),[...ids].sort());
const a=new Set(),b=new Set(),voices=new Set();const checks=[];const kana=/^[ぁ-ゖァ-ヺー・。、！？!? 　（）「」…、，．：:]+$/u;
const checkText=(row,where)=>{assert(Array.isArray(row)&&row.length===3&&row.every(s=>typeof s==='string'&&s.trim()),where);assert(kana.test(row[2]),where+': '+row[2]);};
for(const id of ids){const story=stories[id],pair=pairs[id];a.add(pair[0]);b.add(pair[1]);assert.equal(hosts[pair[0]].side,'left');assert.equal(hosts[pair[1]].side,'right');
 for(const [i,key] of ['intro','goal','turn','example','tip','trivia'].entries()){checkText(story[key],id+' '+key);checkText(withPersonality(pair[i%2],key,story[key]),id+' personality '+key);}
 checkText(story.diagram.label,id+' board label');assert(story.diagram.rows.length>=1&&story.diagram.rows.length<=6);
 for(const row of story.diagram.rows){checkText(row.label,id+' row');assert(row.cards.length>=1&&row.cards.length<=12);for(const card of row.cards)assert(/^(?:[CDHS](?:A|[2-9]|10|J|Q|K)|BACK|JK)$/.test(card),id+' '+card);}
 const q=story.quiz;assert(q.options.length===2||q.options.length===3,id+' quiz choice count');assert(Number.isInteger(q.correct)&&q.correct>=0&&q.correct<3);for(const row of [q.prompt,q.success,q.retry,...q.options])checkText(row,id+' quiz');
 assert(story.sources.length>=1);for(const source of story.sources)assert(typeof source.label==='string'&&source.label&&new URL(source.url).protocol==='https:');
 checks.push(id);
}
assert.equal(a.size,5);assert.equal(b.size,5);assert.equal(Object.keys(hosts).length,10);
for(const [id,host] of Object.entries(hosts)){assert(cast[host.actor],id);const [voice,tempo,rate]=cast[host.actor];voices.add(JSON.stringify([voice,tempo,rate*(host.rate??1)]));for(const text of [host.name,host.role,host.intro,host.lead,host.example,host.trivia])checkText(text,id);
 const bytes=await fs.readFile('public/sprites/card-club/tutorial/host-'+id+'.webp');assert.equal(bytes.toString('ascii',0,4),'RIFF');assert.equal(bytes.toString('ascii',8,12),'WEBP');console.log(id,bytes.length,crypto.createHash('sha256').update(bytes).digest('hex'));}
assert.equal(voices.size,10);
console.log('PASS exact 39 stories / 234 conversations / 39 card diagrams and quizzes / 10 portrait portraits / 10 distinct playback profiles from 2 base voices', checks.join(','));
