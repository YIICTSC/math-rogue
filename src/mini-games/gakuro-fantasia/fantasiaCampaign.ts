import {initialLivingWorld,readLivingWorld,type LivingWorld} from './fantasiaLivingWorld';
import {createAtlas,type AtlasState} from './fantasiaAtlas';
import {newInventory,readInventory,type Inventory} from './fantasiaInventory';
import {initialProgression,readProgression} from './fantasiaProgression';
import {readQuestlines,type Questlines} from './fantasiaQuestlines';

export type FantasiaCampaign={
  version:1; living:LivingWorld; atlas:AtlasState; inventory:Inventory; progression:ReturnType<typeof initialProgression>; quests:Questlines;
};
export function newFantasiaCampaign():FantasiaCampaign {
  return {version:1,living:initialLivingWorld(),atlas:createAtlas({discovered:['start']}),inventory:newInventory(),progression:initialProgression(),quests:{version:1,decisions:[]}};
}
export function readFantasiaCampaign(raw:unknown):FantasiaCampaign|undefined {
  if(!raw||typeof raw!=='object'||!('version' in raw)||raw.version!==1)return;
  const initial=newFantasiaCampaign(), s=raw as Partial<FantasiaCampaign>;
  return {version:1,living:readLivingWorld(s.living)??initial.living,atlas:s.atlas?createAtlas(s.atlas):initial.atlas,inventory:readInventory(s.inventory)??initial.inventory,
    progression:readProgression(s.progression)??initial.progression,
    quests:readQuestlines(s.quests)??initial.quests};
}
