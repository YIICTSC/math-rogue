import {accentRows} from './accent-data.mjs';
import {curriculumAccentRows} from './curriculum-accent-data.mjs';
import {islandResidentAccentRows,islandResidentAccentUtterances} from './island-resident-accent-data.mjs';
import {rpgResidentAccentRows,rpgResidentAccentUtterances} from './rpg-resident-accent-data.mjs';
import {cardClubAllAccentRows,cardClubAllAccentUtterances} from './card-club-all-accent-data.mjs';
import {traditionalGuideAccentData,traditionalGuideAccentUtterances} from './traditional-guide-accent-data.mjs';
import {finished,sentences} from './js/frontend.js';
const key=(original,reading)=>JSON.stringify([original,reading]);
// Existing 559 contexts take precedence; supplemental rows only extend the exact-pair lookup.
const byPair=new Map([...curriculumAccentRows,...accentRows].map(([original,reading,symbols,pitch])=>[key(original,reading),{symbols:symbols.split(' '),pitch:Array.from(pitch,Number)}]));
// New resident rows are strictly local to their authored game. Never expand the existing
// Card Club/Kotoba lookup or a user/custom resident's learned text. A conflict cannot
// supersede the previously published 634 pairs or another incompatible resident layer.
function checkedResidentPairs(rows){
 const pairs=new Map(),conflicts=new Set();
 for(const [original,reading,symbols,pitch] of rows){
  const k=key(original,reading),layer={symbols:symbols.split(' '),pitch:Array.from(pitch,Number)};
  if(byPair.has(k)||conflicts.has(k))continue;
  if(pairs.has(k)&&JSON.stringify(pairs.get(k))!==JSON.stringify(layer)){
   pairs.delete(k);conflicts.add(k);
  }else pairs.set(k,layer);
 }
 return pairs;
}
const islandPairs=checkedResidentPairs(islandResidentAccentRows),rpgPairs=checkedResidentPairs(rpgResidentAccentRows);
for(const [k,layer] of islandPairs)if(rpgPairs.has(k)&&JSON.stringify(rpgPairs.get(k))!==JSON.stringify(layer)){
 islandPairs.delete(k);rpgPairs.delete(k);
}
// These tutorial rows are disjoint from the old common and resident lookup by scope.
const cardClubAllPairs=checkedResidentPairs(cardClubAllAccentRows);
const traditionalGuidePairs=checkedResidentPairs(traditionalGuideAccentData);
for(const pairs of [cardClubAllPairs,traditionalGuidePairs])for(const [k,layer] of pairs)
 for(const old of [islandPairs,rpgPairs])if(old.has(k)&&JSON.stringify(old.get(k))!==JSON.stringify(layer))pairs.delete(k);
for(const [k,layer] of cardClubAllPairs)if(traditionalGuidePairs.has(k)&&JSON.stringify(traditionalGuidePairs.get(k))!==JSON.stringify(layer)){
 cardClubAllPairs.delete(k);traditionalGuidePairs.delete(k);
}
const wholeKey=(original,reading)=>key(original.normalize('NFKC').trim(),reading.normalize('NFKC').trim());
const islandUtterances=new Set(islandResidentAccentUtterances.map(([original,reading])=>wholeKey(original,reading)));
const rpgUtterances=new Set(rpgResidentAccentUtterances.map(([original,reading])=>wholeKey(original,reading)));
const cardClubAllUtterances=new Set(cardClubAllAccentUtterances.map(([o,r])=>wholeKey(o,r)));
const traditionalGuideUtteranceSet=new Set(traditionalGuideAccentUtterances.map(([o,r])=>wholeKey(o,r)));
function scopedPairs(scope,original,reading){
 const k=wholeKey(original,reading);
 if(scope==='island-resident'&&islandUtterances.has(k))return islandPairs;
 if(scope==='rpg-resident'&&rpgUtterances.has(k))return rpgPairs;
 if(scope==='card-club-all'&&cardClubAllUtterances.has(k))return cardClubAllPairs;
 if(scope==='traditional-table-guide'&&traditionalGuideUtteranceSet.has(k))return traditionalGuidePairs;
}
const pieces=text=>sentences(finished(text)).map(sentence=>sentence.normalize('NFKC').trim());
const vowels={A:'a',I:'i',U:'u',E:'e',O:'o'};
const phones=symbols=>symbols.filter(p=>p!=='<sp>').map(p=>vowels[p]??p).join(' ');
const valid=layer=>Array.isArray(layer?.symbols)&&Array.isArray(layer?.pitch)&&layer.symbols.length===layer.pitch.length&&layer.symbols[0]==='<bos>'&&layer.symbols.at(-1)==='<eos>'&&layer.pitch.every(p=>Number.isInteger(p)&&p>=0&&p<=3);

/** Select authored standard-Japanese layer 1 only for the exact original/reading pair.
 * Reading remains the original kana supplied by the user-facing application.
 * Disagreement, a missing entry, or learned/unknown text uses the original G2P unchanged.
 */
export function contextualReader(original,text,context,accentScope){
 if(typeof context!=='string'||typeof text!=='string'||!context.trim())return original;
 const spoken=pieces(text),authored=pieces(context);
 if(spoken.length!==authored.length)return original;
 // A repeated reading with different surrounding spelling may be a homophone.
 // If it cannot be resolved uniquely, keep the original instead of guessing.
 const choices=new Map(), scoped=scopedPairs(accentScope,context,text);
 spoken.forEach((reading,i)=>{
  const k=key(authored[i],reading),found=byPair.get(k)??scoped?.get(k)??null;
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
