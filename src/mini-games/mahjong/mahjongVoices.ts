import {CARD_CLUB_VOICE_HEROES} from '../../data/cardClubVoices';
import {defaultHeroVoice} from '../../rpg/conversationVoice';
import {PROTAGONISTS} from '../../three/protagonistCatalog';

export const MAHJONG_HERO_KEY='learning_rogue_mahjong_hero_v1';
export type MahjongHero=typeof CARD_CLUB_VOICE_HEROES[number];
export const MAHJONG_HEROES=CARD_CLUB_VOICE_HEROES.map(id=>PROTAGONISTS.find(hero=>hero.id===id)!);
export const MAHJONG_DECLARATIONS={
 pon:'ポン',riichi:'リーチ',chi:'チー',kan:'カン',ron:'ロン',tsumo:'ツモ',
} as const;
export type MahjongDeclaration=keyof typeof MAHJONG_DECLARATIONS;

export function isMahjongHero(value:unknown):value is MahjongHero{
 return CARD_CLUB_VOICE_HEROES.some(hero=>hero===value);
}
export function readMahjongHero(storage?:Pick<Storage,'getItem'>):MahjongHero{
 try{
  storage??=globalThis.localStorage;
  for(const key of [MAHJONG_HERO_KEY,'traditional-table-hero','card-club-hero']){
   const selected=storage.getItem(key);
   if(isMahjongHero(selected))return selected;
  }
 }catch{/* Private-browsing storage is optional. */}
 return CARD_CLUB_VOICE_HEROES[0];
}
export function writeMahjongHero(hero:MahjongHero):boolean{
 try{localStorage.setItem(MAHJONG_HERO_KEY,hero);return true;}catch{return false;}
}
export function mahjongVoiceProfile(hero:MahjongHero){
 const magic=hero.startsWith('magic-');
 return defaultHeroVoice(magic?'magic':'high-school',hero.replace(/^(magic|high-school)-/,'').toUpperCase());
}
