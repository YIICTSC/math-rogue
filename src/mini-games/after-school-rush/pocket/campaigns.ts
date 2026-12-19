import { POCKET_STARTER_CAMPAIGNS } from './rounds';
import { POCKET_MOTION_CAMPAIGNS } from './motion';
import { POCKET_PUZZLE_EDITIONS } from './puzzleEditions';
import type { PocketCampaignPack } from './campaignModel';
export const POCKET_CAMPAIGNS:PocketCampaignPack={...POCKET_STARTER_CAMPAIGNS,...POCKET_MOTION_CAMPAIGNS,...POCKET_PUZZLE_EDITIONS};
export const POCKET_CAMPAIGN_KEYS=Object.keys(POCKET_CAMPAIGNS);
