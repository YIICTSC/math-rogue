export const STUDY_PROGRESS_NAME_LIMIT=16;
export function studyProgressName(raw:unknown):string|null{
  if(typeof raw!=='string'||raw.length>64||/[\p{Cc}\p{Cf}\p{Cs}]/u.test(raw))return null;
  const name=raw.trim().replace(/\s+/gu,' ');
  return name&&[...name].length<=STUDY_PROGRESS_NAME_LIMIT?name:null;
}
