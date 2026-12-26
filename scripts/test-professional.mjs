import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const temp = await mkdtemp(join(tmpdir(),'professional-'));
try {
  const outfile=join(temp,'check.mjs');
  await build({stdin:{resolveDir:process.cwd(),contents:`
    export { classroomUnit, classroomPracticeAssignment } from './src/study-progress/classroomUnits';
    export { studyProgressUnitLabel } from './src/study-progress/progressTelemetry';
    export { encodeAssignmentPayload, decodeAssignmentPayload, getAssignmentModePool } from './src/utils/assignmentUtils';
    export { electricityCases } from './src/data/subjects/electricityCases';
    export { SUBJECT_DATA } from './src/data/subjectData';
    export { PROFESSIONAL_CATEGORIES } from './src/data/studyUnitCatalog';
    export { examChapters } from './src/data/subjects/examChapters';
    export { professionalConcepts } from './src/data/subjects/professionalConcepts';
    export { getUnitBoardSummary } from './src/data/unitBoardSummaries';
    export { GameMode,GameScreen } from './src/types';
    export { getChallengeScreenForMode } from './src/subjectConfig';
    export { matchesSchoolAnswer,schoolAnswerOptions,schoolQuestionNeedsChoices } from './src/utils/schoolAnswer';
  `},bundle:true,platform:'node',format:'esm',outfile,define:{'import.meta.env':'{}'}});
  const api=await import(pathToFileURL(outfile).href);
  const cases = Object.entries(api.electricityCases);
  const seen = new Set();
  for (const [mode, pool] of cases) {
    for (const {question, answer, options, hint} of pool) {
      assert(!seen.has(question));
      seen.add(question);
      assert.equal(api.SUBJECT_DATA[mode].filter(p => p.question === question).length, 1, question);
      assert(hint && api.schoolQuestionNeedsChoices(question), question);
      assert.equal(new Set(options).size, 4);
      const config = api.schoolAnswerOptions(mode, question);
      assert.deepEqual(options.filter(x => api.matchesSchoolAnswer(x, answer, config)), [answer], question);
    }
  }
  assert.equal(seen.size, 23);
  const answers = mode => api.electricityCases[mode].map(p => p.answer);
  assert.deepEqual(answers('PRO_ELEC_CIRCUIT_A'), ['4/3 A', 2*0.2*5+' V', '3/4倍']);
  assert.deepEqual(answers('PRO_ELEC_CIRCUIT_B'), [100*5*0.8*0.5/1000+' kWh', 100/Math.hypot(6,8)+' A', '4/9倍']);
  const modes=new Set(Object.keys(api.professionalConcepts)), questions=new Set();
  assert.equal(api.PROFESSIONAL_CATEGORIES.length,13);
  for(const {mode,sections} of api.examChapters) {
    const combined=[];
    for (const section of sections) {
      assert(!modes.has(section.mode));
      modes.add(section.mode);
      const entries=api.professionalConcepts[mode].entries;
      const pool=api.SUBJECT_DATA[section.mode];
      const example=pool.find(p=>p.question.includes(section.scenario));
      assert.equal(example.answer,entries[section.answerIndex][0]);
      assert(api.getUnitBoardSummary(section.mode).points.some(point=>point.startsWith(example.answer+' … ')));
      combined.push(...pool.map(p=>p.question));
    }
    assert.deepEqual(combined.sort(),api.SUBJECT_DATA[mode].map(p=>p.question).sort());
  }
  // Recalculate from the displayed numbers, independently of generator indices.
  const solve = {
    PRO_ELEC_CIRCUIT: ([r,v])=>v/r,
    PRO_FOOD_DIET: ([g,p,n])=>g*n*100/(100-p),
    PRO_BUILD_SURVEY: ([scale,cm])=>scale*cm/100,
    PRO_FIN_BIZ: ([fixed,margin])=>fixed/margin,
    PRO_SERVICE_RETAIL: ([revenue,cost])=>revenue-cost,
    PRO_MOVE_DRIVE: ([total,empty])=>(total-empty)*100/total,
  };
  let count=0, calculations=0;
  for(const category of api.PROFESSIONAL_CATEGORIES){
    for(const {id,mode,name} of category.subModes){
      assert.equal(api.studyProgressUnitLabel(mode),name);
      const unit=api.classroomUnit(category.id+':0:'+id);
      assert.equal(unit.label,name);
      const encoded=api.encodeAssignmentPayload(api.classroomPracticeAssignment(unit,1));
      assert.deepEqual(api.getAssignmentModePool(api.decodeAssignmentPayload(encoded)),[mode]);
      assert(modes.delete(mode),id);
      assert.equal(api.GameMode[id],mode);
      assert.equal(api.getChallengeScreenForMode(mode),api.GameScreen.GENERAL_CHALLENGE);
      assert.equal(api.getUnitBoardSummary(mode).title,name);
      const pool=api.SUBJECT_DATA[mode];
      assert(pool.length>=5,mode);
      if (!Object.hasOwn(api.professionalConcepts,mode)) continue;
      assert(pool.length>=10,mode);
      for(const {question,answer,options,hint} of pool){
        assert(!questions.has(question),question);
        questions.add(question);
        assert(hint && answer && question,mode);
        if (/^-?\d+$/.test(answer)) {
          const values=question.match(/\d+/g).map(Number);
          assert.equal(solve[mode](values,question),Number(answer),question);
          calculations++;
        } else assert(api.schoolQuestionNeedsChoices(question),question);
        assert.equal(options[0],answer);
        assert.equal(new Set(options).size,4);
        const config=api.schoolAnswerOptions(mode,question);
        assert.deepEqual(options.filter(x=>api.matchesSchoolAnswer(x,answer,config)),[answer],question);
      }
      count++;
    }
  }
  assert.equal(modes.size,0);
  assert.equal(count,78);
  assert.equal(questions.size,1286);
  assert.equal(calculations,384);
  console.log({count,questions:questions.size,calculations});
} finally {await rm(temp,{recursive:true,force:true});}
