import type {ClubGameDefinition,GameId} from './catalog';
import type {RuleExtension} from './extensionModel';
// Only games with independently verified full rules are registered here.
export const recommendedContractDefinitions:ClubGameDefinition[]=[];
export const recommendedContractRules:Partial<Record<GameId,RuleExtension>>={};
