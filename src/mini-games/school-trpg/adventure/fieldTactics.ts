import { fallHazard, heightAt, safeSlope, pushDestination, type Fall } from './battleElevation';
import { type Intent,type Text } from './content';
import { GIFTS } from './frontierContent';
import { ruinLayoutFor } from './ruinSystems';
import type { Terrain } from './frontierContent';
import { techniqueFor } from './battleTechniques';
import { fieldCondition, fieldSkill } from './frontierState';
import {
  fieldFloor,
  glancingSight,
  neighbors,
  pathsFrom,
  pathTo,
  terrainAt,
} from './frontierWorld';
import { cellPoint, floorKey, floorBounds, floorContains, neighbor, type Floor } from './world';
import { equipped, type Adventure, type CombatMove, type Encounter } from './state';

export type Tactics = {
  cells: number[];
  aim: number | null;
  party?: Record<string, number>;
  linked?: { foe: number; until: number };
  /** Present only in new expanded-floor or field encounters; absent means classic movement. */
  movement?: number;
  elevation?: true;
};

export const borrowedCreature = (battle: Encounter) => {
  const link = battle.tactics?.linked;
  return link && link.until >= battle.turn && battle.enemies[link.foe]?.hp > 0 ? link.foe : -1;
};

export function actionPosition(s: Adventure) {
  const d = s.delve!;
  const battle = d.encounter;
  const link = battle ? borrowedCreature(battle) : -1;
  return link < 0 ? d.cell : battle!.tactics!.cells[link];
}

export function startTactics(s: Adventure, count: number): Tactics {
  const d = s.delve!;
  const floor = fieldFloor(s);
  const reached = pathsFrom(d.cell, (cell) => floor.open.has(cell));
  const candidates = [...reached.keys()].filter((cell) => cell !== d.cell);
  const preferred = candidates.filter(
    (cell) => reached.get(cell)!.steps >= 2 && !floor.features[cell],
  );
  return { cells: [...new Set([...preferred, ...candidates])].slice(0, count), aim: null };
}

export const occupied = (battle: Encounter, cell: number, except = -1) =>
  battle.tactics?.cells.some(
    (value, i) => i !== except && value === cell && battle.enemies[i].hp > 0,
  ) ?? false;

export function partyPositions(s: Adventure, battle: Encounter, floor = fieldFloor(s)) {
  if (!battle.tactics) return {};
  if (battle.tactics.party) return battle.tactics.party;
  const ids = battle.allies?.filter((ally) => ally.hp > 0).map((ally) => ally.id) ?? s.followers;
  if (!ids.length) return {};
  const origin = s.delve!.cell;
  const reached = pathsFrom(origin, (cell) => floor.open.has(cell) && !occupied(battle, cell));
  const open = [...reached.keys()].filter((cell) => cell !== origin);
  const preferred = open.filter((cell) => !floor.features[cell]);
  const cells = [...new Set([...preferred, ...open])];
  return Object.fromEntries(ids.slice(0, cells.length).map((id, index) => [id, cells[index]]));
}

export function partyAt(battle: Encounter, positions: Record<string, number>, cell: number) {
  return Object.keys(positions).find((id) =>
    positions[id] === cell && (!battle.allies || battle.allies.some((ally) => ally.id === id && ally.hp > 0)),
  );
}

const distance = (a: number, b: number) => {
  const x = cellPoint(a),
    y = cellPoint(b);
  return Math.abs(x.x - y.x) + Math.abs(x.y - y.y);
};

export const TACTICAL_MOVEMENT = 3;

/** One step normally; carefully leaving a foe's immediate reach costs two.
 * Adjacent foes are already visible. A staggered foe or a prepared guard
 * presents no movement surcharge. The borrowed creature retains classic turns. */
export function tacticalStepCost(s: Adventure, cell: number): number | null {
  const d=s.delve, battle=d?.encounter, grid=battle?.tactics;
  if (!d || !battle || grid?.movement===undefined || borrowedCreature(battle)>=0) return null;
  const slope=Math.max(0,heightAt(battle,cell)-heightAt(battle,d.cell));
  if (battle.guard) return Math.min(3,1+slope);
  return battle.enemies.some((foe,i)=>foe.hp>0&&!foe.stagger &&
    neighbors(d.cell).includes(grid.cells[i]) && !neighbors(cell).includes(grid.cells[i])) ? Math.min(3,2+slope) : Math.min(3,1+slope);
}

export function canTacticalStep(s: Adventure, cell: number, floor = fieldFloor(s)) {
  const d = s.delve;
  const battle = d?.encounter;
  if (
    !d ||
    !battle?.tactics ||
    !Number.isInteger(cell) ||
    !neighbors(actionPosition(s)).includes(cell) ||
    !floor.open.has(cell) ||
    occupied(battle, cell)
  )
    return false;
  if (borrowedCreature(battle) >= 0) return cell !== d.cell && safeSlope(battle,actionPosition(s),cell);
  if(partyAt(battle,partyPositions(s,battle,floor),cell)&&heightAt(battle,d.cell)!==heightAt(battle,cell))return false;
  const cost=tacticalStepCost(s,cell);
  if(cost!==null && battle.tactics.movement! <cost)return false;
  const feature = floor.features[d.cell];
  const record = s.floors[floorKey(s.location, d.floor)];
  return (
    !['runes', 'trap'].includes(feature ?? '') ||
    record?.cleared.includes(d.cell) ||
    cell === d.previous
  );
}

/** Leap a single traversable floor cell, without triggering its entry effect.
 * Modern manual encounters only: no wall/occupied destination/uncleared lock bypass.
 * Leaving immediate enemy reach still costs an extra movement point. */
export const LEAP_FOCUS = 2;
export function tacticalLeap(s:Adventure,cell:number,floor=fieldFloor(s)){
 const d=s.delve,b=d?.encounter,g=b?.tactics;
 if(!d||!b||g?.movement===undefined||borrowedCreature(b)>=0||s.focus<LEAP_FOCUS||
    !Number.isInteger(cell)||!floor.open.has(cell)||occupied(b,cell))return null;
 const dir=[0,1,2,3].find(i=>neighbor(neighbor(d.cell,i),i)===cell);
 if(dir===undefined)return null;
 const middle=neighbor(d.cell,dir);
 if(!floor.open.has(middle)||occupied(b,middle)||partyAt(b,partyPositions(s,b,floor),cell))return null;
 const record=s.floors[floorKey(s.location,d.floor)];
 const locked=(at:number)=>['runes','trap'].includes(floor.features[at]??'')&&!record?.cleared.includes(at);
 if(locked(d.cell)||locked(middle))return null;
 const cost=1+(tacticalStepCost(s,cell)??1);
 if(g.movement<cost||heightAt(b,cell)-heightAt(b,d.cell)>1)return null;
 return {middle,cell,dir,cost};
}

export function moveRange(s: Adventure, move: CombatMove) {
  const technique = techniqueFor(move);
  if (technique) return technique.range + Number(Boolean(technique.marksmanship && fieldSkill(s, 'marksman')));
  if (move === 'spark') return 4;
  if (move === 'parley' || move === 'befriend' || move === 'study') return 4;
  if (move !== 'strike') return 1;
  if (s.delve?.encounter && borrowedCreature(s.delve.encounter) >= 0) return 1;
  const weapon = equipped(s, 'weapon')?.weapon;
  return weapon === 'bow' ? 3 + Number(fieldSkill(s, 'marksman')) : weapon === 'spear' ? 2 : 1;
}

/** Only true ranged attacks gain/lose one tile. The visibility cap remains six,
 * and the line must still clear every original obstruction. No new saved state. */
export function elevationRange(b:Encounter|undefined,base:number,from:number,to:number,ranged:boolean) {
  if(!b?.tactics?.elevation||!ranged||base<2||!Number.isInteger(from)||!Number.isInteger(to)||from<0||to<0)return base;
  return Math.max(1,Math.min(6,base+Math.sign(heightAt(b,from)-heightAt(b,to))));
}
export function effectiveMoveRange(s:Adventure,move:CombatMove,from:number,to:number) {
  const b=s.delve?.encounter,base=moveRange(s,move),tech=techniqueFor(move);
  const ranged=move==='spark'||move==='strike'&&equipped(s,'weapon')?.weapon==='bow'||
    !!(tech?.attack&&tech.range>=3&&(tech.marksmanship||tech.attack.style==='arcane'));
  return elevationRange(b,base,from,to,ranged&&!!b&&borrowedCreature(b)<0);
}
export function targetMoveRange(s:Adventure,move:CombatMove,index:number,floor:Floor) {
  const b=s.delve?.encounter,cell=b?.tactics?.cells[index],from=actionPosition(s);
  return cell!==undefined&&b?.enemies[index]?.hp>0&&glancingSight(floor,from,cell,6)
    ?effectiveMoveRange(s,move,from,cell):moveRange(s,move);
}
/** Ground-targeted fire reaches an oil tile via the same actual spell ray.
 * Orthogonal adjacent oil ignites too, but never under a friendly unit.
 * No direct damage is claimed: enemies on fire take the existing terrain tick. */
export const IGNITE_FOCUS=3;
export function tacticalIgnition(s:Adventure,cell:number,floor=fieldFloor(s)){
  const d=s.delve,b=d?.encounter,g=b?.tactics;
  if(!d||!b||g?.movement===undefined||borrowedCreature(b)>=0||
     !Number.isInteger(cell)||!floor.open.has(cell)||terrainAt(s,cell,d.floor,floor)!=='oil'||
     tacticalSight(s,'spark',d.cell,cell,floor)!=='clear')return null;
  const tiles=[cell,...neighbors(cell)].filter(n=>floor.open.has(n)&&glancingSight(floor,d.cell,n,6)&&terrainAt(s,n,d.floor,floor)==='oil');
  const party=partyPositions(s,b,floor);
  const friendly=tiles.filter(n=>n===d.cell||!!partyAt(b,party,n));
  const foes=b.enemies.flatMap((e,i)=>e.hp>0&&tiles.includes(g.cells[i])?[i]:[]);
  return {cell,tiles,friendly,foes,ready:s.focus>=IGNITE_FOCUS&&!friendly.length};
}
// Cool a hot tile and neighboring visible hot tiles. Unlike fire, allies on
// these surfaces are welcome targets; the terrain is safe while steam lasts.
export const COOL_FOCUS=2;
export function tacticalCooling(s:Adventure,cell:number,floor=fieldFloor(s)){
  const d=s.delve,b=d?.encounter,g=b?.tactics;
  if(!d||!b||g?.movement===undefined||borrowedCreature(b)>=0||
     !Number.isInteger(cell)||!floor.open.has(cell)||
     tacticalSight(s,'spark',d.cell,cell,floor)!=='clear')return null;
  const hot=(n:number)=>['fire','heat'].includes(terrainAt(s,n,d.floor,floor));
  if(!hot(cell))return null;
  const tiles=[cell,...neighbors(cell)].filter(n=>floor.open.has(n)&&glancingSight(floor,d.cell,n,6)&&hot(n));
  const party=partyPositions(s,b,floor);
  const friendly=tiles.filter(n=>n===d.cell||!!partyAt(b,party,n));
  const foes=b.enemies.flatMap((e,i)=>e.hp>0&&tiles.includes(g.cells[i])?[i]:[]);
  return {cell,tiles,friendly,foes,ready:s.focus>=COOL_FOCUS};
}
// A binding coating can steer enemy movement without dealing damage.
export const BIND_FOCUS=3;
export function tacticalBinding(s:Adventure,cell:number,floor=fieldFloor(s)){
  const d=s.delve,b=d?.encounter,g=b?.tactics;
  if(!d||!b||g?.movement===undefined||borrowedCreature(b)>=0||
     !Number.isInteger(cell)||!floor.open.has(cell)||floor.features[cell]||
     terrainAt(s,cell,d.floor,floor)!=='floor'||tacticalSight(s,'spark',d.cell,cell,floor)!=='clear')return null;
  const tiles=[cell,...neighbors(cell)].filter(n=>floor.open.has(n)&&!floor.features[n]&&glancingSight(floor,d.cell,n,6)&&terrainAt(s,n,d.floor,floor)==='floor');
  const foes=b.enemies.flatMap((e,i)=>e.hp>0&&tiles.includes(g.cells[i])?[i]:[]);
  return {cell,tiles,foes,ready:s.focus>=BIND_FOCUS,blocksApproach:b.turn%2===1};
}
// A deliberate steam screen provides the existing +2 avoidance cover on
// otherwise dry ground, including a future escape tile. No hazard or feature
// is overwritten and the same spell range/line-of-sight gate is respected.
export const SCREEN_FOCUS=2;
export function tacticalScreen(s:Adventure,cell:number,floor=fieldFloor(s)){
  const d=s.delve,b=d?.encounter,g=b?.tactics;
  if(!d||!b||g?.movement===undefined||borrowedCreature(b)>=0||
     !Number.isInteger(cell)||!floor.open.has(cell)||floor.features[cell]||
     terrainAt(s,cell,d.floor,floor)!=='floor'||tacticalSight(s,'spark',d.cell,cell,floor)!=='clear')return null;
  // Never deploy underneath an enemy; reserve the cover for the hero.
  if(occupied(b,cell))return null;
  return {cell,tiles:[cell],cover:coverAt(s,floor,cell)+2,hero:cell===d.cell,ready:s.focus>=SCREEN_FOCUS};
}
// Stonebinding in a fight opens a permanent interior passage rather than
// creating a temporary terrain effect. Only a shortcut between already
// connected, feature-free routes is legal; sealed puzzle routes stay sealed.
export const BREACH_FOCUS=4;
export function tacticalBreach(s:Adventure,cell:number,floor=fieldFloor(s)){
 const d=s.delve,b=d?.encounter,g=b?.tactics;
 if(!d||d.surface||!b||g?.movement===undefined||borrowedCreature(b)>=0||!floor.layout||
    !Number.isInteger(cell)||!floorContains(floor,cell)||floor.open.has(cell)||!neighbors(d.cell).includes(cell)||
    floor.features[d.cell]&&!s.floors[floorKey(s.location,d.floor)]?.cleared.includes(d.cell)||
    cell===ruinLayoutFor(s).shortcut||fallHazard(s,b,floor,d.cell,cell))return null;
 const p=cellPoint(cell),bounds=floorBounds(floor);
 if(p.x<=0||p.y<=0||p.x>=bounds.width-1||p.y>=bounds.height-1)return null;
 const exits=neighbors(cell).filter(n=>floor.open.has(n));
 if(exits.length!==2||!exits.includes(d.cell)||exits.some(n=>floor.features[n]||!safeSlope(b,cell,n)))return null;
 const other=exits.find(n=>n!==d.cell)!;
 const path=pathsFrom(d.cell,n=>floor.open.has(n)&&!floor.features[n]);
 const steps=path.get(other)?.steps;
 // Never create access around an uncleared feature, or reveal a disconnected room.
 if(steps===undefined||steps<=2||!s.floors[floorKey(s.location,d.floor)]?.seen.includes(other))return null;
 const learned=Boolean(s.frontier.gifts.chisel),cooled=s.frontier.used.chisel===undefined||s.frontier.used.chisel+GIFTS.chisel.cooldown<=s.time;
 return {cell,other,steps,saved:steps-2,learned,cooled,ready:learned&&cooled&&s.focus>=BREACH_FOCUS};
}
export const elevationRangeText=(delta:number)=>delta>0?(['高所 +1','High ground +1','たかい ばしょ +1'] as const):(['低所 −1','Low ground −1','ひくい ばしょ −1'] as const);

export type SightReason='clear'|'range'|'straight'|'blocked'|'unavailable';
export function tacticalSight(s: Adventure, move: CombatMove, from:number, target:number, floor:Floor):SightReason {
  if (!Number.isInteger(target)||target<0) return 'unavailable';
  if (techniqueFor(move)?.straight) {
    const a=cellPoint(from),b=cellPoint(target);
    if(a.x!==b.x&&a.y!==b.y)return 'straight';
  }
  const range=effectiveMoveRange(s,move,from,target);
  if(distance(from,target)>range)return 'range';
  return glancingSight(floor,from,target,range)?'clear':'blocked';
}

export function tacticalTarget(s: Adventure, move: CombatMove, index: number, floor?: Floor) {
  const d=s.delve,battle=d?.encounter;
  if(!battle?.tactics)return true;
  if(move==='guard'||move==='retreat'||techniqueFor(move)?.range===0)return true;
  if(!(battle.enemies[index]?.hp>0)||borrowedCreature(battle)===index)return false;
  return tacticalSight(s,move,actionPosition(s),battle.tactics.cells[index],floor??fieldFloor(s))==='clear';
}

/** A spear can hook a foe two tiles away and bring it one cell closer.
 * This is a positioning choice, not a stun: the foe still receives its ordinary turn.
 * Restrict to clear, feature-free, non-falling landings; existing terrain ticks apply. */
export const DRAW_FOCUS=2;
export function spearDraw(s:Adventure,index:number,floor=fieldFloor(s)){
 const d=s.delve,b=d?.encounter,g=b?.tactics;
 if(!d||!b||g?.movement===undefined||borrowedCreature(b)>=0||equipped(s,'weapon')?.weapon!=='spear'||!Number.isInteger(index))return null;
 const foe=b.enemies[index],from=g.cells[index],hero=cellPoint(d.cell),pos=cellPoint(from);
 const straight=(hero.x===pos.x||hero.y===pos.y)&&distance(d.cell,from)===2;
 const cell=straight?neighbors(d.cell).find(c=>neighbors(from).includes(c)):undefined;
 const clear=foe?.hp>0&&straight&&cell!==undefined&&floor.open.has(from)&&floor.open.has(cell)&&glancingSight(floor,d.cell,from,2);
 const blocked=cell===undefined||!!floor.features[cell]||occupied(b,cell)||!!partyAt(b,partyPositions(s,b,floor),cell)||!safeSlope(b,from,cell)||!!fallHazard(s,b,floor,from,cell,true);
 const terrain=clear&&!blocked?terrainAt(s,cell!,d.floor,floor):undefined;
 const hazard=terrain?enemyTerrainEffect(terrain,b.turn):undefined;
 const ready=!!(clear&&!blocked&&s.focus>=DRAW_FOCUS);
 const reason:Text=!clear?['直線2マス先の敵が必要','Requires a visible foe two tiles away in a straight line','まっすぐ 2マスさきの てきが ひつよう']:
  blocked?['中間の床に着地できない','Middle tile is blocked or unsafe','まんなかの ゆかに おりられない']:
  s.focus<DRAW_FOCUS?['集中不足','Not enough Focus','しゅうちゅう ぶそく']:['使用可能','Ready','しようできる'];
 return {ready,reason,cost:DRAW_FOCUS,from,cell:clear&&!blocked?cell:undefined,terrain,hazard};
}
export const enemyReach=(intent:Intent)=>intent==='hex'||intent==='drain'?3:1;
export const enemyTerrainEffect=(terrain:Terrain,turn:number)=>({
  damage:terrain==='fire'?5:terrain==='wire'?3:terrain==='heat'?2:0,
  stagger:terrain==='wire'&&turn%2===1,
});

export function enemyEffectiveReach(battle:Encounter,index:number,intent:Intent,target:number) {
  return elevationRange(battle,enemyReach(intent),battle.tactics?.cells[index]??-1,target,intent==='hex'||intent==='drain');
}

export function enemyCanHit(battle: Encounter, index: number, intent: Intent, target: number, floor: Floor) {
  const range = enemyEffectiveReach(battle,index,intent,target);
  return !battle.tactics || glancingSight(floor, battle.tactics.cells[index], target, range);
}

export function approachParty(
  s: Adventure,
  battle: Encounter,
  index: number,
  floor: Floor,
) {
  if (!battle.tactics || (battle.enemies[index].pinnedUntil ?? 0) >= battle.turn) return;
  const d = s.delve!;
  const point = battle.tactics.cells[index];
  if (terrainAt(s, point, d.floor, floor) === 'resin' && battle.turn % 2 === 1) return;
  const positions = partyPositions(s, battle, floor);
  const party = new Set([d.cell, ...Object.values(positions).filter((cell) => partyAt(battle, positions, cell))]);
  const reached = pathsFrom(
    point,
    (cell, from) => floor.open.has(cell)  && !party.has(from) && !occupied(battle, cell, index),
  );
  const target = [...reached.keys()].find((cell) => party.has(cell));
  if (target === undefined) return;
  const path = pathTo(reached, point, target);
  if(path.length<=1)return;
  const danger=(cell:number)=> (fallHazard(s,battle,floor,point,cell)?.damage??0)+enemyTerrainEffect(terrainAt(s,cell,d.floor,floor),battle.turn+1).damage;
  let next=path[0];
  // Keep the existing shortest path and target selection. Only when the
  // default first step is damaging, choose a safer equally short route;
  // never take extra turns or pass through another unit to avoid danger.
  if(danger(next)>0){
    for(const candidate of neighbors(point)){
      if(!floor.open.has(candidate)||party.has(candidate)||occupied(battle,candidate,index)||danger(candidate)>=danger(next))continue;
      const alternative=pathsFrom(candidate,(cell,from)=>floor.open.has(cell)&&!party.has(from)&&!occupied(battle,cell,index),path.length-1);
      if(alternative.get(target)?.steps===path.length-1)next=candidate;
    }
  }
  battle.tactics.cells[index]=next;
}

/** Pure forecast used by both the action and its UI; actor positions are never
 * mutated during a preview. The same obstacle order and multi-tile stop rules
 * are authoritative for both. */
export function shoveForecast(s: Adventure, battle: Encounter, index: number, tiles: number, floor: Floor) {
  const board = battle.tactics!;
  const origin = board.cells[index];
  const first=pushDestination(actionPosition(s),origin);
  const direction=[0,1,2,3].find(dir=>neighbor(origin,dir)===first)??0;
  let cell = origin;
  let collision: 'wall' | number | null = null;
  let fall:Fall|null=null;
  let blocked:'wall'|'ally'|'foe'|null=null;
  for (let step = 0; step < tiles; step++) {
    const next = neighbor(cell, direction);
    const hazard=fallHazard(s,battle,floor,cell,next,true);
    if(hazard&&!hazard.land){fall=hazard;break;}
    if (!floor.open.has(next) || next === s.delve!.cell || heightAt(battle,next)>heightAt(battle,cell)+1) {
      collision = 'wall';
      blocked='wall';
      break;
    }
    if (partyAt(battle, partyPositions(s, battle, floor), next)) {blocked='ally';break;}
    const blockingFoe = board.cells.findIndex((point, other) => point === next && other !== index && battle.enemies[other].hp > 0);
    if (blockingFoe >= 0) {
      blocked='foe';
      if (blockingFoe !== borrowedCreature(battle)) collision = blockingFoe;
      break;
    }
    cell = next;
    if(hazard){fall=hazard;break;}
  }
  return { origin, cell, collision, fall, blocked };
}
export function shoveFoe(s: Adventure, battle: Encounter, index: number, tiles: number, floor: Floor) {
  const forecast=shoveForecast(s,battle,index,tiles,floor);
  battle.tactics!.cells[index]=forecast.cell;
  return forecast;
}

/** Basic Break only gains a shove when the original hazard gate is active. */
export function heavyShoveForecast(s:Adventure,battle:Encounter,index:number,floor:Floor){
  if(!battle.tactics?.elevation||!s.delve||!(battle.enemies[index]?.hp>0))return null;
  const origin=battle.tactics.cells[index];
  if(!fallHazard(s,battle,floor,origin,pushDestination(s.delve.cell,origin),true))return null;
  return shoveForecast(s,battle,index,1,floor);
}

export function coverBonus(s: Adventure, floor: Floor) {
  const d = s.delve!;
  return coverAt(s,floor,d.cell);
}

export function coverAt(s:Adventure,floor:Floor,cell:number){
  const walls=neighbors(cell).filter(next=>!floor.open.has(next)).length;
  const vapor=terrainAt(s,cell,s.delve!.floor,floor)==='steam';
  return (
    Math.min(2, walls) +
    Number(vapor) * 2 +
    Number(fieldSkill(s, 'stance')) * 2 +
    Number(fieldCondition(s, 'wing')) +
    Number(fieldCondition(s, 'phase')) * 3
  );
}

export function distanceToTarget(s: Adventure, index: number) {
  const d = s.delve;
  if (!d?.encounter?.tactics || !Number.isInteger(d.encounter.tactics.cells[index])) return 0;
  return distance(actionPosition(s), d.encounter.tactics.cells[index]);
}
