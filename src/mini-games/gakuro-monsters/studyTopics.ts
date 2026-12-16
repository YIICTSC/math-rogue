import {GameMode} from '../../types'
import {arithmeticPool} from '../gakuro-kart/arithmetic'
import type {GeneralProblem} from '../../data/subjects/utils'

export const subjects={math:['算数','Math'],science:['理科','Science'],language:['国語','Japanese'],social:['社会','Social studies'],english:['英語','English']} as const
export type Subject=keyof typeof subjects
export type Problem=Pick<GeneralProblem,'question'|'answer'|'options'|'passage'|'passageTitle'|'hint'>
type Topic={grade:number;subject:Subject;title:[string,string];load:()=>Promise<GeneralProblem[]>}
function math(grade:number,title:Topic['title'],mode:GameMode):Topic{
 return {grade,title,subject:'math',load:async()=>arithmeticPool(mode,null).map(p=>({question:p.question,options:p.options.map(String),answer:String(p.answer)}))}
}
// Read only the selected unit. No assignments, mastery records or shared rewards.
export const topics:Topic[]=[
 math(1,['たしざん','Add'],GameMode.ADD_1DIGIT),
 math(1,['ひきざん','Subtract'],GameMode.SUB_1DIGIT),
 math(2,['九九','Multiply'],GameMode.MULTIPLICATION),
 math(3,['わり算','Divide'],GameMode.DIVISION),
 {grade:3,subject:'science',title:['生き物','Living things'],load:async()=>(await import('../../data/subjects/science_g3')).SCIENCE_G3_DATA.SCIENCE_3_1},
 {grade:4,subject:'science',title:['季節と体','Seasons'],load:async()=>(await import('../../data/subjects/science_g4')).SCIENCE_G4_DATA.SCIENCE_4_1},
 {grade:5,subject:'science',title:['植物','Plants'],load:async()=>(await import('../../data/subjects/science_g5')).SCIENCE_G5_DATA.SCIENCE_5_1},
 {grade:6,subject:'science',title:['生き物と環境ほか','Ecology & more'],load:async()=>(await import('../../data/subjects/science_g6')).SCIENCE_G6_DATA.SCIENCE_6_2},
 {grade:3,subject:'language',title:['国語辞典','Dictionary'],load:async()=>(await import('../../data/subjects/kokugo_g3')).KOKUGO_G3_UNIT_DATA.KOKUGO_G3_U02},
 {grade:3,subject:'language',title:['物語を読む','Stories'],load:async()=>(await import('../../data/subjects/kokugo_g3')).KOKUGO_G3_UNIT_DATA.KOKUGO_G3_U04},
 {grade:3,subject:'social',title:['まちと地図','Town maps'],load:async()=>(await import('../../data/subjects/social_g3')).SOCIAL_G3_DATA.SOCIAL_3_1},
 {grade:3,subject:'english',title:['どうぶつ','Animals'],load:async()=>(await import('../../data/subjects/english_g3')).ENGLISH_G3_DATA.ENGLISH_G3_U07},
 {grade:3,subject:'english',title:['くだもの・たべもの','Food'],load:async()=>(await import('../../data/subjects/english_g3')).ENGLISH_G3_DATA.ENGLISH_G3_U08},
]

function shuffle<T>(pool:T[]){
 const copy=pool.slice()
 for(let i=copy.length-1;i>0;i--){
  const j=Math.floor((i+1)*Math.random());[copy[i],copy[j]]=[copy[j],copy[i]]
 }
 return copy
}

export function prepareStudy(pool:GeneralProblem[]|undefined,previous?:string):Problem[]{
 const seen=new Set<string>()
 const questions:Problem[]=[]
 for(const row of pool??[]){
  if(!row||row.visual||row.audioPrompt||row.speechPrompt)continue
  const {question,options,answer,passage,passageTitle,hint}=row
  if(!question?.trim()||!answer?.trim()||!Array.isArray(options)||options.length!==4||
     options.some(s=>typeof s!=='string'||!s.trim())||new Set(options.map(s=>s.trim())).size!==4||!options.includes(answer))continue
  const key=JSON.stringify([passage,question,answer])
  if(seen.has(key))continue
  seen.add(key)
  questions.push({question,answer,options:shuffle(options),passage,passageTitle,hint})
 }
 const deck=shuffle(questions)
 if(deck.length>1&&deck[0].question===previous)deck.push(deck.shift()!)
 return deck
}
