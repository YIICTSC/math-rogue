// Exact fixed RPG resident context only. Haqumei 0.12.4 is a build/test-only
// independent dictionary, not a runtime service or an external voice model.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {build} from 'esbuild';
import {finished,sentences,reader as frontendReader} from '../public/kotoba-chibi/js/frontend.js';
import {load} from '../public/kotoba-chibi/js/tts.mjs';
import {accentRows} from '../public/kotoba-chibi/accent-data.mjs';
import {curriculumAccentRows} from '../public/kotoba-chibi/curriculum-accent-data.mjs';
import {createHash} from 'node:crypto';
const root='../public/kotoba-chibi/';
const data=await build({stdin:{contents:`
export * from './src/rpg/town/dailyDialogue';
export * from './src/rpg/town/outingDialogue';
export * from './src/rpg/town/storyDialogue';
export * from './src/rpg/town/giftDialogue';
export * from './src/rpg/town/reconcileDialogue';
export {FLOWER_REACTIONS,FAVORITE_REACTIONS,DISLIKED_REACTIONS,MEAL_REACTIONS,giftReaction} from './src/rpg/town/conversationCatalog';
export {dailyConversation,outingConversation} from './src/rpg/town/dialogue';`,resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',write:false,logLevel:'error'});
const M=await import('data:text/javascript;base64,'+Buffer.from(data.outputFiles[0].text).toString('base64'));
const inventory={daily:M.DAILY_DIALOGUES.flat(),seasonal:M.SEASONAL_DIALOGUES.flat(2),context:M.CONTEXT_DIALOGUES.flat(2),followup:M.PERSONALITY_FOLLOWUPS.flat(2),farewell:M.BOND_FAREWELLS.flat(2),outings:M.OUTING_DIALOGUES.flat(3),outingIntro:M.OUTING_INTRODUCTIONS.flat(1),outingFarewell:M.OUTING_FAREWELLS.flat(1),stories:M.RESIDENT_STORIES.flatMap(s=>[s.scene,...s.responses]),gift:M.GIFT_FOLLOWUPS.flat(2),reconcile:M.RECONCILE_DIALOGUES.flat()};
// Title is a heading, story choices are the player's spoken selection, not a
// resident utterance. Preserve and count the old 636-copy readability inventory.
const uiOnly=M.RESIDENT_STORIES.flatMap(s=>[s.title,...s.choices]);
const originalCopies=Object.values(inventory).flat();assert.equal(originalCopies.length+uiOnly.length,636);
// These four exported fixed reaction banks are real NPC replies. They were not
// counted in the older 636-copy readability test. Dynamic gift/learned names,
// player inputs, names or substituted content are deliberately not generated.
const supplemental=[...M.FLOWER_REACTIONS,...M.FAVORITE_REACTIONS,...M.DISLIKED_REACTIONS,...M.MEAL_REACTIONS];
// Actual static replies of authored alternative dialogue branches; the synthetic
// unused favorite/gift-name parameter is excluded from the candidate inventory.
const empty={ja:'',en:'',hi:''};
const favor=M.dailyConversation({count:2,offset:0,personality:0,season:0,birthday:false,hungry:false,sad:false,conflict:false,friendship:0,sharedHome:false,favorite:empty});
supplemental.push(favor[1],favor[3]);
const exchange=M.OUTING_DIALOGUES[0][0][0],alternate=M.outingConversation(0,0,0,0,0,1);
supplemental.push(...alternate.slice(exchange.length));
supplemental.push(M.giftReaction(empty,0,0,0,'flower',true)[3]);
const entries=[...Object.entries(inventory).flatMap(([bank,lines])=>lines.map(line=>({bank,line}))),...supplemental.map(line=>({bank:'supplemental',line}))];
assert.equal(accentRows.length,559);assert.equal(curriculumAccentRows.length,75);
const gitBlob=b=>createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex');
assert.equal(gitBlob(fs.readFileSync(new URL(root+'accent-data.mjs',import.meta.url))),'e8738fa0e90f4f1ca6a0ffd1fd2dbc2f2c11bc43');
assert.equal(gitBlob(fs.readFileSync(new URL(root+'curriculum-accent-data.mjs',import.meta.url))),'b570bb71cfd0b115fbd94e0b37c2e1e6d57d92dd');
const pieces=t=>sentences(finished(t)).map(s=>s.normalize('NFKC').trim());
const fullPairs=new Map();const rejectedWhole=[];
for(const {bank,line} of entries){
 const ja=line.ja,hi=line.hi.normalize('NFKC').trim();
 assert(typeof ja==='string'&&ja.length&&typeof hi==='string'&&hi.length&&hi.length<=240,bank+' authored reading');
 const authored=pieces(ja),spoken=pieces(hi);
 if(!authored.length||authored.length!==spoken.length){rejectedWhole.push({bank,ja,reason:'sentence segmentation'});continue;}
 for(let i=0;i<authored.length;i++){
  const key=JSON.stringify([authored[i],spoken[i]]);
  const refs=fullPairs.get(key)??[];refs.push({bank,ja,hi,ambiguous:spoken.some((s,j)=>s===spoken[i]&&authored[j]!==authored[i])});fullPairs.set(key,refs);
 }
}
const pairs=[...fullPairs.keys()].map(k=>JSON.parse(k));
const independent=JSON.parse(execFileSync(process.env.PYTHON||'python3',['-c',`
import json,sys,haqumei,importlib.metadata
assert importlib.metadata.version('haqumei')=='0.12.4'
h=haqumei.Haqumei()
out=[]
for ja,kana in json.load(sys.stdin):
 marks=h.g2p_prosody(ja,format=haqumei.ProsodyFormat.Numeric)
 words='\\n'.join('\\t'.join(map(str,(w.read,w.pron,w.acc,w.mora_size,w.chain_flag))) for w in h.run_frontend(ja))
 out.append([ja,kana,marks,words])
json.dump(out,sys.stdout,ensure_ascii=False)
`],{input:JSON.stringify(pairs),encoding:'utf8',maxBuffer:16*1024*1024}));
const engine=await load('chibi-tts',{base:new URL(root,import.meta.url).href});
assert.equal(engine.pitchValues,4);assert.equal(engine.sampleRate,24000);
const original=engine.reader,frontend=frontendReader(engine.synthesizer.symbols());
const existing=new Set([...accentRows,...curriculumAccentRows].map(r=>JSON.stringify(r.slice(0,2))));
const parse=x=>typeof x==='string'?JSON.parse(x):x;
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const phones=l=>l.symbols.filter(x=>x!=='<sp>').map(x=>['A','I','U','E','O'].includes(x)?x.toLowerCase():x);
const pitches=l=>l.symbols.map((s,i)=>[s.toLowerCase(),l.pitch[i]]).filter(([s])=>s!=='<sp>');
const valid=l=>Array.isArray(l?.symbols)&&Array.isArray(l?.pitch)&&l.symbols.length===l.pitch.length&&l.symbols[0]==='<bos>'&&l.symbols.at(-1)==='<eos>'&&!l.symbols.includes('<unk>')&&l.pitch.every(p=>Number.isInteger(p)&&p>=0&&p<=3);
const rows=[],totals={same:0,referenceUnmatched:0,phonesUnmatched:0,existing:0,invalid:0,ambiguous:0,accepted:0};
const excluded=[];
const skip=(ja,kana,reason)=>{totals[reason]++;excluded.push({ja,kana,reason});};
for(const [ja,kana,marks,words] of independent){
 const key=JSON.stringify([ja,kana]);
 if(existing.has(key)){skip(ja,kana,'existing');continue;}
 if(fullPairs.get(key).every(r=>r.ambiguous)){skip(ja,kana,'ambiguous');continue;}
 const baseline=parse(original.read_layer1(kana)),target=parse(original.read_layer1(ja)),reference=frontend.layer1(marks,words);
 if(!valid(baseline)||!valid(target)||!reference?.symbols||reference.unknown.length){skip(ja,kana,'invalid');continue;}
 if(!eq(phones(baseline),phones(target))){skip(ja,kana,'phonesUnmatched');continue;}
 // Full symbols, phrase boundaries, devoicing and all four pitch levels must
 // independently agree; retain the actual spoken reading and punctuation.
 if(!eq(target.symbols,reference.symbols)||!eq(target.pitch,reference.stress)){skip(ja,kana,'referenceUnmatched');continue;}
 if(eq(pitches(target),pitches(baseline))){skip(ja,kana,'same');continue;}
 assert(frontend.fromLayer1(target.symbols,target.pitch,engine.pitchValues).unknown.length===0);
 rows.push([ja,kana,target.symbols.join(' '),target.pitch.join('')]);totals.accepted++;
}
assert.equal(Object.values(totals).reduce((a,b)=>a+b,0),pairs.length);
assert(rows.length>0);assert.equal(new Set(rows.map(r=>JSON.stringify(r.slice(0,2)))).size,rows.length);
const allowed=new Map();
for(const row of rows)for(const ref of fullPairs.get(JSON.stringify(row.slice(0,2)))){
 if(ref.ambiguous)continue;
 const pair=[ref.ja.normalize('NFKC').trim(),ref.hi.normalize('NFKC').trim()];
 allowed.set(JSON.stringify(pair),pair);
}
const utterances=[...allowed.values()];
const expected='// Exact fixed RPG resident contexts; independently verified by Haqumei 0.12.4.\n// New scoped rows only; the old 634 contexts and reading are unchanged.\nexport const rpgResidentAccentRows = '+JSON.stringify(rows,null,1)+';\n// Whole authored pairs guard against dynamic text with a coincidentally matching sentence.\nexport const rpgResidentAccentUtterances = '+JSON.stringify(utterances,null,1)+';\n';
const path=new URL(root+'rpg-resident-accent-data.mjs',import.meta.url);
if(process.argv.includes('--write'))fs.writeFileSync(path,expected);
else assert.equal(fs.readFileSync(path,'utf8'),expected,'reproducible dictionary rows and punctuation');
const matchedBanks={};for(const row of rows){const refs=fullPairs.get(JSON.stringify(row.slice(0,2)));for(const bank of new Set(refs.map(r=>r.bank)))matchedBanks[bank]=(matchedBanks[bank]||0)+1;}
const report={oldInventory:636,uiOnly:uiOnly.length,spokenBankCopies:originalCopies.length,supplementalCopies:supplemental.length,unique:pairs.length,allowedUtterances:utterances.length,segmentationExcluded:rejectedWhole.length,totals,matchedBanks};
if(process.env.RPG_ACCENT_REPORT)fs.writeFileSync(process.env.RPG_ACCENT_REPORT,JSON.stringify({...report,excluded,rejectedWhole},null,2));
console.log('RPG fixed authored accent dictionary receipt:',JSON.stringify(report));
// Run in the exact combined scoped runtime. Generation does not alter the
// shared worker or previous table. No context or another scope is unchanged.
if(process.argv.includes('--verify-runtime')){
 const {contextualReader}=await import('../public/kotoba-chibi/accent-context.mjs');
 for(const [ja,kana,symbols,pitch] of rows){
  const key=JSON.stringify([ja,kana]),target={symbols:symbols.split(' '),pitch:Array.from(pitch,Number)},baseline=parse(original.read_layer1(kana));
  assert(fullPairs.get(key).some(({ja:wholeJa,hi,ambiguous})=>!ambiguous&&eq(parse(contextualReader(original,hi,wholeJa,'rpg-resident').read_layer1(kana)),target)),'actual full authored resident line: '+ja);
  assert(eq(parse(contextualReader(original,kana,ja).read_layer1(kana)),baseline),'no RPG scope remains original: '+ja);
  assert(eq(parse(contextualReader(original,kana,'未登録の文。','rpg-resident').read_layer1(kana)),baseline),'unknown context remains original: '+ja);
  const whole=fullPairs.get(key).find(r=>!r.ambiguous);
  assert(eq(parse(contextualReader(original,'みとうろくのぶん。'+whole.hi,'未登録の文。'+whole.ja,'rpg-resident').read_layer1(kana)),baseline),'unknown full utterance with matching partial sentence remains original: '+ja);
 }
 const sample=rows.find(r=>r[0].length>=10&&r[0].length<=25);assert(sample);
 const whole=fullPairs.get(JSON.stringify(sample.slice(0,2))).find(r=>!r.ambiguous);
 for(const voice of engine.voices){
  const opts={voice,speed:.95};engine.reader=original;const a=engine.speak(whole.hi,opts);
  engine.reader=contextualReader(original,whole.hi,whole.ja,'rpg-resident');const b=engine.speak(whole.hi,opts);engine.reader=original;
  assert.equal(a.sampleRate,b.sampleRate);assert(a.audio.some(x=>Math.abs(x)>.01)&&b.audio.some(x=>Math.abs(x)>.01));
  assert(a.audio.every(Number.isFinite)&&b.audio.every(Number.isFinite));
  assert(a.audio.length!==b.audio.length||a.audio.some((x,i)=>x!==b.audio[i]),'actual changed pitch PCM');
 }
 console.log('Scoped contextualReader exact full lines, no-scope/unknown fallback and same-voice actual A/B PCM passed.');
}
