import { borrowedCreature, occupied, partyAt, partyPositions } from './fieldTactics';
import { fieldFloor, glancingSight } from './frontierWorld';
import { heroPoint, partyPoint, type BattleEvent } from './battleFeedback';
import { note, type Adventure, type Ally } from './state';

export const RESCUE_FOCUS = 3;
export const rescueHp = (ally: Ally) => Math.max(1, Math.ceil(ally.max / 3));
export type RescueStatus = 'ready'|'used'|'focus'|'position'|'unavailable';

export function rescueStatus(s: Adventure, id: string): RescueStatus {
  const d = s.delve, b = d?.encounter;
  const ally = b?.allies?.find(member => member.id === id);
  if (!d || !b || !ally || ally.hp !== 0 || s.hp <= 0 || !s.followers.includes(id) ||
      !s.friends[id] || borrowedCreature(b) >= 0) return 'unavailable';
  if (b.rescueUsed) return 'used';
  if (s.focus < RESCUE_FOCUS) return 'focus';
  if (b.tactics) {
    const floor = fieldFloor(s), positions = b.tactics.party ?? partyPositions(s,b,floor);
    const cell = positions[id];
    if (cell === undefined || cell === d.cell || !floor.open.has(cell) ||
        occupied(b,cell) || partyAt(b,positions,cell) || !glancingSight(floor,d.cell,cell,2)) return 'position';
  }
  return 'ready';
}

/** One rescue per encounter, independent from ordinary healing and formation. */
export function rescueCompanion(s: Adventure, id: string, revision: number, events?: BattleEvent[]) {
  if (revision !== s.revision || rescueStatus(s,id) !== 'ready') return false;
  const b = s.delve!.encounter!;
  const ally = b.allies!.find(member=>member.id===id)!;
  s.focus -= RESCUE_FOCUS;
  ally.hp = rescueHp(ally);
  ally.braced = true;
  b.rescueUsed = true;
  events?.push({art:'heal',from:heroPoint(s),to:partyPoint(b,id),outcome:'power',hp:ally.hp});
  const name = s.friends[id].resident.name;
  note(s,[name[0]+'を救助した。体力'+ally.hp+'で復帰。', 'Rescued '+name[1]+' with '+ally.hp+' HP.'],'good');
  return true;
}
