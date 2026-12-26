// Reproducible exact source-context accent extension for the 65 nonrecommended Card Club guides.
// The pinned independent dictionary is build-only. Existing 634 common/775 resident rows stay byte-identical.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {build} from 'esbuild';
import {finished,sentences,reader as frontendReader} from '../public/kotoba-chibi/js/frontend.js';
import {load} from '../public/kotoba-chibi/js/tts.mjs';
import {accentRows} from '../public/kotoba-chibi/accent-data.mjs';
import {curriculumAccentRows} from '../public/kotoba-chibi/curriculum-accent-data.mjs';
import {islandResidentAccentRows} from '../public/kotoba-chibi/island-resident-accent-data.mjs';
import {rpgResidentAccentRows} from '../public/kotoba-chibi/rpg-resident-accent-data.mjs';
const result=await build({stdin:{contents:`
 export {extraTutorialStories,allTutorialPairs} from './src/mini-games/card-club/tutorialAll';
 export {withPersonality} from './src/mini-games/card-club/tutorialHosts';`,resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',write:false,logLevel:'error'});
const {extraTutorialStories,allTutorialPairs,withPersonality}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64'));
assert.equal(Object.keys(extraTutorialStories).length,65);
assert.equal(accentRows.length,559);assert.equal(curriculumAccentRows.length,75);
assert.equal(islandResidentAccentRows.length,329);assert.equal(rpgResidentAccentRows.length,446);
const pieces=t=>sentences(finished(t)).map(s=>s.normalize('NFKC').trim());
const whole=t=>t.normalize('NFKC').trim();
const key=(a,b)=>JSON.stringify([a,b]);
const wholePairs=new Map(),fullPairs=new Map(),unaligned=[];
const remember=(id,row)=>{
 const [ja,,kana]=row, spoken=pieces(kana), authored=pieces(ja);const wholeK=key(whole(ja),whole(kana));
 wholePairs.set(wholeK,[whole(ja),whole(kana)]);
 if(spoken.length!==authored.length){unaligned.push(id);return;}
 spoken.forEach((reading,i)=>{const k=key(authored[i],reading);const refs=fullPairs.get(k)??[];refs.push(wholeK);fullPairs.set(k,refs);});
};
for(const [id,story] of Object.entries(extraTutorialStories)){
 const pair=allTutorialPairs[id];
 for(const [kind,side] of [['intro',0],['goal',1],['turn',0],['example',1],['tip',1],['trivia',0]])remember(id+'/'+kind,withPersonality(pair[side],kind,story[kind]));
 for(const k of ['prompt','success','retry'])remember(id+'/quiz-'+k,story.quiz[k]);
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
`],{input:JSON.stringify(pairs),encoding:'utf8',maxBuffer:32*1024*1024}));
const engine=await load('chibi-tts',{base:new URL('../public/kotoba-chibi/',import.meta.url).href});
const original=engine.reader,frontend=frontendReader(engine.synthesizer.symbols());
const existing=new Set([...accentRows,...curriculumAccentRows].map(r=>key(r[0],r[1])));
const resident=new Map([...islandResidentAccentRows,...rpgResidentAccentRows].map(r=>[key(r[0],r[1]),[r[2],r[3]]]));
const parse=x=>typeof x==='string'?JSON.parse(x):x,eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const phone=p=>['A','I','U','E','O'].includes(p)?p.toLowerCase():p;
const phones=l=>l.symbols.filter(x=>x!=='<sp>').map(phone);
const pitches=l=>l.symbols.map((s,i)=>[phone(s),l.pitch[i]]).filter(([s])=>s!=='<sp>');
const rows=[],allow=new Set(),totals={same:0,referenceUnmatched:0,phonesUnmatched:0,existing:0,invalid:0,residentConflict:0,accepted:0};
for(const [ja,kana,marks,words] of independent){
 const k=key(ja,kana);if(existing.has(k)){totals.existing++;continue;}
 const baseline=parse(original.read_layer1(kana)),target=parse(original.read_layer1(ja)),reference=frontend.layer1(marks,words);
 if(!baseline?.symbols||!target?.symbols||!reference?.symbols||reference.unknown.length||target.symbols.includes('<unk>')){totals.invalid++;continue;}
 if(!eq(phones(baseline),phones(target))){totals.phonesUnmatched++;continue;}
 if(!eq(target.symbols,reference.symbols)||!eq(target.pitch,reference.stress)){totals.referenceUnmatched++;continue;}
 if(eq(pitches(target),pitches(baseline))){totals.same++;continue;}
 assert(frontend.fromLayer1(target.symbols,target.pitch,engine.pitchValues).unknown.length===0);
 const encoded=[target.symbols.join(' '),target.pitch.join('')];
 if(resident.has(k)&&!eq(resident.get(k),encoded)){totals.residentConflict++;continue;}
 rows.push([ja,kana,...encoded]);fullPairs.get(k).forEach(x=>allow.add(x));totals.accepted++;
}
assert.equal(Object.values(totals).reduce((a,b)=>a+b,0),pairs.length);
assert(rows.length>100&&allow.size>50);
const utterances=[...allow].map(k=>wholePairs.get(k));
const expected="// Exact nonrecommended Card Club authored pairs. Haqumei 0.12.4 independent dictionary and Chibi context fully agree.\n// Generated by scripts/test-card-club-all-accents.mjs --write. Scope+whole utterance only.\nexport const cardClubAllAccentRows = "+JSON.stringify(rows,null,1)+";\nexport const cardClubAllAccentUtterances = "+JSON.stringify(utterances,null,1)+";\n";
const path=new URL('../public/kotoba-chibi/card-club-all-accent-data.mjs',import.meta.url);
if(process.argv.includes('--write'))fs.writeFileSync(path,expected);
else assert.equal(fs.readFileSync(path,'utf8'),expected,'reproducible exact scope payload');
if(process.argv.includes('--verify-runtime')){
 const {contextualReader}=await import('../public/kotoba-chibi/accent-context.mjs');
 for(const [ja,kana,symbolString,pitchString] of rows){
  const target={symbols:symbolString.split(' '),pitch:Array.from(pitchString,Number)};
  const eligible=fullPairs.get(key(ja,kana)).map(k=>wholePairs.get(k));
  assert(eligible.some(([wholeJa,wholeKana])=>eq(parse(contextualReader(original,wholeKana,wholeJa,'card-club-all').read_layer1(kana)),target)),'actual scoped known pair: '+ja);
  const [wja,wkana]=eligible[0];
  // Other scopes never get a new card-only override; if a legitimate old resident
  // pair/whole happens to match, its preexisting scoped behavior stays authoritative.
  if(!resident.has(key(ja,kana)))assert(eq(parse(contextualReader(original,wkana,wja,'island-resident').read_layer1(kana)),parse(original.read_layer1(kana))));
  const unknownJa=wja+' 未知の追加発話です。',unknownKana=wkana+' みちの ついかはつわです。';
  assert(eq(parse(contextualReader(original,unknownKana,unknownJa,'card-club-all').read_layer1(kana)),parse(original.read_layer1(kana))),'unknown whole fallback');
 }
 const [ja,kana]=rows.find(r=>!resident.has(key(r[0],r[1])));
 const [wja,wkana]=wholePairs.get(fullPairs.get(key(ja,kana))[0]);
 for(const voice of engine.voices){
  const opts={voice,speed:.85};engine.reader=original;const a=engine.speak(wkana,opts);
  engine.reader=contextualReader(original,wkana,wja,'card-club-all');const b=engine.speak(wkana,opts);engine.reader=original;
  assert.equal(a.sampleRate,24000);assert.equal(b.sampleRate,24000);
  assert(a.audio.some(x=>Math.abs(x)>.01)&&b.audio.some(x=>Math.abs(x)>.01)&&a.audio.every(Number.isFinite)&&b.audio.every(Number.isFinite));
  assert(a.audio.length!==b.audio.length||a.audio.some((x,i)=>x!==b.audio[i]),'actual scoped pitch PCM change');
  engine.reader=contextualReader(original,wkana,wja);const fallback=engine.speak(wkana,opts);engine.reader=original;
  assert.deepEqual(fallback.audio,a.audio,'same full utterance without scope retains prior voice');
 }
}
console.log('Card Club fixed authored 65 × 9 copies / '+wholePairs.size+' unique whole utterances / '+pairs.length+' distinct sentences / '+utterances.length+' eligible whole utterances, '+unaligned.length+' unaligned fallback, dictionary decisions '+JSON.stringify(totals));

