import { playPlacementCard, type PlacementBattle } from './placementTcgEngine';

export type PlacementDestination = Readonly<{ ok: boolean; message?: string }>;

/** The reducer resolves a scratch copy. Never publish its speculative board, log,
 * hidden hand, draws, or effect results to UI. Recompute for the selected card +
 * settled board only, and still run the authoritative action on confirmation.
 */
export function getPlacementDestinations(
  battle: PlacementBattle,
  handIndex: number,
): readonly PlacementDestination[] {
  return battle.player.lanes.map((_, laneIndex) => {
    const { ok, message } = playPlacementCard(battle, 'player', handIndex, laneIndex);
    return { ok, message };
  });
}
