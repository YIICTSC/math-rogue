import { CHRONICLE_BODY_HEIGHT, VAULT_HIGH_WATER, VAULT_LOW_WATER, type Point } from './world.ts';
import type { PrismStrike } from './boss.ts';

export const BELL_HP=8;
export const BELL_X=953;
const START_X=628;
const RETREAT_X=447;
const WAVE_SPEED=16;
const WAVE_TICKS=32;
export const BELL_WAVE_REACH=WAVE_SPEED*WAVE_TICKS;
type BellWave='bottom'|'surface';
export type BellMode='dormant'|'charge'|'wave'|'open'|'surge'|'cleared';
export type TidalBell={hp:number; phase:1|2; mode:BellMode; wave:BellWave; timer:number; age:number; water:number; hit:number;};

export const makeTidalBell=():TidalBell=>({
  hp:BELL_HP,phase:1,mode:'dormant',wave:'bottom',timer:0,age:0,water:VAULT_LOW_WATER,hit:0,
});

function enter(bell:TidalBell,mode:BellMode,timer:number){
  bell.mode=mode;bell.timer=timer;bell.age=0;
}

function tideTarget(bell:TidalBell){
  return bell.wave==='surface'&&bell.mode!=='cleared' ? VAULT_HIGH_WATER : VAULT_LOW_WATER;
}

export function bellCoreY(bell:TidalBell) {
  return bell.water+14;
}

export function bellWaveBand(bell:TidalBell):readonly [number,number]{
  return bell.wave==='surface'?[bell.water+7,bell.water+36]:[450,480];
}

export function bellWaveFront(bell:TidalBell){
  return bell.mode==='wave'?bell.age*WAVE_SPEED:0;
}

export function stepTidalBell(bell:TidalBell,p:Point):-1|0|1{
  const delta=tideTarget(bell)-bell.water;
  bell.water+=Math.sign(delta)*Math.min(Math.abs(delta),3);
  if(bell.hit>0)bell.hit--;
  if(bell.mode==='cleared'){bell.age++;return 0;}
  if(p.x<RETREAT_X&&bell.mode!=='dormant'){
    Object.assign(bell,makeTidalBell(),{water:bell.water});
    return 0;
  }
  if(bell.mode==='dormant'){
    if(p.x>=START_X)enter(bell,'charge',79);
    return 0;
  }
  bell.timer--;
  bell.age++;
  switch(bell.mode){
    case 'surge':
      if(bell.timer<=0)enter(bell,'charge',56);
      return 0;
    case 'charge':
      if(bell.timer<=0)enter(bell,'wave',WAVE_TICKS);
      return 0;
    case 'wave': {
      const front=bellWaveFront(bell), distance=Math.abs(BELL_X-p.x);
      const [top,bottom]=bellWaveBand(bell);
      const inBand=p.y>top&&p.y-CHRONICLE_BODY_HEIGHT<bottom;
      const touches=distance+10>=front-WAVE_SPEED&&distance-10<=front;
      if(bell.timer<=0)enter(bell,'open',117);
      return inBand&&touches?(p.x<BELL_X?-1:1):0;
    }
    case 'open':
      if(bell.timer>0)return 0;
      if(bell.phase===1)enter(bell,'charge',64);
      else{
        bell.wave=bell.wave==='surface'?'bottom':'surface';
        enter(bell,'surge',67);
      }
      return 0;
  }
}

export function strikeTidalBell(bell:TidalBell,from:number,to:number,y:number):PrismStrike {
  const core=bellCoreY(bell);
  if(bell.mode==='dormant'||bell.mode==='cleared'||Math.abs(core-y)>22||
    Math.min(from,to)>BELL_X+20||Math.max(from,to)<BELL_X-20) return 'miss';
  if(bell.mode!=='open')return 'guarded';
  bell.hp--;
  bell.hit=11;
  if(!bell.hp){enter(bell,'cleared',0);return 'defeated';}
  if(bell.hp<=BELL_HP/2&&bell.phase===1){
    bell.phase=2;
    bell.wave='surface';
    enter(bell,'surge',76);
    return 'fractured';
  }
  return 'hit';
}
