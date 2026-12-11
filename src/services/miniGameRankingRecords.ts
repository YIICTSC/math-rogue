import { MINI_GAME_RANKINGS, type MiniGameRankingId } from '../data/miniGameRankings';

const KEY = 'learning_rogue_mini_game_rankings_v1';
const JST_OFFSET_MS = 9 * 60 * 60 * 1000;
export const MINI_GAME_RANKING_CHANGED = 'learning-rogue:mini-game-ranking-changed';

type Scores = Partial<Record<MiniGameRankingId, number>>;
type Records = { lifetime: Scores; days: Record<string, Scores>; cardGamesWon: string[] };

const dateKey = (timestamp: number) => new Date(timestamp + JST_OFFSET_MS).toISOString().slice(0, 10);

export function readMiniGameRankingRecords(): Records {
  try {
    const stored = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (stored?.lifetime && stored?.days && Array.isArray(stored.cardGamesWon)) return stored;
  } catch { /* The player can keep playing if storage is unavailable. */ }
  return { lifetime: {}, days: {}, cardGamesWon: [] };
}

function saveRecords(records: Records) {
  try {
    localStorage.setItem(KEY, JSON.stringify(records));
    window.dispatchEvent(new Event(MINI_GAME_RANKING_CHANGED));
  } catch { /* Ranking storage must not interrupt the game. */ }
}

export function recordMiniGameScore(id: MiniGameRankingId, score: number, timestamp = Date.now()) {
  const metric = MINI_GAME_RANKINGS.find(item => item.id === id);
  const value = Math.floor(score);
  if (!metric || !Number.isSafeInteger(value) || value <= 0 || value > metric.limit) return;
  const records = readMiniGameRankingRecords();
  const previous = records.lifetime[id] || 0;
  const combine = (old: number) => metric.aggregation === 'sum' ? Math.min(metric.limit, old + value) : Math.max(old, value);
  if (metric.aggregation !== 'all') {
    const key = dateKey(timestamp);
    const day = records.days[key] ??= {};
    const old = day[id] || 0;
    if (combine(old) === old && combine(previous) === previous) return;
    day[id] = combine(old);
    // The longest rolling period is a 56-day season. Lifetime totals are stored separately.
    const cutoff = dateKey(timestamp - 56 * 86400000);
    for (const date of Object.keys(records.days)) if (date < cutoff) delete records.days[date];
  } else if (value <= previous) return;
  records.lifetime[id] = combine(previous);
  saveRecords(records);
}

export function recordCardClubWin(gameId: string) {
  const records = readMiniGameRankingRecords();
  if (records.cardGamesWon.includes(gameId)) return;
  records.cardGamesWon.push(gameId);
  records.lifetime.card_club_games_won = records.cardGamesWon.length;
  saveRecords(records);
}

export function collectMiniGameRankingScores(records: Records, start: number, now: number, lifetime: boolean): Scores {
  const scores: Scores = {};
  for (const metric of MINI_GAME_RANKINGS) {
    if (!lifetime && metric.aggregation === 'all') continue;
    const value = lifetime ? records.lifetime[metric.id] || 0 : Object.entries(records.days)
      .filter(([key]) => key >= dateKey(start) && key <= dateKey(now))
      .reduce((current, [, day]) => {
        const next = day[metric.id] || 0;
        return metric.aggregation === 'sum' ? current + next : Math.max(current, next);
      }, 0);
    if (Number.isSafeInteger(value) && value > 0) scores[metric.id] = Math.min(value, metric.limit);
  }
  return scores;
}
