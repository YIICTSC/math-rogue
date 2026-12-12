import { CLASSROOM_FLOOR as floor } from './classroomMemory.ts';

export const LAST_BELL_HP=8;
export const BELL_CORE={x:1336,y:floor-24};
export const LAST_STAGE=[1112,1518] as const;
export type LastBell={
  hp:number; phase:1|2; mode:'warning'|'pulse'|'open'|'cleared'; wave:'ground'|'ink';
  time:number; target:number; hit:number;
};
export function wakeBell():LastBell{
  return {hp:LAST_BELL_HP,phase:1,mode:'warning',wave:'ground',time:84,target:0,hit:0};
}

// The ink column stays where the player was when the warning began.
export function bellColumns(b:LastBell){
  return [b.target,b.target+(b.target<BELL_CORE.x?90:-90)];
}
export function tickLastBell(b:LastBell,x:number){
  if(b.hit)b.hit--;
  if(--b.time>0)return;
  if(b.mode==='warning'){
    b.mode='pulse';b.time=15;
  }else if(b.mode==='pulse'){
    b.mode='open';b.time=b.phase===1?116:94;
  }else if(b.mode==='open'){
    b.mode='warning';b.time=b.phase===1?65:52;
    b.wave=b.phase===2&&b.wave==='ground'?'ink':'ground';
    b.target=Math.round(x);
  }
}
export function strikeLastBell(b:LastBell,magic:boolean){
  if(b.mode!=='open'||b.hit||magic!==(b.phase===2))return false;
  b.hp--;
  b.hit=13;
  if(b.hp===LAST_BELL_HP/2){
    b.phase=2;
    b.time=1;
  }else if(!b.hp){
    b.mode='cleared';b.time=86;
  }
  return true;
}
