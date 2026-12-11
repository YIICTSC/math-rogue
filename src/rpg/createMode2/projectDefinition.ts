import {parseCreativeScenario,type CreativeScenarioV1} from '../creativeScenario';
import {createActionPolicy,parseCreateActionPolicy,type CreateActionPolicyV1} from './actionPolicy';
import {parseRaceCourseDefinition,type RaceCourseDefinition} from './raceCourseDefinition';
import {parseCreateProjectMetadata,type CreateProjectMetadata} from './projectMetadata';

/** Version 2 author document, not a running world nor a participant snapshot. */
export type CreateProjectDefinition = Readonly<{
  version:2;
  metadata:CreateProjectMetadata;
  scenario:CreativeScenarioV1;
  actionPolicy:CreateActionPolicyV1;
  raceCourse?:RaceCourseDefinition;
}>;

function ownData(input:unknown, keys:readonly string[],optional:readonly string[]=[]):Record<string,unknown>|null {
  if(!input||typeof input!=='object'||Array.isArray(input))return null;
  const proto=Object.getPrototypeOf(input);
  if(proto!==Object.prototype&&proto!==null)return null;
  const full=Reflect.ownKeys(input);
  if(full.some(key=>typeof key!=='string'||!keys.includes(key)&&!optional.includes(key)))return null;
  const out:Record<string,unknown>=Object.create(null);
  for(const key of [...keys,...optional.filter(key=>Object.hasOwn(input,key))]) {
    const d=Object.getOwnPropertyDescriptor(input,key);
    if(!d?.enumerable||!Object.hasOwn(d,'value'))return null;
    out[key]=d.value;
  }
  return out;
}
const metadataKeys=['version','title','description','thumbnailKey','genre','minPlayers','maxPlayers','timeLimitSeconds'];

export function parseCreateProjectDefinition(input:unknown):CreateProjectDefinition|null {
  try {
    const src=ownData(input,['version','metadata','scenario','actionPolicy'],['raceCourse']);
    if(!src||src.version!==2)return null;
    const metadata=parseCreateProjectMetadata(ownData(src.metadata,metadataKeys));
    const scenario=parseCreativeScenario(src.scenario);
    const actionPolicy=parseCreateActionPolicy(src.actionPolicy);
    if(!metadata||!scenario||!actionPolicy)return null;
    const a=actionPolicy.actions,r=scenario.rules;
    // Do not accept two contradictory values for settings already enforced by the old room runtime.
    if(a.flight!==r.allowFlight||a.blockPlace!==(r.allowBuild!==false)||
      a.blockBreak!==(r.allowBreak!==false)||a.playerCombat!==(r.combat!=='off')||
      (a.friendlyFire&&!a.playerCombat)||(a.doubleJump&&!a.jump))return null;
    const raceCourse=Object.hasOwn(src,'raceCourse')?parseRaceCourseDefinition(src.raceCourse):undefined;
    if(raceCourse===null)return null;
    return Object.freeze({version:2,metadata,scenario,actionPolicy,...(raceCourse?{raceCourse}:{})});
  } catch {
    return null;
  }
}

/** Copy v1 into a new author document. Never write back into the old save slot.
 * New optional capabilities are off until explicitly authored and implemented.
 */
export function importLegacyCreativeProject(scenarioInput:unknown,title:string):CreateProjectDefinition|null {
  try {
    const scenario=parseCreativeScenario(scenarioInput);
    if(!scenario)return null;
    const r=scenario.rules;
    const metadata={
      version:1,title,description:'',thumbnailKey:null,
      genre:r.goal?'race':r.combat!=='off'?'arena':'build',minPlayers:r.combat==='last-standing'?2:1,maxPlayers:24,
      timeLimitSeconds:null,
    };
    return parseCreateProjectDefinition({version:2,metadata,scenario,
      actionPolicy:createActionPolicy({flight:r.allowFlight,blockPlace:r.allowBuild!==false,blockBreak:r.allowBreak!==false,
        playerCombat:r.combat!=='off'}),
    });
  } catch {
    return null;
  }
}

/** Return fresh validated author data on each use; the match owns its mutable copy. */
export function cloneCreateProjectDefinition(input:unknown):CreateProjectDefinition|null {
  return parseCreateProjectDefinition(input);
}
