import { blueprintPoint, normalizeBlueprint, type Blueprint } from '../blueprints';
import { VOXEL_CATALOG } from '../voxelCatalog';
import type { LabWords } from './catalog';
import { LAB_LESSONS, lessonUsesXYZ, programUsesXYZ, type LabLesson, type LessonFixture, type LessonObjective } from './lessons';
import { toWorldXYZ } from './worldAxes';
import { LAB_LIMITS, cellKey, gridCell, labPosition, sameCell, type LabPosition, type LabProgram } from './program';

export const LAB_FIXTURES=['flat','stone','circuit','rail','store','garden','pets','trench'] as const satisfies readonly LessonFixture[];
export const CLASSROOM_MIN=15, CLASSROOM_MAX=45;
export const PRACTICE_HEIGHT_MIN=-12, PRACTICE_HEIGHT_MAX=24;

export interface PracticeLayout {
  origin: LabPosition;
  pattern: Blueprint;
}
export interface LabPractice {
  fixture: LessonFixture;
  objective: Extract<LessonObjective,{kind:'position'|'blocks'|'signal'}>;
  layout?: PracticeLayout;
}
export interface LabRoomAssignment {
  id:string;
  lesson:string;
  title:string;
  description:string;
  hint?:string;
  opensAt:number;
  closesAt:number;
  recipients?:string[];
  starter?:LabProgram;
  practice?:LabPractice;
}

function practiceCell(raw:unknown):LabPosition|null {
  if(!labPosition(raw)||!sameCell(gridCell(raw),raw)||raw.x<CLASSROOM_MIN||raw.x>CLASSROOM_MAX||
    raw.z<CLASSROOM_MIN||raw.z>CLASSROOM_MAX||raw.y<PRACTICE_HEIGHT_MIN||raw.y>PRACTICE_HEIGHT_MAX)return null;
  return gridCell(raw);
}

export function readLabPractice(raw:unknown):LabPractice|null {
  const input=raw as LabPractice|undefined;
  if(!input||!LAB_FIXTURES.includes(input.fixture)||!input.objective)return null;
  const goal=input.objective;
  let objective:LabPractice['objective'];
  if(goal.kind==='blocks'){
    if(goal.material!==null&&(typeof goal.material!=='string'||!Object.hasOwn(VOXEL_CATALOG,goal.material))||
      !Array.isArray(goal.cells)||goal.cells.length===0||goal.cells.length>LAB_LIMITS.buildCells)return null;
    const cells:LabPosition[]=[],seen=new Set<string>();
    for(const raw of goal.cells){
      const cell=practiceCell(raw);
      if(!cell||seen.has(cellKey(cell)))return null;
      seen.add(cellKey(cell));cells.push(cell);
    }
    objective={kind:'blocks',cells,material:goal.material};
  }else if(goal.kind==='position'||goal.kind==='signal'){
    const cell=practiceCell(goal.cell);
    if(!cell)return null;
    if(goal.kind==='signal'&&(!Number.isInteger(goal.level)||goal.level<0||goal.level>15))return null;
    objective=goal.kind==='position'?{kind:'position',cell}:{kind:'signal',cell,level:goal.level};
  }else return null;

  if(input.layout==null)return {fixture:input.fixture,objective};
  const origin=practiceCell(input.layout.origin),pattern=normalizeBlueprint(input.layout.pattern);
  if(!origin||!pattern||pattern.cells.some(block=>{
    const cell=blueprintPoint(origin,block);
    return !practiceCell(cell)||cell.x===30&&cell.z===30&&cell.y>=0&&cell.y<=1;
  }))return null;
  return {fixture:input.fixture,objective,layout:{origin,pattern}};
}

export function classroomLesson(task:LabRoomAssignment):LabLesson|undefined {
  const base=LAB_LESSONS.find(item=>item.id===task.lesson);
  if(!base)return undefined;
  const {practice}=task, name=task.title, goal=task.description;
  const hint:LabWords=practice?['試運転で初期配置と座標を確かめよう。','Check the starting layout and coordinates in the simulation.',
    'ためす せかいで、さいしょの ばしょと ざひょうを みよう。']:base.hint;
  return {...base,id:'class:'+task.id,name:[name,name,name],goal:goal?[goal,goal,goal]:practice?describeGoal(practice.objective):base.goal,
    hint:task.hint?[task.hint,task.hint,task.hint]:hint,
    showsXYZ:lessonUsesXYZ(base)||!!practice||programUsesXYZ(task.starter)||[goal,task.hint].some(text=>/XYZ/i.test(text??'')),
    ...(practice?{fixture:practice.fixture,objective:practice.objective,layout:practice.layout,required:[]}:{})};
}

function describeGoal(goal:LabPractice['objective']):LabWords {
  const coordinates=(cell:LabPosition)=>{const {x,y,z}=toWorldXYZ(cell);return `X ${x} · Y ${y} · Z ${z}`;};
  if(goal.kind==='position'){
    const where=coordinates(goal.cell);
    return [`ガクロイドを ${where} に移動させよう。`,`Move Gakuroid to ${where}.`,`ガクロイドを ${where} に うごかそう。`];
  }
  if(goal.kind==='signal'){
    const where=coordinates(goal.cell);
    return [`${where} の装置に強度 ${goal.level} の信号を送ろう。`,`Set the device at ${where} to signal ${goal.level}.`,
      `${where} の そうちに、つよさ ${goal.level} の しんごうを おくろう。`];
  }
  const where=goal.cells.length===1?coordinates(goal.cells[0]):`${coordinates(goal.cells[0])} → ${coordinates(goal.cells.at(-1)!)}`;
  const material=goal.material;
  if(!material)return [`${where} の範囲を空けよう。`,`Clear the cells at ${where}.`,`${where} の ばしょを あけよう。`];
  return [`${where} を ${VOXEL_CATALOG[material as keyof typeof VOXEL_CATALOG].name} で埋めよう。`,
    `Fill ${where} with ${material.replaceAll('_',' ')}.`,`${where} を ${material} で うめよう。`];
}
