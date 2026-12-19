import { POCKET_STARTER_CAMPAIGNS } from './rounds';
import type { PocketCampaignPack } from './campaignModel';
export const POCKET_CAMPAIGNS:PocketCampaignPack={...POCKET_STARTER_CAMPAIGNS};
export const POCKET_CAMPAIGN_KEYS=Object.keys(POCKET_CAMPAIGNS);
