import type {ClubGameDefinition,GameId} from './catalog';
import type {RuleExtension} from './extensionModel';
import {marketPokerDefinitions,marketRules,pokerRules} from './recommendedMarketPoker';
export const recommendedTableDefinitions:ClubGameDefinition[]=[...marketPokerDefinitions];
export const recommendedTableRules:Partial<Record<GameId,RuleExtension>>={newmarket:marketRules,poker:pokerRules};
