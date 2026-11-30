import { useEffect, useRef } from 'react';
import type { MiniGameRankingId } from '../../data/miniGameRankings';
import { recordMiniGameScore } from '../../services/miniGameRankingRecords';
import type { GameKind, HomeGameWorld } from '../gakuro-craft/homeGames';

const furnitureScores: Partial<Record<GameKind, MiniGameRankingId>> = {
  arcade: 'home_arcade_score',
  rhythm: 'home_rhythm_score',
  bowling: 'home_bowling_score',
  darts: 'home_darts_score',
  skyadventure: 'home_sky_score',
};

export function useFurnitureRankings(world: Pick<HomeGameWorld, 'games' | 'preview'> | undefined, playerId: string) {
  const activeGames = useRef(new Set<string>());
  useEffect(() => {
    const next = new Set<string>();
    if (playerId && world && !world.preview) {
      for (const game of Object.values(world.games || {})) {
        const seat = game.players.indexOf(playerId);
        const ranking = furnitureScores[game.kind];
        if (seat < 0 || !ranking || (game.kind === 'darts' && !game.arranged)) continue;
        if (game.phase === 'playing') next.add(game.key);
        if (game.phase === 'finished' && activeGames.current.has(game.key)) {
          recordMiniGameScore(ranking, game.scores[seat]);
        }
      }
    }
    activeGames.current = next;
  }, [world, playerId]);
}

type RankedMatch = {
  id: string;
  phase: string;
  reason: string;
  winner: number | null;
  teams: [number, number | null];
  tutorial?: unknown;
};

export function useSportWinRanking(
  ranking: MiniGameRankingId, session: object | null, phase: string | undefined,
  match: RankedMatch | null | undefined, side: 0 | 1 | undefined,
) {
  const recorded = useRef({ session, matches: new Set<string>() });
  useEffect(() => {
    if (recorded.current.session !== session || phase === 'lobby') recorded.current = { session, matches: new Set() };
    if (!session || side === undefined || !match || match.phase !== 'finished' || match.tutorial ||
      match.winner === null || match.winner !== match.teams[side] ||
      match.reason === 'bye' || match.reason === 'forfeit' || recorded.current.matches.has(match.id)) return;
    recorded.current.matches.add(match.id);
    recordMiniGameScore(ranking, 1);
  }, [ranking, session, phase, match, side]);
}
