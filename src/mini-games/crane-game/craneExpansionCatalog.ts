/** Crane-only collectible prizes. Each item has original normal and held art. */
type Copy = { ja: string; hira: string; en: string };

export const CRANE_EXPANSION_CAPS = {
  heal: 6, block: 8, strength: 2, dexterity: 2, draw: 2,
  energy: 1, regen: 2, metallicize: 2, thorns: 2, artifact: 1,
} as const;

export type CraneExpansionStat = keyof typeof CRANE_EXPANSION_CAPS;
export type CraneExpansionGate = 'any' | 'regular' | 'elite' | 'boss' | 'eliteBoss' | 'low' | 'high';
type PrizeRow = readonly [id: string, ja: string, hira: string, en: string,
  turn: 1 | 2 | 3, stat: CraneExpansionStat, condition: CraneExpansionGate, amount: number];

export const CRANE_EXPANSION_ROWS = [
  ["dungeons2-celis", "セリスのぬいぐるみ", "セリスの ぬいぐるみ", "Celis Plush", 1, "block", "any", 3],
  ["dungeons2-flora", "フローラのぬいぐるみ", "フローラの ぬいぐるみ", "Flora Plush", 1, "heal", "any", 2],
  ["dungeons2-aurene", "オーレネのぬいぐるみ", "オーレネの ぬいぐるみ", "Aurene Plush", 2, "draw", "any", 1],
  ["dungeons2-ignis", "イグニスのぬいぐるみ", "イグニスの ぬいぐるみ", "Ignis Plush", 1, "strength", "any", 1],
  ["dungeons2-leon", "レオンのぬいぐるみ", "レオンの ぬいぐるみ", "Leon Plush", 1, "artifact", "boss", 1],
  ["dungeons2-orion", "オリオンのぬいぐるみ", "オリオンの ぬいぐるみ", "Orion Plush", 1, "draw", "any", 1],
  ["dungeons2-leif", "リーフのぬいぐるみ", "リーフの ぬいぐるみ", "Leif Plush", 1, "block", "low", 5],
  ["gakumon-layerbee", "カサネバチのぬいぐるみ", "カサネバチの ぬいぐるみ", "Layerbee Plush", 1, "thorns", "any", 1],
  ["gakumon-pendhorn", "フリコヅノのぬいぐるみ", "フリコヅノの ぬいぐるみ", "Pendhorn Plush", 2, "block", "any", 3],
  ["gakumon-tiltguard", "カタヨロイのぬいぐるみ", "カタヨロイの ぬいぐるみ", "Tiltguard Plush", 1, "metallicize", "any", 1],
  ["gakumon-caddis", "イシツヅリのぬいぐるみ", "イシツヅリの ぬいぐるみ", "Caddis Plush", 1, "block", "boss", 6],
  ["gakumon-reedveil", "ミオノスダレのぬいぐるみ", "ミオノスダレの ぬいぐるみ", "Reedveil Plush", 1, "dexterity", "any", 1],
  ["rescue-ship", "レスキュー艇の模型", "レスキューていの もけい", "Rescue Ship Model", 1, "energy", "eliteBoss", 1],
  ["rescue-drone", "レスキュードローンの模型", "レスキュードローンの もけい", "Rescue Drone Model", 2, "draw", "regular", 1],
  ["rescue-boss", "星雲ボスのソフビ", "せいうんボスの ソフビ", "Nebula Boss Figure", 1, "strength", "boss", 2],
  ["rescue-beacon", "星間ビーコンのチャーム", "せいかんビーコンの チャーム", "Star Beacon Charm", 1, "artifact", "elite", 1],
  ["rescue-shield", "星間シールドのワッペン", "せいかんシールドの ワッペン", "Star Shield Patch", 1, "block", "any", 3],
  ["rescue-medic", "宇宙救護バッグのチャーム", "うちゅうきゅうごバッグの チャーム", "Space Medic Bag Charm", 1, "heal", "low", 4],
  ["rescue-wing", "レスキュー翼のチャーム", "レスキューよくの チャーム", "Rescue Wing Charm", 2, "energy", "regular", 1],
  ["rescue-prism", "光のプリズム模型", "ひかりの プリズムもけい", "Light Prism Model", 1, "draw", "high", 1],
  ["rescue-scout", "観測ユニットの模型", "かんそくユニットの もけい", "Scout Module Model", 3, "draw", "any", 1],
  ["rescue-net", "宇宙ネットのチャーム", "うちゅうネットの チャーム", "Space Net Charm", 2, "block", "elite", 5],
  ["rescue-frost", "フロスト装置の模型", "フロストそうちの もけい", "Frost Module Model", 1, "metallicize", "boss", 2],
  ["rescue-twin", "ツインユニットの模型", "ツインユニットの もけい", "Twin Module Model", 2, "draw", "eliteBoss", 1],
  ["paper-hs-assassin", "紙飛行機の暗殺者ぬいぐるみ", "かみひこうきの あんさつしゃ ぬいぐるみ", "Paper Plane Assassin Plush", 1, "strength", "high", 1],
  ["paper-hs-bard", "紙飛行機の吟遊詩人ぬいぐるみ", "かみひこうきの ぎんゆうしじん ぬいぐるみ", "Paper Plane Bard Plush", 3, "draw", "eliteBoss", 1],
  ["paper-hs-chef", "紙飛行機の料理人ぬいぐるみ", "かみひこうきの りょうりにん ぬいぐるみ", "Paper Plane Chef Plush", 2, "heal", "any", 2],
  ["paper-hs-dodgeball", "紙飛行機のドッジ選手ぬいぐるみ", "かみひこうきの ドッジせんしゅ ぬいぐるみ", "Paper Plane Dodgeball Pilot Plush", 2, "block", "regular", 4],
  ["paper-hs-gardener", "紙飛行機の園芸家ぬいぐるみ", "かみひこうきの えんげいか ぬいぐるみ", "Paper Plane Gardener Plush", 1, "regen", "low", 1],
  ["paper-hs-librarian", "紙飛行機の司書ぬいぐるみ", "かみひこうきの ししょ ぬいぐるみ", "Paper Plane Librarian Plush", 1, "draw", "regular", 1],
  ["paper-hs-mage", "紙飛行機の魔法使いぬいぐるみ", "かみひこうきの まほうつかい ぬいぐるみ", "Paper Plane Mage Plush", 3, "energy", "any", 1],
  ["paper-hs-caretaker", "紙飛行機のお世話係ぬいぐるみ", "かみひこうきの おせわがかり ぬいぐるみ", "Paper Plane Caretaker Plush", 1, "heal", "regular", 3],
  ["paper-hs-warrior", "紙飛行機の剣士ぬいぐるみ", "かみひこうきの けんし ぬいぐるみ", "Paper Plane Warrior Plush", 1, "strength", "elite", 2],
  ["paper-magic-akari", "紙飛行機パイロットのあかり", "かみひこうきパイロットの あかり", "Akari Pilot Plush", 1, "energy", "high", 1],
  ["paper-magic-shizuku", "紙飛行機パイロットのしずく", "かみひこうきパイロットの しずく", "Shizuku Pilot Plush", 2, "heal", "low", 3],
  ["paper-magic-hiyori", "紙飛行機パイロットのひより", "かみひこうきパイロットの ひより", "Hiyori Pilot Plush", 2, "dexterity", "regular", 1],
  ["chronicle-abyss", "深淵の案内人ぬいぐるみ", "しんえんの あんないにん ぬいぐるみ", "Abyss Guide Plush", 1, "artifact", "low", 1],
  ["chronicle-archive", "書庫の案内人ぬいぐるみ", "しょこの あんないにん ぬいぐるみ", "Archive Guide Plush", 1, "draw", "boss", 2],
  ["chronicle-constellation", "星座の案内人ぬいぐるみ", "せいざの あんないにん ぬいぐるみ", "Constellation Guide Plush", 3, "energy", "eliteBoss", 1],
  ["chronicle-dragon", "竜の年代記の案内人", "りゅうの ねんだいきの あんないにん", "Dragon Chronicle Guide Plush", 2, "strength", "boss", 2],
  ["chronicle-foundry", "鋳造所の案内人ぬいぐるみ", "ちゅうぞうじょの あんないにん ぬいぐるみ", "Foundry Guide Plush", 2, "metallicize", "eliteBoss", 1],
  ["chronicle-glacier", "氷河の案内人ぬいぐるみ", "ひょうがの あんないにん ぬいぐるみ", "Glacier Guide Plush", 3, "block", "boss", 6],
  ["chronicle-mirror", "鏡の案内人ぬいぐるみ", "かがみの あんないにん ぬいぐるみ", "Mirror Guide Plush", 2, "artifact", "boss", 1],
  ["chronicle-puzzle", "謎解きの案内人ぬいぐるみ", "なぞときの あんないにん ぬいぐるみ", "Puzzle Guide Plush", 2, "draw", "low", 2],
  ["chronicle-storm", "嵐の案内人ぬいぐるみ", "あらしの あんないにん ぬいぐるみ", "Storm Guide Plush", 2, "energy", "elite", 1],
  ["chronicle-tidal", "潮汐の案内人ぬいぐるみ", "ちょうせきの あんないにん ぬいぐるみ", "Tidal Guide Plush", 3, "heal", "low", 4],
  ["chronicle-verdant", "緑の案内人ぬいぐるみ", "みどりの あんないにん ぬいぐるみ", "Verdant Guide Plush", 1, "regen", "regular", 1],
  ["chronicle-trap", "からくりの案内人ぬいぐるみ", "からくりの あんないにん ぬいぐるみ", "Trapwork Guide Plush", 2, "thorns", "elite", 2],
  ["gakumon-twinfin", "フタヒラのぬいぐるみ", "フタヒラの ぬいぐるみ", "Twinfin Plush", 2, "draw", "high", 1],
  ["gakumon-rootlet", "ネツナギのぬいぐるみ", "ネツナギの ぬいぐるみ", "Rootlet Plush", 1, "heal", "any", 1],
  ["gakumon-weaver", "カワオリバのぬいぐるみ", "カワオリバの ぬいぐるみ", "Weaver Plush", 3, "dexterity", "any", 1],
  ["gakumon-fanfoot", "オウギグツのぬいぐるみ", "オウギグツの ぬいぐるみ", "Fanfoot Plush", 1, "block", "regular", 3],
  ["gakumon-sledbug", "セオイムシのぬいぐるみ", "セオイムシの ぬいぐるみ", "Sledbug Plush", 2, "block", "low", 5],
  ["dungeon-bat", "洞窟コウモリぬいぐるみ", "どうくつコウモリ ぬいぐるみ", "Cave Bat Plush", 1, "thorns", "regular", 1],
  ["dungeon-floating", "浮遊魔物のぬいぐるみ", "ふゆうまものの ぬいぐるみ", "Floating Creature Plush", 3, "block", "any", 4],
  ["dungeon-mandrake", "マンドレイクのぬいぐるみ", "マンドレイクの ぬいぐるみ", "Mandrake Plush", 2, "regen", "low", 1],
  ["dungeon-mud", "泥の魔物ぬいぐるみ", "どろの まもの ぬいぐるみ", "Mud Creature Plush", 1, "metallicize", "regular", 1],
  ["dungeon-rice", "キノコの魔物のぬいぐるみ", "キノコの まものの ぬいぐるみ", "Mushroom Creature Plush", 2, "heal", "regular", 2],
  ["dungeon-swallow", "宝箱ミミックのぬいぐるみ", "たからばこミミックの ぬいぐるみ", "Treasure Chest Mimic Plush", 2, "dexterity", "any", 1],
  ["dungeon-umbrella", "紫の蝶のぬいぐるみ", "むらさきの ちょうの ぬいぐるみ", "Purple Butterfly Plush", 1, "block", "any", 2],
  ["school-homework-robot", "宿題運搬ロボの模型", "しゅくだいうんぱんロボの もけい", "Homework Courier Robot Model", 2, "metallicize", "any", 1],
  ["school-blackboard-bird", "黒板鳥のぬいぐるみ", "こくばんどりの ぬいぐるみ", "Blackboard Bird Plush", 1, "draw", "elite", 1],
  ["school-bread-beast", "購買パンの怪物ぬいぐるみ", "こうばいパンの かいぶつ ぬいぐるみ", "Canteen Bread Monster Plush", 1, "heal", "eliteBoss", 4],
  ["school-exam-clock", "模試時計の悪霊ぬいぐるみ", "もしどけいの あくりょう ぬいぐるみ", "Mock Exam Clock Ghost Plush", 3, "energy", "low", 1],
  ["school-bento-mimic", "弁当箱ミミックのぬいぐるみ", "べんとうばこミミックの ぬいぐるみ", "Bento Box Mimic Plush", 2, "block", "boss", 6],
  ["school-club-boombox", "部室のラジカセぬいぐるみ", "ぶしつの ラジカセ ぬいぐるみ", "Clubroom Boombox Plush", 2, "strength", "regular", 1],
  ["magic-stardust-familiar", "星屑の使い魔ぬいぐるみ", "ほしくずの つかいま ぬいぐるみ", "Stardust Familiar Plush", 1, "energy", "regular", 1],
  ["magic-light-jelly", "宇宙よろいグモのぬいぐるみ", "うちゅうよろいグモの ぬいぐるみ", "Cosmic Armored Spider Plush", 2, "thorns", "regular", 1],
  ["magic-crystal-mouse", "紫の魔法鍋のぬいぐるみ", "むらさきの まほうなべの ぬいぐるみ", "Purple Magic Cauldron Plush", 1, "dexterity", "eliteBoss", 1],
  ["magic-shadow-steed", "コウモリ羽のつぎはぎグマ", "コウモリの はねの つぎはぎグマ", "Bat-Winged Patchwork Bear Plush", 3, "strength", "eliteBoss", 2],
  ["magic-wind-fox-mask", "炎の鳥のぬいぐるみ", "ほのおの とりの ぬいぐるみ", "Firebird Plush", 2, "artifact", "elite", 1],
  ["magic-dream-butterfly", "星空のヒツジのぬいぐるみ", "ほしぞらの ヒツジの ぬいぐるみ", "Starry Sheep Plush", 3, "draw", "low", 2],
] as const satisfies readonly PrizeRow[];

export type CraneExpansionId = typeof CRANE_EXPANSION_ROWS[number][0];
export type CraneExpansionPerk = { turn: 1 | 2 | 3; stat: CraneExpansionStat; condition: CraneExpansionGate };

const gates: Record<CraneExpansionGate, Copy> = {
  any:       { ja: '戦闘', hira: 'せんとう', en: 'In battle, ' },
  regular:   { ja: '通常戦', hira: 'つうじょうせん', en: 'In regular battles, ' },
  elite:     { ja: 'エリート戦', hira: 'エリートせん', en: 'In elite battles, ' },
  boss:      { ja: 'ボス戦', hira: 'ボスせん', en: 'In boss battles, ' },
  eliteBoss: { ja: 'エリート戦・ボス戦', hira: 'エリートせん・ボスせん', en: 'In elite and boss battles, ' },
  low:       { ja: 'HPが半分以下なら、戦闘', hira: 'HPが はんぶん いか なら、せんとう', en: 'At half HP or less, ' },
  high:      { ja: 'HPが75%以上なら、戦闘', hira: 'HPが 75%いじょう なら、せんとう', en: 'At 75% HP or more, ' },
};
const stats: Record<CraneExpansionStat, Copy> = {
  heal: { ja: 'HP回復', hira: 'HPかいふく', en: 'HP healed' },
  block: { ja: 'ブロック', hira: 'ブロック', en: 'Block' },
  strength: { ja: '筋力', hira: 'きんりょく', en: 'Strength' },
  dexterity: { ja: 'カチカチ', hira: 'カチカチ', en: 'Dexterity' },
  draw: { ja: 'ドロー', hira: 'ドロー', en: 'extra cards drawn' },
  energy: { ja: 'エナジー', hira: 'エナジー', en: 'Energy' },
  regen: { ja: 'じわじわ回復', hira: 'じわじわ かいふく', en: 'Regeneration' },
  metallicize: { ja: '金属化', hira: 'きんぞくか', en: 'Metallicize' },
  thorns: { ja: 'トゲトゲ', hira: 'トゲトゲ', en: 'Thorns' },
  artifact: { ja: 'アーティファクト', hira: 'アーティファクト', en: 'Artifact' },
};

export function getCraneExpansionEffectCopy(perk: CraneExpansionPerk, amount: number): Copy {
  const gate = gates[perk.condition];
  const stat = stats[perk.stat];
  const cap = CRANE_EXPANSION_CAPS[perk.stat];
  return {
    ja: `${gate.ja}の${perk.turn}ターン目の開始時に${stat.ja}+${amount}（新景品の同効果合計は最大+${cap}）。`,
    hira: `${gate.hira}の ${perk.turn}ターンめの はじめに ${stat.hira}+${amount}（あたらしい けいひんの おなじ こうかは あわせて +${cap}まで）。`,
    en: `${gate.en}on turn ${perk.turn} start: +${amount} ${stat.en} (new crane prizes together: up to +${cap}).`,
  };
}
