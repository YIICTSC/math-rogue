
import React, { useState, useRef, useEffect, useId } from 'react';
import { ArrowLeft, Gamepad2, AlertTriangle, Trash2, Lock, SlidersHorizontal } from 'lucide-react';
import { audioService } from '../services/audioService';
import { canLaunchReChronicle, isMiniGameUnlocked, MINI_GAMES, DEBUG_MINI_GAMES, FANTASIA_DEBUG_GAME, isDebugMiniGameScreen, MiniGameConfig } from '../miniGameConfig';
import { DEBUG_FEATURES_ENABLED, DISTRIBUTION_PLATFORM, OFFLINE_DISTRIBUTABLE } from '../config/runtime';
import { GameScreen, LanguageMode } from '../types';
import { assetUrl } from '../utils/assetPaths';
import MusicCreatorDialog, { musicCreatorCopy } from '../music-creator/MusicCreatorDialog';
import './miniGameLauncher.css';
import './minigame-lock-dialog.css';
import { MINI_GAME_LAUNCHER_ICONS } from './miniGameLauncherIcons';
import { trans } from '../utils/textUtils';

const QuizShow = React.lazy(() => import('../quiz-show/QuizShow'));
const FantasiaCardArt = React.lazy(() => import('../mini-games/gakuro-fantasia/FantasiaCardArt'));

interface MiniGameSelectScreenProps {
  onSelect: (screen: GameScreen) => void;
  onBack: () => void;
  totalMathCorrect: number;
  mainClearCount: number;
  isDebug: boolean;
  debugMode?: boolean;
  languageMode: LanguageMode;
}

type MiniGameSpriteDefinition = {
  src: string;
  columns: number;
  rows: number;
  index: number;
  cell?: number;
  gap?: number;
  offsetX?: number;
  offsetY?: number;
  assetVersion?: string;
  photographic?: boolean;
};

const MINI_GAME_SPRITE_ICONS: Record<string, MiniGameSpriteDefinition> = {
  PIXEL_RPG: { src: 'sprites/pixel-rpg/menu-icon.webp', columns: 1, rows: 1, index: 0 },
  LANTERN_WAR: { src:'sprites/lantern-war/menu-icon.webp',columns:1,rows:1,index:0 },
  FLIGHT_SCHOOL: { src: 'sprites/flight-school/menu-icon.webp', columns: 1, rows: 1, index: 0, photographic: true },
  KOTOBA_LIFE: { src: 'sprites/kotoba-life/menu-icon.webp', columns: 1, rows: 1, index: 0, photographic: true },
  GAKURO_ISLAND: { src: 'sprites/mini-game-titles/gakuro-island-menu-icon.webp', columns: 1, rows: 1, index: 0, photographic: true },
  STAR_TIDE: { src: 'sprites/star-tide/menu-icon.webp', columns: 1, rows: 1, index: 0 },
  CARD_CLUB: { src: 'sprites/card-club/menu-icon.webp', columns: 1, rows: 1, index: 0 },
  TRADITIONAL: { src: 'sprites/traditional-games/disc-red.webp', columns: 1, rows: 1, index: 0, photographic: true },
  GO_HOME: { src: 'sprites/go-home-dash-8-loop-grid.webp', columns: 8, rows: 1, index: 2 },
  SURVIVOR: { src: 'sprites/schoolyard-survivor/menu-icon.webp', columns: 1, rows: 1, index: 0, photographic: true },
  POKER: { src: 'sprites/after-school-poker-card-ornaments.webp', columns: 8, rows: 2, index: 0 },
  DUNGEON: { src: 'sprites/furai-sfc-v2-hero-base-5x5.webp', columns: 5, rows: 5, index: 0, cell: 72, gap: 16 },
  KOCHO: { src: 'sprites/kocho-hero-actions-01.webp', columns: 5, rows: 5, index: 0 },
  PAPER_PLANE: { src: 'sprites/paper-plane/pilots-02.webp', columns: 5, rows: 5, index: 1, offsetX: -12, offsetY: 2, assetVersion: '20260831-bleedfix-v2' },
  DUNGEON_2: { src: 'sprites/furai-shogakusei2-card-sheet.webp', columns: 6, rows: 5, index: 0, cell: 72, gap: 16 },
  STONE_GLOW: { src: 'sprites/backgrounds/mini-games/badges/stone-glow.png', columns: 1, rows: 1, index: 0 },
  SCHOOL_TRPG: { src: 'sprites/backgrounds/mini-games/badges/school-trpg.png', columns: 1, rows: 1, index: 0 },
  LEARNING_TCG: { src: 'sprites/backgrounds/mini-games/badges/learning-tcg.png', columns: 1, rows: 1, index: 0 },
  SHOGI: { src: 'sprites/backgrounds/mini-games/badges/shogi.png', columns: 1, rows: 1, index: 0 },
  GO: { src: 'sprites/backgrounds/mini-games/badges/go.png', columns: 1, rows: 1, index: 0 },
  CHESS: { src: 'sprites/backgrounds/mini-games/badges/chess.png', columns: 1, rows: 1, index: 0 },
  MAHJONG: { src: 'sprites/backgrounds/mini-games/badges/mahjong.png', columns: 1, rows: 1, index: 0 },
};

export const MiniGameSpriteIcon: React.FC<{
  game: MiniGameConfig;
  className?: string;
}> = ({ game, className = 'h-7 w-7 md:h-9 md:w-9' }) => {
  const sprite = MINI_GAME_SPRITE_ICONS[game.id];
  const fallbackIcon = <game.icon size={24} className="text-white fill-current md:w-7 md:h-7" />;

  if (!sprite) return fallbackIcon;

  const col = sprite.index % sprite.columns;
  const row = Math.floor(sprite.index / sprite.columns);
  const src = `${assetUrl(sprite.src)}${sprite.assetVersion ? `?v=${encodeURIComponent(sprite.assetVersion)}` : ''}`;

  if (sprite.cell && sprite.gap) {
    const sheetWidth = sprite.gap + sprite.columns * (sprite.cell + sprite.gap);
    const sheetHeight = sprite.gap + sprite.rows * (sprite.cell + sprite.gap);
    const sx = sprite.gap + col * (sprite.cell + sprite.gap);
    const sy = sprite.gap + row * (sprite.cell + sprite.gap);

    return (
      <div className={`relative ${className} overflow-hidden`} style={{ imageRendering: 'pixelated' }}>
        <div
          className="absolute bg-no-repeat"
          style={{
            left: `-${(sx / sprite.cell) * 100}%`,
            top: `-${(sy / sprite.cell) * 100}%`,
            width: `${(sheetWidth / sprite.cell) * 100}%`,
            height: `${(sheetHeight / sprite.cell) * 100}%`,
            backgroundImage: `url("${src}")`,
            backgroundSize: '100% 100%',
            imageRendering: 'pixelated',
            transform: `translate(${sprite.offsetX ?? 0}%, ${sprite.offsetY ?? 0}%)`,
          }}
        />
      </div>
    );
  }

  return (
    <div
      className={`${className} bg-no-repeat`}
      style={{
        backgroundImage: `url("${src}")`,
        backgroundSize: sprite.photographic ? 'cover' : `${sprite.columns * 100}% ${sprite.rows * 100}%`,
        backgroundPosition: sprite.photographic ? 'center' : `${sprite.columns === 1 ? 0 : (col / (sprite.columns - 1)) * 100}% ${sprite.rows === 1 ? 0 : (row / (sprite.rows - 1)) * 100}%`,
        imageRendering: sprite.photographic ? 'auto' : 'pixelated',
        transform: `translate(${sprite.offsetX ?? 0}%, ${sprite.offsetY ?? 0}%)`,
      }}
    />
  );
};

// Keep the full official names as the accessible labels. These two-line captions
// are intentionally shorter so no game needs a wider tile than its neighbor.
const LAUNCHER_CAPTIONS: Record<string, readonly [string, string, string]> = {
  MUSIC_CREATOR: ['音楽\nクリエイト', 'Music\nCreator', 'おんがく\nすたじお'],
  CARD_CLUB: ['トランプ集', 'Card Club', 'とらんぷしゅう'],
  TRADITIONAL: ['伝統ゲーム集', 'Traditional\nGames', 'でんとう\nあそび'],
  KOTOBA_LIFE: ['ことば日和', 'Kotoba Life', 'ことばびより'],
  GAKURO_ISLAND: ['学ロ\nアイランド', 'Gakuro Island', 'がくろ\nあいらんど'],
  AFTER_SCHOOL_RUSH: ['ミニゲーム\nラッシュ', 'Mini-game\nRush', 'みにげーむ\nらっしゅ'],
  GO_HOME: ['帰宅ダッシュ', 'Home Dash', 'きたく\nだっしゅ'],
  SURVIVOR: ['校庭\nサバイバー', 'Schoolyard\nSurvivor', 'こうてい\nさばいばー'],
  POKER: ['放課後\nポーカー', 'After-school\nPoker', 'ほうかご\nぽーかー'],
  DUNGEON: ['ダンジョンズ', 'Dungeons', 'だんじょんず'],
  KOCHO: ['校長対決', 'Principal\nDuel', 'こうちょう\nたいけつ'],
  PAPER_PLANE: ['紙飛行機\nバトル', 'Paper Plane\nBattle', 'かみひこうき\nばとる'],
  DUNGEON_2: ['ダンジョン2', 'Dungeons 2', 'だんじょんず2'],
  STAR_TIDE: ['星潮の航路', 'Star Tide', 'ほししおの\nこうろ'],
  LANTERN_WAR: ['継界戦記', 'Lantern War', 'けいかい\nせんき'],
  FLIGHT_SCHOOL: ['フライト\nスクール', 'Flight School', 'ふらいと\nすくーる'],
  PIXEL_RPG: ['知識の旅人', 'Knowledge\nTravelers', 'ちしきの\nたびびと'],
  SHOGI: ['ミニ将棋', 'Mini Shogi', 'みにしょうぎ'],
  GO: ['九路盤 囲碁', '9×9 Go', '9ろばん\nいご'],
  CHESS: ['スクール\nチェス', 'School Chess', 'すくーる\nちぇす'],
  MAHJONG: ['まなび麻雀', 'Mahjong', 'まなび\nまーじゃん'],
  STONE_GLOW: ['石ころの\n煌めき', 'Stone Glow', 'いしころの\nきらめき'],
  SCHOOL_TRPG: ['フロンティア', 'Frontier', 'ふろんてぃあ'],
  LEARNING_TCG: ['学習ローグ\nTCG', 'Learning TCG', 'がくしゅう\nろーぐTCG'],
  INSIDE_LINE: ['インサイドライン', 'Inside Line', 'いんさいどらいん'],
  GAKURO_FANTASIA: ['Gakurodia', 'Gakurodia', 'Gakurodia'],
  STAR_RESCUE: ['計算\nシューティング', 'Star\nRescue', 'けいさん\nシューティング'],
  GAKURO_MONSTERS: ['学モン', 'Gakumon', 'がくモン'],
  WINDLETTER: ['風渡りの郵便士', 'Windletter', 'かぜわたりの ゆうびんし'],
  RE_CHRONICLE: ['RE:CHRONICLE', 'RE:CHRONICLE', 'RE:CHRONICLE'],
};

const launchLanguage = (mode: LanguageMode) => mode === 'ENGLISH' ? 1 : mode === 'HIRAGANA' ? 2 : 0;
const loadIcon = (id: string) => {
  if (id === 'QUIZ_SHOW') return assetUrl('sprites/quiz-show-launcher.webp');
  if (id === 'INSIDE_LINE') return new URL('../mini-games/inside-line/icon.svg', import.meta.url).href;
  if (id === 'WINDLETTER') return new URL('../mini-games/windletter/icon.svg', import.meta.url).href;
  if (id === 'STAR_RESCUE') return assetUrl('images/star-rescue/icon.webp');
  if (id === 'GAKURO_MONSTERS') return assetUrl('sprites/mini-game-launcher/gakuro-monsters.webp');
  return MINI_GAME_LAUNCHER_ICONS[id as keyof typeof MINI_GAME_LAUNCHER_ICONS];
};
const LauncherTileArt: React.FC<{ id: string; game: MiniGameConfig | null; priority: boolean }> = ({ id, game, priority }) => {
  const [failedUrl, setFailedUrl] = useState<string>();
  const iconUrl = loadIcon(id);
  if (iconUrl && failedUrl !== iconUrl) {
    return <img className="mini-launch-art" src={iconUrl} alt="" loading={priority ? 'eager' : 'lazy'} decoding="async" onError={() => setFailedUrl(iconUrl)} />;
  }
  // Keep the existing debug art lazy and never mount it in the ordinary list.
  if (game?.id === FANTASIA_DEBUG_GAME.id) {
    return <React.Suspense fallback={<game.icon size={28} />}><FantasiaCardArt /></React.Suspense>;
  }
  if (game) return <MiniGameSpriteIcon game={game} className="mini-launch-legacy-sprite" />;
  return <SlidersHorizontal size={27} aria-hidden="true" />;
};

const MiniGameSelectScreen: React.FC<MiniGameSelectScreenProps> = ({ onSelect, onBack, totalMathCorrect, mainClearCount, isDebug, debugMode, languageMode }) => {
  const [quizShow, setQuizShow] = useState(false);
  const [musicCreatorOpen, setMusicCreatorOpen] = useState(false);
  const [lockTarget, setLockTarget] = useState<{ game: MiniGameConfig; title: string } | null>(null);
  const lockDialogRef = useRef<HTMLDialogElement>(null);
  const [deleteTarget, setDeleteTarget] = useState<MiniGameConfig | null>(null);
  const localId = useId();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pointer = useRef<{ id: number; x: number; y: number } | null>(null);
  const suppressClick = useRef(false);
  const returnFocus = useRef<HTMLButtonElement | null>(null);
  const lang = launchLanguage(languageMode);

  const isUnlocked = (game: MiniGameConfig) => {
    if (game.screen === GameScreen.MINI_GAME_RE_CHRONICLE) return canLaunchReChronicle({ totalMathCorrect, mainClearCount }, debugMode === true);
    if (isDebugMiniGameScreen(game.screen)) return debugMode === true;
    if (isDebug) return true;
    return isMiniGameUnlocked(game, { totalMathCorrect, mainClearCount });
  };
  const visibleGames = MINI_GAMES.filter(game => !game.categoryOnly);
  if (debugMode === true) visibleGames.push(...DEBUG_MINI_GAMES.filter(game =>
    (game.id !== 'STAR_RESCUE' || (DEBUG_FEATURES_ENABLED && DISTRIBUTION_PLATFORM === 'web'))));
  const studio = musicCreatorCopy(languageMode);

  const clearPress = () => { if (timer.current !== null) { clearTimeout(timer.current); timer.current = null; } };
  useEffect(() => () => { if (timer.current !== null) clearTimeout(timer.current); }, []);
  useEffect(() => {
    if (!musicCreatorOpen && !deleteTarget && !lockTarget && returnFocus.current) {
      const button = returnFocus.current;
      returnFocus.current = null;
      // Native <dialog> may still be removing its modal focus layer this commit.
      const frame = requestAnimationFrame(() => button.focus({ preventScroll: true }));
      return () => cancelAnimationFrame(frame);
    }
  }, [musicCreatorOpen, deleteTarget, lockTarget]);
  useEffect(() => {
    const dialog = lockDialogRef.current;
    if (lockTarget && dialog && !dialog.open) dialog.showModal();
  }, [lockTarget]);

  const showLock = (game: MiniGameConfig, title: string, button: HTMLButtonElement) => {
    clearPress();
    // This also gives a touch tap a reliable focus restoration point.
    button.focus({ preventScroll: true });
    returnFocus.current = button;
    setLockTarget({ game, title });
  };

  const askDelete = (game: MiniGameConfig, button: HTMLButtonElement) => {
    clearPress();
    returnFocus.current = button;
    setDeleteTarget(game);
    audioService.playSound('wrong');
  };

  const bindPress = (game: MiniGameConfig, title: string) => ({
    onClick: (event: React.MouseEvent<HTMLButtonElement>) => {
      if (event.detail !== 0 && suppressClick.current) { suppressClick.current = false; return; }
      if (isUnlocked(game)) onSelect(game.screen);
      else showLock(game, title, event.currentTarget);
    },
    onPointerDown: (event: React.PointerEvent<HTMLButtonElement>) => {
      if (event.button !== 0 || !event.isPrimary) return;
      clearPress();
      const { pointerId, clientX, clientY, currentTarget } = event;
      pointer.current = { id: pointerId, x: clientX, y: clientY };
      suppressClick.current = false;
      if (isUnlocked(game)) {
        timer.current = setTimeout(() => {
          suppressClick.current = true;
          askDelete(game, currentTarget);
        }, 800);
      }
    },
    onPointerMove: (event: React.PointerEvent<HTMLButtonElement>) => {
      const point = pointer.current;
      if (point?.id !== event.pointerId || Math.hypot(event.clientX - point.x, event.clientY - point.y) < 10) return;
      suppressClick.current = true;
      clearPress();
    },
    onPointerUp: () => { clearPress(); pointer.current = null; },
    onPointerCancel: () => { clearPress(); pointer.current = null; suppressClick.current = true; },
    onPointerLeave: () => { clearPress(); pointer.current = null; },
    onKeyDown: (event: React.KeyboardEvent<HTMLButtonElement>) => {
      if (event.key.toLowerCase() !== 'y' || event.repeat || event.ctrlKey || event.metaKey || event.altKey || !isUnlocked(game)) return;
      event.preventDefault();
      event.stopPropagation();
      askDelete(game, event.currentTarget);
    },
    onContextMenu: (event: React.MouseEvent<HTMLButtonElement>) => {
      event.preventDefault();
      if (pointer.current && event.button !== 2) return;
      suppressClick.current = true;
      if (isUnlocked(game)) askDelete(game, event.currentTarget);
      else audioService.playSound('wrong');
    },
  });

  const confirmDelete = () => {
    if (!deleteTarget) return;
    deleteTarget.clearAction();
    audioService.playSound('buff');
    setDeleteTarget(null);
  };

  const lockCopy = [
    { badge: '未解放', heading: '解放条件', action: '未解放・解放条件を表示', all: 'すべての条件を満たすと遊べます。', one: '条件を満たすと遊べます。', clears: '本編クリア', answers: '問題の正解数', anyUnit: (n: number) => `どの単元でも、合計${n}問正解すると遊べます。`, progress: '現在 / 必要', done: '達成', remaining: (n: number, unit: string) => `あと ${n} ${unit}`, times: '回', questions: '問', close: '閉じる' },
    { badge: 'Locked', heading: 'Unlock requirements', action: 'Locked; show unlock requirements', all: 'Meet all the requirements to play.', one: 'Meet the requirement to play.', clears: 'Main adventure clears', answers: 'Correct answers', anyUnit: (n: number) => `Get ${n} correct answers in total across any units to play.`, progress: 'Current / Required', done: 'Complete', remaining: (n: number, unit: string) => `${n} more ${n === 1 ? unit : unit + 's'}`, times: 'clear', questions: 'answer', close: 'Close' },
    { badge: 'ロック', heading: 'あそべる じょうけん', action: 'ロック。あそべる じょうけんを みる', all: 'すべての じょうけんを みたすと あそべます。', one: 'じょうけんを みたすと あそべます。', clears: 'ほんぺん クリア', answers: 'もんだいの せいかいすう', anyUnit: (n: number) => `どの たんげんでも、あわせて ${n}もん せいかいすると あそべるよ。`, progress: 'いま / ひつよう', done: 'できました', remaining: (n: number, unit: string) => `あと ${n} ${unit}`, times: 'かい', questions: 'もん', close: 'とじる' },
  ][lang];
  // The normal unlock predicate requires both progression counters. Zero
  // thresholds impose no requirement and need not be listed.
  const conditions = lockTarget ? [
    { label: lockCopy.clears, current: mainClearCount, required: lockTarget.game.mainClearRequired ?? 0, unit: lockCopy.times },
    { label: lockCopy.answers, current: totalMathCorrect, required: lockTarget.game.threshold, unit: lockCopy.questions },
  ].filter(row => row.required > 0) : [];
  const screenTitle = trans('ミニゲーム選択', languageMode);
  const tips = [
    '長押し／ゲームパッドY：セーブ削除',
    'Save options: hold a game, or focus it and press gamepad Y.',
    'せーぶの さくじょ：げーむを ながおし、または Y',
  ][lang];

  if (quizShow) return <React.Suspense fallback={<div role="status" className="w-full h-full flex items-center justify-center bg-slate-950 text-amber-100">{languageMode === 'ENGLISH' ? 'Loading quiz studio…' : languageMode === 'HIRAGANA' ? 'クイズをじゅんびちゅう…' : 'クイズ番組を準備中…'}</div>}><QuizShow languageMode={languageMode} onBack={() => setQuizShow(false)} /></React.Suspense>;
  const quizTitle = ['みんなでクイズ', 'Everyone’s Quiz', 'みんなでクイズ'][lang];

  return (
    <div data-gamepad-initial-scope="mini-game-selection" className="mini-launcher" aria-labelledby={`${localId}-heading`}>
      {musicCreatorOpen && <MusicCreatorDialog languageMode={languageMode} onClose={() => setMusicCreatorOpen(false)}/>}
      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="app-modal-overlay fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4 animate-in fade-in duration-200" data-gamepad-initial-scope="mini-game-delete-confirm">
          <div className="app-modal-panel app-delete-confirm-modal bg-gray-800 border-2 border-red-500 p-6 rounded-lg max-w-sm w-full shadow-2xl text-center" role="dialog" aria-modal="true" aria-labelledby={`${localId}-delete-heading`} data-gamepad-navigation-root
            onKeyDown={event => { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); setDeleteTarget(null); } }}>
            <AlertTriangle size={48} className="text-red-500 mx-auto mb-4 animate-bounce" />
            <h3 id={`${localId}-delete-heading`} className="text-xl font-bold text-white mb-2">{trans('セーブデータを削除しますか？', languageMode)}</h3>
            <p className="text-sm text-gray-300 mb-6">
              {deleteTarget.id === 'STAR_RESCUE'
                ? ['「星のレスキュー隊」の記録を消します。', 'Your Star Rescue progress will be deleted.', 'ほしのレスキューたいの きろくを けします。'][lang]
                : deleteTarget.id === 'GAKURO_MONSTERS'
                ? ['「学ロモンスターズ」のゲームの進行と撮影室のアルバムを削除します。', 'Your Gakuro Monsters progress and photo studio album will be deleted.', '「がくろもんすたーず」の きろくと さつえいしつの アルバムを けします。'][lang]
                : languageMode === 'ENGLISH'
                ? `"${trans(deleteTarget.name, languageMode)}" save data will be deleted and restarted from the beginning.`
                : `「${trans(deleteTarget.name, languageMode)}」${trans('の中断データを削除して最初からやり直します。', languageMode)}`}
              <br/><span className="text-red-400 text-xs">{trans('(この操作は取り消せません)', languageMode)}</span>
            </p>
            <div className="flex gap-4 justify-center">
              <button
                onClick={confirmDelete}
                className="bg-red-600 hover:bg-red-500 text-white px-6 py-2 rounded font-bold flex items-center transition-colors shadow-lg"
              >
                <Trash2 size={16} className="mr-2"/> {trans('削除する', languageMode)}
              </button>
              <button
                data-gamepad-initial-choice
                data-gamepad-back
                autoFocus
                onClick={() => setDeleteTarget(null)}
                className="bg-gray-600 hover:bg-gray-500 text-white px-6 py-2 rounded font-bold transition-colors"
              >
                {trans('キャンセル', languageMode)}
              </button>
            </div>
          </div>
        </div>
      )}

      {lockTarget && (
        <dialog
          ref={lockDialogRef}
          className="minigame-lock-dialog"
          aria-labelledby={`${localId}-lock-heading`}
          aria-describedby={`${localId}-lock-info`}
          data-gamepad-modal
          data-gamepad-initial-scope="mini-game-unlock-requirements"
          onClose={() => setLockTarget(null)}
          onKeyDown={event => {
            if (event.key !== 'Escape') return;
            event.preventDefault();
            event.stopPropagation();
            lockDialogRef.current?.close();
          }}
        >
          <div className="minigame-lock-heading">
            <Lock size={18} aria-hidden="true" />
            <div id={`${localId}-lock-heading`}><p>{lockCopy.heading}</p><h3>{lockTarget.title}</h3></div>
          </div>
          <p id={`${localId}-lock-info`}>{conditions.length > 1 ? lockCopy.all : lockTarget.game.threshold > 0 ? lockCopy.anyUnit(lockTarget.game.threshold) : lockCopy.one}</p>
          <ul className="minigame-lock-progress">
            {conditions.map(row => (
              <li key={row.label}>
                <strong>{row.label}</strong>
                <span>{lockCopy.progress}: <b>{row.current} / {row.required}</b></span>
                <small>{row.current >= row.required ? lockCopy.done : lockCopy.remaining(row.required - row.current, row.unit)}</small>
              </li>
            ))}
          </ul>
          <button type="button" className="minigame-lock-close" autoFocus data-gamepad-initial-choice data-gamepad-back onClick={() => lockDialogRef.current?.close()}>
            {lockCopy.close}
          </button>
        </dialog>
      )}

      <div className="mini-launch-shell" inert={musicCreatorOpen || Boolean(deleteTarget) || Boolean(lockTarget)}>
        <header className="mini-launch-header">
          <Gamepad2 size={25} aria-hidden="true" />
          <h2 id={`${localId}-heading`}>{screenTitle}</h2>
        </header>

        <div className="mini-game-select-scroll mini-launch-scroll" data-mini-launch-scroll>
          <div className="mini-game-select-grid mini-launch-grid">
            {[null, ...(OFFLINE_DISTRIBUTABLE ? [] : [null]), ...visibleGames].map((game, index) => {
              if (!game && index === 1) return (
                <button key="QUIZ_SHOW" type="button" data-mini-game-id="QUIZ_SHOW" data-quiz-show-entry
                  aria-label={quizTitle} title={quizTitle} className="mini-game-select-card mini-launch-card"
                  onClick={() => { clearPress(); audioService.playSound('select'); setQuizShow(true); }}>
                  <span className="mini-game-select-card-icon mini-launch-tile" aria-hidden="true">
                    <LauncherTileArt id="QUIZ_SHOW" game={null} priority />
                  </span>
                  <span className="mini-game-title mini-launch-caption" aria-hidden="true">{quizTitle}</span>
                </button>
              );
              const id = game?.id ?? 'MUSIC_CREATOR';
              const unlocked = !game || isUnlocked(game);
              const fantasia = id === FANTASIA_DEBUG_GAME.id;
              const island = id === 'GAKURO_ISLAND';
              const chronicle = id === 'RE_CHRONICLE';
              const monsters = id === 'GAKURO_MONSTERS';
              const rescue = id === 'STAR_RESCUE';
              const title = rescue ? ['計算シューティング 星のレスキュー隊', 'Math Shooter: Star Rescue', 'けいさんシューティング ほしのレスキューたい'][lang]
                : monsters ? ['学モン', 'Gakumon', 'がくモン'][lang]
                : fantasia ? 'Gakurodia' : game ? island
                ? ['ひろがれ学ロアイランド', 'Gakuro Island', 'ひろがれ がくロアイランド'][lang]
                : trans(game.name, languageMode)
                : studio.title;
              const caption = LAUNCHER_CAPTIONS[id]?.[lang] || title;
              const genre = game ? trans(game.typeLabel, languageMode) : studio.badge;
              const summary = rescue ? ['こたえを うって、ほしを たすけよう。', 'Shoot the answer to rescue stars.', 'こたえを うって、ほしを たすけよう。'][lang]
                : monsters
                ? ['生物部の大冒険', 'The Biology Club Adventure', 'せいぶつぶの だいぼうけん'][lang]
                : fantasia
                ? ['古竜と忘れられた大陸', 'Ancient Dragon and the Forgotten Continent', 'こりゅうと わすれられた たいりく'][lang]
                : chronicle ? ['失われた世界の記憶', 'Memories of the Lost World', 'うしなわれた せかいの きおく'][lang]
                : island && game ? [game.description, 'A little island to learn and grow.', 'まなびが そだつ、ぼくだけの しま。'][lang]
                : game ? trans(game.description, languageMode) : studio.description;
              const requirement = unlocked ? '' : lockCopy.action;
              const detailsId = `${localId}-mini-${id}`;
              return (
                <button
                  key={id}
                  type="button"
                  data-mini-game-id={id}
                  data-mini-game-locked={!unlocked || undefined}
                  data-gamepad-delete-target={game && unlocked ? true : undefined}
                  aria-keyshortcuts={game && unlocked ? 'Y' : undefined}
                  aria-label={unlocked ? title : `${title} · ${lockCopy.action}`}
                  aria-describedby={detailsId}
                  aria-haspopup={!unlocked ? 'dialog' : undefined}
                  title={[title, genre, requirement, summary].filter(Boolean).join(' · ')}
                  {...(game ? bindPress(game, title) : {
                    'data-gamepad-initial-choice': true,
                    'aria-haspopup': 'dialog' as const,
                    onClick: (event: React.MouseEvent<HTMLButtonElement>) => { returnFocus.current = event.currentTarget; setMusicCreatorOpen(true); },
                  })}
                  className="mini-game-select-card mini-launch-card"
                >
                  <span className="mini-game-select-card-icon mini-launch-tile" aria-hidden="true">
                    <LauncherTileArt id={id} game={game} priority={index < 8} />
                    {(fantasia || rescue) && <span className="mini-launch-debug">DEV</span>}
                    {!unlocked && <span className="mini-launch-lock"><Lock size={10} strokeWidth={2.6} /><span>{lockCopy.badge}</span></span>}
                  </span>
                  <span className="mini-game-title mini-launch-caption" aria-hidden="true" aria-label={title}>{caption}</span>
                  <span className="sr-only" aria-hidden="true">{title}</span>
                  <span id={detailsId} className="sr-only"><span>{genre}</span>{' '}<span>{summary}</span></span>
                </button>
              );
            })}
          </div>
        </div>
        <footer className="mini-launch-footer">
          <button type="button" onClick={onBack} aria-describedby={`${localId}-tip`} className="mini-game-select-back mini-launch-back">
            <ArrowLeft size={17} aria-hidden="true" />{trans('タイトルへ戻る', languageMode)}
          </button>
          <p id={`${localId}-tip`} className="mini-launch-tip">{tips}</p>
        </footer>
      </div>
    </div>
  );
};

export default MiniGameSelectScreen;
