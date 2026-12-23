import { CRANE_EXPANSION_ROWS, getCraneExpansionEffectCopy, type CraneExpansionId, type CraneExpansionPerk } from './craneExpansionCatalog';

export type CranePrizeId =
  | 'raccoon'
  | 'dragon'
  | 'chick'
  | 'cat'
  | 'red-capsule'
  | 'blue-capsule'
  | 'elementary-hero'
  | 'high-school-hero'
  | 'magic-hero'
  | 'aster'
  | 'lyra'
  | 'lyria'
  | 'noctia'
  | 'gakumon-chalk'
  | 'gakumon-golem'
  | 'gakumon-schoolwyrm'
  | 'rechronicle-clockwork-lantern'
  | 'rechronicle-coral-moray'
  | CraneExpansionId;

export type CranePermanentEffectKind =
  | 'MAX_HP'
  | 'MAX_ENERGY'
  | 'BATTLE_STRENGTH'
  | 'BATTLE_BLOCK'
  | 'BATTLE_DRAW'
  | 'ELITE_BOSS_BLOCK'
  | 'BATTLE_REGEN'
  | 'BATTLE_OPENING_ENERGY'
  | 'BATTLE_DEXTERITY'
  | 'BATTLE_HEAL'
  | 'BATTLE_METALLICIZE'
  | 'BATTLE_THORNS'
  | 'BATTLE_SECOND_TURN_ENERGY'
  | 'BATTLE_DRAW_LOW_HP'
  | 'BATTLE_EXPANSION';

export interface CranePermanentEffect {
  kind: CranePermanentEffectKind;
  amount: number;
  expansion?: CraneExpansionPerk;
  label: {
    ja: string;
    hira: string;
    en: string;
  };
}

export interface CranePrizeDefinition {
  id: CranePrizeId;
  spriteIndex: number;
  heldSpriteIndex: number;
  /** Optional sheet overrides for the protagonist prize sprites. */
  spriteSheet?: string;
  spriteColumns?: number;
  spriteRows?: number;
  spriteAspectRatio?: number;
  heldSpriteSheet?: string;
  heldSpriteColumns?: number;
  heldSpriteRows?: number;
  heldSpriteAspectRatio?: number;
  baseX: number;
  baseY: number;
  baseRotation: number;
  drift: number;
  rollDegrees: number;
  periodMs: number;
  phase: number;
  catchRadius: number;
  carryDropChance: number;
  permanentEffect: CranePermanentEffect;
  label: {
    ja: string;
    hira: string;
    en: string;
  };
}

export interface CranePrizePose {
  x: number;
  y: number;
  rotation: number;
}

export interface CraneCatch {
  prize: CranePrizeDefinition;
  pose: CranePrizePose;
  distance: number;
}

export const CRANE_EVENT_CHANCE = 0.25;
export const CRANE_REPLAY_COST = 100;
export const CRANE_CABINET_SLOTS = 6;
// The physical internal chute opening is on the left side of the cabinet sheet.
export const CRANE_CHUTE_X = 19;
export const CRANE_CARRY_DURATION_MS = 1250;
export const CRANE_CHUTE_DROP_DURATION_MS = 720;
export const CRANE_FALL_DURATION_MS = 640;

export const CRANE_PRIZE_ART_DIR = 'sprites/mini-games/crane-game/prizes';
export const getCranePrizeArtPath = (id: CranePrizeId) => `${CRANE_PRIZE_ART_DIR}/${id}.webp`;

const PROTAGONIST_PRIZE_SHEET = 'sprites/mini-games/crane-game/crane-game-protagonist-prizes-3x2-alpha-v1.webp';
const PROTAGONIST_SHEET_COLUMNS = 3;
const PROTAGONIST_SHEET_ROWS = 2;
const PROTAGONIST_CELL_ASPECT = 2 / 3;

const protagonistPrizeSheetProps = {
  spriteSheet: PROTAGONIST_PRIZE_SHEET,
  spriteColumns: PROTAGONIST_SHEET_COLUMNS,
  spriteRows: PROTAGONIST_SHEET_ROWS,
  spriteAspectRatio: PROTAGONIST_CELL_ASPECT,
  heldSpriteSheet: PROTAGONIST_PRIZE_SHEET,
  heldSpriteColumns: PROTAGONIST_SHEET_COLUMNS,
  heldSpriteRows: PROTAGONIST_SHEET_ROWS,
  heldSpriteAspectRatio: PROTAGONIST_CELL_ASPECT,
};

type PrizeCopy = CranePrizeDefinition['label'];
const generatedPrize = (
  id: CranePrizeId,
  label: PrizeCopy,
  kind: CranePermanentEffectKind,
  amount: number,
  effectLabel: PrizeCopy,
  baseX: number,
  carryDropChance: number,
  catchRadius = 9,
): CranePrizeDefinition => ({
  id,
  label,
  permanentEffect: { kind, amount, label: effectLabel },
  spriteIndex: 0,
  spriteSheet: getCranePrizeArtPath(id),
  spriteColumns: 1,
  spriteRows: 1,
  spriteAspectRatio: 1,
  heldSpriteIndex: 0,
  heldSpriteSheet: `${CRANE_PRIZE_ART_DIR}/${id}-held.webp`,
  heldSpriteColumns: 1,
  heldSpriteRows: 1,
  heldSpriteAspectRatio: 1,
  baseX,
  baseY: 81,
  baseRotation: 0,
  drift: 1.6,
  rollDegrees: 10,
  periodMs: 2400,
  phase: baseX / 20,
  catchRadius,
  carryDropChance,
});

export const CRANE_PRIZES: CranePrizeDefinition[] = [
  {
    id: 'cat', spriteIndex: 7, heldSpriteIndex: 3, baseX: 31, baseY: 82, baseRotation: -31,
    drift: 1.4, rollDegrees: 7, periodMs: 2900, phase: 0.4, catchRadius: 8.5, carryDropChance: 0.3,
    permanentEffect: { kind: 'MAX_HP', amount: 3, label: { ja: '最大HP +3', hira: 'さいだいHP +3', en: 'Max HP +3' } },
    label: { ja: '白ねこのぬいぐるみ', hira: 'しろねこの ぬいぐるみ', en: 'White Cat Plush' },
  },
  {
    id: 'raccoon', spriteIndex: 4, heldSpriteIndex: 0, baseX: 35, baseY: 81, baseRotation: 24,
    drift: 2.4, rollDegrees: 13, periodMs: 2200, phase: 1.7, catchRadius: 10.5, carryDropChance: 0.42,
    permanentEffect: { kind: 'MAX_ENERGY', amount: 1, label: { ja: '最大エナジー +1', hira: 'さいだいエナジー +1', en: 'Max Energy +1' } },
    label: { ja: 'アライグマのぬいぐるみ', hira: 'あらいぐまの ぬいぐるみ', en: 'Raccoon Plush' },
  },
  {
    id: 'red-capsule', spriteIndex: 8, heldSpriteIndex: 4, baseX: 47, baseY: 88, baseRotation: -18,
    drift: 3.2, rollDegrees: 19, periodMs: 1800, phase: 2.1, catchRadius: 7.5, carryDropChance: 0.18,
    permanentEffect: { kind: 'BATTLE_STRENGTH', amount: 1, label: { ja: '戦闘開始時の筋力 +1', hira: 'せんとう かいしじの きんりょく +1', en: 'Battle Strength +1' } },
    label: { ja: '赤いカプセル', hira: 'あかい カプセル', en: 'Red Capsule' },
  },
  {
    id: 'dragon', spriteIndex: 5, heldSpriteIndex: 1, baseX: 60, baseY: 80, baseRotation: -20,
    drift: 1.6, rollDegrees: 8, periodMs: 3400, phase: 3.2, catchRadius: 9.5, carryDropChance: 0.35,
    permanentEffect: { kind: 'BATTLE_BLOCK', amount: 4, label: { ja: '戦闘開始時のブロック +4', hira: 'せんとう かいしじの ブロック +4', en: 'Battle-start Block +4' } },
    label: { ja: '青いドラゴンのぬいぐるみ', hira: 'あおい ドラゴンの ぬいぐるみ', en: 'Blue Dragon Plush' },
  },
  {
    id: 'blue-capsule', spriteIndex: 9, heldSpriteIndex: 5, baseX: 71, baseY: 88, baseRotation: 22,
    drift: 2.8, rollDegrees: 17, periodMs: 2000, phase: 4.4, catchRadius: 7.5, carryDropChance: 0.22,
    permanentEffect: { kind: 'BATTLE_DRAW', amount: 1, label: { ja: '戦闘開始時のドロー +1', hira: 'せんとう かいしじの ドロー +1', en: 'Battle-start Draw +1' } },
    label: { ja: '青いカプセル', hira: 'あおい カプセル', en: 'Blue Capsule' },
  },
  {
    id: 'chick', spriteIndex: 6, heldSpriteIndex: 2, baseX: 83, baseY: 82, baseRotation: 28,
    drift: 1.8, rollDegrees: 10, periodMs: 2600, phase: 5.3, catchRadius: 9, carryDropChance: 0.28,
    permanentEffect: { kind: 'MAX_HP', amount: 2, label: { ja: '最大HP +2', hira: 'さいだいHP +2', en: 'Max HP +2' } },
    label: { ja: 'ひよこのぬいぐるみ', hira: 'ひよこの ぬいぐるみ', en: 'Chick Plush' },
  },
  {
    id: 'elementary-hero',
    spriteIndex: 0,
    heldSpriteIndex: 3,
    ...protagonistPrizeSheetProps,
    baseX: 40,
    baseY: 80,
    baseRotation: -8,
    drift: 1.7,
    rollDegrees: 11,
    periodMs: 2450,
    phase: 0.8,
    catchRadius: 9.5,
    carryDropChance: 0.3,
    permanentEffect: { kind: 'MAX_HP', amount: 5, label: { ja: '最大HP +5', hira: 'さいだいHP +5', en: 'Max HP +5' } },
    label: { ja: 'わんぱく小学生ぬいぐるみ', hira: 'わんぱく しょうがくせい ぬいぐるみ', en: 'Spirited Elementary Student Plush' },
  },
  {
    id: 'high-school-hero',
    spriteIndex: 1,
    heldSpriteIndex: 4,
    ...protagonistPrizeSheetProps,
    baseX: 58,
    baseY: 79,
    baseRotation: 7,
    drift: 1.5,
    rollDegrees: 9,
    periodMs: 3100,
    phase: 2.6,
    catchRadius: 9.5,
    carryDropChance: 0.34,
    permanentEffect: { kind: 'BATTLE_STRENGTH', amount: 2, label: { ja: '戦闘開始時の筋力 +2', hira: 'せんとう かいしじの きんりょく +2', en: 'Battle Strength +2' } },
    label: { ja: '反逆の高校生ぬいぐるみ', hira: 'はんぎゃくの こうこうせい ぬいぐるみ', en: 'Rebellious High Schooler Plush' },
  },
  {
    id: 'magic-hero',
    spriteIndex: 2,
    heldSpriteIndex: 5,
    ...protagonistPrizeSheetProps,
    baseX: 76,
    baseY: 81,
    baseRotation: -12,
    drift: 1.9,
    rollDegrees: 14,
    periodMs: 2150,
    phase: 4.8,
    catchRadius: 9,
    carryDropChance: 0.26,
    permanentEffect: { kind: 'MAX_ENERGY', amount: 1, label: { ja: '最大エナジー +1', hira: 'さいだいエナジー +1', en: 'Max Energy +1' } },
    label: { ja: '星宮あかりぬいぐるみ', hira: 'ほしみや あかり ぬいぐるみ', en: 'Akari Hoshimiya Plush' },
  },
  generatedPrize('aster',
    { ja: 'アステルのぬいぐるみ', hira: 'アステルの ぬいぐるみ', en: 'Aster Plush' },
    'ELITE_BOSS_BLOCK', 8,
    { ja: 'エリート戦・ボス戦の開始時、ブロック+8。', hira: 'エリートせん・ボスせんの かいしじ、ブロック+8。', en: 'Start elite and boss battles with 8 Block.' }, 39, 0.29),
  generatedPrize('lyra',
    { ja: 'リュラのぬいぐるみ', hira: 'リュラの ぬいぐるみ', en: 'Lyra Plush' },
    'BATTLE_REGEN', 2,
    { ja: '戦闘開始時、じわじわ回復2を得る。', hira: 'せんとう かいしじ、じわじわ かいふく2を える。', en: 'Gain 2 Regeneration at the start of each battle.' }, 55, 0.28),
  generatedPrize('lyria',
    { ja: 'リリアのぬいぐるみ', hira: 'リリアの ぬいぐるみ', en: 'Lyria Plush' },
    'BATTLE_OPENING_ENERGY', 1,
    { ja: '戦闘の最初のターンだけエナジー+1。', hira: 'せんとうの さいしょの ターンだけ エナジー+1。', en: 'Gain 1 Energy on the first turn of each battle.' }, 69, 0.32),
  generatedPrize('noctia',
    { ja: 'ノクティアのぬいぐるみ', hira: 'ノクティアの ぬいぐるみ', en: 'Noctia Plush' },
    'BATTLE_DEXTERITY', 1,
    { ja: '戦闘開始時、カチカチ1を得る。', hira: 'せんとう かいしじ、カチカチ1を える。', en: 'Gain 1 Dexterity at the start of each battle.' }, 80, 0.3),
  generatedPrize('gakumon-chalk',
    { ja: 'チョークの精のぬいぐるみ', hira: 'チョークの せいの ぬいぐるみ', en: 'Chalk Spirit Plush' },
    'BATTLE_HEAL', 2,
    { ja: '戦闘開始時、HPを2回復。', hira: 'せんとう かいしじ、HPを2 かいふく。', en: 'Heal 2 HP at the start of each battle.' }, 36, 0.20, 8),
  generatedPrize('gakumon-golem',
    { ja: 'チョーク・ゴーレムのぬいぐるみ', hira: 'チョーク・ゴーレムの ぬいぐるみ', en: 'Chalk Golem Plush' },
    'BATTLE_METALLICIZE', 2,
    { ja: '戦闘開始時、金属化2を得る。', hira: 'せんとう かいしじ、きんぞくか2を える。', en: 'Gain 2 Metallicize at the start of each battle.' }, 48, 0.38, 10),
  generatedPrize('gakumon-schoolwyrm',
    { ja: '校舎の古龍のぬいぐるみ', hira: 'こうしゃの こりゅうの ぬいぐるみ', en: 'Ancient Schoolhouse Dragon Plush' },
    'BATTLE_THORNS', 3,
    { ja: '戦闘開始時、トゲトゲ3を得る。', hira: 'せんとう かいしじ、トゲトゲ3を える。', en: 'Gain 3 Thorns at the start of each battle.' }, 61, 0.35, 10),
  generatedPrize('rechronicle-clockwork-lantern',
    { ja: 'ぜんまいランタンのぬいぐるみ', hira: 'ぜんまいランタンの ぬいぐるみ', en: 'Clockwork Lantern Plush' },
    'BATTLE_SECOND_TURN_ENERGY', 1,
    { ja: '戦闘の2ターン目にエナジー+1。', hira: 'せんとうの 2ターンめに エナジー+1。', en: 'Gain 1 Energy on the second turn of each battle.' }, 73, 0.25, 8),
  generatedPrize('rechronicle-coral-moray',
    { ja: 'サンゴウツボのぬいぐるみ', hira: 'サンゴウツボの ぬいぐるみ', en: 'Coral Moray Plush' },
    'BATTLE_DRAW_LOW_HP', 2,
    { ja: '戦闘開始時にHPが半分以下なら、カードを2枚引く。', hira: 'せんとう かいしじに HPが はんぶんいかなら、カードを2まい ひく。', en: 'Draw 2 extra cards when starting battle at half HP or less.' }, 85, 0.31, 9),
  ...CRANE_EXPANSION_ROWS.map(([id, ja, hira, en, turn, stat, condition, amount], index) => {
    const expansion = { turn, stat, condition };
    const prize = generatedPrize(id, { ja, hira, en }, 'BATTLE_EXPANSION', amount,
      getCraneExpansionEffectCopy(expansion, amount), 31 + (index % 6) * 10, 0.22 + (index % 7) * 0.025, 8.5 + (index % 4) * 0.5);
    return { ...prize, permanentEffect: { ...prize.permanentEffect, expansion } };
  }),
];

const prizesById = new Map(CRANE_PRIZES.map(prize => [prize.id, prize] as const));
export const getCranePrize = (id: CranePrizeId) => prizesById.get(id);

/** Lifetime compendium discoveries do not remove items from a fresh adventure. */
export function getEligibleCranePrizes(owned: readonly CranePrizeId[] = [], secured: readonly CranePrizeId[] = []) {
  const alreadyOwned = new Set([...owned, ...secured]);
  return CRANE_PRIZES.filter(prize => !alreadyOwned.has(prize.id));
}

export function selectCraneCabinetPrizes(
  owned: readonly CranePrizeId[] = [],
  secured: readonly CranePrizeId[] = [],
  random = Math.random,
) {
  const eligible = getEligibleCranePrizes(owned, secured);
  const slots = Math.min(eligible.length, CRANE_CABINET_SLOTS);
  // Only the chosen prefix is needed; every remaining item has the same chance.
  for (let index = 0; index < slots; index++) {
    const pick = index + Math.floor(random() * (eligible.length - index));
    [eligible[index], eligible[pick]] = [eligible[pick], eligible[index]];
  }
  return eligible.slice(0, slots);
}

export const clampCraneX = (x: number): number => Math.max(8, Math.min(92, x));

export const clampProgress = (progress: number): number => Math.max(0, Math.min(1, progress));

export const easeInOut = (progress: number): number => {
  const t = clampProgress(progress);
  return t * t * (3 - 2 * t);
};

export const interpolateCraneX = (startX: number, endX: number, progress: number): number => (
  startX + (endX - startX) * easeInOut(progress)
);

/**
 * Decide whether the held prize slips while the carriage travels to the chute.
 * A slip happens between 32% and 80% of the route, keeping the drop visible
 * instead of making it look like a random disappearance at the edge of the bay.
 */
export const getCarryDropPoint = (
  randomValue: number,
  prize: CranePrizeDefinition,
): number | null => {
  if (!Number.isFinite(randomValue) || randomValue < 0 || randomValue >= prize.carryDropChance) return null;
  const normalized = randomValue / Math.max(0.0001, prize.carryDropChance);
  return 0.32 + normalized * 0.48;
};

export const getPrizePose = (prize: CranePrizeDefinition, _elapsedMs: number): CranePrizePose => ({
  x: prize.baseX,
  y: prize.baseY,
  rotation: prize.baseRotation,
});

export const findCatchCandidate = (
  clawX: number,
  elapsedMs: number,
  prizes: CranePrizeDefinition[] = CRANE_PRIZES,
): CraneCatch | null => {
  const candidates = prizes
    .map((prize) => {
      const pose = getPrizePose(prize, elapsedMs);
      return { prize, pose, distance: Math.abs(pose.x - clawX) };
    })
    .filter((candidate) => candidate.distance <= candidate.prize.catchRadius)
    .sort((left, right) => left.distance - right.distance);
  return candidates[0] ?? null;
};

export const getHangingPrizeRotation = (
  caughtRotation: number,
  elapsedSinceCatchMs: number,
  horizontalDirection: -1 | 0 | 1,
): number => {
  const directionLean = horizontalDirection * -7;
  const swing = Math.sin(elapsedSinceCatchMs / 170) * 8 * Math.exp(-elapsedSinceCatchMs / 2400);
  return caughtRotation + directionLean + swing;
};

export const shouldTriggerCraneEvent = (
  randomValue: number,
  currentAct: number,
  lastPlayedAct: number | undefined,
): boolean => lastPlayedAct !== currentAct && randomValue < CRANE_EVENT_CHANCE;
