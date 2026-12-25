import assert from 'node:assert/strict';
import fs from 'node:fs';
import {finished,sentences} from '../public/kotoba-chibi/js/frontend.js';
import {load} from '../public/kotoba-chibi/js/tts.mjs';
import {accentRows} from '../public/kotoba-chibi/accent-data.mjs';
import {contextualReader} from '../public/kotoba-chibi/accent-context.mjs';
import {reader as frontendReader} from '../public/kotoba-chibi/js/frontend.js';

const engine=await load('chibi-tts',{base:new URL('../public/kotoba-chibi/',import.meta.url).href});
const original=engine.reader;
assert.deepEqual(engine.voices,['yamato','mio']);
assert.equal(engine.sampleRate,24000); assert.equal(engine.pitchValues,4);
const parse=layer=>typeof layer==='string'?JSON.parse(layer):layer;
const compare=layer=>[layer.symbols,layer.pitch];
const phonemes=layer=>layer.symbols.filter(x=>x!=='<sp>').map(x=>['A','I','U','E','O'].includes(x)?x.toLowerCase():x);
const noSpacePitch=layer=>layer.symbols.map((s,i)=>[s.toLowerCase(),layer.pitch[i]]).filter(([s])=>s!=='<sp>');
const frontend=frontendReader(engine.synthesizer.symbols());
// Use actual repository authored inputs. Speaker.speak splits before NFKC, so
// an ellipsis can become dots inside a normalized sentence; do not re-split it
// as though it were the original authored line.
const sources=[];
const add=(pair)=>sources.push([pair[0],pair[2]]);
const cardText=fs.readFileSync(new URL('../src/mini-games/card-club/tutorialContent.ts',import.meta.url),'utf8');
const stories=JSON.parse(cardText.slice(cardText.indexOf(' = {')+3,cardText.lastIndexOf(';')));
for(const story of Object.values(stories)){
 for(const field of ['intro','goal','turn','example','tip','trivia'])add(story[field]);
 for(const field of ['prompt','success','retry'])add(story.quiz[field]);
}
const hosts=fs.readFileSync(new URL('../src/mini-games/card-club/tutorialHosts.ts',import.meta.url),'utf8');
for(const m of hosts.matchAll(/(intro|lead|example|trivia):\['([^']*)','([^']*)','([^']*)'\]/g)) sources.push([m[2],m[4]]);
const kotoba=JSON.parse(fs.readFileSync(new URL('../src/mini-games/kotoba-life/readings.json',import.meta.url),'utf8'));
for(const [ja,kana] of Object.entries(kotoba))sources.push([ja,kana.replace(/[—―〜～]/g,'ー').replace(/[「」『』！？]/g,c=>({'「':' ','」':' ','『':' ','』':' ','！':'!','？':'?'}[c]||c))]);
const actual=new Map();
const pieces=text=>sentences(finished(text)).map(text=>text.normalize('NFKC').trim());
for(const [ja,kana] of sources){
 const orig=pieces(ja),spoken=pieces(kana);
 if(orig.length!==spoken.length)continue;
 for(let i=0;i<orig.length;i++){
  const k=JSON.stringify([orig[i],spoken[i]]);
  const variants=actual.get(k)??[];variants.push([ja,kana]);actual.set(k,variants);
 }
}
const keys=new Set();
let verified=0;
for(const [ja,reading,symbolString,pitchString] of accentRows){
 assert(!keys.has(JSON.stringify([ja,reading])));keys.add(JSON.stringify([ja,reading]));
 const target={symbols:symbolString.split(' '),pitch:Array.from(pitchString,Number)};
 const before=parse(original.read_layer1(reading)), context=parse(original.read_layer1(ja));
 assert.deepEqual(phonemes(before),phonemes(target),'same sounds and punctuation: '+ja);
 assert.deepEqual(compare(context),compare(target),'same exact pinned model contextual layer: '+ja);
 assert.notDeepEqual(noSpacePitch(before),noSpacePitch(target),'the change is actual pitch: '+ja);
 const sourcesForPair=actual.get(JSON.stringify([ja,reading]));assert(sourcesForPair?.length,'actual authored source missing: '+ja);
 assert(sourcesForPair.some(([wholeJa,wholeReading])=>JSON.stringify(compare(parse(contextualReader(original,wholeReading,wholeJa).read_layer1(reading))))===JSON.stringify(compare(target))),'actual guarded reader: '+ja);
 const cooked=frontend.fromLayer1(target.symbols,target.pitch,engine.pitchValues);
 assert(cooked.ids.every(Number.isInteger)&&cooked.unknown.length===0,'model supports every phone');
 verified++;
}
assert.equal(verified,559);
const read='よるは、おとがちょっとやわらかいね。',ja='夜は、音がちょっとやわらかいね。';
const old=original.read_layer1(read);
assert.equal(contextualReader(original,read,'違う文。').read_layer1(read),old);
assert.equal(contextualReader(original,'ほしぞらをおぼえたよ。','プレイヤーの名前を覚えたよ。').read_layer1('ほしぞらをおぼえたよ。'),original.read_layer1('ほしぞらをおぼえたよ。'));
assert.equal(contextualReader(original,read+read,ja+'違う文。').read_layer1(read),old,'ambiguous repeated sentence stays unchanged');
assert.equal(contextualReader(original,read,ja+'違う文。').read_layer1(read),old,'sentence-count mismatch stays unchanged');
const wrong={read_layer1:()=>JSON.stringify({...parse(old),symbols:['<bos>','a','_','<eos>'],pitch:[0,1,0,0]})};
assert.equal(contextualReader(wrong,read,ja).read_layer1(read),wrong.read_layer1(read),'changed phonemes refuse override');
for(const voice of engine.voices){
 const opts={voice,speed:.85};
 const before=engine.speak(read,opts);
 engine.reader=contextualReader(original,read,ja);
 const after=engine.speak(read,opts);
 engine.reader=original;
 assert.equal(after.sampleRate,before.sampleRate);
 assert(after.audio.every(Number.isFinite)&&before.audio.every(Number.isFinite));
 assert(after.audio.some(x=>Math.abs(x)>.01)&&before.audio.some(x=>Math.abs(x)>.01));
 assert(before.audio.length!==after.audio.length||before.audio.some((x,i)=>x!==after.audio[i]),'actual PCM differs from accent input');
 assert.equal(engine.speak(read,opts).audio.length,before.audio.length);
}
console.log('PASS 559 exact contextual accent layers, retained sounds and punctuation, actual same-voice PCM, ambiguous/learned/unmatched fallback.');
