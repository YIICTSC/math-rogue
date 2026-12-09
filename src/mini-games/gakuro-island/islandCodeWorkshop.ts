export const PROGRAM_LESSONS = ['water', 'light', 'robot'] as const;
export type ProgramLesson = typeof PROGRAM_LESSONS[number];
export const PROGRAM_BLOCKS = ['step', 'water', 'light', 'ifDry', 'repeat2'] as const;
export type ProgramBlock = typeof PROGRAM_BLOCKS[number];
export type WorkshopProgram = readonly ProgramBlock[];
export const MAX_PROGRAM_BLOCKS = 12;

export const WORKSHOP_LESSONS = {
 water: { plots: [true, false, false, false], goal: 2, blocks: ['step', 'water'], concept: 'sequence' },
 light: { plots: [false, true, false, false], goal: 1, blocks: ['step', 'ifDry', 'light'], concept: 'conditional' },
 robot: { plots: [false, true, true, false], goal: 2, blocks: ['repeat2', 'step', 'water'], concept: 'loop' },
} as const satisfies Record<ProgramLesson, {
 plots: readonly boolean[]; goal: number; blocks: readonly ProgramBlock[]; concept: string;
}>;

type Trace = Readonly<{ block: number; action: ProgramBlock; position: number; dry: readonly boolean[]; lit: readonly boolean[]; skipped: boolean }>;
export type ProgramResult = Readonly<{ status: 'invalid' | 'not-yet' | 'complete'; trace: readonly Trace[]; position: number; dry: readonly boolean[]; lit: readonly boolean[] }>;

export function runIslandWorkshop(lesson: ProgramLesson, program: WorkshopProgram): ProgramResult {
 const config = WORKSHOP_LESSONS[lesson], dry: boolean[] = config ? [...config.plots] : [], lit = dry.map(() => false);
 let position = 0, usedCondition = false, usedRepeat = false;
 const trace: Trace[] = [];
 const result = (status: ProgramResult['status']): ProgramResult => ({status, trace, position, dry, lit});
 if (!config || !Array.isArray(program) || !program.length || program.length > MAX_PROGRAM_BLOCKS) return result('invalid');
 const allowed = (b: ProgramBlock) => (config.blocks as readonly ProgramBlock[]).includes(b);
 const isAction = (b: ProgramBlock) => b === 'step' || b === 'water' || b === 'light';
 for (let i = 0; i < program.length; ++i) {
  const block = program[i];
  if (!allowed(block)) return result('invalid');
  const scope = block === 'ifDry' ? 1 : block === 'repeat2' ? 2 : 0;
  for (let offset = 1; offset <= scope; ++offset) {
   const action = program[i + offset];
   if (!allowed(action) || !isAction(action)) return result('invalid');
  }
  i += scope;
 }
 const record = (block: number, action: ProgramBlock, skipped = false) => trace.push({block, action, position, dry: [...dry], lit: [...lit], skipped});
 const act = (i: number) => {
  const block = program[i];
  if (block === 'step') position = Math.min(dry.length - 1, position + 1);
  else if (block === 'water') dry[position] = false;
  else if (block === 'light') lit[position] = true;
  record(i, block);
 };
 for (let i = 0; i < program.length; ++i) {
  if (program[i] === 'ifDry') {
   const permitted = dry[position];
   usedCondition ||= permitted && program[i+1] === 'light';
   record(i, 'ifDry', !permitted);
   if (permitted) act(i+1);
   else record(i+1, program[i+1], true);
   i += 1;
  } else if (program[i] === 'repeat2') {
   usedRepeat ||= program[i+1] === 'step' && program[i+2] === 'water';
   record(i, 'repeat2');
   for (let repetition = 0; repetition < 2; repetition++) { act(i+1); act(i+2); }
   i += 2;
  } else act(i);
 }
 const goal = lesson === 'light'
  ? usedCondition && lit[config.goal] && lit.filter(Boolean).length === 1
  : !dry.some(Boolean) && position === config.goal && (lesson !== 'robot' || usedRepeat);
 return result(goal ? 'complete' : 'not-yet');
}


export type WorkshopLedger=Readonly<{version:1;completed:readonly ProgramLesson[]}>;
export function parseWorkshopLedger(raw:unknown):WorkshopLedger|undefined {
 if(!raw||typeof raw!=='object')return;
 const {version,completed}=raw as Partial<WorkshopLedger>;
 if(version!==1||!Array.isArray(completed)||completed.length>PROGRAM_LESSONS.length||new Set(completed).size!==completed.length||
    !completed.every(id=>PROGRAM_LESSONS.includes(id)))return;
 return {version:1,completed:PROGRAM_LESSONS.filter(id=>completed.includes(id))};
}
export function recordIslandProgram<T extends {workshopLessons?:WorkshopLedger}>(state:T,lesson:ProgramLesson,program:WorkshopProgram):T|null {
 const prior=parseWorkshopLedger(state.workshopLessons);
 if(state.workshopLessons!==undefined&&!prior||prior?.completed.includes(lesson)||runIslandWorkshop(lesson,program).status!=='complete')return null;
 return {...state,workshopLessons:{version:1,completed:PROGRAM_LESSONS.filter(id=>id===lesson||prior?.completed.includes(id))}};
}
