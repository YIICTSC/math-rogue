import { ATLAS_CATEGORIES } from '../data/atlasCatalog';
import { SUBJECT_CATEGORIES, type SubjectCategoryType } from '../subjectConfig';
import { KOKUGO_GRADE_UNITS, MATH_GRADE_UNITS, PROFESSIONAL_CATEGORIES, UPPER_PROBLEM_CATEGORIES } from '../data/studyUnitCatalog';
import { ENGLISH_GRADE_UNITS } from '../englishUnitConfig';
import { SCIENCE_GRADE_UNITS } from '../scienceUnitConfig';
import { SOCIAL_GRADE_UNITS } from '../socialUnitConfig';
import { NATIVE_ENGLISH_GRADE_UNITS } from '../nativeEnglishUnitConfig';
import type { AssignmentPayload } from '../types';

type Option={id:string;name:string;mode?:string;modes?:readonly string[]};
export type ClassroomUnit=Readonly<{id:string;category:SubjectCategoryType;grade:number|null;label:string;modes:readonly string[]}>;
export type ClassroomUnitCommand=Readonly<{revision:number;unitId:string}>;
export type ClassroomUnitState='pending'|'opened'|'answered';
export type ClassroomUnitProgress=ClassroomUnitCommand&{state:ClassroomUnitState};
const graded:Partial<Record<SubjectCategoryType,Record<number,readonly Option[]>>> = {
  MATH_GRADES:MATH_GRADE_UNITS,KOKUGO_GRADES:KOKUGO_GRADE_UNITS,ENGLISH:ENGLISH_GRADE_UNITS,SOCIAL:SOCIAL_GRADE_UNITS,
  LIFE:Object.fromEntries(Object.entries(SCIENCE_GRADE_UNITS).map(([g,units])=>[g,units.filter(u=>u.mode.startsWith('LIFE_'))])),
  SCIENCE:Object.fromEntries(Object.entries(SCIENCE_GRADE_UNITS).map(([g,units])=>[g,units.filter(u=>u.mode.startsWith('SCIENCE_'))])),
  ...NATIVE_ENGLISH_GRADE_UNITS,
};
const nativeLabels={NATIVE_ELA:'English Language Arts',NATIVE_MATH:'Math',NATIVE_SCIENCE:'Science',NATIVE_SOCIAL:'Social Studies',NATIVE_JAPANESE:'Japanese'};
const subjects=new Map<SubjectCategoryType,{id:SubjectCategoryType;name:string;subModes:readonly Option[]}>();
for(const cat of [...SUBJECT_CATEGORIES,...UPPER_PROBLEM_CATEGORIES,...PROFESSIONAL_CATEGORIES,...ATLAS_CATEGORIES])subjects.set(cat.id,cat);
for(const [id,name] of Object.entries(nativeLabels))subjects.set(id as SubjectCategoryType,{id:id as SubjectCategoryType,name,subModes:[]});
// Only actual, existing practice units. Map tools and cross-subject review groups are not individual lesson units.
export const classroomUnitGroups=[...subjects.values()].filter(group=>group.id!=='MAP_PREF'&&group.id!=='SUMMARY').map(group=>{
  const bank=graded[group.id];
  const grades:(number|null)[]=bank?Object.keys(bank).filter(g=>bank[Number(g)]?.length).map(Number).sort((a,b)=>a-b):[null];
  const units=grades.flatMap(grade=>(grade===null?group.subModes:bank?.[grade]||[]).flatMap((unit):ClassroomUnit[]=>{
    const modes=[...new Set<string>(unit.modes?.length?unit.modes:unit.mode?[unit.mode]:[])];
    return modes.length?[{id:group.id+':'+(grade??0)+':'+unit.id,category:group.id,grade,label:unit.name,modes}]:[];
  }));
  return {id:group.id,label:group.name,grades,units};
}).filter(group=>group.units.length>0);
const units=new Map(classroomUnitGroups.flatMap(group=>group.units.map(unit=>[unit.id,unit] as const)));
// Keep previously issued assignments resolvable after moving units to their subject.
for (const [from, to, names] of [
  ['UPPER_ENGLISH', 'UPPER_MODERN', ['RHETORIC', 'WRITING']],
  ['UPPER_ENGLISH', 'UPPER_CLASSICS', ['POEM', 'KANBUN']],
  ['UPPER_TRIVIA', 'UPPER_INFORMATION', ['DESIGN', 'SYSTEM']],
] as const) {
  for (const name of names) {
    const suffix = ':0:' + to + '_' + name;
    const current = units.get(to + suffix);
    if (current) units.set(from + suffix, { ...current, id: from + suffix });
  }
}
export function classroomUnit(id:unknown){return typeof id==='string'&&id.length<=120?units.get(id):undefined;}
export function parseClassroomUnitCommand(value:unknown):ClassroomUnitCommand|null{
  if(!value||typeof value!=='object')return null;
  const {revision,unitId}=value as Partial<ClassroomUnitCommand>;
  return typeof revision==='number'&&Number.isSafeInteger(revision)&&revision>=1&&classroomUnit(unitId)
    ?{revision,unitId:unitId!}:null;
}
export function classroomPracticeAssignment(unit:ClassroomUnit,revision:number):AssignmentPayload{
  return {id:'live-classroom-unit-'+revision,title:unit.label,units:[{id:unit.id,name:unit.label,modes:[...unit.modes],targetCorrect:1}],
    customProblems:[],dueAt:'',createdAt:'',gameMode:'CHALLENGE_ONLY',answerMode:'CHOICE'};
}
