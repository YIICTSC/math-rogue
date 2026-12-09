import {visitRecord} from './islandVisitWire';

export const GARDEN_PLOTS=4;
export const GARDEN_LIMIT=256;
export const GARDEN_OP=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
export const GARDEN_ID=/^[a-f0-9]{32}$/;
export const GARDEN_PROOF=/^[a-f0-9]{32}\.[A-Za-z0-9_-]{43}$/;
export type GardenPlot='empty'|'planted'|'watered';
export type GardenAction='plant'|'water'|'harvest';
export type GardenView=Readonly<{rev:number;plots:readonly GardenPlot[];harvest:number}>;
export type GardenState=GardenView&Readonly<{ops:readonly string[]}>;
export type GardenCommand=Readonly<{id:string;rev:number;plot:number;action:GardenAction}>;
export type GardenResult='accepted'|'duplicate'|'stale'|'invalid'|'limit';
const count=(n:unknown):n is number=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=0&&n<=GARDEN_LIMIT;
const validPlot=(x:unknown):x is GardenPlot=>x==='empty'||x==='planted'||x==='watered';
const validAction=(x:unknown):x is GardenAction=>x==='plant'||x==='water'||x==='harvest';
export function readGardenCommand(input:unknown):GardenCommand|null{
 const d=visitRecord(input);
 return d&&typeof d.id==='string'&&GARDEN_OP.test(d.id)&&count(d.rev)&&count(d.plot)&&d.plot<GARDEN_PLOTS&&validAction(d.action)
  ?{id:d.id,rev:d.rev,plot:d.plot,action:d.action}:null;
}
export function readGardenView(input:unknown):GardenView|null{
 const d=visitRecord(input);
 if(!d||!count(d.rev)||!count(d.harvest)||d.harvest*3>d.rev||!Array.isArray(d.plots)||d.plots.length!==GARDEN_PLOTS)return null;
 const plots:GardenPlot[]=[];
 for(const v of d.plots){if(!validPlot(v))return null;plots.push(v);}
 const active=plots.reduce((n,v)=>n+(v==='watered'?2:v==='planted'?1:0),0);
 if(d.harvest*3+active!==d.rev)return null;
 return Object.freeze({rev:d.rev,harvest:d.harvest,plots:Object.freeze(plots)});
}
export function readGardenState(input:unknown):GardenState|null{
 const d=visitRecord(input),view=readGardenView(d);
 if(!view||!d||!Array.isArray(d.ops)||d.ops.length!==view.rev)return null;
 const ops:string[]=[];const seen=new Set<string>();
 for(const id of d.ops){
  if(typeof id!=='string'||!GARDEN_OP.test(id)||seen.has(id))return null;
  ops.push(id);seen.add(id);
 }
 return Object.freeze({...view,ops:Object.freeze(ops)});
}
export const emptyGarden=():GardenState=>readGardenState({rev:0,harvest:0,plots:Array(GARDEN_PLOTS).fill('empty'),ops:[]})!;
export const gardenView=(s:GardenState):GardenView=>({rev:s.rev,harvest:s.harvest,plots:s.plots});
export const nextGardenAction=(plot:GardenPlot):GardenAction=>plot==='empty'?'plant':plot==='planted'?'water':'harvest';
export function applyGardenCommand(s:GardenState,input:unknown):{state:GardenState;result:GardenResult}{
 const cmd=readGardenCommand(input);if(!cmd)return {state:s,result:'invalid'};
 if(s.ops.includes(cmd.id))return {state:s,result:'duplicate'};
 if(cmd.rev!==s.rev)return {state:s,result:'stale'};
 if(s.rev===GARDEN_LIMIT)return {state:s,result:'limit'};
 if(nextGardenAction(s.plots[cmd.plot])!==cmd.action)return {state:s,result:'invalid'};
 const plots=[...s.plots];plots[cmd.plot]=cmd.action==='plant'?'planted':cmd.action==='water'?'watered':'empty';
 const next=readGardenState({rev:s.rev+1,plots,harvest:s.harvest+Number(cmd.action==='harvest'),ops:[...s.ops,cmd.id]});
 return next?{state:next,result:'accepted'}:{state:s,result:'invalid'};
}
