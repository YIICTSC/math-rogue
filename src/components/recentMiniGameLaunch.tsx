import { createContext, useContext, useEffect } from 'react';

// No context when an invite, assignment, preview or mode is outside the launcher.
export const RecentMiniGameLaunch = createContext<(() => void) | undefined>(undefined);

/** Call with the game's real playable state, never with "title shown" or "lobby joined". */
export function useRecentMiniGameGameplay(active: boolean): void {
    const markGameplay = useContext(RecentMiniGameLaunch);
    useEffect(() => {
        if (active) markGameplay?.();
    }, [active, markGameplay]);
}
