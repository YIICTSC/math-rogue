// Reproduce standard-Japanese-only additions from actual Island's authored page resolver.
// Independent Haqumei 0.12.4 is only a development dependency; runtime remains Chibi.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {build} from 'esbuild';
import ts from 'typescript';
import {finished,sentences,reader as frontendReader} from '../public/kotoba-chibi/js/frontend.js';
import {load} from '../public/kotoba-chibi/js/tts.mjs';
import {accentRows} from '../public/kotoba-chibi/accent-data.mjs';
import {curriculumAccentRows} from '../public/kotoba-chibi/curriculum-accent-data.mjs';

const mods=['islandResidentVoice','islandResidentChibi','friendshipCatalog','residentLifeDialogue','residentDailyScenes','residentSeasonalLines','residentErrandRecords','islandResidentFestivals',...['One','Two','Three','Four','Five','Six','Seven','Eight'].map(x=>'islandResidentWave'+x)];
// Test-only exports of finite authored collections. The shipped modules stay unchanged.
const inspected={
 'residentLifeDialogue.ts':'export const __lifeStatic={topics,seasons,weather,times,moods};',
 'residentSeasonalLines.ts':'export const __seasonalStatic=moments;',
 'residentErrandRecords.ts':'export const __errandIds=Object.keys(ACTIVITIES);',
 'islandResidentVoice.ts':'export const __fallbackLines=[...lines.keys()];'
};
const compiled=await build({stdin:{contents:mods.map(m=>'export * from "./src/mini-games/gakuro-island/'+m+'";').join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node',logLevel:'error',plugins:[{name:'authored-audit',setup(b){
 b.onResolve({filter:/services\/audioService$/},()=>({path:'audio',namespace:'stub'}));
 b.onLoad({filter:/.*/,namespace:'stub'},()=>({contents:'export const audioService={};'}));
 b.onLoad({filter:/(residentLifeDialogue|residentSeasonalLines|residentErrandRecords|islandResidentVoice)\.ts$/},args=>({contents:fs.readFileSync(args.path,'utf8')+'\n'+inspected[args.path.split('/').at(-1)],loader:'ts'}));
}}]});
const a=await import('data:text/javascript;base64,'+Buffer.from(compiled.outputFiles[0].text).toString('base64'));
const ids=Object.keys(a.ISLAND_RESIDENT_CHIBI_PROFILES);assert.equal(ids.length,60);
const pages=new Map(),pageKind=new Map(),lifeJa=new Set();
function add(line,kind,id){
 assert.equal(typeof line.ja,'string');assert.equal(typeof line.reading,'string');
 assert(line.ja.trim()&&line.reading.trim());
 const k=JSON.stringify([line.ja,line.reading]),e=pages.get(k)??{ja:line.ja,reading:line.reading,kinds:new Set,actors:new Set};
 e.kinds.add(kind);if(id)e.actors.add(id);pages.set(k,e);
 const set=pageKind.get(kind)??new Set;set.add(k);pageKind.set(kind,set);
 if(kind==='life')lifeJa.add(line.ja);
}
const seasons=['spring','summer','autumn','winter'],weather=['clear','cloudy','rain','snow'],times=['morning','afternoon','evening','night'],moods=['bright','curious','quiet','tired'];
// Each selector is finite, with at most two fixed variants per condition. Sweep
// all contexts and both day parity/hashed variants with two independent seeds.
// No user names, free input, invented lines or text-only resident messages used.
let contexts=0;
for(const seed of ['resident-accent-A','resident-accent-B'])for(let day=1;day<=8;day++)for(const id of ids)for(const season of seasons)for(const w of weather)for(const time of times)for(const mood of moods){
 const line=a.islandResidentVoiceLine({id,dialogue:'unused',life:{seed,context:{day,season,weather:w,time,mood}}});
 assert.equal(line.lifeTurnCount,5);assert.equal(line.turns.length,5);for(const page of line.turns)add(page,'life',id);contexts++;
}
const {topics,seasons:staticSeasons,weather:staticWeather,times:staticTimes,moods:staticMoods}=a.__lifeStatic;
const authoredLife=new Set();
for(const rows of [...Object.values(topics),...Object.values(staticSeasons),...Object.values(staticWeather)])for(const row of rows)authoredLife.add(row[0]);
for(const row of [...Object.values(staticTimes),...Object.values(staticMoods)])authoredLife.add(row[0]);
for(const name of ['RESIDENT_DAILY_SCENES','RESIDENT_EARLY_NEIGHBOR_SCENES','RESIDENT_ESTABLISHED_NEIGHBOR_SCENES','RESIDENT_ROUTINE_NEIGHBOR_SCENES','RESIDENT_SHORE_NEIGHBOR_SCENES','RESIDENT_LATE_NEIGHBOR_SCENES'])
 for(const scenes of Object.values(a[name]))for(const scene of scenes)authoredLife.add(scene.line[0]);
for(const moments of Object.values(a.__seasonalStatic))for(const moment of moments)for(const row of moment.variants)authoredLife.add(row[0]);
const notReached=[...authoredLife].filter(l=>!lifeJa.has(l));
assert.deepEqual(notReached,[],'each finite authored life variant reached through actual resolver');
const wave=['One','Two','Three','Four','Five','Six','Seven','Eight'].flatMap(n=>a['ISLAND_RESIDENT_WAVE_'+n.toUpperCase()]);
assert.equal(wave.length,56);
const baseKeys=a.__fallbackLines.slice(0,13);assert.equal(baseKeys.length,13);
for(let i=0;i<8;i++)add(a.islandResidentVoiceLine({id:ids[Math.floor(i/2)],dialogue:baseKeys[i]}).turns[0],'legacy',ids[Math.floor(i/2)]);
for(const id of ids)for(const dialogue of baseKeys.slice(8))add(a.islandResidentVoiceLine({id,dialogue}).turns[0],'legacy',id);
for(const npc of wave)for(const dialogue of [npc.greet,npc.chat])add(a.islandResidentVoiceLine({id:npc.id,dialogue}).turns[0],'legacy',npc.id);
for(const id of ids)for(const activity of a.__errandIds){
 const line=a.residentActivityVoiceLine(id,activity);
 if(line)add(line,'activity',id);
}
// The present panel's five literal request/gift utterances are inspected via
// TypeScript AST, so test data cannot drift away from the actual call arguments.
const panelName='src/mini-games/gakuro-island/IslandFriendshipPanel.tsx';
const panel=ts.createSourceFile(panelName,fs.readFileSync(panelName,'utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
let uiLines=0;
function visit(node){
 if(ts.isCallExpression(node)&&ts.isIdentifier(node.expression)&&node.expression.text==='authored'){
  assert(node.arguments.length===3||node.arguments.length===4);
  assert(node.arguments.every(ts.isStringLiteral),'resident speech must be authored text only');
  const [ja,,kana,reading=kana]=node.arguments.map(x=>x.text);
  add({ja,reading},'request-gift');uiLines++;
 }
 ts.forEachChild(node,visit);
}
visit(panel);assert.equal(uiLines,5);
for(const [mood,[ja,,kana]] of Object.entries(a.RESIDENT_FESTIVAL_MOOD_LINE)){
 const reading=kana.replace(/[「」]/g,'').replace(/きょうは/g,'きょうわ');
 for(const host of Object.keys(a.RESIDENT_FESTIVAL_HOSTS))add({ja,reading},'festival',host);
}
const pieces=s=>sentences(finished(s)).map(x=>x.normalize('NFKC').trim());
const fullPairs=new Map(),segmentationFailures=[],ambiguousPages=[];
for(const p of pages.values()){
 const authored=pieces(p.ja),reading=pieces(p.reading);
 if(authored.length!==reading.length){segmentationFailures.push([p.ja,p.reading]);continue;}
 const sameReading=new Map(),ambiguous=new Set;
 for(let i=0;i<reading.length;i++){if(sameReading.has(reading[i])&&sameReading.get(reading[i])!==authored[i])ambiguous.add(reading[i]);sameReading.set(reading[i],authored[i]);}
 if(ambiguous.size)ambiguousPages.push([p.ja,p.reading]);
 for(let i=0;i<reading.length;i++){
  if(ambiguous.has(reading[i]))continue;
  const key=JSON.stringify([authored[i],reading[i]]),refs=fullPairs.get(key)??[];
  refs.push(p);fullPairs.set(key,refs);
 }
}
// Sort by exact JS code units (not machine locale).
const pairs=[...fullPairs.keys()].sort((x,y)=>x<y?-1:x>y?1:0).map(k=>JSON.parse(k));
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
assert.equal(accentRows.length,559);assert.equal(curriculumAccentRows.length,75);
const existing=new Map([...curriculumAccentRows,...accentRows].map(r=>[JSON.stringify(r.slice(0,2)),r]));
assert.equal(existing.size,634);
const engine=await load('chibi-tts',{base:new URL('../public/kotoba-chibi/',import.meta.url).href});
const original=engine.reader,frontend=frontendReader(engine.synthesizer.symbols());
const parse=x=>typeof x==='string'?JSON.parse(x):x,eq=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
const phones=l=>l.symbols.filter(x=>x!=='<sp>').map(x=>['A','I','U','E','O'].includes(x)?x.toLowerCase():x);
const pitches=l=>l.symbols.map((s,i)=>[s.toLowerCase(),l.pitch[i]]).filter(([s])=>s!=='<sp>');
const valid=l=>Array.isArray(l?.symbols)&&Array.isArray(l?.pitch)&&l.symbols.length===l.pitch.length&&l.symbols[0]==='<bos>'&&l.symbols.at(-1)==='<eos>'&&l.pitch.every(p=>Number.isInteger(p)&&p>=0&&p<=3);
const rows=[],totals={same:0,referenceUnmatched:0,phonesUnmatched:0,existing:0,invalid:0,accepted:0},decisions=[];
for(const [ja,kana,marks,words] of independent){
 const key=JSON.stringify([ja,kana]);
 let reason='accepted',baseline,target,reference;
 if(existing.has(key))reason='existing';
 else{
  baseline=parse(original.read_layer1(kana));target=parse(original.read_layer1(ja));reference=frontend.layer1(marks,words);
  if(!valid(baseline)||!valid(target)||!reference?.symbols||reference.unknown.length||target.symbols.includes('<unk>'))reason='invalid';
  else if(!eq(phones(baseline),phones(target)))reason='phonesUnmatched';
  else if(!eq(target.symbols,reference.symbols)||!eq(target.pitch,reference.stress))reason='referenceUnmatched';
  else if(eq(pitches(target),pitches(baseline)))reason='same';
  else{
   assert(frontend.fromLayer1(target.symbols,target.pitch,engine.pitchValues).unknown.length===0);
   rows.push([ja,kana,target.symbols.join(' '),target.pitch.join('')]);
  }
 }
 totals[reason]++;
 decisions.push({ja,kana,reason,actors:[...new Set(fullPairs.get(key).flatMap(p=>[...p.actors]))],kinds:[...new Set(fullPairs.get(key).flatMap(p=>[...p.kinds]))]});
}
assert.equal(Object.values(totals).reduce((x,y)=>x+y,0),pairs.length);
assert.equal(contexts,245760);assert.equal(authoredLife.size,280);assert.equal(pages.size,390);assert.equal(pairs.length,507);
assert.deepEqual(totals,{same:29,referenceUnmatched:84,phonesUnmatched:65,existing:0,invalid:0,accepted:329});
assert.equal(segmentationFailures.length,1);assert.equal(ambiguousPages.length,0);
const utteranceKeys=new Set();
for(const [ja,kana] of rows)for(const p of fullPairs.get(JSON.stringify([ja,kana])))utteranceKeys.add(JSON.stringify([p.ja.normalize('NFKC').trim(),p.reading.normalize('NFKC').trim()]));
const utterances=[...utteranceKeys].sort((x,y)=>x<y?-1:x>y?1:0).map(k=>JSON.parse(k));
const expected='// Island fixed resident utterances only, exact standard-Japanese layers checked against Haqumei 0.12.4.\n// Generated by scripts/test-island-resident-accents.mjs --write.\nexport const islandResidentAccentRows = '+JSON.stringify(rows,null,1)+';\nexport const islandResidentAccentUtterances = '+JSON.stringify(utterances,null,1)+';\n';
const file=new URL('../public/kotoba-chibi/island-resident-accent-data.mjs',import.meta.url);
if(process.argv.includes('--write'))fs.writeFileSync(file,expected);
else assert.equal(fs.readFileSync(file,'utf8'),expected,'deterministic, independently verified data');
const report={contexts,authoredLife:authoredLife.size,pages:pages.size,kinds:Object.fromEntries([...pageKind].map(([k,v])=>[k,v.size])),segmentationFailures,ambiguousPages,pairs:pairs.length,eligibleWholeUtterances:utterances.length,totals,decisions};
if(process.env.ISLAND_ACCENT_AUDIT)fs.writeFileSync(process.env.ISLAND_ACCENT_AUDIT,JSON.stringify(report,null,2));
console.log('Island authored fixed pages / exact standard-Japanese accent proof',JSON.stringify({...report,decisions:undefined,segmentationFailures:segmentationFailures.length,ambiguousPages:ambiguousPages.length}));
if(process.argv.includes('--write'))process.exit(0);
const {contextualReader}=await import('../public/kotoba-chibi/accent-context.mjs');
for(const [ja,kana] of segmentationFailures)
 assert.equal(contextualReader(original,kana,ja,'island-resident'),original,'unalignable authored page remains unchanged');
const {rpgResidentAccentRows}=await import('../public/kotoba-chibi/rpg-resident-accent-data.mjs');
const rpgKeys=new Set(rpgResidentAccentRows.map(r=>JSON.stringify(r.slice(0,2))));
assert(rows.every(r=>!rpgKeys.has(JSON.stringify(r.slice(0,2)))),'both resident additions are non-overlapping');
for(const [ja,kana,symbolString,pitchString] of rows){
 const key=JSON.stringify([ja,kana]),target={symbols:symbolString.split(' '),pitch:Array.from(pitchString,Number)};
 assert(fullPairs.get(key).some(p=>eq(parse(contextualReader(original,p.reading,p.ja,'island-resident').read_layer1(kana)),target)),'actual visible guarded page: '+ja);
 assert(eq(contextualReader(original,kana,'これは別の文。','island-resident').read_layer1(kana),original.read_layer1(kana)),'unknown original retained: '+ja);
 assert(eq(contextualReader(original,kana,ja).read_layer1(kana),original.read_layer1(kana)),'scope does not leak to other games: '+ja);
 assert(eq(contextualReader(original,kana,ja,'rpg-resident').read_layer1(kana),original.read_layer1(kana)),'Island accent never leaks into RPG: '+ja);
 const p=fullPairs.get(key)[0];
 assert(eq(contextualReader(original,'みしらぬ なまえの ぶんです。'+p.reading,'見知らぬ名前の文です。'+p.ja,'island-resident').read_layer1(kana),original.read_layer1(kana)),'unknown full text never borrows a known sentence layer: '+ja);
}
for(const voice of engine.voices){
 const [ja,kana]=rows.find(x=>x[0].length>=12&&x[0].length<=28&&fullPairs.get(JSON.stringify(x.slice(0,2))).some(p=>pieces(p.ja).length===1));
 const page=fullPairs.get(JSON.stringify([ja,kana])).find(p=>pieces(p.ja).length===1);
 const opts={voice,speed:1.02};engine.reader=original;const old=engine.speak(page.reading,opts);
 engine.reader=contextualReader(original,page.reading,page.ja,'island-resident');const next=engine.speak(page.reading,opts);engine.reader=original;
 assert.equal(old.sampleRate,next.sampleRate);assert.equal(next.sampleRate,24000);
 assert(old.audio.every(Number.isFinite)&&next.audio.every(Number.isFinite)&&old.audio.some(x=>Math.abs(x)>.01)&&next.audio.some(x=>Math.abs(x)>.01));
 assert(old.audio.length!==next.audio.length||old.audio.some((x,i)=>x!==next.audio[i]),'actual changed standard pitch PCM');
}
console.log('PASS scoped exact resident page lookup, same voices, unmatched and other engines unchanged, actual 24 kHz PCM differences.');
