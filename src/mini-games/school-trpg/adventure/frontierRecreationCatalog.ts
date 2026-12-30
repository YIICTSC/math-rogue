import type {GameKind} from '../../gakuro-craft/homeGames';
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
