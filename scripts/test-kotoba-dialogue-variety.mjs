import assert from 'node:assert/strict';import {build} from 'esbuild';
const bundle=await build({stdin:{contents:"export * from './src/mini-games/kotoba-life/model';export * from './src/mini-games/kotoba-life/learnedDialogue';export * from './src/mini-games/kotoba-life/dailyDialogue';export * from './src/mini-games/kotoba-life/voice';export * from './src/rpg/residentVoiceSynth';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const a=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const cats=['food','place','activity','feeling','thing','person'];
const groups=[
 ['りんご','おにぎり','いちご','カレー'],
 ['公園','図書館','水族館','うみべ'],
 ['おえかき','さんぽ','読書','つり'],
 ['うれしい','わくわく','しんぱい','ほっとする'],
 ['えほん','星空','かさ','ロボット'],
 ['あおいさん','はる','さくらさん','ゆうき'],
];
const readings={'公園':'こうえん','図書館':'としょかん','水族館':'すいぞくかん','読書':'どくしょ','星空':'ほしぞら'};
const heroes=['mugi','momo','sora','kohaku','pico'],rooms=['sunroom','tatami','loft','seaside','forest','atelier','rainy','attic'];
const stamp=new Date(2026,3,16,10,0);
function seed(hero){
 let state=a.selectCharacter(a.freshState(stamp.getTime()),hero);
 for(let i=0;i<cats.length;i++)for(const w of groups[i]){
  state=a.rechargeEnergy(state,1);const r=a.teachWord(state,w,cats[i],readings[w]||w);
  assert.equal(r.status,'learned');state=r.state;
 }
 return state;
}
function check(d,state){
 const words=a.currentCompanion(state).words;
 for(const line of d.lines){
  assert.ok(line.text.ja.length>0&&line.text.en.length>0);
  assert.ok(!line.text.ja.includes('{0}')&&!line.text.en.includes('{1}'));
  const reading=a.kotobaReading(line.text.ja,words);
  assert.ok(reading&&a.residentVoiceMoras(reading),'readable: '+line.text.ja);
 }
 if(d.learnedWordIds){
  assert.equal(new Set(d.learnedWordIds).size,d.learnedWordIds.length);
  for(const id of d.learnedWordIds){
   const w=words.find(x=>x.id===id);assert.ok(w,'only taught words');
   assert.ok(d.lines.some(l=>l.text.ja.includes('「'+w.value+'」')),'word used in actual dialogue '+w.value+' '+d.chatId);
   assert.ok(d.lines.some(l=>l.text.en.includes(w.value)),'English preserves taught vocabulary');
  }
 }
}
assert.equal(a.LEARNED_RECIPES.length,111);assert.equal(new Set(a.LEARNED_RECIPES.map(x=>x.id)).size,111);
assert.equal(a.DAILY_MOMENTS.length,45);assert.equal(new Set(a.DAILY_MOMENTS.map(x=>x.id)).size,45);
const allSeen=new Set(),metrics=[];
for(let h=0;h<heroes.length;h++){
 let s=seed(heroes[h]);s=a.selectRoom(s,rooms[h]);
 let prior='',learned=0,total=0,two=0,three=0;
 let vocab=new Set(),unique=new Set();
 for(let i=0;i<100;i++){
  const res=a.talk(s,stamp),d=res.dialogue;check(d,s);
  assert.notEqual(d.chatId,prior,'no adjacent repeated topic');prior=d.chatId;allSeen.add(d.chatId);
  unique.add(d.lines.map(x=>x.text.ja).join('\n'));s=res.state;
  if(d.learnedWordIds){learned++;total+=d.learnedWordIds.length;d.learnedWordIds.forEach(id=>vocab.add(id));if(d.learnedWordIds.length>=2)two++;if(d.learnedWordIds.length===3)three++;}
  if(d.choices?.length){const choice=d.choices[i%3].id;const reply=a.respondToDialogue(s,d,choice);check(reply.dialogue,s);assert.equal(reply.state.energy,s.energy);}
  if(i%13===0)s=a.parseState(JSON.parse(JSON.stringify(s)),stamp.getTime());
 }
 console.log(heroes[h],unique.size,learned,total,two,three,vocab.size);assert.equal(learned,80);assert.ok(total>=150);assert.ok(two>=50);assert.ok(three>=20);assert.equal(vocab.size,24);assert.ok(unique.size>=98);assert.ok(a.currentCompanion(s).dialogueHistory.recent.length<=96);
 const old=a.currentCompanion(s).dialogueHistory;
 for(const npc of ['bakery','florist','station'])for(let i=0;i<12;i++){
  const res=a.visitTown(s,npc);check(res.dialogue,s);assert.ok(res.dialogue.learnedWordIds?.length);assert.ok(res.dialogue.lines.some(l=>l.speaker==='npc'));s=res.state;
 }
 assert.notDeepEqual(a.currentCompanion(s).dialogueHistory,old);
 assert.deepEqual(a.parseState(s).companions,s.companions);
 metrics.push({hero:heroes[h],unique:unique.size,learned,total,two,three,wordCoverage:vocab.size,town:36});
}
// A long real rotation should exercise every distinct authored rule with a sufficiently
// diverse vocabulary; assert each authored slot is used in its scene, not in a list.
let s=seed('mugi'),recipeSeen=new Set(),variantSet=new Set();
for(let i=0;i<2000;i++){const res=a.talk(s,stamp);s=res.state;if(res.dialogue.learnedWordIds){recipeSeen.add(res.dialogue.chatId);variantSet.add(res.dialogue.lines.map(x=>x.text.ja).join('\n'));check(res.dialogue,s);}}
assert.equal(recipeSeen.size,a.LEARNED_RECIPES.length,'all recipe families reached in ordinary talk rotation');
assert.ok(variantSet.size>=1400);
const momentSeen=new Set();
for(let month=0;month<12;month++)for(const hour of [1,8,14,19])for(const room of rooms){
 const recent=[];for(let i=0;i<50;i++){
  const d=a.dailyMoment('mugi',room,i,80,recent,new Date(2026,month,15,hour));if(!d)break;
  recent.push(d.id);if(recent.length>24)recent.shift();momentSeen.add(d.id);check(d,a.freshState());
 }
}
assert.equal(momentSeen.size,a.DAILY_MOMENTS.length);
const blocked=['しねよ','ｾｯｸｽ','せ っ く す','f u c k','<img>','ころすぞ'];
for(const value of blocked){
 const fresh=a.freshState(),r=a.teachWord(fresh,value,'thing','ひみつ');assert.equal(r.status,'not-suitable');assert.deepEqual(r.state,fresh);
}
let old=a.freshState();old.companions.mugi.words=[{id:'old-bad',value:'しねよ',category:'food',reading:'しねよ',learnedAt:1},{id:'bad-reading',value:'こんにちは',category:'person',reading:'しねよ',learnedAt:2},{id:'old-good',value:'おにぎり',category:'food',reading:'おにぎり',learnedAt:3}];delete old.companions.mugi.dialogueHistory;
old=a.parseState(old);assert.equal(old.companions.mugi.words.length,3);
for(let i=0;i<30;i++){const r=a.talk(old);old=r.state;assert(!r.dialogue.lines.some(l=>l.text.ja.includes('しねよ')||l.text.ja.includes('「こんにちは」')));}
for(const npc of ['bakery','florist','station']){const r=a.visitTown(old,npc);assert.deepEqual(r.dialogue.learnedWordIds,['old-good']);}
assert(!a.care(old,'feed').dialogue.lines.some(l=>l.text.ja.includes('しねよ')));
assert.notEqual(a.kotobaReading('こんにちは。',old.companions.mugi.words),'しねよ。');
const empty=a.visitTown(a.freshState(),'bakery').dialogue;assert.equal(empty.learnedWordIds,undefined);assert(!empty.lines.some(l=>l.text.ja.includes('覚えたんだ')));
const removed=a.removeWord(s,a.currentCompanion(s).words[0].id);assert.equal(Object.keys(a.currentCompanion(removed).dialogueHistory.uses).length,23);
console.log('REAL dialogue metrics',JSON.stringify(metrics),'learned families',recipeSeen.size,'long rotation distinct',variantSet.size,'season/time/room moments',momentSeen.size);

