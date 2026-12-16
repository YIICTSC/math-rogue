import { parseCreateProjectDefinition, type CreateProjectDefinition } from './projectDefinition';

// Intentional separate namespace: v1 scenarios and the underlying world saves
// stay untouched. Reuse requires an explicit copy/import of a definition.
export const CREATE_PROJECT_STORAGE_KEY = 'rpg-create-mode-projects-v2';
export const CREATE_PROJECT_MAX_SAVES = 12;
export const CREATE_PROJECT_MAX_STORAGE_BYTES = 1024 * 1024;
export const CREATE_PROJECT_MAX_REVISION = 1_000_000;

export type StoredCreateProject = Readonly<{
  id: string;
  definition: CreateProjectDefinition;
  createdAt: number;
  updatedAt: number;
  revision: number;
}>;
type StorageFailure = 'invalid' | 'missing' | 'corrupt' | 'unavailable' | 'limit' | 'write' | 'conflict';
export type CreateProjectStorageResult<T> = {ok:true;value:T} | {ok:false;reason:StorageFailure};
type ProjectStorage = Pick<Storage,'getItem'|'setItem'>;
type Store = {
  storage: ProjectStorage;
  raw: string | null;
  projects: readonly StoredCreateProject[];
};
type SaveInput = {id?:string;definition:unknown;expectedRevision?:number};

const encoder = new TextEncoder();
const idPattern = /^[0-9a-f]{32}$/;
const ok = <T>(value:T):CreateProjectStorageResult<T> => ({ok:true,value});
const fail = (reason:StorageFailure):{ok:false;reason:StorageFailure} => ({ok:false,reason});
const validId = (value:unknown):value is string => typeof value === 'string' && idPattern.test(value);
const validClock = (value:unknown):value is number => typeof value === 'number' && Number.isSafeInteger(value)
  && value >= 0 && value <= 8.64e15;
const validRevision = (value:unknown):value is number => typeof value === 'number' && Number.isSafeInteger(value)
  && value >= 1 && value <= CREATE_PROJECT_MAX_REVISION;
const oversized = (raw:string) => raw.length > CREATE_PROJECT_MAX_STORAGE_BYTES
  || encoder.encode(raw).byteLength > CREATE_PROJECT_MAX_STORAGE_BYTES;

// Values are parsed from JSON; exact keys prevent unknown versions, fields or
// accidentally stored runtime scene snapshots from masquerading as author data.
function record(value:unknown, fields: readonly string[]):value is Record<string,unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value)
    && Object.keys(value).length === fields.length && fields.every(key=>Object.hasOwn(value,key));
}

function decode(raw:string):readonly StoredCreateProject[]|null {
  if (oversized(raw)) return null;
  const envelope:unknown = JSON.parse(raw);
  if (!record(envelope,['version','projects']) || envelope.version !== 2 || !Array.isArray(envelope.projects)
    || envelope.projects.length > CREATE_PROJECT_MAX_SAVES) return null;
  const projects:StoredCreateProject[]=[];
  const ids=new Set<string>();
  for(const project of envelope.projects) {
    if(!record(project,['id','definition','createdAt','updatedAt','revision']))return null;
    const {id,createdAt,updatedAt,revision}=project;
    if(!validId(id)||ids.has(id)||!validClock(createdAt)||!validClock(updatedAt)
      ||updatedAt<createdAt||!validRevision(revision))return null;
    const definition=parseCreateProjectDefinition(project.definition);
    if(!definition)return null;
    ids.add(id);
    projects.push(Object.freeze({id,definition,createdAt,updatedAt,revision}));
  }
  return projects;
}

function readStore(provided?:ProjectStorage):CreateProjectStorageResult<Store> {
  let storage:ProjectStorage;
  let raw:string|null;
  try {
    storage=provided??window.localStorage;
    raw=storage.getItem(CREATE_PROJECT_STORAGE_KEY);
  } catch {
    return fail('unavailable');
  }
  if(raw===null)return ok({storage,raw,projects:[]});
  try {
    const projects=decode(raw);
    return projects ? ok({storage,raw,projects}) : fail('corrupt');
  } catch {
    return fail('corrupt');
  }
}

function commit<T>(store:Store,projects:readonly StoredCreateProject[],value:T):CreateProjectStorageResult<T> {
  try {
    const raw=JSON.stringify({version:2,projects});
    if(oversized(raw))return fail('limit');
    if(store.storage.getItem(CREATE_PROJECT_STORAGE_KEY)!==store.raw)return fail('conflict');
    // localStorage setItem is one atomic key replacement. Do not clear, prune or
    // touch another key on failure. Revision checks handle stale editor views;
    // localStorage does not offer a true cross-tab compare-and-swap transaction.
    store.storage.setItem(CREATE_PROJECT_STORAGE_KEY,raw);
    return ok(value);
  } catch {
    return fail('write');
  }
}

function newId(projects:readonly StoredCreateProject[]):string|null {
  try {
    for(let attempt=0;attempt<4;attempt++){
      const id=Array.from(globalThis.crypto.getRandomValues(new Uint8Array(16)),
        value=>value.toString(16).padStart(2,'0')).join('');
      if(!projects.some(p=>p.id===id))return id;
    }
  } catch { /* no trustworthy randomness in this environment */ }
  return null;
}

export function listCreateProjects(storage?:ProjectStorage):CreateProjectStorageResult<readonly StoredCreateProject[]> {
  const data=readStore(storage);
  if(data.ok===false)return data;
  return ok(Object.freeze([...data.value.projects].sort((a,b)=>b.updatedAt-a.updatedAt||b.createdAt-a.createdAt||
    b.revision-a.revision||a.id.localeCompare(b.id))));
}

export function loadCreateProject(id:string,storage?:ProjectStorage):CreateProjectStorageResult<StoredCreateProject> {
  if(!validId(id))return fail('invalid');
  const data=readStore(storage);
  if(data.ok===false)return data;
  const project=data.value.projects.find(p=>p.id===id);
  return project ? ok(project) : fail('missing');
}

function append(store:Store,definition:CreateProjectDefinition):CreateProjectStorageResult<StoredCreateProject> {
  if(store.projects.length>=CREATE_PROJECT_MAX_SAVES)return fail('limit');
  const id=newId(store.projects);
  const time=Date.now();
  if(!id||!validClock(time))return fail('unavailable');
  const project=Object.freeze({id,definition,createdAt:time,updatedAt:time,revision:1});
  return commit(store,[...store.projects,project],project);
}

export function saveCreateProject(input:SaveInput,storage?:ProjectStorage):CreateProjectStorageResult<StoredCreateProject> {
  let id:string|undefined,expectedRevision:number|undefined,definition:CreateProjectDefinition|null;
  try {
    if(!input)return fail('invalid');
    ({id,expectedRevision}=input);
    if(id===undefined ? expectedRevision!==undefined : !validId(id)||!validRevision(expectedRevision))return fail('invalid');
    definition=parseCreateProjectDefinition(input.definition);
  } catch {
    return fail('invalid');
  }
  if(!definition)return fail('invalid');
  const data=readStore(storage);
  if(data.ok===false)return data;
  if(id===undefined)return append(data.value,definition);
  const previous=data.value.projects.find(p=>p.id===id);
  if(!previous)return fail('missing');
  if(previous.revision!==expectedRevision)return fail('conflict');
  if(previous.revision>=CREATE_PROJECT_MAX_REVISION)return fail('limit');
  const now=Date.now();
  if(!validClock(now))return fail('unavailable');
  const project=Object.freeze({...previous,definition,updatedAt:Math.max(now,previous.updatedAt),revision:previous.revision+1});
  return commit(data.value,data.value.projects.map(p=>p.id===id?project:p),project);
}

export function duplicateCreateProject(id:string,title?:string,storage?:ProjectStorage):CreateProjectStorageResult<StoredCreateProject> {
  if(!validId(id))return fail('invalid');
  const data=readStore(storage);
  if(data.ok===false)return data;
  const original=data.value.projects.find(p=>p.id===id);
  if(!original)return fail('missing');
  const definition=parseCreateProjectDefinition({...original.definition,
    metadata:{...original.definition.metadata,title:title??original.definition.metadata.title}});
  return definition ? append(data.value,definition) : fail('invalid');
}

export function deleteCreateProject(id:string,expectedRevision:number,storage?:ProjectStorage):CreateProjectStorageResult<void> {
  if(!validId(id)||!validRevision(expectedRevision))return fail('invalid');
  const data=readStore(storage);
  if(data.ok===false)return data;
  const previous=data.value.projects.find(p=>p.id===id);
  if(!previous)return fail('missing');
  if(previous.revision!==expectedRevision)return fail('conflict');
  return commit(data.value,data.value.projects.filter(p=>p.id!==id),undefined);
}
