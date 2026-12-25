import type {ClubGameDefinition,GameId} from './catalog';
import type {RuleExtension} from './extensionModel';
// Only games with independently verified full rules are registered here.
export const recommendedTrickDefinitions:ClubGameDefinition[]=[];
export const recommendedTrickRules:Partial<Record<GameId,RuleExtension>>={};
