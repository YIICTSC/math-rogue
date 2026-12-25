import {recommendedContractDefinitions,recommendedContractRules} from './recommendedContractGames';
import {recommendedTrickDefinitions,recommendedTrickRules} from './recommendedTrickGames';
import {recommendedMeldDefinitions,recommendedMeldRules} from './recommendedMeldGames';
import {recommendedTableDefinitions,recommendedTableRules} from './recommendedTableGames';
import type {GameId} from './catalog';
import {RECOMMENDED_NEW_IDS} from './recommendedModel';
const candidates=[...recommendedContractDefinitions,...recommendedTrickDefinitions,...recommendedMeldDefinitions,...recommendedTableDefinitions];
const rules={...recommendedContractRules,...recommendedTrickRules,...recommendedMeldRules,...recommendedTableRules};
// An unfinished definition without its real rules cannot enter any chooser.
export const RECOMMENDED_GAME_DEFINITIONS=candidates.filter(d=>RECOMMENDED_NEW_IDS.some(id=>id===d.id)&&!!rules[d.id]);
export const recommendedExtensionFor=(id:GameId)=>rules[id];
