import type {CreativeScenarioV1} from '../creativeScenario';
import {buildOnlinePublication,type OnlinePublicationV1} from './onlinePublication';
import {parseCreateProjectDefinition} from './projectDefinition';

/** In-memory navigation input, not a room packet or a save slot. */
export type OnlineBuildLaunch = Readonly<{
  version:2;
  scenario:CreativeScenarioV1;
  publication:OnlinePublicationV1;
}>;
export type CreativeLaunchInput = CreativeScenarioV1 | OnlineBuildLaunch;

export function prepareOnlineBuildLaunch(input:unknown):OnlineBuildLaunch|null{
  const definition=parseCreateProjectDefinition(input);
  if(!definition)return null;
  // The first hosted version closes new admission when play starts. Existing
  // participants may still return to their reserved seats.
  const publication=buildOnlinePublication(definition,'closed');
  return publication?Object.freeze({version:2,scenario:definition.scenario,publication}):null;
}
