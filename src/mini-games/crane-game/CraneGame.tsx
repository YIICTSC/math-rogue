import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, Crosshair, Gem, RotateCcw, Sparkles } from 'lucide-react';
import { LanguageMode } from '../../types';
import { audioService } from '../../services/audioService';
import { assetUrl } from '../../utils/assetPaths';
import {
  CRANE_CHUTE_DROP_DURATION_MS,
  CRANE_CHUTE_X,
  CRANE_CARRY_DURATION_MS,
  CRANE_FALL_DURATION_MS,
  CRANE_REPLAY_COST,
  CRANE_PRIZES,
  clampCraneX,
  clampProgress,
  easeInOut,
  getCarryDropPoint,
  getHangingPrizeRotation,
  interpolateCraneX,
  getPrizePose,
  getCranePrizeArtPath,
  getCranePrize,
  selectCraneCabinetPrizes,
} from './craneGameEngine';
import type { CraneCatch, CranePrizeDefinition, CranePrizeId } from './craneGameEngine';
import { craneLocalized } from './craneRelics';
import './craneResult.css';

type CranePhase = 'AIM' | 'DROPPING' | 'CLOSING' | 'LIFTING' | 'CARRYING' | 'DROPPING_INTO_CHUTE' | 'FALLING' | 'RESULT';
type CraneDropReason = 'MISSED' | 'SLIPPED' | 'DELIVERED';

export interface CraneGameResult {
  outcome: 'WIN' | 'LOSE';
  reason: CraneDropReason;
  /** All prizes physically delivered during the event, including paid replays and chain drops. */
  prizeIds: CranePrizeId[];
  prizeLabel: string | null;
}

interface CraneGameProps {
  onBack: () => void;
  onCraneComplete?: (result: CraneGameResult) => void;
  onCraneReplay?: () => boolean;
  /** Current main-game wallet balance, shown when replay is available. */
  craneGold?: number;
  craneOwnedPrizes?: readonly CranePrizeId[];
  languageMode?: LanguageMode;
  eventMode?: boolean;
}

const copy = (mode: LanguageMode | string, ja: string, hira: string, en: string) => (
  mode === 'ENGLISH' ? en : mode === 'HIRAGANA' ? hira : ja
);

const SPRITE_SHEET = 'sprites/mini-games/crane-game/crane-game-sprites-4x4-alpha-v1.webp';
const HELD_PRIZE_SHEET = 'sprites/mini-games/crane-game/crane-game-held-prizes-3x2-alpha-v1.webp';
const CABINET_BACKGROUND = 'sprites/mini-games/crane-game/crane-game-cabinet-v2.webp';
const CLAW_TOP_Y = 7;
const CLAW_DROP_Y = 63;
const FALLING_START_Y = CLAW_TOP_Y + 24;
const FALLING_END_Y = 96;
const PRIZE_CONTACT_Y = CLAW_DROP_Y - 4;
const PRIZE_CONTACT_PADDING = 3;
const PRIZE_CHUTE_TRIGGER_X = CRANE_CHUTE_X + 3;
const KNOCKED_PRIZE_FALL_DURATION_MS = 560;
const KNOCKED_PRIZE_FALL_END_Y = 112;
const SLIPPED_PRIZE_SETTLE_Y = 91;
// A released prize can only knock a neighbour that is actually beside the
// outlet.  Keep the contact pocket close to the chute so distant prizes do not
// join the same chain by proximity alone.
const CHUTE_CHAIN_CONTACT_X = 11;
const CHUTE_CHAIN_CONTACT_Y = 11;
const PRIZE_LAYOUT_MIN_X = 27;
const PRIZE_LAYOUT_MAX_X = 88;
const PRIZE_LAYOUT_MIN_Y = 77;
const PRIZE_LAYOUT_MAX_Y = 90;
const PRIZE_LAYOUT_MIN_SPACING = 5.5;

type PrizeMotionStatus = 'FLOOR' | 'ROLLING' | 'FALLING' | 'REMOVED';

interface PrizeMotion {
  x: number;
  y: number;
  rotation: number;
  floorY: number;
  velocityX: number;
  angularVelocity: number;
  status: PrizeMotionStatus;
  rollStartedAt: number;
  fallStartedAt: number;
  fallStartY: number;
}

type PrizeMotionMap = Record<CranePrizeId, PrizeMotion>;
type CaughtMode = 'CLAW' | 'KNOCKED' | null;

const shufflePrizes = (prizes: CranePrizeDefinition[]): CranePrizeDefinition[] => {
  const shuffled = [...prizes];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
};

const createInitialPrizeMotions = (prizes: CranePrizeDefinition[]): PrizeMotionMap => {
  const placedX: number[] = [];
  const randomizedPrizes = shufflePrizes(prizes);
  const nextMotions = randomizedPrizes.map((prize) => {
    let x = PRIZE_LAYOUT_MIN_X + Math.random() * (PRIZE_LAYOUT_MAX_X - PRIZE_LAYOUT_MIN_X);
    for (let attempt = 0; attempt < 24; attempt += 1) {
      const candidate = PRIZE_LAYOUT_MIN_X + Math.random() * (PRIZE_LAYOUT_MAX_X - PRIZE_LAYOUT_MIN_X);
      if (placedX.every((existingX) => Math.abs(existingX - candidate) >= PRIZE_LAYOUT_MIN_SPACING)) {
        x = candidate;
        break;
      }
    }
    if (placedX.some(existingX => Math.abs(existingX - x) < PRIZE_LAYOUT_MIN_SPACING)) {
      for (let candidate = PRIZE_LAYOUT_MIN_X; candidate <= PRIZE_LAYOUT_MAX_X; candidate += PRIZE_LAYOUT_MIN_SPACING) {
        if (placedX.every(existingX => Math.abs(existingX - candidate) >= PRIZE_LAYOUT_MIN_SPACING)) {
          x = candidate;
          break;
        }
      }
    }
    placedX.push(x);
    const basePose = getPrizePose(prize, 0);
    const pose = {
      x,
      y: Math.max(PRIZE_LAYOUT_MIN_Y, Math.min(PRIZE_LAYOUT_MAX_Y, basePose.y + (Math.random() - 0.5) * 7)),
      rotation: basePose.rotation + (Math.random() - 0.5) * 24,
    };
    return [prize.id, {
      ...pose,
      floorY: pose.y,
      velocityX: 0,
      angularVelocity: 0,
      status: 'FLOOR' as const,
      rollStartedAt: 0,
      fallStartedAt: 0,
      fallStartY: pose.y,
    }];
  });
  return Object.fromEntries(nextMotions) as PrizeMotionMap;
};

const findAvailableCatchCandidate = (clawX: number, motions: PrizeMotionMap, prizes: CranePrizeDefinition[]): CraneCatch | null => {
  const candidates = prizes
    .filter((prize) => motions[prize.id].status === 'FLOOR')
    .map((prize) => {
      const motion = motions[prize.id];
      const pose = { x: motion.x, y: motion.y, rotation: motion.rotation };
      return { prize, pose, distance: Math.abs(pose.x - clawX) };
    })
    .filter((candidate) => candidate.distance <= candidate.prize.catchRadius)
    .sort((left, right) => left.distance - right.distance);
  return candidates[0] ?? null;
};

interface SpriteSheetProps {
  index: number;
  className?: string;
  style?: React.CSSProperties;
  sheet?: string;
  columns?: number;
  rows?: number;
  aspectRatio?: number;
  prizeId?: CranePrizeId;
}

const Sprite: React.FC<SpriteSheetProps> = ({ index, className = '', style, sheet, columns = 4, rows = 4, aspectRatio = 1, prizeId }) => {
  const column = index % columns;
  const row = Math.floor(index / columns);
  const isRedCapsule = index === 8 && (!sheet || sheet === SPRITE_SHEET) && columns === 4 && rows === 4;
  return (
    <span
      aria-hidden="true"
      data-crane-prize-id={prizeId}
      className={`crane-game-sprite${isRedCapsule ? ' crane-game-red-capsule' : ''} ${className}`}
      style={{
        backgroundImage: `url("${assetUrl(sheet ?? SPRITE_SHEET)}")`,
        backgroundPosition: `${(column / Math.max(1, columns - 1)) * 100}% ${(row / Math.max(1, rows - 1)) * 100}%`,
        backgroundSize: `${columns * 100}% ${rows * 100}%`,
        aspectRatio,
        ...style,
      }}
    />
  );
};

const HeldPrizeSprite: React.FC<SpriteSheetProps> = ({ index, className = '', style, sheet, columns = 3, rows = 2, aspectRatio = 1 }) => {
  const column = index % columns;
  const row = Math.floor(index / columns);
  return (
    <span
      aria-hidden="true"
      className={`crane-game-held-sprite ${className}`}
      style={{
        backgroundImage: `url("${assetUrl(sheet ?? HELD_PRIZE_SHEET)}")`,
        backgroundPosition: `${(column / Math.max(1, columns - 1)) * 100}% ${(row / Math.max(1, rows - 1)) * 100}%`,
        backgroundSize: `${columns * 100}% ${rows * 100}%`,
        aspectRatio,
        ...style,
      }}
    />
  );
};

const CraneGame: React.FC<CraneGameProps> = ({
  onBack,
  onCraneComplete,
  onCraneReplay,
  craneGold,
  craneOwnedPrizes,
  languageMode = 'JAPANESE',
  eventMode = false,
}) => {
  const [phase, setPhase] = useState<CranePhase>('AIM');
  const [activePrizes, setActivePrizes] = useState<CranePrizeDefinition[]>(() => selectCraneCabinetPrizes(eventMode ? craneOwnedPrizes : undefined));
  const resultDialog = useRef<HTMLDialogElement>(null);
  const resultTitle = useId();
  const [claw, setClaw] = useState({ x: 50, y: CLAW_TOP_Y });
  const [elapsedMs, setElapsedMs] = useState(0);
  const [caught, setCaught] = useState<CraneCatch | null>(null);
  const [caughtMode, setCaughtMode] = useState<CaughtMode>(null);
  const [catchStartedAt, setCatchStartedAt] = useState(0);
  const [dropReason, setDropReason] = useState<CraneDropReason>('MISSED');
  const [chuteDelivered, setChuteDelivered] = useState(false);
  const [bonusPrizeIds, setBonusPrizeIds] = useState<CranePrizeId[]>([]);
  const [deliveredPrizeIds, setDeliveredPrizeIds] = useState<CranePrizeId[]>([]);
  const [earlierPrizeIds, setEarlierPrizeIds] = useState<CranePrizeId[]>([]);
  const [replayDenied, setReplayDenied] = useState(false);
  const [prizeMotions, setPrizeMotions] = useState<PrizeMotionMap>(() => createInitialPrizeMotions(activePrizes));
  // The animation loop and the rendered sprites must read the same position.
  // Keeping the latest coordinates in a ref avoids state-updater side effects
  // causing the held composite to jump when a phase changes.
  const clawPositionRef = useRef({ x: 50, y: CLAW_TOP_Y });
  const activePrizesRef = useRef<CranePrizeDefinition[]>(activePrizes);
  const prizeMotionsRef = useRef<PrizeMotionMap>(prizeMotions);
  const contactedPrizeIds = useRef<Set<CranePrizeId>>(new Set());
  const chainContactedPrizeIds = useRef<Set<CranePrizeId>>(new Set());
  const bonusPrizeIdsRef = useRef<Set<CranePrizeId>>(new Set());
  const deliveredPrizeIdsRef = useRef<Set<CranePrizeId>>(new Set());
  const securedInEventRef = useRef<Set<CranePrizeId>>(new Set());
  const caughtRef = useRef<CraneCatch | null>(null);
  const caughtModeRef = useRef<CaughtMode>(null);
  const heldDirection = useRef<-1 | 0 | 1>(0);
  const lastDirection = useRef<-1 | 0 | 1>(0);
  const elapsedRef = useRef(0);
  const startedAt = useRef(performance.now());
  const carryStartedAt = useRef(0);
  const carryStartX = useRef(50);
  const carryDropPoint = useRef<number | null>(null);
  const chuteDropStartedAt = useRef(0);
  const fallStartedAt = useRef(0);
  const fallStartX = useRef(50);
  const finishSubmittedRef = useRef(false);
  const replaySubmittedRef = useRef(false);
  const [finishSubmitted, setFinishSubmitted] = useState(false);

  // Record every prize that actually reaches the outlet through both a ref and
  // state. The animation loop can cross the chute and finish the result on
  // adjacent frames; the ref makes the award idempotent while state drives the
  // result re-render. This is deliberately reset per attempt so prizes
  // removed on an earlier paid replay are not counted a second time.
  const registerDeliveredPrize = useCallback((prizeId: CranePrizeId) => {
    if (deliveredPrizeIdsRef.current.has(prizeId)
        || securedInEventRef.current.has(prizeId)
        || (eventMode && craneOwnedPrizes?.includes(prizeId))
        || !activePrizesRef.current.some(prize => prize.id === prizeId)) return;
    if (eventMode) securedInEventRef.current.add(prizeId);
    deliveredPrizeIdsRef.current.add(prizeId);
    setDeliveredPrizeIds((currentIds) => currentIds.includes(prizeId) ? currentIds : [...currentIds, prizeId]);
  }, [craneOwnedPrizes, eventMode]);

  // Record a chained/secondary prize as both a visible bonus and a delivered
  // prize. The two collections have separate UI purposes, but share the same
  // idempotent delivery record used by the result payload.
  const registerBonusPrize = useCallback((prizeId: CranePrizeId) => {
    if (!deliveredPrizeIdsRef.current.has(prizeId)
        || bonusPrizeIdsRef.current.has(prizeId)) return;
    bonusPrizeIdsRef.current.add(prizeId);
    setBonusPrizeIds((currentIds) => currentIds.includes(prizeId) ? currentIds : [...currentIds, prizeId]);
    registerDeliveredPrize(prizeId);
  }, [registerDeliveredPrize]);

  // Keep every prize awarded during this attempt as one ordered collection.
  // The primary catch, direct-contact rolls, and chute-chain prizes are all
  // shown in the result overlay, so a lucky multi-drop is never reduced to
  // only the first prize.
  const deliveredPrizes = useMemo<CranePrizeDefinition[]>(() => {
    // Merge the ref as well as state so the result can render the award on the
    // same frame that the falling animation reaches the outlet.
    const recordedDeliveredIds = Array.from(new Set([
      ...deliveredPrizeIds,
      ...deliveredPrizeIdsRef.current,
      ...bonusPrizeIds,
      ...bonusPrizeIdsRef.current,
    ]));
    if (caught) {
      const primaryIndex = recordedDeliveredIds.indexOf(caught.prize.id);
      if (primaryIndex > 0) recordedDeliveredIds.unshift(...recordedDeliveredIds.splice(primaryIndex, 1));
    }
    return recordedDeliveredIds.map(getCranePrize)
      .filter((prize): prize is CranePrizeDefinition => Boolean(prize));
  }, [bonusPrizeIds, caught, deliveredPrizeIds]);

  const attemptResult = useMemo<CraneGameResult>(() => ({
    outcome: deliveredPrizes.length ? 'WIN' : 'LOSE',
    reason: deliveredPrizes.length ? 'DELIVERED' : caught ? dropReason : 'MISSED',
    prizeIds: deliveredPrizes.map(prize => prize.id),
    prizeLabel: deliveredPrizes.length ? deliveredPrizes.map(prize => craneLocalized(prize.label, languageMode)).join(' ＋ ')
      : caught ? craneLocalized(caught.prize.label, languageMode) : null,
  }), [caught, deliveredPrizes, dropReason, languageMode]);

  const result = useMemo<CraneGameResult>(() => {
    if (!earlierPrizeIds.length) return attemptResult;
    const ids = [...new Set([...earlierPrizeIds, ...attemptResult.prizeIds])];
    return {
      outcome: 'WIN',
      reason: 'DELIVERED',
      prizeIds: ids,
      prizeLabel: ids.map(getCranePrize)
        .filter((prize): prize is CranePrizeDefinition => Boolean(prize))
        .map(prize => craneLocalized(prize.label, languageMode)).join(' ＋ '),
    };
  }, [attemptResult, earlierPrizeIds, languageMode]);

  const securedPrizes = result.prizeIds
    .map(getCranePrize)
    .filter((prize): prize is CranePrizeDefinition => Boolean(prize));
  const cabinetHasPrize = activePrizes.some(prize => prizeMotions[prize.id]?.status !== 'REMOVED'
    && !securedInEventRef.current.has(prize.id)
    && !(eventMode && craneOwnedPrizes?.includes(prize.id)));
  const runPrizeCount = useMemo(() => new Set([...(craneOwnedPrizes ?? []), ...result.prizeIds]).size,
    [craneOwnedPrizes, result.prizeIds]);

  const resetGame = useCallback(() => {
    finishSubmittedRef.current = false;
    setFinishSubmitted(false);
    heldDirection.current = 0;
    lastDirection.current = 0;
    startedAt.current = performance.now();
    elapsedRef.current = 0;
    setElapsedMs(0);
    caughtRef.current = null;
    caughtModeRef.current = null;
    setCaught(null);
    setCaughtMode(null);
    setCatchStartedAt(0);
    setDropReason('MISSED');
    setChuteDelivered(false);
    setBonusPrizeIds([]);
    bonusPrizeIdsRef.current = new Set();
    setDeliveredPrizeIds([]);
    deliveredPrizeIdsRef.current = new Set();
    carryStartedAt.current = 0;
    carryStartX.current = 50;
    carryDropPoint.current = null;
    chuteDropStartedAt.current = 0;
    fallStartedAt.current = 0;
    fallStartX.current = 50;
    contactedPrizeIds.current = new Set();
    chainContactedPrizeIds.current = new Set();
    // Paid attempts share the same shelf and preserve every earlier catch.
    // Free practice offers a fresh lineup rather than an empty spent cabinet.
    if (!eventMode) {
      securedInEventRef.current.clear();
      const prizes = selectCraneCabinetPrizes();
      const freshMotions = createInitialPrizeMotions(prizes);
      activePrizesRef.current = prizes;
      prizeMotionsRef.current = freshMotions;
      setActivePrizes(prizes);
      setPrizeMotions(freshMotions);
    } else {
      const ineligible = new Set([...securedInEventRef.current, ...(craneOwnedPrizes ?? [])]);
      const remaining = activePrizesRef.current.filter(prize => !ineligible.has(prize.id)
        && prizeMotionsRef.current[prize.id]?.status !== 'REMOVED');
      activePrizesRef.current = remaining;
      setActivePrizes(remaining);
    }
    const initialPosition = { x: 50, y: CLAW_TOP_Y };
    clawPositionRef.current = initialPosition;
    setClaw(initialPosition);
    setPhase('AIM');
    audioService.playSound('select');
  }, [craneOwnedPrizes, eventMode]);

  const replay = useCallback(() => {
    if (finishSubmittedRef.current || replaySubmittedRef.current || !eventMode || phase !== 'RESULT' || !onCraneReplay || !cabinetHasPrize) return;
    if (!onCraneReplay()) {
      setReplayDenied(true);
      audioService.playSound('wrong');
      return;
    }
    // Lock before changing phase so two rapid pointer/click events cannot
    // charge the replay fee twice while React is still batching the update.
    replaySubmittedRef.current = true;
    setReplayDenied(false);
    setEarlierPrizeIds(result.prizeIds);
    resetGame();
  }, [cabinetHasPrize, eventMode, onCraneReplay, phase, resetGame, result.prizeIds]);

  useEffect(() => {
    if (phase === 'AIM') replaySubmittedRef.current = false;
  }, [phase]);

  const dropClaw = useCallback(() => {
    if (phase !== 'AIM') return;
    heldDirection.current = 0;
    setPhase('DROPPING');
    audioService.playSound('select');
  }, [phase]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft' && phase === 'AIM') {
        event.preventDefault();
        heldDirection.current = -1;
        lastDirection.current = -1;
      } else if (event.key === 'ArrowRight' && phase === 'AIM') {
        event.preventDefault();
        heldDirection.current = 1;
        lastDirection.current = 1;
      } else if ((event.key === ' ' || event.key === 'Enter') && phase === 'AIM') {
        event.preventDefault();
        dropClaw();
      }
    };
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') heldDirection.current = 0;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [dropClaw, phase]);

  useEffect(() => {
    let closeTimer: number | null = null;
    if (phase === 'CLOSING') {
      // Keep the physics loop alive while the claw closes so a miss can still
      // push a nearby prize during the same visible attempt.
      closeTimer = window.setTimeout(() => setPhase('LIFTING'), 420);
    }
    if (phase === 'RESULT') {
      audioService.playSound(caught && chuteDelivered ? 'buff' : 'wrong');
      return () => {
        if (closeTimer !== null) window.clearTimeout(closeTimer);
      };
    }

    let frame = 0;
    let previous = performance.now();
    const tick = (now: number) => {
      const delta = Math.min(34, now - previous);
      previous = now;
      const elapsed = now - startedAt.current;
      elapsedRef.current = elapsed;
      setElapsedMs(elapsed);

      const current = clawPositionRef.current;
      let next = current;
      let nextPhase: CranePhase | null = null;
      let completedClawFall = false;

      if (phase === 'AIM') {
        const direction = heldDirection.current;
        if (direction !== 0) lastDirection.current = direction;
        next = { ...current, x: clampCraneX(current.x + direction * delta * 0.035) };
      } else if (phase === 'DROPPING') {
        const nextY = Math.min(CLAW_DROP_Y, current.y + delta * 0.052);
        next = { ...current, y: nextY };
        if (nextY >= CLAW_DROP_Y) {
          if (caughtModeRef.current === null) {
            const catchableCandidate = findAvailableCatchCandidate(current.x, prizeMotionsRef.current, activePrizesRef.current);
            caughtRef.current = catchableCandidate;
            caughtModeRef.current = catchableCandidate ? 'CLAW' : null;
            setCaught(catchableCandidate);
            setCaughtMode(catchableCandidate ? 'CLAW' : null);
            setCatchStartedAt(elapsed);
            setDropReason(catchableCandidate ? 'DELIVERED' : 'MISSED');
            setChuteDelivered(false);
            carryDropPoint.current = catchableCandidate ? getCarryDropPoint(Math.random(), catchableCandidate.prize) : null;
          }
          nextPhase = 'CLOSING';
        }
      } else if (phase === 'LIFTING') {
        const nextY = Math.max(CLAW_TOP_Y, current.y - delta * 0.043);
        next = { ...current, y: nextY };
        if (nextY <= CLAW_TOP_Y) {
          carryStartX.current = next.x;
          carryStartedAt.current = elapsed;
          nextPhase = 'CARRYING';
        }
      } else if (phase === 'CARRYING') {
        const carryProgress = clampProgress((elapsed - carryStartedAt.current) / CRANE_CARRY_DURATION_MS);
        const nextX = interpolateCraneX(carryStartX.current, CRANE_CHUTE_X, carryProgress);
        // Keep the carriage level after lifting. The generated held sprite is
        // one arm-and-prize image, so a shared, stable y coordinate keeps it
        // visibly attached while it travels to the chute.
        next = { ...current, x: nextX, y: CLAW_TOP_Y };
        if (caughtRef.current && caughtModeRef.current === 'CLAW' && carryDropPoint.current !== null && carryProgress >= carryDropPoint.current) {
          fallStartedAt.current = elapsed;
          fallStartX.current = nextX;
          setDropReason('SLIPPED');
          nextPhase = 'FALLING';
        } else if (caughtRef.current && caughtModeRef.current === 'CLAW' && carryProgress >= 1) {
          chuteDropStartedAt.current = elapsed;
          setDropReason('DELIVERED');
          nextPhase = 'DROPPING_INTO_CHUTE';
        } else if (!caughtRef.current && carryProgress >= 1) {
          // A miss still returns the empty claw to the chute before showing
          // the result, preserving the cabinet's full route.
          chuteDropStartedAt.current = elapsed;
          nextPhase = 'DROPPING_INTO_CHUTE';
        }
      } else if (phase === 'DROPPING_INTO_CHUTE') {
        const chuteProgress = clampProgress((elapsed - chuteDropStartedAt.current) / CRANE_CHUTE_DROP_DURATION_MS);
        next = { ...current, x: CRANE_CHUTE_X, y: CLAW_TOP_Y };
        if (chuteProgress >= 1) {
          fallStartedAt.current = elapsed;
          fallStartX.current = CRANE_CHUTE_X;
          nextPhase = 'FALLING';
        }
      } else if (phase === 'FALLING') {
        const fallProgress = clampProgress((elapsed - fallStartedAt.current) / CRANE_FALL_DURATION_MS);
        next = {
          ...current,
          x: interpolateCraneX(fallStartX.current, CRANE_CHUTE_X, Math.min(1, fallProgress * 0.8)),
          y: CLAW_TOP_Y,
        };
        if (fallProgress >= 1) {
          setChuteDelivered(dropReason === 'DELIVERED' || caughtModeRef.current === 'KNOCKED');
          nextPhase = 'RESULT';
          completedClawFall = true;
        }
      }

      const currentMotions = prizeMotionsRef.current;
      const nextMotions = { ...currentMotions };
      let prizeMotionsChanged = false;

      // Commit the caught prize's final position before the result screen. A
      // slipped prize settles back onto the floor where it fell; a delivered
      // prize stays removed from the bay when the player tries again.
      if (completedClawFall && caughtRef.current && caughtModeRef.current === 'CLAW') {
        const prize = caughtRef.current.prize;
        const motion = nextMotions[prize.id];
        const finalRotation = caughtRef.current.pose.rotation
          + 72
          + getHangingPrizeRotation(0, Math.max(0, elapsed - catchStartedAt), lastDirection.current);
        nextMotions[prize.id] = {
          ...motion,
          x: dropReason === 'SLIPPED' ? clampCraneX(fallStartX.current) : CRANE_CHUTE_X,
          y: dropReason === 'SLIPPED' ? Math.min(SLIPPED_PRIZE_SETTLE_Y, FALLING_END_Y) : KNOCKED_PRIZE_FALL_END_Y,
          rotation: finalRotation,
          status: dropReason === 'SLIPPED' ? 'FLOOR' : 'REMOVED',
          velocityX: 0,
          angularVelocity: 0,
          fallStartY: dropReason === 'SLIPPED' ? SLIPPED_PRIZE_SETTLE_Y : KNOCKED_PRIZE_FALL_END_Y,
        };
        if (dropReason !== 'SLIPPED') registerDeliveredPrize(prize.id);
        prizeMotionsChanged = true;
      }

      // A near miss is a physical impact, not a disappearing attempt. The
      // closest prize is reserved for a true catch; only the single closest
      // neighbouring prize receives an impulse, so one touch does not send the
      // whole pile flying.
      if (phase === 'DROPPING' && next.y >= PRIZE_CONTACT_Y && caughtModeRef.current === null) {
        const candidateAtDrop = findAvailableCatchCandidate(current.x, nextMotions, activePrizesRef.current);
        let closestContact: { prize: CranePrizeDefinition; motion: PrizeMotion; distance: number; contactRange: number } | null = null;
        for (const prize of activePrizesRef.current) {
          const motion = nextMotions[prize.id];
          if (motion.status !== 'FLOOR' || contactedPrizeIds.current.has(prize.id)) continue;
          if (candidateAtDrop?.prize.id === prize.id) continue;
          const contactRange = prize.catchRadius + PRIZE_CONTACT_PADDING;
          const distance = Math.abs(motion.x - next.x);
          if (distance > contactRange) continue;
          if (!closestContact || distance < closestContact.distance) {
            closestContact = { prize, motion, distance, contactRange };
          }
        }
        if (closestContact) {
          const { prize, motion, distance, contactRange } = closestContact;
          const pushDirection = motion.x === next.x
            ? (lastDirection.current === 1 ? 1 : -1)
            : Math.sign(motion.x - next.x);
          const closeness = clampProgress(1 - distance / contactRange);
          // A light brush should only rotate/nudge the prize; a hard, centered
          // hit can still send it all the way toward the outlet. A rare strong
          // impact keeps the outcome surprising without making every touch a
          // full-bay roll.
          const luckyImpact = Math.random() < 0.16;
          const pushSpeed = luckyImpact
            ? 0.038 + closeness * 0.012
            : 0.008 + closeness * 0.03;
          nextMotions[prize.id] = {
            ...motion,
            status: 'ROLLING',
            velocityX: pushDirection * pushSpeed,
            angularVelocity: pushDirection * (0.035 + closeness * 0.055),
            rollStartedAt: elapsed,
          };
          contactedPrizeIds.current.add(prize.id);
          prizeMotionsChanged = true;
        }
      }

      // A prize released over the chute can physically bump a neighbouring
      // prize before it disappears. Limit the hit to the chute-side pocket and
      // one closest target so a single drop creates a believable chain, not a
      // pile-wide cascade.
      if (
        phase === 'FALLING'
        && dropReason === 'DELIVERED'
        && caughtRef.current
        && caughtModeRef.current === 'CLAW'
      ) {
        const releaseProgress = clampProgress((elapsed - fallStartedAt.current) / CRANE_FALL_DURATION_MS);
        const releasedY = FALLING_START_Y + (FALLING_END_Y - FALLING_START_Y) * easeInOut(releaseProgress);
        if (releasedY >= CLAW_DROP_Y + 5) {
          const primaryPrizeId = caughtRef.current.prize.id;
          let closestChainTarget: { prize: CranePrizeDefinition; motion: PrizeMotion; distance: number } | null = null;
          for (const prize of activePrizesRef.current) {
            const motion = nextMotions[prize.id];
            if (prize.id === primaryPrizeId || chainContactedPrizeIds.current.has(prize.id)) continue;
            if (motion.status !== 'FLOOR' && motion.status !== 'ROLLING') continue;
            if (motion.x > CRANE_CHUTE_X + CHUTE_CHAIN_CONTACT_X) continue;
            const horizontalDistance = Math.abs(motion.x - fallStartX.current);
            const verticalDistance = Math.abs(motion.y - releasedY);
            if (horizontalDistance > CHUTE_CHAIN_CONTACT_X || verticalDistance > CHUTE_CHAIN_CONTACT_Y) continue;
            const distance = horizontalDistance + verticalDistance;
            if (!closestChainTarget || distance < closestChainTarget.distance) {
              closestChainTarget = { prize, motion, distance };
            }
          }
          if (closestChainTarget) {
            const { prize, motion } = closestChainTarget;
            nextMotions[prize.id] = {
              ...motion,
              status: 'ROLLING',
              velocityX: -0.042,
              angularVelocity: -0.08,
              rollStartedAt: elapsed,
            };
            chainContactedPrizeIds.current.add(prize.id);
            prizeMotionsChanged = true;
          }
        }
      }

      let knockedPrizeAtChute: { prize: CranePrizeDefinition; pose: PrizeMotion } | null = null;
      for (const prize of activePrizesRef.current) {
        const motion = nextMotions[prize.id];
        if (motion.status === 'ROLLING') {
          const friction = Math.pow(0.04, delta / 1000);
          let velocityX = motion.velocityX * friction;
          let x = motion.x + motion.velocityX * delta;
          if (x >= 93) {
            x = 93;
            velocityX = -Math.abs(velocityX) * 0.28;
          }
          const rollingMs = elapsed - motion.rollStartedAt;
          const bob = Math.abs(Math.sin(rollingMs / 85)) * Math.min(1.2, Math.abs(velocityX) * 18);
          const updated: PrizeMotion = {
            ...motion,
            x,
            y: motion.floorY - bob,
            rotation: motion.rotation + motion.angularVelocity * delta,
            velocityX,
            angularVelocity: motion.angularVelocity * friction,
          };

          if (velocityX < 0 && x <= PRIZE_CHUTE_TRIGGER_X) {
            updated.status = 'FALLING';
            updated.x = CRANE_CHUTE_X;
            updated.y = motion.floorY;
            updated.fallStartedAt = elapsed;
            updated.fallStartY = motion.floorY;
            updated.velocityX = 0;
            updated.angularVelocity = -0.12;
            knockedPrizeAtChute = { prize, pose: updated };
          } else if (Math.abs(velocityX) < 0.0005 && rollingMs > 220) {
            updated.status = 'FLOOR';
            updated.y = motion.floorY;
            updated.velocityX = 0;
            updated.angularVelocity = 0;
          }
          nextMotions[prize.id] = updated;
          prizeMotionsChanged = true;
        } else if (motion.status === 'FALLING') {
          const fallProgress = clampProgress((elapsed - motion.fallStartedAt) / KNOCKED_PRIZE_FALL_DURATION_MS);
          const updated: PrizeMotion = {
            ...motion,
            x: CRANE_CHUTE_X,
            y: motion.fallStartY + (KNOCKED_PRIZE_FALL_END_Y - motion.fallStartY) * easeInOut(fallProgress),
            rotation: motion.rotation + 0.24 * delta,
          };
          if (fallProgress >= 1) {
            updated.status = 'REMOVED';
            const primaryPrizeId = caughtRef.current?.prize.id;
            const isSecondaryDelivery = Boolean(
              primaryPrizeId
              && primaryPrizeId !== prize.id
              && (caughtModeRef.current === 'CLAW' || caughtModeRef.current === 'KNOCKED'),
            );
            registerDeliveredPrize(prize.id);
            if (isSecondaryDelivery || chainContactedPrizeIds.current.has(prize.id)) registerBonusPrize(prize.id);
            if (caughtModeRef.current === 'KNOCKED' && caughtRef.current?.prize.id === prize.id) {
              setChuteDelivered(true);
              nextPhase = 'RESULT';
            }
          }
          nextMotions[prize.id] = updated;
          prizeMotionsChanged = true;
        }
      }

      if (knockedPrizeAtChute && !caughtRef.current && caughtModeRef.current === null) {
        const { prize, pose } = knockedPrizeAtChute;
        const knockedCatch: CraneCatch = {
          prize,
          pose: { x: pose.x, y: pose.y, rotation: pose.rotation },
          distance: 0,
        };
        caughtRef.current = knockedCatch;
        caughtModeRef.current = 'KNOCKED';
        setCaught(knockedCatch);
        setCaughtMode('KNOCKED');
        setCatchStartedAt(elapsed);
        setDropReason('DELIVERED');
      }

      // Commit the result only after the primary route and every other
      // physically affected prize have settled.  In particular, a chute
      // chain can finish after the intended prize has already passed the
      // outlet, and a slipped primary can coexist with a secondary win.  By
      // waiting on all other ROLLING/FALLING motions here, the current attempt
      // can record a secondary-only drop or both prizes instead of confirming
      // the result on the first falling object.
      if (nextPhase === 'RESULT') {
        // When the arm misses, there is no resolved primary id yet.  Still
        // wait for any prize it brushed to settle, because that prize may be
        // the only one that reaches the outlet and therefore the only win for
        // this attempt.
        const resolvedPrizeId = caughtRef.current?.prize.id;
        const otherPrizeStillMoving = activePrizesRef.current.some((prize) => (
          prize.id !== resolvedPrizeId
          && (nextMotions[prize.id].status === 'ROLLING' || nextMotions[prize.id].status === 'FALLING')
        ));
        // A near-miss prize becomes the temporary primary as soon as it
        // crosses the chute lip, but it is not awarded until its own fall
        // animation reaches the bottom.  Do not let an empty-claw result on
        // the same frame skip that final delivery step.
        const resolvedPrizeStillFalling = Boolean(
          resolvedPrizeId
          && caughtModeRef.current === 'KNOCKED'
          && nextMotions[resolvedPrizeId]?.status === 'FALLING',
        );
        if (otherPrizeStillMoving || resolvedPrizeStillFalling) nextPhase = null;
      }

      if (prizeMotionsChanged) {
        prizeMotionsRef.current = nextMotions;
        setPrizeMotions(nextMotions);
      }
      clawPositionRef.current = next;
      setClaw(next);
      if (nextPhase) setPhase(nextPhase);
      frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(frame);
      if (closeTimer !== null) window.clearTimeout(closeTimer);
    };
  }, [caught, caughtMode, catchStartedAt, chuteDelivered, dropReason, phase, registerBonusPrize, registerDeliveredPrize]);

  const beginMove = (direction: -1 | 1) => {
    if (phase !== 'AIM') return;
    heldDirection.current = direction;
    lastDirection.current = direction;
  };
  const stopMove = () => { heldDirection.current = 0; };
  const nudgeMove = (direction: -1 | 1) => {
    if (phase !== 'AIM') return;
    lastDirection.current = direction;
    const next = { ...clawPositionRef.current, x: clampCraneX(clawPositionRef.current.x + direction * 5) };
    clawPositionRef.current = next;
    setClaw(next);
  };

  const renderPrize = (prize: CranePrizeDefinition) => {
    const motion = prizeMotions[prize.id];
    const isPrizeCaught = caught?.prize.id === prize.id;
    const isDelivered = isPrizeCaught && chuteDelivered;
    if (isDelivered || motion.status === 'REMOVED') return null;

    const isFalling = isPrizeCaught && (
      phase === 'FALLING' || (phase === 'RESULT' && dropReason === 'SLIPPED')
    ) || motion.status === 'FALLING';
    const isHeld = isPrizeCaught && caughtMode === 'CLAW' && !isFalling && phase !== 'RESULT';
    // Once caught, the floor sprite is replaced by one ImageGen-held sprite so
    // the arm and the prize share one transform during the full lift/carry route.
    if (isHeld) return null;
    const pose = isPrizeCaught && caught ? caught.pose : motion;

    if (isFalling) {
      const isKnockedFall = motion.status === 'FALLING';
      const fallProgress = isKnockedFall
        ? clampProgress((elapsedMs - motion.fallStartedAt) / KNOCKED_PRIZE_FALL_DURATION_MS)
        : phase === 'FALLING'
          ? clampProgress((elapsedMs - fallStartedAt.current) / CRANE_FALL_DURATION_MS)
          : 1;
      const x = isKnockedFall ? motion.x : fallStartX.current;
      const y = isKnockedFall
        ? motion.y
        : FALLING_START_Y + ((dropReason === 'SLIPPED' ? SLIPPED_PRIZE_SETTLE_Y : FALLING_END_Y) - FALLING_START_Y) * easeInOut(fallProgress);
      const rotation = isKnockedFall
        ? motion.rotation
        : pose.rotation
          + fallProgress * 72
          + getHangingPrizeRotation(0, Math.max(0, elapsedMs - catchStartedAt), lastDirection.current);
      return (
        <Sprite
          key={prize.id}
          prizeId={prize.id}
          index={prize.spriteIndex}
          className="crane-game-prize is-falling"
          sheet={prize.spriteSheet}
          columns={prize.spriteColumns}
          rows={prize.spriteRows}
          aspectRatio={prize.spriteAspectRatio}
          style={{ left: `${x}%`, top: `${y}%`, transform: `translate(-50%, -50%) rotate(${rotation}deg)` }}
        />
      );
    }

    return (
      <Sprite
        key={prize.id}
        prizeId={prize.id}
        index={prize.spriteIndex}
        className={`crane-game-prize${motion.status === 'ROLLING' ? ' is-rolling' : ''}`}
        sheet={prize.spriteSheet}
        columns={prize.spriteColumns}
        rows={prize.spriteRows}
        aspectRatio={prize.spriteAspectRatio}
        style={{ left: `${pose.x}%`, top: `${pose.y}%`, transform: `translate(-50%, -50%) rotate(${pose.rotation}deg)` }}
      />
    );
  };

  const finish = useCallback(() => {
    if (finishSubmittedRef.current) return;
    finishSubmittedRef.current = true;
    setFinishSubmitted(true);
    if (onCraneComplete) onCraneComplete(result);
    else onBack();
  }, [onBack, onCraneComplete, result]);

  const leave = () => {
    if (phase === 'RESULT' || (eventMode && result.prizeIds.length > 0)) finish();
    else onBack();
  };

  useEffect(() => {
    if (phase !== 'RESULT') return;
    const dialog = resultDialog.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    dialog.querySelector<HTMLElement>('[data-gamepad-initial-choice]')?.focus({ preventScroll: true });
    return () => { if (dialog.open) dialog.close(); };
  }, [phase]);

  const isHoldingPrize = Boolean(caught && caughtMode === 'CLAW' && (
    phase === 'CLOSING'
    || phase === 'LIFTING'
    || phase === 'CARRYING'
    || phase === 'DROPPING_INTO_CHUTE'
  ));
  const hasRollingPrize = activePrizes.some((prize) => prizeMotions[prize.id].status === 'ROLLING');
  const hasKnockedPrizeFalling = activePrizes.some((prize) => prizeMotions[prize.id].status === 'FALLING');

  return (
    <main className="crane-game-screen" data-gamepad-initial-scope="crane-game">
      <div className="crane-game-machine" style={{ backgroundImage: `url("${assetUrl(CABINET_BACKGROUND)}")` }}>
        <button type="button" className="crane-game-back" onClick={leave} aria-label={copy(languageMode, '戻る', 'もどる', 'Back')}>
          <ArrowLeft size={18} />
        </button>

        <header className="crane-game-marquee">
          <span>{copy(languageMode, '放課後クレーン', 'ほうかご クレーン', 'AFTER-SCHOOL CRANE')}</span>
          <small>{eventMode ? copy(languageMode, '初回無料・リプレイ100G', 'しょかい むりょう・リプレイ100G', 'FIRST PLAY FREE · REPLAY 100G') : copy(languageMode, 'フリープレイ', 'フリー プレイ', 'FREE PLAY')}</small>
        </header>

        <section className="crane-game-chamber" aria-label={copy(languageMode, 'クレーンゲームの景品台', 'クレーンゲームの けいひんだい', 'Crane game prize bay')}>
          <div className="crane-game-cable" style={{ left: `${claw.x}%`, height: `${claw.y + 7}%` }} />
          {activePrizes.map(renderPrize)}
          {isHoldingPrize && caught ? (
            <HeldPrizeSprite
              index={caught.prize.heldSpriteIndex}
              className="crane-game-held-prize"
              sheet={caught.prize.heldSpriteSheet}
              columns={caught.prize.heldSpriteColumns}
              rows={caught.prize.heldSpriteRows}
              aspectRatio={caught.prize.heldSpriteAspectRatio}
              style={{
                left: `${claw.x}%`,
                top: `${claw.y}%`,
              }}
            />
          ) : (
            <Sprite
              index={phase === 'AIM' || phase === 'DROPPING' ? 1 : 2}
              className="crane-game-claw"
              style={{ left: `${claw.x}%`, top: `${claw.y}%` }}
            />
          )}
          {phase === 'AIM' && <div className="crane-game-aim-line" style={{ left: `${claw.x}%` }} />}
        </section>

        <div className="crane-game-status" role="status" aria-live="polite">
          {phase === 'AIM' && copy(languageMode, '左右で狙って、ボタンでアームを下ろそう！', 'さゆうで ねらって、ボタンで アームを おろそう！', 'Aim with Left/Right, then drop the claw!')}
          {phase === 'DROPPING' && (hasRollingPrize
            ? copy(languageMode, 'ガツン！景品が転がった！', 'ガツン！けいひんが ころがった！', 'THUD! The prize rolled!')
            : copy(languageMode, 'アーム降下中…', 'アーム こうかちゅう…', 'Claw descending…'))}
          {phase === 'CLOSING' && (hasKnockedPrizeFalling
            ? copy(languageMode, '搬出口へ滑り込んだ！', 'はんしゅつぐちへ すべりこんだ！', 'A prize slid into the outlet!')
            : hasRollingPrize
              ? copy(languageMode, '景品が転がっている…', 'けいひんが ころがっている…', 'The prize is rolling…')
              : copy(languageMode, 'キャッチ！', 'キャッチ！', 'GRAB!'))}
          {phase === 'LIFTING' && copy(languageMode, '持ち上げ中…', 'もちあげちゅう…', 'Lifting…')}
          {phase === 'CARRYING' && copy(languageMode, '獲得口へ運搬中…', 'かくとくぐちへ うんぱんちゅう…', 'Carrying to the chute…')}
          {phase === 'DROPPING_INTO_CHUTE' && copy(languageMode, '獲得口でリリース！', 'かくとくぐちで リリース！', 'Releasing over the chute!')}
          {phase === 'FALLING' && (bonusPrizeIds.length > 0
            ? copy(languageMode, '連鎖で景品も落下！', 'れんさで けいひんも らっか！', 'A second prize fell in too!')
            : dropReason === 'DELIVERED'
              ? copy(languageMode, '獲得口へ落下！', 'かくとくぐちへ らっか！', 'Dropping into the chute!')
              : copy(languageMode, '景品が落下！', 'けいひんが らっか！', 'The prize slipped!'))}
        </div>

        <div className="crane-game-controls" aria-label={copy(languageMode, '操作ボタン', 'そうさ ボタン', 'Controls')}>
          <button type="button" aria-label={copy(languageMode, '左へ動かす', 'ひだりへ うごかす', 'Move left')} onPointerDown={() => beginMove(-1)} onPointerUp={stopMove} onPointerCancel={stopMove} onPointerLeave={stopMove} onClick={() => nudgeMove(-1)} disabled={phase !== 'AIM'}>
            <ChevronLeft />
          </button>
          <button type="button" aria-label={copy(languageMode, '右へ動かす', 'みぎへ うごかす', 'Move right')} onPointerDown={() => beginMove(1)} onPointerUp={stopMove} onPointerCancel={stopMove} onPointerLeave={stopMove} onClick={() => nudgeMove(1)} disabled={phase !== 'AIM'}>
            <ChevronRight />
          </button>
          <button
            type="button"
            data-gamepad-initial-choice
            className="crane-game-drop"
            onClick={dropClaw}
            disabled={phase !== 'AIM'}
          >
            <Crosshair />
            <span>{copy(languageMode, 'おろす', 'おろす', 'DROP')}</span>
          </button>
        </div>

      </div>
      {phase === 'RESULT' && (
        <dialog
          ref={resultDialog}
          className="crane-relic-result"
          data-outcome={attemptResult.outcome.toLowerCase()}
          aria-labelledby={resultTitle}
          data-gamepad-modal
          data-gamepad-navigation-root
          onCancel={event => { event.preventDefault(); finish(); }}
        >
          <header className="crane-relic-result-header">
            {attemptResult.outcome === 'WIN' ? <Sparkles aria-hidden="true" /> : <Crosshair aria-hidden="true" />}
            <div>
              <small>{copy(languageMode, '放課後クレーン', 'ほうかご クレーン', 'AFTER-SCHOOL CRANE')}</small>
              <h2 id={resultTitle}>{attemptResult.outcome === 'WIN'
                ? eventMode ? copy(languageMode, 'レリック獲得！', 'レリック ゲット！', 'RELIC FOUND!')
                  : copy(languageMode, '景品ゲット！', 'けいひん ゲット！', 'PRIZE GET!')
                : attemptResult.reason === 'SLIPPED'
                  ? copy(languageMode, '途中でポロリ…', 'とちゅうで ポロリ…', 'SLIPPED ON THE WAY…')
                  : copy(languageMode, 'おしい！', 'おしい！', 'SO CLOSE!')}</h2>
            </div>
          </header>
          <div className="crane-relic-result-content">
            {attemptResult.outcome === 'LOSE' && (
              <div className="crane-relic-result-miss">
                {caught && (
                  <img
                    src={assetUrl(getCranePrizeArtPath(caught.prize.id))}
                    alt={craneLocalized(caught.prize.label, languageMode)}
                    draggable={false}
                    width={76}
                    height={76}
                  />
                )}
                <p>{attemptResult.reason === 'SLIPPED'
                  ? copy(languageMode, '景品が獲得口の手前で落ちました。', 'けいひんが かくとくぐちの てまえで おちました。', 'The prize fell just before the chute.')
                  : copy(languageMode, '今回のアームは景品に届きませんでした。', 'こんかいの アームは けいひんに とどきませんでした。', 'The claw did not reach a prize this time.')}</p>
              </div>
            )}
            {securedPrizes.length > 0 && (
              <>
                <p className="crane-relic-result-caption"><Gem size={15} aria-hidden="true" />
                  {eventMode
                    ? copy(languageMode, 'このイベントで獲得したレリック', 'このイベントで てにいれた レリック', 'Relics secured in this event')
                    : copy(languageMode, '練習プレイ：レリックは本編に追加されません', 'れんしゅうでは レリックは ふえません', 'Practice only: prizes do not go into the collection')}
                </p>
                <ul className="crane-relic-result-list">
                  {securedPrizes.map(prize => (
                    <li key={prize.id} data-crane-result-prize={prize.id}>
                      <img src={assetUrl(getCranePrizeArtPath(prize.id))} alt="" width={96} height={96} draggable={false} />
                      <div>
                        <strong>{craneLocalized(prize.label, languageMode)}</strong>
                        {eventMode && <span>{craneLocalized(prize.permanentEffect.label, languageMode)}</span>}
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
          {eventMode && (
            <div className="crane-relic-result-replay-info">
              <p>{copy(languageMode, '所持G', 'しょじG', 'G ON HAND')}: {craneGold ?? 0}G</p>
              <p>{copy(languageMode, 'この冒険の景品', 'この ぼうけんの けいひん', 'THIS ADVENTURE')}: {runPrizeCount}/{CRANE_PRIZES.length}</p>
              {!cabinetHasPrize && <p>{runPrizeCount === CRANE_PRIZES.length
                ? copy(languageMode, 'この冒険の景品をすべて集めました。', 'この ぼうけんの けいひんを ぜんぶ あつめました。', 'All prizes collected in this adventure.')
                : copy(languageMode, 'この台の景品はすべて取りました。', 'この だいの けいひんは ぜんぶ とりました。', 'This cabinet is empty.')}</p>}
              {replayDenied && (
                <p role="status">{copy(languageMode, `リプレイには${CRANE_REPLAY_COST}G必要です。`, `リプレイには${CRANE_REPLAY_COST}G ひつようです。`, `You need ${CRANE_REPLAY_COST}G to replay.`)}</p>
              )}
            </div>
          )}
          <footer className="crane-relic-result-actions">
            {eventMode && cabinetHasPrize && (
              <button type="button" onClick={replay} disabled={!onCraneReplay || finishSubmitted}>
                <RotateCcw size={16} /> {copy(languageMode, `リプレイ（${CRANE_REPLAY_COST}G）`, `リプレイ（${CRANE_REPLAY_COST}G）`, `REPLAY (${CRANE_REPLAY_COST}G)`)}
              </button>
            )}
            {!eventMode && (
              <button type="button" onClick={resetGame}>
                <RotateCcw size={16} /> {copy(languageMode, 'もう一度', 'もういちど', 'PLAY AGAIN')}
              </button>
            )}
            <button type="button" className="crane-relic-result-claim" data-gamepad-initial-choice onClick={finish} disabled={finishSubmitted}>
              {eventMode
                ? securedPrizes.length > 0
                  ? copy(languageMode, '受け取って進む', 'うけとって すすむ', 'CLAIM & CONTINUE')
                  : copy(languageMode, 'マップへ戻る', 'マップへ もどる', 'RETURN TO MAP')
                : copy(languageMode, '終了', 'おわる', 'FINISH')}
            </button>
          </footer>
        </dialog>
      )}
    </main>
  );
};

export default CraneGame;
