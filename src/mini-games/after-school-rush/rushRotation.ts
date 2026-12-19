import { BREAKOUT_KEY, FLAPPY_KEY, ROOFTOP_KEY, RALLY_KEY, GREENHOUSE_KEY, STARCROSS_KEY, LICENSED_POCKET_ENTRIES } from './pocket/licensedEntries';
import { CATALOG, THEMES, type Entry } from './catalog';
import type { Family } from './action/types';
import { ORIGINAL_CHAPTERS } from './originals';
import type { Mechanic, State } from './originals/model';

export type RushCategory='action'|'observation'|'memory'|'timing'|'planning';
type Special=Exclude<RushCategory,'action'>;
type Picked={category:Special;chapter:number;id:string;seconds:number;hira:[string,string]};

const picks:readonly Picked[]=[
 {category:'observation',chapter:0,id:'keyhole',seconds:7,hira:['かけた かぎあな','かぎあなの しろい ところを うめて！']},
 {category:'observation',chapter:0,id:'lost-name',seconds:7,hira:['なふだの おとしぬし','ほしが あり、まるい ぼうしを かぶって いないのは？']},
 {category:'memory',chapter:1,id:'after-class-roll',seconds:8,hira:['おやすみの ひとの せき','でて こなかった ばんごうは？']},
 {category:'memory',chapter:4,id:'memory-cover',seconds:7,hira:['とじた ほんの ひょうし','まんなかの ほんの しるしを おぼえて！']},
 {category:'timing',chapter:3,id:'high-five',seconds:8,hira:['すれちがいの ハイタッチ','まんなかで であったら、ハイタッチ！ 2かい。']},
 {category:'timing',chapter:5,id:'lens-focus',seconds:7,hira:['あいずレンズ','ほんばんだけ！ ルールを みて おすか まつ']},
 {category:'planning',chapter:0,id:'quiet-zone',seconds:9,hira:['しずかな ぬけみち','ふめない ばしょを よけて、あしおと3いかで 3ほ！']},
 {category:'planning',chapter:7,id:'bar-count',seconds:8,hira:['しょうせつを みたせ','ちがう ながさを 2まい えらんで、ごうけい4に して！']},
];

export function shuffleRush<T>(items:readonly T[],seed:number):T[]{
 const result=[...items];let value=seed>>>0;
 for(let i=result.length-1;i>0;i--){
  value=(Math.imul(value,1664525)+1013904223)>>>0;
  const j=value%(i+1);[result[i],result[j]]=[result[j],result[i]];
 }
 return result;
}

const clock0={now:0,before:0,dt:0};
/** Only used by the curated, fixed-button choice/memory mechanics. */
function shuffledChoices(mechanic:Mechanic):Mechanic{
 const order=(state:State)=>shuffleRush(mechanic.display(state.slice(1),clock0).buttons.map((_,i)=>i),state[0]);
 return {...mechanic,initial:[0,...mechanic.initial],
  initialFor:(seed,level)=>[seed,...(mechanic.initialFor?.(seed,level)??mechanic.initial)],
  display:(state,time)=>{
   const original=mechanic.display(state.slice(1),time);
   return {...original,buttons:order(state).map(i=>original.buttons[i])};
  },
  tap:(state,index,time)=>{
   const changed=mechanic.tap(state.slice(1),order(state)[index],time);
   return !changed||typeof changed==='string'?changed:[state[0],...changed];
  },
 };
}

const categories=new Map<string,Special>();
const curatedOriginals:readonly Entry[]=picks.map(({category,chapter,id,seconds,hira})=>{
 const original=ORIGINAL_CHAPTERS[chapter].find(game=>game.id===id);
 if(!original||original.action||original.boss)throw new Error('Missing Rush original: '+id);
 const key=THEMES[chapter].id+'/'+id;
 if(CATALOG.some(entry=>entry.key===key||entry.game.id===id))throw new Error('Rush original collides with action catalog: '+key);
 categories.set(key,category);
 return {key,chapter,game:{...original,seconds,title:[original.title[0],original.title[1],hira[0]],
  cue:[original.cue[0],original.cue[1],hira[1]],
  mechanic:category==='observation'||category==='memory'?shuffledChoices(original.mechanic):original.mechanic}};
});
for(const entry of LICENSED_POCKET_ENTRIES)categories.set(entry.key,(entry.key===BREAKOUT_KEY||entry.key===FLAPPY_KEY||entry.key===ROOFTOP_KEY||entry.key===RALLY_KEY)?'timing':'planning');
export const RUSH_ORIGINAL_ENTRIES=[...curatedOriginals,...LICENSED_POCKET_ENTRIES];
export const rushCategory=(entry:Entry):RushCategory=>categories.get(entry.key)??'action';

const specials=['observation','memory','timing','planning'] as const;
const blocksPerCycle=specials.length;
// Mix the title-pool seed independently: the category and title shuffles otherwise
// reuse correlated low bits of the same LCG and can starve a title early in a run.
function mixTitleBits(x:number):number{
 x=Math.imul(x^(x>>>16),0x85ebca6b);
 x=Math.imul(x^(x>>>13),0xc2b2ae35);
 return (x^(x>>>16))>>>0;
}
function shuffleTitlePool<T>(items:readonly T[],seed:number,cycle:number,categoryIndex:number):T[]{
 const result=[...items];let value=mixTitleBits(seed^Math.imul(cycle+1,19349663)^Math.imul(categoryIndex+1,2654435761));
 for(let i=result.length-1;i>0;i--){
  value=mixTitleBits((value+2654435761)>>>0);
  const j=value%(i+1);[result[i],result[j]]=[result[j],result[i]];
 }
 return result;
}
const newLicensedTitleKeys=new Set<string>([GREENHOUSE_KEY,STARCROSS_KEY,RALLY_KEY]);

/** Keep the published title-deck order intact. Insert this batch with a
 * separate, evenly mixed stream instead of reseeding the entire old deck. */
export function rushTitleDeck(category:Special,seed:number,cycle:number,includeAdditions=true):Entry[]{
 const categoryIndex=specials.indexOf(category);
 const pool=RUSH_ORIGINAL_ENTRIES.filter(entry=>rushCategory(entry)===category);
 const old=pool.filter(entry=>!newLicensedTitleKeys.has(entry.key));
 const order=category==='timing'||category==='planning'
  ?shuffleTitlePool(old,seed,cycle,categoryIndex)
  :shuffleRush(old,seed+Math.imul(cycle,19349663)+categoryIndex);
 if(!includeAdditions)return order;
 let insertion=mixTitleBits(seed^0x243f6a88^Math.imul(cycle+1,0x1b873593)^Math.imul(categoryIndex+1,0x27d4eb2d));
 for(const entry of pool){
  if(!newLicensedTitleKeys.has(entry.key))continue;
  insertion=mixTitleBits(insertion+2654435761);
  order.splice(insertion%(order.length+1),0,entry);
 }
 return order;
}
export function rushSpecial(seed:number,zeroBasedBlock:number,slot:1|3|5):Entry{
 const phase=zeroBasedBlock%blocksPerCycle,cycle=Math.floor(zeroBasedBlock/blocksPerCycle);
 const omitted=shuffleRush(specials,seed+Math.imul(cycle,982451653));
 const recipe=(index:number)=>shuffleRush(specials.filter(category=>category!==omitted[index]),
  seed+Math.imul(cycle*blocksPerCycle+index,2654435761));
 const category=recipe(phase)[(slot-1)/2];
 let appearance=cycle*(blocksPerCycle-1);
 for(let earlier=0;earlier<phase;earlier++)if(recipe(earlier).includes(category))appearance++;
 const pool=RUSH_ORIGINAL_ENTRIES.filter(entry=>rushCategory(entry)===category);
 const pair=rushTitleDeck(category,seed,Math.floor(appearance/pool.length));
 return pair[appearance%pool.length];
}

// Baseball and rally currently share pitch trajectory and hit validation.
export const rushActionRuleGroup=(family:Family):Family=>family==='rally'?'bat':family;

export function takeRushAction(deck:Entry[],pool:readonly Entry[],seed:number,first:boolean,exclude:readonly (Family|undefined)[]):Entry{
 const excluded=new Set(exclude.filter((family):family is Family=>family!==undefined).map(rushActionRuleGroup));
 const eligible=(entry:Entry)=>!!entry.game.action&&!excluded.has(rushActionRuleGroup(entry.game.action.family))&&(!first||entry.game.action.family==='run');
 let index=deck.findIndex(eligible);
 if(index<0){
  const present=new Set(deck.map(entry=>entry.key));
  // A run may end a cycle with one family. Hold those entries for a later
  // eligible slot rather than losing them or repeating controls around a boss.
  deck.push(...shuffleRush(pool,seed).filter(entry=>!present.has(entry.key)));
  index=deck.findIndex(eligible);
 }
 if(index<0)throw new Error('Rush action pool has no eligible entry');
 return deck.splice(index,1)[0];
}
