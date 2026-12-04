import { isMiniGameUnlocked, MINI_GAMES, type MiniGameUnlockProgress } from '../miniGameConfig';
import type { GameScreen } from '../types';

export const RECENT_MINI_GAME_KEY = 'learning_rogue_recent_mini_game_v1';

function regularGame(id: string) {
    return MINI_GAMES.find(game => game.id === id && !game.categoryOnly);
}

// Deliberately ignore debug unlocks, unknown/removed IDs and title-only categories.
export function getRecentMiniGame(id: string | null, progress: MiniGameUnlockProgress) {
    const game = id ? regularGame(id) : undefined;
    return game && isMiniGameUnlocked(game, progress) ? { id: game.id, game } : null;
}

export function getRecentMiniGameIdForScreen(screen: GameScreen): string | undefined {
    return MINI_GAMES.find(game => game.screen === screen && !game.categoryOnly)?.id;
}

type ReadStore = Pick<Storage, 'getItem'>;
type WriteStore = Pick<Storage, 'setItem'>;

export function readRecentMiniGame(getStorage: () => ReadStore = () => window.localStorage): string | null {
    try {
        const value = getStorage().getItem(RECENT_MINI_GAME_KEY);
        return value && regularGame(value) ? value : null;
    } catch {
        return null;
    }
}

export function writeRecentMiniGame(id: string, progress: MiniGameUnlockProgress, getStorage: () => WriteStore = () => window.localStorage): boolean {
    if (!getRecentMiniGame(id, progress)) return false;
    try {
        getStorage().setItem(RECENT_MINI_GAME_KEY, id);
        return true;
    } catch {
        return false;
    }
}
