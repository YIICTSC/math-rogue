import type { BattlePoint } from './battleFeedback';
import { project } from './quarter';
import { cellPoint, neighbor, validDungeonCell, type Floor } from './world';

type Point = { x: number; y: number };
export type QuarterCombatFrame = { left:number; top:number; width:number; height:number };
export const quarterDistance = (a:number,b:number) => {
  const x=cellPoint(a),y=cellPoint(b);
  return Math.abs(x.x-y.x)+Math.abs(x.y-y.y);
};

// Reuse the exploration map's projection. Camera bounds include every present
// actor (including a cue's departing cell), but not distant explored corridors.
export function quarterCombatFrame(cells:readonly number[]):QuarterCombatFrame {
  const points=[...new Set(cells)].filter(validDungeonCell).map(n=>project(n));
  if(!points.length) points.push(project(0));
  let left=Math.min(...points.map(p=>p.x))-58;
  let right=Math.max(...points.map(p=>p.x))+58;
  let top=Math.min(...points.map(p=>p.y))-122;
  let bottom=Math.max(...points.map(p=>p.y))+40;
  const padX=Math.max(0,(360-(right-left))/2);
  const padY=Math.max(0,(218-(bottom-top))/2);
  left-=padX;right+=padX;top-=padY;bottom+=padY;
  return {left,top,width:right-left,height:bottom-top};
}

export function quarterPercent(frame:QuarterCombatFrame,cell:number,vertical=0):Point {
  const p=project(cell);
  return {x:(p.x-frame.left)*100/frame.width,y:(p.y+vertical-frame.top)*100/frame.height};
}

// Automatic combat has no tactical positions in the saved rules. Its
// presentation alone reserves adjacent reachable tiles for each participant.
// Do not use these coordinates for movement/range/collision or persist them.
export function autoCombatPositions(floor:Floor,hero:number,count:number,allies:readonly string[],fixedFoes:readonly number[]=[]){
  const visited=new Set([hero]);
  const queue=[hero];
  for(const i of queue) for(let dir=0;dir<4;dir++){
    const j=neighbor(i,dir);
    if(j>=0&&floor.open.has(j)&&!visited.has(j)){visited.add(j);queue.push(j);}
  }
  const fixed=[...new Set(fixedFoes.filter(i=>i!==hero&&visited.has(i)))].slice(0,count);
  const other=queue.slice(1).filter(i=>!fixed.includes(i));
  const facing=[...other].sort((a,b)=>quarterDistance(a,hero)-quarterDistance(b,hero)||project(a).y-project(b).y||a-b);
  // Give allies close support cells first but leave enough for every enemy.
  const needed=Math.max(0,count-fixed.length);
  const support=Math.min(allies.length, Math.max(0,facing.length-needed));
  const partyCells=facing.slice(0,support);
  const foeCells=[...fixed,...facing.slice(support,support+needed)];
  const reserve=facing.slice(support+needed);
  return {foe:Array.from({length:count},(_,i)=>foeCells[i]??reserve[i]??hero),
    party:Object.fromEntries(allies.slice(0,support).map((id,i)=>[id,partyCells[i]])) as Record<string,number>};
}

export function combatPointCell(point:BattlePoint,hero:number,foes:readonly number[],party:Record<string,number>) {
  return point.cell ?? (point.side==='hero'?hero:point.side==='foe'?foes[point.index]:party[point.id]) ?? hero;
}
