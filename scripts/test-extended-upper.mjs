import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const temp = await mkdtemp(join(tmpdir(),'extended-upper-'));
try {
  const outfile=join(temp,'check.mjs');
  await build({stdin:{resolveDir:process.cwd(),contents:`
    export { classroomUnit, classroomPracticeAssignment } from './src/study-progress/classroomUnits';
    export { studyProgressUnitLabel } from './src/study-progress/progressTelemetry';
    export { encodeAssignmentPayload, decodeAssignmentPayload, getAssignmentModePool } from './src/utils/assignmentUtils';
    export { upperFocus } from './src/data/subjects/upperFocus';
    export { SUBJECT_DATA } from './src/data/subjectData';
    export { UPPER_PROBLEM_CATEGORIES } from './src/data/studyUnitCatalog';
    export { upperConcepts } from './src/data/subjects/upperConcepts';
    export { getUnitBoardSummary } from './src/data/unitBoardSummaries';
    export { GameMode,GameScreen } from './src/types';
    export { getChallengeScreenForMode } from './src/subjectConfig';
    export { matchesSchoolAnswer,schoolAnswerOptions,schoolQuestionNeedsChoices } from './src/utils/schoolAnswer';
  `},bundle:true,platform:'node',format:'esm',outfile,define:{'import.meta.env':'{}'}});
  const api=await import(pathToFileURL(outfile).href);
  const modes=new Set(Object.keys({...api.upperConcepts,...api.upperFocus})), questions=new Set();
  // Recalculate from the displayed numbers, independently of generator indices.
  const solve = {
    UPPER_STEM_CALC: ([a,b,c],q) => q.startsWith('f(') ? (a*9+b*3 - (a+b))/2 : a*c**3/3,
    UPPER_STEM_MATRIX: ([,a,b,,c,d])=>a*d-b*c,
    UPPER_STEM_STAT: ([sd,n])=>sd/Math.sqrt(n),
    UPPER_STEM_MECH: ([f,x])=>f*x,
    UPPER_TECH_CIRCUIT: ([r,i])=>(r*i)*i,
    UPPER_TECH_SOLID: ([m,mm])=>mm/m,
    UPPER_TECH_BUILD: ([land,building])=>building*100/land,
    UPPER_SOC_MICRO: ([,price,,paid])=>price-paid,
    UPPER_SOC_MACRO: ([exports,imports])=>exports-imports,
    UPPER_MED_EPID: ([total,positive])=>positive*100/total,
    UPPER_TECH_AI: ([total,correct])=>correct*100/total,
    UPPER_MATH_LIMIT: ([leading])=>leading,
    UPPER_MATH_SETS: ([a,b,both])=>a+b-both,
    UPPER_MATH_PLANE: ([base])=>base/2,
  };
  let count=0, calculations=0;
  let added=0;
  const assigned=new Set();
  for(const category of api.UPPER_PROBLEM_CATEGORIES){
    let applied=0;
    assert(category.subModes.length >= 12,category.id);
    for(const {id,mode,name} of category.subModes){
      assert(!assigned.has(mode),mode);
      assigned.add(mode);
      const focus=Object.hasOwn(api.upperFocus,mode);
      if(!focus && !Object.hasOwn(api.upperConcepts,mode))continue;
      const unit=api.classroomUnit(category.id+':0:'+id);
      assert.equal(unit.label,name);
      assert.equal(api.studyProgressUnitLabel(mode),name);
      const encoded=api.encodeAssignmentPayload(api.classroomPracticeAssignment(unit,1));
      assert.deepEqual(api.getAssignmentModePool(api.decodeAssignmentPayload(encoded)),[mode]);
      if (['UPPER_MODERN_RHETORIC','UPPER_MODERN_WRITING','UPPER_CLASSICS_POEM','UPPER_CLASSICS_KANBUN','UPPER_INFORMATION_DESIGN','UPPER_INFORMATION_SYSTEM'].includes(id)) {
        assert(id.startsWith(category.id+'_'));
        const oldCategory=id.startsWith('UPPER_INFORMATION')?'UPPER_TRIVIA':'UPPER_ENGLISH';
        assert.deepEqual(api.classroomUnit(oldCategory+':0:'+id).modes,[mode]);
      }
      assert(modes.delete(mode),id);
      assert.equal(api.GameMode[id],mode);
      assert.equal(api.getChallengeScreenForMode(mode),api.GameScreen.GENERAL_CHALLENGE);
      assert.equal(api.getUnitBoardSummary(mode).title,name);
      const pool=api.SUBJECT_DATA[mode];
      assert(pool.length>=(focus?8:16),mode);
      if(focus) {
        added+=pool.length;
        applied+=pool.length-8;
        assert.equal(api.getUnitBoardSummary(mode).points.length,4);
      }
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
    assert(applied >= 1,category.id);
  }
  assert.equal(added,1173);
  assert.equal(Object.keys(api.upperFocus).length,144);
  assert.equal(modes.size,0);
  console.log('Catalog units:',api.UPPER_PROBLEM_CATEGORIES.reduce((n,c)=>n+c.subModes.length,0));
  assert.equal(calculations,960);
  console.log({count,questions:questions.size,calculations});
} finally {await rm(temp,{recursive:true,force:true});}
