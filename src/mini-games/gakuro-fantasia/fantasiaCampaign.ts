import {initialLivingWorld,readLivingWorld,type LivingWorld} from './fantasiaLivingWorld';
import {createAtlas,type AtlasState} from './fantasiaAtlas';
import {newInventory,readInventory,type Inventory} from './fantasiaInventory';
import {initialProgression,readProgression,progressionStats} from './fantasiaProgression';
import {readQuestlines,type Questlines} from './fantasiaQuestlines';

export type FantasiaCampaign={
  version:1; living:LivingWorld; atlas:AtlasState; inventory:Inventory; progression:ReturnType<typeof initialProgression>; quests:Questlines; field?:FieldRecord; borrowed?:boolean;
};
export function newFantasiaCampaign():FantasiaCampaign {
  return {version:1,living:initialLivingWorld(),atlas:createAtlas({discovered:['start']}),inventory:newInventory(),progression:initialProgression(),quests:{version:1,decisions:[]}};
}
export function readFantasiaCampaign(raw:unknown):FantasiaCampaign|undefined {
  if(!raw||typeof raw!=='object'||!('version' in raw)||raw.version!==1)return;
  const initial=newFantasiaCampaign(), s=raw as Partial<FantasiaCampaign>;
  const campaign:FantasiaCampaign={version:1,living:readLivingWorld(s.living)??initial.living,atlas:s.atlas?createAtlas(s.atlas):initial.atlas,inventory:readInventory(s.inventory)??initial.inventory,
    progression:readProgression(s.progression)??initial.progression,
    quests:readQuestlines(s.quests)??initial.quests};
  if(s.field&&typeof s.field==='object'&&!Array.isArray(s.field))campaign.field=readFieldRecord({...campaign,field:s.field});
  if(s.borrowed===true)campaign.borrowed=true;
  return campaign;
}

// Stable save IDs, deliberately independent of encounter presentation and coordinates.
const FIELD_IDS = ['briar','mist','slate','ember'] as const;
export type FieldRecord = {health:number; focus:number; defeated:string[]};
type FieldVitals = Pick<FieldRecord,'health'|'focus'>;

export function readFieldRecord(c:FantasiaCampaign):FieldRecord {
  const max=progressionStats(c.progression);
  const field=c.field;
  const defeated=Array.isArray(field?.defeated)?field.defeated:[];
  const bounded=(value:unknown,lower:number,upper:number)=>
    typeof value==='number'&&Number.isFinite(value)?Math.max(lower,Math.min(upper,Math.floor(value))):upper;
  // Only durable values cross the save boundary. Downed heroes return to safety
  // before a checkpoint is written, so never resume in an unplayable state.
  return {
    health:bounded(field?.health,1,max.health),
    focus:bounded(field?.focus,0,max.focus),
    defeated:FIELD_IDS.filter(id=>defeated.includes(id)),
  };
}

export function withFieldRecord(c:FantasiaCampaign,vitals:FieldVitals,defeatedId?:string):FantasiaCampaign {
  if(!Number.isFinite(vitals.health)||vitals.health<=0||!Number.isFinite(vitals.focus))return c;
  const {defeated}=readFieldRecord(c);
  if(defeatedId)defeated.push(defeatedId);
  return {...c,field:readFieldRecord({...c,field:{health:vitals.health,focus:vitals.focus,defeated}})};
}

export function restField(c:FantasiaCampaign):FantasiaCampaign {
  return withFieldRecord(c,progressionStats(c.progression));
}
