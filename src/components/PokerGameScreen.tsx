import { useRecentMiniGameGameplay } from './recentMiniGameLaunch';
import {PokerDedicatedIcon,hasPokerDedicatedIcon} from '../mini-games/after-school-poker/ItemIcon';
import {PokerRivalNotes,PokerRivalWarning,PokerUnlockPanel} from '../mini-games/after-school-poker/ExpansionPanels';
import {EXTRA_SUPPORTERS,EXTRA_CONSUMABLES,EXTRA_PACKS,EXTRA_ENHANCEMENTS,EXTRA_PLANETS,EXPANSION_TIERS,PACK_RECIPES,extraCardEffect,applyExtraSpectral,type ExtraEnhancement} from '../mini-games/after-school-poker/expansion';
import {readPokerProgress,persistPokerProgress,awardPokerWin,progressionTier,unlockedPokerItem} from '../mini-games/after-school-poker/progression';
import {rivalTraitForRun,rivalEligibleCards,rivalDisallows,applyRivalTrait} from '../mini-games/after-school-poker/rivalTraits';
import {debugRewardsUnlocked} from '../point-exchange/debug';
import { PokerLobby, PokerPortrait, PokerSignatureIcon, PokerClubArt, PokerUseEffect, type PokerExpression } from '../mini-games/after-school-poker/Presentation';
import { DEFAULT_POKER_HERO, POKER_HEROES, POKER_SIGNATURE_SUPPORTERS, signatureSupporter, keepsakeEnglish } from '../mini-games/after-school-poker/heroes';
import { createPokerVoices } from '../mini-games/after-school-poker/voices';
import { isProtagonistUnlocked } from '../utils/protagonistUnlocks';

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { ArrowLeft, X, Club, Diamond, Heart, Spade, ShoppingBag, BarChart3, ArrowDownWideNarrow, ArrowUpNarrowWide, LayoutList, Layers, HelpCircle, BookOpen, Flag, Calculator, ArrowRight, Sparkles, Package, Ghost, Trophy, RotateCcw, Play, Info, Check, AlertTriangle } from 'lucide-react';
import { audioService } from '../services/audioService';
import PixelSprite from './PixelSprite';
import {
    AnswerMode, AssignmentAnswerResult, AssignmentPayload, PokerCard, PokerRunState, PokerPhase, PokerBlind, PokerSupporter, PokerConsumable, PokerSuit, PokerRank, PokerScoringContext, PokerPack, PokerVoucher, GameMode, LanguageMode, MiniGameDebugPreview
} from '../types';
import { POKER_HAND_LEVELS, SUPPORTERS_LIBRARY, CONSUMABLES_LIBRARY, PACK_LIBRARY, POKER_ENHANCEMENTS, VOUCHERS_LIBRARY, EXPANDED_SUPPORTER_IDS } from '../constants';
import { storageService } from '../services/storageService';
import MiniGameProblemChallenge from './MiniGameProblemChallenge';
import {
    POKER_ALL_ITEM_SPRITE_COLUMNS,
    POKER_ALL_ITEM_SPRITE_ENTRIES
} from '../data/pokerItemSpriteManifest';
import { assetUrl } from '../utils/assetPaths';
import { trans } from '../utils/textUtils';

// --- Constants & Helpers ---
const SUITS: PokerSuit[] = ['SPADE', 'HEART', 'DIAMOND', 'CLUB'];
const RANKS: PokerRank[] = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];
const POKER_ASSET_VERSION = 'after-school-poker-gptimage2-v14';
const pokerAsset = (fileName: string) => `${assetUrl(`sprites/${fileName}`)}?v=${POKER_ASSET_VERSION}`;
const POKER_ITEM_SHEET = pokerAsset('after-school-poker-items.webp');
const POKER_ORNAMENT_SHEET = pokerAsset('after-school-poker-card-ornaments.webp');
const POKER_OVERRIDE_SHEET = pokerAsset('after-school-poker-overrides.webp');
const POKER_CONSUMABLE_OVERRIDE_SHEET = pokerAsset('after-school-poker-consumable-overrides.webp');
const POKER_STATIONERY_OVERRIDE_SHEET = pokerAsset('after-school-poker-stationery-overrides.webp');
const POKER_SUPPORTER_FIX_SHEET = pokerAsset('after-school-poker-supporter-fixes.webp');
const POKER_TABLE_IMAGE = pokerAsset('after-school-card-challenge-table.webp');
const POKER_ITEM_KEYS = [
    'TEACHER','BOSS','CHEF','MUSCLE','LIBRARIAN','POTION','SHOE','FLAME',
    'PLANT','NOTEBOOK','SLIME','WIZARD','FLIER','ALIEN','SWORD','GOLD_BAG',
    'BACKPACK','SKELETON','SHIELD','GEM','HUMANOID','GHOST','ROBOT','SMILE',
    'FLAG','MOON','SUN','SPARKLES','BELL','SHOP','EYE','FIST','CLOCK'
];
const POKER_ORNAMENT_KEYS = [
    'SPADE','HEART','DIAMOND','CLUB','WILD','CHIP_BLUE','CHIP_RED','CHIP_GOLD',
    'BONUS','MULT','GOLD','STEEL','GLASS','STONE','CARD_BACK','PACK'
];
const POKER_OVERRIDE_KEYS = [
    'V_GRABBER','V_WASTE','V_SEED_MONEY','V_CLEARANCE','V_PAINT_BRUSH',
    'V_OVERSTOCK','PACK_STD','PACK_STD_PLUS','PACK_BUFF','PACK_BUFF_L',
    'PACK_SUPP','PACK_SPEC','SUP_ICE_CREAM','SUP_ACE_STRIKER','SUP_PIGGY',
    'SUP_BUS','SUP_CAMPFIRE','SUP_RUNNER','SUP_CLOVER','SUP_SHORTCUT'
];
const POKER_CONSUMABLE_OVERRIDE_KEYS = [
    'SPC_BLACKHOLE','SPC_IMMOLATE','SPC_ANKH','SPC_HEX','SPC_OUIJA',
    'SPC_METEOR','SPC_PHANTOM_BELL','SPC_MIRROR','SPC_VOID_NOTE','SPC_CURSE_BOX',
    'SPC_AURA','SPC_TIME_SKIP','SPC_GHOST_WRITER','STA_RULER','STA_ERASER',
    'STA_STICKER','STA_MARKER','STA_PAINT','STA_INK','STA_DEATH'
];
const POKER_STATIONERY_OVERRIDE_KEYS = [
    'STA_GOLD_SPRAY','STA_GLASS_WORK','STA_STEEL_RULER','STA_RAINBOW_PEN','STA_BLUE_MARKER',
    'STA_GREEN_MARKER','STA_CHALK_WHITE','STA_CLUB_STAMP','STA_DIAMOND_DUST','STA_SHARPENER',
    'STA_NOTE_SWAP','STA_COPY_SHEET','STA_HOLOGRAM','STA_LUNCH_PASS','TXT_MATH',
    'TXT_JPN','TXT_SCI','TXT_SOC','TXT_ENG','TXT_ART'
];
const POKER_SUPPORTER_FIX_KEYS = ['SUP_PIGGY','SUP_LUCKY7'];
const POKER_RIVALS = [
    { id: 'rival_lucky_nanami', name: 'ラッキー七海' },
    { id: 'rival_math_bancho', name: '計算番長' },
    { id: 'rival_stationery_leo', name: '文具王レオ' },
    { id: 'rival_lunch_misuzu', name: '給食マスター美鈴' },
    { id: 'rival_iron_hayato', name: '鉄壁ハヤト' },
    { id: 'rival_music_sora', name: '音楽室のソラ' },
    { id: 'rival_science_rika', name: '理科室リカ' },
    { id: 'rival_library_ren', name: '図書委員レン' },
    { id: 'rival_discipline_ayame', name: '風紀のアヤメ' },
    { id: 'rival_art_momo', name: '美術部モモ' },
    { id: 'rival_track_kakeru', name: '陸上カケル' },
    { id: 'rival_occult_kurosaki', name: 'オカルト黒崎' },
    { id: 'rival_president_karen', name: '生徒会長カレン' },
    { id: 'rival_baseball_takumi', name: '野球部タクミ' },
    { id: 'rival_twins_minato', name: '双子のミナト' },
    { id: 'rival_tea_yui', name: '茶道のユイ' },
    { id: 'rival_alien_aru', name: '宇宙転校生アル' },
    { id: 'rival_principal_shion', name: '校長の孫シオン' },
    { id: 'rival_galaxy_mio', name: '銀河ノートのミオ' },
    { id: 'rival_shop_goro', name: '購買部ゴロー' },
    { id: 'rival_maze_rin', name: '迷路名人リン' },
    { id: 'rival_raffle_hina', name: '福引きヒナ' },
    { id: 'rival_hidden_jin', name: '裏番長ジン' },
    { id: 'rival_graduate_akira', name: '卒業王アキラ' },
] as const;
const POKER_ENDLESS_RIVALS = [
    { id: 'endless_rival_principal_genda', name: '校長ゲンダ' },
    { id: 'endless_rival_nurse_makino', name: '保健室マキノ' },
    { id: 'endless_rival_caretaker_iwata', name: '用務員イワタ' },
    { id: 'endless_rival_librarian_sumire', name: '図書館司書スミレ' },
    { id: 'endless_rival_cafeteria_tome', name: '給食長トメ' },
    { id: 'endless_rival_coach_goro', name: '体育教師ゴロー' },
    { id: 'endless_rival_crossing_guard_hana', name: '見守りハナさん' },
    { id: 'endless_rival_stationer_matsui', name: '文房具屋マツイ' },
    { id: 'endless_rival_bakery_mugi', name: 'パン屋ムギさん' },
    { id: 'endless_rival_bus_driver_sabu', name: 'バス運転手サブ' },
    { id: 'endless_rival_flower_rika', name: '花屋リカさん' },
    { id: 'endless_rival_police_kondo', name: '交番の近藤さん' },
    { id: 'endless_rival_cat_mike', name: '三毛ねこミケ' },
    { id: 'endless_rival_dog_pochi', name: 'しば犬ポチ' },
    { id: 'endless_rival_rabbit_mochi', name: 'うさぎモチ' },
    { id: 'endless_rival_hamster_kurumi', name: 'ハムスターくるみ' },
    { id: 'endless_rival_penguin_pen', name: 'ペンギンのペン太' },
    { id: 'endless_rival_owl_fukuro', name: 'ふくろう博士' },
    { id: 'endless_rival_art_teacher_daigo', name: '美術教師ダイゴ' },
    { id: 'endless_rival_music_teacher_otoha', name: '音楽教師オトハ' },
    { id: 'endless_rival_science_teacher_tsubaki', name: '理科教師ツバキ' },
    { id: 'endless_rival_math_teacher_sakuma', name: '数学教師サクマ' },
    { id: 'endless_rival_janitor_robot_jiro', name: '掃除ロボ次郎' },
    { id: 'endless_rival_pta_madam_reiko', name: 'PTAレイコ' },
    { id: 'endless_rival_turtle_kamekichi', name: 'かめ吉' },
    { id: 'endless_rival_sparrow_chun', name: 'すずめのチュン' },
    { id: 'endless_rival_hedgehog_hari', name: 'はりねずみハリ' },
    { id: 'endless_rival_red_panda_maru', name: 'レッサーマル' },
    { id: 'endless_rival_alpaca_paca', name: 'アルパカぱか' },
    { id: 'endless_rival_fox_kon', name: 'きつねコン' },
    { id: 'endless_rival_convenience_nana', name: 'コンビニ店長ナナ' },
    { id: 'endless_rival_bookstore_honda', name: '本屋ホンダ' },
    { id: 'endless_rival_dentist_shiro', name: '歯医者シロ先生' },
    { id: 'endless_rival_curry_master_kenta', name: 'カレー屋ケンタ' },
    { id: 'endless_rival_mailman_hayashi', name: '郵便屋ハヤシ' },
    { id: 'endless_rival_mayor_sakura', name: '町長サクラ' },
] as const;
const pokerTableBackgroundStyle: React.CSSProperties = {
    backgroundImage: `linear-gradient(rgba(6, 8, 18, 0.36), rgba(6, 8, 18, 0.42)), url(${POKER_TABLE_IMAGE})`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    imageRendering: 'pixelated'
};

const getSpriteSheetStyle = (sheet: string, keys: readonly string[], key: string, columns: number, cellSize: number): React.CSSProperties => {
    const index = Math.max(0, keys.indexOf(key));
    const column = index % columns;
    const row = Math.floor(index / columns);
    const rows = Math.ceil(keys.length / columns);
    const x = columns <= 1 ? 0 : (column / (columns - 1)) * 100;
    const y = rows <= 1 ? 0 : (row / (rows - 1)) * 100;
    return {
        backgroundImage: `url(${sheet})`,
        backgroundPosition: `${x}% ${y}%`,
        backgroundSize: `${columns * 100}% ${rows * 100}%`,
        backgroundRepeat: 'no-repeat',
        imageRendering: 'pixelated'
    };
};

const getPokerOrnamentStyle = (key: string): React.CSSProperties => (
    getSpriteSheetStyle(POKER_ORNAMENT_SHEET, POKER_ORNAMENT_KEYS, key, 8, 64)
);

const getPokerItemStyle = (icon: string): React.CSSProperties => {
    const key = icon.split('|')[0] || 'NOTEBOOK';
    return getSpriteSheetStyle(POKER_ITEM_SHEET, POKER_ITEM_KEYS, key, 8, 48);
};

const getPokerOverrideStyle = (itemId: string): React.CSSProperties => (
    getSpriteSheetStyle(POKER_OVERRIDE_SHEET, POKER_OVERRIDE_KEYS, itemId, 5, 64)
);

const getPokerConsumableOverrideStyle = (itemId: string): React.CSSProperties => (
    getSpriteSheetStyle(POKER_CONSUMABLE_OVERRIDE_SHEET, POKER_CONSUMABLE_OVERRIDE_KEYS, itemId, 5, 64)
);

const getPokerStationeryOverrideStyle = (itemId: string): React.CSSProperties => (
    getSpriteSheetStyle(POKER_STATIONERY_OVERRIDE_SHEET, POKER_STATIONERY_OVERRIDE_KEYS, itemId, 5, 64)
);

const getPokerSupporterFixStyle = (itemId: string): React.CSSProperties => (
    getSpriteSheetStyle(POKER_SUPPORTER_FIX_SHEET, POKER_SUPPORTER_FIX_KEYS, itemId, 2, 64)
);

const getPokerRival = (ante: number, index: number) => {
    const rawIndex = (ante - 1) * 3 + index;
    const rivalIndex = rawIndex % POKER_RIVALS.length;
    return { ...POKER_RIVALS[rivalIndex], index: rivalIndex };
};

const getPokerRivalById = (rivalId?: string) => {
    const regularIndex = POKER_RIVALS.findIndex(r => r.id === rivalId);
    if (regularIndex >= 0) return { ...POKER_RIVALS[regularIndex], index: regularIndex, isEndless: false };
    const endlessIndex = POKER_ENDLESS_RIVALS.findIndex(r => r.id === rivalId);
    if (endlessIndex >= 0) return { ...POKER_ENDLESS_RIVALS[endlessIndex], index: endlessIndex, isEndless: true };
    return null;
};

const getRandomEndlessRival = (excludeId?: string) => {
    const pool = POKER_ENDLESS_RIVALS.filter(rival => rival.id !== excludeId);
    const rivalIndexInPool = Math.floor(Math.random() * pool.length);
    const rival = pool[rivalIndexInPool] || POKER_ENDLESS_RIVALS[0];
    const rivalIndex = POKER_ENDLESS_RIVALS.findIndex(entry => entry.id === rival.id);
    return { ...rival, index: Math.max(0, rivalIndex), isEndless: true };
};

const getPokerRivalExpression = (currentScore: number, scoreGoal: number) => {
    const ratio = scoreGoal > 0 ? currentScore / scoreGoal : 0;
    if (ratio >= 1) return 2;
    if (ratio >= 0.65) return 1;
    return 0;
};

const getPokerRivalPortraitStyle = (visual: { index: number; isEndless: boolean }, expression: number): React.CSSProperties => {
    const sheet = Math.floor(visual.index / 3) + 1;
    const row = visual.index % 3;
    const col = Math.max(0, Math.min(2, expression));
    const sheetName = `${visual.isEndless ? 'after-school-poker-endless-rivals' : 'after-school-poker-rivals'}-${String(sheet).padStart(2, '0')}.webp`;
    return {
        backgroundImage: `url(${pokerAsset(sheetName)})`,
        backgroundSize: '300% 300%',
        backgroundPosition: `${col * 50}% ${row * 50}%`,
        backgroundRepeat: 'no-repeat',
        imageRendering: 'pixelated',
    };
};

const getPokerAllItemStyle = (itemId: string): React.CSSProperties => {
    const entry = POKER_ALL_ITEM_SPRITE_ENTRIES[itemId as keyof typeof POKER_ALL_ITEM_SPRITE_ENTRIES];
    if (!entry) return {};
    const sheetName = `after-school-poker-item-sheet-${String(entry.sheet).padStart(2, '0')}.webp`;
    const col = entry.index % POKER_ALL_ITEM_SPRITE_COLUMNS;
    const row = Math.floor(entry.index / POKER_ALL_ITEM_SPRITE_COLUMNS);
    const x = POKER_ALL_ITEM_SPRITE_COLUMNS <= 1 ? 0 : (col / (POKER_ALL_ITEM_SPRITE_COLUMNS - 1)) * 100;
    const y = POKER_ALL_ITEM_SPRITE_COLUMNS <= 1 ? 0 : (row / (POKER_ALL_ITEM_SPRITE_COLUMNS - 1)) * 100;
    return {
        backgroundImage: `url(${pokerAsset(sheetName)})`,
        backgroundSize: `${POKER_ALL_ITEM_SPRITE_COLUMNS * 100}% ${POKER_ALL_ITEM_SPRITE_COLUMNS * 100}%`,
        backgroundPosition: `${x}% ${y}%`,
        backgroundRepeat: 'no-repeat',
        imageRendering: 'pixelated',
    };
};

const renderPokerSprite = (className: string, name: string, style: React.CSSProperties) => (
    <div className={`${className} bg-no-repeat bg-contain`} style={style} title={name} />
);

const renderPokerItemIcon = (icon: string, name: string, className: string, itemId?: string) => {
    if(itemId&&hasPokerDedicatedIcon(itemId))return <PokerDedicatedIcon id={itemId} title={name} className={className}/>;
    if (itemId?.startsWith("SIGNATURE_")) return <PokerSignatureIcon hero={itemId.slice(10)} className={className}/>;
    // アイテム補正素材は、全アイテムのマスターシートより優先する。
    if (itemId && POKER_SUPPORTER_FIX_KEYS.includes(itemId)) {
        return renderPokerSprite(className, name, getPokerSupporterFixStyle(itemId));
    }
    if (itemId && POKER_STATIONERY_OVERRIDE_KEYS.includes(itemId)) {
        return renderPokerSprite(className, name, getPokerStationeryOverrideStyle(itemId));
    }
    if (itemId && POKER_CONSUMABLE_OVERRIDE_KEYS.includes(itemId)) {
        return renderPokerSprite(className, name, getPokerConsumableOverrideStyle(itemId));
    }
    if (itemId && POKER_OVERRIDE_KEYS.includes(itemId)) {
        return renderPokerSprite(className, name, getPokerOverrideStyle(itemId));
    }
    if (itemId && POKER_ALL_ITEM_SPRITE_ENTRIES[itemId as keyof typeof POKER_ALL_ITEM_SPRITE_ENTRIES]) {
        return renderPokerSprite(className, name, getPokerAllItemStyle(itemId));
    }
    const key = icon.split('|')[0] || 'NOTEBOOK';
    if (!POKER_ITEM_KEYS.includes(key)) {
        return <PixelSprite seed={icon} name={name} className={className} />;
    }
    return renderPokerSprite(className, name, getPokerItemStyle(icon));
};

/** The compendium must use the same master/override precedence as the game UI. */
export const PokerCompendiumSprite: React.FC<{
    itemId: string;
    icon: string;
    name: string;
    className?: string;
}> = ({ itemId, icon, name, className = '' }) => (
    <>{renderPokerItemIcon(icon, name, className, itemId)}</>
);

const getPokerCardFaceStyle = (card: PokerCard): React.CSSProperties => {
    const accent = ({ECHO:'#eee5ff',EMBER:'#ffe1bc',PRISM:'#e1f4f6',INK:'#e2e5f3',LUCKY:'#ddf4d4',ANCHOR:'#d9edf6'} as Record<string,string>)[card.enhancement||''] || (card.enhancement === 'GOLD' ? '#f6d66d'
        : card.enhancement === 'STEEL' ? '#b8c1d1'
        : card.enhancement === 'GLASS' ? '#bdf6ff'
        : card.enhancement === 'STONE' ? '#c6cbd4'
        : '#f8f0df');
    return {
        backgroundImage: `linear-gradient(135deg, ${accent} 0%, #fffaf0 38%, #e4d3aa 100%)`,
        imageRendering: 'pixelated'
    };
};

// --- HAND EXAMPLES FOR RULES ---
const HAND_EXAMPLES: Record<string, { desc: string, cards: {r: string, s: PokerSuit}[] }> = {
    'HIGH_CARD': {
        desc: '役が何もない状態。一番強いカードで勝負。',
        cards: [{r:'A',s:'SPADE'}, {r:'10',s:'HEART'}, {r:'7',s:'CLUB'}, {r:'4',s:'DIAMOND'}, {r:'2',s:'SPADE'}]
    },
    'PAIR': {
        desc: '同じ数字のカードが2枚ある状態。',
        cards: [{r:'8',s:'SPADE'}, {r:'8',s:'HEART'}, {r:'K',s:'CLUB'}, {r:'9',s:'DIAMOND'}, {r:'3',s:'SPADE'}]
    },
    'TWO_PAIR': {
        desc: 'ワンペアが2組ある状態。',
        cards: [{r:'J',s:'SPADE'}, {r:'J',s:'HEART'}, {r:'5',s:'CLUB'}, {r:'5',s:'DIAMOND'}, {r:'A',s:'SPADE'}]
    },
    'THREE_OF_A_KIND': {
        desc: '同じ数字のカードが3枚ある状態。',
        cards: [{r:'7',s:'SPADE'}, {r:'7',s:'HEART'}, {r:'7',s:'CLUB'}, {r:'K',s:'DIAMOND'}, {r:'2',s:'SPADE'}]
    },
    'STRAIGHT': {
        desc: 'マークに関係なく、数字が5枚連続している状態。(Aは2ともKとも繋がります)',
        cards: [{r:'5',s:'SPADE'}, {r:'6',s:'HEART'}, {r:'7',s:'CLUB'}, {r:'8',s:'DIAMOND'}, {r:'9',s:'SPADE'}]
    },
    'FLUSH': {
        desc: '数字に関係なく、同じマークが5枚揃った状態。',
        cards: [{r:'2',s:'HEART'}, {r:'5',s:'HEART'}, {r:'9',s:'HEART'}, {r:'J',s:'HEART'}, {r:'A',s:'HEART'}]
    },
    'FULL_HOUSE': {
        desc: 'スリーカードとワンペアの組み合わせ。',
        cards: [{r:'Q',s:'SPADE'}, {r:'Q',s:'HEART'}, {r:'Q',s:'CLUB'}, {r:'9',s:'DIAMOND'}, {r:'9',s:'SPADE'}]
    },
    'FLUSH_HOUSE': {
        desc: 'フルハウスで、かつ全て同じマークの状態。',
        cards: [{r:'Q',s:'HEART'}, {r:'Q',s:'HEART'}, {r:'Q',s:'HEART'}, {r:'9',s:'HEART'}, {r:'9',s:'HEART'}]
    },
    'FOUR_OF_A_KIND': {
        desc: '同じ数字のカードが4枚ある状態。',
        cards: [{r:'3',s:'SPADE'}, {r:'3',s:'HEART'}, {r:'3',s:'CLUB'}, {r:'3',s:'DIAMOND'}, {r:'K',s:'SPADE'}]
    },
    'STRAIGHT_FLUSH': {
        desc: '同じマークで、かつ数字が連続している状態。',
        cards: [{r:'8',s:'CLUB'}, {r:'9',s:'CLUB'}, {r:'10',s:'CLUB'}, {r:'J',s:'CLUB'}, {r:'Q',s:'CLUB'}]
    },
    'ROYAL_FLUSH': {
        desc: '同じマークの 10, J, Q, K, A の組み合わせ。最強。',
        cards: [{r:'10',s:'SPADE'}, {r:'J',s:'SPADE'}, {r:'Q',s:'SPADE'}, {r:'K',s:'SPADE'}, {r:'A',s:'SPADE'}]
    },
    'FIVE_OF_A_KIND': {
        desc: '同じ数字のカードが5枚ある状態。デッキ操作が必要。',
        cards: [{r:'A',s:'SPADE'}, {r:'A',s:'HEART'}, {r:'A',s:'CLUB'}, {r:'A',s:'DIAMOND'}, {r:'A',s:'HEART'}]
    },
    'FLUSH_FIVE': {
        desc: '同じマークで、かつ同じ数字のカードが5枚ある状態。伝説の役。',
        cards: [{r:'A',s:'SPADE'}, {r:'A',s:'SPADE'}, {r:'A',s:'SPADE'}, {r:'A',s:'SPADE'}, {r:'A',s:'SPADE'}]
    }
};

type PokerTutorialFocus = 'goal' | 'tools' | 'supporters' | 'hand' | 'actions';
type PokerTutorialPlacement = 'top' | 'bottom';
type PokerTutorialStep = { title: string; body: string; focus: PokerTutorialFocus; placement: PokerTutorialPlacement };
type PokerTutorialLabels = {
    heading: string;
    closeLabel: string;
    previous: string;
    later: string;
    next: string;
    done: string;
    button: string;
};

const POKER_TUTORIAL_STEPS_JA: PokerTutorialStep[] = [
    { title: '目標スコアを越えよう', body: 'ラウンドごとに目標スコアが決まっています。手数がなくなる前に現在スコアを目標以上にすると勝利です。', focus: 'goal', placement: 'bottom' },
    { title: '困ったら情報を確認', body: 'ルール、山札、組み合わせのレベルは右上のボタンから確認できます。チュートリアルもここから何度でも開けます。', focus: 'tools', placement: 'bottom' },
    { title: 'サポーターと消費アイテム', body: '上段の枠にはサポーターと消費アイテムが並びます。クリックや長押しで効果を確認し、得点を伸ばしましょう。', focus: 'supporters', placement: 'bottom' },
    { title: '手札を選ぶ', body: 'カードをクリック、またはなぞって選択します。最大5枚まで選べるので、強い役を作れる組み合わせを探してください。', focus: 'hand', placement: 'top' },
    { title: '出すか、捨てるか', body: 'プレイで選んだカードを出して得点します。すてるはカードを入れ替える操作で、残り捨札数がある時だけ使えます。', focus: 'actions', placement: 'top' },
    { title: '勝ったらデッキを育てる', body: 'ラウンド勝利後はカードショップで、部活ポイントを使ってカードやサポーター、ランダムパックを購入できます。次の相手に合わせてデッキを強化しましょう。', focus: 'supporters', placement: 'bottom' }
];

const POKER_TUTORIAL_STEPS_EN: PokerTutorialStep[] = [
    { title: 'Beat the score goal', body: 'Each round has a target score. Reach it before you run out of hands to win the round.', focus: 'goal', placement: 'bottom' },
    { title: 'Check the table info', body: 'Use the buttons in the top-right to review the rules, draw pile, and hand levels. You can reopen this tutorial from there anytime.', focus: 'tools', placement: 'bottom' },
    { title: 'Use supporters and consumables', body: 'Supporters and consumables sit in the upper row. Click or long-press them to inspect effects and plan bigger scores.', focus: 'supporters', placement: 'bottom' },
    { title: 'Select cards from your hand', body: 'Click cards, or drag across them, to select up to five cards. Look for the strongest card combination.', focus: 'hand', placement: 'top' },
    { title: 'Play or discard', body: 'PLAY HAND scores the selected cards. DISCARD replaces selected cards and can only be used while you have discards remaining.', focus: 'actions', placement: 'top' },
    { title: 'Upgrade after winning', body: 'After a round win, spend club points in the card lab to add cards and supporters for the next rival.', focus: 'supporters', placement: 'bottom' }
];

const POKER_TUTORIAL_LABELS_JA: PokerTutorialLabels = {
    heading: '放課後ポーカー講座',
    closeLabel: 'チュートリアルを閉じる',
    previous: '戻る',
    later: 'あとで',
    next: '次へ',
    done: '完了',
    button: '講座'
};

const POKER_TUTORIAL_LABELS_EN: PokerTutorialLabels = {
    heading: 'After-School Card Challenge Guide',
    closeLabel: 'Close tutorial',
    previous: 'Back',
    later: 'Later',
    next: 'Next',
    done: 'Done',
    button: 'Guide'
};

const getPokerTutorialSteps = (languageMode?: LanguageMode) => languageMode === 'ENGLISH' ? POKER_TUTORIAL_STEPS_EN : POKER_TUTORIAL_STEPS_JA;
const getPokerTutorialLabels = (languageMode?: LanguageMode) => languageMode === 'ENGLISH' ? POKER_TUTORIAL_LABELS_EN : POKER_TUTORIAL_LABELS_JA;

const getBlindConfig = (ante: number, index: number, rivalId?: string, excludeRivalId?: string): PokerBlind => {
    const rival = ante > 8
        ? (getPokerRivalById(rivalId) || getRandomEndlessRival(excludeRivalId))
        : getPokerRival(ante, index);
    // Scaling Logic
    let goal: number;
    if (ante <= 8) {
        // Standard Scaling: 300 * 1.6^(ante-1)
        const base = 300 * Math.pow(1.6, ante - 1);
        goal = base;
    } else {
        // Endless Scaling: Very steep exponential
        const baseEndless = 300 * Math.pow(1.6, 7); // Ante 8 base
        goal = baseEndless * Math.pow(2.5, ante - 8);
    }

    let name = rival.name;
    let reward = 3 + ante;
    
    if (index === 0) {
        name = rival.name;
        goal = Math.floor(goal * 1.0);
    } else if (index === 1) {
        name = rival.name;
        goal = Math.floor(goal * 1.5);
        reward += 1;
    } else {
        name = rival.name;
        goal = Math.floor(goal * 2.5); // Boss is hard
        reward += 2;
    }

    let bossAbility = undefined;
    let desc = undefined;
    if (index === 2) {
        const abilities = [
            { id: 'THE_WALL', name: 'PTA会長', desc: 'スコア目標が超高い' },
            { id: 'THE_NEEDLE', name: '一発勝負', desc: '手札を1回しか出せない' },
            { id: 'THE_HOOK', name: '没収', desc: '手札を出すたびランダムに2枚捨てられる' },
            { id: 'THE_EYE', name: '厳しい監視', desc: '同じ役を繰り返せない' },
            { id: 'THE_MANACLE', name: '校則違反', desc: '手札枚数制限 -1' }
        ];
        // Cycle boss abilities
        const ability = abilities[(ante - 1) % abilities.length];
        bossAbility = ability.id;
        name = rival.name;
        desc = ability.desc;
        if (ability.id === 'THE_WALL') goal *= 2;
    }

    // Round nicely
    if (goal > 10000) {
        goal = Math.floor(goal / 100) * 100;
    } else if (goal > 1000) {
        goal = Math.floor(goal / 10) * 10;
    }

    return { name, rivalId: rival.id, rivalName: rival.name, scoreGoal: Math.floor(goal), rewardMoney: reward, bossAbility, description: desc };
};

const createDeck = (): PokerCard[] => {
    const deck: PokerCard[] = [];
    SUITS.forEach(suit => {
        RANKS.forEach(rank => {
            deck.push({
                id: `${suit}-${rank}-${Math.random()}`,
                suit,
                rank,
                isSelected: false,
                bonusChips: 0,
                multMultiplier: 1
            });
        });
    });
    return deck.sort(() => Math.random() - 0.5);
};

const generateRandomPlayingCard = (enhancementChance: number = 0.1): PokerCard => {
    const suit = SUITS[Math.floor(Math.random() * SUITS.length)];
    const rank = RANKS[Math.floor(Math.random() * RANKS.length)];
    const card: PokerCard = {
        id: `pack-${suit}-${rank}-${Date.now()}-${Math.random()}`,
        suit,
        rank,
        isSelected: false,
        bonusChips: 0,
        multMultiplier: 1
    };
    if (Math.random() < enhancementChance) {
        const r = Math.random();
        if (r < 0.2) { card.enhancement = 'BONUS'; card.bonusChips += 30; }
        else if (r < 0.4) { card.enhancement = 'MULT'; card.multMultiplier += 0.5; }
        else if (r < 0.6) { card.enhancement = 'GOLD'; } 
        else if (r < 0.8) { card.enhancement = 'STEEL'; }
        else if (r < 0.9) { card.enhancement = 'GLASS'; card.multMultiplier *= 2; }
        else { card.enhancement = 'WILD'; }
    }
    return card;
};

// --- CORE LOGIC: HAND EVALUATION ---
const getHandResult = (cards: PokerCard[], supporters: PokerSupporter[] = []): { type: string, cards: PokerCard[] } => {
    if (cards.length === 0) return { type: 'HIGH_CARD', cards: [] };
    
    // Check for rule-bending supporters
    const hasFourFingers = supporters.some(s => s.id === 'SUP_CLOVER'); 
    const hasShortcut = supporters.some(s => s.id === 'SUP_SHORTCUT'); 
    const hasYearbook = supporters.some(s => s.id === 'SUP_YEARBOOK');

    const reqCount = hasFourFingers ? 4 : 5;
    const getEffectiveRank = (card: PokerCard): PokerRank => {
        if (!hasYearbook) return card.rank;
        if (card.rank <= 5) return 11;
        if (card.rank <= 10) return 12;
        return 13;
    };

    const sorted = [...cards].sort((a, b) => a.rank - b.rank);
    const ranks = sorted.map(getEffectiveRank);
    
    // Flush Check
    let isFlush = false;
    if (cards.length >= reqCount) {
        for (const suit of SUITS) {
            const suitCount = cards.filter(c => c.suit === suit || c.enhancement === 'WILD').length;
            if (suitCount >= reqCount) {
                isFlush = true;
                break;
            }
        }
    }

    // Straight Check
    let isStraight = false;
    if (cards.length >= reqCount) {
        const uniqueRanks = Array.from(new Set(ranks)).sort((a,b)=>a-b);
        
        for (let i = 0; i <= uniqueRanks.length - reqCount; i++) {
            const window = uniqueRanks.slice(i, i + reqCount);
            let valid = true;
            for (let j = 0; j < window.length - 1; j++) {
                const diff = window[j+1] - window[j];
                if (hasShortcut) {
                    if (diff !== 1 && diff !== 2) { valid = false; break; }
                } else {
                    if (diff !== 1) { valid = false; break; }
                }
            }
            if (valid) { isStraight = true; break; }
        }

        // Ace Low Check (A, 2, 3, 4...)
        if (!isStraight && uniqueRanks.includes(14)) {
            const lowAceRanks = [1, ...uniqueRanks.filter(r => r !== 14)].sort((a,b)=>a-b);
            for (let i = 0; i <= lowAceRanks.length - reqCount; i++) {
                const window = lowAceRanks.slice(i, i + reqCount);
                let valid = true;
                for (let j = 0; j < window.length - 1; j++) {
                    const diff = window[j+1] - window[j];
                    if (hasShortcut) {
                        if (diff !== 1 && diff !== 2) { valid = false; break; }
                    } else {
                        if (diff !== 1) { valid = false; break; }
                    }
                }
                if (valid) { isStraight = true; break; }
            }
        }
    }

    const counts: Record<number, number> = {};
    ranks.forEach(r => counts[r] = (counts[r] || 0) + 1);
    const countsValues = Object.values(counts).sort((a, b) => b - a);

    if (isFlush && countsValues[0] >= 5) {
        return { type: 'FLUSH_FIVE', cards: sorted };
    }

    if (countsValues[0] >= 5) {
        const rank = Object.keys(counts).find(key => counts[Number(key)] >= 5);
        return { type: 'FIVE_OF_A_KIND', cards: sorted.filter(c => getEffectiveRank(c) === Number(rank)) };
    }

    if (isFlush && isStraight) {
        if (ranks.includes(14) && ranks.includes(13) && ranks.includes(12)) return { type: 'ROYAL_FLUSH', cards: sorted };
        return { type: 'STRAIGHT_FLUSH', cards: sorted };
    }
    
    if (countsValues[0] === 4) {
        const rank = Object.keys(counts).find(key => counts[Number(key)] === 4);
        return { type: 'FOUR_OF_A_KIND', cards: sorted.filter(c => getEffectiveRank(c) === Number(rank)) };
    }
    
    if (countsValues[0] === 3 && countsValues[1] >= 2) {
        if (isFlush) return { type: 'FLUSH_HOUSE', cards: sorted };
        return { type: 'FULL_HOUSE', cards: sorted };
    }
    
    if (isFlush) return { type: 'FLUSH', cards: sorted };
    
    if (isStraight) return { type: 'STRAIGHT', cards: sorted };
    
    if (countsValues[0] === 3) {
        const rank = Object.keys(counts).find(key => counts[Number(key)] === 3);
        return { type: 'THREE_OF_A_KIND', cards: sorted.filter(c => getEffectiveRank(c) === Number(rank)) };
    }
    
    if (countsValues[0] === 2 && countsValues[1] === 2) {
        const pairRanks = Object.keys(counts).filter(key => counts[Number(key)] === 2).map(Number);
        return { type: 'TWO_PAIR', cards: sorted.filter(c => pairRanks.includes(getEffectiveRank(c))) };
    }
    
    if (countsValues[0] === 2) {
        const rank = Object.keys(counts).find(key => counts[Number(key)] === 2);
        return { type: 'PAIR', cards: sorted.filter(c => getEffectiveRank(c) === Number(rank)) };
    }
    
    return { type: 'HIGH_CARD', cards: [sorted[sorted.length - 1]] }; 
};

const getRankDisplay = (rank: PokerRank) => {
    if (rank === 14) return 'A';
    if (rank === 13) return 'K';
    if (rank === 12) return 'Q';
    if (rank === 11) return 'J';
    return rank.toString();
};

const getSuitIcon = (suit: PokerSuit, isWild?: boolean) => {
    const key = isWild ? 'WILD' : suit;
    return <span className="inline-block h-6 w-6 bg-no-repeat bg-contain align-middle" style={getPokerOrnamentStyle(key)} />;
};

const getSuitColorClass = (suit: PokerSuit) => {
    switch(suit) {
        case 'SPADE': return 'text-blue-900';
        case 'HEART': return 'text-red-600';
        case 'DIAMOND': return 'text-orange-500';
        case 'CLUB': return 'text-green-800';
    }
}

const PLANET_TARGETS: Record<string, { hand: string; levels?: number }> = {
    TXT_MATH: { hand: 'HIGH_CARD' },
    TXT_JPN: { hand: 'PAIR' },
    TXT_SCI: { hand: 'TWO_PAIR' },
    TXT_SOC: { hand: 'THREE_OF_A_KIND' },
    TXT_ENG: { hand: 'STRAIGHT' },
    TXT_ART: { hand: 'FLUSH' },
    TXT_PE: { hand: 'FULL_HOUSE' },
    TXT_MUS: { hand: 'FOUR_OF_A_KIND' },
    TXT_GEO: { hand: 'STRAIGHT_FLUSH' },
    TXT_AST: { hand: 'FIVE_OF_A_KIND' },
    TXT_MYTH: { hand: 'FLUSH_FIVE' },
    TXT_HIS: { hand: 'ROYAL_FLUSH' },
    TXT_PAIR_PLUS: { hand: 'PAIR', levels: 2 },
    TXT_STRAIGHT_PLUS: { hand: 'STRAIGHT', levels: 2 },
    TXT_FLUSH_PLUS: { hand: 'FLUSH', levels: 2 },
    TXT_FULLHOUSE_PLUS: { hand: 'FULL_HOUSE', levels: 2 },
    TXT_ROYAL_PLUS: { hand: 'ROYAL_FLUSH', levels: 2 }
};

interface PokerGameScreenProps {
  onBack: () => void;
  problemMode?: GameMode;
  problemModePool?: string[];
  answerMode?: AnswerMode;
  assignment?: AssignmentPayload | null;
  onAnswerResult?: (result: AssignmentAnswerResult) => void;
  languageMode?: LanguageMode;
  debugPreview?: MiniGameDebugPreview;
}

type ScoreAnimationState = {
  handName: string;
  chips: number;
  mult: number;
  total: number;
  displayChips: number;
  displayMult: number;
  displayTotal: number;
  phase: 'hand' | 'chips' | 'mult' | 'total';
  isDisallowed: boolean;
};

type ScoreBreakdownEntry = {
  id: string;
  label: string;
  chipsDelta?: number;
  multDelta?: number;
  multFactor?: number;
  moneyDelta?: number;
  accent?: 'chips' | 'mult' | 'special';
};

const PokerGameScreen: React.FC<PokerGameScreenProps> = ({ onBack, problemMode = GameMode.MIXED, problemModePool, answerMode = 'CHOICE', assignment, onAnswerResult, languageMode, debugPreview }) => {
  const t = (text: string) => trans(text, languageMode ?? 'JAPANESE');
  const pokerTutorialSteps = useMemo(() => getPokerTutorialSteps(languageMode), [languageMode]);
  const pokerTutorialLabels = useMemo(() => getPokerTutorialLabels(languageMode), [languageMode]);
  const [progress,setProgress]=useState(()=>{const p=readPokerProgress(),cleared=storageService.getPokerExpandedSupporterUnlockCount()>0;return {...p,clears:Math.max(p.clears,cleared?1:0),bestAnte:Math.max(p.bestAnte,cleared?8:1,storageService.loadPokerState()?.ante||1,...storageService.getPokerScores().map(s=>s.ante))};});
  const progressRef=useRef(progress);
  useEffect(()=>{progressRef.current=progress;persistPokerProgress(progress);},[progress]);
  const progressTier=progressionTier(progress);
  const [showUnlocks,setShowUnlocks]=useState(false);
  const [rivalWarning,setRivalWarning]=useState(false);
  const expandedSupporterUnlockCount = Math.min(
      Math.max(storageService.getPokerExpandedSupporterUnlockCount(),progress.wins*2+progress.bestAnte-1),
      EXPANDED_SUPPORTER_IDS.length
  );
  const unlockedExpandedSupporterIds = useMemo(
      () => new Set(EXPANDED_SUPPORTER_IDS.slice(0, expandedSupporterUnlockCount)),
      [expandedSupporterUnlockCount]
  );
  const availableSupporters = useMemo(
      () => SUPPORTERS_LIBRARY.filter(s => (!EXPANDED_SUPPORTER_IDS.includes(s.id) || unlockedExpandedSupporterIds.has(s.id))&&unlockedPokerItem(s.id,progressTier,EXPANSION_TIERS)),
      [unlockedExpandedSupporterIds,progressTier]
  );
  const availableConsumables=useMemo(()=>CONSUMABLES_LIBRARY.filter(c=>unlockedPokerItem(c.id,progressTier,EXPANSION_TIERS)),[progressTier]);
  const availablePacks=useMemo(()=>PACK_LIBRARY.filter(c=>unlockedPokerItem(c.id,progressTier,EXPANSION_TIERS)),[progressTier]);
  const nextUnlockSupporterId = EXPANDED_SUPPORTER_IDS[expandedSupporterUnlockCount] ?? null;
  const nextUnlockSupporter = nextUnlockSupporterId
      ? SUPPORTERS_LIBRARY.find(s => s.id === nextUnlockSupporterId) ?? null
      : null;
  const willUnlockExpandedSupporters = nextUnlockSupporter !== null;
  const previewUnlockSupporter = debugPreview === 'ENDING'
      ? nextUnlockSupporter ?? SUPPORTERS_LIBRARY.find(s => EXPANDED_SUPPORTER_IDS.includes(s.id)) ?? SUPPORTERS_LIBRARY[0] ?? null
      : nextUnlockSupporter;
  const showSupporterUnlock = willUnlockExpandedSupporters || (debugPreview === 'ENDING' && previewUnlockSupporter !== null);
  
  const hydrateState = (state: PokerRunState): PokerRunState => {
      const hydrateSupporters = (list: PokerSupporter[]) => list.map(item => {
          const libItem = POKER_SIGNATURE_SUPPORTERS.find(lib => lib.id === item.id) || SUPPORTERS_LIBRARY.find(lib => lib.id === item.id) || item;
          // Preserve edition if it exists in the saved item
          return { ...libItem, edition: item.edition }; 
      });
      const hydrateConsumables = (list: PokerConsumable[]) => list.map(item => CONSUMABLES_LIBRARY.find(lib => lib.id === item.id) || item);
      
      const hydrateShop = (list: (PokerSupporter | PokerConsumable | PokerPack)[]) => {
          return list.map(item => {
              if ('rarity' in item) return availableSupporters.find(lib => lib.id === item.id) || SUPPORTERS_LIBRARY.find(lib => lib.id === item.id) || item;
              if ('size' in item) return PACK_LIBRARY.find(lib => lib.id === item.id) || item;
              return CONSUMABLES_LIBRARY.find(lib => lib.id === item.id) || item;
          }) as (PokerSupporter | PokerConsumable | PokerPack)[];
      };

      const hydrateVoucher = (voucher: PokerVoucher | null) => {
          if (!voucher) return null;
          return VOUCHERS_LIBRARY.find(v => v.id === voucher.id) || voucher;
      };

      return {
          ...state,
          runId:state.runId||crypto.randomUUID(),
          rivalTraitsEnabled:state.rivalTraitsEnabled===true,
          currentBlind: getBlindConfig(state.ante, state.blindIndex, state.currentBlind?.rivalId),
          supporters: hydrateSupporters(state.supporters),
          consumables: hydrateConsumables(state.consumables),
          shopInventory: hydrateShop(state.shopInventory),
          shopVoucher: hydrateVoucher(state.shopVoucher),
          voucherRestockedAnte: state.voucherRestockedAnte ?? 0,
          persistentCounters: state.persistentCounters || {},
          handSizeModifier: state.handSizeModifier || 0,
          lastHandTypePlayed: state.lastHandTypePlayed || undefined
      };
  };

  const [lobby, setLobby] = useState(!debugPreview);
  useRecentMiniGameGameplay(!lobby);
  const finishedRunRef=useRef(false);
  const [canContinue, setCanContinue] = useState(() => !!storageService.loadPokerState());
  const voices = useRef<ReturnType<typeof createPokerVoices> | null>(null);
  if (!voices.current) voices.current = createPokerVoices();
  const playLatch = useRef(false), packLatch = useRef(false), packChoiceTaken = useRef(false);
  const [packRevealed, setPackRevealed] = useState(!!debugPreview);
  const [useEffectVisual, setUseEffectVisual] = useState<{ name: string; kind: string } | null>(null);
  const [playedVisuals, setPlayedVisuals] = useState<PokerCard[]>([]);
  const [scoringCardIndex, setScoringCardIndex] = useState(-1);
  const [scoringVisualIds, setScoringVisualIds] = useState<string[]>([]);
  const [scoreFly, setScoreFly] = useState<number | null>(null);
  const [rivalHit, setRivalHit] = useState(false);
  const [heroMood, setHeroMood] = useState<PokerExpression | null>(null);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; voices.current?.stop(); }; }, []);

  // --- Game State ---
  const [phase, setPhase] = useState<PokerPhase>(
      debugPreview === 'GAME_OVER'
          ? 'GAME_OVER'
          : debugPreview === 'ENDING'
              ? 'VICTORY_WAIT'
              : debugPreview === 'POKER_PACK'
                  ? 'PACK_OPEN'
                  : 'BLIND_SELECT'
  );
  const [highScore, setHighScore] = useState(() => storageService.loadPokerState()?.bestHandScore || 0);
  const saveDebounceRef = useRef<any>(null);

  // Results State
  const [roundResult, setRoundResult] = useState<{blind: number, interest: number, hands: number, math: number} | null>(null);
  const [showRoundResult, setShowRoundResult] = useState(false);

  const [runState, setRunState] = useState<PokerRunState>(() => {
      const saved = storageService.loadPokerState();
      if (saved) {
          return hydrateState(saved);
      }
      return {
          deck: [],
          money: 4,
          ante: 1,
          blindIndex: 0,
          currentBlind: getBlindConfig(1, 0),
          supporters: [],
          consumables: [],
          handLevels: { ...Object.keys(POKER_HAND_LEVELS).reduce((acc, key) => ({ ...acc, [key]: 1 }), {}) },
          vouchers: [],
          currentScore: 0,
          handsRemaining: 4,
          discardsRemaining: 3,
          hand: [],
          discardPile: [],
          shopInventory: [],
          shopVoucher: null,
          isEndless: false,
          voucherRestockedAnte: 0,
          persistentCounters: {},
          handSizeModifier: 0,
          lastHandTypePlayed: undefined
      };
  });

  // Pack Logic
  const savedPack = useRef(storageService.loadPokerState()?.openPack).current;
  const previewPack = debugPreview === 'POKER_PACK' ? PACK_LIBRARY[0] ?? null : PACK_LIBRARY.find(p => p.id === savedPack?.packId) ?? null;
  const [currentPack, setCurrentPack] = useState<PokerPack | null>(previewPack);
  const [currentPackIndex, setCurrentPackIndex] = useState<number | null>(previewPack ? 0 : null);
  const [packContent, setPackContent] = useState<(PokerCard | PokerSupporter | PokerConsumable)[]>(
      previewPack
          ? (savedPack?.content.map(item => 'rarity' in item ? (POKER_SIGNATURE_SUPPORTERS.find(s => s.id === item.id) || SUPPORTERS_LIBRARY.find(s => s.id === item.id) || item) : 'suit' in item ? item : CONSUMABLES_LIBRARY.find(c => c.id === item.id) || item) ?? Array.from({ length: Math.max(1, previewPack.size) }, () => generateRandomPlayingCard(0.4)))
          : []
  );
  const discoveredPokerItemsRef = useRef(new Set<string>());
  const markPokerDiscovery = (kind: 'supporter' | 'consumable' | 'pack' | 'voucher', id?: string) => {
      if (debugPreview || !id) return;
      const key = `poker-${kind}-${id}`;
      if (discoveredPokerItemsRef.current.has(key)) return;
      discoveredPokerItemsRef.current.add(key);
      storageService.markMiniGameDiscovered('POKER', key);
  };

  useEffect(() => {
      runState.shopInventory.forEach(item => {
          if ('rarity' in item) markPokerDiscovery('supporter', item.id);
          else if ('size' in item) markPokerDiscovery('pack', item.id);
          else markPokerDiscovery('consumable', item.id);
      });
      if (runState.shopVoucher) markPokerDiscovery('voucher', runState.shopVoucher.id);
      runState.supporters.forEach(item => markPokerDiscovery('supporter', item.id));
      runState.consumables.forEach(item => markPokerDiscovery('consumable', item.id));
      if (currentPack) markPokerDiscovery('pack', currentPack.id);
      packContent.forEach(item => {
          if ('rarity' in item) markPokerDiscovery('supporter', item.id);
          else if ('type' in item && !('suit' in item)) markPokerDiscovery('consumable', item.id);
      });
  }, [runState.shopInventory, runState.shopVoucher, runState.supporters, runState.consumables, currentPack, packContent, debugPreview]);

  // Play Animation State
  const [lastHandScore, setLastHandScore] = useState<{chips: number, mult: number, total: number, name: string} | null>(null);
  const [animating, setAnimating] = useState(false);
  const [scoreAnimation, setScoreAnimation] = useState<ScoreAnimationState | null>(null);
  const [scoreBreakdown, setScoreBreakdown] = useState<ScoreBreakdownEntry[]>([]);
  const [revealedBreakdownCount, setRevealedBreakdownCount] = useState(0);
  const [selectedCards, setSelectedCards] = useState<string[]>([]);
  const [showHandList, setShowHandList] = useState(false);
  const [showDeckList, setShowDeckList] = useState(false);
  const [showRulesModal, setShowRulesModal] = useState(false);
  const [tutorialStepIndex, setTutorialStepIndex] = useState<number | null>(null);
  
  // Consumable Usage
  const [selectedConsumable, setSelectedConsumable] = useState<PokerConsumable | null>(null);

  // Inspection Modal State (Updated to handle Selling)
  const [inspectedItem, setInspectedItem] = useState<{ item: PokerSupporter | PokerConsumable | PokerCard | PokerPack | PokerVoucher, type: 'CARD'|'SUPPORTER'|'CONSUMABLE'|'PACK'|'VOUCHER', index?: number, isOwned?: boolean } | null>(null);
  const longPressTimer = useRef<any>(null);

  // Sorting
  const [sortRankAsc, setSortRankAsc] = useState(false);

  // Drag/Swipe Select
  const isDraggingRef = useRef(false);
  const lastProcessedCardIdRef = useRef<string | null>(null);
  const scoreAnimationFrameRef = useRef<number | null>(null);

  const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
  const formatPokerCardLabel = (card: PokerCard) => `${getRankDisplay(card.rank)}${card.suit === 'SPADE' ? '♠' : card.suit === 'HEART' ? '♥' : card.suit === 'DIAMOND' ? '♦' : '♣'}`;
  const tutorialStep = tutorialStepIndex === null ? null : pokerTutorialSteps[tutorialStepIndex];
  const getPokerTutorialHighlightClass = (focus: PokerTutorialFocus) => tutorialStep?.focus === focus
      ? 'relative z-[65] ring-4 ring-yellow-300 ring-offset-2 ring-offset-slate-950 shadow-[0_0_28px_rgba(250,204,21,0.55)]'
      : '';
  const getPokerTutorialPanelClass = () => {
      const base = 'absolute left-1/2 w-[min(92vw,440px)] -translate-x-1/2 rounded-lg border-4 border-yellow-400 bg-slate-950 p-4 text-white shadow-2xl pointer-events-auto';
      return tutorialStep?.placement === 'bottom'
          ? `${base} bottom-3 md:bottom-5`
          : `${base} top-3 md:top-5`;
  };
  const openPokerTutorial = (stepIndex = 0) => {
      setShowRulesModal(false);
      setShowDeckList(false);
      setShowHandList(false);
      setTutorialStepIndex(Math.min(Math.max(stepIndex, 0), pokerTutorialSteps.length - 1));
      audioService.playSound('select');
  };
  const closePokerTutorial = () => {
      setTutorialStepIndex(null);
      storageService.saveSeenPokerTutorial();
      audioService.playSound('select');
  };
  const goToNextPokerTutorialStep = () => {
      if (tutorialStepIndex === null) return;
      if (tutorialStepIndex >= pokerTutorialSteps.length - 1) {
          closePokerTutorial();
          return;
      }
      setTutorialStepIndex(tutorialStepIndex + 1);
      audioService.playSound('select');
  };
  const goToPreviousPokerTutorialStep = () => {
      if (tutorialStepIndex === null || tutorialStepIndex === 0) return;
      setTutorialStepIndex(tutorialStepIndex - 1);
      audioService.playSound('select');
  };
  const animateScoreValue = useCallback((from: number, to: number, duration: number, onUpdate: (value: number) => void) => {
      if (scoreAnimationFrameRef.current) cancelAnimationFrame(scoreAnimationFrameRef.current);
      if (duration <= 0 || from === to) {
          onUpdate(to);
          return Promise.resolve();
      }

      return new Promise<void>((resolve) => {
          const start = performance.now();
          const tick = (now: number) => {
              const progress = Math.min(1, (now - start) / duration);
              const eased = 1 - Math.pow(1 - progress, 3);
              const value = Math.round(from + (to - from) * eased);
              onUpdate(value);
              if (progress < 1) {
                  scoreAnimationFrameRef.current = requestAnimationFrame(tick);
              } else {
                  scoreAnimationFrameRef.current = null;
                  resolve();
              }
          };
          scoreAnimationFrameRef.current = requestAnimationFrame(tick);
      });
  }, []);

  useEffect(() => {
      return () => {
          if (scoreAnimationFrameRef.current) cancelAnimationFrame(scoreAnimationFrameRef.current);
      };
  }, []);

  useEffect(() => {
      if (phase === 'PLAY' && !storageService.getSeenPokerTutorial()) {
          setTutorialStepIndex(0);
      }
  }, [phase]);

  const currentTrait=rivalTraitForRun(runState);
  const currentHandInfo = useMemo(() => {
      if (selectedCards.length === 0) return null;
      
      const playedCards = runState.hand.filter(c => selectedCards.includes(c.id));
      const eligible=rivalEligibleCards(currentTrait,playedCards);
      const { type } = getHandResult(eligible, runState.supporters);
      
      const level = runState.handLevels[type] || 1;
      const isDisallowed = eligible.length===0||rivalDisallows(currentTrait,playedCards,type,runState.lastHandTypePlayed)||(runState.currentBlind.bossAbility === 'THE_EYE' && type === runState.lastHandTypePlayed);

      return {
          name: POKER_HAND_LEVELS[type].name,
          level: level,
          type: type,
          isDisallowed
      };
  }, [selectedCards, runState.hand, runState.handLevels, runState.supporters, runState.currentBlind.bossAbility, currentTrait, runState.lastHandTypePlayed]);

  const currentRivalVisual = getPokerRivalById(runState.currentBlind.rivalId) || { ...POKER_RIVALS[0], index: 0, isEndless: false };
  useEffect(()=>{if(!runState.runId)setRunState(prev=>({...prev,runId:crypto.randomUUID()}));},[runState.runId]);
  const currentRivalName = runState.currentBlind.rivalName || runState.currentBlind.name;
  const currentRivalExpression = getPokerRivalExpression(runState.currentScore, runState.currentBlind.scoreGoal);
  const currentRivalPortraitStyle = getPokerRivalPortraitStyle(currentRivalVisual, currentRivalExpression);

  const pokerHero = POKER_HEROES.some(h => h.id === runState.protagonistId) ? runState.protagonistId! : DEFAULT_POKER_HERO;
  useEffect(() => { if (!lobby) voices.current?.reset(pokerHero); return () => voices.current?.stop(); }, [pokerHero, lobby]);
  useEffect(() => { if (!lobby && phase === 'BLIND_SELECT') voices.current?.rival(runState.currentBlind.rivalId, 'spawn'); }, [lobby, phase, runState.currentBlind.rivalId, runState.ante, runState.blindIndex]);
  // A saved hand may already have reached the target during its victory pause.
  // Complete that round once on resume instead of asking for another hand.
  useEffect(() => {
      if (lobby || phase !== 'PLAY' || animating || playLatch.current || runState.currentScore < runState.currentBlind.scoreGoal) return;
      playLatch.current = true;
      voices.current?.result(runState.currentBlind.rivalId, true);
      winBlind();
      playLatch.current = false;
  }, [lobby, phase, animating, runState.currentScore, runState.currentBlind.scoreGoal]);
  const expression: PokerExpression = heroMood ?? (phase === 'GAME_OVER' ? 'defeat' : phase === 'VICTORY' || phase === 'VICTORY_WAIT' ? 'joy' : animating ? 'focus' : phase === 'PLAY' && runState.handsRemaining <= 1 ? 'worry' : runState.currentScore >= runState.currentBlind.scoreGoal * .6 ? 'confident' : 'neutral');
  const flashUse = (name: string, kind: string) => { setUseEffectVisual({ name: t(name), kind }); audioService.playSound('buff'); };
  const effectOverlay = useEffectVisual ? <PokerUseEffect name={useEffectVisual.name} kind={useEffectVisual.kind} onDone={() => setUseEffectVisual(null)} /> : null;
  const heroBadge = <div className="poker-player-badge" data-expression={expression}><PokerPortrait hero={pokerHero} expression={expression}/><div><strong>{t(POKER_HEROES.find(h => h.id === pokerHero)!.name)}</strong><small>{languageMode === 'ENGLISH' ? keepsakeEnglish(pokerHero).name : t(signatureSupporter(pokerHero).name)}</small><small className="poker-player-money">{runState.money} pt</small></div></div>;

  // --- Initialization & Auto Save ---
  useEffect(() => {
      if (debugPreview) return;
      const saved = storageService.loadPokerState();
      if (!saved) {
          initRun();
      } else {
          setRunState(hydrateState(saved));
          if (saved.phase) setPhase(saved.phase === 'PACK_OPEN' && !saved.openPack ? 'SHOP' : saved.phase);
          else if (saved.hand.length > 0) setPhase('PLAY');
          else if (saved.shopInventory.length > 0) setPhase('SHOP');
          else setPhase('BLIND_SELECT');
          
          audioService.playBGM('poker_shop');
      }
  }, []);

  const saveStateNow = useCallback(() => {
      if (finishedRunRef.current || lobby || debugPreview || phase === 'GAME_OVER' || phase === 'VICTORY') return;
      storageService.savePokerState({ ...runState, phase, bestHandScore: highScore, openPack: phase === 'PACK_OPEN' && currentPack ? { packId: currentPack.id, content: packContent } : undefined });
  }, [lobby, debugPreview, phase, runState, highScore, currentPack, packContent]);

  const saveData = useCallback(() => {
      if (saveDebounceRef.current) clearTimeout(saveDebounceRef.current);
      saveDebounceRef.current = setTimeout(() => {
          saveStateNow();
      }, 500);
  }, [saveStateNow]);

  useEffect(() => {
      const handlePageHide = () => saveStateNow();
      window.addEventListener('pagehide', handlePageHide);
      return () => window.removeEventListener('pagehide', handlePageHide);
  }, [saveStateNow]);

  useEffect(() => {
      if (phase !== 'GAME_OVER' && phase !== 'VICTORY') {
          saveData();
      }
  }, [runState, phase, saveData]);

  const initRun = (hero = DEFAULT_POKER_HERO, debugEndless=false, withRivalTraits=false) => {
      const endless=debugEndless&&debugRewardsUnlocked();
      if (!isProtagonistUnlocked(hero)) return;
      playLatch.current = false;
      packLatch.current = false;
      setHeroMood(null);
      finishedRunRef.current=false;
      const deck = createDeck();
      setRunState({
          deck,
          protagonistId: hero,
          runId:crypto.randomUUID(),
          rivalTraitsEnabled:progressRef.current.clears>0&&withRivalTraits===true,
          money: 4,
          ante: endless?9:1,
          blindIndex: 0,
          currentBlind: getBlindConfig(endless?9:1, 0),
          supporters: [signatureSupporter(hero)],
          consumables: [],
          handLevels: { ...Object.keys(POKER_HAND_LEVELS).reduce((acc, key) => ({ ...acc, [key]: 1 }), {}) },
          vouchers: [],
          currentScore: 0,
          handsRemaining: 4,
          discardsRemaining: 3,
          hand: [],
          discardPile: [],
          shopInventory: [],
          shopVoucher: null,
          isEndless: endless,
          voucherRestockedAnte: 0,
          persistentCounters: {},
          handSizeModifier: 0,
          lastHandTypePlayed: undefined
      });
      setHighScore(0);
      setPhase('BLIND_SELECT');
      audioService.playBGM('poker_shop');
  };

  const handleQuit = () => {
      saveStateNow();
      voices.current?.stop();
      onBack();
  };

  const startBlind = () => {
      setRivalWarning(false);
      if (playLatch.current) return;
      setHeroMood(null);
      setScoreFly(null);
      const deck = [...runState.deck].sort(() => Math.random() - 0.5);
      
      let initialHandSize = 8 + (runState.handSizeModifier || 0); // Apply modifier
      if (runState.vouchers.includes('V_PAINT_BRUSH')) initialHandSize += 1;

      const hand = deck.splice(0, initialHandSize);
      hand.sort((a, b) => b.rank - a.rank);
      
      let baseHands = 4;
      if (runState.vouchers.includes('V_GRABBER')) baseHands += 1;
      
      let baseDiscards = 3;
      if (runState.vouchers.includes('V_WASTE')) baseDiscards += 1;

      // Boss Logic Override
      if (runState.currentBlind.bossAbility === 'THE_NEEDLE') baseHands = 1;
      if (runState.currentBlind.bossAbility === 'THE_MANACLE') {
          // Manacle reduces hand size by 1 for this fight
          if (hand.length > 0) {
              const removed = hand.pop();
              if (removed) deck.push(removed); // Return to deck
          }
      } 
      
      setRunState(prev => ({
          ...prev,
          deck,
          hand,
          discardPile: [],
          currentScore: 0,
          handsRemaining: baseHands,
          discardsRemaining: baseDiscards,
          persistentCounters:{...prev.persistentCounters,HANDS_THIS_BLIND:0,DISCARDS_THIS_BLIND:0},
          lastHandTypePlayed: undefined // Reset for "The Eye"
      }));
      setPhase('PLAY');
      audioService.playBGM('poker_play');
  };

  const handleTouchStart = (item: any, type: 'CARD'|'SUPPORTER'|'CONSUMABLE'|'PACK'|'VOUCHER', isOwned: boolean, index?: number) => {
      if (type === 'CARD' && selectedCards.length > 1) {
          if (longPressTimer.current) clearTimeout(longPressTimer.current);
          return;
      }
      longPressTimer.current = setTimeout(() => {
          setInspectedItem({ item, type, isOwned, index });
      }, 500);
  };
  const handleTouchEnd = () => { if (longPressTimer.current) clearTimeout(longPressTimer.current); };
  const handleContextMenu = (e: React.MouseEvent, item: any, type: 'CARD'|'SUPPORTER'|'CONSUMABLE'|'PACK'|'VOUCHER', isOwned: boolean, index?: number) => { 
      e.preventDefault(); 
      if (type === 'CARD' && selectedCards.length > 1) return;
      setInspectedItem({ item, type, isOwned, index }); 
  };

  const toggleSelect = (id: string) => {
      if (animating) return;
      if (selectedCards.includes(id)) {
          setSelectedCards(prev => prev.filter(c => c !== id));
          return;
      }
      if (selectedCards.length >= 5) return;
      if (longPressTimer.current) clearTimeout(longPressTimer.current);
      setSelectedCards(prev => [...prev, id]);
      audioService.playSound('select');
  };
  const handlePointerDown = (e: React.PointerEvent, id: string) => { e.preventDefault(); isDraggingRef.current = true; lastProcessedCardIdRef.current = id; toggleSelect(id); };
  const handlePointerMove = (e: React.PointerEvent) => {
      if (!isDraggingRef.current) return;
      e.preventDefault();
      const element = document.elementFromPoint(e.clientX, e.clientY);
      const cardContainer = element?.closest('[data-card-id]');
      if (cardContainer) {
          const id = cardContainer.getAttribute('data-card-id');
          if (id && id !== lastProcessedCardIdRef.current) { lastProcessedCardIdRef.current = id; toggleSelect(id); }
      }
  };
  const handlePointerUp = () => { isDraggingRef.current = false; lastProcessedCardIdRef.current = null; };
  const sortHandRank = () => {
      const newAsc = !sortRankAsc;
      setSortRankAsc(newAsc);
      const newHand = [...runState.hand].sort((a, b) => newAsc ? a.rank - b.rank : b.rank - a.rank);
      setRunState(prev => ({ ...prev, hand: newHand }));
      audioService.playSound('select');
  };
  const sortHandSuit = () => {
      const newHand = [...runState.hand].sort((a, b) => { if (a.suit !== b.suit) return a.suit.localeCompare(b.suit); return b.rank - a.rank; });
      setRunState(prev => ({ ...prev, hand: newHand }));
      audioService.playSound('select');
  };

  const playHand = async () => {
      if (playLatch.current || animating || selectedCards.length === 0 || runState.handsRemaining <= 0) return;
      playLatch.current = true;
      
      const playedCards = runState.hand.filter(c => selectedCards.includes(c.id));
      const heldCards = runState.hand.filter(c => !selectedCards.includes(c.id));
      const eligible=rivalEligibleCards(currentTrait,playedCards);
      const { type, cards: scoringCards } = getHandResult(eligible, runState.supporters);
      const breakdown: ScoreBreakdownEntry[] = [];
      const maxHandsForBlind = runState.currentBlind.bossAbility === 'THE_NEEDLE' ? 1 : 4;
      const handsPlayedThisBlind = (runState.persistentCounters.HANDS_THIS_BLIND??Math.max(0,maxHandsForBlind-runState.handsRemaining))+1;
      
      const spaceLevelUp = runState.supporters.some(s => s.id === 'SUP_SPACE') && Math.random() < 0.25;
      const level = (runState.handLevels[type] || 1) + (spaceLevelUp ? 1 : 0);
      const baseStats = POKER_HAND_LEVELS[type];
      
      // Boss Constraint: THE_EYE (Cannot repeat hand types)
      const isDisallowed = eligible.length===0||rivalDisallows(currentTrait,playedCards,type,runState.lastHandTypePlayed)||(runState.currentBlind.bossAbility === 'THE_EYE' && type === runState.lastHandTypePlayed);

      let chips = isDisallowed ? 0 : (baseStats.baseChips + (level - 1) * 10);
      let mult = isDisallowed ? 0 : (baseStats.baseMult + (level - 1) * 1);

      if (!isDisallowed) {
          if (spaceLevelUp) {
              breakdown.push({
                  id: `space-${Date.now()}`,
                  label: `宇宙人がひらめいた (${baseStats.name} Lv.${level})`,
                  accent: 'special'
              });
          }
          breakdown.push({
              id: `base-${Date.now()}`,
              label: `${baseStats.name} Lv.${level}`,
              chipsDelta: baseStats.baseChips + (level - 1) * 10,
              multDelta: baseStats.baseMult + (level - 1) * 1,
              accent: 'special'
          });
      }

      let bonusMoney = 0;
      const cardsToDestroy: string[] = [];
      const scoringCardAdjustmentEntries: ScoreBreakdownEntry[] = [];
      let totalScoringCardChipGain = 0;
      let totalScoringCardMultGain = 0;
      const vampireAbsorbedCards = runState.supporters.some(s => s.id === 'SUP_VAMPIRE')
          ? scoringCards.filter(c => c.enhancement)
          : [];
      const vampireAbsorbedIds = new Set(vampireAbsorbedCards.map(c => c.id));
      const scoringCounters = { ...runState.persistentCounters,EXP_LEVELS:Object.values(runState.handLevels).reduce((sum,lv)=>sum+Math.max(0,lv-1),0)+(spaceLevelUp?1:0) };
      const dnaCloneCard = runState.supporters.some(s => s.id === 'SUP_DNA') && handsPlayedThisBlind === 1 && playedCards.length === 1
          ? { ...playedCards[0], id: `dna-${Date.now()}-${Math.random()}`, isSelected: false }
          : null;
      if (vampireAbsorbedCards.length > 0) {
          scoringCounters['VAMPIRE_ABSORBED'] = (scoringCounters['VAMPIRE_ABSORBED'] || 0) + vampireAbsorbedCards.length;
          breakdown.push({
              id: `vampire-absorb-${Date.now()}`,
              label: `吸血鬼が強化を吸収 (${vampireAbsorbedCards.length}枚 / 永続 x${(1 + scoringCounters['VAMPIRE_ABSORBED'] * 0.2).toFixed(1)})`,
              accent: 'special'
          });
      }
      if (dnaCloneCard) {
          breakdown.push({
              id: `dna-${Date.now()}`,
              label: `クローン実験で ${formatPokerCardLabel(playedCards[0])} をデッキにコピー`,
              accent: 'special'
          });
      }

      scoringCards.forEach(c => {
          let val = c.rank;
          if (val > 10 && val < 14) val = 10;
          if (val === 14) val = 11;
          const cardChipGain = val + c.bonusChips;
          const cardMultGain = c.multMultiplier - 1;
          chips += cardChipGain;
          mult += cardMultGain;
          totalScoringCardChipGain += cardChipGain;
          totalScoringCardMultGain += cardMultGain;
          
          if (c.enhancement === 'GLASS') {
              mult *= 2;
              scoringCardAdjustmentEntries.push({
                  id: `glass-${c.id}`,
                  label: `${formatPokerCardLabel(c)} ガラス補正`,
                  multFactor: 2,
                  accent: 'mult'
              });
              if (Math.random() < 0.25) cardsToDestroy.push(c.id);
          }
          if (c.enhancement === 'GOLD') {
              bonusMoney += 3;
              scoringCardAdjustmentEntries.push({
                  id: `gold-${c.id}`,
                  label: `${formatPokerCardLabel(c)} 部活ポイント +3 pt`,
                  accent: 'special'
              });
          }
      });

      if (scoringCards.length > 0) {
          breakdown.push({
              id: `cards-total-${Date.now()}`,
              label: `得点カード合計 (${scoringCards.length}枚)`,
              chipsDelta: totalScoringCardChipGain !== 0 ? totalScoringCardChipGain : undefined,
              multDelta: totalScoringCardMultGain !== 0 ? totalScoringCardMultGain : undefined,
              accent: totalScoringCardMultGain > 0 ? 'mult' : 'chips'
          });
      }
      breakdown.push(...scoringCardAdjustmentEntries);

      rivalEligibleCards(currentTrait,heldCards).forEach(c => {
          if (c.enhancement === 'STEEL') {
              mult *= 1.5;
              breakdown.push({
                  id: `steel-${c.id}`,
                  label: `${formatPokerCardLabel(c)} スチール保持`,
                  multFactor: 1.5,
                  accent: 'mult'
              });
          }
      });

      const ctx: PokerScoringContext = {
          chips, mult, handType: type, cards: scoringCards, handCards: rivalEligibleCards(currentTrait,runState.hand), playedCards:eligible,
          handsPlayed: handsPlayedThisBlind,
          handsRemaining: runState.handsRemaining,
          discardsUsed: runState.persistentCounters.DISCARDS_THIS_BLIND??Math.max(0,3-runState.discardsRemaining),
          discardsRemaining: runState.discardsRemaining,
          consumablesCount: runState.consumables.length,
          moneyDelta: 0,
          deckState: runState.deck,
          money: runState.money,
          persistentCounters: scoringCounters
      };
      
      for(const card of [...scoringCards,...rivalEligibleCards(currentTrait,heldCards)]){
          const beforeChips=ctx.chips,beforeMult=ctx.mult,beforeMoney=ctx.moneyDelta;
          extraCardEffect(card,ctx,heldCards.includes(card));
          if(ctx.chips!==beforeChips||ctx.mult!==beforeMult||ctx.moneyDelta!==beforeMoney)breakdown.push({id:'extra-'+card.id,label:formatPokerCardLabel(card)+' '+t(EXTRA_ENHANCEMENTS[card.enhancement as ExtraEnhancement]?.name||''),chipsDelta:ctx.chips-beforeChips||undefined,multDelta:ctx.mult-beforeMult||undefined,moneyDelta:ctx.moneyDelta-beforeMoney||undefined,accent:'special'});
      }
      runState.supporters.forEach(s => {
          if (s.triggerOn !== 'HAND_PLAYED' && s.triggerOn) return;
          const beforeChips = ctx.chips;
          const beforeMult = ctx.mult;
          const beforeMoneyDelta = ctx.moneyDelta;
          s.effect(ctx);
          const chipDelta = Math.floor(ctx.chips - beforeChips);
          const multDelta = Math.floor(ctx.mult - beforeMult);
          const moneyDelta = Math.floor(ctx.moneyDelta - beforeMoneyDelta);
          const multFactor = beforeMult !== 0 && ctx.mult !== beforeMult && (Math.abs(multDelta) === 0 || (s.id.startsWith("SIGNATURE_") && s.description.includes("倍率 ×")))
              ? Number((ctx.mult / beforeMult).toFixed(2))
              : undefined;
          if (chipDelta !== 0 || multDelta !== 0 || moneyDelta !== 0 || (multFactor !== undefined && multFactor !== 1)) {
              breakdown.push({
                  id: `supporter-${s.id}-${breakdown.length}`,
                  label: s.name,
                  chipsDelta: chipDelta !== 0 ? chipDelta : undefined,
                  multDelta: !multFactor && multDelta !== 0 ? multDelta : undefined,
                  moneyDelta: moneyDelta !== 0 ? moneyDelta : undefined,
                  multFactor: multFactor !== undefined && multFactor !== 1 ? multFactor : undefined,
                  accent: moneyDelta !== 0 ? 'special' : (multDelta !== 0 || multFactor ? 'mult' : 'chips')
              });
          }
      });

      // Apply Supporter Edition Bonuses
      runState.supporters.forEach(s => {
          if (s.edition === 'FOIL') {
              ctx.chips += 50;
              breakdown.push({
                  id: `edition-${s.id}-foil`,
                  label: `${s.name} FOIL`,
                  chipsDelta: 50,
                  accent: 'chips'
              });
          }
          if (s.edition === 'HOLOGRAPHIC') {
              ctx.mult += 10;
              breakdown.push({
                  id: `edition-${s.id}-holo`,
                  label: `${s.name} HOLOGRAPHIC`,
                  multDelta: 10,
                  accent: 'mult'
              });
          }
          if (s.edition === 'POLYCHROME') {
              ctx.mult *= 1.5;
              breakdown.push({
                  id: `edition-${s.id}-poly`,
                  label: `${s.name} POLYCHROME`,
                  multFactor: 1.5,
                  accent: 'mult'
              });
          }
      });

      const trait=currentTrait;
      const beforeTraitChips=ctx.chips,beforeTraitMult=ctx.mult;
      applyRivalTrait(trait,ctx,playedCards);
      if(trait&&(ctx.chips!==beforeTraitChips||ctx.mult!==beforeTraitMult))breakdown.push({id:'rival-trait',label:t(trait.name),chipsDelta:ctx.chips-beforeTraitChips||undefined,multFactor:beforeTraitMult?Number((ctx.mult/beforeTraitMult).toFixed(2)):undefined,accent:'special'});
      chips = Math.floor(ctx.chips);
      mult = Math.max(0,Number(ctx.mult.toFixed(2)));
      bonusMoney += Math.floor(ctx.moneyDelta);
      if (isDisallowed) { chips = 0; mult = 0; }
      const score = Math.floor(chips * mult);
      const handName = isDisallowed ? "制約により無効" : baseStats.name;

      setLastHandScore({ chips, mult, total: score, name: handName });
      if (score > highScore) setHighScore(score);
      setAnimating(true);
      setPlayedVisuals(playedCards);
      setScoringVisualIds(scoringCards.map(card => card.id));
      setScoringCardIndex(-1);
      setHeroMood(isDisallowed ? 'worry' : 'focus');
      if (!isDisallowed) voices.current?.hero(/FLUSH|STRAIGHT|HOUSE|FOUR|FIVE/.test(type) ? 'skill' : 'attack');
      setScoreBreakdown(isDisallowed ? [] : breakdown);
      setRevealedBreakdownCount(0);
      setScoreAnimation({
          handName,
          chips,
          mult,
          total: score,
          displayChips: isDisallowed ? 0 : baseStats.baseChips + (level - 1) * 10,
          displayMult: isDisallowed ? 0 : baseStats.baseMult + (level - 1),
          displayTotal: 0,
          phase: 'hand',
          isDisallowed
      });
      audioService.playSound(isDisallowed ? 'wrong' : 'attack');

      if (isDisallowed) {
          await sleep(1100);
      } else {
          await sleep(180);
          for (let i = 0; i < playedCards.length; i++) {
              if (!alive.current) return;
              setScoringCardIndex(i);
              const runningChips = baseStats.baseChips + (level - 1) * 10 + playedCards.slice(0, i + 1).filter(card => scoringCards.some(scored => scored.id === card.id)).reduce((sum, card) => sum + (card.rank === 14 ? 11 : Math.min(10, card.rank)) + card.bonusChips, 0);
              setScoreAnimation(prev => prev ? { ...prev, displayChips: runningChips } : prev);
              audioService.playSound('select');
              await sleep(140);
          }
          for (let i = 0; i < breakdown.length; i++) {
              if (!alive.current) return;
              setRevealedBreakdownCount(i + 1);
              audioService.playSound(breakdown[i].accent === 'mult' ? 'buff' : breakdown[i].accent === 'chips' ? 'select' : 'correct');
              await sleep(120);
          }
          await sleep(100);
          setScoreAnimation(prev => prev ? { ...prev, phase: 'chips' } : prev);
          audioService.playSound('select');
          await animateScoreValue(baseStats.baseChips + (level - 1) * 10 + scoringCards.reduce((sum, card) => sum + (card.rank === 14 ? 11 : Math.min(10, card.rank)) + card.bonusChips, 0), chips, 420, (value) => {
              setScoreAnimation(prev => prev ? { ...prev, displayChips: value } : prev);
          });

          await sleep(120);
          setScoreAnimation(prev => prev ? { ...prev, phase: 'mult' } : prev);
          audioService.playSound('buff');
          await animateScoreValue(baseStats.baseMult + (level - 1), mult, 360, (value) => {
              setScoreAnimation(prev => prev ? { ...prev, displayMult: value } : prev);
          });

          await sleep(140);
          setScoreAnimation(prev => prev ? { ...prev, phase: 'total' } : prev);
          audioService.playSound('correct');
          await animateScoreValue(0, score, 520, (value) => {
              setScoreAnimation(prev => prev ? { ...prev, displayTotal: value } : prev);
          });

          await sleep(520);
      }

      if (!alive.current) return;
      const newScore = runState.currentScore + score;
      setScoreFly(score > 0 ? score : null);
      setRivalHit(score > 0);
      setHeroMood(score >= runState.currentBlind.scoreGoal * .5 ? 'confident' : null);
      if (score > 0 && newScore < runState.currentBlind.scoreGoal && runState.handsRemaining > 1) voices.current?.rival(runState.currentBlind.rivalId, 'damage');
      const removeVampireAbsorbedEnhancement = (card: PokerCard): PokerCard => {
          if (!vampireAbsorbedIds.has(card.id)) return card;
          return {
              ...card,
              enhancement: undefined,
              bonusChips: 0,
              multMultiplier: 1
          };
      };
      const remainingPlayedCards = playedCards
          .filter(c => !cardsToDestroy.includes(c.id))
          .map(removeVampireAbsorbedEnhancement);
      
      let newHand = heldCards.map(removeVampireAbsorbedEnhancement);
      let currentDeck = runState.deck.map(removeVampireAbsorbedEnhancement);
      let newDiscardPile = [...runState.discardPile.map(removeVampireAbsorbedEnhancement), ...remainingPlayedCards];
      
      if (runState.currentBlind.bossAbility === 'THE_HOOK') {
          if (newHand.length > 0) {
              newHand.sort(() => Math.random() - 0.5);
              const hookDiscarded = newHand.splice(0, 2);
              newDiscardPile.push(...hookDiscarded);
          }
      }

      let handSize = 8 + (runState.handSizeModifier || 0);
      if (runState.vouchers.includes('V_PAINT_BRUSH')) handSize += 1;
      if (runState.currentBlind.bossAbility === 'THE_MANACLE') handSize -= 1;

      const drawCount = Math.max(0, handSize - newHand.length);
      if (drawCount > 0 && currentDeck.length > 0) {
          const drawn = currentDeck.splice(0, drawCount);
          newHand = [...newHand, ...drawn];
      }
      if (dnaCloneCard) {
          currentDeck.push(removeVampireAbsorbedEnhancement(dnaCloneCard));
      }
      newHand.sort((a, b) => b.rank - a.rank);

      setRunState(prev => {
          const newCounters = { ...prev.persistentCounters };
          newCounters['HANDS_PLAYED'] = (newCounters['HANDS_PLAYED'] || 0) + 1;
          newCounters.HANDS_THIS_BLIND=handsPlayedThisBlind;
          if (vampireAbsorbedCards.length > 0) {
              newCounters['VAMPIRE_ABSORBED'] = (newCounters['VAMPIRE_ABSORBED'] || 0) + vampireAbsorbedCards.length;
          }
          if (type === 'STRAIGHT' || type === 'STRAIGHT_FLUSH' || type === 'ROYAL_FLUSH') {
              newCounters['STRAIGHTS_PLAYED'] = (newCounters['STRAIGHTS_PLAYED'] || 0) + 1;
          }
          const nextHandLevels = spaceLevelUp
              ? { ...prev.handLevels, [type]: Math.max(prev.handLevels[type] || 1, level) }
              : prev.handLevels;

          return {
            ...prev,
            currentScore: newScore,
            hand: newHand,
            deck: currentDeck,
            discardPile: newDiscardPile,
            handsRemaining: prev.handsRemaining - 1,
            money: prev.money + bonusMoney,
            persistentCounters: newCounters,
            handLevels: nextHandLevels,
            lastHandTypePlayed: type // Record last hand for "The Eye"
          }
      });
      setSelectedCards([]);
      setScoreAnimation(null);
      setScoreBreakdown([]);
      setRevealedBreakdownCount(0);
      setAnimating(false);
      setPlayedVisuals([]);

      if (newScore >= runState.currentBlind.scoreGoal) {
          audioService.playSound('win');
          setHeroMood('joy');
          voices.current?.result(runState.currentBlind.rivalId, true);
          await new Promise(r => setTimeout(r, 1000));
          if (!alive.current) return;
          winBlind(Math.max(0, runState.handsRemaining - 1));
          playLatch.current = false;
      } else if (runState.handsRemaining - 1 <= 0) {
          audioService.playSound('lose');
          setHeroMood('defeat');
          voices.current?.result(runState.currentBlind.rivalId, false);
          saveRecord(score);
          setPhase('GAME_OVER');
          storageService.clearPokerState();
      } else { playLatch.current = false; }
  };

  const discardHand = () => {
      if (playLatch.current || animating || selectedCards.length === 0 || runState.discardsRemaining <= 0) return;
      
      const discardedCards = runState.hand.filter(c => selectedCards.includes(c.id));
      let newHand = runState.hand.filter(c => !selectedCards.includes(c.id));
      let currentDeck = [...runState.deck];
      let newDiscardPile = [...runState.discardPile, ...discardedCards];
      
      let handSize = 8 + (runState.handSizeModifier || 0);
      if (runState.vouchers.includes('V_PAINT_BRUSH')) handSize += 1;
      if (runState.currentBlind.bossAbility === 'THE_MANACLE') handSize -= 1;

      const drawCount = Math.max(0, handSize - newHand.length);
      if (drawCount > 0 && currentDeck.length > 0) {
          const drawn = currentDeck.splice(0, drawCount);
          newHand = [...newHand, ...drawn];
      }
      newHand.sort((a, b) => b.rank - a.rank);

      setRunState(prev => ({
          ...prev,
          hand: newHand,
          deck: currentDeck,
          discardPile: newDiscardPile,
          persistentCounters:{...prev.persistentCounters,DISCARDS_THIS_BLIND:(prev.persistentCounters.DISCARDS_THIS_BLIND||0)+1},
          discardsRemaining: prev.discardsRemaining - 1
      }));
      setSelectedCards([]);
      audioService.playSound('select');
  };

  const winBlind = (remainingHands = runState.handsRemaining) => {
      const progressNext=awardPokerWin(progressRef.current,runState.runId||'legacy',runState.ante,runState.blindIndex);
      if(progressNext!==progressRef.current){progressRef.current=progressNext;setProgress(progressNext);persistPokerProgress(progressNext);}

      const interestCap = runState.vouchers.includes('V_SEED_MONEY') ? 10 : 5;
      const interest = Math.min(interestCap, Math.floor(runState.money / 5));
      const handBonus = remainingHands;
      const blindReward = runState.currentBlind.rewardMoney;
      
      // Add round earnings before Math phase
      const roundTotal = blindReward + interest + handBonus;
      setRunState(prev => ({
          ...prev,
          money: prev.money + roundTotal,
          deck: [...prev.deck, ...prev.hand, ...prev.discardPile],
          hand: [],
          discardPile: [],
          lastHandTypePlayed: undefined
      }));

      // Set partial result (Math bonus will be added later)
      setRoundResult({
          blind: blindReward,
          interest: interest,
          hands: handBonus,
          math: 0
      });

      if (runState.ante === 8 && runState.blindIndex === 2 && !runState.isEndless) {
          setPhase('VICTORY_WAIT');
      } else {
          setPhase('MATH');
      }
  };

  const handleMathComplete = (correctCount: number) => {
      const bonus = correctCount * 1; // $1 per correct answer
      setRunState(prev => ({ ...prev, money: prev.money + bonus }));
      
      setRoundResult(prev => prev ? ({ ...prev, math: bonus }) : null);
      
      generateShop();
      setShowRoundResult(true);
      // Phase set to SHOP, but modal is shown on top
      setPhase('SHOP');
  };

  const closeResultModal = () => {
      setShowRoundResult(false);
      // Play BGM only after closing the modal to start the Shop phase music
      audioService.playBGM('poker_shop');
  };

  const proceedToEndless = () => {
      setRunState(prev => ({ ...prev, isEndless: true }));
      generateShop();
      setPhase('SHOP');
      audioService.playBGM('poker_shop');
  };

  const finishRunVictory = () => {
      // A pending autosave or pagehide must not recreate a completed run.
      finishedRunRef.current=true;
      if(saveDebounceRef.current)clearTimeout(saveDebounceRef.current);
      storageService.unlockPokerExpandedSupporters(EXPANDED_SUPPORTER_IDS.length);
      saveRecord();
      storageService.clearPokerState();
      onBack();
  };

  const saveRecord = (latestScore = 0) => {
      storageService.savePokerScore({
          id: `poker-${Date.now()}`,
          date: Date.now(),
          ante: runState.ante,
          money: runState.money,
          bestHandScore: Math.max(highScore, runState.currentScore, latestScore)
      });
  };

  const generateShop = () => {
      const items: (PokerSupporter | PokerConsumable | PokerPack)[] = [];
      const supporters = [...availableSupporters].sort(() => Math.random() - 0.5);
      items.push(supporters[0]);
      items.push(supporters[1]);
      const consumables = [...availableConsumables].sort(() => Math.random() - 0.5);
      items.push(consumables[0]);
      items.push(consumables[1]);
      const packs = [...availablePacks].sort(() => Math.random() - 0.5);
      items.push(packs[0]);
      items.push(packs[1]);

      // V_OVERSTOCK Logic: +1 Shop Slot
      if (runState.vouchers.includes('V_OVERSTOCK')) {
          if (Math.random() < 0.5) {
              items.push(supporters[2]);
          } else {
              items.push(consumables[2]);
          }
      }

      // Voucher Logic (Fixed per Ante)
      let voucher = runState.shopVoucher;
      let restockedAnte = runState.voucherRestockedAnte;

      if (runState.ante > restockedAnte) {
          const availableVouchers = VOUCHERS_LIBRARY.filter(v => !runState.vouchers.includes(v.id));
          if (availableVouchers.length > 0) {
              voucher = availableVouchers[Math.floor(Math.random() * availableVouchers.length)];
          } else {
              voucher = null;
          }
          restockedAnte = runState.ante;
      }

      items.forEach(item => {
          if ('rarity' in item) markPokerDiscovery('supporter', item.id);
          else if ('size' in item) markPokerDiscovery('pack', item.id);
          else markPokerDiscovery('consumable', item.id);
      });
      if (voucher) markPokerDiscovery('voucher', voucher.id);

      setRunState(prev => ({
          ...prev, 
          shopInventory: items, 
          shopVoucher: voucher,
          voucherRestockedAnte: restockedAnte 
      }));
  };

  const getPrice = (basePrice: number) => {
      if (runState.vouchers.includes('V_CLEARANCE')) {
          return Math.floor(basePrice * 0.75);
      }
      return basePrice;
  };

  const buyItem = (item: PokerSupporter | PokerConsumable | PokerPack | PokerVoucher, index: number, type: 'NORMAL' | 'VOUCHER') => {
      const finalPrice = getPrice(item.price);
      
      if (runState.money < finalPrice) return;
      
      if (type === 'VOUCHER') {
          setRunState(prev => ({
              ...prev,
              money: prev.money - finalPrice,
              vouchers: [...prev.vouchers, item.id],
              shopVoucher: null
          }));
      } else if ('size' in item) {
          openPack(item as PokerPack, index);
      } else if ('rarity' in item) { 
          if (runState.supporters.length >= 5) return; 
          setRunState(prev => ({ ...prev, money: prev.money - finalPrice, supporters: [...prev.supporters, item as PokerSupporter], shopInventory: prev.shopInventory.filter((_, i) => i !== index) }));
      } else { 
          if (runState.consumables.length >= 2) return; 
          setRunState(prev => ({ ...prev, money: prev.money - finalPrice, consumables: [...prev.consumables, item as PokerConsumable], shopInventory: prev.shopInventory.filter((_, i) => i !== index) }));
      }
      audioService.playSound('select');
  };

  const decoratePackCard=(card:PokerCard,pack:PokerPack)=>{
      const recipe=PACK_RECIPES[pack.id];
      if(recipe?.suit)card.suit=recipe.suit;
      if(recipe?.black)card.suit=Math.random()<.5?'SPADE':'CLUB';
      if(recipe?.ranks)card.rank=recipe.ranks[Math.floor(Math.random()*recipe.ranks.length)];
      const unlocked=Object.keys(EXTRA_ENHANCEMENTS).filter((_,i)=>progressTier>=i+1) as ExtraEnhancement[];
      if(recipe?.enhancement)card.enhancement=recipe.enhancement;
      else if(unlocked.length&&Math.random()<.22)card.enhancement=unlocked[Math.floor(Math.random()*unlocked.length)];
      return card;
  };
  const createPackPreview = (pack: PokerPack) => {
      markPokerDiscovery('pack', pack.id);
      const content: (PokerCard | PokerSupporter | PokerConsumable)[] = [];

      if (pack.type === 'STANDARD') {
          const ENHANCEMENT_RATE = 0.4;
          for (let i = 0; i < pack.size; i++) {
             let card = decoratePackCard(generateRandomPlayingCard(ENHANCEMENT_RATE),pack);
             let retries = 0;
             while (content.some(c => 'suit' in c && c.suit === card.suit && c.rank === card.rank) && retries < 10) {
                 card = decoratePackCard(generateRandomPlayingCard(ENHANCEMENT_RATE),pack);
                 retries++;
             }
             content.push(card);
          }
      } else {
          let pool: (PokerSupporter | PokerConsumable)[] = [];
          if (pack.type === 'BUFF') {
              pool = [...availableConsumables.filter(c => c.type === 'PLANET' || c.type === 'TAROT')];
          } else if (pack.type === 'SUPPORTER') {
              pool = [...availableSupporters];
          } else if (pack.type === 'SPECTRAL') {
              pool = [...availableConsumables.filter(c => c.type === 'SPECTRAL')];
          }
          const recipe=PACK_RECIPES[pack.id];
          if(recipe?.family==='EXPANSION')pool=pool.filter(c=>c.id.startsWith('EXP_'));
          else if(recipe?.family)pool=pool.filter(c=>'type' in c&&c.type===recipe.family);
          pool = pool.sort(() => Math.random() - 0.5);
          for (let i = 0; i < Math.min(pack.size, pool.length); i++) {
              content.push(pool[i]);
              const item = pool[i];
              if ('rarity' in item) markPokerDiscovery('supporter', item.id);
              else markPokerDiscovery('consumable', item.id);
          }
      }
      return content;
  };

  const openPack = (pack: PokerPack, index: number) => {
      if (packLatch.current) return;
      const isSupporterPack = pack.type === 'SUPPORTER';
      const isConsumablePack = pack.type === 'BUFF' || pack.type === 'SPECTRAL';
      if (isSupporterPack && runState.supporters.length >= 5) return;
      if (isConsumablePack && runState.consumables.length >= 2) return;

      const content = createPackPreview(pack);
      if (content.length === 0) return;
      const finalPrice = getPrice(pack.price);
      if (runState.money < finalPrice) return;

      setRunState(prev => ({
          ...prev,
          money: prev.money - finalPrice,
          shopInventory: prev.shopInventory.filter((_, i) => i !== index)
      }));
      packLatch.current = true;
      packChoiceTaken.current = false;
      setPackRevealed(false);
      setCurrentPack(pack);
      setCurrentPackIndex(index);
      setPackContent(content);
      setPhase('PACK_OPEN');
      audioService.playSound('select');
  };

  const selectPackItem = (item: PokerCard | PokerSupporter | PokerConsumable) => {
      if (packChoiceTaken.current || !packRevealed || !currentPack || currentPackIndex === null) return;
      if ('rarity' in item && runState.supporters.length >= 5) return;
      if (!('suit' in item) && !('rarity' in item) && runState.consumables.length >= 2) return;

      packChoiceTaken.current = true;
      setRunState(prev => ({
          ...prev,
          deck: 'suit' in item ? [...prev.deck, item as PokerCard] : prev.deck,
          supporters: 'rarity' in item ? [...prev.supporters, item as PokerSupporter] : prev.supporters,
          consumables: !('suit' in item) && !('rarity' in item) ? [...prev.consumables, item as PokerConsumable] : prev.consumables
      }));
      flashUse('name' in item ? item.name : formatPokerCardLabel(item), 'PACK');
      audioService.playSound('win');
      packLatch.current = false;
      setPhase('SHOP');
      setCurrentPack(null);
      setCurrentPackIndex(null);
  };

  const nextBlind = () => {
      let nextIndex = runState.blindIndex + 1;
      let nextAnte = runState.ante;
      if (nextIndex > 2) { nextIndex = 0; nextAnte++; }
      setRunState(prev => ({ ...prev, ante: nextAnte, blindIndex: nextIndex, currentBlind: getBlindConfig(nextAnte, nextIndex, undefined, prev.currentBlind.rivalId) }));
      setPhase('BLIND_SELECT');
  };

  const useConsumable = (consumable: PokerConsumable, index: number) => {
      if (consumable.type === 'PLANET') {
          flashUse(consumable.name, consumable.type);
          const currentHand = getHandResult(runState.hand, runState.supporters).type;
          const basicPool = ['HIGH_CARD', 'PAIR', 'TWO_PAIR', 'THREE_OF_A_KIND', 'STRAIGHT', 'FLUSH'];
          const advancedPool = ['FULL_HOUSE', 'FOUR_OF_A_KIND', 'STRAIGHT_FLUSH', 'ROYAL_FLUSH', 'FIVE_OF_A_KIND', 'FLUSH_FIVE'];
          const mapped = EXTRA_PLANETS[consumable.id]||PLANET_TARGETS[consumable.id];
          const targetHand = consumable.id === 'TXT_RANDOM_BASIC'
              ? basicPool[Math.floor(Math.random() * basicPool.length)]
              : consumable.id === 'TXT_RANDOM_ADV'
                ? advancedPool[Math.floor(Math.random() * advancedPool.length)]
                : consumable.id === 'TXT_BLACK_HANDBOOK'
                  ? currentHand
                  : mapped?.hand || 'HIGH_CARD';
          const levelGain = mapped?.levels || (consumable.id === 'TXT_BLACK_HANDBOOK' ? 1 : 1);
          setRunState(prev => ({ ...prev, handLevels: { ...prev.handLevels, [targetHand]: (prev.handLevels[targetHand]||1) + levelGain }, persistentCounters:{...prev.persistentCounters,EXP_LEVELS:(prev.persistentCounters.EXP_LEVELS||0)+levelGain}, consumables: prev.consumables.filter((_, i) => i !== index) }));
          audioService.playSound('win');
      } else if (consumable.type === 'TAROT') { setSelectedConsumable(consumable); } else if (consumable.type === 'SPECTRAL') { handleSpectral(consumable, index); }
  };
  
  const handleSpectral = (consumable: PokerConsumable, index: number) => {
      if(consumable.id.startsWith('SPX_')){const next=applyExtraSpectral(runState,consumable.id);if(!next){audioService.playSound('wrong');return;}next.consumables=next.consumables.filter((_,i)=>i!==index);setRunState(next);audioService.playSound('win');return;}

      let newState = { ...runState };
      const requiresSupporter = ['SPC_ANKH', 'SPC_HEX', 'SPC_PHANTOM_BELL', 'SPC_CURSE_BOX', 'SPC_AURA'].includes(consumable.id);
      const requiresHand = ['SPC_IMMOLATE', 'SPC_OUIJA', 'SPC_METEOR', 'SPC_MIRROR', 'SPC_VOID_NOTE', 'SPC_GHOST_WRITER'].includes(consumable.id);
      if (requiresSupporter && newState.supporters.length === 0) {
          audioService.playSound('wrong');
          return;
      }
      if (requiresHand && newState.hand.length === 0) {
          audioService.playSound('wrong');
          return;
      }
      
      if (consumable.id === 'SPC_BLACKHOLE') { 
          Object.keys(newState.handLevels).forEach(k => newState.handLevels[k] += 1); 
          audioService.playSound('win'); 
      } 
      else if (consumable.id === 'SPC_IMMOLATE') { 
          if (newState.hand.length > 0) { 
              const shuffled = [...newState.hand].sort(() => Math.random() - 0.5); 
              const destroyed = shuffled.slice(0, 5).map(c => c.id); 
              newState.hand = newState.hand.filter(c => !destroyed.includes(c.id)); 
              newState.money += 20; 
              audioService.playSound('attack'); 
          } 
      } 
      else if (consumable.id === 'SPC_ANKH') { 
          if (newState.supporters.length > 0) { 
              const target = newState.supporters[Math.floor(Math.random() * newState.supporters.length)]; 
              newState.supporters = [target, { ...target, id: `copy-${Date.now()}` }]; 
              audioService.playSound('win'); 
          } 
      } 
      else if (consumable.id === 'SPC_HEX') { 
          if (newState.supporters.length > 0) {
              const target = newState.supporters[Math.floor(Math.random() * newState.supporters.length)];
              const polychromeSupporter: PokerSupporter = { ...target, edition: 'POLYCHROME' };
              newState.supporters = [polychromeSupporter];
              audioService.playSound('win');
          }
      } 
      else if (consumable.id === 'SPC_OUIJA') { 
          if (newState.hand.length > 0) { 
              const ranks = newState.hand.map(c => c.rank); 
              const targetRank = ranks[Math.floor(Math.random() * ranks.length)]; 
              newState.hand = newState.hand.map(c => ({ ...c, rank: targetRank })); 
              newState.handSizeModifier = (newState.handSizeModifier || 0) - 1;
              if (newState.hand.length > 0) {
                  newState.hand.pop(); // Remove one card immediately from hand to respect new size
              }
              audioService.playSound('win'); 
          } 
      }
      else if (consumable.id === 'SPC_METEOR') {
          const ids = [...newState.hand].sort(() => Math.random() - 0.5).slice(0, 3).map(c => c.id);
          newState.hand = newState.hand.map(c => ids.includes(c.id) ? { ...c, bonusChips: c.bonusChips + 50, enhancement: c.enhancement === 'STONE' ? c.enhancement : 'BONUS' } : c);
          audioService.playSound('win');
      }
      else if (consumable.id === 'SPC_PHANTOM_BELL') {
          if (newState.supporters.length > 0) {
              const targetIndex = Math.floor(Math.random() * newState.supporters.length);
              newState.supporters = newState.supporters.map((s, i) => i === targetIndex ? { ...s, edition: 'HOLOGRAPHIC' } : s);
              audioService.playSound('win');
          }
      }
      else if (consumable.id === 'SPC_MIRROR') {
          if (newState.hand.length > 0) {
              const target = newState.hand[Math.floor(Math.random() * newState.hand.length)];
              const copyA = { ...target, id: `mirror-a-${Date.now()}-${Math.random()}` };
              const copyB = { ...target, id: `mirror-b-${Date.now()}-${Math.random()}` };
              newState.deck = [...newState.deck, copyA, copyB];
              audioService.playSound('win');
          }
      }
      else if (consumable.id === 'SPC_VOID_NOTE') {
          const ids = [...newState.hand].sort(() => Math.random() - 0.5).slice(0, 2).map(c => c.id);
          newState.hand = newState.hand.map(c => ids.includes(c.id) ? { ...c, enhancement: 'WILD' } : c);
          audioService.playSound('win');
      }
      else if (consumable.id === 'SPC_CURSE_BOX') {
          if (newState.supporters.length > 0) {
              const removeIndex = Math.floor(Math.random() * newState.supporters.length);
              newState.supporters = newState.supporters.filter((_, i) => i !== removeIndex);
              newState.money += 30;
              audioService.playSound('attack');
          }
      }
      else if (consumable.id === 'SPC_AURA') {
          if (newState.supporters.length > 0) {
              const targetIndex = Math.floor(Math.random() * newState.supporters.length);
              newState.supporters = newState.supporters.map((s, i) => i === targetIndex ? { ...s, edition: 'FOIL' } : s);
              audioService.playSound('win');
          }
      }
      else if (consumable.id === 'SPC_TIME_SKIP') {
          newState.handsRemaining += 1;
          newState.discardsRemaining += 1;
          audioService.playSound('win');
      }
      else if (consumable.id === 'SPC_GHOST_WRITER') {
          const currentHand = getHandResult(newState.hand, newState.supporters).type;
          newState.handLevels = { ...newState.handLevels, [currentHand]: newState.handLevels[currentHand] + 2 };
          audioService.playSound('win');
      }
      
      newState.consumables = newState.consumables.filter((_, i) => i !== index); 
      flashUse(consumable.name, consumable.type);
      setRunState(newState);
  };

  const applyTarot = () => {
      if (!selectedConsumable || selectedCards.length === 0) return;
      const requiredSelectionCount: Record<string, number> = {
          STA_RULER: 2,
          STA_ERASER: 2,
          STA_DEATH: 2,
          STA_NOTE_SWAP: 2,
          STA_COPY_SHEET: 1,
          STA_GOLD_SPRAY: 1,
          STA_GLASS_WORK: 1,
          STA_STEEL_RULER: 1,
          STA_RAINBOW_PEN: 1,
          STA_BLUE_MARKER: 1,
          STA_GREEN_MARKER: 1,
          STA_CHALK_WHITE: 1,
          STA_HOLOGRAM: 1,
          STA_LUNCH_PASS: 1,
          STA_CLUB_STAMP: 3,
          STA_DIAMOND_DUST: 3,
          STA_PAINT: 3,
          STA_INK: 3
      };
      const requiredCount = selectedConsumable.id.startsWith('STA_EXP_')?1:requiredSelectionCount[selectedConsumable.id];
      if (requiredCount !== undefined && selectedCards.length !== requiredCount) {
          audioService.playSound('wrong');
          return;
      }
      const modifiedHand = runState.hand.map(c => {
          if (!selectedCards.includes(c.id)) return c;
          let mod = { ...c };
          if (selectedConsumable.id === 'STA_RULER') mod.rank = Math.min(14, mod.rank + 1) as PokerRank; 
          if (selectedConsumable.id === 'STA_STICKER') { mod.bonusChips += 50; mod.enhancement = 'BONUS'; } 
          if(selectedConsumable.id.startsWith('STA_EXP_'))mod.enhancement=selectedConsumable.id.slice(8) as ExtraEnhancement;
          if (selectedConsumable.id === 'STA_MARKER') { mod.multMultiplier = 1.5; mod.enhancement = 'MULT'; } 
          if (selectedConsumable.id === 'STA_PAINT') { mod.suit = 'HEART'; } 
          if (selectedConsumable.id === 'STA_INK') { mod.suit = 'SPADE'; } 
          if (selectedConsumable.id === 'STA_GOLD_SPRAY') { mod.enhancement = 'GOLD'; } 
          if (selectedConsumable.id === 'STA_GLASS_WORK') { mod.enhancement = 'GLASS'; mod.multMultiplier = 2; } 
          if (selectedConsumable.id === 'STA_STEEL_RULER') { mod.enhancement = 'STEEL'; } 
          if (selectedConsumable.id === 'STA_RAINBOW_PEN') { mod.enhancement = 'WILD'; }
          if (selectedConsumable.id === 'STA_BLUE_MARKER') { mod.bonusChips += 80; mod.enhancement = 'BONUS'; }
          if (selectedConsumable.id === 'STA_GREEN_MARKER') { mod.multMultiplier = Math.max(mod.multMultiplier, 2); mod.enhancement = 'MULT'; }
          if (selectedConsumable.id === 'STA_CHALK_WHITE') { mod.enhancement = 'STONE'; mod.bonusChips = 50; mod.multMultiplier = 1; }
          if (selectedConsumable.id === 'STA_CLUB_STAMP') { mod.suit = 'CLUB'; }
          if (selectedConsumable.id === 'STA_DIAMOND_DUST') { mod.suit = 'DIAMOND'; }
          if (selectedConsumable.id === 'STA_SHARPENER') { mod.rank = Math.max(2, mod.rank - 1) as PokerRank; }
          if (selectedConsumable.id === 'STA_HOLOGRAM') { mod.bonusChips += 40; mod.multMultiplier = Math.max(mod.multMultiplier, 1.5); mod.enhancement = 'MULT'; }
          if (selectedConsumable.id === 'STA_LUNCH_PASS') { mod.enhancement = 'GOLD'; mod.bonusChips += 30; }
          if (selectedConsumable.id === 'STA_DEATH') { if (selectedCards.length === 2 && selectedCards[0] === c.id) { const targetCard = runState.hand.find(h => h.id === selectedCards[1]); if (targetCard) { mod.rank = targetCard.rank; mod.suit = targetCard.suit; mod.enhancement = targetCard.enhancement; } } }
          if (selectedConsumable.id === 'STA_NOTE_SWAP' && selectedCards.length === 2) {
              const first = runState.hand.find(h => h.id === selectedCards[0]);
              const second = runState.hand.find(h => h.id === selectedCards[1]);
              if (first && second) {
                  if (c.id === first.id) mod.rank = second.rank;
                  if (c.id === second.id) mod.rank = first.rank;
              }
          }
          return mod;
      });
      if (selectedConsumable.id === 'STA_ERASER') {
          setRunState(prev => ({ ...prev, hand: prev.hand.filter(c => !selectedCards.includes(c.id)), deck: prev.deck, consumables: prev.consumables.filter(c => c !== selectedConsumable) }));
      } else if (selectedConsumable.id === 'STA_COPY_SHEET') {
          const target = runState.hand.find(c => c.id === selectedCards[0]);
          setRunState(prev => ({
              ...prev,
              deck: target ? [...prev.deck, { ...target, id: `copy-sheet-${Date.now()}-${Math.random()}` }] : prev.deck,
              consumables: prev.consumables.filter(c => c !== selectedConsumable)
          }));
      } else {
          setRunState(prev => ({ ...prev, hand: modifiedHand, consumables: prev.consumables.filter(c => c !== selectedConsumable) }));
      }
      flashUse(selectedConsumable.name, selectedConsumable.type);
      setSelectedConsumable(null); setSelectedCards([]); audioService.playSound('win');
  };

  const sellItem = () => {
      if (!inspectedItem || !inspectedItem.isOwned || inspectedItem.index === undefined) return;
      
      const { item, type, index } = inspectedItem;
      if (type === 'CARD') return;

      const sellValue = Math.max(1, Math.floor((item as any).price / 2));
      
      setRunState(prev => {
          const newCounters = { ...prev.persistentCounters };
          newCounters['CARDS_SOLD'] = (newCounters['CARDS_SOLD'] || 0) + 1;

          const newState = { ...prev, money: prev.money + sellValue, persistentCounters: newCounters };
          if (type === 'SUPPORTER') {
              newState.supporters = prev.supporters.filter((_, i) => i !== index);
          } else if (type === 'CONSUMABLE') {
              if (selectedConsumable === item) {
                   setSelectedConsumable(null);
                   setSelectedCards([]);
              }
              newState.consumables = prev.consumables.filter((_, i) => i !== index);
          }
          return newState;
      });
      
      audioService.playSound('select');
      setInspectedItem(null);
  };

  const renderInspectionModal = () => {
      if (!inspectedItem) return null;
      const { item, type, isOwned, index } = inspectedItem;
      const isCard = type === 'CARD';
      const isPack = type === 'PACK';
      const isSupporter = type === 'SUPPORTER';
      const isConsumable = type === 'CONSUMABLE';
      const isVoucher = type === 'VOUCHER';
      const cardItem = item as PokerCard;
      const supporterItem = item as PokerSupporter;
      const consumableItem = item as PokerConsumable;
      
      const cardEnhancement = isCard && cardItem.enhancement ? POKER_ENHANCEMENTS[cardItem.enhancement] : null;

      // Edition Logic
      const edition = isSupporter ? supporterItem.edition : undefined;
      const editionName = edition === 'FOIL' ? 'Foil' : edition === 'HOLOGRAPHIC' ? 'Holographic' : edition === 'POLYCHROME' ? 'Polychrome' : '';
      const editionColor = edition === 'FOIL' ? 'text-blue-300 border-blue-400' : edition === 'HOLOGRAPHIC' ? 'text-red-300 border-red-400' : edition === 'POLYCHROME' ? 'text-yellow-300 border-yellow-400 animate-pulse' : 'text-gray-400 border-gray-600';
      const editionEffect = edition === 'FOIL' ? '+50 Base' : edition === 'HOLOGRAPHIC' ? '+10 Mult' : edition === 'POLYCHROME' ? 'x1.5 Mult' : '';

      return (
          <div
              data-gamepad-modal
              data-gamepad-navigation-root
              data-gamepad-initial-scope="poker-inspection"
              role="dialog"
              aria-modal="true"
              className="fixed inset-0 z-[100] bg-black/90 flex items-center justify-center p-4 animate-in fade-in duration-200"
              onClick={() => setInspectedItem(null)}
          >
              <div className="bg-slate-800 border-2 border-white p-6 rounded-lg max-w-sm w-full shadow-2xl relative" onClick={e => e.stopPropagation()}>
                  <button
                      data-gamepad-back
                      data-gamepad-initial-choice={!isConsumable ? true : undefined}
                      data-gamepad-zone="poker-inspection-close"
                      data-gamepad-order={0}
                      onClick={() => setInspectedItem(null)}
                      className="absolute top-2 right-2 text-gray-400 hover:text-white"
                      aria-label={t('閉じる')}
                  >
                      <X size={24}/>
                  </button>
                  {isCard ? (
                      <div className="flex flex-col items-center mb-4">
                          <div className="w-32 h-48 bg-white text-black rounded-lg border-4 border-yellow-300 shadow-xl flex flex-col items-center justify-between p-2 mb-4" style={getPokerCardFaceStyle(cardItem)}>
                              <div className={`text-2xl font-bold w-full text-left ${['HEART', 'DIAMOND'].includes(cardItem.suit) ? 'text-red-600' : 'text-black'}`}>{getRankDisplay(cardItem.rank)}</div>
                              <div className="scale-150">{getSuitIcon(cardItem.suit, cardItem.enhancement === 'WILD')}</div>
                              <div className="text-xs text-center font-bold text-gray-500">{cardItem.enhancement || ''}</div>
                              <div className={`text-2xl font-bold w-full text-right rotate-180 ${['HEART', 'DIAMOND'].includes(cardItem.suit) ? 'text-red-600' : 'text-black'}`}>{getRankDisplay(cardItem.rank)}</div>
                          </div>
                          <h3 className="text-2xl font-bold text-yellow-400 mb-2">{getRankDisplay(cardItem.rank)} of {cardItem.suit}</h3>
                          
                          {cardEnhancement && (
                              <div className="bg-black/50 p-2 rounded w-full text-center mt-2 border border-yellow-500/30">
                                  <div className="text-yellow-400 font-bold">{t(cardEnhancement.name)}</div>
                                  <div className="text-gray-300 text-xs">{t(cardEnhancement.desc)}</div>
                              </div>
                          )}
                      </div>
                  ) : isPack ? (
                      <>
                        <div className="flex flex-col items-center mb-4">
                            <div className="w-24 h-24 mb-4">{renderPokerItemIcon((item as PokerPack).icon, (item as PokerPack).name, 'w-full h-full', (item as PokerPack).id)}</div>
                            <h3 className="text-2xl font-bold text-yellow-400 mb-2">{t((item as PokerPack).name)}</h3>
                            <div className="text-sm font-bold text-white bg-orange-700 px-3 py-1 rounded-full">{languageMode==='ENGLISH'?'PACK':languageMode==='HIRAGANA'?'パック':'パック'}</div>
                        </div>
                        <p className="text-lg text-gray-300 text-center leading-relaxed">{t((item as PokerPack).description)}</p>
                        <div className="mt-6 text-center text-yellow-500 font-bold text-xl">{getPrice((item as PokerPack).price)} pt</div>
                      </>
                  ) : (
                      <> 
                        <div className="flex flex-col items-center mb-4">
                            <div className={`w-24 h-24 mb-4 rounded-lg overflow-hidden border-4 ${edition ? editionColor : 'border-transparent'}`}>
                                {renderPokerItemIcon((item as any).icon, (item as any).name, 'w-full h-full', (item as any).id)}
                            </div>
                            <h3 className="text-2xl font-bold text-yellow-400 mb-1">{t((item as any).name)}</h3>
                            
                            {edition && (
                                <div className={`text-xs font-bold mb-2 border px-2 py-0.5 rounded ${editionColor} bg-black/50`}>
                                    {editionName} ({editionEffect})
                                </div>
                            )}

                            {isVoucher && <div className="text-sm font-bold text-white bg-slate-700 px-3 py-1 rounded-full">{languageMode==='ENGLISH'?'VOUCHER':languageMode==='HIRAGANA'?'ひきかえけん':'引換券'}</div>}
                            {!isVoucher && <div className="text-sm font-bold text-white bg-slate-700 px-3 py-1 rounded-full">{'rarity' in item ? (item as PokerSupporter).rarity : (item as PokerConsumable).type}</div>}
                        </div>
                        <p className="text-lg text-gray-300 text-center leading-relaxed mb-4">{t((item as any).description)}</p>
                        
                        {/* Dynamic Bonus Display for Supporters */}
                        {isSupporter && supporterItem.getDynamicDescription && (
                            <div className="bg-slate-900/80 p-2 rounded text-center border border-cyan-500/50 mb-4 animate-pulse">
                                <div className="text-cyan-400 font-bold text-sm">
                                    {supporterItem.getDynamicDescription(runState)}
                                </div>
                            </div>
                        )}

                        {!isOwned && <div className="mt-2 text-center text-yellow-500 font-bold text-xl">{getPrice((item as any).price)} pt</div>}
                      </>
                  )}
                  
                  {/* Owned Item Actions */}
                  {isOwned && isConsumable && index !== undefined && (
                      <div className="flex gap-2 mt-6">
                          <button
                              data-gamepad-initial-choice
                              data-gamepad-zone="poker-inspection-actions"
                              data-gamepad-order={0}
                              data-gamepad-right-zone="poker-inspection-actions"
                              onClick={() => { useConsumable(consumableItem, index); setInspectedItem(null); }}
                              className="flex-1 bg-blue-600 hover:bg-blue-500 text-white font-bold py-2 px-4 rounded border-2 border-blue-400 shadow-lg flex items-center justify-center animate-pulse"
                          >
                              <Sparkles size={16} className="mr-1" />{languageMode==='ENGLISH'?'USE':languageMode==='HIRAGANA'?'つかう':'使う'}</button>
                          <button
                              data-gamepad-zone="poker-inspection-actions"
                              data-gamepad-order={1}
                              onClick={sellItem}
                              className="flex-1 bg-red-600 hover:bg-red-500 text-white font-bold py-2 px-4 rounded border-2 border-red-400 shadow-lg flex items-center justify-center"
                          >
                              <Sparkles size={16} className="mr-1" /> TRADE (+{Math.max(1, Math.floor((item as any).price / 2))} pt)
                          </button>
                      </div>
                  )}
                  
                  {isOwned && isSupporter && index !== undefined && (
                      <button
                        data-gamepad-zone="poker-inspection-actions"
                        data-gamepad-order={0}
                        onClick={sellItem}
                        className="mt-6 w-full bg-red-600 hover:bg-red-500 text-white font-bold py-2 px-4 rounded border-2 border-red-400 shadow-lg flex items-center justify-center"
                      >
                          <Sparkles size={16} className="mr-1" /> TRADE (+{Math.max(1, Math.floor((item as any).price / 2))} pt)
                      </button>
                  )}
              </div>
          </div>
      );
  };

  if (phase === 'MATH') {
      return (
          <MiniGameProblemChallenge
              mode={problemMode}
              modePool={problemModePool}
              answerMode={answerMode}
              assignment={assignment}
              onAnswerResult={onAnswerResult}
              onComplete={handleMathComplete}
              rewardHint={languageMode === 'ENGLISH' ? 'Earn 1 club point for a correct answer' : '正解すると部活ポイントを1獲得'}
              languageMode={languageMode}
            />
      );
  }

  if (phase === 'VICTORY_WAIT') {
      return (
          <div className={`poker-victory-screen ${showSupporterUnlock ? 'poker-victory-has-unlock' : ''} flex flex-col h-full w-full bg-slate-900 text-white p-8 items-center justify-center relative font-mono text-center`}>
              <div className="poker-result-duo"><PokerPortrait hero={pokerHero} expression="joy"/><Trophy size={80} className="poker-victory-trophy text-yellow-400 mb-6 animate-bounce" /></div>
              <h1 className="poker-victory-title text-5xl font-black text-white mb-4">{t('放課後ポーカー制覇！')}</h1>
              <p className="poker-victory-message text-xl text-gray-300 mb-12">{t('全8ラウンドを勝ち抜き、放課後の頂点に立ちました。')}</p>
              {progress.clears>0&&<p className="poker-trait-unlocked" data-poker-rival-traits-unlocked>{languageMode==='ENGLISH'?'Rival traits unlocked: choose them when starting a new run.':languageMode==='HIRAGANA'?'つぎの スタートから、あいての こゆうこうかを えらべます。':'固有効果を解放！ 次のゲーム開始時に、あり・なしを選べます。'}</p>}
              {showSupporterUnlock && (
                  <div className="poker-victory-unlock w-full max-w-2xl mb-10 rounded-2xl border-2 border-yellow-300 bg-yellow-500/10 px-6 py-5 shadow-[0_0_30px_rgba(250,204,21,0.15)]">
                      <div className="text-sm font-bold tracking-[0.2em] text-yellow-300 mb-2">{t('次回から解禁')}</div>
                      <div className="text-2xl font-black text-white mb-2">{t('追加サポーター 1種 解禁')}</div>
                      {previewUnlockSupporter && (
                          <div className="poker-victory-unlock-item mb-3 flex items-center gap-4 rounded-xl border border-yellow-300/40 bg-black/25 p-3 text-left">
                              <div className="poker-victory-unlock-icon h-24 w-24 shrink-0 rounded-xl border border-yellow-300/50 bg-slate-950/80 p-2 shadow-lg">
                                  {renderPokerItemIcon(previewUnlockSupporter.icon, previewUnlockSupporter.name, 'h-full w-full', previewUnlockSupporter.id)}
                              </div>
                              <div className="min-w-0 flex-1">
                                  <div className="text-xl font-bold text-yellow-100">{t(previewUnlockSupporter.name)}</div>
                                  <div className="mt-1 text-[10px] font-black tracking-[0.18em] text-yellow-300">{previewUnlockSupporter.rarity} {t('サポーター')}</div>
                                  <div className="mt-2 text-sm font-bold leading-relaxed text-white">
                                      {t('効果')}：{t(previewUnlockSupporter.description)}
                                  </div>
                              </div>
                          </div>
                      )}
                      <div className="text-sm text-yellow-100/90 leading-relaxed">
                          {t('次のランから、上のサポーターがカードショップと「サポーターパック」に登場します。')}
                      </div>
                  </div>
              )}
              
              <div className="poker-victory-actions flex flex-col gap-4 w-full max-w-md">
                  <button 
                    onClick={proceedToEndless}
                    className="bg-purple-600 hover:bg-purple-500 text-white text-xl font-bold py-4 px-8 rounded-lg shadow-lg border-2 border-purple-300 flex items-center justify-center"
                  >
                      <RotateCcw className="mr-3" /> {t('エンドレスモード')}
                  </button>
                  <button 
                    onClick={finishRunVictory}
                    className="bg-slate-700 hover:bg-slate-600 text-gray-200 text-lg font-bold py-4 px-8 rounded-lg flex items-center justify-center"
                  >
                      <ArrowLeft className="mr-3" /> {t('職員室に戻る')}
                  </button>
              </div>
          </div>
      );
  }

  if (lobby) return <PokerLobby languageMode={languageMode} canContinue={canContinue} canChooseRivalTraits={progress.clears>0} onBack={onBack} onContinue={() => { setLobby(false); audioService.playBGM(phase === 'PLAY' ? 'poker_play' : 'poker_shop'); }} onStart={(hero,endless,withRivalTraits) => { initRun(hero,endless,withRivalTraits); setCanContinue(false); setLobby(false); }} />;

  if (phase === 'BLIND_SELECT') {
      const config = runState.currentBlind;
      return (
          <div data-gamepad-initial-scope="poker-rival" className="poker-rival-screen flex flex-col h-full w-full bg-slate-900 text-white p-8 items-center relative font-mono" style={pokerTableBackgroundStyle}>
              <div className="absolute top-4 left-4">
                  <button onClick={handleQuit} className="text-gray-400 hover:text-white flex items-center"><ArrowLeft className="mr-2"/> {t('戻る')}</button>
              </div>
              <div className="poker-rival-player">{heroBadge}</div>
              <div className="poker-rival-layout text-center animate-in zoom-in duration-300">
                  <div className="poker-rival-identity">
                      <div className="poker-rival-ante text-2xl text-yellow-500 mb-2 font-bold">{t('第')}{runState.ante}{t('幕')} / 8</div>
                      {runState.isEndless && <div className="poker-rival-endless text-purple-400 text-sm font-bold animate-pulse mb-2">{t('エンドレスモード')}</div>}
                      <div className="poker-rival-portrait mx-auto mb-3 h-28 w-28 rounded-2xl border-4 border-yellow-400 bg-slate-950/80 bg-no-repeat shadow-[0_0_24px_rgba(250,204,21,0.25)]" style={getPokerRivalPortraitStyle(currentRivalVisual, 0)} />
                      <div className="poker-rival-label text-sm font-black tracking-[0.35em] text-yellow-300">{t('次のライバル')}</div>
                      <div className="poker-rival-name text-4xl md:text-6xl font-black mb-4 text-white tracking-tighter leading-tight">{t(config.rivalName || config.name)}</div>
                      <PokerRivalNotes trait={currentTrait} boss={config.description?t(config.description):undefined} language={languageMode}/>
                  </div>
                  <div className="poker-rival-details">
                      <div className="poker-rival-stats bg-slate-800 p-6 rounded-xl border-4 border-slate-600 mb-8 min-w-[300px]">
                          <div className="text-gray-400 mb-2 text-sm uppercase tracking-widest">{t('目標スコア')}</div>
                          <div className="poker-rival-score text-5xl font-bold text-red-500 mb-4">{config.scoreGoal.toLocaleString()}</div>
                          <div className="text-gray-400 mb-2 text-sm uppercase tracking-widest">{t('勝利報酬')}</div>
                          <div className="poker-rival-reward text-3xl font-bold text-yellow-400 mb-2">{config.rewardMoney} pt</div>
                      </div>
                      <button data-gamepad-initial-choice onClick={startBlind} className="poker-rival-start bg-red-600 hover:bg-red-500 text-white text-2xl font-bold py-4 px-12 rounded-full shadow-[0_0_20px_rgba(220,38,38,0.5)] animate-pulse flex items-center justify-center mx-auto">
                          <Play className="mr-2 fill-current"/> {t('対戦開始')}
                      </button>
                  </div>
              </div>
          </div>
      );
  }

  if (phase === 'SHOP' || phase === 'PACK_OPEN') {
      
      if (phase === 'PACK_OPEN' && currentPack) {
          return (
              <div data-gamepad-initial-scope="poker-candidate-select" className={`poker-pack-opening ${packRevealed ? "poker-pack-revealed" : ""} mini-game-poker-screen poker-pack-open-screen flex flex-col h-full w-full bg-slate-900 text-white p-4 items-center justify-center relative font-mono overflow-hidden`} style={pokerTableBackgroundStyle}>
                  <div className="poker-pack-rays" aria-hidden="true"><i/></div>
                  {renderInspectionModal()}
                  
                  <div className="poker-pack-open-content ios-safe-ui-x ios-safe-ui-header z-10 flex flex-col items-center w-full max-w-4xl">
                      {!packRevealed ? <button data-gamepad-initial-choice className="poker-sealed-pack" onClick={() => { setPackRevealed(true); audioService.playSound("win"); }}><small>AFTER SCHOOL · CARD CLUB</small><PokerClubArt index={28} className="poker-booster-art"/><strong>{t(currentPack.name)}</strong><small>{languageMode === "ENGLISH" ? "TAP TO OPEN" : languageMode === "HIRAGANA" ? "タップで かいふう" : "タップして開封"}</small></button> : <>
                      <h2 className="poker-pack-open-title text-3xl font-bold mb-3 text-yellow-400">{t("パックを開封！1つ選ぶ")}</h2>
                      <p className="poker-pack-open-description mb-8 text-center text-sm text-slate-200">{t("購入したパックの内容です。好きな1つを選んで受け取れます。")}</p>
                          <div className="poker-pack-choice-grid flex flex-wrap justify-center gap-6 animate-in zoom-in duration-500">
                              {packContent.map((item, idx) => {
                                  const isCard = 'suit' in item;
                                  const isSupporter = 'rarity' in item;
                                  const isConsumable = !isCard && !isSupporter;
                                  let disabled = false;
                                  if (isSupporter && runState.supporters.length >= 5) disabled = true;
                                  if (isConsumable && runState.consumables.length >= 2) disabled = true;
                                  const type = isCard ? 'CARD' : isSupporter ? 'SUPPORTER' : 'CONSUMABLE';
                                  return (
                                      <div key={idx} style={{ "--pack-index": idx } as React.CSSProperties} data-gamepad-initial-choice={!disabled ? true : undefined} role={!disabled ? 'button' : undefined} tabIndex={!disabled ? 0 : undefined} className={`poker-pack-choice relative cursor-pointer transition-transform hover:-translate-y-4 duration-300 ${disabled ? 'opacity-50 grayscale cursor-not-allowed' : ''}`} onClick={() => !disabled && selectPackItem(item)} onKeyDown={(event) => { if (!disabled && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); selectPackItem(item); } }} onContextMenu={(e) => handleContextMenu(e, item, type, false)} onTouchStart={() => handleTouchStart(item, type, false)} onTouchEnd={handleTouchEnd}>
                                          {isCard && <div className="poker-pack-card w-32 h-48 bg-white text-black rounded-lg border-4 border-yellow-300 shadow-xl flex flex-col items-center justify-between p-2" style={getPokerCardFaceStyle(item as PokerCard)}><div className={`poker-pack-rank text-2xl font-bold w-full text-left ${['HEART', 'DIAMOND'].includes((item as PokerCard).suit) ? 'text-red-600' : 'text-black'}`}>{getRankDisplay((item as PokerCard).rank)}</div><div className="poker-pack-suit scale-150">{getSuitIcon((item as PokerCard).suit, (item as PokerCard).enhancement === 'WILD')}</div><div className="poker-pack-enhancement text-xs text-center font-bold text-gray-500">{hasPokerDedicatedIcon('ENH_'+(item as PokerCard).enhancement)&&<PokerDedicatedIcon id={'ENH_'+(item as PokerCard).enhancement} className='h-8 w-8'/>}{t(POKER_ENHANCEMENTS[(item as PokerCard).enhancement||'']?.name || '')}</div><div className={`poker-pack-rank text-2xl font-bold w-full text-right rotate-180 ${['HEART', 'DIAMOND'].includes((item as PokerCard).suit) ? 'text-red-600' : 'text-black'}`}>{getRankDisplay((item as PokerCard).rank)}</div></div>}
                                          {!isCard && <div className="poker-pack-card w-32 h-48 bg-slate-800 text-white rounded-lg border-4 border-blue-400 shadow-xl flex flex-col items-center justify-center p-2 text-center">{renderPokerItemIcon((item as any).icon, (item as any).name, 'poker-pack-item-icon w-16 h-16 mb-2', (item as any).id)}<div className="poker-pack-item-name font-bold text-sm">{t((item as any).name)}</div><div className="poker-pack-item-description text-[10px] text-gray-400 mt-2 leading-tight">{t((item as any).description)}</div></div>}
                                          <button className={`poker-pack-select absolute -bottom-4 left-1/2 -translate-x-1/2 whitespace-nowrap px-4 py-1 rounded-full text-xs font-bold shadow-lg ${disabled ? 'bg-gray-600 text-gray-300' : 'bg-blue-600 text-white animate-pulse'}`}>{disabled ? (languageMode==='ENGLISH'?'FULL':'満員') : (languageMode==='ENGLISH'?'SELECT':languageMode==='HIRAGANA'?'えらぶ':'選ぶ')}</button>
                                      </div>
                                  );
                              })}
                          </div></> }
                  </div>
              </div>
          );
      }

      const shopSupporters = runState.shopInventory.filter(i => 'rarity' in i) as PokerSupporter[];
      const shopConsumables = runState.shopInventory.filter(i => !('rarity' in i) && !('size' in i)) as PokerConsumable[];
      const shopPacks = runState.shopInventory.filter(i => 'size' in i) as PokerPack[];
      const voucher = runState.shopVoucher;

      return (
          <div data-gamepad-initial-scope="poker-shop" className="mini-game-poker-screen poker-shop-screen poker-club-table flex flex-col h-full w-full bg-slate-900 text-white p-4 font-mono relative overflow-hidden" style={pokerTableBackgroundStyle}>
              {renderInspectionModal()}
              {effectOverlay}
              {showUnlocks&&<PokerUnlockPanel progress={progress} language={languageMode} onClose={()=>setShowUnlocks(false)}/>}
              <button className="poker-unlocks-button" onClick={()=>setShowUnlocks(true)}>{languageMode==='ENGLISH'?'Effect unlocks':languageMode==='HIRAGANA'?'こうかの かいきん':'効果の解禁'} ✦ {[...EXTRA_SUPPORTERS,...EXTRA_CONSUMABLES,...EXTRA_PACKS].filter(i=>unlockedPokerItem(i.id,progressTier,EXPANSION_TIERS)).length}/54</button>

              
              {showRoundResult && roundResult && (
                  <div data-gamepad-modal data-gamepad-initial-scope="poker-round-result" className="absolute inset-0 z-50 bg-black/90 flex items-center justify-center p-4" onClick={closeResultModal}>
                      <div className="bg-slate-800 border-4 border-yellow-500 rounded-lg p-6 w-full max-w-sm shadow-2xl relative animate-in zoom-in duration-300" onClick={e => e.stopPropagation()}>
                          <h2 className="text-3xl font-black text-white text-center mb-6 border-b border-slate-600 pb-2">{t('ラウンド勝利')}</h2>
                          
                          <div className="space-y-3 font-mono text-sm mb-6">
                              <div className="flex justify-between items-center text-gray-300">
                                  <span>{t('ライバル撃破報酬')}</span>
                                  <span className="font-bold text-yellow-400">{roundResult.blind} pt</span>
                              </div>
                              <div className="flex justify-between items-center text-gray-300">
                                  <span>{t('継続ボーナス')}</span>
                                  <span className="font-bold text-yellow-400">{roundResult.interest} pt</span>
                              </div>
                              <div className="flex justify-between items-center text-gray-300">
                                  <span>{t('残り手数')}</span>
                                  <span className="font-bold text-yellow-400">{roundResult.hands} pt</span>
                              </div>
                              <div className="flex justify-between items-center text-cyan-300 border-t border-slate-600 pt-2">
                                  <span className="flex items-center"><Calculator className="mr-2" size={14}/> {t('計算ボーナス')}</span>
                                  <span className="font-bold">+{roundResult.math} pt</span>
                              </div>
                              <div className="flex justify-between items-center text-xl font-black text-white bg-slate-700 p-2 rounded mt-2">
                                  <span>{t('合計')}</span>
                                  <span className="text-yellow-400">{roundResult.blind + roundResult.interest + roundResult.hands + roundResult.math} pt</span>
                              </div>
                          </div>
                          
                          <button data-gamepad-initial-choice onClick={closeResultModal} className="w-full bg-green-600 hover:bg-green-500 text-white font-bold py-3 rounded-lg flex items-center justify-center shadow-lg transition-colors">
                              <Check className="mr-2"/> {t('購買部へ')}
                          </button>
                      </div>
                  </div>
              )}

              <div className="poker-shop-header flex justify-between items-center mb-4 bg-slate-800 p-4 rounded-lg shadow-lg shrink-0">
                  <h2 className="text-2xl font-bold flex items-center"><ShoppingBag className="mr-2 text-yellow-500"/> {t('カードショップ')}</h2>
                  <div className="text-2xl font-bold text-yellow-400">{runState.money} pt</div>
                  <button onClick={nextBlind} className="bg-green-600 hover:bg-green-500 px-6 py-2 rounded font-bold flex items-center shadow-lg transform transition active:translate-y-1">{t('次のライバルへ')} <ArrowLeft className="rotate-180 inline ml-1"/></button>
              </div>
              
              <div className="poker-shop-body flex-grow flex flex-col gap-4 overflow-hidden">

                  <div className="poker-shop-owned w-full bg-slate-800/90 p-2 rounded-lg border border-slate-600 shrink-0 shadow-sm">
                      <div className="flex gap-2 h-16 md:h-20 items-stretch">
                          <div className="flex-1 bg-black/20 rounded border border-slate-700 flex flex-col px-2 py-1 min-w-0">
                              <div className="text-[9px] text-blue-300 font-bold mb-0.5 flex items-center"><span className="w-2 h-2 bg-blue-500 rounded-full mr-1 inline-block"></span>{t('サポーター')} ({runState.supporters.length}/5)</div>
                              <div className="flex-1 flex items-center gap-1 overflow-x-auto custom-scrollbar">
                                  {runState.supporters.map((s, i) => (
                                      <div key={i} className={`bg-slate-800 p-0.5 rounded flex-shrink-0 border cursor-pointer hover:bg-slate-700 w-8 h-8 md:w-10 md:h-10 flex items-center justify-center relative group ${s.edition === 'POLYCHROME' ? 'border-yellow-400 animate-pulse' : s.edition === 'HOLOGRAPHIC' ? 'border-red-400' : s.edition === 'FOIL' ? 'border-blue-400' : 'border-slate-600'}`} onClick={() => setInspectedItem({ item: s, type: 'SUPPORTER', isOwned: true, index: i })} onContextMenu={(e) => handleContextMenu(e, s, 'SUPPORTER', true, i)} onTouchStart={() => handleTouchStart(s, 'SUPPORTER', true, i)} onTouchEnd={handleTouchEnd}>
                                          {renderPokerItemIcon(s.icon, s.name, 'w-full h-full', s.id)}
                                      </div>
                                  ))}
                                  {[...Array(5 - runState.supporters.length)].map((_, i) => (
                                      <div key={`empty-${i}`} className="w-8 h-8 md:w-10 md:h-10 rounded border border-slate-700/50 bg-slate-900/30 flex-shrink-0"></div>
                                  ))}
                              </div>
                          </div>
                          
                          <div className="w-24 md:w-32 bg-black/20 rounded border border-slate-700 flex flex-col px-2 py-1 shrink-0">
                              <div className="text-[9px] text-purple-300 font-bold mb-0.5 flex items-center"><span className="w-2 h-2 bg-purple-500 rounded-full mr-1 inline-block"></span>{languageMode==='ENGLISH'?'CARDS':languageMode==='HIRAGANA'?'しょうひカード':'消費カード'} ({runState.consumables.length}/2)</div>
                              <div className="flex-1 flex items-center gap-1 justify-center">
                                  {runState.consumables.map((c, i) => (
                                      <div key={i} className="bg-slate-800 p-0.5 rounded flex-shrink-0 border border-slate-600 cursor-pointer hover:bg-slate-700 w-8 h-8 md:w-10 md:h-10 flex items-center justify-center relative group" onClick={() => setInspectedItem({ item: c, type: 'CONSUMABLE', isOwned: true, index: i })} onContextMenu={(e) => handleContextMenu(e, c, 'CONSUMABLE', true, i)} onTouchStart={() => handleTouchStart(c, 'CONSUMABLE', true, i)} onTouchEnd={handleTouchEnd}>
                                          {renderPokerItemIcon(c.icon, c.name, 'w-full h-full', c.id)}
                                      </div>
                                  ))}
                                  {[...Array(2 - runState.consumables.length)].map((_, i) => (
                                      <div key={`empty-c-${i}`} className="w-8 h-8 md:w-10 md:h-10 rounded border border-slate-700/50 bg-slate-900/30 flex-shrink-0"></div>
                                  ))}
                              </div>
                          </div>
                      </div>
                      
                      {runState.vouchers.length > 0 && (
                          <div className="flex gap-1 mt-1 overflow-x-auto h-5 items-center px-1">
                              {runState.vouchers.map((vid, i) => {
                                  const v = VOUCHERS_LIBRARY.find(lib => lib.id === vid);
                                  if (!v) return null;
                                  return (
                                      <div key={i} className="h-4 w-4 rounded-full bg-slate-700 border border-slate-500 flex items-center justify-center flex-shrink-0 cursor-help" title={v.name} onClick={() => setInspectedItem({ item: v, type: 'VOUCHER', isOwned: true })}>
                                          {renderPokerItemIcon(v.icon, v.name, 'w-3 h-3', v.id)}
                                      </div>
                                  );
                              })}
                          </div>
                      )}
                  </div>

                  <div className="poker-shop-items flex-grow bg-slate-800/30 p-2 md:p-4 rounded-lg border-2 border-slate-700 overflow-y-auto custom-scrollbar">
                      <div className="poker-shop-items-grid grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">

                          <div className="col-span-2 md:col-span-1 row-span-1">
                              {voucher ? (
                                  <div
                                    className="poker-shop-card bg-slate-900 border-2 border-slate-600 p-2 rounded-lg flex flex-col items-center text-center h-full relative group cursor-pointer hover:border-white transition-colors justify-between min-h-[160px]"
                                    onClick={() => buyItem(voucher, -1, 'VOUCHER')}
                                    onContextMenu={(e) => handleContextMenu(e, voucher, 'VOUCHER', false)}
                                    onTouchStart={() => handleTouchStart(voucher, 'VOUCHER', false)}
                                    onTouchEnd={handleTouchEnd}
                                  >
                                      <div className="text-[10px] font-bold text-gray-400 uppercase tracking-widest w-full border-b border-gray-700 pb-1">{languageMode==='ENGLISH'?'Voucher':languageMode==='HIRAGANA'?'ひきかえけん':'引換券'}</div>
                                      <div className="w-12 h-12 bg-slate-800 rounded-full flex items-center justify-center border-2 border-slate-700 mt-2">
                                          {renderPokerItemIcon(voucher.icon, voucher.name, 'w-8 h-8', voucher.id)}
                                      </div>
                                      <div className="font-bold text-xs">{t(voucher.name)}</div>
                                      <div className="text-[9px] text-gray-400 leading-tight h-8 overflow-hidden">{t(voucher.description)}</div>
                                      <button data-gamepad-initial-choice={runState.money >= getPrice(voucher.price) ? true : undefined} disabled={runState.money < getPrice(voucher.price)} className={`w-full py-1 rounded font-bold text-xs ${runState.money >= getPrice(voucher.price) ? 'bg-slate-100 text-black hover:bg-white' : 'bg-gray-700 text-gray-500 cursor-not-allowed'}`}>{getPrice(voucher.price)} pt</button>
                                  </div>
                              ) : (
                                  <div className="poker-shop-card bg-slate-900/50 border-2 border-slate-700 border-dashed p-4 rounded-lg flex flex-col items-center justify-center h-full text-gray-600 text-xs italic min-h-[160px]">
                                      Sold Out
                                  </div>
                              )}
                          </div>

                          {shopPacks.map((item) => (
                              <div key={item.id} className="poker-shop-card bg-slate-700 p-2 rounded flex flex-col items-center text-center relative group cursor-pointer hover:bg-slate-600 transition-colors shadow-lg justify-between min-h-[160px]" onClick={() => buyItem(item, runState.shopInventory.indexOf(item), 'NORMAL')} onContextMenu={(e) => handleContextMenu(e, item, 'PACK', false)} onTouchStart={() => handleTouchStart(item, 'PACK', false)} onTouchEnd={handleTouchEnd}>
                                  <div className="absolute top-1 left-1 text-[8px] font-bold text-orange-300 bg-orange-900/50 px-1.5 py-0.5 rounded">{languageMode==='ENGLISH'?'PACK':languageMode==='HIRAGANA'?'パック':'パック'}</div>
                                  <div className="w-12 h-12 mt-4">{renderPokerItemIcon(item.icon, item.name, 'w-full h-full', item.id)}</div>
                                  <div className="font-bold text-xs">{t(item.name)}</div>
                                  <div className="text-[9px] text-gray-400 h-8 overflow-hidden leading-tight">{t(item.description)}</div>
                                  <button data-gamepad-initial-choice={runState.money >= getPrice(item.price) ? true : undefined} disabled={runState.money < getPrice(item.price)} className={`w-full py-1 rounded font-bold text-xs ${runState.money >= getPrice(item.price) ? 'bg-orange-600 hover:bg-orange-500 shadow-md' : 'bg-gray-600 cursor-not-allowed'}`}>{getPrice(item.price)} pt</button>
                              </div>
                          ))}
                          
                          {shopSupporters.map((item) => (
                              <div key={item.id} className="poker-shop-card bg-slate-700 p-2 rounded flex flex-col items-center text-center relative group cursor-pointer hover:bg-slate-600 transition-colors shadow-lg justify-between min-h-[160px]" onClick={() => buyItem(item, runState.shopInventory.indexOf(item), 'NORMAL')} onContextMenu={(e) => handleContextMenu(e, item, 'SUPPORTER', false)} onTouchStart={() => handleTouchStart(item, 'SUPPORTER', false)} onTouchEnd={handleTouchEnd}>
                                  <div className="absolute top-1 left-1 text-[8px] font-bold text-blue-300 bg-blue-900/50 px-1.5 py-0.5 rounded">{languageMode==='ENGLISH'?'SUPPORTER':'サポーター'}</div>
                                  <div className="w-12 h-12 mt-4">{renderPokerItemIcon(item.icon, item.name, 'w-full h-full', item.id)}</div>
                                  <div className="font-bold text-xs">{t(item.name)}</div>
                                  <div className="text-[9px] text-gray-400 h-8 overflow-hidden leading-tight">{t(item.description)}</div>
                                  <button data-gamepad-initial-choice={runState.money >= getPrice(item.price) ? true : undefined} disabled={runState.money < getPrice(item.price)} className={`w-full py-1 rounded font-bold text-xs ${runState.money >= getPrice(item.price) ? 'bg-blue-600 hover:bg-blue-500 shadow-md' : 'bg-gray-600 cursor-not-allowed'}`}>{getPrice(item.price)} pt</button>
                              </div>
                          ))}
                          
                          {shopConsumables.map((item) => (
                              <div key={item.id} className="poker-shop-card bg-slate-700 p-2 rounded flex flex-col items-center text-center relative group cursor-pointer hover:bg-slate-600 transition-colors shadow-lg justify-between min-h-[160px]" onClick={() => buyItem(item, runState.shopInventory.indexOf(item), 'NORMAL')} onContextMenu={(e) => handleContextMenu(e, item, 'CONSUMABLE', false)} onTouchStart={() => handleTouchStart(item, 'CONSUMABLE', false)} onTouchEnd={handleTouchEnd}>
                                  <div className="absolute top-1 left-1 text-[8px] font-bold text-purple-300 bg-purple-900/50 px-1.5 py-0.5 rounded">{languageMode==='ENGLISH'?'CARD':'カード'}</div>
                                  <div className="w-12 h-12 mt-4">{renderPokerItemIcon(item.icon, item.name, 'w-full h-full', item.id)}</div>
                                  <div className="font-bold text-xs">{t(item.name)}</div>
                                  <div className="text-[9px] text-gray-400 h-8 overflow-hidden leading-tight">{t(item.description)}</div>
                                  <button data-gamepad-initial-choice={runState.money >= getPrice(item.price) ? true : undefined} disabled={runState.money < getPrice(item.price)} className={`w-full py-1 rounded font-bold text-xs ${runState.money >= getPrice(item.price) ? 'bg-purple-600 hover:bg-purple-500 shadow-md' : 'bg-gray-600 cursor-not-allowed'}`}>{getPrice(item.price)} pt</button>
                              </div>
                          ))}
                      </div>
                  </div>
              </div>
          </div>
      );
  }

  if (phase === 'GAME_OVER' || phase === 'VICTORY') {
      return (
          <div className="flex flex-col h-full w-full bg-black text-white items-center justify-center p-8 font-mono text-center">
              <PokerPortrait hero={pokerHero} expression={expression} className="poker-result-hero"/>
              <div className={`text-6xl font-bold mb-4 ${phase === 'VICTORY' ? 'text-yellow-400' : 'text-red-500'}`}>{phase === 'VICTORY' ? t('卒業！') : t('放課後終了')}</div>
              <p className="text-xl text-gray-400 mb-8">{phase === 'VICTORY' ? t('8年生の勝負を制しました') : t('ラウンド{ante}で終了').replace('{ante}', String(runState.ante))}</p>
              <button onClick={() => { storageService.clearPokerState(); onBack(); }} className="bg-white text-black px-8 py-3 font-bold rounded hover:bg-gray-200">{t('職員室に戻る')}</button>
          </div>
      );
  }

  const scoreDisplayPanel = animating && scoreAnimation ? (
      <div data-score-phase={scoreAnimation.phase} className={`poker-score-panel w-full max-w-none sm:max-w-[520px] rounded-2xl border-2 px-3 py-2 text-center shadow-xl backdrop-blur-md transition-all duration-300 ${scoreAnimation.isDisallowed ? 'border-red-500 bg-red-950/85' : scoreAnimation.phase === 'total' ? 'border-yellow-400 bg-slate-900/90 shadow-[0_0_30px_rgba(250,204,21,0.22)]' : 'border-yellow-500/70 bg-slate-900/85'}`}>
          <div className="mb-1 text-[9px] font-black uppercase tracking-[0.35em] text-slate-400">After School Card Challenge</div>
          <div className={`mb-2 text-lg md:text-xl font-black tracking-wide break-words leading-tight ${scoreAnimation.isDisallowed ? 'text-red-200' : 'text-white'} ${scoreAnimation.phase === 'hand' ? 'animate-pulse' : ''}`}>
              {scoreAnimation.handName}
          </div>
          <div className="poker-played-cards">{playedVisuals.map((card, index) => <div key={card.id} className={`poker-scoring-card ${['HEART','DIAMOND'].includes(card.suit) ? 'is-red' : ''} ${scoringCardIndex === index && scoringVisualIds.includes(card.id) ? 'is-scoring' : ''}`} style={{ '--card-index': index } as React.CSSProperties}><span>{getRankDisplay(card.rank)}</span><span>{card.suit === 'SPADE' ? '♠' : card.suit === 'HEART' ? '♥' : card.suit === 'DIAMOND' ? '♦' : '♣'}</span>{scoringCardIndex === index && scoringVisualIds.includes(card.id) && <em className="poker-card-chip-pop">+{(card.rank === 14 ? 11 : Math.min(10, card.rank)) + card.bonusChips}</em>}</div>)}</div>
          {!scoreAnimation.isDisallowed && scoreBreakdown.length > 0 && (
              <div className="poker-score-breakdown mb-2 max-h-28 overflow-y-auto rounded-xl border border-slate-700 bg-black/25 px-2 py-1.5 text-left custom-scrollbar">
                  <div className="mb-1 text-[9px] font-black uppercase tracking-[0.25em] text-slate-500">{languageMode==='ENGLISH'?'Breakdown':languageMode==='HIRAGANA'?'とくてんの うちわけ':'得点の内訳'}</div>
                  <div className="space-y-1">
                      {scoreBreakdown.slice(Math.max(0, revealedBreakdownCount - 2), revealedBreakdownCount).map((entry) => (
                          <div key={entry.id} className="flex items-start justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950/70 px-2 py-1 text-[10px] animate-in fade-in slide-in-from-bottom-1">
                              <div className="min-w-0 flex-1 whitespace-normal break-words font-bold text-slate-100 leading-tight">{t(entry.label)}</div>
                              <div className="flex shrink-0 items-center gap-1.5 font-black text-right">
                                  {entry.chipsDelta !== undefined && <span className="text-cyan-300">+{entry.chipsDelta}</span>}
                                  {entry.multDelta !== undefined && <span className="text-rose-300">+{entry.multDelta}M</span>}
                                  {entry.multFactor !== undefined && <span className="text-yellow-300">x{entry.multFactor}</span>}
                                  {entry.moneyDelta !== undefined && <span className="text-emerald-300">+{entry.moneyDelta} pt</span>}
                              </div>
                          </div>
                      ))}
                  </div>
              </div>
          )}
          <div className="poker-score-readout flex items-center justify-center gap-2 md:gap-3">
              <div className={`min-w-[96px] rounded-xl border px-3 py-2 transition-all duration-200 ${scoreAnimation.phase === 'chips' ? 'border-cyan-300 bg-cyan-500/15 scale-105' : 'border-slate-700 bg-black/25'}`}>
                  <div className="text-[9px] font-black uppercase tracking-[0.25em] text-cyan-300">{languageMode==='ENGLISH'?'Base':languageMode==='HIRAGANA'?'きそてん':'基礎点'}</div>
                  <div className="text-xl md:text-2xl font-black text-cyan-300">{scoreAnimation.displayChips.toLocaleString()}</div>
              </div>
              <div className={`text-lg md:text-2xl font-black ${scoreAnimation.phase === 'mult' ? 'scale-125 text-white transition-transform duration-150' : 'text-slate-500'}`}>×</div>
              <div className={`min-w-[96px] rounded-xl border px-3 py-2 transition-all duration-200 ${scoreAnimation.phase === 'mult' ? 'border-rose-300 bg-rose-500/15 scale-105' : 'border-slate-700 bg-black/25'}`}>
                  <div className="text-[9px] font-black uppercase tracking-[0.25em] text-rose-300">{languageMode==='ENGLISH'?'Mult':languageMode==='HIRAGANA'?'ばいりつ':'倍率'}</div>
                  <div className="text-xl md:text-2xl font-black text-rose-300">{scoreAnimation.displayMult.toLocaleString()}</div>
              </div>
              <div className="min-w-[112px]">
                  <div className="text-[9px] font-black uppercase tracking-[0.3em] text-slate-500">Score</div>
                  <div className={`poker-score-total text-2xl md:text-3xl font-black transition-all duration-200 ${scoreAnimation.phase === 'total' ? 'scale-110 text-yellow-300 drop-shadow-[0_0_16px_rgba(250,204,21,0.5)]' : 'text-yellow-500'}`}>
                      {scoreAnimation.displayTotal.toLocaleString()}
                  </div>
              </div>
          </div>
      </div>
  ) : (
      null
  );

  const handPreviewPanel = !animating && currentHandInfo ? (
      <div className={`w-[min(92vw,420px)] rounded-2xl border px-4 py-2 shadow-[0_0_15px_rgba(59,130,246,0.22)] backdrop-blur-md animate-in fade-in slide-in-from-bottom-2 pointer-events-none ${currentHandInfo.isDisallowed ? 'border-red-500 bg-red-950/85' : 'border-blue-500/50 bg-slate-900/85'}`}>
          {currentHandInfo.isDisallowed && (
              <div className="mb-2 flex items-center justify-center gap-2 rounded-lg border border-red-500/60 bg-red-900/60 px-3 py-1 text-[10px] font-bold text-red-100">
                  <AlertTriangle size={12}/> {t('厳しい監視: 同じ役は無効です')}
              </div>
          )}
          <div className={`text-sm md:text-base font-bold tracking-wider flex items-center justify-center gap-2 ${currentHandInfo.isDisallowed ? 'text-red-300 line-through opacity-80' : 'text-white'}`}>
              {t(currentHandInfo.name)}
              <span className={`${currentHandInfo.isDisallowed ? 'bg-gray-600' : 'bg-blue-600'} text-white text-[10px] px-1.5 py-0.5 rounded font-mono`}>Lv.{currentHandInfo.level}</span>
          </div>
      </div>
  ) : null;

  return (
    <div data-gamepad-navigation-root data-gamepad-initial-scope="poker-play" className="mini-game-poker-screen flex flex-col h-full w-full bg-green-900 text-white font-mono relative overflow-hidden" style={pokerTableBackgroundStyle}>
        {renderInspectionModal()}
        {effectOverlay}
        {scoreFly !== null && <div key={`${runState.handsRemaining}-${scoreFly}`} className="poker-score-fly" onAnimationEnd={() => { setScoreFly(null); setRivalHit(false); }}>+{scoreFly.toLocaleString()}</div>}
        {showRulesModal && (
            <div data-gamepad-modal data-gamepad-navigation-root data-gamepad-initial-scope="poker-rules" className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4" onClick={() => setShowRulesModal(false)}>
                <div className="bg-slate-800 border-4 border-yellow-500 rounded-lg p-6 w-full max-w-3xl max-h-[85vh] overflow-y-auto relative shadow-2xl custom-scrollbar" onClick={e => e.stopPropagation()}>
                    <button data-gamepad-back data-gamepad-initial-choice onClick={() => setShowRulesModal(false)} className="absolute top-4 right-4 text-gray-400 hover:text-white" aria-label={t('閉じる')}><X size={24}/></button>
                    <h2 className="text-2xl font-bold text-yellow-400 mb-4 flex items-center"><BookOpen className="mr-2"/> {t('遊び方')}</h2>
                    <div className="bg-slate-900/80 p-4 rounded-lg border border-slate-600 mb-6 text-sm space-y-4">
                        <div><h3 className="font-bold text-white mb-2 flex items-center"><Flag className="mr-2 text-red-400"/> {t('ゲームの目的')}</h3><p className="text-gray-300">{t('ポーカー役を作ってスコアを伸ばそう！')}<span className="text-red-400 font-bold">{t('目標スコア')}</span>{t('を達成しましょう。')}<br/>{t('全8ラウンドをクリアすると卒業(ゲームクリア)です。')}</p></div>
                        <div><h3 className="font-bold text-white mb-2 flex items-center"><Calculator className="mr-2 text-blue-400"/> {t('スコア計算')}</h3><div className="flex items-center gap-2 bg-black/40 p-2 rounded justify-center"><span className="text-blue-400 font-bold text-lg">{t('基礎点')}</span><X size={16} className="text-gray-500"/><span className="text-red-500 font-bold text-lg">{t('倍率')}</span><ArrowRight size={16} className="text-gray-500"/><span className="text-yellow-400 font-bold text-lg">{t('スコア')}</span></div></div>
                        <div><h3 className="font-bold text-white mb-2 flex items-center"><ShoppingBag className="mr-2 text-yellow-400"/> {t('カード研究')}</h3><p className="text-gray-300">{t('ラウンド勝利後に獲得した部活ポイントで候補を追加できます。')}</p></div>
                    </div>
                    <h2 className="text-2xl font-bold text-yellow-400 mb-4 flex items-center border-t border-slate-600 pt-6"><HelpCircle className="mr-2"/> {t('組み合わせ一覧')}</h2>
                    <div className="space-y-4 text-sm"><div className="grid grid-cols-1 gap-3">{['FLUSH_FIVE', 'FLUSH_HOUSE', 'FIVE_OF_A_KIND', 'ROYAL_FLUSH', 'STRAIGHT_FLUSH', 'FOUR_OF_A_KIND', 'FULL_HOUSE', 'FLUSH', 'STRAIGHT', 'THREE_OF_A_KIND', 'TWO_PAIR', 'PAIR', 'HIGH_CARD'].map((key) => { const def = POKER_HAND_LEVELS[key]; const example = HAND_EXAMPLES[key]; return (<div key={key} className="bg-slate-900 p-3 rounded-lg border border-slate-700"><div className="flex justify-between items-center mb-1"><span className="font-bold text-lg text-white">{t(def.name)}</span><span className="text-blue-300 font-mono text-xs">{def.baseChips} <span className="text-gray-500">x</span> <span className="text-red-400">{def.baseMult}</span></span></div><div className="text-xs text-gray-400 mb-2">{t(example.desc)}</div><div className="flex gap-1">{example.cards.map((c, i) => (<div key={i} className="bg-white text-black w-8 h-10 rounded-sm border border-gray-400 flex flex-col items-center justify-center shadow-sm"><div className={`text-[10px] font-bold leading-none ${getSuitColorClass(c.s)}`}>{c.r}</div><div className="scale-75">{getSuitIcon(c.s)}</div></div>))}</div></div>); })}</div></div>
                </div>
            </div>
        )}
        
        {showHandList && (
            <div data-gamepad-modal data-gamepad-navigation-root data-gamepad-initial-scope="poker-hands" className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4" onClick={() => setShowHandList(false)}>
                <div className="bg-slate-800 border-4 border-slate-600 rounded-lg p-6 w-full max-w-2xl max-h-[80vh] overflow-y-auto relative shadow-2xl" onClick={e => e.stopPropagation()}>
                    <button data-gamepad-back data-gamepad-initial-choice onClick={() => setShowHandList(false)} className="absolute top-4 right-4 text-gray-400 hover:text-white" aria-label={t('閉じる')}><X size={24}/></button>
                    <h2 className="text-2xl font-bold text-white mb-4 flex items-center"><BarChart3 className="mr-2"/> {t('組み合わせのレベル')}</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{Object.entries(POKER_HAND_LEVELS).map(([key, def]) => { const level = runState.handLevels[key] || 1; const currentChips = def.baseChips + (level - 1) * 10; const currentMult = def.baseMult + (level - 1) * 1; return (<div key={key} className={`p-3 rounded border flex justify-between items-center ${key === lastHandScore?.name ? 'bg-yellow-900/50 border-yellow-500' : 'bg-slate-900 border-slate-700'}`}><div><div className="font-bold text-white">{t(def.name)}</div><div className="text-xs text-blue-300">Lvl {level}</div></div><div className="text-right"><span className="text-blue-400 font-bold">{currentChips}</span><span className="text-gray-500 mx-1">X</span><span className="text-red-500 font-bold">{currentMult}</span></div></div>) })}</div>
                </div>
            </div>
        )}

        {showDeckList && (
            <div data-gamepad-modal data-gamepad-navigation-root data-gamepad-initial-scope="poker-deck" className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4" onClick={() => setShowDeckList(false)}>
                <div className="bg-slate-800 border-4 border-slate-600 rounded-lg p-6 w-full max-w-4xl max-h-[80vh] overflow-y-auto relative shadow-2xl" onClick={e => e.stopPropagation()}>
                    <button data-gamepad-back data-gamepad-initial-choice onClick={() => setShowDeckList(false)} className="absolute top-4 right-4 text-gray-400 hover:text-white" aria-label={t('閉じる')}><X size={24}/></button>
                    <h2 className="text-2xl font-bold text-white mb-6 flex items-center"><Layers className="mr-2"/> Deck List ({runState.deck.length} remaining)</h2>
                    <div className="space-y-4">{SUITS.map(suit => (<div key={suit} className="flex items-center bg-slate-900/50 p-2 rounded"><div className="w-10 flex-shrink-0 flex justify-center scale-150">{getSuitIcon(suit)}</div><div className="flex flex-wrap gap-1 flex-1 ml-4">{[...runState.deck, ...runState.hand, ...runState.discardPile].filter(c => c.suit === suit || c.enhancement === 'WILD').sort((a, b) => b.rank - a.rank).map((card) => { const isInDeck = runState.deck.some(c => c.id === card.id); return (<div key={card.id} className={`rounded p-1 flex flex-col items-center justify-center h-14 w-10 text-xs border-2 transition-all relative overflow-hidden cursor-pointer ${isInDeck ? 'bg-gray-100 border-gray-300 text-black shadow-md hover:scale-110' : 'bg-black border-gray-700 text-gray-600 opacity-60 grayscale'}`} onContextMenu={(e) => handleContextMenu(e, card, 'CARD', true)} onTouchStart={() => handleTouchStart(card, 'CARD', true)} onTouchEnd={handleTouchEnd}><div className={`font-bold text-sm ${!isInDeck ? 'text-gray-600' : (['HEART', 'DIAMOND'].includes(card.suit) ? 'text-red-600' : 'text-black')}`}>{getRankDisplay(card.rank)}</div><div className="scale-75 opacity-50">{getSuitIcon(card.suit, card.enhancement === 'WILD')}</div>{card.bonusChips > 0 && <div className="absolute top-0 right-0 text-[8px] bg-blue-500 text-white leading-none px-0.5 rounded-bl">+</div>}{card.multMultiplier > 1 && <div className="absolute top-0 left-0 text-[8px] bg-red-500 text-white leading-none px-0.5 rounded-br">x</div>}</div>); })}</div></div>))}</div>
                </div>
            </div>
        )}

        {tutorialStep && (
            <div
                data-gamepad-modal
                data-gamepad-initial-scope={`poker-tutorial-${tutorialStepIndex}`}
                className="fixed inset-0 z-[10080] pointer-events-none"
            >
                <div className="absolute inset-0 bg-black/55" />
                <div className={getPokerTutorialPanelClass()}>
                    <div className="mb-2 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2 text-xs font-black uppercase text-yellow-300">
                            <Sparkles size={16} />
                            {pokerTutorialLabels.heading}
                        </div>
                        <button onClick={closePokerTutorial} className="rounded bg-slate-800 p-1 text-slate-300 hover:bg-slate-700 hover:text-white" aria-label={pokerTutorialLabels.closeLabel}>
                            <X size={18} />
                        </button>
                    </div>
                    <div className="mb-2 text-[11px] font-bold text-slate-400">
                        {tutorialStepIndex! + 1} / {pokerTutorialSteps.length}
                    </div>
                    <h2 className="mb-2 text-lg font-black text-white">{tutorialStep.title}</h2>
                    <p className="text-sm leading-relaxed text-slate-200">{tutorialStep.body}</p>
                    <div className="mt-4 flex items-center justify-between gap-2">
                        <button data-gamepad-shortcut="LB" aria-keyshortcuts="LB" onClick={goToPreviousPokerTutorialStep} disabled={tutorialStepIndex === 0} className="rounded border border-slate-600 px-3 py-2 text-xs font-bold text-slate-200 disabled:opacity-40 hover:bg-slate-800">
                            {pokerTutorialLabels.previous}
                        </button>
                        <button onClick={closePokerTutorial} className="rounded border border-slate-700 px-3 py-2 text-xs font-bold text-slate-300 hover:bg-slate-800">
                            {pokerTutorialLabels.later}
                        </button>
                        <button data-gamepad-initial-choice data-gamepad-shortcut="RB" aria-keyshortcuts="RB" onClick={goToNextPokerTutorialStep} className="rounded bg-yellow-400 px-4 py-2 text-xs font-black text-slate-950 hover:bg-yellow-300">
                            {tutorialStepIndex === pokerTutorialSteps.length - 1 ? pokerTutorialLabels.done : pokerTutorialLabels.next}
                        </button>
                    </div>
                </div>
            </div>
        )}

        {rivalWarning&&currentTrait&&<PokerRivalWarning trait={currentTrait} name={t(currentRivalName)} boss={runState.currentBlind.description?t(runState.currentBlind.description):undefined} language={languageMode} onClose={()=>setRivalWarning(false)}/>}
        {currentTrait&&<button className="poker-live-trait" disabled={animating} onClick={()=>setRivalWarning(true)}>⚠ {languageMode==='ENGLISH'?currentTrait.englishName:languageMode==='HIRAGANA'?currentTrait.hiraganaName:currentTrait.name}</button>}
        <div className="poker-live-header flex flex-col md:flex-row justify-between items-stretch md:items-start p-2 md:p-4 bg-black/60 z-20 shadow-md shrink-0 gap-2">
            <div className={`flex gap-2 w-full md:w-auto ${getPokerTutorialHighlightClass('goal')}`}>
                <div className={`${rivalHit ? "poker-rival-hit" : ""} w-16 md:w-20 shrink-0 rounded border border-yellow-500 bg-slate-900/90 p-1 flex flex-col items-center justify-center shadow-lg`}>
                    <div className="w-10 h-10 md:w-12 md:h-12 bg-no-repeat bg-contain" style={currentRivalPortraitStyle} title={currentRivalName} />
                    <div className="mt-0.5 w-full truncate text-center text-[8px] md:text-[9px] font-bold text-yellow-100 leading-tight">{currentRivalName}</div>
                </div>
                <div className="flex flex-col items-start bg-slate-800 p-2 rounded border border-slate-600 flex-grow md:w-48 shadow-lg justify-center">
                    <div className="flex justify-between w-full md:block"><div className="text-[10px] text-red-400 font-bold uppercase">{t('目標スコア')}</div><div className="text-[10px] text-gray-400 md:mt-1 block md:hidden">{t('現在')}: {runState.currentScore.toLocaleString()}</div></div>
                    <div className="text-xl md:text-3xl font-black text-white leading-tight">{runState.currentBlind.scoreGoal.toLocaleString()}</div>
                    <div className="w-full h-1.5 bg-gray-700 rounded-full mt-1 overflow-hidden"><div className="h-full bg-red-500 transition-all duration-500" style={{ width: `${Math.min(100, (runState.currentScore / runState.currentBlind.scoreGoal) * 100)}%` }}></div></div>
                    <div className="text-xs text-gray-400 mt-1 hidden md:block">{t('現在')}: {runState.currentScore.toLocaleString()}</div>
                </div>
                <div className="bg-slate-800 p-2 rounded border border-yellow-500 flex flex-col items-center justify-center w-20 md:hidden shrink-0"><div className="text-[10px] text-yellow-400 uppercase">{t('部活pt')}</div><div className="text-lg font-bold text-yellow-400">{runState.money} pt</div></div>
            </div>
            {heroBadge}
            <div className="flex items-center justify-between md:justify-end gap-2 w-full md:w-auto">
                <div className={`flex gap-2 ${getPokerTutorialHighlightClass('tools')}`}>
                    <button data-gamepad-zone="poker-tools" data-gamepad-order={0} onClick={() => openPokerTutorial(0)} className="bg-yellow-600 hover:bg-yellow-500 p-1 md:p-2 rounded border border-yellow-300 text-slate-950 flex flex-col items-center justify-center w-12 h-12 md:w-14 md:h-14"><BookOpen size={18} className="md:w-5 md:h-5"/><span className="text-[8px] md:text-[9px] font-black leading-none mt-1">{pokerTutorialLabels.button}</span></button>
                    <button data-gamepad-zone="poker-tools" data-gamepad-order={1} onClick={() => { setShowRulesModal(true); audioService.playSound('select'); }} className="bg-slate-700 hover:bg-slate-600 p-1 md:p-2 rounded border border-slate-500 text-white flex flex-col items-center justify-center w-12 h-12 md:w-14 md:h-14"><HelpCircle size={18} className="md:w-5 md:h-5 text-yellow-400"/><span className="text-[9px] md:text-[10px] leading-none mt-1">{t('ルール')}</span></button>
                    <button data-gamepad-zone="poker-tools" data-gamepad-order={2} onClick={() => { setShowDeckList(true); audioService.playSound('select'); }} className="bg-slate-700 hover:bg-slate-600 p-1 md:p-2 rounded border border-slate-500 text-white flex flex-col items-center justify-center w-12 h-12 md:w-14 md:h-14"><Layers size={18} className="md:w-5 md:h-5"/><span className="text-[9px] md:text-[10px] leading-none mt-1">{t('山札')}</span></button>
                    <button data-gamepad-zone="poker-tools" data-gamepad-order={3} onClick={() => { setShowHandList(true); audioService.playSound('select'); }} className="bg-slate-700 hover:bg-slate-600 p-1 md:p-2 rounded border border-slate-500 text-white flex flex-col items-center justify-center w-12 h-12 md:w-14 md:h-14"><BarChart3 size={18} className="md:w-5 md:h-5"/><span className="text-[9px] md:text-[10px] leading-none mt-1">{t('役')}</span></button>
                </div>
                <div className="flex gap-2">
                    <div className="bg-slate-800 p-1 md:p-2 rounded border border-blue-600 flex flex-col items-center w-14 md:w-20 justify-center"><div className="text-[9px] md:text-[10px] text-blue-400 uppercase">{t('手数')}</div><div className="text-base md:text-lg font-bold text-blue-100">{runState.handsRemaining}</div></div>
                    <div className="bg-slate-800 p-1 md:p-2 rounded border border-red-900 flex flex-col items-center w-14 md:w-20 justify-center"><div className="text-[9px] md:text-[10px] text-red-400 uppercase">{t('捨札')}</div><div className="text-base md:text-lg font-bold text-red-100">{runState.discardsRemaining}</div></div>
                    <div className="poker-money-stat bg-slate-800 p-2 rounded border border-yellow-500 hidden md:flex flex-col items-center w-20 justify-center"><div className="text-[10px] text-yellow-400 uppercase">{t('部活pt')}</div><div className="text-lg font-bold text-yellow-400">{runState.money} pt</div></div>
                </div>
            </div>
        </div>

        <div className={`w-full bg-black/40 border-b border-black/50 p-2 flex justify-between items-center z-10 shrink-0 min-h-[64px] ${getPokerTutorialHighlightClass('supporters')}`}>
            <div className="flex gap-2 items-center flex-1 justify-center">
                {runState.supporters.map((s, i) => (
                    <div
                        key={i}
                        role="button"
                        tabIndex={0}
                        aria-label={`${t('サポーター')}: ${t(s.name)}`}
                        data-gamepad-zone="poker-supporters"
                        data-gamepad-order={i}
                        data-gamepad-linear-axis="horizontal"
                        data-gamepad-right-zone="poker-consumables"
                        data-gamepad-down-zone={selectedConsumable ? 'poker-consumable-use' : 'poker-hand'}
                        className={`${animating && scoreBreakdown[revealedBreakdownCount - 1]?.id.startsWith(`supporter-${s.id}-`) ? "poker-supporter-trigger" : ""} w-10 h-10 md:w-12 md:h-12 bg-slate-800 border-2 rounded flex items-center justify-center relative group cursor-pointer hover:bg-slate-700 transition-colors ${s.edition === 'POLYCHROME' ? 'border-yellow-400 animate-pulse' : s.edition === 'HOLOGRAPHIC' ? 'border-red-400' : s.edition === 'FOIL' ? 'border-blue-400' : 'border-slate-600'}`}
                        onClick={() => setInspectedItem({ item: s, type: 'SUPPORTER', isOwned: true, index: i })}
                        onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setInspectedItem({ item: s, type: 'SUPPORTER', isOwned: true, index: i }); } }}
                        onContextMenu={(e) => handleContextMenu(e, s, 'SUPPORTER', true, i)}
                        onTouchStart={() => handleTouchStart(s, 'SUPPORTER', true, i)} 
                        onTouchEnd={handleTouchEnd}
                    >
                        {renderPokerItemIcon(s.icon, s.name, 'w-8 h-8', s.id)}
                    </div>
                ))}
                {[...Array(Math.max(0, 5 - runState.supporters.length))].map((_, i) => (
                    <div key={`supporter-empty-${i}`} className="w-10 h-10 md:w-12 md:h-12 rounded border border-dashed border-slate-700/70 bg-slate-900/20" />
                ))}
            </div>
            <div className="flex gap-2 items-center border-l border-white/20 pl-2">
                {runState.consumables.map((c, i) => (
                    <div
                        key={i}
                        role="button"
                        tabIndex={0}
                        aria-label={`${t('アイテム')}: ${t(c.name)}`}
                        data-gamepad-zone="poker-consumables"
                        data-gamepad-order={i}
                        data-gamepad-linear-axis="horizontal"
                        data-gamepad-left-zone="poker-supporters"
                        data-gamepad-down-zone={selectedConsumable ? 'poker-consumable-use' : 'poker-hand'}
                        className="w-10 h-10 md:w-12 md:h-12 bg-slate-800 border-2 border-purple-500 rounded flex items-center justify-center relative group cursor-pointer hover:scale-110 transition-transform"
                        onClick={() => setInspectedItem({ item: c, type: 'CONSUMABLE', isOwned: true, index: i })}
                        onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setInspectedItem({ item: c, type: 'CONSUMABLE', isOwned: true, index: i }); } }}
                        onContextMenu={(e) => handleContextMenu(e, c, 'CONSUMABLE', true, i)}
                        onTouchStart={() => handleTouchStart(c, 'CONSUMABLE', true, i)}
                        onTouchEnd={handleTouchEnd}
                    >
                        {renderPokerItemIcon(c.icon, c.name, 'w-8 h-8', c.id)}
                        {selectedConsumable === c && <div className="absolute inset-0 bg-white/30 rounded animate-pulse"></div>}
                    </div>
                ))}
                {[...Array(Math.max(0, 2 - runState.consumables.length))].map((_, i) => (
                    <div key={`consumable-empty-${i}`} className="w-10 h-10 md:w-12 md:h-12 rounded border border-dashed border-slate-700/70 bg-slate-900/20" />
                ))}
            </div>
        </div>

        <div className="flex-grow flex flex-col items-center justify-center relative">
            {scoreDisplayPanel && (
                <div className="poker-score-stage absolute inset-x-0 top-0 z-[45] flex justify-center px-3 pointer-events-none">
                    <div className="w-full max-w-[min(96vw,560px)]">
                        {scoreDisplayPanel}
                    </div>
                </div>
            )}
            {handPreviewPanel && (
                <div className="absolute bottom-5 md:bottom-8 z-40 flex justify-center w-full px-4">
                    {handPreviewPanel}
                </div>
            )}
            {selectedConsumable && (
                <div className="absolute top-4 bg-purple-900/80 p-2 rounded text-center border border-purple-400 z-40">
                    <div className="text-sm font-bold text-purple-200">{t('Using')}: {t(selectedConsumable.name)}</div>
                    <div className="text-xs mb-2">{t('Select cards then click USE')}</div>
                    <div className="flex gap-2 justify-center">
                        <button
                            data-gamepad-zone="poker-consumable-use"
                            data-gamepad-order={0}
                            data-gamepad-right-zone="poker-consumable-cancel"
                            data-gamepad-down-zone="poker-hand"
                            onClick={applyTarot}
                            className="bg-purple-600 px-3 py-1 rounded text-xs font-bold hover:bg-purple-500"
                        >{languageMode==='ENGLISH'?'USE':languageMode==='HIRAGANA'?'つかう':'使う'}</button>
                        <button
                            data-gamepad-zone="poker-consumable-cancel"
                            data-gamepad-order={0}
                            data-gamepad-left-zone="poker-consumable-use"
                            data-gamepad-down-zone="poker-hand"
                            data-gamepad-cancel-shortcut
                            onClick={() => { setSelectedConsumable(null); setSelectedCards([]); }}
                            className="bg-gray-600 px-3 py-1 rounded text-xs hover:bg-gray-500"
                        >{languageMode==='ENGLISH'?'CANCEL':languageMode==='HIRAGANA'?'やめる':'やめる'}</button>
                    </div>
                </div>
            )}
        </div>

        <div className={`poker-live-hand ${animating ? "is-resolving" : ""} h-40 md:h-56 w-full flex justify-center items-end pb-4 gap-[-20px] touch-none select-none shrink-0 ${getPokerTutorialHighlightClass('hand')}`} onPointerLeave={handlePointerUp} onPointerUp={handlePointerUp} onPointerMove={handlePointerMove}>
            {runState.hand.map((card, idx) => {
                const isSelected = selectedCards.includes(card.id);
                return (
                    <div
                        key={card.id} data-card-id={card.id} data-gamepad-multiselect data-gamepad-linear-axis="horizontal" data-gamepad-up-zone={selectedConsumable ? 'poker-consumable-use' : runState.supporters.length > 0 ? 'poker-supporters' : 'poker-consumables'} data-gamepad-initial-choice={idx === 0 ? true : undefined} data-gamepad-zone="poker-hand" data-gamepad-order={idx} role="button" tabIndex={0} onPointerDown={(e) => handlePointerDown(e, card.id)} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); toggleSelect(card.id); } }} onContextMenu={(e) => handleContextMenu(e, card, 'CARD', true)} onTouchStart={() => handleTouchStart(card, 'CARD', true)} onTouchEnd={handleTouchEnd}
                        data-enhancement={card.enhancement} className={`w-20 h-32 md:w-28 md:h-40 rounded-lg border-2 shadow-xl flex flex-col items-center justify-between p-2 cursor-pointer transition-transform duration-200 -ml-4 first:ml-0 relative ${isSelected ? '-translate-y-6 z-20 border-yellow-400 ring-2 ring-yellow-400' : 'border-gray-400 hover:-translate-y-2 z-10'} ${selectedConsumable ? 'hover:ring-2 hover:ring-purple-400' : ''} ${card.enhancement === 'GOLD' ? 'bg-amber-100 border-amber-500' : ''} ${card.enhancement === 'STEEL' ? 'bg-slate-300 border-slate-500' : ''} ${card.enhancement === 'GLASS' ? 'bg-cyan-100/80 border-cyan-300 backdrop-blur-sm' : ''} ${!card.enhancement ? 'bg-gray-100' : ''}`}
                        style={getPokerCardFaceStyle(card)}
                    >
                        {card.bonusChips > 0 && <div className="absolute -top-2 -right-2 bg-blue-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full shadow-md z-30 border border-white">+{card.bonusChips}</div>}
                        {card.multMultiplier > 1 && <div className="absolute -top-2 -left-2 bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full shadow-md z-30 border border-white">x{card.multMultiplier}</div>}
                        <div className="flex justify-between w-full"><div className={`text-xl md:text-2xl font-bold ${['HEART', 'DIAMOND'].includes(card.suit) ? 'text-red-600' : 'text-slate-900'}`}>{getRankDisplay(card.rank)}</div></div>
                        <div className="scale-150">{getSuitIcon(card.suit, card.enhancement === 'WILD')}</div>{card.enhancement&&hasPokerDedicatedIcon("ENH_"+card.enhancement)&&<PokerDedicatedIcon id={"ENH_"+card.enhancement} className="absolute right-1 top-8 h-6 w-6"/>}
                        <div className="self-end rotate-180 text-xl md:text-2xl font-bold opacity-30">{getRankDisplay(card.rank)}</div>
                        {card.enhancement && card.enhancement !== 'BONUS' && card.enhancement !== 'MULT' && <div className="absolute bottom-1 left-1/2 -translate-x-1/2 text-[8px] font-bold uppercase tracking-wide bg-black/10 px-1 rounded">{t(POKER_ENHANCEMENTS[card.enhancement]?.name||card.enhancement)}</div>}
                    </div>
                );
            })}
        </div>

        <div className="flex justify-center gap-4 my-2 z-30 shrink-0">
            <button data-gamepad-zone="poker-sort" data-gamepad-order={0} data-gamepad-shortcut="LB" aria-keyshortcuts="LB" onClick={sortHandRank} className="bg-orange-600 hover:bg-orange-500 text-white px-4 py-2 rounded-full font-bold text-xs flex items-center shadow-lg border-2 border-orange-800">{sortRankAsc ? <ArrowUpNarrowWide size={16} className="mr-1"/> : <ArrowDownWideNarrow size={16} className="mr-1"/>} {languageMode==='ENGLISH'?'Rank':languageMode==='HIRAGANA'?'ランク':'ランク'}</button>
            <button data-gamepad-zone="poker-sort" data-gamepad-order={1} data-gamepad-shortcut="RB" aria-keyshortcuts="RB" onClick={sortHandSuit} className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-full font-bold text-xs flex items-center shadow-lg border-2 border-blue-800"><LayoutList size={16} className="mr-1"/> {languageMode==='ENGLISH'?'Suit':'スート'}</button>
        </div>

        <div className={`bg-slate-800 p-2 md:p-4 flex justify-center gap-4 z-20 shadow-up shrink-0 ${getPokerTutorialHighlightClass('actions')}`}>
            <button data-gamepad-zone="poker-actions" data-gamepad-order={0} data-gamepad-shortcut="X" aria-keyshortcuts="X" onClick={playHand} disabled={animating || playLatch.current || selectedCards.length === 0} className="bg-orange-600 hover:bg-orange-500 disabled:bg-gray-600 text-white font-bold py-2 px-8 rounded-lg text-lg md:text-xl shadow-lg border-b-4 border-orange-800 active:border-0 active:translate-y-1 transition-all">{languageMode==='ENGLISH'?'PLAY HAND':'プレイ'}</button>
            <button data-gamepad-zone="poker-actions" data-gamepad-order={1} data-gamepad-shortcut="Y" aria-keyshortcuts="Y" onClick={discardHand} disabled={animating || playLatch.current || selectedCards.length === 0 || runState.discardsRemaining <= 0} className="bg-red-700 hover:bg-red-600 disabled:bg-gray-600 text-white font-bold py-2 px-6 rounded-lg text-sm md:text-base shadow-lg border-b-4 border-red-900 active:border-0 active:translate-y-1 transition-all">{languageMode==='ENGLISH'?'DISCARD':'すてる'}</button>
        </div>
    </div>
  );
};

export default PokerGameScreen;
