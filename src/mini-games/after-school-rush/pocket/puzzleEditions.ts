import type { PocketCampaignPack } from './campaignModel';
import { INK_CAMPAIGN } from './puzzleCampaignInk.ts';
import { SIGNAL_CAMPAIGN } from './puzzleCampaignSignal.ts';

/** Full school-lab and rooftop adventures refer back to the same two Rush rounds. */
export const POCKET_PUZZLE_EDITIONS:PocketCampaignPack={
  'lab/twin-signal-patch':{stages:SIGNAL_CAMPAIGN},
  'roof/comet-ink-relay':{stages:INK_CAMPAIGN},
};

