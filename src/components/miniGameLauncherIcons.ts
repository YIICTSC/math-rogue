import { assetUrl } from '../utils/assetPaths';
import chronicleIcon from '../mini-games/re-chronicle/art/menu-icon.webp';

// Keep this named key set in sync with miniGameConfig.ts and the standalone tool.
export type MiniGameId =
  | 'MUSIC_CREATOR'
  | 'GAKURO_FANTASIA'
  | 'CARD_CLUB'
  | 'TRADITIONAL'
  | 'KOTOBA_LIFE'
  | 'GAKURO_ISLAND'
  | 'GAKURO_MONSTERS'
  | 'GAKURO'
  | 'AFTER_SCHOOL_RUSH'
  | 'GO_HOME'
  | 'SURVIVOR'
  | 'POKER'
  | 'DUNGEON'
  | 'KOCHO'
  | 'PAPER_PLANE'
  | 'DUNGEON_2'
  | 'STAR_TIDE'
  | 'LANTERN_WAR'
  | 'FLIGHT_SCHOOL'
  | 'PIXEL_RPG'
  | 'RE_CHRONICLE'
  | 'SHOGI'
  | 'GO'
  | 'CHESS'
  | 'MAHJONG'
  | 'STONE_GLOW'
  | 'SCHOOL_TRPG'
  | 'LEARNING_TCG';

const icon = (file: string) => assetUrl(`sprites/mini-game-launcher/${file}.webp`);

// Getters resolve bundled/installed asset paths on render instead of freezing
// the URL before the Android visual packs have finished installing.
export const MINI_GAME_LAUNCHER_ICONS: Readonly<Partial<Record<MiniGameId, string>>> = {
  get MUSIC_CREATOR() { return icon('music-creator'); },
  get GAKURO_FANTASIA() { return icon('gakuro-fantasia'); },
  get CARD_CLUB() { return icon('card-club'); },
  get TRADITIONAL() { return icon('traditional'); },
  get KOTOBA_LIFE() { return icon('kotoba-life'); },
  get GAKURO_ISLAND() { return icon('gakuro-island'); },
  get GAKURO_MONSTERS() { return icon('gakuro-monsters'); },
  get GAKURO() { return icon('gakuro'); },
  get AFTER_SCHOOL_RUSH() { return assetUrl('sprites/after-school-rush/menu-icon-microgame-rush-cast-v3.webp'); },
  get GO_HOME() { return icon('go-home'); },
  get SURVIVOR() { return icon('survivor'); },
  get POKER() { return icon('poker'); },
  get DUNGEON() { return icon('dungeon'); },
  get KOCHO() { return icon('kocho'); },
  get PAPER_PLANE() { return icon('paper-plane-captain-v2'); },
  get DUNGEON_2() { return icon('dungeon-2'); },
  get STAR_TIDE() { return icon('star-tide'); },
  get LANTERN_WAR() { return icon('lantern-war'); },
  get FLIGHT_SCHOOL() { return icon('flight-school'); },
  get PIXEL_RPG() { return icon('pixel-rpg'); },
  RE_CHRONICLE: chronicleIcon,
  get SHOGI() { return icon('shogi-learning-koma-v2'); },
  get GO() { return icon('go'); },
  get CHESS() { return icon('chess'); },
  get MAHJONG() { return icon('mahjong'); },
  get STONE_GLOW() { return icon('stone-glow'); },
  get SCHOOL_TRPG() { return icon('school-trpg'); },
  get LEARNING_TCG() { return icon('learning-tcg'); },
} satisfies Record<MiniGameId, string>;
