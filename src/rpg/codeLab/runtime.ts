import { LAB_OPS, type LabEvent, type LabType } from './catalog';
import {
  LAB_LIMITS, LabError, labError, normalizeLabValue, labTypeMatches, labValueSize, sameCell,
  type LabErrorCode, type LabExpr, type LabHandler, type LabPosition, type LabProgram, type LabStatement, type LabValue,
} from './program';

type Yield = { block?: string; until?: number; ready?: () => boolean };
export type LabWork = Generator<Yield, LabValue, void>;
export type LabOperationHost = (operation: string, args: LabValue[], vm: LabRuntime) => LabValue | LabWork;
type Scope = Map<string, LabValue>;
type Control = { result: LabValue } | 'break' | 'continue' | undefined;
type LabBody = Generator<Yield, Control, void>;
export type LabTrigger = { event: LabEvent; key?: string; cell?: LabPosition; args?: LabValue[] };
type Execution = { handler: LabHandler; trigger: LabTrigger };
export type LabStatus = 'idle' | 'running' | 'waiting' | 'paused' | 'armed' | 'done' | 'error' | 'stopped';
export interface LabReport {
  serial: number;
  status: LabStatus;
  block?: string;
  logs: string[];
  variables: [string, LabValue][];
  stack: string[];
  events: LabEvent[];
  used?: string[];
  steps: number;
  activeMs: number;
  audio?: { pitch: number; serial: number };
  error?: { code: LabErrorCode; detail: string };
}
const equal = (a: LabValue,b: LabValue) => JSON.stringify(a) === JSON.stringify(b);
const valueString = (value: LabValue) => typeof value === 'string' ? value : JSON.stringify(value);
export const count = (n: number, min: number, max: number) => {
  if (!Number.isSafeInteger(n) || n<min || n>max) labError('number', `${min}…${max}`);
  return n;
};
function cast(value: LabValue, type: LabType) {
  if(!labTypeMatches(value,type))labError('type',type);
  return value;
}

function basic(name: string, a: LabValue[], random: () => number): LabValue | undefined {
  const n = a[0] as number, m = a[1] as number, entries = a[0] as LabValue[];
  switch(name) {
    case 'equal': return equal(a[0],a[1]);
    case 'different': return !equal(a[0],a[1]);
    case 'less': return n<m;
    case 'more': return n>m;
    case 'atMost': return n<=m;
    case 'atLeast': return n>=m;
    case 'and': return Boolean(a[0]&&a[1]);
    case 'or': return Boolean(a[0]||a[1]);
    case 'not': return !a[0];
    case 'add': return n+m;
    case 'sub': return n-m;
    case 'mul': return n*m;
    case 'div': return n/m;
    case 'mod': return n%m;
    case 'pow': return n**m;
    case 'abs': return Math.abs(n);
    case 'min': return Math.min(n,m);
    case 'max': return Math.max(n,m);
    case 'round': return Math.round(n);
    case 'sqrt': return Math.sqrt(n);
    case 'random': return Math.floor(random()*(Math.floor(Math.max(n,m))-Math.ceil(Math.min(n,m))+1))+Math.ceil(Math.min(n,m));
    case 'sin': return Math.sin(n*Math.PI/180);
    case 'cos': return Math.cos(n*Math.PI/180);
    case 'tan': return Math.tan(n*Math.PI/180);
    case 'list': return [];
    case 'append': return [...entries,a[1]];
    case 'remove': return entries.filter((_,i)=>i!==count(m,0,entries.length-1));
    case 'item': return entries[count(m,0,entries.length-1)];
    case 'length': return entries.length;
    case 'sort': return [...entries].sort((a,b)=>typeof a==='number'&&typeof b==='number'?a-b:String(a).localeCompare(String(b)));
    case 'find': return entries.findIndex(item=>equal(item,a[1]));
    case 'choose': return entries[Math.floor(random()*entries.length)]??null;
    case 'join': return String(a[0])+String(a[1]);
    case 'textLength': return Array.from(String(a[0])).length;
    case 'asText': return valueString(a[0]);
    case 'asNumber': return Number(a[0]);
    default: return undefined;
  }
}

export class LabRuntime {
  readonly globals: Scope = new Map();
  private frames: {name:string; vars:Scope}[] = [];
  private queue: Execution[] = [];
  private runner?: LabBody;
  private active?: Execution;
  private pending?: Yield;
  private timerDue = new Map<LabHandler, number>();
  private stepMode = false;
  private skipBreak = false;
  private logs: string[] = [];
  private events: LabEvent[] = [];
  private used = new Set<string>();
  private audio?: LabReport['audio'];
  private runCost = 0;
  private runAge = 0;
  private lastTick = 0;
  private heldAt?: number;
  private classHeldAt?: number;
  private serial = 1;
  private readonly breakpoints: ReadonlySet<string>;
  private readonly functions: Map<string, LabProgram['functions'][number]>;
  readonly persistent: boolean;
  speed: 1 | 2 | 4 = 1;
  status: LabStatus = 'idle';
  block?: string;
  fault?: LabReport['error'];
  steps = 0;
  activeMs = 0;
  now = 0;

  constructor(readonly program: LabProgram, private host: LabOperationHost, breaks: readonly string[] = [], private random = Math.random) {
    this.breakpoints=new Set(breaks);
    this.functions=new Map(program.functions.map(f=>[f.name,f]));
    this.persistent=program.handlers.some(h=>h.event!=='start'&&h.event!=='run');
  }
  start(now: number, initial:readonly [string,LabValue][] = []) {
    this.now = this.lastTick = now;
    this.steps = this.activeMs = 0;
    this.globals.clear();
    for(const [name,value] of initial)this.globals.set(name,value);
    this.timerDue.clear();
    this.discard();
    this.logs = [];
    this.events = [];
    this.used.clear();
    this.audio = undefined;
    this.fault = undefined;
    for(const handler of this.program.handlers) if(handler.seconds) this.timerDue.set(handler,now+handler.seconds*1000);
    this.setStatus('armed');
    this.trigger({event:'start'});
    this.trigger({event:'run'});
    if(this.queue.length)this.setStatus('running');
    else if(!this.persistent)this.setStatus('done');
  }
  report(): LabReport {
    return {
      serial:this.serial, status:this.status, block:this.block, logs:[...this.logs],
      variables:[...new Map([...this.globals,...this.frames.flatMap(f=>[...f.vars])])],
      stack:this.frames.map(f=>f.name),events:[...this.events],used:[...this.used],steps:this.steps,activeMs:this.activeMs,
      audio:this.audio,error:this.fault,
    };
  }
  log(message: string) {
    this.logs=[...this.logs.slice(-15),message.slice(0,LAB_LIMITS.string)];
    this.serial++;
  }
  note(pitch: number) {
    this.audio={pitch,serial:++this.serial};
  }
  private setStatus(status: LabStatus) {
    if (this.status===status) return;
    this.status=status;
    this.serial++;
  }
  private discard() {
    this.runner=undefined;
    this.active=undefined;
    this.pending=undefined;
    this.frames=[];
    this.queue=[];
    this.block=undefined;
    this.stepMode=this.skipBreak=false;
    this.heldAt=this.classHeldAt=undefined;
  }
  stop() {
    this.discard();
    this.setStatus('stopped');
  }
  fail(cause: unknown) {
    this.fault=cause instanceof LabError?{code:cause.code,detail:cause.detail}:{code:'program',detail:''};
    const at=this.block, frames=this.frames;
    this.discard();
    this.frames=frames;
    this.block=at;
    this.setStatus('error');
  }
  pause(now = this.now) {
    if (['running','waiting','armed'].includes(this.status)){
      this.heldAt=now;
      this.setStatus('paused');
    }
  }
  private shiftWait(held: number | undefined, now: number) {
    if(held!==undefined){
      const elapsed=Math.max(0,now-held);
      if(this.pending?.until!==undefined)this.pending.until+=elapsed;
      for(const [handler,time] of this.timerDue)this.timerDue.set(handler,time+elapsed);
    }
    this.lastTick=this.now=now;
  }
  classPause(paused:boolean,now:number) {
    if(paused){
      this.classHeldAt??=now;
    }else{
      if(this.status!=='paused')this.shiftWait(this.classHeldAt,now);
      this.classHeldAt=undefined;
    }
  }
  resume(step = false, now = this.now) {
    if (this.status!=='paused') return;
    this.shiftWait(this.heldAt,now);
    this.heldAt=undefined;
    this.stepMode=step;
    this.skipBreak=true;
    this.setStatus('running');
  }
  get accepting() { return !['idle','stopped','error','done'].includes(this.status); }
  trigger(trigger: LabTrigger, handler?: LabHandler) {
    if (!this.accepting || this.status==='paused'&&trigger.event!=='start'&&trigger.event!=='run') return false;
    let matched=false;
    for(const candidate of handler?[handler]:this.program.handlers){
      if(candidate.event!==trigger.event || candidate.key&&candidate.key.toLowerCase()!==trigger.key?.toLowerCase() ||
        candidate.cell&&(!trigger.cell||!sameCell(candidate.cell,trigger.cell))) continue;
      if(trigger.event!=='start'&&trigger.event!=='run' && (
        this.active?.handler===candidate&&trigger.event==='message' ||
        this.queue.some(entry=>entry.handler===candidate)))continue;
      if(this.queue.length>=LAB_LIMITS.queue){
        if(trigger.event!=='start'&&trigger.event!=='run')break;
        // Initial handlers must run once, including projects with many start blocks.
        if(this.queue.length>=LAB_LIMITS.events)break;
      }
      this.queue.push({handler:candidate,trigger});
      matched=true;
    }
    return matched;
  }
  get event() { return this.active?.trigger.event; }
  private get(name: string): LabValue {
    if(name==='event_args')return this.active?.trigger.args??[];
    if(name==='event_position')return this.active?.trigger.cell??null;
    return this.frames.at(-1)?.vars.get(name) ?? this.globals.get(name) ?? null;
  }
  private set(name: string, value: LabValue) {
    const frame=this.frames.at(-1);
    const vars=frame?.vars.has(name)?frame.vars:this.globals;
    if(name==='event_args'||name==='event_position')labError('protected',name);
    if(!vars.has(name)&&vars.size>=LAB_LIMITS.variables)labError('memory');
    const weight=[this.globals,...this.frames.map(f=>f.vars)].reduce((sum,scope)=>
      sum+[...scope].reduce((units,[key,entry])=>units+(scope===vars&&key===name?0:1+labValueSize(entry)),0),1+labValueSize(value));
    if(weight>LAB_LIMITS.memory)labError('memory');
    vars.set(name,value);
    this.serial++;
  }
  private *evaluate(expr: LabExpr): LabWork {
    yield {};
    if(expr.kind==='value')return expr.value;
    if(expr.kind==='var')return this.get(expr.name);
    const args: LabValue[]=[];
    const spec=LAB_OPS[expr.name];
    for(const [i,arg] of expr.args.entries()){
      const value=yield* this.evaluate(arg);
      args.push(expr.kind==='op'?cast(value,spec.inputs[i]):value);
      if(i===0&&expr.kind==='op'&&(expr.name==='and'&&!value||expr.name==='or'&&value))return Boolean(value);
    }
    if(expr.kind==='function'){
      this.used.add('function');
      const fn=this.functions.get(expr.name)!;
      if(this.frames.length>=LAB_LIMITS.frames)labError('depth',fn.name);
      const frame={name:fn.name,vars:new Map<string,LabValue>()};
      this.frames.push(frame);
      fn.parameters.forEach((name,i)=>{frame.vars.set(name,null);this.set(name,args[i]);});
      this.serial++;
      const result=yield* this.execute(fn.body);
      this.frames.pop();
      this.serial++;
      return typeof result==='object'?result.result:null;
    }
    this.used.add(expr.name);
    const direct=basic(expr.name,args,this.random);
    const value=direct===undefined?this.host(expr.name,args,this):direct;
    const result=value&&typeof value==='object'&&'next' in value?yield* value:value;
    return spec.output?normalizeLabValue(result):null;
  }
  private *execute(body: LabStatement[]): LabBody {
    for(const s of body){
      yield {block:s.id};
      this.used.add(s.kind);
      switch(s.kind){
        case 'do': yield* this.evaluate(s.expr); break;
        case 'set': this.set(s.name,yield* this.evaluate(s.expr)); break;
        case 'if': {
          const matches=cast(yield* this.evaluate(s.test),'boolean');
          const control=yield* this.execute(matches?s.body:s.otherwise);
          if(control)return control;
          break;
        }
        case 'break':
        case 'continue': return s.kind;
        case 'return': return {result:yield* this.evaluate(s.expr)};
        default: {
          const entries=s.kind==='each'?cast(yield* this.evaluate(s.list),'list') as LabValue[]:undefined;
          const start=s.kind==='range'?count(Number(cast(yield* this.evaluate(s.begin),'number')),-100_000,100_000):0;
          const end=s.kind==='range'?count(Number(cast(yield* this.evaluate(s.end),'number')),-100_000,100_000):
            s.kind==='repeat'?count(Number(cast(yield* this.evaluate(s.test),'number')),0,10_000):entries?.length;
          const length=s.kind==='range'?Math.abs(end!-start)+1:end;
          const stride=s.kind==='range'&&end!<start?-1:1;
          for(let i=0;length===undefined||i<length;i++){
            // Empty loop bodies still spend a budget unit.
            yield {};
            if(s.kind==='while'||s.kind==='until'){
              const result=cast(yield* this.evaluate(s.test),'boolean');
              if(s.kind==='while'?!result:result)break;
            }
            if(s.kind==='each')this.set(s.name,entries![i]);
            if(s.kind==='range')this.set(s.name,start+i*stride);
            const control=yield* this.execute(s.body);
            if(control==='break')break;
            if(typeof control==='object')return control;
          }
        }
      }
    }
    return undefined;
  }
  /** Advances a bounded number of interpreter operations, independent of rendering. */
  advance(now: number, budget: number = LAB_LIMITS.playerSteps): number {
    const elapsed = Math.max(0,now-this.lastTick);
    this.now=this.lastTick=now;
    if(!this.accepting || this.status==='paused')return 0;
    for(const [handler,due] of this.timerDue) if(now>=due){
      this.timerDue.set(handler,now+handler.seconds!*1000);
      this.trigger({event:'timer'},handler);
    }
    let spent=0;
    if(this.runner){
      this.runAge+=elapsed;
      this.activeMs+=elapsed;
    }
    try {
      while(spent<Math.min(budget,LAB_LIMITS.playerSteps)){
        if(!this.runner){
          this.active=this.queue.shift();
          if(!this.active){
            this.block=undefined;
            this.setStatus(this.persistent?'armed':'done');
            break;
          }
          this.events=[...this.events.slice(-15),this.active.trigger.event];
          this.runner=this.execute(this.active.handler.body);
          this.runAge=this.runCost=0;
          this.setStatus('running');
          this.serial++;
        }
        if(this.runAge>LAB_LIMITS.runMs)labError('timeout');
        if(this.pending?.until!==undefined){
          const {until,ready}=this.pending;
          if(now<until&&!ready?.()){
            this.setStatus('waiting');
            break;
          }
          this.pending=undefined;
          this.setStatus('running');
        }
        if(!this.pending){
          if(++this.runCost>LAB_LIMITS.runSteps)labError('limit');
          spent++;
          this.steps++;
          const result=this.runner.next();
          if(result.done===true){this.runner=undefined;continue;}
          this.pending=result.value as Yield;
        }
        if(this.pending.block){
          this.block=this.pending.block;
          this.serial++;
          if(!this.skipBreak&&(this.stepMode||this.breakpoints.has(this.block))){
            this.stepMode=false;
            this.pause(now);
            break;
          }
          this.skipBreak=false;
        }
        if(this.pending.until===undefined)this.pending=undefined;
      }
    } catch (error) {this.fail(error);}
    return spent;
  }
}
