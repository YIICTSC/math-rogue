// Only the new Card Club genre lessons may use these extra, exact utterance
// pairs. The historic reader and all six data tables remain unchanged.
import {contextualReader as legacyReader} from './accent-context.mjs';
import {accentRows} from './accent-data.mjs';
import {curriculumAccentRows} from './curriculum-accent-data.mjs';
import {islandResidentAccentRows} from './island-resident-accent-data.mjs';
import {rpgResidentAccentRows} from './rpg-resident-accent-data.mjs';
import {cardClubAllAccentRows} from './card-club-all-accent-data.mjs';
import {traditionalGuideAccentData} from './traditional-guide-accent-data.mjs';
import {cardClubBeginnerAccentRows,cardClubBeginnerAccentUtterances} from './card-club-beginner-accent-data-v2.mjs';
import {finished,sentences} from './js/frontend.js';
const key=(a,b)=>JSON.stringify([a,b]);
const wholeKey=(a,b)=>key(a.normalize('NFKC').trim(),b.normalize('NFKC').trim());
const pieces=t=>sentences(finished(t)).map(s=>s.normalize('NFKC').trim());
const common=new Set([...accentRows,...curriculumAccentRows].map(row=>key(row[0],row[1])));
const previous=new Map();
for(const row of [...islandResidentAccentRows,...rpgResidentAccentRows,...cardClubAllAccentRows,...traditionalGuideAccentData]){
 const k=key(row[0],row[1]),values=previous.get(k)??[];
 values.push(key(row[2],row[3]));previous.set(k,values);
}
const pairs=new Map(),conflicts=new Set();
for(const [ja,kana,symbols,pitch] of cardClubBeginnerAccentRows){
 const k=key(ja,kana),encoded=key(symbols,pitch);
 if(common.has(k)||conflicts.has(k)||previous.get(k)?.some(value=>value!==encoded))continue;
 const target={symbols:symbols.split(' '),pitch:Array.from(pitch,Number)};
 if(pairs.has(k)&&JSON.stringify(pairs.get(k))!==JSON.stringify(target)){pairs.delete(k);conflicts.add(k);}
 else pairs.set(k,target);
}
const utterances=new Set(cardClubBeginnerAccentUtterances.map(([ja,kana])=>wholeKey(ja,kana)));
const valid=layer=>Array.isArray(layer?.symbols)&&Array.isArray(layer?.pitch)&&layer.symbols.length===layer.pitch.length&&layer.symbols[0]==='<bos>'&&layer.symbols.at(-1)==='<eos>'&&layer.pitch.every(p=>Number.isInteger(p)&&p>=0&&p<=3);
const vowels={A:'a',I:'i',U:'u',E:'e',O:'o'};
const phones=layer=>layer.symbols.filter(p=>p!=='<sp>').map(p=>vowels[p]??p).join(' ');
const parse=x=>typeof x==='string'?JSON.parse(x):x;
const equal=(a,b)=>JSON.stringify(a?.symbols)===JSON.stringify(b?.symbols)&&JSON.stringify(a?.pitch)===JSON.stringify(b?.pitch);
export function contextualReader(original,text,context,scope){
 if(scope!=='card-club-beginner')return legacyReader(original,text,context,scope);
 // Keep prior common pronunciation authoritative and never write to prior maps.
 const fallback=legacyReader(original,text,context);
 if(typeof context!=='string'||typeof text!=='string'||!context.trim()||!utterances.has(wholeKey(context,text)))return fallback;
 const auth=pieces(context),spoken=pieces(text);if(auth.length!==spoken.length)return fallback;
 const choices=new Map();
 spoken.forEach((reading,i)=>{
  const target=pairs.get(key(auth[i],reading))??null;
  if(choices.has(reading)&&choices.get(reading)!==target)choices.set(reading,null);
  else choices.set(reading,target);
 });
 if(![...choices.values()].some(Boolean))return fallback;
 return {read_layer1(sentence){
  const previousRaw=fallback.read_layer1(sentence),target=choices.get(sentence);
  if(!target)return previousRaw;
  try{
   const base=parse(fallback===original?previousRaw:original.read_layer1(sentence)),prior=parse(previousRaw);
   if(!valid(base)||!valid(target)||!valid(prior)||phones(base)!==phones(target))return previousRaw;
   // If a common layer was already applied, keep it unless it exactly agrees.
   if(!equal(base,prior)&&!equal(prior,target))return previousRaw;
   return {symbols:target.symbols.slice(),pitch:target.pitch.slice()};
  }catch{return previousRaw;}
 }};
}
