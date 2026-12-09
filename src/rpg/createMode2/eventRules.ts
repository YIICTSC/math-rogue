// Version 1 declarative vocabulary. The authority constructs events and context;
// clients never supply either. Effects are intentions, not imperative code.
export const RULE_TRIGGERS = [
  'game-started','player-joined','area-entered','area-left','button-pressed',
  'item-acquired','block-placed','block-broken','enemy-defeated','player-defeated',
  'goal-reached','timer-elapsed','score-changed','answer-correct','answer-incorrect',
] as const;
export const RULE_PREDICATES = [
  'on-team','holds-item','score-at-least','hp-at-most','seconds-left-at-most','kills-at-least',
  'correct-at-least','checkpoint-passed','switch-on','everyone-in-area',
] as const;
export const RULE_EFFECTS = [
  'change-score','grant-item','consume-item','heal','hurt','teleport','set-door',
  'set-block','spawn-enemy','change-time','message','sound','ask-question','change-team',
  'set-permission','respawn','set-winner','next-round','end-game','observe',
] as const;
export const RULE_PERMISSIONS = [
  'fly','dash','jump','double-jump','place','break','gather','craft','use-item',
  'trade','vehicle','fight-enemy','fight-player',
] as const;

type TriggerKind = typeof RULE_TRIGGERS[number];
type PredicateKind = typeof RULE_PREDICATES[number];
type EffectKind = typeof RULE_EFFECTS[number];
type Permission = typeof RULE_PERMISSIONS[number];
type ObjectKind = 'area'|'button'|'goal'|'timer'|'checkpoint'|'switch'|'door'
  |'destination'|'block-marker'|'enemy-spawner'|'question-gate'|'team'|'flag';
export type RuleObjectRef = string | Readonly<{id:string;kind:ObjectKind}>;
const DEFAULT_LIMITS = { rules:64, conditions:64, depth:4, actions:12, fires:16, steps:512, effects:48, spawned:16 } as const;
const triggerObject: Partial<Record<TriggerKind, ObjectKind>> = {
  'area-entered':'area','area-left':'area','button-pressed':'button','goal-reached':'goal','timer-elapsed':'timer',
};
const predicateObject: Partial<Record<PredicateKind, ObjectKind>> = {
  'on-team':'team','checkpoint-passed':'checkpoint','switch-on':'switch','everyone-in-area':'area',
};
const effectObject: Partial<Record<EffectKind, ObjectKind>> = {
  teleport:'destination','set-door':'door','set-block':'block-marker','spawn-enemy':'enemy-spawner',
  'ask-question':'question-gate','change-team':'team',
};

export type RuleTrigger = Readonly<{kind:TriggerKind;objectId?:string;itemId?:string}>;
type RulePredicate =
  | Readonly<{kind:'on-team'|'checkpoint-passed'|'switch-on'|'everyone-in-area';objectId:string}>
  | Readonly<{kind:'holds-item';itemId:string;amount:number}>
  | Readonly<{kind:'score-at-least'|'hp-at-most'|'seconds-left-at-most'|'kills-at-least'|'correct-at-least';value:number}>;
export type RuleCondition = RulePredicate | Readonly<{kind:'all'|'any';conditions:readonly RuleCondition[]}>;
export type RuleEffect =
  | Readonly<{kind:'change-score'|'heal'|'hurt'|'change-time';amount:number}>
  | Readonly<{kind:'grant-item'|'consume-item';itemId:string;amount:number}>
  | Readonly<{kind:'teleport'|'ask-question'|'change-team';objectId:string}>
  | Readonly<{kind:'set-door'|'set-block';objectId:string;enabled:boolean}>
  | Readonly<{kind:'spawn-enemy';objectId:string;amount:number}>
  | Readonly<{kind:'message';text:string}>
  | Readonly<{kind:'sound';soundId:string}>
  | Readonly<{kind:'set-permission';permission:Permission;enabled:boolean;seconds:number}>
  | Readonly<{kind:'respawn'|'set-winner'|'next-round'|'end-game'|'observe'}>;
export type EventRule = Readonly<{ id:string; when:RuleTrigger; if?:RuleCondition; do:readonly RuleEffect[] }>;
export type RuleEvent = Readonly<RuleTrigger & {actorId?:string}>;
type Actor = Readonly<{
  teamId?:string; items?:Readonly<Record<string,number>>; score?:number; hp?:number;
  kills?:number; correct?:number; checkpoints?:ReadonlySet<string>;
}>;
export type RuleContext = Readonly<{
  actor?:Actor; secondsLeft?:number; switches?:ReadonlySet<string>; areasWithEveryone?:ReadonlySet<string>;
}>;
export type EventBudget = Readonly<{steps:number;effects:number;spawned:number;fires:number}>;
export type RuleIssue = Readonly<{path:string; code:'invalid'|'limit'|'missing-reference'|'wrong-object-kind'|'duplicate'}>;
export type EventValidation =
  | Readonly<{ok:true;rules:readonly EventRule[]}>
  | Readonly<{ok:false;issues:readonly RuleIssue[]}>;
export type EventEvaluation = Readonly<{
  effects:readonly Readonly<{ruleId:string;actorId?:string;effect:RuleEffect}>[];
  evaluated:number;fired:number;exhausted:boolean;remaining:EventBudget;
}>;

function object(value:unknown): value is Record<string,unknown> {
  return value!==null && typeof value==='object' && !Array.isArray(value);
}
function only(value:Record<string,unknown>,keys:readonly string[]) {
  return Object.keys(value).every(k=>keys.includes(k));
}
function oneOf<T extends string>(value:unknown, values:readonly T[]): value is T {
  return typeof value==='string' && (values as readonly string[]).includes(value);
}
const validId = (v:unknown):v is string => typeof v==='string' && /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,63}$/.test(v)
  && v!=='constructor' && v!=='prototype';
const integer = (v:unknown,min:number,max:number):v is number => typeof v==='number' && Number.isSafeInteger(v) && v>=min && v<=max;

export function validateEventRules(raw:unknown, objects:readonly RuleObjectRef[]): EventValidation {
  const issues:RuleIssue[]=[];
  const issue = (path:string,code:RuleIssue['code']='invalid'):undefined=>{issues.push({path,code});return undefined;};
  if(!Array.isArray(raw)) return {ok:false,issues:[{path:'rules',code:'invalid'}]};
  if(raw.length>DEFAULT_LIMITS.rules) return {ok:false,issues:[{path:'rules',code:'limit'}]};
  const known=new Map<string,ObjectKind|undefined>();
  for(const ref of objects) known.set(typeof ref==='string'?ref:ref.id,typeof ref==='string'?undefined:ref.kind);
  const ref = (id:unknown,kind:ObjectKind,path:string):id is string => {
    if(!validId(id)){issue(path);return false;}
    if(!known.has(id)){issue(path,'missing-reference');return false;}
    const actual=known.get(id);
    if(actual!==undefined&&actual!==kind){issue(path,'wrong-object-kind');return false;}
    return true;
  };

  function when(value:unknown, path:string):RuleTrigger|undefined {
    if(!object(value)||!oneOf(value.kind,RULE_TRIGGERS))return issue(path);
    const kind=value.kind, objectKind=triggerObject[kind];
    if(objectKind){
      if(!only(value,['kind','objectId']))return issue(path);
      if(!ref(value.objectId,objectKind,path+'.objectId'))return undefined;
      return {kind,objectId:value.objectId};
    }
    if(kind==='item-acquired'){
      if(!only(value,['kind','itemId'])||(value.itemId!==undefined&&!validId(value.itemId)))return issue(path);
      return value.itemId===undefined?{kind}:{kind,itemId:value.itemId};
    }
    return only(value,['kind'])?{kind}:issue(path);
  }
  let nodes=0;
  function condition(value:unknown,path:string,depth:number):RuleCondition|undefined {
    if(depth>DEFAULT_LIMITS.depth||++nodes>DEFAULT_LIMITS.conditions)return issue(path,'limit');
    if(!object(value))return issue(path);
    const kind=value.kind;
    if(kind==='all'||kind==='any'){
      if(!only(value,['kind','conditions'])||!Array.isArray(value.conditions)||!value.conditions.length)return issue(path);
      if(value.conditions.length>DEFAULT_LIMITS.conditions)return issue(path,'limit');
      const conditions:RuleCondition[]=[];
      for(let i=0;i<value.conditions.length;i++){
        const child=condition(value.conditions[i],path+'.conditions['+i+']',depth+1);
        if(!child)return undefined;
        conditions.push(child);
      }
      return {kind,conditions};
    }
    if(!oneOf(kind,RULE_PREDICATES))return issue(path);
    switch(kind) {
      case 'on-team':case 'checkpoint-passed':case 'switch-on':case 'everyone-in-area':
        if(!only(value,['kind','objectId']))return issue(path);
        return ref(value.objectId,predicateObject[kind]!,path+'.objectId')?{kind,objectId:value.objectId}:undefined;
      case 'holds-item':
        return only(value,['kind','itemId','amount'])&&validId(value.itemId)&&integer(value.amount,1,100000)
          ?{kind,itemId:value.itemId,amount:value.amount}:issue(path);
      default:
        return only(value,['kind','value'])&&integer(value.value,kind==='score-at-least'?-1000000:0,1000000)
          ?{kind,value:value.value}:issue(path);
    }
  }
  function effect(value:unknown,path:string):RuleEffect|undefined {
    if(!object(value)||!oneOf(value.kind,RULE_EFFECTS))return issue(path);
    const kind=value.kind;
    const objectKind=effectObject[kind];
    if(objectKind&&!ref(value.objectId,objectKind,path+'.objectId'))return undefined;
    switch(kind){
      case 'change-score':case 'change-time':case 'heal':case 'hurt': {
        const signed=kind==='change-score'||kind==='change-time';
        const maximum=kind==='change-score'?100000:kind==='change-time'?3600:1000;
        return only(value,['kind','amount'])&&integer(value.amount,signed?-maximum:1,maximum)&&value.amount!==0
          ?{kind,amount:value.amount}:issue(path);
      }
      case 'grant-item':case 'consume-item':
        return only(value,['kind','itemId','amount'])&&validId(value.itemId)&&integer(value.amount,1,1000)
          ?{kind,itemId:value.itemId,amount:value.amount}:issue(path);
      case 'teleport':case 'ask-question':case 'change-team':
        return only(value,['kind','objectId'])&&validId(value.objectId)?{kind,objectId:value.objectId}:issue(path);
      case 'set-door':case 'set-block':
        return only(value,['kind','objectId','enabled'])&&validId(value.objectId)&&typeof value.enabled==='boolean'
          ?{kind,objectId:value.objectId,enabled:value.enabled}:issue(path);
      case 'spawn-enemy':
        return only(value,['kind','objectId','amount'])&&validId(value.objectId)&&integer(value.amount,1,16)
          ?{kind,objectId:value.objectId,amount:value.amount}:issue(path);
      case 'message':
        return only(value,['kind','text'])&&typeof value.text==='string'&&value.text.trim().length>0&&value.text.length<=160
          ?{kind,text:value.text}:issue(path);
      case 'sound':
        return only(value,['kind','soundId'])&&validId(value.soundId)?{kind,soundId:value.soundId}:issue(path);
      case 'set-permission':
        return only(value,['kind','permission','enabled','seconds'])&&oneOf(value.permission,RULE_PERMISSIONS)
          &&typeof value.enabled==='boolean'&&integer(value.seconds,0,600)
          ?{kind,permission:value.permission,enabled:value.enabled,seconds:value.seconds}:issue(path);
      default: return only(value,['kind'])?{kind}:issue(path);
    }
  }

  const rules:EventRule[]=[];
  const ids=new Set<string>();
  for(let i=0;i<raw.length;i++){
    const value:unknown=raw[i],path='rules['+i+']', before=issues.length;
    if(!object(value)||!validId(value.id)||!only(value,['id','when','if','do'])){issue(path);continue;}
    if(ids.has(value.id)){issue(path+'.id','duplicate');continue;}
    ids.add(value.id);
    if(!Array.isArray(value.do)||!value.do.length){issue(path+'.do');continue;}
    if(value.do.length>DEFAULT_LIMITS.actions){issue(path+'.do','limit');continue;}
    const trigger=when(value.when,path+'.when');
    nodes=0;
    const guard=value.if===undefined?undefined:condition(value.if,path+'.if',1);
    const effects:RuleEffect[]=[];
    for(let j=0;j<value.do.length;j++){
      const next=effect(value.do[j],path+'.do['+j+']');
      if(next)effects.push(next);
    }
    if(trigger&&before===issues.length)rules.push({id:value.id,when:trigger,...(guard?{if:guard}:{}),do:effects});
  }
  return issues.length?{ok:false,issues}:{ok:true,rules};
}

export function newEventBudget(overrides:Partial<EventBudget>={}):EventBudget {
  const bounded=(v:unknown,max:number)=>v===undefined?max:typeof v==='number'&&Number.isSafeInteger(v)?Math.max(0,Math.min(v,max)):0;
  return {
    steps:bounded(overrides.steps,DEFAULT_LIMITS.steps),effects:bounded(overrides.effects,DEFAULT_LIMITS.effects),
    spawned:bounded(overrides.spawned,DEFAULT_LIMITS.spawned),fires:bounded(overrides.fires,DEFAULT_LIMITS.fires),
  };
}
const atLeast=(value:unknown,min:number)=>typeof value==='number'&&Number.isFinite(value)&&value>=min;
const atMost=(value:unknown,max:number)=>typeof value==='number'&&Number.isFinite(value)&&value<=max;

const actorEffects: ReadonlySet<EffectKind> = new Set([
  'grant-item','consume-item','heal','hurt','teleport','ask-question','change-team',
  'set-permission','respawn','set-winner','observe',
]);

/** Evaluate validated rules against a single authoritative snapshot.
 * Carry remaining into all subsequent evaluations this tick/cascade; do not
 * recursively evaluate effects. Effects are committed by an authority which
 * validates current target, match state, sound/item catalogs and permissions.
 */
export function evaluateEventRules(
  rules:readonly EventRule[], event:RuleEvent, context:RuleContext, budget:EventBudget=newEventBudget(),
):EventEvaluation {
  const remaining={...newEventBudget(budget)};
  const effects:Array<EventEvaluation['effects'][number]>=[];
  let evaluated=0,fired=0,exhausted=false;
  const spend=()=>{
    if(remaining.steps===0){exhausted=true;return false;}
    remaining.steps--;
    return true;
  };
  function test(c:RuleCondition):boolean {
    if(!spend())return false;
    const a=context.actor;
    switch(c.kind){
      case 'all':return c.conditions.every(test);
      case 'any':return c.conditions.some(test);
      case 'on-team':return a?.teamId===c.objectId;
      case 'holds-item':return !!a?.items&&Object.hasOwn(a.items,c.itemId)&&atLeast(a.items[c.itemId],c.amount);
      case 'score-at-least':return atLeast(a?.score,c.value);
      case 'hp-at-most':return atMost(a?.hp,c.value);
      case 'seconds-left-at-most':return atMost(context.secondsLeft,c.value);
      case 'kills-at-least':return atLeast(a?.kills,c.value);
      case 'correct-at-least':return atLeast(a?.correct,c.value);
      case 'checkpoint-passed':return a?.checkpoints?.has(c.objectId)===true;
      case 'switch-on':return context.switches?.has(c.objectId)===true;
      case 'everyone-in-area':return context.areasWithEveryone?.has(c.objectId)===true;
    }
  }
  for(const rule of rules){
    if(!spend())break;
    if(rule.when.kind!==event.kind || (rule.when.objectId!==undefined&&rule.when.objectId!==event.objectId)
      || (rule.when.itemId!==undefined&&rule.when.itemId!==event.itemId))continue;
    evaluated++;
    if(rule.if&&!test(rule.if)){if(exhausted)break;continue;}
    const actions=rule.do;
    if(!event.actorId&&actions.some(item=>actorEffects.has(item.kind)))continue;
    const spawnCount=actions.reduce((count,effect)=>count+(effect.kind==='spawn-enemy'?effect.amount:0),0);
    // One rule is atomic with respect to the budget: never emit just half of it.
    if(exhausted||!remaining.fires||remaining.effects<actions.length||remaining.spawned<spawnCount){
      exhausted=true;break;
    }
    remaining.fires--;remaining.effects-=actions.length;remaining.spawned-=spawnCount;fired++;
    for(const effect of actions)effects.push({ruleId:rule.id,actorId:event.actorId,effect});
  }
  return {effects,evaluated,fired,exhausted,remaining};
}
