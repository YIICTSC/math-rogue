import { NodeType } from '../../types';
import type { LanguageMode, Player, Relic } from '../../types';
import { CRANE_EXPANSION_CAPS, type CraneExpansionStat } from './craneExpansionCatalog';
import { CRANE_PRIZES, getCranePrizeArtPath, type CranePrizeDefinition, type CranePrizeId } from './craneGameEngine';

/** Separate from the ordinary shop, starter, boss and treasure reward pool. */
export const CRANE_RELIC_PREFIX = 'CRANE_PRIZE:';
export const craneRelicId = (prizeId: CranePrizeId): string => CRANE_RELIC_PREFIX + prizeId;
const byId = new Map(CRANE_PRIZES.map(prize => [craneRelicId(prize.id), prize] as const));

export const getCranePrizeForRelic = (id: string): CranePrizeDefinition | undefined => byId.get(id);
export const getCraneRelicArtPath = (id: string): string | undefined => {
  const prize = getCranePrizeForRelic(id);
  return prize ? getCranePrizeArtPath(prize.id) : undefined;
};

type Localized = CranePrizeDefinition['label'];
export const craneLocalized = (text: Localized, mode: LanguageMode): string =>
  mode === 'ENGLISH' ? text.en : mode === 'HIRAGANA' ? text.hira : text.ja;

export const CRANE_RELICS: readonly Relic[] = CRANE_PRIZES.map(prize => ({
  id: craneRelicId(prize.id),
  name: prize.label.ja,
  description: prize.permanentEffect.label.ja,
  rarity: 'RARE',
  effectType: prize.permanentEffect.kind === 'MAX_HP' || prize.permanentEffect.kind === 'MAX_ENERGY'
    || (prize.permanentEffect.expansion?.turn ?? 1) > 1
    ? 'PASSIVE' : 'START_BATTLE',
}));

const relicsById = new Map(CRANE_RELICS.map(relic => [relic.id, relic] as const));
export function getCraneRelicText(id: string, mode: LanguageMode) {
  const prize = getCranePrizeForRelic(id);
  return prize ? {
    name: craneLocalized(prize.label, mode),
    description: craneLocalized(prize.permanentEffect.label, mode),
  } : undefined;
}
export function getOwnedCranePrizes(player: Pick<Player, 'relics'>): CranePrizeId[] {
  return [...new Set(player.relics.flatMap(relic => {
    const prize = getCranePrizeForRelic(relic.id);
    return prize ? [prize.id] : [];
  }))];
}

/** Authoritative, immutable and idempotent; neither a claim nor a miss yields G. */
export function collectCraneRelics(player: Player, ids: readonly string[]): Player {
  const owned = new Set(player.relics.map(relic => relic.id));
  let next = player;
  for (const prizeId of ids) {
    const id = CRANE_RELIC_PREFIX + prizeId;
    const relic = relicsById.get(id);
    const prize = byId.get(id);
    if (!relic || !prize || owned.has(id)) continue;
    if (next === player) next = { ...player, relics: [...player.relics] };
    owned.add(id);
    next.relics.push(relic);
    const { kind, amount } = prize.permanentEffect;
    if (kind === 'MAX_HP') {
      next.maxHp += amount;
      next.currentHp = Math.min(next.maxHp, next.currentHp + amount);
    } else if (kind === 'MAX_ENERGY') {
      next.maxEnergy += amount;
    }
  }
  return next;
}

/** Old releases only stored the sum of effects, not the prize IDs. Do not infer ownership. */
export const CRANE_LEGACY_BATTLE_KEYS = {
  strength: 'CRANE_PRIZE_BATTLE_STRENGTH',
  block: 'CRANE_PRIZE_BATTLE_BLOCK',
  draw: 'CRANE_PRIZE_BATTLE_DRAW',
} as const;

export function getCraneLegacyBattleBonuses(player: Pick<Player, 'relicCounters'>) {
  const read = (key: string) => {
    const value = player.relicCounters[key];
    return Number.isFinite(value) && value > 0 ? value : 0;
  };
  return {
    strength: read(CRANE_LEGACY_BATTLE_KEYS.strength),
    block: read(CRANE_LEGACY_BATTLE_KEYS.block),
    draw: read(CRANE_LEGACY_BATTLE_KEYS.draw),
  };
}

/** Apply battle-only bonuses on the newly prepared battle player, never the saved run. */
export function applyCraneBattleRelics(player: Player, nodeType: NodeType): number {
  const legacy = getCraneLegacyBattleBonuses(player);
  player.strength += legacy.strength;
  player.block += legacy.block;
  let draw = legacy.draw;
  const openingHp = player.currentHp;
  const startLowHp = openingHp * 2 <= player.maxHp;
  const seen = new Set<string>();
  const power = (id: string, amount: number) => { player.powers[id] = (player.powers[id] || 0) + amount; };
  for (const relic of player.relics) {
    if (seen.has(relic.id)) continue;
    seen.add(relic.id);
    const effect = byId.get(relic.id)?.permanentEffect;
    if (!effect) continue;
    const { kind, amount } = effect;
    switch (kind) {
      case 'BATTLE_STRENGTH': player.strength += amount; break;
      case 'BATTLE_BLOCK': player.block += amount; break;
      case 'BATTLE_DRAW': draw += amount; break;
      case 'ELITE_BOSS_BLOCK':
        if (nodeType === NodeType.ELITE || nodeType === NodeType.BOSS) player.block += amount;
        break;
      case 'BATTLE_REGEN': power('REGEN', amount); break;
      case 'BATTLE_OPENING_ENERGY': player.currentEnergy += amount; break;
      case 'BATTLE_DEXTERITY': power('DEXTERITY', amount); break;
      case 'BATTLE_HEAL': player.currentHp = Math.min(player.maxHp, player.currentHp + amount); break;
      case 'BATTLE_METALLICIZE': power('METALLICIZE', amount); break;
      case 'BATTLE_THORNS': power('THORNS', amount); break;
      case 'BATTLE_DRAW_LOW_HP': if (startLowHp) draw += amount; break;
      // Maximum HP/energy were already applied exactly once on acquisition.
      default: break;
    }
  }
  const expansion = applyCraneExpansionTurn(player, nodeType, 1, openingHp);
  player.currentEnergy += expansion.energy;
  return draw + expansion.draw;
}

/** New prizes share per-turn caps per stat. Old prizes and other relics are unaffected. */
export function applyCraneExpansionTurn(player: Player, nodeType: NodeType, turn: number, startHp = player.currentHp) {
  const bonuses: Record<CraneExpansionStat, number> = {
    heal: 0, block: 0, strength: 0, dexterity: 0, draw: 0, energy: 0,
    regen: 0, metallicize: 0, thorns: 0, artifact: 0,
  };
  for (const id of new Set(player.relics.map(relic => relic.id))) {
    const effect = byId.get(id)?.permanentEffect;
    const perk = effect?.expansion;
    if (!effect || !perk || turn !== perk.turn) continue;
    if (perk.condition === 'low' && startHp * 2 > player.maxHp) continue;
    if (perk.condition === 'high' && startHp * 4 < player.maxHp * 3) continue;
    if (perk.condition === 'regular' && nodeType !== NodeType.COMBAT) continue;
    if (perk.condition === 'elite' && nodeType !== NodeType.ELITE) continue;
    if (perk.condition === 'boss' && nodeType !== NodeType.BOSS) continue;
    if (perk.condition === 'eliteBoss' && nodeType !== NodeType.ELITE && nodeType !== NodeType.BOSS) continue;
    bonuses[perk.stat] = Math.min(CRANE_EXPANSION_CAPS[perk.stat], bonuses[perk.stat] + effect.amount);
  }
  if (bonuses.heal) player.currentHp = Math.min(player.maxHp, player.currentHp + bonuses.heal);
  player.block += bonuses.block;
  player.strength += bonuses.strength;
  const powers = [
    ['DEXTERITY','dexterity'], ['REGEN','regen'], ['METALLICIZE','metallicize'], ['THORNS','thorns'], ['ARTIFACT','artifact'],
  ] as const;
  for (const [power, stat] of powers) {
    if (bonuses[stat]) player.powers[power] = (player.powers[power] || 0) + bonuses[stat];
  }
  return { draw: bonuses.draw, energy: bonuses.energy };
}

/** This is a property of turn two, not carry-over energy from a shorter fight. */
export function getCraneTurnEnergy(player: Pick<Player, 'relics'>, turn: number): number {
  if (turn !== 2) return 0;
  let energy = 0;
  for (const id of new Set(player.relics.map(relic => relic.id))) {
    const effect = byId.get(id)?.permanentEffect;
    if (effect?.kind === 'BATTLE_SECOND_TURN_ENERGY') energy += effect.amount;
  }
  return energy;
}
