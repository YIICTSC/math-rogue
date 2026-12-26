
export enum CardType {
  ATTACK = 'ATTACK',
  SKILL = 'SKILL',
  POWER = 'POWER',
  SUMMON = 'SUMMON',
  STATUS = 'STATUS',
  CURSE = 'CURSE'
}

export enum TargetType {
  ENEMY = 'ENEMY',
  SELF = 'SELF',
  ALL_ENEMIES = 'ALL_ENEMIES',
  RANDOM_ENEMY = 'RANDOM_ENEMY'
}

export interface Card {
  /** Original enemy identity for RPG signature artwork (retained through upgrades/saves). */
  rpgEnemyHeroId?: string;
  id: string;
  name: string;
  cost: number;
  xCost?: boolean;
  type: CardType;
  target?: TargetType;
  description: string;

  // Values
  damage?: number;
  block?: number;
  draw?: number;
  heal?: number;
  energy?: number;
  selfDamage?: number;
  poison?: number;
  gold?: number; // 追加: ゴールド獲得量
  addPotion?: boolean; // 追加: ポーション獲得フラグ
  blockMultiplier?: number; // 追加: ブロック倍率 (1.5倍など)

  // Basic Mechanics
  exhaust?: boolean;
  consumedOnUse?: boolean;
  strength?: number;
  vulnerable?: number;
  weak?: number;
  upgraded?: boolean;
  holographic?: boolean;
  holographicVariant?: 'red' | 'yellow' | 'blue' | 'purple';
  /** Battle-only marker: this card crossed the turn boundary by Retain. */
  retained?: boolean;
  rewardCard?: boolean;
  rewardSource?: 'ASSIGNMENT' | 'RANKING' | 'ORIGINAL_BUILDER';
  rewardGeneration?: 'ASSIGNMENT_REWARD';
  rankingId?: string;
  periodId?: string;
  awardedRank?: number;
  grantedAt?: string;
  unplayable?: boolean;

  // Advanced Effects
  strengthScaling?: number;
  lifesteal?: boolean;
  upgradeHand?: boolean;
  upgradeDeck?: boolean;
  fatalEnergy?: number;
  fatalPermanentDamage?: number;
  shuffleHandToDraw?: boolean;
  doubleStrength?: boolean;
  applyPower?: { id: string, amount: number };
  poisonMultiplier?: number;

  damageBasedOnBlock?: boolean;
  damageBasedOnBlockMultiplier?: number;
  damageBasedOnHpLostThisTurn?: number;
  lowHpCostZero?: boolean;
  lowHpDamageMultiplier?: number;
  removeEnemyBlock?: boolean;
  doubleBlock?: boolean;
  fatalMaxHp?: number;
  innate?: boolean;

  capture?: boolean;
  textureRef?: string;
  illustrationRefs?: string[];
  illustrationRefWriteIndex?: number;
  enemyIllustrationName?: string;
  enemyIllustrationNames?: string[];
  enemyIllustrationEnemyType?: string;
  enemyIllustrationPhase?: number;
  /** User-created card metadata. The image is a compressed data URL. */
  customCard?: boolean;
  customImageData?: string;
  customEffectSlots?: Array<{
    kind: 'GOOD' | 'BAD';
    effectId: string;
    label: string;
  }>;
  visualTheme?: 'elementary' | 'high-school' | 'magic';
  highSchoolCardArtIndex?: number;
  magicCardArtIndex?: number;
  magicRuleCardIndex?: number;
  magicRuleCardIndices?: number[];
  magicRuleCardArt?: boolean;
  magicBasicCardArt?: 'strike' | 'guard' | 'focus';
  magicHeroId?: string;
  transformedOnly?: boolean;
  magicBoostedEffectText?: boolean;
  magicDynamicBoostMultiplier?: number;
  familiarSummon?: FamiliarSummonSpec;

  nextTurnEnergy?: number;
  nextTurnDraw?: number;

  promptsDiscard?: number;
  promptsCopy?: number;
  promptsExhaust?: number;
  damagePerAttackPlayed?: number;
  damagePerCardPlayed?: number;
  damagePerCardPlayedBattle?: number;
  damagePerAttackInHand?: number;
  damagePerCardInHand?: number;
  damagePerCardInDeck?: number;
  damagePerStrike?: number;
  damagePerCardInDraw?: number;
  playCopies?: number;
  hitsPerSkillInHand?: number;
  hitsPerAttackPlayed?: number;
  addCardToHand?: { cardName: string, count: number, cost0?: boolean };
  addCardToDraw?: { cardName: string, count: number };
  addCardToDiscard?: { cardName: string, count: number };

  playCondition?: 'DRAW_PILE_EMPTY' | 'HAND_ONLY_ATTACKS';

  isSeed?: boolean;
  growthRequired?: number;
  grownCardId?: string;

  rarity: 'COMMON' | 'UNCOMMON' | 'RARE' | 'LEGENDARY' | 'SPECIAL';
  price?: number;
  originalNames?: string[]; // 合成前のカード名を保持する (特殊効果継承用)
  synthesisDepth?: number; // 合成済み名を次の合成で全文字残すための世代数

  battleBaseCost?: number;
  battleBaseXCost?: boolean;
  battleBaseDamage?: number;
  battleBaseBlock?: number;
  battleBaseDescription?: string;
  battleBaseExhaust?: boolean;
  battleBonusDrawOnPlay?: number;
  battleRestore?: Partial<Card>;
  eraserOnly?: boolean;
  expansionEffect?: ExpansionEffectSpec;
  expansionEffects?: ExpansionEffectSpec[];
}

export type ExpansionCondition =
  | 'LEFTMOST'
  | 'RIGHTMOST'
  | 'HAND_EVEN'
  | 'HAND_ODD'
  | 'ENERGY_ZERO_AFTER'
  | 'ENERGY_EVEN_AFTER'
  | 'NO_BLOCK'
  | 'LOW_HP'
  | 'ENEMY_ATTACKING'
  | 'ENEMY_NOT_ATTACKING'
  | 'DRAW_EVEN'
  | 'DISCARD_ODD'
  | 'NO_ATTACK_PLAYED'
  | 'THIRD_OR_LATER'
  | 'SAME_TYPE_IN_HAND'
  | 'HIGHEST_COST_IN_HAND';

export type ExpansionReward =
  | 'DRAW'
  | 'BLOCK'
  | 'ENERGY'
  | 'HEAL'
  | 'NEXT_DRAW'
  | 'NEXT_ENERGY'
  | 'STRENGTH'
  | 'DEXTERITY'
  | 'POISON_RANDOM'
  | 'WEAK_ALL'
  | 'RECOVER_DISCARD'
  | 'UPGRADE_HAND'
  | 'DISCOUNT_HAND'
  | 'HAND_COUNT_BLOCK';

export interface ExpansionEffectSpec {
  serial: number;
  condition: ExpansionCondition;
  reward: ExpansionReward;
}

export type FamiliarTrigger =
  | 'ONCE_END_TURN'
  | 'END_TURN'
  | 'EVERY_OTHER_TURN'
  | 'LOW_HP_END_TURN'
  | 'NO_BLOCK_END_TURN';

export type FamiliarActionKind =
  | 'DAMAGE'
  | 'RANDOM_HITS'
  | 'AOE_DAMAGE'
  | 'BLOCK'
  | 'HEAL'
  | 'DRAW'
  | 'ENERGY_NEXT'
  | 'POISON'
  | 'AOE_POISON'
  | 'WEAK'
  | 'VULNERABLE'
  | 'STRENGTH'
  | 'GOLD'
  | 'CHAOS_SURGE';

export interface FamiliarEffect {
  kind: FamiliarActionKind;
  amount: number;
}

export interface FamiliarSummonSpec {
  id: string;
  name: string;
  hpCost: number;
  imageIndex: number;
  duration: number | 'BATTLE';
  trigger: FamiliarTrigger;
  effect: FamiliarEffect;
}

export interface ActiveFamiliar extends FamiliarSummonSpec {
  instanceId: string;
  turnsActive: number;
  used?: boolean;
  actionPulse?: number;
}

export enum EnemyIntentType {
  ATTACK = 'ATTACK',
  DEFEND = 'DEFEND',
  BUFF = 'BUFF',
  DEBUFF = 'DEBUFF',
  UNKNOWN = 'UNKNOWN',
  ATTACK_DEBUFF = 'ATTACK_DEBUFF',
  ATTACK_DEFEND = 'ATTACK_DEFEND',
  SLEEP = 'SLEEP',
  PIERCE_ATTACK = 'PIERCE_ATTACK',
  DISCARD_HAND = 'DISCARD_HAND',
  CARD_TAX = 'CARD_TAX',
  TYPE_LOCK = 'TYPE_LOCK'
}


export interface EnemyIntent {
  type: EnemyIntentType;
  value: number;
  secondaryValue?: number;
  debuffType?: 'WEAK' | 'VULNERABLE' | 'POISON' | 'CONFUSED';
  targetCardType?: CardType;
}

export interface FloatingText {
  id: string;
  text: string;
  color: string;
  iconType?: 'sword' | 'shield' | 'heart' | 'poison' | 'zap' | 'skull';
}

export interface Enemy {
  id: string;
  enemyType: string;
  name: string;
  maxHp: number;
  currentHp: number;
  block: number;
  nextIntent: EnemyIntent;
  strength: number;
  vulnerable: number;
  weak: number;
  poison: number;
  artifact: number;
  corpseExplosion: boolean;
  floatingText: FloatingText | null;
  familiars?: ActiveFamiliar[];
  sleepTurns?: number;
  phase?: number;
  /** Dedicated 50-floor endless boss metadata. */
  endlessBossId?: string;
  endlessMechanicKey?: string;
}

/** Progress recorded for the active boss's endless-mode gimmick. */
export interface EndlessGimmickProgress {
  /** 5-chapter segment that owns this boss gimmick. */
  segment?: number;
  progress: number;
  target: number;
  achieved: boolean;
  streak?: number;
  lastSubjectId?: string;
  lastCardType?: string;
  /** Map node id used to keep card-consecutive conditions inside one battle. */
  lastBattleId?: string;
  cardTypes?: string[];
  phases?: number[];
  attackCount?: number;
  blockCount?: number;
  learningCount?: number;
}

export interface Relic {
  rpgInnate?: { strength: number; block: number; draw: number; heal: number; firstStrikeChance?: number };
  id: string;
  name: string;
  description: string;
  rarity: 'STARTER' | 'COMMON' | 'UNCOMMON' | 'RARE' | 'BOSS' | 'SHOP';
  price?: number;
  effectType?: 'START_BATTLE' | 'END_TURN' | 'END_BATTLE' | 'PASSIVE';
  magicRelicHeroId?: string;
}

export interface Potion {
  id: string;
  templateId: string;
  name: string;
  description: string;
  rarity: 'COMMON' | 'UNCOMMON' | 'RARE' | 'SHOP';
  price?: number;
  color: string;
}

export interface Character {
  id: string;
  name: string;
  description: string;
  maxHp: number;
  gold: number;
  startingRelicId: string;
  deckTemplate: string[];
  color: string;
  imageData: string;
  magicProtagonistId?: string;
  magicProtagonistGender?: 'female' | 'male';
}

/** 主人公選択時に固定する表示衣装。戦闘中も同じモードを引き継ぐ。 */
export type CharacterAppearanceMode = 'STANDARD' | 'VACATION';

export interface Partner {
  id: string;
  name: string;
  maxHp: number;
  currentHp: number;
  imageData: string;
  floatingText: FloatingText | null;
}

export interface GardenSlot {
  plantedCard: Card | null;
  growth: number;
  maxGrowth: number;
}

export interface MagicRomanceProgress {
  affection: Record<string, number>;
  stages: Record<string, number>;
  selectedCounts: Record<string, number>;
  completedEventIds: string[];
}

export interface MagicRuleState {
  ruleId: string;
  value: number;
  secondaryValue: number;
  sequence: CardType[];
  slots: string[];
}

export interface Player {
  completedSpecialEducation?: boolean;
  customHero?:import('./rpg/customHero').CustomHero;
  rpgMutationRevision?: number;
  id?: string;
  appearanceMode?: CharacterAppearanceMode;
  magicProtagonistId?: string;
  magicProtagonistGender?: 'female' | 'male';
  maxHp: number;
  currentHp: number;
  maxEnergy: number;
  currentEnergy: number;
  block: number;
  strength: number;
  gold: number;
  deck: Card[];
  hand: Card[];
  discardPile: Card[];
  drawPile: Card[];
  relics: Relic[];
  potions: Potion[];
  imageData: string;
  powers: Record<string, number>;
  echoes: number;
  cardsPlayedThisTurn: number;
  cardsPlayedThisBattle?: number;
  attacksPlayedThisTurn: number;
  typesPlayedThisTurn: CardType[];
  nextTurnEnergy: number;
  nextTurnDraw: number;
  relicCounters: Record<string, number>;
  turnFlags: Record<string, boolean | number>;
  floatingText: FloatingText | null;
  hpLostThisTurn?: number;
  partner?: Partner;
  garden?: GardenSlot[];
  codexBuffer?: Card[]; // 秘密の攻略本用
  familiars?: ActiveFamiliar[];
  familiarActionQueue?: ActiveFamiliar[];
  magicTransformed?: boolean;
  magicTransformedThisBattle?: boolean;
  magicRomance?: MagicRomanceProgress;
  magicRuleState?: MagicRuleState;
}

export interface CoopBattlePlayerState {
  peerId: string;
  name: string;
  player: Player;
  selectedEnemyId?: string | null;
  isDown?: boolean;
}

export interface CoopBattleTurnSlot {
  id: string;
  type: 'SELF' | 'ALLY' | 'ENEMY';
  label: string;
  peerId?: string;
}

export interface CoopBattleState {
  battleKey: string;
  battleMode: 'TURN_BASED' | 'REALTIME';
  players: CoopBattlePlayerState[];
  turnQueue: CoopBattleTurnSlot[];
  turnCursor: number;
  enemyTurnCursor: number;
  roundEndedPeerIds?: string[];
  selectionStateByPeerId?: Record<string, SelectionState>;
}

export interface ActStats {
  enemiesDefeated: number;
  goldGained: number;
  mathCorrect: number;
}

/** State retained while a magic endless event temporarily opens one quiz. */
export interface MagicEndlessEventLearningPending {
  eventId: string;
  eventTitle: string;
  /** Choice that opened the learning check; optional for saves made before this field existed. */
  optionLabel?: string;
  successEffects: string[];
  failureEffects: string[];
}

export enum GameScreen {
  START_MENU = 'START_MENU',
  DEBUG_MENU = 'DEBUG_MENU',
  EVENT_SIMULATION = 'EVENT_SIMULATION',
  MAGIC_EVENT_SIMULATION = 'MAGIC_EVENT_SIMULATION',
  MODE_SELECTION = 'MODE_SELECTION',
  DIFFICULTY_SELECTION = 'DIFFICULTY_SELECTION',
  CHARACTER_SELECTION = 'CHARACTER_SELECTION',
  RELIC_SELECTION = 'RELIC_SELECTION',
  DECK_CONSTRUCTION = 'DECK_CONSTRUCTION',
  MAP = 'MAP',
  BATTLE = 'BATTLE',
  RACE_SETUP = 'RACE_SETUP',
  COOP_SETUP = 'COOP_SETUP',
  RPG_ONLINE = 'RPG_ONLINE',
  GAKURO_KART = 'GAKURO_KART',
  GAKURO_GOLF = 'GAKURO_GOLF',
  GAKURO_CRAFT = 'GAKURO_CRAFT',
  RPG_DEFEAT_CHALLENGE = 'RPG_DEFEAT_CHALLENGE',
  DODGEBALL_SHOOTING = 'DODGEBALL_SHOOTING',
  BASKETBALL_LAYUP = 'BASKETBALL_LAYUP',
  MATH_CHALLENGE = 'MATH_CHALLENGE',
  KANJI_CHALLENGE = 'KANJI_CHALLENGE',
  ENGLISH_CHALLENGE = 'ENGLISH_CHALLENGE',
  GENERAL_CHALLENGE = 'GENERAL_CHALLENGE', // 教科汎用クイズ用
  REWARD = 'REWARD',
  GAME_OVER = 'GAME_OVER',
  VICTORY = 'VICTORY',
  REST = 'REST',
  SHOP = 'SHOP',
  EVENT = 'EVENT',
  FINAL_BRIDGE = 'FINAL_BRIDGE',
  MAGIC_ROMANCE_ENDING = 'MAGIC_ROMANCE_ENDING',
  COMPENDIUM = 'COMPENDIUM',
  ENDING = 'ENDING',
  ENDLESS_OPENING = 'ENDLESS_OPENING',
  ENDLESS_TRUE_ENDING = 'ENDLESS_TRUE_ENDING',
  ENDLESS_CLEAR = 'ENDLESS_CLEAR',
  ORIGINAL_CARD_BUILDER = 'ORIGINAL_CARD_BUILDER',
  HELP = 'HELP',
  TREASURE = 'TREASURE',
  RANKING = 'RANKING',
  MINI_GAME_SELECT = 'MINI_GAME_SELECT',
  MINI_GAME_MODE_SELECTION = 'MINI_GAME_MODE_SELECTION',
  MINI_GAME_FLIGHT_SCHOOL = 'MINI_GAME_FLIGHT_SCHOOL',
  MINI_GAME_STAR_RESCUE = 'MINI_GAME_STAR_RESCUE',
  MINI_GAME_GAKURO_MONSTERS = 'MINI_GAME_GAKURO_MONSTERS',
  MINI_GAME_WINDLETTER = 'MINI_GAME_WINDLETTER',
  MINI_GAME_RE_CHRONICLE = 'MINI_GAME_RE_CHRONICLE',
  MINI_GAME_ARDUBOY = 'MINI_GAME_ARDUBOY',
  MINI_GAME_AFTER_SCHOOL_RUSH = 'MINI_GAME_AFTER_SCHOOL_RUSH',
  MINI_GAME_PIXEL_RPG = 'MINI_GAME_PIXEL_RPG',
  MINI_GAME_POKER = 'MINI_GAME_POKER',
  MINI_GAME_CARD_CLUB = 'MINI_GAME_CARD_CLUB',
  MINI_GAME_TRADITIONAL = 'MINI_GAME_TRADITIONAL',
  MINI_GAME_SURVIVOR = 'MINI_GAME_SURVIVOR',
  MINI_GAME_STAR_TIDE = 'MINI_GAME_STAR_TIDE',
  MINI_GAME_LANTERN_WAR = 'MINI_GAME_LANTERN_WAR',
  MINI_GAME_KOTOBA_LIFE = 'MINI_GAME_KOTOBA_LIFE',
  MINI_GAME_GAKURO_ISLAND = 'MINI_GAME_GAKURO_ISLAND',
  MINI_GAME_INSIDE_LINE = 'MINI_GAME_INSIDE_LINE',
  MINI_GAME_GAKURO_FANTASIA = 'MINI_GAME_GAKURO_FANTASIA',
  MINI_GAME_DUNGEON = 'MINI_GAME_DUNGEON',
  MINI_GAME_DUNGEON_2 = 'MINI_GAME_DUNGEON_2',
  MINI_GAME_KOCHO = 'MINI_GAME_KOCHO',
  MINI_GAME_PAPER_PLANE = 'MINI_GAME_PAPER_PLANE',
  MINI_GAME_GO_HOME = 'MINI_GAME_GO_HOME',
  MINI_GAME_STONE_GLOW = 'MINI_GAME_STONE_GLOW',
  MINI_GAME_SCHOOL_TRPG = 'MINI_GAME_SCHOOL_TRPG',
  MINI_GAME_LEARNING_TCG = 'MINI_GAME_LEARNING_TCG',
  MINI_GAME_SHOGI = 'MINI_GAME_SHOGI',
  MINI_GAME_GO = 'MINI_GAME_GO',
  MINI_GAME_CHESS = 'MINI_GAME_CHESS',
  MINI_GAME_MAHJONG = 'MINI_GAME_MAHJONG',
  MINI_GAME_CRANE = 'MINI_GAME_CRANE',
  MINI_GAME_GAKUROGEAR = 'MINI_GAME_GAKUROGEAR',
  PROBLEM_CHALLENGE = 'PROBLEM_CHALLENGE',
  ASSIGNMENT_CREATE = 'ASSIGNMENT_CREATE',
  SUBMISSION = 'SUBMISSION',
  REWARD_CARD_ALBUM = 'REWARD_CARD_ALBUM',
  TYPING_MODE_SELECTION = 'TYPING_MODE_SELECTION',
  GARDEN = 'GARDEN',
  FLOOR_RESULT = 'FLOOR_RESULT'
}

export type MiniGameDebugPreview =
  | 'GAME_OVER'
  | 'ENDING'
  | 'DUNGEON_SHOP'
  | 'KOCHO_REWARD'
  | 'KOCHO_UPGRADE'
  | 'KOCHO_SHOP'
  | 'KOCHO_ITEMS'
  | 'PAPER_REWARD'
  | 'PAPER_EQUIP'
  | 'PAPER_VACATION'
  | 'PAPER_HANGAR'
  | 'POKER_PACK';

export enum GameMode {
  // 算数（動的生成）
  ADDITION = 'ADDITION',
  SUBTRACTION = 'SUBTRACTION',
  MULTIPLICATION = 'MULTIPLICATION',
  DIVISION = 'DIVISION',
  MIXED = 'MIXED',
  // 追加の基礎計算モード
  ADD_1DIGIT = 'ADD_1DIGIT',
  ADD_1DIGIT_CARRY = 'ADD_1DIGIT_CARRY',
  SUB_1DIGIT = 'SUB_1DIGIT',
  SUB_1DIGIT_BORROW = 'SUB_1DIGIT_BORROW',

  // 算数・数学（静的データ）
  MATH_G1_1 = 'MATH_G1_1', MATH_G1_2 = 'MATH_G1_2', MATH_G1_3 = 'MATH_G1_3',
  MATH_G2_1 = 'MATH_G2_1', MATH_G2_2 = 'MATH_G2_2', MATH_G2_3 = 'MATH_G2_3',
  MATH_G3_1 = 'MATH_G3_1', MATH_G3_2 = 'MATH_G3_2', MATH_G3_3 = 'MATH_G3_3',
  MATH_G4_1 = 'MATH_G4_1', MATH_G4_2 = 'MATH_G4_2', MATH_G4_3 = 'MATH_G4_3',
  MATH_G5_1 = 'MATH_G5_1', MATH_G5_2 = 'MATH_G5_2', MATH_G5_3 = 'MATH_G5_3',
  MATH_G6_1 = 'MATH_G6_1', MATH_G6_2 = 'MATH_G6_2', MATH_G6_3 = 'MATH_G6_3',
  MATH_G7_1 = 'MATH_G7_1', MATH_G7_2 = 'MATH_G7_2', MATH_G7_3 = 'MATH_G7_3',
  MATH_G8_1 = 'MATH_G8_1', MATH_G8_2 = 'MATH_G8_2', MATH_G8_3 = 'MATH_G8_3',
  MATH_G9_1 = 'MATH_G9_1', MATH_G9_2 = 'MATH_G9_2', MATH_G9_3 = 'MATH_G9_3',

  // 国語
  KOKUGO_G1_1 = 'KOKUGO_G1_1', KOKUGO_G2_1 = 'KOKUGO_G2_1', KOKUGO_G3_1 = 'KOKUGO_G3_1',
  KOKUGO_G4_1 = 'KOKUGO_G4_1', KOKUGO_G5_1 = 'KOKUGO_G5_1', KOKUGO_G6_1 = 'KOKUGO_G6_1',
  KOKUGO_G7_1 = 'KOKUGO_G7_1', KOKUGO_G8_1 = 'KOKUGO_G8_1', KOKUGO_G9_1 = 'KOKUGO_G9_1',

  // 漢字
  KANJI_1 = 'KANJI_1', KANJI_2 = 'KANJI_2', KANJI_3 = 'KANJI_3',
  KANJI_4 = 'KANJI_4', KANJI_5 = 'KANJI_5', KANJI_6 = 'KANJI_6',
  KANJI_7 = 'KANJI_7', KANJI_8 = 'KANJI_8', KANJI_9 = 'KANJI_9',
  KANJI_10 = 'KANJI_10', KANJI_11 = 'KANJI_11', KANJI_12 = 'KANJI_12',
  KANJI_MIXED = 'KANJI_MIXED',
  KANKEN_10 = 'KANKEN_10', KANKEN_9 = 'KANKEN_9', KANKEN_8 = 'KANKEN_8',
  KANKEN_7 = 'KANKEN_7', KANKEN_6 = 'KANKEN_6', KANKEN_5 = 'KANKEN_5',
  KANKEN_4 = 'KANKEN_4', KANKEN_3 = 'KANKEN_3', KANKEN_PRE2 = 'KANKEN_PRE2',
  KANKEN_2 = 'KANKEN_2', KANKEN_PRE1 = 'KANKEN_PRE1', KANKEN_1 = 'KANKEN_1',
  KANKEN_MIXED = 'KANKEN_MIXED',
  HARD_KANJI_JUKUJIKUN = 'HARD_KANJI_JUKUJIKUN',
  HARD_KANJI_FLORA_FAUNA = 'HARD_KANJI_FLORA_FAUNA',
  HARD_KANJI_ATEJI = 'HARD_KANJI_ATEJI',
  HARD_KANJI_PLACE_NAMES = 'HARD_KANJI_PLACE_NAMES',
  HARD_KANJI_KOKUJI = 'HARD_KANJI_KOKUJI',
  HARD_KANJI_CLASSICS = 'HARD_KANJI_CLASSICS',
  HARD_KANJI_YOJUKUGO = 'HARD_KANJI_YOJUKUGO',
  HARD_KANJI_HISTORY = 'HARD_KANJI_HISTORY',
  HARD_KANJI_MIXED = 'HARD_KANJI_MIXED',
  UPPER_MODERN_VOCAB = 'UPPER_MODERN_VOCAB',
  UPPER_CLASSICS = 'UPPER_CLASSICS',
  UPPER_ENGLISH = 'UPPER_ENGLISH',
  UPPER_ENGLISH_WORDS = 'UPPER_ENGLISH_WORDS',
  UPPER_ENGLISH_ACADEMIC = 'UPPER_ENGLISH_ACADEMIC',
  UPPER_ENGLISH_DAILY = 'UPPER_ENGLISH_DAILY',
  UPPER_ENGLISH_BUSINESS = 'UPPER_ENGLISH_BUSINESS',
  UPPER_ENGLISH_SCIENCE = 'UPPER_ENGLISH_SCIENCE',
  UPPER_ENGLISH_TECH = 'UPPER_ENGLISH_TECH',
  UPPER_ENGLISH_EXAM = 'UPPER_ENGLISH_EXAM',
  UPPER_ENGLISH_SOCIAL = 'UPPER_ENGLISH_SOCIAL',
  UPPER_ENGLISH_TRAVEL = 'UPPER_ENGLISH_TRAVEL',
  UPPER_INFORMATION = 'UPPER_INFORMATION',
  UPPER_TRIVIA = 'UPPER_TRIVIA',
  HOBBY_BOARD_GAMES = 'HOBBY_BOARD_GAMES',
  HOBBY_TRPG = 'HOBBY_TRPG',
  HOBBY_CARD_GAMES = 'HOBBY_CARD_GAMES',
  HOBBY_SHOGI = 'HOBBY_SHOGI',
  HOBBY_GO = 'HOBBY_GO',
  HOBBY_CHESS = 'HOBBY_CHESS',
  HOBBY_MAHJONG = 'HOBBY_MAHJONG',
  HOBBY_FISHING = 'HOBBY_FISHING',
  HOBBY_CAMPING = 'HOBBY_CAMPING',
  HOBBY_HIKING = 'HOBBY_HIKING',
  HOBBY_PHOTOGRAPHY = 'HOBBY_PHOTOGRAPHY',
  HOBBY_VIDEO = 'HOBBY_VIDEO',
  HOBBY_MUSIC_LISTENING = 'HOBBY_MUSIC_LISTENING',
  HOBBY_INSTRUMENTS = 'HOBBY_INSTRUMENTS',
  HOBBY_GARDENING = 'HOBBY_GARDENING',
  HOBBY_COOKING = 'HOBBY_COOKING',
  HOBBY_BAKING = 'HOBBY_BAKING',
  HOBBY_HANDICRAFT = 'HOBBY_HANDICRAFT',
  HOBBY_PLASTIC_MODELS = 'HOBBY_PLASTIC_MODELS',
  HOBBY_RAILWAY = 'HOBBY_RAILWAY',
  HOBBY_BICYCLE = 'HOBBY_BICYCLE',
  HOBBY_ASTRONOMY = 'HOBBY_ASTRONOMY',
  HOBBY_INSECTS = 'HOBBY_INSECTS',
  HOBBY_AQUARIUM_FISH = 'HOBBY_AQUARIUM_FISH',
  HOBBY_ZOO_ANIMALS = 'HOBBY_ZOO_ANIMALS',
  UPPER_MATH_NUM_EXPR = 'UPPER_MATH_NUM_EXPR',
  UPPER_MATH_QUADRATIC = 'UPPER_MATH_QUADRATIC',
  UPPER_MATH_GEOMETRY = 'UPPER_MATH_GEOMETRY',
  UPPER_MATH_PROB_STATS = 'UPPER_MATH_PROB_STATS',
  UPPER_SCIENCE_PHYSICS = 'UPPER_SCIENCE_PHYSICS',
  UPPER_SCIENCE_CHEMISTRY = 'UPPER_SCIENCE_CHEMISTRY',
  UPPER_SCIENCE_BIOLOGY = 'UPPER_SCIENCE_BIOLOGY',
  UPPER_SCIENCE_EARTH = 'UPPER_SCIENCE_EARTH',
  UPPER_SOCIETY_JAPAN_HISTORY = 'UPPER_SOCIETY_JAPAN_HISTORY',
  UPPER_SOCIETY_WORLD_HISTORY = 'UPPER_SOCIETY_WORLD_HISTORY',
  UPPER_SOCIETY_GEOGRAPHY = 'UPPER_SOCIETY_GEOGRAPHY',
  UPPER_SOCIETY_CIVICS = 'UPPER_SOCIETY_CIVICS',
  UPPER_ESSAY_VOCAB = 'UPPER_ESSAY_VOCAB',
  UPPER_ESSAY_LOGIC = 'UPPER_ESSAY_LOGIC',
  UPPER_ESSAY_DATA_READING = 'UPPER_ESSAY_DATA_READING',
  UPPER_ESSAY_RESEARCH = 'UPPER_ESSAY_RESEARCH',
  UPPER_PRACTICAL_MONEY = 'UPPER_PRACTICAL_MONEY',
  UPPER_PRACTICAL_LAW = 'UPPER_PRACTICAL_LAW',
  UPPER_PRACTICAL_HEALTH = 'UPPER_PRACTICAL_HEALTH',
  UPPER_PRACTICAL_SAFETY = 'UPPER_PRACTICAL_SAFETY',
  UPPER_MATH_TRIGONOMETRY = 'UPPER_MATH_TRIGONOMETRY',
  UPPER_MATH_SEQUENCE = 'UPPER_MATH_SEQUENCE',
  UPPER_MATH_VECTOR = 'UPPER_MATH_VECTOR',
  UPPER_MATH_CALCULUS = 'UPPER_MATH_CALCULUS',
  UPPER_SCIENCE_MECHANICS = 'UPPER_SCIENCE_MECHANICS',
  UPPER_SCIENCE_ELECTROMAGNETISM = 'UPPER_SCIENCE_ELECTROMAGNETISM',
  UPPER_SCIENCE_ORGANIC = 'UPPER_SCIENCE_ORGANIC',
  UPPER_SCIENCE_GENETICS = 'UPPER_SCIENCE_GENETICS',
  UPPER_SOCIETY_MODERN_JAPAN = 'UPPER_SOCIETY_MODERN_JAPAN',
  UPPER_SOCIETY_MODERN_WORLD = 'UPPER_SOCIETY_MODERN_WORLD',
  UPPER_SOCIETY_GIS_MAP = 'UPPER_SOCIETY_GIS_MAP',
  UPPER_SOCIETY_ETHICS_PUBLIC = 'UPPER_SOCIETY_ETHICS_PUBLIC',
  UPPER_ESSAY_ISSUE_FINDING = 'UPPER_ESSAY_ISSUE_FINDING',
  UPPER_ESSAY_DATA_ANALYSIS = 'UPPER_ESSAY_DATA_ANALYSIS',
  UPPER_ESSAY_PRESENTATION = 'UPPER_ESSAY_PRESENTATION',
  UPPER_ESSAY_REPORT_WRITING = 'UPPER_ESSAY_REPORT_WRITING',
  UPPER_PRACTICAL_TAX_SOCIAL = 'UPPER_PRACTICAL_TAX_SOCIAL',
  UPPER_PRACTICAL_WORK_CAREER = 'UPPER_PRACTICAL_WORK_CAREER',
  UPPER_PRACTICAL_HOUSING_CONTRACT = 'UPPER_PRACTICAL_HOUSING_CONTRACT',
  UPPER_PRACTICAL_NET_SAFETY = 'UPPER_PRACTICAL_NET_SAFETY',
  UPPER_MATH_EXP_LOG = 'UPPER_MATH_EXP_LOG',
  UPPER_MATH_COMPLEX = 'UPPER_MATH_COMPLEX',
  UPPER_MATH_ADV_PROB = 'UPPER_MATH_ADV_PROB',
  UPPER_MATH_STAT_INFERENCE = 'UPPER_MATH_STAT_INFERENCE',
  UPPER_MATH_MATH_HISTORY = 'UPPER_MATH_MATH_HISTORY',
  UPPER_SCIENCE_ENVIRONMENT = 'UPPER_SCIENCE_ENVIRONMENT',
  UPPER_SCIENCE_ASTRONOMY = 'UPPER_SCIENCE_ASTRONOMY',
  UPPER_SCIENCE_LAB = 'UPPER_SCIENCE_LAB',
  UPPER_ARTS_MUSIC = 'UPPER_ARTS_MUSIC',
  UPPER_ARTS_FINE = 'UPPER_ARTS_FINE',
  UPPER_ARTS_CRAFT = 'UPPER_ARTS_CRAFT',
  UPPER_ARTS_SCRIPT = 'UPPER_ARTS_SCRIPT',
  UPPER_ARTS_THEATRE = 'UPPER_ARTS_THEATRE',
  UPPER_WELL_SPORT = 'UPPER_WELL_SPORT',
  UPPER_WELL_RULE = 'UPPER_WELL_RULE',
  UPPER_WELL_HEALTH = 'UPPER_WELL_HEALTH',
  UPPER_WELL_TEXTILE = 'UPPER_WELL_TEXTILE',
  UPPER_WELL_FAMILY = 'UPPER_WELL_FAMILY',
  UPPER_CAREER_CROP = 'UPPER_CAREER_CROP',
  UPPER_CAREER_FOREST = 'UPPER_CAREER_FOREST',
  UPPER_CAREER_FISH = 'UPPER_CAREER_FISH',
  UPPER_CAREER_SHOP = 'UPPER_CAREER_SHOP',
  UPPER_CAREER_BOOKS = 'UPPER_CAREER_BOOKS',
  UPPER_CAREER_WELFARE = 'UPPER_CAREER_WELFARE',
  UPPER_CAREER_NURSE = 'UPPER_CAREER_NURSE',
  UPPER_HUM_PHIL = 'UPPER_HUM_PHIL',
  UPPER_HUM_LING = 'UPPER_HUM_LING',
  UPPER_HUM_LIT = 'UPPER_HUM_LIT',
  UPPER_HUM_ARCHAEO = 'UPPER_HUM_ARCHAEO',
  UPPER_HUM_PSY = 'UPPER_HUM_PSY',
  UPPER_HUM_EDU = 'UPPER_HUM_EDU',
  UPPER_SOC_CIVIL = 'UPPER_SOC_CIVIL',
  UPPER_SOC_PUBLIC = 'UPPER_SOC_PUBLIC',
  UPPER_SOC_MICRO = 'UPPER_SOC_MICRO',
  UPPER_SOC_MACRO = 'UPPER_SOC_MACRO',
  UPPER_SOC_BUS = 'UPPER_SOC_BUS',
  UPPER_SOC_SOCIO = 'UPPER_SOC_SOCIO',
  UPPER_STEM_CALC = 'UPPER_STEM_CALC',
  UPPER_STEM_MATRIX = 'UPPER_STEM_MATRIX',
  UPPER_STEM_STAT = 'UPPER_STEM_STAT',
  UPPER_STEM_MECH = 'UPPER_STEM_MECH',
  UPPER_STEM_CHEM = 'UPPER_STEM_CHEM',
  UPPER_STEM_EARTH = 'UPPER_STEM_EARTH',
  UPPER_TECH_CIRCUIT = 'UPPER_TECH_CIRCUIT',
  UPPER_TECH_SOLID = 'UPPER_TECH_SOLID',
  UPPER_TECH_BUILD = 'UPPER_TECH_BUILD',
  UPPER_TECH_CONTROL = 'UPPER_TECH_CONTROL',
  UPPER_TECH_DATA = 'UPPER_TECH_DATA',
  UPPER_TECH_DB = 'UPPER_TECH_DB',
  UPPER_TECH_AI = 'UPPER_TECH_AI',
  UPPER_MED_ANATOMY = 'UPPER_MED_ANATOMY',
  UPPER_MED_DENT = 'UPPER_MED_DENT',
  UPPER_MED_PHARM = 'UPPER_MED_PHARM',
  UPPER_MED_EPID = 'UPPER_MED_EPID',
  UPPER_MED_REHAB = 'UPPER_MED_REHAB',
  UPPER_MED_NUTRI = 'UPPER_MED_NUTRI',
  UPPER_ENV_SOIL = 'UPPER_ENV_SOIL',
  UPPER_ENV_ANIMAL = 'UPPER_ENV_ANIMAL',
  UPPER_ENV_ECO = 'UPPER_ENV_ECO',
  UPPER_ENV_CLIMATE = 'UPPER_ENV_CLIMATE',
  UPPER_GLOBAL_FRENCH = 'UPPER_GLOBAL_FRENCH',
  UPPER_GLOBAL_GERMAN = 'UPPER_GLOBAL_GERMAN',
  UPPER_GLOBAL_CHINESE = 'UPPER_GLOBAL_CHINESE',
  UPPER_GLOBAL_KOREAN = 'UPPER_GLOBAL_KOREAN',
  UPPER_GLOBAL_SPANISH = 'UPPER_GLOBAL_SPANISH',
  UPPER_GLOBAL_ITALIAN = 'UPPER_GLOBAL_ITALIAN',
  UPPER_GLOBAL_RUSSIAN = 'UPPER_GLOBAL_RUSSIAN',
  UPPER_GLOBAL_PORTUGUESE = 'UPPER_GLOBAL_PORTUGUESE',
  UPPER_MODERN_RHETORIC = 'UPPER_MODERN_RHETORIC',
  UPPER_MODERN_WRITING = 'UPPER_MODERN_WRITING',
  UPPER_CLASSICS_POEM = 'UPPER_CLASSICS_POEM',
  UPPER_CLASSICS_KANBUN = 'UPPER_CLASSICS_KANBUN',
  UPPER_INFORMATION_DESIGN = 'UPPER_INFORMATION_DESIGN',
  UPPER_INFORMATION_SYSTEM = 'UPPER_INFORMATION_SYSTEM',
  UPPER_SOCIETY_JHIST = 'UPPER_SOCIETY_JHIST',
  UPPER_SOCIETY_WHIST = 'UPPER_SOCIETY_WHIST',
  UPPER_MATH_LIMIT = 'UPPER_MATH_LIMIT',
  UPPER_MATH_SETS = 'UPPER_MATH_SETS',
  UPPER_MATH_PLANE = 'UPPER_MATH_PLANE',
  UPPER_SCIENCE_CELL = 'UPPER_SCIENCE_CELL',
  UPPER_SCIENCE_MEDICAL = 'UPPER_SCIENCE_MEDICAL',
  UPPER_SCIENCE_ENGINEERING = 'UPPER_SCIENCE_ENGINEERING',
  UPPER_SOCIETY_LAW_RIGHTS = 'UPPER_SOCIETY_LAW_RIGHTS',
  UPPER_SOCIETY_ECONOMICS_ADV = 'UPPER_SOCIETY_ECONOMICS_ADV',
  UPPER_SOCIETY_INTL_RELATIONS = 'UPPER_SOCIETY_INTL_RELATIONS',
  UPPER_SOCIETY_REGIONAL_STUDIES = 'UPPER_SOCIETY_REGIONAL_STUDIES',
  UPPER_SOCIETY_CURRENT_AFFAIRS = 'UPPER_SOCIETY_CURRENT_AFFAIRS',
  UPPER_ESSAY_DEBATE = 'UPPER_ESSAY_DEBATE',
  UPPER_ESSAY_DESIGN_THINKING = 'UPPER_ESSAY_DESIGN_THINKING',
  UPPER_ESSAY_MEDIA_LITERACY = 'UPPER_ESSAY_MEDIA_LITERACY',
  UPPER_ESSAY_ACADEMIC_WORDS = 'UPPER_ESSAY_ACADEMIC_WORDS',
  UPPER_ESSAY_INTERVIEW_FIELD = 'UPPER_ESSAY_INTERVIEW_FIELD',
  UPPER_PRACTICAL_COOK_NUTRITION = 'UPPER_PRACTICAL_COOK_NUTRITION',
  UPPER_PRACTICAL_COMMUNICATION = 'UPPER_PRACTICAL_COMMUNICATION',
  UPPER_PRACTICAL_DIGITAL_PRODUCTIVITY = 'UPPER_PRACTICAL_DIGITAL_PRODUCTIVITY',
  UPPER_PRACTICAL_CHILD_WELFARE = 'UPPER_PRACTICAL_CHILD_WELFARE',
  UPPER_PRACTICAL_ENTREPRENEURSHIP = 'UPPER_PRACTICAL_ENTREPRENEURSHIP',
  UPPER_MATH_DERIVATIVE_APP = 'UPPER_MATH_DERIVATIVE_APP',
  UPPER_MATH_INTEGRAL_APP = 'UPPER_MATH_INTEGRAL_APP',
  UPPER_MATH_PROOF_ADV = 'UPPER_MATH_PROOF_ADV',
  UPPER_MATH_FUNCTION_MIX = 'UPPER_MATH_FUNCTION_MIX',
  UPPER_MATH_DATA_SCIENCE = 'UPPER_MATH_DATA_SCIENCE',
  UPPER_SCIENCE_ATOMIC_QUANTUM = 'UPPER_SCIENCE_ATOMIC_QUANTUM',
  UPPER_SCIENCE_MATERIALS = 'UPPER_SCIENCE_MATERIALS',
  UPPER_SCIENCE_FOOD = 'UPPER_SCIENCE_FOOD',
  UPPER_SCIENCE_OCEAN = 'UPPER_SCIENCE_OCEAN',
  UPPER_SCIENCE_DISASTER = 'UPPER_SCIENCE_DISASTER',
  UPPER_SOCIETY_WORLD_GEO_ADV = 'UPPER_SOCIETY_WORLD_GEO_ADV',
  UPPER_SOCIETY_JAPAN_POLITICS = 'UPPER_SOCIETY_JAPAN_POLITICS',
  UPPER_SOCIETY_LOCAL_GOV = 'UPPER_SOCIETY_LOCAL_GOV',
  UPPER_SOCIETY_MEDIA_SOCIAL = 'UPPER_SOCIETY_MEDIA_SOCIAL',
  UPPER_SOCIETY_ENV_POLICY = 'UPPER_SOCIETY_ENV_POLICY',
  UPPER_ESSAY_LOGIC_PUZZLE = 'UPPER_ESSAY_LOGIC_PUZZLE',
  UPPER_ESSAY_BOOK_READING = 'UPPER_ESSAY_BOOK_READING',
  UPPER_ESSAY_SUMMARY = 'UPPER_ESSAY_SUMMARY',
  UPPER_ESSAY_COMPARATIVE_CULTURE = 'UPPER_ESSAY_COMPARATIVE_CULTURE',
  UPPER_ESSAY_PROJECT_MANAGEMENT = 'UPPER_ESSAY_PROJECT_MANAGEMENT',
  UPPER_PRACTICAL_BUDGET_ADV = 'UPPER_PRACTICAL_BUDGET_ADV',
  UPPER_PRACTICAL_INVESTMENT = 'UPPER_PRACTICAL_INVESTMENT',
  UPPER_PRACTICAL_TRAVEL_TRANSPORT = 'UPPER_PRACTICAL_TRAVEL_TRANSPORT',
  UPPER_PRACTICAL_CEREMONY_MANNERS = 'UPPER_PRACTICAL_CEREMONY_MANNERS',
  UPPER_PRACTICAL_CARE_NURSING = 'UPPER_PRACTICAL_CARE_NURSING',
  UPPER_MATH_LINEAR_ALGEBRA = 'UPPER_MATH_LINEAR_ALGEBRA',
  UPPER_MATH_ANALYTIC_GEOMETRY = 'UPPER_MATH_ANALYTIC_GEOMETRY',
  UPPER_MATH_OPTIMIZATION = 'UPPER_MATH_OPTIMIZATION',
  UPPER_MATH_DISCRETE = 'UPPER_MATH_DISCRETE',
  UPPER_MATH_FINANCE = 'UPPER_MATH_FINANCE',
  UPPER_SCIENCE_THERMODYNAMICS = 'UPPER_SCIENCE_THERMODYNAMICS',
  UPPER_SCIENCE_WAVES_OPTICS = 'UPPER_SCIENCE_WAVES_OPTICS',
  UPPER_SCIENCE_INORGANIC = 'UPPER_SCIENCE_INORGANIC',
  UPPER_SCIENCE_ECOLOGY_ADV = 'UPPER_SCIENCE_ECOLOGY_ADV',
  UPPER_SCIENCE_GEO_WEATHER = 'UPPER_SCIENCE_GEO_WEATHER',
  UPPER_SOCIETY_ANCIENT_WORLD = 'UPPER_SOCIETY_ANCIENT_WORLD',
  UPPER_SOCIETY_MEDIEVAL_WORLD = 'UPPER_SOCIETY_MEDIEVAL_WORLD',
  UPPER_SOCIETY_CULTURE_HISTORY = 'UPPER_SOCIETY_CULTURE_HISTORY',
  UPPER_SOCIETY_POLITICAL_THOUGHT = 'UPPER_SOCIETY_POLITICAL_THOUGHT',
  UPPER_SOCIETY_JAPAN_GEOGRAPHY = 'UPPER_SOCIETY_JAPAN_GEOGRAPHY',
  UPPER_ESSAY_CREATIVE_WRITING = 'UPPER_ESSAY_CREATIVE_WRITING',
  UPPER_ESSAY_POLICY_PROPOSAL = 'UPPER_ESSAY_POLICY_PROPOSAL',
  UPPER_ESSAY_SOURCE_CRITIQUE = 'UPPER_ESSAY_SOURCE_CRITIQUE',
  UPPER_ESSAY_CAREER_ADMISSION = 'UPPER_ESSAY_CAREER_ADMISSION',
  UPPER_ESSAY_STATEMENT_LOGIC = 'UPPER_ESSAY_STATEMENT_LOGIC',
  UPPER_PRACTICAL_TIME_MANAGEMENT = 'UPPER_PRACTICAL_TIME_MANAGEMENT',
  UPPER_PRACTICAL_EMERGENCY_FIRSTAID = 'UPPER_PRACTICAL_EMERGENCY_FIRSTAID',
  UPPER_PRACTICAL_CONSUMER_TROUBLE = 'UPPER_PRACTICAL_CONSUMER_TROUBLE',
  UPPER_PRACTICAL_PUBLIC_SERVICES = 'UPPER_PRACTICAL_PUBLIC_SERVICES',
  UPPER_PRACTICAL_RELATIONSHIP = 'UPPER_PRACTICAL_RELATIONSHIP',
  // 英語
  ENGLISH_ES = 'ENGLISH_ES',
  ENGLISH_J1 = 'ENGLISH_J1', ENGLISH_J2 = 'ENGLISH_J2', ENGLISH_J3 = 'ENGLISH_J3',
  ENGLISH_MIXED = 'ENGLISH_MIXED',
  ENGLISH_CONV_1 = 'ENGLISH_CONV_1', ENGLISH_CONV_2 = 'ENGLISH_CONV_2', ENGLISH_CONV_3 = 'ENGLISH_CONV_3',
  ENGLISH_CONV_4 = 'ENGLISH_CONV_4', ENGLISH_CONV_5 = 'ENGLISH_CONV_5',
  ENGLISH_G3_1 = 'ENGLISH_G3_1',
  ENGLISH_G4_1 = 'ENGLISH_G4_1',
  ENGLISH_G5_1 = 'ENGLISH_G5_1',
  ENGLISH_G6_1 = 'ENGLISH_G6_1',
  ENGLISH_G7_1 = 'ENGLISH_G7_1',
  ENGLISH_G8_1 = 'ENGLISH_G8_1',
  ENGLISH_G9_1 = 'ENGLISH_G9_1',
  NATIVE_ELA_G1 = 'NATIVE_ELA_G1',
  NATIVE_ELA_G2 = 'NATIVE_ELA_G2',
  NATIVE_ELA_G3 = 'NATIVE_ELA_G3',
  NATIVE_MATH_G1 = 'NATIVE_MATH_G1',
  NATIVE_MATH_G2 = 'NATIVE_MATH_G2',
  NATIVE_MATH_G3 = 'NATIVE_MATH_G3',
  NATIVE_SCIENCE_G1 = 'NATIVE_SCIENCE_G1',
  NATIVE_SCIENCE_G2 = 'NATIVE_SCIENCE_G2',
  NATIVE_SCIENCE_G3 = 'NATIVE_SCIENCE_G3',
  NATIVE_SOCIAL_G1 = 'NATIVE_SOCIAL_G1',
  NATIVE_SOCIAL_G2 = 'NATIVE_SOCIAL_G2',
  NATIVE_SOCIAL_G3 = 'NATIVE_SOCIAL_G3',
  NATIVE_JAPANESE_G1 = 'NATIVE_JAPANESE_G1',
  NATIVE_JAPANESE_G2 = 'NATIVE_JAPANESE_G2',
  NATIVE_JAPANESE_G3 = 'NATIVE_JAPANESE_G3',

  // 生活 (小1-2)
  LIFE_1_1 = 'LIFE_1_1', LIFE_1_2 = 'LIFE_1_2', LIFE_1_3 = 'LIFE_1_3',
  LIFE_2_1 = 'LIFE_2_1', LIFE_2_2 = 'LIFE_2_2', LIFE_2_3 = 'LIFE_2_3',

  // 理科 (小3-6)
  SCIENCE_3_1 = 'SCIENCE_3_1', SCIENCE_3_2 = 'SCIENCE_3_2', SCIENCE_3_3 = 'SCIENCE_3_3',
  SCIENCE_4_1 = 'SCIENCE_4_1', SCIENCE_4_2 = 'SCIENCE_4_2', SCIENCE_4_3 = 'SCIENCE_4_3',
  SCIENCE_5_1 = 'SCIENCE_5_1', SCIENCE_5_2 = 'SCIENCE_5_2', SCIENCE_5_3 = 'SCIENCE_5_3',
  SCIENCE_6_1 = 'SCIENCE_6_1', SCIENCE_6_2 = 'SCIENCE_6_2', SCIENCE_6_3 = 'SCIENCE_6_3',

  // 理科 (中1-3)
  SCIENCE_7_1 = 'SCIENCE_7_1', SCIENCE_7_2 = 'SCIENCE_7_2', SCIENCE_7_3 = 'SCIENCE_7_3',
  SCIENCE_8_1 = 'SCIENCE_8_1', SCIENCE_8_2 = 'SCIENCE_8_2', SCIENCE_8_3 = 'SCIENCE_8_3',
  SCIENCE_9_1 = 'SCIENCE_9_1', SCIENCE_9_2 = 'SCIENCE_9_2', SCIENCE_9_3 = 'SCIENCE_9_3',

  // 社会 (小3-6)
  SOCIAL_3_1 = 'SOCIAL_3_1', SOCIAL_3_2 = 'SOCIAL_3_2', SOCIAL_3_3 = 'SOCIAL_3_3',
  SOCIAL_4_1 = 'SOCIAL_4_1', SOCIAL_4_2 = 'SOCIAL_4_2', SOCIAL_4_3 = 'SOCIAL_4_3',
  SOCIAL_5_1 = 'SOCIAL_5_1', SOCIAL_5_2 = 'SOCIAL_5_2', SOCIAL_5_3 = 'SOCIAL_5_3',
  SOCIAL_6_1 = 'SOCIAL_6_1', SOCIAL_6_2 = 'SOCIAL_6_2', SOCIAL_6_3 = 'SOCIAL_6_3',

  // 社会 (中1-3)
  SOCIAL_7_1 = 'SOCIAL_7_1', SOCIAL_7_2 = 'SOCIAL_7_2', SOCIAL_7_3 = 'SOCIAL_7_3',
  SOCIAL_8_1 = 'SOCIAL_8_1', SOCIAL_8_2 = 'SOCIAL_8_2', SOCIAL_8_3 = 'SOCIAL_8_3',
  SOCIAL_9_1 = 'SOCIAL_9_1', SOCIAL_9_2 = 'SOCIAL_9_2', SOCIAL_9_3 = 'SOCIAL_9_3',

  // 地理・歴史・公民 (中1-3) - Legacy/Generic
  GEOGRAPHY_1 = 'GEOGRAPHY_1', GEOGRAPHY_2 = 'GEOGRAPHY_2', GEOGRAPHY_3 = 'GEOGRAPHY_3',
  HISTORY_1 = 'HISTORY_1', HISTORY_2 = 'HISTORY_2', HISTORY_3 = 'HISTORY_3',
  CIVICS_1 = 'CIVICS_1', CIVICS_2 = 'CIVICS_2', CIVICS_3 = 'CIVICS_3',

  // 地図・都道府県
  MAP_SYMBOLS = 'MAP_SYMBOLS',
  PREFECTURES = 'PREFECTURES',
  PREF_CAPITALS = 'PREF_CAPITALS',
  PREF_HOKKAIDO = 'PREF_HOKKAIDO',
  PREF_AOMORI = 'PREF_AOMORI',
  PREF_IWATE = 'PREF_IWATE',
  PREF_MIYAGI = 'PREF_MIYAGI',
  PREF_AKITA = 'PREF_AKITA',
  PREF_YAMAGATA = 'PREF_YAMAGATA',
  PREF_FUKUSHIMA = 'PREF_FUKUSHIMA',
  PREF_IBARAKI = 'PREF_IBARAKI',
  PREF_TOCHIGI = 'PREF_TOCHIGI',
  PREF_GUNMA = 'PREF_GUNMA',
  PREF_SAITAMA = 'PREF_SAITAMA',
  PREF_CHIBA = 'PREF_CHIBA',
  PREF_TOKYO = 'PREF_TOKYO',
  PREF_KANAGAWA = 'PREF_KANAGAWA',
  PREF_NIIGATA = 'PREF_NIIGATA',
  PREF_TOYAMA = 'PREF_TOYAMA',
  PREF_ISHIKAWA = 'PREF_ISHIKAWA',
  PREF_FUKUI = 'PREF_FUKUI',
  PREF_YAMANASHI = 'PREF_YAMANASHI',
  PREF_NAGANO = 'PREF_NAGANO',
  PREF_GIFU = 'PREF_GIFU',
  PREF_SHIZUOKA = 'PREF_SHIZUOKA',
  PREF_AICHI = 'PREF_AICHI',
  PREF_MIE = 'PREF_MIE',
  PREF_SHIGA = 'PREF_SHIGA',
  PREF_KYOTO = 'PREF_KYOTO',
  PREF_OSAKA = 'PREF_OSAKA',
  PREF_HYOGO = 'PREF_HYOGO',
  PREF_NARA = 'PREF_NARA',
  PREF_WAKAYAMA = 'PREF_WAKAYAMA',
  PREF_TOTTORI = 'PREF_TOTTORI',
  PREF_SHIMANE = 'PREF_SHIMANE',
  PREF_OKAYAMA = 'PREF_OKAYAMA',
  PREF_HIROSHIMA = 'PREF_HIROSHIMA',
  PREF_YAMAGUCHI = 'PREF_YAMAGUCHI',
  PREF_TOKUSHIMA = 'PREF_TOKUSHIMA',
  PREF_KAGAWA = 'PREF_KAGAWA',
  PREF_EHIME = 'PREF_EHIME',
  PREF_KOCHI = 'PREF_KOCHI',
  PREF_FUKUOKA = 'PREF_FUKUOKA',
  PREF_SAGA = 'PREF_SAGA',
  PREF_NAGASAKI = 'PREF_NAGASAKI',
  PREF_KUMAMOTO = 'PREF_KUMAMOTO',
  PREF_OITA = 'PREF_OITA',
  PREF_MIYAZAKI = 'PREF_MIYAZAKI',
  PREF_KAGOSHIMA = 'PREF_KAGOSHIMA',
  PREF_OKINAWA = 'PREF_OKINAWA',

  // ICT・情報
  IT_WINDOWS = 'IT_WINDOWS',
  IT_IPAD = 'IT_IPAD',
  IT_CHROMEBOOK = 'IT_CHROMEBOOK',
  IT_INTERNET = 'IT_INTERNET',
  IT_LITERACY = 'IT_LITERACY',
  IT_PROGRAMMING = 'IT_PROGRAMMING',
  IT_SECURITY = 'IT_SECURITY'
}

export type LanguageMode = 'JAPANESE' | 'HIRAGANA' | 'ENGLISH';
export type AnswerMode = 'CHOICE' | 'INPUT' | 'WRITING';

export enum NodeType {
  COMBAT = 'COMBAT',
  ELITE = 'ELITE',
  REST = 'REST',
  SHOP = 'SHOP',
  EVENT = 'EVENT',
  BOSS = 'BOSS',
  START = 'START',
  TREASURE = 'TREASURE'
}

export interface MapNode {
  id: string;
  x: number;
  y: number;
  type: NodeType;
  nextNodes: string[];
  completed: boolean;
  /** Populated only by an endless chapter map; identifies the current chapter. */
  endlessChapter?: number;
  endlessBossId?: string;
}

export interface SelectionState {
  active: boolean;
  type: 'DISCARD' | 'COPY' | 'EXHAUST';
  amount: number;
  originCardId?: string;
  copyTargetTypes?: CardType[];
  copyTargetMinCost?: number;
  copyTargetFallbackToAny?: boolean;
  copiesPerSelection?: number;
  copiedCardCost?: number;
  copyThenDiscardAmount?: number;
  copySelfVulnerableOnResolve?: number;
}

export interface AssignmentUnit {
  id: string;
  name: string;
  modes: string[];
  targetCorrect: number;
  answerMode?: AnswerMode;
  filterSchemaVersion?: number;
  filters?: AssignmentRangeFilter | null;
  filterLabel?: string;
}

export interface AssignmentRangeFilter {
  kind: string;
  values: string[];
}

export interface AssignmentCustomProblem {
  id: string;
  question: string;
  answer: string;
  options: string[];
  timeLimitSeconds?: number | null;
}

export interface AssignmentPayload {
  id: string;
  title: string;
  units: AssignmentUnit[];
  customProblems: AssignmentCustomProblem[];
  customTargetCorrect?: number;
  dueAt: string;
  requirementType?: 'optional' | 'required';
  enforcementLevel?: 'optional' | 'required' | 'launch_lock';
  gameMode: 'FREE' | 'CHALLENGE_ONLY';
  answerMode: AnswerMode;
  createdAt: string;
  managementPortal?: {
    version: number;
    unitId: string;
    subject?: string;
    description?: string;
    rewardEnabled?: boolean;
    requirementType?: 'optional' | 'required';
    enforcementLevel?: 'optional' | 'required' | 'launch_lock';
    sourceGroupId?: string;
    sourceGroupName?: string;
  };
}

export interface AssignmentAnswerRecord {
  pointReceipt?: string;
  assignmentId?: string;
  mode: string;
  subjectId?: string;
  attributeId?: string;
  cardType?: CardType;
  unitName?: string;
  problemId?: string;
  problemKey?: string;
  question?: string;
  correctAnswer?: string;
  selectedAnswer?: string;
  isRetry?: boolean;
  retryOfProblemKey?: string;
  correct: boolean;
  answeredAt: string;
  elapsedMs: number;
}

export interface AssignmentReviewProblem {
  mode: string;
  problemId?: string;
  problemKey: string;
  question: string;
  correctAnswer: string;
  options?: string[];
  unitName?: string;
}

export interface AssignmentAnswerResult {
  pointReceipt?: string;
  mode: string;
  /** Stable learning subject identifier used by scoped endless rewards. */
  subjectId?: string;
  /** Optional magic/card metadata; absent values never satisfy attribute/type triggers. */
  attributeId?: string;
  cardType?: CardType;
  correct: boolean;
  elapsedMs: number;
  problemId?: string;
  problemKey?: string;
  question?: string;
  correctAnswer?: string;
  selectedAnswer?: string;
  isRetry?: boolean;
  retryOfProblemKey?: string;
}

export interface StudentProfile {
  grade: string;
  className: string;
  number: string;
  name: string;
  schoolYear?: number;
  dailyAssignmentLanguageMode?: Extract<LanguageMode, 'JAPANESE' | 'ENGLISH'>;
}

export type RaceTrickEffectId =
  | 'LATE_DAMAGE'
  | 'RETEST_DAMAGE'
  | 'WALLET_SWAP'
  | 'GOLD_SIPHON'
  | 'SHOP_MARKUP'
  | 'PAPER_STORM'
  | 'CHALK_DUST'
  | 'DESK_SHAKE'
  | 'UPSIDE_DOWN_NOTES'
  | 'SLEEPY_VIGNETTE'
  | 'SLOW_BELL'
  | 'SCORE_MIST'
  | 'FAKE_SIGNBOARD'
  | 'DETENTION_TAX'
  | 'SLEEP_GLASSES'
  | 'BLACKBOARD_SMOKE'
  | 'POP_QUIZ_HURRY'
  | 'PRINT_AVALANCHE'
  | 'SHOE_LACE'
  | 'FORGOTTEN_HOMEWORK';

export type CoopSupportEffectId =
  | 'ALLY_HEAL'
  | 'ALLY_BLOCK'
  | 'ALLY_NEXT_ENERGY'
  | 'ALLY_DRAW'
  | 'ALLY_ATTACK_BOOST'
  | 'ALLY_BUFFER'
  | 'TEAM_CLEANSE'
  | 'TEAM_HEAL'
  | 'REVIVE_BANDAGE'
  | 'REVIVE_NURSE';

export interface RaceTrickCard {
  id: string;
  effectId: RaceTrickEffectId;
  name: string;
  description: string;
  rarity: 'COMMON' | 'UNCOMMON' | 'RARE';
}

export interface CoopSupportCard {
  id: string;
  effectId: CoopSupportEffectId;
  name: string;
  description: string;
  rarity: 'COMMON' | 'UNCOMMON' | 'RARE';
}

export interface RewardItem {
  type: 'CARD' | 'RELIC' | 'GOLD' | 'POTION' | 'RACE_TRICK' | 'COOP_SUPPORT' | 'ENDLESS_REWARD';
  value?: any;
  id: string;
}

export interface CoopTreasurePool {
  id: string;
  rewards: RewardItem[];
  claimedByPeerId?: string | null;
  claimedByName?: string | null;
}

export interface RankingEntry {
  id: string;
  playerName: string;
  characterName: string;
  score: number;
  act: number;
  floor: number;
  victory: boolean;
  date: number;
  challengeMode?: string;
  teamPublicCodes?: string[];
}

export type PokerSuit = 'SPADE' | 'HEART' | 'DIAMOND' | 'CLUB';
export type PokerRank = 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14;

export interface PokerCard {
  id: string;
  suit: PokerSuit;
  rank: PokerRank;
  isSelected: boolean;
  bonusChips: number;
  multMultiplier: number;
  enhancement?: 'BONUS' | 'MULT' | 'WILD' | 'STONE' | 'GLASS' | 'GOLD' | 'STEEL' | 'ECHO' | 'EMBER' | 'PRISM' | 'INK' | 'LUCKY' | 'ANCHOR';
  edition?: 'FOIL' | 'HOLOGRAPHIC' | 'POLYCHROME';
}

export interface PokerHandResult {
  name: string;
  baseChips: number;
  baseMult: number;
  level: number;
}

export interface PokerScoringContext {
  chips: number;
  mult: number;
  handType: string;
  cards: PokerCard[];
  handCards: PokerCard[];
  playedCards?: PokerCard[];
  handsPlayed: number;
  handsRemaining: number;
  discardsUsed: number;
  discardsRemaining: number;
  consumablesCount: number;
  moneyDelta: number;
  deckState: PokerCard[];
  money: number;
  persistentCounters: Record<string, number>;
}

export interface PokerSupporter {
  id: string;
  name: string;
  description: string;
  rarity: 'COMMON' | 'UNCOMMON' | 'RARE' | 'LEGENDARY';
  price: number;
  effect: (ctx: PokerScoringContext) => void;
  getDynamicDescription?: (state: PokerRunState) => string;
  icon: string;
  triggerOn?: 'HAND_PLAYED' | 'DISCARD' | 'HELD_IN_HAND' | 'PASSIVE';
  edition?: 'FOIL' | 'HOLOGRAPHIC' | 'POLYCHROME';
}

export interface PokerConsumable {
  id: string;
  type: 'TAROT' | 'PLANET' | 'SPECTRAL';
  name: string;
  description: string;
  price: number;
  icon: string;
}

export interface PokerPack {
  id: string;
  name: string;
  description: string;
  price: number;
  type: 'STANDARD' | 'BUFF' | 'SUPPORTER' | 'SPECTRAL';
  size: number;
  choose: number;
  icon: string;
}

export interface PokerVoucher {
  id: string;
  name: string;
  description: string;
  price: number;
  icon: string;
}

export interface PokerBlind {
  name: string;
  rivalId?: string;
  rivalName?: string;
  scoreGoal: number;
  rewardMoney: number;
  bossAbility?: string;
  description?: string;
}

export interface PokerRunState {
  /** Opt-in after completing the eight-round campaign. Missing in legacy saves. */
  rivalTraitsEnabled?: boolean;
  runId?: string;
  protagonistId?: string;
  bestHandScore?: number;
  openPack?: { packId: string; content: (PokerCard | PokerSupporter | PokerConsumable)[] };
  phase?: PokerPhase;
  deck: PokerCard[];
  money: number;
  ante: number;
  blindIndex: number;
  currentBlind: PokerBlind;
  supporters: PokerSupporter[];
  consumables: PokerConsumable[];
  handLevels: Record<string, number>;
  vouchers: string[];
  isEndless?: boolean;
  persistentCounters: Record<string, number>;
  handSizeModifier: number;
  currentScore: number;
  handsRemaining: number;
  discardsRemaining: number;
  hand: PokerCard[];
  discardPile: PokerCard[];
  lastHandTypePlayed?: string;
  shopInventory: (PokerSupporter | PokerConsumable | PokerPack)[];
  shopVoucher: PokerVoucher | null;
  voucherRestockedAnte: number;
}

export type PokerPhase = 'BLIND_SELECT' | 'PLAY' | 'SHOP' | 'PACK_OPEN' | 'GAME_OVER' | 'VICTORY_WAIT' | 'VICTORY' | 'MATH';

export interface PokerScoreEntry {
  id: string;
  date: number;
  ante: number;
  money: number;
  bestHandScore: number;
}

export interface SurvivorScoreEntry {
  id: string;
  date: number;
  score: number;
  timeSurvived: number;
  levelReached: number;
  weapons: string[];
}

export interface DungeonScoreEntry {
  id: string;
  date: number;
  floor: number;
  level: number;
  score: number;
  reason: string;
}

export interface KochoScoreEntry {
  heroId?: 'original' | 'rebel' | 'akari';
  id: string;
  date: number;
  stage: number;
  victory: boolean;
  turns: number;
  difficultyLevel?: number;
  isEndless?: boolean;
  endlessFloor?: number;
  endlessKills?: number;
  endlessScore?: number;
}

export interface PaperPlaneScoreEntry {
  id: string;
  date: number;
  stage: number;
  rank: number;
  score: number;
}

export interface GoHomeScoreEntry {
  id: string;
  date: number;
  score: number;
  level: number;
  distance: number;
}

export interface ParryState {
  active: boolean;
  enemyId: string | null;
  success: boolean;
  windowStartedAt?: number;
  windowMs?: number;
  result?: 'perfect' | 'good' | 'miss';
}

export type AttackEffectKey = 'slash' | 'impact' | 'projectile' | 'fire' | 'lightning' | 'poison' | 'shockwave' | 'multihit' | 'drain' | 'finisher' | 'laser' | 'soundwave' | 'wind' | 'plant' | 'graduation' | 'explosion' | 'critical' | 'flash';
export type StatusEffectKey = 'block' | 'heal' | 'buff' | 'strength' | 'debuff' | 'weak' | 'vulnerable' | 'poison';

export type VFXType = 'SLASH' | 'BLOCK' | 'BUFF' | 'DEBUFF' | 'HEAL' | 'FIRE' | 'EXPLOSION' | 'LIGHTNING' | 'CRITICAL' | 'SHOCKWAVE' | 'FLASH' | 'ATTACK_SPRITE';

export interface VisualEffectInstance {
  id: string;
  type: VFXType;
  targetId: string;
  ownerPeerId?: string;
  /** 画面全体の揺れを発生させるか。未指定は従来どおり発生させる。 */
  screenShake?: boolean;
  x?: number;
  y?: number;
  delay?: number;
  rotation?: number;
  attackEffectKey?: AttackEffectKey;
  attackEffectFrame?: number;
  statusEffectKey?: StatusEffectKey;
}

export interface GameState {
  /** Live RPG scenes never overwrite the main adventure save. */
  rpgOnline?: boolean;
  screen: GameScreen;
  mode: GameMode;
  visualTheme?: 'elementary' | 'high-school' | 'magic';
  modePool?: string[];
  answerMode?: AnswerMode;
  difficultyLevel?: number;
  shopRemoveCount?: number;
  challengeMode?: string;
  typingLessonId?: string;
  act: number;
  floor: number;
  turn: number;
  map: MapNode[];
  currentMapNodeId: string | null;
  player: Player;
  enemies: Enemy[];
  selectedEnemyId: string | null;
  narrativeLog: string[];
  combatLog: string[];
  rewards: RewardItem[];
  selectionState: SelectionState;
  isEndless?: boolean;
  /** The current endless chapter (0 before the first node, 1+ after true endless begins). */
  endlessFloor?: number;
  /** True after the 50-chapter clear screen when the player chooses to continue. */
  endlessTrueMode?: boolean;
  /** Boss/reward state is kept in the save payload so a reload cannot double-claim. */
  endlessBossId?: string;
  endlessRewardIds?: string[];
  endlessRunRewards?: Array<{ id: string; name: string; floor: number; scope: 'RUN' | 'PERMANENT' | 'RECORD' }>;
  endlessRewardPending?: boolean;
  /** One reroll is available while a boss reward choice is still pending. */
  endlessRewardRerollUsed?: boolean;
  /** Per-boss gimmick records, retained after returning to the map. */
  endlessGimmickProgress?: Record<string, EndlessGimmickProgress>;
  /** Phase reached by the active endless boss, retained while its post-battle learning screen is open. */
  endlessBossPhase?: number;
  pokerState?: PokerRunState;
  codexOptions?: Card[];
  parryState?: ParryState;
  activeEffects: VisualEffectInstance[];
  currentStoryIndex?: number;
  actStats?: ActStats;
  currentEventTitle?: string;
  eventLearningPending?: MagicEndlessEventLearningPending;
  craneGameContext?: 'TITLE' | 'EVENT';
  newlyUnlockedCardName?: string; // 追加: このアクトで解放されたカード
  coopBattleState?: CoopBattleState | null;
}

export interface CoopSharedState {
  screen: GameScreen;
  mode: GameMode;
  visualTheme?: 'elementary' | 'high-school' | 'magic';
  modePool?: string[];
  answerMode?: AnswerMode;
  difficultyLevel?: number;
  shopRemoveCount?: number;
  challengeMode?: string;
  typingLessonId?: string;
  act: number;
  floor: number;
  turn: number;
  map: MapNode[];
  currentMapNodeId: string | null;
  enemies: Enemy[];
  selectedEnemyId: string | null;
  narrativeLog: string[];
  combatLog: string[];
  selectionState: SelectionState;
  isEndless?: boolean;
  /** The current endless chapter (0 before the first node, 1+ after true endless begins). */
  endlessFloor?: number;
  /** True after the 50-chapter clear screen when the player chooses to continue. */
  endlessTrueMode?: boolean;
  /** Boss/reward state is kept in the save payload so a reload cannot double-claim. */
  endlessBossId?: string;
  endlessRewardIds?: string[];
  endlessRunRewards?: Array<{ id: string; name: string; floor: number; scope: 'RUN' | 'PERMANENT' | 'RECORD' }>;
  endlessRewardPending?: boolean;
  endlessRewardRerollUsed?: boolean;
  endlessGimmickProgress?: Record<string, EndlessGimmickProgress>;
  /** Phase reached by the active endless boss, retained while its post-battle learning screen is open. */
  endlessBossPhase?: number;
  parryState?: ParryState;
  activeEffects: VisualEffectInstance[];
  currentStoryIndex?: number;
  actStats?: ActStats;
  currentEventTitle?: string;
  eventLearningPending?: MagicEndlessEventLearningPending;
  newlyUnlockedCardName?: string;
  coopBattleState?: CoopBattleState | null;
}
