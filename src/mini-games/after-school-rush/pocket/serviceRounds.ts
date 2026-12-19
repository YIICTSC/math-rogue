import type {Entry} from '../catalog';
import {craneRush,CRANE_CAMPAIGN} from './serviceCrane.ts';
import {valveRush,VALVE_CAMPAIGN} from './serviceValves.ts';
import type {PocketCampaignPack} from './campaignModel';

export const POCKET_SERVICE_ROUNDS:readonly {category:'timing'|'planning';entry:Entry}[]=[
 {category:'timing',entry:{chapter:3,key:'yard/greenhouse-valve-shift',game:valveRush}},
 {category:'planning',entry:{chapter:2,key:'store/magnet-lost-found',game:craneRush}},
];
export const POCKET_SERVICE_EDITIONS:PocketCampaignPack={
 'yard/greenhouse-valve-shift':{stages:VALVE_CAMPAIGN},
 'store/magnet-lost-found':{stages:CRANE_CAMPAIGN},
};

