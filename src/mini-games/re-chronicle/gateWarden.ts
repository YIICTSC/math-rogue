import type { PrismStrike } from './boss.ts';
import { CHRONICLE_BODY_HEIGHT, type Point } from './world.ts';

export const GATE_WARDEN_HP=8;
export const GATE_CORE={x:1083,y:348};
export const GATE_SWITCH={x:679,y:380};
export const GATE_REFLECT_X=786;
export const GATE_RAY_LIMIT=551;
export const END_ECHO={x:867,y:236};
const START=604, RETREAT=459, SPEED=16;
type Height='floor'|'catwalk';
type Mode='dormant'|'charge'|'ray'|'reflect'|'open'|'cleared';
export type GateWarden={
  hp:number;phase:1|2;mode:Mode;wave:Height;mirrors:Height;timer:number;age:number;hit:number;
};
export const makeGateWarden=():GateWarden=>({
  hp:GATE_WARDEN_HP,phase:1,mode:'dormant',wave:'floor',mirrors:'catwalk',timer:0,age:0,hit:0,
});
function enter(gate:GateWarden,mode:Mode,timer:number){
  gate.mode=mode;gate.timer=timer;gate.age=0;
}
export function gateRayBand(gate:Pick<GateWarden,'wave'>):readonly [number,number]{
  return gate.wave==='floor'?[350,380]:[268,302];
}
export function gateRayHead(gate:GateWarden){
  return Math.max(GATE_RAY_LIMIT,GATE_CORE.x-gate.age*SPEED);
}
export function stepGateWarden(gate:GateWarden,p:Point):-1|0{
  if(gate.hit>0)gate.hit--;
  if(gate.mode==='cleared'){gate.age++;return 0;}
  if(p.x<RETREAT&&gate.mode!=='dormant'){
    Object.assign(gate,makeGateWarden());
    return 0;
  }
  if(gate.mode==='dormant'){
    if(p.x>=START)enter(gate,'charge',91);
    return 0;
  }
  gate.age++;gate.timer--;
  if(gate.mode==='charge'&&gate.timer<=0)enter(gate,'ray',Math.ceil((GATE_CORE.x-GATE_RAY_LIMIT)/SPEED));
  else if(gate.mode==='ray'){
    const head=gateRayHead(gate), tail=head+SPEED;
    const reachesMirror=tail>=GATE_REFLECT_X&&head<=GATE_REFLECT_X&&gate.mirrors===gate.wave;
    const edge=reachesMirror?GATE_REFLECT_X:head;
    const [top,bottom]=gateRayBand(gate);
    const hit=p.y>top&&p.y-CHRONICLE_BODY_HEIGHT<bottom&&p.x+9>=edge&&p.x-9<=tail;
    if(reachesMirror)enter(gate,'reflect',24);
    else if(gate.timer<=0)nextAttack(gate,87);
    return hit?-1:0;
  }else if(gate.mode==='reflect'&&gate.timer<=0)enter(gate,'open',205);
  else if(gate.mode==='open'&&gate.timer<=0)nextAttack(gate,110);
  return 0;
}
function nextAttack(gate:GateWarden,ticks:number){
  if(gate.phase===2)gate.wave=gate.wave==='floor'?'catwalk':'floor';
  enter(gate,'charge',ticks);
}
export function strikeGateWarden(gate:GateWarden,from:number,to:number,y:number):PrismStrike{
  if(gate.mode==='dormant'||gate.mode==='cleared'||Math.abs(y-GATE_CORE.y)>25||
    Math.min(from,to)>GATE_CORE.x+20||Math.max(from,to)<GATE_CORE.x-20)return 'miss';
  if(gate.mode!=='open')return 'guarded';
  gate.hp--;gate.hit=11;
  if(!gate.hp){enter(gate,'cleared',0);return 'defeated';}
  if(gate.phase===1&&gate.hp<=GATE_WARDEN_HP/2){
    gate.phase=2;gate.wave='catwalk';
    enter(gate,'charge',133);
    return 'fractured';
  }
  return 'hit';
}
