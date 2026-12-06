import type { PrismStrike } from './boss.ts';
import { CHRONICLE_BODY_HEIGHT, type Point } from './world.ts';

export const FORGE_WARDEN_HP=8;
export const WARDEN_CORE={x:971,y:333};
export const WARDEN_HAND={x:739,y:360};
export const WARDEN_STAR={x:889,y:280};
export const WARDEN_WHEEL=1;
export const WARDEN_REMOTE=2;
const START_X=610;
const RETREAT_X=471;
const WAVE_SPEED=19;
const WAVE_TICKS=25;
export const FURNACE_WAVE_REACH=WAVE_SPEED*WAVE_TICKS;
type WardenWave='floor'|'catwalk';
export type WardenMode='dormant'|'heat'|'sweep'|'venting'|'open'|'cleared';
export type FurnaceWarden={
  hp:number; phase:1|2; mode:WardenMode; wave:WardenWave; timer:number; age:number; valves:number; heat:number; hit:number;
};
export const makeFurnaceWarden=():FurnaceWarden=>({
  hp:FORGE_WARDEN_HP,phase:1,mode:'dormant',wave:'floor',timer:0,age:0,valves:0,heat:30,hit:0,
});

function enter(warden:FurnaceWarden,mode:WardenMode,timer:number){
  warden.mode=mode;warden.timer=timer;warden.age=0;
}
export function requiredWardenValves(warden:FurnaceWarden){
  return warden.phase===1?WARDEN_WHEEL:WARDEN_WHEEL|WARDEN_REMOTE;
}

export function canTurnWardenValve(warden:FurnaceWarden,valve:number){
  return (warden.mode==='heat'||warden.mode==='sweep')&&!!(requiredWardenValves(warden)&valve)&&!(warden.valves&valve);
}

export function turnWardenValve(warden:FurnaceWarden,valve:number){
  if(!canTurnWardenValve(warden,valve))return false;
  warden.valves|=valve;
  if(warden.valves===requiredWardenValves(warden))enter(warden,'venting',44);
  return true;
}

export function wardenWaveBand(warden:FurnaceWarden):readonly [number,number]{
  return warden.wave==='floor'?[335,360]:[260,301];
}

export function wardenWaveFront(warden:FurnaceWarden){
  return warden.mode==='sweep'?warden.age*WAVE_SPEED:0;
}

export function stepFurnaceWarden(warden:FurnaceWarden,p:Point):-1|0|1{
  if(warden.hit>0)warden.hit--;
  if(warden.mode==='cleared'){warden.age++;return 0;}
  if(p.x<RETREAT_X&&warden.mode!=='dormant'){
    Object.assign(warden,makeFurnaceWarden());
    return 0;
  }
  if(warden.mode==='dormant'){
    if(p.x>=START_X)enter(warden,'heat',104);
    return 0;
  }
  const cold=warden.mode==='venting'||warden.mode==='open';
  warden.heat=cold?Math.max(0,warden.heat-3):Math.min(100,warden.heat+2);
  warden.timer--;warden.age++;
  if(warden.mode==='heat'){
    if(warden.timer<=0)enter(warden,'sweep',WAVE_TICKS);
    return 0;
  }
  if(warden.mode==='sweep'){
    const [top,bottom]=wardenWaveBand(warden);
    const front=wardenWaveFront(warden), distance=Math.abs(p.x-WARDEN_CORE.x);
    const hit=p.y>top&&p.y-CHRONICLE_BODY_HEIGHT<bottom&&distance+10>=front-WAVE_SPEED&&distance-10<=front;
    if(warden.timer<=0){
      if(warden.phase===2)warden.wave=warden.wave==='floor'?'catwalk':'floor';
      enter(warden,'heat',83);
    }
    return hit?(p.x<WARDEN_CORE.x?-1:1):0;
  }
  if(warden.mode==='venting'&&warden.timer<=0)enter(warden,'open',143);
  else if(warden.mode==='open'&&warden.timer<=0){
    warden.valves=0;
    enter(warden,'heat',96);
  }
  return 0;
}

export function strikeFurnaceWarden(warden:FurnaceWarden,from:number,to:number,y:number):PrismStrike{
  if(warden.mode==='dormant'||warden.mode==='cleared'||Math.abs(y-WARDEN_CORE.y)>21||
    Math.min(from,to)>WARDEN_CORE.x+21||Math.max(from,to)<WARDEN_CORE.x-21)return 'miss';
  if(warden.mode!=='open')return 'guarded';
  warden.hp--;warden.hit=10;
  if(!warden.hp){enter(warden,'cleared',0);return 'defeated';}
  if(warden.hp<=FORGE_WARDEN_HP/2&&warden.phase===1){
    warden.phase=2;warden.valves=0;warden.wave='catwalk';
    enter(warden,'heat',125);
    return 'fractured';
  }
  return 'hit';
}
