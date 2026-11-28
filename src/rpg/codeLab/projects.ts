import { LAB_EVENTS, LAB_OPS } from './catalog';
import type { WorkspaceData } from './editorBlocks';
import { normalizeBlueprint, type Blueprint } from '../blueprints';
import { LAB_LIMITS, labError, readLabVariables, type LabValue } from './program';

export interface LabProject {
  version: 1;
  id: string;
  name: string;
  description: string;
  workspace: WorkspaceData;
  updatedAt: number;
  breakpoints: string[];
  blueprints: Blueprint[];
  lesson?: string;
  thumbnail?: string;
  source?: Partial<Record<'javascript'|'python',string>>;
  variables?: [string,LabValue][];
}
const key='learning-rogue-code-lab-v1', max=32, projectLimit=240_000;
const supported = new Set(['number','text','boolean','null','set','get','function','if','repeat','while','until','forever','range','each','return','break','continue']);
function workspaceData(raw:unknown):WorkspaceData {
  let remaining=10_000;
  function clean(value:unknown,depth:number):unknown {
    if(--remaining<0||depth>300)labError('size');
    if(value===null||typeof value==='boolean')return value;
    if(typeof value==='number'){
      if(!Number.isFinite(value))labError('number');
      return value;
    }
    if(typeof value==='string'){
      if(value.length>1000)labError('size');
      return value;
    }
    if(Array.isArray(value)){
      if(value.length>LAB_LIMITS.nodes)labError('size');
      return value.map(item=>clean(item,depth+1));
    }
    if(!value||typeof value!=='object')labError('program');
    const state=value as Record<string,unknown>;
    if(typeof state.type==='string'){
      const t=state.type;
      const known=t.startsWith('lab_op_')&&Object.hasOwn(LAB_OPS,t.slice(7))||
        t.startsWith('lab_event_')&&Object.hasOwn(LAB_EVENTS,t.slice(10))||
        t.startsWith('lab_')&&(supported.has(t.slice(4))||/^lab_(invoke|call)[0-6]$/.test(t));
      if(!known)labError('unsupported',t.slice(0,32));
    }
    const copy:Record<string,unknown>=Object.create(null);
    for(const [k,v] of Object.entries(state)){
      if(!k||['__proto__','constructor','prototype'].includes(k)||k.length>96)labError('program');
      if(v!==undefined)copy[k]=clean(v,depth+1);
    }
    return copy;
  }
  const root=clean(raw,0) as WorkspaceData;
  if(!root||typeof root!=='object'||Array.isArray(root)||Object.keys(root).some(v=>v!=='blocks'&&v!=='workspaceComments'))labError('program');
  return root;
}
export function readLabProject(input:unknown) {
  const p=input as LabProject|undefined;
  if(!p||p.version!==1||typeof p.name!=='string'||!p.name.trim())labError('program');
  const source=p.source&&Object.fromEntries(['javascript','python'].flatMap(language=>{
    const text=p.source?.[language as 'javascript'|'python'];
    return typeof text==='string'&&text.length<=LAB_LIMITS.bytes?[[language,text]]:[];
  }));
  return {
    version:1,id:typeof p.id==='string'&&p.id.length<=48?p.id:crypto.randomUUID(),
    name:p.name.trim().slice(0,72),description:typeof p.description==='string'?p.description.slice(0,260):'',
    workspace:workspaceData(p.workspace),updatedAt:Number.isFinite(p.updatedAt)?p.updatedAt:Date.now(),
    breakpoints:Array.isArray(p.breakpoints)?p.breakpoints.slice(0,LAB_LIMITS.nodes).filter(k=>typeof k==='string'&&k.length<=64):[],
    blueprints:Array.isArray(p.blueprints)?p.blueprints.slice(0,12).flatMap(row=>normalizeBlueprint(row)??[]):[],
    lesson:typeof p.lesson==='string'?p.lesson.slice(0,48):undefined,
    thumbnail:'sprites/rpg/gakuroid/portrait.webp',
    source,
    variables:readLabVariables(p.variables),
  } satisfies LabProject;
}
export function importLabProject(data:string) {
  if(data.length>projectLimit)labError('size');
  const project=readLabProject(JSON.parse(data));
  return {...project,id:crypto.randomUUID(),updatedAt:Date.now()};
}
export function newLabProject(name:string,workspace:WorkspaceData):LabProject {
  return readLabProject({version:1,id:crypto.randomUUID(),name,description:'',workspace,updatedAt:Date.now()});
}
export function readLabProjects() {
  try {
    const rows:unknown=JSON.parse(localStorage.getItem(key)??'[]');
    if(!Array.isArray(rows))return [];
    return rows.slice(0,max).flatMap(item=>{try{return [readLabProject(item)];}catch{return [];}});
  }catch{return [];}
}
export function saveLabProjects(values:LabProject[]) {
  if(values.length>max)labError('limit');
  for(const value of values)if(JSON.stringify(value).length>projectLimit)labError('size');
  localStorage.setItem(key,JSON.stringify(values));
}
