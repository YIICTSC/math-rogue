import { readLabClassRules, readLabSubmissionCopy, type LabSubmission } from './authority';
import { classroomLesson, type LabRoomAssignment } from './coursework';
import { applyClassroomLayout } from './classroom';
import { createLabLessonWorld } from './simulation';
import { labError } from './program';

export interface LabClassArchive {
  version:1;
  kind:'code-lab-class';
  savedAt:number;
  assignment:LabRoomAssignment;
  submissions:LabSubmission[];
}
export const classArchiveFileLimit=4_000_000;

export function readClassArchive(text:string):LabClassArchive {
  if(text.length>classArchiveFileLimit)labError('size');
  const raw=JSON.parse(text) as Partial<LabClassArchive>;
  if(!raw||raw.version!==1||raw.kind!=='code-lab-class'||!Number.isSafeInteger(raw.savedAt)||raw.savedAt!<0||raw.savedAt!>8.64e15||
    !Array.isArray(raw.submissions)||raw.submissions.length>40)labError('program');
  const rules=readLabClassRules({paused:false,assignment:raw.assignment});
  if(!rules?.assignment)labError('classroom');
  const seen=new Set<string>();
  const submissions=raw.submissions.map(value=>{
    const record=readLabSubmissionCopy({codeLabClass:rules},value);
    if(!record||seen.has(record.id))labError('program');
    seen.add(record.id);
    return record;
  });
  return {version:1,kind:'code-lab-class',savedAt:raw.savedAt!,assignment:rules.assignment,submissions};
}

export function submissionWorld(task:LabRoomAssignment,record:Pick<LabSubmission,'artifact'|'name'>,viewer:string) {
  const lesson=classroomLesson(task);
  if(!lesson||!record.artifact)return;
  const world=createLabLessonWorld(viewer,record.name??'Code Lab',lesson.fixture,Date.now(),lesson.layout);
  applyClassroomLayout(world,viewer,record.artifact);
  return world;
}
