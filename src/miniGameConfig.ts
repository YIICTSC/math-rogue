
import { GameScreen } from './types';
import { storageService } from './services/storageService';
import { Plane, Club, Skull, Compass, Mountain, Crown, Send, LucideIcon, Rocket, Gem, Dice5, Sparkles, CircleDot, Grid3X3, Layers3, Heart, Bug, MessageCircle, Zap } from 'lucide-react';
import { FLIGHT_COMBAT_LOG_KEY, FLIGHT_LOG_KEY, FLIGHT_ROUTE_LOG_KEY } from './mini-games/flight-school/logbook';
import { clearAllSchoolTrpgSaves } from './mini-games/school-trpg/schoolTrpgSave';
import { FRONTIER_TITLE } from './mini-games/school-trpg/frontierTitle';
import { POCKET_RUSH_BEST_KEY, RUSH_BEST_KEY, STORY_KEY } from './mini-games/after-school-rush/rules';
import { clearChronicleSave } from './mini-games/re-chronicle/save';

export interface MiniGameConfig {
  id: string;
  name: string;
  titleLines: string[];
  description: string;
  screen: GameScreen;
  threshold: number;
  /**
   * Main-adventure clears required before this game appears.  The original
   * seven games continue to use `threshold` (correct answers); the seven
   * trivia mini-games use this progression so they are earned by actually
   * finishing the main adventure.
   */
  mainClearRequired?: number;
  typeLabel: string;
  typeColor: string;
  glowColor: string;
  icon: LucideIcon;
  clearAction: () => void;
  /** 雑学カテゴリから直接開くゲーム。後方互換のため残している表示制御フラグ。 */
  categoryOnly?: boolean;
}

export interface MiniGameUnlockProgress {
  totalMathCorrect: number;
  mainClearCount: number;
}

export const isMiniGameUnlocked = (
  game: MiniGameConfig,
  progress: MiniGameUnlockProgress,
): boolean => (
  progress.totalMathCorrect >= game.threshold
  && progress.mainClearCount >= (game.mainClearRequired ?? 0)
);

/** Kept out of the normal progression/assignment catalogue. */
export const FANTASIA_DEBUG_GAME: MiniGameConfig = {
  id: 'GAKURO_FANTASIA',
  name: '学ロファンタジア',
  titleLines: ['学ロファンタジア'],
  description: '古竜と忘れられた大陸',
  screen: GameScreen.MINI_GAME_GAKURO_FANTASIA,
  threshold: 0,
  typeLabel: 'DEBUG · ARPG',
  typeColor: 'bg-violet-900',
  glowColor: 'rgba(196,153,247,0.48)',
  icon: Mountain,
  clearAction: () => localStorage.removeItem('gakuro-fantasia:save:v1'),
};

export const RE_CHRONICLE_GAME: MiniGameConfig = {
  id: 'RE_CHRONICLE',
  name: 'GAKURO RE:CHRONICLE',
  titleLines: ['GAKURO', 'RE:CHRONICLE'],
  description: '失われた世界の記憶',
  screen: GameScreen.MINI_GAME_RE_CHRONICLE,
  threshold: 6000,
  typeLabel: 'ARPG',
  typeColor: 'bg-amber-950',
  glowColor: 'rgba(240,179,97,0.52)',
  icon: Compass,
  clearAction: clearChronicleSave,
};

/** Only the app's existing authorized debug mode can bypass the cumulative gate. */
export const canLaunchReChronicle = (progress: MiniGameUnlockProgress | undefined, debugMode = false): boolean =>
  debugMode || (!!progress && isMiniGameUnlocked(RE_CHRONICLE_GAME, progress));

export const ARDUBOY_DEBUG_GAME: MiniGameConfig = {
  id: 'ARDUBOY',
  name: 'Arduboy シミュレータ',
  titleLines: ['Arduboy', 'シミュレータ'],
  description: 'Arduboy FXのカートと手元のファイルで遊べる8ビットのゲーム機。',
  screen: GameScreen.MINI_GAME_ARDUBOY,
  threshold: 0,
  typeLabel: 'DEBUG · 8-BIT',
  typeColor: 'bg-emerald-950',
  glowColor: 'rgba(156,205,135,0.48)',
  icon: Grid3X3,
  clearAction: () => {},
};

export const WINDLETTER_DEBUG_GAME: MiniGameConfig = {
  id: 'WINDLETTER', name: 'WINDLETTER', titleLines: ['WINDLETTER'],
  description: '風渡りの郵便士', screen: GameScreen.MINI_GAME_WINDLETTER,
  threshold: 0, typeLabel: 'DEBUG · 3D', typeColor: 'bg-teal-900',
  glowColor: 'rgba(80,230,210,.5)', icon: Compass,
  clearAction: () => localStorage.removeItem('windletter:v1'),
};

export const GAKURO_MONSTERS_GAME: MiniGameConfig = {
  id: 'GAKURO_MONSTERS',
  name: '学モン',
  titleLines: ['学モン'],
  description: '生物部の先輩と、ふしぎな生き物を探すカードバトルRPG。',
  screen: GameScreen.MINI_GAME_GAKURO_MONSTERS,
  threshold: 0,
  typeLabel: 'RPG',
  typeColor: 'bg-emerald-900',
  glowColor: 'rgba(74,220,164,.48)',
  icon: Bug,
  clearAction: () => {
    localStorage.removeItem('learning_rogue.gakuro-monsters.v1');
    localStorage.removeItem('learning_rogue.gakuro-monsters.album.v1');
  },
};

export const STAR_RESCUE_DEBUG_GAME: MiniGameConfig = {
  id: 'STAR_RESCUE',
  name: '計算シューティング 星のレスキュー隊',
  titleLines: ['計算シューティング', '星のレスキュー隊'],
  description: 'こたえを うって、ほしを たすけよう。',
  screen: GameScreen.MINI_GAME_STAR_RESCUE,
  threshold: 0,
  typeLabel: 'DEBUG · MATH',
  typeColor: 'bg-indigo-900',
  glowColor: 'rgba(80,210,255,.5)',
  icon: Rocket,
  clearAction: () => localStorage.removeItem('learning_rogue.star-rescue.v1'),
};

const INSIDE_LINE_DEBUG_GAME: MiniGameConfig = {
  id: 'INSIDE_LINE', name: 'インサイドライン', titleLines: ['インサイド', 'ライン'],
  description: '質問と投票でインサイダーを見つける、3〜40人の招待制推理ゲーム。',
  screen: GameScreen.MINI_GAME_INSIDE_LINE, threshold: 0, typeLabel: 'DEBUG · ONLINE',
  typeColor: 'bg-teal-950', glowColor: 'rgba(125,252,192,.45)', icon: MessageCircle, clearAction: () => {},
};
const MINI_GAME_RUSH_GAME: MiniGameConfig = {
    id: 'AFTER_SCHOOL_RUSH',
    name: 'ミニゲームラッシュ',
    titleLines: ['ミニゲームラッシュ'],
    description: 'Arduboyのゲームをアレンジ。ジャンル別に挑戦し、出会った作品は図鑑から全編を遊べる。',
    screen: GameScreen.MINI_GAME_AFTER_SCHOOL_RUSH,
    threshold: 0,
    typeLabel: 'ARCADE',
    typeColor: 'bg-violet-700',
    glowColor: 'rgba(246,191,77,0.55)',
    icon: Sparkles,
    clearAction: () => {
      localStorage.removeItem(POCKET_RUSH_BEST_KEY);
      localStorage.removeItem(RUSH_BEST_KEY);
      localStorage.removeItem(STORY_KEY);
    },
  };

const SCHOOL_CLASH_DEBUG_GAME: MiniGameConfig = {
  id: 'SCHOOL_CLASH', name: '放課後 CLASH', titleLines: ['放課後 CLASH'],
  description: '原画の2Dアニメーションで挑む学園対抗格闘。', screen: GameScreen.MINI_GAME_SCHOOL_CLASH, threshold: 0,
  typeLabel: 'DEBUG · 2D', typeColor: 'bg-red-950', glowColor: 'rgba(255,174,76,.55)', icon: Zap, clearAction: () => {},
};
export const DEBUG_MINI_GAMES = [SCHOOL_CLASH_DEBUG_GAME, INSIDE_LINE_DEBUG_GAME, WINDLETTER_DEBUG_GAME, ARDUBOY_DEBUG_GAME, FANTASIA_DEBUG_GAME, STAR_RESCUE_DEBUG_GAME];

export function isDebugMiniGameScreen(screen: GameScreen): boolean {
  return DEBUG_MINI_GAMES.some(game => game.screen === screen);
}

export const MINI_GAMES: MiniGameConfig[] = [
  {
    id: 'CARD_CLUB',
    name: 'トランプゲーム集',
    titleLines: ['トランプゲーム集'],
    description: '世界のトランプゲームを、ひとりでもオンラインでも。',
    screen: GameScreen.MINI_GAME_CARD_CLUB,
    threshold: 0,
    typeLabel: 'CARD CLUB',
    typeColor: 'bg-emerald-900',
    glowColor: 'rgba(234,208,142,0.5)',
    icon: Club,
    clearAction: () => {},
  },
  {
    id: 'TRADITIONAL',
    name: '世界の伝統ゲーム集',
    titleLines: ['世界の', '伝統ゲーム集'],
    description: 'ドミノ、ピーパー、クロキノール、ごいたをCPU戦やオンラインで。',
    screen: GameScreen.MINI_GAME_TRADITIONAL,
    threshold: 0,
    typeLabel: 'BOARD',
    typeColor: 'bg-amber-900',
    glowColor: 'rgba(237,185,104,0.45)',
    icon: Dice5,
    clearAction: () => {},
  },
  {
    id: 'KOTOBA_LIFE',
    name: 'ことば日和',
    titleLines: ['ことば日和'],
    description: 'ことばを教え、小さなともだちと暮らす会話ゲーム。',
    screen: GameScreen.MINI_GAME_KOTOBA_LIFE,
    threshold: 0,
    typeLabel: 'LIFE',
    typeColor: 'bg-emerald-800',
    glowColor: 'rgba(168,200,160,0.5)',
    icon: Heart,
    clearAction: () => localStorage.removeItem('learning-rogue:kotoba-life:v1'),
  },
  {
    id: 'GAKURO_ISLAND',
    name: 'ひろがれ学ロアイランド',
    titleLines: ['ひろがれ学ロアイランド'],
    description: 'まなびが育つ、ぼくだけの島。',
    screen: GameScreen.MINI_GAME_GAKURO_ISLAND,
    threshold: 0,
    typeLabel: 'ISLAND LIFE',
    typeColor: 'bg-teal-800',
    glowColor: 'rgba(110,211,188,0.46)',
    icon: Compass,
    clearAction: () => {
      for (const key of ['gakuro-island-save-v1','gakuro-island-backup-v1']) {
        localStorage.removeItem(key); localStorage.removeItem(key+':play');
      }
    },
  },
  MINI_GAME_RUSH_GAME,
  GAKURO_MONSTERS_GAME,
  {
    id: 'GAKURO',
    categoryOnly: true, // Launched from the main title, not the mini-game list.
    name: 'GAKURO VRトレーニング',
    titleLines: ['GAKURO', 'VRトレーニング'],
    description: '見回りをかわし、資料を集めて学校から脱出。',
    screen: GameScreen.MINI_GAME_GAKUROGEAR,
    threshold: 0,
    typeLabel: 'STEALTH',
    typeColor: 'bg-emerald-900',
    glowColor: 'rgba(150,200,160,0.4)',
    icon: Compass,
    clearAction: () => { localStorage.removeItem('gakurogear-vr-v1'); }
  },
  {
    id: 'GO_HOME',
    name: '帰宅ダッシュ',
    titleLines: ['帰宅', 'ダッシュ'],
    description: '障害物をかわし、教科を育てて帰宅を目指そう。',
    screen: GameScreen.MINI_GAME_GO_HOME,
    threshold: 500,
    typeLabel: 'RUN',
    typeColor: 'bg-orange-600',
    glowColor: 'rgba(249,115,22,0.4)',
    icon: Rocket,
    clearAction: () => {} // ステートレスなゲームとして実装
  },
  {
    id: 'SURVIVOR',
    name: '校庭サバイバー',
    titleLines: ['校庭', 'サバイバー'],
    description: '武器を育て、校庭に迫る敵の大群を切り抜けよう。',
    screen: GameScreen.MINI_GAME_SURVIVOR,
    threshold: 1000,
    typeLabel: 'ACTION',
    typeColor: 'bg-red-600',
    glowColor: 'rgba(239,68,68,0.4)',
    icon: Skull,
    clearAction: () => {
      // Survivorは現状中断データがないためログ出力のみ
      console.log("Survivor state cleared");
    }
  },
  {
    id: 'POKER',
    name: '放課後ポーカー',
    titleLines: ['放課後', 'ポーカー'],
    description: '役をそろえ、サポーターと高得点を目指そう。',
    screen: GameScreen.MINI_GAME_POKER,
    threshold: 1500,
    typeLabel: 'CARD',
    typeColor: 'bg-purple-600',
    glowColor: 'rgba(168,85,247,0.4)',
    icon: Club,
    clearAction: () => storageService.clearPokerState()
  },
  {
    id: 'DUNGEON',
    name: '学習ローグダンジョンズ',
    titleLines: ['学習ローグ', 'ダンジョンズ'],
    description: '道具とひらめき技を駆使して、毎回変わる迷宮を探索。',
    screen: GameScreen.MINI_GAME_DUNGEON,
    threshold: 2000,
    typeLabel: 'RETRO',
    typeColor: 'bg-[#306230]',
    glowColor: 'rgba(139,172,15,0.4)',
    icon: Compass,
    clearAction: () => storageService.clearDungeonState()
  },
  {
    id: 'KOCHO',
    name: '校長対決',
    titleLines: ['校長', '対決'],
    description: '行動を予約し、連携で敵を倒す戦略バトル。',
    screen: GameScreen.MINI_GAME_KOCHO,
    threshold: 2500,
    typeLabel: 'STRATEGY',
    typeColor: 'bg-pink-600',
    glowColor: 'rgba(168,85,247,0.4)',
    icon: Crown,
    clearAction: () => storageService.clearKochoState()
  },
  {
    id: 'PAPER_PLANE',
    name: '紙飛行機バトル',
    titleLines: ['紙飛行機', 'バトル'],
    description: 'パーツで機体を組み、3×3マスの自動バトル。',
    screen: GameScreen.MINI_GAME_PAPER_PLANE,
    threshold: 3000,
    typeLabel: 'BUILD',
    typeColor: 'bg-sky-600',
    glowColor: 'rgba(14,165,233,0.4)',
    icon: Send,
    clearAction: () => storageService.clearPaperPlaneState()
  },
  {
    id: 'DUNGEON_2',
    name: '学習ローグダンジョンズ2',
    titleLines: ['学習ローグ', 'ダンジョンズ2'],
    description: 'カードとひらめき技で挑む、奥深い迷宮探索。',
    screen: GameScreen.MINI_GAME_DUNGEON_2,
    threshold: 3500,
    typeLabel: 'SEQUEL',
    typeColor: 'bg-cyan-700',
    glowColor: 'rgba(34,211,238,0.4)',
    icon: Mountain,
    clearAction: () => storageService.clearDungeonState2()
  },
  {id:'STAR_TIDE',name:'星潮の航路',titleLines:['星潮の','航路'],description:'風と火を活かし、探索と料理を楽しむ冒険RPG。',screen:GameScreen.MINI_GAME_STAR_TIDE,threshold:4000,typeLabel:'ARPG',typeColor:'bg-teal-800',glowColor:'rgba(121,211,197,0.5)',icon:Compass,clearAction:()=>localStorage.removeItem('learning-rogue:star-tide:v1')},
  {id:'LANTERN_WAR',name:'継界戦記 灯を継ぐ者たち',titleLines:['継界戦記','灯を継ぐ者たち'],description:'仲間を編成し、作戦と部隊指揮で戦場を切り開こう。',screen:GameScreen.MINI_GAME_LANTERN_WAR,threshold:4500,typeLabel:'SRPG',typeColor:'bg-emerald-950',glowColor:'rgba(215,188,128,0.5)',icon:Crown,clearAction:()=>localStorage.removeItem('learning-rogue:lantern-war:v1')},
  {
    id: 'FLIGHT_SCHOOL',
    name: 'にっぽんフライトスクール',
    titleLines: ['にっぽん', 'フライトスクール'],
    description: '日本各地で4種の飛行と空中戦闘訓練に挑戦。',
    screen: GameScreen.MINI_GAME_FLIGHT_SCHOOL,
    threshold: 5000,
    typeLabel: 'FLIGHT',
    typeColor: 'bg-cyan-800',
    glowColor: 'rgba(85,187,204,0.55)',
    icon: Plane,
    clearAction: () => { localStorage.removeItem(FLIGHT_LOG_KEY); localStorage.removeItem(FLIGHT_COMBAT_LOG_KEY); localStorage.removeItem(FLIGHT_ROUTE_LOG_KEY); },
  },
  {
    id: 'PIXEL_RPG',
    name: '知識の旅人と失われた世界',
    titleLines: ['知識の旅人と', '失われた世界'],
    description: '四人の仲間と、デッキとジョブを育てながら記憶を失う世界を旅するピクセルRPG。',
    screen: GameScreen.MINI_GAME_PIXEL_RPG,
    threshold: 5500,
    typeLabel: 'PIXEL RPG',
    typeColor: 'bg-teal-900',
    glowColor: 'rgba(220,190,119,0.50)',
    icon: Compass,
    clearAction: () => { void import('./mini-games/pixel-rpg/save').then(save => save.clearPixelRpgSaves()); },
  },
  RE_CHRONICLE_GAME,
  {
    id: 'SHOGI',
    name: 'ミニ将棋',
    titleLines: ['ミニ', '将棋'],
    description: '駒を動かし、王を守る戦い方を学ぶ5×5将棋。',
    screen: GameScreen.MINI_GAME_SHOGI,
    threshold: 0,
    mainClearRequired: 1,
    typeLabel: 'SHOGI',
    typeColor: 'bg-red-700',
    glowColor: 'rgba(185,28,28,0.4)',
    icon: Grid3X3,
    clearAction: () => {}
  },
  {
    id: 'GO',
    name: '九路盤 囲碁',
    titleLines: ['九路盤', '囲碁'],
    description: '石を囲んで取り、盤上の陣地を広げよう。',
    screen: GameScreen.MINI_GAME_GO,
    threshold: 0,
    mainClearRequired: 2,
    typeLabel: 'GO',
    typeColor: 'bg-stone-600',
    glowColor: 'rgba(120,113,108,0.4)',
    icon: CircleDot,
    clearAction: () => {}
  },
  {
    id: 'CHESS',
    name: 'スクールチェス',
    titleLines: ['スクール', 'チェス'],
    description: '駒の動きを覚え、キングを守る戦略を磨こう。',
    screen: GameScreen.MINI_GAME_CHESS,
    threshold: 0,
    mainClearRequired: 3,
    typeLabel: 'CHESS',
    typeColor: 'bg-sky-700',
    glowColor: 'rgba(14,116,144,0.4)',
    icon: Crown,
    clearAction: () => {}
  },
  {
    id: 'MAHJONG',
    name: 'まなび麻雀',
    titleLines: ['まなび', '麻雀'],
    description: '牌と遺物を集め、麻雀の冒険へ出かけよう。',
    screen: GameScreen.MINI_GAME_MAHJONG,
    threshold: 0,
    mainClearRequired: 4,
    typeLabel: 'MAHJONG',
    typeColor: 'bg-teal-700',
    glowColor: 'rgba(13,148,136,0.4)',
    icon: Layers3,
    clearAction: () => {}
  },
  {
    id: 'STONE_GLOW',
    name: '石ころの煌めき',
    titleLines: ['石ころの', '煌めき'],
    description: '石ころと鉱山カードで、得点を競い合おう。',
    screen: GameScreen.MINI_GAME_STONE_GLOW,
    threshold: 0,
    mainClearRequired: 5,
    typeLabel: 'BOARD',
    typeColor: 'bg-emerald-600',
    glowColor: 'rgba(16,185,129,0.4)',
    icon: Gem,
    clearAction: () => {}
  },
  {
    id: 'SCHOOL_TRPG',
    name: FRONTIER_TITLE[0],
    titleLines: ['学習ローグ', 'フロンティア'],
    description: '主人公をつくり、世界を旅し、町で暮らし、遺跡に挑もう。',
    screen: GameScreen.MINI_GAME_SCHOOL_TRPG,
    threshold: 0,
    mainClearRequired: 6,
    typeLabel: 'TRPG',
    typeColor: 'bg-amber-600',
    glowColor: 'rgba(245,158,11,0.4)',
    icon: Dice5,
    clearAction: clearAllSchoolTrpgSaves
  },
  {
    id: 'LEARNING_TCG',
    name: '学習ローグTCG',
    titleLines: ['学習ローグ', 'TCG'],
    description: 'カードを配置し、3レーンの制圧を目指そう。',
    screen: GameScreen.MINI_GAME_LEARNING_TCG,
    threshold: 0,
    mainClearRequired: 7,
    typeLabel: 'CARD',
    typeColor: 'bg-violet-600',
    glowColor: 'rgba(139,92,246,0.4)',
    icon: Sparkles,
    clearAction: () => {}
  }
];
