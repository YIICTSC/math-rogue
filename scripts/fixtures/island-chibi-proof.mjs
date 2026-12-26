import assert from 'node:assert/strict';
import {load} from '../../public/kotoba-chibi/js/tts.mjs';
import {contextualReader} from '../../public/kotoba-chibi/accent-context.mjs';
const base=new URL('../../public/kotoba-chibi/',import.meta.url);
let model;
/** Independent rendering uses the installed exact runtime, not the old formant
 * synthesizer. Render the selected single page, matching production's worker. */
export async function renderIslandChibiProof(profile,turn){
 assert(profile&&['mio','yamato'].includes(profile.model));
 assert(turn?.reading&&turn.ja&&turn.kana&&turn.english);
 assert(profile.rate>=.8&&profile.rate<=1.28&&profile.tempo>=.8&&profile.tempo<=1.18);
 const engine=await(model??=load('chibi-tts',{base:base.href})),prior=engine.reader;
 engine.reader=contextualReader(prior,turn.reading,turn.ja,'island-resident');
 try{
  const {audio,sampleRate}=engine.speak(turn.reading,{voice:profile.model,speed:profile.tempo/profile.rate});
  assert.equal(sampleRate,24000);
  assert(audio instanceof Float32Array&&audio.length>100);
  assert(audio.some(sample=>Math.abs(sample)>.03),'audible Chibi PCM');
  assert(audio.every(sample=>Number.isFinite(sample)&&Math.abs(sample)<=1),'bounded samples');
  return {audio,rate:profile.rate,sampleRate};
 }finally{engine.reader=prior;}
}
export function assertIslandTurns(line){
 assert(line?.turns?.length>0);
 for(const key of ['ja','kana','reading','english'])assert.equal(line.turns.map(t=>t[key]).join(key==='english'?' ':''),line[key]);
 assert(line.turns.every(t=>t.ja.trim()&&t.kana.trim()&&t.english.trim()&&t.reading.trim()));
}
