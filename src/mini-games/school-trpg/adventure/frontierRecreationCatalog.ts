import type {GameKind} from '../../gakuro-craft/homeGames';
import {GAME_LABELS} from '../../gakuro-craft/partyGames';
import {PARTY_ENGLISH,PARTY_HIRAGANA} from '../../gakuro-craft/partyCopy';
import {CRAFT_ENGLISH,CRAFT_HIRAGANA} from '../../gakuro-craft/copy';
import {SKY_ENGLISH,SKY_HIRAGANA} from '../../gakuro-craft/sky-adventure/copy';
import {COIN_ENGLISH,COIN_HIRAGANA} from '../../gakuro-craft/coin-dozer/copy';
import {RPG_RHYTHM_ENGLISH,RPG_RHYTHM_HIRAGANA} from '../../../rpg/rhythm/copy';
import type {LanguageMode} from '../../../types';
import type {Biome,Text} from './content';

type ActiveFurnitureGame=Exclude<GameKind,'bowling'>;
export const FRONTIER_FURNITURE_GAMES = {
 academy:{name:['学園の遊戯広場','Academy game court','がくえんの あそびば'],games:['reversi','memory']},
 grove:{name:['木陰の遊戯広場','Woodland game court','こかげの あそびば'],games:['connectfour','race']},
 coast:{name:['港の遊戯広場','Harbor game court','みなとの あそびば'],games:['darts','coindozer']},
 alpine:{name:['雪山の遊戯広場・FROSTLINE','Snowfield game court · FROSTLINE','ゆきやまの あそびば・FROSTLINE'],games:['snowboard','reaction']},
 ember:{name:['炉谷の遊戯広場','Forge valley game court','ろだにの あそびば'],games:['billiards','arcade']},
 sky:{name:['空島の遊戯広場','Sky island game court','そらじまの あそびば'],games:['skyadventure','rhythm']},
} satisfies Record<Biome,{name:Text;games:readonly ActiveFurnitureGame[]}>;

// Use the same names and localization as the actual game lobby. The court
// name already identifies the FROSTLINE brand; its game label is Snowboard.
// Pull only the small shared copy tables, not the entire game's runtime or
// the general translation engine (which would undo lazy game loading).
const guides={ENGLISH:[PARTY_ENGLISH,CRAFT_ENGLISH,SKY_ENGLISH,COIN_ENGLISH,RPG_RHYTHM_ENGLISH],HIRAGANA:[PARTY_HIRAGANA,CRAFT_HIRAGANA,SKY_HIRAGANA,COIN_HIRAGANA,RPG_RHYTHM_HIRAGANA]};
export const frontierRecreationGameNames=(biome:Biome,language:LanguageMode)=>
 FRONTIER_FURNITURE_GAMES[biome].games.map(kind=>{
  const key=GAME_LABELS[kind];
  return language==='JAPANESE'?key:guides[language].find(copy=>Object.hasOwn(copy,key))?.[key]??key;
 });
