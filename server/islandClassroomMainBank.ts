import {MATH_G1_DATA} from '../src/data/subjects/math_g1';
import {MATH_G3_DATA} from '../src/data/subjects/math_g3';
import {MATH_G4_DATA} from '../src/data/subjects/math_g4';
import {KOKUGO_G3_UNIT_DATA} from '../src/data/subjects/kokugo_g3';
import {SCIENCE_UNIT_DATA} from '../src/data/subjects/science_units';
import {SOCIAL_UNIT_DATA} from '../src/data/subjects/social_units';
import {IT_PROGRAMMING_DATA} from '../src/data/subjects/it_programming';
import {normalizeProblemQuestionText,type GeneralProblem} from '../src/data/subjects/utils';
import {readClassroomUnit} from '../src/mini-games/gakuro-island/islandClassroomCatalog';
import {isInt,type ClassroomAssignment,type ClassroomQuestion} from '../src/mini-games/gakuro-island/islandClassroomWire';
import {visitRecord} from '../src/mini-games/gakuro-island/islandVisitWire';

export type DeckCard=Readonly<{text:string;choices:readonly string[];answer:number}>;
export type ClassDeck=Readonly<{id:number;unit:string;cards:readonly DeckCard[]}>;
const sources:Record<string,readonly GeneralProblem[]>={...MATH_G1_DATA,...MATH_G3_DATA,...MATH_G4_DATA,...KOKUGO_G3_UNIT_DATA,
 ...SCIENCE_UNIT_DATA,...SOCIAL_UNIT_DATA,IT_PROGRAMMING:IT_PROGRAMMING_DATA};
const short=(v:unknown,max:number):v is string=>typeof v==='string'&&v.length>0&&v.length<=max&&!/[\u0000-\u0008\u000b-\u001f\u007f]/.test(v);
const canonical=(v:GeneralProblem):DeckCard|null=>{
 if(!v||typeof v.question!=='string'||typeof v.answer!=='string'||v.visual||v.passage||v.passageTitle||v.audioPrompt||v.speechPrompt||!Array.isArray(v.options))return null;
 const choices=[...new Set(v.options.map(o=>typeof o==='string'?o.trim():''))];
 const answer=choices.indexOf(v.answer.trim());
 const text=normalizeProblemQuestionText(v.question).trim();
 return short(text,250)&&choices.length>=3&&choices.length<=4&&choices.every(o=>short(o,120))&&answer>=0
  ?{text,choices,answer}:null;
};
const cache=new Map<string,readonly DeckCard[]>();
export function availableClassroomCards(unit:string){
 if(!readClassroomUnit(unit))return [];
 const stored=cache.get(unit);if(stored)return stored;
 const seen=new Set<string>(),cards:DeckCard[]=[];
 for(const p of sources[unit]??[]){
  const c=canonical(p);
  if(!c||seen.has(c.text))continue;
  seen.add(c.text);cards.push(c);
 }
 cache.set(unit,cards);
 return cards;
}
export function createClassDeck(a:ClassroomAssignment):ClassDeck|null{
 const unit=readClassroomUnit(a.unit,a.subject);if(!unit)return null;
 const pool=availableClassroomCards(unit.id);
 if(a.target>unit.max||a.target>pool.length)return null;
 const cards=Array.from({length:a.target},(_,i)=>{
  const q=pool[(a.id*31+i)%pool.length],shift=(a.id*7+i)%q.choices.length;
  return {text:q.text,choices:[...q.choices.slice(shift),...q.choices.slice(0,shift)],answer:(q.choices.length+q.answer-shift)%q.choices.length};
 });
 return {id:a.id,unit:unit.id,cards};
}
export function readClassDeck(input:unknown,assignment:ClassroomAssignment):ClassDeck|null{
 const d=visitRecord(input);
 if(!d||d.id!==assignment.id||d.unit!==assignment.unit||!readClassroomUnit(d.unit,assignment.subject)
  ||!Array.isArray(d.cards)||d.cards.length!==assignment.target)return null;
 const cards:DeckCard[]=[],texts=new Set<string>();
 for(const v of d.cards){
  const row=visitRecord(v);
  if(!row||!short(row.text,250)||texts.has(row.text)||!Array.isArray(row.choices)||row.choices.length<3||row.choices.length>4
   ||!row.choices.every(c=>short(c,120))||new Set(row.choices).size!==row.choices.length||!isInt(row.answer,row.choices.length-1))return null;
  texts.add(row.text);cards.push({text:row.text,choices:[...row.choices],answer:row.answer});
 }
 return {id:assignment.id,unit:assignment.unit!,cards};
}
export function mainBankQuestion(a:ClassroomAssignment,deck:ClassDeck,turn:number):{view:ClassroomQuestion;correct:number}|null{
 const card=deck.id===a.id&&deck.unit===a.unit?deck.cards[turn]:undefined;if(!card)return null;
 const ja=(text:string):readonly [string,string,string]=>[text,text,text];
 return {view:{id:a.id,turn,subject:a.subject,prompt:ja(card.text),choices:card.choices.map(ja),unit:a.unit},correct:card.answer};
}
