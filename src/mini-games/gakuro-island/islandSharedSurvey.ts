import {GARDEN_OP} from './islandSharedGarden';
import {visitRecord} from './islandVisitWire';

export const SURVEY_SPOTS=['garden','meadow','woods','shore'] as const;
export const SURVEY_ROUTES=3;
export const SURVEY_ROUTE_TURNS=7;
export type SurveyAction='inspect'|'net'|'dig'|'next';
export type Species='butterfly'|'ladybug'|'beetle'|'dragonfly'|'grasshopper'|'firefly';
export type Treasure='shell'|'fossil'|'bottle';
export type Find=Species|Treasure;
export type SurveySpot='unknown'|'wings'|'shine'|'empty'|Find;
export type SurveyView=Readonly<{rev:number;route:number;spots:readonly SurveySpot[]}>;
export type SurveyState=SurveyView&Readonly<{ops:readonly string[]}>;
export type SurveyResult='accepted'|'invalid'|'duplicate'|'stale'|'wrong-tool';

const insects=new Set<unknown>(['butterfly','ladybug','beetle','dragonfly','grasshopper','firefly']);
const treasures=new Set<unknown>(['shell','fossil','bottle']);
export const foundInsect=(v:unknown):v is Species=>insects.has(v);
export const foundTreasure=(v:unknown):v is Treasure=>treasures.has(v);
export const foundSurveyItem=(v:unknown):v is Find=>foundInsect(v)||foundTreasure(v);
export const surveyCompleted=(v:SurveyView)=>v.spots.every(s=>s==='empty'||foundSurveyItem(s));
const enumSpot=(v:unknown):v is SurveySpot=>v==='unknown'||v==='wings'||v==='shine'||v==='empty'||foundSurveyItem(v);
const int=(value:unknown,max:number):value is number=>typeof value==='number'&&Number.isSafeInteger(value)&&value>=0&&value<=max;
export const emptySurvey=(route=0):SurveyState=>Object.freeze({
 route,rev:route*(SURVEY_ROUTE_TURNS+1),
 spots:Object.freeze(SURVEY_SPOTS.map(()=>'unknown' as const)),ops:Object.freeze([]),
});
export function readSurveyView(value:unknown):SurveyView|null{
 const d=visitRecord(value);
 if(!d||!int(d.rev,SURVEY_ROUTES*(SURVEY_ROUTE_TURNS+1)-1)||!int(d.route,SURVEY_ROUTES-1)
  ||!Array.isArray(d.spots)||d.spots.length!==SURVEY_SPOTS.length||!d.spots.every(enumSpot))return null;
 const spots:SurveySpot[]=[...d.spots];
 const bug=spots.filter(x=>x==='wings'||foundInsect(x)).length;
 const treasure=spots.filter(x=>x==='shine'||foundTreasure(x)).length;
 const empty=spots.filter(x=>x==='empty').length;
 const finds=spots.filter(foundSurveyItem);
 const count=spots.length-spots.filter(x=>x==='unknown').length+finds.length;
 if(bug>2||treasure>1||empty>1||new Set(finds).size!==finds.length||d.rev!==d.route*(SURVEY_ROUTE_TURNS+1)+count)return null;
 return Object.freeze({rev:d.rev,route:d.route,spots:Object.freeze(spots)});
}
export function readSurveyState(value:unknown):SurveyState|null{
 const d=visitRecord(value),view=readSurveyView(value);
 if(!view||!d||!Array.isArray(d.ops)||d.ops.length!==view.rev)return null;
 const ops:string[]=[];
 for(const id of d.ops){if(typeof id!=='string'||!GARDEN_OP.test(id)||ops.includes(id))return null;ops.push(id);}
 return Object.freeze({...view,ops:Object.freeze(ops)});
}
export function readSurveyCommand(value:unknown):{id:string;rev:number;spot:number;action:SurveyAction}|null{
 const d=visitRecord(value);
 if(!d||typeof d.id!=='string'||!GARDEN_OP.test(d.id)||!int(d.rev,SURVEY_ROUTES*(SURVEY_ROUTE_TURNS+1)-1)
  ||(d.action!=='next'&&d.action!=='inspect'&&d.action!=='net'&&d.action!=='dig'))return null;
 if(d.action==='next')return d.spot===undefined?{id:d.id,rev:d.rev,spot:-1,action:d.action}:null;
 return int(d.spot,SURVEY_SPOTS.length-1)?{id:d.id,rev:d.rev,spot:d.spot,action:d.action}:null;
}
