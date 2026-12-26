import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const temp = await mkdtemp(join(tmpdir(),'atlas-'));
try {
  const outfile=join(temp,'check.mjs');
  await build({stdin:{resolveDir:process.cwd(),contents:`
    export { classroomUnit, classroomPracticeAssignment } from './src/study-progress/classroomUnits';
    export { studyProgressUnitLabel } from './src/study-progress/progressTelemetry';
    export { encodeAssignmentPayload, decodeAssignmentPayload, getAssignmentModePool } from './src/utils/assignmentUtils';
    export { SUBJECT_DATA } from './src/data/subjectData';
    export { ATLAS_CATEGORIES } from './src/data/atlasCatalog';
    export { atlasIndex } from './src/data/subjects/atlasIndex';

    export { getUnitBoardSummary } from './src/data/unitBoardSummaries';
    export { GameMode,GameScreen } from './src/types';
    export { getChallengeScreenForMode } from './src/subjectConfig';
    export { matchesSchoolAnswer,schoolAnswerOptions,schoolQuestionNeedsChoices } from './src/utils/schoolAnswer';
  `},bundle:true,platform:'node',format:'esm',outfile,define:{'import.meta.env':'{}'}});
  const api=await import(pathToFileURL(outfile).href);
  const modes=new Set(Object.keys(api.atlasIndex)), questions=new Set();
  let entries=0;
  const counts={};
  for (const category of api.ATLAS_CATEGORIES) {
    for(const {id,mode,name} of category.subModes) {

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
      const [kind,data]=api.atlasIndex[mode];
      const rows=JSON.parse(data);
      entries+=rows.length;
      counts[kind]=(counts[kind]||0)+rows.length;
      if(kind==='kanji') rows.forEach(([character,list],i)=>{
        const allowed=list.split(' ');
        assert.deepEqual(pool[i].options.filter(x=>allowed.includes(x)),[pool[i].answer],character);
      });
      if(kind==='element') rows.forEach(([ja,symbol,number,en],i)=>{
        assert.deepEqual(pool.slice(i*6,i*6+6).map(q=>q.answer),[symbol,ja,number,ja,en,ja]);
      });
      if(!['kanji','element'].includes(kind)){
        for(const field of [0,1])assert.equal(new Set(rows.map(row=>row[field])).size,rows.length,mode);
        rows.forEach(([a,b],i)=>assert.deepEqual(pool.slice(i*2,i*2+2).map(q=>q.answer),kind==='discovery'?[rows[i][2],a]:kind==='history'?[a,b]:[b,a]));
      }
      assert.equal(api.getUnitBoardSummary(mode).pages.flatMap(p=>p.points).length,rows.length);
      assert.equal(pool.length,rows.length*(kind==='element'?6:kind==='kanji'?1:2) + (mode === 'ATLAS_PHYS_DERIVED' ? 3 : 0));
      for (const {question,answer,options,hint} of pool) {
        assert(!questions.has(question),question);
        questions.add(question);
        assert(hint && answer && api.schoolQuestionNeedsChoices(question),question);
        assert.equal(options[0],answer);
        assert.equal(new Set(options).size,4);
        const config=api.schoolAnswerOptions(mode,question);
        assert.deepEqual(options.filter(x=>api.matchesSchoolAnswer(x,answer,config)),[answer],question);
      }
    }
  }
  assert.equal(modes.size,0);
  assert.equal(counts.discovery,160);
  assert.equal(counts.kanji,2136);
  assert.equal(counts.element,118);
  assert.equal(counts.code,249);
  assert.equal(counts.city,1892);
  console.log({counts,units:Object.keys(api.atlasIndex).length,entries, questions:questions.size});
} finally {await rm(temp,{recursive:true,force:true});}
