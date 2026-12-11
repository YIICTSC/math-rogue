import {MAP_HEIGHT, MAP_WIDTH} from '../worldDimensions';
import {WORLD_SCALE} from '../worldLandscape';

export type RaceCoursePoint = Readonly<{x:number;y:number;z:number}>;
export type RaceCourseDefinition = Readonly<{
  start:RaceCoursePoint|null;
  checkpoints:readonly RaceCoursePoint[];
  goal:RaceCoursePoint|null;
}>;
export const RACE_COURSE_MAX_CHECKPOINTS = 12;

function exact(input:unknown, keys:readonly string[]):Record<string,unknown>|null {
  if(!input||typeof input!=='object'||Array.isArray(input))return null;
  const proto=Object.getPrototypeOf(input);
  if(proto!==Object.prototype&&proto!==null)return null;
  if(Reflect.ownKeys(input).length!==keys.length)return null;
  const values:Record<string,unknown>=Object.create(null);
  for(const key of keys){
    const field=Object.getOwnPropertyDescriptor(input,key);
    if(!field?.enumerable||!Object.hasOwn(field,'value'))return null;
    values[key]=field.value;
  }
  return values;
}

function point(input:unknown):RaceCoursePoint|null {
  const source=exact(input,['x','y','z']);
  if(!source)return null;
  const {x,y,z}=source;
  if(typeof x!=='number'||typeof y!=='number'||typeof z!=='number'||
    x<.5||x>=MAP_WIDTH||z<.5||z>=MAP_HEIGHT||
    !Number.isInteger(x-.5)||!Number.isInteger(z-.5)||!Number.isInteger(y)||
    y< -17||y> WORLD_SCALE.ceiling+1)return null;
  return Object.freeze({x,y,z});
}

/** Parses reusable author data, including unfinished layouts. A test run also
 * validates required markers, physical terrain and overlap on a disposable world. */
export function parseRaceCourseDefinition(input:unknown):RaceCourseDefinition|null {
  try {
    const source=exact(input,['start','checkpoints','goal']);
    if(!source)return null;
    const {start:rawStart,checkpoints:rawCheckpoints,goal:rawGoal}=source;
    if(!Array.isArray(rawCheckpoints)||rawCheckpoints.length>RACE_COURSE_MAX_CHECKPOINTS||
      Reflect.ownKeys(rawCheckpoints).length!==rawCheckpoints.length+1)return null;
    const start=rawStart===null?null:point(rawStart),goal=rawGoal===null?null:point(rawGoal);
    if((rawStart!==null&&!start)||(rawGoal!==null&&!goal))return null;
    const checkpoints:RaceCoursePoint[]=[];
    for(let i=0;i<rawCheckpoints.length;i++){
      const d=Object.getOwnPropertyDescriptor(rawCheckpoints,String(i));
      if(!d?.enumerable||!Object.hasOwn(d,'value'))return null;
      const checked=point(d.value);
      if(!checked)return null;
      checkpoints.push(checked);
    }
    return Object.freeze({start,checkpoints:Object.freeze(checkpoints),goal});
  } catch { return null; }
}
