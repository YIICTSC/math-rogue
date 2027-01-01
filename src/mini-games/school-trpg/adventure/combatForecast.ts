import {fallHazard,FALL_NAMES} from './battleElevation';
import type { Intent } from './content';
import { foeIntent } from './delve';
import { actionPosition, borrowedCreature, canTacticalStep, coverAt, enemyCanHit, enemyEffectiveReach, enemyTerrainEffect, tacticalSight, type SightReason } from './fieldTactics';
import { glancingSight, groundForecast, terrainAt } from './frontierWorld';
import type { Adventure, CombatMove } from './state';
import type { Floor } from './world';

export type FoeForecast={index:number;cell:number;intent:Intent;reach:number;hazard:number;idle:boolean};

// Only enemies currently visible to the actual acting character are exposed.
// Threat means "could strike this cell this enemy turn", not guaranteed damage:
// companions can act first, and enemies may choose another party member.
export function visibleFoeForecast(s:Adventure,floor:Floor): FoeForecast[]{
  const d=s.delve,b=d?.encounter;
  if(!d||!b?.tactics)return [];
  const linked=borrowedCreature(b),from=actionPosition(s);
  return b.enemies.flatMap((enemy,index)=>{
    const cell=b.tactics!.cells[index];
    if(enemy.hp<=0||linked===index||!glancingSight(floor,from,cell,6))return [];
    const terrain=terrainAt(s,cell,d.floor,floor),hazard=enemyTerrainEffect(terrain,b.turn);
    const intent=foeIntent(b,enemy);
    return [{index,cell,intent,reach:enemyEffectiveReach(b,index,intent,d.cell),hazard:hazard.damage,
      idle:enemy.stagger||hazard.stagger||hazard.damage>=enemy.hp||intent==='mend'||intent==='brace'}];
  });
}

export function tacticalCellForecast(s:Adventure,floor:Floor,cell:number,foes=visibleFoeForecast(s,floor)){
  const d=s.delve!,b=d.encounter!,linked=borrowedCreature(b);
  const terrain=terrainAt(s,cell,d.floor,floor);
  const raw=groundForecast(s,cell,d.floor,terrain), fall=linked<0?fallHazard(s,b,floor,d.cell,cell):null;
  const ground=fall?{...raw,damage:raw.damage+fall.damage,effect:FALL_NAMES[fall.kind]}:raw;
  const step=canTacticalStep(s,cell,floor);
  // Shadow Steering moves the borrowed creature; the hero remains in place
  // and the original engine does not apply hero terrain-entry damage.
  const heroCell=linked>=0?d.cell:cell;
  const threat=foes.filter(e=>!e.idle&&enemyCanHit(b,e.index,e.intent,heroCell,floor)).length;
  return {cell,step,terrain,ground,heroCover:coverAt(s,floor,heroCell),threat,linked:linked>=0};
}

export function tacticalTargetForecast(s:Adventure,floor:Floor,move:CombatMove,target:number):SightReason{
  const d=s.delve,b=d?.encounter;
  if(!b?.tactics||!b.enemies[target]||b.enemies[target].hp<=0||target===borrowedCreature(b))return 'unavailable';
  const cell=b.tactics.cells[target],from=actionPosition(s);
  if(!glancingSight(floor,from,cell,6))return 'unavailable';
  return tacticalSight(s,move,from,cell,floor);
}
