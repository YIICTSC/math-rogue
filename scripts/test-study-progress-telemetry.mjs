import assert from 'node:assert/strict';
import {build} from 'esbuild';

const bundle=await build({
  entryPoints:['src/study-progress/progressTelemetry.ts','src/study-progress/progressInvite.ts'],
  outdir:'unused',bundle:true,write:false,platform:'node',format:'esm',
});
const importBuilt=async name=>import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles.find(p=>p.path.endsWith('/'+name+'.js')).contents).toString('base64'));
const {bindStudyProgressTelemetry:bind,recordStudyProgressAnswer:answer,recordStudyProgressStage:stage,
  recordStudyProgressUnit:unit,studyProgressUnitLabel,isStudyProgressUnitLabel,STUDY_PROGRESS_NOT_STARTED}=await importBuilt('progressTelemetry');
assert.equal(STUDY_PROGRESS_NOT_STARTED,'未着手');
assert.equal(studyProgressUnitLabel(''),'学習問題');
assert.equal(studyProgressUnitLabel('ASSIGNMENT_CUSTOM'),'オリジナル問題');
assert.notEqual(studyProgressUnitLabel('SCIENCE_3_1'),'学習問題');
assert.equal(studyProgressUnitLabel('MATH_G1_U01'),'かずとすうじ（10までの かず）');
assert.equal(studyProgressUnitLabel('KOKUGO_G1_U01'),'ひらがな');
assert.equal(studyProgressUnitLabel('UPPER_MATH_QUADRATIC'),'二次関数');
assert.equal(isStudyProgressUnitLabel('うちの生徒の個人情報'),false);
const events=[];
const record={assignmentId:'assignment-a',mode:'MULTIPLICATION',correct:true,question:'private text',
 selectedAnswer:'private answer',unitName:'untrusted title',problemKey:'p1',pointReceipt:'r1'};
answer(record);
assert.equal(events.length,0,'no permission before joining');
const stop=bind('room-a',{unit:'未着手',correct:0,gameProgress:0},s=>events.push(s));
assert.deepEqual(events.at(-1),{unit:'未着手',correct:0,gameProgress:0});
unit('MATH_G1_U01');
assert.deepEqual(events.at(-1),{unit:'かずとすうじ（10までの かず）',correct:0,gameProgress:0},'unit visible before any answer');
answer(record);
stage('room-a',100);
answer({...record,assignmentId:undefined,pointReceipt:'r2',problemKey:'p2'});
assert.deepEqual(events.at(-1),{unit:'かけ算九九',correct:2,gameProgress:100},'same unit after clearing target');
answer({...record,assignmentId:'assignment-b',mode:'KOKUGO_G1_U01',pointReceipt:'r3',problemKey:'p3'});
assert.deepEqual(events.at(-1),{unit:'ひらがな',correct:3,gameProgress:100},'new unit and room total are independent of assignments');
const once=events.length;
answer({...record,assignmentId:'assignment-b',mode:'KOKUGO_G1_U01',pointReceipt:'r3',problemKey:'p3'});
answer({...record,assignmentId:'assignment-b',mode:'KOKUGO_G1_U01',isRetry:true,retryOfProblemKey:'p3',pointReceipt:'r4'});
assert.equal(events.length,once,'duplicate/review correction cannot increment already-correct item');
const custom={...record,mode:'ASSIGNMENT_CUSTOM',problemId:'c1',pointReceipt:undefined};
answer(custom);answer(custom);
assert.deepEqual(events.at(-1),{unit:'オリジナル問題',correct:4,gameProgress:100});
answer({...custom,pointReceipt:'custom-new-attempt'});
assert.equal(events.at(-1).correct,5,'a fresh attempt on a completed original problem is counted');
answer({...record,mode:'private token',correct:false,pointReceipt:undefined});
assert.equal(events.at(-1).unit,'学習問題');
assert.equal(JSON.stringify(events).includes('private'),false);
assert(events.every(s=>Object.keys(s).sort().join(',')==='correct,gameProgress,unit'));
stage('other room',73);stage('room-a',45);stage('room-a',NaN);
assert.equal(events.at(-1).gameProgress,100);
const replacementStop=bind('room-b',{correct:1,gameProgress:21,unit:'ひらがな'},s=>events.push(s));
stop();
assert.deepEqual(events.at(-1),{unit:'ひらがな',correct:1,gameProgress:21},'different room does not inherit old learner progress');
replacementStop();const removed=events.length;answer({...record,pointReceipt:'r5'});unit('MATH_G1_U01');
assert.equal(events.length,removed,'no recording after leaving');

const {readStudyProgressInvite,readStudyProgressSession,rememberStudyProgressSession,supersedeStudyProgressSession,forgetStudyProgressInvite,studyAssignmentPercent}=await importBuilt('progressInvite');
const storage=new Map();
globalThis.sessionStorage={setItem:(k,v)=>storage.set(k,v),getItem:k=>storage.get(k)??null,removeItem:k=>storage.delete(k)};
const room1='a'.repeat(32),room2='b'.repeat(32);
let href='https://example.test/game?studyProgress='+room1;
globalThis.window={get location(){return new URL(href);},history:{replaceState:(_,_title,url)=>{href=String(url);}}};
assert.equal(readStudyProgressInvite().assignmentId,null,'a room-only invite has no learning assignment');
const consent={invite:{code:room1,assignmentId:'assignment-A'},displayName:'検証さん',attendanceNumber:37,snapshot:{unit:'ひらがな',correct:4,gameProgress:100}};
rememberStudyProgressSession(consent);
href='https://example.test/game/redirected';
assert.deepEqual(readStudyProgressInvite(),consent.invite);
assert.deepEqual(readStudyProgressSession(),consent);
href='https://example.test/game?studyProgress='+room2;
assert.deepEqual(readStudyProgressInvite({id:'assignment-B'}),{code:room2,assignmentId:'assignment-B'},'explicit new room wins over saved previous room');
supersedeStudyProgressSession({code:room2,assignmentId:'assignment-B'});
assert.equal(readStudyProgressSession(),null,'new explicit room never silently revives prior consent');
rememberStudyProgressSession(consent);
href='https://example.test/game?studyProgress='+room1;
forgetStudyProgressInvite(consent.invite);
assert.equal(readStudyProgressInvite(),null);
assert(!href.includes('studyProgress'));
assert.equal(studyAssignmentPercent([{modes:['MATH_G1_U01'],targetCorrect:1}],0,[{mode:'MATH_G1_U01',correct:true},{mode:'MATH_G1_U01',correct:true}]),100);
console.log('PASS open and assigned sessions, post-goal cumulative answers, known unit previews, safe same-tab recovery, privacy and teardown');
