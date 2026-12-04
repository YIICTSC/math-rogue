import CustomHeroSprite from '../rpg/CustomHeroSprite';

import { Enemy, Player, Card as ICard, CardType, SelectionState, Potion, FloatingText, EnemyIntentType, LanguageMode, ParryState, VisualEffectInstance, CoopSupportCard, RaceTrickCard, AttackEffectKey, ActiveFamiliar, CharacterAppearanceMode } from '../types';
import Card from './Card';
import CardInspectionModal from './CardInspectionModal';
import { Heart, Shield, Zap, Skull, Layers, X, Sword, AlertCircle, TrendingDown, Droplets, Hexagon, Gem, FlaskConical, Info, FileText, MoreHorizontal, Users, Sparkles, Bookmark, MessageCircle, Mic, ArrowRight, MousePointer2, ChevronsRight, ChevronDown, Flame, RotateCcw, Triangle, Settings } from 'lucide-react';
import PixelSprite from './PixelSprite';
import EnemyIllustration from './EnemyIllustration';
import { getEndlessBossPresentation } from '../data/endlessMode';
import './endlessBossBattle.css';
import AttackEffectSprite from './AttackEffectSprite';
import StatusEffectSprite from './StatusEffectSprite';
import { audioService } from '../services/audioService';
import { getEnglishFamiliarName, trans } from '../utils/textUtils';
import { transBattle } from '../utils/ageRatingCopy';
import { HERO_IMAGE_DATA, CARDS_LIBRARY, STATUS_CARDS } from '../constants';
import { ENEMY_ILLUSTRATION_SIZE_CLASS } from '../constants/uiSizing';
import { getUpgradedCard, normalizeIllustrationRefToken, parseEnemyIllustrationRef, synthesizeCards } from '../utils/cardUtils';
import { getCardIllustrationPaths } from '../utils/cardIllustration';
import { getMagicCardArtUrl } from '../utils/cardArtPaths';
import React, { useEffect, useMemo, useState, useRef } from 'react';
import { storageService } from '../services/storageService';
import { PotionIcon, RelicIcon } from './ItemIcon';
import { getBattleBackgroundSceneById } from '../data/battleBackgrounds';
import { getStatusEffectKeyForVfx } from '../data/statusEffects';
import { BATTLE_SPECIAL_IDLE_DURATION_MS, BATTLE_SPECIAL_IDLE_TRIGGER_DELAY_MS, getThemedCharacterAnimationSheetPath, getThemedCharacterIdleSpriteScale, getThemedCharacterIdleSpriteSheetPath, getThemedCharacterSpritePath, getThemedEnemyDisplayName, getThemedEnemyVariant, getThemedHumanoidEnemyVariant, type BattleHeroAnimationAction, type HighSchoolEnemyAction, type HighSchoolHeroAction, type VisualThemeId } from '../data/visualThemes';
import { boostMagicCardForTransformation } from '../data/magicCards';
import { assetUrl } from '../utils/assetPaths';
import { isCardEligibleForCopySelection } from '../utils/cardCopySelection';
import { getDiscardableCardCountAfterPlay } from '../utils/cardPlayRequirements';
import type { BattleUiSettings } from './SettingsModal';
import MagicRulePanel from './MagicRulePanel';
import ResilientAssetImage from './ResilientAssetImage';
import { getVacationAnimationFrameTranslation } from '../data/vacationAnimationAnchors.generated';

const MAGIC_MALE_ACTION_SCALE: Record<string, {
    before: { attack: number; skill: number };
    after: { attack: number; skill: number };
}> = {
    REN: { before: { attack: 1.159, skill: 0.988 }, after: { attack: 1.082, skill: 1.007 } },
    SOMA: { before: { attack: 1.148, skill: 1.087 }, after: { attack: 1.186, skill: 1.115 } },
    MINATO: { before: { attack: 1.115, skill: 0.888 }, after: { attack: 1.178, skill: 1.092 } },
    RIKU: { before: { attack: 0.949, skill: 0.907 }, after: { attack: 1.110, skill: 1.037 } },
    YAMATO: { before: { attack: 1.003, skill: 1.040 }, after: { attack: 1.271, skill: 1.150 } },
    LEON: { before: { attack: 1.093, skill: 0.999 }, after: { attack: 1.214, skill: 1.103 } },
    ELLIOT: { before: { attack: 1.078, skill: 0.975 }, after: { attack: 1.140, skill: 1.119 } },
    SAKUYA: { before: { attack: 1.097, skill: 1.055 }, after: { attack: 1.128, skill: 0.996 } },
};

const getVacationAnimationAnchorStyle = (source: string | null, enabled: boolean, mirrored: boolean): React.CSSProperties => {
    if (!enabled || !source) return {};
    const style: Record<string, string> = {};
    for (let frame = 0; frame < 4; frame += 1) {
        const translation = getVacationAnimationFrameTranslation(source, frame);
        style[`--vacation-frame-${frame}-translate-x`] = `${mirrored ? -(translation?.x ?? 0) : (translation?.x ?? 0)}%`;
        style[`--vacation-frame-${frame}-translate-y`] = `${translation?.y ?? 0}%`;
    }
    return style as React.CSSProperties;
};

const getEndlessBossLockCounterKey = (cardType: CardType): string | undefined => {
    if (cardType === CardType.ATTACK) return 'ENDLESS_BOSS_LOCK_ATTACK';
    if (cardType === CardType.SKILL) return 'ENDLESS_BOSS_LOCK_SKILL';
    if (cardType === CardType.POWER) return 'ENDLESS_BOSS_LOCK_POWER';
    return undefined;
};

const POWER_DEFINITIONS: Record<string, { name: string, desc: string }> = {
    WEAK: { name: "へろへろ", desc: "攻撃で与えるダメージが25%減っちゃう。" },
    VULNERABLE: { name: "びくびく", desc: "攻撃から受けるダメージが50%増えちゃう。" },
    POISON: { name: "ドクドク", desc: "ターン終了時にHPダメージを受け、数値が1減る。" },
    STRENGTH: { name: "ムキムキ", desc: "攻撃ダメージがその数値分アップ！" },
    DEXTERITY: { name: "カチカチ", desc: "ブロックを得るカードの効果がその数値分アップ！" },
    ARTIFACT: { name: "キラキラ", desc: "次に受けるデバフを1回ふせぐ。" },
    INTANGIBLE: { name: "スケスケ", desc: "受けるダメージとHP減少が1になる。" },
    THORNS: { name: "トゲトゲ", desc: "攻撃を受けた時、相手にその数値分のダメージを返す。" },
    THORNS_DESC: { name: "トゲトゲ", desc: "攻撃を受けた時、相手にその数値分のダメージを返す。" },
    METALLICIZE: { name: "金属化", desc: "ターン終了時、その数値分のブロックを得る。" },
    REGEN: { name: "じわじわ回復", desc: "ターン終了時、その数値分HPを回復し、数値が1減る。" },
    STRENGTH_DOWN: { name: "ムキムキダウン", desc: "ターン終了時、ムキムキが通常の値に戻る。" },
    CONFUSED: { name: "混乱", desc: "カードのコストがランダムに変化する。" },
    LOSE_STRENGTH: { name: "反動", desc: "ターン終了時、ムキムキを失う。" },

    // Renamed Powers
    DEMON_FORM: { name: "反抗期", desc: "ターン開始時、ムキムキになる。" },
    ECHO_FORM: { name: "予習復習", desc: "各ターン、最初にプレイしたカードを2回使用する。" },
    BARRICADE: { name: "秘密基地", desc: "ターン開始時にブロックが消えなくなる。" },
    NOXIOUS_FUMES: { name: "異臭騒ぎ", desc: "ターン開始時、敵全体をドクドクにする。" },
    INFINITE_BLADES: { name: '鉛筆削り', desc: 'ターン開始時、手札にえんぴつの削りかすを加える。' },
    AFTER_IMAGE: { name: '反復横跳び', desc: 'カードを使用する度、ブロック1を得る。' },
    THOUSAND_CUTS: { name: '千本ノック', desc: 'カードを使用する度、敵全体にダメージを与える。' },
    TOOLS_OF_THE_TRADE: { name: '整理整頓', desc: 'ターン開始時、1枚引いて1枚捨てる。' },
    ENVENOM: { name: '悪口', desc: '攻撃でダメージを与えた時、ドクドク1を与える。' },
    STATIC_DISCHARGE: { name: '摩擦熱', desc: '攻撃を受けた時、ランダムな敵にダメージを与える。' },
    BUFFER: { name: '心の壁', desc: '次に受ける HPダメージを0にする。' },
    CREATIVE_AI: { name: '自由研究', desc: 'ターン開始時、ランダムなパワーカードを加える。' },
    DEVA_FORM: { name: '受験勉強', desc: 'ターン開始時、エナジーを得る。' },
    MASTER_REALITY: { name: '模範解答', desc: 'カードが生成された時、それをアップグレードする。' },
    BURST: { name: 'スキル二度押し', desc: '次にプレイするスキルカードが2回発動する。' },
    DOUBLE_POISON: { name: '化学反応', desc: 'ドクドクの効果を増幅させる。' },
    CORRUPTION: { name: '賞味期限', desc: 'スキルカードのコストが0になり、使用時に廃棄される。' },
    FEEL_NO_PAIN: { name: '我慢大会', desc: 'カードが廃棄される度、ブロックを得る。' },
    RUPTURE: { name: '成長痛', desc: 'HPを失った時、ムキムキを得る。' },
    EVOLVE: { name: '進級', desc: '状態異常カードを引いた時、カードを引く。' },
    APOTHEOSIS: { name: '覚醒', desc: 'デッキの全てのカードがアップグレードされる。' },
    ACCURACY: { name: '精度上昇', desc: 'えんぴつの削りかすのダメージが増加する。' },
    STRATEGIST: { name: 'カンニングペーパー', desc: 'このカードが捨てられた時、エナジーを得る。' },
    INFLAME: { name: 'やる気スイッチ', desc: 'ムキムキを得る。' },
};

// Component for handling floating damage/heal numbers
export const FloatingTextOverlay: React.FC<{ data: FloatingText | null, languageMode: LanguageMode, offset?: string }> = ({ data, languageMode, offset = "-top-4 -left-4" }) => {
    if (!data) return null;
    const displayText = trans(data.text, languageMode).replace(/(\d)(Damage)\b/g, '$1 $2');

    return (
        <div
            key={data.id} // Forces re-mount to restart animation on new ID
            className={`absolute ${offset} z-50 font-bold text-xl drop-shadow-[0_2px_4px_rgba(0,0,0,1)] pointer-events-none ${data.color} flex items-center bg-black/40 rounded-lg px-2 py-0.5 backdrop-blur-[2px] border border-white/10`}
            style={{
                animation: 'float-pop-fade 0.9s cubic-bezier(0.17, 0.67, 0.83, 0.67) forwards'
            }}
        >
            <style>
                {`
                    @keyframes float-pop-fade {
                        0% { transform: translateY(0) scale(0.5); opacity: 0; }
                        15% { transform: translateY(-15px) scale(1.4); opacity: 1; }
                        30% { transform: translateY(-10px) scale(1.1); opacity: 1; }
                        100% { transform: translateY(-40px) scale(1); opacity: 0; }
                    }
                `}
            </style>
            {data.iconType === 'zap' && <Zap size={16} className="mr-1 fill-current" />}
            {data.iconType === 'sword' && <Sword size={16} className="mr-1 fill-current" />}
            {data.iconType === 'shield' && <Shield size={16} className="mr-1 fill-current" />}
            {data.iconType === 'heart' && <Heart size={16} className="mr-1 fill-current" />}
            {data.iconType === 'poison' && <Droplets size={16} className="mr-1 fill-current" />}
            {data.iconType === 'skull' && <Skull size={16} className="mr-1 fill-current" />}
            {displayText}
        </div>
    );
};

// Component for handling visual effects like slashes
export const VFXOverlay: React.FC<{ effects: VisualEffectInstance[], targetId: string }> = ({ effects, targetId }) => {
    const activeOnThisTarget = effects.filter(e => e.targetId === targetId);
    const playedStatusSoundIdsRef = useRef<Set<string>>(new Set());
    useEffect(() => {
        activeOnThisTarget.forEach(effect => {
            if (!['BLOCK', 'BUFF', 'DEBUFF', 'HEAL'].includes(effect.type)) return;
            if (playedStatusSoundIdsRef.current.has(effect.id)) return;
            playedStatusSoundIdsRef.current.add(effect.id);
            window.setTimeout(() => {
                audioService.playStatusEffectSound(effect.statusEffectKey || getStatusEffectKeyForVfx(effect.type));
            }, effect.delay || 0);
        });
    }, [activeOnThisTarget]);
    if (activeOnThisTarget.length === 0) return null;

    const IMPACT_VFX_TYPES = new Set(['SLASH', 'FIRE', 'EXPLOSION', 'LIGHTNING', 'CRITICAL', 'FLASH', 'SHOCKWAVE', 'ATTACK_SPRITE']);
    const getUnifiedCategory = (type: VisualEffectInstance['type']) => {
        if (['SLASH', 'FIRE', 'EXPLOSION', 'LIGHTNING', 'CRITICAL', 'SHOCKWAVE', 'ATTACK_SPRITE'].includes(type)) return 'OFFENSE';
        if (type === 'BLOCK') return 'DEFENSE';
        if (type === 'BUFF') return 'BUFF';
        if (type === 'DEBUFF') return 'DEBUFF';
        if (type === 'HEAL') return 'RECOVERY';
        return 'UTILITY';
    };
    const getUnifiedPreludeClass = (type: VisualEffectInstance['type']) => {
        const category = getUnifiedCategory(type);
        if (category === 'OFFENSE') return 'border-orange-300/70';
        if (category === 'DEFENSE') return 'border-cyan-300/70';
        if (category === 'BUFF') return 'border-yellow-300/70';
        if (category === 'DEBUFF') return 'border-fuchsia-400/70';
        if (category === 'RECOVERY') return 'border-emerald-300/70';
        return 'border-white/50';
    };
    const hasMultihitSequence = activeOnThisTarget.some(effect => effect.type === 'ATTACK_SPRITE' && effect.attackEffectKey === 'multihit');
    const getAttackEffectKeyForVfx = (vfx: VisualEffectInstance): AttackEffectKey | null => {
        if (vfx.type === 'ATTACK_SPRITE') return vfx.attackEffectKey || 'slash';
        if (vfx.type === 'SLASH') return 'slash';
        if (vfx.type === 'FIRE') return 'fire';
        if (vfx.type === 'EXPLOSION') return 'explosion';
        if (vfx.type === 'LIGHTNING') return 'lightning';
        if (vfx.type === 'CRITICAL') return 'critical';
        if (vfx.type === 'SHOCKWAVE') return 'shockwave';
        if (vfx.type === 'FLASH') return 'flash';
        return null;
    };
    const MAX_SIMULTANEOUS_VFX = hasMultihitSequence ? 40 : 6;
    const prioritizedEffects = [...activeOnThisTarget]
        .sort((a, b) => {
            const aImpact = IMPACT_VFX_TYPES.has(a.type) ? 1 : 0;
            const bImpact = IMPACT_VFX_TYPES.has(b.type) ? 1 : 0;
            if (aImpact !== bImpact) return bImpact - aImpact;
            return (a.delay || 0) - (b.delay || 0);
        })
        .slice(0, MAX_SIMULTANEOUS_VFX);
    const droppedEffectCount = Math.max(0, activeOnThisTarget.length - prioritizedEffects.length);

    return (
        <div className="absolute inset-0 z-40 flex items-center justify-center pointer-events-none overflow-visible">
            {prioritizedEffects.map((vfx, index) => {
                const impactType = IMPACT_VFX_TYPES.has(vfx.type);
                const queuedDelay = impactType ? 0 : Math.min(200, index * 40);
                const totalDelay = (vfx.delay || 0) + queuedDelay;
                return (
                    <div key={vfx.id} className="absolute inset-0 flex items-center justify-center">
                        {vfx.type !== 'FLASH' && (
                            <div
                                className={`absolute w-20 h-20 rounded-full border-2 ${getUnifiedPreludeClass(vfx.type)}`}
                                style={{
                                    animation: 'unified-vfx-prelude 260ms ease-out',
                                    animationDelay: `${Math.max(0, totalDelay - 50)}ms`,
                                    animationFillMode: 'both'
                                }}
                            ></div>
                        )}
                        {getAttackEffectKeyForVfx(vfx) && (
                            <div
                                className="animate-attack-sprite-vfx drop-shadow-[0_0_18px_rgba(255,255,255,0.45)]"
                                style={{
                                    animationDelay: `${totalDelay}ms`,
                                    animationFillMode: 'both',
                                    transform: `rotate(${vfx.rotation || 0}deg)`
                                }}
                            >
                                <AttackEffectSprite effectKey={getAttackEffectKeyForVfx(vfx)!} size={176} fixedFrame={vfx.attackEffectFrame} />
                            </div>
                        )}
                        {vfx.type === 'BLOCK' && (
                            <div
                                className="animate-status-sprite-vfx drop-shadow-[0_0_18px_rgba(125,211,252,0.5)]"
                                style={{ animationDelay: `${totalDelay}ms`, animationFillMode: 'both' }}
                            >
                                <StatusEffectSprite effectKey={vfx.statusEffectKey || 'block'} size={168} />
                            </div>
                        )}
                        {vfx.type === 'BUFF' && (
                            <div className="animate-status-sprite-vfx drop-shadow-[0_0_18px_rgba(250,204,21,0.5)]" style={{ animationDelay: `${totalDelay}ms`, animationFillMode: 'both' }}>
                                <StatusEffectSprite effectKey={vfx.statusEffectKey || 'buff'} size={168} />
                            </div>
                        )}
                        {vfx.type === 'DEBUFF' && (
                            <div className="animate-status-sprite-vfx drop-shadow-[0_0_18px_rgba(168,85,247,0.5)]" style={{ animationDelay: `${totalDelay}ms`, animationFillMode: 'both' }}>
                                <StatusEffectSprite effectKey={vfx.statusEffectKey || getStatusEffectKeyForVfx(vfx.type)} size={168} />
                            </div>
                        )}
                        {vfx.type === 'HEAL' && (
                            <div className="animate-status-sprite-vfx drop-shadow-[0_0_18px_rgba(74,222,128,0.5)]" style={{ animationDelay: `${totalDelay}ms`, animationFillMode: 'both' }}>
                                <StatusEffectSprite effectKey={vfx.statusEffectKey || 'heal'} size={168} />
                            </div>
                        )}
                    </div>
                )
            })}
            <style>
                {`
                    @keyframes slash-vfx {
                        0% { transform: rotate(45deg) scaleX(0) translateX(-100%); opacity: 0; }
                        20% { transform: rotate(45deg) scaleX(1.8) translateX(0); opacity: 1; }
                        100% { transform: rotate(45deg) scaleX(2.5) translateX(100%); opacity: 0; }
                    }
                    @keyframes attack-sprite-vfx {
                        0% { transform: scale(0.55); opacity: 0; filter: brightness(1.6); }
                        12% { transform: scale(1.08); opacity: 1; filter: brightness(1.25); }
                        65% { transform: scale(1.18); opacity: 1; filter: brightness(1); }
                        100% { transform: scale(1.38); opacity: 0; filter: brightness(0.8); }
                    }
                    .animate-attack-sprite-vfx {
                        animation: attack-sprite-vfx 420ms ease-out forwards;
                    }
                    .animate-status-sprite-vfx {
                        animation: attack-sprite-vfx 520ms ease-out forwards;
                    }
                    @keyframes unified-vfx-prelude {
                        0% { transform: scale(0.4); opacity: 0; }
                        35% { transform: scale(1.05); opacity: 0.9; }
                        100% { transform: scale(1.45); opacity: 0; }
                    }
                    @keyframes block-vfx {
                        0% { transform: scale(0.4); opacity: 0; }
                        20% { transform: scale(1.3); opacity: 1; }
                        30% { transform: scale(1); opacity: 1; }
                        100% { transform: scale(0.9); opacity: 0; }
                    }
                    @keyframes pulse-expand {
                        0% { transform: scale(0.5); opacity: 0.8; border-width: 8px; }
                        100% { transform: scale(1.5); opacity: 0; border-width: 1px; }
                    }
                    @keyframes buff-vfx {
                        0% { transform: translateY(30px) scale(0.5) rotate(0deg); opacity: 0; }
                        50% { transform: translateY(-10px) scale(1.2) rotate(180deg); opacity: 1; }
                        100% { transform: translateY(-50px) scale(0.8) rotate(360deg); opacity: 0; }
                    }
                    @keyframes debuff-vfx {
                         0% { transform: scale(2); filter: brightness(3) blur(5px); opacity: 0; }
                         20% { transform: scale(1); filter: brightness(1) blur(0); opacity: 1; }
                         80% { transform: scale(0.95); opacity: 1; }
                         100% { transform: scale(0.7); filter: blur(2px); opacity: 0; }
                    }
                    @keyframes heal-vfx {
                        0% { transform: scale(0.3) translateY(20px); opacity: 0; }
                        40% { transform: scale(1.4) translateY(-10px); opacity: 1; }
                        100% { transform: scale(1.8) translateY(-40px); opacity: 0; }
                    }
                    @keyframes fire-vfx {
                         0% { transform: scale(0.4) translateY(20px); opacity: 0; }
                         30% { transform: scale(1.4) translateY(-10px); filter: brightness(1.5); opacity: 1; }
                         100% { transform: scale(2) translateY(-60px); filter: blur(4px); opacity: 0; }
                    }
                    @keyframes explosion-vfx {
                        0% { transform: scale(0.1); opacity: 1; filter: brightness(2); }
                        50% { transform: scale(1.5); opacity: 0.8; }
                        100% { transform: scale(2); opacity: 0; }
                    }
                    @keyframes lightning-vfx {
                        0% { transform: scaleY(0); opacity: 0; }
                        10% { transform: scaleY(1); opacity: 1; }
                        20% { opacity: 0; }
                        30% { opacity: 1; }
                        40% { opacity: 0; }
                        50% { opacity: 1; }
                        100% { opacity: 0; }
                    }
                    @keyframes critical-vfx {
                        0% { transform: scale(0.5); opacity: 0; border-width: 20px; }
                        20% { transform: scale(1.2); opacity: 1; border-width: 10px; }
                        100% { transform: scale(1.5); opacity: 0; border-width: 1px; }
                    }
                    @keyframes shockwave-vfx {
                        0% { transform: scale(1); opacity: 1; border-width: 10px; }
                        100% { transform: scale(4); opacity: 0; border-width: 1px; }
                    }
                    @keyframes flash-vfx {
                        0% { opacity: 0; }
                        20% { opacity: 0.8; }
                        100% { opacity: 0; }
                    }
                    @keyframes screen-shake {
                        0% { transform: translate(0, 0); }
                        10% { transform: translate(-4px, -4px); }
                        20% { transform: translate(4px, 4px); }
                        30% { transform: translate(-4px, 4px); }
                        40% { transform: translate(4px, -4px); }
                        50% { transform: translate(-2px, -2px); }
                        60% { transform: translate(2px, 2px); }
                        70% { transform: translate(-2px, 2px); }
                        80% { transform: translate(2px, -2px); }
                        100% { transform: translate(0, 0); }
                    }
                    .animate-screen-shake {
                        animation: screen-shake 0.4s cubic-bezier(.36,.07,.19,.97) both;
                    }
                `}
            </style>
        </div>
    );
};

interface BattleSceneProps {
    player: Player;
    companions?: Array<{
        id: string;
        name: string;
        maxHp: number;
        currentHp: number;
        imageData: string;
        characterId?: string;
        magicProtagonistId?: string;
        magicProtagonistGender?: 'female' | 'male';
        appearanceMode?: 'STANDARD' | 'VACATION';
        magicTransformed?: boolean;
        floatingText: FloatingText | null;
        familiarActionQueue?: ActiveFamiliar[];
    }>;
    coopSelfPeerId?: string;
    coopEffectOwnerPeerId?: string | null;
    coopTurnQueue?: Array<{ id: string; type: 'SELF' | 'ALLY' | 'ENEMY'; label: string }>;
    coopCanAct?: boolean;
    coopTurnOwnerLabel?: string;
    coopSupportCards?: CoopSupportCard[];
    onUseCoopSupport?: (card: CoopSupportCard, targetPeerId?: string) => void;
    raceTrickCards?: RaceTrickCard[];
    raceTargets?: Array<{ peerId: string; name: string }>;
    onUseRaceTrickCard?: (card: RaceTrickCard, targetPeerId: string) => void;
    selfDown?: boolean;
    enemies: Enemy[];
    selectedEnemyId: string | null;
    onSelectEnemy: (id: string) => void;
    rivalPlayer?: Player;
    rivalVisualTheme?: VisualThemeId;
    blockAttackCards?: boolean;
    onPlayCard: (card: ICard) => void;
    onPlaySynthesizedCard: (card: ICard) => void;
    onTransform?: () => void;
    onEndTurn: () => void;
    turnLog: string;
    narrative: string;
    lastActionTime: number;
    lastActionType: CardType | null;
    actingEnemyId: string | null;
    selectionState: SelectionState;
    onHandSelection: (card: ICard) => void;
    onCancelSelection: () => void;
    onUsePotion: (potion: Potion) => void;
    combatLog: string[];
    languageMode: LanguageMode;
    codexOptions?: ICard[];
    onCodexSelect: (card: ICard | null) => void;
    parryState?: ParryState;
    onParry: () => void;
    showParryTutorial?: boolean;
    onCloseParryTutorial?: () => void;
    activeEffects: VisualEffectInstance[];
    finisherCutinCard?: ICard | null;
    hideEnemyIntents?: boolean;
    onOpenSettings?: () => void;
    battleBackgroundId?: string;
    visualTheme?: VisualThemeId;
    battleUiSettings?: BattleUiSettings;
}

type DrawEntryAnimation = {
    cardId: string;
    delayMs: number;
};

const BattleScene: React.FC<BattleSceneProps> = ({
    player, companions = [], coopSelfPeerId, coopEffectOwnerPeerId, coopTurnQueue = [], coopCanAct = true, coopTurnOwnerLabel, coopSupportCards = [], onUseCoopSupport, raceTrickCards = [], raceTargets = [], onUseRaceTrickCard, blockAttackCards = false, rivalPlayer, rivalVisualTheme, selfDown = false, enemies, selectedEnemyId, onSelectEnemy, onPlayCard, onPlaySynthesizedCard, onTransform, onEndTurn, turnLog, narrative, lastActionTime, lastActionType, actingEnemyId,
    selectionState, onHandSelection, onCancelSelection, onUsePotion, combatLog, languageMode, codexOptions, onCodexSelect, parryState, onParry, showParryTutorial = false, onCloseParryTutorial, activeEffects, finisherCutinCard, hideEnemyIntents = false, onOpenSettings, battleBackgroundId, visualTheme = 'elementary', battleUiSettings
}) => {
    const isCoopBattleView = !!coopSelfPeerId || companions.length > 0;
    const [controllerItemsOpen, setControllerItemsOpen] = useState(false);
    const pendingCardFocusRef = useRef<{ playedCardId: string; nextCardId?: string; fallbackIndex: number } | null>(null);
    const battleBackgroundScene = getBattleBackgroundSceneById(
        battleBackgroundId,
        visualTheme as 'elementary' | 'high-school' | 'magic',
        player.appearanceMode,
    );
    const battleUiStyle = battleUiSettings ? {
        '--battle-ui-control-bar-offset-y': `${battleUiSettings.controlBarOffsetY}px`,
        '--battle-ui-hand-card-scale': battleUiSettings.handCardScale,
        '--battle-ui-enemy-scale': battleUiSettings.enemyScale,
        '--battle-ui-player-scale': battleUiSettings.playerScale,
        '--battle-ui-enemy-offset-y': `${battleUiSettings.enemyOffsetY}px`,
        '--battle-ui-player-offset-y': `${battleUiSettings.playerOffsetY}px`,
        '--battle-ui-stats-scale': battleUiSettings.statsScale
    } as React.CSSProperties : undefined;

    useEffect(() => {
        const pending = pendingCardFocusRef.current;
        if (!pending || player.hand.some(card => card.id === pending.playedCardId)) return;
        pendingCardFocusRef.current = null;
        window.requestAnimationFrame(() => {
            const cards = Array.from(document.querySelectorAll<HTMLElement>('[data-gamepad-zone="battle-cards"]'))
                .filter(element => {
                    const style = window.getComputedStyle(element);
                    const rect = element.getBoundingClientRect();
                    return style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0;
                })
                .sort((a, b) => Number(a.dataset.gamepadOrder ?? 0) - Number(b.dataset.gamepadOrder ?? 0));
            const next = pending.nextCardId
                ? cards.find(element => element.closest('[data-card-id]')?.getAttribute('data-card-id') === pending.nextCardId)
                : undefined;
            const fallback = cards[Math.min(pending.fallbackIndex, Math.max(0, cards.length - 1))];
            (next ?? fallback)?.focus({ preventScroll: true });
        });
    }, [player.hand]);
    const shouldRenderPlayerScopedVfxOnSelf = isCoopBattleView
        ? !!coopSelfPeerId && !!coopEffectOwnerPeerId && coopEffectOwnerPeerId === coopSelfPeerId
        : true;
    const getPlayerScopedEffectsForPeer = (peerId: string) => activeEffects
        .filter(effect => effect.targetId === 'player')
        .filter(effect => {
            if (effect.ownerPeerId) return effect.ownerPeerId === peerId;
            if (!isCoopBattleView) return true;
            if (peerId === coopSelfPeerId) return shouldRenderPlayerScopedVfxOnSelf;
            return !!coopEffectOwnerPeerId && coopEffectOwnerPeerId === peerId;
        })
        .map(effect => ({ ...effect, targetId: peerId }));
    const selfScopedEffects = isCoopBattleView && coopSelfPeerId
        ? getPlayerScopedEffectsForPeer(coopSelfPeerId)
        : activeEffects.filter(effect => effect.targetId === 'player');

    const [lastVisibleEnemies, setLastVisibleEnemies] = useState<Enemy[]>([]);
    const themedEnemyNameMapRef = useRef<Map<string, string>>(new Map());
    const [selectedSupportCard, setSelectedSupportCard] = useState<CoopSupportCard | null>(null);
    const [coopSupportHudOpen, setCoopSupportHudOpen] = useState(false);
    const isEnemyFinisherActive = !!finisherCutinCard?.id?.startsWith('enemy-finisher-');
    const isFinisherActive = !!finisherCutinCard && !isEnemyFinisherActive;
    const visualEnemies = isFinisherActive && enemies.length === 0 ? lastVisibleEnemies : enemies;
    const isDodomedesuBattle = visualEnemies.some(enemy => enemy.enemyType === 'DODOMEDESU' || enemy.enemyType === 'GENZO');
    const isDodomedesuAlive = visualEnemies.some(enemy => enemy.enemyType === 'DODOMEDESU' && enemy.currentHp > 0);
    const isGenzoAlive = visualEnemies.some(enemy => enemy.enemyType === 'GENZO' && enemy.currentHp > 0);
    const playerHpPercent = (player.currentHp / player.maxHp) * 100;
    const supportNeedsTarget = (card: CoopSupportCard) => (
        card.effectId === 'ALLY_HEAL' ||
        card.effectId === 'ALLY_BLOCK' ||
        card.effectId === 'ALLY_NEXT_ENERGY' ||
        card.effectId === 'ALLY_ATTACK_BOOST' ||
        card.effectId === 'ALLY_BUFFER' ||
        card.effectId === 'REVIVE_BANDAGE' ||
        card.effectId === 'REVIVE_NURSE'
    );
    const isPcBrowserViewport = typeof window !== 'undefined' && window.innerWidth >= 900;

    useEffect(() => {
        if (enemies.length > 0) {
            setLastVisibleEnemies(enemies.map((e) => ({ ...e })));
        }
    }, [enemies]);

    useEffect(() => {
        if (coopSupportCards.length === 0) {
            setCoopSupportHudOpen(false);
            setSelectedSupportCard(null);
        }
    }, [coopSupportCards.length]);

    const [isActing, setIsActing] = useState(false);
    const [isPlayerHit, setIsPlayerHit] = useState(false);
    const [isLowHp, setIsLowHp] = useState(() => player.maxHp > 0 && player.currentHp / player.maxHp <= 0.35);
    const [isSpecialIdleActive, setIsSpecialIdleActive] = useState(false);
    const [isShaking, setIsShaking] = useState(false);
    const [showDeck, setShowDeck] = useState(false);
    const [showRelicList, setShowRelicList] = useState(false);
    const [tooltip, setTooltip] = useState<{ title: string, msg: string } | null>(null);
    const [potionConfirmation, setPotionConfirmation] = useState<Potion | null>(null);
    const [inspectedCard, setInspectedCard] = useState<ICard | null>(null);
    const [fullscreenArtCard, setFullscreenArtCard] = useState<ICard | null>(null);
    const [showLog, setShowLog] = useState(false);
    const [forceLandscapeSplit, setForceLandscapeSplit] = useState(false);
    const [isTouchPortraitViewport, setIsTouchPortraitViewport] = useState(false);
    const [mobileFamiliarPresentation, setMobileFamiliarPresentation] = useState<{ index: number; phase: 'stand' | 'action' } | null>(null);
    const [finisherBurst, setFinisherBurst] = useState(false);
    const [drawEntryAnimations, setDrawEntryAnimations] = useState<DrawEntryAnimation[]>([]);
    const [pendingExhaustCardHint, setPendingExhaustCardHint] = useState(false);
    const [showExhaustCardHint, setShowExhaustCardHint] = useState(false);
    const [pendingRetainCardHint, setPendingRetainCardHint] = useState(false);
    const [showRetainCardHint, setShowRetainCardHint] = useState(false);
    const isTrueBossPhase2SpecialLayout = false;
    const battleViewRef = useRef<HTMLDivElement>(null);
    const playerAreaRef = useRef<HTMLDivElement>(null);
    const playerGroupRef = useRef<HTMLDivElement>(null);
    const playerSpriteRef = useRef<HTMLDivElement>(null);
    const logContainerRef = useRef<HTMLDivElement>(null);
    const prevHandIdsRef = useRef<string[]>([]);
    const prevRetainedCardIdsRef = useRef<Set<string>>(new Set());
    const drawEntryTimeoutsRef = useRef<number[]>([]);
    const previousPlayerHpRef = useRef<number | null>(null);
    const seenShakeEffectIdsRef = useRef<Set<string>>(new Set());

    // --- BATTLE TUTORIAL STATE ---
    const [tutorialStep, setTutorialStep] = useState<number | null>(null);
    const [showMagicTransformationTutorial, setShowMagicTransformationTutorial] = useState(false);
    const [showFriendshipComboTutorial, setShowFriendshipComboTutorial] = useState(false);
    const [friendshipComboEnabled, setFriendshipComboEnabled] = useState(true);
    const isDualMode = !!player.partner && player.partner.currentHp > 0;
    const shouldShowMagicTransformationTutorial = visualTheme === 'magic' && !storageService.getSeenMagicTransformationTutorial();

    useEffect(() => {
        const updateViewportMode = () => {
            if (typeof window === 'undefined') return;
            const isCoarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;
            setIsTouchPortraitViewport(isCoarsePointer && window.innerHeight > window.innerWidth);
        };
        updateViewportMode();
        window.addEventListener('resize', updateViewportMode);
        window.addEventListener('orientationchange', updateViewportMode);
        return () => {
            window.removeEventListener('resize', updateViewportMode);
            window.removeEventListener('orientationchange', updateViewportMode);
        };
    }, []);

    useEffect(() => {
        if (!storageService.getSeenBattleTutorial()) {
            setTutorialStep(1);
        }
    }, []);

    useEffect(() => {
        if (!shouldShowMagicTransformationTutorial || tutorialStep !== null || showExhaustCardHint || showFriendshipComboTutorial || pendingRetainCardHint || showRetainCardHint) return;
        setShowMagicTransformationTutorial(true);
    }, [shouldShowMagicTransformationTutorial, showExhaustCardHint, showFriendshipComboTutorial, pendingRetainCardHint, showRetainCardHint, tutorialStep]);

    useEffect(() => {
        if (
            !isDualMode ||
            tutorialStep !== null ||
            showMagicTransformationTutorial ||
            showExhaustCardHint ||
            pendingExhaustCardHint ||
            pendingRetainCardHint ||
            showRetainCardHint ||
            shouldShowMagicTransformationTutorial ||
            storageService.getSeenFriendshipComboTutorial()
        ) return;
        setShowFriendshipComboTutorial(true);
        storageService.saveSeenFriendshipComboTutorial();
    }, [isDualMode, pendingExhaustCardHint, pendingRetainCardHint, shouldShowMagicTransformationTutorial, showExhaustCardHint, showFriendshipComboTutorial, showMagicTransformationTutorial, showRetainCardHint, tutorialStep]);

    useEffect(() => {
        if (!friendshipComboEnabled) {
            setSelectedCardIds([]);
            setSynthesizedCard(null);
            setIsComboing(false);
        }
    }, [friendshipComboEnabled]);

    const closeTutorial = () => {
        setTutorialStep(null);
        storageService.saveSeenBattleTutorial();
    };

    const closeMagicTransformationTutorial = () => {
        setShowMagicTransformationTutorial(false);
        storageService.saveSeenMagicTransformationTutorial();
        audioService.playBattleSound('select');
    };

    const closeRetainCardHint = () => {
        setShowRetainCardHint(false);
        audioService.playBattleSound('select');
    };

    const nextTutorialStep = () => {
        if (tutorialStep === null) return;
        if (tutorialStep >= 5) {
            closeTutorial();
        } else {
            setTutorialStep(tutorialStep + 1);
            audioService.playBattleSound('select');
        }
    };

    // Screen shake on action or damage
    useEffect(() => {
        if (selectionState.active) {
            setIsShaking(false);
            return;
        }
        if (activeEffects.length === 0) {
            seenShakeEffectIdsRef.current.clear();
            setIsShaking(false);
            return;
        }

        const shakeEffects = activeEffects.filter(effect =>
            effect.screenShake !== false &&
            ['SLASH', 'FIRE', 'EXPLOSION', 'LIGHTNING', 'CRITICAL', 'ATTACK_SPRITE'].includes(effect.type)
        );
        const newShakeEffects = shakeEffects.filter(effect => !seenShakeEffectIdsRef.current.has(effect.id));
        shakeEffects.forEach(effect => seenShakeEffectIdsRef.current.add(effect.id));
        if (newShakeEffects.length === 0) return;

        const isHeavyImpact = newShakeEffects.some(effect => effect.type === 'CRITICAL' || effect.type === 'EXPLOSION');
        const isMediumImpact = !isHeavyImpact && newShakeEffects.some(effect => effect.type === 'LIGHTNING' || effect.type === 'FIRE');
        const shakeMs = isHeavyImpact ? 520 : (isMediumImpact ? 420 : 320);
        setIsShaking(true);
        const timer = setTimeout(() => setIsShaking(false), shakeMs);
        return () => {
            clearTimeout(timer);
            setIsShaking(false);
        };
    }, [activeEffects, selectionState.active]);

    useEffect(() => {
        if (!isFinisherActive) {
            setFinisherBurst(false);
            return;
        }
        const timer = setTimeout(() => setFinisherBurst(true), 760);
        return () => clearTimeout(timer);
    }, [isFinisherActive, finisherCutinCard?.id]);

    // Dual Protagonist States
    const [selectedCardIds, setSelectedCardIds] = useState<string[]>([]);
    const [isComboing, setIsComboing] = useState(false);
    const [synthesizedCard, setSynthesizedCard] = useState<ICard | null>(null);

    // Get latest 2 logs
    const latestLogs = [...combatLog].reverse().slice(0, 2);
    const hasMagicTransformationEffect = visualTheme === 'magic'
        && activeEffects.some(effect => effect.targetId === 'player' && effect.type === 'BUFF' && effect.id.startsWith('vfx-magic-transform-'));

    useEffect(() => {
        const isLandscapeViewport = () => {
            if (typeof window === 'undefined') return false;
            return window.matchMedia('(orientation: landscape)').matches || window.innerWidth > window.innerHeight;
        };
        const isDesktopLandscapeViewport = () => {
            if (typeof window === 'undefined') return false;
            return isLandscapeViewport() && window.innerWidth >= 900;
        };

        const syncLandscapeSplit = () => {
            setForceLandscapeSplit(() => {
                if (!isLandscapeViewport()) return false;
                if (isDesktopLandscapeViewport()) return true;
                return true;
            });
        };

        syncLandscapeSplit();
        const rafId = window.requestAnimationFrame(syncLandscapeSplit);
        const settleTimer = window.setTimeout(syncLandscapeSplit, 120);
        window.addEventListener('resize', syncLandscapeSplit);
        battleViewRef.current?.addEventListener('scroll', syncLandscapeSplit, { passive: true });
        window.visualViewport?.addEventListener('resize', syncLandscapeSplit);
        const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncLandscapeSplit) : null;
        if (observer && battleViewRef.current) observer.observe(battleViewRef.current);
        if (observer && playerAreaRef.current) observer.observe(playerAreaRef.current);
        if (observer && playerGroupRef.current) observer.observe(playerGroupRef.current);
        if (observer && playerSpriteRef.current) observer.observe(playerSpriteRef.current);
        return () => {
            window.cancelAnimationFrame(rafId);
            window.clearTimeout(settleTimer);
            window.removeEventListener('resize', syncLandscapeSplit);
            battleViewRef.current?.removeEventListener('scroll', syncLandscapeSplit);
            window.visualViewport?.removeEventListener('resize', syncLandscapeSplit);
            observer?.disconnect();
        };
    }, [combatLog.length, enemies.length, player.currentHp, player.block, player.currentEnergy, player.hand.length, selectionState.active]);

    useEffect(() => {
        if (lastActionTime > 0) {
            setIsActing(true);
            const timer = setTimeout(() => {
                setIsActing(false);
            }, lastActionType === CardType.POWER ? 760 : 620);
            return () => clearTimeout(timer);
        }
    }, [lastActionTime]);

    useEffect(() => {
        const previousHp = previousPlayerHpRef.current;
        previousPlayerHpRef.current = player.currentHp;

        if (previousHp === null || player.currentHp >= previousHp) return;

        setIsPlayerHit(true);
        const timer = window.setTimeout(() => setIsPlayerHit(false), 380);
        return () => {
            window.clearTimeout(timer);
            setIsPlayerHit(false);
        };
    }, [player.currentHp]);

    useEffect(() => {
        const hpRatio = player.maxHp > 0 ? player.currentHp / player.maxHp : 1;
        setIsLowHp((previous) => {
            if (hpRatio <= 0.35) return true;
            if (hpRatio >= 0.45) return false;
            return previous;
        });
    }, [player.currentHp, player.maxHp]);

    // Reset local selection when turn ends or player state changes drastically
    useEffect(() => {
        if (actingEnemyId) {
            setSelectedCardIds([]);
            setSynthesizedCard(null);
        }
    }, [actingEnemyId]);

    // Auto-scroll log
    useEffect(() => {
        if (showLog && logContainerRef.current) {
            logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
        }
    }, [combatLog, showLog]);

    useEffect(() => {
        const currentHandIds = player.hand.map(card => card.id);
        const previousHandIds = prevHandIdsRef.current;
        const newlyAddedIds = currentHandIds.filter(id => !previousHandIds.includes(id));
        const currentRetainedCardIds = new Set(player.hand.filter(card => card.retained).map(card => card.id));
        const newlyRetainedCards = player.hand.filter(card => card.retained && !prevRetainedCardIdsRef.current.has(card.id));
        const DRAW_ENTRY_STAGGER_MS = 130;
        const DRAW_ENTRY_DURATION_MS = 720;

        if (newlyRetainedCards.length > 0 && !storageService.getSeenRetainCardHint()) {
            setPendingRetainCardHint(true);
        }

        if (newlyAddedIds.length > 0) {
            const newlyAddedCards = player.hand.filter(card => newlyAddedIds.includes(card.id));
            if (
                newlyAddedCards.some(card => card.exhaust) &&
                !storageService.getSeenExhaustCardHint()
            ) {
                setPendingExhaustCardHint(true);
            }

            setDrawEntryAnimations((prev) => {
                const retained = prev.filter(entry => currentHandIds.includes(entry.cardId) && !newlyAddedIds.includes(entry.cardId));
                const additions = newlyAddedIds.map((cardId, index) => ({
                    cardId,
                    delayMs: index * DRAW_ENTRY_STAGGER_MS
                }));
                return [...retained, ...additions];
            });

            newlyAddedIds.forEach((cardId, index) => {
                const timeoutId = window.setTimeout(() => {
                    setDrawEntryAnimations(prev => prev.filter(entry => entry.cardId !== cardId));
                    drawEntryTimeoutsRef.current = drawEntryTimeoutsRef.current.filter(id => id !== timeoutId);
                }, index * DRAW_ENTRY_STAGGER_MS + DRAW_ENTRY_DURATION_MS);
                drawEntryTimeoutsRef.current.push(timeoutId);
            });
        } else {
            setDrawEntryAnimations((prev) => prev.filter(entry => currentHandIds.includes(entry.cardId)));
        }

        prevHandIdsRef.current = currentHandIds;
        prevRetainedCardIdsRef.current = currentRetainedCardIds;
    }, [player.hand]);

    useEffect(() => {
        if (
            !pendingExhaustCardHint ||
            tutorialStep !== null ||
            showMagicTransformationTutorial ||
            shouldShowMagicTransformationTutorial ||
            pendingRetainCardHint ||
            showRetainCardHint ||
            storageService.getSeenExhaustCardHint()
        ) return;
        setShowExhaustCardHint(true);
        setPendingExhaustCardHint(false);
        storageService.saveSeenExhaustCardHint();
    }, [pendingExhaustCardHint, pendingRetainCardHint, shouldShowMagicTransformationTutorial, showExhaustCardHint, showMagicTransformationTutorial, showRetainCardHint, tutorialStep]);

    useEffect(() => {
        if (
            !pendingRetainCardHint ||
            tutorialStep !== null ||
            showMagicTransformationTutorial ||
            shouldShowMagicTransformationTutorial ||
            showExhaustCardHint ||
            pendingExhaustCardHint ||
            showFriendshipComboTutorial ||
            storageService.getSeenRetainCardHint()
        ) return;
        setShowRetainCardHint(true);
        setPendingRetainCardHint(false);
        storageService.saveSeenRetainCardHint();
    }, [pendingRetainCardHint, pendingExhaustCardHint, shouldShowMagicTransformationTutorial, showExhaustCardHint, showFriendshipComboTutorial, showMagicTransformationTutorial, tutorialStep]);

    useEffect(() => {
        return () => {
            drawEntryTimeoutsRef.current.forEach((timeoutId) => window.clearTimeout(timeoutId));
            drawEntryTimeoutsRef.current = [];
        };
    }, []);

    const drawEntryAnimationMap = useMemo(
        () => new Map(drawEntryAnimations.map(entry => [entry.cardId, entry.delayMs])),
        [drawEntryAnimations]
    );

    const highSchoolHeroAction: HighSchoolHeroAction = !isActing
        ? 'idle'
        : lastActionType === CardType.ATTACK
            ? 'attack'
            : lastActionType === CardType.SKILL || lastActionType === CardType.POWER
                ? 'skill'
                : 'idle';
    const playerSpriteSource = getThemedCharacterSpritePath(
        visualTheme,
        player.id,
        highSchoolHeroAction,
        player.imageData,
        !!player.magicTransformed,
        player.magicProtagonistId,
        player.magicProtagonistGender,
        player.appearanceMode,
    );
    const idleSpriteSheetSource = getThemedCharacterIdleSpriteSheetPath(
        visualTheme,
        player.id,
        !!player.magicTransformed,
        player.magicProtagonistId,
        player.magicProtagonistGender,
        player.appearanceMode,
    );
    const idleSpriteSheetScale = getThemedCharacterIdleSpriteScale(
        visualTheme,
        player.id,
        !!player.magicTransformed,
        player.magicProtagonistId,
        player.magicProtagonistGender,
        false,
        player.appearanceMode,
    );
    const specialIdleSpriteSheetScale = getThemedCharacterIdleSpriteScale(
        visualTheme,
        player.id,
        !!player.magicTransformed,
        player.magicProtagonistId,
        player.magicProtagonistGender,
        true,
        player.appearanceMode,
    );
    const isMagicMalePlayerSprite = visualTheme === 'magic'
        && player.magicProtagonistGender === 'male';
    const magicMalePlayerSpriteScale = isMagicMalePlayerSprite && highSchoolHeroAction !== 'idle'
        ? MAGIC_MALE_ACTION_SCALE[player.magicProtagonistId ?? 'REN']
            ?.[player.magicTransformed ? 'after' : 'before']
            ?.[highSchoolHeroAction] ?? 1
        : 1;
    const familiarActionSequence = useMemo(
        () => (player.familiarActionQueue || [])
            .filter(familiar => familiar.actionPulse)
            .sort((a, b) => (a.actionPulse || 0) - (b.actionPulse || 0)),
        [player.familiarActionQueue]
    );
    const familiarActionSequenceKey = familiarActionSequence.map(familiar => `${familiar.instanceId}:${familiar.actionPulse}`).join('|');
    useEffect(() => {
        if (!isTouchPortraitViewport || familiarActionSequence.length === 0) {
            setMobileFamiliarPresentation(null);
            return;
        }
        const timers: number[] = [];
        familiarActionSequence.forEach((_, index) => {
            const baseDelay = index * 980;
            timers.push(window.setTimeout(() => {
                setMobileFamiliarPresentation({ index, phase: 'stand' });
            }, baseDelay));
            timers.push(window.setTimeout(() => {
                setMobileFamiliarPresentation({ index, phase: 'action' });
            }, baseDelay + 300));
        });
        timers.push(window.setTimeout(() => {
            setMobileFamiliarPresentation(null);
        }, familiarActionSequence.length * 980 + 220));
        return () => timers.forEach(timer => window.clearTimeout(timer));
    }, [isTouchPortraitViewport, familiarActionSequence.length, familiarActionSequenceKey]);
    const mobileActiveFamiliar = isTouchPortraitViewport && visualTheme === 'high-school'
        ? familiarActionSequence[mobileFamiliarPresentation?.index ?? -1] || null
        : null;

    const specialIdleSheetSource = getThemedCharacterAnimationSheetPath(
        visualTheme as VisualThemeId,
        player.id,
        'idle-special',
        !!player.magicTransformed,
        player.magicProtagonistId,
        player.magicProtagonistGender,
        player.appearanceMode,
    );
    const canUseSpecialIdle = (!!player.customHero || !!specialIdleSheetSource)
        && !mobileActiveFamiliar
        && !isActing
        && !isPlayerHit
        && !isLowHp
        && !selectionState.active
        && !actingEnemyId
        && !isFinisherActive
        && !selfDown;

    useEffect(() => {
        if (!canUseSpecialIdle) {
            setIsSpecialIdleActive(false);
            return;
        }
        if (isSpecialIdleActive) return;
        const startTimer = window.setTimeout(() => setIsSpecialIdleActive(true), BATTLE_SPECIAL_IDLE_TRIGGER_DELAY_MS);
        return () => window.clearTimeout(startTimer);
    }, [canUseSpecialIdle, isSpecialIdleActive]);

    useEffect(() => {
        if (!isSpecialIdleActive) return;
        const endTimer = window.setTimeout(() => setIsSpecialIdleActive(false), BATTLE_SPECIAL_IDLE_DURATION_MS);
        return () => window.clearTimeout(endTimer);
    }, [isSpecialIdleActive]);

    const heroAnimationAction: BattleHeroAnimationAction = isPlayerHit
        ? 'hit'
        : isActing && lastActionType === CardType.ATTACK
            ? 'attack'
            : isActing && (lastActionType === CardType.SKILL || lastActionType === CardType.POWER)
                ? 'skill'
                : isLowHp
                    ? 'low-hp'
                    : 'idle-special';
    const shouldUseHeroAnimationSheet = !mobileActiveFamiliar
        && (isPlayerHit || isLowHp || isActing || isSpecialIdleActive);
    const heroAnimationSheetSource = shouldUseHeroAnimationSheet
        ? getThemedCharacterAnimationSheetPath(
            visualTheme as VisualThemeId,
            player.id,
            heroAnimationAction,
        !!player.magicTransformed,
        player.magicProtagonistId,
        player.magicProtagonistGender,
        player.appearanceMode,
        )
        : null;
    const heroActionClass = mobileActiveFamiliar
        ? ''
        : isPlayerHit
            ? 'battle-hero-hit z-30'
            : isLowHp && !isActing
                ? 'battle-hero-low-hp z-20'
            : !isActing
                ? ''
                : lastActionType === CardType.ATTACK
                    ? 'battle-hero-attack z-30'
                    : lastActionType === CardType.SKILL
                        ? 'battle-hero-skill z-30'
                        : lastActionType === CardType.POWER
                            ? 'battle-hero-power z-30'
                            : '';
    const displayedPlayerSpriteSource = mobileActiveFamiliar
        ? assetUrl(`sprites/high-school/${mobileFamiliarPresentation?.phase === 'action' ? 'familiars-action' : 'familiars'}/${mobileActiveFamiliar.imageIndex}.webp`)
        : playerSpriteSource;
    const displayedPlayerSpriteKey = mobileActiveFamiliar
        ? `${mobileActiveFamiliar.instanceId}-${mobileFamiliarPresentation?.phase}`
        : `hero-${player.id}-${heroAnimationAction}-${lastActionTime}-${player.currentHp}`;
    const shouldRenderHeroAnimationSheet = !player.customHero && !!heroAnimationSheetSource && !mobileActiveFamiliar;
    const shouldRenderIdleSpriteSheet = !player.customHero && !!idleSpriteSheetSource
        && !shouldRenderHeroAnimationSheet
        && !mobileActiveFamiliar
        && highSchoolHeroAction === 'idle';
    const shouldAnchorVacationAnimation = player.appearanceMode === 'VACATION'
        && (shouldRenderIdleSpriteSheet || shouldRenderHeroAnimationSheet);
    const vacationAnimationAnchorStyle = getVacationAnimationAnchorStyle(
        shouldRenderHeroAnimationSheet ? heroAnimationSheetSource : idleSpriteSheetSource,
        shouldAnchorVacationAnimation,
        visualTheme === 'high-school',
    );
    const heroAnimationSheetDuration = heroAnimationAction === 'hit'
        ? '380ms'
        : heroAnimationAction === 'low-hp'
            ? '2400ms'
            : heroAnimationAction === 'idle-special'
                ? `${BATTLE_SPECIAL_IDLE_DURATION_MS}ms`
                : lastActionType === CardType.POWER
                    ? '760ms'
                    : '620ms';
    const heroAnimationSheetClassName = heroAnimationAction === 'idle-special'
        ? 'battle-hero-special-idle-sprite-sheet'
        : heroAnimationAction === 'low-hp'
            ? 'battle-hero-low-hp-sprite-sheet'
            : 'battle-hero-action-sprite-sheet';
    const getActiveFamiliarDisplay = (queue?: ActiveFamiliar[]) => {
        if (visualTheme !== 'high-school') return null;
        const now = Date.now();
        const active = (queue || [])
            .filter(familiar => familiar.actionPulse && now - familiar.actionPulse < 1200)
            .sort((a, b) => (b.actionPulse || 0) - (a.actionPulse || 0))[0];
        if (!active) return null;
        return {
            familiar: active,
            src: assetUrl(`sprites/high-school/familiars-action/${active.imageIndex}.webp`)
        };
    };
    useEffect(() => {
        if (visualTheme === 'elementary') {
            themedEnemyNameMapRef.current.clear();
            return;
        }
        enemies.forEach(enemy => {
            const isCrowdfundingBoss = enemy.enemyType === 'AZUKI'
                || enemy.enemyType === 'DODOMEDESU'
                || enemy.enemyType === 'GENZO';
            themedEnemyNameMapRef.current.set(
                enemy.name,
                isCrowdfundingBoss ? enemy.name : getThemedEnemyDisplayName(enemy, visualTheme)
            );
        });
    }, [enemies, visualTheme]);
    const renderBattleLog = (log: string) => {
        if (visualTheme === 'elementary') return trans(log, languageMode);
        const themedLog = [...themedEnemyNameMapRef.current.entries()]
            .sort(([a], [b]) => b.length - a.length)
            .reduce((nextLog, [baseName, themedName]) => nextLog.replaceAll(baseName, themedName), log);
        const magicLog = visualTheme === 'magic'
            ? themedLog
                .replaceAll('を使用', 'を解放')
                .replaceAll('ターン終了', '結界反動')
                .replaceAll('変身の反動', '変身結界の反動')
                .replaceAll('魔法少女へ変身した！', '変身完了。胸の奥の魔法核が目を覚ました！')
            : themedLog;
        return trans(magicLog, languageMode);
    };

    const getEnemyActionClass = (enemy: Enemy) => {
        if (actingEnemyId !== enemy.id) return '';
        if (enemy.nextIntent.type === 'ATTACK' || enemy.nextIntent.type === 'ATTACK_DEBUFF' || enemy.nextIntent.type === 'ATTACK_DEFEND') {
            return 'translate-y-16 z-50';
        } else if (enemy.nextIntent.type === 'DEFEND') {
            return 'scale-90 brightness-150';
        } else {
            return 'scale-125 -translate-y-4 brightness-125';
        }
    };

    const showInfo = (title: string, desc: string) => {
        setTooltip({ title, msg: desc });
    };

    const getFamiliarTriggerText = (familiar: ActiveFamiliar): string => {
        switch (familiar.trigger) {
            case 'END_TURN':
                return '毎ターン終了時';
            case 'ONCE_END_TURN':
                return 'このターン終了時に一度だけ';
            case 'EVERY_OTHER_TURN':
                return '2ターンに1回';
            case 'LOW_HP_END_TURN':
                return 'HPが半分以下ならターン終了時';
            case 'NO_BLOCK_END_TURN':
                return 'ブロック0ならターン終了時';
            default:
                return '条件達成時';
        }
    };

    const getFamiliarEffectText = (familiar: ActiveFamiliar): string => {
        const amount = familiar.effect.amount;
        switch (familiar.effect.kind) {
            case 'DAMAGE':
                return `ランダムな敵に${amount}ダメージ。`;
            case 'RANDOM_HITS':
                return `ランダムな敵に1ダメージを${amount}回与える。`;
            case 'AOE_DAMAGE':
                return `敵全体に${amount}ダメージ。`;
            case 'BLOCK':
                return `ブロック${amount}。`;
            case 'HEAL':
                return `HPを${amount}回復。`;
            case 'DRAW':
                return `次ターン開始時にカードを${amount}枚引く。`;
            case 'ENERGY_NEXT':
                return `次ターンのエナジー+${amount}。`;
            case 'POISON':
                return `ランダムな敵にドクドク${amount}。`;
            case 'AOE_POISON':
                return `敵全体にドクドク${amount}。`;
            case 'WEAK':
                return `敵全体にへろへろ${amount}。`;
            case 'VULNERABLE':
                return `敵全体にびくびく${amount}。`;
            case 'STRENGTH':
                return `ムキムキ+${amount}。`;
            case 'GOLD':
                return `ゴールド${amount}を得る。`;
            case 'CHAOS_SURGE':
                return `次ターン開始時にカードを${amount}枚引き、ムキムキ+${amount}、次ターンのエナジー+${Math.max(1, amount - 1)}。`;
            default:
                return '特殊効果を発動する。';
        }
    };

    const showFamiliarInfo = (familiar: ActiveFamiliar) => {
        const duration = familiar.duration === 'BATTLE' ? '戦闘終了まで' : `${familiar.duration}ターン`;
        showInfo(
            trans(familiar.name, languageMode),
            [
                trans('召喚カード効果', languageMode),
                `${trans('発動条件', languageMode)}: ${trans(getFamiliarTriggerText(familiar), languageMode)}`,
                `${trans('効果', languageMode)}: ${trans(getFamiliarEffectText(familiar), languageMode)}`,
                `${trans('持続', languageMode)}: ${trans(duration, languageMode)}`,
                `${trans('経過ターン', languageMode)}: ${familiar.turnsActive}`,
            ].join('\n')
        );
    };

    const getIntentHoverText = (enemy: Enemy): string => {
        const intent = enemy.nextIntent;
        const debuffLabels: Record<string, Record<LanguageMode, string>> = {
            WEAK: { JAPANESE: 'へろへろ', HIRAGANA: 'へろへろ', ENGLISH: 'Weak' },
            VULNERABLE: { JAPANESE: 'びくびく', HIRAGANA: 'びくびく', ENGLISH: 'Vulnerable' },
            POISON: { JAPANESE: '粘液', HIRAGANA: 'ねんえき', ENGLISH: 'Poison' },
            CONFUSED: { JAPANESE: '混乱', HIRAGANA: 'こんらん', ENGLISH: 'Confused' }
        };
        const debuffLabel = intent.debuffType
            ? (debuffLabels[intent.debuffType]?.[languageMode] ?? trans(intent.debuffType, languageMode))
            : trans('デバフ', languageMode);
        const lockedCardTypeLabel = intent.targetCardType || 'カードタイプ';
        if (languageMode === 'ENGLISH') {
            switch (intent.type) {
                case EnemyIntentType.ATTACK: return `Attack: ${intent.value} damage`;
                case EnemyIntentType.DEFEND: return `Defend: ${intent.value} Block`;
                case EnemyIntentType.ATTACK_DEFEND: return `Attack and defend: ${intent.value} damage / ${intent.secondaryValue ?? intent.value} Block`;
                case EnemyIntentType.ATTACK_DEBUFF: return `Special attack: ${intent.value} damage + ${debuffLabel}${intent.secondaryValue ? ` ${intent.secondaryValue}` : ''}`;
                case EnemyIntentType.PIERCE_ATTACK: return `Piercing attack: ${intent.value} damage`;
                case EnemyIntentType.BUFF: return `Buff: Strength +${intent.secondaryValue || 2}`;
                case EnemyIntentType.DEBUFF: return `Debuff: ${debuffLabel}${intent.secondaryValue ? ` ${intent.secondaryValue}` : ''}`;
                case EnemyIntentType.SLEEP: return 'Asleep: Does nothing';
                case EnemyIntentType.DISCARD_HAND: return 'Disruption: Discard 1 random card from your hand';
                case EnemyIntentType.CARD_TAX: return 'Disruption: Your next non-X card costs +1 Energy';
                case EnemyIntentType.TYPE_LOCK: return `Seal: ${lockedCardTypeLabel} cards cannot be played on your next turn`;
                default: return 'Next action unknown';
            }
        }
        switch (intent.type) {
            case EnemyIntentType.ATTACK:
                return `通常攻撃: ${intent.value}ダメージ`;
            case EnemyIntentType.DEFEND:
                return `防御: ブロック${intent.value}`;
            case EnemyIntentType.ATTACK_DEFEND:
                return `攻撃しつつ防御: ${intent.value}ダメージ / ブロック${intent.secondaryValue ?? intent.value}`;
            case EnemyIntentType.ATTACK_DEBUFF: {
                return `特殊攻撃: ${intent.value}ダメージ + ${debuffLabel}${intent.secondaryValue ? ` ${intent.secondaryValue}` : ''}`;
            }
            case EnemyIntentType.PIERCE_ATTACK:
                return `特殊攻撃: 防御貫通で${intent.value}ダメージ`;
            case EnemyIntentType.BUFF:
                return `強化行動: ムキムキ+${intent.secondaryValue || 2}`;
            case EnemyIntentType.DEBUFF:
                return `妨害行動: ${debuffLabel}${intent.secondaryValue ? ` ${intent.secondaryValue}` : ''}`;
            case EnemyIntentType.SLEEP:
                return '睡眠中: 何もしない';
            case EnemyIntentType.DISCARD_HAND:
                return '妨害: 手札からランダムに1枚を捨て札へ送る';
            case EnemyIntentType.CARD_TAX:
                return '妨害: 次に使うXコスト以外のカードのコスト+1';
            case EnemyIntentType.TYPE_LOCK:
                return `封印: ${lockedCardTypeLabel}を次の自分ターンだけ使用不可`;
            default:
                return '次の行動は不明';
        }
    };

    const findRelic = (relicId: string) => player.relics.find(r => r.id === relicId);
    const hasObservationNotes = !!findRelic('FROZEN_EYE');
    const hasChoker = !!findRelic('VELVET_CHOKER');

    const hasNormality = player.hand.some(c => c.name === '退屈' || c.name === 'NORMALITY');
    const normalityRestricted = hasNormality && player.cardsPlayedThisTurn >= 3;

    const sortedDeck = [...player.deck].sort((a, b) => {
        if (a.type !== b.type) return a.type.localeCompare(b.type);
        if (a.cost !== b.cost) return a.cost - b.cost;
        return a.name.localeCompare(b.name);
    });

    const getRelicCounter = (relicId: string) => {
        if (relicId === 'KUNAI' || relicId === 'SHURIKEN' || relicId === 'ORNAMENTAL_FAN') {
            return player.relicCounters['ATTACK_COUNT'];
        }
        return player.relicCounters[relicId];
    };

    const displayedRelics = [...player.relics].sort((a, b) => {
        const countA = getRelicCounter(a.id) || 0;
        const countB = getRelicCounter(b.id) || 0;
        if (countA > 0 && countB <= 0) return -1;
        if (countA <= 0 && countB > 0) return 1;
        return 0;
    });

    const getEffectiveBattleCard = (card: ICard): ICard => {
        let effectiveCard = { ...card };
        if (player.magicTransformed && !card.transformedOnly) {
            effectiveCard = boostMagicCardForTransformation(effectiveCard, 0, 0);
        }
        if (player.powers['CORRUPTION'] && card.type === CardType.SKILL) {
            effectiveCard.cost = 0;
        }
        if (!card.xCost && player.relicCounters['ENDLESS_BOSS_CARD_TAX'] > 0) {
            effectiveCard.cost += 1;
        }
        return effectiveCard;
    };

    const handleCardClickDual = (card: ICard, disabled: boolean) => {
        if (disabled || isComboing) {
            if (isDualMode && (hasChoker || normalityRestricted)) audioService.playBattleSound('wrong');
            return;
        }

        if (selectionState.active) {
            onHandSelection(card);
            return;
        }

        if (selectedCardIds.includes(card.id)) {
            setSelectedCardIds(prev => prev.filter(id => id !== card.id));
            audioService.playBattleSound('select');
        } else {
            if (selectedCardIds.length < 2) {
                const nextSelectedIds = [...selectedCardIds, card.id];
                setSelectedCardIds(nextSelectedIds);
                audioService.playBattleSound('select');
                if (nextSelectedIds.length === 2) {
                    window.setTimeout(() => { void executeDualTurn(nextSelectedIds); }, 0);
                }
            }
        }
    };

    const executeDualTurn = async (requestedCardIds: string[] = selectedCardIds) => {
        if (!friendshipComboEnabled) return;
        if (requestedCardIds.length === 0 || isComboing) return;

        if (requestedCardIds.length === 1) {
            const c1 = player.hand.find(c => c.id === requestedCardIds[0]);
            if (c1) {
                if (player.currentEnergy < getEffectiveBattleCard(c1).cost) {
                    audioService.playBattleSound('wrong');
                    return;
                }
                onPlayCard(c1);
                setSelectedCardIds([]);
            }
            return;
        }

        const c1 = player.hand.find(c => c.id === requestedCardIds[0]);
        const c2 = player.hand.find(c => c.id === requestedCardIds[1]);

        if (!c1 || !c2) return;

        const effectiveC1 = getEffectiveBattleCard(c1);
        const effectiveC2 = getEffectiveBattleCard(c2);
        const isCombo = friendshipComboEnabled && c1.type === c2.type && !c1.familiarSummon && !c2.familiarSummon;
        const comboCost = Math.max(effectiveC1.cost, effectiveC2.cost);
        const totalCost = effectiveC1.cost + effectiveC2.cost;
        const requiredCost = isCombo ? comboCost : totalCost;

        if (player.currentEnergy < requiredCost) {
            audioService.playBattleSound('wrong');
            return;
        }

        if (isCombo) {
            setIsComboing(true);
            const fused = synthesizeCards(c1, c2);
            setSynthesizedCard(fused);
            audioService.playBattleSound('buff');

            await new Promise(r => setTimeout(r, 240));
            const comboPayload = { ...fused, cost: comboCost, _consumedIds: [c1.id, c2.id] };
            onPlaySynthesizedCard(comboPayload);

        } else {
            onPlayCard(c1);
            await new Promise(r => setTimeout(r, 160));
            onPlayCard(c2);
        }

        setSelectedCardIds([]);
        setIsComboing(false);
        setSynthesizedCard(null);
    };

    const onInspect = (card: ICard) => {
        setInspectedCard(card);
        audioService.playBattleSound('select');
    };
    const canUseControllerBattleItems = !actingEnemyId && !selectionState.active && coopCanAct;
    const hasRaceControllerAction = raceTrickCards.some(card => card.effectId !== 'WALLET_SWAP' || raceTargets.length > 0);
    const controllerInitialGroup = canUseControllerBattleItems && player.potions.length > 0
        ? 'potion'
        : canUseControllerBattleItems && coopSupportCards.length > 0 && onUseCoopSupport
            ? 'support'
            : canUseControllerBattleItems && hasRaceControllerAction && onUseRaceTrickCard
                ? 'race'
                : 'close';

    return (
        <div
            className={`battle-scene-root battle-ui-custom ${visualTheme === 'high-school' ? 'battle-high-school' : visualTheme === 'magic' ? 'battle-magic' : ''} flex flex-col h-full w-full bg-gray-900 text-white relative overflow-hidden ${forceLandscapeSplit || isPcBrowserViewport ? 'battle-force-split battle-pc-split' : ''} ${isShaking ? 'animate-screen-shake' : ''}`}
            style={battleUiStyle}
        >
            {visualTheme === 'magic' && <MagicRulePanel player={player} languageMode={languageMode} />}
            {finisherCutinCard && (
                <BattleFinisherCutinOverlay card={finisherCutinCard} languageMode={languageMode} appearanceMode={player.appearanceMode} />
            )}

            {/* --- BATTLE TUTORIAL OVERLAY --- */}
            {tutorialStep !== null && (
                <div
                    data-gamepad-modal
                    data-gamepad-initial-scope={`battle-tutorial-${tutorialStep}`}
                    className="fixed inset-0 z-[200] flex items-center justify-center p-4 animate-in fade-in duration-300"
                >
                    <div className="relative w-full h-full max-w-4xl max-h-[600px] flex flex-col pointer-events-none">

                        {/* Step 1: HP & Block */}
                        {tutorialStep === 1 && (
                            <div className="absolute top-[160px] left-1/2 -translate-x-1/2 w-full max-w-xl bg-slate-800 border-2 border-green-500 p-4 rounded-xl shadow-[0_0_20px_rgba(34,197,94,0.5)] animate-in zoom-in-95 pointer-events-auto">
                                <div className="flex items-center gap-2 text-green-400 font-bold mb-2">
                                    <Heart size={20} className="fill-current" /> {trans("じぶんの ステータス", languageMode)}
                                </div>
                                {languageMode === 'ENGLISH' ? (
                                    <p className="text-white text-sm leading-relaxed mb-4 text-center">
                                        If your HP reaches 0, you lose.<br />
                                        Use Block to prevent enemy attacks.<br />
                                        Block becomes 0 at the end of the turn.
                                    </p>
                                ) : (
                                    <p className="text-white text-sm leading-relaxed mb-4 text-center">
                                        <span className="text-red-400 font-bold">HP</span>が 0になると まけてしまいます。<br />
                                        <span className="text-blue-400 font-bold">ブロック</span>を つかえば、てきの こうげきを ふせげます！<br />
                                        <span className="text-blue-400 font-bold">ブロック</span>は ターンがおわると 0になります。
                                    </p>
                                )}
                                <div className="flex justify-between items-center">
                                    <div className="text-[10px] text-gray-400">Step 1/5</div>
                                    <button data-gamepad-initial-choice onClick={nextTutorialStep} className="bg-green-600 hover:bg-green-500 text-white px-4 py-1 rounded font-bold text-sm flex items-center gap-1">{trans("つぎへ", languageMode)} <ArrowRight size={14} /></button>
                                </div>
                                <div className="absolute -bottom-4 left-20 -translate-x-1/2 w-0 h-0 border-l-[10px] border-l-transparent border-r-[10px] border-r-transparent border-t-[15px] border-t-green-500"></div>
                            </div>
                        )}

                        {/* Step 2: Enemy Intent */}
                        {tutorialStep === 2 && (
                            <div className="absolute top-[160px] left-1/2 -translate-x-1/2 w-full max-w-xl bg-slate-800 border-2 border-red-500 p-4 rounded-xl shadow-[0_0_20px_rgba(239,68,68,0.5)] animate-in zoom-in-95 pointer-events-auto">
                                <div className="flex items-center gap-2 text-red-400 font-bold mb-2">
                                    <Skull size={20} className="fill-current" /> {languageMode === 'ENGLISH' ? 'Enemy Intent' : 'てきの こうどう'}
                                </div>
                                {languageMode === 'ENGLISH' ? (
                                    <p className="text-white text-sm leading-relaxed mb-4 text-center">
                                        Icons appear above enemies.<br />
                                        A skull means attack, and a shield means defense.
                                    </p>
                                ) : (
                                    <p className="text-white text-sm leading-relaxed mb-4 text-center">
                                        てきの あたまのうえに マークが でます。<br />
                                        <span className="text-red-400 font-bold">ドクロ</span>は こうげき、<span className="text-blue-400 font-bold">たて</span>は ぼうぎょの しるしです。
                                    </p>
                                )}
                                <div className="flex justify-between items-center">
                                    <div className="text-[10px] text-gray-400">Step 2/5</div>
                                    <button data-gamepad-initial-choice onClick={nextTutorialStep} className="bg-red-600 hover:bg-red-500 text-white px-4 py-1 rounded font-bold text-sm flex items-center gap-1">{languageMode === 'ENGLISH' ? 'Got it' : 'なるほど'} <ArrowRight size={14} /></button>
                                </div>
                                <div className="absolute -top-4 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[10px] border-l-transparent border-r-[10px] border-r-transparent border-b-[15px] border-b-red-500"></div>
                            </div>
                        )}

                        {/* Step 3: Energy & Deck */}
                        {tutorialStep === 3 && (
                            <div className="absolute top-[160px] left-1/2 -translate-x-1/2 w-full max-w-xl bg-slate-800 border-2 border-yellow-500 p-4 rounded-xl shadow-[0_0_20px_rgba(234,179,8,0.5)] animate-in zoom-in-95 pointer-events-auto">
                                <div className="flex items-center gap-2 text-yellow-400 font-bold mb-2">
                                    <Zap size={20} className="fill-current" /> {languageMode === 'ENGLISH' ? 'Energy and Cards' : 'エナジーと カード'}
                                </div>
                                {languageMode === 'ENGLISH' ? (
                                    <p className="text-white text-sm leading-relaxed mb-4 text-center">
                                        Playing cards costs Energy.<br />
                                        At the start of each turn, your discard pile is shuffled back into the draw pile. During a turn, drawing stops when the draw pile is empty.
                                    </p>
                                ) : (
                                    <p className="text-white text-sm leading-relaxed mb-4 text-center">
                                        カードを つかうには <span className="text-yellow-400 font-bold">エナジー</span>が ひつようです。<br />
                                        ターンの はじめに、すてふだが シャッフルされて やまふだに もどります。ターンの とちゅうで やまふだが なくなったら、ドローは そこで おわります。
                                    </p>
                                )}
                                <div className="flex justify-between items-center">
                                    <div className="text-[10px] text-gray-400">Step 3/5</div>
                                    <button data-gamepad-initial-choice onClick={nextTutorialStep} className="bg-yellow-600 hover:bg-yellow-500 text-white px-4 py-1 rounded font-bold text-sm flex items-center gap-1">{trans("つぎへ", languageMode)} <ArrowRight size={14} /></button>
                                </div>
                                <div className="absolute -bottom-4 left-12 -translate-x-1/2 w-0 h-0 border-l-[10px] border-l-transparent border-r-[10px] border-r-transparent border-t-[15px] border-t-yellow-500"></div>
                            </div>
                        )}

                        {/* Step 4: Card Play */}
                        {tutorialStep === 4 && (
                            <div className="absolute top-[160px] left-1/2 -translate-x-1/2 w-full max-w-xl bg-slate-800 border-2 border-blue-500 p-4 rounded-xl shadow-[0_0_20px_rgba(59,130,246,0.5)] animate-in zoom-in-95 pointer-events-auto">
                                <div className="flex items-center gap-2 text-blue-400 font-bold mb-2">
                                    <MousePointer2 size={20} className="fill-current" /> {languageMode === 'ENGLISH' ? 'Play Cards' : 'カードを つかおう'}
                                </div>
                                {languageMode === 'ENGLISH' ? (
                                    <p className="text-white text-sm leading-relaxed mb-4 text-center">
                                        Tap a card in your hand to play it.<br />
                                        Long-press a card to read its details.
                                    </p>
                                ) : (
                                    <p className="text-white text-sm leading-relaxed mb-4 text-center">
                                        てふだを タップすると カードを つかえます。<br />
                                        ながおしで、カードの くわしい せつめいを よめるよ！
                                    </p>
                                )}
                                <div className="flex justify-between items-center">
                                    <div className="text-[10px] text-gray-400">Step 4/5</div>
                                    <button data-gamepad-initial-choice onClick={nextTutorialStep} className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-1 rounded font-bold text-sm flex items-center gap-1">{trans("わかった", languageMode)} <ArrowRight size={14} /></button>
                                </div>
                                <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[10px] border-l-transparent border-r-[10px] border-r-transparent border-t-[15px] border-t-blue-500"></div>
                            </div>
                        )}

                        {/* Step 5: End Turn */}
                        {tutorialStep === 5 && (
                            <div className="absolute top-[160px] left-1/2 -translate-x-1/2 w-full max-w-xl bg-slate-800 border-2 border-red-400 p-4 rounded-xl shadow-[0_0_20px_rgba(239,68,68,0.5)] animate-in zoom-in-95 pointer-events-auto">
                                <div className="flex items-center gap-2 text-red-400 font-bold mb-2">
                                    <ChevronsRight size={20} /> {languageMode === 'ENGLISH' ? 'End Your Turn' : 'ターンを おわらせる'}
                                </div>
                                {languageMode === 'ENGLISH' ? (
                                    <p className="text-white text-sm leading-relaxed mb-4 text-center">
                                        When you are done spending Energy, press End Turn.<br />
                                        Now your adventure begins!
                                    </p>
                                ) : (
                                    <p className="text-white text-sm leading-relaxed mb-4 text-center">
                                        エナジーを つかいきったら、<span className="text-red-400 font-bold">ターンしゅうりょう</span> ボタンを おしましょう。<br />
                                        さあ、ぼうけんを はじめよう！
                                    </p>
                                )}
                                <div className="flex justify-between items-center">
                                    <div className="text-[10px] text-gray-400">Final Step</div>
                                    <button data-gamepad-initial-choice onClick={closeTutorial} className="bg-red-600 hover:bg-red-500 text-white px-4 py-2 rounded font-bold text-sm animate-pulse">{languageMode === 'ENGLISH' ? 'Start Adventure!' : 'ぼうけんを はじめる！'}</button>
                                </div>
                                <div className="absolute -bottom-4 right-8 -translate-x-1/2 w-0 h-0 border-l-[10px] border-l-transparent border-r-[10px] border-r-transparent border-t-[15px] border-t-red-400"></div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {showMagicTransformationTutorial && tutorialStep === null && (
                <div data-gamepad-modal data-gamepad-initial-scope="magic-transform-tutorial" className="app-modal-overlay magic-transform-tutorial-overlay fixed inset-0 z-[205] flex items-center justify-center bg-slate-950/82 p-4 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="app-modal-panel magic-transform-tutorial-panel w-full max-w-3xl overflow-hidden rounded-2xl border-2 border-fuchsia-300/80 bg-slate-950 shadow-[0_0_42px_rgba(217,70,239,0.55)]">
                        <div className="magic-transform-tutorial-visual relative aspect-video w-full overflow-hidden bg-slate-900">
                            <img
                                src={assetUrl('ui/magic/transformation-guide.webp')}
                                alt={trans('マジック編の変身説明', languageMode)}
                                className="h-full w-full object-cover"
                            />
                            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950 via-slate-950/75 to-transparent p-4">
                                <div className="magic-transform-tutorial-title flex items-center gap-2 text-lg font-black text-fuchsia-100">
                                    <Sparkles size={22} className="text-fuchsia-300" />
                                {languageMode === 'ENGLISH' ? 'Magical Transformation' : trans('マジック編の変身', languageMode)}
                                </div>
                            </div>
                        </div>
                        <div className="magic-transform-tutorial-body space-y-3 p-4 text-sm leading-relaxed text-slate-100 md:p-5">
                            {languageMode === 'ENGLISH' ? (
                                <>
                                    <p><span className="font-black text-fuchsia-200">Transform</span> once per battle to switch into your magical form.</p>
                                    <p>While transformed, <span className="font-black text-fuchsia-200">all card effects are doubled</span>, but you take <span className="font-black text-rose-300">20 damage at the end of each turn</span>.</p>
                                    <p>The added transformation cards gain <span className="font-black text-amber-200">+10% effect per 100 Magic Crystals</span> and <span className="font-black text-sky-200">+10% effect per 10 cards in your draw pile</span>.</p>
                                </>
                            ) : (
                                <>
                                    <p><span className="font-black text-fuchsia-200">{trans("変身", languageMode)}</span>{trans("は、戦闘中に一度だけ使えるマジック編専用の切り札です。", languageMode)}</p>
                                    <p>{trans("変身中は", languageMode)}<span className="font-black text-fuchsia-200">{trans("すべてのカード効果が2倍", languageMode)}</span>{trans("になりますが、", languageMode)}<span className="font-black text-rose-300">{trans("ターン終了時に20ダメージ", languageMode)}</span>{trans("を受けます。", languageMode)}</p>
                                    <p>{trans("変身で追加されるカードは、", languageMode)}<span className="font-black text-amber-200">{trans("魔晶100Gごとに効果+10%", languageMode)}</span>、<span className="font-black text-sky-200">{trans("山札10枚ごとに効果+10%", languageMode)}</span>{trans("強化されます。", languageMode)}</p>
                                </>
                            )}
                            <div className="magic-transform-tutorial-actions flex items-center justify-between gap-3 pt-2">
                                <div />
                                <button
                                    data-gamepad-initial-choice
                                    onClick={closeMagicTransformationTutorial}
                                    className="magic-transform-tutorial-button shrink-0 rounded-lg bg-fuchsia-500 px-4 py-2 text-sm font-black text-white shadow-lg hover:bg-fuchsia-400"
                                >
                                    {languageMode === 'ENGLISH' ? 'Got it' : trans('わかった', languageMode)}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {showParryTutorial && (
                <div data-gamepad-modal data-gamepad-initial-scope="parry-tutorial" className="app-modal-overlay fixed inset-0 z-[210] flex items-center justify-center bg-black/75 p-4 animate-in fade-in duration-200">
                    <div className="app-modal-panel app-battle-info-modal w-full max-w-md rounded-lg border-2 border-cyan-300 bg-slate-950 p-4 shadow-[0_0_32px_rgba(34,211,238,0.55)]">
                        <div className="mb-3 flex items-center gap-2 text-cyan-200 font-black">
                            <Mic size={22} className="text-cyan-300" />
                            {trans("応答パリィ", languageMode)}
                        </div>
                        <p className="mb-3 text-sm leading-relaxed text-slate-100">
                            {trans("放送委員は、敵の攻撃にあわせて", languageMode)}<span className="text-cyan-300 font-bold">{trans("応答!", languageMode)}</span>{trans("を押すとダメージを受けずに音波を跳ね返せます。", languageMode)}
                        </p>
                        <p className="mb-4 text-xs leading-relaxed text-slate-300">
                            {trans("ゲージがなくなる前に押しましょう。出てすぐ押せると", languageMode)}<span className="text-yellow-300 font-bold">{trans("ベストアンサー", languageMode)}</span>{trans("になり、反射ダメージが強くなります。", languageMode)}
                        </p>
                        <button
                            data-gamepad-initial-choice
                            onClick={onCloseParryTutorial}
                            className="w-full rounded border-2 border-cyan-100 bg-cyan-600 px-4 py-2 text-sm font-black text-white shadow-[2px_2px_0_rgba(0,0,0,1)] transition hover:bg-cyan-500 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
                        >
                            {trans("わかった、応答する！", languageMode)}
                        </button>
                    </div>
                </div>
            )}

            {showFriendshipComboTutorial && (
                <div data-gamepad-modal data-gamepad-initial-scope="friendship-tutorial" className="app-modal-overlay fixed inset-0 z-[210] flex items-center justify-center bg-black/75 p-4 animate-in fade-in duration-200">
                    <div className="app-modal-panel app-battle-info-modal w-full max-w-lg rounded-lg border-2 border-indigo-300 bg-slate-950 p-4 shadow-[0_0_32px_rgba(129,140,248,0.55)]">
                        <div className="mb-3 flex items-center gap-2 text-indigo-100 font-black">
                            <Users size={22} className="text-indigo-300" />
                            {trans("友情コンボ", languageMode)}
                        </div>
                        <p className="mb-3 text-sm leading-relaxed text-slate-100">
                            {trans("パートナーがいる戦闘で友情コンボをONにすると、手札から同じ種類のカードを2枚選べます。2枚目を選んだ瞬間、", languageMode)}<span className="font-bold text-yellow-300">{trans("友情コンボ", languageMode)}</span>{trans("が自動発動し、2枚を合成した強力なカードとして使用されます。", languageMode)}
                        </p>
                        <div className="mb-4 rounded border border-indigo-400/40 bg-indigo-950/35 p-3 text-xs leading-relaxed text-indigo-50">
                            {trans("発動条件: パートナーが生存中 / 2枚のカード種別が同じ / 召喚カード以外。消費エナジーは2枚の合計ではなく、2枚のうち高い方のコストです。", languageMode)}
                        </div>
                        <p className="mb-4 text-xs leading-relaxed text-slate-300">
                            {trans("友情コンボがONの間も、1枚目を選んだ後に手札を左右に動かして2枚目を選べます。通常どおり1枚ずつ使う場合は、友情コンボボタン右側の切替をOFFにしてください。", languageMode)}
                        </p>
                        <button
                            data-gamepad-initial-choice
                            onClick={() => {
                                setShowFriendshipComboTutorial(false);
                                audioService.playBattleSound('select');
                            }}
                            className="w-full rounded border-2 border-indigo-100 bg-indigo-600 px-4 py-2 text-sm font-black text-white shadow-[2px_2px_0_rgba(0,0,0,1)] transition hover:bg-indigo-500 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
                        >
                            {trans("わかった", languageMode)}
                        </button>
                    </div>
                </div>
            )}

            {showExhaustCardHint && (
                <div data-gamepad-modal data-gamepad-initial-scope="exhaust-card-tutorial" className="app-modal-overlay fixed inset-0 z-[210] flex items-end justify-center bg-black/35 p-4 pb-28 md:items-center md:pb-4 animate-in fade-in duration-200">
                    <div className="app-modal-panel app-battle-info-modal w-full max-w-md rounded-xl border-2 border-fuchsia-400 bg-slate-900/95 p-4 text-white shadow-[0_0_24px_rgba(217,70,239,0.45)]">
                        <div className="mb-2 flex items-center gap-2 text-fuchsia-200">
                            <Sparkles size={20} className="fill-current" />
                            <h3 className="text-lg font-black">{trans("廃棄カード", languageMode)}</h3>
                        </div>
                        <p className="mb-4 text-sm leading-relaxed text-slate-100">
                            {trans("「廃棄」と書かれたカードは、使うとその戦闘中は山札や捨て札に戻りません。強力な効果が多いので、使いどころを選びましょう。", languageMode)}
                        </p>
                        <div className="flex justify-end">
                            <button
                                data-gamepad-initial-choice
                                onClick={() => {
                                    setShowExhaustCardHint(false);
                                    audioService.playBattleSound('select');
                                }}
                                className="rounded bg-fuchsia-600 px-4 py-2 text-sm font-bold text-white hover:bg-fuchsia-500"
                            >
                                {trans("わかった", languageMode)}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {showRetainCardHint && (
                <div
                    data-gamepad-modal
                    data-gamepad-navigation-root
                    data-gamepad-initial-scope="retain-card-tutorial"
                    className="app-modal-overlay fixed inset-0 z-[210] flex items-center justify-center bg-black/75 p-4 animate-in fade-in duration-200"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="retain-card-tutorial-title"
                >
                    <div className="app-modal-panel app-battle-info-modal w-full max-w-md rounded-xl border-2 border-cyan-300 bg-slate-950 p-4 text-white shadow-[0_0_28px_rgba(34,211,238,0.45)]">
                        <div className="mb-3 flex items-center gap-2 text-cyan-100">
                            <Bookmark size={20} className="text-cyan-300" />
                            <h3 id="retain-card-tutorial-title" className="text-lg font-black">{trans("保留効果", languageMode)}</h3>
                        </div>
                        <p className="mb-3 text-sm leading-relaxed text-slate-100">
                            {trans("「保留」されたカードは、ターン終了時に捨て札へ送られず、次のターンへ持ち越されます。", languageMode)}
                        </p>
                        <div className="mb-4 rounded border border-cyan-400/40 bg-cyan-950/45 p-3 text-xs leading-relaxed text-cyan-50">
                            {trans("保留中も、通常どおり使用できます。カード上部の「保留」表示が目印です。", languageMode)}
                        </div>
                        <button
                            type="button"
                            data-gamepad-back
                            data-gamepad-initial-choice
                            onClick={closeRetainCardHint}
                            className="w-full rounded border-2 border-cyan-100 bg-cyan-600 px-4 py-2 text-sm font-black text-white shadow-[2px_2px_0_rgba(0,0,0,1)] transition hover:bg-cyan-500 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
                        >
                            {trans("わかった", languageMode)}
                        </button>
                    </div>
                </div>
            )}

            {/* 1. Top Bar: Narrative & Logs */}
            <div className="battle-top-log-bar shrink-0 bg-black border-b-2 border-gray-700 p-2 z-30 relative min-h-[4rem] flex flex-col justify-center shadow-md">
                <div className="battle-flavor-log flex flex-col w-full pr-24 overflow-hidden">
                    <div className="battle-mobile-flavor-line hidden text-xs text-green-400 truncate leading-snug font-bold shadow-black drop-shadow-md">
                        <span className="animate-pulse mr-2">&gt;&gt;</span> {latestLogs.length > 0 ? renderBattleLog(latestLogs[0]) : trans(narrative, languageMode)}
                    </div>
                    <div className="battle-narrative-line text-xs text-green-400 truncate leading-snug mb-0.5 font-bold shadow-black drop-shadow-md">
                        <span className="animate-pulse mr-2">&gt;&gt;</span> {trans(narrative, languageMode)}
                    </div>
                    {latestLogs.length > 0 ? (
                        <>
                            <div className="battle-latest-log text-[10px] text-gray-200 truncate leading-snug">
                                {renderBattleLog(latestLogs[0])}
                            </div>
                            {latestLogs.length > 1 && (
                                <div className="battle-older-log text-[10px] text-gray-500 truncate leading-snug">
                                    {renderBattleLog(latestLogs[1])}
                                </div>
                            )}
                        </>
                    ) : (
                        <div className="battle-empty-log text-[10px] text-gray-600 italic leading-snug">...</div>
                    )}
                </div>

                <div className="battle-top-controls absolute top-2 right-2 flex flex-col items-end gap-1">
                    <div className="text-yellow-400 text-[10px] font-bold bg-gray-900/80 px-2 py-0.5 rounded border border-yellow-700 shadow-sm">
                        {trans(turnLog, languageMode)}
                    </div>
                    {coopTurnQueue.length > 0 && (
                        <div className="max-w-[46vw] sm:max-w-[52vw] rounded border border-emerald-500/40 bg-gray-950/85 px-1.5 py-1 sm:px-2 sm:py-1 shadow-sm">
                            <div className="mb-1 text-[8px] sm:text-[9px] font-bold uppercase tracking-[0.12em] sm:tracking-[0.2em] text-emerald-200">Coop Order</div>
                            <div className="flex flex-wrap justify-end gap-0.5 sm:gap-1">
                                {coopTurnQueue.map((slot) => (
                                    <div
                                        key={slot.id}
                                        className={`flex items-center gap-0.5 sm:gap-1 rounded border px-1 py-0.5 sm:px-1.5 text-[8px] sm:text-[9px] font-bold ${slot.type === 'SELF'
                                                ? 'border-yellow-400 bg-yellow-900/50 text-yellow-100'
                                                : slot.type === 'ALLY'
                                                    ? 'border-emerald-400 bg-emerald-900/40 text-emerald-100'
                                                    : 'border-red-400 bg-red-950/40 text-red-100'
                                            }`}
                                    >
                                        {slot.type === 'SELF' ? <Zap size={9} /> : slot.type === 'ALLY' ? <Users size={9} /> : <Skull size={9} />}
                                        <span className="max-w-[56px] sm:max-w-[96px] truncate">{slot.label}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                    <div className="flex items-center gap-1">
                        {onOpenSettings && (
                            <button
                                data-gamepad-zone="battle-top"
                                data-gamepad-order={0}
                                onClick={onOpenSettings}
                                className="flex items-center gap-1 px-2 py-1 rounded text-[10px] font-bold border transition-colors bg-black/50 border-gray-600 text-gray-400 hover:text-white hover:border-gray-400"
                                title={trans("セッティング", languageMode)}
                            >
                                <Settings size={10} /> SET
                            </button>
                        )}
                        <button
                            data-gamepad-zone="battle-top"
                            data-gamepad-order={1}
                            onClick={() => setShowLog(!showLog)}
                            className={`flex items-center gap-1 px-2 py-1 rounded text-[10px] font-bold border transition-colors ${showLog ? 'bg-gray-700 border-gray-500 text-white' : 'bg-black/50 border-gray-600 text-gray-400 hover:text-white hover:border-gray-400'}`}
                        >
                            <FileText size={10} /> LOG
                        </button>
                    </div>
                </div>
            </div>

            {/* 2. Battle Viewport */}
            <div ref={battleViewRef} className={`battle-view flex-1 min-h-0 relative overflow-y-auto custom-scrollbar flex flex-col justify-between p-2 gap-4 ${isDodomedesuBattle ? 'bg-[#160d19]' : 'bg-gray-800/50'}`}>
                {!isDodomedesuBattle && (
                    <>
                        <img
                            src={battleBackgroundScene.image}
                            alt=""
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-76"
                            loading="eager"
                            fetchPriority="high"
                            decoding="async"
                        />
                        <div className="pointer-events-none absolute inset-0 bg-slate-950/45" />
                    </>
                )}
                {isDodomedesuBattle && (
                    <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_38%,rgba(100,46,79,0.42),rgba(22,13,25,0.96)_68%)]" />
                )}

                {/* Parry UI Overlay (Bard Special) */}
                {parryState?.active && !parryState.success && (
                    <div className="absolute inset-0 z-[90] flex items-center justify-center pointer-events-none translate-y-14 md:translate-y-24">
                        <div className="absolute inset-x-8 top-1/2 h-px bg-cyan-300/50 shadow-[0_0_18px_rgba(34,211,238,0.9)] animate-pulse"></div>
                        <button
                            onClick={(e) => { e.stopPropagation(); onParry(); }}
                            className="relative bg-black/90 border-4 border-cyan-300 p-4 md:p-6 rounded-full shadow-[0_0_34px_rgba(34,211,238,0.8)] animate-bounce pointer-events-auto group transition-transform active:scale-90"
                        >
                            <span className="absolute inset-[-12px] rounded-full border-2 border-cyan-200/60 animate-ping"></span>
                            <div className="flex flex-col items-center">
                                <Mic size={44} className="text-cyan-300 mb-1 group-hover:scale-110" />
                                <span className="text-white font-black text-lg md:text-xl tracking-widest">
                                    {trans("応答!", languageMode)}
                                </span>
                                <span className="text-[10px] md:text-xs text-cyan-100 font-bold">
                                    {trans("音波をはねかえせ", languageMode)}
                                </span>
                                <div className="mt-2 w-20 h-1.5 bg-cyan-950 rounded-full overflow-hidden border border-cyan-700">
                                    <div
                                        className="h-full bg-gradient-to-r from-yellow-300 via-cyan-300 to-cyan-500"
                                        style={{ animation: `shrink ${parryState.windowMs || 650}ms linear forwards` }}
                                    />
                                </div>
                            </div>
                        </button>
                        <style>{`
                    @keyframes shrink {
                        from { width: 100%; }
                        to { width: 0%; }
                    }
                `}</style>
                    </div>
                )}

                {/* Codex Selection Modal */}
                {codexOptions && (
                    <div data-gamepad-modal data-gamepad-initial-scope="battle-secret-codex" className="app-modal-overlay app-battle-special-modal-overlay app-codex-selection-modal-overlay fixed inset-0 z-[230] flex items-center justify-center bg-black/80 p-4 animate-in fade-in duration-200">
                        <div className="app-modal-panel app-card-choice-modal app-codex-selection-modal w-full max-w-4xl rounded-xl border-2 border-yellow-400/80 bg-slate-950/96 p-4 text-center shadow-2xl">
                            <h3 className="text-2xl font-bold text-yellow-400 mb-2 drop-shadow-[0_0_10px_rgba(250,204,21,0.5)]">{trans("秘密の攻略本", languageMode)}</h3>
                            <p className="text-gray-300 mb-4 text-sm">{trans("手札に加えるカードを1枚選んでください", languageMode)}</p>
                            <div className="app-codex-selection-options flex flex-wrap justify-center gap-4 mb-4 overflow-y-auto">
                                {codexOptions.map((card, index) => (
                                    <div key={card.id} className="scale-100 hover:scale-105 transition-transform cursor-pointer">
                                        <Card card={card} onClick={() => onCodexSelect(card)} disabled={false} languageMode={languageMode} appearanceMode={player.appearanceMode} onInspect={onInspect} gamepadZone="battle-secret-codex-options" gamepadOrder={index} />
                                    </div>
                                ))}
                            </div>
                            <button
                                data-gamepad-back
                                data-gamepad-zone="battle-secret-codex-actions"
                                data-gamepad-order={0}
                                onClick={() => onCodexSelect(null)}
                                className="bg-gray-600 hover:bg-green-500 text-white px-8 py-2 rounded font-bold border border-gray-400"
                            >
                                {trans("スキップ", languageMode)}
                            </button>
                        </div>
                    </div>
                )}

                {/* Combat Log Overlay */}
                {showLog && (
                    <div
                        ref={logContainerRef}
                        className="absolute top-2 right-2 z-[45] w-64 max-h-48 bg-black/80 border border-gray-600 rounded p-2 text-xs text-gray-300 font-mono overflow-y-auto custom-scrollbar shadow-xl backdrop-blur-sm pointer-events-auto overscroll-contain"
                    >
                        <div className="sticky top-0 mb-1 flex w-full items-center justify-between border-b border-gray-700 bg-black/90 pb-1 font-bold text-gray-500">
                            <span className="flex-1 text-center">Battle Log</span>
                            <button
                                type="button"
                                onClick={() => setShowLog(false)}
                                className="ml-2 rounded border border-gray-600 bg-gray-900/90 p-0.5 text-gray-300 hover:border-gray-400 hover:text-white"
                                title={trans("バトルログを閉じる", languageMode)}
                            >
                                <X size={12} />
                            </button>
                        </div>
                        {combatLog.length === 0 ? (
                            <div className="text-center italic opacity-50">No actions yet</div>
                        ) : (
                            <div className="flex flex-col gap-1">
                                {combatLog.map((log, i) => (
                                    <div key={i} className="border-b border-gray-800 pb-0.5 last:border-0 leading-tight break-words">
                                        {renderBattleLog(log)}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* Combo Animation Overlay */}
                {isComboing && synthesizedCard && (
                    <div className="absolute inset-0 z-50 flex items-center justify-center pointer-events-none">
                        <div className="bg-black/90 border-4 border-yellow-400 p-8 rounded-xl shadow-[0_0_50px_rgba(250,204,21,0.5)] animate-in zoom-in duration-300 flex flex-col items-center">
                            <Sparkles className="text-yellow-400 mb-4 animate-spin" size={48} />
                            <h2 className="text-3xl font-black text-yellow-100 mb-6 tracking-widest text-shadow-lg">{trans("友情コンボ！", languageMode)}</h2>
                            <div className="scale-125">
                                <Card card={synthesizedCard} onClick={() => { }} disabled={false} languageMode={languageMode} appearanceMode={player.appearanceMode} onInspect={onInspect} />
                            </div>
                        </div>
                    </div>
                )}

                {/* Selection Overlay */}
                {selectionState.active && (
                    <div className="battle-selection-notice absolute left-1/2 top-[34%] -translate-x-1/2 -translate-y-1/2 bg-black/80 z-40 text-center py-2 px-6 border-b-2 border-yellow-500 animate-pulse rounded shadow-xl pointer-events-auto flex flex-col items-center gap-2">
                        <span className="text-yellow-400 font-bold text-sm">
                            {selectionState.type === 'DISCARD' && `${trans("捨てる", languageMode)} (${selectionState.amount})`}
                            {selectionState.type === 'COPY' && `${trans("コピーするカードを選択してください", languageMode)} (${selectionState.amount})`}
                            {selectionState.type === 'EXHAUST' && `${trans("廃棄", languageMode)} (${selectionState.amount})`}
                        </span>
                        {selectionState.type !== 'DISCARD' && (
                            <button
                                onClick={onCancelSelection}
                                className="bg-red-900/80 hover:bg-red-700 text-white text-[10px] px-3 py-1 rounded border border-red-500 flex items-center gap-1 transition-colors"
                            >
                                <RotateCcw size={10} /> {trans("やめる", languageMode)}
                            </button>
                        )}
                    </div>
                )}

                {/* Card Inspection Modal */}
                {inspectedCard && (
                    <CardInspectionModal
                        card={inspectedCard}
                        languageMode={languageMode}
                        appearanceMode={player.appearanceMode}
                        onClose={() => {
                            setInspectedCard(null);
                            setFullscreenArtCard(null);
                        }}
                        onOpenArt={setFullscreenArtCard}
                    />
                )}
                {fullscreenArtCard && (
                    <FullscreenCardArtModal
                        card={fullscreenArtCard}
                        languageMode={languageMode}
                        appearanceMode={player.appearanceMode}
                        onClose={() => setFullscreenArtCard(null)}
                    />
                )}

                {/* Relic List Modal */}
                {showRelicList && (
                    <div className="app-modal-overlay fixed inset-0 z-[100] bg-black/90 flex items-center justify-center p-4 animate-in fade-in duration-200" onClick={() => setShowRelicList(false)}>
                        <div className="app-modal-panel app-relic-list-modal bg-gray-800 border-2 border-white rounded-lg p-4 w-full max-w-lg max-h-[80vh] flex flex-col shadow-2xl relative" onClick={(e) => e.stopPropagation()}>
                            <div className="flex justify-between items-center mb-4 border-b border-gray-600 pb-2">
                                <h3 className="text-xl font-bold text-yellow-400 flex items-center">
                                    <Gem className="mr-2" /> {trans("所持レリック一覧", languageMode)} ({player.relics.length})
                                </h3>
                                <button onClick={() => setShowRelicList(false)} className="text-gray-400 hover:text-white p-1">
                                    <X size={24} />
                                </button>
                            </div>
                            <div className="overflow-y-auto custom-scrollbar flex-grow space-y-2 pr-1">
                                {player.relics.length === 0 ? (
                                    <div className="text-center text-gray-500 py-8">{trans("レリックを持っていません", languageMode)}</div>
                                ) : (
                                    player.relics.map(r => {
                                        const counter = getRelicCounter(r.id);
                                        return (
                                            <div key={r.id} className="battle-relic-list-row bg-black/40 p-3 rounded border border-gray-600 flex items-start gap-3">
                                                <div className="battle-relic-list-icon bg-gray-700 p-1.5 rounded-full border border-yellow-600 shrink-0 relative h-10 w-10">
                                                    <RelicIcon id={r.id} alt={trans(r.name, languageMode)} />
                                                    {counter !== undefined && counter > 0 && (
                                                        <div className="absolute -top-2 -right-2 bg-red-600 text-white text-[10px] w-5 h-5 rounded-full flex items-center justify-center font-bold border border-white shadow-md">
                                                            {counter}
                                                        </div>
                                                    )}
                                                </div>
                                                <div className="battle-relic-list-copy">
                                                    <div className="battle-relic-list-name font-bold text-yellow-100 text-sm mb-1">{trans(r.name, languageMode)}</div>
                                                    <div className="battle-relic-list-description text-xs text-gray-400 leading-tight">{trans(r.description, languageMode)}</div>
                                                    {counter !== undefined && counter > 0 && (
                                                        <div className="battle-relic-list-counter text-[10px] text-blue-300 mt-1">
                                                            Counter: {counter}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })
                                )}
                            </div>
                            <button
                                onClick={() => setShowRelicList(false)}
                                className="mt-4 bg-gray-700 hover:bg-gray-600 text-white py-2 rounded text-sm font-bold border border-gray-500"
                            >
                                {trans("閉じる", languageMode)}
                            </button>
                        </div>
                    </div>
                )}

                {/* Tooltip Modal Overlay */}
                {tooltip && (
                    <div
                        data-gamepad-modal
                        data-gamepad-initial-scope={`battle-info-${tooltip.title}`}
                        className="app-modal-overlay fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4"
                        onClick={() => setTooltip(null)}
                    >
                        <div className="app-modal-panel app-tooltip-modal bg-black border-2 border-white p-4 rounded max-w-xs shadow-2xl animate-in fade-in zoom-in duration-200" onClick={e => e.stopPropagation()}>
                            <h3 className="text-yellow-400 font-bold mb-2 text-lg border-b border-gray-600 pb-1">{trans(tooltip.title, languageMode)}</h3>
                            <p className="text-white text-sm whitespace-pre-wrap">{trans(tooltip.msg, languageMode)}</p>
                            <button
                                data-gamepad-back
                                data-gamepad-initial-choice
                                data-gamepad-zone="battle-info-actions"
                                data-gamepad-order={0}
                                onClick={() => setTooltip(null)}
                                className="mt-4 w-full bg-gray-700 hover:bg-gray-600 text-white text-xs py-2 rounded"
                            >
                                {trans("閉じる", languageMode)}
                            </button>
                        </div>
                    </div>
                )}

                {/* Potion Confirmation Modal */}
                {potionConfirmation && (
                    <div className="app-modal-overlay fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4" onClick={() => setPotionConfirmation(null)}>
                        <div className="app-modal-panel app-potion-confirm-modal bg-gray-900 border-2 border-white p-6 rounded shadow-2xl max-xs w-full text-center animate-in fade-in zoom-in duration-200" onClick={e => e.stopPropagation()}>
                            <div className="mb-4 flex justify-center">
                                <div className="w-16 h-16 bg-gray-800 rounded-full border-2 border-white flex items-center justify-center p-2">
                                    <PotionIcon id={potionConfirmation.templateId} alt={potionConfirmation.name} />
                                </div>
                            </div>
                            <h3 className="text-xl font-bold text-white mb-2">{trans(potionConfirmation.name, languageMode)}</h3>
                            <p className="text-gray-300 mb-6 text-sm whitespace-pre-wrap">{trans(potionConfirmation.description, languageMode)}</p>
                            <div className="flex gap-4 justify-center">
                                <button
                                    onClick={() => { onUsePotion(potionConfirmation); setPotionConfirmation(null); }}
                                    className="flex-1 bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded font-bold border border-white transition-colors"
                                >
                                    {trans("決定", languageMode)}
                                </button>
                                <button
                                    onClick={() => setPotionConfirmation(null)}
                                    className="flex-1 bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded border border-gray-500 transition-colors"
                                >
                                    {trans("やめる", languageMode)}
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Enemies + Player Area */}
                <div className={isTrueBossPhase2SpecialLayout ? "battle-actors relative min-h-[220px] md:min-h-[320px] pt-2 md:pt-4" : "battle-actors relative flex flex-col flex-1 min-h-0"}>

                    {isDodomedesuBattle && !isFinisherActive && (
                        <div className="pointer-events-none absolute bottom-0 left-1/2 top-0 z-0 aspect-square max-h-full max-w-full -translate-x-1/2 overflow-hidden rounded-lg border-2 border-violet-400/70 bg-black shadow-[0_0_28px_rgba(139,92,246,0.4)]">
                            <img
                                src={assetUrl('enemy-illustrations/ドドメデス.webp')}
                                alt={trans('ドドメデスとゲンゾー', languageMode)}
                                className={`absolute inset-0 h-full w-full object-contain object-center transition-opacity duration-700 ${isDodomedesuAlive && isGenzoAlive ? 'opacity-100' : 'opacity-0'}`}
                            />
                            <img
                                src={assetUrl('enemy-illustrations/ドドメデス-困惑.webp')}
                                    alt={trans('ゲンゾーを失い戸惑うドドメデス', languageMode)}
                                className={`absolute inset-0 h-full w-full object-contain object-center transition-opacity duration-700 ${isDodomedesuAlive && !isGenzoAlive ? 'opacity-100' : 'opacity-0'}`}
                            />
                            <img
                                src={assetUrl('enemy-illustrations/ゲンゾー-孤立.webp')}
                                    alt={trans('泡を吹くドドメデスを見て慌てるゲンゾー', languageMode)}
                                className={`absolute inset-0 h-full w-full object-contain object-center transition-opacity duration-700 ${!isDodomedesuAlive && isGenzoAlive ? 'opacity-100' : 'opacity-0'}`}
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/10" />
                        </div>
                    )}

                    {/* Enemies Area */}
                    <div className={isDodomedesuBattle
                        ? `battle-enemies-area absolute bottom-0 left-1/2 top-0 aspect-square max-h-full max-w-full -translate-x-1/2 flex items-end justify-center gap-3 pb-2 pt-0 ${isFinisherActive ? 'z-[280]' : 'z-10'}`
                        : isTrueBossPhase2SpecialLayout
                            ? `battle-enemies-area absolute right-2 md:left-1/2 md:-translate-x-1/2 bottom-0 flex justify-end md:justify-center items-end gap-2 min-h-0 shrink-0 ${isFinisherActive ? 'z-[280]' : 'z-10'}`
                            : `battle-enemies-area flex justify-center items-start pt-8 md:pt-14 gap-2 min-h-[180px] shrink-0 ${isFinisherActive ? 'z-[280]' : ''}`}>
                        {visualEnemies.map((enemy) => {
                            const enemyHpPercent = (enemy.currentHp / enemy.maxHp) * 100;
                            const isSelected = !isFinisherActive && (selectedEnemyId === enemy.id || (!selectedEnemyId && visualEnemies.length === 1));
                            const actionClass = getEnemyActionClass(enemy);
                            const themedEnemy = getThemedEnemyVariant(enemy, visualTheme);
                            const usesCrowdfundingBossName = enemy.enemyType === 'AZUKI'
                                || enemy.enemyType === 'DODOMEDESU'
                                || enemy.enemyType === 'GENZO';
                            const enemyName = trans(
                                usesCrowdfundingBossName ? enemy.name : (themedEnemy?.name ?? enemy.name),
                                languageMode
                            );
                            const enemyNameNeedsScroll = enemyName.length > 8;
                            const isTrueBossPhase2 = enemy.enemyType === 'THE_HEART' && enemy.phase === 2;
                            const isFinalBoss = enemy.enemyType === 'THE_HEART';
                            const hasExplicitIntentDetails = hasObservationNotes
                                || [EnemyIntentType.DISCARD_HAND, EnemyIntentType.CARD_TAX, EnemyIntentType.TYPE_LOCK].includes(enemy.nextIntent.type);
                            const humanoidEnemy = getThemedHumanoidEnemyVariant(enemy, visualTheme);
                            const useFinalBossLayout = isFinalBoss && !humanoidEnemy;
                            const endlessBossPresentation = getEndlessBossPresentation(enemy);
                            const enemySpriteSizeClass = humanoidEnemy
                                    ? 'w-40 h-40 md:w-48 md:h-48'
                                    : isFinalBoss
                                        ? ENEMY_ILLUSTRATION_SIZE_CLASS.battleFinalBoss
                                        : visualTheme === 'magic'
                                            ? 'w-32 h-32 md:w-40 md:h-40'
                                            : ENEMY_ILLUSTRATION_SIZE_CLASS.battleNormal;
                            const highSchoolEnemyAction: HighSchoolEnemyAction = actingEnemyId !== enemy.id
                                ? 'idle'
                                : ['ATTACK', 'ATTACK_DEBUFF', 'ATTACK_DEFEND', 'PIERCE_ATTACK'].includes(enemy.nextIntent.type)
                                    ? 'attack'
                                    : 'skill';
                            const isParryTarget = !!parryState?.active && parryState.enemyId === enemy.id;
                            const dodomedesuIntentPosition = isDodomedesuBattle
                                ? enemy.enemyType === 'DODOMEDESU'
                                    ? '!top-[25%] !left-[45%]'
                                    : enemy.enemyType === 'GENZO'
                                        ? '!top-[3%] !left-[-5%]'
                                        : ''
                                : '';
                            const enemySvgAliases = isTrueBossPhase2
                                ? ['THE_HEART_PHASE2', '真ボス2形態目', '真ボス_2', '真ボス第二形態', `${enemy.enemyType}_2`]
                                : [];

                            return (
                                <div
                                    key={enemy.id}
                                    data-gamepad-zone="battle-enemies"
                                    data-gamepad-order={visualEnemies.indexOf(enemy)}
                                    data-gamepad-up-zone={!hideEnemyIntents ? 'battle-enemy-intents' : undefined}
                                    role="button"
                                    tabIndex={!isFinisherActive && coopCanAct ? 0 : -1}
                                    onClick={() => {
                                        if (!isFinisherActive && coopCanAct) onSelectEnemy(enemy.id);
                                    }}
                                    onKeyDown={(event) => {
                                        if (event.key !== 'Enter' && event.key !== ' ') return;
                                        event.preventDefault();
                                        if (!isFinisherActive && coopCanAct) onSelectEnemy(enemy.id);
                                    }}
                                    className={`battle-enemy-unit ${humanoidEnemy ? 'battle-humanoid-enemy-unit' : ''} flex flex-col items-center z-10 transition-all duration-200 cursor-pointer relative ${isDodomedesuBattle ? 'h-full justify-end pb-1' : ''} ${useFinalBossLayout ? 'md:flex-row md:items-center md:gap-3' : ''} ${isSelected && !actionClass ? 'scale-105 z-20' : ''} ${!isSelected && !actionClass ? 'hover:scale-105' : ''} ${actionClass} ${tutorialStep === 2 ? 'ring-4 ring-red-500 ring-offset-4 ring-offset-transparent animate-pulse rounded-lg' : ''} ${isParryTarget ? 'ring-4 ring-cyan-300 ring-offset-4 ring-offset-slate-900 rounded-lg shadow-[0_0_30px_rgba(34,211,238,0.75)] z-[60]' : ''} ${isFinisherActive ? '!z-[300]' : ''}`}
                                >
                                    {isParryTarget && (
                                        <div className="absolute -inset-5 rounded-full border-2 border-cyan-300/70 animate-ping pointer-events-none"></div>
                                    )}
                                    {isTrueBossPhase2 && (
                                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-purple-900/20 blur-3xl rounded-full void-backglow pointer-events-none z-0"></div>
                                    )}

                                    {!isFinisherActive && (
                                        <div
                                            data-gamepad-zone={!hideEnemyIntents ? 'battle-enemy-intents' : undefined}
                                            data-gamepad-order={!hideEnemyIntents ? visualEnemies.indexOf(enemy) : undefined}
                                            data-gamepad-down-zone={!hideEnemyIntents ? 'battle-enemies' : undefined}
                                            role={!hideEnemyIntents ? 'button' : undefined}
                                            tabIndex={!hideEnemyIntents ? 0 : -1}
                                            aria-label={!hideEnemyIntents
                                                ? trans(hasExplicitIntentDetails ? `行動予告：${getIntentHoverText(enemy)}` : '敵の次の行動です。', languageMode)
                                                : undefined}
                                            className={`battle-enemy-intent absolute ${isTrueBossPhase2 ? '-top-1 md:-top-6' : '-top-6'} ${dodomedesuIntentPosition} left-1/2 -translate-x-1/2 z-30 transition-all duration-300 text-xs font-extrabold px-1.5 py-0.5 rounded border-2 animate-bounce whitespace-nowrap shadow-xl flex items-center justify-center min-w-[40px] ${hideEnemyIntents ? 'bg-slate-900 text-slate-100 border-slate-500' : enemy.nextIntent.type === 'PIERCE_ATTACK' ? 'bg-red-800 text-white border-yellow-400 scale-125 ring-2 ring-red-400 shadow-red-900/50' : 'bg-white text-black border-red-600'}`}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                showInfo(
                                                    hasExplicitIntentDetails && !hideEnemyIntents ? '行動予告' : '敵',
                                                    hasExplicitIntentDetails && !hideEnemyIntents ? getIntentHoverText(enemy) : '敵の次の行動です。'
                                                );
                                            }}
                                            onKeyDown={(event) => {
                                                if (hideEnemyIntents || (event.key !== 'Enter' && event.key !== ' ')) return;
                                                event.preventDefault();
                                                event.stopPropagation();
                                                showInfo(
                                                    hasExplicitIntentDetails ? '行動予告' : '敵',
                                                    hasExplicitIntentDetails ? getIntentHoverText(enemy) : '敵の次の行動です。'
                                                );
                                            }}
                                            title={hideEnemyIntents ? "???" : trans(getIntentHoverText(enemy), languageMode)}
                                        >
                                            {hideEnemyIntents ? (
                                                <span className="tracking-[0.25em]">???</span>
                                            ) : (
                                                <>
                                                    {(enemy.nextIntent.type === 'ATTACK' || enemy.nextIntent.type === 'ATTACK_DEBUFF' || enemy.nextIntent.type === 'ATTACK_DEFEND' || enemy.nextIntent.type === 'PIERCE_ATTACK') && (
                                                        <>
                                                            {enemy.nextIntent.type === 'PIERCE_ATTACK' ? (
                                                                <div className="relative flex items-center justify-center mr-1.5">
                                                                    <Triangle size={18} className="text-yellow-400 fill-yellow-400" />
                                                                    <span className="absolute text-[10px] font-black text-red-900 top-[3px]">!</span>
                                                                </div>
                                                            ) : (
                                                                <Skull size={12} className="mr-1 text-red-600" />
                                                            )}
                                                            <span className="inline-flex items-center">
                                                                {enemy.nextIntent.value}
                                                            </span>
                                                            {enemy.nextIntent.type === 'ATTACK_DEFEND' && (
                                                                <span className="inline-flex items-center ml-1.5 text-blue-600">
                                                                    <Shield size={11} className="mr-0.5" />
                                                                    {enemy.nextIntent.secondaryValue ?? enemy.nextIntent.value}
                                                                </span>
                                                            )}
                                                        </>
                                                    )}
                                                    {enemy.nextIntent.type === 'DEFEND' && (
                                                        <><Shield size={12} className="mr-1 text-blue-600" /> {enemy.nextIntent.value}</>
                                                    )}
                                                    {(enemy.nextIntent.type === 'BUFF' || enemy.nextIntent.type === 'DEBUFF' || enemy.nextIntent.type === 'SLEEP' || enemy.nextIntent.type === 'DISCARD_HAND' || enemy.nextIntent.type === 'CARD_TAX' || enemy.nextIntent.type === 'TYPE_LOCK') && (
                                                        <><Zap size={12} className="mr-1 text-yellow-500 fill-yellow-500" /> !</>
                                                    )}
                                                    {enemy.nextIntent.type === 'UNKNOWN' && <span className="text-gray-600">?</span>}
                                                    {hasObservationNotes && (
                                                        <Info size={10} className="ml-1 text-cyan-600" aria-hidden="true" />
                                                    )}
                                                </>
                                            )}
                                        </div>
                                    )}

                                    <div data-endless-boss-presentation={endlessBossPresentation} className={`battle-enemy-sprite ${humanoidEnemy ? 'battle-humanoid-enemy-sprite' : ''} ${useFinalBossLayout ? 'battle-final-boss-sprite' : ''} ${(enemy.enemyType === 'DODOMEDESU' || enemy.enemyType === 'GENZO') && isDodomedesuBattle ? 'invisible absolute' : ''} relative mb-1 transition-all duration-700 ${enemySpriteSizeClass}`}>
                                        {isFinisherActive ? (
                                            <div className="relative w-full h-full flex items-center justify-center">
                                                {!finisherBurst && (
                                                    <div className="w-full h-full animate-finisher-enemy-focus">
                                                        <EnemyIllustration
                                                            name={enemy.name}
                                                            altText={enemyName}
                                                            seed={`${enemy.id}-finisher-main`}
                                                            aliases={enemySvgAliases}
                                                            visualTheme={visualTheme}
                                                            appearanceMode={player.appearanceMode}
                                                            enemyType={enemy.enemyType}
                                                            endlessBossId={enemy.endlessBossId}
                                                            phase={enemy.phase}
                                                            action={highSchoolEnemyAction}
                                                            className="w-full h-full drop-shadow-[0_0_20px_rgba(255,255,255,0.5)] rotate-[6deg] scale-110"
                                                            size={24}
                                                        />
                                                    </div>
                                                )}
                                                {finisherBurst && (
                                                    <>
                                                        {[
                                                            { tx: '-110px', ty: '-85px', rot: -42 },
                                                            { tx: '110px', ty: '-85px', rot: 42 },
                                                            { tx: '-130px', ty: '5px', rot: -28 },
                                                            { tx: '130px', ty: '5px', rot: 28 },
                                                            { tx: '-80px', ty: '105px', rot: -33 },
                                                            { tx: '80px', ty: '105px', rot: 33 },
                                                        ].map((v, idx) => (
                                                            <div
                                                                key={`enemy-shatter-${enemy.id}-${idx}`}
                                                                className="absolute w-[42%] h-[42%] animate-finisher-enemy-shatter"
                                                                style={
                                                                    {
                                                                        '--tx': v.tx,
                                                                        '--ty': v.ty,
                                                                        '--rot': `${v.rot}deg`,
                                                                        animationDelay: `${idx * 22}ms`
                                                                    } as React.CSSProperties
                                                                }
                                                            >
                                                                <EnemyIllustration
                                                                    name={enemy.name}
                                                                    altText={enemyName}
                                                                    seed={`${enemy.id}-finisher-piece-${idx}`}
                                                                    aliases={enemySvgAliases}
                                                                    visualTheme={visualTheme}
                                                                    appearanceMode={player.appearanceMode}
                                                                    enemyType={enemy.enemyType}
                                                                    endlessBossId={enemy.endlessBossId}
                                                                    phase={enemy.phase}
                                                                    action={highSchoolEnemyAction}
                                                                    className="w-full h-full"
                                                                    size={16}
                                                                />
                                                            </div>
                                                        ))}
                                                        <div className="absolute w-16 h-16 md:w-24 md:h-24 rounded-full bg-orange-500/90 shadow-[0_0_60px_rgba(249,115,22,0.95)] animate-finisher-enemy-explosion"></div>
                                                        <div className="absolute w-24 h-24 md:w-36 md:h-36 rounded-full border-4 border-yellow-200/90 animate-finisher-enemy-shockwave"></div>
                                                    </>
                                                )}
                                            </div>
                                        ) : (
                                            rivalPlayer && enemy.enemyType === 'RPG_RIVAL' ? <img src={getThemedCharacterSpritePath(rivalVisualTheme || visualTheme, rivalPlayer.id, 'idle', rivalPlayer.imageData, !!rivalPlayer.magicTransformed, rivalPlayer.magicProtagonistId, rivalPlayer.magicProtagonistGender, rivalPlayer.appearanceMode)} alt={enemyName} className="w-full h-full object-contain drop-shadow-lg relative z-10" /> : <EnemyIllustration name={enemy.name} altText={enemyName} seed={enemy.id} aliases={enemySvgAliases} visualTheme={visualTheme} appearanceMode={player.appearanceMode} enemyType={enemy.enemyType} endlessBossId={enemy.endlessBossId} phase={enemy.phase} action={highSchoolEnemyAction} className="w-full h-full drop-shadow-lg relative z-10" />
                                        )}
                                        {!isFinisherActive && <FloatingTextOverlay data={enemy.floatingText} languageMode={languageMode} />}
                                        {!isFinisherActive && <VFXOverlay effects={activeEffects} targetId={enemy.id} />}
                                    </div>

                                    {!isFinisherActive && (
                                        <div className={`battle-enemy-stats ${useFinalBossLayout ? 'w-32 md:w-44 md:shrink-0 md:self-center' : 'w-24 md:w-28'} bg-black/90 border-2 px-1 py-0.5 text-white text-[9px] md:text-[10px] transition-all shadow-md rounded relative z-10 border-gray-600 ${useFinalBossLayout ? 'border-red-500 shadow-[0_0_14px_rgba(239,68,68,0.25)]' : ''}`}>
                                            {isSelected && (
                                                <div
                                                    aria-hidden="true"
                                                    className="pointer-events-none absolute -left-1 -top-2 text-base font-black leading-none text-yellow-300 drop-shadow-[0_0_6px_rgba(250,204,21,0.9)]"
                                                >
                                                    ▼
                                                </div>
                                            )}
                                            <div className="flex items-center justify-between mb-0.5 h-4 w-full overflow-hidden">
                                                <div className="flex-1 min-w-0 overflow-hidden relative h-full">
                                                    {enemyNameNeedsScroll ? (
                                                        <div className="flex w-max animate-marquee-scroll text-red-200 font-bold">
                                                            <span className="pr-4">{enemyName}</span>
                                                            <span className="pr-4">{enemyName}</span>
                                                        </div>
                                                    ) : (
                                                        <div className={`${isTrueBossPhase2 ? 'text-purple-400' : 'text-red-200'} font-bold truncate`}>{enemyName}</div>
                                                    )}
                                                </div>
                                                {enemy.block > 0 && <span className="text-blue-300 flex items-center bg-blue-900/80 px-1 rounded text-[8px] font-bold ml-1 shrink-0" onClick={(e) => { e.stopPropagation(); showInfo(trans("ブロック", languageMode), trans("次のターン開始時までダメージを防ぐ。", languageMode)); }}><Shield size={8} className="mr-0.5" /> {enemy.block}</span>}
                                            </div>

                                            <div className="relative w-full h-3 bg-gray-800 rounded-full overflow-hidden border border-gray-600 mb-0.5" onClick={(e) => { e.stopPropagation(); showInfo("HP", `現在: ${enemy.currentHp} / 最大: ${enemy.maxHp}`); }}>
                                                <div className={`h-full ${isTrueBossPhase2 ? 'bg-gradient-to-r from-purple-800 to-red-600' : 'bg-gradient-to-r from-red-600 to-red-500'} transition-all duration-500`} style={{ width: `${enemyHpPercent}%` }}></div>
                                                <div className="absolute inset-0 flex items-center justify-center text-[8px] font-bold text-white shadow-black drop-shadow-[0_1px_1px_rgba(0,0,0,0.8)] leading-none">
                                                    {enemy.currentHp}/{enemy.maxHp}
                                                </div>
                                            </div>

                                            <div className="flex flex-wrap gap-0.5 justify-center min-h-[14px]">
                                                {enemy.vulnerable > 0 && (
                                                    <div className="flex items-center bg-pink-900/80 rounded px-0.5 border border-pink-500/50 cursor-pointer" onClick={(e) => { e.stopPropagation(); showInfo(trans("びくびく", languageMode), trans("攻撃から受けるダメージが50%増加。", languageMode)); }}>
                                                        <AlertCircle size={8} className="text-pink-300" /> <span className="text-[8px] ml-0.5 font-bold">{enemy.vulnerable}</span>
                                                    </div>
                                                )}
                                                {enemy.weak > 0 && (
                                                    <div className="flex items-center bg-gray-700/80 rounded px-0.5 border border-gray-500/50 cursor-pointer" onClick={(e) => { e.stopPropagation(); showInfo(trans("へろへろ", languageMode), trans("攻撃で与えるダメージが25%減少。", languageMode)); }}>
                                                        <TrendingDown size={8} className="text-gray-300" /> <span className="text-[8px] ml-0.5 font-bold">{enemy.weak}</span>
                                                    </div>
                                                )}
                                                {enemy.poison > 0 && (
                                                    <div className="flex items-center bg-green-900/80 rounded px-0.5 border border-green-500/50 cursor-pointer" onClick={(e) => { e.stopPropagation(); showInfo(trans("ドクドク", languageMode), trans("ターン終了時にHPダメージを受け、数値が1減る。", languageMode)); }}>
                                                        <Droplets size={8} className="text-green-300" /> <span className="text-[8px] ml-0.5 font-bold">{enemy.poison}</span>
                                                    </div>
                                                )}
                                                {enemy.artifact > 0 && (
                                                    <div className="flex items-center bg-yellow-900/80 rounded px-0.5 border border-yellow-500/50 cursor-pointer" onClick={(e) => { e.stopPropagation(); showInfo(trans("キラキラ", languageMode), trans("次に受けるデバフを1回ふせぐ。", languageMode)); }}>
                                                        <Hexagon size={8} className="text-yellow-200" /> <span className="text-[8px] ml-0.5 font-bold">{enemy.artifact}</span>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>

                    {/* Player Area */}
                    <div ref={playerAreaRef} className={isTrueBossPhase2SpecialLayout ? "battle-player-area relative z-20 flex items-end pl-2 pb-2 shrink-0" : "battle-player-area flex items-end pl-2 pb-2 shrink-0 mt-auto"}>
          <div ref={playerGroupRef} className={isTrueBossPhase2SpecialLayout ? "battle-player-group flex flex-col items-start md:flex-row md:items-end relative max-w-[48vw] md:max-w-none" : "battle-player-group flex items-end relative"}>

                            <div ref={playerSpriteRef} className={`battle-player-sprite order-1 ${visualTheme !== 'elementary' ? 'w-40 h-40 md:w-48 md:h-48' : 'w-20 h-20 md:w-24 md:h-24'} relative transition-all duration-150 ease-out ${isTrueBossPhase2SpecialLayout ? 'mr-0 md:mr-2 mb-1 md:mb-0' : 'mr-2'} ${heroActionClass} ${selectedSupportCard ? 'ring-2 ring-emerald-300 rounded-lg cursor-pointer' : ''}`} onClick={() => {
                                if (selectedSupportCard && onUseCoopSupport) {
                                    onUseCoopSupport(selectedSupportCard);
                                    setSelectedSupportCard(null);
                                    setCoopSupportHudOpen(false);
                                    return;
                                }
                                showInfo(trans("自分", languageMode), trans("あなたのキャラクター。\nHPが0になるとゲームオーバー。", languageMode));
                            }}>
                                {visualTheme === 'high-school' && !mobileActiveFamiliar && (player.familiars || []).length > 0 && (
                                    <div className="pointer-events-none absolute left-[-56px] right-[-56px] top-[-104px] bottom-[-4px] z-0 md:left-[-72px] md:right-[-72px] md:top-[-120px] overflow-visible">
                                        {(player.familiars || []).slice(-10).map((familiar, index) => {
                                            const active = familiar.actionPulse && Date.now() - familiar.actionPulse < 900;
                                            const src = assetUrl(`sprites/high-school/${active ? 'familiars-action' : 'familiars'}/${familiar.imageIndex}.webp`);
                                            const positions = [
                                                { left: '4%', bottom: '2%', zIndex: 0 },
                                                { left: '58%', bottom: '4%', zIndex: 18 },
                                                { left: '16%', bottom: '36%', zIndex: 0 },
                                                { left: '52%', bottom: '38%', zIndex: 0 },
                                                { left: '32%', bottom: '-4%', zIndex: 18 },
                                                { left: '0%', bottom: '22%', zIndex: 0 },
                                                { left: '68%', bottom: '24%', zIndex: 0 },
                                                { left: '10%', bottom: '64%', zIndex: 0 },
                                                { left: '60%', bottom: '66%', zIndex: 0 },
                                                { left: '34%', bottom: '74%', zIndex: 0 },
                                            ];
                                            const pos = positions[index % positions.length];
                                            return (
                                                <img
                                                    key={familiar.instanceId}
                                                    src={src}
                                                    alt={familiar.name}
                                                    role="button"
                                                    tabIndex={0}
                                                    title={familiar.name}
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        showFamiliarInfo(familiar);
                                                    }}
                                                    onKeyDown={(e) => {
                                                        if (e.key !== 'Enter' && e.key !== ' ') return;
                                                        e.preventDefault();
                                                        e.stopPropagation();
                                                        showFamiliarInfo(familiar);
                                                    }}
                                                    className={`pointer-events-auto absolute h-28 w-24 cursor-pointer object-contain drop-shadow-[0_0_10px_rgba(217,70,239,0.9)] md:h-36 md:w-28 ${active ? 'animate-pulse' : ''}`}
                                                    style={{
                                                        left: `clamp(0px, ${pos.left}, calc(100% - 6rem))`,
                                                        bottom: `clamp(0px, ${pos.bottom}, calc(100% - 7rem))`,
                                                        zIndex: pos.zIndex,
                                                        transform: `scale(${active ? 1.08 : 1})`,
                                                        transformOrigin: 'center bottom'
                                                    }}
                                                />
                                            );
                                        })}
                                    </div>
                                )}
                                {hasMagicTransformationEffect && !mobileActiveFamiliar && (
                                    <div className="pointer-events-none absolute -inset-x-28 -top-32 bottom-[-2rem] z-30 overflow-visible md:-inset-x-36 md:-top-40">
                                        <div
                                            className="magic-transformation-sheet-frame h-full w-full mix-blend-screen"
                                            style={{ backgroundImage: `url(${assetUrl('sprites/magic/effects/transformation-sheet.webp')})` }}
                                        />
                                    </div>
                                )}
                                {player.customHero && !mobileActiveFamiliar ? <CustomHeroSprite hero={player.customHero} action={shouldUseHeroAnimationSheet?heroAnimationAction:'idle'} className="relative z-10"/> : shouldRenderHeroAnimationSheet ? (
                                    <div
                                        key={`${displayedPlayerSpriteKey}-${heroAnimationSheetSource}`}
                                        role="img"
                                        aria-label={trans('主人公', languageMode)}
                                        className={`${heroAnimationSheetClassName} ${shouldAnchorVacationAnimation ? 'battle-hero-vacation-anchored-sprite-sheet' : ''} relative z-10 w-full h-full ${visualTheme === 'high-school' ? '-scale-x-100' : ''}`}
                                        style={{
                                            backgroundImage: `url(${heroAnimationSheetSource})`,
                                            '--battle-hero-animation-sheet-scale': heroAnimationAction === 'idle-special' ? specialIdleSpriteSheetScale : 1,
                                            '--battle-hero-animation-sheet-duration': heroAnimationSheetDuration,
                                            ...vacationAnimationAnchorStyle,
                                        } as React.CSSProperties}
                                    />
                                ) : shouldRenderIdleSpriteSheet ? (
                                    <div
                                        key={idleSpriteSheetSource}
                                        role="img"
                                        aria-label={trans('主人公', languageMode)}
                                        className={`battle-hero-idle-sprite-sheet ${shouldAnchorVacationAnimation ? 'battle-hero-vacation-anchored-sprite-sheet' : ''} relative z-10 w-full h-full ${visualTheme === 'high-school' ? '-scale-x-100' : ''}`}
                                        style={{
                                            backgroundImage: `url(${idleSpriteSheetSource})`,
                                            '--battle-hero-idle-sprite-scale': idleSpriteSheetScale,
                                            ...vacationAnimationAnchorStyle,
                                        } as React.CSSProperties}
                                    />
                                ) : (
                                    <img
                                        key={displayedPlayerSpriteKey}
                                        src={displayedPlayerSpriteSource}
                                        alt={mobileActiveFamiliar ? trans(mobileActiveFamiliar.name, languageMode) : trans('主人公', languageMode)}
                                        className={`relative z-10 w-full h-full transition-all duration-300 ease-out animate-in fade-in zoom-in-95 ${mobileActiveFamiliar ? `object-contain drop-shadow-[0_0_14px_rgba(217,70,239,0.95)] ${mobileFamiliarPresentation?.phase === 'action' ? 'animate-pulse' : ''}` : isMagicMalePlayerSprite ? 'magic-male-battle-sprite object-contain' : 'pixel-art'} ${visualTheme === 'high-school' && !mobileActiveFamiliar ? '-scale-x-100' : ''}`}
                                        style={mobileActiveFamiliar
                                            ? undefined
                                            : isMagicMalePlayerSprite
                                                ? { '--magic-male-sprite-scale': magicMalePlayerSpriteScale } as React.CSSProperties
                                                : { imageRendering: 'pixelated' }}
                                    />
                                )}
                                <FloatingTextOverlay data={player.floatingText} languageMode={languageMode} />
                                {(isCoopBattleView ? selfScopedEffects.length > 0 : shouldRenderPlayerScopedVfxOnSelf) && (
                                    <VFXOverlay effects={isCoopBattleView ? selfScopedEffects : activeEffects} targetId={isCoopBattleView && coopSelfPeerId ? coopSelfPeerId : "player"} />
                                )}
                            </div>

                            <div className={isTrueBossPhase2SpecialLayout ? "contents" : "battle-player-support-column order-2 flex min-w-0 flex-col items-start mb-2 md:contents"}>
                                {(player.partner && player.partner.currentHp > 0) || companions.length > 0 ? (
                                    <div className="battle-player-support-row flex max-w-[min(16rem,calc(100vw-11rem))] flex-wrap items-end gap-1 md:order-3 md:max-w-none md:flex-nowrap md:gap-2 mb-1 md:mb-2">
                                        {player.partner && player.partner.currentHp > 0 && (
                                            <div className={`battle-player-partner w-16 h-16 md:w-20 md:h-20 relative transition-all duration-150 ease-out ${isTrueBossPhase2SpecialLayout ? 'mr-0 md:mr-2 -ml-3 md:-ml-6 mb-1 md:mb-0' : 'mr-2 -ml-6'} z-0`} onClick={() => showInfo(trans(player.partner!.name, languageMode), trans("パートナー。\n倒れるとデッキが1枚しか使えなくなります。", languageMode))}>
                                                <img
                                                    src={player.partner.imageData}
                                                    alt="Partner"
                                                    className="w-full h-full pixel-art grayscale-[0.2]"
                                                    style={{ imageRendering: 'pixelated' }}
                                                />
                                                <FloatingTextOverlay data={player.partner.floatingText} languageMode={languageMode} offset="-top-2 -right-2" />

                                                <div className="absolute -bottom-2 left-0 w-full h-1 bg-gray-700 rounded-full border border-gray-500 overflow-hidden">
                                                    <div className="h-full bg-green-500 transition-all duration-500" style={{ width: `${(player.partner.currentHp / player.partner.maxHp) * 100}%` }}></div>
                                                </div>
                                            </div>
                                        )}

                                        {companions.length > 0 && (
                                            <div className={`battle-coop-companions flex max-w-[min(16rem,calc(100vw-11rem))] flex-wrap items-end gap-1 md:max-w-none md:flex-nowrap md:gap-2 ${player.partner && player.partner.currentHp > 0 ? 'ml-0' : 'ml-1'}`}>
                                                {companions.map((companion) => {
                                                    const hpPercent = Math.max(0, Math.min(100, (companion.currentHp / Math.max(1, companion.maxHp)) * 100));
                                                    const isDown = companion.currentHp <= 0;
                                                    const activeFamiliarDisplay = getActiveFamiliarDisplay(companion.familiarActionQueue);
                                                    const transformedMagicImageSrc = visualTheme === 'magic' && companion.magicTransformed
                                                        ? getThemedCharacterSpritePath(
                                                            'magic',
                                                            companion.characterId,
                                                            'idle',
                                                            companion.imageData,
                                                            true,
                                                            companion.magicProtagonistId,
                                                            companion.magicProtagonistGender,
                                                            companion.appearanceMode,
                                                        )
                                                        : null;
                                                    const companionImageSrc = activeFamiliarDisplay?.src || transformedMagicImageSrc || companion.imageData;
                                                    const isMagicTransformedCompanion = Boolean(transformedMagicImageSrc && !activeFamiliarDisplay);
                                                    return (
                                                        <div
                                                            key={companion.id}
                                                            className={`w-14 md:w-16 shrink-0 ${selectedSupportCard ? 'cursor-pointer' : ''}`}
                                                            onClick={() => {
                                                                if (selectedSupportCard && onUseCoopSupport) {
                                                                    onUseCoopSupport(selectedSupportCard, companion.id);
                                                                    setSelectedSupportCard(null);
                                                                    setCoopSupportHudOpen(false);
                                                                    return;
                                                                }
                                                                showInfo(companion.name, trans("協力モードの同行プレイヤー。HPのみを表示します。", languageMode));
                                                            }}
                                                        >
                                                            <div className={`w-14 h-14 md:w-16 md:h-16 relative rounded-lg border border-white/10 bg-black/35 overflow-hidden ${isDown ? 'grayscale opacity-55' : ''} ${selectedSupportCard ? 'ring-2 ring-emerald-300/80' : ''}`}>
                                                                <img
                                                                    key={activeFamiliarDisplay ? `${activeFamiliarDisplay.familiar.instanceId}-${activeFamiliarDisplay.familiar.actionPulse}` : companion.id}
                                                                    src={companionImageSrc}
                                                                    alt={activeFamiliarDisplay?.familiar.name || companion.name}
                                                                    className={`w-full h-full transition-all duration-300 ease-out animate-in fade-in zoom-in-95 ${activeFamiliarDisplay ? 'object-contain drop-shadow-[0_0_12px_rgba(217,70,239,0.95)] animate-pulse' : isMagicTransformedCompanion ? 'object-contain -scale-x-100 drop-shadow-[0_0_12px_rgba(217,70,239,0.75)]' : `pixel-art ${visualTheme !== 'elementary' ? '-scale-x-100' : ''}`}`}
                                                                    style={activeFamiliarDisplay || isMagicTransformedCompanion ? undefined : { imageRendering: 'pixelated' }}
                                                                />
                                                                <FloatingTextOverlay data={companion.floatingText} languageMode={languageMode} offset="-top-2 -right-1" />
                                                                <VFXOverlay effects={getPlayerScopedEffectsForPeer(companion.id)} targetId={companion.id} />
                                                            </div>
                                                            <div className="mt-1 h-1.5 bg-gray-700 rounded-full border border-gray-500 overflow-hidden">
                                                                <div className={`h-full transition-all duration-500 ${isDown ? 'bg-gray-500' : 'bg-green-500'}`} style={{ width: `${hpPercent}%` }}></div>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </div>
                                ) : null}

                            <div className={`battle-player-stats order-2 bg-black/80 border-2 border-white p-1 text-white text-xs ${isTrueBossPhase2SpecialLayout ? 'w-28 md:w-40' : 'w-36 md:w-40'} mb-0 md:mb-2 shadow-lg rounded z-20 ${tutorialStep === 1 ? 'ring-4 ring-green-500 ring-offset-4 ring-offset-transparent animate-pulse' : ''}`}>
                                <div className="flex items-center justify-between mb-1">
                                    <span className="text-red-400 flex items-center font-bold" onClick={() => showInfo("HP", trans("ヒットポイント。0になると死亡する。", languageMode))}><Heart size={12} className="mr-1" /> {player.currentHp}/{player.maxHp}</span>
                                    <span className="text-blue-400 flex items-center font-bold" onClick={() => showInfo(trans("ブロック", languageMode), trans("次のターン開始時までダメージを防ぐ。", languageMode))}><Shield size={12} className="mr-1" /> {player.block}</span>
                                </div>
                                <div className="w-full h-1.5 bg-gray-700 rounded-full border border-gray-500 overflow-hidden mb-1">
                                    <div className="h-full bg-green-500 transition-all duration-500" style={{ width: `${playerHpPercent}%` }}></div>
                                </div>

                                <div
                                    data-gamepad-zone="battle-items"
                                    data-gamepad-order={0}
                                    data-gamepad-shortcut="LB"
                                    data-gamepad-controller-items
                                    aria-keyshortcuts="LB"
                                    role="button"
                                    tabIndex={0}
                                    className="flex items-center justify-between border-t border-gray-700 pt-1"
                                    onClick={(event) => {
                                        if (event.detail === 0) setControllerItemsOpen(true);
                                        else setShowRelicList(true);
                                    }}
                                    onKeyDown={(event) => {
                                        if (event.key !== 'Enter' && event.key !== ' ') return;
                                        event.preventDefault();
                                        setControllerItemsOpen(true);
                                    }}
                                >
                                    <div className="flex -space-x-1 overflow-hidden w-20 cursor-pointer hover:bg-white/10 rounded px-1 transition-colors">
                                        {displayedRelics.slice(0, 5).map(r => {
                                            const counter = getRelicCounter(r.id);
                                            return (
                                                <div key={r.id} className="w-4 h-4 md:w-5 md:h-5 bg-gray-700 rounded-full border border-yellow-600 flex items-center justify-center shrink-0 relative group p-0.5">
                                                    <RelicIcon id={r.id} alt={trans(r.name, languageMode)} />
                                                    {counter !== undefined && counter > 0 && (
                                                        <div className="absolute -top-2 -right-2 bg-red-600 text-white text-[9px] w-4 h-4 rounded-full flex items-center justify-center font-bold border border-white shadow-md z-10 pointer-events-none scale-125">
                                                            {counter}
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })}
                                        {player.relics.length > 5 && (
                                            <div className="w-4 h-4 md:w-5 md:h-5 bg-gray-800 rounded-full border border-gray-500 flex items-center justify-center shrink-0 text-[8px] font-bold text-white z-10">
                                                +{player.relics.length - 5}
                                            </div>
                                        )}
                                        {player.relics.length === 0 && <span className="text-[9px] text-gray-500">{trans("もちものなし", languageMode)}</span>}
                                    </div>

                                    <div className="flex gap-0.5">
                                        {player.potions.map((p, index) => (
                                            <button
                                                type="button"
                                                data-gamepad-zone="battle-items"
                                                data-gamepad-order={index + 1}
                                                key={p.id}
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    if (!actingEnemyId && !selectionState.active && coopCanAct) {
                                                        setPotionConfirmation(p);
                                                    }
                                                }}
                                                disabled={!canUseControllerBattleItems}
                                                className="w-4 h-4 md:w-5 md:h-5 bg-gray-800 rounded border border-white flex items-center justify-center cursor-pointer hover:scale-110 disabled:cursor-not-allowed disabled:opacity-50"
                                            >
                                                <PotionIcon id={p.templateId} alt={p.name} />
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="flex flex-wrap gap-0.5 mt-1">
                                    {player.strength !== 0 && (
                                        <span
                                            className={`flex items-center ${player.strength > 0 ? 'text-red-400' : 'text-gray-400'} text-[9px] font-bold border border-gray-700 px-1 rounded bg-black cursor-pointer`}
                                            onClick={() => showInfo(trans("ムキムキ", languageMode), trans("攻撃カードのダメージを増加させる。", languageMode))}
                                        >
                                            <Sword size={8} className="mr-0.5" /> {player.strength}
                                        </span>
                                    )}
                                    {Object.entries(player.powers).map(([key, val]) => {
                                        if ((val as number) <= 0) return null;
                                        const def = POWER_DEFINITIONS[key] || { name: key, desc: "効果不明" };
                                        return (
                                            <span key={key} className="text-yellow-400 text-[8px] border border-yellow-600 px-0.5 rounded bg-black/50 cursor-pointer" onClick={() => showInfo(trans(def.name, languageMode), trans(def.desc, languageMode))}>
                                                {trans(def.name, languageMode)}:{val as number}
                                            </span>
                                        );
                                    })}
                                </div>
                            </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            <style>
                {`
                    @keyframes finisher-enemy-focus {
                        0% { transform: scale(0.7) rotate(-4deg); opacity: 0.2; }
                        35% { transform: scale(1.12) rotate(7deg); opacity: 1; }
                        100% { transform: scale(1.08) rotate(6deg); opacity: 1; }
                    }
                    @keyframes finisher-enemy-shatter {
                        0% { transform: translate(0,0) rotate(0deg) scale(1); opacity: 1; }
                        100% { transform: translate(var(--tx), var(--ty)) rotate(var(--rot)) scale(0.2); opacity: 0; }
                    }
                    @keyframes finisher-enemy-explosion {
                        0% { transform: scale(0.2); opacity: 1; }
                        70% { transform: scale(2.8); opacity: 0.9; }
                        100% { transform: scale(4.2); opacity: 0; }
                    }
                    @keyframes finisher-enemy-shockwave {
                        0% { transform: scale(0.15); opacity: 1; border-width: 8px; }
                        100% { transform: scale(3.8); opacity: 0; border-width: 1px; }
                    }
                    .animate-finisher-enemy-focus { animation: finisher-enemy-focus 0.62s cubic-bezier(.2,.8,.2,1) forwards; }
                    .animate-finisher-enemy-shatter { animation: finisher-enemy-shatter 0.58s cubic-bezier(.12,.84,.25,1) forwards; }
                    .animate-finisher-enemy-explosion { animation: finisher-enemy-explosion 0.85s ease-out forwards; }
                    .animate-finisher-enemy-shockwave { animation: finisher-enemy-shockwave 0.85s ease-out forwards; }
                `}
            </style>

            {controllerItemsOpen && (
                <div
                    data-gamepad-modal
                    data-gamepad-initial-scope={`battle-controller-items-${player.potions.length}-${coopSupportCards.length}-${raceTrickCards.length}`}
                    className="app-modal-overlay fixed inset-0 z-[950] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
                    onClick={() => setControllerItemsOpen(false)}
                >
                    <div className="app-modal-panel w-full max-w-2xl rounded-2xl border-2 border-cyan-300 bg-slate-950 p-4 text-white shadow-[0_0_36px_rgba(34,211,238,0.45)]" onClick={event => event.stopPropagation()}>
                        <div className="mb-4 flex items-center justify-between gap-3 border-b border-cyan-700/60 pb-3">
                            <div>
                                <div className="text-[10px] font-black uppercase tracking-[0.25em] text-cyan-300">Controller Shortcut</div>
                                <h3 className="text-xl font-black">{trans("使用するアイテムを選ぶ", languageMode)}</h3>
                            </div>
                            <button
                                data-gamepad-initial-choice={controllerInitialGroup === 'close' ? true : undefined}
                                onClick={() => setControllerItemsOpen(false)}
                                aria-label={trans("閉じる", languageMode)}
                                className="rounded-lg border border-slate-500 bg-slate-800 p-2 text-slate-200 hover:bg-slate-700"
                            >
                                <X size={20} />
                            </button>
                        </div>
                        <div className="max-h-[65vh] space-y-4 overflow-y-auto custom-scrollbar pr-1">
                            {player.potions.length > 0 && (
                                <section>
                                    <h4 className="mb-2 flex items-center gap-2 text-sm font-black text-amber-200"><FlaskConical size={16} />{trans("アイテム", languageMode)}</h4>
                                    <div className="grid gap-2 sm:grid-cols-2">
                                        {player.potions.map((potion, index) => (
                                            <button
                                                key={potion.id}
                                                data-gamepad-initial-choice={controllerInitialGroup === 'potion' && index === 0 ? true : undefined}
                                                onClick={() => {
                                                    setControllerItemsOpen(false);
                                                    setPotionConfirmation(potion);
                                                }}
                                                disabled={!!actingEnemyId || selectionState.active || !coopCanAct}
                                                className="flex items-center gap-3 rounded-xl border border-amber-400/50 bg-amber-950/35 p-3 text-left hover:bg-amber-900/50 disabled:opacity-40"
                                            >
                                                <span className="h-9 w-9 shrink-0 rounded-lg border border-amber-300/60 bg-black/40 p-1"><PotionIcon id={potion.templateId} alt={potion.name} /></span>
                                                <span className="font-black text-amber-50">{trans(potion.name, languageMode)}</span>
                                            </button>
                                        ))}
                                    </div>
                                </section>
                            )}
                            {coopSupportCards.length > 0 && onUseCoopSupport && (
                                <section>
                                    <h4 className="mb-2 flex items-center gap-2 text-sm font-black text-emerald-200"><Users size={16} />{trans("支援カード", languageMode)}</h4>
                                    <div className="grid gap-2 sm:grid-cols-2">
                                        {coopSupportCards.map((supportCard, index) => {
                                            const needsTarget = supportNeedsTarget(supportCard);
                                            return (
                                                <button
                                                    key={supportCard.id}
                                                    data-gamepad-initial-choice={controllerInitialGroup === 'support' && index === 0 ? true : undefined}
                                                    onClick={() => {
                                                        if (needsTarget) setSelectedSupportCard(supportCard);
                                                        else onUseCoopSupport(supportCard);
                                                        setControllerItemsOpen(false);
                                                    }}
                                                    disabled={!canUseControllerBattleItems}
                                                    className="rounded-xl border border-emerald-400/50 bg-emerald-950/35 p-3 text-left hover:bg-emerald-900/50 disabled:opacity-40"
                                                >
                                                    <span className="block font-black text-emerald-50">{trans(supportCard.name, languageMode)}</span>
                                                    <span className="mt-1 block text-xs text-emerald-100/75">{trans(supportCard.description, languageMode)}</span>
                                                    {needsTarget && <span className="mt-2 block text-[10px] font-bold text-yellow-200">{trans("次に対象を選択", languageMode)}</span>}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </section>
                            )}
                            {raceTrickCards.length > 0 && onUseRaceTrickCard && (
                                <section>
                                    <h4 className="mb-2 flex items-center gap-2 text-sm font-black text-fuchsia-200"><Flame size={16} />{trans("レース用カード", languageMode)}</h4>
                                    <div className="space-y-2">
                                        {raceTrickCards.map((card, cardIndex) => {
                                            const targets = card.effectId === 'WALLET_SWAP' ? raceTargets : [{ peerId: 'ALL', name: trans("全員", languageMode) }];
                                            return (
                                                <div key={card.id} className="rounded-xl border border-fuchsia-400/50 bg-fuchsia-950/30 p-3">
                                                    <div className="font-black text-fuchsia-50">{card.name}</div>
                                                    <div className="mb-2 mt-1 text-xs text-fuchsia-100/75">{card.description}</div>
                                                    <div className="flex flex-wrap gap-2">
                                                        {targets.map((target, targetIndex) => (
                                                            <button
                                                                key={`${card.id}-${target.peerId}`}
                                                                data-gamepad-initial-choice={controllerInitialGroup === 'race' && cardIndex === 0 && targetIndex === 0 ? true : undefined}
                                                                onClick={() => {
                                                                    onUseRaceTrickCard(card, target.peerId);
                                                                    setControllerItemsOpen(false);
                                                                }}
                                                                disabled={!canUseControllerBattleItems}
                                                                className="rounded-lg border border-fuchsia-300/60 bg-fuchsia-700/45 px-3 py-2 text-xs font-black hover:bg-fuchsia-600/65 disabled:opacity-40"
                                                            >
                                                                {target.peerId === 'ALL' ? trans("全員に使う", languageMode) : `${target.name} ${trans("に使う", languageMode)}`}
                                                            </button>
                                                        ))}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </section>
                            )}
                            {controllerInitialGroup === 'close' && (
                                <div className="rounded-xl border border-slate-700 bg-slate-900/70 p-5 text-center text-sm text-slate-400">
                                    {trans("現在使用できるアイテムはありません", languageMode)}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {coopSupportCards.length > 0 && onUseCoopSupport && (
                <div className={`absolute bottom-2 left-2 z-[900] md:left-4 ${coopSupportHudOpen ? 'w-[min(330px,calc(100vw-16px))] md:w-[min(380px,calc(100vw-24px))]' : 'w-[min(220px,calc(100vw-16px))] md:w-[240px]'}`}>
                    <div className={`${coopSupportHudOpen ? 'flex flex-col-reverse border-2 border-emerald-400/80 px-3 py-2 shadow-2xl shadow-emerald-950/40' : 'border border-emerald-500/70 px-3 py-2 shadow-lg shadow-emerald-950/30'} rounded-xl bg-slate-950/92 backdrop-blur text-white`}>
                        <button
                            data-gamepad-zone="battle-coop"
                            data-gamepad-order={0}
                            onClick={() => setCoopSupportHudOpen(prev => !prev)}
                            className="flex w-full items-center justify-between rounded text-left font-bold text-emerald-100 transition-colors hover:text-white"
                        >
                            <div>
                                <div className="flex items-center gap-1 text-[10px] uppercase tracking-[0.25em] text-emerald-200">
                                    <Sparkles size={11} /> Coop Item
                                </div>
                                <div className="text-sm font-black">{trans("支援カード", languageMode)} {coopSupportCards.length} {trans("枚", languageMode)}</div>
                            </div>
                            <ChevronDown className={`shrink-0 transition-transform ${coopSupportHudOpen ? 'rotate-180' : ''}`} size={16} />
                        </button>
                        {coopSupportHudOpen && (
                            <div className="mb-3 space-y-2 max-h-[36vh] overflow-y-auto custom-scrollbar pr-1">
                                {coopSupportCards.map((supportCard, index) => {
                                    const needsTarget = supportNeedsTarget(supportCard);
                                    const isSelected = selectedSupportCard?.id === supportCard.id;
                                    const canUse = !actingEnemyId && !selectionState.active && coopCanAct;
                                    return (
                                        <div key={`${supportCard.id}-${index}`} className={`rounded-lg border p-3 ${isSelected ? 'border-emerald-300/80 bg-emerald-950/35' : 'border-emerald-500/30 bg-emerald-950/20'}`}>
                                            <div className="flex items-start justify-between gap-2">
                                                <div>
                                                    <div className="font-black text-emerald-100">{trans(supportCard.name, languageMode)}</div>
                                                    <div className="text-[11px] text-emerald-100/80 leading-relaxed">{trans(supportCard.description, languageMode)}</div>
                                                </div>
                                                <div className="text-[10px] font-bold text-emerald-200">{supportCard.rarity}</div>
                                            </div>
                                            <div className="mt-2 flex flex-wrap gap-2">
                                                {needsTarget ? (
                                                    <button
                                                        data-gamepad-zone="battle-coop"
                                                        data-gamepad-order={index + 1}
                                                        onClick={() => {
                                                            if (!canUse) return;
                                                            setSelectedSupportCard(current => current?.id === supportCard.id ? null : supportCard);
                                                            setCoopSupportHudOpen(false);
                                                        }}
                                                        disabled={!canUse}
                                                        className={`rounded border px-2 py-1 text-[11px] font-bold ${canUse
                                                                ? isSelected
                                                                    ? 'border-emerald-200 bg-emerald-600/70 text-white hover:bg-emerald-500/80'
                                                                    : 'border-emerald-300/50 bg-emerald-700/40 text-emerald-50 hover:bg-emerald-600/60'
                                                                : 'border-gray-600 bg-gray-700 text-gray-400 cursor-not-allowed'
                                                            }`}
                                                    >
                                                        {trans(isSelected ? '対象を選択中' : '対象を選ぶ', languageMode)}
                                                    </button>
                                                ) : (
                                                    <button
                                                        data-gamepad-zone="battle-coop"
                                                        data-gamepad-order={index + 1}
                                                        onClick={() => {
                                                            if (!canUse) return;
                                                            onUseCoopSupport(supportCard);
                                                            setCoopSupportHudOpen(false);
                                                        }}
                                                        disabled={!canUse}
                                                        className={`rounded border px-2 py-1 text-[11px] font-bold ${canUse
                                                                ? 'border-emerald-300/50 bg-emerald-700/40 text-emerald-50 hover:bg-emerald-600/60'
                                                                : 'border-gray-600 bg-gray-700 text-gray-400 cursor-not-allowed'
                                                            }`}
                                                    >
                                                        {trans("使う", languageMode)}
                                                    </button>
                                                )}
                                                {isSelected && (
                                                    <button
                                                        data-gamepad-zone="battle-coop"
                                                        data-gamepad-order={index + 50}
                                                        onClick={() => setSelectedSupportCard(null)}
                                                        className="rounded border border-gray-500 bg-gray-800 px-2 py-1 text-[11px] font-bold text-gray-200 hover:bg-gray-700"
                                                    >
                                                        {trans("取消", languageMode)}
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* 3. Control Bar */}
            <div className="battle-control-bar h-12 bg-gray-800 border-t-2 border-white flex items-center justify-between px-2 shrink-0 z-20 shadow-lg">
                <div className="flex items-center">
                    <div className={`bg-black border-2 border-yellow-500 text-yellow-400 px-2 py-0.5 rounded-full flex items-center shadow-lg mr-2 ${tutorialStep === 3 ? 'ring-4 ring-yellow-400 ring-offset-2 ring-offset-transparent animate-pulse' : ''} ${selfDown ? 'opacity-60' : ''}`} onClick={() => showInfo(trans("エナジー", languageMode), trans("カードを使用するために必要。ターン毎に回復する。", languageMode))}>
                        <Zap size={14} className="mr-1 fill-yellow-400" />
                        <span className="text-lg font-bold">{player.currentEnergy}/{player.maxEnergy}</span>
                    </div>
                    <div className="text-[9px] text-gray-400 flex flex-col leading-tight">
                        <span onClick={() => setShowDeck(true)} className="cursor-pointer hover:text-white flex items-center"><Layers size={10} className="mr-1" /> {player.drawPile.length}</span>
                        <span className="flex items-center" onClick={() => showInfo(trans("捨て札", languageMode), trans("使用済みカード。次のターン開始時に山札へ戻る。", languageMode))}><X size={10} className="mr-1" /> {player.discardPile.length}</span>
                    </div>
                </div>

                {isDualMode && (
                    <div className="mx-2 flex items-center gap-1">
                        <button
                            data-gamepad-zone="battle-actions"
                            data-gamepad-order={0}
                            data-gamepad-shortcut="RB"
                            aria-keyshortcuts="RB"
                            onClick={() => { void executeDualTurn(); }}
                            disabled={!friendshipComboEnabled || !!actingEnemyId || selectionState.active || selectedCardIds.length === 0}
                            className={`
                                bg-indigo-600 border-2 border-indigo-300 px-3 py-1.5 text-xs font-bold shadow-lg transition-all rounded flex items-center gap-1
                                ${friendshipComboEnabled && !actingEnemyId && !selectionState.active && selectedCardIds.length > 0 ? 'hover:bg-indigo-500 animate-pulse cursor-pointer' : 'opacity-50 cursor-not-allowed grayscale'}
                            `}
                        >
                            <Users size={12} /> {trans("友情コンボ", languageMode)}
                        </button>
                        <button
                            data-gamepad-zone="battle-actions"
                            data-gamepad-order={1}
                            type="button"
                            onClick={() => {
                                setFriendshipComboEnabled(prev => !prev);
                                audioService.playBattleSound('select');
                            }}
                            className={`min-w-[3.25rem] rounded border-2 px-2 py-1.5 text-[10px] font-black shadow-lg transition-all ${
                                friendshipComboEnabled
                                    ? 'border-indigo-200 bg-indigo-500 text-white hover:bg-indigo-400'
                                    : 'border-gray-400 bg-gray-700 text-gray-100 hover:bg-gray-600'
                            }`}
                            title={trans("友情コンボの使用を切り替える", languageMode)}
                        >
                            {friendshipComboEnabled ? 'ON' : 'OFF'}
                        </button>
                    </div>
                )}

                {!coopCanAct && coopTurnOwnerLabel && (
                    <div className="absolute left-1/2 top-2 -translate-x-1/2 z-30 rounded border border-cyan-400/70 bg-cyan-950/85 px-3 py-1 text-xs font-bold text-cyan-100 shadow-lg">
                        {`${trans("進行中", languageMode)}: ${coopTurnOwnerLabel}`}
                    </div>
                )}
                {visualTheme === 'magic' && (
                    <button
                        data-gamepad-zone="battle-actions"
                        data-gamepad-order={0}
                        data-gamepad-shortcut="RB"
                        aria-keyshortcuts="RB"
                        onClick={!player.magicTransformed && !actingEnemyId && !selectionState.active && coopCanAct ? onTransform : undefined}
                        disabled={!!player.magicTransformed || !!actingEnemyId || selectionState.active || !coopCanAct || !onTransform}
                        className={`mr-2 rounded border-2 px-3 py-1.5 text-xs font-black shadow-lg transition-all ${
                            player.magicTransformed
                                ? 'border-fuchsia-200 bg-fuchsia-500 text-white'
                                : !actingEnemyId && !selectionState.active && coopCanAct && onTransform
                                    ? 'border-fuchsia-200 bg-fuchsia-900 text-fuchsia-50 hover:bg-fuchsia-700'
                                    : 'border-gray-500 bg-gray-700 text-gray-300 opacity-50 grayscale'
                        }`}
                    >
                        {trans(player.magicTransformed ? '変身中 HP-20' : '変身', languageMode)}
                    </button>
                )}
                <button
                    data-gamepad-zone="battle-actions"
                    data-gamepad-order={2}
                    data-gamepad-shortcut="Y"
                    aria-keyshortcuts="Y"
                    onClick={!actingEnemyId && !selectionState.active && coopCanAct ? onEndTurn : undefined}
                    disabled={!!actingEnemyId || selectionState.active || !coopCanAct}
                    className={`
                bg-red-600 border-2 border-white px-4 py-1.5 text-xs font-bold shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] transition-all rounded
                ${!actingEnemyId && !selectionState.active && coopCanAct ? 'hover:bg-red-500 active:shadow-none active:translate-x-[2px] active:translate-y-[2px] cursor-pointer' : 'opacity-50 cursor-not-allowed grayscale'}
                ${tutorialStep === 5 ? 'ring-4 ring-red-400 ring-offset-2 ring-offset-transparent animate-pulse' : ''}
              `}
                >
                    {selectionState.active ? trans("選択", languageMode) : trans("ターン終了", languageMode)}
                </button>
            </div>

            {/* 4. Hand Area */}
            <div className={`battle-hand-area h-60 md:h-64 bg-gray-900 border-t border-gray-700 relative ${selectionState.active ? 'z-[500] bg-blue-900/20' : 'z-[80]'} ${selfDown ? 'bg-red-950/20' : ''}`}>
                <style>
                    {`
                        @keyframes battle-hand-card-entry {
                            0% {
                                transform: translateX(-220px) translateY(20px) rotate(-14deg) scale(0.78);
                                opacity: 0;
                            }
                            30% {
                                opacity: 1;
                            }
                            78% {
                                transform: translateX(10px) translateY(-2px) rotate(2deg) scale(1.05);
                                opacity: 1;
                            }
                            100% {
                                transform: translateX(0) translateY(0) rotate(0deg) scale(1);
                                opacity: 1;
                            }
                        }
                    `}
                </style>
                {(selfDown || !coopCanAct) && (
                    <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/45 backdrop-blur-[1px]">
                        <div className={`rounded-lg px-4 py-3 text-center text-sm font-bold shadow-lg ${selfDown ? 'border border-red-500/70 bg-red-950/85 text-red-100' : 'border border-cyan-500/70 bg-cyan-950/85 text-cyan-100'}`}>
                            {selfDown ? trans("戦闘不能", languageMode) : trans("待機中", languageMode)}<br />
                            <span className={`text-xs ${selfDown ? 'text-red-200/90' : 'text-cyan-200/90'}`}>
                                {selfDown ? trans("仲間の支援か蘇生を待っています", languageMode) : `${coopTurnOwnerLabel || trans("他のプレイヤー", languageMode)} ${trans("の行動を待っています", languageMode)}`}
                            </span>
                        </div>
                    </div>
                )}
                <div className="battle-hand-scroll group/hand w-full h-full overflow-x-auto px-8 md:px-10 flex items-end justify-start md:justify-center pt-5 pb-10 md:pb-8 custom-scrollbar touch-pan-x" style={{ overflowY: 'visible' }}>
                    {player.hand.map((card, i) => {
                        const isClashDisabled = card.playCondition === 'HAND_ONLY_ATTACKS' && player.hand.some(c => c.type !== CardType.ATTACK && c.id !== card.id);
                        const isGrandFinaleDisabled = card.playCondition === 'DRAW_PILE_EMPTY' && player.drawPile.length > 0;
                        const isChokerDisabled = player.relics.some(r => r.id === 'VELVET_CHOKER') && player.cardsPlayedThisTurn >= 6;
                        const isNormalityDisabled = player.hand.some(c => c.name === '退屈' || c.name === 'NORMALITY') && player.cardsPlayedThisTurn >= 3;
                        const requiredDiscardCount = card.promptsDiscard || 0;
                        const discardableHandCount = getDiscardableCardCountAfterPlay(player, card);
                        const isDiscardCostDisabled = requiredDiscardCount > 0 && discardableHandCount < requiredDiscardCount;
                        const endlessBossLockCounter = getEndlessBossLockCounterKey(card.type);
                        const isEndlessBossLockDisabled = !!endlessBossLockCounter && player.relicCounters[endlessBossLockCounter] > 0;

                        const isFriendshipComboSelectionMode = isDualMode && friendshipComboEnabled;
                        const isSelectedDual = isFriendshipComboSelectionMode && selectedCardIds.includes(card.id);
                        const isCopySelectionTargetDisabled = selectionState.active
                            && selectionState.type === 'COPY'
                            && !isCardEligibleForCopySelection(card, selectionState, player.hand);
                        const isSelectedActive = selectionState.active && !isCopySelectionTargetDisabled;

                        const specialDisabled = isClashDisabled || isGrandFinaleDisabled || isChokerDisabled || isNormalityDisabled || isDiscardCostDisabled || isEndlessBossLockDisabled;

                        const displayCard = getEffectiveBattleCard(card);
                        const isEnergyDisabled = player.currentEnergy < displayCard.cost;

                        const mid = (player.hand.length - 1) / 2;
                        const dist = i - mid;
                        const rotation = dist * 2.5;
                        const translateY = Math.abs(dist) * 4;
                        const drawEntryDelayMs = drawEntryAnimationMap.get(card.id);
                        const isDrawEntryAnimating = drawEntryDelayMs !== undefined;
                        const baseZIndex = 120 + i;
                        const selectedZIndex = 800;
                        const animatingZIndex = 180 + i;
                        const cardZIndex = Math.max(
                            isSelectedActive || isSelectedDual ? selectedZIndex : baseZIndex,
                            isDrawEntryAnimating ? animatingZIndex : baseZIndex
                        );

                        return (
                            <div
                                key={card.id}
                                className={`battle-hand-card inline-block align-middle transition-all duration-500 ease-out w-28 h-44 md:w-32 md:h-48 shrink-0 relative
                            ml-0
                            md:group-hover/hand:-ml-2 md:group-active/hand:-ml-2
                            ${isSelectedActive ? 'battle-hand-card-selection-option cursor-pointer z-[800]' : isSelectedDual ? 'battle-hand-card-combo-selected cursor-pointer z-[650]' : 'hover:-translate-y-4 hover:z-[700]'}
                            ${card.retained ? 'ring-2 ring-cyan-300 ring-offset-1 ring-offset-slate-900 rounded-lg' : ''}
                            ${tutorialStep === 4 ? 'ring-4 ring-blue-500 ring-offset-2 ring-offset-transparent animate-pulse rounded-lg' : ''}
                        `}
                                style={{
                                    transform: isSelectedActive ? 'translateY(-7px) scale(1.025)' : isSelectedDual ? 'translateY(-7px) scale(1.025)' : `rotate(${rotation}deg) translateY(${translateY}px)`,
                                    zIndex: cardZIndex
                                }}
                            >
                                {isDualMode && isSelectedDual && (
                                    <div className="absolute -top-6 left-1/2 -translate-x-1/2 bg-indigo-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full border border-white shadow-lg z-30 animate-bounce">
                                        {selectedCardIds.indexOf(card.id) === 0 ? "1" : "2"}
                                    </div>
                                )}
                                {card.retained && (
                                    <div
                                        className="absolute -top-6 right-0 bg-cyan-500 text-slate-950 text-[10px] font-black px-2 py-0.5 rounded-full border border-cyan-100 shadow-lg z-30"
                                        title={trans("保留：次のターンへ持ち越し、通常どおり使用できます。", languageMode)}
                                        aria-label={trans("保留：次のターンへ持ち越し、通常どおり使用できます。", languageMode)}
                                    >
                                        {trans("保留", languageMode)}
                                    </div>
                                )}

                                <div className="battle-hand-card-inner absolute top-0 left-0 origin-top-left scale-[0.95] md:scale-100">
                                    <div
                                        className="shadow-lg transition-transform duration-200 ease-out hover:-translate-y-1 hover:scale-[1.03]"
                                        style={isDrawEntryAnimating ? {
                                            animationName: 'battle-hand-card-entry',
                                            animationDuration: '720ms',
                                            animationTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
                                            animationDelay: `${drawEntryDelayMs}ms`,
                                            animationFillMode: 'both'
                                        } : undefined}
                                    >
                                        <Card
                                            card={displayCard}
                                            gamepadZone="battle-cards"
                                            gamepadOrder={i}
                                            onClick={() => {
                                                if (selfDown || !coopCanAct) return;
                                                if (selectionState.active) {
                                                    if (!isCopySelectionTargetDisabled) onHandSelection(card);
                                                } else {
                                                    if (isFriendshipComboSelectionMode) {
                                                        handleCardClickDual(card, specialDisabled);
                                                    } else {
                                                        if (!specialDisabled) {
                                                            if (document.body.classList.contains('gamepad-navigation-active')) {
                                                                pendingCardFocusRef.current = {
                                                                    playedCardId: card.id,
                                                                    nextCardId: player.hand[i + 1]?.id,
                                                                    fallbackIndex: i,
                                                                };
                                                            }
                                                            onPlayCard(card);
                                                        }
                                                        else if (isChokerDisabled || isNormalityDisabled) audioService.playBattleSound('wrong');
                                                    }
                                                }
                                            }}
                                            onInspect={onInspect}
                                            disabled={
                                                (blockAttackCards && !selectionState.active && card.type === CardType.ATTACK) || (selectionState.active
                                                    ? isCopySelectionTargetDisabled
                                                    : (isFriendshipComboSelectionMode
                                                        ? (isEnergyDisabled || !!actingEnemyId || card.unplayable || specialDisabled || selfDown || !coopCanAct)
                                                        : (player.currentEnergy < displayCard.cost || !!actingEnemyId || card.unplayable || specialDisabled || selfDown || !coopCanAct)
                                                    ))
                                            }
                                            languageMode={languageMode}
                                            appearanceMode={player.appearanceMode}
                                        />
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                    <div className="w-20 shrink-0"></div>
                </div>
            </div>

            {showDeck && (
                <div className="app-modal-overlay fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setShowDeck(false)}>
                    <div className="app-modal-panel app-battle-deck-modal bg-gray-800 border-4 border-white w-full max-w-md h-[80vh] flex flex-col relative shadow-2xl" onClick={e => e.stopPropagation()}>
                        <div className="bg-black border-b-2 border-gray-600 p-4 flex justify-between items-center">
                            <h2 className="text-white text-xl font-bold flex items-center">
                                <Layers className="mr-2" /> {trans("山札", languageMode)} ({trans("残り", languageMode)}{player.drawPile.length}{trans("枚", languageMode)})
                            </h2>
                            <button onClick={() => setShowDeck(false)} className="text-gray-400 hover:text-white p-1">
                                <X size={24} />
                            </button>
                        </div>
                        <div className="p-4 overflow-y-auto flex-grow bg-gray-900/90">
                            <div className="grid grid-cols-3 gap-2 justify-items-center">
                                {[...player.deck].sort((a, b) => a.type.localeCompare(b.type)).map((card) => (
                                    <div key={card.id} className="scale-75 origin-top-left w-24 h-36">
                                        <Card card={card} onClick={() => { }} disabled={false} languageMode={languageMode} appearanceMode={player.appearanceMode} onInspect={onInspect} />
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
};

const MAX_ILLUSTRATION_REFS = 8;

const extractIllustrationTokens = (card: ICard): string[] => {
    if (card.familiarSummon) {
        return [`familiar:${card.familiarSummon.imageIndex}`];
    }

    if (card.illustrationRefs && card.illustrationRefs.length > 0) {
        return card.illustrationRefs.filter(Boolean).slice(0, MAX_ILLUSTRATION_REFS);
    }

    if (card.magicRuleCardArt && card.magicHeroId && card.magicRuleCardIndex !== undefined) {
        return [`magic-rule:${card.magicHeroId}:${card.magicRuleCardIndex}`];
    }

    if (card.magicBasicCardArt && card.magicHeroId) {
        return [`magic-basic:${card.magicHeroId}:${card.magicBasicCardArt}`];
    }

    if (card.magicCardArtIndex !== undefined) {
        return [`magic-card:${card.magicCardArtIndex}`];
    }

    const enemyNames = [
        ...(card.enemyIllustrationNames || []),
        ...(card.enemyIllustrationName ? [card.enemyIllustrationName] : []),
    ].filter(Boolean) as string[];
    if (enemyNames.length > 0) return [`enemy:${enemyNames[0]}`];

    if (card.capture && card.textureRef && !card.textureRef.includes('|')) {
        return [`enemy:${card.textureRef}`];
    }

    if (card.name) return [`card:${card.name}`];
    if (card.textureRef) return [`pixel:${card.textureRef}`];
    return [];
};

const FinisherArtPiece: React.FC<{ token: string; seed: string; languageMode: LanguageMode; card: ICard; appearanceMode?: CharacterAppearanceMode; fitMode?: 'cover' | 'contain' }> = ({ token, seed, languageMode, card, appearanceMode = 'STANDARD', fitMode = 'cover' }) => {
    const [imageIndex, setImageIndex] = useState(0);
    const [failed, setFailed] = useState(false);
    const normalized = normalizeIllustrationRefToken(token);

    useEffect(() => {
        setImageIndex(0);
        setFailed(false);
    }, [normalized]);

    if (normalized.startsWith('enemy:')) {
        const enemyRef = parseEnemyIllustrationRef(normalized);
        const name = enemyRef?.name || normalized.substring('enemy:'.length).split('|')[0];
        return (
            <EnemyIllustration
                name={name}
                seed={seed}
                visualTheme={enemyRef?.visualTheme || card.visualTheme}
                appearanceMode={appearanceMode}
                enemyType={enemyRef?.enemyType || card.enemyIllustrationEnemyType}
                phase={enemyRef?.phase ?? card.enemyIllustrationPhase}
                action={card.capture && card.visualTheme && card.visualTheme !== 'elementary' ? 'attack' : 'idle'}
                className="w-full h-full"
                size={32}
            />
        );
    }

    if (normalized.startsWith('familiar:')) {
        const familiarImageIndex = Number(normalized.substring('familiar:'.length));
        return (
            <div className="relative w-full h-full overflow-hidden bg-[radial-gradient(circle_at_55%_42%,rgba(217,70,239,0.38),rgba(15,23,42,0.72)_52%,rgba(0,0,0,0.95))]">
                <div className="absolute inset-0 bg-[linear-gradient(115deg,transparent_0%,rgba(255,255,255,0.12)_32%,rgba(236,72,153,0.3)_52%,transparent_74%)]" />
                <img
                    src={assetUrl(`sprites/high-school/familiars-action/${familiarImageIndex}.webp`)}
                    alt={card.familiarSummon && languageMode === 'ENGLISH'
                        ? getEnglishFamiliarName(card.familiarSummon.name)
                        : transBattle(card.familiarSummon?.name || card.name, languageMode)}
                    className="absolute left-1/2 top-1/2 h-[150%] w-[150%] -translate-x-1/2 -translate-y-1/2 object-contain drop-shadow-[0_0_24px_rgba(217,70,239,0.95)]"
                    decoding="async"
                />
            </div>
        );
    }

    if (normalized.startsWith('pixel:')) {
        const sprite = normalized.substring('pixel:'.length);
        return <PixelSprite seed={seed} name={sprite} className="w-full h-full" size={32} />;
    }

    const imgClass = fitMode === 'contain' ? 'w-full h-full object-contain' : 'w-full h-full object-cover';

    if (normalized.startsWith('asset:')) {
        const path = normalized.substring('asset:'.length);
        return (
            <ResilientAssetImage
                sources={[
                    assetUrl(path),
                    ...getCardIllustrationPaths(seed, card.name, card.originalNames || []),
                ]}
                alt={transBattle(card.name, languageMode)}
                className={imgClass}
            />
        );
    }

    if (normalized.startsWith('magic-rule:')) {
        const [, heroId, index] = normalized.split(':');
        return (
            <ResilientAssetImage
                sources={[
                    assetUrl(`sprites/magic/rule-cards/${heroId}/${index}.webp`),
                    ...getCardIllustrationPaths(seed, card.name, card.originalNames || []),
                ]}
                alt={transBattle(card.name, languageMode)}
                className={imgClass}
            />
        );
    }

    if (normalized.startsWith('magic-basic:')) {
        const [, heroId, art] = normalized.split(':');
        return (
            <ResilientAssetImage
                sources={[
                    assetUrl(`sprites/magic/basic-cards/${heroId}/${art}.webp`),
                    ...getCardIllustrationPaths(seed, card.name, card.originalNames || []),
                ]}
                alt={transBattle(card.name, languageMode)}
                className={imgClass}
            />
        );
    }

    if (normalized.startsWith('magic-card:')) {
        const index = normalized.substring('magic-card:'.length);
        return (
            <ResilientAssetImage
                sources={[
                    assetUrl(`sprites/magic/cards/${index}.webp`),
                    ...getCardIllustrationPaths(seed, card.name, card.originalNames || []),
                ]}
                alt={transBattle(card.name, languageMode)}
                className={imgClass}
            />
        );
    }

    const cardName = normalized.substring('card:'.length);
    const candidates = getCardIllustrationPaths(seed, transBattle(cardName, languageMode), [cardName]);
    if (!failed && imageIndex < candidates.length) {
        return (
            <img
                src={candidates[imageIndex]}
                alt={transBattle(cardName, languageMode)}
                className={imgClass}
                decoding="async"
                onError={() => {
                    const next = imageIndex + 1;
                    if (next < candidates.length) setImageIndex(next);
                    else setFailed(true);
                }}
            />
        );
    }

    return <div className="w-full h-full bg-black/30" />;
};

export const BattleFinisherCutinOverlay: React.FC<{ card: ICard; languageMode: LanguageMode; appearanceMode?: CharacterAppearanceMode }> = ({ card, languageMode, appearanceMode = 'STANDARD' }) => {
    const translated = transBattle(card.name, languageMode);
    const illustrationTokens = useMemo(
        () => extractIllustrationTokens(card),
        [card]
    );
    const isEnemyFinisher = card.id.startsWith('enemy-finisher-');
    const isComposite = illustrationTokens.length > 1;
    const randomDirectionPool = ['left', 'right', 'up', 'down'] as const;
    const shuffledDirections = useMemo(() => {
        const dirs = [...randomDirectionPool];
        for (let i = dirs.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [dirs[i], dirs[j]] = [dirs[j], dirs[i]];
        }
        return dirs;
    }, [card.id, isComposite]);

    const delayStepMs = useMemo(() => 90 + Math.floor(Math.random() * 70), [card.id, isComposite]);
    const cutinCount = Math.max(illustrationTokens.length, 1);
    const compositeStyleMode = useMemo(() => {
        const modes = ['collage', 'stack', 'stripSlash', 'radialFan', 'neonGrid', 'diagonalTiles', 'centerBurst', 'venetianWave'] as const;
        return modes[Math.floor(Math.random() * modes.length)];
    }, [card.id, isComposite]);
    const tokenRenderOrder = useMemo(() => {
        const ordered = illustrationTokens.map((token, idx) => ({ token, originalIndex: idx }));
        for (let i = ordered.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [ordered[i], ordered[j]] = [ordered[j], ordered[i]];
        }
        return ordered;
    }, [illustrationTokens, card.id, isComposite]);
    const panelDelays = useMemo(() => {
        const delays: number[] = [];
        let current = 0;
        for (let i = 0; i < cutinCount; i++) {
            current += delayStepMs + Math.floor(Math.random() * 50);
            delays.push(current);
        }
        return delays;
    }, [cutinCount, delayStepMs, card.id, isComposite]);
    const radialAngles = useMemo(() => {
        const list: number[] = [];
        for (let i = 0; i < cutinCount; i++) {
            const base = -42 + (84 / Math.max(1, cutinCount - 1)) * i;
            list.push(base + (Math.random() * 8 - 4));
        }
        return list;
    }, [cutinCount, card.id, isComposite]);
    const burstPositions = useMemo(() => {
        const positions: Array<{ x: number; y: number; scale: number; rot: number }> = [];
        for (let i = 0; i < cutinCount; i++) {
            const ring = i % 2 === 0 ? 18 : 30;
            const theta = ((i / Math.max(1, cutinCount)) * 360 + Math.random() * 28 - 14) * (Math.PI / 180);
            positions.push({
                x: Math.cos(theta) * ring,
                y: Math.sin(theta) * ring,
                scale: 0.88 + Math.random() * 0.28,
                rot: Math.random() * 20 - 10,
            });
        }
        return positions;
    }, [cutinCount, card.id, isComposite]);
    const collagePanels = useMemo(() => {
        if (!isComposite || tokenRenderOrder.length === 0) return [];

        const layouts: Record<number, Array<{ clip: string; tx: string; ty: string; scale: number; rot: number }>> = {
            2: [
                { clip: 'polygon(0% 0%, 64% 0%, 44% 100%, 0% 100%)', tx: '-6%', ty: '-3%', scale: 1.24, rot: -2.5 },
                { clip: 'polygon(64% 0%, 100% 0%, 100% 100%, 44% 100%)', tx: '8%', ty: '4%', scale: 1.24, rot: 2.5 },
            ],
            3: [
                { clip: 'polygon(0% 0%, 55% 0%, 34% 58%, 0% 48%)', tx: '-7%', ty: '-5%', scale: 1.22, rot: -3 },
                { clip: 'polygon(55% 0%, 100% 0%, 100% 52%, 58% 58%)', tx: '7%', ty: '-4%', scale: 1.2, rot: 2.2 },
                { clip: 'polygon(0% 48%, 34% 58%, 58% 58%, 100% 52%, 100% 100%, 0% 100%)', tx: '2%', ty: '6%', scale: 1.16, rot: 1.4 },
            ],
            4: [
                { clip: 'polygon(0% 0%, 50% 0%, 36% 52%, 0% 44%)', tx: '-7%', ty: '-6%', scale: 1.2, rot: -3.2 },
                { clip: 'polygon(50% 0%, 100% 0%, 100% 44%, 64% 52%)', tx: '8%', ty: '-6%', scale: 1.2, rot: 2.8 },
                { clip: 'polygon(0% 44%, 36% 52%, 44% 100%, 0% 100%)', tx: '-5%', ty: '8%', scale: 1.18, rot: -1.8 },
                { clip: 'polygon(64% 52%, 100% 44%, 100% 100%, 44% 100%)', tx: '8%', ty: '8%', scale: 1.18, rot: 2.1 },
            ],
            5: [
                { clip: 'polygon(0% 0%, 46% 0%, 30% 36%, 0% 32%)', tx: '-8%', ty: '-7%', scale: 1.22, rot: -3.4 },
                { clip: 'polygon(46% 0%, 100% 0%, 100% 32%, 70% 36%)', tx: '9%', ty: '-7%', scale: 1.2, rot: 2.8 },
                { clip: 'polygon(0% 32%, 30% 36%, 26% 68%, 0% 62%)', tx: '-7%', ty: '1%', scale: 1.2, rot: -2.2 },
                { clip: 'polygon(30% 36%, 70% 36%, 74% 68%, 26% 68%)', tx: '1%', ty: '1%', scale: 1.16, rot: 1.1 },
                { clip: 'polygon(70% 36%, 100% 32%, 100% 62%, 74% 68%)', tx: '8%', ty: '1%', scale: 1.2, rot: 2.1 },
            ],
            6: [
                { clip: 'polygon(0% 0%, 44% 0%, 30% 34%, 0% 30%)', tx: '-8%', ty: '-7%', scale: 1.22, rot: -3.5 },
                { clip: 'polygon(44% 0%, 100% 0%, 100% 30%, 70% 34%)', tx: '9%', ty: '-7%', scale: 1.2, rot: 3.2 },
                { clip: 'polygon(0% 30%, 30% 34%, 24% 64%, 0% 60%)', tx: '-8%', ty: '-1%', scale: 1.2, rot: -2.5 },
                { clip: 'polygon(30% 34%, 70% 34%, 76% 64%, 24% 64%)', tx: '2%', ty: '0%', scale: 1.15, rot: 1.2 },
                { clip: 'polygon(70% 34%, 100% 30%, 100% 60%, 76% 64%)', tx: '9%', ty: '-1%', scale: 1.2, rot: 2.2 },
                { clip: 'polygon(0% 60%, 24% 64%, 100% 60%, 100% 100%, 0% 100%)', tx: '2%', ty: '9%', scale: 1.14, rot: 1.7 },
            ],
            7: [
                { clip: 'polygon(0% 0%, 40% 0%, 28% 28%, 0% 24%)', tx: '-8%', ty: '-8%', scale: 1.23, rot: -3.8 },
                { clip: 'polygon(40% 0%, 72% 0%, 66% 28%, 28% 28%)', tx: '1%', ty: '-8%', scale: 1.18, rot: 1.1 },
                { clip: 'polygon(72% 0%, 100% 0%, 100% 24%, 66% 28%)', tx: '9%', ty: '-8%', scale: 1.23, rot: 3.2 },
                { clip: 'polygon(0% 24%, 28% 28%, 22% 58%, 0% 54%)', tx: '-8%', ty: '-2%', scale: 1.2, rot: -2.7 },
                { clip: 'polygon(28% 28%, 66% 28%, 72% 58%, 22% 58%)', tx: '2%', ty: '-1%', scale: 1.14, rot: 1.3 },
                { clip: 'polygon(66% 28%, 100% 24%, 100% 54%, 72% 58%)', tx: '9%', ty: '-2%', scale: 1.2, rot: 2.3 },
                { clip: 'polygon(0% 54%, 22% 58%, 100% 54%, 100% 100%, 0% 100%)', tx: '3%', ty: '9%', scale: 1.12, rot: 1.8 },
            ],
            8: [
                { clip: 'polygon(0% 0%, 38% 0%, 26% 24%, 0% 22%)', tx: '-8%', ty: '-8%', scale: 1.23, rot: -3.8 },
                { clip: 'polygon(38% 0%, 68% 0%, 62% 24%, 26% 24%)', tx: '0%', ty: '-8%', scale: 1.18, rot: 1.1 },
                { clip: 'polygon(68% 0%, 100% 0%, 100% 22%, 62% 24%)', tx: '9%', ty: '-8%', scale: 1.23, rot: 3.2 },
                { clip: 'polygon(0% 22%, 26% 24%, 22% 50%, 0% 48%)', tx: '-8%', ty: '-3%', scale: 1.2, rot: -2.8 },
                { clip: 'polygon(26% 24%, 62% 24%, 66% 50%, 22% 50%)', tx: '2%', ty: '-2%', scale: 1.14, rot: 1.2 },
                { clip: 'polygon(62% 24%, 100% 22%, 100% 48%, 66% 50%)', tx: '9%', ty: '-3%', scale: 1.2, rot: 2.3 },
                { clip: 'polygon(0% 48%, 22% 50%, 54% 100%, 0% 100%)', tx: '-5%', ty: '9%', scale: 1.16, rot: -1.7 },
                { clip: 'polygon(22% 50%, 66% 50%, 100% 48%, 100% 100%, 54% 100%)', tx: '7%', ty: '8%', scale: 1.14, rot: 1.9 },
            ],
        };

        const count = Math.max(2, Math.min(8, illustrationTokens.length));
        const panelDefs = layouts[count];
        return panelDefs.map((def, idx) => ({
            ...def,
            token: tokenRenderOrder[idx % tokenRenderOrder.length].token,
            index: idx,
        }));
    }, [illustrationTokens, tokenRenderOrder, isComposite]);

    useEffect(() => {
        const timers: ReturnType<typeof setTimeout>[] = [];

        for (let i = 0; i < cutinCount; i++) {
            timers.push(
                setTimeout(() => {
                    audioService.playBattleSound('finisher_slash');
                }, panelDelays[i] ?? i * delayStepMs)
            );
        }

        const explosionDelay = Math.max(680, (panelDelays[panelDelays.length - 1] || ((cutinCount - 1) * delayStepMs)) + 220);
        timers.push(
            setTimeout(() => {
                audioService.playBattleSound('finisher_explosion');
            }, explosionDelay)
        );

        return () => {
            timers.forEach((timer) => clearTimeout(timer));
        };
    }, [card.id, cutinCount, delayStepMs, panelDelays]);

    return (
        <div data-battle-finisher className="absolute inset-0 z-[160] pointer-events-none overflow-hidden">
            <div className={`absolute inset-0 ${isEnemyFinisher ? 'bg-gradient-to-l from-black/80 via-black/45 to-transparent' : 'bg-gradient-to-r from-black/80 via-black/40 to-transparent'} animate-finish-dim`}></div>

            {isEnemyFinisher ? (
                <div className="absolute inset-0 flex items-center justify-end">
                    <div className="w-[78vw] max-w-[920px] h-[46vh] max-h-[390px] animate-finish-cutin-enemy rounded-l-2xl overflow-hidden border-y-4 border-l-4 border-red-300/75 shadow-[0_0_54px_rgba(248,113,113,0.48)] bg-black/35">
                        <FinisherArtPiece token={illustrationTokens[0] || `enemy:${card.enemyIllustrationName || card.textureRef || card.name}`} seed={`${card.id}-enemy-finisher`} languageMode={languageMode} card={card} appearanceMode={appearanceMode} />
                    </div>
                </div>
            ) : isComposite && compositeStyleMode === 'collage' ? (
                <div className="absolute inset-0 flex items-center justify-center">
                    <div className="relative w-[112vw] h-[112vh] border-4 border-white/90 bg-black/25 overflow-hidden shadow-[0_0_60px_rgba(0,0,0,0.75)]">
                        {collagePanels.map((panel) => (
        <div
                                key={`collage-${panel.index}`}
                                className={`absolute inset-0 opacity-0 ${shuffledDirections[panel.index % shuffledDirections.length] === 'left'
                                        ? 'animate-finish-cutin-stack-left'
                                        : shuffledDirections[panel.index % shuffledDirections.length] === 'right'
                                            ? 'animate-finish-cutin-stack-right'
                                            : shuffledDirections[panel.index % shuffledDirections.length] === 'up'
                                                ? 'animate-finish-cutin-stack-up'
                                                : 'animate-finish-cutin-stack-down'
                                    }`}
                                style={{
                                    clipPath: panel.clip,
                                    WebkitClipPath: panel.clip,
                                    animationDelay: `${panelDelays[panel.index] ?? panel.index * delayStepMs}ms`,
                                    zIndex: 20 + panel.index
                                }}
        >
                                <div
                                    className="absolute inset-0 border-[2px] border-white/95 shadow-[inset_0_0_0_1px_rgba(0,0,0,0.2)] bg-black"
                                    style={{ transform: `translate(0%, 0%) scale(${panel.scale}) rotate(${panel.rot}deg)` }}
                                >
                                    <FinisherArtPiece token={panel.token} seed={`${card.id}-collage-${panel.index}`} languageMode={languageMode} card={card} appearanceMode={appearanceMode} />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            ) : isComposite && compositeStyleMode === 'stack' ? (
                <div className="absolute inset-0 flex items-center justify-center">
                    {tokenRenderOrder.map((entry, idx) => {
                        const frontScale = Math.min(0.78 + idx * 0.045, 1.08);
                        const offsetX = Math.min(idx * 10, 72);
                        const offsetY = Math.min(idx * 5, 36);
                        const angle = [-14, -7, -2, 5, 11, -10, 8, 3][idx % 8];
                        const direction = shuffledDirections[idx % shuffledDirections.length];

                        return (
                            <div
                                key={`stack-${entry.token}-${idx}-${entry.originalIndex}`}
                                className="absolute w-[62vw] max-w-[760px] h-[28vh] max-h-[250px]"
                                style={{
                                    left: `calc(50% - 31vw + ${offsetX}px)`,
                                    top: `calc(34% + ${offsetY}px)`,
                                    transform: `rotate(${angle}deg) scale(${frontScale})`,
                                    zIndex: 20 + idx
                                }}
                            >
                                <div
                                    className={`w-full h-full rounded-2xl overflow-hidden border-4 border-orange-300/70 shadow-[0_0_45px_rgba(251,146,60,0.45)] bg-black/35 opacity-0 ${direction === 'left'
                                            ? 'animate-finish-cutin-stack-left'
                                            : direction === 'right'
                                                ? 'animate-finish-cutin-stack-right'
                                                : direction === 'up'
                                                    ? 'animate-finish-cutin-stack-up'
                                                    : 'animate-finish-cutin-stack-down'
                                        }`}
                                    style={{ animationDelay: `${panelDelays[idx] ?? idx * delayStepMs}ms` }}
                                >
                                    <FinisherArtPiece token={entry.token} seed={`${card.id}-stack-${idx}`} languageMode={languageMode} card={card} appearanceMode={appearanceMode} />
                                </div>
                            </div>
                        );
                    })}
                </div>
            ) : isComposite && compositeStyleMode === 'stripSlash' ? (
                <div className="absolute inset-0 flex items-center justify-center">
                    <div className="relative w-[108vw] h-[108vh] overflow-hidden bg-black/30 border-y-2 border-white/70 shadow-[0_0_60px_rgba(255,255,255,0.18)]">
                        {tokenRenderOrder.map((entry, idx) => {
                            const stripWidth = 100 / cutinCount;
                            const direction = shuffledDirections[idx % shuffledDirections.length];
                            return (
                                <div
                                    key={`strip-${entry.token}-${idx}`}
                                    className={`absolute top-[-8%] h-[116%] opacity-0 ${direction === 'left'
                                            ? 'animate-finish-cutin-multi-left'
                                            : direction === 'right'
                                                ? 'animate-finish-cutin-multi-right'
                                                : direction === 'up'
                                                    ? 'animate-finish-cutin-multi-up'
                                                    : 'animate-finish-cutin-multi-down'
                                        }`}
                                    style={{
                                        left: `${idx * stripWidth}%`,
                                        width: `${stripWidth + 1.4}%`,
                                        clipPath: 'polygon(8% 0%, 100% 0%, 92% 100%, 0% 100%)',
                                        WebkitClipPath: 'polygon(8% 0%, 100% 0%, 92% 100%, 0% 100%)',
                                        animationDelay: `${panelDelays[idx] ?? idx * delayStepMs}ms`,
                                        zIndex: 20 + idx
                                    }}
                                >
                                    <div className="absolute inset-0 border-l border-r border-white/90 bg-black/60 shadow-[inset_0_0_16px_rgba(255,255,255,0.35)]" />
                                    <FinisherArtPiece token={entry.token} seed={`${card.id}-strip-${idx}`} languageMode={languageMode} card={card} appearanceMode={appearanceMode} />
                                </div>
                            );
                        })}
                    </div>
                </div>
            ) : isComposite && compositeStyleMode === 'radialFan' ? (
                <div className="absolute inset-0 flex items-center justify-center">
                    <div className="relative w-full h-full">
                        {tokenRenderOrder.map((entry, idx) => {
                            const angle = radialAngles[idx] ?? 0;
                            const direction = shuffledDirections[idx % shuffledDirections.length];
                            return (
                                <div
                                    key={`radial-${entry.token}-${idx}`}
                                    className={`absolute left-1/2 top-1/2 w-[68vw] max-w-[920px] h-[27vh] max-h-[250px] -translate-x-1/2 -translate-y-1/2 opacity-0 ${direction === 'left'
                                            ? 'animate-finish-cutin-stack-left'
                                            : direction === 'right'
                                                ? 'animate-finish-cutin-stack-right'
                                                : direction === 'up'
                                                    ? 'animate-finish-cutin-stack-up'
                                                    : 'animate-finish-cutin-stack-down'
                                        }`}
                                    style={{
                                        transform: `translate(-50%, -50%) rotate(${angle}deg) scale(${0.9 + idx * 0.03})`,
                                        transformOrigin: '14% 50%',
                                        animationDelay: `${panelDelays[idx] ?? idx * delayStepMs}ms`,
                                        zIndex: 16 + idx
                                    }}
                                >
                                    <div className="w-full h-full rounded-2xl overflow-hidden border-4 border-cyan-200/80 bg-black/35 shadow-[0_0_42px_rgba(34,211,238,0.35)]">
                                        <FinisherArtPiece token={entry.token} seed={`${card.id}-radial-${idx}`} languageMode={languageMode} card={card} appearanceMode={appearanceMode} />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            ) : isComposite && compositeStyleMode === 'neonGrid' ? (
                <div className="absolute inset-0 flex items-center justify-center">
                    <div className="relative w-[110vw] h-[110vh] overflow-hidden bg-black/30 border-2 border-cyan-200/70">
                        {tokenRenderOrder.map((entry, idx) => {
                            const cols = Math.min(4, Math.ceil(Math.sqrt(cutinCount)));
                            const rows = Math.ceil(cutinCount / cols);
                            const col = idx % cols;
                            const row = Math.floor(idx / cols);
                            const cellW = 100 / cols;
                            const cellH = 100 / rows;
                            const direction = shuffledDirections[idx % shuffledDirections.length];
                            return (
                                <div
                                    key={`grid-${entry.token}-${idx}`}
                                    className={`absolute opacity-0 ${direction === 'left'
                                            ? 'animate-finish-cutin-stack-left'
                                            : direction === 'right'
                                                ? 'animate-finish-cutin-stack-right'
                                                : direction === 'up'
                                                    ? 'animate-finish-cutin-stack-up'
                                                    : 'animate-finish-cutin-stack-down'
                                        }`}
                                    style={{
                                        left: `${col * cellW}%`,
                                        top: `${row * cellH}%`,
                                        width: `${cellW + 0.8}%`,
                                        height: `${cellH + 0.8}%`,
                                        clipPath: 'polygon(0% 8%, 8% 0%, 100% 0%, 100% 92%, 92% 100%, 0% 100%)',
                                        WebkitClipPath: 'polygon(0% 8%, 8% 0%, 100% 0%, 100% 92%, 92% 100%, 0% 100%)',
                                        animationDelay: `${panelDelays[idx] ?? idx * delayStepMs}ms`,
                                        zIndex: 18 + idx
                                    }}
                                >
                                    <div className="absolute inset-0 border-[2px] border-cyan-200/90 bg-black/45 shadow-[inset_0_0_20px_rgba(34,211,238,0.35)]" />
                                    <FinisherArtPiece token={entry.token} seed={`${card.id}-grid-${idx}`} languageMode={languageMode} card={card} appearanceMode={appearanceMode} />
                                </div>
                            );
                        })}
                    </div>
                </div>
            ) : isComposite && compositeStyleMode === 'diagonalTiles' ? (
                <div className="absolute inset-0 flex items-center justify-center">
                    <div className="relative w-[110vw] h-[110vh] overflow-hidden bg-black/25">
                        {tokenRenderOrder.map((entry, idx) => {
                            const tiles = Math.max(2, Math.ceil(Math.sqrt(cutinCount)));
                            const col = idx % tiles;
                            const row = Math.floor(idx / tiles);
                            const w = 100 / tiles;
                            const h = 100 / Math.ceil(cutinCount / tiles);
                            const direction = shuffledDirections[idx % shuffledDirections.length];
                            return (
                                <div
                                    key={`diag-${entry.token}-${idx}`}
                                    className={`absolute opacity-0 ${direction === 'left'
                                            ? 'animate-finish-cutin-multi-left'
                                            : direction === 'right'
                                                ? 'animate-finish-cutin-multi-right'
                                                : direction === 'up'
                                                    ? 'animate-finish-cutin-multi-up'
                                                    : 'animate-finish-cutin-multi-down'
                                        }`}
                                    style={{
                                        left: `${col * w}%`,
                                        top: `${row * h}%`,
                                        width: `${w + 0.6}%`,
                                        height: `${h + 0.6}%`,
                                        clipPath: 'polygon(0% 12%, 12% 0%, 100% 0%, 100% 88%, 88% 100%, 0% 100%)',
                                        WebkitClipPath: 'polygon(0% 12%, 12% 0%, 100% 0%, 100% 88%, 88% 100%, 0% 100%)',
                                        transform: `skewX(-6deg) rotate(${(idx % 2 === 0 ? -2 : 2)}deg)`,
                                        animationDelay: `${panelDelays[idx] ?? idx * delayStepMs}ms`,
                                        zIndex: 22 + idx
                                    }}
                                >
                                    <div className="absolute inset-0 border-[2px] border-fuchsia-200/80 bg-black/35 shadow-[0_0_24px_rgba(232,121,249,0.38)]" />
                                    <FinisherArtPiece token={entry.token} seed={`${card.id}-diagonal-${idx}`} languageMode={languageMode} card={card} appearanceMode={appearanceMode} />
                                </div>
                            );
                        })}
                    </div>
                </div>
            ) : isComposite && compositeStyleMode === 'centerBurst' ? (
                <div className="absolute inset-0 flex items-center justify-center">
                    <div className="relative w-full h-full">
                        {tokenRenderOrder.map((entry, idx) => {
                            const pos = burstPositions[idx] || { x: 0, y: 0, scale: 1, rot: 0 };
                            const direction = shuffledDirections[idx % shuffledDirections.length];
                            return (
                                <div
                                    key={`burst-${entry.token}-${idx}`}
                                    className={`absolute left-1/2 top-1/2 w-[54vw] max-w-[760px] h-[24vh] max-h-[220px] -translate-x-1/2 -translate-y-1/2 opacity-0 ${direction === 'left'
                                            ? 'animate-finish-cutin-stack-left'
                                            : direction === 'right'
                                                ? 'animate-finish-cutin-stack-right'
                                                : direction === 'up'
                                                    ? 'animate-finish-cutin-stack-up'
                                                    : 'animate-finish-cutin-stack-down'
                                        }`}
                                    style={{
                                        transform: `translate(calc(-50% + ${pos.x}vw), calc(-50% + ${pos.y}vh)) rotate(${pos.rot}deg) scale(${pos.scale})`,
                                        animationDelay: `${panelDelays[idx] ?? idx * delayStepMs}ms`,
                                        zIndex: 24 + idx
                                    }}
                                >
                                    <div className="w-full h-full rounded-2xl overflow-hidden border-4 border-amber-200/80 bg-black/35 shadow-[0_0_35px_rgba(251,191,36,0.42)]">
                                        <FinisherArtPiece token={entry.token} seed={`${card.id}-burst-${idx}`} languageMode={languageMode} card={card} appearanceMode={appearanceMode} />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            ) : isComposite && compositeStyleMode === 'venetianWave' ? (
                <div className="absolute inset-0 flex items-center justify-center">
                    <div className="relative w-[112vw] h-[108vh] overflow-hidden bg-black/30 border-y-2 border-sky-200/70">
                        {tokenRenderOrder.map((entry, idx) => {
                            const barCount = Math.max(3, Math.min(8, cutinCount));
                            const barW = 100 / barCount;
                            const waveShift = (idx % 2 === 0 ? -8 : 8);
                            const direction = shuffledDirections[idx % shuffledDirections.length];
                            return (
                                <div
                                    key={`wave-${entry.token}-${idx}`}
                                    className={`absolute top-0 h-full opacity-0 ${direction === 'left'
                                            ? 'animate-finish-cutin-stack-left'
                                            : direction === 'right'
                                                ? 'animate-finish-cutin-stack-right'
                                                : direction === 'up'
                                                    ? 'animate-finish-cutin-stack-up'
                                                    : 'animate-finish-cutin-stack-down'
                                        }`}
                                    style={{
                                        left: `${idx * barW}%`,
                                        width: `${barW + 1.2}%`,
                                        transform: `translateY(${waveShift}px)`,
                                        clipPath: 'polygon(0% 0%, 100% 0%, 92% 100%, 8% 100%)',
                                        WebkitClipPath: 'polygon(0% 0%, 100% 0%, 92% 100%, 8% 100%)',
                                        animationDelay: `${panelDelays[idx] ?? idx * delayStepMs}ms`,
                                        zIndex: 26 + idx
                                    }}
                                >
                                    <div className="absolute inset-0 border-l border-r border-sky-100/90 bg-black/45 shadow-[inset_0_0_18px_rgba(125,211,252,0.35)]" />
                                    <FinisherArtPiece token={entry.token} seed={`${card.id}-wave-${idx}`} languageMode={languageMode} card={card} appearanceMode={appearanceMode} />
                                </div>
                            );
                        })}
                    </div>
                </div>
            ) : (
                <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-full h-full animate-finish-cutin overflow-hidden flex items-center justify-center">
                        <FinisherArtPiece token={illustrationTokens[0] || `card:${card.name}`} seed={`${card.id}-finisher`} languageMode={languageMode} card={card} appearanceMode={appearanceMode} fitMode="contain" />
                    </div>
                </div>
            )}

            <div className="absolute inset-x-6 bottom-8 md:bottom-12 animate-finish-title">
                <div className="text-orange-200 text-xs md:text-sm font-bold tracking-[0.18em] mb-1">{trans("フィニッシュ", languageMode)}</div>
                <div title={translated} className="line-clamp-2 break-words text-white text-2xl md:text-4xl font-black drop-shadow-[0_0_18px_rgba(0,0,0,1)]">{translated}</div>
            </div>

            <div className={`absolute ${isEnemyFinisher ? 'left-[13%] bottom-[28%] md:left-[12%] md:bottom-[30%]' : 'inset-0 flex items-center justify-center'}`}>
                <div className="w-20 h-20 md:w-32 md:h-32 rounded-full bg-orange-500/90 shadow-[0_0_80px_rgba(249,115,22,0.95)] animate-finish-explosion"></div>
                <div className="absolute w-32 h-32 md:w-52 md:h-52 rounded-full border-4 border-yellow-200/90 animate-finish-shockwave"></div>
            </div>

            <style>
                {`
                    @keyframes finish-cutin {
                        0% { transform: translateX(-110%) skewX(-10deg); opacity: 0; }
                        20% { transform: translateX(-6%) skewX(-6deg); opacity: 1; }
                        100% { transform: translateX(0) skewX(0deg); opacity: 1; }
                    }
                    @keyframes finish-cutin-enemy {
                        0% { transform: translateX(110%) skewX(10deg); opacity: 0; filter: blur(2px); }
                        20% { transform: translateX(6%) skewX(6deg); opacity: 1; filter: blur(0); }
                        100% { transform: translateX(0) skewX(0deg); opacity: 1; filter: blur(0); }
                    }
                    @keyframes finish-cutin-stack-left {
                        0% { transform: translate(-90px, -24px) scale(0.84); opacity: 0; filter: blur(2px); }
                        55% { transform: translate(8px, 3px) scale(1.04); opacity: 1; filter: blur(0); }
                        100% { transform: translate(0, 0) scale(1); opacity: 1; }
                    }
                    @keyframes finish-cutin-stack-right {
                        0% { transform: translate(90px, -24px) scale(0.84); opacity: 0; filter: blur(2px); }
                        55% { transform: translate(-8px, 3px) scale(1.04); opacity: 1; filter: blur(0); }
                        100% { transform: translate(0, 0) scale(1); opacity: 1; }
                    }
                    @keyframes finish-cutin-stack-up {
                        0% { transform: translate(0, -78px) scale(0.84); opacity: 0; filter: blur(2px); }
                        55% { transform: translate(0, 4px) scale(1.04); opacity: 1; filter: blur(0); }
                        100% { transform: translate(0, 0) scale(1); opacity: 1; }
                    }
                    @keyframes finish-cutin-stack-down {
                        0% { transform: translateY(-42px) scale(0.84); opacity: 0; filter: blur(2px); }
                        55% { transform: translateY(4px) scale(1.04); opacity: 1; filter: blur(0); }
                        100% { transform: translateY(0) scale(1); opacity: 1; }
                    }
                    @keyframes finish-cutin-multi-left {
                        0% { transform: translateX(-120%) scale(1.05); }
                        35% { transform: translateX(-8%) scale(1.02); }
                        100% { transform: translateX(0) scale(1); }
                    }
                    @keyframes finish-cutin-multi-right {
                        0% { transform: translateX(120%) scale(1.05); }
                        35% { transform: translateX(8%) scale(1.02); }
                        100% { transform: translateX(0) scale(1); }
                    }
                    @keyframes finish-cutin-multi-up {
                        0% { transform: translateY(-110%) scale(1.06); }
                        35% { transform: translateY(-8%) scale(1.02); }
                        100% { transform: translateY(0) scale(1); }
                    }
                    @keyframes finish-cutin-multi-down {
                        0% { transform: translateY(110%) scale(1.06); }
                        35% { transform: translateY(8%) scale(1.02); }
                        100% { transform: translateY(0) scale(1); }
                    }
                    @keyframes finish-dim {
                        0% { opacity: 0; }
                        25% { opacity: 1; }
                        100% { opacity: 1; }
                    }
                    @keyframes finish-title {
                        0% { transform: translateY(20px); opacity: 0; }
                        35% { transform: translateY(0); opacity: 1; }
                        100% { transform: translateY(0); opacity: 1; }
                    }
                    @keyframes finish-explosion {
                        0%, 54% { transform: scale(0.15); opacity: 0; }
                        58% { transform: scale(0.35); opacity: 0.9; }
                        75% { transform: scale(2.8); opacity: 0.95; }
                        100% { transform: scale(4.8); opacity: 0; }
                    }
                    @keyframes finish-shockwave {
                        0%, 56% { transform: scale(0.2); opacity: 0; border-width: 10px; }
                        60% { opacity: 1; }
                        100% { transform: scale(4.5); opacity: 0; border-width: 1px; }
                    }
                    .animate-finish-cutin { animation: finish-cutin 0.55s cubic-bezier(.2,.8,.2,1) forwards; }
                    .animate-finish-cutin-enemy { animation: finish-cutin-enemy 0.55s cubic-bezier(.2,.8,.2,1) forwards; }
                    .animate-finish-cutin-stack-left { animation: finish-cutin-stack-left 0.62s cubic-bezier(.2,.8,.2,1) forwards; }
                    .animate-finish-cutin-stack-right { animation: finish-cutin-stack-right 0.62s cubic-bezier(.2,.8,.2,1) forwards; }
                    .animate-finish-cutin-stack-up { animation: finish-cutin-stack-up 0.62s cubic-bezier(.2,.8,.2,1) forwards; }
                    .animate-finish-cutin-stack-down { animation: finish-cutin-stack-down 0.62s cubic-bezier(.2,.8,.2,1) forwards; }
                    .animate-finish-cutin-multi-left { animation: finish-cutin-multi-left 0.62s cubic-bezier(.2,.8,.2,1) forwards; }
                    .animate-finish-cutin-multi-right { animation: finish-cutin-multi-right 0.62s cubic-bezier(.2,.8,.2,1) forwards; }
                    .animate-finish-cutin-multi-up { animation: finish-cutin-multi-up 0.62s cubic-bezier(.2,.8,.2,1) forwards; }
                    .animate-finish-cutin-multi-down { animation: finish-cutin-multi-down 0.62s cubic-bezier(.2,.8,.2,1) forwards; }
                    .animate-finish-dim { animation: finish-dim 0.3s ease-out forwards; }
                    .animate-finish-title { animation: finish-title 0.45s ease-out forwards; }
                    .animate-finish-explosion { animation: finish-explosion 1.2s ease-out forwards; }
                    .animate-finish-shockwave { animation: finish-shockwave 1.2s ease-out forwards; }
                `}
            </style>
        </div>
    );
};

const FullscreenCardArtModal: React.FC<{ card: ICard; languageMode: LanguageMode; onClose: () => void; appearanceMode?: CharacterAppearanceMode }> = ({ card, languageMode, onClose, appearanceMode = 'STANDARD' }) => {
    const translated = transBattle(card.name, languageMode);
    const magicArtUrl = getMagicCardArtUrl(card);
    const imageCandidates = useMemo(
        () => getCardIllustrationPaths(card.id, translated, [card.name, ...(card.originalNames || [])]),
        [card.id, card.name, card.originalNames, translated]
    );
    const enemyIllustrationNames = useMemo(() => {
        const explicit = [
            ...(card.enemyIllustrationNames || []),
            ...(card.enemyIllustrationName ? [card.enemyIllustrationName] : []),
        ].filter(Boolean) as string[];
        if (explicit.length > 0) return Array.from(new Set(explicit));

        if (card.capture && card.textureRef && !card.textureRef.includes('|')) {
            return [card.textureRef];
        }

        return [];
    }, [card.capture, card.textureRef, card.enemyIllustrationName, card.enemyIllustrationNames]);
    const [imageIndex, setImageIndex] = useState(0);

    useEffect(() => {
        setImageIndex(0);
    }, [card.id, card.name, translated]);

    return (
        <div className="fixed inset-0 z-[120] bg-black/95 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
            <button
                onClick={(e) => {
                    e.stopPropagation();
                    onClose();
                }}
                className="absolute top-3 right-3 text-white/80 hover:text-white p-2"
            >
                <X size={28} />
            </button>

            <div className="w-full h-full max-w-[96vw] max-h-[96vh] flex items-center justify-center" onClick={(e) => e.stopPropagation()}>
                {magicArtUrl ? (
                    <img
                        src={magicArtUrl}
                        alt={translated}
                        className="max-w-full max-h-full object-contain rounded"
                    />
                ) : enemyIllustrationNames.length > 0 ? (
                    <div className="w-[70vmin] h-[70vmin] max-w-[90vw] max-h-[90vh]">
                        <EnemyIllustration
                            name={enemyIllustrationNames[0]}
                            seed={`${card.id}-enemy-fullscreen`}
                            aliases={enemyIllustrationNames.slice(1)}
                            visualTheme={card.visualTheme}
                            appearanceMode={appearanceMode}
                            enemyType={card.enemyIllustrationEnemyType}
                            phase={card.enemyIllustrationPhase}
                            action={card.capture && card.visualTheme && card.visualTheme !== 'elementary' ? 'attack' : 'idle'}
                            className="w-full h-full"
                            size={32}
                        />
                    </div>
                ) : imageIndex < imageCandidates.length ? (
                    <img
                        src={imageCandidates[imageIndex]}
                        alt={translated}
                        className="max-w-full max-h-full object-contain rounded"
                        onError={() => setImageIndex((prev) => prev + 1)}
                    />
                ) : card.textureRef ? (
                    <div className="w-[70vmin] h-[70vmin] max-w-[90vw] max-h-[90vh]">
                        <PixelSprite seed={card.id} name={card.textureRef} className="w-full h-full" size={32} />
                    </div>
                ) : (
                    <div className="text-gray-400">{trans("イラストがありません", languageMode)}</div>
                )}
            </div>
        </div>
    );
};

export default BattleScene;

