import IllustratedMiniGameEntry from '../mini-games/shared/IllustratedMiniGameEntry';
import { PlacementTcgBgmScope } from '../mini-games/placement-tcg/placementTcgBgm';

import React from 'react';
import { deferredScreen } from '../utils/deferredScreen';
import { canLaunchReChronicle, isDebugMiniGameScreen, RE_CHRONICLE_GAME, type MiniGameUnlockProgress } from '../miniGameConfig';
import { DEBUG_FEATURES_ENABLED, DISTRIBUTION_PLATFORM } from '../config/runtime';
import { AnswerMode, AssignmentAnswerResult, AssignmentPayload, GameMode, GameScreen, LanguageMode, MiniGameDebugPreview } from '../types';
import type { CraneGameResult } from '../mini-games/crane-game/CraneGame';
import type { CranePrizeId } from '../mini-games/crane-game/craneGameEngine';
const SchoolClash = deferredScreen(() => import('../mini-games/school-clash/SchoolClash'));
const InsideLine = deferredScreen(() => import('../mini-games/inside-line/InsideLine'));
const StarRescue = deferredScreen(() => import('../mini-games/star-rescue/StarRescue'));
const GakuroMonsters = deferredScreen(() => import('../mini-games/gakuro-monsters/GakuroMonsters'));
const Windletter = deferredScreen(() => import('../mini-games/windletter/Windletter'));
const ReChronicle = deferredScreen(() => import('../mini-games/re-chronicle/ReChronicle'), {
    pending: ({ languageMode, onBack }) => (
        <section className="h-full grid place-content-center gap-4 bg-slate-950 p-6 text-center text-slate-100" data-re-chronicle-loading>
            <p role="status">{languageMode === 'ENGLISH' ? 'Loading RE:CHRONICLE…' : languageMode === 'HIRAGANA' ? 'リクロニクルを よみこんでいます…' : 'リクロニクルを読み込んでいます…'}</p>
            <button type="button" className="rounded border border-slate-500 px-6 py-3" onClick={onBack}>
                {languageMode === 'ENGLISH' ? 'Back to mini-games' : languageMode === 'HIRAGANA' ? 'ミニゲームに もどる' : 'ミニゲームに戻る'}
            </button>
        </section>
    ),
});
const GakuroGear = deferredScreen(() => import('../mini-games/gakurogear/VrTitle'));
const FlightSchool = deferredScreen(() => import('../mini-games/flight-school/FlightSchool'));
const GakuroFantasia = deferredScreen(() => import('../mini-games/gakuro-fantasia/GakuroFantasia'));
const ArduboySimulator = deferredScreen(() => import('../mini-games/arduboy/ArduboySimulator'));
const GakuroIsland = deferredScreen(() => import('../mini-games/gakuro-island/GakuroIsland'));
const KotobaLife = deferredScreen(() => import('../mini-games/kotoba-life/KotobaLife'));
const PokerGameScreen = deferredScreen(() => import('./PokerGameScreen'));
const TraditionalGames = deferredScreen(() => import('../mini-games/traditional-games/TraditionalGames'));
const CardClub = deferredScreen(() => import('../mini-games/card-club/CardClub'));
const AfterSchoolRush = deferredScreen(() => import('../mini-games/after-school-rush/AfterSchoolRush'), {
    pending: ({ languageMode, onBack }) => (
        <section className="h-full grid place-content-center gap-4 bg-slate-950 p-6 text-center text-slate-100" data-rush-loading>
            <p role="status">{languageMode === 'ENGLISH' ? 'Loading Mini-game Rush…' : languageMode === 'HIRAGANA' ? 'ミニゲームラッシュを よみこんでいます…' : 'ミニゲームラッシュを読み込んでいます…'}</p>
            <button type="button" className="rounded border border-slate-500 px-6 py-3" onClick={onBack}>
                {languageMode === 'ENGLISH' ? 'Back to mini-games' : languageMode === 'HIRAGANA' ? 'ミニゲームに もどる' : 'ミニゲームに戻る'}
            </button>
        </section>
    ),
});
const PixelRpg = deferredScreen(() => import('../mini-games/pixel-rpg/PixelRpg'));
const SchoolyardSurvivorScreen = deferredScreen(() => import('./SchoolyardSurvivorScreen'));
const LanternWar = deferredScreen(() => import('../mini-games/lantern-war/LanternWar'));
const StarTide = deferredScreen(() => import('../mini-games/star-tide/StarTide'));
const SchoolDungeonRPG = deferredScreen(() => import('./SchoolDungeonRPG'));
const SchoolDungeonRPG2 = deferredScreen(() => import('./SchoolDungeonRPG2'));
const KochoShowdown = deferredScreen(() => import('./KochoShowdown'));
const PaperPlaneBattle = deferredScreen(() => import('./PaperPlaneBattle'));
const GoHomeDash = deferredScreen(() => import('./GoHomeDash'));
const TriviaMiniGameScreen = deferredScreen(() => import('./TriviaMiniGameScreen'));
const PlacementTcgGame = deferredScreen(() => import('../mini-games/placement-tcg/PlacementTcgGame'));
const ShogiMiniGame = deferredScreen(() => import('../mini-games/shogi/ShogiMiniGame'));
const SchoolTrpg = deferredScreen(() => import('../mini-games/school-trpg/SchoolTrpgEntry'));
const CraneGame = deferredScreen(() => import('../mini-games/crane-game/CraneGame'));

interface MiniGameRouterProps {
    screen: GameScreen;
    onBack: () => void;
    onFinish?: (result: 'WIN' | 'LOSE') => void;
    problemMode: GameMode;
    problemModePool?: string[];
    answerMode?: AnswerMode;
    modeCorrectCounts?: Record<string, number>;
    modeMasteryMap?: Record<string, boolean>;
    assignment?: AssignmentPayload | null;
    onAnswerResult?: (result: AssignmentAnswerResult) => void;
    languageMode?: LanguageMode;
    inviteCode?: string;
    debugPreview?: MiniGameDebugPreview;
    isUiPreview?: boolean;
    debugMode?: boolean;
    unlockProgress?: MiniGameUnlockProgress;
    onCraneComplete?: (result: CraneGameResult) => void;
    onCraneReplay?: () => boolean;
    craneGold?: number;
    craneOwnedPrizes?: readonly CranePrizeId[];
    craneEventMode?: boolean;
}

export interface MiniGameComponentProps {
    onBack: () => void;
    onFinish?: (result: 'WIN' | 'LOSE') => void;
    problemMode: GameMode;
    problemModePool?: string[];
    answerMode?: AnswerMode;
    modeCorrectCounts?: Record<string, number>;
    modeMasteryMap?: Record<string, boolean>;
    assignment?: AssignmentPayload | null;
    onAnswerResult?: (result: AssignmentAnswerResult) => void;
    languageMode?: LanguageMode;
    inviteCode?: string;
    debugPreview?: MiniGameDebugPreview;
    isUiPreview?: boolean;
    gameScreen?: GameScreen;
    onCraneComplete?: (result: CraneGameResult) => void;
    onCraneReplay?: () => boolean;
    craneGold?: number;
    craneOwnedPrizes?: readonly CranePrizeId[];
    eventMode?: boolean;
}

/**
 * 個別のミニゲームコンポーネントとGameScreenの対応表
 * 今後ミニゲームが増えた場合は、ここに追加するだけでApp.tsxを触らずに済みます
 */
const MINI_GAME_MAP: Partial<Record<GameScreen, React.ComponentType<MiniGameComponentProps>>> = {
    [GameScreen.MINI_GAME_FLIGHT_SCHOOL]: FlightSchool,
    [GameScreen.MINI_GAME_WINDLETTER]: Windletter,
    [GameScreen.MINI_GAME_RE_CHRONICLE]: ReChronicle,
    [GameScreen.MINI_GAME_KOTOBA_LIFE]: KotobaLife,
    [GameScreen.MINI_GAME_GAKURO_ISLAND]: GakuroIsland,
    [GameScreen.MINI_GAME_GAKUROGEAR]: GakuroGear,
    [GameScreen.MINI_GAME_POKER]: PokerGameScreen,
    [GameScreen.MINI_GAME_CARD_CLUB]: CardClub,
    [GameScreen.MINI_GAME_TRADITIONAL]: TraditionalGames,
    [GameScreen.MINI_GAME_AFTER_SCHOOL_RUSH]: AfterSchoolRush,
    [GameScreen.MINI_GAME_PIXEL_RPG]: PixelRpg,
    [GameScreen.MINI_GAME_SURVIVOR]: SchoolyardSurvivorScreen,
    [GameScreen.MINI_GAME_STAR_TIDE]: StarTide,
    [GameScreen.MINI_GAME_LANTERN_WAR]: LanternWar,
    [GameScreen.MINI_GAME_DUNGEON]: SchoolDungeonRPG,
    [GameScreen.MINI_GAME_DUNGEON_2]: SchoolDungeonRPG2,
    [GameScreen.MINI_GAME_KOCHO]: KochoShowdown,
    [GameScreen.MINI_GAME_PAPER_PLANE]: PaperPlaneBattle,
    [GameScreen.MINI_GAME_GO_HOME]: GoHomeDash,
    [GameScreen.MINI_GAME_STONE_GLOW]: TriviaMiniGameScreen,
    [GameScreen.MINI_GAME_SCHOOL_TRPG]: SchoolTrpg,
    [GameScreen.MINI_GAME_LEARNING_TCG]: PlacementTcgGame,
    [GameScreen.MINI_GAME_SHOGI]: ShogiMiniGame,
    [GameScreen.MINI_GAME_GO]: TriviaMiniGameScreen,
    [GameScreen.MINI_GAME_CHESS]: TriviaMiniGameScreen,
    [GameScreen.MINI_GAME_MAHJONG]: TriviaMiniGameScreen,
    [GameScreen.MINI_GAME_CRANE]: CraneGame,
};

const MiniGameRouter: React.FC<MiniGameRouterProps> = ({ screen, onBack, onFinish, problemMode, problemModePool, answerMode, modeCorrectCounts, modeMasteryMap, assignment, onAnswerResult, languageMode, inviteCode, debugPreview, isUiPreview, debugMode, unlockProgress, onCraneComplete, onCraneReplay, craneGold, craneOwnedPrizes, craneEventMode }) => {
    const isFantasia = screen === GameScreen.MINI_GAME_GAKURO_FANTASIA;
    const rescue = screen === GameScreen.MINI_GAME_STAR_RESCUE;
    if (isDebugMiniGameScreen(screen) && (debugMode !== true || (rescue && (!DEBUG_FEATURES_ENABLED || DISTRIBUTION_PLATFORM !== 'web')))) {
        const en = languageMode === 'ENGLISH', hi = languageMode === 'HIRAGANA';
        return <section className="h-full grid place-content-center gap-4 text-center text-white bg-slate-950" data-fantasia-unavailable>
            <p>{en?'This prototype is only available in debug mode.':hi?'この しさくばんは デバッグモードだけで あそべます。':'この試作版はデバッグモードでのみ起動できます。'}</p>
            <button type="button" onClick={onBack}>{en?'Back to mini-games':hi?'ミニゲームに もどる':'ミニゲームに戻る'}</button>
        </section>;
    }
    if (screen === GameScreen.MINI_GAME_RE_CHRONICLE && !canLaunchReChronicle(unlockProgress, debugMode === true)) {
        const en = languageMode === 'ENGLISH', hi = languageMode === 'HIRAGANA';
        const n = RE_CHRONICLE_GAME.threshold;
        return <section className="h-full grid place-content-center gap-4 text-center text-white bg-slate-950" data-re-chronicle-locked>
            <p>{en?`Get ${n} correct answers in total across any units to play.`:hi?`どの たんげんでも、あわせて ${n}もん せいかいすると あそべるよ。`:`どの単元でも、合計${n}問正解すると遊べます。`}</p>
            <button type="button" onClick={onBack}>{en?'Back to mini-games':hi?'ミニゲームに もどる':'ミニゲームに戻る'}</button>
        </section>;
    }
    if (screen === GameScreen.MINI_GAME_SCHOOL_CLASH) {
        return <React.Suspense fallback={null}><SchoolClash onBack={onBack} languageMode={languageMode} /></React.Suspense>;
    }
    if (screen === GameScreen.MINI_GAME_INSIDE_LINE) {
        return <React.Suspense fallback={null}><InsideLine onBack={onBack} languageMode={languageMode} /></React.Suspense>;
    }
    if (rescue) {
        return <React.Suspense fallback={null}><StarRescue onExit={onBack} languageMode={languageMode} /></React.Suspense>;
    }
    if (screen === GameScreen.MINI_GAME_GAKURO_MONSTERS) {
        // The research log is local to this prototype. No assignment, ranking or reward callbacks.
        return <React.Suspense fallback={null}><GakuroMonsters onExit={onBack} languageMode={languageMode ?? 'JAPANESE'} problemMode={problemMode} problemModePool={problemModePool} answerMode={answerMode} /></React.Suspense>;
    }
    if (screen === GameScreen.MINI_GAME_ARDUBOY) {
        return <React.Suspense fallback={null}><ArduboySimulator onBack={onBack} languageMode={languageMode ?? 'JAPANESE'} /></React.Suspense>;
    }
    if (isFantasia) {
        return <React.Suspense fallback={null}><GakuroFantasia onBack={onBack} languageMode={languageMode ?? 'JAPANESE'} /></React.Suspense>;
    }
    const Component = MINI_GAME_MAP[screen];

    if (!Component) {
        console.error(`No component registered for mini-game screen: ${screen}`);
        return (
            <div className="w-full h-full flex flex-col items-center justify-center bg-black text-white p-4 text-center">
                <p className="text-red-500 font-bold mb-4 text-xl">Mini-Game Component Not Found</p>
                <button onClick={onBack} className="bg-gray-800 px-6 py-2 rounded">Back</button>
            </div>
        );
    }

    const entry = (
        <IllustratedMiniGameEntry key={screen} screen={screen} languageMode={languageMode} onBack={onBack}
          bypass={!!debugPreview || isUiPreview || craneEventMode}>
        <React.Suspense fallback={null}><Component
            onBack={onBack}
            onFinish={onFinish}
            problemMode={problemMode}
            problemModePool={problemModePool}
            answerMode={answerMode}
            modeCorrectCounts={modeCorrectCounts}
            modeMasteryMap={modeMasteryMap}
            assignment={assignment}
            onAnswerResult={onAnswerResult}
            languageMode={languageMode}
            inviteCode={inviteCode}
            debugPreview={debugPreview}
            isUiPreview={isUiPreview}
            gameScreen={screen}
            onCraneComplete={onCraneComplete}
            onCraneReplay={onCraneReplay}
            craneGold={craneGold}
            craneOwnedPrizes={craneOwnedPrizes}
            eventMode={craneEventMode}
        /></React.Suspense></IllustratedMiniGameEntry>
    );
    // The TCG keeps one BGM scope across the illustrated cover and its own title.
    return screen === GameScreen.MINI_GAME_LEARNING_TCG
        ? <PlacementTcgBgmScope>{entry}</PlacementTcgBgmScope>
        : entry;
};

export default MiniGameRouter;
