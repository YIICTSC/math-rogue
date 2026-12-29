import {LIQUIDS} from './frontierContent';
import {advance,note,spendGoods,type Adventure} from './state';

import {SPELL_FORMULAS,type FormulaId,type FormulaRecord} from './spellFormulaContent';
export {SPELL_FORMULAS,FORMULA_IDS,type FormulaId,type FormulaRecord} from './spellFormulaContent';
export const formulaEligible=(s:Adventure)=>s.character.calling==='scholar';
export const formulaProof=(s:Adventure)=>(s.journey.combatResearch?.insight?.length??0)>0;
export function validFormulas(value:unknown):value is FormulaRecord {
 return !!value&&typeof value==='object'&&!Array.isArray(value)&&Object.entries(value).every(([id,v])=>Object.hasOwn(SPELL_FORMULAS,id)&&v===true);
}
export function formulaLearned(s:Adventure,id:FormulaId){return formulaEligible(s)&&s.frontier.formulas?.[id]===true;}
export function canResearchFormula(s:Adventure,id:FormulaId){
 if(!Object.hasOwn(SPELL_FORMULAS,id)||s.delve||s.surfaceTrip||s.regionExpedition||!formulaEligible(s)||!formulaProof(s)||formulaLearned(s,id)||s.inspiration<1)return false;
 const f=SPELL_FORMULAS[id];
 return s.frontier.liquids[f.liquid]>=1&&s.goods[f.material]>=1;
}
export function researchFormula(s:Adventure,id:FormulaId){
 if(!canResearchFormula(s,id))return false;
 const f=SPELL_FORMULAS[id];
 if(!spendGoods(s,{[f.material]:1}))return false;
 s.frontier.liquids[f.liquid]--;s.inspiration--;advance(s,2);
 (s.frontier.formulas??={})[id]=true;
 note(s,[f.name[0]+'を実験で習得した。', 'Discovered '+f.name[1]+'.', f.name[2]+'を じっけんで おぼえた。'],'good');
 return true;
}
export function formulaReady(s:Adventure,id:FormulaId){return formulaLearned(s,id)&&s.frontier.liquids[SPELL_FORMULAS[id].liquid]>0;}
export function spendFormula(s:Adventure,id:FormulaId){
 if(!formulaReady(s,id))return false;
 const f=SPELL_FORMULAS[id];s.frontier.liquids[f.liquid]--;
 note(s,[LIQUIDS[f.liquid].name[0]+'を1消費し、'+f.name[0]+'を発動。','Used 1 '+LIQUIDS[f.liquid].name[1]+' for '+f.name[1]+'.',(LIQUIDS[f.liquid].name[2]??LIQUIDS[f.liquid].name[0])+'を 1つかい、'+f.name[2]+'を はつどう。'],'good');
 return true;
}
