// Independent Haqumei dictionary verification; never a runtime or voice provider.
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
import {createHash} from 'node:crypto';
const root='../public/kotoba-chibi/';
const result=await build({stdin:{contents:"export {traditionalGuideStories,traditionalGuideSpoken} from './src/mini-games/traditional-games/guideContent';",resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',write:false,logLevel:'error'});
const {traditionalGuideStories,traditionalGuideSpoken}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64'));
const known=[];
for(const [id,story] of Object.entries(traditionalGuideStories)){
 for(let step=0;step<story.steps.length;step++)known.push({id,line:traditionalGuideSpoken(id,step,null).line});
 for(const answer of [null,story.quiz.correct,(story.quiz.correct+1)%3])known.push({id,line:traditionalGuideSpoken(id,story.steps.length,answer).line});
}
assert.equal(known.length,37*8);
assert.equal(accentRows.length,559);assert.equal(curriculumAccentRows.length,75);assert.equal(islandResidentAccentRows.length+rpgResidentAccentRows.length,775);
const gitBlob=b=>createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex');
assert.equal(gitBlob(fs.readFileSync(new URL(root+'accent-data.mjs',import.meta.url))),'e8738fa0e90f4f1ca6a0ffd1fd2dbc2f2c11bc43');
assert.equal(gitBlob(fs.readFileSync(new URL(root+'curriculum-accent-data.mjs',import.meta.url))),'b570bb71cfd0b115fbd94e0b37c2e1e6d57d92dd');
const pieces=t=>sentences(finished(t)).map(s=>s.normalize('NFKC').trim());
const fullPairs=new Map(),rejectedWhole=[];
for(const {id,line} of known){
 const [ja,,hi]=line;
 assert(!/[\p{Script=Han}a-zA-Z0-9]/u.test(hi),id+' reading not kana: '+hi);
 const authored=pieces(ja),spoken=pieces(hi);
 if(!authored.length||authored.length!==spoken.length){rejectedWhole.push({id,ja,reason:'sentence segmentation'});continue;}
 for(let i=0;i<authored.length;i++){
  const key=JSON.stringify([authored[i],spoken[i]]),refs=fullPairs.get(key)??[];
  refs.push({id,ja,hi,ambiguous:spoken.some((s,j)=>s===spoken[i]&&authored[j]!==authored[i])});fullPairs.set(key,refs);
 }
}
const pairs=[...fullPairs.keys()].map(JSON.parse);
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
const existing=new Map([...accentRows,...curriculumAccentRows,...islandResidentAccentRows,...rpgResidentAccentRows].map(r=>[JSON.stringify(r.slice(0,2)),r]));
const parse=x=>typeof x==='string'?JSON.parse(x):x,eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const phones=l=>l.symbols.filter(x=>x!=='<sp>').map(x=>['A','I','U','E','O'].includes(x)?x.toLowerCase():x);
const pitches=l=>l.symbols.map((s,i)=>[s.toLowerCase(),l.pitch[i]]).filter(([s])=>s!=='<sp>');
const valid=l=>Array.isArray(l?.symbols)&&Array.isArray(l?.pitch)&&l.symbols.length===l.pitch.length&&l.symbols[0]==='<bos>'&&l.symbols.at(-1)==='<eos>'&&!l.symbols.includes('<unk>')&&l.pitch.every(p=>Number.isInteger(p)&&p>=0&&p<=3);
const rows=[],totals={same:0,referenceUnmatched:0,phonesUnmatched:0,existing:0,invalid:0,ambiguous:0,accepted:0},excluded=[];
const skip=(ja,kana,reason)=>{totals[reason]++;excluded.push({ja,kana,reason});};
for(const [ja,kana,marks,words] of independent){
 const key=JSON.stringify([ja,kana]);
 if(fullPairs.get(key).every(r=>r.ambiguous)){skip(ja,kana,'ambiguous');continue;}
 const baseline=parse(original.read_layer1(kana)),target=parse(original.read_layer1(ja)),reference=frontend.layer1(marks,words);
 if(!valid(baseline)||!valid(target)||!reference?.symbols||reference.unknown.length){skip(ja,kana,'invalid');continue;}
 if(!eq(phones(baseline),phones(target))){skip(ja,kana,'phonesUnmatched');continue;}
 if(!eq(target.symbols,reference.symbols)||!eq(target.pitch,reference.stress)){skip(ja,kana,'referenceUnmatched');continue;}
 if(eq(pitches(target),pitches(baseline))){skip(ja,kana,'same');continue;}
 const row=[ja,kana,target.symbols.join(' '),target.pitch.join('')];
 if([...accentRows,...curriculumAccentRows].some(r=>JSON.stringify(r.slice(0,2))===key)||existing.has(key)&&!eq(existing.get(key),row)){skip(ja,kana,'existing');continue;}
 assert(frontend.fromLayer1(target.symbols,target.pitch,engine.pitchValues).unknown.length===0);
 rows.push(row);totals.accepted++;
}
assert.equal(Object.values(totals).reduce((a,b)=>a+b,0),pairs.length);assert(rows.length>0);
const allowed=new Map();
for(const row of rows)for(const ref of fullPairs.get(JSON.stringify(row.slice(0,2)))){
 if(ref.ambiguous)continue;const pair=[ref.ja.normalize('NFKC').trim(),ref.hi.normalize('NFKC').trim()];allowed.set(JSON.stringify(pair),pair);
}
const utterances=[...allowed.values()];
const expected='// Exact traditional-game guide contexts, independent Haqumei 0.12.4 agreement.\nexport const traditionalGuideAccentData = '+JSON.stringify(rows,null,1)+';\n// Only exact whole authored lines enable this scoped dictionary.\nexport const traditionalGuideAccentUtterances = '+JSON.stringify(utterances,null,1)+';\n';
const path=new URL(root+'traditional-guide-accent-data.mjs',import.meta.url);
if(process.argv.includes('--write'))fs.writeFileSync(path,expected);else assert.equal(fs.readFileSync(path,'utf8'),expected,'deterministic independent dictionary');
const report={games:37,spokenCopies:known.length,unique:pairs.length,allowedUtterances:utterances.length,segmentationExcluded:rejectedWhole.length,totals};
if(process.env.ACCENT_REPORT)fs.writeFileSync(process.env.ACCENT_REPORT,JSON.stringify({...report,excluded,rejectedWhole},null,2));
console.log('Traditional guide accent receipt:',JSON.stringify(report));
if(process.argv.includes('--verify-runtime')){
 const {contextualReader}=await import('../public/kotoba-chibi/accent-context.mjs');
 for(const [ja,kana,symbols,pitch] of rows){
  const target={symbols:symbols.split(' '),pitch:Array.from(pitch,Number)},baseline=parse(original.read_layer1(kana));
  const refs=fullPairs.get(JSON.stringify([ja,kana]));
  assert(refs.some(({ja:wholeJa,hi,ambiguous})=>!ambiguous&&eq(parse(contextualReader(original,hi,wholeJa,'traditional-table-guide').read_layer1(kana)),target)),'actual whole traditional line: '+ja);
  assert(eq(parse(contextualReader(original,kana,ja).read_layer1(kana)),baseline),'no scope: '+ja);
  const whole=refs.find(r=>!r.ambiguous);
  assert(eq(parse(contextualReader(original,'みとうろくのぶん。'+whole.hi,'未登録の文。'+whole.ja,'traditional-table-guide').read_layer1(kana)),baseline),'unknown composed sentence: '+ja);
 }
 const sample=rows.find(r=>r[0].length>=10&&r[0].length<=28);assert(sample);
 const whole=fullPairs.get(JSON.stringify(sample.slice(0,2))).find(r=>!r.ambiguous);
 for(const voice of engine.voices){
  const opts={voice,speed:.95};engine.reader=original;const a=engine.speak(whole.hi,opts);
  engine.reader=contextualReader(original,whole.hi,whole.ja,'traditional-table-guide');const b=engine.speak(whole.hi,opts);engine.reader=original;
  assert.equal(a.sampleRate,b.sampleRate);assert(a.audio.every(Number.isFinite)&&b.audio.every(Number.isFinite));assert(a.audio.some(x=>Math.abs(x)>.01)&&b.audio.some(x=>Math.abs(x)>.01));assert(a.audio.length!==b.audio.length||a.audio.some((x,i)=>x!==b.audio[i]));
 }
 console.log('PASS exact whole traditional-game scope, unknown fallback and both real voice A/B PCM');
}
