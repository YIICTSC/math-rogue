import type {ClubGameDefinition,GameId} from './catalog';
import type {RuleExtension} from './extensionModel';
import {marketPokerDefinitions,marketRules,pokerRules} from './recommendedMarketPoker';
import {douDefinition,douRules} from './recommendedDouDizhu';
import {eleusisDefinition,eleRules} from './recommendedEleusis';
export const recommendedTableDefinitions:ClubGameDefinition[]=[...marketPokerDefinitions,douDefinition,eleusisDefinition];
export const recommendedTableRules:Partial<Record<GameId,RuleExtension>>={newmarket:marketRules,poker:pokerRules,doudizhu:douRules,eleusis:eleRules};
