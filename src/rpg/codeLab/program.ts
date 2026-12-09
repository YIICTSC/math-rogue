import {coordinateAliases} from './worldAxes';
import {labChatKey} from './chatCommand';
import { LAB_EVENTS, LAB_OPS, LAB_POSITION_EVENTS, LAB_TEXT_EVENTS, type LabEvent, type LabType } from './catalog';
import type { MachineCell } from '../machinery';
import {EARTH_COORDINATE_LIMIT} from '../earthWorld/atlas';

export const LAB_LIMITS = {
  bytes: 48_000, nodes: 480, depth: 18, string: 180, list: 64, memory: 2048,
  variables: 64, functions: 24, parameters: 6, frames: 8, events: 24, queue: 6,
  runSteps: 16_000, runMs: 180_000, worldSteps: 192, playerSteps: 12, tickMs: 125,
  buildCells: 256, radius: 24,
} as const;

export type LabPosition = MachineCell;
export type LabValue = null | number | string | boolean | LabPosition | LabValue[];
export type LabExpr =
  | { kind: 'value'; value: LabValue }
  | { kind: 'var'; name: string }
  | { kind: 'op' | 'function'; name: string; args: LabExpr[] };
export type LabStatement = { id: string } & (
  | { kind: 'do'; expr: LabExpr }
  | { kind: 'set'; name: string; expr: LabExpr }
  | { kind: 'if'; test: LabExpr; body: LabStatement[]; otherwise: LabStatement[] }
  | { kind: 'repeat' | 'while' | 'until'; test: LabExpr; body: LabStatement[] }
  | { kind: 'forever'; body: LabStatement[] }
  | { kind: 'range'; name: string; begin: LabExpr; end: LabExpr; body: LabStatement[] }
  | { kind: 'each'; name: string; list: LabExpr; body: LabStatement[] }
  | { kind: 'return'; expr: LabExpr }
  | { kind: 'break' | 'continue' }
);
export interface LabHandler {
  event: LabEvent;
  key?: string;
  cell?: LabPosition;
  seconds?: number;
  body: LabStatement[];
}
export interface LabProgram {
  version: 1;
  handlers: LabHandler[];
  functions: { name: string; parameters: string[]; body: LabStatement[] }[];
}
export const literal = (value: LabValue): LabExpr => ({ kind: 'value', value });
export const query = (name: string, ...args: LabExpr[]): LabExpr => ({ kind: 'op', name, args });
export const variable = (name: string): LabExpr => ({ kind: 'var', name });

// Keep the learner's Blockly/source intact. Only programs sent to a room authority
// use v1 operations already understood by older hosts and servers.
export function legacyLabProgramForWire(program:LabProgram, keepWorldAxes=false):LabProgram {
  const negative=(value:LabExpr):LabExpr=>value.kind==='value'&&typeof value.value==='number'
    ?literal(value.value===0?0:-value.value):query('sub',literal(0),value);
  const expressions=(expr:LabExpr):LabExpr=>{
    if(!('args' in expr))return expr;
    const args=expr.args.map(expressions);
    if(expr.kind==='op'&&!keepWorldAxes){
      const [a,b,c]=args;
      switch(expr.name){
        case 'worldXYZ': return query('pos',a,c,negative(b));
        case 'relativeXYZ': return query('relative',a,c,negative(b));
        case 'sizeXYZ': return query('pos',a,c,b);
        case 'northY': return negative(query('z',a));
        case 'heightZ': return query('y',a);
      }
    }
    return {...expr,args};
  };
  const steps=(body:LabStatement[]):LabStatement[]=>body.map(step=>{
    if(step.kind==='do'&&step.expr.kind==='op'){
      let expr:LabExpr;
      switch(step.expr.name){
        case 'stepForward': expr=query('move',literal(1),literal(0),literal(0));break;
        case 'stepUp': expr=query('move',literal(0),literal(0),literal(1));break;
        case 'turnRight': expr=query('turn',literal(1));break;
        case 'turnLeft': expr=query('turn',literal(-1));break;
        case 'layForward': expr=query('moveBuild',literal(1));break;
        default: expr=expressions(step.expr);
      }
      return {...step,expr};
    }
    if(step.kind==='if')return {...step,test:expressions(step.test),body:steps(step.body),otherwise:steps(step.otherwise)};
    if(step.kind==='range')return {...step,begin:expressions(step.begin),end:expressions(step.end),body:steps(step.body)};
    if(step.kind==='each')return {...step,list:expressions(step.list),body:steps(step.body)};
    if('test' in step)return {...step,test:expressions(step.test),body:steps(step.body)};
    if('body' in step)return {...step,body:steps(step.body)};
    if('expr' in step)return {...step,expr:expressions(step.expr)};
    return step;
  });
  return {...program,handlers:program.handlers.map(handler=>({...handler,body:steps(handler.body)})),
    functions:program.functions.map(fn=>({...fn,body:steps(fn.body)}))};
}

export type LabErrorCode = 'program' | 'size' | 'unsupported' | 'missing' | 'type' | 'number' | 'loop' | 'memory' |
  'depth' | 'protected' | 'busy' | 'distance' | 'blocked' | 'materials' | 'energy' | 'device' | 'garden' |
  'empty' | 'floor' | 'blueprint' | 'limit' | 'timeout' | 'creative' | 'notReady' | 'disabled' | 'classroom' | 'registration';
export class LabError extends Error {
  constructor(readonly code: LabErrorCode, readonly detail = '') {
    super(detail || code);
  }
}
export function labError(code: LabErrorCode, detail?: string): never {
  throw new LabError(code, detail);
}
export function labPosition(value: unknown): value is LabPosition {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const { x, y, z } = value as LabPosition;
  return [x, y, z].every(n => typeof n === 'number' && Number.isFinite(n) && Math.abs(n) <= EARTH_COORDINATE_LIMIT);
}
export const cellKey = ({x,y,z}: LabPosition) => [x,y,z].join(',');
export const gridCell = ({x,y,z}: LabPosition) => ({x:Math.floor(x),y:Math.floor(y),z:Math.floor(z)});
export const cellPlus = (a: LabPosition, b: LabPosition) => ({x:a.x+b.x,y:a.y+b.y,z:a.z+b.z});
export const sameCell = (a: LabPosition, b: LabPosition) => a.x===b.x&&a.y===b.y&&a.z===b.z;
export const labDistance = (a: LabPosition, b: LabPosition) => Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
export const labName = (value: unknown): value is string =>
  typeof value === 'string' && /^[\p{L}_][\p{L}\p{N}_]{0,31}$/u.test(value);
export const codeLabKey = (value: unknown): value is string =>
  typeof value === 'string' && /^(Key[EFGHILMNOPRTUVXYZ]|Digit[0-9]|F[2-9]|F10|Space)$/.test(value);
const safeString = (value: unknown, limit: number = LAB_LIMITS.string): value is string =>
  typeof value === 'string' && value.length <= limit && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value);
export function labTypeMatches(value: LabValue, type: LabType) {
  if (type === 'any') return true;
  if (type === 'list') return Array.isArray(value);
  if (type === 'position') return labPosition(value);
  return typeof value === (type === 'text' ? 'string' : type);
}
export function labValueSize(value: LabValue): number {
  if (Array.isArray(value)) return 1 + value.reduce<number>((sum, item) => sum + labValueSize(item), 0);
  if (typeof value === 'string') return 1 + Math.ceil(value.length / 8);
  if (labPosition(value)) return 4;
  return 1;
}
export function normalizeLabValue(value: unknown, depth = 0, budget = { remaining:LAB_LIMITS.memory as number }): LabValue {
  if(--budget.remaining<0)labError('memory');
  if (depth > 5) labError('depth');
  if (value === null) return null;
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') {
    if (!Number.isFinite(value) || Math.abs(value) > 1e9) labError('number');
    return value;
  }
  if (safeString(value)) {
    budget.remaining-=Math.ceil(value.length/8);
    if(budget.remaining<0)labError('memory');
    return value;
  }
  if (Array.isArray(value)) {
    if (value.length > LAB_LIMITS.list) labError('memory');
    return value.map(item => normalizeLabValue(item, depth+1,budget));
  }
  if (labPosition(value)) return {x:value.x,y:value.y,z:value.z};
  return labError('type');
}

export function readLabVariables(input:unknown):[string,LabValue][] {
  if(input===undefined)return [];
  const names=new Set<string>(), budget={remaining:LAB_LIMITS.memory as number};
  return array(input,LAB_LIMITS.variables).map(raw=>{
    if(!Array.isArray(raw)||raw.length!==2||!labName(raw[0])||names.has(raw[0])||['event_args','event_position'].includes(raw[0]))
      labError('program');
    names.add(raw[0]);
    return [raw[0],normalizeLabValue(raw[1],0,budget)];
  });
}

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) labError('program');
  return value as Record<string, unknown>;
}
function array(value: unknown, max: number): unknown[] {
  if (!Array.isArray(value) || value.length > max) labError('size');
  return value;
}
function name(value: unknown) {
  if (!labName(value)) labError('program');
  return value;
}

/** Rebuild the only executable format from allowed fields. The editor and wires send data, never code. */
export function readLabProgram(source: unknown, allowed?: ReadonlySet<string>): LabProgram {
  const p = record(source);
  if (p.version !== 1) labError('program');
  const functions = array(p.functions, LAB_LIMITS.functions).map(value => {
    const f = record(value);
    const parameters = array(f.parameters, LAB_LIMITS.parameters).map(name);
    if (new Set(parameters).size !== parameters.length) labError('program');
    return { name: name(f.name), parameters, body: f.body };
  });
  const signatures = new Map(functions.map(f => [f.name, f.parameters.length]));
  if (signatures.size !== functions.length) labError('program');
  let nodes = 0, memory = 0;
  const step = (depth: number, kind?: string) => {
    if (++nodes > LAB_LIMITS.nodes || depth > LAB_LIMITS.depth) labError('size');
    if (kind && allowed && !allowed.has(kind)) labError('classroom', kind);
  };
  function expr(value: unknown, depth: number, want: LabType = 'any', statement = false): LabExpr {
    step(depth);
    const e = record(value);
    if (e.kind === 'value') {
      const v = normalizeLabValue(e.value);
      memory += labValueSize(v);
      if (memory > LAB_LIMITS.memory || !labTypeMatches(v, want)) labError('type', want);
      if (statement) labError('program');
      return literal(v);
    }
    if (e.kind === 'var' && !statement) return variable(name(e.name));
    if ((e.kind !== 'op' && e.kind !== 'function') || typeof e.name !== 'string') return labError('program');
    const operation = LAB_OPS[e.name];
    if (e.kind === 'op') {
      if (!operation || !!operation.output === statement) labError('unsupported', e.name.slice(0,32));
      if (allowed && !allowed.has(e.name) && !allowed.has(coordinateAliases[e.name])) labError('classroom', e.name.slice(0,32));
      if (want !== 'any' && operation.output !== 'any' && operation.output !== want) labError('type', want);
    }
    const count = e.kind === 'op' ? operation.inputs.length : signatures.get(e.name);
    if (count === undefined) labError('missing', e.name.slice(0,32));
    const args = array(e.args, count);
    if (args.length !== count) labError('missing', e.name.slice(0,32));
    return {kind:e.kind,name:e.name,args:args.map((a,index) => expr(a, depth+1, e.kind==='op'?operation.inputs[index]:'any'))};
  }
  const ids = new Set<string>();
  function body(source: unknown, depth: number, inLoop = false, inFunction = false): LabStatement[] {
    return array(source, LAB_LIMITS.nodes).map(raw => {
      const s = record(raw);
      if (typeof s.kind !== 'string') labError('program');
      step(depth, s.kind);
      if (!safeString(s.id, 64) || !s.id || ids.has(s.id)) labError('program');
      const { id } = s;
      ids.add(id);
      const next = (value: unknown, loop = inLoop) => body(value, depth+1, loop, inFunction);
      const val = (value: unknown, type: LabType = 'any') => expr(value, depth+1, type);
      switch(s.kind) {
        case 'do': return {id,kind:s.kind,expr:expr(s.expr,depth+1,'any',true)};
        case 'set': return {id,kind:s.kind,name:name(s.name),expr:val(s.expr)};
        case 'if': return {id,kind:s.kind,test:val(s.test,'boolean'),body:next(s.body),otherwise:next(s.otherwise)};
        case 'repeat':
        case 'while':
        case 'until': return {id,kind:s.kind,test:val(s.test,s.kind==='repeat'?'number':'boolean'),body:next(s.body,true)};
        case 'forever': return {id,kind:s.kind,body:next(s.body,true)};
        case 'range': return {id,kind:s.kind,name:name(s.name),begin:val(s.begin,'number'),end:val(s.end,'number'),body:next(s.body,true)};
        case 'each': return {id,kind:s.kind,name:name(s.name),list:val(s.list,'list'),body:next(s.body,true)};
        case 'return':
          if(!inFunction)labError('program');
          return {id,kind:s.kind,expr:val(s.expr)};
        case 'break':
        case 'continue':
          if(!inLoop)labError('loop');
          return {id,kind:s.kind};
        default: return labError('program');
      }
    });
  }
  const handlers = array(p.handlers, LAB_LIMITS.events).map(raw => {
    const h = record(raw);
    if (typeof h.event !== 'string' || !Object.hasOwn(LAB_EVENTS,h.event)) labError('program');
    const event = h.event as LabEvent;
    if (allowed && !allowed.has(event)) labError('classroom', event);
    const result: LabHandler = {event,body:body(h.body,1)};
    if (LAB_TEXT_EVENTS.has(event)) {
      if (!safeString(h.key, 36)) labError('program');
      const key=event==='chat'?labChatKey(h.key):h.key;
      if(key===undefined)labError('program');
      if (event==='key' && !codeLabKey(h.key)) labError('program');
      result.key = key;
    }
    if (LAB_POSITION_EVENTS.has(event)) {
      if (!labPosition(h.cell)) labError('type','position');
      result.cell = gridCell(h.cell);
    }
    if (event==='timer') {
      if (typeof h.seconds!=='number' || !Number.isFinite(h.seconds) || h.seconds<1 || h.seconds>3600) labError('number');
      result.seconds=h.seconds;
    }
    return result;
  });
  const result: LabProgram = {version:1,handlers,functions:functions.map(f=>({...f,body:body(f.body,1,false,true)}))};
  if (JSON.stringify(result).length > LAB_LIMITS.bytes) labError('size');
  return result;
}
