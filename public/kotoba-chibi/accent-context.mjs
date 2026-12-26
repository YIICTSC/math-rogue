import {accentRows} from './accent-data.mjs';
import {curriculumAccentRows} from './curriculum-accent-data.mjs';
import {finished,sentences} from './js/frontend.js';
const key=(original,reading)=>JSON.stringify([original,reading]);
// Existing 559 contexts take precedence; supplemental rows only extend the exact-pair lookup.
const byPair=new Map([...curriculumAccentRows,...accentRows].map(([original,reading,symbols,pitch])=>[key(original,reading),{symbols:symbols.split(' '),pitch:Array.from(pitch,Number)}]));
const pieces=text=>sentences(finished(text)).map(sentence=>sentence.normalize('NFKC').trim());
const vowels={A:'a',I:'i',U:'u',E:'e',O:'o'};
const phones=symbols=>symbols.filter(p=>p!=='<sp>').map(p=>vowels[p]??p).join(' ');
const valid=layer=>Array.isArray(layer?.symbols)&&Array.isArray(layer?.pitch)&&layer.symbols.length===layer.pitch.length&&layer.symbols[0]==='<bos>'&&layer.symbols.at(-1)==='<eos>'&&layer.pitch.every(p=>Number.isInteger(p)&&p>=0&&p<=3);

/** Select authored standard-Japanese layer 1 only for the exact original/reading pair.
 * Reading remains the original kana supplied by the user-facing application.
 * Disagreement, a missing entry, or learned/unknown text uses the original G2P unchanged.
 */
export function contextualReader(original,text,context){
 if(typeof context!=='string'||typeof text!=='string'||!context.trim())return original;
 const spoken=pieces(text),authored=pieces(context);
 if(spoken.length!==authored.length)return original;
 // A repeated reading with different surrounding spelling may be a homophone.
 // If it cannot be resolved uniquely, keep the original instead of guessing.
 const choices=new Map();
 spoken.forEach((reading,i)=>{
  const found=byPair.get(key(authored[i],reading))??null;
  if(choices.has(reading)&&choices.get(reading)!==found)choices.set(reading,null);
  else choices.set(reading,found);
 });
 if(![...choices.values()].some(Boolean))return original;
 return {read_layer1(sentence){
  const baseline=original.read_layer1(sentence);
  const target=choices.get(sentence);
  // Always verify the real current reading too. Do not override sounds, punctuation,
  // or an updated engine's pronunciation. No acoustic pitch shifting or text rewriting.
  if(!target)return baseline;
  let layer;
  try{layer=typeof baseline==='string'?JSON.parse(baseline):baseline;}catch{return baseline;}
  if(!valid(layer)||!valid(target)||phones(layer.symbols)!==phones(target.symbols))return baseline;
  return {symbols:target.symbols.slice(),pitch:target.pitch.slice()};
 }};
}
