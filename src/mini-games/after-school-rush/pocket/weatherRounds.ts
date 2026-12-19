import type {Entry} from '../catalog';
import type {PocketCampaignPack} from './campaignModel';
import {GARDEN_CAMPAIGN,gardenRush} from './rainpostGarden';
import {SHAFT_CAMPAIGN,shaftRush} from './pressurePocket';
export const POCKET_WEATHER_ROUNDS:readonly {category:'timing'|'planning';entry:Entry}[]=[
  {category:'planning',entry:{chapter:8,key:'roof/rainpost-garden',game:gardenRush}},
  {category:'timing',entry:{chapter:5,key:'lab/pressure-pocket-descent',game:shaftRush}},
];
export const POCKET_WEATHER_EDITIONS:PocketCampaignPack={
  'roof/rainpost-garden':{stages:GARDEN_CAMPAIGN},
  'lab/pressure-pocket-descent':{stages:SHAFT_CAMPAIGN},
};
