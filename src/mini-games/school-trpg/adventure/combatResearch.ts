import {FOES,type Text} from './content';
import {maxFocus,note,recover,type Adventure,type Encounter} from './state';

export const RESEARCH = {
  brace:{name:['受け流しの研究','Guard research','うけながしの けんきゅう'],hint:['大技を防御して生き残り、勝利する','Guard a heavy attack and win','おおわざを ぼうぎょして かつ']},
  insight:{name:['弱点の研究','Weakness research','じゃくてんの けんきゅう'],hint:['観察した敵の弱点を突いて勝利する','Study a foe, strike its weakness and win','しらべた てきの じゃくてんを ついて かつ']},
  interrupt:{name:['崩しの研究','Interrupt research','くずしの けんきゅう'],hint:['素早い攻撃で大技を崩して勝利する','Interrupt a heavy windup with a quick attack and win','すばやい こうげきで おおわざを くずして かつ']},
} satisfies Record<string,{name:Text;hint:Text}>;
export type ResearchId=keyof typeof RESEARCH;
export type ResearchRecord=Partial<Record<ResearchId,number[]>>;
export type BattleResearch={studied?:number[];proof?:ResearchRecord;used?:true};
export const RESEARCH_IDS=Object.keys(RESEARCH) as ResearchId[];
export const RESEARCH_TARGET=3;
const uniqueInts=(value:unknown,max:number)=>Array.isArray(value)&&value.length<=max+1&&new Set(value).size===value.length&&value.every(n=>Number.isInteger(n)&&n>=0&&n<=max);
export function validResearch(value:unknown,allowed:(template:number)=>boolean):value is ResearchRecord{
 return !!value&&typeof value==='object'&&!Array.isArray(value)&&Object.entries(value).every(([id,list])=>Object.hasOwn(RESEARCH,id)&&uniqueInts(list,FOES.length-1)&&list.every(allowed));
}
export function validBattleResearch(b:Encounter){
 const r=b.research;
 return r===undefined||!!r&&typeof r==='object'&&!Array.isArray(r)&&Object.keys(r).every(k=>['studied','proof','used'].includes(k))&&Array.isArray(b.enemies)&&
 (r.studied===undefined||uniqueInts(r.studied,b.enemies.length-1))&&
 (r.proof===undefined||validResearch(r.proof,id=>b.enemies.some(e=>e?.template===id)))&&(r.used===undefined||r.used===true);
}
export function recordStudy(b:Encounter,index:number){const r=b.research??={};const list=r.studied??=[];if(!list.includes(index))list.push(index);}
export function recordCounter(s:Adventure,b:Encounter,id:ResearchId,index:number){
 const template=b.enemies[index]?.template;if(template===undefined)return;
 const r=b.research??={};const list=(r.proof??={})[id]??=[];if(!list.includes(template))list.push(template);
 if(!r.used&&s.focus<maxFocus(s)&&(s.journey.combatResearch?.[id]?.length??0)>=RESEARCH_TARGET){
   const before=s.focus;recover(s,0,1);
   if(s.focus>before){r.used=true;note(s,['研究の成果：集中を1回復。','Research practice restores 1 Focus.'],'good');}
 }
}
export function awardCombatResearch(s:Adventure,b:Encounter){
 if(!b.research?.proof)return;
 for(const id of RESEARCH_IDS){
 if(!b.research.proof[id]?.length)continue;
 const list=(s.journey.combatResearch??={})[id]??=[];
 const before=list.length;
 for(const template of b.research.proof[id]??[])if(!list.includes(template))list.push(template);
 if(list.length>before)note(s,[RESEARCH[id].name[0]+': '+Math.min(RESEARCH_TARGET,list.length)+'/'+RESEARCH_TARGET,RESEARCH[id].name[1]+': '+Math.min(RESEARCH_TARGET,list.length)+'/'+RESEARCH_TARGET],'good');
 }
}
